use super::*;
use std::time::{Duration, UNIX_EPOCH};

#[test]
fn lazy_opencode_host_paths_require_absolute_paths_and_remove_duplicates() {
    for value in ["not json", r#"["relative.db"]"#] {
        assert!(parse_databases(value.as_ref()).is_err());
    }
    let dir = tempfile::tempdir().unwrap();
    let db = dir.path().canonicalize().unwrap().join("opencode.db");
    let paths = serde_json::to_string(&[&db, &db]).unwrap();
    assert_eq!(parse_databases(paths.as_ref()).unwrap(), [db]);
}

#[test]
fn lazy_opencode_bindings_share_one_identity_per_database() {
    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().canonicalize().unwrap().join("opencode.db");
    let db = rusqlite::Connection::open(&path).unwrap();
    db.execute_batch(include_str!(
        "../../../../fixtures/opencode/modern-schema.sql"
    ))
    .unwrap();
    let records = include_str!("../../../../fixtures/opencode/modern.sql");
    db.execute_batch(records).unwrap();
    db.execute_batch(
        &records
            .replace("ses_modern", "ses_other")
            .replace("msg_", "other_msg_"),
    )
    .unwrap();
    let mut catalog = setup(dir.path());
    catalog.lazy.as_mut().unwrap().databases.push(path);
    for id in ["ses_modern", "ses_other"] {
        assert!(resolve(&catalog, "opencode", id).unwrap().is_some());
    }
    let inventory = catalog.lazy.as_ref().unwrap().inventory.lock().unwrap();
    assert_eq!(inventory.identities.len(), 1);
    let identity = inventory.identities.values().next().unwrap();
    assert_eq!(Arc::strong_count(identity), 1);
    assert_eq!(Arc::weak_count(identity), 2);
}

fn setup(root: &Path) -> SessionCatalog {
    setup_with_codex(root, Path::new("fixtures/codex/home"))
}

fn setup_with_codex(root: &Path, codex: &Path) -> SessionCatalog {
    let mut catalog = SessionCatalog::with_figures("test".into(), vec![], false, false);
    let sources = SourceSet {
        pi_roots: vec![root.canonicalize().unwrap()],
        claude_roots: vec![fs::canonicalize("fixtures/claude-code/projects").unwrap()],
        codex_homes: vec![codex.canonicalize().unwrap()],
        databases: vec![],
        copilot_homes: vec![],
        vscode_user_dirs: vec![],
        searched: vec![],
    };
    catalog.lazy = Some(Discovery::new(&sources));
    refresh(&catalog);
    catalog
}

fn refresh(catalog: &SessionCatalog) {
    catalog
        .lazy
        .as_ref()
        .unwrap()
        .refresh(catalog, &AtomicBool::new(false))
        .unwrap();
}

fn reads(catalog: &SessionCatalog) -> (usize, usize, usize) {
    let inventory = catalog.lazy.as_ref().unwrap().inventory.lock().unwrap();
    let l = &inventory.listings;
    (l.pi.reads, l.claude.reads, l.codex.reads)
}

fn resolve(catalog: &SessionCatalog, harness: &str, id: &str) -> Result<Option<String>, AppError> {
    catalog
        .lazy
        .as_ref()
        .unwrap()
        .resolve(catalog, &Target::new(harness, id).unwrap())
}

fn write(path: &Path, native: &str) {
    let text = fs::read_to_string("fixtures/pi/simple.jsonl").unwrap();
    fs::write(path, text.replace("fixture-simple", native)).unwrap();
}

