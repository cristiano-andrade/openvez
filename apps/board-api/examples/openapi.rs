//! Export the wire contract without starting the server or connecting to a database.
// The schema types and operation markers exist only for utoipa.
#![allow(dead_code)]

use openvez_talk::MyTurn;
use utoipa::{
    OpenApi, ToSchema,
    openapi::security::{HttpAuthScheme, HttpBuilder, SecurityScheme},
};

/// Each bundled ID must keep its original icon.
#[derive(ToSchema)]
#[serde(deny_unknown_fields)]
struct Card {
    id: String,
    icon: String,
}

/// Only card order can change. Include each of the six pairs exactly once.
/// Keep the locale list and quick replies in their original order.
#[derive(ToSchema)]
#[serde(deny_unknown_fields)]
#[schema(example = json!(MyTurn::load().unwrap().board()))]
struct Board {
    #[schema(minimum = 1, maximum = 1)]
    schema_version: u32,
    #[schema(pattern = "^my_turn$")]
    id: String,
    #[schema(pattern = "^pt-BR$")]
    default_locale: String,
    #[schema(min_items = 2, max_items = 2)]
    locales: Vec<String>,
    #[schema(min_items = 6, max_items = 6)]
    cards: Vec<Card>,
    #[schema(min_items = 4, max_items = 4)]
    quick_replies: Vec<String>,
}

#[derive(ToSchema)]
#[serde(deny_unknown_fields)]
struct BoardError {
    code: String,
}

#[derive(ToSchema)]
#[schema(pattern = "^\"[0-9a-f]{64}\"$")]
struct Revision(String);

/// Read the layout and its revision.
#[utoipa::path(
    get, path = "/v1/boards/{board_id}", operation_id = "getBoard", tag = "Boards",
    params(("board_id" = String, Path, pattern = "^[A-Za-z0-9_-]{1,64}$")),
    responses(
        (status = 200, description = "Current layout", body = Board,
            headers(("ETag" = Revision, description = "Strong revision tag. Keep the quotes for If-Match."))),
        (status = 401, description = "Missing or invalid credential", body = BoardError,
            headers(("WWW-Authenticate" = String, description = "Bearer")),
            example = json!({"code":"unauthorized"})),
        (status = 404, description = "Missing or inaccessible board", body = BoardError,
            example = json!({"code":"board_not_found"})),
        (status = 503, description = "Cannot verify layout or access", body = BoardError,
            example = json!({"code":"unavailable"}))
    )
)]
fn get_board() {}

/// Replace the layout after review.
#[utoipa::path(
    put, path = "/v1/boards/{board_id}", operation_id = "replaceBoard", tag = "Boards",
    params(
        ("board_id" = String, Path, pattern = "^[A-Za-z0-9_-]{1,64}$"),
        ("If-Match" = Revision, Header, description = "One strong ETag from the reviewed layout.")
    ),
    request_body(content = Board, description = "Complete layout, at most 8192 bytes."),
    responses(
        (status = 204, description = "Saved. Read again before another edit."),
        (status = 400, description = "Wildcard, list or malformed tag", body = BoardError,
            example = json!({"code":"invalid_if_match"})),
        (status = 401, description = "Missing or invalid credential", body = BoardError,
            headers(("WWW-Authenticate" = String, description = "Bearer")),
            example = json!({"code":"unauthorized"})),
        (status = 403, description = "Read-only grant", body = BoardError,
            example = json!({"code":"read_only"})),
        (status = 404, description = "Missing or inaccessible board", body = BoardError,
            example = json!({"code":"board_not_found"})),
        (status = 412, description = "Stale or weak tag. Keep local edits, compare and ask before retrying.",
            body = BoardError, example = json!({"code":"revision_conflict"})),
        (status = 413, description = "Layout exceeds 8192 bytes", body = BoardError,
            example = json!({"code":"payload_too_large"})),
        (status = 415, description = "Expected application/json", body = BoardError,
            example = json!({"code":"unsupported_media_type"})),
        (status = 422, description = "Invalid layout", body = BoardError,
            example = json!({"code":"invalid_board"})),
        (status = 428, description = "Missing If-Match", body = BoardError,
            example = json!({"code":"if_match_required"})),
        (status = 503, description = "Cannot verify layout or access", body = BoardError,
            example = json!({"code":"unavailable"}))
    )
)]
fn replace_board() {}

#[derive(OpenApi)]
#[openapi(
    info(title = "OpenVez Board API", version = "1.0.0",
        description = "Share the order of the six My Turn cards on a self-hosted installation."),
    paths(get_board, replace_board),
    components(schemas(Revision)),
    security(("bearerAuth" = []))
)]
struct Contract;

fn main() {
    let mut doc = Contract::openapi();
    doc.components.as_mut().unwrap().add_security_scheme(
        "bearerAuth",
        SecurityScheme::Http(
            HttpBuilder::new()
                .scheme(HttpAuthScheme::Bearer)
                .bearer_format("64 case-sensitive hexadecimal characters")
                .description(Some("Use the operator-issued credential over HTTPS."))
                .build(),
        ),
    );
    println!("{}", doc.to_pretty_json().unwrap());
}
