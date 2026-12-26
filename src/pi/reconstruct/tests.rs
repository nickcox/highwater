use super::*;
use std::fs::File;
use std::io::{BufReader, Cursor};
use std::path::Path;

#[test]
fn recognises_pi_tool_actions() {
    use serde_json::json;

    assert_eq!(
        tool_action("bash", &json!({"command": " pwd\n"})),
        Some(ToolAction::Shell {
            command: " pwd\n".into()
        })
    );
    let input = json!({"path": "/tmp/file"});
    assert_eq!(
        tool_action("read", &input),
        Some(ToolAction::ReadFile {
            path: "/tmp/file".into()
        })
    );
    for name in ["write", "edit"] {
        assert_eq!(
            tool_action(name, &input),
            Some(ToolAction::EditFile {
                path: "/tmp/file".into()
            })
        );
    }
    assert_eq!(tool_action("extension_read", &input), None);
}

#[test]
fn failed_default_usage_is_unavailable_but_retains_raw_placeholders() {
    for stop in ["error", "aborted"] {
        let message = serde_json::json!({"stopReason":stop,"content":[{"type":"text","text":"partial"}],
            "usage":{"input":0,"output":0,"cacheRead":0,"cacheWrite":0,"totalTokens":0,
            "cost":{"input":0,"output":0,"cacheRead":0,"cacheWrite":0,"total":0}}});
        let usage = parse_assistant_usage(&message).expect("usage");
        let raw = usage.placeholder.as_ref().expect("raw default usage");
        assert_eq!(raw.reasoning, None);
        assert_eq!(raw.cost.total, Some(0.0));
        assert!(usage.input.is_none() && usage.output.is_none() && usage.recorded_output.is_none());
        assert!(
            usage.cache_read.is_none()
                && usage.cache_write.is_none()
                && usage.total_tokens.is_none()
        );
        assert!(usage.cost.total.is_none());
        for field in [
            "input",
            "output",
            "cacheRead",
            "cacheWrite",
            "reasoning",
            "totalTokens",
            "cacheWrite1h",
        ] {
            let mut measured = message.clone();
            measured["usage"][field] = serde_json::json!(1);
            assert!(
                parse_assistant_usage(&measured)
                    .expect("nonzero usage")
                    .placeholder
                    .is_none(),
                "{field}"
            );
        }
        let mut measured_cost = message.clone();
        measured_cost["usage"]["cost"]["total"] = serde_json::json!(0.01);
        assert!(parse_assistant_usage(&measured_cost)
            .expect("recorded cost")
            .placeholder
            .is_none());
        let mut incomplete = message.clone();
        incomplete["usage"]
            .as_object_mut()
            .expect("usage")
            .remove("totalTokens");
        assert!(parse_assistant_usage(&incomplete)
            .expect("incomplete usage")
            .placeholder
            .is_none());
        let mut unsafe_counter = message.clone();
        unsafe_counter["usage"]["output"] = serde_json::json!(MAX_SAFE_JSON_INTEGER + 1);
        assert!(parse_assistant_usage(&unsafe_counter).is_err());
    }
    let success = serde_json::json!({"stopReason":"stop","usage":{"input":0,"output":0,"cacheRead":0,"cacheWrite":0,"totalTokens":0}});
    let measured = parse_assistant_usage(&success).expect("measured zero");
    assert!(measured.placeholder.is_none());
    assert_eq!(measured.input, Some(0));
    assert_eq!(measured.output, Some(0));
    assert_eq!(measured.total_tokens, Some(0));
    assert!(
        parse_assistant_usage(&serde_json::json!({"stopReason":"error"}))
            .expect("missing")
            .placeholder
            .is_none()
    );
}

#[test]
fn recorded_pi_output_and_optional_reasoning_remain_separate_without_changing_totals() {
    for reasoning in [None, Some(0), Some(30)] {
        let mut value = serde_json::json!({"output":100});
        if let Some(reasoning) = reasoning {
            value["reasoning"] = serde_json::json!(reasoning);
        }
        let usage = parse_usage(Some(&value)).expect("Pi usage");
        assert_eq!(usage.recorded_output, Some(100));
        assert_eq!(usage.output, Some(100), "reasoning is not added twice");
        assert_eq!(usage.reasoning, reasoning);
        assert_eq!(
            usage.output_reasoning_relationship,
            OutputReasoningRelationship::IncludesReasoning
        );
    }
    let absent = parse_usage(None).expect("no usage");
    assert!(absent.recorded_output.is_none());
    assert!(absent.reasoning.is_none());
    assert_eq!(
        absent.output_reasoning_relationship,
        OutputReasoningRelationship::Unknown
    );
}

fn fixture(name: &str) -> NormalizedSession {
    let file = File::open(format!("fixtures/pi/{name}.jsonl")).expect("fixture");
    parse(&mut BufReader::new(file)).expect("normalized fixture")
}

fn parse_records(records: &[Value]) -> NormalizedSession {
    let jsonl = records
        .iter()
        .map(|record| serde_json::to_string(record).expect("JSON record"))
        .collect::<Vec<_>>()
        .join("\n");
    parse(&mut Cursor::new(jsonl)).expect("normalized test session")
}

#[test]
fn activity_in_a_fork_ignores_inherited_entries_and_metadata() {
    use serde_json::json;
    let mut entries = vec![
        json!({"type": "session", "id": "fork", "parentSession": "parent.jsonl", "timestamp": "2026-10-01T00:00:02Z"}),
        json!({"type": "message", "id": "old", "parentId": null, "timestamp": "2026-10-01T00:00:01Z", "message": {"role": "user", "content": "Earlier work"}}),
        json!({"type": "session_info", "id": "rename", "parentId": "old", "timestamp": "2026-10-01T00:00:03Z", "name": "Fork"}),
    ];
    assert_eq!(parse_records(&entries).last_activity_ms, None);
    entries.push(json!({"type": "message", "id": "new", "parentId": "rename", "timestamp": "2026-10-01T00:00:04Z", "message": {"role": "user", "content": "New work"}}));
    let expected = "2026-10-01T00:00:04Z"
        .parse::<chrono::DateTime<chrono::Utc>>()
        .unwrap();
    assert_eq!(
        parse_records(&entries).last_activity_ms,
        Some(expected.timestamp_millis())
    );
}

#[test]
fn only_unfinished_turn_duration_includes_tool_result_time() {
    use serde_json::json;
    for (stop, status, duration) in [
        ("toolUse", TurnStatus::Unfinished, 5000),
        ("error", TurnStatus::Failed, 2000),
        ("aborted", TurnStatus::Interrupted, 2000),
    ] {
        let mut prompt = message_record("u", None, json!({"role":"user","content":"Try it"}));
        prompt["timestamp"] = json!("2026-10-01T00:00:00Z");
        let mut reply = message_record(
            "a",
            Some("u"),
            json!({"role":"assistant","stopReason":stop}),
        );
        reply["timestamp"] = json!("2026-10-01T00:00:02Z");
        let mut result = message_record(
            "r",
            Some("a"),
            json!({"role":"toolResult","toolCallId":"t","toolName":"read","content":"ok"}),
        );
        result["timestamp"] = json!("2026-10-01T00:00:05Z");
        let session = parse_records(&[prompt, reply, result]);
        assert_eq!(session.turns.len(), 1);
        assert_eq!(session.turns[0].duration_ms, Some(duration));
        assert_eq!(session.turns[0].status, Some(status));
    }
}

