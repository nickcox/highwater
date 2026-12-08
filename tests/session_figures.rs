use rusqlite::Connection;
use serde_json::Value;
use std::{
    fmt::Debug,
    fs::{self, FileTimes, OpenOptions},
    io::{BufRead, BufReader, Read, Write},
    net::TcpStream,
    path::Path,
    process::{Child, Command, Stdio},
    thread,
    time::{Duration, Instant, SystemTime},
};

const NO_SESSION_FIGURES: &str = "HIGHWATER_NO_SESSION_FIGURES";
const NO_SESSION_CACHE: &str = "HIGHWATER_NO_SESSION_CACHE";
const SESSION_CACHE: &str = "HIGHWATER_SESSION_CACHE";
const PI_FIXTURE: &[u8] = include_bytes!("../fixtures/pi/copilot-economics.jsonl");
const CACHED_CALLS: u64 = 4321;

struct Server {
    child: Child,
    address: String,
}

impl Server {
    fn start(root: &Path, home: &Path, flags: &[&str], settings: &[(&str, &str)]) -> Self {
        let mut command = Command::new(env!("CARGO_BIN_EXE_highwater"));
        command
            .args(["serve", "--port", "0", "--session-root"])
            .arg(root)
            .args(flags)
            .env("HOME", home)
            .env("XDG_CACHE_HOME", home.join("xdg"))
            .env("LOCALAPPDATA", home.join("local"))
            .env_remove(NO_SESSION_FIGURES)
            .env_remove(NO_SESSION_CACHE)
            .env_remove(SESSION_CACHE)
            .envs(settings.iter().copied())
            .stdout(Stdio::piped());
        let child = command.spawn().expect("start Highwater");
        let mut server = Self {
            child,
            address: String::new(),
        };
        let stdout = BufReader::new(server.child.stdout.take().expect("server stdout"));
        server.address = stdout
            .lines()
            .find_map(|line| {
                line.expect("startup output")
                    .strip_prefix("Listening on http://")
                    .map(str::to_owned)
            })
            .expect("listening address");
        server
    }

    fn sessions(&self) -> Vec<Value> {
        let mut stream = TcpStream::connect(&self.address).expect("connect to Highwater");
        stream
            .set_read_timeout(Some(Duration::from_secs(5)))
            .expect("read timeout");
        write!(
            stream,
            "GET /api/sessions HTTP/1.1\r\nHost: {}\r\nConnection: close\r\n\r\n",
            self.address
        )
        .expect("catalogue request");
        let mut response = String::new();
        stream
            .read_to_string(&mut response)
            .expect("catalogue response");
        let (headers, body) = response.split_once("\r\n\r\n").expect("HTTP response");
        assert!(headers.starts_with("HTTP/1.1 200 "), "{headers}");
        let catalogue: Value = serde_json::from_str(body).expect("catalogue JSON");
        catalogue["sessions"].as_array().expect("sessions").clone()
    }

    fn session(&self) -> Value {
        let mut sessions = self.sessions();
        assert_eq!(sessions.len(), 1);
        sessions.pop().unwrap()
    }
}

impl Drop for Server {
    fn drop(&mut self) {
        let _ = self.child.kill();
        let _ = self.child.wait();
    }
}

#[test]
fn no_session_figures_keeps_catalogue_fields_absent() {
    let enabled_fixture = Fixture::new();
    for setting in [None, Some(""), Some("OFF")] {
        let settings: Vec<_> = setting
            .map(|value| (NO_SESSION_FIGURES, value))
            .into_iter()
            .collect();
        let enabled = enabled_fixture.start(&[], &settings);
        wait_for(|| {
            let session = enabled.session();
            session["total"].is_object() && session["calls"].is_object()
        });
    }

    let fixture = Fixture::new();
    let unused = fixture.directory.path().join("unused");
    let cache = unused.join("figures.db");
    let path = cache.to_str().unwrap();
    let disabled = [
        fixture.start(
            &["--no-session-figures"],
            &[(NO_SESSION_FIGURES, "0"), (SESSION_CACHE, path)],
        ),
        fixture.start(&[], &[(NO_SESSION_FIGURES, "1"), (SESSION_CACHE, path)]),
        fixture.start(&[], &[(NO_SESSION_FIGURES, "true"), (SESSION_CACHE, path)]),
        fixture.start(&["--no-session-figures"], &[]),
    ];
    let deadline = Instant::now() + Duration::from_secs(1);
    loop {
        for server in &disabled {
            let session = server.session();
            assert!(session.get("total").is_none());
            assert!(session.get("calls").is_none());
        }
        if Instant::now() >= deadline {
            break;
        }
        thread::sleep(Duration::from_millis(20));
    }
    assert!(!unused.exists());
    assert!(!fixture.default_cache_dir().exists());
}

