use super::discovery::{find_files, parse_workspace, read_listing, ListingCache};
use super::reconstruct::tool_action;
use crate::domain::{
    ContextItemKind, Harness, Limitation, NormalizedSession, ToolAction, TurnStatus,
};
use crate::source::{FileReader, LoadedSession};
use serde_json::json;
use std::{fs, path::PathBuf};

fn home() -> PathBuf {
    fs::canonicalize("fixtures/copilot/home").expect("fixture home")
}

fn session_id(number: &str) -> String {
    format!("1c000000-0000-4000-8000-000000000{number}")
}

fn events(number: &str) -> PathBuf {
    home()
        .join("session-state")
        .join(session_id(number))
        .join("events.jsonl")
}

fn load(number: &str) -> LoadedSession {
    FileReader::Copilot
        .load_path(&events(number))
        .expect("loads")
}

fn labels(session: &NormalizedSession, call: usize) -> Vec<String> {
    session.model_calls[call]
        .context_item_ids
        .iter()
        .map(|id| {
            session
                .context_items
                .iter()
                .find(|item| item.id == *id)
                .map(|item| item.label.clone())
                .unwrap_or_else(|| panic!("{id} is not an item"))
        })
        .collect()
}

fn turn_log(events: &[(&str, serde_json::Value)]) -> NormalizedSession {
    let log = events.iter().enumerate().map(|(index, (kind, data))| {
        let mut event = json!({"type": kind, "data": data, "timestamp": format!("2026-11-01T00:00:{index:02}.000Z")});
        for key in ["checkpoint", "agentId"] {
            if let Some(value) = data.get(key) {
                event[key] = value.clone();
            }
        }
        event.to_string()
    }).collect::<Vec<_>>().join("\n");
    super::reconstruct::reconstruct(&log, "synthetic")
        .expect("turn log")
        .normalized
}

#[test]
fn activity_uses_main_events_and_ignores_checkpoints_and_subagents() {
    let session = turn_log(&[
        ("session.start", json!({})),
        ("user.message", json!({"content": "Check the table"})),
        ("tool.execution_complete", json!({"toolCallId": "read"})),
        (
            "assistant.message",
            json!({"content": "Old reply", "checkpoint": true}),
        ),
        (
            "assistant.message",
            json!({"content": "Subagent reply", "agentId": "worker"}),
        ),
        ("session.resume", json!({})),
    ]);
    let expected = "2026-11-01T00:00:02Z"
        .parse::<chrono::DateTime<chrono::Utc>>()
        .unwrap();
    assert_eq!(session.last_activity_ms, Some(expected.timestamp_millis()));
}

fn turn_usage() -> serde_json::Value {
    json!({"usage":{"finishReason":"stop","inputTokens":10,"outputTokens":5}})
}

#[test]
fn cache_share_uses_inclusive_input_across_endpoints_without_changing_call_policies() {
    let mut events = vec![("user.message", json!({"content":"Start"}))];
    for usage in [
        json!({"apiEndpoint":"/chat/completions","inputTokens":300,"cacheReadTokens":200,"cacheWriteTokens":100}),
        json!({"inputTokens":100,"cacheReadTokens":0}),
        json!({"apiEndpoint":"/responses","inputTokens":100}),
        json!({"apiEndpoint":"/v1/messages","inputTokens":100,"cacheReadTokens":-1}),
        json!({"inputTokens":100,"cacheReadTokens":9007199254740992_u64}),
        json!({"inputTokens":100,"cacheReadTokens":90,"cacheWriteTokens":11}),
        json!({"inputTokens":100,"cacheReadTokens":90,"cacheWriteTokens":"bad"}),
        json!({"inputTokens":100,"cacheReadTokens":90,"outputTokens":5,"totalTokens":106}),
        json!({"cacheReadTokens":0}),
    ] {
        events.extend([
            ("assistant.turn_start", json!({})),
            ("session.usage_record", json!({"usage":usage})),
            ("assistant.message", json!({"content":"Done"})),
            ("assistant.turn_end", json!({})),
        ]);
    }
    let analysis = crate::analysis::analyze_without_tokenization(turn_log(&events));
    assert_eq!(analysis.model_calls[0].economics.policy_id, None);
    assert_eq!(analysis.model_calls[1].economics.policy_id, None);
    assert_eq!(
        analysis.model_calls[2].economics.cache_read_ratio,
        Some(0.0)
    );
    assert_eq!(analysis.economics.cache_read_eligible_calls, 2);
    assert_eq!(analysis.economics.cache_read_prompt_tokens, Some(400));
    assert_eq!(analysis.economics.cache_read_tokens, Some(200));
    assert_eq!(analysis.economics.cache_read_ratio, Some(0.5));
}