#[test]
fn failed_roots_do_not_block_healthy_lookups_or_hide_errors() {
    let root = tempfile::tempdir().unwrap();
    let codex = tempfile::tempdir().unwrap();
    let sessions = codex.path().join("sessions");
    fs::write(&sessions, b"not a directory").unwrap();
    let path = root.path().join("one.jsonl");
    write(&path, "first");
    write(&root.path().join("other.jsonl"), "unrelated");
    let catalog = setup_with_codex(root.path(), codex.path());
    let lazy = catalog.lazy.as_ref().unwrap();
    assert!(lazy.retry_needed.load(Ordering::Acquire));
    let uuid = "01a10000-0000-7000-8000-000000000006";
    assert_eq!(reads(&catalog), (0, 0, 0));
    assert!(matches!(
        resolve(&catalog, "codex", uuid),
        Err(AppError::CatalogRefreshUnavailable)
    ));
    let first = resolve(&catalog, "pi", "one").unwrap().unwrap();
    write(&path, "changed");
    refresh(&catalog);
    assert_ne!(resolve(&catalog, "pi", "one").unwrap().unwrap(), first);
    assert!(resolve(&catalog, "pi", "missing").unwrap().is_none());
    fs::remove_file(&sessions).unwrap();
    fs::create_dir(&sessions).unwrap();
    let source = fs::read_dir("fixtures/codex/home/archived_sessions")
        .unwrap()
        .next()
        .unwrap()
        .unwrap();
    fs::copy(source.path(), sessions.join(source.file_name())).unwrap();
    refresh(&catalog);
    assert!(!lazy.retry_needed.load(Ordering::Acquire));
    assert_eq!(reads(&catalog), (2, 0, 0));
    let id = resolve(&catalog, "codex", uuid).unwrap().unwrap();
    assert!(matches!(
        lazy.refresh(&catalog, &AtomicBool::new(true)),
        Err(ScanError::Cancelled)
    ));
    assert!(lazy.locator(&catalog, &id).is_ok());
    fs::rename(&sessions, codex.path().join("moved")).unwrap();
    fs::write(&sessions, b"invalid").unwrap();
    refresh(&catalog);
    assert!(matches!(
        lazy.locator(&catalog, &id),
        Err(AppError::CatalogRefreshUnavailable)
    ));
    assert_eq!(reads(&catalog), (2, 0, 1));
}

#[test]
fn only_matching_files_are_read_and_unchanged_listings_are_reused() {
    let root = tempfile::tempdir().unwrap();
    write(&root.path().join("other.jsonl"), "other");
    write(&root.path().join("name___here.jsonl"), "native");
    fs::write(root.path().join("empty.jsonl"), b"").unwrap();
    let catalog = setup(root.path());
    assert_eq!(reads(&catalog), (0, 0, 0));
    for (harness, id) in [
        ("pi", "absent"),
        ("claude-code", "agent-a16"),
        ("codex", "01a10000-0000-7000-8000-000000000099"),
    ] {
        assert!(resolve(&catalog, harness, id).unwrap().is_none());
    }
    assert_eq!(reads(&catalog), (0, 0, 0));
    let lazy = catalog.lazy.as_ref().unwrap();
    assert!(lazy.inventory.lock().unwrap().issued.is_empty());
    let id = resolve(&catalog, "pi", "name 🌊here").unwrap().unwrap();
    assert_eq!(reads(&catalog), (1, 0, 0));
    assert!(resolve(&catalog, "pi", "empty").unwrap().is_none());
    assert!(resolve(&catalog, "claude-code", "simple")
        .unwrap()
        .is_some());
    assert_eq!(reads(&catalog), (2, 1, 0));
    for _ in 0..2 {
        assert!(
            resolve(&catalog, "codex", "01A10000-0000-7000-8000-000000000006")
                .unwrap()
                .is_some()
        );
        assert!(
            resolve(&catalog, "codex", "01a10000-0000-7000-8000-000000000003")
                .unwrap()
                .is_none()
        );
        assert_eq!(resolve(&catalog, "pi", "name 🌊here").unwrap().unwrap(), id);
        write(&root.path().join("other.jsonl"), "unrelated change");
        refresh(&catalog);
        assert_eq!(reads(&catalog), (2, 1, 2));
    }
    assert_eq!(catalog.snapshot().unwrap().sessions.len(), 3);
}

fn append(path: &Path) {
    use std::io::Write;
    fs::OpenOptions::new()
        .append(true)
        .open(path)
        .unwrap()
        .write_all(b"\n")
        .unwrap();
}

#[test]
fn listing_retries_one_append_but_stops_after_three_overlapping_writes() {
    let root = tempfile::tempdir().unwrap();
    let project = root.path().join("project");
    fs::create_dir(&project).unwrap();
    let path = project.join("thread.jsonl");
    fs::copy(
        "fixtures/claude-code/projects/-synthetic-project/simple.jsonl",
        &path,
    )
    .unwrap();
    let mut files = discovery::find_files(&root.path().canonicalize().unwrap(), None).unwrap();
    let mut candidate = Candidate::Claude(files.pop().unwrap());
    let mut listings = Listings::default();
    let mut first = true;
    let entry = listings
        .read_stable(&mut candidate, |path| {
            let file = open(path)?;
            if first {
                append(path);
                first = false;
            }
            Ok(file)
        })
        .unwrap()
        .unwrap();
    assert_eq!(listings.claude.reads, 2);
    assert!(current(entry.locator.path(), stamp(&entry)));

    // Invalidate the successful listing, then append on every subsequent open.
    append(&path);
    let result = listings.read_stable(&mut candidate, |path| {
        let file = open(path)?;
        append(path);
        Ok(file)
    });
    assert!(
        matches!(result, Err(AppError::Shared(error)) if matches!(error.as_ref(), crate::server::error::FlightError::SourceChanged))
    );
    assert_eq!(listings.claude.reads, 2 + 3);
    let recovered = listings.read_stable(&mut candidate, open).unwrap().unwrap();
    assert_eq!(recovered.id, entry.id);
    assert!(current(recovered.locator.path(), stamp(&recovered)));
}

