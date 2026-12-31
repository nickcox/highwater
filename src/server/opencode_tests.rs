use super::*;
use crate::{opencode::storage::CatalogTracker, source::SessionLocator};
use axum::{
    body::{to_bytes, Body},
    http::Request,
};
use rusqlite::{params, Connection};
use serde_json::{json, Value};
use sources::{MixedScanner, SourceSet};
use tower::ServiceExt;

struct DatabaseFixture {
    _directory: tempfile::TempDir,
    path: PathBuf,
    writer: Connection,
}
impl DatabaseFixture {
    fn new() -> Self {
        let directory = tempfile::tempdir().expect("tempdir");
        let path = directory.path().join("synthetic.db");
        let writer = Connection::open(&path).expect("fixture DB");
        writer
            .execute_batch(include_str!("../../fixtures/opencode/legacy-schema.sql"))
            .expect("schema");
        writer.execute("INSERT INTO session (id, directory, title, version, time_created, time_updated) VALUES ('ses_example', '/synthetic', 'Synthetic task', '1.4.0', 10, 100)", []).expect("session");
        let tokens = json!({"input":80,"output":20,"reasoning":0,"cache":{"read":10,"write":0}});
        for (id, at, data) in [
            ("user", 10, json!({"role":"user"})),
            (
                "assistant",
                20,
                json!({"role":"assistant","parentID":"user","providerID":"openai","modelID":"gpt-4.1","time":{"created":20,"completed":25},"tokens":tokens,"cost":0.2,"finish":"stop"}),
            ),
            (
                "next",
                30,
                json!({"role":"assistant","parentID":"user","providerID":"openai","modelID":"gpt-4.1","time":{"created":30,"completed":35},"tokens":tokens,"cost":0.2,"finish":"stop"}),
            ),
        ] {
            writer
                .execute(
                    "INSERT INTO message VALUES (?1,'ses_example',?2,?2,?3)",
                    params![id, at, data.to_string()],
                )
                .expect("message");
        }
        for (id, message, data) in [
            (
                "user_text",
                "user",
                json!({"type":"text","text":"Synthetic user"}),
            ),
            (
                "assistant_text",
                "assistant",
                json!({"type":"text","text":"aaa"}),
            ),
            ("assistant_start", "assistant", json!({"type":"step-start"})),
            (
                "assistant_finish",
                "assistant",
                json!({"type":"step-finish","tokens":tokens,"cost":0.2}),
            ),
            ("next_start", "next", json!({"type":"step-start"})),
            (
                "next_finish",
                "next",
                json!({"type":"step-finish","tokens":tokens,"cost":0.2}),
            ),
        ] {
            writer
                .execute(
                    "INSERT INTO part VALUES (?1,?2,'ses_example',10,10,?3)",
                    params![id, message, data.to_string()],
                )
                .expect("part");
        }
        Self {
            _directory: directory,
            path,
            writer,
        }
    }
    fn add_modern(&self) {
        self.writer
            .execute_batch(include_str!("../../fixtures/opencode/modern-schema.sql"))
            .expect("modern schema");
        self.writer
            .execute_batch(
                &include_str!("../../fixtures/opencode/modern.sql")
                    .replace("ses_modern", "ses_example"),
            )
            .expect("modern records");
    }
    fn sources(&self) -> SourceSet {
        SourceSet {
            searched: Vec::new(),
            pi_roots: Vec::new(),
            databases: vec![self.path.clone()],
            claude_roots: Vec::new(),
            vscode_user_dirs: Vec::new(),
            codex_homes: Vec::new(),
            copilot_homes: Vec::new(),
        }
    }
    fn locator(&self) -> SessionLocator {
        SessionLocator::OpenCode {
            database: self.path.clone(),
            native_id: "ses_example".into(),
        }
    }
    fn edit(&self) {
        self.writer
            .execute(
                "UPDATE part SET data = ?1 WHERE id = 'assistant_text'",
                [json!({"type":"text","text":"bbb"}).to_string()],
            )
            .expect("same-size edit");
    }
    fn wal(&self) {
        self.writer.execute_batch("PRAGMA journal_mode = WAL; PRAGMA wal_autocheckpoint = 0; PRAGMA wal_checkpoint(TRUNCATE);").expect("WAL fixture");
    }
}
fn lazy_app(databases: &[&DatabaseFixture]) -> (axum::Router, Arc<SessionCatalog>) {
    let mut sources = databases[0].sources();
    sources.databases = databases
        .iter()
        .map(|db| db.path.canonicalize().unwrap())
        .collect();
    let mut state = app_state(vec![], Arc::new(AnalysisService::lazy()));
    Arc::get_mut(&mut state.catalog).unwrap().lazy = Some(sources::lazy::Discovery::new(&sources));
    let catalog = state.catalog.clone();
    (router(state), catalog)
}

fn lookup(id: &str) -> Request<Body> {
    Request::builder()
        .uri(format!(
            "/api/sessions/resolve?harness=opencode&providerThreadId={id}"
        ))
        .body(Body::empty())
        .unwrap()
}

async fn assert_lookup_error(response: axum::response::Response, status: StatusCode, code: &str) {
    assert_eq!(response.status(), status);
    let body = to_bytes(response.into_body(), 4096).await.unwrap();
    let error: Value = serde_json::from_slice(&body).unwrap();
    assert_eq!(error["error"]["code"], code);
    assert!(!error.to_string().contains("ses_example"));
    assert!(!error.to_string().contains("synthetic.db"));
}

#[tokio::test]
async fn lazy_opencode_classifies_locked_unsupported_and_invalid_sources() {
    let db = DatabaseFixture::new();
    let (app, _) = lazy_app(&[&db]);
    let resolve = || app.clone().oneshot(lookup("ses_example"));
    db.writer.execute_batch("BEGIN EXCLUSIVE").unwrap();
    assert_lookup_error(
        resolve().await.unwrap(),
        StatusCode::SERVICE_UNAVAILABLE,
        "SESSION_SOURCE_UNAVAILABLE",
    )
    .await;
    db.writer.execute_batch("ROLLBACK").unwrap();
    assert_eq!(resolve().await.unwrap().status(), StatusCode::OK);
    db.writer
        .execute_batch("UPDATE session SET version=''")
        .unwrap();
    assert_lookup_error(
        resolve().await.unwrap(),
        StatusCode::UNPROCESSABLE_ENTITY,
        "SESSION_PARSE_FAILED",
    )
    .await;
    db.writer.execute_batch("DROP TABLE part").unwrap();
    assert_lookup_error(
        resolve().await.unwrap(),
        StatusCode::UNPROCESSABLE_ENTITY,
        "SESSION_SOURCE_UNSUPPORTED",
    )
    .await;
}

