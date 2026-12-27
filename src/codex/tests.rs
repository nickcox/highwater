use super::discovery::{find_files, read_listing, ChildThread, ListingCache, TitleIndex};
use crate::domain::{Harness, Limitation};
use crate::source::{FileReader, LoadedSession};
use std::{fs, io::Read, path::PathBuf};

fn home() -> PathBuf {
    fs::canonicalize("fixtures/codex/home").expect("fixture home")
}

fn thread(number: &str) -> String {
    format!("01a10000-0000-7000-8000-000000000{number}")
}

fn file_for(number: &str) -> super::discovery::SessionFile {
    find_files(&home(), None)
        .expect("discovery")
        .into_iter()
        .find(|file| {
            file.path
                .to_string_lossy()
                .contains(&format!("-000000000{number}.jsonl"))
        })
        .unwrap_or_else(|| panic!("session {number} was not found"))
}

#[test]
fn activity_uses_conversation_records_not_session_or_turn_metadata() {
    let at = "2026-10-01T00:00:01Z";
    let milliseconds = at
        .parse::<chrono::DateTime<chrono::Utc>>()
        .unwrap()
        .timestamp_millis();
    for (kind, payload_kind, counted) in [
        ("session_meta", "", false),
        ("turn_context", "", false),
        ("event_msg", "task_started", true),
        ("event_msg", "task_complete", true),
        ("event_msg", "turn_aborted", true),
        ("event_msg", "user_message", true),
        ("event_msg", "agent_message", true),
        ("event_msg", "token_count", true),
        ("event_msg", "session_configured", false),
        ("response_item", "message", true),
        ("compacted", "", true),
    ] {
        let record =
            serde_json::json!({"timestamp": at, "type": kind, "payload": {"type": payload_kind}});
        let session = super::reconstruct::replay(record.to_string().as_bytes(), "synthetic", false)
            .unwrap()
            .normalized;
        assert_eq!(
            session.last_activity_ms,
            counted.then_some(milliseconds),
            "{kind}/{payload_kind}"
        );
    }
}

#[test]
fn turn_timing_uses_the_matching_end_event_when_duration_is_absent() {
    use crate::domain::TurnStatus;
    use serde_json::{json, Value};

    let source = fs::read_to_string(file_for("001").path).unwrap();
    let mut records: Vec<Value> = source
        .lines()
        .map(|line| serde_json::from_str(line).unwrap())
        .collect();
    let end = records
        .iter()
        .position(|record| record["payload"]["type"] == "task_complete")
        .unwrap();
    let mut unrelated = records[end].clone();
    unrelated["payload"]["turn_id"] = json!("other");
    unrelated["timestamp"] = json!("2026-10-01T00:00:07Z");
    records.insert(end, unrelated);
    for (kind, timestamp, recorded, duration, estimated, status) in [
        (
            "task_complete",
            json!("2026-10-01T00:00:04Z"),
            None,
            Some(3000),
            true,
            TurnStatus::Completed,
        ),
        (
            "turn_aborted",
            json!("2026-10-01T00:00:04Z"),
            None,
            Some(3000),
            true,
            TurnStatus::Interrupted,
        ),
        (
            "task_complete",
            json!("2026-10-01T00:00:04Z"),
            Some(json!(42)),
            Some(42),
            false,
            TurnStatus::Completed,
        ),
        (
            "task_complete",
            json!("2026-10-01T00:00:04Z"),
            Some(json!(-1)),
            None,
            false,
            TurnStatus::Completed,
        ),
        (
            "task_complete",
            Value::Null,
            None,
            None,
            false,
            TurnStatus::Completed,
        ),
        (
            "task_complete",
            json!("2026-10-01T00:00:00Z"),
            None,
            None,
            false,
            TurnStatus::Completed,
        ),
    ] {
        let matched = &mut records[end + 1];
        matched["timestamp"] = timestamp;
        matched["payload"]["type"] = json!(kind);
        let payload = matched["payload"].as_object_mut().unwrap();
        match recorded {
            Some(value) => {
                payload.insert("duration_ms".into(), value);
            }
            None => {
                payload.remove("duration_ms");
            }
        }
        let source = records
            .iter()
            .map(ToString::to_string)
            .collect::<Vec<_>>()
            .join("\n");
        let session = super::reconstruct::reconstruct(&source, "synthetic")
            .unwrap()
            .normalized;
        assert_eq!(session.turns.len(), 1);
        let turn = &session.turns[0];
        assert_eq!(turn.status, Some(status));
        assert_eq!(turn.duration_ms, duration);
        assert_eq!(turn.duration_estimated, estimated);
    }
}