fn message_record(id: &str, parent: Option<&str>, message: Value) -> Value {
    serde_json::json!({
        "type": "message",
        "id": id,
        "parentId": parent,
        "message": message,
    })
}

fn item_label_for_record<'a>(session: &'a NormalizedSession, record_id: &str) -> &'a str {
    session
        .context_items
        .iter()
        .find(|item| item.source_record_id.as_deref() == Some(record_id))
        .map(|item| item.label.as_str())
        .expect("context item for source record")
}

#[test]
fn source_base64_length_is_encoded_size_not_decoded_image_size() {
    let session = parse_records(&[
        serde_json::json!({"type": "session", "id": "encoded", "version": 3}),
        message_record(
            "image",
            None,
            serde_json::json!({"role": "user", "content": [{"type": "image", "mimeType": "image/png", "data": "aGVsbG8="}]}),
        ),
        message_record(
            "call",
            Some("image"),
            serde_json::json!({"role": "assistant", "content": [{"type": "text", "text": "seen"}]}),
        ),
    ]);
    let item = &session.context_items[0];
    let TokenizationPayload::UserMessage(content) = &item.payload else {
        panic!("user payload");
    };
    let ContentPart::Image(image) = &content.parts[0] else {
        panic!("image metadata");
    };
    assert_eq!(image.encoded_data_length, Some(8)); // Encoded "hello", not its five decoded bytes.
    let analysis = crate::analysis::analyze(
        session,
        crate::analysis::AnalysisConfig {
            tokenization: crate::analysis::TokenizationPolicy::Heuristic,
            perf_diagnostics: false,
        },
    )
    .expect("image analysis");
    let preview = analysis.context_items[0].preview.as_ref().expect("preview");
    assert_eq!(preview.text, "[image: image/png, 8.0 B encoded]");
    assert_eq!(preview.expanded_text, preview.text);
    assert_eq!(
        analysis.context_items[0].token_estimates[0].coverage,
        "partial"
    );
}

#[test]
fn assistant_wall_clock_instants_are_normalized_independently() {
    let mut response = message_record(
        "a",
        None,
        serde_json::json!({
            "role":"assistant", "api":"openai-codex-responses", "stopReason":"stop",
            "timestamp":1700000000000_i64, "content":[], "usage":{"output":100}
        }),
    );
    response["timestamp"] = serde_json::json!("2023-11-15T00:13:22+02:00");
    let header = serde_json::json!({"type":"session","id":"timed","version":3});
    let session = parse_records(&[header.clone(), response.clone()]);
    assert_eq!(
        session.model_calls[0].timestamps,
        CallTimestamps {
            started_at_ms: Some(1700000000000),
            recorded_at_ms: Some(1700000002000)
        }
    );
    // Malformed optional metadata must not reject otherwise usable sessions,
    // and a missing/invalid start must not discard a valid recording instant.
    for value in [
        serde_json::json!("invalid"),
        serde_json::json!(1.5),
        serde_json::json!(i64::MAX),
        Value::Null,
    ] {
        response["message"]["timestamp"] = value;
        let session = parse_records(&[header.clone(), response.clone()]);
        assert_eq!(session.model_calls[0].timestamps.started_at_ms, None);
        assert_eq!(
            session.model_calls[0].timestamps.recorded_at_ms,
            Some(1700000002000)
        );
    }
    response["message"]["timestamp"] = serde_json::json!(0);
    response["timestamp"] = serde_json::json!("invalid");
    let session = parse_records(&[header, response]);
    assert_eq!(session.model_calls[0].timestamps.started_at_ms, Some(0));
    assert_eq!(session.model_calls[0].timestamps.recorded_at_ms, None);
}

/// The digest covers the normalised representation, not the analysis response.
/// When it changes on purpose, update the digest and say why in the commit message.
#[test]
fn normalized_fixture_parity() {
    let mut digest = blake3::Hasher::new();
    for name in [
        "aborted-assistant",
        "branch",
        "compaction-metadata",
        "compaction",
        "context-entry-kinds",
        "economics-policies",
        "errored-assistant",
        "failed-tool",
        "multiple-compactions",
        "simple",
        "terminal-compaction",
        "tools",
    ] {
        digest.update(format!("{:?}", fixture(name)).as_bytes());
    }
    assert_eq!(
        digest.finalize().to_hex().as_str(),
        "51c8f05f11a4af899f92351d1d2c88fa3d63f6179c1f9d76d24760f653a78925"
    );
}

#[test]
fn reader_and_path_stats_share_reconstruction() {
    let reader_session = fixture("simple");
    let (path_session, stats) =
        parse_path_with_stats(Path::new("fixtures/pi/simple.jsonl")).expect("path fixture");
    assert!(stats.entries >= stats.selected_entries);
    assert_eq!(reader_session.id, path_session.id);
    assert_eq!(
        reader_session.model_calls.len(),
        path_session.model_calls.len()
    );
    assert_eq!(
        reader_session
            .model_calls
            .iter()
            .map(|call| &call.context_item_ids)
            .collect::<Vec<_>>(),
        path_session
            .model_calls
            .iter()
            .map(|call| &call.context_item_ids)
            .collect::<Vec<_>>()
    );
    assert_eq!(
        reader_session.context_items.len(),
        path_session.context_items.len()
    );
    assert_eq!(
        reader_session.compactions.len(),
        path_session.compactions.len()
    );
}

#[test]
fn consecutive_compactions_keep_stable_indexes_and_defer_response_filtering() {
    let session = parse_records(&[
        message_record(
            "u1",
            None,
            serde_json::json!({"role":"user","content":"first"}),
        ),
        message_record(
            "a1",
            Some("u1"),
            serde_json::json!({"role":"assistant","content":"first answer"}),
        ),
        message_record(
            "u2",
            Some("a1"),
            serde_json::json!({"role":"user","content":"retained"}),
        ),
        serde_json::json!({"type":"compaction","id":"c1","parentId":"u2","summary":"first summary","firstKeptEntryId":"u2"}),
        serde_json::json!({"type":"compaction","id":"c2","parentId":"c1","summary":"second summary","firstKeptEntryId":"u2"}),
        message_record(
            "a2",
            Some("c2"),
            serde_json::json!({"role":"assistant","content":"second answer"}),
        ),
        message_record(
            "a3",
            Some("a2"),
            serde_json::json!({"role":"assistant","content":"last answer"}),
        ),
    ]);
    assert_eq!(suffixes(&session, 1), vec!["u1"]);
    // The earlier summary is newer than the retained-tail boundary.
    assert_eq!(suffixes(&session, 2), vec!["c2", "c1", "u2"]);
    assert_eq!(suffixes(&session, 3), vec!["c2", "c1", "u2", "a2"]);
    assert_eq!(session.compactions.len(), 2);
    assert!(session.compactions[1].summary_item_id.ends_with(":c2"));
    assert_eq!(session.compactions[1].before_model_call, 2);
    assert!(session.compactions[1]
        .retained_item_ids
        .iter()
        .any(|id| id.ends_with(":c1")));
    let response = session
        .context_items
        .iter()
        .find(|item| item.source_record_id.as_deref() == Some("a2"))
        .expect("response used by next call");
    assert_eq!(
        response.lifetime().map(|lifetime| lifetime.first_call),
        Some(3)
    );
    assert_eq!(
        response.presence,
        vec![PresenceRange {
            start_call: 3,
            end_call: 3
        }]
    );
    let summary = session
        .context_items
        .iter()
        .find(|item| item.kind == ContextItemKind::CompactionSummary)
        .expect("current summary");
    assert_eq!(
        summary.presence,
        vec![PresenceRange {
            start_call: 2,
            end_call: 3
        }]
    );
}

