//! Stateless Home queries. All indices, borrowed names and daily rows belong to one snapshot.
mod list;
mod output;
#[cfg(test)]
mod tests;

use super::{
    catalog::CatalogSnapshot,
    events::LiveAvailability,
    projects, prompt_index,
    totals::{self, StatisticsError},
    AppState, SessionFile, DEGRADED_SCAN_DEADLINE,
};
use crate::{
    domain::Harness,
    statistics_query::{self as q, Dimension, Filters, Grain, Metric, Period, Selection, Session},
};
use axum::{
    extract::{rejection::JsonRejection, State},
    http::{header, StatusCode},
    response::{IntoResponse, Response},
    Json,
};
use chrono::NaiveDate as Date;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::collections::{BTreeSet, HashMap};

type Result<T> = std::result::Result<T, &'static str>;

// Serde otherwise accepts positional arrays for structs, including [] as defaults.
fn object<'de, D: serde::Deserializer<'de>, T: serde::de::DeserializeOwned>(
    input: D,
) -> std::result::Result<T, D::Error> {
    let raw = <&serde_json::value::RawValue>::deserialize(input)?;
    if !raw.get().starts_with('{') {
        return Err(serde::de::Error::custom("expected object"));
    }
    serde_json::from_str(raw.get()).map_err(serde::de::Error::custom)
}

