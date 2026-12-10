use super::Fixture;
use crate::{
    analysis::{analyze, AnalysisConfig, TokenizationPolicy},
    domain::{
        ContextItemKind, Harness, Limitation, NormalizedSession, OutputReasoningRelationship,
        TokenizationPayload, TurnStatus,
    },
    opencode::{
        replay::{reconstruct, ReplayError, ReplayResult},
        storage::load_session,
        usage::OutputAccounting,
    },
};
use serde_json::{json, Value};

impl Fixture {
    fn user(&self, id: &str, at: i64, content: Value) {
        self.message(
            "ses_example",
            id,
            at,
            json!({"role":"user","time":{"created":at}}),
        );
        self.part("ses_example", id, &format!("{id}_part"), at, content);
    }

    fn assistant(&self, id: &str, parent: &str, at: i64, summary: bool) {
        let tokens = json!({"input":80,"output":20,"reasoning":10,"cache":{"read":20,"write":0},"total":130});
        self.message("ses_example", id, at, json!({"role":"assistant","parentID":parent,"providerID":"synthetic-provider","modelID":"synthetic-model","time":{"created":at,"completed":at+5},"finish":"stop","summary":summary,"tokens":tokens,"cost":0.25}));
        self.part(
            "ses_example",
            id,
            &format!("{id}_0_start"),
            at,
            json!({"type":"step-start"}),
        );
        self.part(
            "ses_example",
            id,
            &format!("{id}_9_finish"),
            at + 5,
            json!({"type":"step-finish","reason":"stop","tokens":tokens,"cost":0.25}),
        );
    }

    fn text(&self, id: &str, content: &str) {
        self.part(
            "ses_example",
            id,
            &format!("{id}_1_text"),
            1,
            json!({"type":"text","text":content}),
        );
    }

    fn replay(&self) -> Result<ReplayResult, ReplayError> {
        super::assert_same_figures(&self.path, "ses_example");
        reconstruct(
            load_session(&self.path, "ses_example", None).expect("snapshot"),
            OutputAccounting::ExcludesReasoning,
        )
    }
}

fn origins(session: &NormalizedSession, call: usize) -> Vec<(&str, ContextItemKind)> {
    session.model_calls[call - 1]
        .context_item_ids
        .iter()
        .map(|id| {
            let item = session
                .context_items
                .iter()
                .find(|item| &item.id == id)
                .expect("context reference");
            (item.metadata["sourceMessageId"].as_str(), item.kind)
        })
        .collect()
}

fn config() -> AnalysisConfig {
    AnalysisConfig {
        tokenization: TokenizationPolicy::Auto,
        perf_diagnostics: false,
    }
}

fn validate(result: &ReplayResult) {
    let analysis =
        analyze(result.session.clone(), config()).expect("normalized invariants and DTO assembly");
    assert_eq!(analysis.session.source.as_str(), "opencode");
    for call in &analysis.model_calls {
        assert!(call.timing.duration_ms.is_none(), "not Pi timing");
        assert!(call.economics.pi_prompt_cost.is_none(), "not Pi economics");
    }
}

#[test]
fn turns_link_the_parent_prompt_and_summarise_its_calls() {
    let fixture = Fixture::new(false);
    for sql in [
        include_str!("../../../fixtures/opencode/simple.sql"),
        include_str!("../../../fixtures/opencode/turns.sql"),
    ] {
        fixture.writer.execute_batch(sql).expect("turn fixture");
    }
    let result = reconstruct(
        load_session(&fixture.path, "ses_synthetic", None).expect("snapshot"),
        OutputAccounting::Unknown,
    )
    .expect("replay");
    let analysis = analyze(result.session, config()).expect("analysis");
    assert_eq!(analysis.turns.len(), 2);
    for (turn, id, prompt, bounds, duration, first_input, total_input) in [
        (
            &analysis.turns[0],
            "msg_user",
            "Synthetic question",
            (1, 2),
            25,
            90,
            210,
        ),
        (
            &analysis.turns[1],
            "msg_queued",
            "Synthetic follow-up",
            (3, 4),
            28,
            160,
            330,
        ),
    ] {
        assert_eq!((turn.first_call, turn.last_call), bounds);
        assert_eq!(turn.prompt.as_deref(), Some(prompt));
        assert_eq!(turn.status, Some(TurnStatus::Completed));
        assert_eq!(turn.duration_ms, Some(duration));
        assert!(turn.duration_estimated);
        assert_eq!(turn.summary.first_call_input_tokens, Some(first_input));
        assert_eq!(turn.summary.reported_prompt_tokens, Some(total_input));
        let item = analysis
            .context_items
            .iter()
            .find(|item| Some(&item.id) == turn.prompt_item_id.as_ref())
            .expect("prompt link");
        assert_eq!(item.metadata["sourceMessageId"], id);
    }
}

#[test]
fn disjoint_parent_ranges_and_unassigned_calls_are_left_out() {
    let fixture = Fixture::new(false);
    fixture.user("first", 10, json!({"type":"text","text":"First"}));
    fixture.assistant("a", "first", 20, false);
    fixture.user("second", 30, json!({"type":"text","text":"Second"}));
    fixture.assistant("b", "second", 40, false);
    fixture.user(
        "injection",
        50,
        json!({"type":"text","text":"Injected","synthetic":true}),
    );
    fixture.assistant("c", "injection", 60, false);
    fixture.assistant("d", "first", 70, false);
    let result = fixture.replay().expect("replay");
    validate(&result);
    assert_eq!(result.session.model_calls.len(), 4);
    assert_eq!(result.session.turns.len(), 1);
    let turn = &result.session.turns[0];
    assert_eq!((turn.first_call, turn.last_call), (2, 2));
    assert_eq!(turn.prompt.as_deref(), Some("Second"));

    fixture
        .writer
        .execute(
            "UPDATE message SET data = json_set(data, '$.parentID', 'unknown') WHERE id = 'd'",
            [],
        )
        .expect("change parent");
    assert!(matches!(fixture.replay(), Err(ReplayError::InvalidRecords)));
}

