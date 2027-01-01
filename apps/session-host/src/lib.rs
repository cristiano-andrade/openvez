mod hub;

use axum::{
    Router,
    extract::{
        State,
        ws::{Message, WebSocket, WebSocketUpgrade},
    },
    http::{HeaderMap, StatusCode, Uri, header},
    response::{IntoResponse, Response},
    routing::get,
};
use hub::{Command, Hub};
use openvez_core::session::Adapter;
use std::{
    env,
    net::Ipv4Addr,
    sync::Arc,
    time::{Duration, Instant},
};
use tokio::{
    net::TcpListener,
    sync::{Mutex, mpsc},
    time::{interval, timeout},
};
use tower_http::services::ServeDir;

type Rooms<A> = Arc<Mutex<Hub<A>>>;

/// Serve a single product and its static client on the configured origin.
pub async fn run<A: Adapter + Send + 'static>() {
    let port = env::var("PORT")
        .unwrap_or_else(|_| "3001".into())
        .parse::<u16>()
        .expect("invalid port");
    let listener = TcpListener::bind((Ipv4Addr::LOCALHOST, port))
        .await
        .expect("bind loopback");
    let local = format!("http://{}", listener.local_addr().unwrap());
    let origin = env::var("OPENVEZ_ORIGIN").unwrap_or_else(|_| local.clone());
    assert!(
        origin == local
            || origin.parse::<Uri>().is_ok_and(|u| {
                u.scheme_str() == Some("https")
                    && u.authority().is_some_and(|a| {
                        !a.as_str().contains(['@', '*']) && origin == format!("https://{a}")
                    })
            }),
        "set OPENVEZ_ORIGIN to the exact HTTPS origin of the reverse proxy"
    );
    let rooms = Arc::new(Mutex::new(Hub::<A>::new()));
    let dist = env::var("OPENVEZ_DIST").unwrap_or_else(|_| "apps/web/dist".into());
    let app = Router::new()
        .route("/session", get(upgrade::<A>))
        .fallback_service(ServeDir::new(dist))
        .with_state((origin, rooms.clone()));
    tokio::spawn(async move {
        let mut tick = interval(Duration::from_secs(1));
        loop {
            tick.tick().await;
            rooms.lock().await.expire(Instant::now());
        }
    });
    println!("Listening on {local}");
    axum::serve(listener, app).await.expect("serve");
}

async fn upgrade<A: Adapter + Send + 'static>(
    State((origin, rooms)): State<(String, Rooms<A>)>,
    headers: HeaderMap,
    uri: Uri,
    ws: WebSocketUpgrade,
) -> Response {
    if uri.query().is_some()
        || headers
            .get(header::ORIGIN)
            .is_none_or(|value| value != origin.as_str())
    {
        return StatusCode::FORBIDDEN.into_response();
    }
    ws.max_frame_size(2048)
        .max_message_size(2048)
        .on_upgrade(move |socket| serve(socket, rooms))
}

async fn serve<A: Adapter + Send + 'static>(mut socket: WebSocket, rooms: Rooms<A>) {
    let (tx, mut rx) = mpsc::channel::<serde_json::Value>(16);
    let mut heartbeat = interval(Duration::from_secs(5));
    let mut last_seen = Instant::now();
    let mut attached = false;
    let opened = last_seen;
    loop {
        if rx.capacity() == 0 {
            break;
        }
        let mut terminal = false;
        let outbound = tokio::select! {
            _ = heartbeat.tick() => {
                if last_seen.elapsed() > Duration::from_secs(15) ||
                    (!attached && opened.elapsed() > Duration::from_secs(10)) { break; }
                Message::Ping(Default::default())
            }
            Some(value) = rx.recv() => {
                terminal = matches!(value["op"].as_str(), Some("invalid" | "ended" | "expired"));
                Message::Text(serde_json::to_string(&value).unwrap().into())
            },
            incoming = socket.recv() => {
                last_seen = Instant::now();
                match incoming {
                    Some(Ok(Message::Text(data))) => {
                        let Ok(command) = serde_json::from_str::<Command>(&data) else { break };
                        let mut hub = rooms.lock().await;
                        hub.receive(&tx, command, Instant::now());
                        attached = true;
                    }
                    Some(Ok(Message::Pong(_) | Message::Ping(_))) => {}
                    _ => break,
                }
                continue;
            }
        };
        if !matches!(
            timeout(Duration::from_secs(5), socket.send(outbound)).await,
            Ok(Ok(()))
        ) {
            break;
        }
        if terminal {
            break;
        }
    }
    rooms.lock().await.disconnect(&tx, Instant::now());
}

#[cfg(all(test, feature = "talk"))]
mod tests;