#[derive(Deserialize)]
#[serde(transparent)]
pub(super) struct Body(#[serde(deserialize_with = "object")] Request);

#[derive(Clone, Deserialize, Default)]
#[serde(default, deny_unknown_fields, rename_all = "camelCase")]
struct Request {
    revision: Option<String>,
    list_revision: Option<String>,
    status_only: bool,
    allow_catalogue_fallback: bool,
    period: Option<String>,
    from: Option<Date>,
    to: Option<Date>,
    grain: Grain,
    metric: Metric,
    group: Dimension,
    interval: Option<Date>,
    undated: bool,
    project: Option<String>,
    agent: Option<String>,
    model: Option<String>,
    provider: Option<String>,
    #[serde(deserialize_with = "object")]
    chart: Page,
    #[serde(deserialize_with = "object")]
    groups: Page,
    #[serde(deserialize_with = "object")]
    sessions: Page,
    choices: Dimension,
    include_filter_options: bool,
    #[serde(deserialize_with = "object")]
    options: Page,
    #[serde(deserialize_with = "object")]
    list: list::Controls,
}

#[derive(Deserialize, Copy, Clone)]
#[serde(default, deny_unknown_fields)]
struct Page {
    offset: usize,
    limit: usize,
}
impl Default for Page {
    fn default() -> Self {
        Self {
            offset: 0,
            limit: 50,
        }
    }
}
impl Page {
    fn check(self, total: usize) -> Result<()> {
        if self.offset != 0 && self.offset >= total {
            Err("invalidPage")
        } else {
            Ok(())
        }
    }
    fn slice<T>(self, items: &[T]) -> Result<&[T]> {
        self.check(items.len())?;
        Ok(&items[self.offset..items.len().min(self.offset + self.limit)])
    }
}

impl Request {
    fn period(&self) -> Result<Period> {
        match (self.period.as_deref(), self.from, self.to) {
            (None | Some("90d"), None, None) => Ok(Period::Last90),
            (Some("7d"), None, None) => Ok(Period::Last7),
            (Some("30d"), None, None) => Ok(Period::Last30),
            (Some("all"), None, None) => Ok(Period::All),
            (None | Some("fixed"), Some(a), Some(b)) if a <= b => Ok(Period::Fixed(a, b)),
            _ => Err("invalidRange"),
        }
    }
    fn validate(&self) -> Result<()> {
        self.period()?;
        if self.interval.is_some() && self.undated {
            return Err("invalidInterval");
        }
        for p in [
            self.chart,
            self.groups,
            self.sessions,
            self.options,
            self.list.models,
        ] {
            if p.limit > 128 || p.offset > u32::MAX as usize {
                return Err("invalidPage");
            }
        }
        if self.list.catalogue && (self.model.is_some() || self.provider.is_some()) {
            return Err("invalidRequest");
        }
        self.list.validate()
    }
}

pub(super) async fn handle(
    State(state): State<AppState>,
    body: std::result::Result<Json<Body>, JsonRejection>,
) -> Response {
    let response = match serve(state, body).await {
        Ok(v) => v,
        Err(code) => {
            let status = match code {
                "staleRevision" | "pendingReference" | "unknownReference"
                | "ambiguousReference" => StatusCode::CONFLICT,
                "unavailable" => StatusCode::SERVICE_UNAVAILABLE,
                "tooLarge" => StatusCode::PAYLOAD_TOO_LARGE,
                _ => StatusCode::BAD_REQUEST,
            };
            (status, Json(json!({"error":code}))).into_response()
        }
    };
    ([(header::CACHE_CONTROL, "private, no-store")], response).into_response()
}

async fn serve(
    state: AppState,
    body: std::result::Result<Json<Body>, JsonRejection>,
) -> Result<Response> {
    let Json(Body(request)) = body.map_err(|e| {
        if e.status() == StatusCode::PAYLOAD_TOO_LARGE {
            "tooLarge"
        } else {
            "invalidRequest"
        }
    })?;
    request.validate()?;
    if state.live_state.borrow().availability == LiveAvailability::Degraded {
        tokio::time::timeout(DEGRADED_SCAN_DEADLINE, state.coordinator.ensure_fresh())
            .await
            .map_err(|_| "unavailable")?
            .map_err(|_| "unavailable")?;
    }
    // Queue before taking the snapshot so waiting tabs don't retain old publications.
    static SLOTS: tokio::sync::Semaphore = tokio::sync::Semaphore::const_new(2);
    let permit = SLOTS.acquire().await.map_err(|_| "unavailable")?;
    let (snapshot, calendar) = state
        .catalog
        .home_snapshot()
        .await
        .map_err(|_| "unavailable")?;
    // Like daily_batch, use a fresh thread: chrono::Local can otherwise use
    // thread-local rules from before the publication's calendar changed.
    let (send, receive) = tokio::sync::oneshot::channel();
    std::thread::Builder::new()
        .spawn(move || {
            let _permit = permit;
            let _ = send.send(response(
                &state,
                &snapshot,
                &request,
                calendar,
                totals::daily::local,
                || chrono::Local::now().date_naive(),
            ));
        })
        .map_err(|_| "unavailable")?;
    receive.await.map_err(|_| "unavailable")?
}

fn response(
    state: &AppState,
    snapshot: &CatalogSnapshot,
    request: &Request,
    calendar: Option<totals::daily::Calendar>,
    current_calendar: impl FnOnce() -> Option<totals::daily::Calendar>,
    local_today: impl Fn() -> Date,
) -> Result<Response> {
    // On Windows, Chrono may panic converting UTC to local time when the
    // reporting rules are unavailable. Neither check should request a date then.
    let reporting_day = calendar.as_ref().map(|rules| (rules, local_today()));
    let response = Json(query(state, snapshot, request, reporting_day)?).into_response();
    if (snapshot.statistics.is_some() || request.allow_catalogue_fallback)
        && (current_calendar() != calendar
            || reporting_day.is_some_and(|(_, today)| local_today() != today))
    {
        return Err("staleRevision");
    }
    Ok(response)
}

#[derive(Default, Serialize)]
#[serde(rename_all = "camelCase")]
struct Progress {
    total: usize,
    checked: usize,
    conflicts: usize,
    changed: usize,
    unavailable: usize,
    missing_calls: usize,
    missing_prompts: usize,
    unreadable_traces: usize,
}
struct Entry<'a> {
    last_activity: Option<chrono::DateTime<chrono::Utc>>,
    file: &'a SessionFile,
    session: Session<'a>,
    status: &'static str,
    trace: bool,
}