#[test]
fn only_the_last_open_turn_is_kept_and_tool_work_is_not_a_normal_end() {
    let fixture = Fixture::new(false);
    for (prompt, call, at) in [("first", "a", 10), ("second", "b", 100)] {
        fixture.user(prompt, at, json!({"type":"text","text":prompt}));
        fixture.assistant(call, prompt, at + 10, false);
        fixture.part("ses_example", call, &format!("{call}_tool"), at+11, json!({"type":"tool","tool":"read","callID":call,"state":{"status":"completed","input":{},"output":"Result","time":{"start":at+11,"end":at+50}}}));
    }
    let result = fixture.replay().expect("replay");
    let turns = &result.session.turns;
    assert_eq!(turns.len(), 1);
    assert_eq!((turns[0].first_call, turns[0].last_call), (2, 2));
    assert_eq!(turns[0].status, Some(TurnStatus::Unfinished));
    assert_eq!(turns[0].duration_ms, Some(50));

    fixture.user(
        "unanswered",
        200,
        json!({"type":"text","text":"No calls yet"}),
    );
    assert!(fixture.replay().expect("replay").session.turns.is_empty());
}

#[test]
fn terminal_errors_and_aborts_keep_their_status_without_valid_times() {
    let fixture = Fixture::new(false);
    for (index, (error, change, status, duration)) in [
        ("APIError", "$.unused", TurnStatus::Failed, Some(15)),
        (
            "MessageAbortedError",
            "$.time.completed",
            TurnStatus::Interrupted,
            None,
        ),
        ("APIError", "$.unused", TurnStatus::Failed, None),
    ]
    .into_iter()
    .enumerate()
    {
        let at = 100 * (index as i64 + 1);
        let user = format!("user_{index}");
        let call = format!("call_{index}");
        fixture.user(&user, at, json!({"type":"text","text":"A prompt"}));
        fixture.assistant(&call, &user, at + 10, false);
        fixture.writer.execute("UPDATE message SET data = json_remove(json_set(data, '$.error.name', ?1), ?2) WHERE id = ?3", (error, change, &call)).expect("record error");
        if index == 2 {
            fixture.writer.execute("UPDATE message SET data = json_set(data, '$.time.completed', ?1) WHERE id = ?2", (at + 5, &call)).expect("reverse timestamps");
        }
        let result = fixture.replay().expect("replay");
        assert_eq!(result.session.turns.len(), index + 1);
        let turn = &result.session.turns[index];
        assert_eq!(turn.status, Some(status));
        assert_eq!(turn.duration_ms, duration);
    }
    fixture.user(
        "missing_start",
        400,
        json!({"type":"text","text":"A prompt"}),
    );
    fixture.assistant("normal", "missing_start", 410, false);
    fixture.writer.execute("UPDATE message SET data = json_remove(data, '$.time.created') WHERE id = 'missing_start'", []).expect("remove prompt time");
    let result = fixture.replay().expect("replay");
    let turn = result.session.turns.last().expect("normal turn");
    assert_eq!(turn.status, Some(TurnStatus::Completed));
    assert_eq!(turn.duration_ms, None);
}

#[test]
fn automatic_compaction_joins_synthetic_continuations_but_not_copied_prompts() {
    for (overflow, replayed) in [(false, false), (true, true), (true, false)] {
        let fixture = Fixture::new(false);
        fixture.user(
            "earlier",
            10,
            json!({"type":"text","text":"Earlier prompt"}),
        );
        fixture.assistant("a", "earlier", 20, false);
        let prompt = json!({"type":"text","text":"Original prompt"});
        fixture.user("original", 30, prompt.clone());
        fixture.assistant("b", "original", 40, false);
        fixture
            .writer
            .execute(
                "UPDATE message SET data = json_remove(data, '$.finish') WHERE id = 'b'",
                [],
            )
            .expect("no turn end before compaction");
        fixture.user(
            "marker",
            50,
            json!({"type":"compaction","auto":true,"overflow":overflow}),
        );
        fixture.assistant("summary", "marker", 60, true);
        fixture.text("summary", "Compacted history");
        let pending = fixture.replay().expect("trailing compaction");
        let turn = &pending.session.turns[1];
        assert_eq!((turn.first_call, turn.last_call), (2, 2));
        assert_eq!(turn.status, Some(TurnStatus::Unfinished));
        fixture.user(
            "resume",
            70,
            if replayed {
                prompt
            } else {
                json!({"type":"text","text":"Continue","synthetic":true})
            },
        );
        fixture.assistant("c", "resume", 80, false);
        let result = fixture.replay().expect("replay");
        validate(&result);
        assert_eq!(result.session.turns.len(), 2);
        let turn = &result.session.turns[1];
        let (bounds, duration) = if replayed { ((4, 4), 15) } else { ((2, 4), 55) };
        assert_eq!((turn.first_call, turn.last_call), bounds);
        assert_eq!(turn.prompt.as_deref(), Some("Original prompt"));
        assert_eq!(turn.status, Some(TurnStatus::Completed));
        assert_eq!(turn.duration_ms, Some(duration));
    }
}

#[test]
fn a_leading_summary_joins_the_turn_only_when_a_reply_follows() {
    let fixture = Fixture::new(false);
    fixture.user("original", 10, json!({"type":"text","text":"Original"}));
    fixture.user("marker", 20, json!({"type":"compaction","auto":true}));
    fixture.assistant("summary", "marker", 30, true);
    fixture.text("summary", "Compacted history");
    assert!(fixture.replay().expect("replay").session.turns.is_empty());

    fixture.user(
        "resume",
        40,
        json!({"type":"text","text":"Continue","synthetic":true}),
    );
    fixture.assistant("reply", "resume", 50, false);
    let result = fixture.replay().expect("replay");
    validate(&result);
    assert_eq!(result.session.turns.len(), 1);
    let turn = &result.session.turns[0];
    assert_eq!((turn.first_call, turn.last_call), (1, 2));
    assert_eq!(turn.prompt.as_deref(), Some("Original"));
    assert!(turn.prompt_item_id.is_some());
    assert_eq!(turn.duration_ms, Some(45));
}

