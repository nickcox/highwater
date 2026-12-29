use super::*;
use crate::claude_code::FileKind;
use axum::{
    body::{to_bytes, Body},
    http::Request,
};
use serde_json::Value;
use sources::{MixedScanner, SourceSet};
use std::fs;
use tower::ServiceExt;

fn fixture_root() -> PathBuf {
    fs::canonicalize("fixtures/claude-code/projects").expect("fixture root")
}

fn claude_only(roots: Vec<PathBuf>) -> SourceSet {
    SourceSet {
        searched: Vec::new(),
        pi_roots: Vec::new(),
        databases: Vec::new(),
        claude_roots: roots,
        vscode_user_dirs: Vec::new(),
        codex_homes: Vec::new(),
        copilot_homes: Vec::new(),
    }
}

fn scan(sources: &SourceSet) -> Vec<SessionFile> {
    MixedScanner::new(sources, Arc::new(watcher::WatchSignals::default()))
        .scan(Arc::new(AtomicBool::new(false)))
        .expect("discovery")
}

fn transcript_path(entry: &SessionFile) -> &FsPath {
    match &entry.locator {
        crate::source::SessionLocator::File(crate::source::FileLocator {
            path,
            reader: crate::source::FileReader::ClaudeCode(_),
            ..
        }) => path,
        _ => panic!("not a Claude Code entry"),
    }
}

fn entry_for<'a>(entries: &'a [SessionFile], fixture: &str) -> &'a SessionFile {
    let path = fixture_root().join(fixture);
    entries
        .iter()
        .find(|entry| transcript_path(entry) == path)
        .unwrap_or_else(|| panic!("{fixture} is not in the catalogue"))
}

fn expected_results() -> Vec<Value> {
    let mut results = Vec::new();
    for entry in fs::read_dir("fixtures/claude-code/expected").expect("expected directory") {
        let path = entry.expect("entry").path();
        if path.file_stem().and_then(|stem| stem.to_str()) != Some("discovery") {
            results.push(
                serde_json::from_str(&fs::read_to_string(path).expect("read")).expect("JSON"),
            );
        }
    }
    results
}

#[test]
fn forks_link_past_copies_without_calls_and_are_not_children() {
    let directory = tempfile::tempdir().unwrap();
    let root = fs::canonicalize(directory.path()).unwrap();
    let project = root.join("-project");
    fs::create_dir(&project).unwrap();
    let fixture = fs::read_to_string("fixtures/claude-code/copied.jsonl").unwrap();
    let rows: Vec<Value> = fixture
        .lines()
        .map(|line| serde_json::from_str(line).unwrap())
        .collect();
    for (id, parent, count) in [
        ("source", None, 4),
        ("bridge", Some("source"), 2),
        ("fork", Some("bridge"), 4),
        ("orphan", Some("missing"), 4),
    ] {
        let text: String = rows[..count]
            .iter()
            .enumerate()
            .map(|(index, row)| {
                let mut row = row.clone();
                row["sessionId"] = id.into();
                row.as_object_mut().unwrap().remove("forkedFrom");
                if index < 2 {
                    if let Some(parent) = parent {
                        row["forkedFrom"] =
                            serde_json::json!({"sessionId": parent, "messageUuid": row["uuid"]});
                    }
                }
                format!("{row}\n")
            })
            .collect();
        fs::write(project.join(format!("{id}.jsonl")), text).unwrap();
    }
    let entries = scan(&claude_only(vec![root]));
    assert_eq!(entries.len(), 3);
    assert!(entries.iter().all(|entry| entry.parent_reference.is_none()));
    let find = |name: &str| {
        entries
            .iter()
            .find(|entry| entry.file_name == format!("{name}.jsonl"))
            .unwrap()
    };
    assert_eq!(
        find("fork").forked_from_reference.as_deref(),
        Some(find("source").id.as_str())
    );
    assert_eq!(find("orphan").forked_from_reference, None);
}