fn entries<'a>(
    state: &'a AppState,
    s: &'a CatalogSnapshot,
    progress: &mut Progress,
    status_only: bool,
    catalogue: bool,
) -> Vec<Entry<'a>> {
    type Read<'d> = std::result::Result<&'d crate::statistics::Daily, StatisticsError>;
    let mut entries = Vec::new();
    let mut visit = |i: usize, result: Option<Read<'a>>| {
        let earlier = s.statistics.as_ref().and_then(|d| d.earlier(i));
        // A session shown with earlier figures is still waiting for a read.
        let result = result.filter(|_| earlier.is_none());
        progress.total += 1;
        progress.checked += usize::from(result.is_some());
        let status = match result {
            None => "pending",
            Some(Err(StatisticsError::Conflict)) => {
                progress.conflicts += 1;
                return;
            }
            Some(Err(StatisticsError::Changed)) => {
                progress.changed += 1;
                "changed"
            }
            Some(Err(StatisticsError::Unavailable)) => {
                progress.unavailable += 1;
                "unavailable"
            }
            Some(Ok(d)) => {
                progress.missing_calls += usize::from(d.calls.is_none());
                progress.missing_prompts += usize::from(d.prompts.is_none());
                match (d.calls.is_some(), d.prompts.is_some()) {
                    (true, true) => "ready",
                    (true, false) => "callsOnly",
                    (false, true) => "promptsOnly",
                    (false, false) => {
                        progress.unavailable += 1;
                        "unavailable"
                    }
                }
            }
        };
        let trace = s
            .statistics
            .as_ref()
            .is_some_and(|d| d.unreadable_traces.contains(&i));
        progress.unreadable_traces += usize::from(trace);
        if status_only || (!catalogue && s.statistics.is_none()) {
            return;
        }
        let file = &s.sessions[i];
        let project = state
            .projects
            .resolve(file.harness, file.working_directory.as_deref());
        // The catalogue can display earlier figures while a file grows. Home
        // must not use that earlier activity time to sort a new revision.
        let last_activity = file.last_activity_at.or_else(|| {
            let key = s.total_key(file.source_locator())?;
            chrono::DateTime::from_timestamp_millis(s.exact_figures(key)?.last_activity_ms?)
        });
        entries.push(Entry {
            file,
            last_activity,
            status,
            trace,
            session: Session {
                key: &file.id,
                project,
                agent: file.harness,
                is_child: file.parent_reference.is_some(),
                daily: earlier.or_else(|| result.and_then(|r| r.ok())),
            },
        });
    };
    if let Some(daily) = &s.statistics {
        for (i, result) in daily.rows() {
            visit(i, result)
        }
    } else if catalogue {
        for (i, conflict) in totals::distinct_sessions(s.sessions.iter().enumerate()) {
            visit(i, conflict.then_some(Err(StatisticsError::Conflict)))
        }
    } else {
        for (i, conflict) in totals::selections(s) {
            visit(i, conflict.then_some(Err(StatisticsError::Conflict)))
        }
    }
    entries
}

fn reference(dim: Dimension, name: Option<&str>) -> String {
    let prefix = match dim {
        Dimension::Project => return projects::reference(name),
        Dimension::Agent => "a",
        Dimension::Model => "m",
        Dimension::Provider => "p",
    };
    format!("{prefix}{}", projects::reference(name))
}