struct Fixture {
    directory: tempfile::TempDir,
    root: std::path::PathBuf,
    home: std::path::PathBuf,
    log: std::path::PathBuf,
    cache: std::path::PathBuf,
}

impl Fixture {
    fn new() -> Self {
        let directory = tempfile::tempdir().unwrap();
        let root = directory.path().join("source");
        let home = directory.path().join("home");
        fs::create_dir(&root).unwrap();
        fs::create_dir(&home).unwrap();
        let log = root.join("session.jsonl");
        fs::write(&log, PI_FIXTURE).unwrap();
        let cache = directory.path().join("cache").join("figures.db");
        Self {
            directory,
            root,
            home,
            log,
            cache,
        }
    }

    fn start(&self, flags: &[&str], settings: &[(&str, &str)]) -> Server {
        Server::start(&self.root, &self.home, flags, settings)
    }

    fn default_cache_dir(&self) -> std::path::PathBuf {
        if cfg!(target_os = "macos") {
            self.home.join("Library/Caches/highwater")
        } else if cfg!(windows) {
            self.home.join("local/highwater")
        } else {
            self.home.join("xdg/highwater")
        }
    }

    fn default_database(&self) -> std::path::PathBuf {
        fs::read_dir(self.default_cache_dir())
            .unwrap()
            .flatten()
            .map(|entry| entry.path())
            .find(|path| path.extension().is_some_and(|ext| ext == "db"))
            .unwrap()
    }

    fn cached_server(&self) -> Server {
        self.start(&["--session-cache", self.cache.to_str().unwrap()], &[])
    }

    fn seed(&self) -> u64 {
        let server = self.cached_server();
        let count = wait_for_value(
            "initial computation of the calls count",
            || server.session()["calls"]["count"].as_u64(),
            Option::is_some,
        );
        assert!(server.session()["total"].is_object());
        count.unwrap()
    }

    fn mark_cache_hit(&self) {
        // A deliberately different count proves the API used SQLite's figures.
        let db = Connection::open(&self.cache).unwrap();
        assert_eq!(
            db.execute(
                "UPDATE sessions SET figures = json_set(figures, '$.calls.count', ?1)",
                [CACHED_CALLS as i64],
            )
            .unwrap(),
            1
        );
    }
}

#[track_caller]
fn wait_for(ready: impl FnMut() -> bool) {
    wait_for_value("condition to become true", ready, |ready| *ready);
}

#[track_caller]
fn wait_for_value<T: Debug>(
    condition: &str,
    mut observe: impl FnMut() -> T,
    ready: impl Fn(&T) -> bool,
) -> T {
    let deadline = Instant::now() + Duration::from_secs(12);
    loop {
        let last = observe();
        if ready(&last) {
            return last;
        }
        if Instant::now() >= deadline {
            panic!("timed out waiting for {condition}; last observed {last:?}");
        }
        thread::sleep(Duration::from_millis(20));
    }
}

fn cached_rows(db: &Path) -> i64 {
    Connection::open(db)
        .unwrap()
        .query_row("SELECT count(*) FROM sessions", [], |row| row.get(0))
        .unwrap()
}

fn wait_for_calls(server: &Server, count: u64) {
    wait_for(|| server.session()["calls"]["count"] == count);
}