#[test]
fn catalogue_entries_match_the_expected_listings() {
    let entries = scan(&claude_only(vec![fixture_root()]));
    assert_eq!(entries.len(), 17);
    for expected in expected_results() {
        let fixture = expected["fixture"].as_str().expect("fixture");
        let listing = &expected["listing"];
        let entry = entry_for(&entries, fixture);
        assert_eq!(entry.harness, Harness::ClaudeCode);
        if fixture.ends_with("parallel-tools.jsonl") {
            assert_eq!(entry.fallback_id.as_deref(), Some("00000003"));
        } else if fixture.ends_with("agent-a16.jsonl") || fixture.ends_with("simple.jsonl") {
            assert_eq!(entry.fallback_id, None);
        }
        assert_eq!(
            entry.display_name,
            listing["title"].as_str().expect("title"),
            "{fixture}"
        );
        assert_eq!(
            entry.working_directory.as_deref(),
            listing["workingDirectory"].as_str(),
            "{fixture}"
        );
        assert!(entry.started_at.is_some(), "{fixture}");
        assert!(entry.byte_size.is_some_and(|size| size > 0), "{fixture}");
        let kind = match &entry.locator {
            crate::source::SessionLocator::File(crate::source::FileLocator {
                reader: crate::source::FileReader::ClaudeCode(kind),
                ..
            }) => *kind,
            _ => unreachable!(),
        };
        match listing["parentFixture"].as_str() {
            Some(parent) => {
                assert_eq!(kind, FileKind::Subagent, "{fixture}");
                assert_eq!(
                    entry.subagent_type.as_deref(),
                    listing["subagent"]["agentType"].as_str(),
                    "{fixture}"
                );
                assert_eq!(
                    entry.parent_reference.as_deref(),
                    Some(entry_for(&entries, parent).id.as_str()),
                    "{fixture}"
                );
            }
            None => {
                assert_eq!(kind, FileKind::Main, "{fixture}");
                assert_eq!(entry.parent_reference, None, "{fixture}");
                assert_eq!(
                    entry.id,
                    crate::source::claude_code_reference(
                        expected["sessionId"].as_str().expect("id"),
                        None
                    )
                );
            }
        }
    }
    let mut ids: Vec<&str> = entries.iter().map(|entry| entry.id.as_str()).collect();
    ids.sort();
    ids.dedup();
    assert_eq!(ids.len(), entries.len(), "references are unique");
}

#[test]
fn catalogue_dates_and_sorts_by_last_conversation_activity() {
    let directory = tempfile::tempdir().expect("temporary directory");
    let root = fs::canonicalize(directory.path()).expect("root");
    let project = root.join("-project");
    fs::create_dir(&project).expect("project");
    let modified = "2026-11-28T08:33:00Z"
        .parse::<chrono::DateTime<chrono::Utc>>()
        .expect("date");
    for (name, timestamp) in [
        ("older", "2026-10-19T10:00:00Z"),
        ("newer", "2026-11-08T10:00:00Z"),
    ] {
        let path = project.join(format!("{name}.jsonl"));
        fs::write(&path, format!("{{\"type\":\"assistant\",\"sessionId\":\"{name}\",\"uuid\":\"id\",\"timestamp\":\"{timestamp}\"}}\n{{\"type\":\"mode\",\"mode\":\"normal\"}}\n")).expect("write");
        fs::File::options()
            .write(true)
            .open(path)
            .expect("open")
            .set_modified(modified.into())
            .expect("mtime");
    }
    let entries = scan(&claude_only(vec![root]));
    assert_eq!(entries.len(), 2);
    assert_eq!(entries[0].file_name, "newer.jsonl");
    assert_eq!(entries[1].file_name, "older.jsonl");
    for (entry, timestamp) in entries
        .iter()
        .zip(["2026-11-08T10:00:00Z", "2026-10-19T10:00:00Z"])
    {
        assert_eq!(entry.modified_at, Some(timestamp.parse().expect("date")));
        assert_eq!(
            entry.modified_nanos,
            crate::discovery::FileStamp::of(
                &fs::metadata(transcript_path(entry)).expect("metadata")
            )
            .modified_nanos
        );
    }
}

#[test]
fn catalogue_falls_back_to_mtime_without_a_usable_activity_timestamp() {
    let directory = tempfile::tempdir().expect("temporary directory");
    let root = fs::canonicalize(directory.path()).expect("root");
    let project = root.join("-project");
    fs::create_dir(&project).expect("project");
    let modified = "2026-11-28T08:33:00Z"
        .parse::<chrono::DateTime<chrono::Utc>>()
        .expect("date");
    for (name, fields) in [
        ("missing", ""),
        ("invalid", ",\"uuid\":\"last\",\"timestamp\":\"invalid\""),
    ] {
        let path = project.join(format!("{name}.jsonl"));
        fs::write(
            &path,
            format!("{{\"type\":\"assistant\",\"sessionId\":\"{name}\"{fields}}}\n"),
        )
        .expect("write");
        fs::File::options()
            .write(true)
            .open(path)
            .expect("open")
            .set_modified(modified.into())
            .expect("mtime");
    }
    let entries = scan(&claude_only(vec![root]));
    assert_eq!(entries.len(), 2);
    assert!(entries
        .iter()
        .all(|entry| entry.modified_at == Some(modified)));
}