struct Choices<'a>(Vec<(String, Option<&'a str>)>);
impl<'a> Choices<'a> {
    fn new(entries: &[Entry<'a>], dim: Dimension) -> Self {
        let mut names = BTreeSet::new();
        for e in entries {
            match dim {
                Dimension::Project => {
                    names.insert(e.session.project);
                }
                Dimension::Agent => {
                    names.insert(Some(e.session.agent.as_str()));
                }
                Dimension::Model | Dimension::Provider => {
                    if let Some(calls) = e.session.daily.and_then(|d| d.calls.as_ref()) {
                        for c in calls {
                            if c.totals.calls != 0 {
                                names.insert(if dim == Dimension::Model {
                                    c.model.as_deref()
                                } else {
                                    c.provider.as_deref()
                                });
                            }
                        }
                    }
                }
            }
        }
        Self(
            names
                .into_iter()
                .map(|name| (reference(dim, name), name))
                .collect(),
        )
    }
    fn page(&self, page: Page) -> Result<Value> {
        let items: Vec<_> = page
            .slice(&self.0)?
            .iter()
            .map(|(id, name)| json!({"ref":id,"name":name}))
            .collect();
        Ok(json!({"total":self.0.len(),"items":items}))
    }

    fn first_page(&self) -> Option<Value> {
        const BUDGET: usize = 16 * 1024;
        // Reject very large names before copying them, then count JSON escaping.
        let bytes: usize = self
            .0
            .iter()
            .take(128)
            .map(|(id, name)| id.len() + name.unwrap_or_default().len())
            .sum();
        if bytes > BUDGET {
            return None;
        }
        let page = self
            .page(Page {
                offset: 0,
                limit: 128,
            })
            .ok()?;
        (serde_json::to_vec(&page).ok()?.len() <= BUDGET).then_some(page)
    }

    fn selected(&self, id: &str) -> Value {
        // resolve has already checked uniqueness. A single very long label can
        // still be requested by its exact offset through the normal page API.
        let offset = self.0.iter().position(|(key, _)| key == id).unwrap();
        let name = self.0[offset].1;
        if name.unwrap_or_default().len() > 1024 {
            json!(offset)
        } else {
            json!({"ref":id,"name":name})
        }
    }

    fn resolve(&self, id: &str, pending: bool) -> Result<Option<&'a str>> {
        let groups = self.0.iter().map(|(key, name)| (key.as_str(), *name));
        projects::lookup(id, groups).ok_or_else(|| {
            if self.0.iter().any(|(key, _)| key == id) {
                "ambiguousReference"
            } else if pending {
                "pendingReference"
            } else {
                "unknownReference"
            }
        })
    }
}

// Legacy disabled responses promise a date, not rules for filtering sessions.
// Ask the OS for its local day without Chrono's reporting-zone conversion.
#[cfg(unix)]
fn system_day() -> Option<Date> {
    let mut local = std::mem::MaybeUninit::<libc::tm>::uninit();
    // SAFETY: time accepts a null output pointer. localtime_r writes to our
    // private buffer and we read it only when the conversion succeeds.
    let local = unsafe {
        let now = libc::time(std::ptr::null_mut());
        if now == -1 || libc::localtime_r(&now, local.as_mut_ptr()).is_null() {
            return None;
        }
        local.assume_init()
    };
    Date::from_yo_opt(local.tm_year + 1900, (local.tm_yday + 1) as u32)
}

#[cfg(windows)]
fn system_day() -> Option<Date> {
    use windows_sys::Win32::{Foundation::SYSTEMTIME, System::SystemInformation::GetLocalTime};
    let mut local = SYSTEMTIME::default();
    // SAFETY: GetLocalTime writes to a valid, writable SYSTEMTIME.
    unsafe { GetLocalTime(&mut local) };
    Date::from_ymd_opt(local.wYear.into(), local.wMonth.into(), local.wDay.into())
}

#[cfg(not(any(unix, windows)))]
fn system_day() -> Option<Date> {
    None
}