#[test]
fn restart_reuses_figures_and_invalidates_on_size_mtime_and_version() {
    let fixture = Fixture::new();
    let wait_for_count = |stage: &str, expected: u64| {
        let server = fixture.cached_server();
        wait_for_value(
            &format!("{stage} (calls count {expected})"),
            || server.session()["calls"]["count"].as_u64(),
            |count| *count == Some(expected),
        );
    };
    let computed = fixture.seed();
    fixture.mark_cache_hit();
    wait_for_count("reuse of stored figures", CACHED_CALLS);

    // Add JSON whitespace before the first record, regardless of line endings.
    // Restore the old modification time so only the size changes.
    let old_metadata = fs::metadata(&fixture.log).unwrap();
    let old_time = old_metadata.modified().unwrap();
    fs::write(&fixture.log, [b" ".as_slice(), PI_FIXTURE].concat()).unwrap();
    OpenOptions::new()
        .write(true)
        .open(&fixture.log)
        .unwrap()
        .set_times(FileTimes::new().set_modified(old_time))
        .unwrap();
    let metadata = fs::metadata(&fixture.log).unwrap();
    assert_eq!(metadata.len(), old_metadata.len() + 1);
    assert_eq!(metadata.modified().unwrap(), old_time);
    wait_for_count("invalidation after size change", computed);

    fixture.mark_cache_hit();
    OpenOptions::new()
        .write(true)
        .open(&fixture.log)
        .unwrap()
        .set_times(FileTimes::new().set_modified(SystemTime::now() - Duration::from_secs(60)))
        .unwrap();
    wait_for_count("invalidation after mtime change", computed);

    fixture.mark_cache_hit();
    let db = Connection::open(&fixture.cache).unwrap();
    db.execute(
        "UPDATE sessions SET figures_version = ?1",
        ["other-version"],
    )
    .unwrap();
    drop(db);
    wait_for_count("invalidation after figures version change", computed);

    fs::remove_file(&fixture.log).unwrap();
    let server = fixture.cached_server();
    assert!(server.sessions().is_empty());
    wait_for_value(
        "pruning the deleted session (zero cache rows)",
        || cached_rows(&fixture.cache),
        |rows| *rows == 0,
    );
}

#[test]
fn sidecar_change_invalidates_figures_without_changing_the_session_file() {
    let fixture = Fixture::new();
    fs::remove_file(&fixture.log).unwrap();
    let copilot = fixture.directory.path().join("copilot");
    let session = copilot.join("session-state/1c000000-0000-4000-8000-000000000002");
    fs::create_dir_all(&session).unwrap();
    fs::write(
        session.join("events.jsonl"),
        include_bytes!(
        "../fixtures/copilot/home/session-state/1c000000-0000-4000-8000-000000000002/events.jsonl"
    ),
    )
    .unwrap();
    let sidecar = session.join("workspace.yaml");
    fs::write(&sidecar, "name: first\n").unwrap();
    let start = || {
        fixture.start(
            &["--copilot-home", copilot.to_str().unwrap()],
            &[(SESSION_CACHE, fixture.cache.to_str().unwrap())],
        )
    };
    let server = start();
    wait_for(|| server.session()["calls"].is_object());
    let computed = server.session()["calls"]["count"].as_u64().unwrap();
    drop(server);
    fixture.mark_cache_hit();
    let warm = start();
    wait_for_calls(&warm, CACHED_CALLS);
    fs::write(&sidecar, "name: another name\n").unwrap();
    drop(warm);
    wait_for_calls(&start(), computed);
}

