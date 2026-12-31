use super::{
    analysis::CachedResponse,
    catalog::{resolve_session, CatalogSnapshot, DisplayFigures, SessionCatalog},
    error::AppError,
    events::{self, LiveAvailability},
    prompt_index,
    sources::{lazy, SearchLocation, SOURCES_HELP_URL},
    AppState, SessionFile,
};
use axum::{
    extract::{Path, Query, State},
    http::{header, HeaderMap, StatusCode},
    response::{IntoResponse, Response},
    routing::get,
    Router,
};
use serde::{Deserialize, Serialize};

pub(super) fn router(state: AppState, latest: bool) -> Router {
    let router = if state.catalog.lazy.is_some() {
        Router::new()
            .route("/api/sessions/resolve", get(resolve_thread))
            .route("/api/sessions", get(lazy_unsupported))
            .route("/api/statistics", axum::routing::post(lazy_unsupported))
    } else {
        Router::new()
            .route(
                "/api/statistics",
                axum::routing::post(super::home::handle)
                    .layer(axum::extract::DefaultBodyLimit::max(16384)),
            )
            .route("/api/sessions", get(sessions))
    };
    router
        .route("/api/source-locations", get(source_locations))
        .route("/api/sessions/search", get(search_sessions))
        .route("/api/events", get(events::handler))
        .route("/api/sessions/{id}/analysis", get(session_analysis))
        .route("/api/sessions/{id}/item-content", get(item_content))
        .fallback(move |uri| super::assets::static_file(uri, latest))
        .with_state(state)
}
async fn lazy_unsupported() -> Response {
    (
        StatusCode::NOT_IMPLEMENTED,
        "Full catalogue unavailable in lazy discovery mode",
    )
        .into_response()
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct ResolveQuery {
    harness: String,
    provider_thread_id: String,
}

// Acquire before spawning. If the client disconnects, the running job still holds
// its permit and later requests cannot fill the blocking pool with mutex waiters.
async fn lazy_work<T: Send + 'static>(
    state: &AppState,
    work: impl FnOnce(&lazy::Discovery, &SessionCatalog) -> Result<T, AppError> + Send + 'static,
) -> Result<T, AppError> {
    let catalog = state.catalog.clone();
    let permit = catalog
        .lazy
        .as_ref()
        .expect("lazy route")
        .permit
        .clone()
        .acquire_owned()
        .await
        .map_err(|_| AppError::CatalogRefreshUnavailable)?;
    tokio::task::spawn_blocking(move || {
        let _permit = permit;
        work(catalog.lazy.as_ref().expect("lazy route"), &catalog)
    })
    .await
    .map_err(|_| AppError::CatalogRefreshUnavailable)?
}

async fn resolve_thread(
    State(state): State<AppState>,
    query: Result<Query<ResolveQuery>, axum::extract::rejection::QueryRejection>,
) -> Result<Response, AppError> {
    let Some(target) = query
        .ok()
        .and_then(|Query(q)| lazy::Target::new(&q.harness, &q.provider_thread_id))
    else {
        return Ok(StatusCode::BAD_REQUEST.into_response());
    };
    if !target.is_database() {
        state
            .refresh_catalogue()
            .await
            .map_err(|_| AppError::CatalogRefreshUnavailable)?;
    }
    let id = lazy_work(&state, move |lazy, catalog| lazy.resolve(catalog, &target)).await?;
    Ok((
        [(header::CACHE_CONTROL, "private, no-store")],
        axum::Json(serde_json::json!({"sessionId":id})),
    )
        .into_response())
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct SourceLocations<'a> {
    locations: &'a [SearchLocation],
    help_url: &'static str,
}

async fn source_locations(State(state): State<AppState>) -> Response {
    (
        [(header::CACHE_CONTROL, "private, no-store")],
        axum::Json(SourceLocations {
            locations: &state.source_locations,
            help_url: SOURCES_HELP_URL,
        }),
    )
        .into_response()
}

#[derive(Deserialize)]
struct SearchQuery {
    q: Option<String>,
}