#[test]
fn cache_share_distinguishes_missing_reads_from_explicit_zero_with_writes() {
    let mut events = vec![("user.message", json!({"content":"Start"}))];
    for usage in [
        json!({"apiEndpoint":"/responses","inputTokens":100,"cacheWriteTokens":20}),
        json!({"apiEndpoint":"/responses","inputTokens":100,"cacheWriteTokens":20,"cacheReadTokens":0}),
    ] {
        events.extend([
            ("assistant.turn_start", json!({})),
            ("session.usage_record", json!({"usage":usage})),
            ("assistant.message", json!({"content":"Done"})),
            ("assistant.turn_end", json!({})),
        ]);
    }
    let analysis = crate::analysis::analyze_without_tokenization(turn_log(&events));
    let calls = &analysis.model_calls;
    for call in calls {
        assert_eq!(call.economics.cache_read_ratio, Some(0.0));
        assert_eq!(call.economics.cache_write_ratio, Some(0.2));
    }
    assert!(!calls[0].economics.cache_read_measured);
    assert!(calls[1].economics.cache_read_measured);
}

#[test]
fn cache_share_counts_the_app_compaction_once_and_preserves_cli_zero() {
    let app = crate::analysis::analyze_without_tokenization(load("001").normalized);
    assert_eq!(app.economics.cache_read_eligible_calls, 5);
    assert_eq!(app.economics.cache_read_tokens, Some(3730));
    assert_eq!(app.economics.cache_read_prompt_tokens, Some(6950));
    let cli = crate::analysis::analyze_without_tokenization(load("002").normalized);
    assert_eq!(cli.economics.cache_read_eligible_calls, 1);
    assert_eq!(cli.economics.cache_read_prompt_tokens, Some(1100));
    assert_eq!(cli.economics.cache_read_ratio, Some(0.0));
}

#[test]
fn app_turns_skip_background_compaction_and_link_the_prompt_in_analysis() {
    use crate::analysis::{analyze, AnalysisConfig, TokenizationPolicy};

    let analysis = analyze(
        load("001").normalized,
        AnalysisConfig {
            tokenization: TokenizationPolicy::Off,
            perf_diagnostics: false,
        },
    )
    .expect("analysis");
    assert_eq!(analysis.turns.len(), 2);
    let first = &analysis.turns[0];
    let second = &analysis.turns[1];
    assert_eq!((first.first_call, first.last_call), (1, 3));
    assert_eq!((second.first_call, second.last_call), (5, 5));
    assert_eq!(first.status, Some(TurnStatus::Completed));
    assert_eq!(first.duration_ms, Some(8001));
    assert!(first.duration_estimated);
    assert_eq!(second.status, Some(TurnStatus::Completed));
    assert_eq!(second.duration_ms, Some(2001));
    assert_eq!(first.prompt.as_deref(), Some("List the files"));
    assert!(analysis
        .context_items
        .iter()
        .any(|item| Some(&item.id) == first.prompt_item_id.as_ref() && item.kind == "userMessage"));
    let summary = serde_json::to_value(first).expect("turn JSON");
    assert_eq!(summary["summary"]["reportedCompletionTokens"], 110);
}

#[test]
fn queued_and_steering_messages_do_not_replace_the_active_interaction() {
    let events = [
        (
            "user.message",
            json!({"content":"First", "interactionId":"a"}),
        ),
        ("assistant.turn_start", json!({"interactionId":"a"})),
        ("session.usage_record", turn_usage()),
        (
            "assistant.message",
            json!({"content":"Checking", "toolRequests":[{"toolCallId":"tool"}]}),
        ),
        (
            "user.message",
            json!({"content":"Queued", "delivery":"queued", "interactionId":"b"}),
        ),
        (
            "user.message",
            json!({"content":"Steering", "delivery":"steering", "interactionId":"c"}),
        ),
        (
            "tool.execution_complete",
            json!({"toolCallId":"tool", "success":true}),
        ),
        ("assistant.turn_end", json!({})),
        ("assistant.turn_start", json!({"interactionId":"a"})),
        ("session.usage_record", turn_usage()),
        ("assistant.message", json!({"content":"First reply"})),
        ("assistant.turn_end", json!({})),
        ("assistant.turn_start", json!({"interactionId":"b"})),
        ("session.usage_record", turn_usage()),
        ("assistant.message", json!({"content":"Second reply"})),
    ];
    let turns = turn_log(&events).turns;
    assert_eq!(turns.len(), 2);
    assert_eq!((turns[0].first_call, turns[0].last_call), (1, 2));
    assert_eq!(turns[0].prompt.as_deref(), Some("First"));
    assert_eq!(turns[0].status, Some(TurnStatus::Completed));
    assert_eq!((turns[1].first_call, turns[1].last_call), (3, 3));
    assert_eq!(turns[1].prompt.as_deref(), Some("Queued"));
    assert_eq!(turns[1].duration_ms, Some(2000));
}

#[test]
fn repeated_interaction_ids_use_the_newest_message_and_unknown_or_absent_ids_are_unowned() {
    let session = turn_log(&[
        (
            "user.message",
            json!({"content":"First", "interactionId":"repeat"}),
        ),
        (
            "assistant.turn_start",
            json!({"interactionId":"repeat", "turnId":"0"}),
        ),
        ("session.usage_record", turn_usage()),
        ("assistant.message", json!({"content":"Reply"})),
        ("assistant.turn_end", json!({})),
        (
            "user.message",
            json!({"content":"Second", "interactionId":"repeat"}),
        ),
        (
            "assistant.turn_start",
            json!({"interactionId":"other", "turnId":"0"}),
        ),
        ("session.usage_record", turn_usage()),
        ("assistant.turn_end", json!({})),
        ("assistant.turn_start", json!({"turnId":"0"})),
        ("session.usage_record", turn_usage()),
        ("assistant.turn_end", json!({})),
        (
            "assistant.turn_start",
            json!({"interactionId":"repeat", "turnId":"0"}),
        ),
        ("session.usage_record", turn_usage()),
    ]);
    assert_eq!(session.model_calls.len(), 4);
    assert_eq!(session.turns.len(), 2);
    assert_eq!(session.turns[0].last_call, 1);
    assert_eq!(session.turns[1].first_call, 4);
    assert_eq!(session.turns[1].prompt.as_deref(), Some("Second"));
    assert_eq!(session.turns[1].status, Some(TurnStatus::Unfinished));
}