#[tokio::test]
async fn lazy_opencode_reads_only_requested_main_sessions_and_rechecks_wal() {
    let db = DatabaseFixture::new();
    db.wal();
    db.writer.execute_batch("INSERT INTO session (id, directory, title, version, time_created, time_updated) VALUES ('broken', '/', 'broken', '', 0, 0)").unwrap();
    db.writer.execute_batch("INSERT INTO session (id, directory, title, version, time_created, time_updated) VALUES ('empty', '/', 'Empty', '1', 0, 0)").unwrap();
    let (app, catalog) = lazy_app(&[&db]);
    let id = crate::source::opencode_reference("ses_example");
    assert_eq!(
        app.clone()
            .oneshot(request(&id, None))
            .await
            .unwrap()
            .status(),
        StatusCode::NOT_FOUND
    );
    for missing in [
        "empty",
        "ses_modern",
        "SES_EXAMPLE",
        "ses_exam",
        "%27%20OR%201",
    ] {
        assert_eq!(
            response_json(&app, lookup(missing)).await,
            json!({"sessionId":null})
        );
    }
    assert_eq!(
        response_json(&app, lookup("ses_example")).await,
        json!({"sessionId":id})
    );
    let first = app.clone().oneshot(request(&id, None)).await.unwrap();
    assert_eq!(first.status(), StatusCode::OK);
    let etag = first.headers()[header::ETAG].to_str().unwrap();
    db.writer.execute_batch("BEGIN").unwrap();
    db.edit();
    assert_eq!(
        app.clone()
            .oneshot(request(&id, Some(etag)))
            .await
            .unwrap()
            .status(),
        StatusCode::NOT_MODIFIED
    );
    db.writer.execute_batch("COMMIT").unwrap();
    assert_eq!(
        app.clone()
            .oneshot(request(&id, Some(etag)))
            .await
            .unwrap()
            .status(),
        StatusCode::OK
    );
    db.writer
        .execute_batch(include_str!("../../fixtures/opencode/modern-schema.sql"))
        .unwrap();
    db.writer
        .execute_batch(include_str!("../../fixtures/opencode/modern.sql"))
        .unwrap();
    let modern = crate::source::opencode_reference("ses_modern");
    assert_eq!(
        response_json(&app, lookup("ses_modern")).await,
        json!({"sessionId":modern})
    );
    assert_eq!(
        response_json(&app, request(&modern, None)).await["session"]["id"],
        "ses_modern"
    );
    db.writer
        .execute_batch("UPDATE session_v2 SET parent_id='ses_example'")
        .unwrap();
    assert_eq!(
        response_json(&app, lookup("ses_modern")).await,
        json!({"sessionId":null})
    );
    assert_eq!(
        app.oneshot(request(&modern, None)).await.unwrap().status(),
        StatusCode::NOT_FOUND
    );
    assert!(catalog.snapshot().unwrap().sessions.is_empty());
}

#[tokio::test]
async fn lazy_opencode_requires_a_new_lookup_after_replacement() {
    let db = DatabaseFixture::new();
    let (app, _) = lazy_app(&[&db]);
    let result = response_json(&app, lookup("ses_example")).await;
    let id = result["sessionId"].as_str().unwrap();
    drop(db.writer);
    let moved = db.path.with_extension("original");
    std::fs::rename(&db.path, &moved).unwrap();
    #[cfg(unix)]
    {
        std::os::unix::fs::symlink(&moved, &db.path).unwrap();
        let response = app.clone().oneshot(request(id, None)).await.unwrap();
        assert_lookup_error(
            response,
            StatusCode::SERVICE_UNAVAILABLE,
            "SESSION_SOURCE_UNAVAILABLE",
        )
        .await;
        std::fs::remove_file(&db.path).unwrap();
    }
    std::fs::copy(moved, &db.path).unwrap();
    let response = app.clone().oneshot(request(id, None)).await.unwrap();
    assert_eq!(response.status(), StatusCode::NOT_FOUND);
    assert_eq!(response_json(&app, lookup("ses_example")).await, result);
    assert_eq!(
        app.oneshot(request(id, None)).await.unwrap().status(),
        StatusCode::OK
    );
}

#[tokio::test]
async fn lazy_opencode_rejects_ambiguous_missing_and_changed_databases() {
    let a = DatabaseFixture::new();
    let b = DatabaseFixture::new();
    let (app, _) = lazy_app(&[&a, &b]);
    let resolve = || app.clone().oneshot(lookup("ses_example"));
    assert_eq!(resolve().await.unwrap().status(), StatusCode::CONFLICT);
    b.writer
        .execute_batch("UPDATE session SET id='other'")
        .unwrap();
    let id = response_json(&app, lookup("ses_example")).await["sessionId"]
        .as_str()
        .unwrap()
        .to_owned();
    let read = || app.clone().oneshot(request(&id, None));
    b.writer
        .execute_batch("UPDATE session SET id='ses_example'")
        .unwrap();
    assert_eq!(read().await.unwrap().status(), StatusCode::CONFLICT);
    a.writer.execute_batch("DELETE FROM session").unwrap();
    assert_eq!(read().await.unwrap().status(), StatusCode::NOT_FOUND);
    assert_eq!(resolve().await.unwrap().status(), StatusCode::OK);
    drop(a.writer);
    std::fs::remove_file(&a.path).unwrap();
    assert_lookup_error(
        read().await.unwrap(),
        StatusCode::SERVICE_UNAVAILABLE,
        "SESSION_SOURCE_UNAVAILABLE",
    )
    .await;
    assert!(!a.path.exists());
    std::fs::write(&a.path, b"invalid database").unwrap();
    assert_lookup_error(
        resolve().await.unwrap(),
        StatusCode::UNPROCESSABLE_ENTITY,
        "SESSION_PARSE_FAILED",
    )
    .await;
}

#[test]
fn statistics_follow_database_revisions_and_keep_partial_results() {
    let db = DatabaseFixture::new();
    let scanner = scanner(&db.sources());
    let snapshot = || {
        SessionCatalog::new("test".into(), scan(&scanner), true)
            .snapshot()
            .unwrap()
    };
    let read = |snapshot: &catalog::CatalogSnapshot| {
        let mut rows = totals::statistics(snapshot, &scanner);
        let (_, result) = rows.next().unwrap();
        assert!(rows.next().is_none());
        result
    };
    let legacy = snapshot();
    let (figures, daily) = read(&legacy).unwrap();
    assert_eq!(figures.calls.unwrap().count, 2);
    let calls = daily.calls.unwrap();
    assert_eq!(calls.len(), 1);
    assert_eq!(calls[0].totals.calls, 2);
    assert_eq!(calls[0].totals.cache.sums, Some((180, 20)));
    assert_eq!(daily.prompts.unwrap()[&None], 1);

    db.edit();
    assert_eq!(read(&legacy).unwrap_err(), totals::StatisticsError::Changed);

    db.add_modern();
    let (modern, daily) = read(&snapshot()).unwrap();
    assert_eq!(modern.calls.as_ref().unwrap().count, 3);
    assert_eq!(
        daily.prompts.unwrap()[&chrono::DateTime::from_timestamp_millis(90)
            .map(|t| t.with_timezone(&chrono::Local).date_naive())],
        1
    );
    // SQLite extracts the first key, while the figures parser accepts the last.
    db.writer
        .execute_batch(
            r#"UPDATE session_message SET data='{"text":1,"text":"Question"}' WHERE id='msg_user'"#,
        )
        .unwrap();
    let (figures, partial) = read(&snapshot()).unwrap();
    assert_eq!(figures, modern);
    assert!(partial.prompts.is_none());
    assert_eq!(
        partial
            .calls
            .unwrap()
            .iter()
            .map(|c| c.totals.calls)
            .sum::<u64>(),
        3
    );
}

fn config() -> AnalysisConfig {
    AnalysisConfig {
        tokenization: TokenizationPolicy::Heuristic,
        perf_diagnostics: false,
    }
}
fn scanner(sources: &SourceSet) -> MixedScanner {
    MixedScanner::new(sources, Arc::new(watcher::WatchSignals::default()))
}
fn scan(scanner: &MixedScanner) -> Vec<SessionFile> {
    scanner
        .scan(Arc::new(AtomicBool::new(false)))
        .expect("discovery")
}
fn app(entries: Vec<SessionFile>, service: Arc<AnalysisService>) -> axum::Router {
    router(app_state(entries, service))
}

