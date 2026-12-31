use super::*;
use axum::{body::Body, http::Request};
use std::fs;
use tokio::time::advance;

const INTERVAL: Duration = Duration::from_secs(4);

fn sources(roots: Vec<PathBuf>) -> sources::SourceSet {
    configured_sources(
        SourceArgs {
            pi_root: roots,
            no_default_sources: true,
            ..Default::default()
        },
        None,
    )
    .unwrap()
}

fn silent(roots: Vec<PathBuf>) -> (ScanHarness, Arc<sources::MixedScanner>) {
    let signals = Arc::new(watcher::WatchSignals::default());
    let scanner = Arc::new(sources::MixedScanner::new(&sources(roots), signals.clone()));
    let worker = scanner.clone();
    // Keep the hint sender open, as for a healthy watcher with delayed notifications.
    (
        worker_harness(
            Arc::new(move |_, cancelled| worker.scan(cancelled)),
            signals,
            Some(Instant::now()),
        ),
        scanner,
    )
}

fn started(h: &ScanHarness) -> u64 {
    h.diagnostics
        .watch_refreshes_started
        .load(Ordering::Acquire)
}

// Yield to blocking filesystem work without letting Tokio jump to a later scan.
async fn until(ready: impl Fn() -> bool) {
    let limit = std::time::Instant::now() + Duration::from_secs(5);
    while !ready() {
        assert!(
            std::time::Instant::now() < limit,
            "worker did not reach expected state"
        );
        tokio::task::yield_now().await;
    }
}

async fn events(app: &axum::Router) -> axum::body::BodyDataStream {
    let mut stream = get(app, "/api/events", None)
        .await
        .into_body()
        .into_data_stream();
    assert!(next_sse_event(&mut stream)
        .await
        .contains("sessionsChanged"));
    assert!(next_sse_event(&mut stream).await.contains("liveStatus"));
    stream
}