#[test]
fn recreates_damaged_and_incompatible_files_and_tolerates_an_unusable_path() {
    let fixture = Fixture::new();
    let computed = fixture.seed();
    let server = fixture.start(&[], &[]);
    wait_for_calls(&server, computed);
    drop(server);
    let default_db = fixture.default_database();
    let db = Connection::open(&default_db).unwrap();
    db.execute_batch("PRAGMA wal_checkpoint(TRUNCATE)").unwrap();
    drop(db);
    fs::write(&default_db, b"invalid SQLite file").unwrap();
    wait_for_calls(&fixture.start(&[], &[]), computed);
    assert_eq!(cached_rows(&default_db), 1);
    assert_eq!(cached_rows(&fixture.cache), 1);
    fixture.mark_cache_hit();
    let db = Connection::open(&fixture.cache).unwrap();
    db.pragma_update(None, "user_version", 999).unwrap();
    drop(db);
    wait_for_calls(&fixture.cached_server(), computed);
    let db = Connection::open(&fixture.cache).unwrap();
    let version: u32 = db
        .pragma_query_value(None, "user_version", |row| row.get(0))
        .unwrap();
    assert_eq!(version, 1);
    drop(db);

    let unusable = fixture.cache.join("cannot-create.db");
    let server = fixture.start(&["--session-cache", unusable.to_str().unwrap()], &[]);
    wait_for_calls(&server, computed);
    assert!(!unusable.exists());
    let source = fixture.start(&["--session-cache", fixture.log.to_str().unwrap()], &[]);
    wait_for_calls(&source, computed);
    assert_eq!(fs::read(&fixture.log).unwrap(), PI_FIXTURE);
}

#[test]
fn reader_uses_stored_figures_and_takes_over_after_writer_exits() {
    let mut fixture = Fixture::new();
    let server = fixture.start(&[], &[]);
    wait_for(|| server.session()["calls"].is_object());
    let computed = server.session()["calls"]["count"].as_u64().unwrap();
    drop(server);
    fixture.cache = fixture.default_database();
    fixture.mark_cache_hit();
    let writer = fixture.start(&[], &[]);
    wait_for_calls(&writer, CACHED_CALLS);
    let extra = fixture.directory.path().join("extra");
    fs::create_dir(&extra).unwrap();
    let other = std::str::from_utf8(PI_FIXTURE)
        .unwrap()
        .replacen("copilot-economics", "extra", 1);
    fs::write(extra.join("extra.jsonl"), other).unwrap();
    let reader = fixture.start(
        &["--session-root", extra.to_str().unwrap()],
        &[(SESSION_CACHE, fixture.cache.to_str().unwrap())],
    );
    wait_for(|| {
        let sessions = reader.sessions();
        sessions
            .iter()
            .any(|session| session["calls"]["count"] == CACHED_CALLS)
            && sessions
                .iter()
                .any(|session| session["calls"]["count"] == computed)
    });
    assert_eq!(cached_rows(&fixture.cache), 1);
    drop(writer);
    wait_for(|| cached_rows(&fixture.cache) == 2);
}

#[test]
fn disabling_cache_keeps_figures_and_creates_no_files() {
    let fixture = Fixture::new();
    let path = fixture.cache.to_str().unwrap();
    let default_disabled = fixture.start(&["--no-session-cache"], &[]);
    wait_for(|| default_disabled.session()["calls"].is_object());
    assert!(!fixture.default_cache_dir().exists());
    for (flags, settings) in [
        (
            vec!["--no-session-cache", "--session-cache", path],
            vec![(NO_SESSION_CACHE, "0")],
        ),
        (
            vec![],
            vec![(NO_SESSION_CACHE, "true"), (SESSION_CACHE, path)],
        ),
    ] {
        let server = fixture.start(&flags, &settings);
        wait_for(|| server.session()["calls"].is_object());
        assert!(!fixture.cache.parent().unwrap().exists());
    }
    let server = fixture.start(&[], &[(NO_SESSION_CACHE, "OFF"), (SESSION_CACHE, path)]);
    wait_for(|| server.session()["calls"].is_object());
    assert_eq!(cached_rows(&fixture.cache), 1);
}

