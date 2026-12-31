use notify::{
    event::{CreateKind, MetadataKind, ModifyKind, RemoveKind},
    EventKind, RecommendedWatcher, RecursiveMode, Watcher,
};
use std::path::{Path, PathBuf};
use std::sync::{
    atomic::{AtomicBool, AtomicU64, Ordering},
    Arc,
};
use tokio::sync::{mpsc, Notify};

#[derive(Debug, Clone, Copy)]
pub(crate) enum WatchHint {
    Filesystem,
}

#[derive(Debug, Default)]
pub(crate) struct WatchSignals {
    pub received: AtomicU64,
    pub dropped: AtomicU64,
    pub overflow: AtomicBool,
    pub watcher_failed: AtomicBool,
    pub no_watchers: AtomicBool,
    /// Latest aggregate source-read health, separate from permanent watch loss.
    pub sources_degraded: AtomicBool,
    pub wake: Notify,
}

pub(crate) struct WatcherHandle {
    _watcher: RecommendedWatcher,
}

impl std::fmt::Debug for WatcherHandle {
    fn fmt(&self, formatter: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        formatter
            .debug_struct("WatcherHandle")
            .finish_non_exhaustive()
    }
}

pub(crate) fn start(
    root: &Path,
    sender: mpsc::Sender<WatchHint>,
    signals: Arc<WatchSignals>,
) -> notify::Result<WatcherHandle> {
    start_target(root, sender, signals, None)
}

pub(crate) fn start_database(
    database: &Path,
    sender: mpsc::Sender<WatchHint>,
    signals: Arc<WatchSignals>,
) -> notify::Result<WatcherHandle> {
    let root = database.parent().unwrap_or_else(|| Path::new("."));
    start_target(root, sender, signals, Some(database.to_path_buf()))
}

fn start_target(
    root: &Path,
    sender: mpsc::Sender<WatchHint>,
    signals: Arc<WatchSignals>,
    database: Option<PathBuf>,
) -> notify::Result<WatcherHandle> {
    let mode = if database.is_none() {
        RecursiveMode::Recursive
    } else {
        RecursiveMode::NonRecursive
    };
    let mut watcher =
        notify::recommended_watcher(event_handler(root.to_path_buf(), sender, signals, database))?;
    watcher.watch(root, mode)?;
    Ok(WatcherHandle { _watcher: watcher })
}

fn event_handler(
    root: PathBuf,
    sender: mpsc::Sender<WatchHint>,
    signals: Arc<WatchSignals>,
    database: Option<PathBuf>,
) -> impl FnMut(notify::Result<notify::Event>) {
    let mut disabled = false;
    move |result| {
        if disabled {
            return;
        }
        let event = match result {
            Ok(event) => event,
            Err(_) => {
                signals.watcher_failed.store(true, Ordering::Release);
                disabled = true;
                signals.wake.notify_one();
                return;
            }
        };
        // A rescan can cover paths outside this watch's usual event filter.
        let relevant = event.need_rescan()
            || match &database {
                Some(database) => relevant_database_event(&event, database),
                None => relevant_event(&event, &root),
            };
        if !relevant {
            return;
        }
        signals.received.fetch_add(1, Ordering::Relaxed);
        if sender.try_send(WatchHint::Filesystem).is_err() {
            signals.dropped.fetch_add(1, Ordering::Relaxed);
            signals.overflow.store(true, Ordering::Release);
            signals.wake.notify_one();
        }
    }
}

fn relevant_event(event: &notify::Event, root: &PathBuf) -> bool {
    if matches!(event.kind, EventKind::Access(_))
        || matches!(
            event.kind,
            EventKind::Modify(ModifyKind::Metadata(MetadataKind::AccessTime))
        )
    {
        return false;
    }
    if event.paths.is_empty() {
        return true;
    }
    let directory_or_rename = matches!(
        event.kind,
        EventKind::Create(CreateKind::Folder)
            | EventKind::Remove(RemoveKind::Folder)
            | EventKind::Modify(ModifyKind::Name(_))
    );
    event.paths.iter().any(|path| {
        path.starts_with(root)
            && (directory_or_rename
                || path
                    .extension()
                    .and_then(|extension| extension.to_str())
                    .is_none_or(|extension| extension == "jsonl")
                || path.as_os_str().as_encoded_bytes().ends_with(b".jsonl.zst"))
    })
}