#[test]
fn an_unfinished_turn_without_timestamps_has_no_duration() {
    let fixture = Fixture::new(false);
    fixture.user("original", 10, json!({"type":"text","text":"Original"}));
    fixture.assistant("reply", "original", 20, false);
    fixture
        .writer
        .execute(
            "UPDATE message SET data = json_remove(data, '$.time', '$.finish')",
            [],
        )
        .expect("no times or finish");
    let result = fixture.replay().expect("replay");
    assert_eq!(result.session.turns.len(), 1);
    let turn = &result.session.turns[0];
    assert_eq!(turn.status, Some(TurnStatus::Unfinished));
    assert_eq!(turn.duration_ms, None);
}

#[test]
fn manual_compaction_does_not_belong_to_a_user_turn() {
    let fixture = Fixture::new(false);
    fixture.user("original", 10, json!({"type":"text","text":"Original"}));
    fixture.assistant("a", "original", 20, false);
    fixture.user("marker", 30, json!({"type":"compaction","auto":false}));
    fixture.assistant("summary", "marker", 40, true);
    fixture.text("summary", "Compacted history");
    fixture.user("next", 50, json!({"type":"text","text":"Next"}));
    fixture.assistant("b", "next", 60, false);
    let result = fixture.replay().expect("replay");
    validate(&result);
    assert_eq!(result.session.turns.len(), 2);
    assert_eq!(result.session.turns[0].last_call, 1);
    assert_eq!(result.session.turns[1].first_call, 3);
}

#[test]
fn calls_snapshot_input_before_own_output_and_terminal_output_has_no_exposure() {
    let fixture = Fixture::new(false);
    fixture.user(
        "user_1",
        10,
        json!({"type":"text","text":"Synthetic question"}),
    );
    fixture.assistant("assistant_1", "user_1", 20, false);
    fixture.text("assistant_1", "Synthetic answer");
    fixture.user("user_2", 30, json!({"type":"text","text":"Follow-up"}));
    fixture.assistant("assistant_2", "user_2", 40, false);
    fixture.text("assistant_2", "Terminal answer");
    let result = fixture.replay().expect("replay");
    assert_eq!(
        origins(&result.session, 1),
        [("user_1", ContextItemKind::UserMessage)]
    );
    assert_eq!(
        origins(&result.session, 2),
        [
            ("user_1", ContextItemKind::UserMessage),
            ("assistant_1", ContextItemKind::AssistantMessage),
            ("user_2", ContextItemKind::UserMessage)
        ]
    );
    assert!(
        !result
            .session
            .context_items
            .iter()
            .any(|item| item.metadata["sourceMessageId"] == "assistant_2"),
        "unreused output is not input context"
    );
    assert_eq!(
        result.session.model_calls[0].reported_usage.output,
        Some(30)
    );
    assert_eq!(
        result.session.model_calls[0].reported_usage.cost.total,
        Some(0.25)
    );
    assert!(result
        .limitations
        .contains(&Limitation::MissingHistoricalSystemPrompt));
    assert!(result
        .limitations
        .contains(&Limitation::MissingHistoricalToolDefinitions));
    assert!(result
        .limitations
        .contains(&Limitation::UnrecordedRequestTransforms));
    validate(&result);
}

#[test]
fn invocation_and_result_are_separate_and_step_usage_is_not_double_counted() {
    let fixture = Fixture::new(false);
    fixture.user("user_1", 10, json!({"type":"text","text":"Read something"}));
    fixture.assistant("assistant_1", "user_1", 20, false);
    fixture.part("ses_example", "assistant_1", "tool_1", 22, json!({"type":"tool","tool":"read","callID":"call_1","state":{"status":"completed","input":{"filePath":"synthetic.txt"},"output":"Synthetic file body","time":{"start":22,"end":24}}}));
    fixture.assistant("assistant_2", "user_1", 40, false);
    fixture.text("assistant_2", "Done");
    let result = fixture.replay().expect("tools");
    assert_eq!(origins(&result.session, 1).len(), 1);
    assert_eq!(
        origins(&result.session, 2),
        [
            ("user_1", ContextItemKind::UserMessage),
            ("assistant_1", ContextItemKind::AssistantMessage),
            ("assistant_1", ContextItemKind::ToolResult)
        ]
    );
    assert_eq!(
        result.session.model_calls[0].tool_calls_after[0].id,
        "call_1"
    );
    assert!(!result.session.model_calls[0].tool_calls_after[0].failed);
    let analysis = analyze(result.session.clone(), config()).expect("analysis");
    assert_eq!(analysis.session.reported_completion_tokens, Some(60));
    assert_eq!(analysis.session.reported_cost_total, Some(0.5));
    validate(&result);
}

#[test]
fn pruned_tool_results_have_immutable_original_and_placeholder_revisions() {
    let fixture = Fixture::new(false);
    fixture.user("user_1", 10, json!({"type":"text","text":"Task"}));
    fixture.assistant("assistant_1", "user_1", 20, false);
    fixture.part("ses_example", "assistant_1", "tool_1", 22, json!({"type":"tool","tool":"bash","callID":"call_1","state":{"status":"completed","input":{"command":"echo synthetic"},"output":"Original output","time":{"start":22,"end":24,"compacted":50}}}));
    fixture.assistant("assistant_2", "user_1", 40, false);
    fixture.text("assistant_2", "Before prune");
    fixture.assistant("assistant_3", "user_1", 60, false);
    fixture.text("assistant_3", "After prune");
    let result = fixture.replay().expect("prune replay");
    let results = result
        .session
        .context_items
        .iter()
        .filter(|item| item.kind == ContextItemKind::ToolResult)
        .collect::<Vec<_>>();
    assert_eq!(results.len(), 2);
    assert_ne!(results[0].id, results[1].id);
    for (item, call) in results.iter().zip([2, 3]) {
        let lifetime = item.lifetime().expect("tool result presence");
        assert_eq!((lifetime.first_call, lifetime.last_call), (call, call));
    }
    assert!(result.session.compactions.is_empty());
    assert!(result.session.lineage.is_empty());
    for (item, expected) in results
        .iter()
        .zip(["Original output", "[Old tool result content cleared]"])
    {
        match &item.payload {
            TokenizationPayload::ToolResult { content, .. } => assert!(
                matches!(&content.parts[0], crate::domain::ContentPart::Text(text) if text == expected)
            ),
            _ => panic!("tool payload"),
        }
    }
    validate(&result);
}