async fn search_sessions(
    State(state): State<AppState>,
    query: Result<Query<SearchQuery>, axum::extract::rejection::QueryRejection>,
) -> Result<Response, AppError> {
    let index = state.prompt_index.ok_or(AppError::PromptSearchDisabled)?;
    let query = query
        .ok()
        .and_then(|Query(query)| query.q)
        .ok_or(AppError::InvalidPromptSearch)?;
    let expression = prompt_index::expression(&query).ok_or(AppError::InvalidPromptSearch)?;
    let snapshot = state.catalog.snapshot()?;
    let response = tokio::task::spawn_blocking(move || {
        prompt_index::search(&index, &snapshot.sessions, &expression)
    })
    .await
    .map_err(|_| AppError::PromptSearchFailed)?
    .map_err(|_| AppError::PromptSearchFailed)?
    .ok_or(AppError::PromptSearchDisabled)?;
    Ok((
        [(header::CACHE_CONTROL, "private, no-store")],
        axum::Json(response),
    )
        .into_response())
}

async fn sessions(State(state): State<AppState>, headers: HeaderMap) -> Result<Response, AppError> {
    state
        .refresh_catalogue()
        .await
        .map_err(|_| AppError::CatalogRefreshUnavailable)?;
    let snapshot = state.catalog.snapshot()?;
    let availability = state.live_state.borrow().availability;
    let response = list_response(&snapshot, &state.projects, availability, &headers)?;
    if response.status() == StatusCode::OK {
        state.catalog.first_list_served.notify_one();
    }
    Ok(response)
}
#[cfg(test)]
mod tests;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct SessionList<'a> {
    prompt_revision: String,
    figures: FiguresProgress,
    sessions: Vec<ListedSession<'a>>,
}

#[derive(Serialize)]
struct FiguresProgress {
    enabled: bool,
    checked: usize,
    total: usize,
}

#[derive(Serialize)]
struct ListedSession<'a> {
    #[serde(flatten)]
    session: &'a SessionFile,
    project: Option<&'a str>,
    #[serde(rename = "lastActivityAt", skip_serializing_if = "Option::is_none")]
    last_activity_at: Option<chrono::DateTime<chrono::Utc>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    total: Option<&'a Option<super::totals::SessionTotal>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    calls: Option<&'a Option<crate::session_totals::SessionCalls>>,
}

fn etag_matches(headers: &HeaderMap, etag: &str) -> bool {
    headers
        .get(header::IF_NONE_MATCH)
        .and_then(|value| value.to_str().ok())
        .is_some_and(|value| value.split(',').any(|candidate| candidate.trim() == etag))
}
fn list_response(
    snapshot: &CatalogSnapshot,
    projects: &super::projects::Projects,
    availability: LiveAvailability,
    headers: &HeaderMap,
) -> Result<Response, AppError> {
    let etag = list_etag(snapshot);
    let mut builder = Response::builder()
        .header(header::ETAG, etag.as_str())
        .header(
            "X-Highwater-Server-Generation",
            snapshot.generation.as_str(),
        )
        .header(
            "X-Highwater-Catalog-Revision",
            snapshot.revision.to_string(),
        )
        .header(
            "X-Highwater-Live-Updates",
            match availability {
                LiveAvailability::Active => "active",
                LiveAvailability::Degraded => "degraded",
            },
        );
    if etag_matches(headers, &etag) {
        return builder
            .status(StatusCode::NOT_MODIFIED)
            .body(axum::body::Body::empty())
            .map_err(AppError::ResponseBuild);
    }
    let mut checked = 0;
    let sessions = snapshot
        .sessions
        .iter()
        .map(|session| {
            let (total, calls, worker_activity) =
                match snapshot.display_figures(session.source_locator()) {
                    DisplayFigures::Disabled | DisplayFigures::Pending => (None, None, None),
                    DisplayFigures::CheckedWithoutFigures => {
                        checked += 1;
                        (Some(&None), Some(&None), None)
                    }
                    DisplayFigures::Available(figures) => {
                        checked += 1;
                        (
                            Some(&figures.cost),
                            Some(&figures.calls),
                            figures
                                .last_activity_ms
                                .and_then(chrono::DateTime::from_timestamp_millis),
                        )
                    }
                };
            ListedSession {
                session,
                project: projects.resolve(session.harness, session.working_directory.as_deref()),
                last_activity_at: session.last_activity_at.or(worker_activity),
                total,
                calls,
            }
        })
        .collect();
    let body = serde_json::to_vec(&SessionList {
        prompt_revision: snapshot.prompt_revision.to_string(),
        figures: FiguresProgress {
            enabled: snapshot.figures_enabled,
            checked,
            total: snapshot.sessions.len(),
        },
        sessions,
    })
    .map_err(AppError::Serialization)?;
    builder = builder
        .header(header::CONTENT_TYPE, "application/json")
        .header(header::CONTENT_LENGTH, body.len());
    builder
        .status(StatusCode::OK)
        .body(axum::body::Body::from(body))
        .map_err(AppError::ResponseBuild)
}
fn list_etag(snapshot: &CatalogSnapshot) -> String {
    let mut hasher = blake3::Hasher::new();
    hasher.update(snapshot.generation.as_bytes());
    hasher.update(&snapshot.revision.to_le_bytes());
    format!("\"{}\"", hasher.finalize().to_hex())
}

