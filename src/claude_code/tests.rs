use super::reconstruct::tool_action;
use crate::discovery::DiscoveryError;
use crate::source::{FileReader, LoadedSession};

use super::{
    discovery::{find_files, read_listing, ListingCache, TranscriptFile},
    FileKind,
};
use crate::domain::{Harness, Limitation, ToolAction};
use serde_json::{json, Value};
use std::{
    fs,
    io::Write,
    path::{Path, PathBuf},
    sync::atomic::AtomicBool,
};

fn fixture_root() -> PathBuf {
    fs::canonicalize("fixtures/claude-code/projects").expect("fixture root")
}

fn expected(name: &str) -> Value {
    let text = fs::read_to_string(format!("fixtures/claude-code/expected/{name}.json"))
        .expect("expected result");
    serde_json::from_str(&text).expect("expected JSON")
}

fn relative(root: &Path, file: &TranscriptFile) -> String {
    // Fixture names use `/` on every platform.
    file.path
        .strip_prefix(root)
        .expect("inside root")
        .components()
        .map(|component| component.as_os_str().to_string_lossy())
        .collect::<Vec<_>>()
        .join("/")
}

fn strings(value: &Value) -> Vec<String> {
    value
        .as_array()
        .expect("array")
        .iter()
        .map(|item| item.as_str().expect("string").to_owned())
        .collect()
}

#[test]
fn discovery_finds_main_sessions_and_subagents_and_nothing_else() {
    let root = fixture_root();
    let files = find_files(&root, None).expect("discovery");
    let of_kind = |kind| {
        let mut paths: Vec<String> = files
            .iter()
            .filter(|file| file.kind == kind)
            .map(|file| relative(&root, file))
            .collect();
        paths.sort();
        paths
    };
    let discovery = expected("discovery");
    let mut sessions = strings(&discovery["sessions"]);
    sessions.sort();
    assert_eq!(of_kind(FileKind::Main), sessions);
    assert_eq!(
        of_kind(FileKind::Subagent),
        strings(&discovery["subagents"])
    );
    for ignored in strings(&discovery["ignored"]) {
        assert!(files.iter().all(|file| relative(&root, file) != ignored));
    }
}

#[test]
fn listings_read_session_identity_titles_and_working_directory() {
    let root = fixture_root();
    let files = find_files(&root, None).expect("discovery");
    let entries = fs::read_dir("fixtures/claude-code/expected").expect("expected directory");
    let mut checked = 0;
    for entry in entries {
        let path = entry.expect("entry").path();
        if path.file_stem().and_then(|stem| stem.to_str()) == Some("discovery") {
            continue;
        }
        let expected: Value =
            serde_json::from_str(&fs::read_to_string(&path).expect("read")).expect("JSON");
        let fixture = expected["fixture"].as_str().expect("fixture");
        let file = files
            .iter()
            .find(|file| relative(&root, file) == fixture)
            .unwrap_or_else(|| panic!("{fixture} was not discovered"));
        let listing = read_listing(file).expect("listing");
        assert_eq!(
            listing.session_id.as_deref(),
            expected["sessionId"].as_str(),
            "{fixture}"
        );
        assert_eq!(
            listing.working_directory.as_deref(),
            expected["listing"]["workingDirectory"].as_str(),
            "{fixture}"
        );
        assert!(listing.started_at.is_some(), "{fixture}");
        let subagent = &expected["listing"]["subagent"];
        if subagent.is_object() {
            let metadata = listing.subagent.as_ref().expect("subagent metadata");
            assert_eq!(listing.agent_id.as_deref(), subagent["agentId"].as_str());
            assert_eq!(
                metadata.agent_type.as_deref(),
                subagent["agentType"].as_str()
            );
            assert_eq!(
                metadata.parent_tool_use_id.as_deref(),
                subagent["parentToolUseId"].as_str()
            );
        } else {
            assert!(listing.subagent.is_none(), "{fixture}");
        }
        checked += 1;
    }
    assert_eq!(checked, 17);
}

#[test]
fn a_custom_title_wins_over_a_later_generated_title() {
    let root = fixture_root();
    let files = find_files(&root, None).expect("discovery");
    let simple = files
        .iter()
        .find(|file| file.path.ends_with("simple.jsonl"))
        .expect("simple fixture");
    assert_eq!(
        read_listing(simple).expect("listing").title.as_deref(),
        Some("Synthetic greeting")
    );
}

#[cfg(unix)]
#[test]
fn symbolic_links_are_not_followed() {
    let directory = tempfile::tempdir().expect("temporary directory");
    let root = fs::canonicalize(directory.path()).expect("root");
    let project = root.join("-project");
    fs::create_dir(&project).expect("project");
    let simple = fs::canonicalize("fixtures/claude-code/projects/-synthetic-project/simple.jsonl")
        .expect("fixture");
    std::os::unix::fs::symlink(&simple, project.join("linked.jsonl")).expect("file link");
    std::os::unix::fs::symlink(
        fs::canonicalize("fixtures/claude-code/projects/-synthetic-project").expect("fixture"),
        root.join("-linked-project"),
    )
    .expect("directory link");
    fs::copy(&simple, project.join("real.jsonl")).expect("copy");
    let files = find_files(&root, None).expect("discovery");
    assert_eq!(files.len(), 1);
    assert!(files[0].path.ends_with("-project/real.jsonl"));
}

#[test]
fn discovery_can_be_cancelled_and_a_missing_root_reads_as_empty() {
    let cancelled = AtomicBool::new(true);
    assert!(matches!(
        find_files(&fixture_root(), Some(&cancelled)),
        Err(DiscoveryError::Cancelled)
    ));
    let directory = tempfile::tempdir().expect("temporary directory");
    assert!(find_files(&directory.path().join("missing"), None)
        .expect("missing root")
        .is_empty());
}

fn activity_listing(bytes: &[u8]) -> super::discovery::Listing {
    let directory = tempfile::tempdir().expect("temporary directory");
    let root = fs::canonicalize(directory.path()).expect("root");
    let project = root.join("-project");
    fs::create_dir(&project).expect("project");
    fs::write(project.join("session.jsonl"), bytes).expect("transcript");
    read_listing(&find_files(&root, None).expect("discovery")[0]).expect("listing")
}