fn app_state(entries: Vec<SessionFile>, service: Arc<AnalysisService>) -> AppState {
    let (live_state, _) = watch::channel(LiveState {
        generation: "0".repeat(32),
        revision: 0,
        availability: LiveAvailability::Active,
    });
    let (shutdown, _) = watch::channel(false);
    let (controls, _) = mpsc::channel(32);
    AppState {
        projects: Arc::default(),
        source_locations: Arc::default(),
        prompt_index: None,
        catalog: Arc::new(SessionCatalog::new("0".repeat(32), entries, true)),
        live_state,
        shutdown,
        coordinator: Arc::new(ScanCoordinator {
            controls,
            fallback: None,
        }),
        config: config(),
        analysis: service,
    }
}
fn request(id: &str, etag: Option<&str>) -> Request<Body> {
    let mut builder = Request::builder().uri(format!("/api/sessions/{id}/analysis"));
    if let Some(etag) = etag {
        builder = builder.header(header::IF_NONE_MATCH, etag);
    }
    builder.body(Body::empty()).expect("request")
}

async fn response_json(app: &axum::Router, request: Request<Body>) -> Value {
    let response = app.clone().oneshot(request).await.unwrap();
    assert_eq!(response.status(), StatusCode::OK);
    serde_json::from_slice(&to_bytes(response.into_body(), usize::MAX).await.unwrap()).unwrap()
}

#[tokio::test]
async fn catalogue_cost_matches_analysis_header_for_both_opencode_layouts() {
    for modern in [false, true] {
        let fixture = DatabaseFixture::new();
        if modern {
            fixture.add_modern();
        }
        let entries = scan(&scanner(&fixture.sources()));
        assert_eq!(entries.len(), 1);
        let id = entries[0].id.clone();
        let state = app_state(
            entries,
            Arc::new(AnalysisService::new(Arc::new(execute_analysis))),
        );
        let mut updates = state.live_state.subscribe();
        let shutdown = state.shutdown.clone();
        let catalog = Arc::clone(&state.catalog);
        let live = state.live_state.clone();
        let app = router(state);
        let listing = || Request::get("/api/sessions").body(Body::empty()).unwrap();
        assert!(response_json(&app, listing()).await["sessions"][0]
            .get("total")
            .is_none());
        let worker = tokio::spawn(totals::run(
            catalog,
            live,
            shutdown.subscribe(),
            totals::Storage {
                location: None,
                index: None,
                perf_diagnostics: false,
                scanner: None,
                refresh: None,
            },
        ));
        tokio::time::timeout(Duration::from_secs(5), updates.changed())
            .await
            .unwrap()
            .unwrap();
        let analysis = response_json(&app, request(&id, None)).await;
        let mut header = analysis["session"]["costSummary"].clone();
        header.as_object_mut().unwrap().remove("priceData").unwrap();
        assert_eq!(
            response_json(&app, listing()).await["sessions"][0]["total"],
            json!({"kind": "estimate", "summary": header})
        );
        shutdown.send_replace(true);
        worker.await.unwrap();
    }
}

#[tokio::test]
async fn modern_http_wal_refresh_and_generation_switch_never_reuse_stale_analysis() {
    let fixture = DatabaseFixture::new();
    fixture.add_modern();
    fixture.wal();
    let scanner = scanner(&fixture.sources());
    let entries = scan(&scanner);
    assert_eq!(entries.len(), 1, "same ID in two generations lists once");
    let id = entries[0].id.clone();
    let service = Arc::new(AnalysisService::new(Arc::new(execute_analysis)));
    let app = app(entries, service);
    let first = app
        .clone()
        .oneshot(request(&id, None))
        .await
        .expect("modern response");
    assert_eq!(first.status(), StatusCode::OK);
    let etag = first.headers()[header::ETAG]
        .to_str()
        .expect("etag")
        .to_owned();
    let payload: Value =
        serde_json::from_slice(&to_bytes(first.into_body(), usize::MAX).await.expect("body"))
            .expect("analysis");
    assert_eq!(payload["modelCalls"].as_array().expect("calls").len(), 3);
    assert!(payload["reconstruction"]["explanationCodes"]
        .as_array()
        .expect("coverage")
        .contains(&json!("storageGenerationSelection")));
    assert_eq!(
        app.clone()
            .oneshot(request(&id, Some(&etag)))
            .await
            .expect("unchanged")
            .status(),
        StatusCode::NOT_MODIFIED
    );
    let before = std::fs::read(&fixture.path).expect("main database");
    fixture.writer.execute("UPDATE session_message SET data=replace(data,'Synthetic modern question','Synthetic modern revision') WHERE id='msg_user'", []).expect("WAL-only body update");
    assert_eq!(
        std::fs::read(&fixture.path).expect("unchanged main"),
        before
    );
    let changed = app
        .clone()
        .oneshot(request(&id, Some(&etag)))
        .await
        .expect("fresh modern response");
    assert_eq!(changed.status(), StatusCode::OK);
    let changed_etag = changed.headers()[header::ETAG]
        .to_str()
        .expect("new etag")
        .to_owned();
    assert_ne!(etag, changed_etag);
    let payload: Value = serde_json::from_slice(
        &to_bytes(changed.into_body(), usize::MAX)
            .await
            .expect("body"),
    )
    .expect("analysis");
    assert!(payload["contextItems"]
        .as_array()
        .expect("items")
        .iter()
        .any(|item| item["preview"]["text"]
            .as_str()
            .is_some_and(|text| text.contains("Synthetic modern revision"))));
    fixture
        .writer
        .execute("UPDATE session SET time_updated=101", [])
        .expect("legacy writes after migration");
    let legacy = app
        .oneshot(request(&id, Some(&changed_etag)))
        .await
        .expect("generation switch");
    assert_eq!(legacy.status(), StatusCode::OK);
    let payload: Value = serde_json::from_slice(
        &to_bytes(legacy.into_body(), usize::MAX)
            .await
            .expect("body"),
    )
    .expect("legacy analysis");
    assert_eq!(
        payload["modelCalls"]
            .as_array()
            .expect("legacy calls")
            .len(),
        2
    );
}

#[test]
fn modern_only_catalog_and_tracker_do_not_need_legacy_tables() {
    let fixture = DatabaseFixture::new();
    fixture.add_modern();
    fixture
        .writer
        .execute_batch("DROP TABLE part; DROP TABLE message; DROP TABLE session;")
        .expect("native modern-only install");
    fixture.wal();
    let scanner = scanner(&fixture.sources());
    let before = scan(&scanner);
    assert_eq!(before.len(), 1);
    assert_eq!(before[0].display_name, "Synthetic modern task");
    fixture.writer.execute("UPDATE session_message SET data=replace(data,'Synthetic modern question','Synthetic modern revision') WHERE id='msg_user'", []).expect("body-only commit");
    let after = scan(&scanner);
    assert_ne!(before, after);
    assert_eq!(before[0].modified_at, after[0].modified_at);
    fixture
        .writer
        .execute_batch("DELETE FROM session_message; DELETE FROM session_v2")
        .expect("delete modern session");
    assert!(scan(&scanner).is_empty());
}

