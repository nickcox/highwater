mod analysis;
mod assets;
mod catalog;
#[cfg(test)]
mod claude_code_tests;
#[cfg(test)]
mod codex_tests;
#[cfg(test)]
mod copilot_tests;
mod error;
mod events;
mod home;
mod item_content;
mod local_origin;
mod opencode_prompts;
#[cfg(test)]
mod opencode_tests;
#[cfg(test)]
mod pi_source_tests;
mod projects;
mod prompt_index;
mod routes;
mod scan;
mod session_cache;
mod sources;
mod totals;
#[cfg(test)]
mod vscode_copilot_tests;
mod watcher;

#[cfg(test)]
fn router(state: AppState) -> axum::Router {
    routes::router(state, false)
}

use crate::{
    analysis::{AnalysisConfig, TokenizationPolicy},
    domain::Harness,
};
#[cfg(test)]
use analysis::{
    etag_for_key, pi_analysis_cache_key, AnalysisCache, AnalysisExecutor, AnalysisFlight,
    CachedResponse,
};
use analysis::{execute_analysis, AnalysisService};
#[cfg(test)]
use axum::{
    http::{header, StatusCode},
    response::IntoResponse,
};
use catalog::{ScanError, SessionCatalog};
use chrono::{DateTime, Utc};
use clap::{Args, ValueEnum};
use error::AppError;
#[cfg(test)]
use error::FlightError;
use events::{LiveAvailability, LiveState};
use scan::{FailureDisposition, ScanScheduler};
use serde::Serialize;
use std::{
    net::SocketAddr,
    path::{Path as FsPath, PathBuf},
    sync::{
        atomic::{AtomicBool, AtomicU64, Ordering},
        Arc,
    },
    time::Duration,
};
use tokio::{
    sync::{mpsc, oneshot, watch},
    task::JoinHandle,
    time::Instant,
};

#[derive(Debug, Clone, Copy, ValueEnum)]
pub(crate) enum TokenizationArg {
    Auto,
    Strict,
    Heuristic,
    Off,
}

impl From<TokenizationArg> for TokenizationPolicy {
    fn from(value: TokenizationArg) -> Self {
        match value {
            TokenizationArg::Auto => Self::Auto,
            TokenizationArg::Strict => Self::Strict,
            TokenizationArg::Heuristic => Self::Heuristic,
            TokenizationArg::Off => Self::Off,
        }
    }
}

#[derive(Args, Debug, Clone, Default)]
pub(crate) struct SourceArgs {
    /// Pi sessions folder (repeatable). Replaces the default Pi and bb folders.
    #[arg(long)]
    pub pi_root: Vec<PathBuf>,
    /// Only read session locations explicitly given on the command line.
    #[arg(long)]
    pub no_default_sources: bool,
    /// OpenCode SQLite database (repeatable). Replaces the default OpenCode databases.
    #[arg(long)]
    pub opencode_db: Vec<PathBuf>,
    /// Claude Code projects directory (repeatable). Replaces the default
    /// `$CLAUDE_CONFIG_DIR/projects` or `~/.claude/projects`.
    #[arg(long)]
    pub claude_root: Vec<PathBuf>,
    /// VS Code Copilot Chat data folder (repeatable). Use `Code/User`, `Code - Insiders/User`,
    /// or their parent folder. Replaces the default VS Code folders.
    #[arg(long)]
    pub vscode_user_dir: Vec<PathBuf>,
    /// Codex home folder (repeatable), holding `sessions` and `archived_sessions`. Replaces
    /// the default `$CODEX_HOME` or `~/.codex`.
    #[arg(long)]
    pub codex_home: Vec<PathBuf>,
    /// Copilot home folder (repeatable), holding `session-state`, for the Copilot app and
    /// CLI. Replaces the default `$COPILOT_HOME` or `~/.copilot`.
    #[arg(long)]
    pub copilot_home: Vec<PathBuf>,
}

#[derive(Args, Debug)]
pub(crate) struct ServeArgs {
    #[command(flatten)]
    pub sources: SourceArgs,
    /// Local port for the viewer. Use 0 to choose a free port.
    #[arg(long, default_value_t = 43123)]
    pub port: u16,
    /// Open the most recently changed session instead of Home when there is no view link.
    #[arg(long, env = "HIGHWATER_LATEST", value_parser = clap::builder::FalseyValueParser::new())]
    pub latest: bool,
    /// Choose how Highwater estimates token counts.
    #[arg(long, value_enum, default_value_t = TokenizationArg::Auto)]
    pub tokenization: TokenizationArg,
    #[arg(long, hide = true)]
    pub perf_diagnostics: bool,
    /// Skip Home statistics and session list figures and turn off prompt search.
    #[arg(
        long,
        env = "HIGHWATER_NO_SESSION_FIGURES",
        value_parser = clap::builder::FalseyValueParser::new()
    )]
    pub no_session_figures: bool,
    /// Resolve individual Pi, Claude Code, Codex or OpenCode threads instead of building the full list.
    #[arg(long, env = "HIGHWATER_LAZY_DISCOVERY", value_parser = clap::builder::FalseyValueParser::new())]
    pub lazy_discovery: bool,
    /// Use this SQLite file to cache session figures and store typed prompts for search.
    #[arg(long, env = "HIGHWATER_SESSION_CACHE")]
    pub session_cache: Option<PathBuf>,
    /// Read project mappings from this file instead of HIGHWATER_PROJECTS_FILE or the platform default.
    #[arg(long)]
    pub projects_file: Option<PathBuf>,
    /// Compute session figures without using a cache file.
    #[arg(long, env = "HIGHWATER_NO_SESSION_CACHE", value_parser = clap::builder::FalseyValueParser::new())]
    pub no_session_cache: bool,
    /// Disable typed prompt indexing and search.
    #[arg(long, env = "HIGHWATER_NO_PROMPT_SEARCH", value_parser = clap::builder::FalseyValueParser::new())]
    pub no_prompt_search: bool,
}

