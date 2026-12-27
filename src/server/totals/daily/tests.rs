use super::*;
use crate::server::{sources::SourceSet, LiveAvailability};
use rusqlite::Connection;
use statistics_tests::PI;

mod home;
mod listing;
mod refresh;

struct Fixture {
    _dir: tempfile::TempDir,
    sources: SourceSet,
    db: PathBuf,
}

impl Fixture {
    fn new(count: usize) -> Self {
        let dir = tempfile::tempdir().unwrap();
        let root = dir.path().canonicalize().unwrap();
        let logs = root.join("logs");
        fs::create_dir(&logs).unwrap();
        for i in 0..count {
            fs::write(
                logs.join(format!("{i}.jsonl")),
                PI.replace("example", &format!("session{i}")),
            )
            .unwrap();
        }
        Self {
            _dir: dir,
            sources: SourceSet {
                searched: vec![],
                pi_roots: vec![logs],
                databases: vec![],
                claude_roots: vec![],
                codex_homes: vec![],
                copilot_homes: vec![],
                vscode_user_dirs: vec![],
            },
            db: root.join("cache.db"),
        }
    }

    fn scanner(&self) -> MixedScanner {
        MixedScanner::new(&self.sources, Arc::default())
    }
    fn location(&self) -> Location {
        Location::new(&self.sources, Some(self.db.clone())).unwrap()
    }
    fn worker(&self) -> Worker {
        Worker {
            cache: Cache::open(self.location(), None),
            ..Default::default()
        }
    }
    fn database(&self) -> Connection {
        Connection::open(&self.db).unwrap()
    }
    fn count(&self) -> usize {
        self.database()
            .query_row("SELECT count(*) FROM daily", [], |r| r.get::<_, u32>(0))
            .unwrap() as usize
    }
}

fn scan(scanner: &MixedScanner) -> Vec<SessionFile> {
    scanner.scan(Arc::default()).unwrap()
}

fn activate(sessions: Vec<SessionFile>, complete: bool) -> SessionCatalog {
    let catalog = SessionCatalog::new("test".into(), sessions, complete);
    let runtime = tokio::runtime::Builder::new_current_thread()
        .build()
        .unwrap();
    assert!(runtime
        .block_on(catalog.statistics())
        .unwrap()
        .statistics
        .is_none());
    catalog
}

fn step(worker: &mut Worker, catalog: &SessionCatalog, scanner: &MixedScanner) -> bool {
    let snapshot = catalog.snapshot().unwrap();
    let (batch, more, _) = worker.next(&snapshot, &watch::channel(false).1, Some(scanner), || {
        panic!("unexpected scan")
    });
    if let Some((scan, result)) = worker.daily.publication.take() {
        catalog.publish_statistics(scan, result);
    }
    catalog
        .install_worker_batch(batch, std::mem::take(&mut worker.index_changed))
        .unwrap();
    more
}

fn finish(worker: &mut Worker, catalog: &SessionCatalog, scanner: &MixedScanner) -> Arc<Snapshot> {
    let mut remaining = catalog.snapshot().unwrap().sessions.len() + 5;
    while step(worker, catalog, scanner) {
        remaining -= 1;
        assert!(remaining > 0);
    }
    let snapshot = catalog.snapshot().unwrap().statistics.unwrap();
    assert!(snapshot.rows().all(|(_, r)| r.is_some()));
    snapshot
}

#[test]
fn warm_daily_hit_figures_only_hit_corruption_and_competing_writer() {
    let f = Fixture::new(1);
    let scanner = f.scanner();
    let fresh = || activate(scan(&scanner), true);
    let mut writer = f.worker();
    let cold = finish(&mut writer, &fresh(), &scanner);
    let memory = finish(&mut Worker::default(), &fresh(), &scanner);
    assert_eq!(memory.rows, cold.rows);
    let db = f.database();
    let data: Vec<u8> = db
        .query_row("SELECT data FROM daily", [], |row| row.get(0))
        .unwrap();
    let data = String::from_utf8(data).unwrap();
    for forbidden in [
        "question",
        "jsonl",
        "session0",
        "00:00:00",
        "workingDirectory",
    ] {
        assert!(!data.contains(forbidden));
    }
    let calendar = &cold.calendar.metadata;
    let (id, (Revision::File(stamp), _)) = writer.daily.checked.iter().next().unwrap() else {
        panic!()
    };
    let partial = Daily {
        calls: None,
        prompts: Some(Default::default()),
    };
    // Only the next writer should see this distinguishable valid row.
    writer
        .cache
        .as_ref()
        .unwrap()
        .store_daily(&[(id, *stamp, &partial)], calendar)
        .unwrap();
    let (id, stamp) = (id.clone(), *stamp);
    let mut contender = f.worker();
    assert!(contender.cache.is_none());
    assert_eq!(finish(&mut contender, &fresh(), &scanner).rows, cold.rows);
    drop(writer);
    let mut restarted = f.worker();
    let warm = finish(&mut restarted, &fresh(), &scanner);
    assert_eq!(warm.rows().next().unwrap().1.unwrap().unwrap(), &partial);
    drop(restarted);

    // Keep the valid partial payload and change only its checksum.
    let mut repair = f.worker();
    let cache = repair.cache.as_ref().unwrap();
    assert!(cache.is_disk());
    let keys = [(id.as_str(), stamp)];
    assert_eq!(cache.daily_hits(&keys, calendar).unwrap()[&id], partial);
    db.execute_batch("UPDATE daily SET checksum=zeroblob(32)")
        .unwrap();
    assert!(cache.daily_hits(&keys, calendar).unwrap().is_empty());
    assert_eq!(finish(&mut repair, &fresh(), &scanner).rows, cold.rows);
    let repaired = repair
        .cache
        .as_ref()
        .unwrap()
        .daily_hits(&keys, calendar)
        .unwrap();
    assert_eq!(
        &repaired[&id],
        cold.rows().next().unwrap().1.unwrap().unwrap()
    );
    drop(repair);
    for reset in [
        "DELETE FROM daily",
        "UPDATE daily SET data=x'80'",
        "UPDATE daily SET version='obsolete'",
        "UPDATE daily SET calendar='old rules'",
        "DROP TABLE daily",
    ] {
        db.execute_batch(reset).unwrap();
        let catalog = fresh();
        let mut worker = f.worker();
        assert!(step(&mut worker, &catalog, &scanner));
        let before = catalog.snapshot().unwrap();
        assert!(before.has_exact_figures() && before.statistics.is_none());
        assert_eq!(finish(&mut worker, &catalog, &scanner).rows, cold.rows);
        assert_eq!(f.count(), 1);
    }
    drop(db);
    fs::remove_file(&f.db).unwrap();
    assert_eq!(finish(&mut f.worker(), &fresh(), &scanner).rows, cold.rows);
}