#[test]
fn last_activity_ignores_trailing_state_and_nested_timestamps() {
    let transcript = concat!(
        "{\"uuid\":\"first\",\"timestamp\":\"2026-10-19T10:00:00Z\"}\n",
        "{\"uuid\":\"last\",\"timestamp\":\"2026-11-08T10:00:00Z\"}\n",
        "{\"type\":\"last-prompt\",\"lastPrompt\":\"hello\"}\n",
        "{\"type\":\"ai-title\",\"aiTitle\":\"Title\"}\n",
        "{\"type\":\"mode\",\"mode\":\"normal\"}\n",
        "{\"type\":\"permission-mode\",\"permissionMode\":\"auto\"}\n",
        "{\"type\":\"atis-latch\",\"atis\":\"\"}\n",
        "{\"type\":\"queue-operation\",\"timestamp\":\"2026-11-28T08:33:00Z\"}\n",
        "{\"type\":\"file-history-snapshot\",\"uuid\":\"snapshot\",\"snapshot\":{\"timestamp\":\"2026-11-28T08:33:00Z\"}}\n"
    );
    let listing = activity_listing(transcript.as_bytes());
    assert_eq!(listing.started_at.as_deref(), Some("2026-10-19T10:00:00Z"));
    assert_eq!(
        listing.last_activity_at.as_deref(),
        Some("2026-11-08T10:00:00Z")
    );
}

#[test]
fn last_activity_skips_an_unfinished_last_line_and_invalid_utf8() {
    let mut transcript = b"{\"uuid\":\"last\",\"timestamp\":\"2026-11-08T10:00:00Z\"}\n".to_vec();
    transcript.extend_from_slice(b"\xff\n{\"uuid\":\"unfinished\",\"timestamp\":\"later\"");
    assert_eq!(
        activity_listing(&transcript).last_activity_at.as_deref(),
        Some("2026-11-08T10:00:00Z")
    );
}

#[test]
fn last_activity_reads_a_record_across_multiple_chunks() {
    let record = serde_json::json!({
        "uuid": "last", "timestamp": "2026-11-08T10:00:00Z",
        "content": "x".repeat(super::discovery::ACTIVITY_CHUNK_BYTES * 3)
    });
    for suffix in ["", "\n", "\n{\"type\":\"mode\"}\n"] {
        let transcript =
            format!("{{\"uuid\":\"first\",\"timestamp\":\"earlier\"}}\n{record}{suffix}");
        assert_eq!(
            activity_listing(transcript.as_bytes())
                .last_activity_at
                .as_deref(),
            Some("2026-11-08T10:00:00Z")
        );
    }
}

#[test]
fn last_activity_is_absent_without_conversation_records() {
    for transcript in ["", "\n", "{\"timestamp\":\"2026-11-08T10:00:00Z\"}\n{\"uuid\":12,\"timestamp\":\"later\"}\n{\"uuid\":\"id\",\"timestamp\":12}"] {
        assert_eq!(activity_listing(transcript.as_bytes()).last_activity_at, None);
    }
}

#[test]
fn listing_cache_reads_a_transcript_again_only_after_it_changes() {
    let directory = tempfile::tempdir().expect("temporary directory");
    let root = fs::canonicalize(directory.path()).expect("root");
    let project = root.join("-project");
    fs::create_dir(&project).expect("project");
    let path = project.join("session.jsonl");
    fs::copy(
        "fixtures/claude-code/projects/-synthetic-project/split-response.jsonl",
        &path,
    )
    .expect("copy");
    let mut cache = ListingCache::default();
    let find = || find_files(&root, None).expect("discovery");
    let first = cache
        .listing(&find()[0], read_listing)
        .expect("listing")
        .expect("present");
    let second = cache
        .listing(&find()[0], read_listing)
        .expect("listing")
        .expect("present");
    assert_eq!(first, second);
    assert_eq!(cache.reads, 1);
    assert!(first.title.is_none());

    let mut file = fs::OpenOptions::new()
        .append(true)
        .open(&path)
        .expect("open");
    writeln!(
        file,
        r#"{{"type":"ai-title","aiTitle":"Reading notes","sessionId":"00000002-0000-4000-8000-000000000000"}}"#
    )
    .expect("append");
    drop(file);
    let files = find();
    let third = cache
        .listing(&files[0], read_listing)
        .expect("listing")
        .expect("present");
    assert_eq!(cache.reads, 2);
    assert_eq!(third.title.as_deref(), Some("Reading notes"));

    fs::remove_file(&path).expect("remove");
    cache.retain(&find());
    assert_eq!(
        cache.listing(&files[0], read_listing).expect("removed"),
        None
    );
}

#[test]
fn a_subagent_without_metadata_or_records_falls_back_to_its_file_name() {
    let directory = tempfile::tempdir().expect("temporary directory");
    let root = fs::canonicalize(directory.path()).expect("root");
    let subagents = root.join("-project/session/subagents");
    fs::create_dir_all(&subagents).expect("subagents");
    fs::write(subagents.join("agent-b7.jsonl"), "").expect("empty transcript");
    let files = find_files(&root, None).expect("discovery");
    assert_eq!(files.len(), 1);
    assert_eq!(files[0].kind, FileKind::Subagent);
    let listing = read_listing(&files[0]).expect("listing");
    assert_eq!(listing.agent_id.as_deref(), Some("b7"));
    assert_eq!(listing.session_id, None);
    assert_eq!(listing.subagent, Some(Default::default()));
}

fn item_key(id: &str) -> String {
    id.strip_prefix("claude-code:")
        .unwrap_or_else(|| panic!("unexpected item id {id}"))
        .to_owned()
}

fn expected_fixtures() -> Vec<(String, Value)> {
    let mut results = Vec::new();
    for entry in fs::read_dir("fixtures/claude-code/expected").expect("expected directory") {
        let path = entry.expect("entry").path();
        let name = path
            .file_stem()
            .and_then(|stem| stem.to_str())
            .expect("name")
            .to_owned();
        if name != "discovery" {
            let value = serde_json::from_str(&fs::read_to_string(&path).expect("read"))
                .expect("expected JSON");
            results.push((name, value));
        }
    }
    results.sort_by(|left, right| left.0.cmp(&right.0));
    results
}

fn fixture_kind(expected: &Value) -> FileKind {
    if expected["listing"]["kind"] == "subagent" {
        FileKind::Subagent
    } else {
        FileKind::Main
    }
}