type ScanOperation =
    dyn Fn(PathBuf, Arc<AtomicBool>) -> Result<Vec<SessionFile>, ScanError> + Send + Sync;

#[derive(Clone)]
pub(crate) struct AppState {
    projects: Arc<projects::Projects>,
    catalog: Arc<SessionCatalog>,
    source_locations: Arc<[sources::SearchLocation]>,
    prompt_index: Option<prompt_index::Index>,
    live_state: watch::Sender<LiveState>,
    shutdown: watch::Sender<bool>,
    coordinator: Arc<ScanCoordinator>,
    config: AnalysisConfig,
    analysis: Arc<AnalysisService>,
}

#[derive(Debug, Default)]
struct Diagnostics {
    watch_events_received: AtomicU64,
    watch_hints_dropped: AtomicU64,
    watch_refreshes_started: AtomicU64,
    watch_refreshes_changed: AtomicU64,
    watch_refreshes_unchanged: AtomicU64,
    watch_errors: AtomicU64,
    catalogue_refresh_failures: AtomicU64,
    catalogue_refresh_retries: AtomicU64,
    catalogue_degraded_refreshes: AtomicU64,
    catalogue_sessions: AtomicU64,
    catalogue_refresh_ms: AtomicU64,
    scan_shutdown_drain_timeouts: AtomicU64,
}

#[derive(Debug)]
struct ScanCoordinator {
    controls: mpsc::Sender<ScanControl>,
    fallback: Option<Arc<watcher::WatchSignals>>,
}

type ScanWaiter = oneshot::Sender<Result<(), String>>;

enum ScanControl {
    EnsureFresh(ScanWaiter),
    RefreshIfDue(ScanWaiter),
    Shutdown,
}

impl AppState {
    async fn refresh_catalogue(&self) -> Result<(), String> {
        if self.live_state.borrow().availability == LiveAvailability::Degraded {
            return tokio::time::timeout(
                DEGRADED_SCAN_DEADLINE,
                self.coordinator.refresh(ScanControl::EnsureFresh),
            )
            .await
            .map_err(|_| "catalogue refresh timed out".to_owned())?;
        }
        if self.coordinator.fallback.is_some() {
            // Bound both queueing and waiting. A slow scan continues for other clients.
            let _ = tokio::time::timeout(
                HEALTHY_SCAN_BUDGET,
                self.coordinator.refresh(ScanControl::RefreshIfDue),
            )
            .await;
        }
        Ok(())
    }
}

impl ScanCoordinator {
    async fn refresh(&self, request: fn(ScanWaiter) -> ScanControl) -> Result<(), String> {
        let (sender, receiver) = oneshot::channel();
        self.controls
            .send(request(sender))
            .await
            .map_err(|_| "catalogue refresh is unavailable".to_owned())?;
        receiver
            .await
            .map_err(|_| "catalogue refresh is unavailable".to_owned())?
    }

    async fn shutdown(&self) {
        let _ = self.controls.send(ScanControl::Shutdown).await;
    }
}