#[test]
fn discovery_finds_dated_and_archived_sessions_and_nothing_else() {
    let names: Vec<String> = find_files(&home(), None)
        .expect("discovery")
        .iter()
        .map(|file| {
            file.path
                .strip_prefix(home())
                .expect("inside home")
                // Joined with `/` on every platform, so the expected names hold on Windows.
                .components()
                .map(|part| part.as_os_str().to_string_lossy().into_owned())
                .collect::<Vec<_>>()
                .join("/")
        })
        .collect();
    assert_eq!(
        names,
        [
            "archived_sessions/rollout-2026-09-01T00-00-00-01a10000-0000-7000-8000-000000000006.jsonl.zst",
            "sessions/2026/10/01/rollout-2026-10-01T10-00-00-01a10000-0000-7000-8000-000000000001.jsonl",
            "sessions/2026/10/01/rollout-2026-10-01T10-05-00-01a10000-0000-7000-8000-000000000003.jsonl",
            "sessions/2026/10/01/rollout-2026-10-01T10-06-00-01a10000-0000-7000-8000-000000000004.jsonl",
            "sessions/2026/10/01/rollout-2026-10-01T11-00-00-01a10000-0000-7000-8000-000000000002.jsonl.zst",
            "sessions/2026/10/01/rollout-2026-10-01T12-00-00-01a10000-0000-7000-8000-000000000005.jsonl",
            "sessions/2026/10/01/rollout-2026-10-01T14-00-00-01a10000-0000-7000-8000-000000000007.jsonl",
            "sessions/2026/10/01/rollout-2026-10-01T15-00-00-01a30000-0000-7000-8000-000000000008.jsonl",
        ]
    );
}

#[test]
fn listings_read_session_meta_from_plain_and_compressed_files() {
    let main = read_listing(&file_for("001")).expect("main");
    assert_eq!(main.thread_id.as_deref(), Some(thread("001").as_str()));
    assert_eq!(main.started_at.as_deref(), Some("2026-10-01T00:00:00.000Z"));
    assert_eq!(
        main.working_directory.as_deref(),
        Some("/synthetic/project")
    );
    assert!(main.first_prompt.is_some());
    assert!(main.has_responses);
    assert_eq!(main.child, None);

    let compressed = read_listing(&file_for("002")).expect("compressed");
    assert_eq!(
        compressed.thread_id.as_deref(),
        Some(thread("002").as_str())
    );
    assert!(compressed.first_prompt.is_some());
    assert!(compressed.has_responses);

    let archived = read_listing(&file_for("006")).expect("several frames");
    assert_eq!(archived.thread_id.as_deref(), Some(thread("006").as_str()));
    assert!(archived.has_responses);

    assert!(
        !read_listing(&file_for("005"))
            .expect("unused")
            .has_responses
    );
}

#[test]
fn a_guardian_review_has_no_first_prompt() {
    // Its user record is the review request Codex wrote, not a typed prompt.
    assert_eq!(
        read_listing(&file_for("003"))
            .expect("guardian")
            .first_prompt,
        None
    );
}

#[test]
fn guardian_reviews_and_spawned_subagents_name_their_parent() {
    assert_eq!(
        read_listing(&file_for("003")).expect("guardian").child,
        Some(ChildThread {
            parent_thread_id: thread("001"),
            kind: Some("guardian".into()),
            nickname: None,
        })
    );
    assert_eq!(
        read_listing(&file_for("004")).expect("spawned").child,
        Some(ChildThread {
            parent_thread_id: thread("001"),
            kind: Some("code_review".into()),
            nickname: Some("Hopper".into()),
        })
    );
}

#[test]
fn every_zstd_frame_is_decoded_and_skippable_frames_are_passed_over() {
    let mut text = String::new();
    super::open_text(&file_for("006").path)
        .expect("open")
        .read_to_string(&mut text)
        .expect("decode");
    let lines: Vec<&str> = text.split_terminator('\n').collect();
    assert_eq!(lines.len(), 7);
    for line in lines {
        serde_json::from_str::<serde_json::Value>(line).expect("each line is a record");
    }
}