#[test]
fn catalogue_json_has_no_local_paths() {
    let entries = scan(&claude_only(vec![fixture_root()]));
    let json = serde_json::to_value(entry_for(&entries, "-synthetic-project/simple.jsonl"))
        .expect("listing");
    assert_eq!(json["harness"], "claude-code");
    assert!(json.get("path").is_none());
    assert!(json.get("locator").is_none());
    assert!(json.get("subagentType").is_none());
    assert!(json["id"].as_str().expect("id").starts_with("claude-code-"));
    assert!(!json.to_string().contains("fixtures"));
}

#[test]
fn a_repeated_root_does_not_list_a_transcript_twice() {
    let root = fixture_root();
    let entries = scan(&claude_only(vec![root.clone(), root]));
    assert_eq!(entries.len(), 17);
}

#[test]
fn a_transcript_is_listed_once_it_has_a_response() {
    let directory = tempfile::tempdir().expect("temporary directory");
    let root = fs::canonicalize(directory.path())
        .expect("root")
        .join("projects");
    fs::create_dir_all(root.join("-project")).expect("project");
    let transcript =
        fs::read_to_string("fixtures/claude-code/projects/-synthetic-project/simple.jsonl")
            .expect("fixture");
    let (responses, prompts): (Vec<_>, Vec<_>) = transcript
        .lines()
        .partition(|line| line.contains("\"type\":\"assistant\""));
    assert!(!responses.is_empty());
    let path = root.join("-project/simple.jsonl");
    fs::write(&path, prompts.join("\n") + "\n").expect("prompts");
    let scanner = MixedScanner::new(
        &claude_only(vec![root]),
        Arc::new(watcher::WatchSignals::default()),
    );
    let scan = || {
        scanner
            .scan(Arc::new(AtomicBool::new(false)))
            .expect("scan")
    };
    assert!(scan().is_empty());
    fs::write(&path, transcript).expect("transcript");
    assert_eq!(scan().len(), 1);
}

#[test]
fn a_removed_root_empties_its_entries_and_other_sources_are_kept() {
    let directory = tempfile::tempdir().expect("temporary directory");
    let root = fs::canonicalize(directory.path())
        .expect("root")
        .join("projects");
    fs::create_dir_all(root.join("-project")).expect("project");
    fs::copy(
        "fixtures/claude-code/projects/-synthetic-project/simple.jsonl",
        root.join("-project/simple.jsonl"),
    )
    .expect("copy");
    let mut sources = claude_only(vec![root.clone()]);
    sources.pi_roots = vec![fs::canonicalize("fixtures/pi").expect("Pi fixtures")];
    let scanner = MixedScanner::new(&sources, Arc::new(watcher::WatchSignals::default()));
    let first = scanner
        .scan(Arc::new(AtomicBool::new(false)))
        .expect("first");
    assert_eq!(
        first
            .iter()
            .filter(|entry| entry.harness == Harness::ClaudeCode)
            .count(),
        1
    );
    assert!(first.iter().any(|entry| entry.harness == Harness::Pi));
    fs::remove_dir_all(&root).expect("remove root");
    let second = scanner
        .scan(Arc::new(AtomicBool::new(false)))
        .expect("second");
    assert_eq!(
        second
            .iter()
            .filter(|entry| entry.harness == Harness::ClaudeCode)
            .count(),
        0
    );
    assert!(second.iter().any(|entry| entry.harness == Harness::Pi));
}