fn query(
    state: &AppState,
    s: &CatalogSnapshot,
    r: &Request,
    reporting_day: Option<(&totals::daily::Calendar, Date)>,
) -> Result<Value> {
    let (calendar, today) = reporting_day.unzip();
    let today = if calendar.is_none() && !r.allow_catalogue_fallback {
        if s.figures_enabled {
            return Err("unavailable");
        }
        Some(system_day().ok_or("unavailable")?)
    } else {
        today
    };
    let catalogue = r.allow_catalogue_fallback && (!s.figures_enabled || calendar.is_none());
    let daily = s.statistics.as_deref();
    let mut progress = Progress::default();
    let entries = entries(state, s, &mut progress, r.status_only, catalogue);
    let pending =
        !s.complete || (!catalogue && (daily.is_none() || progress.checked < progress.total));
    let status = if !s.figures_enabled {
        "disabled"
    } else if calendar.is_none() {
        "calendarUnavailable"
    } else if daily.is_none() {
        "pending"
    } else if pending {
        "loading"
    } else {
        "complete"
    };
    let mut revision = blake3::Hasher::new();
    revision.update(
        format!(
            "{}:{}:{}:{:?}:{:?}:{}:{}",
            s.generation,
            s.revision,
            s.prompt_revision,
            s.statistics_scan,
            daily.map(|d| d.revision),
            today.map(|date| date.to_string()).unwrap_or_default(),
            s.complete
        )
        .as_bytes(),
    );
    if catalogue {
        revision.update(status.as_bytes());
    }
    if let Some(c) = calendar.filter(|_| catalogue || daily.is_some()) {
        revision.update(c.metadata.as_bytes());
    }
    let mut result = json!({
        "status": status,
        "generation": s.generation,
        "catalogRevision": s.revision.to_string(),
        "promptRevision": s.prompt_revision.to_string(),
        "catalogComplete": s.complete,
        "progress": progress,
        "zone": calendar.filter(|_| catalogue || daily.is_some()).map(|c| &c.zone),
        "today": today,
    });
    let mut list_revision = revision.clone();
    let revision = revision.finalize().to_hex().to_string();
    // A calculation failure is only known after running this selection. Check the
    // snapshot now and the result kind before returning any pages.
    let stale = |old: &String, current: &str| {
        old != current
            && !(r.allow_catalogue_fallback
                && !catalogue
                && daily.is_some()
                && !r.status_only
                && old.strip_suffix(":catalogue") == Some(current))
    };
    if r.revision.as_ref().is_some_and(|old| stale(old, &revision)) {
        return Err("staleRevision");
    }
    let hits = search(state, s, r, &mut result, &mut list_revision)?;
    let list_revision = list_revision.finalize().to_hex().to_string();
    if r.list_revision
        .as_ref()
        .is_some_and(|old| stale(old, &list_revision))
    {
        return Err("staleRevision");
    }
    result["listRevision"] = json!(list_revision);
    result["revision"] = json!(revision);
    if r.status_only || (!catalogue && (!s.figures_enabled || daily.is_none())) {
        return Ok(result);
    }
    let choices = Choices::new(&entries, r.choices);
    let mut resolve = |dim, key: &str, id: &Option<String>| -> Result<_> {
        if catalogue && matches!(dim, Dimension::Model | Dimension::Provider) {
            return Ok(None);
        }
        if id.is_none() && !r.include_filter_options {
            return Ok(None);
        }
        let other;
        let options = if dim == r.choices {
            &choices
        } else {
            other = Choices::new(&entries, dim);
            &other
        };
        let resolved = id
            .as_ref()
            .map(|id| options.resolve(id, pending))
            .transpose()?;
        if r.include_filter_options {
            if let Some(page) = options.first_page() {
                result["filterOptions"][key] = page;
            }
            if let Some(id) = id {
                result["selectedOptions"][key] = options.selected(id);
            }
        }
        Ok(resolved)
    };
    let filters = Filters {
        project: resolve(Dimension::Project, "project", &r.project)?,
        agent: resolve(Dimension::Agent, "agent", &r.agent)?
            .map(|name| {
                Harness::ALL
                    .into_iter()
                    .find(|h| Some(h.as_str()) == name)
                    .ok_or("unknownReference")
            })
            .transpose()?,
        model: resolve(Dimension::Model, "model", &r.model)?,
        provider: resolve(Dimension::Provider, "provider", &r.provider)?,
    };
    result["options"] = choices.page(r.options)?;
    let selection = match (r.interval, r.undated) {
        (Some(d), _) => Selection::Interval(d),
        (_, true) => Selection::Undated,
        _ => Selection::Range,
    };
    let query = q::Query {
        period: r.period()?,
        grain: r.grain,
        selection,
        filters,
        group: r.group,
        metric: r.metric,
    };
    let sessions = entries
        .iter()
        .map(|e| Session { ..e.session })
        .collect::<Vec<_>>();
    let report = if catalogue {
        None
    } else {
        match query.run(
            &sessions,
            today.ok_or("unavailable")?,
            r.chart.offset,
            r.chart.limit,
        ) {
            Ok(report) => Some(report),
            Err(q::Error::UnsafeCount) if r.allow_catalogue_fallback => {
                // Polls identify the publication and search, not the outcome of this calculation.
                result["pollRevision"] = json!(revision);
                result["pollListRevision"] = json!(list_revision);
                result["revision"] = json!(format!("{revision}:catalogue"));
                result["listRevision"] = json!(format!("{list_revision}:catalogue"));
                None
            }
            Err(e) => {
                return Err(match e {
                    q::Error::InvalidSelection
                        if pending && matches!(query.period, Period::All) =>
                    {
                        "pendingReference"
                    }
                    q::Error::InvalidSelection => "invalidInterval",
                    q::Error::InvalidRange => "invalidRange",
                    _ => "unavailable",
                })
            }
        }
    };
    if r.revision
        .as_ref()
        .is_some_and(|v| result["revision"] != *v)
        || r.list_revision
            .as_ref()
            .is_some_and(|v| result["listRevision"] != *v)
    {
        return Err("staleRevision");
    }
    let mut fallback;
    let (request, rows) = if let Some(report) = &report {
        output::report(r, report, &mut result)?;
        (r, report.rows.as_slice())
    } else {
        result["catalogueOnly"] = json!(if !s.figures_enabled {
            "disabled"
        } else if calendar.is_none() {
            "calendar"
        } else {
            "calculation"
        });
        fallback = r.clone();
        if !fallback.list.for_catalogue(calendar.is_some())
            || r.model.is_some()
            || r.provider.is_some()
        {
            result["sessions"] = Value::Null;
            return Ok(result);
        }
        (&fallback, &[][..])
    };
    result["sessions"] = list::page(request, &entries, &query.filters, rows, &hits, today)
        .map_err(|code| {
            if pending && code == "unknownReference" {
                "pendingReference"
            } else {
                code
            }
        })?;
    Ok(result)
}