#[test]
fn a_record_is_not_split_at_a_unicode_line_separator() {
    let mut text = String::new();
    super::open_text(&file_for("001").path)
        .expect("open")
        .read_to_string(&mut text)
        .expect("read");
    assert!(text.contains('\u{2028}'));
    for line in text.split_terminator('\n') {
        serde_json::from_str::<serde_json::Value>(line).expect("each line is a record");
    }
}

#[test]
fn the_latest_title_for_a_thread_wins_and_unchanged_files_are_not_read_again() {
    let mut titles = TitleIndex::default();
    titles.refresh(&home());
    assert_eq!(titles.title(&thread("001")), Some("Synthetic Codex task"));
    assert_eq!(titles.title(&thread("006")), Some("Archived work"));
    assert_eq!(titles.title(&thread("002")), None);

    let files = find_files(&home(), None).expect("discovery");
    let mut cache = ListingCache::default();
    for file in &files {
        cache.listing(file, read_listing).expect("listing");
    }
    for file in &files {
        cache.listing(file, read_listing).expect("listing");
    }
    assert_eq!(cache.reads, files.len());
}

#[test]
fn a_missing_home_reads_as_empty() {
    let directory = tempfile::tempdir().expect("temporary directory");
    assert!(find_files(directory.path(), None)
        .expect("missing folders")
        .is_empty());
    let mut titles = TitleIndex::default();
    titles.refresh(directory.path());
    assert_eq!(titles.title(&thread("001")), None);
}

fn loaded(number: &str) -> LoadedSession {
    FileReader::Codex
        .load_path(&file_for(number).path)
        .expect("loads")
}

fn context(session: &crate::domain::NormalizedSession, call: usize) -> Vec<(String, String)> {
    let labels: std::collections::HashMap<&str, (&crate::domain::ContextItemKind, &str)> = session
        .context_items
        .iter()
        .map(|item| (item.id.as_ref(), (&item.kind, item.label.as_str())))
        .collect();
    session.model_calls[call - 1]
        .context_item_ids
        .iter()
        .map(|id| {
            let (kind, label) = labels[id.as_ref()];
            (kind.as_str().to_owned(), label.to_owned())
        })
        .collect()
}

fn pair(kind: &str, label: &str) -> (String, String) {
    (kind.to_owned(), label.to_owned())
}

#[test]
fn calls_start_at_a_response_and_take_their_usage_from_the_next_token_count() {
    let loaded = loaded("007");
    let session = &loaded.normalized;
    assert_eq!(session.source.kind, Harness::Codex);
    assert_eq!(session.id, thread("007"));
    assert_eq!(
        session.model_calls.len(),
        5,
        "the zero usage after the compaction is not a call"
    );
    assert_eq!(
        context(session, 1),
        [
            pair("system", "System prompt"),
            pair("toolDefinition", "codex_app.automation_update definition"),
            pair("customMessage", "Permissions instructions"),
            pair("customMessage", "Environment context"),
            pair("userMessage", "User · Fix the failing test"),
        ]
    );
    let usage = &session.model_calls[1].reported_usage;
    assert_eq!(
        (
            usage.input,
            usage.cache_read,
            usage.cache_write,
            usage.output,
            usage.reasoning
        ),
        (Some(800), Some(4800), Some(0), Some(200), Some(50)),
        "cached input is taken out of input_tokens"
    );
    let call = &session.model_calls[0];
    assert_eq!(call.target.model.as_deref(), Some("gpt-5.5"));
    assert_eq!(call.target.api.as_deref(), Some("openai-responses"));
    assert_eq!(call.tool_calls_after[0].name, "exec_command");
    assert!(!call.tool_loadout_known);
}

#[test]
fn reasoning_stays_for_the_rest_of_its_turn() {
    let session = loaded("007").normalized;
    let second = context(&session, 2);
    assert!(second.contains(&pair("thinking", "Thinking · 120 reported tokens")));
    assert!(second.contains(&pair("toolResult", "exec_command result · cargo test")));
    let third = context(&session, 3);
    assert!(third.contains(&pair("thinking", "Thinking · 120 reported tokens")));
    assert!(third.contains(&pair("thinking", "Thinking · 50 reported tokens")));
    assert!(third.contains(&pair("toolResult", "apply_patch result · src/lib.rs")));
    let fourth = context(&session, 4);
    assert!(fourth.iter().all(|(kind, _)| kind != "thinking"));
}