#[test]
fn a_task_result_links_the_child_session_it_started() {
    let fixture = Fixture::new(false);
    fixture.user("user_1", 10, json!({"type":"text","text":"Task"}));
    fixture.assistant("assistant_1", "user_1", 20, false);
    fixture.part("ses_example", "assistant_1", "tool_1", 22, json!({"type":"tool","tool":"task","callID":"call_1","state":{"status":"completed","input":{"description":"Explore"},"output":"Findings","metadata":{"sessionId":"ses_child"},"time":{"start":22,"end":24,"compacted":50}}}));
    fixture.assistant("assistant_2", "user_1", 40, false);
    fixture.text("assistant_2", "Before prune");
    fixture.assistant("assistant_3", "user_1", 60, false);
    fixture.text("assistant_3", "After prune");
    let result = fixture.replay().expect("task replay");
    let child_sessions = result
        .session
        .context_items
        .iter()
        .filter(|item| item.kind == ContextItemKind::ToolResult)
        .map(|item| item.metadata.get("childSession").map(String::as_str))
        .collect::<Vec<_>>();
    let child = crate::source::opencode_reference("ses_child");
    assert_eq!(child_sessions, [Some(child.as_str()), Some(child.as_str())]);
    validate(&result);
}

#[test]
fn ambiguous_prune_timestamp_is_reported_not_silently_classified_as_exact() {
    let fixture = Fixture::new(false);
    fixture.user("user_1", 10, json!({"type":"text","text":"Task"}));
    fixture.assistant("assistant_1", "user_1", 20, false);
    fixture.part("ses_example", "assistant_1", "tool_1", 22, json!({"type":"tool","tool":"read","callID":"call_1","state":{"status":"completed","input":{},"output":"Original","time":{"compacted":40}}}));
    fixture.assistant("assistant_2", "user_1", 40, false);
    let result = fixture.replay().expect("ambiguous history");
    assert!(result
        .limitations
        .contains(&Limitation::AmbiguousPruningBoundary));
    validate(&result);
}

#[test]
fn successful_compaction_is_a_real_call_and_replaces_only_subsequent_context() {
    let fixture = Fixture::new(false);
    fixture.user("user_1", 10, json!({"type":"text","text":"Task"}));
    fixture.assistant("assistant_1", "user_1", 20, false);
    fixture.text("assistant_1", "Old response");
    fixture.user(
        "marker",
        30,
        json!({"type":"compaction","auto":true,"overflow":false}),
    );
    fixture.assistant("summary", "marker", 40, true);
    fixture.text("summary", "Synthetic summary");
    fixture.user(
        "continue",
        50,
        json!({"type":"text","text":"Continue","synthetic":true}),
    );
    fixture.assistant("assistant_2", "continue", 60, false);
    let result = fixture.replay().expect("compaction");
    assert_eq!(result.session.model_calls.len(), 3);
    assert_eq!(result.session.compactions.len(), 1);
    assert_eq!(result.session.compactions[0].before_model_call, 3);
    let details = &result.session.compactions[0].details;
    assert_eq!(details.summary_call, Some(2));
    assert_eq!(
        details.trigger,
        Some(crate::domain::CompactionTrigger::Automatic)
    );
    assert_eq!(
        details.rule,
        Some(crate::domain::CompactionRule::SummaryOnly)
    );
    assert_eq!(
        origins(&result.session, 2),
        [
            ("user_1", ContextItemKind::UserMessage),
            ("assistant_1", ContextItemKind::AssistantMessage),
            ("marker", ContextItemKind::UserMessage),
            ("summary", ContextItemKind::Other)
        ]
    );
    assert_eq!(
        origins(&result.session, 3),
        [
            ("marker", ContextItemKind::UserMessage),
            ("summary", ContextItemKind::CompactionSummary),
            ("continue", ContextItemKind::UserMessage)
        ]
    );
    assert_eq!(result.session.compactions[0].source_item_ids.len(), 2);
    assert_eq!(result.session.lineage.len(), 2);
    assert!(result.session.lineage.iter().all(|edge| {
        edge.kind == "frameworkCompaction"
            && edge.to == result.session.compactions[0].summary_item_id
            && result.session.compactions[0]
                .source_item_ids
                .contains(&edge.from)
    }));
    assert!(result.session.model_calls[2].compaction_before.is_some());
    assert!(result
        .limitations
        .contains(&Limitation::UnknownCompactionPrompt));
    validate(&result);
}