#[test]
fn batches_reject_old_publications_and_exclude_deletions_before_pruning() {
    let f = Fixture::new(MAX_BATCH + 1);
    let scanner = f.scanner();
    let mut sessions = scan(&scanner);
    let catalog = activate(sessions.clone(), false);
    let mut worker = f.worker();
    assert!(step(&mut worker, &catalog, &scanner));
    let first = catalog.snapshot().unwrap().statistics.unwrap();
    assert!(first.rows().any(|(_, r)| r.is_none()));
    assert!(first.rows().any(|(_, r)| r.is_some()));
    let complete = finish(&mut worker, &catalog, &scanner);
    assert!(complete.revision > first.revision);
    assert_eq!(f.count(), sessions.len());
    sessions.pop();
    catalog.install(sessions.clone(), false).unwrap();
    // A batch for the old listing has a newer revision than what is published.
    let kept = catalog.snapshot().unwrap().statistics.unwrap();
    let mut late = (*complete).clone();
    late.revision += 1;
    catalog.publish_statistics(0, Some(Arc::new(late)));
    assert!(Arc::ptr_eq(
        &kept,
        &catalog.snapshot().unwrap().statistics.unwrap()
    ));
    assert_eq!(kept.rows.len(), sessions.len());
    assert_eq!(
        finish(&mut worker, &catalog, &scanner).rows.len(),
        sessions.len()
    );
    assert_eq!(f.count(), MAX_BATCH + 1);
    catalog.install(sessions, true).unwrap();
    finish(&mut worker, &catalog, &scanner);
    assert_eq!(f.count(), MAX_BATCH);
    catalog.install(vec![], true).unwrap();
    assert!(finish(&mut worker, &catalog, &scanner).rows.is_empty());
    assert_eq!(f.count(), 0);
}

#[test]
fn interrupted_prune_waits_for_another_complete_scan() {
    let f = Fixture::new(2);
    let scanner = f.scanner();
    let mut sessions = scan(&scanner);
    let catalog = activate(sessions.clone(), true);
    let mut worker = f.worker();
    finish(&mut worker, &catalog, &scanner);
    let db = f.database();
    db.execute_batch("CREATE TRIGGER interrupt BEFORE DELETE ON daily BEGIN SELECT RAISE(ABORT,'interrupted'); END;").unwrap();
    sessions.pop();
    catalog.install(sessions.clone(), true).unwrap();
    let published = finish(&mut worker, &catalog, &scanner);
    assert_eq!(published.rows.len(), 1);
    assert_eq!(f.count(), 2);
    db.execute_batch("DROP TRIGGER interrupt").unwrap();
    assert!(!step(&mut worker, &catalog, &scanner));
    assert_eq!(f.count(), 2);
    assert!(!catalog.install(sessions, true).unwrap());
    assert!(Arc::ptr_eq(
        &published,
        &finish(&mut worker, &catalog, &scanner)
    ));
    assert_eq!(f.count(), 1);
}

#[test]
fn warm_rows_deleted_while_pending_are_pruned_only_on_complete_scans() {
    let f = Fixture::new(MAX_BATCH + 3);
    let scanner = f.scanner();
    let mut sessions = scan(&scanner);
    finish(&mut f.worker(), &activate(sessions.clone(), true), &scanner);
    for partial in [false, true] {
        assert_eq!(f.count(), sessions.len());
        let mut worker = f.worker();
        let catalog = activate(sessions.clone(), true);
        assert!(step(&mut worker, &catalog, &scanner)); // warm figures
        assert!(step(&mut worker, &catalog, &scanner)); // first daily batch
        let first = catalog.snapshot().unwrap().statistics.unwrap();
        let (index, _) = first.rows().find(|(_, r)| r.is_none()).unwrap();
        let deleted = sessions.remove(index);
        assert!(!worker.daily.checked.contains_key(&deleted.id));
        fs::remove_file(deleted.source_locator().path()).unwrap();
        if partial {
            catalog.install(sessions.clone(), false).unwrap();
            let interim = finish(&mut worker, &catalog, &scanner);
            assert_eq!(interim.rows.len(), sessions.len());
            assert_eq!(f.count(), sessions.len() + 1);
            worker.daily.calendar = None;
        }
        catalog.install(sessions.clone(), true).unwrap();
        let kept = catalog.snapshot().unwrap().statistics.unwrap();
        assert_eq!(kept.rows.len(), sessions.len());
        let result = finish(&mut worker, &catalog, &scanner);
        assert_eq!(result.rows.len(), sessions.len());
        assert_eq!(f.count(), sessions.len());
        assert!(!f
            .database()
            .query_row(
                "SELECT EXISTS(SELECT 1 FROM daily WHERE reference=?1)",
                [&deleted.id],
                |r| r.get::<_, bool>(0)
            )
            .unwrap());
    }
}