#[test]
fn resume_and_filtered_events_do_not_reattribute_calls_or_abort() {
    let session = turn_log(&[
        (
            "user.message",
            json!({"content":"Before resume", "interactionId":"a"}),
        ),
        ("assistant.turn_start", json!({"interactionId":"a"})),
        ("session.usage_record", turn_usage()),
        ("assistant.turn_end", json!({})),
        ("session.resume", json!({})),
        (
            "user.message",
            json!({"content":"Checkpoint", "interactionId":"a", "checkpoint":true}),
        ),
        ("assistant.turn_start", json!({"interactionId":"a"})),
        ("session.usage_record", turn_usage()),
        ("assistant.turn_end", json!({})),
        (
            "user.message",
            json!({"content":"After resume", "interactionId":"b"}),
        ),
        ("assistant.turn_start", json!({"interactionId":"b"})),
        ("session.usage_record", turn_usage()),
        (
            "user.message",
            json!({"content":"Subagent", "agentId":"child"}),
        ),
        ("abort", json!({"agentId":"child"})),
        ("abort", json!({"checkpoint":true})),
        ("abort", json!({"reason":"user"})),
    ]);
    assert_eq!(session.turns.len(), 2);
    assert_eq!(session.turns[0].last_call, 2);
    assert_eq!(session.turns[0].prompt.as_deref(), Some("Before resume"));
    assert_eq!(session.turns[0].status, None);
    assert_eq!(session.turns[0].duration_ms, None);
    assert_eq!(session.turns[1].first_call, 3);
    assert_eq!(session.turns[1].status, Some(TurnStatus::Interrupted));
    assert_eq!(session.turns[1].duration_ms, Some(6000));
}

#[test]
fn stop_with_tool_work_is_not_completion_and_retry_can_complete() {
    let events = [
        (
            "user.message",
            json!({"content":"Start", "interactionId":"a"}),
        ),
        ("assistant.turn_start", json!({"interactionId":"a"})),
        ("session.usage_record", turn_usage()),
        (
            "assistant.message",
            json!({"content":"Using a tool", "toolRequests":[{"toolCallId":"tool"}]}),
        ),
        ("assistant.turn_end", json!({})),
        (
            "tool.execution_complete",
            json!({"toolCallId":"tool", "success":true}),
        ),
        ("assistant.turn_start", json!({"interactionId":"a"})),
        ("model.call_failure", json!({})),
        ("assistant.turn_end", json!({})),
        ("assistant.turn_start", json!({"interactionId":"a"})),
        ("session.usage_record", turn_usage()),
        ("assistant.message", json!({"content":"Done"})),
        ("assistant.turn_end", json!({})),
    ];
    let open = turn_log(&events[..6]);
    assert_eq!(open.turns[0].status, Some(TurnStatus::Unfinished));
    assert_eq!(open.turns[0].duration_ms, Some(5000));
    let retried = turn_log(&events);
    assert_eq!(retried.turns.len(), 1);
    assert_eq!(
        (retried.turns[0].first_call, retried.turns[0].last_call),
        (1, 2)
    );
    assert_eq!(retried.turns[0].status, Some(TurnStatus::Completed));
    assert_eq!(retried.turns[0].duration_ms, Some(11000));
    let missing_tool_end = events
        .iter()
        .enumerate()
        .filter(|(i, _)| *i != 5)
        .map(|(_, event)| event.clone())
        .collect::<Vec<_>>();
    assert_eq!(
        turn_log(&missing_tool_end).turns[0].status,
        Some(TurnStatus::Unfinished)
    );
}