#[test]
fn active_branches_match_the_expected_results() {
    assert_eq!(expected_fixtures().len(), 17);
    for (name, expected) in expected_fixtures() {
        let path = fixture_root().join(expected["fixture"].as_str().expect("fixture"));
        let records = super::records::parse(std::io::BufReader::new(
            fs::File::open(path).expect("fixture"),
        ))
        .expect("records");
        let branch: Vec<&str> = super::branch::select(&records)
            .expect("branch")
            .indexes
            .into_iter()
            .map(|index| records[index].uuid().expect("uuid"))
            .collect();
        assert_eq!(branch, strings(&expected["branch"]), "{name}");
    }
}

#[test]
fn calls_context_and_compactions_match_the_expected_results() {
    assert_eq!(expected_fixtures().len(), 17);
    for (name, expected) in expected_fixtures() {
        let path = fixture_root().join(expected["fixture"].as_str().expect("fixture"));
        let loaded = FileReader::ClaudeCode(fixture_kind(&expected))
            .load_path(&path)
            .expect("load");
        let session = &loaded.normalized;
        assert_eq!(session.source.kind, Harness::ClaudeCode, "{name}");
        assert_eq!(
            session.working_directory.as_deref(),
            expected["listing"]["workingDirectory"].as_str(),
            "{name}"
        );

        let calls = expected["calls"].as_array().expect("calls");
        assert_eq!(session.model_calls.len(), calls.len(), "{name}: call count");
        for (call, expected) in session.model_calls.iter().zip(calls) {
            let message = expected["message"].as_str().expect("message");
            let label = format!("{name} {message}");
            assert_eq!(call.source_record_id, message, "{label}");
            assert_eq!(
                call.target.model.as_deref(),
                expected["model"].as_str(),
                "{label}"
            );
            assert_eq!(
                call.target.provider.as_deref(),
                Some("anthropic"),
                "{label}"
            );
            assert_eq!(
                call.target.api.as_deref(),
                Some("anthropic-messages"),
                "{label}"
            );
            let usage = &call.reported_usage;
            assert_eq!(
                usage.placeholder.is_some(),
                expected["failed"] == true,
                "{label}"
            );
            if expected["usage"].is_null() {
                assert!(usage.input.is_none() && usage.output.is_none(), "{label}");
            } else {
                let field = |key: &str| expected["usage"][key].as_u64();
                assert_eq!(usage.input, field("input"), "{label} input");
                assert_eq!(usage.cache_read, field("cacheRead"), "{label} cache read");
                assert_eq!(
                    usage.cache_write,
                    field("cacheWrite"),
                    "{label} cache write"
                );
                assert_eq!(
                    usage.cache_write_1h,
                    field("cacheWrite1h"),
                    "{label} 1h write"
                );
                assert_eq!(usage.output, field("output"), "{label} output");
                assert_eq!(usage.recorded_output, field("output"), "{label} recorded");
                assert_eq!(usage.reasoning, field("reasoning"), "{label} reasoning");
            }
            let context: Vec<String> = call
                .context_item_ids
                .iter()
                .map(|id| item_key(id))
                .collect();
            assert_eq!(context, strings(&expected["context"]), "{label} context");
            let tools: Vec<(String, String, bool)> = call
                .tool_calls_after
                .iter()
                .map(|tool| (tool.id.clone(), tool.name.clone(), tool.failed))
                .collect();
            let expected_tools: Vec<(String, String, bool)> = expected["toolCallsAfter"]
                .as_array()
                .expect("tools")
                .iter()
                .map(|tool| {
                    (
                        tool["id"].as_str().expect("id").to_owned(),
                        tool["name"].as_str().expect("name").to_owned(),
                        tool["failed"].as_bool().expect("failed"),
                    )
                })
                .collect();
            assert_eq!(tools, expected_tools, "{label} tools");
        }

        let compactions = expected["compactions"].as_array().expect("compactions");
        assert_eq!(session.compactions.len(), compactions.len(), "{name}");
        for (compaction, expected) in session.compactions.iter().zip(compactions) {
            let before = &session.model_calls[compaction.before_model_call - 1];
            assert_eq!(
                before.source_record_id,
                expected["beforeCall"].as_str().expect("call")
            );
            assert_eq!(
                before.compaction_before.as_ref(),
                Some(&compaction.id),
                "{name}"
            );
            assert_eq!(
                compaction.tokens_before,
                expected["tokensBefore"].as_u64(),
                "{name}"
            );
            assert_eq!(
                item_key(&compaction.summary_item_id),
                expected["summary"],
                "{name}"
            );
            let keys = |ids: &[String]| ids.iter().map(|id| item_key(id)).collect::<Vec<_>>();
            assert_eq!(
                keys(&compaction.retained_item_ids),
                strings(&expected["retained"]),
                "{name}"
            );
            assert_eq!(
                keys(&compaction.source_item_ids),
                strings(&expected["sources"]),
                "{name}"
            );
        }

        let mut limitations: Vec<&str> = loaded
            .limitations
            .iter()
            .map(|limitation| limitation.as_str())
            .collect();
        limitations.sort();
        let mut expected_limitations = strings(&expected["limitations"]);
        expected_limitations.sort();
        assert_eq!(limitations, expected_limitations, "{name} limitations");

        crate::analysis::analyze(
            loaded.normalized,
            crate::analysis::AnalysisConfig {
                tokenization: crate::analysis::TokenizationPolicy::Heuristic,
                perf_diagnostics: false,
            },
        )
        .unwrap_or_else(|error| panic!("{name}: {error}"));
    }
}

fn load_text(text: &str) -> Result<LoadedSession, crate::domain::SourceError> {
    super::load(text.as_bytes(), FileKind::Main, true)
}

const HEADER: &str = r#""sessionId":"s","cwd":"/synthetic","timestamp":"2026-10-01T00:00:00.000Z""#;

fn user(uuid: &str, parent: Option<&str>) -> String {
    let parent = parent.map_or("null".to_owned(), |parent| format!("\"{parent}\""));
    format!(
        r#"{{"type":"user","uuid":"{uuid}","parentUuid":{parent},{HEADER},"message":{{"role":"user","content":"hi"}}}}"#
    )
}