#[tokio::test]
async fn issued_reads_survive_appends_before_and_during_analysis_and_after_watcher_refresh() {
    use crate::server::{self, AnalysisConfig, TokenizationPolicy};
    use axum::{body::Body, http::Request};
    use tower::ServiceExt;
    let root = tempfile::tempdir().unwrap();
    let path = root.path().join("thread.jsonl");
    write(&path, "native");
    write(&root.path().join("other.jsonl"), "unrelated");
    let catalog = Arc::new(setup(root.path()));
    let id = resolve(&catalog, "pi", "thread").unwrap().unwrap();
    let watcher = catalog.clone();
    let mut state = server::tests::test_state_with_executor(
        vec![],
        AnalysisConfig {
            tokenization: TokenizationPolicy::Heuristic,
            perf_diagnostics: false,
        },
        Arc::default(),
        Arc::new(move |locator, config, key| {
            let path = locator.path.clone();
            server::analysis::execute_with(locator, config, key, open, || {
                append(&path);
                refresh(&watcher);
            })
        }),
    );
    state.catalog = catalog.clone();
    let app = server::router(state);
    let request = |suffix: &str| {
        app.clone().oneshot(
            Request::get(format!("/api/sessions/{id}/{suffix}"))
                .body(Body::empty())
                .unwrap(),
        )
    };
    append(&path);
    let response = request("analysis").await.unwrap();
    assert_eq!(response.status(), 200);
    let body = axum::body::to_bytes(response.into_body(), usize::MAX)
        .await
        .unwrap();
    let analysis: serde_json::Value = serde_json::from_slice(&body).unwrap();
    assert_eq!(analysis["session"]["id"], "native");
    let item = analysis["contextItems"]
        .as_array()
        .unwrap()
        .iter()
        .find(|item| item["kind"] == "userMessage")
        .unwrap()["id"]
        .as_str()
        .unwrap();
    assert_eq!(reads(&catalog), (3, 0, 0));
    append(&path);
    refresh(&catalog);
    assert_eq!(reads(&catalog), (3, 0, 0));
    let query = format!("item-content?itemId={item}&nativeSessionId=");
    assert_eq!(
        request(&(query.clone() + "native")).await.unwrap().status(),
        200
    );
    assert_eq!(request(&(query + "other")).await.unwrap().status(), 409);
    assert_eq!(reads(&catalog), (4, 0, 0));
    assert_eq!(request("analysis").await.unwrap().status(), 200);
    write(&path, "replacement");
    assert_eq!(request("analysis").await.unwrap().status(), 404);
    refresh(&catalog);
    assert_eq!(request("analysis").await.unwrap().status(), 404);
}

#[test]
fn reads_do_not_follow_moves_or_accept_new_duplicates() {
    let root = tempfile::tempdir().unwrap();
    let path = root.path().join("thread.jsonl");
    let folder = root.path().join("nested");
    fs::create_dir(&folder).unwrap();
    let other = folder.join("thread.jsonl");
    write(&path, "native");
    let catalog = setup(root.path());
    let lazy = catalog.lazy.as_ref().unwrap();
    let id = resolve(&catalog, "pi", "thread").unwrap().unwrap();
    fs::copy(&path, &other).unwrap();
    refresh(&catalog);
    assert!(matches!(
        lazy.locator(&catalog, &id),
        Err(AppError::AmbiguousSession)
    ));
    fs::remove_file(&path).unwrap();
    refresh(&catalog);
    assert!(matches!(
        lazy.locator(&catalog, &id),
        Err(AppError::NotFound)
    ));
    assert_eq!(resolve(&catalog, "pi", "thread").unwrap().unwrap(), id);
    assert_eq!(
        lazy.locator(&catalog, &id).unwrap().path(),
        other.canonicalize().unwrap()
    );
    fs::remove_file(&other).unwrap();
    assert!(matches!(
        lazy.locator(&catalog, &id),
        Err(AppError::NotFound)
    ));
}