fn timed_message(id: &str, parent: Option<&str>, time: &str, message: Value) -> Value {
    let mut record = message_record(id, parent, message);
    record["timestamp"] = serde_json::json!(format!("2026-09-15T{time}Z"));
    record
}

#[test]
fn completed_turns_include_tool_calls_but_not_time_between_prompts() {
    use serde_json::json;

    let session = parse_records(&[
        timed_message(
            "u1",
            None,
            "10:00:00",
            json!({"role":"user","content":"Read a file"}),
        ),
        timed_message(
            "a1",
            Some("u1"),
            "10:00:01",
            json!({"role":"assistant","stopReason":"toolUse",
            "content":[{"type":"toolCall","id":"read-1","name":"read","arguments":{"path":"file.txt"}}]}),
        ),
        timed_message(
            "t1",
            Some("a1"),
            "10:00:03",
            json!({"role":"toolResult","toolCallId":"read-1","content":"contents"}),
        ),
        timed_message(
            "a2",
            Some("t1"),
            "10:00:05.250",
            json!({"role":"assistant","stopReason":"stop","content":"Done"}),
        ),
        timed_message(
            "u2",
            Some("a2"),
            "10:01:00",
            json!({"role":"user","content":"Thanks"}),
        ),
        timed_message(
            "a3",
            Some("u2"),
            "10:01:01",
            json!({"role":"assistant","stopReason":"stop","content":"No problem"}),
        ),
    ]);
    let [first, second] = session.turns.as_slice() else {
        panic!("expected two recorded turns");
    };
    assert_eq!((first.first_call, first.last_call), (1, 2));
    assert_eq!(first.prompt.as_deref(), Some("Read a file"));
    assert_eq!(first.duration_ms, Some(5_250));
    assert_eq!(first.status, Some(TurnStatus::Completed));
    assert!(!first.combined_calls);
    assert_eq!((second.first_call, second.last_call), (3, 3));
    assert_eq!(second.duration_ms, Some(1_000));
}

#[test]
fn a_completed_turn_needs_no_timing_but_a_tool_request_is_not_a_completed_turn() {
    use serde_json::json;

    let session = parse_records(&[
        message_record("u1", None, json!({"role":"user","content":"First"})),
        message_record(
            "a1",
            Some("u1"),
            json!({"role":"assistant","stopReason":"stop"}),
        ),
        timed_message(
            "u2",
            Some("a1"),
            "10:00:03",
            json!({"role":"user","content":"Second"}),
        ),
        timed_message(
            "a2",
            Some("u2"),
            "10:00:02",
            json!({"role":"assistant","stopReason":"stop"}),
        ),
        message_record("u3", Some("a2"), json!({"role":"user","content":"Third"})),
        message_record(
            "a3",
            Some("u3"),
            json!({"role":"assistant","stopReason":"toolUse"}),
        ),
    ]);
    assert_eq!(
        session
            .turns
            .iter()
            .map(|turn| (turn.first_call, turn.last_call, turn.duration_ms))
            .collect::<Vec<_>>(),
        [(1, 1, None), (2, 2, None), (3, 3, None)]
    );
}

#[test]
fn a_fork_starts_with_the_parent_history_but_not_its_calls() {
    let at = |time: &str| format!("2026-09-15T{time}.000Z");
    let record = |id: &str, parent: Option<&str>, time: &str, message: Value| {
        let mut record = message_record(id, parent, message);
        record["timestamp"] = serde_json::json!(at(time));
        record
    };
    let session = parse_records(&[
        serde_json::json!({"type":"session","version":3,"id":"fork","timestamp":at("12:00:00"),
            "parentSession":"/sessions/parent.jsonl"}),
        record(
            "u1",
            None,
            "10:00:00",
            serde_json::json!({"role":"user","content":"first"}),
        ),
        record(
            "a1",
            Some("u1"),
            "10:00:01",
            serde_json::json!({"role":"assistant","stopReason":"stop","content":"first answer"}),
        ),
        record(
            "u2",
            Some("a1"),
            "10:00:02",
            serde_json::json!({"role":"user","content":"retained"}),
        ),
        serde_json::json!({"type":"compaction","id":"c1","parentId":"u2","timestamp":at("10:00:03"),
            "summary":"parent summary","firstKeptEntryId":"u2"}),
        record(
            "a2",
            Some("c1"),
            "10:00:04",
            serde_json::json!({"role":"assistant","stopReason":"stop","content":"second answer"}),
        ),
        record(
            "u3",
            Some("a2"),
            "12:00:01",
            serde_json::json!({"role":"user","content":"in the fork"}),
        ),
        record(
            "a3",
            Some("u3"),
            "12:00:02",
            serde_json::json!({"role":"assistant","stopReason":"stop","content":"fork answer"}),
        ),
    ]);
    let [turn] = session.turns.as_slice() else {
        panic!("expected only the fork's turn");
    };
    assert_eq!((turn.first_call, turn.last_call), (1, 1));
    assert_eq!(turn.prompt.as_deref(), Some("in the fork"));
    assert_eq!(turn.duration_ms, Some(1_000));
    assert_eq!(
        session.model_calls.len(),
        1,
        "the parent's calls are not the fork's"
    );
    assert!(
        session.compactions.is_empty(),
        "the parent's compaction is not the fork's"
    );
    assert_eq!(suffixes(&session, 1), vec!["c1", "u2", "a2", "u3"]);
    let inherited: Vec<&str> = session
        .context_items
        .iter()
        .filter(|item| item.metadata.get("inherited").map(String::as_str) == Some("true"))
        .filter_map(|item| item.source_record_id.as_deref())
        .collect();
    assert_eq!(inherited.len(), 3);
    assert!(!inherited.contains(&"u3"));
}

#[test]
fn command_shaped_and_unknown_records_remain_ignored() {
    let session = parse_records(&[
        message_record(
            "u1",
            None,
            serde_json::json!({"role":"user","content":"hello"}),
        ),
        serde_json::json!({"type":"command","id":"cmd","parentId":"u1","command":"echo hello","output":"hello","message":{"role":"user","content":"not context"}}),
        message_record(
            "a1",
            Some("cmd"),
            serde_json::json!({"role":"assistant","content":"answer"}),
        ),
        serde_json::json!({"type":"future-event","id":"future","parentId":"a1","content":"ignored"}),
        message_record(
            "a2",
            Some("future"),
            serde_json::json!({"role":"assistant","content":"final"}),
        ),
    ]);
    assert_eq!(suffixes(&session, 1), vec!["u1"]);
    assert_eq!(suffixes(&session, 2), vec!["u1", "a1"]);
    assert!(session
        .context_items
        .iter()
        .all(|item| !matches!(item.source_record_id.as_deref(), Some("cmd" | "future"))));
}