#[test]
fn compaction_reasoning_is_preserved_in_subsequent_context_and_token_turns() {
    for with_text in [false, true] {
        let fixture = Fixture::new(false);
        fixture.user("user_1", 10, json!({"type":"text","text":"Task"}));
        fixture.user("marker", 30, json!({"type":"compaction","auto":true}));
        fixture.assistant("summary", "marker", 40, true);
        let reasoning = "Recorded summary reasoning";
        fixture.part(
            "ses_example",
            "summary",
            "summary_1_reasoning",
            41,
            json!({"type":"reasoning","text":reasoning}),
        );
        if with_text {
            fixture.text("summary", "Summary text");
        }
        // Terminal summaries keep their structural identity without exposure.
        let terminal = fixture.replay().expect("terminal reasoning summary");
        let summary_id = terminal.session.compactions[0].summary_item_id.clone();
        let terminal_item = terminal
            .session
            .context_items
            .iter()
            .find(|item| item.id.as_ref() == summary_id)
            .expect("terminal summary");
        assert_eq!(terminal_item.kind, ContextItemKind::CompactionSummary);
        assert!(terminal_item.presence.is_empty());
        validate(&terminal);

        fixture.assistant("next", "marker", 60, false);
        let replay = fixture.replay().expect("reused reasoning summary");
        let item = replay
            .session
            .context_items
            .iter()
            .find(|item| item.id.as_ref() == summary_id)
            .expect("summary");
        assert_eq!(item.kind, ContextItemKind::CompactionSummary);
        let lifetime = item.lifetime().expect("compaction reasoning presence");
        assert_eq!((lifetime.first_call, lifetime.last_call), (2, 2));
        assert!(!replay.session.model_calls[0]
            .context_item_ids
            .iter()
            .any(|id| id.as_ref() == summary_id));
        assert!(replay.session.model_calls[1]
            .context_item_ids
            .iter()
            .any(|id| id.as_ref() == summary_id));
        assert_eq!(replay.session.compactions[0].summary_item_id, summary_id);
        assert!(
            matches!(&item.payload, TokenizationPayload::AssistantMessage { blocks, .. }
            if blocks.iter().any(|block| matches!(block,
                crate::domain::AssistantContentBlock::Thinking { text, .. } if text == reasoning)))
        );
        validate(&replay);
        let before = analyze(replay.session, config()).expect("analysis");
        let before_item = before
            .context_items
            .iter()
            .find(|item| item.id.as_ref() == summary_id)
            .expect("analyzed summary");
        let before_tokens = before_item.token_estimates[0]
            .tokens
            .expect("reasoning tokens");
        assert!(before_tokens > 0);
        assert_eq!(before_item.token_turns, Some(before_tokens));
        assert!(before_item
            .preview
            .as_ref()
            .expect("summary preview")
            .expanded_text
            .contains(reasoning));

        fixture
            .writer
            .execute(
                "UPDATE part SET data = ?1 WHERE id = 'summary_1_reasoning'",
                [json!({"type":"reasoning","text":reasoning.repeat(100)}).to_string()],
            )
            .expect("expand recorded reasoning");
        let after = analyze(fixture.replay().expect("expanded replay").session, config())
            .expect("expanded analysis");
        let after_item = after
            .context_items
            .iter()
            .find(|item| item.id.as_ref() == summary_id)
            .expect("expanded summary");
        assert!(
            after_item.token_estimates[0]
                .tokens
                .expect("expanded tokens")
                > before_tokens
        );
        assert!(after_item.token_turns > before_item.token_turns);
    }
}

#[test]
fn unsupported_summary_blocks_do_not_become_complete_text_estimates() {
    let fixture = Fixture::new(false);
    fixture.user("marker", 30, json!({"type":"compaction","auto":true}));
    fixture.assistant("summary", "marker", 40, true);
    fixture.text("summary", "Summary text");
    fixture.part(
        "ses_example",
        "summary",
        "summary_2_unknown",
        42,
        json!({"type":"unknown-content"}),
    );
    fixture.assistant("next", "marker", 60, false);
    let replay = fixture.replay().expect("unsupported summary content");
    assert!(replay.limitations.contains(&Limitation::UnsupportedContent));
    validate(&replay);
    let analysis = analyze(replay.session, config()).expect("partial analysis");
    let summary = analysis
        .context_items
        .iter()
        .find(|item| item.kind == "compactionSummary")
        .expect("summary");
    assert_eq!(summary.token_estimates[0].coverage.as_str(), "partial");
}

#[test]
fn overflow_summary_excludes_the_last_user_turn_only_when_an_earlier_turn_remains() {
    for older_turn in [false, true] {
        let fixture = Fixture::new(false);
        if older_turn {
            fixture.user("old_user", 5, json!({"type":"text","text":"Older task"}));
            fixture.assistant("old_assistant", "old_user", 8, false);
            fixture.text("old_assistant", "Older response");
        }
        fixture.user(
            "last_user",
            10,
            json!({"type":"text","text":"Latest request"}),
        );
        fixture.user(
            "marker",
            30,
            json!({"type":"compaction","auto":true,"overflow":true}),
        );
        fixture.assistant("summary", "marker", 40, true);
        fixture.text("summary", "Summary");
        let result = fixture.replay().expect("overflow compaction");
        let summary_call = result.session.model_calls.len();
        let members = origins(&result.session, summary_call);
        assert_eq!(
            members.contains(&("last_user", ContextItemKind::UserMessage)),
            !older_turn
        );
        assert_eq!(
            members.contains(&("marker", ContextItemKind::UserMessage)),
            !older_turn
        );
        if older_turn {
            assert!(members.contains(&("old_user", ContextItemKind::UserMessage)));
            assert!(members.contains(&("old_assistant", ContextItemKind::AssistantMessage)));
        }
        validate(&result);
    }
}

#[test]
fn terminal_summary_is_selectable_without_fabricated_call_or_exposure() {
    let fixture = Fixture::new(false);
    fixture.user("user_1", 10, json!({"type":"text","text":"Task"}));
    fixture.assistant("assistant_1", "user_1", 20, false);
    fixture.text("assistant_1", "Old response");
    fixture.user(
        "marker",
        30,
        json!({"type":"compaction","auto":true,"overflow":false}),
    );
    fixture.assistant("summary", "marker", 40, true);
    fixture.text("summary", "Summary");
    let result = fixture.replay().expect("terminal summary");
    assert_eq!(result.session.model_calls.len(), 2);
    let summary = result
        .session
        .context_items
        .iter()
        .find(|item| item.kind == ContextItemKind::CompactionSummary)
        .expect("summary");
    assert!(summary.presence.is_empty());
    assert_eq!(result.session.compactions[0].before_model_call, 3);
    validate(&result);
}