#[test]
fn a_compaction_keeps_repeated_items_and_adds_an_encrypted_summary() {
    let loaded = loaded("007");
    let session = &loaded.normalized;
    assert_eq!(session.compactions.len(), 1);
    let compaction = &session.compactions[0];
    assert_eq!(compaction.before_model_call, 5);
    assert_eq!(
        session.model_calls[4].compaction_before.as_deref(),
        Some(compaction.id.as_str())
    );
    let label = |id: &str| {
        session
            .context_items
            .iter()
            .find(|item| item.id.as_ref() == id)
            .map(|item| item.label.clone())
            .unwrap_or_default()
    };
    let retained: Vec<String> = compaction
        .retained_item_ids
        .iter()
        .map(|id| label(id))
        .collect();
    assert_eq!(retained, ["User · Now tidy up"]);
    assert_eq!(
        label(&compaction.summary_item_id),
        "Compaction summary · encrypted"
    );
    assert!(compaction
        .source_item_ids
        .iter()
        .any(|id| label(id) == "User · Fix the failing test"));
    assert_eq!(
        context(session, 5)[2..],
        [
            pair("userMessage", "User · Fix the failing test"),
            pair("userMessage", "User · Now tidy up"),
            pair("customMessage", "AGENTS.md instructions"),
            pair("compactionSummary", "Compaction summary · encrypted"),
            pair("userMessage", "User · Anything else?"),
        ]
    );
    assert!(loaded
        .limitations
        .contains(&Limitation::MissingCompactionUsage));
    assert!(!loaded
        .limitations
        .contains(&Limitation::UnverifiedCompactionRetention));
}

#[test]
fn a_fork_starts_with_the_parent_history_but_not_its_calls() {
    let loaded = loaded("008");
    let session = &loaded.normalized;
    assert_eq!(
        session.model_calls.len(),
        2,
        "the copied parent call is not the fork's"
    );
    let first = context(session, 1);
    assert_eq!(
        first[1..],
        [
            pair("userMessage", "User · Fix the failing test"),
            pair("assistantMessage", "Assistant · I'll run the tests first."),
            pair("userMessage", "User · Try another approach"),
        ]
    );
    assert!(first.iter().all(|(kind, _)| kind != "thinking"));
    let inherited = session
        .context_items
        .iter()
        .filter(|item| item.metadata.get("inherited").map(String::as_str) == Some("true"))
        .count();
    assert_eq!(inherited, 2);
}

#[test]
fn an_empty_compaction_and_the_history_after_it_are_one_compaction() {
    let loaded = loaded("008");
    let session = &loaded.normalized;
    assert_eq!(session.compactions.len(), 1);
    assert_eq!(
        session.model_calls[1].compaction_before.as_deref(),
        Some(session.compactions[0].id.as_str())
    );
    assert_eq!(
        context(session, 2)[1..],
        [
            pair("compactionSummary", "Compaction summary · encrypted"),
            pair("userMessage", "User · Try another approach"),
        ]
    );
    assert!(loaded
        .limitations
        .contains(&Limitation::UnverifiedCompactionRetention));
}

#[test]
fn a_tool_result_fails_when_its_header_says_so() {
    let cases = [
        (
            "Chunk ID: a1\nWall time: 0.1 seconds\nProcess exited with code 0\nOutput:\nok",
            false,
        ),
        (
            "Chunk ID: a1\nWall time: 0.1 seconds\nProcess exited with code 2\nOutput:\nerror",
            true,
        ),
        (
            "Exit code: 0\nWall time: 0.1 seconds\nOutput:\nSuccess.",
            false,
        ),
        (
            "Exit code: 1\nWall time: 0.1 seconds\nOutput:\napply_patch verification failed",
            true,
        ),
        ("Script completed\nWall time 2.3 seconds\nOutput:\n", false),
        (
            "Script failed\nWall time 4.7 seconds\nOutput:\nScript error:",
            true,
        ),
        (
            "Script running with cell ID 9\nWall time 10.0 seconds\nOutput:\n",
            false,
        ),
        ("aborted by user after 3.0s", true),
        (
            "Process exited with code 0\nOutput:\nProcess exited with code 1\nScript failed",
            false,
        ),
        ("", false),
    ];
    for (text, failed) in cases {
        assert_eq!(
            super::reconstruct::tool_output_failed(&crate::domain::MessageContent::text(
                text.to_owned()
            )),
            failed,
            "{text:?}"
        );
    }
}

