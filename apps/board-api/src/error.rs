use axum::{
    Json,
    http::{
        HeaderValue, StatusCode,
        header::{ALLOW, WWW_AUTHENTICATE},
    },
    response::{IntoResponse, Response},
};
use serde_json::json;

#[derive(Debug, PartialEq, Eq)]
pub enum Error {
    Unauthorized,
    NotFound,
    ReadOnly,
    MissingTag,
    InvalidTag,
    Conflict,
    InvalidBoard,
    TooLarge,
    MediaType,
    Unavailable,
    Method,
}

impl IntoResponse for Error {
    fn into_response(self) -> Response {
        use StatusCode as S;
        let (status, code) = match self {
            Self::Unauthorized => (S::UNAUTHORIZED, "unauthorized"),
            Self::NotFound => (S::NOT_FOUND, "board_not_found"),
            Self::ReadOnly => (S::FORBIDDEN, "read_only"),
            Self::MissingTag => (S::PRECONDITION_REQUIRED, "if_match_required"),
            Self::InvalidTag => (S::BAD_REQUEST, "invalid_if_match"),
            Self::Conflict => (S::PRECONDITION_FAILED, "revision_conflict"),
            Self::InvalidBoard => (S::UNPROCESSABLE_ENTITY, "invalid_board"),
            Self::TooLarge => (S::PAYLOAD_TOO_LARGE, "payload_too_large"),
            Self::MediaType => (S::UNSUPPORTED_MEDIA_TYPE, "unsupported_media_type"),
            Self::Unavailable => (S::SERVICE_UNAVAILABLE, "unavailable"),
            Self::Method => (S::METHOD_NOT_ALLOWED, "method_not_allowed"),
        };
        let mut response = (status, Json(json!({ "code": code }))).into_response();
        if status == S::UNAUTHORIZED {
            response
                .headers_mut()
                .insert(WWW_AUTHENTICATE, HeaderValue::from_static("Bearer"));
        }
        if status == S::METHOD_NOT_ALLOWED {
            response
                .headers_mut()
                .insert(ALLOW, HeaderValue::from_static("GET, HEAD, PUT"));
        }
        response
    }
}

impl From<deadpool_postgres::tokio_postgres::Error> for Error {
    fn from(_: deadpool_postgres::tokio_postgres::Error) -> Self {
        Self::Unavailable
    }
}