fn with_traces(count: usize) -> (Fixture, PathBuf) {
    let mut f = Fixture::new(count);
    let user = f.db.with_file_name("User");
    let relative = "workspaceStorage/0a1b2c3d/chatSessions/11111111-agent.jsonl";
    let path = user.join(relative);
    fs::create_dir_all(path.parent().unwrap()).unwrap();
    fs::copy(
        Path::new("fixtures/vscode-copilot/User").join(relative),
        &path,
    )
    .unwrap();
    f.sources.vscode_user_dirs.push(user);
    let traces = crate::vscode_copilot::traces::database_for(&path).unwrap();
    fs::create_dir_all(traces.parent().unwrap()).unwrap();
    (f, traces)
}

fn create_traces(path: &Path) -> Connection {
    let db = Connection::open(path).unwrap();
    db.execute_batch(include_str!(
        "../../../../fixtures/vscode-copilot/traces.sql"
    ))
    .unwrap();
    db
}

#[test]
fn trace_commit_published_after_the_wal_write_invalidates_live_and_disk_results() {
    use crate::analysis::{AnalysisConfig, TokenizationPolicy};
    use crate::server::{
        analysis::{execute_analysis, file_cache_key},
        poll_traces, trace_fingerprints,
    };
    use crate::vscode_copilot::traces::TEST_CLOCK;
    use std::io::Write;

    let (f, traces) = with_traces(0);
    let writer = create_traces(&traces);
    writer
        .execute_batch(
            "PRAGMA journal_mode=WAL; PRAGMA wal_autocheckpoint=0; CREATE TABLE extra(x);",
        )
        .unwrap();
    // Keep SQLite's mapping open. Restore only the two 48-byte WAL index headers,
    // not the locks or reader marks. No other process uses this fixture.
    let shm = traces.with_extension("db-shm");
    let old = fs::read(&shm).unwrap();
    writer.execute_batch("DELETE FROM spans").unwrap();
    let new = fs::read(&shm).unwrap();
    let publish = |index: &[u8]| {
        fs::OpenOptions::new()
            .write(true)
            .open(&shm)
            .unwrap()
            .write_all(&index[..96])
            .unwrap();
    };
    publish(&old);
    let wal = traces.with_extension("db-wal");
    let modified = fs::metadata(&wal).unwrap().modified().unwrap();
    let clock = |seconds| {
        *TEST_CLOCK.lock().unwrap() =
            Some((traces.clone(), modified + Duration::from_secs(seconds)))
    };
    clock(0);
    let scanner = f.scanner();
    let fresh = || activate(scan(&scanner), true);
    let catalog = fresh();
    let snapshot = catalog.snapshot().unwrap();
    let SessionLocator::File(file) = snapshot.sessions[0].source_locator() else {
        panic!()
    };
    let config = AnalysisConfig {
        tokenization: TokenizationPolicy::Heuristic,
        perf_diagnostics: false,
    };
    let key = || file_cache_key(&file.path, file.reader, config).unwrap();
    let analyse = || execute_analysis(file.clone(), config, key()).unwrap();
    let before = analyse();
    assert!(before.cacheable);
    let users = &f.sources.vscode_user_dirs;
    let mut polled = trace_fingerprints(users);
    assert_eq!(polled, [None], "the server started during a write");
    let (live, _) = watch::channel(LiveState {
        generation: "test".into(),
        revision: 0,
        availability: LiveAvailability::Active,
    });
    let runtime = tokio::runtime::Builder::new_current_thread()
        .build()
        .unwrap();
    let mut worker = f.worker();
    let first = finish(&mut worker, &catalog, &scanner);
    assert_eq!(f.count(), 1);
    publish(&new);
    assert_eq!(modified, fs::metadata(&wal).unwrap().modified().unwrap());
    let direct =
        session_statistics(&snapshot, Some(&scanner), &snapshot.sessions[0], false).unwrap();
    assert_ne!(
        first.rows().next().unwrap().1.unwrap().unwrap(),
        direct.daily.as_ref().unwrap()
    );
    let listed = || {
        let current = catalog.snapshot().unwrap();
        let key = current
            .total_key(snapshot.sessions[0].source_locator())
            .unwrap();
        current.exact_figures(key).unwrap().clone()
    };
    assert_ne!(listed(), direct.figures);
    // A timestamp rounded down by two seconds must still give a provisional key.
    clock(2);
    let revision = catalog.snapshot().unwrap().revision;
    let mut previous = [Some([1; 32])];
    for state in [&mut previous[..], &mut polled[..]] {
        runtime.block_on(poll_traces(users, state, &catalog, &live));
        assert_eq!(catalog.snapshot().unwrap().revision, revision);
        assert_eq!(live.borrow().revision, 0);
    }
    assert_eq!(previous, [Some([1; 32])]);
    clock(4);
    runtime.block_on(poll_traces(users, &mut polled, &catalog, &live));
    assert_eq!(live.borrow().revision, revision + 1);
    let after = analyse();
    assert_ne!(before.etag, after.etag);
    assert_ne!(before.body, after.body);
    assert!(worker.daily.sidecars_changed(&snapshot));
    let restarted = finish(&mut f.worker(), &fresh(), &scanner);
    assert_ne!(first.rows, restarted.rows);
    worker.daily.check_sidecars = Some(Deadline::now());
    let updated = finish(&mut worker, &catalog, &scanner);
    assert_eq!(updated.rows, restarted.rows);
    assert_eq!(listed(), direct.figures);
    clock(3600);
    let listed_revision = catalog.snapshot().unwrap().revision;
    runtime.block_on(poll_traces(users, &mut polled, &catalog, &live));
    assert_eq!(catalog.snapshot().unwrap().revision, listed_revision);
    assert_eq!(live.borrow().revision, revision + 1);
    assert!(!worker.daily.sidecars_changed(&snapshot));
    *TEST_CLOCK.lock().unwrap() = None;
}