#[test]
fn changes_moves_and_deletions_preserve_other_threads() {
    let root = tempfile::tempdir().unwrap();
    let path = root.path().join("one.jsonl");
    let catalog = setup(root.path());
    write(&path, "first");
    write(&root.path().join("two.jsonl"), "second");
    refresh(&catalog);
    std::thread::scope(|scope| {
        for name in ["one", "two"] {
            let catalog = &catalog;
            scope.spawn(move || assert!(resolve(catalog, "pi", name).unwrap().is_some()));
        }
        scope.spawn(|| refresh(&catalog));
    });
    assert_eq!(catalog.snapshot().unwrap().sessions.len(), 2);
    let before = resolve(&catalog, "pi", "one").unwrap().unwrap();
    write(&path, "changed");
    let changed = resolve(&catalog, "pi", "one").unwrap().unwrap();
    assert_ne!(before, changed);
    write(&path, "changed again");
    refresh(&catalog);
    assert_eq!(reads(&catalog), (3, 0, 0));
    assert_eq!(catalog.snapshot().unwrap().sessions.len(), 1);
    let after = resolve(&catalog, "pi", "one").unwrap().unwrap();
    assert_ne!(changed, after);
    let folder = root.path().join("nested");
    fs::create_dir(&folder).unwrap();
    let moved = folder.join("one.jsonl");
    fs::rename(path, &moved).unwrap();
    refresh(&catalog);
    assert_eq!(resolve(&catalog, "pi", "one").unwrap().unwrap(), after);
    fs::remove_file(moved).unwrap();
    refresh(&catalog);
    assert!(resolve(&catalog, "pi", "one").unwrap().is_none());
    assert_eq!(
        catalog.snapshot().unwrap().sessions[0].file_name,
        "two.jsonl"
    );
    assert_eq!(reads(&catalog), (5, 0, 0));
}

#[test]
fn duplicate_names_use_nanoseconds_then_reference_and_collisions_fail_closed() {
    let root = tempfile::tempdir().unwrap();
    let a = root.path().join("thread.jsonl");
    let sub = root.path().join("nested");
    fs::create_dir(&sub).unwrap();
    let b = sub.join("thread.jsonl");
    write(&a, "a");
    write(&b, "b");
    let time = UNIX_EPOCH + Duration::from_secs(1_700_000_000);
    let set = |path: &Path, nanos| {
        fs::File::options()
            .write(true)
            .open(path)
            .unwrap()
            .set_modified(time + Duration::from_nanos(nanos))
            .unwrap()
    };
    set(&a, 0);
    set(&b, 0);
    let catalog = setup(root.path());
    let first = resolve(&catalog, "pi", "thread").unwrap().unwrap();
    let snapshot = catalog.snapshot().unwrap();
    assert!(first < snapshot.sessions[1].id);
    set(snapshot.sessions[1].locator.path(), 100);
    refresh(&catalog);
    assert_eq!(
        resolve(&catalog, "pi", "thread").unwrap().unwrap(),
        snapshot.sessions[1].id
    );
    write(&b, "a");
    refresh(&catalog);
    assert!(matches!(
        resolve(&catalog, "pi", "thread"),
        Err(AppError::AmbiguousSession)
    ));
    fs::remove_file(&a).unwrap();
    fs::remove_file(&b).unwrap();
    write(&root.path().join("different.jsonl"), "a");
    refresh(&catalog);
    assert!(matches!(
        resolve(&catalog, "pi", "different"),
        Err(AppError::AmbiguousSession)
    ));
    let id = catalog.snapshot().unwrap().sessions[0].id.clone();
    assert!(catalog
        .lazy
        .as_ref()
        .unwrap()
        .locator(&catalog, &id)
        .is_err());
}

#[cfg(unix)]
#[test]
fn replaced_parent_cannot_redirect_listing_or_an_issued_locator() {
    use std::os::unix::fs::symlink;
    let root = tempfile::tempdir().unwrap();
    let folder = root.path().join("nested");
    fs::create_dir(&folder).unwrap();
    let path = folder.join("one.jsonl");
    write(&path, "first");
    let catalog = setup(root.path());
    resolve(&catalog, "pi", "one").unwrap();
    let snapshot = catalog.snapshot().unwrap();
    let outside = tempfile::tempdir().unwrap();
    let moved = outside.path().join("nested");
    fs::rename(&folder, &moved).unwrap();
    symlink(moved, folder).unwrap();
    assert_eq!(
        open(snapshot.sessions[0].locator.path())
            .unwrap_err()
            .kind(),
        io::ErrorKind::NotFound
    );
    assert!(catalog
        .lazy
        .as_ref()
        .unwrap()
        .locator(&catalog, &snapshot.sessions[0].id)
        .is_err());
    assert!(resolve(&catalog, "pi", "one").is_err());
    refresh(&catalog);
    assert!(resolve(&catalog, "pi", "one").unwrap().is_none());
    assert_eq!(reads(&catalog), (1, 0, 0));
}