#[test]
fn failed_summary_does_not_erase_conversation() {
    let fixture = Fixture::new(false);
    fixture.user("user_1", 10, json!({"type":"text","text":"Task"}));
    fixture.assistant("assistant_1", "user_1", 20, false);
    fixture.text("assistant_1", "Old response");
    fixture.user(
        "marker",
        30,
        json!({"type":"compaction","auto":true,"overflow":false}),
    );
    fixture.assistant("summary", "marker", 40, true);
    fixture.text("summary", "Partial summary");
    fixture.writer.execute("UPDATE message SET data = json_set(data, '$.error', json('{\"name\":\"APIError\"}'), '$.finish', 'error') WHERE id = 'summary'", []).expect("failed summary");
    fixture.assistant("assistant_2", "marker", 60, false);
    let result = fixture.replay().expect("failed compaction");
    assert!(result.session.compactions.is_empty());
    assert!(origins(&result.session, 3).contains(&("user_1", ContextItemKind::UserMessage)));
    assert!(!origins(&result.session, 3).contains(&("summary", ContextItemKind::CompactionSummary)));
    validate(&result);
}

#[test]
fn ignored_text_is_excluded_synthetic_text_is_included_and_file_references_are_not_read() {
    let fixture = Fixture::new(false);
    fixture.user(
        "ignored",
        5,
        json!({"type":"text","text":"Ignored","ignored":true}),
    );
    fixture.user(
        "user_1",
        10,
        json!({"type":"text","text":"Included","synthetic":true}),
    );
    fixture.part(
        "ses_example",
        "user_1",
        "file_plain",
        11,
        json!({"type":"file","mime":"text/plain","url":"file:///unreadable/synthetic"}),
    );
    fixture.part(
        "ses_example",
        "user_1",
        "file_image",
        12,
        json!({"type":"file","mime":"image/png","url":"https://invalid.example/no-fetch"}),
    );
    fixture.assistant("assistant_1", "user_1", 20, false);
    let result = fixture.replay().expect("content projection");
    assert_eq!(
        origins(&result.session, 1),
        [("user_1", ContextItemKind::UserMessage)]
    );
    assert!(result.limitations.contains(&Limitation::UnsupportedContent));
    match &result.session.context_items[0].payload {
        TokenizationPayload::UserMessage(content) => assert_eq!(content.parts.len(), 2),
        _ => panic!("user payload"),
    }
    validate(&result);
}

#[test]
fn unpaired_summary_flag_never_invents_a_compaction_boundary() {
    let fixture = Fixture::new(false);
    fixture.user("user_1", 10, json!({"type":"text","text":"Task"}));
    fixture.assistant("summary", "user_1", 20, true);
    fixture.text("summary", "Recorded summary without marker");
    fixture.assistant("assistant_2", "user_1", 40, false);
    let result = fixture.replay().expect("unpaired summary");
    assert!(result.session.compactions.is_empty());
    assert!(result.session.lineage.is_empty());
    assert!(origins(&result.session, 2).contains(&("user_1", ContextItemKind::UserMessage)));
    assert!(result
        .limitations
        .contains(&Limitation::UnpairedCompactionSummary));
    validate(&result);
}

#[test]
fn missing_steps_do_not_turn_initialized_usage_into_measured_zero() {
    let fixture = Fixture::new(false);
    fixture.user("user_1", 10, json!({"type":"text","text":"Task"}));
    fixture.assistant("assistant_1", "user_1", 20, false);
    fixture
        .writer
        .execute(
            "DELETE FROM part WHERE json_extract(data, '$.type') = 'step-finish'",
            [],
        )
        .expect("no completed step");
    let result = fixture.replay().expect("attempted call");
    assert!(result.session.model_calls[0].reported_usage.input.is_none());
    assert!(result.session.model_calls[0]
        .reported_usage
        .cost
        .total
        .is_none());
    validate(&result);
}

#[test]
fn shell_and_subtask_assistants_without_model_steps_are_rejected() {
    for subtask in [false, true] {
        for status in ["completed", "error", "pending", "running"] {
            let fixture = Fixture::new(false);
            fixture.user(
                "user_1",
                10,
                if subtask {
                    json!({"type":"subtask","agent":"explore","prompt":"Synthetic task","description":"Task"})
                } else {
                    json!({"type":"text","text":"The following tool was executed by the user","synthetic":true})
                },
            );
            // Both source handlers use the agent name as mode and initialize
            // accounting, but neither calls the model or writes step parts.
            fixture.message(
                "ses_example",
                "synthetic_assistant",
                20,
                json!({
                    "role":"assistant","parentID":"user_1","providerID":"synthetic-provider",
                    "modelID":"synthetic-model","mode":"build","agent":"build",
                    "time":{"created":20,"completed":25},"cost":0,
                    "tokens":{"input":0,"output":0,"reasoning":0,"cache":{"read":0,"write":0}}
                }),
            );
            fixture.part("ses_example", "synthetic_assistant", "tool_1", 21, json!({
                "type":"tool","tool":if subtask { "task" } else { "bash" },"callID":"call_1",
                "state":{"status":status,"input":{},"output":"Synthetic output","error":"Synthetic error",
                    "time":{"start":21,"end":24}}
            }));
            fixture.user("user_2", 30, json!({"type":"text","text":"Continue"}));
            fixture.assistant("assistant_2", "user_2", 40, false);
            assert!(
                matches!(fixture.replay(), Err(ReplayError::UnsupportedHistory)),
                "subtask={subtask}, status={status}"
            );
        }
    }
}

#[test]
fn unfinished_tool_call_with_a_recorded_step_start_remains_inspectable() {
    let fixture = Fixture::new(false);
    fixture.user("user_1", 10, json!({"type":"text","text":"Task"}));
    fixture.assistant("assistant_1", "user_1", 20, false);
    fixture
        .writer
        .execute("DELETE FROM part WHERE id = 'assistant_1_9_finish'", [])
        .expect("unfinished model step");
    fixture.part("ses_example", "assistant_1", "tool_1", 21, json!({"type":"tool","tool":"bash","callID":"call_1","state":{"status":"running","input":{},"time":{"start":21}}}));
    fixture.assistant("assistant_2", "user_1", 40, false);
    let result = fixture.replay().expect("recorded model attempt");
    assert_eq!(result.session.model_calls.len(), 2);
    assert!(result.session.model_calls[0].reported_usage.input.is_none());
    assert!(origins(&result.session, 2).contains(&("assistant_1", ContextItemKind::ToolResult)));
    validate(&result);
}