#[tokio::test(start_paused = true)]
async fn worker_detects_trace_only_changes_without_a_catalogue_scan() {
    let (f, traces) = with_traces(0);
    let writer = create_traces(&traces);
    writer.execute_batch("PRAGMA journal_mode=WAL; PRAGMA wal_autocheckpoint=0; BEGIN IMMEDIATE; DELETE FROM spans;").unwrap();
    let scanner = f.scanner();
    let catalog = Arc::new(SessionCatalog::new("test".into(), scan(&scanner), true));
    let (live, _) = watch::channel(LiveState {
        generation: "test".into(),
        revision: 0,
        availability: LiveAvailability::Active,
    });
    let (stop, shutdown) = watch::channel(false);
    catalog.statistics().await.unwrap();
    let task = tokio::spawn(run(catalog.clone(), live, shutdown, Storage::default()));
    let publication = async |after: u64| {
        tokio::time::timeout(Duration::from_secs(30), async {
            loop {
                if let Some(s) = catalog
                    .snapshot()
                    .unwrap()
                    .statistics
                    .filter(|s| s.revision > after)
                {
                    return s;
                }
                tokio::time::sleep(SIDECAR_INTERVAL).await;
            }
        })
        .await
        .unwrap()
    };
    let first = publication(0).await;
    assert!(first.unreadable_traces.is_empty());
    // Check that idle polls do not publish another result before the commit.
    tokio::time::sleep(SIDECAR_INTERVAL * 2 + Duration::from_millis(1)).await;
    assert!(Arc::ptr_eq(
        &first,
        &catalog.snapshot().unwrap().statistics.unwrap()
    ));
    writer.execute_batch("COMMIT").unwrap();
    let updated = publication(first.revision).await;
    assert_ne!(first.rows, updated.rows);
    assert_eq!(catalog.snapshot().unwrap().statistics_scan, Some(0));
    stop.send_replace(true);
    task.await.unwrap();
}

#[tokio::test(start_paused = true)]
async fn restoring_the_same_calendar_wakes_sidecar_checks_without_a_scan() {
    let (f, traces) = with_traces(0);
    let scanner = f.scanner();
    let catalog = SessionCatalog::new("test".into(), scan(&scanner), true);
    let mut worker = Worker::default();
    catalog.statistics().await.unwrap();
    catalog.sessions_changed.notified().await;
    let first = finish(&mut worker, &catalog, &scanner);
    let snapshot = catalog.snapshot().unwrap();
    tokio::time::advance(worker.daily.wait().unwrap()).await;
    // Calendar detection failed at the scheduled wake, not during a request.
    let stop = watch::channel(false).1;
    assert!(worker
        .daily_batch(&snapshot, None, &stop, Deadline::now(), None)
        .is_none());
    let (scan, withdrawal) = worker.daily.publication.take().unwrap();
    assert!(withdrawal.is_none());
    catalog.publish_statistics(scan, withdrawal);
    assert!(worker.daily.wait().is_none());
    catalog.publish_statistics(scan, Some(first.clone()));
    assert!(catalog.snapshot().unwrap().statistics.is_none());

    assert!(catalog.statistics().await.unwrap().statistics.is_none());
    tokio::time::timeout(Duration::ZERO, catalog.sessions_changed.notified())
        .await
        .unwrap();
    let restored = finish(&mut worker, &catalog, &scanner);
    assert_eq!(first.calendar, restored.calendar);
    assert_eq!(first.rows, restored.rows);
    catalog.publish_statistics(scan, None);
    assert!(catalog.snapshot().unwrap().statistics.is_some());
    drop(create_traces(&traces));
    tokio::time::advance(worker.daily.wait().unwrap()).await;
    let updated = finish(&mut worker, &catalog, &scanner);
    assert_ne!(first.rows, updated.rows);
    assert!(updated.revision > restored.revision);
}

#[tokio::test(start_paused = true)]
async fn missing_fingerprint_recovers_when_the_same_revision_returns() {
    let f = Fixture::new(1);
    let scanner = f.scanner();
    let sessions = scan(&scanner);
    let path = sessions[0].source_locator().path().to_owned();
    let moved = path.with_extension("unavailable");
    let catalog = SessionCatalog::new("test".into(), sessions, true);
    let mut worker = Worker::default();
    assert!(step(&mut worker, &catalog, &scanner));
    catalog.statistics().await.unwrap();
    fs::rename(&path, &moved).unwrap();
    let missing = finish(&mut worker, &catalog, &scanner);
    assert_eq!(missing.rows[0].1, Some(Err(StatisticsError::Unavailable)));
    fs::rename(moved, &path).unwrap();
    assert!(!step(&mut worker, &catalog, &scanner));
    tokio::time::advance(worker.daily.wait().unwrap()).await;
    let recovered = finish(&mut worker, &catalog, &scanner);
    assert!(recovered.rows[0]
        .1
        .as_ref()
        .unwrap()
        .as_ref()
        .unwrap()
        .calls
        .is_some());
    assert!(worker.daily.wait().is_none());
}