#[test]
fn sqlite_catalog_tracker_detects_wal_commits_without_session_timestamps() {
    let fixture = DatabaseFixture::new();
    fixture.wal();
    let mut tracker = CatalogTracker::new(&fixture.path).expect("tracker");
    let before = tracker.observe(&fixture.path).expect("version");
    let main = std::fs::read(&fixture.path).expect("main bytes");
    fixture.edit();
    assert_eq!(main, std::fs::read(&fixture.path).expect("unchanged main"));
    assert!(tracker.observe(&fixture.path).expect("WAL version") > before);
    let next = tracker.observe(&fixture.path).expect("stable version");
    assert_eq!(next, tracker.observe(&fixture.path).expect("unchanged"));

    fixture
        .writer
        .execute_batch("PRAGMA wal_checkpoint(TRUNCATE)")
        .expect("truncate WAL");
    let checkpointed = tracker
        .observe(&fixture.path)
        .expect("checkpointed version");
    assert_eq!(
        checkpointed,
        tracker.observe(&fixture.path).expect("empty WAL")
    );
    fixture
        .writer
        .execute_batch(
            "UPDATE part SET data = '{\"type\":\"text\",\"text\":\"Changed again\"}' WHERE id = 'user_text';
             PRAGMA wal_checkpoint(TRUNCATE)",
        )
        .expect("truncate WAL after a commit");
    assert!(
        tracker
            .observe(&fixture.path)
            .expect("commit and checkpoint")
            > checkpointed
    );
}

fn listed_revision(session: &SessionFile) -> Option<u64> {
    session.opencode.map(|state| state.revision)
}

fn pending_batch(catalog: &SessionCatalog, database: &FsPath) -> opencode_prompts::PromptBatch {
    let snapshot = catalog.snapshot().expect("catalogue");
    opencode_prompts::pending_batches(&snapshot.sessions)
        .remove(database)
        .expect("pending prompts")
}