#[test]
fn agent_mode_does_not_override_verified_model_steps() {
    let fixture = Fixture::new(false);
    fixture.user("user_1", 10, json!({"type":"text","text":"Task"}));
    fixture.assistant("assistant_1", "user_1", 20, false);
    fixture.writer.execute("UPDATE message SET data = json_set(data, '$.mode', 'shell', '$.agent', 'shell') WHERE id = 'assistant_1'", []).expect("agent named shell");
    fixture.part("ses_example", "assistant_1", "tool_1", 21, json!({"type":"tool","tool":"bash","callID":"call_1","state":{"status":"completed","input":{},"output":"Synthetic output","time":{"start":21,"end":24}}}));
    let result = fixture.replay().expect("verified model step");
    assert_eq!(result.session.model_calls.len(), 1);
    validate(&result);
}

#[test]
fn aborted_reasoning_eligibility_uses_original_source_parts() {
    for extra in [
        None,
        Some("step-finish"),
        Some("patch"),
        Some("snapshot"),
        Some("retry"),
    ] {
        let fixture = Fixture::new(false);
        fixture.user("user_1", 10, json!({"type":"text","text":"Task"}));
        fixture.assistant("assistant_1", "user_1", 20, false);
        fixture.part(
            "ses_example",
            "assistant_1",
            "assistant_1_1_reason",
            21,
            json!({"type":"reasoning","text":"Recorded reasoning","time":{"start":21,"end":22}}),
        );
        if extra != Some("step-finish") {
            fixture
                .writer
                .execute("DELETE FROM part WHERE id = 'assistant_1_9_finish'", [])
                .expect("no step-finish");
            if let Some(kind) = extra {
                fixture.part("ses_example", "assistant_1", "assistant_1_2_structural", 22, json!({"type":kind,"snapshot":"synthetic-hash","hash":"synthetic-hash","files":[],"attempt":1}));
            }
        }
        fixture.writer.execute("UPDATE message SET data = json_set(data, '$.error', json('{\"name\":\"MessageAbortedError\",\"data\":{\"message\":\"aborted\"}}')) WHERE id = 'assistant_1'", []).expect("abort");
        fixture.assistant("assistant_2", "user_1", 40, false);
        let result = fixture.replay().expect("aborted replay");
        assert_eq!(
            origins(&result.session, 2)
                .contains(&("assistant_1", ContextItemKind::AssistantMessage)),
            extra.is_some(),
            "extra={extra:?}"
        );
        if extra.is_some() {
            let item = result
                .session
                .context_items
                .iter()
                .find(|item| item.metadata["sourceMessageId"] == "assistant_1")
                .expect("reused reasoning");
            assert!(
                matches!(&item.payload, TokenizationPayload::AssistantMessage { blocks, .. } if matches!(blocks.as_slice(), [crate::domain::AssistantContentBlock::Thinking { text, .. }] if text == "Recorded reasoning"))
            );
        }
        assert!(!result.limitations.contains(&Limitation::UnsupportedContent));
        validate(&result);
    }
}

#[test]
fn known_structural_parts_do_not_create_or_degrade_context_items() {
    for mixed_text in [false, true] {
        let fixture = Fixture::new(false);
        fixture.user("user_1", 10, json!({"type":"text","text":"Task"}));
        fixture.assistant("assistant_1", "user_1", 20, false);
        for kind in ["snapshot", "retry", "patch", "agent"] {
            fixture.part("ses_example", "assistant_1", &format!("metadata_{kind}"), 21, json!({"type":kind,"snapshot":"synthetic-hash","hash":"synthetic-hash","files":[],"attempt":1,"name":"build"}));
        }
        if mixed_text {
            fixture.text("assistant_1", "Recorded answer");
        }
        fixture.assistant("assistant_2", "user_1", 40, false);
        let result = fixture.replay().expect("structural projection");
        assert_eq!(
            origins(&result.session, 2)
                .contains(&("assistant_1", ContextItemKind::AssistantMessage)),
            mixed_text
        );
        if mixed_text {
            let item = result
                .session
                .context_items
                .iter()
                .find(|item| item.metadata["sourceMessageId"] == "assistant_1")
                .expect("text item");
            assert!(
                matches!(&item.payload, TokenizationPayload::AssistantMessage { blocks, .. } if matches!(blocks.as_slice(), [crate::domain::AssistantContentBlock::Text(text)] if text == "Recorded answer"))
            );
        }
        assert!(!result.limitations.contains(&Limitation::UnsupportedContent));
        validate(&result);
    }
}

#[test]
fn user_agent_metadata_is_not_model_content() {
    let fixture = Fixture::new(false);
    fixture.user("agent_only", 5, json!({"type":"agent","name":"build"}));
    fixture.user("user_1", 10, json!({"type":"text","text":"Task"}));
    fixture.part(
        "ses_example",
        "user_1",
        "user_agent",
        11,
        json!({"type":"agent","name":"build"}),
    );
    fixture.assistant("assistant_1", "user_1", 20, false);
    let result = fixture.replay().expect("user metadata");
    assert_eq!(
        origins(&result.session, 1),
        [("user_1", ContextItemKind::UserMessage)]
    );
    assert!(!result.limitations.contains(&Limitation::UnsupportedContent));
    assert!(
        matches!(&result.session.context_items[0].payload, TokenizationPayload::UserMessage(content) if matches!(content.parts.as_slice(), [crate::domain::ContentPart::Text(text)] if text == "Task"))
    );
    validate(&result);
}

