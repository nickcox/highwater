mod common;

use rusqlite::Connection;
use serde_json::Value;
use std::{
    fmt::Debug,
    fs::{self, FileTimes, OpenOptions},
    io::{Read, Write},
    net::TcpStream,
    path::Path,
    process::{Child, Command, Stdio},
    thread,
    time::{Duration, Instant, SystemTime},
};

const NO_SESSION_FIGURES: &str = "HIGHWATER_NO_SESSION_FIGURES";
const NO_PROMPT_SEARCH: &str = "HIGHWATER_NO_PROMPT_SEARCH";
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
        Self::launch(root, home, &["serve"], flags, settings, Stdio::inherit())
    }

    fn launch(
        root: &Path,
        home: &Path,
        command_args: &[&str],
        flags: &[&str],
        settings: &[(&str, &str)],
        stderr: Stdio,
    ) -> Self {
        let mut command = Command::new(env!("CARGO_BIN_EXE_highwater"));
        command
            .args(command_args)
            .env_remove("HIGHWATER_LATEST")
            .args(["--port", "0", "--no-default-sources", "--pi-root"])
            .arg(root)
            .args(flags)
            .env("HOME", home)
            .env("XDG_CONFIG_HOME", home)
            .env("APPDATA", home)
            .env_remove("HIGHWATER_PROJECTS_FILE")
            .env("XDG_CACHE_HOME", home.join("xdg"))
            .env("LOCALAPPDATA", home.join("local"))
            .env_remove(NO_SESSION_FIGURES)
            .env_remove(NO_SESSION_CACHE)
            .env_remove(NO_PROMPT_SEARCH)
            .env_remove(SESSION_CACHE)
            .envs(settings.iter().copied())
            .stderr(stderr)
            .stdout(Stdio::piped());
        let child = command.spawn().expect("start Highwater");
        let mut server = Self {
            child,
            address: String::new(),
        };
        let lines = common::startup_lines(server.child.stdout.take().expect("server stdout"))
            .expect("startup output");
        server.address = lines
            .last()
            .and_then(|line| line.strip_prefix(common::LISTENING_PREFIX))
            .expect("listening address")
            .to_owned();
        server
    }

    fn get(&self, path: &str, origin: Option<&str>) -> (u16, String) {
        let (status, _, body) = self.get_with_headers(path, origin);
        (status, body)
    }

    fn get_with_headers(&self, path: &str, origin: Option<&str>) -> (u16, String, String) {
        let mut stream = TcpStream::connect(&self.address).expect("connect to Highwater");
        stream
            .set_read_timeout(Some(Duration::from_secs(5)))
            .expect("read timeout");
        write!(
            stream,
            "GET {path} HTTP/1.1\r\nHost: {}\r\nConnection: close\r\n",
            self.address
        )
        .expect("request");
        if let Some(origin) = origin {
            write!(stream, "Origin: {origin}\r\n").expect("origin header");
        }
        write!(stream, "\r\n").expect("end of request");
        let mut response = String::new();
        stream.read_to_string(&mut response).expect("response");
        let (headers, body) = response.split_once("\r\n\r\n").expect("HTTP response");
        let (_, status) = headers.split_once(' ').expect("HTTP status");
        (
            status[..3].parse().unwrap(),
            headers.to_owned(),
            body.to_owned(),
        )
    }

    fn catalogue(&self) -> Value {
        let (status, body) = self.get("/api/sessions", None);
        assert_eq!(status, 200, "{body}");
        serde_json::from_str(&body).expect("catalogue JSON")
    }

    fn sessions(&self) -> Vec<Value> {
        self.catalogue()["sessions"]
            .as_array()
            .expect("sessions")
            .clone()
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
fn static_assets_keep_their_content_types() {
    let fixture = Fixture::new();
    let server = fixture.start(&[], &[]);
    for (path, mime) in [
        ("/theme-bootstrap.js", "text/javascript"),
        ("/favicon.svg", "image/svg+xml"),
    ] {
        let (status, headers, _) = server.get_with_headers(path, None);
        assert_eq!(status, 200);
        let expected = format!("content-type: {mime}");
        assert!(headers.lines().any(|line| line == expected), "{headers}");
        assert!(!headers.contains("cache-control:"));
    }
}

#[test]
fn opening_view_is_in_the_served_page() {
    let fixture = Fixture::new();
    for command in [&[][..], &["serve"]] {
        for (flags, settings, latest) in [
            (&[][..], &[][..], false),
            (&["--latest"], &[], true),
            (&[], &[("HIGHWATER_LATEST", "1")], true),
            (&[], &[("HIGHWATER_LATEST", "off")], false),
        ] {
            let server = Server::launch(
                &fixture.root,
                &fixture.home,
                command,
                flags,
                settings,
                Stdio::inherit(),
            );
            for path in ["/", "/index.html", "/fallback"] {
                let (status, headers, page) = server.get_with_headers(path, None);
                assert_eq!(status, 200);
                assert!(headers.contains("content-type: text/html; charset=utf-8"));
                assert!(headers.contains("cache-control: no-store"));
                assert!(page.contains("<body"));
                assert_eq!(page.contains("data-latest"), latest);
            }
        }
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
            let catalogue = enabled.catalogue();
            let session = &catalogue["sessions"][0];
            assert_eq!(catalogue["figures"]["enabled"], true);
            assert_eq!(catalogue["figures"]["total"], 1);
            if session["total"].is_object() && session["calls"].is_object() {
                assert_eq!(catalogue["figures"]["checked"], 1);
                true
            } else {
                false
            }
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
            let catalogue = server.catalogue();
            let session = &catalogue["sessions"][0];
            assert_eq!(
                catalogue["figures"],
                serde_json::json!({"enabled":false,"checked":0,"total":1})
            );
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
fn session_folders_created_after_startup_are_scanned_and_watched() {
    let fixture = Fixture::new();
    let home = fixture.home.to_str().unwrap();
    let server = fixture.start(
        &[
            "--codex-home",
            home,
            "--copilot-home",
            home,
            "--vscode-user-dir",
            home,
            "--no-session-figures",
        ],
        &[],
    );
    let active_count = || {
        let (status, headers, body) = server.get_with_headers("/api/sessions", None);
        assert_eq!(status, 200);
        assert!(
            headers
                .lines()
                .any(|line| line.eq_ignore_ascii_case("X-Highwater-Live-Updates: active")),
            "{headers}"
        );
        serde_json::from_str::<Value>(&body).unwrap()["sessions"]
            .as_array()
            .unwrap()
            .len()
    };
    assert_eq!(active_count(), 1);
    let copy = |source: &str, path: &str| {
        let dest = fixture.home.join(path);
        fs::create_dir_all(dest.parent().unwrap()).unwrap();
        fs::copy(Path::new("fixtures").join(source).join(path), dest).unwrap();
    };
    copy("codex/home", "sessions/2026/10/01/rollout-2026-10-01T10-00-00-01a10000-0000-7000-8000-000000000001.jsonl");
    copy("codex/home", "archived_sessions/rollout-2026-09-01T00-00-00-01a10000-0000-7000-8000-000000000006.jsonl.zst");
    copy(
        "copilot/home",
        "session-state/1c000000-0000-4000-8000-000000000001/events.jsonl",
    );
    copy(
        "vscode-copilot/User",
        "workspaceStorage/0a1b2c3d/chatSessions/11111111-agent.jsonl",
    );
    copy(
        "vscode-copilot/User",
        "globalStorage/emptyWindowChatSessions/33333333-window.jsonl",
    );
    wait_for_value("new session folders", active_count, |n| *n == 6);
    copy("codex/home", "sessions/2026/10/01/rollout-2026-10-01T11-00-00-01a10000-0000-7000-8000-000000000002.jsonl.zst");
    wait_for_value("later write", active_count, |n| *n == 7);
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
fn price_table_digest_change_recomputes_cached_costs() {
    let fixture = Fixture::new();
    fs::write(
        &fixture.log,
        include_bytes!("../fixtures/pi/session-cost.jsonl"),
    )
    .unwrap();
    fixture.seed();
    let db = Connection::open(&fixture.cache).unwrap();
    let (version, figures): (String, String) = db
        .query_row("SELECT figures_version, figures FROM sessions", [], |row| {
            Ok((row.get(0)?, row.get(1)?))
        })
        .unwrap();
    let (prefix, digest) = version.rsplit_once(':').unwrap();
    assert_eq!(digest.len(), 64);
    let mut stale: Value = serde_json::from_str(&figures).unwrap();
    let expected = stale["cost"].clone();
    assert!(
        expected["summary"]["apiEquivalent"]["low"]
            .as_f64()
            .unwrap()
            > 0.0
    );
    stale["cost"]["summary"]["apiEquivalent"]["low"] = Value::from(99);
    stale["cost"]["summary"]["apiEquivalent"]["high"] = Value::from(99);
    db.execute(
        "UPDATE sessions SET figures_version = ?1, figures = ?2",
        [format!("{prefix}:{}", "0".repeat(64)), stale.to_string()],
    )
    .unwrap();
    drop(db);

    let server = fixture.cached_server();
    let total = wait_for_value(
        "cost after a price table refresh",
        || server.session()["total"].clone(),
        Value::is_object,
    );
    assert_eq!(total, expected);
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
    assert_eq!(version, 2);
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
fn missing_figures_version_is_repaired_and_the_next_start_reuses_disk() {
    let fixture = prompt_fixture();
    let computed = fixture.seed();
    let db = Connection::open(&fixture.cache).unwrap();
    db.execute_batch("ALTER TABLE sessions DROP COLUMN figures_version")
        .unwrap();
    assert_eq!(
        db.pragma_query_value(None, "application_id", |r| r.get::<_, u32>(0))
            .unwrap(),
        u32::from_be_bytes(*b"HWTR")
    );
    assert_eq!(
        db.pragma_query_value(None, "user_version", |r| r.get::<_, u32>(0))
            .unwrap(),
        2
    );
    drop(db);
    wait_for_calls(&fixture.cached_server(), computed);
    let db = Connection::open(&fixture.cache).unwrap();
    let version: String = db
        .query_row("SELECT figures_version FROM sessions", [], |r| r.get(0))
        .unwrap();
    assert!(!version.is_empty());
    drop(db);
    fixture.mark_cache_hit();
    wait_for_calls(&fixture.cached_server(), CACHED_CALLS);
}

#[test]
fn older_reader_prevents_replacement_until_a_fresh_start() {
    let fixture = prompt_fixture();
    let computed = fixture.seed();
    fixture.mark_cache_hit();
    let db = Connection::open(&fixture.cache).unwrap();
    db.pragma_update(None, "user_version", 999).unwrap();
    drop(db);
    let before = fs::read(&fixture.cache).unwrap();
    // Older Highwater versions hold this shared lock while reading SQLite.
    let guard = fs::File::open(fixture.cache.with_extension("db.lock.readers")).unwrap();
    guard.try_lock_shared().unwrap();
    let blocked = fixture.cached_server();
    wait_for_calls(&blocked, computed);
    wait_for_index(&blocked, 1);
    assert_eq!(fs::read(&fixture.cache).unwrap(), before);
    drop(guard);
    let restarted = fixture.cached_server();
    wait_for_calls(&restarted, computed);
    let db = Connection::open(&fixture.cache).unwrap();
    assert_eq!(
        db.pragma_query_value(None, "user_version", |r| r.get::<_, u32>(0))
            .unwrap(),
        2
    );
}

#[test]
fn sqlite_contention_does_not_replace_a_valid_cache() {
    let fixture = prompt_fixture();
    let computed = fixture.seed();
    fixture.mark_cache_hit();
    let db = Connection::open(&fixture.cache).unwrap();
    db.execute_batch("PRAGMA journal_mode=DELETE; BEGIN EXCLUSIVE")
        .unwrap();
    let blocked = fixture.cached_server();
    wait_for_calls(&blocked, computed);
    wait_for_index(&blocked, 1);
    db.execute_batch("ROLLBACK").unwrap();
    drop(db);
    wait_for_calls(&fixture.cached_server(), CACHED_CALLS);
}

#[test]
fn contender_computes_its_own_figures_and_only_persists_after_restart() {
    let mut fixture = Fixture::new();
    let server = fixture.start(&[], &[]);
    wait_for(|| server.session()["calls"].is_object());
    let computed = server.session()["calls"]["count"].as_u64().unwrap();
    drop(server);
    fixture.cache = fixture.default_database();
    fixture.mark_cache_hit();
    let writer = fixture.start(&[], &[]);
    wait_for_calls(&writer, CACHED_CALLS);
    wait_for_index(&writer, 1);
    let observer = Connection::open(&fixture.cache).unwrap();
    let data_version = || {
        observer
            .pragma_query_value(None, "data_version", |r| r.get::<_, i64>(0))
            .unwrap()
    };
    let before = data_version();
    let extra = fixture.directory.path().join("extra");
    fs::create_dir(&extra).unwrap();
    let other = std::str::from_utf8(PI_FIXTURE)
        .unwrap()
        .replacen("copilot-economics", "extra", 1);
    fs::write(extra.join("extra.jsonl"), &other).unwrap();
    let flags = ["--pi-root", extra.to_str().unwrap()];
    let settings = [(SESSION_CACHE, fixture.cache.to_str().unwrap())];
    let log = fixture.directory.path().join("contender.stderr");
    let contender = Server::launch(
        &fixture.root,
        &fixture.home,
        &["serve"],
        &flags,
        &settings,
        fs::File::create(&log).unwrap().into(),
    );
    wait_for(|| {
        let sessions = contender.sessions();
        sessions.len() == 2
            && sessions
                .iter()
                .all(|session| session["calls"]["count"] == computed)
    });
    assert_eq!(cached_rows(&fixture.cache), 1);
    assert_eq!(data_version(), before);
    drop(writer);
    // Force a complete catalogue change after the lock becomes available.
    fs::write(extra.join("third.jsonl"), other.replace("extra", "third")).unwrap();
    wait_for_index(&contender, 3);
    wait_for(|| contender.catalogue()["figures"]["checked"] == 3);
    assert_eq!(cached_rows(&fixture.cache), 1);
    assert_eq!(data_version(), before);
    drop(observer);
    let lock = OpenOptions::new()
        .read(true)
        .write(true)
        .open(fixture.cache.with_extension("db.lock"))
        .unwrap();
    lock.try_lock().unwrap();
    drop(lock);
    drop(contender);
    assert_eq!(
        fs::read_to_string(log)
            .unwrap()
            .matches("another server holds the writer lock")
            .count(),
        1
    );
    let restarted = fixture.start(&flags, &settings);
    wait_for_index(&restarted, 3);
    assert_eq!(cached_rows(&fixture.cache), 3);
    assert!(restarted
        .sessions()
        .iter()
        .any(|s| s["calls"]["count"] == CACHED_CALLS));
}

#[test]
fn session_cache_options_conflict_in_flags_and_environment() {
    let fixture = Fixture::new();
    let path = fixture.cache.to_str().unwrap();
    // If argument validation regresses, the occupied port makes the server exit.
    let listener = std::net::TcpListener::bind("127.0.0.1:0").unwrap();
    let port = listener.local_addr().unwrap().port().to_string();
    for (flags, settings) in [
        (
            vec!["--session-cache", path, "--no-session-cache"],
            vec![(NO_SESSION_CACHE, "0")],
        ),
        (
            vec!["serve"],
            vec![(SESSION_CACHE, path), (NO_SESSION_CACHE, "true")],
        ),
    ] {
        let output = Command::new(env!("CARGO_BIN_EXE_highwater"))
            .args(flags)
            .args(["--port", &port, "--pi-root"])
            .arg(&fixture.root)
            .env("HOME", &fixture.home)
            .env("XDG_CONFIG_HOME", &fixture.home)
            .env("APPDATA", &fixture.home)
            .env_remove("HIGHWATER_PROJECTS_FILE")
            .env_remove(SESSION_CACHE)
            .envs(settings)
            .output()
            .unwrap();
        assert_eq!(output.status.code(), Some(2));
        let error = String::from_utf8_lossy(&output.stderr);
        assert!(
            error.contains("--session-cache cannot be used with --no-session-cache"),
            "{error}"
        );
    }
    assert!(!fixture.cache.parent().unwrap().exists());
}

#[test]
fn disabling_cache_keeps_figures_and_creates_no_files() {
    let fixture = Fixture::new();
    let path = fixture.cache.to_str().unwrap();
    let default_disabled = fixture.start(&["--no-session-cache"], &[]);
    wait_for(|| default_disabled.session()["calls"].is_object());
    assert!(!fixture.default_cache_dir().exists());
    let env_disabled = fixture.start(&[], &[(NO_SESSION_CACHE, "true")]);
    wait_for(|| env_disabled.session()["calls"].is_object());
    assert!(!fixture.default_cache_dir().exists());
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
    common::seed_legacy_opencode(&db);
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
    common::seed_legacy_opencode(&db);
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
    // Backdate the database so its fingerprint stays stable when the three-second
    // "recent" window would otherwise expire during caching or restart.
    OpenOptions::new()
        .write(true)
        .open(&traces)
        .unwrap()
        .set_times(FileTimes::new().set_modified(SystemTime::now() - Duration::from_secs(60)))
        .unwrap();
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
    wait_for_index(&server, 1);
    drop(server);
    fixture.mark_cache_hit();
    let warm = start();
    wait_for_calls(&warm, CACHED_CALLS);
    let db = Connection::open(&traces).unwrap();
    db.execute_batch("CREATE TABLE extra_trace_data (value TEXT)")
        .unwrap();
    drop(db);
    let reader = start();
    wait_for_index(&reader, 1);
    assert_eq!(search(&reader, "fix")["results"][0]["id"], *reference);
    drop(reader);
    // An unrelated catalogue change must not invalidate the VS Code figures.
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

fn prompt_fixture() -> Fixture {
    let fixture = Fixture::new();
    let text = include_str!("../fixtures/pi/simple.jsonl")
        .replace("hello", "Synthetic")
        .replace("next", "question");
    fs::write(&fixture.log, text).unwrap();
    fixture
}

fn search(server: &Server, query: &str) -> Value {
    let (status, body) = server.get(&format!("/api/sessions/search?q={query}"), None);
    assert_eq!(status, 200, "{body}");
    serde_json::from_str(&body).unwrap()
}

fn wait_for_index(server: &Server, expected: usize) {
    wait_for_value(
        "indexed sessions",
        || search(server, "nomatch")["indexed"].as_u64(),
        |count| *count == Some(expected as u64),
    );
}

#[test]
fn file_prompts_backfill_missing_rows_and_changed_rules_on_a_figures_hit() {
    let fixture = prompt_fixture();
    let initial = fixture.cached_server();
    wait_for_index(&initial, 1);
    assert_eq!(
        search(&initial, "synthetic")["results"]
            .as_array()
            .unwrap()
            .len(),
        1
    );
    drop(initial);
    fixture.mark_cache_hit();

    for mutation in [
        "DELETE FROM prompts; DELETE FROM prompt_entries",
        "UPDATE prompt_entries SET prompts_version = 0; UPDATE prompts SET text = 'obsolete'",
    ] {
        let db = Connection::open(&fixture.cache).unwrap();
        db.execute_batch(mutation).unwrap();
        drop(db);
        let restarted = fixture.cached_server();
        wait_for_index(&restarted, 1);
        wait_for_calls(&restarted, CACHED_CALLS);
        assert_eq!(
            search(&restarted, "synthetic")["results"]
                .as_array()
                .unwrap()
                .len(),
            1
        );
        assert_eq!(
            search(&restarted, "obsolete")["results"],
            serde_json::json!([])
        );
    }
}

#[test]
fn activity_time_never_falls_back_to_a_copied_logs_modification_time() {
    for activity in [None, Some("2026-01-01T00:02:00Z")] {
        let fixture = prompt_fixture();
        if let Some(activity) = activity {
            let mut rows: Vec<Value> = fs::read_to_string(&fixture.log)
                .unwrap()
                .lines()
                .map(|line| serde_json::from_str(line).unwrap())
                .collect();
            rows.last_mut().unwrap()["timestamp"] = activity.into();
            rows.push(
                serde_json::json!({"type":"session_info","id":"rename","parentId":"a2",
                "name":"New title","timestamp":"2026-12-11T00:00:00Z"}),
            );
            let text = rows
                .iter()
                .map(|row| format!("{row}\n"))
                .collect::<String>();
            fs::write(&fixture.log, text).unwrap();
        }
        let modified = SystemTime::UNIX_EPOCH + Duration::from_secs(1_800_000_000);
        fs::File::options()
            .write(true)
            .open(&fixture.log)
            .unwrap()
            .set_times(FileTimes::new().set_modified(modified))
            .unwrap();
        let server = fixture.start(&["--no-session-cache"], &[]);
        wait_for_calls(&server, 2);
        let entry = server.session();
        assert_eq!(entry["startedAt"], "2026-01-01T00:00:00Z");
        assert_eq!(
            entry["modifiedAt"],
            chrono::DateTime::<chrono::Utc>::from(modified)
                .to_rfc3339_opts(chrono::SecondsFormat::Secs, true)
        );
        assert_eq!(entry["lastActivityAt"].as_str(), activity);
    }
}

#[test]
fn prompt_search_contract() {
    let fixture = prompt_fixture();
    let server = fixture.start(&["--no-session-cache"], &[]);
    wait_for_index(&server, 1);
    assert!(!fixture.default_cache_dir().exists());

    let response = search(&server, "synthetic+ques");
    assert_eq!(response["total"], 1);
    assert_eq!(response["truncated"], false);
    assert_eq!(response["results"].as_array().unwrap().len(), 1);
    let result = &response["results"][0];
    assert_eq!(result["id"], server.session()["id"]);
    assert!(result["score"].as_f64().unwrap() < 0.0);
    assert!(result["snippet"]
        .as_str()
        .unwrap()
        .contains("\u{e000}question\u{e001}"));
    for input in ["synthetic+question", "question+synt", "Synthetic+QUESTION"] {
        assert_eq!(
            search(&server, input)["results"][0]["id"],
            server.session()["id"],
            "{input}"
        );
    }
    for input in [
        "synt+question",
        "ques+synthetic",
        "synthetic+absent",
        "absent+question",
        "synthetic+question+absent",
    ] {
        assert_eq!(
            search(&server, input)["results"],
            serde_json::json!([]),
            "{input}"
        );
    }

    for input in [
        "-",
        "OR",
        "NEAR",
        "*",
        "%22",
        "%22%22",
        "hello%00there",
        "%00",
        "%C3%A9t%C3%A9",
        "question+OR+%22",
    ] {
        assert_eq!(search(&server, input)["total"], 1);
    }
    for input in [
        "".to_owned(),
        "+%09+%0A".into(),
        "x+".repeat(65),
        "x".repeat(1001),
    ] {
        assert_eq!(
            server
                .get(&format!("/api/sessions/search?q={input}"), None)
                .0,
            400
        );
    }
    assert_eq!(server.get("/api/sessions/search", None).0, 400);
    assert_eq!(search(&server, &"x+".repeat(64))["total"], 1);
    assert_eq!(search(&server, &"x".repeat(1000))["total"], 1);
    assert_eq!(
        server
            .get(
                "/api/sessions/search?q=synthetic",
                Some("https://example.invalid")
            )
            .0,
        403
    );
    if let Some(directory) = std::env::var_os("HIGHWATER_CONTRACT_DIR") {
        let file = std::path::PathBuf::from(directory).join("prompt-search.json");
        fs::write(file, serde_json::to_vec(&response).unwrap()).unwrap();
    }
}

#[test]
fn contender_ignores_missing_and_broken_databases() {
    let fixture = prompt_fixture();
    fs::create_dir_all(fixture.cache.parent().unwrap()).unwrap();
    let lock = fs::File::create(fixture.cache.with_extension("db.lock")).unwrap();
    lock.try_lock().unwrap();
    let reader = fixture.cached_server();
    wait_for_index(&reader, 1);
    assert!(!fixture.cache.exists());
    assert!(!fixture.cache.with_extension("db.lock.readers").exists());
    fs::write(&fixture.cache, "not a Highwater database").unwrap();
    assert_eq!(
        search(&reader, "question")["results"][0]["id"],
        reader.session()["id"]
    );
    assert_eq!(
        fs::read_to_string(&fixture.cache).unwrap(),
        "not a Highwater database"
    );
}

#[test]
fn contender_search_is_independent_and_writer_filters_stale_references_before_pruning() {
    let fixture = prompt_fixture();
    let second = fs::read_to_string(&fixture.log)
        .unwrap()
        .replace("fixture-simple", "fixture-second");
    fs::write(fixture.root.join("second.jsonl"), second).unwrap();
    let writer = fixture.cached_server();
    wait_for_index(&writer, 2);
    let reader = fixture.cached_server();
    wait_for_index(&reader, 2);
    assert_eq!(
        search(&reader, "synthetic")["results"]
            .as_array()
            .unwrap()
            .len(),
        2
    );
    wait_for(|| reader.catalogue()["figures"]["checked"] == 2);
    let db = Connection::open(&fixture.cache).unwrap();
    db.execute("UPDATE prompts SET text = 'newindextext'", [])
        .unwrap();
    drop(db);
    assert_eq!(
        search(&reader, "newindextext")["results"],
        serde_json::json!([])
    );
    assert_eq!(
        search(&writer, "newindextext")["results"]
            .as_array()
            .unwrap()
            .len(),
        2
    );
    let db = Connection::open(&fixture.cache).unwrap();
    db.execute("UPDATE prompts SET text = 'synthetic question'", [])
        .unwrap();
    drop(db);
    drop(reader);
    // The writer prunes only at startup, so both disk rows remain searchable by SQLite.
    fs::remove_file(&fixture.log).unwrap();
    wait_for(|| writer.sessions().len() == 1);
    wait_for_index(&writer, 1);
    let response = search(&writer, "synthetic");
    assert_eq!(response["total"], 1);
    assert_eq!(response["results"].as_array().unwrap().len(), 1);
    assert_eq!(response["results"][0]["id"], writer.session()["id"]);
    assert_eq!(cached_rows(&fixture.cache), 2);
    drop(writer);
    let restarted = fixture.cached_server();
    wait_for_index(&restarted, 1);
    wait_for(|| cached_rows(&fixture.cache) == 1);
    let db = Connection::open(&fixture.cache).unwrap();
    assert_eq!(
        db.query_row("SELECT count(*) FROM prompts", [], |row| row
            .get::<_, u32>(0))
            .unwrap(),
        1
    );
}

#[test]
fn prompt_search_flags_disable_endpoint_and_do_not_create_fts() {
    for (flags, settings) in [
        (vec!["--no-prompt-search"], vec![(NO_PROMPT_SEARCH, "OFF")]),
        (vec![], vec![(NO_PROMPT_SEARCH, "true")]),
        (vec!["--no-session-figures"], vec![]),
    ] {
        let fixture = prompt_fixture();
        let path = fixture.cache.to_str().unwrap();
        let mut settings = settings;
        settings.push((SESSION_CACHE, path));
        let server = fixture.start(&flags, &settings);
        assert_eq!(server.get("/api/sessions/search?q=synthetic", None).0, 404);
        assert_eq!(server.get("/api/sessions/search", None).0, 404);
        if flags.contains(&"--no-session-figures") {
            assert!(!fixture.cache.exists());
        } else {
            wait_for(|| server.session()["calls"].is_object());
            let db = Connection::open(&fixture.cache).unwrap();
            assert_eq!(db.query_row("SELECT count(*) FROM sqlite_schema WHERE name IN ('prompts', 'prompt_entries')", [], |row| row.get::<_, u32>(0)).unwrap(), 0);
        }
    }
    let fixture = prompt_fixture();
    let enabled = fixture.start(&["--no-session-cache"], &[(NO_PROMPT_SEARCH, "false")]);
    wait_for_index(&enabled, 1);
}

#[test]
fn opencode_search_replaces_committed_prompts_and_refreshes_on_restart() {
    let fixture = Fixture::new();
    fs::remove_file(&fixture.log).unwrap();
    let legacy_path = fixture.directory.path().join("legacy.db");
    let legacy = Connection::open(&legacy_path).unwrap();
    legacy.execute_batch("PRAGMA journal_mode=WAL").unwrap();
    common::seed_legacy_opencode(&legacy);
    legacy.execute_batch(
        r#"INSERT INTO session VALUES
          ('ses_bad', NULL, '/synthetic', 'Unreadable', '1.4.0', 10, 100, NULL, NULL),
          ('ses_child', 'ses_synthetic', '/synthetic', 'Child', '1.4.0', 10, 100, NULL, NULL),
          ('ses_empty', NULL, '/synthetic', 'No typed text', '1.4.0', 10, 100, NULL, NULL);
        INSERT INTO message VALUES
          ('msg_bad', 'ses_bad', 10, 10, '{"role":"user"}'),
          ('msg_bad_assistant', 'ses_bad', 20, 25, '{"role":"assistant"}'),
          ('msg_child', 'ses_child', 10, 10, '{"role":"user"}'),
          ('msg_child_assistant', 'ses_child', 20, 25, '{"role":"assistant"}'),
          ('msg_empty_assistant', 'ses_empty', 20, 25, '{"role":"assistant"}'),
          ('msg_bb', 'ses_synthetic', 35, 35, '{"role":"user"}'),
          ('msg_more', 'ses_synthetic', 40, 40, '{"role":"user"}');
        INSERT INTO part VALUES
          ('part_bad', 'msg_bad', 'ses_bad', 10, 10, '{invalid'),
          ('part_child', 'msg_child', 'ses_child', 10, 10, '{"type":"text","text":"childexcluded"}'),
          ('part_synthetic', 'msg_user', 'ses_synthetic', 10, 10, '{"type":"text","text":"syntheticexcluded","synthetic":true}'),
          ('part_ignored', 'msg_user', 'ses_synthetic', 10, 10, '{"type":"text","text":"ignoredexcluded","ignored":true}'),
          ('part_bb', 'msg_bb', 'ses_synthetic', 35, 35, '{"type":"text","text":"[bb system]\nlegacybbexcluded"}'),
          ('part_later', 'msg_more', 'ses_synthetic', 40, 40, '{"type":"text","text":"legacylater"}');"#,
    ).unwrap();

    let modern_path = fixture.directory.path().join("modern.db");
    let modern = Connection::open(&modern_path).unwrap();
    modern
        .execute_batch(include_str!("../fixtures/opencode/modern-schema.sql"))
        .unwrap();
    modern
        .execute_batch(include_str!("../fixtures/opencode/modern.sql"))
        .unwrap();
    modern.execute_batch(
        r#"UPDATE session_message SET data = json_set(data, '$.skills', json('[{"text":"inlineskillexcluded"}]')) WHERE id = 'msg_user';
        INSERT INTO session_message VALUES
          ('record_skill', 'ses_modern', 'skill', 8, 60, 60, '{"text":"skillexcluded"}'),
          ('record_cwd', 'ses_modern', 'location-switched', 9, 60, 60, '{"location":{"directory":"directoryexcluded"}}'),
          ('record_shell', 'ses_modern', 'shell', 10, 60, 60, '{"command":"shellexcluded","output":{"output":"shellexcluded"}}'),
          ('record_bb', 'ses_modern', 'user', 11, 60, 60, '{"text":"[bb system]\nmodernbbexcluded"}'),
          ('record_user', 'ses_modern', 'user', 12, 60, 60, '{"text":"modernlater"}');"#,
    ).unwrap();
    let start = || {
        fixture.start(
            &[
                "--opencode-db",
                legacy_path.to_str().unwrap(),
                "--opencode-db",
                modern_path.to_str().unwrap(),
            ],
            &[(SESSION_CACHE, fixture.cache.to_str().unwrap())],
        )
    };
    let server = start();
    wait_for_index(&server, 4);
    assert_eq!(server.sessions().len(), 5);
    assert_eq!(search(&server, "question")["total"], 4);
    for query in ["legacylater", "modernlater"] {
        assert_eq!(
            search(&server, query)["results"].as_array().unwrap().len(),
            1
        );
    }
    for query in [
        "childexcluded",
        "syntheticexcluded",
        "ignoredexcluded",
        "legacybbexcluded",
        "answer",
        "inlineskillexcluded",
        "skillexcluded",
        "directoryexcluded",
        "shellexcluded",
        "modernbbexcluded",
    ] {
        assert_eq!(
            search(&server, query)["results"],
            serde_json::json!([]),
            "{query}"
        );
    }

    let cache = Connection::open(&fixture.cache).unwrap();
    cache
        .execute_batch(
            "CREATE TABLE prompt_writes (kind TEXT);
         CREATE TRIGGER prompt_insert AFTER INSERT ON prompt_entries
           BEGIN INSERT INTO prompt_writes VALUES ('insert'); END;
         CREATE TRIGGER prompt_update AFTER UPDATE ON prompt_entries
           BEGIN INSERT INTO prompt_writes VALUES ('update'); END;
         CREATE TRIGGER prompt_delete AFTER DELETE ON prompt_entries
           BEGIN INSERT INTO prompt_writes VALUES ('delete'); END;",
        )
        .unwrap();

    legacy
        .execute(
            "UPDATE part SET data = json_set(data, '$.text', 'aftercommit') WHERE id = 'prt_user'",
            [],
        )
        .unwrap();
    wait_for(|| {
        search(&server, "aftercommit")["results"]
            .as_array()
            .unwrap()
            .len()
            == 1
    });
    assert_eq!(
        search(&server, "synthetic+question")["results"]
            .as_array()
            .unwrap()
            .len(),
        1
    );
    let writes = || {
        cache
            .prepare("SELECT kind FROM prompt_writes ORDER BY rowid")
            .unwrap()
            .query_map([], |row| row.get::<_, String>(0))
            .unwrap()
            .collect::<rusqlite::Result<Vec<_>>>()
            .unwrap()
    };
    assert_eq!(writes(), ["update"]);
    cache.execute("DELETE FROM prompt_writes", []).unwrap();
    drop(server);

    legacy
        .execute(
            "UPDATE part SET data = json_set(data, '$.text', 'afterrestart') WHERE id = 'prt_user'",
            [],
        )
        .unwrap();
    let restarted = start();
    wait_for(|| {
        search(&restarted, "afterrestart")["results"]
            .as_array()
            .unwrap()
            .len()
            == 1
    });
    assert_eq!(
        search(&restarted, "aftercommit")["results"],
        serde_json::json!([])
    );
    assert_eq!(writes(), ["update"]);
}

#[test]
fn unreadable_file_counts_as_indexed_with_empty_text() {
    let fixture = prompt_fixture();
    let valid = fs::read_to_string(&fixture.log).unwrap();
    fs::write(&fixture.log, format!("{valid}\n{{broken}}\n")).unwrap();
    let server = fixture.cached_server();
    assert!(server.session()["id"].is_string());
    wait_for_index(&server, 1);
    assert_eq!(
        search(&server, "synthetic"),
        serde_json::json!({"indexed": 1, "total": 1, "truncated": false, "results": []})
    );
    let db = Connection::open(&fixture.cache).unwrap();
    let text: String = db
        .query_row("SELECT text FROM prompts", [], |row| row.get(0))
        .unwrap();
    assert!(text.is_empty());
}

#[test]
fn file_without_a_figures_identity_still_has_searchable_prompts() {
    let fixture = prompt_fixture();
    // The figures identity requires a timestamp on or after the Unix epoch.
    let before_epoch = SystemTime::UNIX_EPOCH - Duration::from_secs(60);
    OpenOptions::new()
        .write(true)
        .open(&fixture.log)
        .unwrap()
        .set_times(FileTimes::new().set_modified(before_epoch))
        .unwrap();
    let server = fixture.cached_server();
    wait_for_index(&server, 1);
    assert_eq!(
        search(&server, "question")["results"][0]["id"],
        server.session()["id"]
    );
    assert_eq!(cached_rows(&fixture.cache), 0);
}

#[test]
fn prompt_search_falls_back_to_memory_when_cache_is_unusable() {
    let fixture = prompt_fixture();
    let server = fixture.start(&["--session-cache", fixture.log.to_str().unwrap()], &[]);
    wait_for_index(&server, 1);
    assert_eq!(
        search(&server, "question")["results"][0]["id"],
        server.session()["id"]
    );
    drop(server);

    // Poll discovery as well as watching the Pi folder so an early notification
    // cannot make the cache failure depend on the platform watcher.
    let poll_source = fixture.directory.path().join("empty-opencode.db");
    Connection::open(&poll_source)
        .unwrap()
        .execute_batch(include_str!("../fixtures/opencode/legacy-schema.sql"))
        .unwrap();
    let server = fixture.start(
        &[
            "--opencode-db",
            poll_source.to_str().unwrap(),
            "--session-cache",
            fixture.cache.to_str().unwrap(),
        ],
        &[],
    );
    wait_for_index(&server, 1);
    let db = Connection::open(&fixture.cache).unwrap();
    db.execute_batch(
        "CREATE TRIGGER stop_prompt_update BEFORE UPDATE ON prompt_entries
         BEGIN SELECT RAISE(ABORT, 'synthetic cache write failure'); END;",
    )
    .unwrap();
    let original = fs::read_to_string(&fixture.log).unwrap();
    let changed = original.replace("question", "recovered");
    fs::write(&fixture.log, &changed).unwrap();
    wait_for_value(
        "catalogue sees changed session size",
        || server.session()["byteSize"].as_u64(),
        |size| *size == Some(changed.len() as u64),
    );
    wait_for_value(
        "search recovers from a disk write failure",
        || search(&server, "recovered"),
        |response| response["results"].as_array().unwrap().len() == 1,
    );

    let disk_text: String = db
        .query_row("SELECT text FROM prompts", [], |row| row.get(0))
        .unwrap();
    assert!(disk_text.contains("question"));
    assert_eq!(
        search(&server, "question")["results"],
        serde_json::json!([])
    );
    assert_eq!(search(&server, "recovered")["indexed"], 1);
}

#[test]
fn writer_with_search_disabled_removes_an_existing_index() {
    let fixture = prompt_fixture();
    let writer = fixture.cached_server();
    wait_for_index(&writer, 1);
    let contender = fixture.start(
        &[
            "--no-prompt-search",
            "--session-cache",
            fixture.cache.to_str().unwrap(),
        ],
        &[],
    );
    wait_for(|| contender.session()["calls"].is_object());
    assert_eq!(
        search(&writer, "question")["results"][0]["id"],
        writer.session()["id"]
    );
    drop(contender);
    drop(writer);
    let disabled = fixture.start(
        &[
            "--no-prompt-search",
            "--session-cache",
            fixture.cache.to_str().unwrap(),
        ],
        &[],
    );
    wait_for(|| disabled.session()["calls"].is_object());
    assert_eq!(disabled.get("/api/sessions/search?q=question", None).0, 404);
    let db = Connection::open(&fixture.cache).unwrap();
    assert_eq!(
        db.query_row("SELECT count(*) FROM sqlite_schema WHERE name LIKE 'prompts%' OR name = 'prompt_entries'", [], |row| row.get::<_, u32>(0)).unwrap(),
        0
    );
    let reader = fixture.cached_server();
    wait_for_index(&reader, 1);
    assert_eq!(
        search(&reader, "question")["results"][0]["id"],
        reader.session()["id"]
    );
    assert_eq!(
        db.query_row(
            "SELECT count(*) FROM sqlite_schema WHERE name = 'prompt_entries'",
            [],
            |row| row.get::<_, u32>(0)
        )
        .unwrap(),
        0
    );
}

#[test]
fn prompt_search_uses_only_its_own_highlight_markers() {
    let fixture = prompt_fixture();
    let text = fs::read_to_string(&fixture.log)
        .unwrap()
        .replace("Synthetic", "Synthetic \u{e000}marker\u{e001}");
    fs::write(&fixture.log, text).unwrap();
    let server = fixture.cached_server();
    wait_for_index(&server, 1);
    let result = search(&server, "synthetic");
    assert_eq!(
        result["results"][0]["snippet"],
        "\u{e000}Synthetic\u{e001} marker\nquestion"
    );
    let db = Connection::open(&fixture.cache).unwrap();
    let text: String = db
        .query_row("SELECT text FROM prompts", [], |row| row.get(0))
        .unwrap();
    assert_eq!(text, "Synthetic marker\nquestion");
}

#[cfg(unix)] // Windows SQLite holds the catalogue database open without delete sharing.
#[test]
fn opencode_search_refreshes_for_database_replacement_and_deletion() {
    let fixture = prompt_fixture();
    let source = fixture.directory.path().join("opencode.db");
    let replacement = fixture.directory.path().join("new.db");
    for path in [&source, &replacement] {
        let db = Connection::open(path).unwrap();
        common::seed_legacy_opencode(&db);
        if path == &replacement {
            db.execute(
                "UPDATE part SET data = json_set(data, '$.text', 'replacementprompt') WHERE id = 'prt_user'",
                [],
            ).unwrap();
        }
    }
    let server = fixture.start(
        &[
            "--opencode-db",
            source.to_str().unwrap(),
            "--session-cache",
            fixture.cache.to_str().unwrap(),
        ],
        &[],
    );
    wait_for_index(&server, 2);
    assert_eq!(
        search(&server, "synthetic+question")["results"]
            .as_array()
            .unwrap()
            .len(),
        2
    );
    fs::rename(&replacement, &source).unwrap();
    wait_for(|| {
        search(&server, "replacementprompt")["results"]
            .as_array()
            .unwrap()
            .len()
            == 1
    });
    assert_eq!(
        search(&server, "synthetic+question")["results"]
            .as_array()
            .unwrap()
            .len(),
        1
    );
    fs::remove_file(&source).unwrap();
    wait_for(|| search(&server, "replacementprompt")["total"] == 1);
    assert_eq!(
        search(&server, "replacementprompt")["results"],
        serde_json::json!([])
    );
    let db = Connection::open(&fixture.cache).unwrap();
    let rows: u32 = db
        .query_row(
            "SELECT count(*) FROM prompt_entries WHERE source <> ''",
            [],
            |row| row.get(0),
        )
        .unwrap();
    assert_eq!(
        rows, 1,
        "the deleted database's rows stay until the next run"
    );
}

#[test]
fn memory_search_serves_requests_while_indexing() {
    let fixture = prompt_fixture();
    let sample = fs::read_to_string(&fixture.log).unwrap().replace(
        "Synthetic",
        &format!("Synthetic {}", "repeated ".repeat(1024)),
    );
    let count = 600;
    for index in 1..count {
        fs::write(
            fixture.root.join(format!("session-{index}.jsonl")),
            sample.replace("fixture-simple", &format!("fixture-{index}")),
        )
        .unwrap();
    }
    let server = fixture.start(&["--no-session-cache"], &[]);
    let first = search(&server, "synthetic");
    assert_eq!(first["total"], count);
    assert!(first["indexed"].as_u64().unwrap() < count);
    wait_for_index(&server, count as usize);
    assert_eq!(
        search(&server, "synthetic")["results"]
            .as_array()
            .unwrap()
            .len(),
        200
    );
}