#[test]
fn default_cache_is_shared_by_canonical_sources_and_separated_by_configuration() {
    let fixture = Fixture::new();
    let default_dir = fixture.default_cache_dir();
    for (root, expected) in [
        (fixture.root.clone(), 1),
        (fixture.root.join("."), 1),
        (fixture.directory.path().join("another"), 2),
    ] {
        fs::create_dir_all(&root).unwrap();
        fs::write(root.join("session.jsonl"), PI_FIXTURE).unwrap();
        let server = Server::start(&root, &fixture.home, &[], &[]);
        wait_for(|| server.session()["calls"].is_object());
        assert_eq!(
            fs::read_dir(&default_dir)
                .unwrap()
                .flatten()
                .filter(|entry| entry.path().extension().is_some_and(|ext| ext == "db"))
                .count(),
            expected,
        );
    }
}

#[test]
fn caches_unavailable_figures_and_leaves_opencode_figures_out_of_sqlite() {
    let fixture = Fixture::new();
    // Pi's catalogue can find the assistant message before a malformed record.
    let mut broken = PI_FIXTURE.to_vec();
    broken.extend_from_slice(b"{broken}\n");
    fs::write(&fixture.log, broken).unwrap();
    let server = fixture.cached_server();
    wait_for(|| server.session().get("calls").is_some_and(Value::is_null));
    assert_eq!(cached_rows(&fixture.cache), 1);
    drop(server);

    fs::remove_file(&fixture.log).unwrap();
    let source = fixture.directory.path().join("opencode.db");
    let db = Connection::open(&source).unwrap();
    db.execute_batch(include_str!("../fixtures/opencode/legacy-schema.sql"))
        .unwrap();
    db.execute_batch(include_str!("../fixtures/opencode/simple.sql"))
        .unwrap();
    drop(db);
    let server = fixture.start(
        &["--opencode-db", source.to_str().unwrap()],
        &[(SESSION_CACHE, fixture.cache.to_str().unwrap())],
    );
    wait_for(|| server.session()["calls"].is_object());
    assert_eq!(cached_rows(&fixture.cache), 0);
}

#[test]
fn explicit_path_leaves_foreign_sqlite_and_plain_files_untouched() {
    let fixture = Fixture::new();
    fs::create_dir(fixture.cache.parent().unwrap()).unwrap();
    fs::write(&fixture.cache, b"some other application data").unwrap();
    let server = fixture.cached_server();
    wait_for(|| server.session()["calls"].is_object());
    assert_eq!(
        fs::read(&fixture.cache).unwrap(),
        b"some other application data"
    );
    drop(server);

    fs::remove_file(&fixture.cache).unwrap();
    let db = Connection::open(&fixture.cache).unwrap();
    db.execute_batch("CREATE TABLE notes (note TEXT); INSERT INTO notes VALUES ('keep me');")
        .unwrap();
    drop(db);
    let before = fs::read(&fixture.cache).unwrap();
    let server = fixture.cached_server();
    wait_for(|| server.session()["calls"].is_object());
    assert_eq!(fs::read(&fixture.cache).unwrap(), before);
}

#[test]
fn cache_path_cannot_be_an_opencode_db_or_its_wal() {
    let fixture = Fixture::new();
    fs::remove_file(&fixture.log).unwrap();
    let source = fixture.directory.path().join("opencode.db");
    let wal = source.with_extension("db-wal");
    let db = Connection::open(&source).unwrap();
    db.execute_batch("PRAGMA journal_mode=WAL; PRAGMA wal_autocheckpoint=0;")
        .unwrap();
    db.execute_batch(include_str!("../fixtures/opencode/legacy-schema.sql"))
        .unwrap();
    db.execute_batch(include_str!("../fixtures/opencode/simple.sql"))
        .unwrap();
    let before_db = fs::read(&source).unwrap();
    let before_wal = fs::read(&wal).unwrap();
    for path in [&source, &wal] {
        let server = fixture.start(
            &[
                "--opencode-db",
                source.to_str().unwrap(),
                "--session-cache",
                path.to_str().unwrap(),
            ],
            &[],
        );
        wait_for(|| server.session()["calls"].is_object());
        assert_eq!(fs::read(&source).unwrap(), before_db);
        assert_eq!(fs::read(&wal).unwrap(), before_wal);
    }
}

