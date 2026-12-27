use super::*;
use serde_json::json;

fn counts(input: u64, output: u64) -> Value {
    json!({"input_tokens":input,"cached_input_tokens":input/2,"cache_write_input_tokens":0,
        "output_tokens":output,"reasoning_output_tokens":output/4,"total_tokens":input+output})
}

fn event(kind: &str) -> Value {
    json!({"type":"event_msg","payload":{"type":kind,"turn_id":"turn-1"}})
}

fn item(kind: &str) -> Value {
    json!({"timestamp":"2026-10-01T12:00:00Z","type":"response_item","payload":{"type":kind}})
}

fn reading(total: Value) -> Value {
    json!({"type":"event_msg","payload":{"type":"token_count","info":{"last_token_usage":counts(100,20),"total_token_usage":total}}})
}

fn run(lines: &[Value], full: bool) -> LoadedSession {
    let text = lines
        .iter()
        .map(Value::to_string)
        .collect::<Vec<_>>()
        .join("\n");
    replay(text.as_bytes(), "synthetic", full).unwrap()
}

#[test]
fn repeated_total_without_a_usage_record_closes_the_response() {
    let lines = [
        json!({"type":"turn_context","payload":{"model":"gpt-5.4"}}),
        event("task_started"),
        item("reasoning"),
        reading(counts(100, 20)),
        item("reasoning"),
        reading(counts(100, 20)),
        item("reasoning"),
        reading(counts(200, 40)),
        event("turn_aborted"),
    ];
    for full in [true, false] {
        let reconstruction = run(&lines, full);
        assert!(!reconstruction
            .limitations
            .contains(&Limitation::InferredContextReset));
        let session = reconstruction.normalized;
        let calls = &session.model_calls;
        assert_eq!(calls.len(), 3);
        assert_eq!(calls[0].reported_usage.total_tokens, Some(120));
        let missing = &calls[1].reported_usage;
        assert_eq!(missing.prompt(), ReportedPrompt::Missing);
        assert!(
            missing.output.is_none()
                && missing.reasoning.is_none()
                && missing.total_tokens.is_none()
        );
        assert_eq!(calls[2].reported_usage.total_tokens, Some(120));
        if full {
            assert_eq!(
                calls[2]
                    .context_item_ids
                    .iter()
                    .filter(|id| id.starts_with("codex:thinking:"))
                    .count(),
                1
            );
            assert_eq!(session.turns[0].last_call, 3);
        }
        let analysis = crate::analysis::analyze_without_tokenization(session);
        assert!(analysis.model_calls[0].cost_assessment.amount.is_some());
        assert!(analysis.model_calls[1].cost_assessment.amount.is_none());
        assert_eq!(analysis.session.reported_usage_coverage.missing_calls, 1);
        assert_eq!(analysis.session.reported_prompt_tokens, Some(200));
        assert_eq!(analysis.session.reported_completion_tokens, Some(40));
        assert_eq!(analysis.session.reported_reasoning_tokens, Some(10));
        assert_eq!(analysis.economics.cache_read_tokens, Some(100));
    }
}

#[test]
fn unchanged_totals_repeat_across_tasks_rollbacks_and_web_searches() {
    for between in [
        event("task_started"),
        event("thread_rolled_back"),
        item("web_search_call"),
        event("token_count"),
        json!({"type":"event_msg","payload":{"type":"token_count","info":{"last_token_usage":counts(0,0),"total_token_usage":counts(0,0)}}}),
        reading(counts(200, 40)),
    ] {
        let lines = [
            item("reasoning"),
            reading(counts(100, 20)),
            between,
            item("reasoning"),
            reading(counts(100, 20)),
        ];
        let session = run(&lines, true).normalized;
        assert_eq!(session.model_calls.len(), 2);
        assert_eq!(session.model_calls[1].reported_usage.output, None);
    }
}

#[test]
fn only_the_running_total_has_to_match() {
    let mut next = reading(counts(100, 20));
    next["payload"]["info"]["last_token_usage"] = counts(80, 12);
    let lines = [
        item("reasoning"),
        reading(counts(100, 20)),
        item("reasoning"),
        next,
    ];
    let calls = run(&lines, true).normalized.model_calls;
    assert_eq!(calls[1].reported_usage.output, None);
}

#[test]
fn a_total_first_seen_without_an_open_response_is_available_to_the_next_call() {
    let lines = [
        item("reasoning"),
        reading(counts(100, 20)),
        reading(counts(200, 40)),
        item("reasoning"),
        reading(counts(200, 40)),
    ];
    let calls = run(&lines, true).normalized.model_calls;
    assert_eq!(calls.len(), 2);
    assert_eq!(calls[1].reported_usage.output, Some(20));
}

#[test]
fn missing_or_changed_totals_do_not_suppress_usage() {
    for (first, second) in [
        (json!({}), json!({})),
        (json!({"total_tokens":null}), json!({"total_tokens":null})),
        (counts(0, 0), counts(0, 0)),
        (Value::Null, Value::Null),
        (counts(200, 40), counts(100, 20)),
        (counts(100, 20), counts(0, 0)),
        (counts(100, 20), counts(200, 40)),
    ] {
        let lines = [
            item("reasoning"),
            reading(first),
            item("web_search_call"),
            reading(second),
        ];
        let calls = run(&lines, true).normalized.model_calls;
        assert_eq!(calls[1].reported_usage.output, Some(20));
    }
}

#[test]
fn inherited_totals_do_not_belong_to_the_child() {
    let lines = [
        json!({"type":"session_meta","payload":{"id":"turn-0","forked_from_id":"parent"}}),
        json!({"type":"event_msg","payload":{"type":"task_started","turn_id":"parent-turn"}}),
        item("reasoning"),
        reading(counts(100, 20)),
        event("task_started"),
        item("reasoning"),
        reading(counts(100, 20)),
    ];
    let calls = run(&lines, true).normalized.model_calls;
    assert_eq!(calls.len(), 1);
    assert_eq!(calls[0].reported_usage.output, Some(20));
}

#[test]
fn compaction_has_its_own_usage_but_does_not_advance_the_running_total() {
    let lines = [
        item("reasoning"),
        reading(counts(100, 20)),
        json!({"type":"compacted","payload":{"compaction_response_id":"compact","latest_token_usage_record":{"response_id":"compact","usage":counts(80,12)}}}),
        item("reasoning"),
        reading(counts(100, 20)),
    ];
    for full in [true, false] {
        let calls = run(&lines, full).normalized.model_calls;
        assert_eq!(calls.len(), 3);
        assert_eq!(calls[1].stop_reason.as_deref(), Some("compaction-call"));
        assert_eq!(calls[1].reported_usage.total_tokens, Some(92));
        assert_eq!(calls[2].reported_usage.total_tokens, None);
    }
}
