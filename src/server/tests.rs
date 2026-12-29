mod fallback;
use super::*;
use crate::{analysis::analyze, api::Analysis, domain::SourceError, pi};
use futures_util::StreamExt;
use std::{
    fs as std_fs,
    sync::{
        atomic::{AtomicBool, AtomicU64, AtomicUsize, Ordering},
        Condvar, Mutex,
    },
    time::Duration,
};
use tower::ServiceExt;

#[tokio::test]
async fn source_locations_lists_paths_and_help_without_caching() {
    let root = tempfile::tempdir().unwrap();
    let sources = configured_sources(
        SourceArgs {
            pi_root: vec![root.path().into()],
            no_default_sources: true,
            ..Default::default()
        },
        None,
    )
    .unwrap();
    let mut state = test_state(
        fixture_session("fixture.jsonl", "fixture.jsonl"),
        AnalysisConfig {
            tokenization: TokenizationPolicy::Off,
            perf_diagnostics: false,
        },
        Arc::default(),
    );
    state.source_locations = sources.searched.into();
    let response = router(state)
        .oneshot(
            axum::http::Request::get("/api/source-locations")
                .body(axum::body::Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::OK);
    assert_eq!(
        response.headers()[header::CACHE_CONTROL],
        "private, no-store"
    );
    let bytes = axum::body::to_bytes(response.into_body(), usize::MAX)
        .await
        .unwrap();
    let json: serde_json::Value = serde_json::from_slice(&bytes).unwrap();
    assert_eq!(
        json["helpUrl"],
        concat!(env!("CARGO_PKG_REPOSITORY"), "/#run")
    );
    let locations = json["locations"].as_array().unwrap();
    assert_eq!(locations.len(), Harness::ALL.len());
    assert_eq!(
        locations[0],
        serde_json::json!({"label": "Pi", "option": "--pi-root", "paths": [root.path().display().to_string()]})
    );
    assert!(locations[1..]
        .iter()
        .all(|location| location["paths"] == serde_json::json!([])));
}

#[test]
fn listening_stdout_line_is_stable_for_external_clients() {
    assert_eq!(
        listening_message(SocketAddr::from(([127, 0, 0, 1], 43123))),
        "Listening on http://127.0.0.1:43123"
    );
}

fn fixture_session(path: impl Into<String>, file_name: impl Into<String>) -> SessionFile {
    let path = path.into();
    let locator = crate::source::SessionLocator::File(crate::source::FileLocator {
        path: PathBuf::from(&path),
        reader: crate::source::FileReader::Pi,
    });
    fixture_session_with_locator(locator, path, file_name.into())
}

fn fixture_session_with_locator(
    locator: crate::source::SessionLocator,
    path: String,
    file_name: String,
) -> SessionFile {
    SessionFile {
        git_branch: None,
        git_branches: Vec::new(),
        first_prompt: None,
        id: file_name.clone(),
        path,
        file_name,
        display_name: "fixture".into(),
        fallback_id: None,
        working_directory: None,
        started_at: None,
        last_activity_at: None,
        byte_size: Some(1),
        modified_at: None,
        harness: locator.harness(),
        parent_reference: None,
        forked_from_reference: None,
        subagent_type: None,
        locator,
        opencode: None,
        modified_nanos: None,
    }
}

#[test]
fn opencode_figures_stay_visible_until_the_new_revision_is_read() {
    use super::totals::{SessionTotals, TotalKey};
    use crate::session_totals::SessionCalls;

    let mut session = opencode_session("session");
    let key = TotalKey::of(&session).unwrap();
    let catalog = SessionCatalog::new("test".into(), vec![session.clone()], true);
    let figures = |count| SessionTotals {
        calls: Some(SessionCalls {
            count,
            peak_input: None,
            models: Vec::new(),
        }),
        cost: None,
        last_activity_ms: None,
    };
    catalog
        .install_worker_batch(vec![(key, figures(1), true)], false)
        .unwrap();
    for revision in [2, 3] {
        session.opencode.as_mut().unwrap().revision = revision;
        catalog.install(vec![session.clone()], true).unwrap();
        let snapshot = catalog.snapshot().unwrap();
        assert!(!snapshot.has_exact_figures());
        assert_eq!(
            snapshot.figures(&TotalKey::of(&session).unwrap()),
            Some(&figures(1))
        );
    }
    let current = TotalKey::of(&session).unwrap();
    catalog
        .install_worker_batch(vec![(current.clone(), figures(2), true)], false)
        .unwrap();
    let snapshot = catalog.snapshot().unwrap();
    assert!(!snapshot.has_previous_figures());
    assert_eq!(snapshot.figures(&current), Some(&figures(2)));

    let listing = session.opencode.as_mut().unwrap();
    listing.revision = 4;
    listing.instance += 1;
    catalog.install(vec![session.clone()], true).unwrap();
    assert!(catalog
        .snapshot()
        .unwrap()
        .figures(&TotalKey::of(&session).unwrap())
        .is_none());
}

#[test]
fn failed_opencode_prompt_batch_preserves_indexed_text() {
    let sessions = [opencode_session("session"), opencode_session("new")];
    let database = FsPath::new("synthetic.db");
    let index = prompt_index::Index::default();
    let cache = session_cache::Cache::in_memory(&index).unwrap();
    cache
        .replace_database(
            database,
            &[("session".into(), "synthetic prompt".into())],
            false,
        )
        .unwrap();
    cache
        .replace_database(
            database,
            &[
                ("session".into(), String::new()),
                ("new".into(), String::new()),
            ],
            true,
        )
        .unwrap();
    let found = search_json(&index, &sessions, "synthetic");
    assert_eq!(found["indexed"], 2);
    assert_eq!(found["results"].as_array().unwrap().len(), 1);
    assert_eq!(found["results"][0]["id"], "session");

    cache
        .replace_database(database, &[("new".into(), "synthetic retry".into())], false)
        .unwrap();
    let found = search_json(&index, &sessions, "synthetic");
    assert_eq!(found["indexed"], 1);
    assert_eq!(found["results"].as_array().unwrap().len(), 1);
    assert_eq!(found["results"][0]["id"], "new");
}

#[tokio::test]
async fn writer_search_is_pending_for_a_missing_database_and_fails_for_a_broken_one() {
    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().join("cache.db");
    let logs = dir.path().join("logs");
    std_fs::create_dir(&logs).unwrap();
    let sources = configured_sources(
        SourceArgs {
            pi_root: vec![logs],
            no_default_sources: true,
            ..Default::default()
        },
        None,
    )
    .unwrap();
    let location = session_cache::Location::new(&sources, Some(path.clone())).unwrap();
    let index = prompt_index::Index::default();
    let writer = session_cache::Cache::open(location, Some(&index)).unwrap();
    assert!(writer.is_disk());
    let mut state = test_state(
        opencode_session("synthetic"),
        AnalysisConfig {
            tokenization: TokenizationPolicy::Off,
            perf_diagnostics: false,
        },
        Arc::default(),
    );
    state.prompt_index = Some(index);
    let app = router(state);
    let search = || {
        app.clone().oneshot(
            axum::http::Request::get("/api/sessions/search?q=question")
                .body(axum::body::Body::empty())
                .unwrap(),
        )
    };
    // Keep the writer's published disk backend, but close SQLite before replacing files.
    drop(writer);
    std_fs::remove_file(&path).unwrap();
    let pending = search().await.unwrap();
    assert_eq!(pending.status(), StatusCode::OK);
    let bytes = axum::body::to_bytes(pending.into_body(), usize::MAX)
        .await
        .unwrap();
    assert_eq!(
        serde_json::from_slice::<serde_json::Value>(&bytes).unwrap(),
        serde_json::json!({"indexed": 0, "total": 1, "truncated": false, "results": []})
    );
    std_fs::write(path, b"not a Highwater database").unwrap();
    assert_eq!(
        search().await.unwrap().status(),
        StatusCode::INTERNAL_SERVER_ERROR
    );
}

pub(super) fn search_json(
    index: &prompt_index::Index,
    sessions: &[SessionFile],
    query: &str,
) -> serde_json::Value {
    serde_json::to_value(
        prompt_index::search(index, sessions, query)
            .unwrap()
            .unwrap(),
    )
    .unwrap()
}

pub(super) fn opencode_session(id: &str) -> SessionFile {
    let mut session = fixture_session_with_locator(
        crate::source::SessionLocator::OpenCode {
            database: "synthetic.db".into(),
            native_id: id.into(),
        },
        String::new(),
        id.into(),
    );
    session.byte_size = None;
    session.opencode = Some(OpenCodeListing {
        instance: 1,
        revision: 1,
        first_listed: 1,
        prompt_read: false,
    });
    session
}

fn request(file_name: &str) -> axum::http::Request<axum::body::Body> {
    axum::http::Request::builder()
        .uri(format!("/api/sessions/{file_name}/analysis"))
        .body(axum::body::Body::empty())
        .expect("request")
}

fn canonical_request(path: &FsPath) -> axum::http::Request<axum::body::Body> {
    let encoded = path.to_string_lossy().replace('/', "%2F");
    request(&encoded)
}

fn test_state(
    session: SessionFile,
    config: AnalysisConfig,
    analysis_cache: Arc<Mutex<AnalysisCache>>,
) -> AppState {
    test_state_with_executor(
        vec![session],
        config,
        analysis_cache,
        Arc::new(execute_analysis),
    )
}

pub(super) fn test_state_with_executor(
    sessions: Vec<SessionFile>,
    config: AnalysisConfig,
    analysis_cache: Arc<Mutex<AnalysisCache>>,
    analysis_executor: Arc<AnalysisExecutor>,
) -> AppState {
    let generation = "0123456789abcdef0123456789abcdef".to_owned();
    let catalog = Arc::new(SessionCatalog::new(generation.clone(), sessions, true));
    let (live_state, _receiver) = watch::channel(LiveState {
        generation,
        revision: 0,
        availability: LiveAvailability::Active,
    });
    let (shutdown, _shutdown_receiver) = watch::channel(false);
    let (controls, _control_receiver) = mpsc::channel(1);
    AppState {
        projects: Arc::default(),
        source_locations: Arc::default(),
        prompt_index: None,
        catalog,
        live_state,
        shutdown,
        coordinator: Arc::new(ScanCoordinator {
            controls,
            fallback: None,
        }),
        config,
        analysis: Arc::new(AnalysisService::with_state(
            analysis_cache,
            analysis_executor,
        )),
    }
}

#[derive(Default)]
struct BlockingGate {
    released: Mutex<bool>,
    changed: Condvar,
}

impl BlockingGate {
    fn wait(&self) {
        let mut released = self.released.lock().expect("gate");
        while !*released {
            released = self.changed.wait(released).expect("gate");
        }
    }

    fn release(&self) {
        *self.released.lock().expect("gate") = true;
        self.changed.notify_all();
    }
}

struct GateGuard(Arc<BlockingGate>);

impl Drop for GateGuard {
    fn drop(&mut self) {
        self.0.release();
    }
}

fn blocking_gate() -> (Arc<BlockingGate>, GateGuard) {
    let gate = Arc::new(BlockingGate::default());
    (Arc::clone(&gate), GateGuard(gate))
}

struct ScanHarness {
    live_state: watch::Sender<LiveState>,
    catalog: Arc<SessionCatalog>,
    shutdown: watch::Sender<bool>,
    controls: mpsc::Sender<ScanControl>,
    hints: mpsc::Sender<watcher::WatchHint>,
    signals: Arc<watcher::WatchSignals>,
    diagnostics: Arc<Diagnostics>,
    worker: JoinHandle<()>,
}

fn scan_harness(scanner: Arc<ScanOperation>) -> ScanHarness {
    worker_harness(scanner, Arc::default(), None)
}

fn worker_harness(
    scanner: Arc<ScanOperation>,
    signals: Arc<watcher::WatchSignals>,
    fallback: Option<Instant>,
) -> ScanHarness {
    let generation = "0123456789abcdef0123456789abcdef".to_owned();
    let catalog = Arc::new(SessionCatalog::new(generation.clone(), Vec::new(), true));
    let (live_state, _live_receiver) = watch::channel(LiveState {
        generation,
        revision: 0,
        availability: LiveAvailability::Active,
    });
    let (shutdown, shutdown_receiver) = watch::channel(false);
    let (hints, hint_receiver) = mpsc::channel(32);
    let (controls, control_receiver) = mpsc::channel(32);
    let diagnostics = Arc::new(Diagnostics::default());
    let worker = tokio::spawn(scan_worker(
        ScanWorkerContext {
            fallback,
            root: PathBuf::from("."),
            catalog: Arc::clone(&catalog),
            live_state: live_state.clone(),
            signals: Arc::clone(&signals),
            diagnostics: Arc::clone(&diagnostics),
            shutdown: shutdown_receiver,
            scanner,
        },
        hint_receiver,
        control_receiver,
    ));
    ScanHarness {
        live_state,
        catalog,
        shutdown,
        controls,
        hints,
        signals,
        diagnostics,
        worker,
    }
}

async fn wait_for_invocations(counter: &AtomicUsize, expected: usize) {
    tokio::time::timeout(Duration::from_secs(5), async {
        while counter.load(Ordering::SeqCst) < expected {
            tokio::task::yield_now().await;
        }
    })
    .await
    .unwrap_or_else(|_| panic!("executor did not reach {expected} invocations"));
}

async fn wait_for_counter(counter: &AtomicU64, expected: u64) {
    tokio::time::timeout(Duration::from_secs(3), async {
        while counter.load(Ordering::Acquire) < expected {
            tokio::task::yield_now().await;
        }
    })
    .await
    .unwrap_or_else(|_| panic!("counter did not reach {expected}"));
}

async fn stop_scan_harness(mut harness: ScanHarness) {
    harness.shutdown.send_replace(true);
    tokio::time::timeout(Duration::from_secs(3), &mut harness.worker)
        .await
        .expect("scan worker shutdown")
        .expect("scan worker task");
}

async fn next_sse_event(stream: &mut axum::body::BodyDataStream) -> String {
    let data = tokio::time::timeout(Duration::from_secs(5), stream.next())
        .await
        .expect("SSE event readiness")
        .expect("SSE stream event")
        .expect("SSE body event");
    String::from_utf8(data.to_vec()).expect("SSE UTF-8")
}

async fn wait_for_flight_receivers(state: &AppState, expected: usize) {
    tokio::time::timeout(Duration::from_secs(5), async {
        loop {
            let receivers = state
                .analysis
                .state
                .lock()
                .expect("analysis state")
                .flights
                .values()
                .next()
                .map(|flight| flight.result.receiver_count())
                .unwrap_or(0);
            if receivers >= expected {
                return;
            }
            tokio::task::yield_now().await;
        }
    })
    .await
    .unwrap_or_else(|_| panic!("flight did not reach {expected} receivers"));
}

async fn response_body(response: axum::response::Response) -> Vec<u8> {
    axum::body::to_bytes(response.into_body(), usize::MAX)
        .await
        .expect("response body")
        .to_vec()
}

fn cached_response(analysis: &Analysis) -> Arc<CachedResponse> {
    let body = serde_json::to_vec(analysis).expect("analysis JSON");
    Arc::new(CachedResponse {
        body: bytes::Bytes::from(body),
        etag: "\"test\"".into(),
        cacheable: true,
    })
}

fn sized_response(size: usize) -> Arc<CachedResponse> {
    Arc::new(CachedResponse {
        body: bytes::Bytes::from(vec![b'x'; size]),
        etag: "\"test\"".into(),
        cacheable: true,
    })
}

#[test]
fn filesystem_hints_set_a_bounded_debounce_window() {
    let start = Instant::now();
    let mut scheduler = ScanScheduler::new(true);
    scheduler.hint(start);
    assert_eq!(
        scheduler.next_deadline(),
        Some(start + scan::DEBOUNCE_QUIET)
    );
    scheduler.hint(start + Duration::from_millis(100));
    assert_eq!(
        scheduler.next_deadline(),
        Some(start + Duration::from_millis(300))
    );
    scheduler.timer(start + Duration::from_millis(300));
    assert!(scheduler.try_start(start + Duration::from_millis(300), false));
}

#[test]
fn a_session_folder_removed_between_polls_is_watched_again_when_recreated() {
    let home = tempfile::tempdir().unwrap();
    let path = home.path().canonicalize().unwrap().join("sessions");
    let mut folders = vec![(path.clone(), None)];
    let (hints, _receiver) = mpsc::channel(8);
    let signals = Arc::new(watcher::WatchSignals::default());
    let mut poll = || update_folder_watches(&mut folders, false, &hints, &signals, watcher::start);
    for _ in 0..2 {
        std::fs::create_dir(&path).unwrap();
        assert!(poll());
        assert!(!signals.no_watchers.load(Ordering::Acquire));
        assert!(!poll());
        std::fs::remove_dir(&path).unwrap();
        assert!(poll());
        assert!(signals.no_watchers.load(Ordering::Acquire));
    }
}

#[tokio::test]
async fn successful_scans_stay_degraded_until_a_watcher_starts() {
    let harness = scan_harness(Arc::new(|_, _| Ok(Vec::new())));
    let coordinator = ScanCoordinator {
        controls: harness.controls.clone(),
        fallback: None,
    };
    harness.signals.no_watchers.store(true, Ordering::Release);
    coordinator.refresh(ScanControl::EnsureFresh).await.unwrap();
    assert_eq!(
        harness.live_state.borrow().availability,
        LiveAvailability::Degraded
    );
    harness.signals.no_watchers.store(false, Ordering::Release);
    coordinator.refresh(ScanControl::EnsureFresh).await.unwrap();
    assert_eq!(
        harness.live_state.borrow().availability,
        LiveAvailability::Active
    );
    stop_scan_harness(harness).await;
}

#[tokio::test(flavor = "multi_thread", worker_threads = 2)]
async fn scan_worker_coalesces_active_hints_and_overflow_into_one_follow_up() {
    let invocations = Arc::new(AtomicU64::new(0));
    let first_scan = Arc::new(AtomicBool::new(true));
    let (gate, _guard) = blocking_gate();
    let scanner: Arc<ScanOperation> = {
        let invocations = Arc::clone(&invocations);
        let first_scan = Arc::clone(&first_scan);
        let gate = Arc::clone(&gate);
        Arc::new(move |_, _| {
            invocations.fetch_add(1, Ordering::Release);
            if first_scan.swap(false, Ordering::AcqRel) {
                gate.wait();
            }
            Ok(vec![fixture_session("test.jsonl", "test.jsonl")])
        })
    };
    let harness = scan_harness(scanner);
    let (waiter, response) = oneshot::channel();
    harness
        .controls
        .send(ScanControl::EnsureFresh(waiter))
        .await
        .expect("scan worker control");
    wait_for_counter(&invocations, 1).await;

    for _ in 0..3 {
        harness
            .hints
            .send(watcher::WatchHint::Filesystem)
            .await
            .expect("filesystem hint");
    }
    harness.signals.overflow.store(true, Ordering::Release);
    harness.signals.wake.notify_one();
    gate.release();

    assert!(matches!(response.await.expect("refresh waiter"), Ok(())));
    wait_for_counter(&invocations, 2).await;
    tokio::time::sleep(Duration::from_millis(50)).await;
    assert_eq!(invocations.load(Ordering::Acquire), 2);
    stop_scan_harness(harness).await;
}

#[tokio::test(flavor = "multi_thread", worker_threads = 2)]
async fn scan_worker_retries_catalogue_install_failures_and_wakes_waiters() {
    let scanner: Arc<ScanOperation> = Arc::new(|_, _| Ok(Vec::new()));
    let harness = scan_harness(scanner);
    harness.catalog.poison_for_test();

    let (waiter, response) = oneshot::channel();
    harness
        .controls
        .send(ScanControl::EnsureFresh(waiter))
        .await
        .expect("scan worker control");
    let result = tokio::time::timeout(Duration::from_secs(3), response)
        .await
        .expect("install failure waiter timeout")
        .expect("install failure waiter channel");
    assert!(result.is_err());
    assert_eq!(
        harness
            .diagnostics
            .catalogue_refresh_failures
            .load(Ordering::Acquire),
        scan::RETRY_DELAYS.len() as u64 + 1
    );
    assert_eq!(
        harness
            .diagnostics
            .catalogue_refresh_retries
            .load(Ordering::Acquire),
        scan::RETRY_DELAYS.len() as u64
    );
    stop_scan_harness(harness).await;
}

#[tokio::test]
async fn shutdown_drain_timeout_is_reported_without_claiming_completion() {
    let diagnostics = Diagnostics::default();
    let mut active = Some(tokio::spawn(async {
        std::future::pending::<Result<Vec<SessionFile>, ScanError>>().await
    }));
    drain_active_scan_with_timeout(&mut active, &diagnostics, Duration::ZERO).await;
    assert_eq!(
        diagnostics
            .scan_shutdown_drain_timeouts
            .load(Ordering::Acquire),
        1
    );
    drop(active);
}

#[tokio::test(flavor = "multi_thread", worker_threads = 2)]
async fn scan_worker_shutdown_race_does_not_install_completed_scan() {
    let first_scan = Arc::new(AtomicBool::new(true));
    let (gate, _guard) = blocking_gate();
    let scanner: Arc<ScanOperation> = {
        let first_scan = Arc::clone(&first_scan);
        let gate = Arc::clone(&gate);
        Arc::new(move |_, _| {
            if first_scan.swap(false, Ordering::AcqRel) {
                gate.wait();
            }
            Ok(vec![fixture_session("race.jsonl", "race.jsonl")])
        })
    };
    let mut harness = scan_harness(scanner);
    let (waiter, response) = oneshot::channel();
    harness
        .controls
        .send(ScanControl::EnsureFresh(waiter))
        .await
        .expect("scan worker control");
    wait_for_counter(&harness.diagnostics.watch_refreshes_started, 1).await;

    harness.shutdown.send_replace(true);
    gate.release();
    tokio::time::timeout(Duration::from_secs(3), &mut harness.worker)
        .await
        .expect("scan worker shutdown")
        .expect("scan worker task");
    assert!(response.await.expect("shutdown waiter").is_err());
    assert_eq!(
        harness
            .catalog
            .snapshot()
            .expect("catalogue snapshot")
            .revision,
        0
    );
}

fn failing_watcher(
    _: &FsPath,
    _: mpsc::Sender<watcher::WatchHint>,
    _: Arc<watcher::WatchSignals>,
) -> notify::Result<watcher::WatcherHandle> {
    Err(notify::Error::generic("controlled watcher startup failure"))
}

#[tokio::test]
async fn injected_watcher_failure_keeps_degraded_http_usable() {
    let signals = Arc::new(watcher::WatchSignals::default());
    let (hints, _receiver) = mpsc::channel(1);
    assert!(
        start_watcher_or_degraded(FsPath::new("."), hints, &signals, failing_watcher,).is_none()
    );
    assert!(signals.watcher_failed.load(Ordering::Acquire));

    let mut state = test_state(
        fixture_session("fixtures/pi/simple.jsonl", "simple.jsonl"),
        AnalysisConfig {
            tokenization: TokenizationPolicy::Heuristic,
            perf_diagnostics: false,
        },
        Arc::new(Mutex::new(AnalysisCache::default())),
    );
    let generation = state.live_state.borrow().generation.clone();
    state.live_state.send_replace(LiveState {
        generation,
        revision: 0,
        availability: LiveAvailability::Degraded,
    });
    let (controls, mut requests) = mpsc::channel(1);
    state.coordinator = Arc::new(ScanCoordinator {
        controls,
        fallback: None,
    });
    let responder = tokio::spawn(async move {
        if let Some(ScanControl::EnsureFresh(waiter)) = requests.recv().await {
            let _ = waiter.send(Ok(()));
        }
    });

    let response = router(state)
        .oneshot(
            axum::http::Request::builder()
                .uri("/api/sessions")
                .body(axum::body::Body::empty())
                .expect("request"),
        )
        .await
        .expect("degraded sessions response");
    assert_eq!(response.status(), StatusCode::OK);
    assert_eq!(response.headers()["X-Highwater-Live-Updates"], "degraded");
    responder.await.expect("degraded responder");
}

#[tokio::test]
async fn sse_stream_emits_payloads_updates_converges_for_lagged_subscribers_and_stops() {
    let state = test_state(
        fixture_session("fixtures/pi/simple.jsonl", "simple.jsonl"),
        AnalysisConfig {
            tokenization: TokenizationPolicy::Heuristic,
            perf_diagnostics: false,
        },
        Arc::new(Mutex::new(AnalysisCache::default())),
    );
    let live_state = state.live_state.clone();
    let shutdown = state.shutdown.clone();
    let app = router(state);
    let event_request = || {
        axum::http::Request::builder()
            .uri("/api/events")
            .body(axum::body::Body::empty())
            .expect("event request")
    };

    let first_response = app
        .clone()
        .oneshot(event_request())
        .await
        .expect("first SSE response");
    assert_eq!(first_response.status(), StatusCode::OK);
    assert_eq!(
        first_response.headers()[header::CONTENT_TYPE],
        "text/event-stream"
    );
    let mut first = first_response.into_body().into_data_stream();
    let first_catalogue = next_sse_event(&mut first).await;
    let first_status = next_sse_event(&mut first).await;
    assert!(first_catalogue.contains("event: sessionsChanged"));
    assert!(first_catalogue.contains("id: 0123456789abcdef0123456789abcdef:0"));
    assert!(first_catalogue.contains("\"revision\":\"0\""));
    assert!(first_status.contains("event: liveStatus"));
    assert!(first_status.contains("\"availability\":\"active\""));

    let second_response = app
        .oneshot(event_request())
        .await
        .expect("second SSE response");
    let mut second = second_response.into_body().into_data_stream();
    assert!(next_sse_event(&mut second)
        .await
        .contains("\"revision\":\"0\""));
    assert!(next_sse_event(&mut second)
        .await
        .contains("event: liveStatus"));

    live_state.send_replace(LiveState {
        generation: "0123456789abcdef0123456789abcdef".into(),
        revision: 1,
        availability: LiveAvailability::Active,
    });
    assert!(next_sse_event(&mut first)
        .await
        .contains("\"revision\":\"1\""));
    assert!(next_sse_event(&mut second)
        .await
        .contains("\"revision\":\"1\""));

    for revision in 2..=3 {
        live_state.send_replace(LiveState {
            generation: "0123456789abcdef0123456789abcdef".into(),
            revision,
            availability: if revision == 3 {
                LiveAvailability::Degraded
            } else {
                LiveAvailability::Active
            },
        });
    }
    let first_lagged = next_sse_event(&mut first).await;
    let second_lagged = next_sse_event(&mut second).await;
    assert!(first_lagged.contains("\"revision\":\"3\""));
    assert!(second_lagged.contains("\"revision\":\"3\""));
    assert!(next_sse_event(&mut first)
        .await
        .contains("\"availability\":\"degraded\""));
    assert!(next_sse_event(&mut second)
        .await
        .contains("\"availability\":\"degraded\""));

    shutdown.send_replace(true);
    assert!(tokio::time::timeout(Duration::from_secs(1), first.next())
        .await
        .expect("first SSE shutdown")
        .is_none());
    assert!(tokio::time::timeout(Duration::from_secs(1), second.next())
        .await
        .expect("second SSE shutdown")
        .is_none());
}

#[tokio::test]
async fn internal_errors_use_server_status_and_redacted_messages() {
    let response = AppError::Message("private /tmp/session.jsonl detail".into()).into_response();
    assert_eq!(response.status(), StatusCode::INTERNAL_SERVER_ERROR);
    let body = response_body(response).await;
    let body = String::from_utf8(body).expect("UTF-8 error response");
    assert!(body.contains("SESSION_ANALYSIS_FAILED"));
    assert!(!body.contains("/tmp/session.jsonl"));

    let response = AppError::Shared(Arc::new(FlightError::Io(std::io::Error::new(
        std::io::ErrorKind::NotFound,
        "/tmp/missing.jsonl",
    ))))
    .into_response();
    assert_eq!(response.status(), StatusCode::NOT_FOUND);
    assert!(String::from_utf8(response_body(response).await)
        .expect("UTF-8 error response")
        .contains("SESSION_NOT_FOUND"));
}

#[tokio::test]
async fn api_route_reuses_cache_and_returns_deterministic_output() {
    let cache = Arc::new(Mutex::new(AnalysisCache::default()));
    let app = router(test_state(
        fixture_session("fixtures/pi/simple.jsonl", "simple.jsonl"),
        AnalysisConfig {
            tokenization: TokenizationPolicy::Heuristic,
            perf_diagnostics: false,
        },
        Arc::clone(&cache),
    ));
    let first = app
        .clone()
        .oneshot(request("simple.jsonl"))
        .await
        .expect("first response");
    assert_eq!(first.status(), StatusCode::OK);
    let first_body = response_body(first).await;
    let second = app
        .oneshot(request("simple.jsonl"))
        .await
        .expect("second response");
    assert_eq!(second.status(), StatusCode::OK);
    assert_eq!(first_body, response_body(second).await);
    let uncached = router(test_state(
        fixture_session("fixtures/pi/simple.jsonl", "simple.jsonl"),
        AnalysisConfig {
            tokenization: TokenizationPolicy::Heuristic,
            perf_diagnostics: false,
        },
        Arc::new(Mutex::new(AnalysisCache::default())),
    ))
    .oneshot(request("simple.jsonl"))
    .await
    .expect("uncached response");
    assert_eq!(first_body, response_body(uncached).await);
    let cache = cache.lock().expect("cache");
    assert_eq!(cache.entries.len(), 1);
    assert_eq!(cache.hits, 1);
}

#[tokio::test]
async fn compact_previews_have_a_separate_analysis_etag() {
    let app = router(test_state(
        fixture_session("fixtures/pi/simple.jsonl", "simple.jsonl"),
        AnalysisConfig {
            tokenization: TokenizationPolicy::Heuristic,
            perf_diagnostics: false,
        },
        Arc::new(Mutex::new(AnalysisCache::default())),
    ));
    let legacy = app.clone().oneshot(request("simple.jsonl")).await.unwrap();
    let legacy_etag = legacy.headers()[header::ETAG].clone();
    let legacy_json: serde_json::Value =
        serde_json::from_slice(&response_body(legacy).await).unwrap();
    let mut compact_request = request("simple.jsonl");
    compact_request
        .headers_mut()
        .insert("X-Highwater-Preview", "compact".parse().unwrap());
    compact_request
        .headers_mut()
        .insert(header::IF_NONE_MATCH, legacy_etag.clone());
    let compact = app.oneshot(compact_request).await.unwrap();
    assert_eq!(compact.status(), StatusCode::OK);
    assert_ne!(compact.headers()[header::ETAG], legacy_etag);
    assert_eq!(compact.headers()[header::VARY], "X-Highwater-Preview");
    let compact_json: serde_json::Value =
        serde_json::from_slice(&response_body(compact).await).unwrap();
    let old = &legacy_json["contextItems"][0]["preview"];
    let new = &compact_json["contextItems"][0]["preview"];
    assert!(old["expandedText"].is_string());
    assert!(new.get("expandedText").is_none());
    assert_eq!(new["text"], old["text"]);
}

#[tokio::test]
async fn list_response_has_generation_scoped_headers_and_etag() {
    let app = router(test_state(
        fixture_session("fixtures/pi/simple.jsonl", "simple.jsonl"),
        AnalysisConfig {
            tokenization: TokenizationPolicy::Heuristic,
            perf_diagnostics: false,
        },
        Arc::new(Mutex::new(AnalysisCache::default())),
    ));
    let response = app
        .clone()
        .oneshot(
            axum::http::Request::builder()
                .uri("/api/sessions")
                .body(axum::body::Body::empty())
                .expect("request"),
        )
        .await
        .expect("list response");
    assert_eq!(response.status(), StatusCode::OK);
    assert_eq!(response.headers()["X-Highwater-Catalog-Revision"], "0");
    assert_eq!(response.headers()["X-Highwater-Live-Updates"], "active");
    let etag = response.headers()[header::ETAG].clone();
    let mut conditional = axum::http::Request::builder()
        .uri("/api/sessions")
        .body(axum::body::Body::empty())
        .expect("request");
    conditional
        .headers_mut()
        .insert(header::IF_NONE_MATCH, etag);
    let not_modified = app
        .oneshot(conditional)
        .await
        .expect("conditional list response");
    assert_eq!(not_modified.status(), StatusCode::NOT_MODIFIED);
    assert!(not_modified.headers().contains_key(header::ETAG));
    assert!(not_modified
        .headers()
        .contains_key("X-Highwater-Server-Generation"));
}

#[tokio::test]
async fn canonical_path_ids_are_resolved_without_filename_fallback() {
    let path = std_fs::canonicalize("fixtures/pi/simple.jsonl").expect("canonical fixture");
    let mut session = fixture_session(path.to_string_lossy(), "simple.jsonl");
    session.id = path.to_string_lossy().into_owned();
    let app = router(test_state(
        session,
        AnalysisConfig {
            tokenization: TokenizationPolicy::Heuristic,
            perf_diagnostics: false,
        },
        Arc::new(Mutex::new(AnalysisCache::default())),
    ));
    let response = app
        .oneshot(canonical_request(&path))
        .await
        .expect("canonical analysis response");
    assert_eq!(response.status(), StatusCode::OK);
}

#[tokio::test]
async fn matching_etag_returns_not_modified_without_a_body() {
    let app = router(test_state(
        fixture_session("fixtures/pi/simple.jsonl", "simple.jsonl"),
        AnalysisConfig {
            tokenization: TokenizationPolicy::Heuristic,
            perf_diagnostics: false,
        },
        Arc::new(Mutex::new(AnalysisCache::default())),
    ));
    let first = app
        .clone()
        .oneshot(request("simple.jsonl"))
        .await
        .expect("first response");
    let etag = first
        .headers()
        .get(axum::http::header::ETAG)
        .cloned()
        .expect("etag");
    let mut conditional = request("simple.jsonl");
    conditional
        .headers_mut()
        .insert(axum::http::header::IF_NONE_MATCH, etag);
    let response = app
        .oneshot(conditional)
        .await
        .expect("conditional response");
    assert_eq!(response.status(), StatusCode::NOT_MODIFIED);
    assert!(response_body(response).await.is_empty());
}

#[tokio::test]
async fn missing_file_never_returns_a_cached_not_modified() {
    let directory = tempfile::tempdir().unwrap();
    let path = directory.path().join("session.jsonl");
    std::fs::copy("fixtures/pi/simple.jsonl", &path).unwrap();
    let app = router(test_state(
        fixture_session(path.to_str().unwrap(), "session.jsonl"),
        AnalysisConfig {
            tokenization: TokenizationPolicy::Heuristic,
            perf_diagnostics: false,
        },
        Arc::new(Mutex::new(AnalysisCache::default())),
    ));
    let first = app.clone().oneshot(request("session.jsonl")).await.unwrap();
    assert_eq!(first.status(), StatusCode::OK);
    let etag = first.headers()[axum::http::header::ETAG].clone();
    std::fs::remove_file(&path).unwrap();
    let mut conditional = request("session.jsonl");
    conditional
        .headers_mut()
        .insert(axum::http::header::IF_NONE_MATCH, etag);
    let response = app.oneshot(conditional).await.unwrap();
    assert_eq!(response.status(), StatusCode::NOT_FOUND);
}

#[test]
fn completed_flight_retains_result_without_subscribers() {
    let (result, receiver) = watch::channel(None);
    drop(receiver);
    let flight = AnalysisFlight { result };
    let response = sized_response(1);

    flight.result.send_replace(Some(Ok(Arc::clone(&response))));

    let receiver = flight.result.subscribe();
    let published = receiver.borrow().clone().expect("published result");
    assert!(Arc::ptr_eq(
        &published.expect("successful result"),
        &response
    ));
}

#[tokio::test(flavor = "multi_thread", worker_threads = 4)]
async fn concurrent_same_key_requests_execute_once() {
    let invocations = Arc::new(AtomicUsize::new(0));
    let (gate, release) = blocking_gate();
    let executor: Arc<AnalysisExecutor> = {
        let invocations = Arc::clone(&invocations);
        let gate = Arc::clone(&gate);
        Arc::new(move |_, _, _| {
            invocations.fetch_add(1, Ordering::SeqCst);
            gate.wait();
            Ok(sized_response(6))
        })
    };
    let cache = Arc::new(Mutex::new(AnalysisCache::default()));
    let state = test_state_with_executor(
        vec![fixture_session("fixtures/pi/simple.jsonl", "simple.jsonl")],
        AnalysisConfig {
            tokenization: TokenizationPolicy::Heuristic,
            perf_diagnostics: false,
        },
        Arc::clone(&cache),
        executor,
    );
    let app = router(state.clone());
    let first = tokio::spawn(app.clone().oneshot(request("simple.jsonl")));
    wait_for_invocations(&invocations, 1).await;
    let second = tokio::spawn(app.oneshot(request("simple.jsonl")));
    wait_for_flight_receivers(&state, 2).await;
    assert_eq!(invocations.load(Ordering::SeqCst), 1);
    release.0.release();

    let first = first.await.expect("first task").expect("first response");
    let second = second.await.expect("second task").expect("second response");
    assert_eq!(first.status(), StatusCode::OK);
    assert_eq!(second.status(), StatusCode::OK);
    assert_eq!(response_body(first).await, response_body(second).await);
    assert_eq!(invocations.load(Ordering::SeqCst), 1);
    assert_eq!(cache.lock().expect("cache").entries.len(), 1);
}

#[tokio::test(flavor = "multi_thread", worker_threads = 4)]
async fn failed_flight_wakes_waiters_and_can_be_retried() {
    let invocations = Arc::new(AtomicUsize::new(0));
    let (gate, release) = blocking_gate();
    let executor: Arc<AnalysisExecutor> = {
        let invocations = Arc::clone(&invocations);
        let gate = Arc::clone(&gate);
        Arc::new(move |_, _, _| {
            let invocation = invocations.fetch_add(1, Ordering::SeqCst);
            if invocation == 0 {
                gate.wait();
                Err(FlightError::Source(SourceError::InvalidStructure(
                    "controlled parse failure".into(),
                )))
            } else {
                Ok(sized_response(7))
            }
        })
    };
    let cache = Arc::new(Mutex::new(AnalysisCache::default()));
    let state = test_state_with_executor(
        vec![fixture_session("fixtures/pi/simple.jsonl", "simple.jsonl")],
        AnalysisConfig {
            tokenization: TokenizationPolicy::Heuristic,
            perf_diagnostics: false,
        },
        Arc::clone(&cache),
        executor,
    );
    let app = router(state.clone());
    let first = tokio::spawn(app.clone().oneshot(request("simple.jsonl")));
    wait_for_invocations(&invocations, 1).await;
    let second = tokio::spawn(app.clone().oneshot(request("simple.jsonl")));
    wait_for_flight_receivers(&state, 2).await;
    release.0.release();

    for response in [first, second] {
        let response = response.await.expect("request task").expect("response");
        assert_eq!(response.status(), StatusCode::UNPROCESSABLE_ENTITY);
        assert!(String::from_utf8(response_body(response).await)
            .expect("UTF-8 error")
            .contains("SESSION_PARSE_FAILED"));
    }
    assert!(cache.lock().expect("cache").entries.is_empty());
    assert!(state
        .analysis
        .state
        .lock()
        .expect("analysis state")
        .flights
        .is_empty());

    let retry = app
        .oneshot(request("simple.jsonl"))
        .await
        .expect("retry response");
    assert_eq!(retry.status(), StatusCode::OK);
    assert_eq!(invocations.load(Ordering::SeqCst), 2);
    assert_eq!(cache.lock().expect("cache").entries.len(), 1);
}

#[tokio::test(flavor = "multi_thread", worker_threads = 4)]
async fn cancelling_initiator_does_not_cancel_shared_analysis() {
    let invocations = Arc::new(AtomicUsize::new(0));
    let (gate, release) = blocking_gate();
    let executor: Arc<AnalysisExecutor> = {
        let invocations = Arc::clone(&invocations);
        let gate = Arc::clone(&gate);
        Arc::new(move |_, _, _| {
            invocations.fetch_add(1, Ordering::SeqCst);
            gate.wait();
            Ok(sized_response(8))
        })
    };
    let state = test_state_with_executor(
        vec![fixture_session("fixtures/pi/simple.jsonl", "simple.jsonl")],
        AnalysisConfig {
            tokenization: TokenizationPolicy::Heuristic,
            perf_diagnostics: false,
        },
        Arc::new(Mutex::new(AnalysisCache::default())),
        executor,
    );
    let app = router(state.clone());
    let initiator = tokio::spawn(app.clone().oneshot(request("simple.jsonl")));
    wait_for_invocations(&invocations, 1).await;
    let waiter = tokio::spawn(app.oneshot(request("simple.jsonl")));
    wait_for_flight_receivers(&state, 2).await;
    initiator.abort();
    initiator.await.expect_err("initiator cancelled");
    release.0.release();

    let response = waiter.await.expect("waiter task").expect("waiter response");
    assert_eq!(response.status(), StatusCode::OK);
    assert_eq!(invocations.load(Ordering::SeqCst), 1);
}

#[tokio::test(flavor = "multi_thread", worker_threads = 4)]
async fn analysis_execution_is_bounded_across_distinct_keys() {
    let invocations = Arc::new(AtomicUsize::new(0));
    let active = Arc::new(AtomicUsize::new(0));
    let maximum = Arc::new(AtomicUsize::new(0));
    let (gate, release) = blocking_gate();
    let executor: Arc<AnalysisExecutor> = {
        let invocations = Arc::clone(&invocations);
        let active = Arc::clone(&active);
        let maximum = Arc::clone(&maximum);
        let gate = Arc::clone(&gate);
        Arc::new(move |_, _, _| {
            let running = active.fetch_add(1, Ordering::SeqCst) + 1;
            maximum.fetch_max(running, Ordering::SeqCst);
            invocations.fetch_add(1, Ordering::SeqCst);
            gate.wait();
            let response = sized_response(10);
            active.fetch_sub(1, Ordering::SeqCst);
            Ok(response)
        })
    };
    let mut second = fixture_session("fixtures/pi/compaction.jsonl", "second.jsonl");
    second.id = "second".into();
    let mut third = fixture_session("fixtures/pi/branch.jsonl", "third.jsonl");
    third.id = "third".into();
    let state = test_state_with_executor(
        vec![
            fixture_session("fixtures/pi/simple.jsonl", "simple.jsonl"),
            second,
            third,
        ],
        AnalysisConfig {
            tokenization: TokenizationPolicy::Heuristic,
            perf_diagnostics: false,
        },
        Arc::new(Mutex::new(AnalysisCache::default())),
        executor,
    );
    let app = router(state);
    let first = tokio::spawn(app.clone().oneshot(request("simple.jsonl")));
    let second = tokio::spawn(app.clone().oneshot(request("second")));
    let third = tokio::spawn(app.oneshot(request("third")));
    wait_for_invocations(&invocations, ANALYSIS_CONCURRENCY_LIMIT).await;
    tokio::task::yield_now().await;
    assert_eq!(
        invocations.load(Ordering::SeqCst),
        ANALYSIS_CONCURRENCY_LIMIT
    );
    release.0.release();
    for task in [first, second, third] {
        assert_eq!(
            task.await
                .expect("request task")
                .expect("response")
                .status(),
            StatusCode::OK
        );
    }
    assert_eq!(invocations.load(Ordering::SeqCst), 3);
    assert_eq!(active.load(Ordering::SeqCst), 0);
    assert_eq!(maximum.load(Ordering::SeqCst), ANALYSIS_CONCURRENCY_LIMIT);
}

#[tokio::test(flavor = "multi_thread", worker_threads = 4)]
async fn different_keys_execute_independently() {
    let invocations = Arc::new(AtomicUsize::new(0));
    let (gate, release) = blocking_gate();
    let executor: Arc<AnalysisExecutor> = {
        let invocations = Arc::clone(&invocations);
        let gate = Arc::clone(&gate);
        Arc::new(move |_, _, _| {
            invocations.fetch_add(1, Ordering::SeqCst);
            gate.wait();
            Ok(sized_response(9))
        })
    };
    let mut second_session = fixture_session("fixtures/pi/compaction.jsonl", "compaction.jsonl");
    second_session.id = "second".into();
    let state = test_state_with_executor(
        vec![
            fixture_session("fixtures/pi/simple.jsonl", "simple.jsonl"),
            second_session,
        ],
        AnalysisConfig {
            tokenization: TokenizationPolicy::Heuristic,
            perf_diagnostics: false,
        },
        Arc::new(Mutex::new(AnalysisCache::default())),
        executor,
    );
    let app = router(state);
    let first = tokio::spawn(app.clone().oneshot(request("simple.jsonl")));
    let second = tokio::spawn(app.oneshot(request("second")));
    wait_for_invocations(&invocations, 2).await;
    assert_eq!(invocations.load(Ordering::SeqCst), 2);
    release.0.release();
    assert_eq!(
        first
            .await
            .expect("first task")
            .expect("first response")
            .status(),
        StatusCode::OK
    );
    assert_eq!(
        second
            .await
            .expect("second task")
            .expect("second response")
            .status(),
        StatusCode::OK
    );
}

fn rewrite_with_changed_mtime(path: &FsPath, bytes: &[u8]) {
    let modified = std_fs::metadata(path)
        .expect("metadata")
        .modified()
        .expect("mtime")
        .checked_add(Duration::from_secs(2))
        .expect("mtime increment");
    std_fs::write(path, bytes).expect("rewrite");
    std_fs::File::options()
        .write(true)
        .open(path)
        .expect("file")
        .set_times(std_fs::FileTimes::new().set_modified(modified))
        .expect("deterministic changed mtime");
}

#[tokio::test]
async fn request_cache_invalidates_after_same_size_file_rewrite() {
    let directory = tempfile::tempdir().expect("temporary directory");
    let path = directory.path().join("session.jsonl");
    std_fs::copy("fixtures/pi/simple.jsonl", &path).expect("copy fixture");
    let cache = Arc::new(Mutex::new(AnalysisCache::default()));
    let app = router(test_state(
        fixture_session(path.to_string_lossy(), "session.jsonl"),
        AnalysisConfig {
            tokenization: TokenizationPolicy::Heuristic,
            perf_diagnostics: false,
        },
        Arc::clone(&cache),
    ));
    let first = app
        .clone()
        .oneshot(request("session.jsonl"))
        .await
        .expect("first response");
    let first_etag = first.headers()[header::ETAG].clone();
    let first_body = response_body(first).await;
    let mut conditional = request("session.jsonl");
    conditional
        .headers_mut()
        .insert(header::IF_NONE_MATCH, first_etag.clone());
    let unchanged = app.clone().oneshot(conditional).await.expect("unchanged");
    assert_eq!(unchanged.status(), StatusCode::NOT_MODIFIED);
    let contents = std_fs::read_to_string(&path).expect("read fixture copy");
    rewrite_with_changed_mtime(&path, contents.replace("hello", "world").as_bytes());
    let mut conditional = request("session.jsonl");
    conditional
        .headers_mut()
        .insert(header::IF_NONE_MATCH, first_etag.clone());
    let second = app
        .clone()
        .oneshot(conditional)
        .await
        .expect("second response");
    assert_eq!(second.status(), StatusCode::OK);
    let second_etag = second.headers()[header::ETAG].clone();
    assert_ne!(first_etag, second_etag);
    let second_body = response_body(second).await;
    assert_ne!(first_body, second_body);
    assert_eq!(cache.lock().expect("cache").entries.len(), 2);
    std_fs::remove_file(&path).expect("remove source");
    let mut conditional = request("session.jsonl");
    conditional
        .headers_mut()
        .insert(header::IF_NONE_MATCH, second_etag);
    let missing = app.oneshot(conditional).await.expect("missing response");
    assert!(!missing.status().is_success());
    assert_ne!(missing.status(), StatusCode::NOT_MODIFIED);
}

#[test]
fn cache_key_tracks_filesystem_fingerprint_and_configuration() {
    let directory = tempfile::tempdir().expect("temporary directory");
    let path = directory.path().join("session.jsonl");
    std_fs::write(&path, b"abc").expect("initial file");
    let auto = AnalysisConfig {
        tokenization: TokenizationPolicy::Auto,
        perf_diagnostics: false,
    };
    let first = pi_analysis_cache_key(&path, auto).expect("first fingerprint");
    rewrite_with_changed_mtime(&path, b"xyz");
    let second = pi_analysis_cache_key(&path, auto).expect("rewritten fingerprint");
    assert_eq!(first.identity.byte_size, second.identity.byte_size);
    assert_ne!(
        first.identity.modified_nanos,
        second.identity.modified_nanos
    );

    std_fs::write(&path, b"longer").expect("size rewrite");
    let third = pi_analysis_cache_key(&path, auto).expect("size fingerprint");
    assert_ne!(second.identity.byte_size, third.identity.byte_size);
    let strict = pi_analysis_cache_key(
        &path,
        AnalysisConfig {
            tokenization: TokenizationPolicy::Strict,
            perf_diagnostics: false,
        },
    )
    .expect("strict fingerprint");
    let diagnostics = pi_analysis_cache_key(
        &path,
        AnalysisConfig {
            tokenization: TokenizationPolicy::Auto,
            perf_diagnostics: true,
        },
    )
    .expect("diagnostic fingerprint");
    assert_ne!(third, strict);
    assert_eq!(third, diagnostics);
    assert_eq!(
        etag_for_key(&analysis::AnalysisCacheKey::File(third.clone())),
        etag_for_key(&analysis::AnalysisCacheKey::File(diagnostics.clone()))
    );
}

#[test]
fn analysis_of_a_source_changed_after_the_initial_fingerprint_has_its_own_etag() {
    let directory = tempfile::tempdir().expect("temporary directory");
    let path = directory.path().join("session.jsonl");
    std_fs::copy("fixtures/pi/simple.jsonl", &path).expect("copy fixture");
    let config = AnalysisConfig {
        tokenization: TokenizationPolicy::Heuristic,
        perf_diagnostics: false,
    };
    let key = pi_analysis_cache_key(&path, config).expect("initial fingerprint");
    let original = std_fs::read_to_string(&path).expect("read fixture copy");
    let changed = original.replace("hello", "world");
    rewrite_with_changed_mtime(&path, changed.as_bytes());
    let result = execute_analysis(
        crate::source::FileLocator {
            path: path.clone(),
            reader: crate::source::FileReader::Pi,
        },
        config,
        key.clone(),
    )
    .expect("the rewritten session");
    assert!(String::from_utf8_lossy(&result.body).contains("world"));
    assert!(!result.cacheable);
    assert_ne!(
        result.etag,
        etag_for_key(&analysis::AnalysisCacheKey::File(key))
    );
}

#[test]
fn analysis_publishes_a_stable_response() {
    let path = std_fs::canonicalize("fixtures/pi/simple.jsonl").expect("fixture");
    let config = AnalysisConfig {
        tokenization: TokenizationPolicy::Heuristic,
        perf_diagnostics: false,
    };
    let key = pi_analysis_cache_key(&path, config).expect("fingerprint");
    let response = execute_analysis(
        crate::source::FileLocator {
            path,
            reader: crate::source::FileReader::Pi,
        },
        config,
        key,
    )
    .expect("stable analysis");
    assert!(!response.body.is_empty());
}

#[test]
fn analysis_cache_enforces_entry_and_byte_limits() {
    let path = PathBuf::from("fixtures/pi/simple.jsonl");
    let key = |byte_size| analysis::FileAnalysisKey {
        identity: analysis::FileIdentity {
            path: path.clone(),
            auxiliary: None,
            byte_size,
            modified_nanos: 0,
            reader: crate::source::FileReader::Pi,
        },
        tokenization: TokenizationPolicy::Heuristic,
        schema_version: crate::analysis::ANALYSIS_SCHEMA_VERSION,
        output_version: crate::analysis::ANALYSIS_OUTPUT_VERSION,
        compact_previews: false,
    };
    let mut cache = AnalysisCache::with_limits(3, 10);
    cache.insert(analysis::AnalysisCacheKey::File(key(1)), sized_response(6));
    cache.insert(analysis::AnalysisCacheKey::File(key(2)), sized_response(6));
    assert_eq!(cache.entries.len(), 1);
    assert_eq!(cache.bytes, 6);
    cache.insert(analysis::AnalysisCacheKey::File(key(3)), sized_response(11));
    assert_eq!(cache.entries.len(), 1);
    assert!(cache
        .get(&analysis::AnalysisCacheKey::File(key(1)))
        .is_none());
}

#[test]
fn analysis_cache_reuses_entries_and_evicts_oldest() {
    let config = AnalysisConfig {
        tokenization: TokenizationPolicy::Heuristic,
        perf_diagnostics: false,
    };
    let analysis = analyze(
        pi::parse_path_with_stats(FsPath::new("fixtures/pi/simple.jsonl"))
            .map(|(session, _)| session)
            .expect("fixture"),
        config,
    )
    .expect("analysis");
    let path = PathBuf::from("fixtures/pi/simple.jsonl");
    let key = |byte_size| analysis::FileAnalysisKey {
        identity: analysis::FileIdentity {
            path: path.clone(),
            auxiliary: None,
            byte_size,
            modified_nanos: 0,
            reader: crate::source::FileReader::Pi,
        },
        tokenization: config.tokenization,
        schema_version: crate::analysis::ANALYSIS_SCHEMA_VERSION,
        output_version: crate::analysis::ANALYSIS_OUTPUT_VERSION,
        compact_previews: false,
    };
    let mut cache = AnalysisCache::new(2);
    let cached = cached_response(&analysis);
    cache.insert(
        analysis::AnalysisCacheKey::File(key(1)),
        Arc::clone(&cached),
    );
    assert!(cache
        .get(&analysis::AnalysisCacheKey::File(key(1)))
        .is_some());
    assert!(cache
        .get(&analysis::AnalysisCacheKey::File(key(2)))
        .is_none());
    cache.insert(
        analysis::AnalysisCacheKey::File(key(2)),
        Arc::clone(&cached),
    );
    cache.insert(analysis::AnalysisCacheKey::File(key(3)), cached);
    assert!(cache
        .get(&analysis::AnalysisCacheKey::File(key(1)))
        .is_none());
    assert!(cache
        .get(&analysis::AnalysisCacheKey::File(key(2)))
        .is_some());
    assert!(cache
        .get(&analysis::AnalysisCacheKey::File(key(3)))
        .is_some());
}

#[test]
fn discovery_summary_counts_sessions_and_child_sessions_by_harness() {
    use crate::source::SessionLocator;
    let session = |locator: SessionLocator, parent: Option<&str>| {
        let mut entry = fixture_session_with_locator(locator, String::new(), String::new());
        entry.parent_reference = parent.map(Into::into);
        entry
    };
    let claude = || {
        crate::source::SessionLocator::File(crate::source::FileLocator {
            path: "claude.jsonl".into(),
            reader: crate::source::FileReader::ClaudeCode(crate::claude_code::FileKind::Main),
        })
    };
    let mut sessions = vec![
        session(claude(), None),
        session(claude(), Some("parent")),
        session(
            crate::source::SessionLocator::File(crate::source::FileLocator {
                path: "vscode.jsonl".into(),
                reader: crate::source::FileReader::VsCodeCopilot,
            }),
            None,
        ),
        session(
            SessionLocator::OpenCode {
                database: "opencode.db".into(),
                native_id: "session".into(),
            },
            Some("parent"),
        ),
    ];
    sessions.extend((0..1_000).map(|_| {
        session(
            crate::source::SessionLocator::File(crate::source::FileLocator {
                path: "pi.jsonl".into(),
                reader: crate::source::FileReader::Pi,
            }),
            None,
        )
    }));

    assert_eq!(
        discovery_summary(&sessions),
        "Discovered 1,004 sessions. Pi: 1,000; OpenCode: 1 (1 child session); \
         Claude Code: 2 (1 child session); VS Code Copilot Chat: 1"
    );
    assert_eq!(
        discovery_summary(&sessions[2..3]),
        "Discovered 1 session. VS Code Copilot Chat: 1"
    );
    assert_eq!(discovery_summary(&[]), "Discovered 0 sessions");
}

#[test]
fn locator_harness_matches_every_reader() {
    use crate::domain::Harness;
    use crate::source::SessionLocator;
    let cases = [
        (
            crate::source::SessionLocator::File(crate::source::FileLocator {
                path: "pi.jsonl".into(),
                reader: crate::source::FileReader::Pi,
            }),
            Harness::Pi,
        ),
        (
            SessionLocator::OpenCode {
                database: "private.db".into(),
                native_id: "id".into(),
            },
            Harness::OpenCode,
        ),
        (
            crate::source::SessionLocator::File(crate::source::FileLocator {
                path: "claude.jsonl".into(),
                reader: crate::source::FileReader::ClaudeCode(crate::claude_code::FileKind::Main),
            }),
            Harness::ClaudeCode,
        ),
        (
            crate::source::SessionLocator::File(crate::source::FileLocator {
                path: "vscode.jsonl".into(),
                reader: crate::source::FileReader::VsCodeCopilot,
            }),
            Harness::VsCodeCopilot,
        ),
        (
            crate::source::SessionLocator::File(crate::source::FileLocator {
                path: "codex.jsonl".into(),
                reader: crate::source::FileReader::Codex,
            }),
            Harness::Codex,
        ),
        (
            crate::source::SessionLocator::File(crate::source::FileLocator {
                path: "copilot.jsonl".into(),
                reader: crate::source::FileReader::Copilot,
            }),
            Harness::Copilot,
        ),
    ];
    for (locator, expected) in cases {
        assert_eq!(locator.harness(), expected);
        let entry = fixture_session_with_locator(locator, String::new(), String::new());
        assert_eq!(entry.harness, expected);
    }
}

#[tokio::test]
async fn catalogue_route_omits_internal_source_fields() {
    use crate::source::SessionLocator;
    let mut entry = fixture_session_with_locator(
        SessionLocator::OpenCode {
            database: "/private/secret.db".into(),
            native_id: "native-secret".into(),
        },
        String::new(),
        String::new(),
    );
    entry.opencode = Some(OpenCodeListing {
        instance: 1,
        revision: 998877,
        first_listed: 998877,
        prompt_read: false,
    });
    entry.modified_nanos = Some(887766);
    let state = test_state(
        entry,
        AnalysisConfig {
            tokenization: TokenizationPolicy::Heuristic,
            perf_diagnostics: false,
        },
        Arc::new(Mutex::new(AnalysisCache::default())),
    );
    let response = router(state)
        .oneshot(
            axum::http::Request::builder()
                .uri("/api/sessions")
                .body(axum::body::Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::OK);
    let bytes = axum::body::to_bytes(response.into_body(), usize::MAX)
        .await
        .unwrap();
    let text = String::from_utf8(bytes.to_vec()).unwrap();
    for private in [
        "locator",
        "database",
        "sourceRevision",
        "opencode\":{",
        "modifiedNanos",
        "secret.db",
        "native-secret",
        "998877",
        "887766",
    ] {
        assert!(!text.contains(private), "leaked {private}: {text}");
    }
}

#[cfg(target_os = "linux")]
#[test]
fn pi_discovery_retains_non_utf8_native_path() {
    use std::os::unix::ffi::OsStringExt;
    let directory = tempfile::tempdir().unwrap();
    let parent = directory
        .path()
        .join(std::ffi::OsString::from_vec(b"sessions-\xff".to_vec()));
    std_fs::create_dir(&parent).unwrap();
    let path = parent.join("session.jsonl");
    std_fs::copy("fixtures/pi/simple.jsonl", &path).unwrap();
    let root = std_fs::canonicalize(directory.path()).unwrap();
    let entries = catalog::discover(&root, None).unwrap();
    assert_eq!(entries.len(), 1);
    let entry = &entries[0];
    assert_eq!(
        entry.source_locator(),
        &crate::source::SessionLocator::File(crate::source::FileLocator {
            path: std_fs::canonicalize(&path).unwrap(),
            reader: crate::source::FileReader::Pi
        })
    );
    assert_eq!(entry.path, path.to_string_lossy());
    crate::source::load(entry.source_locator(), None).expect("load native path, not display path");
}

#[test]
fn catalogue_omits_absent_prompt() {
    let entry = fixture_session("synthetic.jsonl", "synthetic.jsonl");
    assert!(serde_json::to_value(entry)
        .unwrap()
        .get("firstPrompt")
        .is_none());
}