#[test]
fn trace_database_change_invalidates_figures_on_restart_only() {
    let fixture = Fixture::new();
    fs::remove_file(&fixture.log).unwrap();
    let user = fixture.directory.path().join("vscode/User");
    let chats = user.join("workspaceStorage/0a1b2c3d/chatSessions");
    fs::create_dir_all(&chats).unwrap();
    fs::write(
        chats.join("11111111-agent.jsonl"),
        include_bytes!("../fixtures/vscode-copilot/User/workspaceStorage/0a1b2c3d/chatSessions/11111111-agent.jsonl"),
    ).unwrap();
    let traces = user.join("globalStorage/github.copilot-chat/agent-traces.db");
    fs::create_dir_all(traces.parent().unwrap()).unwrap();
    let db = Connection::open(&traces).unwrap();
    db.execute_batch(include_str!("../fixtures/vscode-copilot/traces.sql"))
        .unwrap();
    drop(db);
    // An empty OpenCode source makes the server poll the catalogue even on
    // filesystems where the watcher can miss the first event.
    let poll_source = fixture.directory.path().join("empty-opencode.db");
    Connection::open(&poll_source)
        .unwrap()
        .execute_batch(include_str!("../fixtures/opencode/legacy-schema.sql"))
        .unwrap();
    let start = || {
        fixture.start(
            &[
                "--vscode-user-dir",
                user.to_str().unwrap(),
                "--opencode-db",
                poll_source.to_str().unwrap(),
            ],
            &[(SESSION_CACHE, fixture.cache.to_str().unwrap())],
        )
    };
    let server = start();
    wait_for(|| server.session()["calls"].is_object());
    let entry = server.session();
    let computed = entry["calls"]["count"].as_u64().unwrap();
    let reference = &entry["id"];
    drop(server);
    fixture.mark_cache_hit();
    let warm = start();
    wait_for_calls(&warm, CACHED_CALLS);
    let db = Connection::open(&traces).unwrap();
    db.execute_batch("CREATE TABLE extra_trace_data (value TEXT)")
        .unwrap();
    drop(db);
    // Trigger a catalogue change unrelated to the VS Code session, then wait
    // beyond the reader lock retry interval as well.
    fs::write(&fixture.log, PI_FIXTURE).unwrap();
    wait_for(|| {
        warm.sessions()
            .iter()
            .any(|row| row["id"] != *reference && row["calls"].is_object())
    });
    let deadline = Instant::now() + Duration::from_millis(3300);
    while Instant::now() < deadline {
        assert!(warm
            .sessions()
            .iter()
            .any(|row| row["id"] == *reference && row["calls"]["count"] == CACHED_CALLS));
        thread::sleep(Duration::from_millis(50));
    }
    drop(warm);
    let restarted = start();
    wait_for(|| {
        restarted
            .sessions()
            .iter()
            .any(|row| row["id"] == *reference && row["calls"]["count"] == computed)
    });
}

#[test]
fn unreadable_figures_row_does_not_invalidate_other_rows() {
    let fixture = Fixture::new();
    let computed = fixture.seed();
    let other = std::str::from_utf8(PI_FIXTURE)
        .unwrap()
        .replacen("copilot-economics", "other", 1);
    fs::write(fixture.root.join("other.jsonl"), other).unwrap();
    let server = fixture.cached_server();
    wait_for(|| {
        server
            .sessions()
            .iter()
            .filter(|row| row["calls"].is_object())
            .count()
            == 2
    });
    drop(server);
    let db = Connection::open(&fixture.cache).unwrap();
    db.execute(
        "UPDATE sessions SET figures = json_set(figures, '$.calls.count', ?1)",
        [CACHED_CALLS as i64],
    )
    .unwrap();
    db.execute("UPDATE sessions SET figures = 'invalid JSON' WHERE reference = (SELECT min(reference) FROM sessions)", []).unwrap();
    drop(db);
    let restarted = fixture.cached_server();
    wait_for(|| {
        let sessions = restarted.sessions();
        sessions
            .iter()
            .any(|row| row["calls"]["count"] == CACHED_CALLS)
            && sessions.iter().any(|row| row["calls"]["count"] == computed)
    });
}