#[test]
fn turn_duration_matches_its_branch_without_requiring_the_marker_on_the_branch() {
    let answer = |id: &str, parent: &str| {
        format!(
            r#"{{"type":"assistant","uuid":"{id}","parentUuid":"{parent}",{HEADER},"message":{{"id":"{id}","role":"assistant","model":"claude-sonnet-4-6","content":[{{"type":"text","text":"Done"}}]}}}}"#
        )
    };
    let marker = |id: &str, parent: &str, ms: u64| {
        format!(
            r#"{{"type":"system","subtype":"turn_duration","uuid":"{id}","parentUuid":"{parent}","durationMs":{ms},{HEADER}}}"#
        )
    };
    let records = [
        user("u1", None),
        answer("unused", "u1"),
        marker("unused-end", "unused", 99_000),
        answer("a1", "u1"),
        marker("end1", "a1", 3000),
        user("u2", Some("a1")),
        answer("a2", "u2"),
        marker("end2", "a2", 2000),
        user("u3", Some("a2")),
        answer("a3", "u3"),
        marker("late-end2", "a2", 9000),
    ];
    let loaded = load_text(&records.join("\n")).expect("turns");
    let turns = &loaded.normalized.turns;
    assert_eq!(turns.len(), 3);
    assert_eq!((turns[0].first_call, turns[0].last_call), (1, 1));
    assert_eq!(turns[0].prompt.as_deref(), Some("hi"));
    assert_eq!(turns[0].duration_ms, Some(3000));
    assert_eq!((turns[1].first_call, turns[1].last_call), (2, 2));
    assert_eq!(turns[1].duration_ms, Some(2000));
    assert_eq!(turns[1].status, None);
    assert!(turns[..2].iter().all(|turn| !turn.duration_estimated));
}

fn turn_test_record(kind: &str, id: &str, parent: Option<&str>, second: u32) -> serde_json::Value {
    serde_json::json!({"type":kind,"uuid":id,"parentUuid":parent,"sessionId":"s","cwd":"/synthetic",
        "timestamp":format!("2026-10-01T00:00:{second:02}.000Z")})
}

fn turn_test_prompt(id: &str, parent: Option<&str>, second: u32) -> serde_json::Value {
    let mut record = turn_test_record("user", id, parent, second);
    record["message"] = serde_json::json!({"role":"user","content":"hi"});
    record
}

fn turn_test_reply(id: &str, parent: &str, second: u32, stop: &str) -> serde_json::Value {
    let mut record = turn_test_record("assistant", id, Some(parent), second);
    let content = if stop == "tool_use" {
        serde_json::json!([{"type":"tool_use","id":"tool","name":"Read","input":{}}])
    } else {
        serde_json::json!([{"type":"text","text":"Done"}])
    };
    record["message"] = serde_json::json!({"id":id,"role":"assistant","model":"claude-sonnet-4-6","stop_reason":stop,"content":content});
    record
}

fn turn_test_marker(id: &str, parent: &str) -> serde_json::Value {
    let mut record = turn_test_record("system", id, Some(parent), 8);
    record["subtype"] = serde_json::json!("turn_duration");
    record["durationMs"] = serde_json::json!(3000);
    record
}

fn turn_test_load(records: &[serde_json::Value]) -> crate::domain::NormalizedSession {
    load_text(
        &records
            .iter()
            .map(ToString::to_string)
            .collect::<Vec<_>>()
            .join("\n"),
    )
    .expect("turns")
    .normalized
}

#[test]
fn a_duration_marker_on_another_branch_does_not_prevent_estimation() {
    let session = turn_test_load(&[
        turn_test_prompt("u1", None, 0),
        turn_test_reply("unused", "u1", 2, "end_turn"),
        turn_test_marker("unused-end", "unused"),
        turn_test_reply("a1", "u1", 4, "end_turn"),
        turn_test_prompt("u2", Some("a1"), 10),
        turn_test_reply("a2", "u2", 16, "stop_sequence"),
    ]);
    assert_eq!(session.turns.len(), 2);
    for (turn, duration) in session.turns.iter().zip([4000, 6000]) {
        assert_eq!(turn.status, Some(crate::domain::TurnStatus::Completed));
        assert_eq!(turn.duration_ms, Some(duration));
        assert!(turn.duration_estimated);
    }
}

#[test]
fn marker_backed_turns_take_their_status_from_the_final_reply() {
    use crate::domain::TurnStatus;
    let mut failure = turn_test_reply("a2", "u2", 13, "end_turn");
    failure["isApiErrorMessage"] = serde_json::json!(true);
    let session = turn_test_load(&[
        turn_test_prompt("u1", None, 0),
        turn_test_reply("a1", "u1", 3, "end_turn"),
        turn_test_marker("end1", "a1"),
        turn_test_prompt("u2", Some("a1"), 10),
        failure,
        turn_test_marker("end2", "a2"),
    ]);
    assert_eq!(session.turns.len(), 2);
    for (turn, status) in session
        .turns
        .iter()
        .zip([TurnStatus::Completed, TurnStatus::Failed])
    {
        assert_eq!(turn.status, Some(status));
        assert_eq!(turn.duration_ms, Some(3000));
        assert!(!turn.duration_estimated);
    }
}

#[test]
fn last_prompt_without_a_reply_has_no_turn() {
    for cli in [false, true] {
        let mut records = vec![
            turn_test_prompt("u1", None, 0),
            turn_test_reply("a1", "u1", 3, "end_turn"),
        ];
        if cli {
            records.push(turn_test_marker("end1", "a1"));
        }
        records.push(turn_test_prompt("u2", Some("a1"), 10));
        let session = turn_test_load(&records);
        assert_eq!(session.turns.len(), 1);
        assert_eq!(
            (session.turns[0].first_call, session.turns[0].last_call),
            (1, 1)
        );
        assert_eq!(session.turns[0].duration_ms, Some(3000));
        assert_eq!(session.turns[0].duration_estimated, !cli);
    }
}

#[test]
fn cli_last_turn_without_a_marker_is_unfinished() {
    let mut result = turn_test_record("user", "r2", Some("a2"), 15);
    result["message"] = serde_json::json!({"role":"user","content":[{"type":"tool_result","tool_use_id":"tool","content":"ok"}]});
    let session = turn_test_load(&[
        turn_test_prompt("u1", None, 0),
        turn_test_reply("a1", "u1", 3, "end_turn"),
        turn_test_marker("end1", "a1"),
        turn_test_prompt("u2", Some("a1"), 10),
        turn_test_reply("a2", "u2", 12, "tool_use"),
        result,
    ]);
    assert_eq!(session.turns.len(), 2);
    let turn = &session.turns[1];
    assert_eq!((turn.first_call, turn.last_call), (2, 2));
    assert_eq!(turn.status, Some(crate::domain::TurnStatus::Unfinished));
    assert!(turn.duration_estimated);
    assert_eq!(turn.duration_ms, Some(5000));
}