#[test]
fn staggered_retries_keep_their_budget_across_replans_and_quiet_periods() {
    let f = Fixture::new(20);
    let scanner = f.scanner();
    let catalog = activate(scan(&scanner), true);
    let snapshot = catalog.snapshot().unwrap();
    let calendar = local().unwrap();
    let mut worker = Worker::default();
    let state = &mut worker.daily;
    let mut now = Deadline::now();
    let mut attempts = [0; 20];
    let mut checked_quiet = false;
    state.plan(&snapshot, &calendar, now);
    // One failed read consumes a batch. Other retries become due before
    // the worker has processed the ones it already queued.
    for _ in 0..720 {
        if state.next_retry().is_some_and(|at| at <= now) {
            state.plan(&snapshot, &calendar, now);
            if !checked_quiet {
                let (row, stamp) = state.pending.remove(0);
                let session = &snapshot.sessions[state.rows[row].0];
                assert_eq!(state.failures[&session.id].attempts, 1);
                state.quiet.push((now + QUIET, row, stamp));
                state.plan(&snapshot, &calendar, now);
                assert_eq!(state.failures[&session.id].attempts, 1);
                checked_quiet = true;
            }
        }
        if let Some((row, stamp)) = state.pending.pop() {
            let index = state.rows[row].0;
            attempts[index] += 1;
            state.record_read(
                &snapshot.sessions[index],
                row,
                stamp,
                Err(StatisticsError::Unavailable),
                false,
                now,
            );
        }
        now += BATCH;
    }
    assert!(checked_quiet);
    assert_eq!(attempts, [4; 20]);
    assert!(state.wait().is_none() && state.pending.is_empty());
    let changed = &snapshot.sessions[0];
    let path = changed.source_locator().path();
    let text = fs::read_to_string(path)
        .unwrap()
        .replace("question", "changed question");
    fs::write(path, text).unwrap();
    assert!(catalog.install(scan(&scanner), true).unwrap());
    let recovered = finish(&mut worker, &catalog, &scanner);
    assert_eq!(
        recovered
            .rows()
            .filter(|(_, r)| matches!(r, Some(Ok(_))))
            .count(),
        1
    );
    assert!(!worker.daily.failures.contains_key(&changed.id));
    assert_eq!(worker.daily.failures.len(), 19);
}

#[test]
fn locked_traces_are_partial_until_a_retry_reads_the_same_revision() {
    let (f, traces) = with_traces(0);
    let db = create_traces(&traces);
    let scanner = f.scanner();
    let catalog = activate(scan(&scanner), true);
    let mut worker = f.worker();
    db.execute_batch("BEGIN EXCLUSIVE").unwrap();
    let partial = finish(&mut worker, &catalog, &scanner);
    assert!(partial.unreadable_traces.contains(&0));
    assert!(partial
        .rows()
        .next()
        .unwrap()
        .1
        .unwrap()
        .unwrap()
        .calls
        .is_some());
    assert_eq!(f.count(), 0);
    let stamp = worker.daily.sidecars[0];
    db.execute_batch("ROLLBACK").unwrap();
    worker.daily.failures.values_mut().next().unwrap().retry = Some(Deadline::now());
    let recovered = finish(&mut worker, &catalog, &scanner);
    assert_eq!(stamp, worker.daily.sidecars[0]);
    assert!(recovered.unreadable_traces.is_empty());
    assert_ne!(partial.rows, recovered.rows);
    assert_eq!(f.count(), 1);
    assert!(worker.daily.failures.is_empty());
}

#[test]
fn unchanged_scans_keep_progress_and_only_changed_traces_refresh() {
    let (f, traces) = with_traces(MAX_BATCH);
    let scanner = f.scanner();
    let catalog = activate(scan(&scanner), true);
    let mut worker = f.worker();
    assert!(step(&mut worker, &catalog, &scanner));
    let partial = catalog.snapshot().unwrap().statistics.unwrap();
    assert!(partial.rows().any(|(_, r)| r.is_none()));
    assert!(!catalog.install(scan(&scanner), true).unwrap());
    assert!(Arc::ptr_eq(
        &partial,
        &catalog.snapshot().unwrap().statistics.unwrap()
    ));
    let ready = finish(&mut worker, &catalog, &scanner);
    assert!(!catalog.install(scan(&scanner), true).unwrap());
    let stable = finish(&mut worker, &catalog, &scanner);
    assert!(Arc::ptr_eq(&ready, &stable));
    assert_eq!(ready.revision, stable.revision);

    drop(create_traces(&traces));
    assert!(!catalog.install(scan(&scanner), true).unwrap());
    let updated = finish(&mut worker, &catalog, &scanner);
    assert!(updated.revision > ready.revision);
    let snapshot = catalog.snapshot().unwrap();
    let mut refreshed = 0;
    for ((i, before), (j, after)) in ready.rows().zip(updated.rows()) {
        assert_eq!(i, j);
        let session = &snapshot.sessions[i];
        let before = before.unwrap().unwrap();
        let after = after.unwrap().unwrap();
        if session.harness == Harness::VsCodeCopilot {
            refreshed += 1;
            let direct = session_statistics(&snapshot, Some(&scanner), session, false).unwrap();
            assert_eq!(after, direct.daily.as_ref().unwrap());
            assert_ne!(before, after);
        } else {
            assert!(std::ptr::eq(before, after));
        }
    }
    assert_eq!(refreshed, 1);
}

