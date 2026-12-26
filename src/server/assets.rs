use axum::{
    http::{header, StatusCode, Uri},
    response::{IntoResponse, Response},
};
use mime_guess::from_path;
use rust_embed::RustEmbed;

#[derive(RustEmbed)]
#[folder = "web/dist/"]
struct Frontend;

pub(crate) async fn static_file(uri: Uri, latest: bool) -> Response {
    let path = uri.path().trim_start_matches('/');
    if let Some(asset) = Frontend::get(path).filter(|_| path != "index.html") {
        let mime = from_path(path).first_or_octet_stream();
        return (
            [(header::CONTENT_TYPE, mime.as_ref())],
            asset.data.into_owned(),
        )
            .into_response();
    }
    if let Some(asset) = Frontend::get("index.html") {
        let page = if latest {
            String::from_utf8_lossy(&asset.data)
                .replacen("<body>", "<body data-latest>", 1)
                .into_bytes()
        } else {
            asset.data.into_owned()
        };
        return (
            [
                (header::CONTENT_TYPE, "text/html; charset=utf-8"),
                (header::CACHE_CONTROL, "no-store"),
            ],
            page,
        )
            .into_response();
    }
    StatusCode::NOT_FOUND.into_response()
}