#[test]
fn cli_last_turn_with_two_matching_markers_is_omitted() {
    let session = turn_test_load(&[
        turn_test_prompt("u1", None, 0),
        turn_test_reply("a1", "u1", 3, "end_turn"),
        turn_test_marker("end1", "a1"),
        turn_test_marker("end2", "a1"),
    ]);
    assert_eq!(session.model_calls.len(), 1);
    assert!(session.turns.is_empty());
}

#[test]
fn sdk_last_turn_with_an_api_error_is_failed() {
    let mut reply = turn_test_reply("a1", "u1", 3, "stop_sequence");
    reply["isApiErrorMessage"] = serde_json::json!(true);
    let session = turn_test_load(&[turn_test_prompt("u1", None, 0), reply]);
    assert_eq!(session.turns.len(), 1);
    assert_eq!(
        session.turns[0].status,
        Some(crate::domain::TurnStatus::Failed)
    );
}

#[test]
fn sdk_last_turn_with_end_turn_is_completed() {
    let session = turn_test_load(&[
        turn_test_prompt("u1", None, 0),
        turn_test_reply("a1", "u1", 3, "end_turn"),
    ]);
    assert_eq!(session.turns.len(), 1);
    assert_eq!(
        session.turns[0].status,
        Some(crate::domain::TurnStatus::Completed)
    );
}