#[test]
fn harness_metadata_uses_the_original_message_and_injections_do_not_start_turns() {
    let session = turn_log(&[
        (
            "user.message",
            json!({"content":"[bb system]\nWork", "transformedContent":"Wrapped by Copilot", "interactionId":"a"}),
        ),
        ("assistant.turn_start", json!({"interactionId":"a"})),
        ("session.usage_record", turn_usage()),
        ("assistant.message", json!({"content":"Answer"})),
        ("assistant.turn_end", json!({})),
        (
            "user.message",
            json!({"content":"Continue", "isAutopilotContinuation":true}),
        ),
        (
            "user.message",
            json!({"content":"Instruction", "source":"skill-synthetic", "delivery":"idle", "interactionId":"injected"}),
        ),
        (
            "user.message",
            json!({"content":"Agent instruction", "source":"agent-synthetic"}),
        ),
        ("assistant.turn_start", json!({"interactionId":"injected"})),
        ("session.usage_record", turn_usage()),
        ("assistant.message", json!({"content":"Answer"})),
        ("assistant.turn_end", json!({})),
        (
            "user.message",
            json!({"content":"Typed", "transformedContent":"[bb system]\nNot the original", "interactionId":"b"}),
        ),
        ("assistant.turn_start", json!({"interactionId":"b"})),
        ("session.usage_record", turn_usage()),
    ]);
    assert_eq!(session.turns.len(), 2);
    assert_eq!(session.turns[0].starter.as_deref(), Some("bbSystem"));
    assert_eq!(session.turns[0].last_call, 1);
    assert_eq!(session.turns[1].first_call, 3);
    let users: Vec<_> = session
        .context_items
        .iter()
        .filter(|item| item.kind == ContextItemKind::UserMessage)
        .collect();
    for (item, starter) in users.iter().zip([
        "bbSystem",
        "injectedContext",
        "injectedContext",
        "injectedContext",
    ]) {
        assert_eq!(item.metadata["sentBy"], "harness");
        assert_eq!(item.metadata["turnStarter"], starter);
    }
    assert!(!users[4].metadata.contains_key("sentBy"));
    assert_eq!(
        crate::domain::prompt::typed_prompts(&session).collect::<Vec<_>>(),
        ["Typed"]
    );
}