#[tokio::test(start_paused = true)]
async fn repeated_edits_allow_ordinary_and_pending_reads_then_wake_after_quiet() {
    let f = Fixture::new(MAX_BATCH * 2 + 1);
    let scanner = f.scanner();
    let sessions = scan(&scanner);
    let busy = sessions[0].id.clone();
    let path = sessions[0].source_locator().path().to_owned();
    let catalog = SessionCatalog::new("test".into(), sessions, true);
    catalog.statistics().await.unwrap();
    let mut worker = Worker::default();
    assert!(step(&mut worker, &catalog, &scanner));
    let first = catalog.snapshot().unwrap();
    let pending = first
        .statistics
        .as_ref()
        .unwrap()
        .rows()
        .find(|(_, r)| r.is_none())
        .unwrap()
        .0;
    let stable = first.sessions[pending].id.clone();
    let ordinary = worker.checked.len();
    for edit in 1..=2 {
        use std::io::Write;
        let mut file = fs::OpenOptions::new().append(true).open(&path).unwrap();
        writeln!(file,r#"{{"type":"message","id":"edit{edit}","parentId":"b","message":{{"role":"user","content":[{{"type":"text","text":"again"}}]}}}}"#).unwrap();
        // Windows may finalise the modification time only when the writer closes.
        drop(file);
        let mut sessions = scan(&scanner);
        sessions.sort_by_key(|s| s.id != busy);
        assert!(matches!(
            TotalKey::of(&sessions[0]).unwrap().file_revision(),
            FileRevision::Current(_)
        ));
        sessions[0].modified_at = Some(chrono::Utc::now());
        catalog.install(sessions, true).unwrap();
        assert!(step(&mut worker, &catalog, &scanner));
        if edit == 1 {
            assert!(worker.checked.len() > ordinary);
        }
    }
    assert!(worker.daily.checked.contains_key(&stable));
    assert!(!worker.daily.checked.contains_key(&busy));
    let mut remaining = MAX_BATCH * 4;
    while step(&mut worker, &catalog, &scanner) {
        remaining -= 1;
        assert!(remaining > 0);
    }
    let snapshot = catalog.snapshot().unwrap();
    assert!(snapshot.statistics.unwrap().rows[0].1.is_none());
    assert!(worker.daily.wait().is_some());
    tokio::time::advance(QUIET).await;
    let ready = finish(&mut worker, &catalog, &scanner);
    assert!(ready.rows[0].1.as_ref().unwrap().is_ok());
    assert!(worker.daily.wait().is_none());
}

#[test]
fn failed_shared_prompt_read_keeps_exact_figures_in_memory_and_on_disk() {
    let f = Fixture::new(1);
    let scanner = f.scanner();
    let sessions = scan(&scanner);
    let key = TotalKey::of(&sessions[0]).unwrap();
    let ReadResult::Current(read) = key.read(false, None, || {}) else {
        panic!()
    };
    let mut figures = read.figures;
    figures.last_activity_ms = Some(1234);
    fs::write(
        sessions[0].source_locator().path(),
        format!("{PI}invalid\n"),
    )
    .unwrap();
    let sessions = scan(&scanner);
    let reference = sessions[0].id.clone();
    let key = TotalKey::of(&sessions[0]).unwrap();
    let mut seed = f.worker();
    let cache = seed.cache.as_mut().unwrap();
    cache
        .store(&[Row {
            reference: reference.clone(),
            figures: Some((key.cache_identity().unwrap(), figures.clone())),
            prompts: None,
        }])
        .unwrap();
    drop(seed);
    let index = Index::default();
    let mut worker = Worker {
        cache: Cache::open(f.location(), Some(&index)),
        index: Some(index),
        ..Default::default()
    };
    let catalog = activate(sessions, true);
    let result = finish(&mut worker, &catalog, &scanner);
    assert!(result
        .rows()
        .next()
        .unwrap()
        .1
        .unwrap()
        .unwrap()
        .calls
        .is_none());
    assert!(worker.indexed_files.contains_key(&reference));
    assert_eq!(
        catalog.snapshot().unwrap().exact_figures(&key),
        Some(&figures)
    );
    assert_eq!(
        worker.cache.unwrap().read_all().unwrap()[&reference].1,
        figures
    );
    assert_eq!(f.count(), 0);
}

#[test]
fn changed_and_failed_reads_are_not_cached_or_retried_as_empty() {
    let f = Fixture::new(1);
    let scanner = f.scanner();
    let sessions = scan(&scanner);
    let path = sessions[0].source_locator().path().to_owned();
    let catalog = activate(sessions, true);
    let mut worker = f.worker();
    let snapshot = catalog.snapshot().unwrap();
    worker.refresh(&snapshot);
    let calendar = local().unwrap();
    worker.daily.plan(&snapshot, &calendar, Deadline::now());
    fs::write(&path, format!("{PI}invalid\n")).unwrap();
    let stop = watch::channel(false).1;
    assert!(worker
        .daily_batch(&snapshot, None, &stop, Deadline::now(), Some(calendar))
        .unwrap()
        .is_empty());
    let (_, result) = worker.daily.publication.take().unwrap();
    assert_eq!(
        result.unwrap().rows().next().unwrap().1,
        Some(Err(StatisticsError::Changed))
    );
    assert_eq!(f.count(), 0);
    catalog.install(scan(&scanner), true).unwrap();
    let failed = finish(&mut worker, &catalog, &scanner);
    let daily = failed.rows().next().unwrap().1.unwrap().unwrap();
    assert!(daily.calls.is_none() && daily.prompts.is_none());
    assert_eq!(f.count(), 0);
    for _ in RETRY_SECONDS {
        let failure = worker.daily.failures.values_mut().next().unwrap();
        assert!(failure.retry.is_some());
        failure.retry = Some(Deadline::now());
        finish(&mut worker, &catalog, &scanner);
    }
    assert!(worker.daily.wait().is_none());
    assert!(!step(&mut worker, &catalog, &scanner));
    // A prompt-only child is listed, with neither calls nor eligible prompts.
    let branch = r#"{"type":"message","id":"v","parentId":"u","message":{"role":"user","content":[{"type":"text","text":"again"}]}}"#;
    fs::write(path, format!("{PI}{branch}\n")).unwrap();
    let mut sessions = scan(&scanner);
    sessions[0].parent_reference = Some("parent".into());
    sessions[0].modified_at = Some(chrono::Utc::now() - QUIET);
    catalog.install(sessions, true).unwrap();
    let empty = finish(&mut worker, &catalog, &scanner);
    let daily = empty.rows().next().unwrap().1.unwrap().unwrap();
    assert!(daily.calls.as_ref().unwrap().is_empty() && daily.prompts.as_ref().unwrap().is_empty());
    assert_eq!(f.count(), 1);
}

#[test]
fn eligibility_calendar_and_project_metadata_are_independent() {
    let f = Fixture::new(1);
    let scanner = f.scanner();
    let mut sessions = scan(&scanner);
    let catalog = activate(sessions.clone(), true);
    let mut worker = f.worker();
    let initial = finish(&mut worker, &catalog, &scanner);
    let first = initial.rows().next().unwrap().1.unwrap().unwrap();
    assert_eq!(first.prompts.as_ref().unwrap()[&None], 1);
    sessions[0].working_directory = Some("other".into());
    catalog.install(sessions.clone(), true).unwrap();
    let next = finish(&mut worker, &catalog, &scanner);
    assert!(std::ptr::eq(
        first,
        next.rows().next().unwrap().1.unwrap().unwrap()
    ));
    sessions[0].parent_reference = Some("parent".into());
    catalog.install(sessions.clone(), true).unwrap();
    let child = finish(&mut worker, &catalog, &scanner);
    assert!(child
        .rows()
        .next()
        .unwrap()
        .1
        .unwrap()
        .unwrap()
        .prompts
        .as_ref()
        .unwrap()
        .is_empty());
    let base = Calendar::new("Australia/Sydney", b"rules");
    let snapshot = catalog.snapshot().unwrap();
    worker.daily.calendar = Some(base.clone());
    worker.daily.plan(&snapshot, &base, Deadline::now());
    assert!(worker.daily.pending.is_empty());
    for changed in [
        Calendar::new("Australia/Sydney", b"new rules"),
        Calendar::new("Australia/Melbourne", b"rules"),
    ] {
        let mut state = Refresh {
            calendar: Some(base.clone()),
            checked: worker.daily.checked.clone(),
            ..Default::default()
        };
        state.plan(&snapshot, &changed, Deadline::now());
        assert_eq!(state.pending.len(), 1);
    }
    let mut conflict = sessions[0].clone();
    let SessionLocator::File(file) = &mut conflict.locator else {
        panic!()
    };
    let original = file.path.clone();
    file.path.set_file_name("copy.jsonl");
    fs::hard_link(original, &file.path).unwrap();
    sessions.push(conflict);
    catalog.install(sessions, true).unwrap();
    let result = finish(&mut worker, &catalog, &scanner);
    assert_eq!(result.rows.len(), 1);
    assert_eq!(
        result.rows().next().unwrap().1,
        Some(Err(StatisticsError::Conflict))
    );
}

#[cfg(unix)]
#[test]
fn dst_keeps_the_same_calendar_and_changed_rules_rebuild_only_daily_data() {
    if std::env::var_os("HW_DAILY_SYDNEY").is_none() {
        let rules = crate::statistics::sydney_rules();
        for prefix in ["", ":"] {
            assert!(std::process::Command::new(std::env::current_exe().unwrap())
                .args(["--exact", std::thread::current().name().unwrap()])
                .env("TZ", format!("{prefix}{}", rules.path().display()))
                .env("HW_DAILY_SYDNEY", "1")
                .status()
                .unwrap()
                .success());
        }
        return;
    }
    let calendar = local().unwrap();
    assert_eq!(calendar.zone, "System local");
    assert!(!calendar.metadata.contains('/'));
    for (time, offset) in [
        ("2024-04-06T15:59:00Z", 11),
        ("2024-04-06T16:00:00Z", 10),
        ("2024-10-05T15:59:00Z", 10),
        ("2024-10-05T16:00:00Z", 11),
    ] {
        let instant = chrono::DateTime::parse_from_rfc3339(time).unwrap();
        assert_eq!(
            instant
                .with_timezone(&chrono::Local)
                .offset()
                .local_minus_utc(),
            offset * 3600
        );
        assert_eq!(local().unwrap(), calendar);
    }
    let f = Fixture::new(1);
    let scanner = f.scanner();
    let index = Index::default();
    let open = || Worker {
        cache: Cache::open(f.location(), Some(&index)),
        index: Some(index.clone()),
        ..Default::default()
    };
    let catalog = activate(scan(&scanner), true);
    let mut worker = open();
    let original = finish(&mut worker, &catalog, &scanner);
    let (id, (Revision::File(stamp), _)) = worker.daily.checked.iter().next().unwrap() else {
        panic!()
    };
    let outdated = Calendar::new(&calendar.zone, b"old rules");
    let stale = Daily {
        calls: Some(vec![]),
        prompts: None,
    };
    worker
        .cache
        .as_ref()
        .unwrap()
        .store_daily(&[(id, *stamp, &stale)], &outdated.metadata)
        .unwrap();
    drop(worker);
    let db = f.database();
    db.execute_batch("CREATE TRIGGER protect_figures BEFORE INSERT ON sessions BEGIN SELECT RAISE(ABORT,'figures'); END;
        CREATE TRIGGER protect_prompts BEFORE INSERT ON prompt_entries BEGIN SELECT RAISE(ABORT,'prompts'); END;").unwrap();
    let mut worker = open();
    let catalog = activate(scan(&scanner), true);
    let rebuilt = finish(&mut worker, &catalog, &scanner);
    assert_eq!(rebuilt.rows, original.rows);
    assert!(worker.cache.as_ref().unwrap().is_disk());
    assert_eq!(worker.indexed_files.len(), 1);
    assert_eq!(
        db.query_row("SELECT calendar FROM daily", [], |r| r.get::<_, String>(0))
            .unwrap(),
        calendar.metadata
    );
    // Simulate a running worker which last published before the system update.
    let stale = Arc::new(Snapshot {
        calendar: outdated,
        revision: rebuilt.revision + 1,
        unreadable_traces: Default::default(),
        earlier: Default::default(),
        rows: rebuilt.rows.clone(),
    });
    catalog.publish_statistics(0, Some(stale));
    let runtime = tokio::runtime::Builder::new_current_thread()
        .build()
        .unwrap();
    assert!(runtime
        .block_on(catalog.statistics())
        .unwrap()
        .statistics
        .is_none());
}

#[tokio::test]
async fn activation_is_lazy_and_respects_opt_outs() {
    for (enabled, disk) in [(false, true), (true, false), (true, true)] {
        let f = Fixture::new(1);
        let scanner = f.scanner();
        let catalog = Arc::new(SessionCatalog::with_figures(
            "test".into(),
            scan(&scanner),
            true,
            enabled,
        ));
        let (live, _) = watch::channel(LiveState {
            generation: "test".into(),
            revision: 0,
            availability: LiveAvailability::Active,
        });
        let (stop, shutdown) = watch::channel(false);
        let task = tokio::spawn(run(
            catalog.clone(),
            live,
            shutdown,
            Storage {
                location: disk.then(|| f.location()),
                ..Default::default()
            },
        ));
        if enabled {
            tokio::time::timeout(Duration::from_secs(5), async {
                while !catalog.snapshot().unwrap().has_exact_figures() {
                    tokio::time::sleep(Duration::from_millis(5)).await;
                }
            })
            .await
            .unwrap();
            assert!(catalog.snapshot().unwrap().statistics_scan.is_none());
            if disk {
                assert_eq!(
                    f.database()
                        .query_row(
                            "SELECT count(*) FROM sqlite_master WHERE name IN ('daily','prompts')",
                            [],
                            |r| r.get::<_, u32>(0)
                        )
                        .unwrap(),
                    0
                );
            }
            let result = tokio::time::timeout(Duration::from_secs(5), async {
                loop {
                    if let Some(snapshot) = catalog.statistics().await.unwrap().statistics {
                        break snapshot;
                    }
                    tokio::time::sleep(Duration::from_millis(5)).await;
                }
            })
            .await
            .unwrap();
            assert_eq!(
                result
                    .rows()
                    .next()
                    .unwrap()
                    .1
                    .unwrap()
                    .unwrap()
                    .prompts
                    .as_ref()
                    .unwrap()[&None],
                1
            );
            assert_eq!(
                catalog
                    .statistics()
                    .await
                    .unwrap()
                    .statistics
                    .unwrap()
                    .revision,
                result.revision
            );
        } else {
            assert!(catalog
                .statistics()
                .await
                .unwrap()
                .statistics_scan
                .is_none());
        }
        stop.send_replace(true);
        task.await.unwrap();
        assert_eq!(f.db.exists(), enabled && disk);
    }
}

#[test]
fn a_new_listing_keeps_unchanged_results_until_the_worker_publishes() {
    let f = Fixture::new(3);
    let scanner = f.scanner();
    let mut sessions = scan(&scanner);
    let catalog = activate(sessions.clone(), true);
    let mut worker = f.worker();
    let first = finish(&mut worker, &catalog, &scanner);
    let daily = |snapshot: &Snapshot,
                 sessions: &[SessionFile]|
     -> std::collections::BTreeMap<String, Option<u64>> {
        snapshot
            .rows()
            .map(|(index, result)| {
                let prompts = result.map(|r| r.unwrap().prompts.as_ref().unwrap()[&None]);
                (sessions[index].id.clone(), prompts)
            })
            .collect()
    };
    let before = daily(&first, &sessions);
    // One session is deleted, one is edited and one is added.
    let deleted = sessions.pop().unwrap();
    fs::remove_file(deleted.source_locator().path()).unwrap();
    let edited = sessions[0].clone();
    let branch = r#"{"type":"message","id":"v","parentId":"u","message":{"role":"user","content":[{"type":"text","text":"again"}]}}"#;
    let path = edited.source_locator().path();
    let log = fs::read_to_string(path).unwrap();
    fs::write(path, format!("{log}{branch}\n")).unwrap();
    fs::write(
        path.with_file_name("new.jsonl"),
        PI.replace("example", "new"),
    )
    .unwrap();
    let mut listed = scan(&scanner);
    for session in &mut listed {
        session.modified_at = Some(chrono::Utc::now() - QUIET);
    }
    catalog.install(listed.clone(), true).unwrap();

    let kept = catalog
        .snapshot()
        .unwrap()
        .statistics
        .expect("published report");
    let after = daily(&kept, &listed);
    assert_eq!(after.len(), 3);
    assert!(!after.contains_key(&deleted.id));
    for (id, prompts) in &after {
        let unchanged = before.get(id).filter(|_| *id != edited.id);
        assert_eq!(*prompts, unchanged.copied().flatten(), "{id}");
    }
    assert_eq!(after.values().filter(|p| p.is_some()).count(), 1);

    let complete = finish(&mut worker, &catalog, &scanner);
    assert!(daily(&complete, &listed).values().all(Option::is_some));
    assert_eq!(daily(&complete, &listed)[&edited.id], Some(2));
}