#[test]
fn turns_are_estimated_from_timestamps_without_duration_records() {
    use crate::domain::TurnStatus;
    // An Agent SDK session: no turn_duration records.
    let at = |second: u32| format!("2026-10-01T00:00:{second:02}.000Z");
    let header = |time: &str| format!(r#""sessionId":"s","cwd":"/synthetic","timestamp":"{time}""#);
    let prompt = |id: &str, parent: &str, second: u32, extra: &str, text: &str| {
        format!(
            r#"{{"type":"user","uuid":"{id}","parentUuid":{parent},{},{extra}"message":{{"role":"user","content":"{text}"}}}}"#,
            header(&at(second))
        )
    };
    let tool_result = |id: &str, parent: &str, second: u32, tool: &str| {
        format!(
            r#"{{"type":"user","uuid":"{id}","parentUuid":"{parent}",{},"message":{{"role":"user","content":[{{"type":"tool_result","tool_use_id":"{tool}","content":"ok"}}]}}}}"#,
            header(&at(second))
        )
    };
    let reply = |id: &str, parent: &str, second: u32, stop: &str, extra: &str| {
        let content = if stop == "tool_use" {
            format!(r#"{{"type":"tool_use","id":"tool-{id}","name":"Read","input":{{}}}}"#)
        } else {
            r#"{"type":"text","text":"Done"}"#.to_owned()
        };
        format!(
            r#"{{"type":"assistant","uuid":"{id}","parentUuid":"{parent}",{},{extra}"message":{{"id":"{id}","role":"assistant","model":"claude-sonnet-4-6","stop_reason":"{stop}","content":[{content}]}}}}"#,
            header(&at(second))
        )
    };
    let records = [
        // Calls 1 and 2 are one turn because the reply continues after the tool call.
        prompt("u1", "null", 0, "", "first"),
        reply("a1", "u1", 2, "tool_use", ""),
        tool_result("r1", "a1", 3, "tool-a1"),
        reply("a2", "r1", 7, "end_turn", ""),
        // A meta message does not start a turn.
        prompt("m1", "\"a2\"", 8, r#""isMeta":true,"#, "meta"),
        // The second prompt is interrupted before a final reply, so call 3 is not in a turn.
        prompt("u2", "\"m1\"", 10, "", "second"),
        reply("a3", "u2", 11, "tool_use", ""),
        tool_result("r3", "a3", 12, "tool-a3"),
        // The background task notification starts its own turn at call 4.
        prompt(
            "u3",
            "\"r3\"",
            20,
            r#""origin":{"kind":"task-notification"},"#,
            "task done",
        ),
        reply("a4", "u3", 25, "end_turn", ""),
        // The API error ends the turn at call 5 with a failed status.
        prompt("u4", "\"a4\"", 30, "", "third"),
        reply(
            "a5",
            "u4",
            31,
            "stop_sequence",
            r#""isApiErrorMessage":true,"#,
        ),
        // Call 6 has a tool result but no final reply, so the turn is unfinished.
        prompt("u5", "\"a5\"", 40, "", "fourth"),
        reply("a6", "u5", 41, "tool_use", ""),
        tool_result("r6", "a6", 44, "tool-a6"),
    ];
    let loaded = load_text(&records.join("\n")).expect("turns");
    let turns = &loaded.normalized.turns;
    let summary: Vec<_> = turns
        .iter()
        .map(|turn| {
            (
                turn.first_call,
                turn.last_call,
                turn.prompt.as_deref(),
                turn.duration_ms,
                turn.status,
            )
        })
        .collect();
    assert_eq!(
        summary,
        [
            (1, 2, Some("first"), Some(7000), Some(TurnStatus::Completed)),
            (
                4,
                4,
                Some("task done"),
                Some(5000),
                Some(TurnStatus::Completed)
            ),
            (5, 5, Some("third"), Some(1000), Some(TurnStatus::Failed)),
            (
                6,
                6,
                Some("fourth"),
                Some(4000),
                Some(TurnStatus::Unfinished)
            ),
        ]
    );
    assert!(turns.iter().all(|turn| turn.duration_estimated));
}

#[test]
fn an_estimated_turn_without_a_prompt_timestamp_has_no_duration() {
    let records = [
        r#"{"type":"user","uuid":"u1","parentUuid":null,"sessionId":"s","cwd":"/synthetic","message":{"role":"user","content":"hi"}}"#,
        r#"{"type":"assistant","uuid":"a1","parentUuid":"u1","sessionId":"s","cwd":"/synthetic","timestamp":"2026-10-01T00:00:05.000Z","message":{"id":"a1","role":"assistant","model":"claude-sonnet-4-6","stop_reason":"end_turn","content":[{"type":"text","text":"Done"}]}}"#,
    ];
    let loaded = load_text(&records.join("\n")).expect("turn");
    let turns = &loaded.normalized.turns;
    assert_eq!(turns.len(), 1);
    assert_eq!(turns[0].duration_ms, None);
    assert!(turns[0].duration_estimated);
}

#[test]
fn tool_references_become_their_own_content_part() {
    use crate::domain::{ContentPart, TokenizationPayload};
    let loaded = FileReader::ClaudeCode(FileKind::Main)
        .load_path(&fixture_root().join("-synthetic-project/content-kinds.jsonl"))
        .expect("content kinds");
    let references: Vec<&str> = loaded
        .normalized
        .context_items
        .iter()
        .filter_map(|item| match &item.payload {
            TokenizationPayload::ToolResult { content, .. } => Some(&content.parts),
            _ => None,
        })
        .flatten()
        .filter_map(|part| match part {
            ContentPart::ToolReference(name) => Some(name.as_str()),
            _ => None,
        })
        .collect();
    assert_eq!(references.len(), 1);
}

/// Claude Code 2.1.287 can point both the logical parent and the preserved tail at a record written
/// after the boundary.
#[test]
fn a_boundary_naming_a_later_record_continues_from_the_record_before_it() {
    let original = fs::read_to_string(fixture_root().join("-synthetic-project/compaction.jsonl"))
        .expect("fixture");
    let rewritten = original
        .replace(
            r#""logicalParentUuid":"s6-s1""#,
            r#""logicalParentUuid":"s6-f1""#,
        )
        .replace(r#""tailUuid":"s6-s1""#, r#""tailUuid":"s6-f1""#)
        .replace(
            r#""uuids":["s6-u2","s6-a3","s6-t2","s6-s1"]"#,
            r#""uuids":["s6-u2","s6-a3","s6-t2","s6-s1","s6-f1"]"#,
        );
    assert_eq!(
        rewritten.matches("s6-f1").count(),
        original.matches("s6-f1").count() + 3
    );
    let before = load_text(&original).expect("original");
    let after = load_text(&rewritten).expect("rewritten");
    assert_eq!(after.stats.selected_records, before.stats.selected_records);
    assert!(after
        .limitations
        .contains(&Limitation::RepairedCompactionLink));
    assert!(!before
        .limitations
        .contains(&Limitation::RepairedCompactionLink));
    assert!(!after
        .limitations
        .contains(&Limitation::UnverifiedCompactionRetention));
    let summary = |loaded: &LoadedSession| {
        let compaction = &loaded.normalized.compactions[0];
        (
            compaction.retained_item_ids.clone(),
            compaction.source_item_ids.clone(),
            loaded.normalized.model_calls.len(),
        )
    };
    assert_eq!(summary(&after), summary(&before));
    let looped = format!("{}\n{}\n", user("a", Some("b")), user("b", Some("a")));
    assert!(load_text(&looped).is_err());
}

/// Claude Code 2.1.304 can name a logical parent that is missing from the file.
#[test]
fn a_boundary_naming_a_missing_record_continues_from_the_record_before_it() {
    let original = fs::read_to_string(fixture_root().join("-synthetic-project/compaction.jsonl"))
        .expect("fixture");
    let rewritten = original.replace(
        r#""logicalParentUuid":"s6-s1""#,
        r#""logicalParentUuid":"not-written""#,
    );
    assert_ne!(rewritten, original);
    let before = load_text(&original).expect("original");
    let after = load_text(&rewritten).expect("rewritten");
    assert_eq!(after.stats.selected_records, before.stats.selected_records);
    assert!(after
        .limitations
        .contains(&Limitation::RepairedCompactionLink));
    let summary = |loaded: &LoadedSession| {
        let compaction = &loaded.normalized.compactions[0];
        (
            compaction.retained_item_ids.clone(),
            compaction.source_item_ids.clone(),
            loaded.normalized.model_calls.len(),
        )
    };
    assert_eq!(summary(&after), summary(&before));
}

#[test]
fn invalid_graphs_are_rejected() {
    use crate::domain::SourceError::InvalidStructure;
    let cases = [
        format!("{}\n{}\n", user("a", None), user("a", None)),
        format!("{}\n", user("a", Some("missing"))),
        format!("{}\n{}\n", user("a", Some("b")), user("b", Some("a"))),
        format!("{}\n", user("a", Some("a"))),
        "{\"type\":\"mode\",\"mode\":\"normal\",\"sessionId\":\"s\"}\n".to_owned(),
    ];
    for case in cases {
        assert!(
            matches!(load_text(&case), Err(InvalidStructure(_))),
            "{case}"
        );
    }
}

#[test]
fn malformed_lines_and_unsafe_counters_are_rejected() {
    use crate::domain::SourceError;
    let error = load_text(&format!(
        "{}\nnot json\n{}\n",
        user("a", None),
        user("b", Some("a"))
    ))
    .expect_err("invalid JSON");
    assert!(matches!(error, SourceError::Json { line: 2, .. }));
    let unsafe_usage = format!(
        "{}\n{{\"type\":\"assistant\",\"uuid\":\"b\",\"parentUuid\":\"a\",{HEADER},\"message\":{{\"id\":\"m\",\"model\":\"claude-opus-5-5\",\"content\":[],\"usage\":{{\"input_tokens\":9007199254740992}}}}}}\n",
        user("a", None)
    );
    assert!(matches!(
        load_text(&unsafe_usage),
        Err(SourceError::UnsafeInteger { .. })
    ));
}

#[test]
fn labels_name_tools_commands_and_attachments() {
    let label = |fixture: &str, item: &str| {
        let loaded = FileReader::ClaudeCode(FileKind::Main)
            .load_path(&fixture_root().join(fixture))
            .expect("load");
        loaded
            .normalized
            .context_items
            .iter()
            .find(|candidate| item_key(&candidate.id) == item)
            .unwrap_or_else(|| panic!("{item} not found"))
            .label
            .clone()
    };
    let split = "-synthetic-project/split-response.jsonl";
    assert_eq!(label(split, "user:s2-u1"), "User · Read the notes file.");
    assert_eq!(
        label(split, "assistant:msg_s2_1"),
        "Assistant · Reading it now."
    );
    assert_eq!(label(split, "tool:toolu_s2_1"), "Read result · notes.txt");
    assert_eq!(label(split, "tool:toolu_s2_2"), "Bash result · ls");
    let parallel = "-synthetic-project/parallel-tools.jsonl";
    assert_eq!(
        label(parallel, "assistant:msg_s3_1"),
        "Assistant · Read, Read"
    );
    assert_eq!(label(parallel, "tool:toolu_s3_c"), "Grep result · alpha");
    let attachments = "-synthetic-project/attachments.jsonl";
    assert_eq!(label(attachments, "attachment:s8-e1"), "Environment");
    assert_eq!(
        label(attachments, "attachment:s8-q1"),
        "Queued notification"
    );
    assert_eq!(label(attachments, "meta:s8-v1"), "Command caveat");
    assert_eq!(label(attachments, "user:s8-c1"), "Command · /model");
    assert_eq!(label(attachments, "user:s8-o1"), "Command output");
    let content = "-synthetic-project/content-kinds.jsonl";
    assert_eq!(
        label(content, "user:s11-u1"),
        "User · What is in this picture?"
    );
    let compaction = "-synthetic-project/compaction.jsonl";
    assert_eq!(label(compaction, "summary:s6-c1"), "Compaction summary");
    assert_eq!(label(compaction, "attachment:s6-f1"), "File · one.txt");
}

#[test]
fn claude_code_calls_are_priced_at_the_api_rate() {
    use crate::analysis::{analyze, AnalysisConfig, TokenizationPolicy};
    let loaded = FileReader::ClaudeCode(FileKind::Main)
        .load_path(&fixture_root().join("-synthetic-project/compaction.jsonl"))
        .expect("load");
    let subscription = analyze(
        loaded.normalized,
        AnalysisConfig {
            tokenization: TokenizationPolicy::Heuristic,
            perf_diagnostics: false,
        },
    )
    .expect("analysis");
    for call in &subscription.model_calls {
        let cost = &call.cost_assessment;
        assert_eq!(cost.kind, "apiEquivalent");
        assert_eq!(cost.billing_mode, Some("subscription"));
        assert_eq!(cost.classification_rule, "billingModeTable");
        assert!(cost.amount.is_some_and(|amount| amount > 0.0));
        assert_eq!(cost.recorded_by_harness, None);
    }
    // msg_s6_1 wrote 400 tokens with a one-hour lifetime, which cost twice the
    // input rate rather than the five-minute write rate (claude-opus-5-5: $4 input,
    // $20 output, $5 cache write per million).
    let first = subscription.model_calls[0]
        .cost_assessment
        .amount
        .expect("amount");
    let expected = (5.0 * 4.0 + 400.0 * 8.0 + 25.0 * 20.0) / 1_000_000.0;
    assert!((first - expected).abs() < 1e-12, "{first} != {expected}");
}

#[test]
fn thinking_is_sized_by_reported_reasoning_for_the_model_that_produced_it() {
    use crate::domain::{ContextItemKind, TokenizationPayload};
    let loaded = FileReader::ClaudeCode(FileKind::Main)
        .load_path(&fixture_root().join("-synthetic-project/split-response.jsonl"))
        .expect("load");
    let thinking = loaded
        .normalized
        .context_items
        .iter()
        .find(|item| item.kind == ContextItemKind::Thinking)
        .expect("thinking item");
    assert_eq!(thinking.label, "Thinking · 7 reported tokens");
    assert!(matches!(
        thinking.payload,
        TokenizationPayload::ReportedThinking { tokens: 7, .. }
    ));
    let response = loaded
        .normalized
        .context_items
        .iter()
        .find(|item| item.id.as_ref() == "claude-code:assistant:msg_s2_1")
        .expect("response");
    assert!(matches!(
        response.payload,
        TokenizationPayload::AssistantMessage {
            thinking_reported: true,
            ..
        }
    ));
    let analysis = crate::analysis::analyze(
        loaded.normalized,
        crate::analysis::AnalysisConfig {
            tokenization: crate::analysis::TokenizationPolicy::Auto,
            perf_diagnostics: false,
        },
    )
    .expect("analysis");
    let item = analysis
        .context_items
        .iter()
        .find(|item| item.kind == "thinking")
        .expect("thinking in the analysis");
    assert_eq!(item.token_estimates.len(), 1);
    assert_eq!(item.token_estimates[0].tokens, Some(7));
    assert_eq!(item.token_estimates[0].method, "reportedUsage");
}

#[test]
fn compactions_record_their_trigger_rule_duration_and_figures() {
    use crate::domain::{CompactionRule, CompactionTrigger};
    let details = |name: &str| {
        let path = fixture_root().join(format!("-synthetic-project/{name}.jsonl"));
        FileReader::ClaudeCode(FileKind::Main)
            .load_path(&path)
            .expect("fixture")
            .normalized
            .compactions[0]
            .details
            .clone()
    };
    let manual = details("compaction");
    assert_eq!(manual.trigger, Some(CompactionTrigger::Manual));
    assert_eq!(manual.rule, Some(CompactionRule::PreservedSegment));
    assert_eq!(manual.duration_ms, Some(30_000));
    assert_eq!(manual.messages_kept, Some(4));
    assert_eq!(manual.tokens_after, Some(4_000));
    assert_eq!(manual.instructions, None);
    assert_eq!(manual.summary_call, None);

    let legacy = details("compaction-legacy");
    assert_eq!(legacy.trigger, Some(CompactionTrigger::Automatic));
    assert_eq!(legacy.rule, Some(CompactionRule::SummaryOnly));
    assert_eq!(legacy.duration_ms, None);
    assert_eq!(legacy.tokens_after, None);
}

#[test]
fn a_manual_compaction_reads_its_focus_text_from_the_queued_command() {
    let source = fixture_root().join("-synthetic-project/compaction.jsonl");
    let text = fs::read_to_string(&source).expect("fixture");
    let mut lines: Vec<String> = text.lines().map(str::to_owned).collect();
    let boundary = lines
        .iter()
        .position(|line| line.contains("\"compact_boundary\""))
        .expect("boundary");
    lines.insert(
        boundary,
        r#"{"type":"queue-operation","operation":"enqueue","content":"/compact keep the open questions"}"#
            .to_owned(),
    );
    let directory = tempfile::tempdir().expect("temporary directory");
    let path = directory.path().join("focus.jsonl");
    fs::write(&path, lines.join("\n") + "\n").expect("transcript");
    let session = FileReader::ClaudeCode(FileKind::Main)
        .load_path(&path)
        .expect("transcript")
        .normalized;
    assert_eq!(
        session.compactions[0].details.instructions.as_deref(),
        Some("keep the open questions")
    );
}

#[test]
fn recognises_claude_code_tool_actions() {
    assert_eq!(
        tool_action("Bash", &json!({"command": " pwd\n"})),
        Some(ToolAction::Shell {
            command: " pwd\n".into()
        })
    );
    assert_eq!(
        tool_action("Read", &json!({"file_path": "/tmp/file"})),
        Some(ToolAction::ReadFile {
            path: "/tmp/file".into()
        })
    );
    for (name, key) in [
        ("Write", "file_path"),
        ("Edit", "file_path"),
        ("NotebookEdit", "notebook_path"),
    ] {
        assert_eq!(
            tool_action(name, &json!({(key): "/tmp/file"})),
            Some(ToolAction::EditFile {
                path: "/tmp/file".into()
            })
        );
    }
    assert_eq!(tool_action("mcp__bash", &json!({"command": "pwd"})), None);
}

#[test]
fn listing_first_prompt_skips_harness_records() {
    let listing = activity_listing(
        br#"{"type":"user","isMeta":true,"message":{"content":"instructions"}}
{"type":"user","isCompactSummary":true,"message":{"content":"summary"}}
{"type":"user","message":{"content":"<local-command-stdout>cleared</local-command-stdout>"}}
{"type":"user","message":{"content":[{"type":"tool_result","content":"output"}]}}
{"type":"user","message":{"content":"  Review\n the project  "}}
"#,
    );
    assert_eq!(listing.first_prompt.as_deref(), Some("Review the project"));
}

#[test]
fn listing_first_prompt_is_a_skill_command_as_typed() {
    let skill = |command: &str| {
        activity_listing(
            format!(
                r#"{{"type":"user","message":{{"content":"{command}"}}}}
{{"type":"user","isMeta":true,"message":{{"content":[{{"type":"text","text":"Base directory for this skill: /skills/review\n\n# Review"}}]}}}}
{{"type":"user","message":{{"content":"Later prompt"}}}}
"#
            )
            .as_bytes(),
        )
        .first_prompt
    };
    assert_eq!(
        skill("<command-message>review</command-message>\\n<command-name>/review</command-name>")
            .as_deref(),
        Some("/review")
    );
    assert_eq!(
        skill("<command-name>/review</command-name>\\n<command-args>the  open PR</command-args>")
            .as_deref(),
        Some("/review the open PR")
    );

    let listing = activity_listing(
        br#"{"type":"user","message":{"content":"<command-name>/statusline</command-name>"}}
{"type":"user","isMeta":true,"message":{"content":"Configure the status line"}}
{"type":"user","message":{"content":"Review the project"}}
"#,
    );
    assert_eq!(listing.first_prompt.as_deref(), Some("Review the project"));
}

#[test]
fn copied_history_is_context_even_without_the_source_file() {
    let path = Path::new("fixtures/claude-code/copied.jsonl");
    let loaded = FileReader::ClaudeCode(FileKind::Main)
        .load_path(path)
        .unwrap();
    assert_eq!(loaded.normalized.model_calls.len(), 1);
    let inherited: Vec<_> = loaded
        .normalized
        .context_items
        .iter()
        .filter(|item| item.metadata.get("inherited").map(String::as_str) == Some("true"))
        .collect();
    assert_eq!(inherited.len(), 2);
    for item in inherited {
        assert!(loaded.normalized.model_calls[0]
            .context_item_ids
            .contains(&item.id));
    }
    assert_eq!(loaded.normalized.turns.len(), 1);
    let records =
        super::records::parse(std::io::BufReader::new(fs::File::open(path).unwrap())).unwrap();
    let copied = &records[..2];
    let branch = super::branch::select(copied).unwrap();
    let empty =
        super::reconstruct::reconstruct(copied, &branch.indexes, "unused-copy".into(), true)
            .unwrap();
    assert!(empty.session.model_calls.is_empty());
    assert!(empty.session.turns.is_empty());
}

#[test]
fn listing_branches_follow_record_order_and_leave_out_head() {
    let listing = activity_listing(
        br#"{"gitBranch":"first"}
{"gitBranch":"second","message":{"content":"text with \"gitBranch\":\"quoted\""}}
{"gitBranch":"first"}
{"gitBranch":"HEAD"}
"#,
    );
    assert_eq!(listing.git_branch.as_deref(), Some("first"));
    assert_eq!(listing.git_branches, ["first", "second"]);
    let split = format!(
        "{}{{\"gitBranch\":\"across\"}}\n",
        " ".repeat(128 * 1024 - 5)
    );
    let listing = activity_listing(split.as_bytes());
    assert_eq!(listing.git_branch.as_deref(), Some("across"));
    let listing = activity_listing(b"{\"gitBranch\":\"HEAD\"}\n{}\n");
    assert_eq!(listing.git_branch, None);
    assert!(listing.git_branches.is_empty());
    let escaped = activity_listing(b"{\"gitBranch\":\"topic\\\"name\"}\n");
    assert_eq!(escaped.git_branch.as_deref(), Some("topic\"name"));
    let fork = activity_listing(
        br#"{"gitBranch":"original","forkedFrom":{"sessionId":"parent"}}
{"gitBranch":"fork"}
"#,
    );
    assert_eq!(fork.git_branches, ["fork"]);
}

#[test]
fn bb_message_labels_and_starters() {
    for (text, starter) in [
        ("[bb system]\n\nSynthetic completion", Some("bbSystem")),
        (
            "[bb message from thread:thr_x]\n\nSynthetic reply",
            Some("agentMessage"),
        ),
        ("Ordinary prompt", None),
    ] {
        let source =
            fs::read_to_string(fixture_root().join("-synthetic-project/simple.jsonl")).unwrap();
        let source = source
            .lines()
            .map(|line| {
                let mut value: Value = serde_json::from_str(line).unwrap();
                if value["type"] == "user" {
                    value["message"]["content"] = json!(text);
                }
                value.to_string()
            })
            .collect::<Vec<_>>()
            .join("\n");
        let session = load_text(&source).unwrap().normalized;

        let items: Vec<_> = session
            .context_items
            .iter()
            .filter(|item| item.kind == crate::domain::ContextItemKind::UserMessage)
            .collect();
        assert!(!items.is_empty());
        for item in items {
            assert_eq!(
                item.label,
                format!(
                    "User · {}",
                    crate::domain::label::user_message_line(text).unwrap()
                )
            );
            assert_eq!(
                item.metadata.get("turnStarter").map(String::as_str),
                starter
            );
            assert_eq!(
                item.metadata.get("sentBy").map(String::as_str),
                starter.map(|_| "harness")
            );
        }
        assert!(session
            .turns
            .iter()
            .any(|turn| turn.prompt == crate::domain::label::user_message_line(text)));
    }
}