#[test]
fn claude_code_defaults_follow_the_config_directory_unless_disabled() {
    let directory = tempfile::tempdir().expect("temporary directory");
    let home = directory.path().join("home");
    let data = directory.path().join("data");
    let configured = directory.path().join("configured");
    let default_projects = home.join(".claude").join("projects");
    fs::create_dir_all(&default_projects).expect("default root");
    fs::create_dir_all(configured.join("projects")).expect("configured root");
    let canonical = |path: PathBuf| fs::canonicalize(path).expect("canonical");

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
    .expect("default Claude Code root");
    assert_eq!(defaults.claude_roots, vec![canonical(default_projects)]);

    let from_config = SourceSet::configured(
        super::SourceArgs::default(),
        &super::sources::default_pi_roots(&home, |_| None),
        &home,
        &data,
        Some(&configured),
        &[],
        None,
        None,
        None,
    )
    .expect("CLAUDE_CONFIG_DIR root");
    assert_eq!(
        from_config.claude_roots,
        vec![canonical(configured.join("projects"))]
    );

    let pi = fs::canonicalize("fixtures/pi").expect("Pi fixtures");
    let pi_only = SourceSet::configured(
        super::SourceArgs {
            pi_root: vec![pi.clone()],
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
    .expect("Pi only");
    assert!(pi_only.claude_roots.is_empty());

    let explicit = SourceSet::configured(
        super::SourceArgs {
            pi_root: vec![pi],
            no_default_sources: true,
            claude_root: vec![fixture_root()],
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
    .expect("Pi and explicit Claude Code");
    assert_eq!(explicit.claude_roots, vec![fixture_root()]);

    assert!(SourceSet::configured(
        super::SourceArgs {
            claude_root: vec![directory.path().join("missing")],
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

    let empty_home = directory.path().join("empty-home");
    let empty = SourceSet::configured(
        super::SourceArgs::default(),
        &super::sources::default_pi_roots(&empty_home, |_| None),
        &empty_home,
        &data,
        None,
        &[],
        None,
        None,
        None,
    )
    .expect("a missing default location is not an error");
    assert!(empty.claude_roots.is_empty());
    let text = super::sources::empty_state_text(&empty.searched);
    assert!(text.contains("--claude-root"));
    let projects = empty_home.join(".claude").join("projects");
    assert!(text.contains(&projects.display().to_string()), "{text}");
}

#[tokio::test]
async fn sessions_are_listed_and_analysed_with_a_coverage_notice() {
    let entries = scan(&claude_only(vec![fixture_root()]));
    let id = entry_for(&entries, "-synthetic-project/simple.jsonl")
        .id
        .clone();
    let (live_state, _) = watch::channel(LiveState {
        generation: "0".repeat(32),
        revision: 0,
        availability: LiveAvailability::Active,
    });
    let (shutdown, _) = watch::channel(false);
    let (controls, _) = mpsc::channel(32);
    let app = router(AppState {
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
        config: AnalysisConfig {
            tokenization: TokenizationPolicy::Heuristic,
            perf_diagnostics: false,
        },
        analysis: Arc::new(AnalysisService::new(Arc::new(execute_analysis))),
    });
    let get = |uri: String| {
        Request::builder()
            .uri(uri)
            .body(Body::empty())
            .expect("request")
    };

    let listing = app
        .clone()
        .oneshot(get("/api/sessions".into()))
        .await
        .expect("listing");
    assert_eq!(listing.status(), StatusCode::OK);
    let json: Value = serde_json::from_slice(
        &to_bytes(listing.into_body(), usize::MAX)
            .await
            .expect("body"),
    )
    .expect("JSON");
    assert!(json.to_string().contains(&id));

    let analysis = app
        .oneshot(get(format!("/api/sessions/{id}/analysis")))
        .await
        .expect("analysis");
    assert_eq!(analysis.status(), StatusCode::OK);
    let json: Value = serde_json::from_slice(
        &to_bytes(analysis.into_body(), usize::MAX)
            .await
            .expect("body"),
    )
    .expect("JSON");
    assert_eq!(json["session"]["source"], "claude-code");
    assert_eq!(json["reconstruction"]["status"], "partial");
    let codes = json["reconstruction"]["explanationCodes"].to_string();
    assert!(codes.contains("missingHistoricalSystemPrompt"));
    assert_eq!(json["modelCalls"].as_array().expect("calls").len(), 1);
}

#[test]
fn claude_code_cache_keys_and_etags_differ_from_pi_keys_for_the_same_file() {
    let path = fixture_root().join("-synthetic-project/simple.jsonl");
    let config = AnalysisConfig {
        tokenization: TokenizationPolicy::Heuristic,
        perf_diagnostics: false,
    };
    let pi = pi_analysis_cache_key(&path, config).expect("Pi key");
    assert_eq!(pi.identity.reader, crate::source::FileReader::Pi);
    let mut claude_code = pi.clone();
    claude_code.identity.reader = crate::source::FileReader::ClaudeCode(FileKind::Main);
    assert_ne!(
        etag_for_key(&analysis::AnalysisCacheKey::File(pi.clone())),
        etag_for_key(&analysis::AnalysisCacheKey::File(claude_code.clone()))
    );
    let mut subagent = pi.clone();
    subagent.identity.reader = crate::source::FileReader::ClaudeCode(FileKind::Subagent);
    assert_ne!(
        etag_for_key(&analysis::AnalysisCacheKey::File(claude_code.clone())),
        etag_for_key(&analysis::AnalysisCacheKey::File(subagent.clone()))
    );
}

#[test]
fn an_agent_tool_result_links_the_subagent_it_started() {
    let entries = scan(&claude_only(vec![fixture_root()]));
    let parent = entry_for(&entries, "-synthetic-project/subagent-parent.jsonl");
    let child = entry_for(
        &entries,
        "-synthetic-project/subagent-parent/subagents/agent-a16.jsonl",
    );
    let loaded = crate::source::load(&parent.locator, None).expect("parent loads");
    let result = loaded
        .normalized
        .context_items
        .iter()
        .find(|item| item.source_tool_call_id.as_deref() == Some("toolu_s16_agent"))
        .expect("Agent tool result");
    assert_eq!(
        result.metadata.get("childSession"),
        Some(&child.id),
        "the link uses the subagent's catalogue reference"
    );
}
