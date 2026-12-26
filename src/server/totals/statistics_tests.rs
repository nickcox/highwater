use super::*;
use crate::server::sources::SourceSet;

type StatisticsResult = Result<(SessionTotals, Daily), StatisticsError>;

pub(in crate::server) fn statistics<'a>(
    snapshot: &'a CatalogSnapshot,
    scanner: &'a MixedScanner,
) -> impl Iterator<Item = (&'a SessionFile, StatisticsResult)> {
    selections(snapshot).map(move |(index, conflict)| {
        let session = &snapshot.sessions[index];
        let result = if conflict {
            Err(StatisticsError::Conflict)
        } else {
            session_statistics(snapshot, Some(scanner), session, false)
                .map(|read| (read.figures, read.daily.unwrap()))
        };
        (session, result)
    })
}

fn scanner(pi_roots: Vec<PathBuf>) -> MixedScanner {
    MixedScanner::new(
        &SourceSet {
            searched: vec![],
            pi_roots,
            databases: vec![],
            claude_roots: vec![],
            codex_homes: vec![],
            copilot_homes: vec![],
            vscode_user_dirs: vec![],
        },
        Arc::default(),
    )
}

fn scan(scanner: &MixedScanner) -> Vec<SessionFile> {
    scanner.scan(Arc::default()).unwrap()
}

#[test]
fn statistics_recover_undated_opencode_prompts_without_changing_ordinary_figures() {
    use serde_json::json;
    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().join("modern.db");
    let writer = rusqlite::Connection::open(&path).unwrap();
    writer
        .execute_batch(include_str!("../../../fixtures/opencode/modern-schema.sql"))
        .unwrap();
    writer
        .execute_batch(include_str!("../../../fixtures/opencode/modern.sql"))
        .unwrap();
    let scanner = MixedScanner::new(
        &SourceSet {
            searched: vec![],
            pi_roots: vec![],
            databases: vec![path],
            claude_roots: vec![],
            codex_homes: vec![],
            copilot_homes: vec![],
            vscode_user_dirs: vec![],
        },
        Arc::default(),
    );
    let read = |data: serde_json::Value| {
        writer
            .execute(
                "UPDATE session_message SET data=?1 WHERE id='msg_user'",
                [data.to_string()],
            )
            .unwrap();
        let snapshot = SessionCatalog::new("test".into(), scan(&scanner), true)
            .snapshot()
            .unwrap();
        let key = TotalKey::of(&snapshot.sessions[0]).unwrap();
        let ReadResult::Current(ordinary) = key.read(false, None, || {}) else {
            panic!()
        };
        let (figures, daily) = statistics(&snapshot, &scanner).next().unwrap().1.unwrap();
        assert_eq!(figures, ordinary.figures, "{data}");
        (figures, daily)
    };
    for (data, available) in [
        (json!({"text":"Question","time":{"created":null}}), false),
        (json!({"text":"Question","time":{"created":"bad"}}), false),
        (json!({"text":"Question","time":42}), false),
        (json!({"text":"Question","time":{}}), true),
        (json!({"text":"Question"}), true),
    ] {
        let (figures, daily) = read(data);
        if available {
            assert_eq!(figures.calls.unwrap().count, 3);
        } else {
            assert_eq!(figures, call_figures(None));
        }
        assert_eq!(
            daily
                .calls
                .unwrap()
                .iter()
                .map(|row| row.totals.calls)
                .sum::<u64>(),
            3
        );
        assert_eq!(daily.prompts.unwrap(), [(None, 1)].into());
    }
    let (_, invalid) = read(json!({"text":"Question","time":{"created":null,"completed":"bad"}}));
    assert!(invalid.calls.is_none() && invalid.prompts.is_none());
}