#[test]
fn failed_tool_lookahead_uses_only_the_selected_branch() {
    let session = parse_records(&[
        message_record(
            "u1",
            None,
            serde_json::json!({"role":"user","content":"run tools"}),
        ),
        message_record(
            "a1",
            Some("u1"),
            serde_json::json!({"role":"assistant","content":[{"type":"toolCall","id":"selected-tool","name":"bash","arguments":{}},{"type":"toolCall","id":"other-tool","name":"bash","arguments":{}}]}),
        ),
        message_record(
            "other-result",
            Some("a1"),
            serde_json::json!({"role":"toolResult","toolCallId":"other-tool","isError":true,"content":"unselected failure"}),
        ),
        message_record(
            "selected-result",
            Some("a1"),
            serde_json::json!({"role":"toolResult","toolCallId":"selected-tool","isError":true,"content":"selected failure"}),
        ),
        message_record(
            "a2",
            Some("selected-result"),
            serde_json::json!({"role":"assistant","content":"done"}),
        ),
    ]);
    assert!(session.model_calls[0].tool_calls_after[0].failed);
    assert!(!session.model_calls[0].tool_calls_after[1].failed);
    assert_eq!(suffixes(&session, 2), vec!["u1", "a1", "selected-result"]);
}

#[test]
fn branch_selection_and_compaction_are_source_local() {
    let session = fixture("compaction");
    assert_eq!(session.model_calls.len(), 3);
    assert_eq!(session.model_calls[2].context_item_ids.len(), 4);
    assert_eq!(session.compactions[0].tokens_before, Some(100));
}

fn suffixes(session: &NormalizedSession, index: usize) -> Vec<String> {
    session.model_calls[index - 1]
        .context_item_ids
        .iter()
        .map(|id| id.rsplit(':').next().unwrap_or(id).to_owned())
        .collect()
}

fn warm(id: &str, parent: &str) -> Value {
    serde_json::json!({"type":"usage","id":id,"parentId":parent,"timestamp":"2026-09-15T00:05:00Z",
        "kind":"cache_warm","provider":"anthropic","model":"claude-opus-5-6",
        "usage":{"input":2,"cacheRead":30,"cacheWrite":0,"output":1,"cost":{"total":0.01}}})
}

#[test]
fn warming_repeats_the_request_without_consuming_the_reply_or_tools() {
    use serde_json::json;
    let mut entries = vec![
        timed_message(
            "u",
            None,
            "00:00:00",
            json!({"role":"user","content":"Read"}),
        ),
        timed_message(
            "a",
            Some("u"),
            "00:00:02",
            json!({"role":"assistant","stopReason":"toolUse","provider":"anthropic","api":"anthropic-messages","model":"claude-opus-5.6","responseModel":"claude-opus-5-6","content":[{"type":"toolCall","id":"t","name":"read","arguments":{}}]}),
        ),
        warm("w", "a"),
    ];
    let pending = parse_records(&entries);
    assert_eq!(pending.turns[0].status, Some(TurnStatus::Unfinished));
    assert_eq!(pending.turns[0].duration_ms, Some(2000));
    assert_eq!(
        pending.last_activity_ms,
        pending.model_calls[0].timestamps.recorded_at_ms
    );
    entries.extend([
        message_record(
            "r",
            Some("w"),
            json!({"role":"toolResult","toolCallId":"t","toolName":"read","content":"ok"}),
        ),
        warm("w2", "r"),
        timed_message(
            "b",
            Some("w2"),
            "00:06:00",
            json!({"role":"assistant","content":"Done","stopReason":"stop"}),
        ),
    ]);
    let s = parse_records(&entries);
    assert_eq!(s.turns[0].last_call, 4);
    assert_eq!(s.turns[0].duration_ms, Some(360000));
    assert_eq!(s.model_calls[0].tool_calls_after[0].id, "t");
    for n in [2, 3] {
        let call = &s.model_calls[n - 1];
        assert_eq!(call.stop_reason.as_deref(), Some("cache-warm"));
        assert_eq!(call.target.model.as_deref(), Some("claude-opus-5.6"));
        assert_eq!(call.target.api.as_deref(), Some("anthropic-messages"));
        assert_eq!(call.reported_usage.cost.total, Some(0.01));
        assert!(call.tool_calls_after.is_empty());
        assert_eq!(suffixes(&s, n), ["u"]);
    }
    assert_eq!(suffixes(&s, 4), ["u", "a", "r"]);
    for id in ["a", "r"] {
        let item = s
            .context_items
            .iter()
            .find(|item| item.source_record_id.as_deref() == Some(id))
            .unwrap();
        assert_eq!(item.presence[0].start_call, 4);
        if id == "a" {
            assert_eq!(
                item.source_record_id.as_deref(),
                Some(s.model_calls[0].source_record_id.as_str())
            );
        } else {
            assert_eq!(
                item.source_tool_call_id.as_deref(),
                Some(s.model_calls[0].tool_calls_after[0].id.as_str())
            );
        }
    }
}

#[test]
fn trailing_warmups_do_not_move_the_end_of_a_turn() {
    use serde_json::json;
    for count in [1, 3] {
        let mut entries = vec![
            timed_message("u", None, "00:00:00", json!({"role":"user","content":"Hi"})),
            timed_message(
                "a",
                Some("u"),
                "00:00:02",
                json!({"role":"assistant","content":"Hello","stopReason":"stop","provider":"anthropic","api":"anthropic-messages","model":"other"}),
            ),
        ];
        let mut parent = "a".to_owned();
        for n in 0..count {
            let id = format!("w{n}");
            entries.push(warm(&id, &parent));
            parent = id;
        }
        entries.extend([
            timed_message(
                "next",
                Some(&parent),
                "00:10:00",
                json!({"role":"user","content":"Again"}),
            ),
            timed_message(
                "b",
                Some("next"),
                "00:10:03",
                json!({"role":"assistant","stopReason":"stop"}),
            ),
        ]);
        let s = parse_records(&entries);
        assert_eq!(s.turns.len(), 2);
        assert_eq!(s.turns[0].last_call, 1);
        assert_eq!(s.turns[0].duration_ms, Some(2000));
        assert_eq!(s.turns[1].first_call, count + 2);
        assert_eq!(
            s.model_calls[1].target.model.as_deref(),
            Some("claude-opus-5-6")
        );
        assert_eq!(s.model_calls[1].target.api, None);
        assert_eq!(suffixes(&s, count + 1), ["u"]);
        assert_eq!(suffixes(&s, count + 2), ["u", "a", "next"]);
    }
}