async fn session_locator(
    state: &AppState,
    id: &str,
) -> Result<crate::source::SessionLocator, AppError> {
    if state.catalog.lazy.is_some() {
        let id = id.to_owned();
        return lazy_work(state, move |lazy, catalog| lazy.locator(catalog, &id)).await;
    }
    let snapshot = state.catalog.snapshot()?;
    Ok(resolve_session(&snapshot.sessions, id)?
        .source_locator()
        .clone())
}

async fn check_locator(
    state: &AppState,
    id: &str,
    expected: &crate::source::SessionLocator,
) -> Result<(), AppError> {
    if state.catalog.lazy.is_some() && session_locator(state, id).await? != *expected {
        return Err(AppError::NotFound);
    }
    Ok(())
}

async fn session_analysis(
    State(state): State<AppState>,
    Path(id): Path<String>,
    headers: HeaderMap,
) -> Result<Response, AppError> {
    let locator = session_locator(&state, &id).await?;
    let response = state
        .analysis
        .response_source(
            locator.clone(),
            state.config,
            headers
                .get("X-Highwater-Preview")
                .is_some_and(|value| value == "compact"),
        )
        .await
        .map_err(AppError::Shared)?;
    check_locator(&state, &id, &locator).await?;
    response_for(&response, &headers)
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct ItemContentQuery {
    item_id: String,
    native_session_id: Option<String>,
    cursor: Option<String>,
}

async fn item_content(
    State(state): State<AppState>,
    Path(id): Path<String>,
    Query(query): Query<ItemContentQuery>,
) -> Result<Response, AppError> {
    if query.item_id.is_empty() || query.item_id.len() > 4096 {
        return Err(AppError::InvalidItemContentRequest);
    }
    let locator = session_locator(&state, &id).await?;
    let page = super::item_content::read(
        &state.analysis,
        locator.clone(),
        state.catalog.lazy.is_some(),
        query.item_id,
        query.native_session_id,
        query.cursor,
    )
    .await?;
    check_locator(&state, &id, &locator).await?;
    Ok((
        [(header::CACHE_CONTROL, "private, no-store")],
        axum::Json(page),
    )
        .into_response())
}

fn response_for(response: &CachedResponse, headers: &HeaderMap) -> Result<Response, AppError> {
    let mut builder = Response::builder()
        .header(header::ETAG, response.etag.as_str())
        .header(header::VARY, "X-Highwater-Preview");
    if etag_matches(headers, &response.etag) {
        return builder
            .status(StatusCode::NOT_MODIFIED)
            .body(axum::body::Body::empty())
            .map_err(AppError::ResponseBuild);
    }
    builder = builder
        .header(header::CONTENT_TYPE, "application/json")
        .header(header::CONTENT_LENGTH, response.body.len());
    builder
        .status(StatusCode::OK)
        .body(axum::body::Body::from(response.body.clone()))
        .map_err(AppError::ResponseBuild)
}