#[test]
fn listing_skips_injected_messages_before_the_first_typed_prompt() {
    let (_directory, file) = temporary_session(&[
        line(
            "user.message",
            r#"{"content":"Continue","isAutopilotContinuation":true}"#,
        ),
        line(
            "user.message",
            r#"{"content":"Instruction","source":"skill-synthetic"}"#,
        ),
        line(
            "user.message",
            r#"{"content":"Agent instruction","source":"agent-synthetic"}"#,
        ),
        line("user.message", r#"{"content":"Typed"}"#),
    ]);
    assert_eq!(
        read_listing(&file).unwrap().first_prompt.as_deref(),
        Some("Typed")
    );
}

#[test]
fn compactions_between_calls_do_not_break_a_turn() {
    for (execution, request_count) in [("background", 1), ("foreground", 2)] {
        let session = turn_log(&[
            (
                "user.message",
                json!({"content":"Start", "interactionId":"a"}),
            ),
            ("assistant.turn_start", json!({"interactionId":"a"})),
            ("session.usage_record", turn_usage()),
            ("assistant.turn_end", json!({})),
            (
                "session.compaction_start",
                json!({"compactionAttemptId":"c", "execution":execution}),
            ),
            (
                "session.compaction_complete",
                json!({"success":true, "compactionAttemptId":"c", "execution":execution, "summaryContent":"Summary", "compactionTokensUsed":{"inputTokens":10,"outputTokens":5,"requestCount":request_count}}),
            ),
            ("assistant.turn_start", json!({"interactionId":"a"})),
            ("session.usage_record", turn_usage()),
            ("assistant.message", json!({"content":"Done"})),
        ]);
        assert_eq!(session.model_calls.len(), 3);
        assert_eq!(session.turns.len(), 1);
        let turn = &session.turns[0];
        assert_eq!((turn.first_call, turn.last_call), (1, 3));
        assert_eq!(turn.combined_calls, request_count > 1);
        assert_eq!(turn.status, Some(TurnStatus::Completed));
    }
}

#[test]
fn an_abort_does_not_end_the_previous_request_when_a_new_message_is_waiting() {
    let session = turn_log(&[
        (
            "user.message",
            json!({"content":"First", "interactionId":"a"}),
        ),
        ("assistant.turn_start", json!({"interactionId":"a"})),
        ("session.usage_record", turn_usage()),
        ("user.message", json!({"content":"Next"})),
        ("abort", json!({})),
    ]);
    assert_eq!(session.turns.len(), 1);
    assert_eq!(session.turns[0].status, None);
}

#[test]
fn context_clear_forgets_interaction_ids_from_the_removed_conversation() {
    let session = turn_log(&[
        (
            "user.message",
            json!({"content":"First", "interactionId":"a"}),
        ),
        ("assistant.turn_start", json!({"interactionId":"a"})),
        ("session.usage_record", turn_usage()),
        ("assistant.turn_end", json!({})),
        ("session.context_cleared", json!({})),
        ("assistant.turn_start", json!({"interactionId":"a"})),
        ("session.usage_record", turn_usage()),
    ]);
    assert_eq!(session.model_calls.len(), 2);
    assert_eq!(session.turns.len(), 1);
    assert_eq!(session.turns[0].last_call, 1);
}

#[test]
fn only_attributable_work_extends_unfinished_elapsed_time() {
    let session = turn_log(&[
        (
            "user.message",
            json!({"content":"Start", "interactionId":"a"}),
        ),
        ("assistant.turn_start", json!({"interactionId":"a"})),
        ("session.usage_record", turn_usage()),
        ("assistant.turn_end", json!({})),
        ("tool.execution_complete", json!({"toolCallId":"unrelated"})),
        ("hook.end", json!({})),
        ("session.usage_checkpoint", json!({})),
        ("session.shutdown", json!({})),
    ]);
    assert_eq!(session.turns[0].status, Some(TurnStatus::Unfinished));
    assert_eq!(session.turns[0].duration_ms, Some(2000));
}

#[test]
fn discovery_finds_session_folders_with_an_event_log() {
    let names: Vec<String> = find_files(&home(), None)
        .expect("discovery")
        .iter()
        .map(|file| {
            file.path
                .parent()
                .and_then(|folder| folder.file_name())
                .map(|name| name.to_string_lossy().into_owned())
                .unwrap_or_default()
        })
        .collect();
    assert_eq!(
        names,
        [session_id("001"), session_id("002"), session_id("003")]
    );
}

#[test]
fn listings_read_the_workspace_and_whether_a_call_reported_usage() {
    let files = find_files(&home(), None).expect("discovery");
    let app = read_listing(&files[0]).expect("app");
    assert!(app.first_prompt.is_some());
    assert!(app.has_responses);
    assert_eq!(app.workspace.id, Some(session_id("001")));
    assert_eq!(
        app.workspace.name.as_deref(),
        Some("Synthetic: app session")
    );
    assert_eq!(app.workspace.cwd.as_deref(), Some("/synthetic/project"));
    assert_eq!(
        app.workspace.client_name.as_deref(),
        Some("github/autopilot")
    );
    assert_eq!(
        app.workspace.created_at.as_deref(),
        Some("2026-11-01T00:00:00.000Z")
    );
    assert!(read_listing(&files[1]).expect("CLI").has_responses);
    assert!(!read_listing(&files[2]).expect("unused").has_responses);

    let mut cache = ListingCache::default();
    cache.listing(&files[0], read_listing).expect("first read");
    cache.listing(&files[0], read_listing).expect("cached");
    assert_eq!(cache.reads, 1);
}

#[test]
fn workspace_values_can_be_quoted() {
    let workspace = parse_workspace(
        "id: abc\nname: 'It''s: quoted'\ncwd: \"/a \\\"b\\\"\"\nsummary: |\n  ignored\nclient_name: null\n",
    );
    assert_eq!(workspace.id.as_deref(), Some("abc"));
    assert_eq!(workspace.name.as_deref(), Some("It's: quoted"));
    assert_eq!(workspace.cwd.as_deref(), Some("/a \"b\""));
    assert_eq!(workspace.client_name, None);
}

#[test]
fn an_app_session_has_one_call_per_assistant_turn() {
    let loaded = load("001");
    let session = &loaded.normalized;
    assert_eq!(session.id, session_id("001"));
    assert_eq!(session.source.kind, Harness::Copilot);
    assert_eq!(session.source.version, "1.0.106");
    assert_eq!(session.title.as_deref(), Some("Synthetic: app session"));
    assert_eq!(
        session.working_directory.as_deref(),
        Some("/synthetic/project")
    );
    assert_eq!(session.model_calls.len(), 5);
    assert_eq!(loaded.stats.records, 34);

    assert_eq!(
        labels(session, 0),
        ["System prompt", "User · List the files"]
    );
    assert_eq!(
        labels(session, 2),
        [
            "System prompt",
            "User · List the files",
            "Assistant · bash",
            "bash result · ls src",
            "Assistant · I'll load the skill.",
            "skill result · synthetic",
            "view result · missing.rs",
            "Skill · synthetic",
        ]
    );
}

#[test]
fn usage_records_give_each_call_its_usage_cost_target_and_timing() {
    let session = load("001").normalized;
    let first = &session.model_calls[0];
    let usage = &first.reported_usage;
    assert_eq!(usage.input, Some(200));
    assert_eq!(usage.cache_read, Some(0));
    assert_eq!(usage.cache_write, Some(1000));
    assert_eq!(usage.output, Some(20));
    assert_eq!(usage.cost.total, Some(0.1));
    assert!((usage.cost.input.unwrap() - 0.1 * 200.0 / 1220.0).abs() < 1e-12);
    assert_eq!(usage.cost.cache_read, Some(0.0));
    assert!((usage.cost.cache_write.unwrap() - 0.1 * 1000.0 / 1220.0).abs() < 1e-12);
    assert!((usage.cost.output.unwrap() - 0.1 * 20.0 / 1220.0).abs() < 1e-12);
    assert_eq!(first.target.provider.as_deref(), Some("github-copilot"));
    assert_eq!(first.target.model.as_deref(), Some("gpt-6.2-astra"));
    assert_eq!(first.target.api.as_deref(), Some("openai-responses"));
    assert_eq!(first.stop_reason.as_deref(), Some("stop"));
    let start = chrono::DateTime::parse_from_rfc3339("2026-11-01T00:00:10.000Z")
        .expect("time")
        .timestamp_millis();
    assert_eq!(first.timestamps.started_at_ms, Some(start));
    assert_eq!(first.timestamps.recorded_at_ms, Some(start + 2000));
    assert_eq!(first.tool_calls_after.len(), 1);

    let second = &session.model_calls[1];
    let failed: Vec<(&str, bool)> = second
        .tool_calls_after
        .iter()
        .map(|call| (call.name.as_str(), call.failed))
        .collect();
    assert_eq!(failed, [("skill", false), ("view", true)]);

    let last = &session.model_calls[4];
    assert_eq!(last.target.model.as_deref(), Some("claude-sonnet-5.5"));
    assert_eq!(last.target.api.as_deref(), Some("anthropic-messages"));
}

#[test]
fn reported_reasoning_is_kept_before_its_response() {
    let session = load("001").normalized;
    let thinking = session
        .context_items
        .iter()
        .find(|item| item.kind == ContextItemKind::Thinking)
        .expect("thinking");
    assert_eq!(thinking.label, "Thinking · 40 reported tokens");
    let ids = &session.model_calls[4].context_item_ids;
    let position = ids.iter().position(|id| *id == thinking.id).expect("kept");
    assert!(ids[position + 1].starts_with("copilot:response:"));
}

#[test]
fn a_compaction_keeps_the_last_messages_from_when_it_started() {
    let loaded = load("001");
    let session = &loaded.normalized;
    assert_eq!(session.compactions.len(), 1);
    let compaction = &session.compactions[0];
    assert_eq!(compaction.before_model_call, 5);
    assert_eq!(compaction.tokens_before, Some(1600));
    assert_eq!(compaction.source_item_ids.len(), 6);
    // What it kept from the context it started from; the request added while it ran is not
    // a retained item.
    let retained: Vec<&str> = compaction
        .retained_item_ids
        .iter()
        .map(|id| {
            session
                .context_items
                .iter()
                .find(|item| item.id.as_ref() == id)
                .map(|item| item.label.as_str())
                .expect("retained item")
        })
        .collect();
    assert_eq!(
        retained,
        [
            "Skill · synthetic",
            "Thinking · 40 reported tokens",
            "Assistant · There are two files."
        ]
    );
    assert_eq!(
        session.model_calls[4].compaction_before.as_deref(),
        Some(compaction.id.as_str())
    );
    assert_eq!(
        labels(session, 4),
        [
            "System prompt",
            "Compaction summary",
            "Skill · synthetic",
            "Thinking · 40 reported tokens",
            "Assistant · There are two files.",
            "User · Summarise",
        ]
    );
    assert_eq!(
        session
            .context_items
            .iter()
            .filter(|item| item.kind == ContextItemKind::System)
            .count(),
        1
    );
    for limitation in [
        Limitation::MissingHistoricalToolDefinitions,
        Limitation::SubagentCallsNotShown,
    ] {
        assert!(loaded.limitations.contains(&limitation), "{limitation:?}");
    }
    for limitation in [
        Limitation::MissingCompactionUsage,
        Limitation::UnverifiedCompactionRetention,
    ] {
        assert!(!loaded.limitations.contains(&limitation), "{limitation:?}");
    }
}

#[test]
fn a_compaction_records_its_details_and_its_own_call() {
    use crate::domain::{CompactionDetails, CompactionRule, CompactionTrigger};
    let session = load("001").normalized;
    let compaction = &session.compactions[0];
    assert_eq!(
        compaction.details,
        CompactionDetails {
            trigger: Some(CompactionTrigger::Automatic),
            instructions: None,
            rule: Some(CompactionRule::KeptLastMessages),
            started_before_model_call: Some(4),
            summary_call: Some(4),
            duration_ms: Some(6000),
            messages_before: Some(8),
            messages_removed: Some(6),
            messages_kept: Some(2),
            messages_added_while_running: Some(1),
            tokens_after: Some(1100),
            system_tokens_after: Some(600),
            tool_definition_tokens_after: Some(400),
            conversation_tokens_after: Some(100),
        }
    );
    // The compaction's own call is sent the context it started from, after call 3.
    let call = &session.model_calls[3];
    assert_eq!(call.stop_reason.as_deref(), Some("compaction-call"));
    let mut expected = labels(&session, 2);
    expected.extend([
        "Thinking · 40 reported tokens".to_owned(),
        "Assistant · There are two files.".to_owned(),
    ]);
    assert_eq!(labels(&session, 3), expected);
    assert_eq!(call.reported_usage.input, Some(150));
    assert_eq!(call.reported_usage.cache_read, Some(1450));
    assert_eq!(call.reported_usage.cost.total, Some(0.3));
    let cost = &call.reported_usage.cost;
    assert!((cost.input.unwrap() - 0.3 * 150.0 / 1690.0).abs() < 1e-12);
    assert!((cost.cache_read.unwrap() - 0.3 * 1450.0 / 1690.0).abs() < 1e-12);
    assert_eq!(cost.cache_write, Some(0.0));
    assert!((cost.output.unwrap() - 0.3 * 90.0 / 1690.0).abs() < 1e-12);
    assert_eq!(call.target.model.as_deref(), Some("gpt-6.2-astra"));
    assert_eq!(call.target.api.as_deref(), Some("openai-responses"));
    let end = call.timestamps.recorded_at_ms.expect("recorded");
    assert_eq!(call.timestamps.started_at_ms, Some(end - 5000));
}

#[test]
fn a_compaction_without_message_counts_keeps_only_its_summary() {
    let line = |kind: &str, data: &str| format!(r#"{{"type":"{kind}","data":{data}}}"#);
    let text = [
        line("system.message", r#"{"content":"System"}"#),
        line("user.message", r#"{"content":"One"}"#),
        line(
            "session.compaction_complete",
            r#"{"success":true,"summaryContent":"S"}"#,
        ),
        line("user.message", r#"{"content":"Two"}"#),
        line("assistant.turn_start", "{}"),
        line(
            "session.usage_record",
            r#"{"usage":{"apiCallId":"a","inputTokens":10,"outputTokens":1}}"#,
        ),
        line("assistant.turn_end", "{}"),
    ]
    .join("\n")
        + "\n";
    let loaded = super::reconstruct::reconstruct(&text, "x").expect("reconstructs");
    assert_eq!(
        labels(&loaded.normalized, 0),
        ["System prompt", "Compaction summary", "User · Two"]
    );
    assert!(loaded
        .limitations
        .contains(&Limitation::UnverifiedCompactionRetention));
}

#[test]
fn an_unfinished_last_line_is_skipped() {
    let loaded = load("002");
    assert_eq!(loaded.normalized.model_calls.len(), 1);
    assert_eq!(loaded.normalized.title, None);
    assert_eq!(loaded.normalized.source.version, "1.0.91");
    assert_eq!(
        loaded.limitations,
        [Limitation::MissingHistoricalToolDefinitions].into()
    );
}

#[test]
fn an_invalid_line_before_the_last_is_an_error() {
    let text = "{\"type\":\"session.start\",\"data\":{}}\nnot json\n";
    assert!(super::reconstruct::reconstruct(text, "x").is_err());
}

#[test]
fn truncation_and_clearing_remove_messages_without_a_summary() {
    let line = |kind: &str, data: &str| format!(r#"{{"type":"{kind}","data":{data}}}"#);
    let call = |id: &str| {
        [
            line("assistant.turn_start", "{}"),
            line(
                "session.usage_record",
                &format!(r#"{{"usage":{{"apiCallId":"{id}","inputTokens":10,"outputTokens":1}}}}"#),
            ),
            line(
                "assistant.message",
                &format!(r#"{{"apiCallId":"{id}","content":"Reply {id}"}}"#),
            ),
            line("assistant.turn_end", "{}"),
        ]
        .join("\n")
    };
    let text = [
        line("system.message", r#"{"content":"System"}"#),
        line("user.message", r#"{"content":"One"}"#),
        call("a"),
        line(
            "session.truncation",
            r#"{"messagesRemovedDuringTruncation":1}"#,
        ),
        call("b"),
        line("session.context_cleared", r#"{"messagesCleared":2}"#),
        line("user.message", r#"{"content":"Two"}"#),
        call("c"),
    ]
    .join("\n")
        + "\n";
    let session = super::reconstruct::reconstruct(&text, "x")
        .expect("reconstructs")
        .normalized;
    assert_eq!(labels(&session, 0), ["System prompt", "User · One"]);
    assert_eq!(
        labels(&session, 1),
        ["System prompt", "Assistant · Reply a"]
    );
    assert_eq!(labels(&session, 2), ["System prompt", "User · Two"]);
    assert!(session.compactions.is_empty());
}

fn line(kind: &str, data: &str) -> String {
    format!(r#"{{"type":"{kind}","data":{data}}}"#)
}

fn call(id: &str, reasoning: u64) -> String {
    [
        line("assistant.turn_start", "{}"),
        line(
            "session.usage_record",
            &format!(
                r#"{{"usage":{{"apiCallId":"{id}","inputTokens":10,"outputTokens":1,"reasoningTokens":{reasoning}}}}}"#
            ),
        ),
        line(
            "assistant.message",
            &format!(r#"{{"apiCallId":"{id}","content":"Reply {id}","reasoningOpaque":"x"}}"#),
        ),
        line("assistant.turn_end", "{}"),
    ]
    .join("\n")
}

fn read(lines: &[String]) -> LoadedSession {
    super::reconstruct::reconstruct(&(lines.join("\n") + "\n"), "x").expect("reconstructs")
}

#[test]
fn truncation_keeps_the_reasoning_of_the_next_response() {
    let loaded = read(&[
        line("system.message", r#"{"content":"System"}"#),
        line("user.message", r#"{"content":"One"}"#),
        call("a", 7),
        line(
            "session.truncation",
            r#"{"messagesRemovedDuringTruncation":1}"#,
        ),
        call("b", 0),
    ]);
    assert_eq!(
        labels(&loaded.normalized, 1),
        [
            "System prompt",
            "Thinking · 7 reported tokens",
            "Assistant · Reply a"
        ]
    );
}

#[test]
fn a_compaction_counts_from_where_it_started_after_a_truncation() {
    let loaded = read(&[
        line("system.message", r#"{"content":"System"}"#),
        line("user.message", r#"{"content":"One"}"#),
        line("user.message", r#"{"content":"Two"}"#),
        line("user.message", r#"{"content":"Three"}"#),
        line("session.compaction_start", r#"{"compactionAttemptId":"c"}"#),
        line(
            "session.truncation",
            r#"{"messagesRemovedDuringTruncation":1}"#,
        ),
        line("user.message", r#"{"content":"Four"}"#),
        line(
            "session.compaction_complete",
            r#"{"success":true,"compactionAttemptId":"c","preCompactionMessagesLength":3,"messagesRemoved":2,"summaryContent":"S"}"#,
        ),
        call("a", 0),
    ]);
    assert_eq!(
        labels(&loaded.normalized, 0),
        [
            "System prompt",
            "Compaction summary",
            "User · Three",
            "User · Four"
        ]
    );
}

#[test]
fn a_usage_record_without_a_duration_has_no_start_time() {
    let loaded = read(&[line("user.message", r#"{"content":"One"}"#), call("a", 0)]);
    let timestamps = &loaded.normalized.model_calls[0].timestamps;
    assert_eq!(timestamps.started_at_ms, None);
}

fn temporary_session(events: &[String]) -> (tempfile::TempDir, super::discovery::SessionFile) {
    let directory = tempfile::tempdir().expect("temporary directory");
    let home = fs::canonicalize(directory.path()).expect("home");
    let folder = home.join("session-state").join("s");
    fs::create_dir_all(&folder).expect("session folder");
    fs::write(folder.join("events.jsonl"), events.join("\n") + "\n").expect("events");
    let file = find_files(&home, None)
        .expect("discovery")
        .pop()
        .expect("session");
    (directory, file)
}

#[test]
fn a_listing_counts_only_the_calls_the_reader_shows() {
    let usage = || line("session.usage_record", r#"{"usage":{"inputTokens":1}}"#);
    let outside_turn = temporary_session(&[usage()]);
    assert!(
        !read_listing(&outside_turn.1)
            .expect("listing")
            .has_responses
    );

    let checkpoint = temporary_session(&[
        line("assistant.turn_start", "{}"),
        r#"{"type":"session.usage_record","checkpoint":true,"data":{"usage":{}}}"#.to_owned(),
    ]);
    assert!(!read_listing(&checkpoint.1).expect("listing").has_responses);

    let null_agent = temporary_session(&[
        line("assistant.turn_start", "{}"),
        r#"{"type":"session.usage_record","agentId":null,"data":{"usage":{}}}"#.to_owned(),
    ]);
    assert!(read_listing(&null_agent.1).expect("listing").has_responses);
}

#[cfg(unix)]
#[test]
fn a_workspace_file_that_is_a_symbolic_link_is_not_read() {
    let (directory, file) = temporary_session(&[line("user.message", r#"{"content":"One"}"#)]);
    let target = directory.path().join("elsewhere.yaml");
    fs::write(&target, "name: Outside\n").expect("target");
    let folder = file.path.parent().expect("folder");
    std::os::unix::fs::symlink(&target, folder.join("workspace.yaml")).expect("link");
    assert_eq!(super::discovery::read_workspace(folder).name, None);
}

#[test]
fn recognises_copilot_tool_actions() {
    for name in ["bash", "powershell"] {
        assert_eq!(
            tool_action(name, &json!({"command": " pwd\n"})),
            Some(ToolAction::Shell {
                command: " pwd\n".into()
            })
        );
    }
    let input = json!({"path": "/tmp/file"});
    assert_eq!(
        tool_action("view", &input),
        Some(ToolAction::ReadFile {
            path: "/tmp/file".into()
        })
    );
    for name in ["edit", "create"] {
        assert_eq!(
            tool_action(name, &input),
            Some(ToolAction::EditFile {
                path: "/tmp/file".into()
            })
        );
    }
    assert_eq!(
        tool_action(
            "apply_patch",
            &json!("*** Update File: first.txt\n*** Add File: second.txt")
        ),
        Some(ToolAction::EditFile {
            path: "first.txt".into()
        })
    );
    assert_eq!(tool_action("mcp__read", &input), None);
}

#[test]
fn listing_branch_follows_resume_events_after_the_first_call() {
    let root = tempfile::tempdir().unwrap();
    let folder = root.path().join("session-state/test");
    fs::create_dir_all(&folder).unwrap();
    fs::write(
        folder.join("events.jsonl"),
        concat!(
            "{\"type\":\"session.start\",\"data\":{\"context\":{\"branch\":\"first\"}}}\n",
            "{\"type\":\"assistant.turn_start\"}\n",
            "{\"type\":\"session.usage_record\"}\n",
            "{\"type\":\"session.resume\",\"data\":{\"context\":{\"branch\":\"second\"}}}\n"
        ),
    )
    .unwrap();
    let files = find_files(&root.path().canonicalize().unwrap(), None).unwrap();
    let listing = read_listing(&files[0]).unwrap();
    assert_eq!(listing.git_branch.as_deref(), Some("second"));
    assert_eq!(listing.git_branches, ["first", "second"]);
}

#[test]
fn standalone_user_tag_label() {
    let source = fs::read_to_string(events("001")).unwrap();
    let source = source
        .lines()
        .map(|line| {
            let mut value: serde_json::Value = serde_json::from_str(line).unwrap();
            if value["type"] == "user.message" {
                value["data"]["content"] = json!("[tag]\n\nSynthetic prompt");
            }
            value.to_string()
        })
        .collect::<Vec<_>>()
        .join("\n");
    let session = super::reconstruct::reconstruct(&source, "synthetic")
        .unwrap()
        .normalized;
    assert!(session
        .context_items
        .iter()
        .any(|item| item.label == "User · [tag] Synthetic prompt"));
}