// SQLite limits snippets by token count, but a single token can be arbitrarily long.
fn excerpt(text: &str) -> String {
    let first = text.find('\u{e000}').unwrap_or(0);
    let start = text[..first]
        .char_indices()
        .rev()
        .nth(99)
        .map_or(0, |(i, _)| i);
    let mut out = String::new();
    if start > 0 {
        out.push('…');
    }
    let mut chars = text[start..].chars();
    out.extend(chars.by_ref().take(400));
    if chars.next().is_some() {
        if out.rfind('\u{e000}') > out.rfind('\u{e001}') {
            out.push('\u{e001}');
        }
        out.push('…');
    }
    out
}

fn search(
    state: &AppState,
    s: &CatalogSnapshot,
    r: &Request,
    result: &mut Value,
    revision: &mut blake3::Hasher,
) -> Result<HashMap<String, String>> {
    let mut hits = HashMap::new();
    let Some(index) = state.prompt_index.as_ref().filter(|_| s.figures_enabled) else {
        result["index"] = json!({"status":"disabled"});
        return Ok(hits);
    };
    let expression = if r.list.text.trim().is_empty() {
        String::new()
    } else {
        prompt_index::expression(&r.list.text).ok_or("invalidSearch")?
    };
    match prompt_index::search(index, &s.sessions, &expression) {
        Ok(Some(response)) => {
            result["index"] = json!({
                "status":"enabled", "indexed":response.indexed,
                "total":response.total, "truncated":response.truncated,
            });
            for hit in response.results {
                revision.update(&(hit.id.len() as u64).to_le_bytes());
                revision.update(hit.id.as_bytes());
                let snippet = excerpt(&hit.snippet);
                revision.update(&(snippet.len() as u64).to_le_bytes());
                revision.update(snippet.as_bytes());
                hits.insert(hit.id, snippet);
            }
        }
        _ => result["index"] = json!({"status":"unavailable"}),
    }
    revision.update(result["index"].to_string().as_bytes());
    Ok(hits)
}
