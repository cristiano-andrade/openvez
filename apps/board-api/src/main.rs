//! Optional, loopback-only HTTP service for My Turn board layouts.
mod error;
mod store;
#[cfg(test)]
mod tests;

use axum::{
    Router,
    body::{Bytes, to_bytes},
    extract::{Path, Request, State, rejection::PathRejection},
    http::{HeaderMap, HeaderValue, Method, StatusCode, header},
    middleware,
    response::{IntoResponse, Response},
    routing::get,
};
use deadpool_postgres::Pool;
use error::Error;
use openvez_core::Board;
use openvez_talk::MyTurn;
use sha2::{Digest, Sha256};
use std::{env, net::Ipv4Addr, time::Duration};
use tokio::{net::TcpListener, time::timeout};

#[derive(Clone)]
struct App {
    pool: Pool,
    talk: MyTurn,
}

#[tokio::main]
async fn main() -> Result<(), &'static str> {
    let settings =
        env::var("OPENVEZ_BOARD_DATABASE_URL").map_err(|_| "Missing database settings")?;
    let app = App {
        pool: store::pool(&settings)?,
        talk: MyTurn::load().map_err(|_| "Invalid bundled board")?,
    };
    let port = env::var("OPENVEZ_BOARD_PORT")
        .unwrap_or_else(|_| "3002".into())
        .parse::<u16>()
        .map_err(|_| "Invalid port")?;
    let router = Router::new()
        .route("/v1/boards/{board_id}", get(board).put(board))
        .fallback(async || Error::NotFound)
        .method_not_allowed_fallback(async || Error::Method)
        .layer(middleware::map_response(no_store))
        .with_state(app);

    let listener = TcpListener::bind((Ipv4Addr::LOCALHOST, port))
        .await
        .map_err(|_| "Cannot bind board API")?;
    axum::serve(listener, router)
        .await
        .map_err(|_| "Board API stopped")
}

async fn no_store(mut response: Response) -> Response {
    response
        .headers_mut()
        .insert(header::CACHE_CONTROL, HeaderValue::from_static("no-store"));
    response
}

fn credential(headers: &HeaderMap) -> Result<[u8; 32], Error> {
    let mut values = headers.get_all(header::AUTHORIZATION).iter();
    let (scheme, token) = values
        .next()
        .and_then(|h| h.to_str().ok())
        .and_then(|s| s.split_once(' '))
        .ok_or(Error::Unauthorized)?;
    if values.next().is_some()
        || !scheme.eq_ignore_ascii_case("Bearer")
        || token.len() != 64
        || !token.bytes().all(|b| b.is_ascii_hexdigit())
    {
        return Err(Error::Unauthorized);
    }
    Ok(Sha256::digest(token).into())
}

fn check_tag(headers: &HeaderMap, current: &str) -> Result<(), Error> {
    let mut values = headers.get_all(header::IF_MATCH).iter();
    let tag = values
        .next()
        .ok_or(Error::MissingTag)?
        .to_str()
        .map_err(|_| Error::InvalidTag)?;
    let opaque = tag.strip_prefix("W/").unwrap_or(tag);
    let value = opaque
        .strip_prefix('"')
        .and_then(|s| s.strip_suffix('"'))
        .ok_or(Error::InvalidTag)?;
    // This endpoint requires one specific revision. Wildcards cannot protect edits.
    if values.next().is_some() || value.bytes().any(|b| b == b'"' || b <= b' ') {
        return Err(Error::InvalidTag);
    }
    if tag != current {
        return Err(Error::Conflict);
    }
    Ok(())
}

fn layout(template: &Board, body: &[u8]) -> Result<Vec<String>, Error> {
    // Decode the original bytes with Core so duplicate keys aren't collapsed.
    let text = std::str::from_utf8(body).map_err(|_| Error::InvalidBoard)?;
    let candidate = Board::from_json(text).map_err(|_| Error::InvalidBoard)?;
    let order: Vec<_> = candidate
        .cards()
        .iter()
        .map(|card| card.id().as_str())
        .collect();
    if template.with_card_order(&order).as_ref() != Some(&candidate) {
        return Err(Error::InvalidBoard);
    }
    Ok(order.into_iter().map(str::to_owned).collect())
}

async fn board(
    State(app): State<App>,
    path: Result<Path<String>, PathRejection>,
    request: Request,
) -> Result<Response, Error> {
    let Path(id) = path.map_err(|_| Error::NotFound)?;
    let (parts, body) = request.into_parts();
    let digest = credential(&parts.headers)?;
    if id.len() > 64
        || !id
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || matches!(b, b'-' | b'_'))
    {
        return Err(Error::NotFound);
    }

    // Finish reading the bounded request before holding any database locks.
    let input = if parts.method == Method::PUT {
        Some(
            timeout(Duration::from_secs(5), to_bytes(body, 8192))
                .await
                .map_err(|_| Error::InvalidBoard)?
                .map_err(|_| Error::TooLarge)?,
        )
    } else {
        None
    };
    timeout(
        Duration::from_secs(5),
        access(app, &id, &digest, parts.headers, input),
    )
    .await
    .map_err(|_| Error::Unavailable)?
}

async fn access(
    app: App,
    id: &str,
    digest: &[u8],
    headers: HeaderMap,
    input: Option<Bytes>,
) -> Result<Response, Error> {
    let mut client = app.pool.get().await.map_err(|_| Error::Unavailable)?;
    let tx = client.transaction().await?;
    // Bound lock waits on the database as well as timing out the HTTP request.
    tx.batch_execute("SET LOCAL statement_timeout = '4s'")
        .await?;
    let template = app.talk.board();
    let current = store::load(&tx, template, digest, id, input.is_some()).await?;

    let response = if let Some(body) = input {
        check_tag(&headers, &current.tag)?;
        let json = headers
            .get(header::CONTENT_TYPE)
            .and_then(|value| value.to_str().ok())
            .is_some_and(|s| {
                s.split(';')
                    .next()
                    .unwrap_or_default()
                    .trim()
                    .eq_ignore_ascii_case("application/json")
            });
        if !json || headers.get_all(header::CONTENT_TYPE).iter().count() != 1 {
            return Err(Error::MediaType);
        }
        let order = layout(template, &body)?;
        store::replace(&tx, id, &current, &order).await?;
        StatusCode::NO_CONTENT.into_response()
    } else {
        (
            [
                (header::CONTENT_TYPE, "application/json"),
                (header::ETAG, &current.tag),
            ],
            current.body,
        )
            .into_response()
    };
    tx.commit().await?;
    Ok(response)
}