#[test]
fn appended_messages_do_not_change_the_request_pi_repeats() {
    use serde_json::json;
    let s = parse_records(&[
        message_record("u", None, json!({"role":"user","content":"Hello"})),
        message_record(
            "a",
            Some("u"),
            json!({"role":"assistant","content":"Hi","stopReason":"stop","provider":"anthropic","api":"anthropic-messages","model":"claude-opus-5.6","responseModel":"claude-opus-5-6"}),
        ),
        message_record(
            "cmd",
            Some("a"),
            json!({"role":"bashExecution","command":"pwd"}),
        ),
        json!({"type":"custom_message","id":"custom","parentId":"cmd","content":"Extra"}),
        message_record(
            "sys",
            Some("custom"),
            json!({"role":"system","content":"New instructions"}),
        ),
        timed_message(
            "next",
            Some("sys"),
            "00:04:00",
            json!({"role":"user","content":"Again"}),
        ),
        warm("w", "next"),
        timed_message(
            "b",
            Some("w"),
            "00:06:00",
            json!({"role":"assistant","stopReason":"stop"}),
        ),
        json!({"type":"branch_summary","id":"summary","parentId":"b","summary":"Earlier work"}),
        warm("after", "summary"),
    ]);
    assert_eq!(suffixes(&s, 2), ["u"]);
    assert_eq!(
        s.model_calls[1].target.model.as_deref(),
        Some("claude-opus-5.6")
    );
    assert_eq!(
        s.model_calls[1].target.api.as_deref(),
        Some("anthropic-messages")
    );
    assert_eq!(s.turns.len(), 2);
    assert_eq!(s.turns[0].last_call, 1);
    assert_eq!((s.turns[1].first_call, s.turns[1].last_call), (3, 3));
    assert!(suffixes(&s, 3).ends_with(&["cmd".into(), "custom".into(), "next".into()]));
    assert_eq!(suffixes(&s, 4), ["input"]);
}

#[test]
fn usage_kind_labels_are_clean_bounded_and_never_empty() {
    use serde_json::json;
    let mut long = warm("x", "u");
    long["kind"] = json!(format!("  check\n\u{202e}{}", "a".repeat(3000)));
    let mut blank = warm("y", "x");
    blank["kind"] = json!("\n\u{202e}");
    let s = parse_records(&[
        message_record("u", None, json!({"role":"user","content":"Hi"})),
        long,
        blank,
    ]);
    let reason = s.model_calls[0].stop_reason.as_deref().unwrap();
    assert!(reason.starts_with("usage:check a"));
    assert!(reason.ends_with('…'));
    assert_eq!(reason.chars().count(), "usage:".len() + 160);
    assert_eq!(
        s.model_calls[1].stop_reason.as_deref(),
        Some("usage:Other usage")
    );
}

#[test]
fn compaction_invalidates_the_repeated_request() {
    use serde_json::json;
    let s = parse_records(&[
        message_record("u", None, json!({"role":"user","content":"Hello"})),
        message_record(
            "a",
            Some("u"),
            json!({"role":"assistant","stopReason":"stop"}),
        ),
        warm("before", "a"),
        json!({"type":"compaction","id":"c","parentId":"before","summary":"Short"}),
        warm("after", "c"),
        message_record(
            "b",
            Some("after"),
            json!({"role":"assistant","stopReason":"stop"}),
        ),
    ]);
    assert_eq!(suffixes(&s, 2), ["u"]);
    assert_eq!(suffixes(&s, 3), ["input"]);
    assert_eq!(s.model_calls[3].context_item_ids.len(), 1);
    assert_eq!(
        s.model_calls[3].context_item_ids[0].as_ref(),
        s.compactions[0].summary_item_id
    );
}

#[test]
fn usage_counts_only_valid_entries_on_the_forks_own_branch() {
    use serde_json::json;
    let mut inherited = warm("old", "u");
    inherited["timestamp"] = json!("2026-09-15T00:00:01Z");
    let mut other = warm("other", "own");
    other["kind"] = json!("extension");
    let mut bad = warm("bad", "other");
    bad["usage"]["input"] = json!("oops");
    let s = parse_records(&[
        json!({"type":"session","id":"fork","parentSession":"parent.jsonl","timestamp":"2026-09-15T00:01:00Z"}),
        timed_message("u", None, "00:00:00", json!({"role":"user","content":"Hi"})),
        inherited,
        warm("abandoned", "old"),
        warm("own", "old"),
        other,
        bad,
        json!({"type":"usage","id":"missing","parentId":"bad","kind":"cache_warm"}),
    ]);
    assert_eq!(s.model_calls.len(), 2);
    assert_eq!(s.model_calls[0].source_record_id, "own");
    assert_eq!(
        s.model_calls[1].stop_reason.as_deref(),
        Some("usage:extension")
    );
    assert_eq!(s.model_calls[1].target.api, None);
    assert!(s.turns.is_empty());
    assert_eq!(s.context_items.len(), 2);
    assert!(s
        .context_items
        .iter()
        .all(|i| i.kind == ContextItemKind::UnrecordedContext));
}

#[test]
fn historical_context_membership_and_branch_selection_are_exact() {
    let simple = fixture("simple");
    assert_eq!(suffixes(&simple, 1), vec!["u1"]);
    assert_eq!(suffixes(&simple, 2), vec!["u1", "a1", "u2"]);
    let branch = fixture("branch");
    assert_eq!(suffixes(&branch, 2), vec!["u1", "a1", "u2b"]);
    let tools = fixture("tools");
    assert_eq!(suffixes(&tools, 2), vec!["u1", "a1", "r1"]);
}

#[test]
fn errored_and_aborted_assistants_are_not_reused_as_context() {
    for (fixture_name, status) in [
        ("errored-assistant", TurnStatus::Failed),
        ("aborted-assistant", TurnStatus::Interrupted),
    ] {
        let session = fixture(fixture_name);
        assert_eq!(session.turns.len(), 2);
        let turn = &session.turns[0];
        assert_eq!((turn.first_call, turn.last_call), (1, 1));
        assert_eq!(turn.status, Some(status));
        assert_eq!(turn.duration_ms, None);
        assert_eq!(session.model_calls.len(), 2);
        assert!(session.model_calls[0]
            .context_item_ids
            .iter()
            .all(|id| !id.ends_with(":entry:a1")));
        assert!(session.model_calls[1]
            .context_item_ids
            .iter()
            .all(|id| !id.ends_with(":entry:a1")));
        assert!(session
            .context_items
            .iter()
            .all(|item| !item.id.ends_with(":entry:a1")));
    }
}

#[test]
fn compaction_preserves_retained_tail_and_starts_summary_exposure() {
    let session = fixture("compaction");
    let event = &session.compactions[0];
    assert_eq!(event.before_model_call, 3);
    assert!(event
        .source_item_ids
        .iter()
        .any(|id| id.ends_with(":entry:u1")));
    assert!(event
        .retained_item_ids
        .iter()
        .any(|id| id.ends_with(":entry:r1")));
    let summary = session
        .context_items
        .iter()
        .find(|item| item.id.as_ref() == event.summary_item_id)
        .expect("summary");
    assert_eq!(
        summary.lifetime().map(|lifetime| lifetime.first_call),
        Some(3)
    );
    assert_eq!(
        summary.presence,
        vec![PresenceRange {
            start_call: 3,
            end_call: 3
        }]
    );
}

#[test]
fn terminal_compaction_summary_is_kept_without_fake_presence() {
    let session = fixture("terminal-compaction");
    let event = &session.compactions[0];
    let summary = session
        .context_items
        .iter()
        .find(|item| item.id.as_ref() == event.summary_item_id)
        .expect("summary");
    assert!(summary.presence.is_empty());
    assert_eq!(summary.lifetime(), None);
}