/// Loads and analyses every local Codex session and prints counts and accuracy only, never
/// content. Run with `cargo test --release local_codex_sessions -- --ignored --nocapture`.
#[test]
#[ignore = "reads local sessions"]
fn local_codex_sessions_load_and_analyse() {
    use crate::analysis::{analyze, AnalysisConfig, TokenizationPolicy};
    let home = std::env::var_os("CODEX_HOME")
        .map(PathBuf::from)
        .unwrap_or_else(|| PathBuf::from(std::env::var_os("HOME").expect("HOME")).join(".codex"));
    let files = find_files(&fs::canonicalize(home).expect("Codex home"), None).expect("discovery");
    let (mut loaded, mut analysed, mut gaps, mut aggregates) = (0, 0, Vec::new(), 0);
    let mut inferred = std::collections::BTreeMap::new();
    for file in &files {
        let session = match FileReader::Codex.load_path(&file.path) {
            Ok(session) => session,
            Err(error) => {
                println!("load failed: {error}");
                continue;
            }
        };
        loaded += 1;
        for limitation in &session.limitations {
            if matches!(
                limitation,
                Limitation::InferredUnsentHistory | Limitation::InferredContextReset
            ) {
                *inferred.entry(limitation.as_str()).or_insert(0) += 1;
            }
        }
        let config = AnalysisConfig {
            tokenization: TokenizationPolicy::Auto,
            perf_diagnostics: false,
        };
        match analyze(session.normalized, config) {
            Ok(analysis) => {
                analysed += 1;
                for call in &analysis.model_calls {
                    if call
                        .stop_reason
                        .as_deref()
                        .is_some_and(|reason| reason.ends_with("-aggregate"))
                    {
                        aggregates += 1;
                        continue;
                    }
                    let analysis = &call.token_analysis;
                    if let (Some(reported), Some(calculated)) = (
                        analysis.reported_prompt_tokens,
                        analysis.calculated_visible_tokens,
                    ) {
                        if reported > 0 {
                            gaps.push((calculated as f64 - reported as f64) / reported as f64);
                        }
                    }
                }
            }
            Err(error) => println!(
                "analysis failed for {}: {error:?}",
                file.path.file_name().unwrap_or_default().to_string_lossy()
            ),
        }
    }
    gaps.sort_by(f64::total_cmp);
    let absolute = {
        let mut absolute: Vec<f64> = gaps.iter().map(|gap| gap.abs()).collect();
        absolute.sort_by(f64::total_cmp);
        absolute
    };
    let at = |values: &[f64], share: f64| values[((values.len() - 1) as f64 * share) as usize];
    println!(
        "files {}, loaded {loaded}, analysed {analysed}, calls compared {}, aggregate calls left out {aggregates}",
        files.len(),
        gaps.len()
    );
    println!("sessions with inferred boundaries: {inferred:?}");
    println!(
        "calculated vs reported input: median gap {:.2}%, median absolute {:.2}%, 90th percentile absolute {:.2}%",
        at(&gaps, 0.5) * 100.0,
        at(&absolute, 0.5) * 100.0,
        at(&absolute, 0.9) * 100.0
    );
}

#[test]
fn listing_branch_comes_from_session_meta() {
    let root = tempfile::tempdir().unwrap();
    fs::create_dir(root.path().join("sessions")).unwrap();
    fs::write(
        root.path().join("sessions/rollout-test.jsonl"),
        "{\"type\":\"session_meta\",\"payload\":{\"git\":{\"branch\":\"topic\"}}}\n",
    )
    .unwrap();
    let files = find_files(&root.path().canonicalize().unwrap(), None).unwrap();
    let listing = read_listing(&files[0]).unwrap();
    assert_eq!(listing.git_branch.as_deref(), Some("topic"));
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
        let source = fs::read_to_string(file_for("001").path).unwrap();
        let source = source
            .lines()
            .map(|line| {
                let mut value: serde_json::Value = serde_json::from_str(line).unwrap();
                if value["payload"]["role"] == "user" {
                    value["payload"]["content"] =
                        serde_json::json!([{"type":"input_text","text":text}]);
                }
                if value["payload"]["type"] == "user_message" {
                    value["payload"]["message"] = serde_json::json!(text);
                }
                value.to_string()
            })
            .collect::<Vec<_>>()
            .join("\n");
        let session = super::reconstruct::reconstruct(&source, "synthetic")
            .unwrap()
            .normalized;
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