fn relevant_database_event(event: &notify::Event, database: &Path) -> bool {
    if matches!(
        event.kind,
        EventKind::Access(_) | EventKind::Modify(ModifyKind::Metadata(MetadataKind::AccessTime))
    ) {
        return false;
    }
    if event.paths.is_empty() {
        return true;
    }
    let mut wal = database.as_os_str().to_os_string();
    wal.push("-wal");
    let mut shm = database.as_os_str().to_os_string();
    shm.push("-shm");
    let shm_lifecycle = matches!(
        event.kind,
        EventKind::Create(_) | EventKind::Remove(_) | EventKind::Modify(ModifyKind::Name(_))
    );
    event.paths.iter().any(|path| {
        path == database
            || path.as_os_str() == wal
            || (shm_lifecycle && path.as_os_str() == shm)
            || Some(path.as_path()) == database.parent()
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use notify::event::AccessKind;
    use std::{
        fs::{self, OpenOptions},
        io::Write,
        sync::mpsc::{channel, Receiver},
        time::{Duration, Instant},
    };

    fn wait_for_path(
        events: &Receiver<notify::Result<notify::Event>>,
        path: &Path,
    ) -> notify::Event {
        const NORMAL_WAIT: Duration = Duration::from_secs(10);
        // macOS FSEvents can deliver matching events well after ten seconds.
        let timeout = if cfg!(target_os = "macos") {
            Duration::from_secs(45)
        } else {
            NORMAL_WAIT
        };
        let start = Instant::now();
        let deadline = start + timeout;
        let mut last_event = None;
        loop {
            let event = deadline
                .checked_duration_since(Instant::now())
                .ok_or(std::sync::mpsc::RecvTimeoutError::Timeout)
                .and_then(|remaining| events.recv_timeout(remaining))
                .unwrap_or_else(|err| {
                    panic!(
                        "no matching watcher event for {path:?} after {:?}: {err}; last event: {last_event:?}",
                        start.elapsed()
                    )
                })
                .expect("watcher callback failed");
            if event.paths.iter().any(|event_path| event_path == path)
                && !matches!(event.kind, EventKind::Access(_))
            {
                let elapsed = start.elapsed();
                if elapsed > NORMAL_WAIT {
                    // Write directly so passing tests also report late events.
                    let _ = writeln!(
                        std::io::stderr(),
                        "watcher event for {path:?} arrived after {elapsed:?}: {:?}",
                        event.kind
                    );
                }
                return event;
            }
            last_event = Some(event);
        }
    }

    // FSEvents can start delivering callbacks well after watch() returns. Use
    // fresh paths so a missed first write cannot leave the test waiting for it.
    // Keep probes outside the directory that the test renames.
    #[cfg(target_os = "macos")]
    fn wait_for_fsevents(root: &Path, events: &Receiver<notify::Result<notify::Event>>) {
        let start = Instant::now();
        let deadline = start + Duration::from_secs(45);
        let mut probes = Vec::new();
        while Instant::now() < deadline {
            let probe = root.join(format!("ready-{}.tmp", probes.len()));
            fs::write(&probe, b"ready").unwrap();
            probes.push(probe);
            let next = deadline.min(Instant::now() + Duration::from_secs(1));
            while let Some(remaining) = next.checked_duration_since(Instant::now()) {
                match events.recv_timeout(remaining) {
                    Ok(result) => {
                        let event = result.expect("watcher callback failed during setup");
                        if !matches!(event.kind, EventKind::Access(_))
                            && event.paths.iter().any(|path| probes.contains(path))
                        {
                            return;
                        }
                    }
                    Err(std::sync::mpsc::RecvTimeoutError::Timeout) => break,
                    Err(err) => panic!("watcher disconnected during setup: {err}"),
                }
            }
        }
        panic!(
            "no FSEvents probe callback for {root:?} after {:?}",
            start.elapsed()
        );
    }

    #[test]
    fn native_recursive_watch_reports_new_appended_and_renamed_sessions() {
        // A worktree-local directory lets the same test register a relative root
        // without changing the process's current directory.
        let directory = tempfile::tempdir_in(std::env::current_dir().unwrap()).unwrap();
        let absolute = directory.path().canonicalize().unwrap();
        let relative = Path::new(absolute.file_name().unwrap());
        for root in [absolute.as_path(), relative] {
            let root = root.join(if root.is_absolute() {
                "absolute"
            } else {
                "relative"
            });
            let nested = root.join("nested");
            fs::create_dir_all(&nested).unwrap();
            let (send, events) = channel();
            let mut watcher = notify::recommended_watcher(send).unwrap();
            watcher.watch(&root, RecursiveMode::Recursive).unwrap();
            #[cfg(target_os = "macos")]
            wait_for_fsevents(&root, &events);

            let session = nested.join("session.jsonl");
            fs::write(&session, "{}\n").unwrap();
            assert!(relevant_event(&wait_for_path(&events, &session), &root));

            let renamed = root.join("renamed");
            fs::rename(&nested, &renamed).unwrap();
            assert!(relevant_event(&wait_for_path(&events, &renamed), &root));

            // The inotify backend reports the rename before it finishes reattaching
            // descendant watches. The rename already schedules a full catalogue scan;
            // check that later writes get their own events once the backend is ready.
            #[cfg(target_os = "linux")]
            watcher.watched_paths().unwrap();

            let session = renamed.join("session.jsonl");
            OpenOptions::new()
                .append(true)
                .open(&session)
                .unwrap()
                .write_all(b"{}\n")
                .unwrap();
            assert!(relevant_event(&wait_for_path(&events, &session), &root));
        }
    }

    #[test]
    fn database_handler_sends_hints_for_database_and_wal_writes() {
        let root = PathBuf::from("data");
        let write = EventKind::Modify(ModifyKind::Data(notify::event::DataChange::Content));
        for name in ["opencode.db", "agent-traces.db"] {
            let database = root.join(name);
            let (send, mut hints) = mpsc::channel(1);
            let mut handle =
                event_handler(root.clone(), send, Arc::default(), Some(database.clone()));

            handle(Ok(notify::Event::new(write).add_path(root.join("other.db"))));
            assert!(matches!(
                hints.try_recv(),
                Err(mpsc::error::TryRecvError::Empty)
            ));

            for path in [database, root.join(format!("{name}-wal"))] {
                handle(Ok(notify::Event::new(write).add_path(path.clone())));
                assert!(
                    matches!(hints.try_recv(), Ok(WatchHint::Filesystem)),
                    "{path:?}"
                );
            }
        }
    }

    // macOS FSEvents can miss SQLite writes or report setup events instead.
    // The handler test above checks both writes without relying on native delivery.
    #[cfg(not(target_os = "macos"))]
    #[test]
    fn native_database_watch_reports_sqlite_database_and_wal_writes() {
        for name in ["opencode.db", "agent-traces.db"] {
            let directory = tempfile::tempdir().unwrap();
            let root = directory.path().canonicalize().unwrap();
            let database = root.join(name);
            let wal = root.join(format!("{name}-wal"));
            let connection = rusqlite::Connection::open(&database).unwrap();
            connection
                .execute_batch("CREATE TABLE session (id INTEGER);")
                .unwrap();
            drop(connection);
            let (send, events) = channel();
            let mut watcher = notify::recommended_watcher(send).unwrap();
            watcher.watch(&root, RecursiveMode::NonRecursive).unwrap();

            rusqlite::Connection::open(&database)
                .unwrap()
                .execute_batch("INSERT INTO session VALUES (1);")
                .unwrap();
            assert!(relevant_database_event(
                &wait_for_path(&events, &database),
                &database
            ));

            drop(watcher);
            let connection = rusqlite::Connection::open(&database).unwrap();
            connection
                .execute_batch("PRAGMA journal_mode=WAL; INSERT INTO session VALUES (2);")
                .unwrap();
            let wal_len = fs::metadata(&wal).unwrap().len();
            let (send, events) = channel();
            let mut watcher = notify::recommended_watcher(send).unwrap();
            watcher.watch(&root, RecursiveMode::NonRecursive).unwrap();
            rusqlite::Connection::open(&database)
                .unwrap()
                .execute_batch("INSERT INTO session VALUES (3);")
                .unwrap();
            assert!(fs::metadata(&wal).unwrap().len() > wal_len);
            assert!(relevant_database_event(
                &wait_for_path(&events, &wal),
                &database
            ));
        }
    }

    #[test]
    fn native_watch_returns_error_for_missing_root() {
        let directory = tempfile::tempdir().unwrap();
        let (sender, _) = mpsc::channel(1);
        assert!(start(&directory.path().join("missing"), sender, Arc::default()).is_err());
    }

    #[tokio::test]
    async fn rescan_bypasses_filters_and_callback_error_degrades_the_watch() {
        let root = PathBuf::from("sessions");
        for database in [None, Some(root.join("opencode.db"))] {
            let signals = Arc::new(WatchSignals::default());
            let (send, mut hints) = mpsc::channel(1);
            let mut handle = event_handler(root.clone(), send, Arc::clone(&signals), database);
            let event = notify::Event::new(EventKind::Other).add_path(PathBuf::from("outside"));
            handle(Ok(event.clone()));
            assert!(hints.try_recv().is_err());
            let rescan = event.set_flag(notify::event::Flag::Rescan);
            handle(Ok(rescan.clone()));
            assert!(matches!(hints.try_recv(), Ok(WatchHint::Filesystem)));

            handle(Err(notify::Error::generic("controlled callback failure")));
            assert!(signals.watcher_failed.load(Ordering::Acquire));
            tokio::time::timeout(Duration::from_secs(1), signals.wake.notified())
                .await
                .expect("watcher failure did not wake the scan worker");
            handle(Ok(rescan));
            assert!(hints.try_recv().is_err());
        }
    }

    #[test]
    fn ignores_access_events_and_unrelated_files() {
        let root = PathBuf::from("/tmp/sessions");
        assert!(!relevant_event(
            &notify::Event {
                kind: EventKind::Access(AccessKind::Any),
                paths: vec![root.join("session.jsonl")],
                attrs: Default::default(),
            },
            &root,
        ));
        assert!(!relevant_event(
            &notify::Event {
                kind: EventKind::Modify(notify::event::ModifyKind::Any),
                paths: vec![root.join("session.tmp")],
                attrs: Default::default(),
            },
            &root,
        ));
    }

    #[test]
    fn database_hints_include_wal_and_replacement_but_ignore_read_activity() {
        let database = PathBuf::from("/tmp/opencode.db");
        for (path, kind, expected) in [
            (
                "/tmp/opencode.db-wal",
                EventKind::Modify(ModifyKind::Data(notify::event::DataChange::Any)),
                true,
            ),
            (
                "/tmp/opencode.db",
                EventKind::Modify(ModifyKind::Name(notify::event::RenameMode::To)),
                true,
            ),
            (
                "/tmp/opencode.db-shm",
                EventKind::Create(CreateKind::File),
                true,
            ),
            (
                "/tmp/opencode.db-shm",
                EventKind::Modify(ModifyKind::Data(notify::event::DataChange::Any)),
                false,
            ),
            (
                "/tmp/another.db-wal",
                EventKind::Modify(ModifyKind::Any),
                false,
            ),
            (
                "/tmp/opencode.db-wal",
                EventKind::Access(AccessKind::Any),
                false,
            ),
        ] {
            let event = notify::Event {
                kind,
                paths: vec![PathBuf::from(path)],
                attrs: Default::default(),
            };
            assert_eq!(
                relevant_database_event(&event, &database),
                expected,
                "{path}"
            );
        }
    }

    #[test]
    fn accepts_directory_and_jsonl_events() {
        let root = PathBuf::from("/tmp/sessions");
        for (path, kind) in [
            (
                root.join("nested"),
                EventKind::Create(notify::event::CreateKind::Any),
            ),
            (
                root.join("nested.dir"),
                EventKind::Create(notify::event::CreateKind::Folder),
            ),
            (
                root.join("nested/session.jsonl"),
                EventKind::Create(notify::event::CreateKind::Any),
            ),
            (
                root.join("nested/session.jsonl.zst"),
                EventKind::Create(notify::event::CreateKind::Any),
            ),
            (
                root.join("renamed.tmp"),
                EventKind::Modify(notify::event::ModifyKind::Name(
                    notify::event::RenameMode::To,
                )),
            ),
        ] {
            assert!(relevant_event(
                &notify::Event {
                    kind,
                    paths: vec![path],
                    attrs: Default::default(),
                },
                &root,
            ));
        }
    }
}