#[tokio::test]
async fn background_prompts_survive_commits_and_fill_new_sessions() {
    let fixture = DatabaseFixture::new();
    fixture.wal();
    let scanner = Arc::new(scanner(&fixture.sources()));
    let initial = scan(&scanner);
    assert!(initial[0].first_prompt.is_none());
    let catalog = Arc::new(SessionCatalog::new("test".into(), initial, true));
    let (live, mut updates) = watch::channel(LiveState {
        generation: "test".into(),
        revision: 0,
        availability: LiveAvailability::Active,
    });
    let (shutdown, stop) = watch::channel(false);
    let (controls, _) = mpsc::channel(32);
    let app = router(AppState {
        projects: Arc::default(),
        source_locations: Arc::default(),
        prompt_index: None,
        catalog: Arc::clone(&catalog),
        live_state: live.clone(),
        shutdown: shutdown.clone(),
        coordinator: Arc::new(ScanCoordinator {
            controls,
            fallback: None,
        }),
        config: config(),
        analysis: Arc::new(AnalysisService::new(Arc::new(execute_analysis))),
    });
    let worker = tokio::spawn(opencode_prompts::run(
        Arc::clone(&scanner),
        Arc::clone(&catalog),
        live,
        stop,
    ));
    let status = || {
        Request::post("/api/statistics")
            .header("content-type", "application/json")
            .body(Body::from(r#"{"statusOnly":true}"#))
            .unwrap()
    };
    let before = response_json(&app, status()).await;
    let listing = Request::get("/api/sessions").body(Body::empty()).unwrap();
    let body = response_json(&app, listing).await;
    assert!(body["sessions"][0].get("firstPrompt").is_none());

    async fn published(updates: &mut watch::Receiver<LiveState>) -> u64 {
        tokio::time::timeout(Duration::from_secs(5), updates.changed())
            .await
            .expect("prompt publication")
            .expect("live channel");
        updates.borrow_and_update().revision
    }

    assert_eq!(published(&mut updates).await, 1);
    let after = response_json(&app, status()).await;
    assert_ne!(before["listRevision"], after["listRevision"]);
    let filled = catalog.snapshot().expect("filled catalogue");
    assert_eq!(
        filled.sessions[0].first_prompt.as_deref(),
        Some("Synthetic user")
    );
    assert!(!catalog
        .install(scan(&scanner), true)
        .expect("unchanged scan"));

    fixture.writer.execute_batch(
        "UPDATE part SET data = '{\"type\":\"text\",\"text\":\"Edited prompt\"}' WHERE id = 'user_text';
         INSERT INTO session (id,directory,title,version,time_created,time_updated)
           VALUES ('ses_child','/synthetic','Child','1.4.0',20,200);
         INSERT INTO message VALUES ('child_user','ses_child',20,20,'{\"role\":\"user\"}');
         INSERT INTO message VALUES ('child_response','ses_child',21,21,'{\"role\":\"assistant\"}');
         INSERT INTO part VALUES ('child_text','child_user','ses_child',20,20,'{\"type\":\"text\",\"text\":\"Child prompt\"}');",
    ).expect("WAL commits");
    let entries = scan(&scanner);
    assert_eq!(entries.len(), 2);
    assert!(entries.iter().all(|session| session.first_prompt.is_none()));
    assert!(catalog.install(entries, true).expect("changed scan"));
    let pending = pending_batch(&catalog, &fixture.path);
    assert_eq!(pending.sessions.len(), 1);
    assert!(pending.sessions.contains_key("ses_child"));
    assert_eq!(published(&mut updates).await, 3);
    let filled = catalog.snapshot().expect("refilled catalogue");
    for (id, prompt) in [
        ("ses_example", "Synthetic user"),
        ("ses_child", "Child prompt"),
    ] {
        let entry = filled
            .sessions
            .iter()
            .find(|entry| entry.id == crate::source::opencode_reference(id))
            .expect("published session");
        assert_eq!(entry.first_prompt.as_deref(), Some(prompt));
    }

    shutdown.send_replace(true);
    tokio::time::timeout(Duration::from_secs(2), worker)
        .await
        .expect("prompt worker stopped")
        .expect("prompt worker");
}

#[test]
fn a_commit_during_open_code_listing_keeps_the_catalogue_complete() {
    let fixture = DatabaseFixture::new();
    fixture.wal();
    let signals = Arc::new(watcher::WatchSignals::default());
    let scanner = MixedScanner::new(&fixture.sources(), Arc::clone(&signals));
    let writer = Connection::open(&fixture.path).expect("concurrent WAL writer");
    scanner.after_first_database_row(&fixture.path, move || {
        writer
            .execute_batch(
                "BEGIN;
                 UPDATE session SET title = 'Updated title';
                 UPDATE part SET data = '{\"type\":\"text\",\"text\":\"Updated prompt\"}' WHERE id = 'user_text';
                 COMMIT;",
            )
            .expect("commit while the listing transaction is open");
    });
    let initial = scan(&scanner);
    let complete = !signals.sources_degraded.load(Ordering::Acquire);
    assert!(
        complete,
        "a successful snapshot must not degrade the source"
    );
    assert_eq!(initial.len(), 1);
    assert_eq!(initial[0].display_name, "Synthetic task");
    assert!(initial[0].first_prompt.is_none());
    let old_revision = listed_revision(&initial[0]).expect("initial revision");
    let catalog = SessionCatalog::new("test".into(), initial, complete);

    let refreshed = scan(&scanner);
    assert_eq!(refreshed.len(), 1);
    assert_eq!(refreshed[0].display_name, "Updated title");
    let new_revision = listed_revision(&refreshed[0]).expect("refreshed revision");
    assert!(new_revision > old_revision);
    assert!(catalog
        .install(refreshed, !signals.sources_degraded.load(Ordering::Acquire))
        .expect("publish refreshed catalogue"));
    assert_eq!(
        opencode_prompts::read_and_install(
            &scanner,
            &catalog,
            &fixture.path,
            &pending_batch(&catalog, &fixture.path),
            Arc::new(AtomicBool::new(false)),
            || {},
        ),
        Some(2)
    );
    let snapshot = catalog.snapshot().expect("catalogue with prompts");
    assert!(snapshot.complete);
    assert_eq!(
        snapshot.sessions[0].first_prompt.as_deref(),
        Some("Updated prompt")
    );
}

#[test]
fn a_commit_during_a_prompt_read_can_publish_into_the_newer_catalogue() {
    let fixture = DatabaseFixture::new();
    fixture.wal();
    let scanner = scanner(&fixture.sources());
    let catalog = SessionCatalog::new("test".into(), scan(&scanner), true);
    let batch = pending_batch(&catalog, &fixture.path);
    let mut changed = false;
    let revision = opencode_prompts::read_and_install(
        &scanner,
        &catalog,
        &fixture.path,
        &batch,
        Arc::new(AtomicBool::new(false)),
        || {
            fixture.writer.execute(
                "UPDATE part SET data = '{\"type\":\"text\",\"text\":\"Later prompt\"}' WHERE id = 'user_text'",
                [],
            ).expect("commit while the prompt transaction is open");
            let entries = scan(&scanner);
            assert!(listed_revision(&entries[0]).expect("new revision") > batch.revision);
            changed = catalog
                .install(entries, true)
                .expect("install newer catalogue");
        },
    );
    assert!(changed);
    assert_eq!(revision, Some(2));
    let snapshot = catalog.snapshot().expect("published prompt");
    assert_eq!(
        snapshot.sessions[0].first_prompt.as_deref(),
        Some("Synthetic user")
    );
}

#[cfg(unix)]
#[test]
fn a_database_replaced_during_a_prompt_read_rejects_the_batch() {
    let fixture = DatabaseFixture::new();
    let replacement = DatabaseFixture::new();
    replacement.writer.execute(
        "UPDATE part SET data = '{\"type\":\"text\",\"text\":\"Replacement prompt\"}' WHERE id = 'user_text'",
        [],
    ).expect("replacement prompt");
    let scanner = scanner(&fixture.sources());
    let catalog = SessionCatalog::new("test".into(), scan(&scanner), true);
    let batch = pending_batch(&catalog, &fixture.path);
    assert_eq!(
        opencode_prompts::read_and_install(
            &scanner,
            &catalog,
            &fixture.path,
            &batch,
            Arc::new(AtomicBool::new(false)),
            || std::fs::rename(&replacement.path, &fixture.path)
                .expect("replace the database during the read"),
        ),
        None
    );
    assert_eq!(catalog.snapshot().expect("old catalogue").revision, 0);
    assert!(catalog
        .install(scan(&scanner), true)
        .expect("install replacement catalogue"));
    assert_eq!(
        opencode_prompts::read_and_install(
            &scanner,
            &catalog,
            &fixture.path,
            &pending_batch(&catalog, &fixture.path),
            Arc::new(AtomicBool::new(false)),
            || {},
        ),
        Some(2)
    );
    assert_eq!(
        catalog.snapshot().expect("replacement catalogue").sessions[0]
            .first_prompt
            .as_deref(),
        Some("Replacement prompt")
    );
}

#[tokio::test]
async fn a_successful_unchanged_scan_retries_prompts_after_a_database_error() {
    let fixture = DatabaseFixture::new();
    let signals = Arc::new(watcher::WatchSignals::default());
    let scanner = MixedScanner::new(&fixture.sources(), Arc::clone(&signals));
    let catalog = SessionCatalog::new("test".into(), scan(&scanner), true);
    let batch = pending_batch(&catalog, &fixture.path);
    let cancelled = Arc::new(AtomicBool::new(false));
    fixture
        .writer
        .execute_batch("BEGIN EXCLUSIVE")
        .expect("lock database");
    assert!(!catalog
        .install(scan(&scanner), false)
        .expect("retain catalogue"));
    assert!(signals.sources_degraded.load(Ordering::Acquire));
    tokio::time::timeout(
        Duration::from_secs(2),
        catalog.prompt_sources_changed.notified(),
    )
    .await
    .expect("consume the failed scan notification");
    assert_eq!(
        opencode_prompts::read_and_install(
            &scanner,
            &catalog,
            &fixture.path,
            &batch,
            Arc::clone(&cancelled),
            || {},
        ),
        None
    );
    fixture
        .writer
        .execute_batch("ROLLBACK")
        .expect("release lock without committing");
    let recovered = scan(&scanner);
    assert_eq!(listed_revision(&recovered[0]), Some(batch.revision));
    assert!(!signals.sources_degraded.load(Ordering::Acquire));
    assert!(!catalog
        .install(recovered, true)
        .expect("unchanged recovery"));
    tokio::time::timeout(
        Duration::from_secs(2),
        catalog.prompt_sources_changed.notified(),
    )
    .await
    .expect("wake the worker after recovery");
    assert_eq!(
        opencode_prompts::read_and_install(
            &scanner,
            &catalog,
            &fixture.path,
            &pending_batch(&catalog, &fixture.path),
            cancelled,
            || {},
        ),
        Some(1)
    );
}

#[test]
fn a_session_without_a_prompt_is_checked_once() {
    let fixture = DatabaseFixture::new();
    fixture
        .writer
        .execute("DELETE FROM part WHERE id = 'user_text'", [])
        .expect("remove prompt");
    let scanner = scanner(&fixture.sources());
    let catalog = SessionCatalog::new("test".into(), scan(&scanner), true);
    assert_eq!(
        opencode_prompts::read_and_install(
            &scanner,
            &catalog,
            &fixture.path,
            &pending_batch(&catalog, &fixture.path),
            Arc::new(AtomicBool::new(false)),
            || {},
        ),
        None
    );
    let initial = catalog.snapshot().expect("no visible prompt change");
    assert_eq!(initial.revision, 0);
    assert!(opencode_prompts::pending_batches(&initial.sessions).is_empty());
    fixture.edit();
    assert!(catalog
        .install(scan(&scanner), true)
        .expect("install new revision"));
    let changed = catalog.snapshot().expect("changed catalogue");
    assert!(changed.sessions[0].first_prompt.is_none());
    assert!(opencode_prompts::pending_batches(&changed.sessions).is_empty());
}

#[test]
fn malformed_prompt_does_not_block_good_prompts_or_leave_work_pending() {
    let fixture = DatabaseFixture::new();
    fixture
        .writer
        .execute_batch(
            "INSERT INTO session (id,directory,title,version,time_created,time_updated) VALUES
               ('ses_malformed','/synthetic','Malformed','1.4.0',10,110),
               ('ses_other','/synthetic','Other','1.4.0',10,120);
             INSERT INTO message VALUES
               ('bad_user','ses_malformed',10,10,'{\"role\":\"user\"}'),
               ('bad_response','ses_malformed',20,20,'{\"role\":\"assistant\"}'),
               ('other_user','ses_other',10,10,'{\"role\":\"user\"}'),
               ('other_response','ses_other',20,20,'{\"role\":\"assistant\"}');
             INSERT INTO part VALUES
               ('bad_text','bad_user','ses_malformed',10,10,'{'),
               ('other_text','other_user','ses_other',10,10,'{\"type\":\"text\",\"text\":\"Other prompt\"}');",
        )
        .expect("sessions with good and malformed prompts");
    let scanner = scanner(&fixture.sources());
    let catalog = SessionCatalog::new("test".into(), scan(&scanner), true);
    let mut checked = 0;
    assert_eq!(
        opencode_prompts::read_and_install(
            &scanner,
            &catalog,
            &fixture.path,
            &pending_batch(&catalog, &fixture.path),
            Arc::new(AtomicBool::new(false)),
            || checked += 1,
        ),
        Some(1)
    );
    let snapshot = catalog.snapshot().expect("published catalogue");
    assert!(snapshot.complete);
    assert_eq!(checked, 3);
    let prompts: Vec<_> = snapshot
        .sessions
        .iter()
        .map(|session| session.first_prompt.as_deref())
        .collect();
    assert_eq!(
        prompts,
        [Some("Other prompt"), None, Some("Synthetic user")]
    );
    assert!(opencode_prompts::pending_batches(&snapshot.sessions).is_empty());

    fixture.edit();
    assert!(catalog
        .install(scan(&scanner), true)
        .expect("install the next scan"));
    let snapshot = catalog.snapshot().expect("refreshed catalogue");
    assert!(opencode_prompts::pending_batches(&snapshot.sessions).is_empty());
    let prompts: Vec<_> = snapshot
        .sessions
        .iter()
        .map(|session| session.first_prompt.as_deref())
        .collect();
    assert_eq!(
        prompts,
        [Some("Other prompt"), None, Some("Synthetic user")]
    );
}

#[test]
fn blank_opencode_titles_keep_catalogue_text_but_use_a_home_fallback() {
    let fixture = DatabaseFixture::new();
    for title in ["", " \t ", "Untitled session"] {
        fixture
            .writer
            .execute("UPDATE session SET title=?1", [title])
            .unwrap();
        let entries = scan(&scanner(&fixture.sources()));
        let entry = &entries[0];
        assert_eq!(entry.display_name, title);
        assert_eq!(
            entry.fallback_id.as_ref(),
            title.trim().is_empty().then_some(&entry.id)
        );
    }
}

#[test]
fn synchronous_catalogue_includes_opencode_prompts() {
    let fixture = DatabaseFixture::new();
    let entries = scan(&scanner(&fixture.sources()).with_opencode_prompts());
    assert_eq!(entries[0].first_prompt.as_deref(), Some("Synthetic user"));
}

#[test]
fn initial_scan_matches_serial_order_and_reuses_provider_caches() {
    let fixture = DatabaseFixture::new();
    let mut sources = fixture.sources();
    let root = std::fs::canonicalize("fixtures/pi").unwrap();
    sources.pi_roots = vec![root.clone(), root.join("missing"), root];
    let claude = std::fs::canonicalize("fixtures/claude-code/projects").unwrap();
    sources.claude_roots = vec![claude.clone(), claude];
    let serial = scan(&scanner(&sources));
    let signals = Arc::new(watcher::WatchSignals::default());
    let scanner = MixedScanner::new(&sources, Arc::clone(&signals));
    let initial = scanner
        .initial_server_scan(Arc::new(AtomicBool::new(false)))
        .unwrap();
    let reads = scanner.pi_listing_reads();
    assert!(reads > 0);
    assert!(initial
        .iter()
        .any(|entry| entry.harness == Harness::ClaudeCode));
    assert!(!signals.sources_degraded.load(Ordering::Acquire));
    let expected = serde_json::to_value(serial).unwrap();
    assert_eq!(serde_json::to_value(initial).unwrap(), expected);
    assert_eq!(serde_json::to_value(scan(&scanner)).unwrap(), expected);
    assert_eq!(scanner.pi_listing_reads(), reads);
    assert_eq!(scanner.database_discovery_attempts(), [1]);
}

#[test]
fn cancelled_initial_listing_retries_on_the_next_serial_scan() {
    let fixture = DatabaseFixture::new();
    let mut sources = fixture.sources();
    sources
        .pi_roots
        .push(std::fs::canonicalize("fixtures/pi").unwrap());
    let scanner = scanner(&sources);
    let cancelled = Arc::new(AtomicBool::new(false));
    let flag = Arc::clone(&cancelled);
    scanner.after_first_database_row(&fixture.path, move || flag.store(true, Ordering::Release));
    assert!(matches!(
        scanner.initial_server_scan(cancelled),
        Err(ScanError::Cancelled)
    ));
    let entries = scan(&scanner);
    assert!(entries
        .iter()
        .any(|entry| entry.harness == Harness::OpenCode));
    assert!(entries.iter().any(|entry| entry.harness == Harness::Pi));
    assert_eq!(scanner.database_discovery_attempts(), [2]);
}

#[test]
fn initial_database_failure_keeps_pi_and_recovers_on_refresh() {
    let fixture = DatabaseFixture::new();
    let mut sources = fixture.sources();
    sources
        .pi_roots
        .push(std::fs::canonicalize("fixtures/pi").unwrap());
    let signals = Arc::new(watcher::WatchSignals::default());
    let scanner = MixedScanner::new(&sources, Arc::clone(&signals));
    fixture.writer.execute_batch("BEGIN EXCLUSIVE").unwrap();
    let initial = scanner
        .initial_server_scan(Arc::new(AtomicBool::new(false)))
        .unwrap();
    assert!(signals.sources_degraded.load(Ordering::Acquire));
    assert!(!initial.is_empty());
    assert!(initial.iter().all(|entry| entry.harness == Harness::Pi));
    fixture.writer.execute_batch("ROLLBACK").unwrap();
    assert_eq!(scan(&scanner).len(), initial.len() + 1);
    assert!(!signals.sources_degraded.load(Ordering::Acquire));
}

#[test]
fn mixed_catalog_metadata_has_harness_relationships_and_no_database_locator() {
    let fixture = DatabaseFixture::new();
    fixture.writer.execute("INSERT INTO session (id,parent_id,directory,title,version,time_created,time_updated) VALUES ('ses_child','ses_example','/synthetic','Child','1.4.0',20,200)", []).expect("child");
    fixture
        .writer
        .execute(
            "INSERT INTO message VALUES ('msg_child','ses_child',20,20,'{\"role\":\"assistant\"}')",
            [],
        )
        .expect("child response");
    let mut sources = fixture.sources();
    sources.pi_roots = vec![std::fs::canonicalize("fixtures/pi").expect("Pi fixtures")];
    let entries = scan(&scanner(&sources));
    assert!(entries.iter().any(|entry| entry.harness == Harness::Pi));
    let child = entries
        .iter()
        .find(|entry| entry.display_name == "Child")
        .expect("child");
    assert_eq!(child.harness, Harness::OpenCode);
    assert_eq!(
        child.parent_reference.as_deref(),
        Some(crate::source::opencode_reference("ses_example").as_str())
    );
    let json = serde_json::to_value(child).expect("listing");
    assert!(json["byteSize"].is_null());
    assert!(json.get("path").is_none());
    assert!(json.get("locator").is_none());
    assert!(!json.to_string().contains("synthetic.db"));
}

#[test]
fn database_only_defaults_and_explicit_pi_only_configuration_are_supported() {
    let fixture = DatabaseFixture::new();
    let home = fixture._directory.path().join("home");
    let data = fixture._directory.path().join("data");
    std::fs::create_dir_all(data.join("opencode")).expect("data home");
    std::fs::copy(&fixture.path, data.join("opencode/opencode.db")).expect("default DB");
    let defaults = SourceSet::configured(
        super::SourceArgs::default(),
        &super::sources::default_pi_roots(&home, |_| None),
        &home,
        &data,
        None,
        &[],
        None,
        None,
        None,
    )
    .expect("OpenCode-only defaults");
    assert!(defaults.pi_roots.is_empty());
    assert_eq!(defaults.databases.len(), 1);
    let pi = std::fs::canonicalize("fixtures/pi").expect("Pi fixtures");
    let explicit = SourceSet::configured(
        super::SourceArgs {
            pi_root: vec![pi],
            no_default_sources: true,
            ..Default::default()
        },
        &super::sources::default_pi_roots(&home, |_| None),
        &home,
        &data,
        None,
        &[],
        None,
        None,
        None,
    )
    .expect("Pi-only");
    assert!(explicit.databases.is_empty());
    assert!(SourceSet::configured(
        super::SourceArgs {
            pi_root: vec![home.join("missing")],
            ..Default::default()
        },
        &super::sources::default_pi_roots(&home, |_| None),
        &home,
        &data,
        None,
        &[],
        None,
        None,
        None,
    )
    .is_err());
    assert!(SourceSet::configured(
        super::SourceArgs {
            opencode_db: vec![data.join("missing.db")],
            ..Default::default()
        },
        &super::sources::default_pi_roots(&home, |_| None),
        &home,
        &data,
        None,
        &[],
        None,
        None,
        None,
    )
    .is_err());
}

#[test]
fn database_catalog_changes_for_part_only_commits_and_removes_deleted_sessions() {
    let fixture = DatabaseFixture::new();
    fixture.wal();
    let scanner = scanner(&fixture.sources());
    let before = scan(&scanner);
    assert_eq!(before, scan(&scanner));
    assert_eq!(scanner.database_discovery_attempts(), [1]);
    fixture.edit();
    let after = scan(&scanner);
    assert_ne!(before, after);
    assert_eq!(before[0].modified_at, after[0].modified_at);
    assert_eq!(scanner.database_discovery_attempts(), [2]);
    fixture
        .writer
        .execute("DELETE FROM session", [])
        .expect("delete session");
    assert!(scan(&scanner).is_empty());
    assert!(scan(&scanner).is_empty());
    assert_eq!(scanner.database_discovery_attempts(), [3]);
}

// Windows cannot replace or remove a database while the tracker has it open.
#[cfg(unix)]
#[test]
fn database_catalog_discovers_a_replacement() {
    let fixture = DatabaseFixture::new();
    let scanner = scanner(&fixture.sources());
    let before = scan(&scanner);
    let catalog = SessionCatalog::new("test".into(), before.clone(), true);
    assert_eq!(
        opencode_prompts::read_and_install(
            &scanner,
            &catalog,
            &fixture.path,
            &pending_batch(&catalog, &fixture.path),
            Arc::new(AtomicBool::new(false)),
            || {},
        ),
        Some(1),
    );
    let replacement = DatabaseFixture::new();
    replacement
        .writer
        .execute("UPDATE session SET title = 'Replacement task'", [])
        .expect("replacement title");
    std::fs::rename(&replacement.path, &fixture.path).expect("replace database");

    let after = scan(&scanner);
    assert_eq!(after.len(), 1);
    assert_eq!(after[0].display_name, "Replacement task");
    assert!(listed_revision(&after[0]) > listed_revision(&before[0]));
    assert!(catalog.install(after, true).expect("install new database"));
    assert!(catalog.snapshot().expect("new database").sessions[0]
        .first_prompt
        .is_none());
    assert_eq!(pending_batch(&catalog, &fixture.path).sessions.len(), 1);
    assert_eq!(scanner.database_discovery_attempts(), [2]);
}

// Windows cannot replace or remove a database while the tracker has it open.
#[cfg(unix)]
#[test]
fn database_catalog_treats_a_restored_database_as_a_new_instance() {
    let fixture = DatabaseFixture::new();
    let scanner = scanner(&fixture.sources());
    let before = scan(&scanner);
    let backup = fixture.path.with_extension("bak");
    std::fs::rename(&fixture.path, &backup).expect("remove database from the configured path");
    assert!(scan(&scanner).is_empty());
    assert_eq!(scanner.database_discovery_attempts(), [1]);

    std::fs::rename(&backup, &fixture.path).expect("restore the same database");
    let restored = scan(&scanner);
    assert_eq!(restored[0].locator, before[0].locator);
    assert!(
        restored[0].opencode.expect("restored database").instance
            > before[0].opencode.expect("original database").instance
    );
    assert_eq!(scanner.database_discovery_attempts(), [2]);

    std::fs::remove_file(&fixture.path).expect("delete database");
    assert!(scan(&scanner).is_empty());
    let replacement = DatabaseFixture::new();
    std::fs::copy(&replacement.path, &fixture.path).expect("recreate database");
    let after = scan(&scanner);
    assert_eq!(after.len(), 1);
    assert!(listed_revision(&after[0]) > listed_revision(&before[0]));
    assert_eq!(scanner.database_discovery_attempts(), [3]);
}

#[test]
fn database_catalog_retries_failed_discovery_without_a_new_revision() {
    let fixture = DatabaseFixture::new();
    fixture
        .writer
        .execute_batch("DROP TABLE part")
        .expect("make layout invalid");
    let scanner = scanner(&fixture.sources());
    assert!(scan(&scanner).is_empty());
    assert!(scan(&scanner).is_empty());
    assert_eq!(scanner.database_discovery_attempts(), [2]);
}

#[test]
fn failed_database_retains_its_catalogue_while_healthy_sources_advance() {
    let fixture = DatabaseFixture::new();
    let healthy = DatabaseFixture::new();
    let sources = SourceSet {
        searched: Vec::new(),
        pi_roots: Vec::new(),
        databases: vec![fixture.path.clone(), healthy.path.clone()],
        claude_roots: Vec::new(),
        vscode_user_dirs: Vec::new(),
        codex_homes: Vec::new(),
        copilot_homes: Vec::new(),
    };
    let signals = Arc::new(watcher::WatchSignals::default());
    let scanner = MixedScanner::new(&sources, Arc::clone(&signals));
    let before = scan(&scanner);
    fixture
        .writer
        .execute_batch("BEGIN EXCLUSIVE")
        .expect("lock DB");
    healthy
        .writer
        .execute("UPDATE session SET title = 'Healthy change'", [])
        .expect("healthy edit");
    let after = scan(&scanner);
    assert_eq!(after.len(), before.len());
    assert!(after
        .iter()
        .any(|entry| entry.display_name == "Synthetic task"));
    assert!(after
        .iter()
        .any(|entry| entry.display_name == "Healthy change"));
    assert!(signals.sources_degraded.load(Ordering::Acquire));
    assert!(!signals.watcher_failed.load(Ordering::Acquire));
    fixture.writer.execute_batch("ROLLBACK").expect("recover");
    assert_eq!(scan(&scanner).len(), 2);
    assert_eq!(scanner.database_discovery_attempts(), [2, 2]);
    assert!(!signals.sources_degraded.load(Ordering::Acquire));
}

#[tokio::test]
async fn database_http_etags_revalidate_snapshots_before_304_and_expose_coverage() {
    let fixture = DatabaseFixture::new();
    fixture.wal();
    let service = Arc::new(AnalysisService::new(Arc::new(execute_analysis)));
    let entries = scan(&scanner(&fixture.sources()));
    let id = entries[0].id.clone();
    let app = app(entries, Arc::clone(&service));
    let first = app
        .clone()
        .oneshot(request(&id, None))
        .await
        .expect("HTTP response");
    assert_eq!(first.status(), StatusCode::OK);
    let etag = first.headers()[header::ETAG]
        .to_str()
        .expect("ETag")
        .to_owned();
    let json: Value =
        serde_json::from_slice(&to_bytes(first.into_body(), usize::MAX).await.expect("body"))
            .expect("JSON");
    assert_eq!(
        json["schemaVersion"],
        crate::analysis::ANALYSIS_SCHEMA_VERSION
    );
    assert_eq!(json["session"]["source"], "opencode");
    assert_eq!(json["reconstruction"]["status"], "partial");
    assert_eq!(json["economics"]["costBasis"], "sourceModelRates");
    assert_eq!(json["modelCalls"][0]["timing"]["durationMs"], Value::Null);
    let cached = app
        .clone()
        .oneshot(request(&id, Some(&etag)))
        .await
        .expect("revalidate");
    assert_eq!(cached.status(), StatusCode::NOT_MODIFIED);
    assert_eq!(service.state.lock().expect("cache").hits, 1);
    fixture.edit();
    let changed = app
        .clone()
        .oneshot(request(&id, Some(&etag)))
        .await
        .expect("changed response");
    assert_eq!(changed.status(), StatusCode::OK);
    assert_ne!(changed.headers()[header::ETAG], etag);
    let denied = app
        .oneshot(request("ses_example", None))
        .await
        .expect("unknown reference");
    assert_eq!(denied.status(), StatusCode::NOT_FOUND);
}

#[tokio::test]
async fn duplicate_database_native_ids_are_ambiguous_and_cache_entries_are_isolated() {
    let first = DatabaseFixture::new();
    let second = DatabaseFixture::new();
    second.edit();
    let service = Arc::new(AnalysisService::new(Arc::new(execute_analysis)));
    let a = service
        .response_source(first.locator(), config(), false)
        .await
        .expect("first DB");
    let b = service
        .response_source(second.locator(), config(), false)
        .await
        .expect("second DB");
    assert_ne!(a.etag, b.etag);
    assert_ne!(a.body, b.body);
    let sources = SourceSet {
        searched: Vec::new(),
        pi_roots: Vec::new(),
        databases: vec![first.path.clone(), second.path.clone()],
        claude_roots: Vec::new(),
        vscode_user_dirs: Vec::new(),
        codex_homes: Vec::new(),
        copilot_homes: Vec::new(),
    };
    let entries = scan(&scanner(&sources));
    let id = entries[0].id.clone();
    let response = app(entries, service)
        .oneshot(request(&id, None))
        .await
        .expect("ambiguous lookup");
    assert_eq!(response.status(), StatusCode::CONFLICT);
}

#[tokio::test]
async fn transient_database_health_recovers_and_lost_watchers_still_refresh() {
    let fixture = DatabaseFixture::new();
    let signals = Arc::new(watcher::WatchSignals::default());
    let scanner = Arc::new(MixedScanner::new(&fixture.sources(), Arc::clone(&signals)));
    let initial = scan(&scanner);
    let catalog = Arc::new(SessionCatalog::new("0".repeat(32), initial, true));
    let (live_state, _) = watch::channel(LiveState {
        generation: "0".repeat(32),
        revision: 0,
        availability: LiveAvailability::Active,
    });
    let (shutdown, shutdown_receiver) = watch::channel(false);
    let (controls, control_receiver) = mpsc::channel(32);
    let (hints, hint_receiver) = mpsc::channel(32);
    let worker_scanner = Arc::clone(&scanner);
    let worker = tokio::spawn(scan_worker(
        ScanWorkerContext {
            fallback: None,
            root: PathBuf::new(),
            catalog: Arc::clone(&catalog),
            live_state: live_state.clone(),
            signals: Arc::clone(&signals),
            diagnostics: Arc::new(Diagnostics::default()),
            shutdown: shutdown_receiver,
            scanner: Arc::new(move |_, cancelled| worker_scanner.scan(cancelled)),
        },
        hint_receiver,
        control_receiver,
    ));
    async fn refresh(controls: &mpsc::Sender<ScanControl>) {
        let (sender, receiver) = oneshot::channel();
        controls
            .send(ScanControl::EnsureFresh(sender))
            .await
            .expect("refresh");
        tokio::time::timeout(Duration::from_secs(5), receiver)
            .await
            .expect("bounded refresh")
            .expect("worker")
            .expect("scan");
    }
    fixture
        .writer
        .execute_batch("BEGIN EXCLUSIVE")
        .expect("lock");
    refresh(&controls).await;
    assert_eq!(live_state.borrow().availability, LiveAvailability::Degraded);
    assert_eq!(
        catalog
            .snapshot()
            .expect("retained catalogue")
            .sessions
            .len(),
        1
    );
    assert!(!signals.watcher_failed.load(Ordering::Acquire));
    fixture.writer.execute_batch("ROLLBACK").expect("unlock");
    refresh(&controls).await;
    assert_eq!(live_state.borrow().availability, LiveAvailability::Active);
    assert_eq!(catalog.snapshot().expect("unchanged catalogue").revision, 0);
    signals.watcher_failed.store(true, Ordering::Release);
    signals.wake.notify_one();
    fixture.edit();
    // Exercise the same hint path as the two-second polling fallback, without
    // an HTTP EnsureFresh request or a healthy native watcher.
    hints
        .send(watcher::WatchHint::Filesystem)
        .await
        .expect("poll hint");
    tokio::time::timeout(Duration::from_secs(5), async {
        while catalog.snapshot().expect("fallback catalogue").revision == 0 {
            tokio::time::sleep(Duration::from_millis(10)).await;
        }
    })
    .await
    .expect("poll-driven update");
    assert_eq!(live_state.borrow().availability, LiveAvailability::Degraded);
    assert!(catalog.snapshot().expect("fallback catalogue").revision > 0);
    shutdown.send_replace(true);
    tokio::time::timeout(Duration::from_secs(5), worker)
        .await
        .expect("shutdown")
        .expect("worker");
}

#[tokio::test]
async fn database_checkpoint_busy_and_deletion_never_return_stale_304() {
    let fixture = DatabaseFixture::new();
    let service = Arc::new(AnalysisService::new(Arc::new(execute_analysis)));
    let entries = scan(&scanner(&fixture.sources()));
    let id = entries[0].id.clone();
    let app = app(entries, service);
    let first = app
        .clone()
        .oneshot(request(&id, None))
        .await
        .expect("first");
    let etag = first.headers()[header::ETAG]
        .to_str()
        .expect("etag")
        .to_owned();
    fixture
        .writer
        .execute_batch("BEGIN EXCLUSIVE")
        .expect("lock");
    let busy = app
        .clone()
        .oneshot(request(&id, Some(&etag)))
        .await
        .expect("busy");
    assert_eq!(busy.status(), StatusCode::SERVICE_UNAVAILABLE);
    fixture.writer.execute_batch("ROLLBACK").expect("unlock");
    fixture.wal();
    fixture
        .writer
        .execute_batch("PRAGMA wal_checkpoint(TRUNCATE)")
        .expect("checkpoint");
    assert_eq!(
        app.clone()
            .oneshot(request(&id, Some(&etag)))
            .await
            .expect("checkpoint response")
            .status(),
        StatusCode::NOT_MODIFIED
    );
    fixture
        .writer
        .execute("DELETE FROM session", [])
        .expect("delete");
    assert_ne!(
        app.oneshot(request(&id, Some(&etag)))
            .await
            .expect("deleted response")
            .status(),
        StatusCode::NOT_MODIFIED
    );
}

#[tokio::test]
async fn database_flights_coalesce_while_queued_and_survive_initiator_cancellation() {
    let fixture = DatabaseFixture::new();
    let service = Arc::new(AnalysisService::new(Arc::new(execute_analysis)));
    let permits = Arc::clone(&service.permits)
        .acquire_many_owned(2)
        .await
        .expect("occupy permits");
    let locator = fixture.locator();
    let first_service = Arc::clone(&service);
    let first_locator = locator.clone();
    let first = tokio::spawn(async move {
        first_service
            .response_source(first_locator, config(), false)
            .await
    });
    tokio::task::yield_now().await;
    first.abort();
    let second_service = Arc::clone(&service);
    let second = tokio::spawn(async move {
        second_service
            .response_source(locator, config(), false)
            .await
    });
    drop(permits);
    let result = tokio::time::timeout(Duration::from_secs(5), second)
        .await
        .expect("completion")
        .expect("task")
        .expect("analysis");
    assert!(!result.body.is_empty());
    assert_eq!(service.state.lock().expect("cache").entries.len(), 1);
}