#[test]
fn statistics_use_direct_file_calls_and_catalogue_ownership() {
    let root = fs::canonicalize("fixtures").unwrap();
    let home = tempfile::tempdir().unwrap();
    let sessions_dir = home.path().join("sessions/2026/10/01");
    fs::create_dir_all(&sessions_dir).unwrap();
    for file in fs::read_dir(root.join("codex/home/sessions/2026/10/01")).unwrap() {
        let file = file.unwrap();
        if !file.file_type().unwrap().is_file() {
            continue;
        }
        let destination = sessions_dir.join(file.file_name());
        fs::copy(file.path(), &destination).unwrap();
        if file.file_name().to_string_lossy().ends_with("004.jsonl") {
            use std::io::Write;
            let mut output = fs::OpenOptions::new()
                .append(true)
                .open(destination)
                .unwrap();
            writeln!(output, r#"{{"type":"event_msg","payload":{{"type":"user_message","message":"Searchable follow-up"}}}}"#).unwrap();
        }
    }
    let scanner = MixedScanner::new(
        &SourceSet {
            searched: vec![],
            pi_roots: vec![],
            databases: vec![],
            claude_roots: vec![root.join("claude-code/projects")],
            codex_homes: vec![home.path().canonicalize().unwrap()],
            copilot_homes: vec![root.join("copilot/home")],
            vscode_user_dirs: vec![root.join("vscode-copilot/User")],
        },
        Arc::default(),
    );
    let mut sessions = scan(&scanner);
    // Leave the recognised children in the catalogue without their parent.
    sessions.retain(|s| {
        s.harness != Harness::Codex
            || s.parent_reference.is_some()
            || s.forked_from_reference.is_some()
    });
    let snapshot = SessionCatalog::new("test".into(), sessions, true)
        .snapshot()
        .unwrap();
    let mut compared = HashSet::new();
    let (mut child, mut fork, mut combined) = (false, false, false);
    for (session, result) in statistics(&snapshot, &scanner) {
        let SessionLocator::File(file) = session.source_locator() else {
            unreachable!()
        };
        let (figures, daily) = result.unwrap();
        let loaded = crate::source::load_file(file).ok();
        let full = loaded.as_ref().map(|l| &l.normalized);
        assert_eq!(figures, file_figures(full), "{:?}", file.path);
        let Some(full) = full else {
            assert!(daily.calls.is_none() && daily.prompts.is_none());
            continue;
        };
        let rows = daily.calls.unwrap();
        let calls = rows.iter().map(|r| r.totals.calls).sum::<u64>();
        assert_eq!(calls, full.model_calls.len() as u64);
        if calls > 0 {
            compared.insert(session.harness);
        }
        let prompts = daily.prompts.unwrap().values().sum::<u64>();
        let searchable = typed_prompts(full).count() as u64;
        if session.parent_reference.is_some() {
            assert_eq!(prompts, 0);
            child |= searchable > 0 && calls > 0;
        } else {
            assert_eq!(prompts, searchable);
            if session.harness == Harness::Codex && session.forked_from_reference.is_some() {
                assert_eq!(prompts, 1);
                fork = true;
            }
        }
        if file.path.ends_with("22222222-remote.jsonl") {
            assert_eq!(calls, 2);
            assert_eq!(
                rows.iter().map(|r| r.totals.combined_entries).sum::<u64>(),
                1
            );
            combined = true;
        }
    }
    assert_eq!(compared.len(), 4);
    assert!(
        child && fork && combined,
        "child={child} fork={fork} combined={combined}"
    );
}

pub(super) const PI: &str = r#"{"type":"session","version":3,"id":"example"}
{"type":"message","id":"u","message":{"role":"user","content":[{"type":"text","text":"question"}]}}
{"type":"message","id":"a","parentId":"u","timestamp":"2026-10-01T00:00:00Z","message":{"role":"assistant","provider":"openai","api":"openai-responses","model":"a","content":[],"usage":{"input":20,"cacheRead":80,"cacheWrite":0,"output":0,"cost":{"total":0.2}}}}
{"type":"message","id":"b","parentId":"a","timestamp":"2026-10-02T00:00:00Z","message":{"role":"assistant","provider":"openai","api":"openai-responses","model":"b","content":[],"usage":{"input":280,"cacheRead":20,"cacheWrite":0,"output":5,"cost":{"total":0.4}}}}
"#;

#[test]
fn statistics_ignore_index_progress_search_cap_and_figures_hits() {
    let dir = tempfile::tempdir().unwrap();
    let root = dir.path().canonicalize().unwrap();
    for id in 0..201 {
        fs::write(
            root.join(format!("{id}.jsonl")),
            PI.replace("example", &format!("example{id}")),
        )
        .unwrap();
    }
    let scanner = scanner(vec![root]);
    let sessions = scan(&scanner);
    assert_eq!(sessions.len(), 201);
    let catalog = SessionCatalog::new("test".into(), sessions, true);
    let check = || {
        let snapshot = catalog.snapshot().unwrap();
        assert_eq!(
            statistics(&snapshot, &scanner)
                .map(|(session, result)| {
                    let (figures, daily) = result.unwrap();
                    if let Some(hit) = snapshot.exact_figures(&TotalKey::of(session).unwrap()) {
                        assert_eq!(hit, &figures);
                    }
                    let rows = daily.calls.unwrap();
                    assert_eq!(rows.len(), 2);
                    assert!(rows[0].date.is_some() && rows[0].date < rows[1].date);
                    assert_eq!(rows[0].totals.cache.sums, Some((100, 80)));
                    assert_eq!(rows[1].totals.cache.sums, Some((300, 20)));
                    assert_eq!(rows[0].totals.tokens.sums, Some((100, 0)));
                    assert_eq!(rows[0].totals.recorded.bounds, Some((0.2, 0.2)));
                    assert_eq!(rows[1].totals.recorded.bounds, Some((0.4, 0.4)));
                    daily.prompts.unwrap()[&None]
                })
                .sum::<u64>(),
            201
        );
    };
    check();
    let index = Arc::new(std::sync::RwLock::new(Backend::Pending));
    let mut cache = Cache::in_memory(&index).unwrap();
    let snapshot = catalog.snapshot().unwrap();
    let mut rows = Vec::new();
    let mut batch = Vec::new();
    for session in snapshot.sessions.iter() {
        let key = TotalKey::of(session).unwrap();
        let ReadResult::Current(read) = key.read(true, None, || {}) else {
            panic!()
        };
        rows.push(Row {
            reference: session.id.clone(),
            figures: None,
            prompts: Some((key.prompt_identity().unwrap(), read.prompts.unwrap())),
        });
        batch.push((key, read.figures, true));
    }
    catalog.install_worker_batch(batch, false).unwrap();
    assert!(catalog.snapshot().unwrap().has_exact_figures());
    cache.store(&rows[..1]).unwrap();
    check();
    cache.store(&rows[1..]).unwrap();
    let search = || {
        serde_json::to_value(
            prompt_index::search(&index, &snapshot.sessions, "question")
                .unwrap()
                .unwrap(),
        )
        .unwrap()
    };
    let before = search();
    assert_eq!(before["truncated"], true);
    assert_eq!(before["results"].as_array().unwrap().len(), 200);
    check();
    assert_eq!(search(), before);
}

#[test]
fn statistics_count_prompts_on_a_branch_without_calls() {
    let dir = tempfile::tempdir().unwrap();
    let root = dir.path().canonicalize().unwrap();
    let branch = r#"{"type":"message","id":"v","parentId":"u","message":{"role":"user","content":[{"type":"text","text":"again"}]}}"#;
    fs::write(root.join("branch.jsonl"), format!("{PI}{branch}\n")).unwrap();
    let scanner = scanner(vec![root]);
    let snapshot = SessionCatalog::new("test".into(), scan(&scanner), true)
        .snapshot()
        .unwrap();
    let (figures, daily) = statistics(&snapshot, &scanner).next().unwrap().1.unwrap();
    assert_eq!(figures.calls.unwrap().count, 0);
    assert!(daily.calls.unwrap().is_empty());
    assert_eq!(daily.prompts.unwrap()[&None], 2);
}

#[test]
fn statistics_keep_undated_calls_separate_from_dated_prompts() {
    let dir = tempfile::tempdir().unwrap();
    let root = dir.path().canonicalize().unwrap();
    let text = PI
        .replace(r#""timestamp":"2026-10-01T00:00:00Z","#, "")
        .replace(
            r#""id":"u","#,
            r#""id":"u","timestamp":"2026-10-01T00:00:00Z","#,
        );
    fs::write(root.join("undated.jsonl"), text).unwrap();
    let scanner = scanner(vec![root]);
    let snapshot = SessionCatalog::new("test".into(), scan(&scanner), true)
        .snapshot()
        .unwrap();
    let (_, daily) = statistics(&snapshot, &scanner).next().unwrap().1.unwrap();
    let rows = daily.calls.unwrap();
    assert_eq!(rows[0].date, None);
    assert_eq!(rows[0].totals.missing_time, 1);
    let prompts = daily.prompts.unwrap();
    assert_eq!(prompts.len(), 1);
    assert!(!prompts.contains_key(&None));
    assert!(!prompts.contains_key(&rows[1].date));
}

#[test]
fn statistics_reject_a_trace_database_created_during_the_read() {
    let dir = tempfile::tempdir().unwrap();
    let user = dir.path().canonicalize().unwrap();
    let relative = "workspaceStorage/4e5f6a7b/chatSessions/22222222-remote.jsonl";
    let path = user.join(relative);
    fs::create_dir_all(path.parent().unwrap()).unwrap();
    fs::copy(
        Path::new("fixtures/vscode-copilot/User").join(relative),
        &path,
    )
    .unwrap();
    let database = crate::vscode_copilot::traces::database_for(&path).unwrap();
    let scanner = MixedScanner::new(
        &SourceSet {
            searched: vec![],
            pi_roots: vec![],
            databases: vec![],
            claude_roots: vec![],
            codex_homes: vec![],
            copilot_homes: vec![],
            vscode_user_dirs: vec![user],
        },
        Arc::default(),
    );
    let session = scan(&scanner).pop().unwrap();
    let key = TotalKey::of(&session).unwrap();
    let read = key.read_for(Purpose::Statistics(&session, false), || {
        fs::create_dir_all(database.parent().unwrap()).unwrap();
        rusqlite::Connection::open(database)
            .unwrap()
            .execute_batch(include_str!("../../../fixtures/vscode-copilot/traces.sql"))
            .unwrap();
    });
    assert!(matches!(read, ReadResult::Changed(None)));
}

#[test]
fn statistics_report_an_unavailable_fingerprint_before_or_after_reading() {
    let dir = tempfile::tempdir().unwrap();
    let root = dir.path().canonicalize().unwrap();
    let path = root.join("session.jsonl");
    fs::write(&path, PI).unwrap();
    let scanner = scanner(vec![root.clone()]);
    let snapshot = SessionCatalog::new("test".into(), scan(&scanner), true)
        .snapshot()
        .unwrap();
    let session = &snapshot.sessions[0];
    let key = TotalKey::of(session).unwrap();
    let read = key.read_for(Purpose::Statistics(session, false), || {
        fs::rename(&path, root.join("moved.jsonl")).unwrap();
    });
    assert!(matches!(read, ReadResult::Unavailable));
    let (_, result) = statistics(&snapshot, &scanner).next().unwrap();
    assert_eq!(result.unwrap_err(), StatisticsError::Unavailable);
}

#[test]
fn statistics_reject_conflicting_copies_and_changing_files() {
    let dir = tempfile::tempdir().unwrap();
    let root = dir.path().canonicalize().unwrap();
    let path = root.join("a.jsonl");
    fs::write(&path, PI).unwrap();
    let scanner = scanner(vec![root.clone()]);
    let mut sessions = scan(&scanner);
    sessions.push(sessions[0].clone());
    let disabled = SessionCatalog::with_figures("test".into(), sessions.clone(), true, false)
        .snapshot()
        .unwrap();
    assert_eq!(statistics(&disabled, &scanner).count(), 0);
    let snapshot = SessionCatalog::new("test".into(), sessions, true)
        .snapshot()
        .unwrap();
    assert_eq!(statistics(&snapshot, &scanner).count(), 1);
    fs::write(root.join("b.jsonl"), PI).unwrap();
    let conflict = SessionCatalog::new("test".into(), scan(&scanner), true)
        .snapshot()
        .unwrap();
    assert_eq!(conflict.sessions.len(), 2);
    let mut rows = statistics(&conflict, &scanner);
    assert_eq!(
        rows.next().unwrap().1.unwrap_err(),
        StatisticsError::Conflict
    );
    assert!(rows.next().is_none());
    let session = &snapshot.sessions[0];
    let key = TotalKey::of(session).unwrap();
    let read = key.read_for(Purpose::Statistics(session, false), || {
        fs::write(&path, format!("{PI}invalid\n")).unwrap()
    });
    assert!(matches!(read, ReadResult::Changed(None)));
    assert_eq!(
        statistics(&snapshot, &scanner)
            .next()
            .unwrap()
            .1
            .unwrap_err(),
        StatisticsError::Changed
    );
    let invalid = SessionCatalog::new(
        "test".into(),
        scan(&scanner)
            .into_iter()
            .filter(|s| s.source_locator().path() == path)
            .collect(),
        true,
    )
    .snapshot()
    .unwrap();
    let (_, daily) = statistics(&invalid, &scanner).next().unwrap().1.unwrap();
    assert!(daily.calls.is_none() && daily.prompts.is_none());
}