fn single_branch(branches: &[String]) -> bool {
    branches.len() <= 1
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct SessionFile {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub(crate) first_prompt: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub(crate) git_branch: Option<String>,
    #[serde(skip_serializing_if = "single_branch")]
    pub(crate) git_branches: Vec<String>,
    pub(crate) id: String,
    #[serde(skip_serializing_if = "String::is_empty")]
    path: String,
    file_name: String,
    pub(crate) display_name: String,
    /// Only for Home fallback titles. Empty if no identifier survives the title limit.
    #[serde(skip)]
    pub(crate) fallback_id: Option<String>,
    pub(crate) working_directory: Option<String>,
    pub(crate) started_at: Option<DateTime<Utc>>,
    /// Some sources provide activity time during discovery; others need the figures worker.
    #[serde(skip)]
    last_activity_at: Option<DateTime<Utc>>,
    byte_size: Option<u64>,
    pub(crate) modified_at: Option<DateTime<Utc>>,
    pub(crate) harness: Harness,
    pub(crate) parent_reference: Option<String>,
    /// A Codex fork's nearest ancestor with a chart.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub(crate) forked_from_reference: Option<String>,
    /// A Claude Code subagent's type, from its metadata file. Omitted otherwise.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub(crate) subagent_type: Option<String>,
    #[serde(skip)]
    locator: crate::source::SessionLocator,
    #[serde(skip)]
    opencode: Option<OpenCodeListing>,
    #[serde(skip)]
    modified_nanos: Option<u128>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
struct OpenCodeListing {
    instance: u64,
    revision: u64,
    first_listed: u64,
    prompt_read: bool,
}

impl SessionFile {
    fn opencode_listing(&self) -> Option<(&FsPath, &str, OpenCodeListing)> {
        let crate::source::SessionLocator::OpenCode {
            database,
            native_id,
        } = &self.locator
        else {
            return None;
        };
        Some((database, native_id, self.opencode?))
    }

    fn carry_first_prompt(&mut self, previous: &Self) {
        if let (Some(state), Some(old)) = (&mut self.opencode, previous.opencode) {
            if self.locator == previous.locator && state.instance == old.instance {
                state.first_listed = old.first_listed;
                state.prompt_read = old.prompt_read;
                self.first_prompt.clone_from(&previous.first_prompt);
            }
        }
    }

    pub(crate) fn source_locator(&self) -> &crate::source::SessionLocator {
        &self.locator
    }
}

/// The startup line lists agents with sessions in the same order as the catalogue.
fn discovery_summary(sessions: &[SessionFile]) -> String {
    let count = |count: usize, noun: &str| {
        let count = crate::domain::grouped(count as u64);
        if count == "1" {
            format!("{count} {noun}")
        } else {
            format!("{count} {noun}s")
        }
    };
    let harnesses: Vec<String> = Harness::ALL
        .into_iter()
        .filter_map(|harness| {
            let name = harness.display_name();
            let listed = sessions.iter().filter(|session| session.harness == harness);
            let total = listed.clone().count();
            let children = listed
                .filter(|session| session.parent_reference.is_some())
                .count();
            match (total, children) {
                (0, _) => None,
                (_, 0) => Some(format!("{name}: {}", crate::domain::grouped(total as u64))),
                _ => Some(format!(
                    "{name}: {} ({})",
                    crate::domain::grouped(total as u64),
                    count(children, "child session")
                )),
            }
        })
        .collect();
    let total = format!("Discovered {}", count(sessions.len(), "session"));
    if harnesses.is_empty() {
        total
    } else {
        format!("{total}. {}", harnesses.join("; "))
    }
}

const HINT_CHANNEL_CAPACITY: usize = 256;
const HEALTHY_SCAN_BUDGET: Duration = Duration::from_secs(1);
const DEGRADED_SCAN_DEADLINE: Duration = Duration::from_secs(5);
const SCAN_SHUTDOWN_DRAIN: Duration = Duration::from_secs(2);
const ANALYSIS_CONCURRENCY_LIMIT: usize = 2;

type WatcherStarter = fn(
    &FsPath,
    mpsc::Sender<watcher::WatchHint>,
    Arc<watcher::WatchSignals>,
) -> notify::Result<watcher::WatcherHandle>;

pub(crate) async fn run(args: ServeArgs) -> Result<(), Box<dyn std::error::Error>> {
    run_with_watcher(args, watcher::start).await
}

fn configured_sources(
    args: SourceArgs,
    harness: Option<Harness>,
) -> Result<sources::SourceSet, AppError> {
    let home = std::env::home_dir().unwrap_or_default();
    let data_home = std::env::var_os("XDG_DATA_HOME")
        .map(PathBuf::from)
        .filter(|path| path.is_absolute())
        .unwrap_or_else(|| home.join(".local").join("share"));
    let claude_config_dir = std::env::var_os("CLAUDE_CONFIG_DIR")
        .map(PathBuf::from)
        .filter(|path| path.is_absolute());
    let vscode_defaults = sources::default_vscode_user_dirs(&home);
    let codex_home_env = std::env::var_os("CODEX_HOME")
        .map(PathBuf::from)
        .filter(|path| path.is_absolute());
    let copilot_home_env = std::env::var_os("COPILOT_HOME")
        .map(PathBuf::from)
        .filter(|path| path.is_absolute());
    let pi_defaults =
        sources::default_pi_roots(&home, |name| std::env::var_os(name).map(PathBuf::from));
    sources::SourceSet::configured(
        args,
        &pi_defaults,
        &home,
        &data_home,
        claude_config_dir.as_deref(),
        &vscode_defaults,
        codex_home_env.as_deref(),
        copilot_home_env.as_deref(),
        harness,
    )
}

pub(crate) fn common_source_folder(
    args: SourceArgs,
    harness: Harness,
    paths: &[&FsPath],
) -> Option<PathBuf> {
    let sources = configured_sources(args, Some(harness)).ok()?;
    let folders = match harness {
        Harness::Pi => sources.pi_roots,
        Harness::ClaudeCode => sources.claude_roots,
        Harness::VsCodeCopilot => sources.vscode_user_dirs,
        Harness::Codex => sources.codex_homes,
        Harness::Copilot => sources.copilot_homes,
        _ => return None,
    };
    folders
        .into_iter()
        .filter(|folder| paths.iter().all(|path| path.starts_with(folder)))
        .max_by_key(|folder| folder.components().count())
}

/// Every session in the configured sources, read once without watching for changes.
/// Synchronous; used by the report and session commands.
pub(crate) fn discover_sessions(
    args: SourceArgs,
) -> Result<Vec<SessionFile>, Box<dyn std::error::Error>> {
    discover(args, None)
}

pub(crate) fn discover_session_sources(
    args: SourceArgs,
    reference: &str,
) -> Result<Vec<SessionFile>, Box<dyn std::error::Error>> {
    let harness = Harness::ALL.into_iter().find(|harness| {
        reference
            .strip_prefix(harness.as_str())
            .is_some_and(|suffix| suffix.starts_with('-'))
    });
    discover(args, harness)
}

pub(crate) fn discover_harness_sources(
    args: SourceArgs,
    harness: Option<&str>,
) -> Result<Vec<SessionFile>, Box<dyn std::error::Error>> {
    let harness = harness
        .map(|name| {
            Harness::ALL
                .into_iter()
                .find(|harness| harness.as_str() == name)
                .ok_or_else(|| {
                    let values = Harness::ALL.map(Harness::as_str).join(", ");
                    format!("--harness {name}: unknown agent. Choose from {values}.")
                })
        })
        .transpose()?;
    discover(args, harness)
}

fn discover(
    args: SourceArgs,
    harness: Option<Harness>,
) -> Result<Vec<SessionFile>, Box<dyn std::error::Error>> {
    let sources = configured_sources(args, harness)?;
    let scanner = sources::MixedScanner::new(&sources, Arc::default()).with_opencode_prompts();
    let sessions = scanner.scan(Arc::new(AtomicBool::new(false)))?;
    if sessions.is_empty() {
        eprintln!("{}", sources::empty_state_text(&sources.searched));
    }
    Ok(sessions)
}

fn start_watcher_or_degraded(
    root: &FsPath,
    hint_sender: mpsc::Sender<watcher::WatchHint>,
    signals: &Arc<watcher::WatchSignals>,
    start_watcher: WatcherStarter,
) -> Option<watcher::WatcherHandle> {
    match start_watcher(root, hint_sender, Arc::clone(signals)) {
        Ok(watcher) => Some(watcher),
        Err(_) => {
            // A readable root still has useful request-driven discovery even
            // when the platform watcher cannot be installed.
            eprintln!("filesystem watcher unavailable; live discovery is degraded");
            signals.watcher_failed.store(true, Ordering::Release);
            None
        }
    }
}

fn update_folder_watches(
    folders: &mut Vec<(PathBuf, Option<watcher::WatcherHandle>)>,
    other_watches: bool,
    hints: &mpsc::Sender<watcher::WatchHint>,
    signals: &Arc<watcher::WatchSignals>,
    start: WatcherStarter,
) -> bool {
    let mut changed = false;
    folders.retain_mut(|(path, handle)| {
        let exists = path.is_dir();
        if exists == handle.is_some() {
            return true;
        }
        changed = true;
        if !exists {
            *handle = None;
            return true;
        }
        *handle = start_watcher_or_degraded(path, hints.clone(), signals, start);
        // A failed watcher stays degraded. Do not warn again on every poll.
        handle.is_some()
    });
    let watching = other_watches || folders.iter().any(|(_, handle)| handle.is_some());
    signals.no_watchers.store(!watching, Ordering::Release);
    changed
}

async fn run_with_watcher(
    args: ServeArgs,
    start_watcher: WatcherStarter,
) -> Result<(), Box<dyn std::error::Error>> {
    let address = SocketAddr::from(([127, 0, 0, 1], args.port));
    let listener = tokio::net::TcpListener::bind(address)
        .await
        .map_err(|error| port_error(args.port, &error))?;
    let source_args = args.sources;
    if args.lazy_discovery
        && (!args.no_session_figures
            || !source_args.no_default_sources
            || !source_args.copilot_home.is_empty()
            || !source_args.vscode_user_dir.is_empty()
            || (source_args.pi_root.is_empty()
                && source_args.claude_root.is_empty()
                && source_args.codex_home.is_empty()
                && source_args.opencode_db.is_empty()))
    {
        return Err("--lazy-discovery requires --no-default-sources, --no-session-figures and only explicit Pi, Claude Code, Codex or OpenCode sources".into());
    }
    let (sources, lazy) = tokio::task::spawn_blocking(move || {
        let mut sources = configured_sources(source_args, None)?;
        let lazy = if args.lazy_discovery {
            if sources.databases.is_empty() {
                sources.databases = sources::lazy::host_databases()?;
            }
            let discovery = sources::lazy::Discovery::new(&sources);
            // Do not start catalogue watchers, polling or prompt workers. Lazy
            // lookups query SQLite directly, including after WAL commits.
            sources.databases.clear();
            Some(discovery)
        } else {
            None
        };
        Ok::<_, AppError>((sources, lazy))
    })
    .await??;
    let root = sources.pi_roots.first().cloned().unwrap_or_default();
    let generation = new_generation()?;
    let diagnostics = Arc::new(Diagnostics::default());
    let signals = Arc::new(watcher::WatchSignals::default());
    let (hint_sender, hint_receiver) = mpsc::channel(HINT_CHANNEL_CAPACITY);
    let mut watchers = Vec::new();
    for root in sources.pi_roots.iter().chain(&sources.claude_roots) {
        if let Some(watcher) =
            start_watcher_or_degraded(root, hint_sender.clone(), &signals, start_watcher)
        {
            watchers.push(watcher);
        }
    }
    for database in &sources.databases {
        match watcher::start_database(database, hint_sender.clone(), Arc::clone(&signals)) {
            Ok(watcher) => watchers.push(watcher),
            Err(_) => {
                signals.watcher_failed.store(true, Ordering::Release);
            }
        }
    }
    // Watch only session folders. The parent folders also contain busy logs and databases.
    let mut folders: Vec<_> = sources
        .vscode_user_dirs
        .iter()
        .flat_map(|user| crate::vscode_copilot::discovery::session_folders(user))
        .chain(
            sources
                .codex_homes
                .iter()
                .flat_map(|home| [home.join("sessions"), home.join("archived_sessions")]),
        )
        .chain(
            sources
                .copilot_homes
                .iter()
                .map(|home| home.join("session-state")),
        )
        .map(|path| (path, None))
        .collect();
    let other_watches = !watchers.is_empty();
    update_folder_watches(
        &mut folders,
        other_watches,
        &hint_sender,
        &signals,
        start_watcher,
    );
    let scanner = Arc::new(sources::MixedScanner::new(&sources, Arc::clone(&signals)));
    let catalog = if let Some(lazy) = lazy {
        let mut catalog =
            SessionCatalog::with_figures(generation.clone(), Vec::new(), false, false);
        tokio::task::spawn_blocking(move || {
            lazy.refresh(&catalog, &AtomicBool::new(false))?;
            catalog.lazy = Some(lazy);
            Ok::<_, ScanError>(Arc::new(catalog))
        })
        .await??
    } else {
        let initial_scanner = Arc::clone(&scanner);
        let sessions = tokio::task::spawn_blocking(move || {
            initial_scanner.initial_server_scan(Arc::new(AtomicBool::new(false)))
        })
        .await??;
        diagnostics
            .catalogue_sessions
            .store(sessions.len() as u64, Ordering::Relaxed);
        println!("{}", discovery_summary(&sessions));
        if sessions.is_empty() {
            println!("{}", sources::empty_state_text(&sources.searched));
        }

        Arc::new(SessionCatalog::with_figures(
            generation.clone(),
            sessions,
            !signals.sources_degraded.load(Ordering::Acquire),
            !args.no_session_figures,
        ))
    };
    let fallback = discovery_fallback(cfg!(target_os = "macos"), &sources).then(Instant::now);
    // Only SSE streams should hold receivers, even while the server is idle.
    let (live_state, _) = watch::channel(LiveState {
        generation: generation.clone(),
        revision: 0,
        availability: if !signals.watcher_failed.load(Ordering::Acquire)
            && !signals.sources_degraded.load(Ordering::Acquire)
            && !signals.no_watchers.load(Ordering::Acquire)
        {
            LiveAvailability::Active
        } else {
            LiveAvailability::Degraded
        },
    });
    let (shutdown, _shutdown_receiver) = watch::channel(false);
    let prompt_index =
        (!args.no_session_figures && !args.no_prompt_search).then(prompt_index::Index::default);
    let totals_worker = (!args.no_session_figures).then(|| {
        let location = if args.no_session_cache {
            None
        } else {
            let location = session_cache::Location::new(&sources, args.session_cache);
            if location.is_none() {
                session_cache::unavailable("no cache directory is available");
            }
            location
        };
        tokio::spawn(totals::run(
            Arc::clone(&catalog),
            live_state.clone(),
            shutdown.subscribe(),
            totals::Storage {
                location,
                index: prompt_index.clone(),
                perf_diagnostics: args.perf_diagnostics,
                scanner: (!sources.databases.is_empty()).then(|| Arc::clone(&scanner)),
                refresh: Some((hint_sender.clone(), Arc::clone(&signals))),
            },
        ))
    });
    let (control_sender, control_receiver) = mpsc::channel(32);
    let coordinator = Arc::new(ScanCoordinator {
        controls: control_sender,
        fallback: fallback.map(|_| Arc::clone(&signals)),
    });
    let worker_catalog = Arc::clone(&catalog);
    let worker_live_state = live_state.clone();
    let worker_root = root.clone();
    let worker_diagnostics = Arc::clone(&diagnostics);
    let worker_signals = Arc::clone(&signals);
    let worker_shutdown = shutdown.subscribe();
    let worker_scanner = Arc::clone(&scanner);
    let worker = tokio::spawn(scan_worker(
        ScanWorkerContext {
            fallback,
            root: worker_root,
            catalog: worker_catalog,
            live_state: worker_live_state,
            signals: worker_signals,
            diagnostics: worker_diagnostics,
            shutdown: worker_shutdown,
            scanner: Arc::new(move |_, cancelled| worker_scanner.scan(cancelled)),
        },
        hint_receiver,
        control_receiver,
    ));

    // An open session only requests a new analysis when the catalogue revision changes.
    // Trace writes do not change the session listing, even on a full scan.
    let poll_opencode = !sources.databases.is_empty();
    let users = sources.vscode_user_dirs;
    let poller = if !poll_opencode
        && users.is_empty()
        && folders.is_empty()
        && catalog.lazy.is_none()
    {
        None
    } else {
        let mut stop = shutdown.subscribe();
        let catalog = Arc::clone(&catalog);
        let live = live_state.clone();
        let mut traces = trace_fingerprints(&users);
        Some(tokio::spawn(async move {
            let mut interval = tokio::time::interval(Duration::from_secs(2));
            interval.tick().await;
            loop {
                tokio::select! {
                    _ = stop.changed() => break,
                    _ = interval.tick() => {
                        let mut changed = false;
                        if !folders.is_empty() {
                            let hints = hint_sender.clone();
                            let watch_signals = Arc::clone(&signals);
                            // A recursive watcher may walk the entire folder when it starts.
                            (folders, changed) = tokio::task::spawn_blocking(move || {
                                let changed = update_folder_watches(
                                    &mut folders, other_watches, &hints, &watch_signals, start_watcher,
                                );
                                (folders, changed)
                            }).await.unwrap_or_else(|_| {
                                signals.watcher_failed.store(true, Ordering::Release);
                                (Vec::new(), true)
                            });
                        }
                        // OpenCode checks data_version during a scan.
                        // Retry incomplete inventories without making healthy lookups wait for a scan.
                        let retry = catalog.lazy.as_ref().is_some_and(|lazy| lazy.retry_needed.load(Ordering::Acquire));
                        if (changed || poll_opencode || retry) && hint_sender.try_send(watcher::WatchHint::Filesystem).is_err() {
                            signals.overflow.store(true, Ordering::Release);
                            signals.wake.notify_one();
                        }
                        if !users.is_empty() {
                            poll_traces(&users, &mut traces, &catalog, &live).await;
                        }
                    }
                }
            }
        }))
    };
    let perf_diagnostics = args.perf_diagnostics;
    let prompts_worker = (!sources.databases.is_empty()).then(|| {
        tokio::spawn(opencode_prompts::run(
            scanner,
            Arc::clone(&catalog),
            live_state.clone(),
            shutdown.subscribe(),
        ))
    });
    let state = AppState {
        projects: Arc::new(if args.lazy_discovery {
            projects::Projects::default()
        } else {
            projects::Projects::load(args.projects_file)
        }),
        catalog,
        source_locations: sources.searched.into(),
        prompt_index,
        live_state,
        shutdown: shutdown.clone(),
        coordinator: Arc::clone(&coordinator),
        config: AnalysisConfig {
            tokenization: args.tokenization.into(),
            perf_diagnostics,
        },
        analysis: Arc::new(if args.lazy_discovery {
            AnalysisService::lazy()
        } else {
            AnalysisService::new(Arc::new(execute_analysis))
        }),
    };
    // Use the bound port so `--port 0` still accepts its own Host header.
    let address = listener.local_addr()?;
    let app = local_origin::protect(routes::router(state, args.latest), address.port());
    // External clients discover an ephemeral port by reading this stable stdout line.
    if args.lazy_discovery {
        println!("Highwater capability: lazy-opencode-v1");
        // Older clients recognise lazy discovery only immediately before the listening line.
        println!("Highwater capability: lazy-discovery-v1");
    }
    println!("{}", listening_message(address));
    axum::serve(listener, app)
        .with_graceful_shutdown(shutdown_signal(shutdown.clone()))
        .await?;

    coordinator.shutdown().await;
    match tokio::time::timeout(SCAN_SHUTDOWN_DRAIN, worker).await {
        Ok(Ok(())) => {}
        Ok(Err(error)) => eprintln!("catalogue worker failed during shutdown: {error}"),
        Err(_) => eprintln!(
            "catalogue worker shutdown timed out; blocking catalogue work may still be running"
        ),
    }
    if let Some(totals_worker) = totals_worker {
        let _ = tokio::time::timeout(SCAN_SHUTDOWN_DRAIN, totals_worker).await;
    }
    if let Some(prompts_worker) = prompts_worker {
        let _ = tokio::time::timeout(SCAN_SHUTDOWN_DRAIN, prompts_worker).await;
    }
    if let Some(poller) = poller {
        poller.abort();
    }
    drop(watchers);
    if perf_diagnostics {
        print_diagnostics(&diagnostics);
    }
    Ok(())
}

fn port_error(port: u16, error: &std::io::Error) -> String {
    use std::io::ErrorKind;
    match error.kind() {
        ErrorKind::AddrInUse => format!("Port {port} is already in use. Is Highwater already running? Use --port to choose another."),
        ErrorKind::PermissionDenied => format!("Permission denied on port {port}. Use --port to choose an unprivileged port, such as 43123."),
        _ => format!("Could not listen on port {port}: {error}. Use --port to choose another."),
    }
}

fn listening_message(address: SocketAddr) -> String {
    format!("Listening on http://{address}")
}

async fn shutdown_signal(shutdown: watch::Sender<bool>) {
    let _ = tokio::signal::ctrl_c().await;
    shutdown.send_replace(true);
}

fn print_diagnostics(diagnostics: &Diagnostics) {
    eprintln!(
        "live_updates_perf watch_events_received={} watch_hints_dropped={} watch_refreshes_started={} watch_refreshes_changed={} watch_refreshes_unchanged={} watch_errors={} catalogue_refresh_failures={} catalogue_refresh_retries={} catalogue_degraded_refreshes={} catalogue_sessions={} catalogue_refresh_ms={} scan_shutdown_drain_timeouts={}",
        diagnostics.watch_events_received.load(Ordering::Relaxed),
        diagnostics.watch_hints_dropped.load(Ordering::Relaxed),
        diagnostics.watch_refreshes_started.load(Ordering::Relaxed),
        diagnostics.watch_refreshes_changed.load(Ordering::Relaxed),
        diagnostics.watch_refreshes_unchanged.load(Ordering::Relaxed),
        diagnostics.watch_errors.load(Ordering::Relaxed),
        diagnostics.catalogue_refresh_failures.load(Ordering::Relaxed),
        diagnostics.catalogue_refresh_retries.load(Ordering::Relaxed),
        diagnostics.catalogue_degraded_refreshes.load(Ordering::Relaxed),
        diagnostics.catalogue_sessions.load(Ordering::Relaxed),
        diagnostics.catalogue_refresh_ms.load(Ordering::Relaxed),
        diagnostics
            .scan_shutdown_drain_timeouts
            .load(Ordering::Relaxed),
    );
}

fn new_generation() -> Result<String, AppError> {
    let mut bytes = [0_u8; 16];
    getrandom::fill(&mut bytes).map_err(|error| AppError::Message(error.to_string()))?;
    Ok(bytes.iter().map(|byte| format!("{byte:02x}")).collect())
}

async fn wait_for_scan<T>(
    active: &mut Option<JoinHandle<Result<T, ScanError>>>,
) -> Result<T, ScanError> {
    let handle = active
        .as_mut()
        .expect("wait_for_scan called without an active scan");
    match handle.await {
        Ok(result) => result,
        Err(error) => Err(ScanError::Transient(format!(
            "catalogue scan task failed: {error}"
        ))),
    }
}

fn publish_live_state(
    catalog: &SessionCatalog,
    live_state: &watch::Sender<LiveState>,
    availability: LiveAvailability,
) {
    if let Ok(snapshot) = catalog.snapshot() {
        live_state.send_modify(|state| {
            state.revision = state.revision.max(snapshot.revision);
            state.availability = availability;
        });
    }
}

fn trace_fingerprints(users: &[PathBuf]) -> Vec<Option<[u8; 32]>> {
    use crate::vscode_copilot::traces::{database_in, settled_fingerprint};
    users
        .iter()
        .map(|user| settled_fingerprint(&database_in(user)))
        .collect()
}

async fn poll_traces(
    users: &[PathBuf],
    previous: &mut [Option<[u8; 32]>],
    catalog: &SessionCatalog,
    live: &watch::Sender<LiveState>,
) {
    let dirs = users.to_vec();
    let Ok(current) = tokio::task::spawn_blocking(move || trace_fingerprints(&dirs)).await else {
        return;
    };
    // Remember the last settled value for each user. A recent file at startup
    // has no previous value, so its first settled value also notifies clients.
    let mut changed = false;
    for (last, next) in previous.iter_mut().zip(current) {
        if next.is_some() && *last != next {
            *last = next;
            changed = true;
        }
    }
    if changed {
        if let Ok(revision) = catalog.traces_changed() {
            publish_revision(live, revision);
        }
    }
}

fn publish_revision(live_state: &watch::Sender<LiveState>, revision: u64) {
    // Leave availability to the scan worker and never move the revision backwards.
    live_state.send_if_modified(|state| {
        if state.revision >= revision {
            return false;
        }
        state.revision = revision;
        true
    });
}

fn handle_scan_failure(
    scheduler: &mut ScanScheduler,
    diagnostics: &Diagnostics,
    catalog: &SessionCatalog,
    live_state: &watch::Sender<LiveState>,
    waiters: &mut Vec<ScanWaiter>,
    message: String,
) {
    diagnostics
        .catalogue_refresh_failures
        .fetch_add(1, Ordering::Relaxed);
    match scheduler.scan_failed(Instant::now()) {
        FailureDisposition::Retry { .. } => {
            diagnostics
                .catalogue_refresh_retries
                .fetch_add(1, Ordering::Relaxed);
        }
        FailureDisposition::Exhausted => {
            diagnostics
                .catalogue_degraded_refreshes
                .fetch_add(1, Ordering::Relaxed);
            publish_live_state(catalog, live_state, LiveAvailability::Degraded);
            for waiter in waiters.drain(..) {
                let _ = waiter.send(Err(message.clone()));
            }
        }
    }
}

async fn drain_active_scan<T>(
    active: &mut Option<JoinHandle<Result<T, ScanError>>>,
    diagnostics: &Diagnostics,
) {
    drain_active_scan_with_timeout(active, diagnostics, SCAN_SHUTDOWN_DRAIN).await;
}

async fn drain_active_scan_with_timeout<T>(
    active: &mut Option<JoinHandle<Result<T, ScanError>>>,
    diagnostics: &Diagnostics,
    timeout_duration: Duration,
) {
    if active.is_none() {
        return;
    }
    match tokio::time::timeout(timeout_duration, wait_for_scan(active)).await {
        Ok(Ok(_)) => {}
        Ok(Err(error)) => {
            eprintln!("catalogue scan failed while draining during shutdown: {error}");
        }
        Err(_) => {
            diagnostics
                .scan_shutdown_drain_timeouts
                .fetch_add(1, Ordering::Relaxed);
            eprintln!(
                "catalogue scan shutdown drain timed out; blocking catalogue work may still be running"
            );
        }
    }
}

fn discovery_fallback(macos: bool, sources: &sources::SourceSet) -> bool {
    macos
        && sources.databases.is_empty()
        && [
            &sources.pi_roots,
            &sources.claude_roots,
            &sources.codex_homes,
            &sources.copilot_homes,
            &sources.vscode_user_dirs,
        ]
        .iter()
        .any(|paths| !paths.is_empty())
}

struct ScanWorkerContext {
    fallback: Option<Instant>,
    root: PathBuf,
    catalog: Arc<SessionCatalog>,
    live_state: watch::Sender<LiveState>,
    signals: Arc<watcher::WatchSignals>,
    diagnostics: Arc<Diagnostics>,
    shutdown: watch::Receiver<bool>,
    scanner: Arc<ScanOperation>,
}

async fn scan_worker(
    context: ScanWorkerContext,
    mut hints: mpsc::Receiver<watcher::WatchHint>,
    mut controls: mpsc::Receiver<ScanControl>,
) {
    let ScanWorkerContext {
        fallback,
        root,
        catalog,
        live_state,
        signals,
        diagnostics,
        mut shutdown,
        scanner,
    } = context;
    let cancelled = Arc::new(AtomicBool::new(false));
    enum ScanResult {
        Eager(Vec<SessionFile>),
        Lazy { changed: bool },
    }
    let mut active: Option<JoinHandle<Result<ScanResult, ScanError>>> = None;
    let mut scheduler = ScanScheduler::new(true);
    if let Some(installed) = fallback {
        scheduler.enable_fallback(installed);
        if live_state.borrow().availability == LiveAvailability::Degraded {
            scheduler.sources_failed();
        }
    }
    let mut waiters: Vec<ScanWaiter> = Vec::new();

    loop {
        if *shutdown.borrow() {
            scheduler.shutdown();
            cancelled.store(true, Ordering::Release);
            for waiter in waiters.drain(..) {
                let _ = waiter.send(Err("catalogue refresh is shutting down".into()));
            }
            drain_active_scan(&mut active, &diagnostics).await;
            break;
        }
        waiters.retain(|waiter| !waiter.is_closed());
        let received = signals.received.swap(0, Ordering::AcqRel);
        if received > 0 {
            diagnostics
                .watch_events_received
                .fetch_add(received, Ordering::Relaxed);
        }
        let dropped = signals.dropped.swap(0, Ordering::AcqRel);
        if dropped > 0 {
            diagnostics
                .watch_hints_dropped
                .fetch_add(dropped, Ordering::Relaxed);
            scheduler.hint(Instant::now());
        }
        if signals.overflow.swap(false, Ordering::AcqRel) {
            scheduler.hint(Instant::now());
        }
        if signals.watcher_failed.swap(false, Ordering::AcqRel) {
            diagnostics.watch_errors.fetch_add(1, Ordering::Relaxed);
            if scheduler.watcher_failed() {
                publish_live_state(&catalog, &live_state, LiveAvailability::Degraded);
            }
        }

        // Recheck demand after every wake, including an expired subscriber timer.
        let now = Instant::now();
        if scheduler.refresh_due(now) && live_state.receiver_count() > 0 {
            scheduler.request(now, active.is_some());
        }
        if scheduler.try_start(now, active.is_some()) {
            diagnostics
                .watch_refreshes_started
                .fetch_add(1, Ordering::Relaxed);
            let scan_root = root.clone();
            let scan_cancelled = Arc::clone(&cancelled);
            let scan_operation = Arc::clone(&scanner);
            let scan_catalog = Arc::clone(&catalog);
            active = Some(tokio::spawn(async move {
                match tokio::task::spawn_blocking(move || {
                    if let Some(lazy) = &scan_catalog.lazy {
                        lazy.refresh(&scan_catalog, &scan_cancelled)
                            .map(|changed| ScanResult::Lazy { changed })
                    } else {
                        scan_operation(scan_root, scan_cancelled).map(ScanResult::Eager)
                    }
                })
                .await
                {
                    Ok(result) => result,
                    Err(error) => Err(ScanError::Transient(format!(
                        "catalogue scan task failed: {error}"
                    ))),
                }
            }));
        }

        let next_deadline =
            scheduler.worker_deadline(active.is_some(), live_state.receiver_count() > 0);
        let mut timer = Box::pin(async move {
            match next_deadline {
                Some(deadline) => {
                    tokio::time::sleep_until(deadline).await;
                }
                None => std::future::pending::<()>().await,
            }
        });
        let active_result = async {
            if active.is_some() {
                Some(wait_for_scan(&mut active).await)
            } else {
                std::future::pending().await
            }
        };

        tokio::select! {
            biased;
            result = active_result => {
                active = None;
                let elapsed = scheduler
                    .scan_started_at()
                    .map(|started| started.elapsed().as_millis() as u64)
                    .unwrap_or_default();
                diagnostics.catalogue_refresh_ms.fetch_add(elapsed, Ordering::Relaxed);
                if *shutdown.borrow() {
                    scheduler.shutdown();
                    cancelled.store(true, Ordering::Release);
                    for waiter in waiters.drain(..) {
                        let _ = waiter.send(Err("catalogue refresh is shutting down".into()));
                    }
                    break;
                }
                match result.expect("active scan result") {
                    Ok(scan) => {
                        let installed = match scan {
                            ScanResult::Lazy { changed } => Ok(changed),
                            ScanResult::Eager(sessions) => {
                                diagnostics.catalogue_sessions.store(sessions.len() as u64, Ordering::Relaxed);
                                catalog.install(sessions, !signals.sources_degraded.load(Ordering::Acquire))
                            }
                        };
                        match installed {
                            Ok(changed) => {
                                if changed {
                                    diagnostics.watch_refreshes_changed.fetch_add(1, Ordering::Relaxed);
                                } else {
                                    diagnostics.watch_refreshes_unchanged.fetch_add(1, Ordering::Relaxed);
                                }
                                scheduler.scan_succeeded(changed);
                                if signals.sources_degraded.load(Ordering::Acquire)
                                    || signals.no_watchers.load(Ordering::Acquire)
                                {
                                    scheduler.sources_failed();
                                }
                                let availability = if scheduler.is_degraded() {
                                    LiveAvailability::Degraded
                                } else {
                                    LiveAvailability::Active
                                };
                                // Source health can recover even when retained
                                // metadata is unchanged. Avoid redundant status
                                // broadcasts for an ongoing partial failure.
                                if changed || live_state.borrow().availability != availability {
                                    publish_live_state(&catalog, &live_state, availability);
                                }
                                for waiter in waiters.drain(..) {
                                    let _ = waiter.send(Ok(()));
                                }
                            }
                            Err(error) => handle_scan_failure(
                                &mut scheduler,
                                &diagnostics,
                                &catalog,
                                &live_state,
                                &mut waiters,
                                error.to_string(),
                            ),
                        }
                    }
                    Err(ScanError::Cancelled) => break,
                    Err(error) => handle_scan_failure(
                        &mut scheduler,
                        &diagnostics,
                        &catalog,
                        &live_state,
                        &mut waiters,
                        error.to_string(),
                    ),
                }
            }
            shutdown_result = shutdown.changed() => {
                if shutdown_result.is_err() || *shutdown.borrow_and_update() {
                    scheduler.shutdown();
                    cancelled.store(true, Ordering::Release);
                    for waiter in waiters.drain(..) {
                        let _ = waiter.send(Err("catalogue refresh is shutting down".into()));
                    }
                    drain_active_scan(&mut active, &diagnostics).await;
                    break;
                }
            }
            control = controls.recv() => {
                match control {
                    Some(ScanControl::RefreshIfDue(waiter)) => {
                        // A busy HTTP queue can keep winning over hints and timers.
                        // Process one queued hint before checking expired deadlines,
                        // so a simultaneous edit can extend the debounce window.
                        let now = Instant::now();
                        if let Ok(watcher::WatchHint::Filesystem) = hints.try_recv() {
                            scheduler.hint(now);
                        }
                        scheduler.timer(now);
                        if scheduler.refresh_due(now) {
                            waiters.push(waiter);
                            scheduler.request(now, active.is_some());
                        } else {
                            let _ = waiter.send(Ok(()));
                        }
                    }
                    Some(ScanControl::EnsureFresh(waiter)) => {
                        waiters.push(waiter);
                        let degraded = scheduler.is_degraded();
                        scheduler.request(Instant::now(), active.is_some());
                        if degraded {
                            diagnostics
                                .catalogue_degraded_refreshes
                                .fetch_add(1, Ordering::Relaxed);
                        }
                    }
                    Some(ScanControl::Shutdown) | None => {
                        scheduler.shutdown();
                        cancelled.store(true, Ordering::Release);
                        for waiter in waiters.drain(..) {
                            let _ = waiter.send(Err("catalogue refresh is shutting down".into()));
                        }
                        drain_active_scan(&mut active, &diagnostics).await;
                        break;
                    }
                }
            }
            Some(hint) = hints.recv() => {
                match hint {
                    watcher::WatchHint::Filesystem => scheduler.hint(Instant::now()),
                }
            }
            _ = signals.wake.notified() => {}
            _ = &mut timer => scheduler.timer(Instant::now()),
        }
    }
}

#[cfg(test)]
mod tests;