#[test]
fn malformed_or_unknown_content_is_preserved_as_unsupported() {
    let message = serde_json::json!({
        "content": [
            {"type": "text", "text": "known"},
            {"type": "futureBlock", "value": "do not expose"},
            {"type": "toolCall", "id": "call-1", "name": "bash"}
        ]
    });
    let blocks = assistant_blocks(&message);
    assert!(matches!(blocks[0], AssistantContentBlock::Text(_)));
    assert!(matches!(blocks[1], AssistantContentBlock::Unsupported));
    assert!(matches!(blocks[2], AssistantContentBlock::Unsupported));

    let content = message_content(Some(&serde_json::json!({
        "content": [{"type": "futureBlock", "value": "do not expose"}]
    })));
    assert!(matches!(content.parts[0], ContentPart::Unsupported));
}

#[test]
fn canonical_tool_arguments_are_sorted_and_serde_escaped() {
    let first: Value =
        serde_json::from_str(r#"{"z":"é","a":{"quote":"\\\"","items":[null,true,2]}}"#)
            .expect("JSON");
    let second: Value =
        serde_json::from_str(r#"{"a":{"items":[null,true,2],"quote":"\\\""},"z":"é"}"#)
            .expect("JSON");
    assert_eq!(canonical_json(&first), canonical_json(&second));
    assert_eq!(
        canonical_json(&first),
        r#"{"a":{"items":[null,true,2],"quote":"\\\""},"z":"é"}"#
    );
}

#[test]
fn source_labels_use_matched_tool_arguments_and_visible_message_text() {
    let records = vec![
        serde_json::json!({"type":"session","id":"labels","cwd":"/tmp/project"}),
        message_record(
            "u1",
            None,
            serde_json::json!({"role":"user","content":[{"type":"text","text":"\n  Fix parser  \nsecond line"}]}),
        ),
        message_record(
            "a1",
            Some("u1"),
            serde_json::json!({
                "role":"assistant",
                "stopReason":"toolUse",
                "content":[
                    {"type":"toolCall","id":"read-1","name":"read","arguments":{"path":"src/analysis/../analysis/mod.rs"}},
                    {"type":"toolCall","id":"write-1","name":"write","arguments":{"path":"src/new.rs","content":"private body omitted"}},
                    {"type":"toolCall","id":"edit-1","name":"edit","arguments":{"path":"src/old.rs","edits":[]}},
                    {"type":"toolCall","id":"bash-1","name":"bash","arguments":{"command":" \n cargo test\t--workspace  "}},
                    {"type":"toolCall","id":"grep-1","name":"grep","arguments":{"pattern":"toolCallId"}},
                    {"type":"toolCall","id":"find-1","name":"find","arguments":{"pattern":"**/*.rs"}},
                    {"type":"toolCall","id":"read-2","name":"read","arguments":{"path":"/tmp/project/src/analysis/mod.rs"}}
                ]
            }),
        ),
        message_record(
            "r1",
            Some("a1"),
            serde_json::json!({"role":"toolResult","toolCallId":"read-1","toolName":"read","content":"ok"}),
        ),
        message_record(
            "r2",
            Some("r1"),
            serde_json::json!({"role":"toolResult","toolCallId":"write-1","toolName":"write","content":"ok"}),
        ),
        message_record(
            "r3",
            Some("r2"),
            serde_json::json!({"role":"toolResult","toolCallId":"edit-1","toolName":"edit","content":"ok"}),
        ),
        message_record(
            "r4",
            Some("r3"),
            serde_json::json!({"role":"toolResult","toolCallId":"bash-1","toolName":"bash","content":"ok"}),
        ),
        message_record(
            "r5",
            Some("r4"),
            serde_json::json!({"role":"toolResult","toolCallId":"grep-1","toolName":"grep","content":"ok"}),
        ),
        message_record(
            "r6",
            Some("r5"),
            serde_json::json!({"role":"toolResult","toolCallId":"find-1","toolName":"find","content":"ok"}),
        ),
        message_record(
            "r7",
            Some("r6"),
            serde_json::json!({"role":"toolResult","toolCallId":"read-2","toolName":"read","content":"ok"}),
        ),
        message_record(
            "a2",
            Some("r7"),
            serde_json::json!({"role":"assistant","stopReason":"stop","content":[{"type":"text","text":" \n Completed successfully\nmore detail"}]}),
        ),
        message_record(
            "u3",
            Some("a2"),
            serde_json::json!({"role":"user","content":"next turn"}),
        ),
        message_record(
            "a3",
            Some("u3"),
            serde_json::json!({"role":"assistant","stopReason":"stop","content":"done"}),
        ),
    ];
    let session = parse_records(&records);

    assert_eq!(item_label_for_record(&session, "u1"), "User · Fix parser");
    assert_eq!(
        item_label_for_record(&session, "a1"),
        "Assistant · read, write, edit, +4 more"
    );
    assert_eq!(
        item_label_for_record(&session, "r1"),
        "Read result · src/analysis/mod.rs"
    );
    assert_eq!(
        item_label_for_record(&session, "r2"),
        "Write result · src/new.rs"
    );
    assert_eq!(
        item_label_for_record(&session, "r3"),
        "Edit result · src/old.rs"
    );
    assert_eq!(
        item_label_for_record(&session, "r4"),
        "Bash result · cargo test --workspace"
    );
    assert_eq!(
        item_label_for_record(&session, "r5"),
        "Grep result · toolCallId"
    );
    assert_eq!(
        item_label_for_record(&session, "r6"),
        "Find result · **/*.rs"
    );
    assert_eq!(
        item_label_for_record(&session, "r7"),
        item_label_for_record(&session, "r1")
    );
    assert_eq!(
        item_label_for_record(&session, "a2"),
        "Assistant · Completed successfully"
    );

    let repeated = parse_records(&records);
    assert_eq!(
        item_label_for_record(&repeated, "r1"),
        item_label_for_record(&session, "r1")
    );
    let mut appended_records = records.clone();
    appended_records.push(message_record(
        "u4",
        Some("a3"),
        serde_json::json!({"role":"user","content":"unrelated later request"}),
    ));
    let appended = parse_records(&appended_records);
    assert_eq!(
        item_label_for_record(&appended, "r1"),
        item_label_for_record(&session, "r1")
    );
    let mut reordered = session.clone();
    reordered.context_items.reverse();
    assert_eq!(
        item_label_for_record(&reordered, "r1"),
        item_label_for_record(&session, "r1")
    );
    let mut filtered = session.clone();
    filtered
        .context_items
        .retain(|item| item.source_record_id.as_deref() != Some("r1"));
    assert_eq!(
        item_label_for_record(&filtered, "r7"),
        item_label_for_record(&session, "r7")
    );
}

#[test]
fn tool_result_labels_fall_back_on_missing_wrong_ambiguous_or_mismatched_metadata() {
    let session = parse_records(&[
        serde_json::json!({"type":"session","id":"fallbacks","cwd":"/tmp/project"}),
        message_record(
            "u1",
            None,
            serde_json::json!({"role":"user","content":"start"}),
        ),
        message_record(
            "a1",
            Some("u1"),
            serde_json::json!({
                "role":"assistant",
                "stopReason":"toolUse",
                "content":[
                    {"type":"toolCall","id":"wrong-args","name":"read","arguments":{"path":12}},
                    {"type":"toolCall","id":"unknown","name":"customSearch","arguments":{"query":"private"}},
                    {"type":"toolCall","id":"duplicate","name":"read","arguments":{"path":"first.rs"}},
                    {"type":"toolCall","id":"duplicate","name":"read","arguments":{"path":"second.rs"}},
                    {"type":"toolCall","id":"mismatch","name":"read","arguments":{"path":"secret.rs"}},
                    {"type":"toolCall","id":"known","name":"read","arguments":{"path":"src/known.rs"}},
                    {"type":"toolCall","id":"no-command","name":"bash","arguments":{"timeout":2}}
                ]
            }),
        ),
        message_record(
            "r1",
            Some("a1"),
            serde_json::json!({"role":"toolResult","toolCallId":"wrong-args","toolName":"read","content":"ok"}),
        ),
        message_record(
            "r2",
            Some("r1"),
            serde_json::json!({"role":"toolResult","toolCallId":"unknown","toolName":"customSearch","content":"ok"}),
        ),
        message_record(
            "r3",
            Some("r2"),
            serde_json::json!({"role":"toolResult","toolCallId":"duplicate","toolName":"read","content":"ok"}),
        ),
        message_record(
            "r4",
            Some("r3"),
            serde_json::json!({"role":"toolResult","toolName":"bash","content":"ok"}),
        ),
        message_record(
            "r5",
            Some("r4"),
            serde_json::json!({"role":"toolResult","toolCallId":"mismatch","toolName":"write","content":"ok"}),
        ),
        message_record(
            "r6",
            Some("r5"),
            serde_json::json!({"role":"toolResult","toolCallId":"known","content":"ok"}),
        ),
        message_record(
            "r7",
            Some("r6"),
            serde_json::json!({"role":"toolResult","toolCallId":"no-command","toolName":"bash","content":"ok"}),
        ),
        message_record(
            "a2",
            Some("r7"),
            serde_json::json!({"role":"assistant","stopReason":"stop","content":"done"}),
        ),
    ]);

    assert_eq!(item_label_for_record(&session, "r1"), "Read result");
    assert_eq!(item_label_for_record(&session, "r2"), "customSearch result");
    assert_eq!(item_label_for_record(&session, "r3"), "Read result");
    assert_eq!(item_label_for_record(&session, "r4"), "Bash result");
    assert_eq!(item_label_for_record(&session, "r5"), "Write result");
    assert_eq!(
        item_label_for_record(&session, "r6"),
        "Read result · src/known.rs"
    );
    assert_eq!(item_label_for_record(&session, "r7"), "Bash result");
}

#[test]
fn tool_matching_is_scoped_to_the_selected_branch() {
    let session = parse_records(&[
        serde_json::json!({"type":"session","id":"branches","cwd":"/tmp/project"}),
        message_record(
            "u1",
            None,
            serde_json::json!({"role":"user","content":"start"}),
        ),
        message_record(
            "a-left",
            Some("u1"),
            serde_json::json!({"role":"assistant","stopReason":"toolUse","content":[{"type":"toolCall","id":"shared","name":"read","arguments":{"path":"left.rs"}}]}),
        ),
        message_record(
            "r-left",
            Some("a-left"),
            serde_json::json!({"role":"toolResult","toolCallId":"shared","toolName":"read","content":"left"}),
        ),
        message_record(
            "a-right",
            Some("u1"),
            serde_json::json!({"role":"assistant","stopReason":"toolUse","content":[{"type":"toolCall","id":"shared","name":"read","arguments":{"path":"right.rs"}}]}),
        ),
        message_record(
            "r-right",
            Some("a-right"),
            serde_json::json!({"role":"toolResult","toolCallId":"shared","toolName":"read","content":"right"}),
        ),
        message_record(
            "a-end",
            Some("r-right"),
            serde_json::json!({"role":"assistant","stopReason":"stop","content":"done"}),
        ),
    ]);

    assert_eq!(
        item_label_for_record(&session, "r-right"),
        "Read result · right.rs"
    );
    assert!(!session
        .context_items
        .iter()
        .any(|item| { item.source_record_id.as_deref() == Some("r-left") }));
}

#[test]
fn message_fallbacks_cover_images_and_unavailable_content() {
    let session = parse_records(&[
        serde_json::json!({"type":"session","id":"message-fallbacks"}),
        message_record(
            "u-image",
            None,
            serde_json::json!({"role":"user","content":[{"type":"image","data":"AA==","mimeType":"image/png"}]}),
        ),
        message_record(
            "a-image",
            Some("u-image"),
            serde_json::json!({"role":"assistant","stopReason":"stop","content":[{"type":"image","data":"AA==","mimeType":"image/png"}]}),
        ),
        message_record(
            "u-missing",
            Some("a-image"),
            serde_json::json!({"role":"user"}),
        ),
        message_record(
            "a-missing",
            Some("u-missing"),
            serde_json::json!({"role":"assistant","stopReason":"stop"}),
        ),
        message_record(
            "u-text",
            Some("a-missing"),
            serde_json::json!({"role":"user","content":"continued"}),
        ),
        message_record(
            "a-end",
            Some("u-text"),
            serde_json::json!({"role":"assistant","stopReason":"stop","content":"done"}),
        ),
    ]);

    assert_eq!(item_label_for_record(&session, "u-image"), "User · Image");
    assert_eq!(
        item_label_for_record(&session, "a-image"),
        "Assistant · Image"
    );
    assert_eq!(item_label_for_record(&session, "u-missing"), "User message");
    assert_eq!(
        item_label_for_record(&session, "a-missing"),
        "Assistant response"
    );
}

#[test]
fn other_context_kinds_keep_explicit_kind_specific_labels() {
    let invocations = HashMap::<&str, Vec<ToolInvocation<'_>>>::new();
    let assistant_with_text_and_tool = serde_json::json!({
        "content": [
            {"type":"text","text":"  Visible answer\nignored suffix"},
            {"type":"toolCall","id":"tool-1","name":"read","arguments":{"path":"private.rs"}}
        ]
    });
    assert_eq!(
        item_label(
            ContextItemKind::AssistantMessage,
            Some(&assistant_with_text_and_tool),
            &invocations,
            None,
        ),
        "Assistant · Visible answer"
    );
    for (kind, expected) in [
        (ContextItemKind::System, "System context"),
        (ContextItemKind::ToolDefinition, "Tool definition"),
        (ContextItemKind::CustomMessage, "Agent-added context"),
        (ContextItemKind::BranchSummary, "Branch summary"),
        (ContextItemKind::CompactionSummary, "Compaction summary"),
        (ContextItemKind::Other, "Context item"),
    ] {
        assert_eq!(item_label(kind, None, &invocations, None), expected);
    }
}

#[test]
fn malformed_parent_is_reported_by_adapter() {
    let file = File::open("fixtures/pi/malformed-parent.jsonl").expect("fixture");
    let error = parse(&mut BufReader::new(file)).expect_err("must fail");
    assert!(error.to_string().contains("broken parent link"));
    assert!(matches!(error, SourceError::InvalidStructure(_)));
}

#[test]
fn compaction_summary_is_required_but_explicit_empty_is_supported() {
    for summary in [
        None,
        Some(serde_json::Value::Null),
        Some(serde_json::json!(12)),
    ] {
        let mut compaction = serde_json::json!({
            "type": "compaction",
            "id": "c1",
            "parentId": "a1",
            "firstKeptEntryId": "a1",
        });
        if let Some(summary) = summary {
            compaction["summary"] = summary;
        }
        let records = [
            serde_json::json!({"type":"session","id":"summary-required"}),
            message_record(
                "u1",
                None,
                serde_json::json!({"role":"user","content":"start"}),
            ),
            message_record(
                "a1",
                Some("u1"),
                serde_json::json!({"role":"assistant","stopReason":"stop","content":"done"}),
            ),
            compaction,
        ];
        let jsonl = records
            .iter()
            .map(|record| serde_json::to_string(record).expect("JSON record"))
            .collect::<Vec<_>>()
            .join("\n");
        let error =
            parse(&mut Cursor::new(jsonl)).expect_err("missing or invalid summary must fail");
        assert!(matches!(error, SourceError::RequiredField { .. }));
    }

    let session = parse_records(&[
        serde_json::json!({"type":"session","id":"empty-summary"}),
        message_record(
            "u1",
            None,
            serde_json::json!({"role":"user","content":"start"}),
        ),
        message_record(
            "a1",
            Some("u1"),
            serde_json::json!({"role":"assistant","stopReason":"stop","content":"done"}),
        ),
        serde_json::json!({
            "type":"compaction",
            "id":"c1",
            "parentId":"a1",
            "summary":"",
            "firstKeptEntryId":"a1"
        }),
    ]);
    let summary = session
        .context_items
        .iter()
        .find(|item| item.kind == ContextItemKind::CompactionSummary)
        .expect("summary item");
    assert!(matches!(
        summary.payload,
        TokenizationPayload::CompactionSummary(ref text) if text.is_empty()
    ));
}

#[test]
fn selected_source_usage_above_safe_integer_is_rejected() {
    let records = [
        serde_json::json!({"type":"session","id":"numeric"}),
        message_record(
            "u1",
            None,
            serde_json::json!({"role":"user","content":"start"}),
        ),
        message_record(
            "a1",
            Some("u1"),
            serde_json::json!({
                "role":"assistant",
                "stopReason":"stop",
                "content":"done",
                "usage":{"input":9007199254740992u64}
            }),
        ),
    ];
    let jsonl = records
        .iter()
        .map(|record| serde_json::to_string(record).expect("JSON record"))
        .collect::<Vec<_>>()
        .join("\n");
    let error = parse(&mut Cursor::new(jsonl)).expect_err("unsafe usage must fail");
    assert!(matches!(
        error,
        SourceError::UnsafeInteger {
            field: "usage.input"
        }
    ));
}

#[test]
fn claude_thinking_is_a_reported_item_that_follows_the_models_retention() {
    let session = |model: &str| {
        let assistant = |id: &str, parent: &str| {
            serde_json::json!({"type": "message", "id": id, "parentId": parent, "message": {
                "role": "assistant", "provider": "github-copilot", "model": model, "api": "anthropic-messages",
                "stopReason": "stop",
                "content": [{"type": "thinking", "thinking": "A short summary."}, {"type": "text", "text": "Answer."}],
                "usage": {"input": 10, "output": 50, "cacheRead": 0, "cacheWrite": 0, "reasoning": 40}}})
        };
        let user = |id: &str, parent: Option<&str>| {
            serde_json::json!({"type": "message", "id": id, "parentId": parent, "message": {
                "role": "user", "content": [{"type": "text", "text": "Question."}]}})
        };
        parse_records(&[
            serde_json::json!({"type": "session", "version": 3, "id": "thinking", "timestamp": "2026-10-01T00:00:00Z", "cwd": "/tmp"}),
            user("u1", None),
            assistant("a1", "u1"),
            user("u2", Some("a1")),
            assistant("a2", "u2"),
        ])
    };
    let thinking_in_second_call = |session: &NormalizedSession| {
        session.model_calls[1]
            .context_item_ids
            .iter()
            .any(|id| id.ends_with(":thinking"))
    };
    let keeps = session("claude-opus-5.5");
    assert!(thinking_in_second_call(&keeps));
    let thinking = keeps
        .context_items
        .iter()
        .find(|item| item.kind == ContextItemKind::Thinking)
        .expect("thinking item");
    assert!(matches!(
        thinking.payload,
        TokenizationPayload::ReportedThinking { tokens: 40, .. }
    ));
    assert!(keeps.context_items.iter().any(|item| matches!(
        item.payload,
        TokenizationPayload::AssistantMessage {
            thinking_reported: true,
            ..
        }
    )));
    assert!(!thinking_in_second_call(&session("claude-sonnet-4.5")));
    assert!(!session("gpt-6-sol")
        .context_items
        .iter()
        .any(|item| item.kind == ContextItemKind::Thinking));
}

#[test]
fn a_compaction_that_records_its_usage_is_a_call_before_the_compaction() {
    let lines: Vec<Value> = std::fs::read_to_string("fixtures/pi/compaction.jsonl")
        .expect("fixture")
        .lines()
        .map(|line| {
            let mut record: Value = serde_json::from_str(line).expect("record");
            if record["type"] == "compaction" {
                record["timestamp"] = Value::from("2026-01-01T00:00:05Z");
                record["usage"] = serde_json::json!({
                    "input": 40, "output": 8, "cacheRead": 0, "cacheWrite": 0, "totalTokens": 48,
                    "cost": {"input": 0.04, "output": 0.02, "cacheRead": 0, "cacheWrite": 0, "total": 0.06}
                });
            }
            record
        })
        .collect();
    let session = parse_records(&lines);
    let without = fixture("compaction");
    assert_eq!(session.model_calls.len(), without.model_calls.len() + 1);

    let call = &session.model_calls[2];
    assert_eq!(call.stop_reason.as_deref(), Some("compaction-call"));
    assert_eq!(call.target.model.as_deref(), Some("model-1"));
    assert_eq!(call.reported_usage.input, Some(40));
    assert_eq!(call.reported_usage.cost.total, Some(0.06));
    let [input_id] = call.context_item_ids.as_slice() else {
        panic!("one input item: {:?}", call.context_item_ids);
    };
    let input = session
        .context_items
        .iter()
        .find(|item| item.id == *input_id)
        .expect("input item");
    assert_eq!(input.label, "Compaction input · not recorded");
    assert!(matches!(
        input.payload,
        TokenizationPayload::UnrecordedContext { tokens: 40, .. }
    ));

    let compaction = &session.compactions[0];
    assert_eq!(compaction.before_model_call, 4);
    assert_eq!(compaction.details.summary_call, Some(3));
    assert_eq!(
        compaction.details.rule,
        Some(crate::domain::CompactionRule::KeptFromEntry)
    );
    assert_eq!(
        session.model_calls[3].compaction_before.as_deref(),
        Some(compaction.id.as_str())
    );
    assert_eq!(without.compactions[0].details.summary_call, None);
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
        let session = parse_records(&[
            message_record("u", None, serde_json::json!({"role":"user","content":text})),
            message_record(
                "a",
                Some("u"),
                serde_json::json!({"role":"assistant","content":[{"type":"text","text":"Done"}],"stopReason":"stop"}),
            ),
        ]);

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