#[test]
fn unknown_assistant_content_remains_explicitly_unsupported() {
    let fixture = Fixture::new(false);
    fixture.user("user_1", 10, json!({"type":"text","text":"Task"}));
    fixture.assistant("assistant_1", "user_1", 20, false);
    fixture.part(
        "ses_example",
        "assistant_1",
        "unknown_part",
        21,
        json!({"type":"unknown-future-content"}),
    );
    fixture.assistant("assistant_2", "user_1", 40, false);
    let result = fixture.replay().expect("qualified content");
    assert!(
        origins(&result.session, 2).contains(&("assistant_1", ContextItemKind::AssistantMessage))
    );
    assert!(result.limitations.contains(&Limitation::UnsupportedContent));
    validate(&result);
}

#[test]
fn stored_total_shows_whether_output_includes_reasoning() {
    // 80 + 20 + 10 + 20 = 130: the v1.4.0 layout, with reasoning outside output.
    let fixture = Fixture::new(false);
    fixture.user("user_1", 10, json!({"type":"text","text":"Task"}));
    fixture.assistant("assistant_1", "user_1", 20, false);
    let replay = |fixture: &Fixture| {
        reconstruct(
            load_session(&fixture.path, "ses_example", None).expect("snapshot"),
            OutputAccounting::Unknown,
        )
        .expect("replay")
    };
    let separate = replay(&fixture);
    let usage = &separate.session.model_calls[0].reported_usage;
    assert_eq!((usage.output, usage.recorded_output), (Some(30), Some(20)));
    assert_eq!(
        usage.output_reasoning_relationship,
        OutputReasoningRelationship::ExcludesReasoning
    );
    assert!(!separate
        .limitations
        .contains(&Limitation::UnknownOutputAccounting));
    validate(&separate);

    // 80 + 20 + 20 = 120: the v1.3 layout, with reasoning inside output.
    fixture
        .writer
        .execute(
            "UPDATE part SET data = json_set(data, '$.tokens.total', 120) WHERE id = 'assistant_1_9_finish'",
            [],
        )
        .expect("inclusive total");
    let inclusive = replay(&fixture);
    let usage = &inclusive.session.model_calls[0].reported_usage;
    assert_eq!(usage.output, Some(20));
    assert_eq!(
        usage.output_reasoning_relationship,
        OutputReasoningRelationship::IncludesReasoning
    );
}

#[test]
fn unaudited_writer_and_unverified_transport_stay_explicit() {
    // Without a total that fits either layout, the overlap stays unknown.
    let fixture = Fixture::new(false);
    fixture.user("user_1", 10, json!({"type":"text","text":"Task"}));
    fixture.assistant("assistant_1", "user_1", 20, false);
    fixture
        .writer
        .execute(
            "UPDATE part SET data = json_set(data, '$.tokens.total', 999) WHERE id = 'assistant_1_9_finish'",
            [],
        )
        .expect("unexplained total");
    let result = reconstruct(
        load_session(&fixture.path, "ses_example", None).expect("snapshot"),
        OutputAccounting::Unknown,
    )
    .expect("unknown writer");
    assert!(result.session.model_calls[0].target.api.is_none());
    assert!(result.session.model_calls[0]
        .reported_usage
        .output
        .is_none());
    assert_eq!(
        result.session.model_calls[0].reported_usage.reasoning,
        Some(10)
    );
    assert!(result
        .limitations
        .contains(&Limitation::UnknownOutputAccounting));
    validate(&result);
}

#[test]
fn unaudited_tail_revert_and_multistep_histories_are_rejected() {
    for sql in [
        "UPDATE part SET data = json_set(data, '$.tail_start_id', 'user_1') WHERE message_id = 'marker'",
        "UPDATE session SET revert = '{\"messageID\":\"user_1\"}'",
        "INSERT INTO part SELECT 'extra_step', message_id, session_id, time_created, time_updated, data FROM part WHERE id = 'summary_9_finish'",
    ] {
        let fixture = Fixture::new(false);
        fixture.user("user_1", 10, json!({"type":"text","text":"Task"}));
        fixture.user("marker", 30, json!({"type":"compaction","auto":true,"overflow":false}));
        fixture.assistant("summary", "marker", 40, true);
        fixture.text("summary", "Summary");
        fixture.writer.execute(sql, []).expect("unsupported semantics fixture");
        assert!(matches!(fixture.replay(), Err(ReplayError::UnsupportedHistory)), "{sql}");
    }
}

#[test]
fn source_neutral_loader_preserves_replay_limitations() {
    use crate::source::{load, SessionLocator};
    let fixture = Fixture::new(false);
    fixture.user("user_1", 10, json!({"type":"text","text":"Task"}));
    fixture.assistant("assistant_1", "user_1", 20, false);
    let locator = SessionLocator::OpenCode {
        database: fixture.path.clone(),
        native_id: "ses_example".into(),
    };
    let loaded = load(&locator, None).expect("source-neutral loading");
    assert_eq!(loaded.normalized.source.kind, Harness::OpenCode);
    assert_eq!(loaded.stats.records, 5);
    assert_eq!(loaded.stats.selected_records, 5);
    // The fixture's stored total shows output excludes reasoning.
    assert!(!loaded
        .limitations
        .expect("OpenCode reconstruction limitations")
        .contains(&Limitation::UnknownOutputAccounting));
    assert_eq!(
        loaded.normalized.model_calls[0].reported_usage.output,
        Some(30)
    );
}

#[test]
fn replay_ids_and_membership_are_stable_across_repeated_reads() {
    let fixture = Fixture::new(false);
    fixture.user("user_1", 10, json!({"type":"text","text":"Task"}));
    fixture.assistant("assistant_1", "user_1", 20, false);
    fixture.text("assistant_1", "Response");
    let first = fixture.replay().expect("first");
    let second = fixture.replay().expect("second");
    assert_eq!(
        first
            .session
            .context_items
            .iter()
            .map(|item| &item.id)
            .collect::<Vec<_>>(),
        second
            .session
            .context_items
            .iter()
            .map(|item| &item.id)
            .collect::<Vec<_>>()
    );
    assert_eq!(
        first.session.model_calls[0].context_item_ids,
        second.session.model_calls[0].context_item_ids
    );
}