async fn home(app: &axum::Router) -> serde_json::Value {
    let req = Request::post("/api/statistics")
        .header(header::CONTENT_TYPE, "application/json")
        .body(Body::from(r#"{"statusOnly":true}"#))
        .unwrap();
    let res = app.clone().oneshot(req).await.unwrap();
    assert_eq!(res.status(), StatusCode::OK);
    serde_json::from_slice(&response_body(res).await).unwrap()
}

#[test]
fn only_macos_files_without_opencode_are_eligible() {
    let dir = tempfile::tempdir().unwrap();
    let mut config = sources(vec![dir.path().into()]);
    assert!(discovery_fallback(true, &config));
    assert!(!discovery_fallback(false, &config));
    config.databases.push(dir.path().join("opencode.db"));
    assert!(!discovery_fallback(true, &config));
    config.pi_roots.clear();
    assert!(!discovery_fallback(true, &config));
    config.databases.clear();
    assert!(!discovery_fallback(true, &config));
    config.codex_homes.push(dir.path().into());
    assert!(discovery_fallback(true, &config));
}

#[tokio::test(start_paused = true)]
async fn subscribers_share_scans_and_reconnect_after_expiry() {
    let dir = tempfile::tempdir().unwrap();
    let (h, scanner) = silent(vec![dir.path().into()]);
    let app = app(&h);
    let path = dir.path().join("first.jsonl");
    fs::copy("fixtures/pi/simple.jsonl", &path).unwrap();
    advance(INTERVAL * 3).await;
    assert_eq!(started(&h), 0);
    let mut first = events(&app).await;
    until(|| h.live_state.borrow().revision == 1).await;
    assert!(next_sse_event(&mut first)
        .await
        .contains("\"revision\":\"1\""));
    let mut second = events(&app).await;
    let list = get(&app, "/api/sessions", None).await;
    let tag = list.headers()[header::ETAG].to_str().unwrap();
    let id = h.catalog.snapshot().unwrap().sessions[0].id.clone();
    let analysis = app.clone().oneshot(request(&id)).await.unwrap();
    assert_eq!(analysis.status(), StatusCode::OK);
    let analysis_tag = analysis.headers()[header::ETAG].clone();
    advance(INTERVAL).await;
    until(|| {
        h.diagnostics
            .watch_refreshes_unchanged
            .load(Ordering::Acquire)
            == 1
    })
    .await;
    assert_eq!(scanner.pi_listing_reads(), 1);
    assert_eq!(
        get(&app, "/api/sessions", Some(tag)).await.status(),
        StatusCode::NOT_MODIFIED
    );
    assert_eq!(h.live_state.borrow().revision, 1);
    let mut text = fs::read_to_string(&path).unwrap();
    text.insert_str(
        text.find('\n').unwrap() + 1,
        "{\"type\":\"session_info\",\"name\":\"original\"}\n{\"type\":\"session_info\",\"name\":\"updated\"}\n",
    );
    fs::write(&path, &text).unwrap();
    advance(INTERVAL).await;
    until(|| h.live_state.borrow().revision == 2).await;
    for stream in [&mut first, &mut second] {
        assert!(next_sse_event(stream).await.contains("\"revision\":\"2\""));
    }
    assert_eq!(started(&h), 3);
    assert_eq!(
        h.catalog.snapshot().unwrap().sessions[0].display_name,
        "updated"
    );
    let mut req = request(&id);
    req.headers_mut()
        .insert(header::IF_NONE_MATCH, analysis_tag.clone());
    let analysis = app.clone().oneshot(req).await.unwrap();
    assert_eq!(analysis.status(), StatusCode::OK);
    assert_ne!(analysis.headers()[header::ETAG], analysis_tag);
    drop(first);
    rewrite_with_changed_mtime(&path, text.replace("updated", "       ").as_bytes());
    advance(INTERVAL).await;
    until(|| h.live_state.borrow().revision == 3).await;
    assert_eq!(scanner.pi_listing_reads(), 3);
    let cleared = &h.catalog.snapshot().unwrap().sessions[0];
    assert_eq!(cleared.display_name, "project");
    assert_eq!(cleared.id, id);
    let renamed = dir.path().join("second.jsonl");
    fs::rename(path, &renamed).unwrap();
    advance(INTERVAL).await;
    until(|| h.live_state.borrow().revision == 4).await;
    let list = get(&app, "/api/sessions", Some(tag)).await;
    assert!(String::from_utf8(response_body(list).await)
        .unwrap()
        .contains("second.jsonl"));
    drop(second);
    assert_eq!(h.live_state.receiver_count(), 0);
    fs::remove_file(renamed).unwrap();
    advance(INTERVAL * 3).await;
    tokio::task::yield_now().await;
    assert_eq!(started(&h), 5);
    let _stream = events(&app).await;
    until(|| h.live_state.borrow().revision == 5).await;
    assert!(h.catalog.snapshot().unwrap().sessions.is_empty());
    assert_eq!(scanner.pi_listing_reads(), 4);
    stop_scan_harness(h).await;
}

#[tokio::test(start_paused = true)]
async fn home_and_conditional_get_share_slow_refresh_without_cancelling_it() {
    let (gate, _guard) = blocking_gate();
    let block = gate.clone();
    let h = worker_harness(
        Arc::new(move |_, _| {
            block.wait();
            Ok(vec![fixture_session("new.jsonl", "new.jsonl")])
        }),
        Arc::default(),
        Some(Instant::now()),
    );
    let app = app(&h);
    let before = home(&app).await;
    let list = get(&app, "/api/sessions", None).await;
    let tag = list.headers()[header::ETAG].to_str().unwrap().to_owned();
    advance(INTERVAL).await;
    let poll = tokio::spawn({
        let app = app.clone();
        async move { home(&app).await }
    });
    until(|| started(&h) == 1).await;
    let conditional = tokio::spawn({
        let app = app.clone();
        let tag = tag.clone();
        async move { get(&app, "/api/sessions", Some(&tag)).await }
    });
    tokio::task::yield_now().await;
    advance(Duration::from_millis(999)).await;
    assert!(!poll.is_finished() && !conditional.is_finished());
    advance(Duration::from_millis(2)).await;
    until(|| poll.is_finished() && conditional.is_finished()).await;
    assert_eq!(poll.await.unwrap()["listRevision"], before["listRevision"]);
    assert_eq!(
        conditional.await.unwrap().status(),
        StatusCode::NOT_MODIFIED
    );
    gate.release();
    until(|| h.live_state.borrow().revision == 1).await;
    assert_ne!(home(&app).await["listRevision"], before["listRevision"]);
    assert_eq!(
        get(&app, "/api/sessions", Some(&tag)).await.status(),
        StatusCode::OK
    );
    advance(INTERVAL * 2).await;
    assert_eq!(started(&h), 1);
    stop_scan_harness(h).await;
}

#[tokio::test(start_paused = true)]
async fn partial_failure_retains_sessions_and_recovers_through_degraded_requests() {
    let dir = tempfile::tempdir().unwrap();
    let a = dir.path().join("a");
    let b = dir.path().join("b");
    let saved = dir.path().join("saved");
    fs::create_dir(&a).unwrap();
    fs::create_dir(&b).unwrap();
    fs::copy("fixtures/pi/simple.jsonl", a.join("first.jsonl")).unwrap();
    let (h, _) = silent(vec![a.clone(), b.clone()]);
    let app = app(&h);
    let _stream = events(&app).await;
    advance(INTERVAL).await;
    until(|| h.live_state.borrow().revision == 1).await;
    fs::rename(&a, &saved).unwrap();
    fs::write(&a, "not a directory").unwrap();
    fs::copy("fixtures/pi/tools.jsonl", b.join("second.jsonl")).unwrap();
    advance(INTERVAL).await;
    until(|| h.live_state.borrow().availability == LiveAvailability::Degraded).await;
    assert_eq!(h.catalog.snapshot().unwrap().sessions.len(), 2);
    advance(INTERVAL * 2).await;
    assert_eq!(started(&h), 2);
    fs::remove_file(&a).unwrap();
    fs::rename(saved, a).unwrap();
    let response = get(&app, "/api/sessions", None).await;
    assert_eq!(response.headers()["X-Highwater-Live-Updates"], "active");
    assert_eq!(h.live_state.borrow().revision, 2);
    advance(INTERVAL).await;
    until(|| started(&h) == 4).await;
    stop_scan_harness(h).await;
}

#[tokio::test(start_paused = true)]
async fn pending_native_work_and_overflow_share_the_subscriber_scan() {
    let (gate, _guard) = blocking_gate();
    let block = gate.clone();
    let h = worker_harness(
        Arc::new(move |_, _| {
            block.wait();
            Ok(vec![fixture_session("new.jsonl", "new.jsonl")])
        }),
        Arc::default(),
        Some(Instant::now()),
    );
    let app = app(&h);
    let _stream = events(&app).await;
    advance(INTERVAL).await;
    until(|| started(&h) == 1).await;
    let poll = tokio::spawn({
        let app = app.clone();
        async move { get(&app, "/api/sessions", None).await }
    });
    h.signals.overflow.store(true, Ordering::Release);
    h.hints.send(watcher::WatchHint::Filesystem).await.unwrap();
    until(|| {
        h.hints.capacity() == h.hints.max_capacity() && !h.signals.overflow.load(Ordering::Acquire)
    })
    .await;
    advance(scan::DEBOUNCE_QUIET).await;
    assert!(!poll.is_finished());
    assert_eq!(started(&h), 1);
    gate.release();
    assert_eq!(
        poll.await.unwrap().headers()["X-Highwater-Catalog-Revision"],
        "1"
    );
    until(|| {
        h.diagnostics
            .watch_refreshes_unchanged
            .load(Ordering::Acquire)
            == 1
    })
    .await;
    // An unchanged native scan also moves the next fallback deadline.
    advance(INTERVAL - Duration::from_millis(1)).await;
    assert_eq!(started(&h), 2);
    advance(Duration::from_millis(1)).await;
    until(|| started(&h) == 3).await;
    stop_scan_harness(h).await;
}

#[tokio::test(start_paused = true)]
async fn shutdown_cancels_subscriber_scan_without_installing_it() {
    let (gate, _guard) = blocking_gate();
    let block = gate.clone();
    let (tx, mut rx) = mpsc::channel(1);
    let h = worker_harness(
        Arc::new(move |_, cancelled| {
            tx.try_send(cancelled).unwrap();
            block.wait();
            Ok(vec![fixture_session("late.jsonl", "late.jsonl")])
        }),
        Arc::default(),
        Some(Instant::now()),
    );
    let _stream = events(&app(&h)).await;
    advance(INTERVAL).await;
    let cancelled = rx.recv().await.unwrap();
    h.shutdown.send_replace(true);
    until(|| cancelled.load(Ordering::Acquire)).await;
    gate.release();
    h.worker.await.unwrap();
    assert!(h.catalog.snapshot().unwrap().sessions.is_empty());
    assert_eq!(h.live_state.borrow().revision, 0);
    assert_eq!(
        h.diagnostics
            .scan_shutdown_drain_timeouts
            .load(Ordering::Acquire),
        0
    );
}

#[tokio::test(start_paused = true)]
async fn ready_hint_extends_debounce_and_healthy_requests_cannot_starve_it() {
    for eligible in [false, true] {
        let (hints, hint_rx) = mpsc::channel(1);
        let (controls, control_rx) = mpsc::channel(32);
        let (shutdown, stop) = watch::channel(false);
        let (live_state, _) = watch::channel(LiveState {
            generation: "test".into(),
            revision: 0,
            availability: LiveAvailability::Active,
        });
        let diagnostics = Arc::new(Diagnostics::default());
        let worker = scan_worker(
            ScanWorkerContext {
                fallback: eligible.then(Instant::now),
                root: PathBuf::new(),
                catalog: Arc::new(SessionCatalog::new("test".into(), vec![], true)),
                live_state,
                signals: Arc::default(),
                diagnostics: diagnostics.clone(),
                shutdown: stop,
                scanner: Arc::new(|_, _| Ok(vec![])),
            },
            hint_rx,
            control_rx,
        );
        tokio::pin!(worker);
        // Poll manually so the worker cannot handle the expired timer before
        // the second hint is queued. Both are ready on the same poll.
        hints.try_send(watcher::WatchHint::Filesystem).unwrap();
        assert!(futures_util::poll!(&mut worker).is_pending());
        advance(scan::DEBOUNCE_QUIET).await;
        hints.try_send(watcher::WatchHint::Filesystem).unwrap();
        let (tx, mut rx) = oneshot::channel();
        if eligible {
            controls.try_send(ScanControl::RefreshIfDue(tx)).unwrap();
        }
        assert!(futures_util::poll!(&mut worker).is_pending());
        if eligible {
            rx.try_recv().unwrap().unwrap();
        }
        assert_eq!(
            diagnostics.watch_refreshes_started.load(Ordering::Acquire),
            0
        );
        advance(scan::DEBOUNCE_QUIET).await;
        if eligible {
            // A full queue ending in shutdown makes starvation observable: the
            // timer must start the scan before the last control is handled.
            let mut replies = Vec::new();
            while controls.capacity() > 1 {
                let (tx, rx) = oneshot::channel();
                controls.try_send(ScanControl::RefreshIfDue(tx)).unwrap();
                replies.push(rx);
            }
            controls.try_send(ScanControl::Shutdown).unwrap();
            worker.await;
            for reply in replies {
                reply.await.unwrap().unwrap();
            }
        } else {
            assert!(futures_util::poll!(&mut worker).is_pending());
            shutdown.send_replace(true);
            worker.await;
        }
        assert_eq!(
            diagnostics.watch_refreshes_started.load(Ordering::Acquire),
            1
        );
    }
}

#[tokio::test(start_paused = true)]
async fn exhausted_subscriber_refresh_waits_for_external_recovery_then_resumes() {
    let calls = Arc::new(AtomicUsize::new(0));
    let count = calls.clone();
    let h = worker_harness(
        Arc::new(move |_, _| {
            if count.fetch_add(1, Ordering::SeqCst) <= scan::RETRY_DELAYS.len() {
                return Err(ScanError::Transient("unavailable".into()));
            }
            Ok(vec![fixture_session("recovered.jsonl", "recovered.jsonl")])
        }),
        Arc::default(),
        Some(Instant::now()),
    );
    let app = app(&h);
    let _stream = events(&app).await;
    advance(INTERVAL).await;
    for (index, delay) in scan::RETRY_DELAYS.into_iter().enumerate() {
        until(|| {
            h.diagnostics
                .catalogue_refresh_retries
                .load(Ordering::Acquire)
                == index as u64 + 1
        })
        .await;
        assert_eq!(started(&h), index as u64 + 1);
        advance(delay).await;
    }
    until(|| h.live_state.borrow().availability == LiveAvailability::Degraded).await;
    let exhausted = 1 + scan::RETRY_DELAYS.len() as u64;
    assert_eq!(started(&h), exhausted);
    advance(INTERVAL * 5).await;
    h.signals.wake.notify_one();
    tokio::task::yield_now().await;
    assert_eq!(started(&h), exhausted);
    let response = get(&app, "/api/sessions", None).await;
    assert_eq!(response.headers()["X-Highwater-Live-Updates"], "active");
    assert_eq!(h.live_state.borrow().revision, 1);
    advance(INTERVAL - Duration::from_millis(1)).await;
    assert_eq!(started(&h), exhausted + 1);
    advance(Duration::from_millis(1)).await;
    until(|| {
        h.diagnostics
            .watch_refreshes_unchanged
            .load(Ordering::Acquire)
            == 1
    })
    .await;
    assert_eq!(started(&h), exhausted + 2);
    stop_scan_harness(h).await;
}

#[tokio::test(start_paused = true)]
async fn fallback_retries_without_spinning_and_stops_after_watcher_loss() {
    let calls = Arc::new(AtomicUsize::new(0));
    let count = calls.clone();
    let h = worker_harness(
        Arc::new(move |_, _| {
            if count.fetch_add(1, Ordering::SeqCst) == 0 {
                return Err(ScanError::Transient("retry".into()));
            }
            Ok(vec![])
        }),
        Arc::default(),
        Some(Instant::now()),
    );
    let app = app(&h);
    let _stream = events(&app).await;
    advance(INTERVAL).await;
    until(|| {
        h.diagnostics
            .catalogue_refresh_retries
            .load(Ordering::Acquire)
            == 1
    })
    .await;
    assert_eq!(started(&h), 1);
    advance(scan::RETRY_DELAYS[0]).await;
    until(|| {
        h.diagnostics
            .watch_refreshes_unchanged
            .load(Ordering::Acquire)
            == 1
    })
    .await;
    h.signals.watcher_failed.store(true, Ordering::Release);
    h.signals.wake.notify_one();
    until(|| h.live_state.borrow().availability == LiveAvailability::Degraded).await;
    advance(INTERVAL * 2).await;
    assert_eq!(started(&h), 2);
    assert_eq!(
        get(&app, "/api/sessions", None).await.headers()["X-Highwater-Live-Updates"],
        "degraded"
    );
    assert_eq!(started(&h), 3);
    stop_scan_harness(h).await;
}

fn app(h: &ScanHarness) -> axum::Router {
    let mut state = test_state_with_executor(
        vec![],
        AnalysisConfig {
            tokenization: TokenizationPolicy::Off,
            perf_diagnostics: false,
        },
        Arc::default(),
        Arc::new(execute_analysis),
    );
    state.catalog = h.catalog.clone();
    state.live_state = h.live_state.clone();
    state.shutdown = h.shutdown.clone();
    state.coordinator = Arc::new(ScanCoordinator {
        controls: h.controls.clone(),
        fallback: Some(h.signals.clone()),
    });
    router(state)
}

async fn get(app: &axum::Router, uri: &str, etag: Option<&str>) -> axum::response::Response {
    let mut req = Request::builder().uri(uri);
    if let Some(tag) = etag {
        req = req.header(header::IF_NONE_MATCH, tag);
    }
    app.clone()
        .oneshot(req.body(Body::empty()).unwrap())
        .await
        .unwrap()
}

#[tokio::test(start_paused = true)]
async fn overdue_conditional_get_discovers_session_without_hints() {
    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().join("new.jsonl");
    let (h, scanner) = silent(vec![dir.path().into()]);
    let app = app(&h);
    let before = home(&app).await;
    let initial = get(&app, "/api/sessions", None).await;
    let tag = initial.headers()[header::ETAG].to_str().unwrap();
    advance(Duration::from_secs(2)).await;
    assert_eq!(
        get(&app, "/api/sessions", Some(tag)).await.status(),
        StatusCode::NOT_MODIFIED
    );
    assert_eq!(started(&h), 0);
    let transcript = fs::read_to_string("fixtures/pi/simple.jsonl").unwrap();
    fs::write(&path, transcript.lines().next().unwrap()).unwrap();
    advance(Duration::from_secs(2)).await;
    assert_eq!(
        get(&app, "/api/sessions", Some(tag)).await.status(),
        StatusCode::NOT_MODIFIED
    );
    advance(INTERVAL).await;
    assert_eq!(
        get(&app, "/api/sessions", Some(tag)).await.status(),
        StatusCode::NOT_MODIFIED
    );
    assert_eq!(scanner.pi_listing_reads(), 1);
    fs::write(path, transcript).unwrap();
    advance(INTERVAL).await;
    let (response, after) = tokio::join!(get(&app, "/api/sessions", Some(tag)), home(&app));
    assert_ne!(before["listRevision"], after["listRevision"]);
    assert_eq!(scanner.pi_listing_reads(), 2);
    assert_eq!(started(&h), 3);
    assert_eq!(response.status(), StatusCode::OK);
    assert!(String::from_utf8(response_body(response).await)
        .unwrap()
        .contains("new.jsonl"));
    stop_scan_harness(h).await;
}
