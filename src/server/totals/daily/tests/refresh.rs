use super::*;

pub(super) fn fixture_size(default: usize) -> usize {
    std::env::var("SYNTHETIC_SESSIONS")
        .ok()
        .and_then(|s| s.parse().ok())
        .unwrap_or(default)
}

#[test]
fn synthetic_file_refresh() {
    let n = fixture_size(8);
    let f = Fixture::new(n);
    let scanner = f.scanner();
    let sessions = scan(&scanner);
    assert_eq!(sessions.len(), n);
    let load = || {
        let catalog = activate(sessions.clone(), true);
        let started = Instant::now();
        let mut worker = f.worker();
        let result = finish(&mut worker, &catalog, &scanner);
        (started.elapsed(), result, worker, catalog)
    };
    let (cold, initial, writer, catalog) = load();
    drop((writer, catalog));
    let (warm, cached, mut worker, catalog) = load();
    assert_eq!(initial.rows, cached.rows);
    drop(initial);
    let db = f.database();
    let size: i64 = db
        .query_row(
            "SELECT page_count*page_size FROM pragma_page_count,pragma_page_size",
            [],
            |row| row.get(0),
        )
        .unwrap();
    assert_eq!(f.count(), n);
    let mut calls = 0;
    let mut prompts = 0;
    for (_, outcome) in cached.rows() {
        let daily = outcome.unwrap().unwrap();
        calls += daily.calls.as_ref().unwrap().len();
        prompts += daily.prompts.as_ref().unwrap().len();
    }
    assert_eq!((calls, prompts), (2 * n, n));
    let path = sessions[0].source_locator().path();
    let mut log = fs::read_to_string(path).unwrap();
    log.push_str(r#"{"type":"message","id":"again","parentId":"b","message":{"role":"user","content":[{"type":"text","text":"again"}]}}"#);
    fs::write(path, format!("{log}\n")).unwrap();
    // Measure the refresh itself, not the quiet period for active sessions.
    let mut updated = scan(&scanner);
    let changed = updated
        .iter_mut()
        .find(|s| s.source_locator().path() == path)
        .unwrap();
    changed.modified_at = Some(chrono::Utc::now() - QUIET);
    let started = Instant::now();
    catalog.install(updated, true).unwrap();
    assert!(catalog.snapshot().unwrap().has_previous_figures());
    let revised = finish(&mut worker, &catalog, &scanner);
    let incremental = started.elapsed();
    let count: u64 = revised
        .rows()
        .map(|(_, r)| r.unwrap().unwrap().prompts.as_ref().unwrap()[&None])
        .sum();
    assert_eq!(count, n as u64 + 1);
    assert_eq!(f.count(), n);
    eprintln!("files={n} daily_rows={n} calls={calls} prompts={prompts} sqlite_bytes={size} cold={cold:?} warm={warm:?} incremental={incremental:?}");
}

pub(super) fn modern(path: &Path, n: usize) -> Connection {
    let writer = Connection::open(path).unwrap();
    writer
        .execute_batch(include_str!(
            "../../../../../fixtures/opencode/modern-schema.sql"
        ))
        .unwrap();
    writer.execute_batch("BEGIN").unwrap();
    for i in 0..n {
        writer
            .execute_batch(
                &include_str!("../../../../../fixtures/opencode/modern.sql")
                    .replace("ses_modern", &format!("ses_{i}"))
                    .replace("msg_", &format!("msg_{i}_")),
            )
            .unwrap();
    }
    writer.execute_batch("COMMIT").unwrap();
    writer
}

#[test]
fn a_failed_refresh_marks_daily_data_changed_and_keeps_it_as_earlier() {
    let mut f = Fixture::new(1);
    let path = f.db.with_file_name("source.db");
    let writer = modern(&path, 1);
    let unsupported = f.db.with_file_name("unsupported.db");
    Connection::open(&unsupported).unwrap();
    f.sources.databases = vec![path, unsupported];
    let signals = Arc::new(crate::server::watcher::WatchSignals::default());
    let scanner = MixedScanner::new(&f.sources, signals.clone());
    let entries = || {
        let sessions = scan(&scanner);
        assert!(signals.sources_degraded.load(Ordering::Acquire));
        assert_eq!(sessions.len(), 2);
        sessions
    };
    let catalog = activate(entries(), false);
    let mut worker = f.worker();
    let first = finish(&mut worker, &catalog, &scanner);
    let snapshot = catalog.snapshot().unwrap();
    let db = snapshot
        .sessions
        .iter()
        .position(|s| s.opencode.is_some())
        .unwrap();
    let file = 1 - db;
    writer
        .execute_batch("ALTER TABLE session_v2 RENAME TO broken")
        .unwrap();
    assert!(!catalog.install(entries(), false).unwrap());
    let stale = finish(&mut worker, &catalog, &scanner);
    assert_eq!(stale.rows[db].1, Some(Err(StatisticsError::Changed)));
    assert!(stale.earlier(db).is_some() && stale.earlier(file).is_none());
    assert_eq!(stale.rows[file], first.rows[file]);
    assert!(!catalog.install(entries(), false).unwrap());
    assert!(Arc::ptr_eq(
        &stale,
        &finish(&mut worker, &catalog, &scanner)
    ));
    writer
        .execute_batch("ALTER TABLE broken RENAME TO session_v2")
        .unwrap();
    assert!(catalog.install(entries(), false).unwrap());
    let recovered = finish(&mut worker, &catalog, &scanner);
    assert_eq!(first.rows, recovered.rows);
}

#[test]
fn synthetic_opencode_refresh() {
    let n = fixture_size(3);
    let mut f = Fixture::new(0);
    let path = f.db.with_file_name("source.db");
    let writer = modern(&path, n);
    f.sources.databases.push(path.clone());
    let scanner = f.scanner();
    let catalog = activate(scan(&scanner), true);
    let mut worker = f.worker();
    let refresh = || scan(&scanner);
    let started = Instant::now();
    let first = finish(&mut worker, &catalog, &scanner);
    let initial = started.elapsed();
    assert_eq!(first.rows.len(), n);
    assert_eq!(f.count(), 0);
    catalog.install(refresh(), true).unwrap();
    let started = Instant::now();
    let same = finish(&mut worker, &catalog, &scanner);
    let unchanged = started.elapsed();
    for ((_, a), (_, b)) in first.rows().zip(same.rows()) {
        assert!(std::ptr::eq(a.unwrap().unwrap(), b.unwrap().unwrap()));
    }
    writer
        .execute_batch("UPDATE session_v2 SET title='updated' WHERE id='ses_0'")
        .unwrap();
    let changed = refresh();
    let started = Instant::now();
    catalog.install(changed, true).unwrap();
    // A commit leaves every session of the database with its figures until it is read again.
    let waiting = catalog.snapshot().unwrap().statistics.unwrap();
    for ((index, row), (_, figures)) in waiting.rows().zip(first.rows()) {
        assert!(row.is_none());
        assert_eq!(waiting.earlier(index), Some(figures.unwrap().unwrap()));
    }
    let repeated = finish(&mut worker, &catalog, &scanner);
    let committed = started.elapsed();
    assert_eq!(repeated.rows.len(), n);
    for ((_, a), (_, b)) in first.rows().zip(repeated.rows()) {
        assert!(!std::ptr::eq(a.unwrap().unwrap(), b.unwrap().unwrap()));
    }
    assert_eq!(f.count(), 0);
    eprintln!("opencode={n} initial={initial:?} unchanged={unchanged:?} commit={committed:?} reread={n} persisted=0");
    drop(writer);
    scanner.release_database_for_replacement(&path);
    fs::rename(&path, path.with_extension("old")).unwrap();
    let replacement = modern(&path, 1);
    catalog.install(refresh(), true).unwrap();
    let waiting = catalog.snapshot().unwrap().statistics.unwrap();
    assert!(waiting
        .rows()
        .all(|(index, row)| row.is_none() && waiting.earlier(index).is_none()));
    assert_eq!(finish(&mut worker, &catalog, &scanner).rows.len(), 1);
    drop(replacement);
    scanner.release_database_for_replacement(&path);
    // The identity handle can delay deletion on Windows. Move the file out of
    // the watched path first so the next scan sees a missing database.
    let removed = path.with_extension("removed");
    fs::rename(&path, &removed).unwrap();
    fs::remove_file(removed).unwrap();
    catalog.install(refresh(), true).unwrap();
    assert!(finish(&mut worker, &catalog, &scanner).rows.is_empty());
}

#[test]
fn a_database_replaced_before_the_next_listing_removes_its_figures() {
    let mut f = Fixture::new(0);
    let path = f.db.with_file_name("source.db");
    let writer = modern(&path, 1);
    f.sources.databases.push(path.clone());
    let scanner = f.scanner();
    let listed = scan(&scanner);
    let catalog = activate(listed.clone(), false);
    let mut worker = f.worker();
    finish(&mut worker, &catalog, &scanner);
    drop(writer);
    scanner.release_database_for_replacement(&path);
    fs::rename(&path, path.with_extension("old")).unwrap();
    let _replacement = modern(&path, 1);
    // A partial scan retains the listing, so the worker is first to see the new file.
    assert!(!catalog.install(listed, false).unwrap());
    let published = finish(&mut worker, &catalog, &scanner);
    assert_eq!(published.rows[0].1, Some(Err(StatisticsError::Unavailable)));
    assert!(published.earlier(0).is_none());
}

#[test]
fn a_commit_before_relisting_cannot_supply_exact_figures_for_the_old_revision() {
    let mut f = Fixture::new(0);
    let path = f.db.with_file_name("source.db");
    let writer = modern(&path, 1);
    f.sources.databases.push(path);
    let scanner = f.scanner();
    let catalog = activate(scan(&scanner), true);
    let mut worker = f.worker();
    writer
        .execute_batch("DELETE FROM session_message WHERE seq=6")
        .unwrap();

    step(&mut worker, &catalog, &scanner);
    let stale = catalog.snapshot().unwrap();
    assert_eq!(
        stale.statistics.as_ref().unwrap().rows[0].1,
        Some(Err(StatisticsError::Changed))
    );
    assert!(!stale.has_exact_figures());

    catalog.install(scan(&scanner), true).unwrap();
    finish(&mut worker, &catalog, &scanner);
    let current = catalog.snapshot().unwrap();
    let key = current
        .total_key(current.sessions[0].source_locator())
        .unwrap();
    assert_eq!(
        current
            .exact_figures(key)
            .unwrap()
            .calls
            .as_ref()
            .unwrap()
            .count,
        2
    );
}

#[test]
fn a_commit_seen_after_a_read_does_not_discard_what_was_read() {
    let mut f = Fixture::new(0);
    let path = f.db.with_file_name("source.db");
    let writer = modern(&path, 2);
    f.sources.databases.push(path);
    let scanner = f.scanner();
    let catalog = activate(scan(&scanner), true);
    let mut worker = f.worker();
    finish(&mut worker, &catalog, &scanner);
    writer
        .execute_batch("UPDATE session_v2 SET title='updated' WHERE id='ses_0'")
        .unwrap();
    // As after a batch whose reads preceded the commit and were never published.
    let snapshot = catalog.snapshot().unwrap();
    let mut kept = Vec::new();
    assert!(worker.daily.invalidate_databases(
        &snapshot,
        Some(&scanner),
        Deadline::now(),
        &mut kept
    ));
    assert_eq!(kept.len(), 2);
}

#[test]
fn failed_ordinary_attempts_do_not_block_overdue_figures() {
    let mut f = Fixture::new(0);
    let path = f.db.with_file_name("source.db");
    let writer = modern(&path, 2);
    writer.execute_batch("UPDATE session_message SET data=x'ff' WHERE session_id='ses_0' AND seq=6; UPDATE session_v2 SET time_updated=200 WHERE id='ses_0'").unwrap();
    f.sources.databases.push(path);
    let scanner = f.scanner();
    let catalog = SessionCatalog::new("test".into(), scan(&scanner), true);
    let mut worker = f.worker();
    while step(&mut worker, &catalog, &scanner) {}
    let initial = catalog.snapshot().unwrap();
    let broken = initial.sessions[0].source_locator();
    let healthy = initial.sessions[1].source_locator();
    assert_eq!(initial.sessions[0].opencode_listing().unwrap().1, "ses_0");
    assert!(initial
        .exact_figures(initial.total_key(broken).unwrap())
        .unwrap()
        .calls
        .is_none());
    worker.one_job = true;
    writer.execute_batch("INSERT INTO session_message SELECT 'new',session_id,type,101,101,101,data FROM session_message WHERE session_id='ses_1' AND seq=6").unwrap();
    for _ in 0..4 {
        worker.figure_reads.get_mut(healthy).unwrap().started =
            Instant::now() - OPENCODE_REREAD_INTERVAL - Duration::from_secs(1);
        writer
            .execute_batch("UPDATE session_v2 SET time_updated=time_updated+1 WHERE id='ses_0'")
            .unwrap();
        catalog.install(scan(&scanner), true).unwrap();
        step(&mut worker, &catalog, &scanner);
        let current = catalog.snapshot().unwrap();
        if let Some(figures) = current.exact_figures(current.total_key(healthy).unwrap()) {
            assert_eq!(figures.calls.as_ref().unwrap().count, 4);
            // Repair the unreadable message without changing the session time.
            writer.execute_batch("UPDATE session_message SET data=(SELECT data FROM session_message WHERE session_id='ses_1' AND seq=6) WHERE session_id='ses_0' AND seq=6").unwrap();
            catalog.install(scan(&scanner), true).unwrap();
            let last = worker.figure_reads.get_mut(broken).unwrap();
            last.slow = true;
            last.started = Instant::now();
            step(&mut worker, &catalog, &scanner);
            let recovered = catalog.snapshot().unwrap();
            let key = recovered.total_key(broken).unwrap();
            assert_eq!(
                recovered
                    .exact_figures(key)
                    .unwrap()
                    .calls
                    .as_ref()
                    .unwrap()
                    .count,
                3
            );
            return;
        }
    }
    panic!("four failed reads prevented publication");
}

#[test]
fn overdue_ordinary_figures_are_published_despite_continuous_writes() {
    let mut f = Fixture::new(0);
    let path = f.db.with_file_name("source.db");
    let writer = modern(&path, 2);
    f.sources.databases.push(path);
    let scanner = f.scanner();
    let catalog = SessionCatalog::new("test".into(), scan(&scanner), true);
    let mut worker = f.worker();
    while step(&mut worker, &catalog, &scanner) {}
    worker.one_job = true;
    let snapshot = catalog.snapshot().unwrap();
    let locator = |id: &str| {
        snapshot
            .sessions
            .iter()
            .find(|s| s.opencode_listing().unwrap().1 == id)
            .unwrap()
            .source_locator()
    };
    let key = snapshot.total_key(locator("ses_1")).unwrap();
    let count = snapshot
        .exact_figures(key)
        .unwrap()
        .calls
        .as_ref()
        .unwrap()
        .count;
    writer.execute_batch("INSERT INTO session_message SELECT 'new',session_id,type,101,101,101,data FROM session_message WHERE session_id='ses_1' AND type='assistant' ORDER BY time_created DESC LIMIT 1").unwrap();
    for overdue_ms in [50, 400, 750, 1100] {
        writer
            .execute_batch("UPDATE session_v2 SET time_updated=time_updated+1 WHERE id='ses_0'")
            .unwrap();
        catalog.install(scan(&scanner), true).unwrap();
        let now = Instant::now();
        let active = worker.figure_reads.get_mut(locator("ses_0")).unwrap();
        active.started = now - Duration::from_millis(350);
        active.slow = false;
        worker
            .figure_reads
            .get_mut(locator("ses_1"))
            .unwrap()
            .started = now - OPENCODE_REREAD_INTERVAL - Duration::from_millis(overdue_ms);
        step(&mut worker, &catalog, &scanner);
        let current = catalog.snapshot().unwrap();
        if let Some(figures) = current.exact_figures(current.total_key(locator("ses_1")).unwrap()) {
            assert_eq!(figures.calls.as_ref().unwrap().count, count + 1);
            return;
        }
    }
    panic!("overdue session never published");
}

#[test]
fn ordinary_reads_never_delay_homes_first_figures() {
    let mut f = Fixture::new(0);
    let path = f.db.with_file_name("source.db");
    let writer = modern(&path, 2);
    f.sources.databases.push(path);
    let scanner = f.scanner();
    let catalog = SessionCatalog::new("test".into(), scan(&scanner), true);
    let mut worker = f.worker();
    while step(&mut worker, &catalog, &scanner) {}
    assert_eq!(worker.figure_reads.len(), 2);
    writer
        .execute_batch("INSERT INTO session_message SELECT 'new' || session_id,session_id,type,101,101,101,data FROM session_message WHERE seq=6")
        .unwrap();
    catalog.install(scan(&scanner), true).unwrap();
    let snapshot = catalog.snapshot().unwrap();
    let stop = watch::channel(false).1;
    for read in worker.figure_reads.values_mut() {
        read.started = Instant::now();
    }
    let (batch, more, retry) = worker.next(&snapshot, &stop, Some(&scanner), || unreachable!());
    assert!(batch.is_empty() && !more && retry.is_some());

    for read in worker.figure_reads.values_mut() {
        read.started -= OPENCODE_REREAD_INTERVAL;
    }
    while step(&mut worker, &catalog, &scanner) {}
    let current = catalog.snapshot().unwrap();
    for session in current.sessions.iter() {
        let key = current.total_key(session.source_locator()).unwrap();
        assert_eq!(
            current
                .exact_figures(key)
                .unwrap()
                .calls
                .as_ref()
                .unwrap()
                .count,
            4
        );
    }

    let home = activate(scan(&scanner), true);
    let snapshot = home.snapshot().unwrap();
    let batch = worker.daily_batch(&snapshot, Some(&scanner), &stop, Deadline::now(), local());
    assert!(!batch.unwrap().is_empty(), "Home has no figures yet");
    assert!(worker.daily.quiet.is_empty());
}

#[test]
fn home_rejects_outdated_batches_and_publishes_after_the_last_write() {
    let mut f = Fixture::new(0);
    let path = f.db.with_file_name("source.db");
    let writer = modern(&path, 2);
    f.sources.databases.push(path);
    let scanner = f.scanner();
    let catalog = activate(scan(&scanner), true);
    let mut worker = f.worker();
    let stop = watch::channel(false).1;
    for seq in 100..104 {
        let snapshot = catalog.snapshot().unwrap();
        worker.next(&snapshot, &stop, Some(&scanner), || unreachable!());
        let (scan_id, result) = worker.daily.publication.take().unwrap();
        // A new listing arrives before this batch can be published. The session's
        // modification time does not change when the message is added.
        writer.execute_batch(&format!("INSERT INTO session_message SELECT 'new{seq}',session_id,type,{seq},101,101,data FROM session_message WHERE session_id='ses_0' AND seq=1")).unwrap();
        catalog.install(scan(&scanner), true).unwrap();
        catalog.publish_statistics(scan_id, result);
        assert!(catalog.snapshot().unwrap().statistics.is_none());
        // The list can still read the new revision before Home plans it.
        step(&mut worker, &catalog, &scanner);
        if seq == 100 {
            assert!(catalog.snapshot().unwrap().has_exact_figures());
        }
    }
    let published = finish(&mut worker, &catalog, &scanner);
    let prompts: u64 = published
        .rows()
        .map(|(_, row)| {
            row.unwrap()
                .unwrap()
                .prompts
                .as_ref()
                .unwrap()
                .values()
                .sum::<u64>()
        })
        .sum();
    assert_eq!(prompts, 6);
}

#[test]
fn a_database_session_being_written_is_read_without_waiting_for_quiet() {
    let mut f = Fixture::new(0);
    let path = f.db.with_file_name("source.db");
    let writer = modern(&path, 2);
    f.sources.databases.push(path);
    let scanner = f.scanner();
    let catalog = activate(scan(&scanner), true);
    let mut worker = f.worker();
    finish(&mut worker, &catalog, &scanner);
    let now = chrono::Utc::now().timestamp_millis();
    writer
        .execute_batch(&format!("BEGIN; INSERT INTO session_message VALUES('live','ses_0','user',100,{now},{now},'{{\"text\":\"again\",\"time\":{{\"created\":{now}}}}}'); UPDATE session_v2 SET time_updated={now} WHERE id='ses_0'; COMMIT"))
        .unwrap();
    catalog.install(scan(&scanner), true).unwrap();
    let published = finish(&mut worker, &catalog, &scanner);
    let snapshot = catalog.snapshot().unwrap();
    let prompts: Vec<_> = published
        .rows()
        .map(|(index, row)| {
            let daily = row.unwrap().unwrap();
            let count: u64 = daily.prompts.as_ref().unwrap().values().sum();
            (
                snapshot.sessions[index].opencode_listing().unwrap().1,
                count,
            )
        })
        .collect();
    assert!(prompts.contains(&("ses_0", 2)) && prompts.contains(&("ses_1", 1)));
}

#[test]
fn commits_between_batches_do_not_keep_the_last_database_sessions_unread() {
    const SESSIONS: usize = 2 * MAX_BATCH + 40;
    let mut f = Fixture::new(0);
    let path = f.db.with_file_name("source.db");
    let writer = modern(&path, SESSIONS);
    f.sources.databases.push(path);
    let scanner = f.scanner();
    let catalog = activate(scan(&scanner), true);
    let mut worker = f.worker();
    let stop = watch::channel(false).1;
    let calendar = local().unwrap();
    let start = chrono::Utc::now().timestamp_millis();
    // A session read by the first batch, which every commit then changes.
    let mut written = None;
    for commit in 0..SESSIONS {
        let snapshot = catalog.snapshot().unwrap();
        worker.daily_batch(
            &snapshot,
            Some(&scanner),
            &stop,
            Deadline::now(),
            Some(calendar.clone()),
        );
        let (scan_id, result) = worker.daily.publication.take().unwrap();
        // One batch is lost, as when a new listing arrives before it is published.
        let lost = commit == 1;
        if !lost {
            catalog.publish_statistics(scan_id, result);
        }

        let snapshot = catalog.snapshot().unwrap();
        let published = snapshot.statistics.as_ref().unwrap();
        let native = |index: usize| snapshot.sessions[index].opencode_listing().unwrap().1;
        let mut unread = 0;
        for (index, row) in published.rows() {
            let daily = match row {
                Some(Ok(daily)) => Some(daily),
                _ => published.earlier(index),
            };
            let Some(daily) = daily else {
                unread += 1;
                continue;
            };
            let id = written.get_or_insert_with(|| native(index).to_string());
            if native(index) == id && !lost {
                // Its latest prompt is read by the next batch, although others are unread.
                let prompts: u64 = daily.prompts.as_ref().unwrap().values().sum();
                assert_eq!(prompts, commit as u64 + 1, "commit {commit}");
            }
        }
        if unread == 0 {
            assert!(commit > 1, "the batches were not partial");
            return;
        }
        let id = written.as_ref().unwrap();
        let now = start + commit as i64 + 1;
        writer
            .execute_batch(&format!("BEGIN; INSERT INTO session_message VALUES('live{commit}','{id}','user',{},{now},{now},'{{\"text\":\"again\",\"time\":{{\"created\":{now}}}}}'); UPDATE session_v2 SET time_updated={now} WHERE id='{id}'; COMMIT", 100 + commit))
            .unwrap();
        catalog.install(scan(&scanner), true).unwrap();
    }
    panic!("some sessions were never read");
}
