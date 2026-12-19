use super::*;
use serde_json::json;

fn counts(input: u64, read: u64, output: u64, reasoning: u64) -> Value {
    json!({"input_tokens":input,"cached_input_tokens":read,"cache_write_input_tokens":0,
        "output_tokens":output,"reasoning_output_tokens":reasoning,"total_tokens":input+output})
}

fn event(kind: &str) -> Value {
    json!({"type":"event_msg","payload":{"type":kind,"turn_id":"turn-1"}})
}

fn item(kind: &str) -> Value {
    json!({"timestamp":"2026-10-01T12:00:00Z","type":"response_item","payload":{"type":kind}})
}

fn tool(id: &str) -> Value {
    json!({"timestamp":"2026-10-01T12:00:00Z","type":"response_item","payload":{"type":"function_call","name":"exec_command","arguments":"{}","call_id":id}})
}

fn result(id: &str) -> Value {
    json!({"type":"response_item","payload":{"type":"function_call_output","output":"ok","call_id":id}})
}

fn record(id: &str, usage: Value) -> Value {
    json!({"type":"token_usage_record","payload":{"response_id":id,"turn_id":"turn-1","usage":usage}})
}

fn snapshot(last: Value, total: Value) -> Value {
    json!({"type":"event_msg","payload":{"type":"token_count","info":{"last_token_usage":last,"total_token_usage":total}}})
}

fn ordinary() -> Value {
    counts(100, 80, 20, 5)
}
fn measurement() -> Value {
    snapshot(ordinary(), counts(150, 90, 30, 7))
}

fn baseline() -> Vec<Value> {
    let first = counts(50, 10, 10, 2);
    vec![
        json!({"type":"turn_context","payload":{"model":"gpt-5.4"}}),
        event("task_started"),
        tool("a"),
        record("first", first.clone()),
        result("a"),
        snapshot(first.clone(), first),
    ]
}

fn confirmed() -> Vec<Value> {
    let mut lines = baseline();
    lines.extend([
        item("reasoning"),
        tool("b"),
        record("second", ordinary()),
        event("item_completed"),
        result("b"),
        measurement(),
        event("item_completed"),
    ]);
    lines
}

fn run(lines: &[Value], full: bool) -> Reconstruction {
    let text = lines
        .iter()
        .map(Value::to_string)
        .collect::<Vec<_>>()
        .join("\n");
    replay(&text, "synthetic", full).unwrap()
}

#[test]
fn repeated_usage_closes_reasoning_without_measuring_it() {
    for interrupted in [false, true] {
        let mut lines = confirmed();
        lines.extend([item("reasoning"), measurement()]);
        if interrupted {
            lines.extend([json!({"type":"response_item","payload":{"type":"message","role":"developer","content":[]}}),event("turn_aborted")]);
        } else {
            let fresh = counts(130, 100, 12, 0);
            lines.extend([
                tool("c"),
                record("third", fresh.clone()),
                result("c"),
                snapshot(fresh, counts(280, 190, 42, 7)),
            ]);
        }
        for full in [true, false] {
            let reconstruction = run(&lines, full);
            assert!(!reconstruction
                .limitations
                .contains(&Limitation::InferredContextReset));
            let session = reconstruction.session;
            let calls = &session.model_calls;
            let measured = if interrupted { 2 } else { 3 };
            assert_eq!(calls.len(), measured + 1);
            assert_eq!(calls[1].reported_usage.reasoning, Some(5));
            let missing = &calls[2].reported_usage;
            assert_eq!(missing.prompt(), ReportedPrompt::Missing);
            assert!(
                missing.output.is_none()
                    && missing.reasoning.is_none()
                    && missing.total_tokens.is_none()
                    && missing.placeholder.is_none()
            );
            if !interrupted {
                assert_eq!(calls[3].reported_usage.total_tokens, Some(142));
                if full {
                    assert_eq!(calls[3].tool_calls_after[0].id, "c");
                    assert_eq!(
                        calls[3]
                            .context_item_ids
                            .iter()
                            .filter(|id| id.starts_with("codex:thinking:"))
                            .count(),
                        1
                    );
                }
            } else if full {
                assert_eq!(session.turns[0].status, Some(TurnStatus::Interrupted));
                assert_eq!(session.turns[0].last_call, 3);
            }
            let analysis = crate::analysis::analyze_without_tokenization(session);
            assert!(analysis.model_calls[2].cost_assessment.amount.is_none());
            assert!(analysis.model_calls[1].cost_assessment.amount.is_some());
            let coverage = analysis.session.reported_usage_coverage;
            assert_eq!(
                (
                    coverage.recorded_calls,
                    coverage.missing_calls,
                    coverage.failed_attempt_calls
                ),
                (measured, 1, 0)
            );
            assert_eq!(
                analysis.session.reported_prompt_tokens,
                Some(if interrupted { 150 } else { 280 })
            );
            assert_eq!(
                analysis.session.reported_completion_tokens,
                Some(if interrupted { 30 } else { 42 })
            );
            assert_eq!(analysis.session.reported_reasoning_tokens, Some(7));
            assert_eq!(analysis.economics.cache_read_eligible_calls, measured);
            assert_eq!(
                analysis.economics.cache_read_tokens,
                Some(if interrupted { 90 } else { 190 })
            );
        }
    }
}

fn assert_measured(lines: &[Value]) {
    let session = run(lines, true).session;
    assert_eq!(
        session.model_calls.last().unwrap().reported_usage.output,
        Some(20),
        "{lines:?}"
    );
}

#[test]
fn only_one_matching_record_and_a_complete_same_task_increase_confirm_usage() {
    let valid = record("second", ordinary());
    let mut wrong_turn = valid.clone();
    wrong_turn["payload"]["turn_id"] = json!("other");
    let mut incomplete = valid.clone();
    incomplete["payload"]["usage"]
        .as_object_mut()
        .unwrap()
        .remove("cache_write_input_tokens");
    for records in [
        vec![],
        vec![wrong_turn],
        vec![incomplete],
        vec![record("", ordinary())],
        vec![record("wrong", counts(100, 80, 20, 6))],
        vec![valid.clone(), valid.clone()],
    ] {
        let mut lines = baseline();
        lines.push(item("reasoning"));
        lines.extend(records);
        lines.extend([measurement(), item("reasoning"), measurement()]);
        assert_measured(&lines);
    }
    for total in [
        Value::Null,
        counts(150, 90, 30, 8),
        counts(150, 89, 30, 7),
        counts(149, 90, 30, 7),
        counts(150, 90, 29, 7),
    ] {
        let mut lines = baseline();
        let reading = snapshot(ordinary(), total);
        lines.extend([
            item("reasoning"),
            valid.clone(),
            reading.clone(),
            item("reasoning"),
            reading,
        ]);
        assert_measured(&lines);
    }
    let lines = vec![
        event("task_started"),
        item("reasoning"),
        valid,
        measurement(),
        item("reasoning"),
        measurement(),
    ];
    assert_measured(&lines);
}

#[test]
fn malformed_or_contradictory_counts_cannot_confirm_a_repeat() {
    for (key, value) in [
        ("cached_input_tokens", json!(101)),
        ("cache_write_input_tokens", Value::Null),
        ("reasoning_output_tokens", json!(21)),
        ("input_tokens", json!(MAX_SAFE_JSON_INTEGER + 1)),
        ("total_tokens", json!(121)),
        ("output_tokens", json!("20")),
    ] {
        let mut last = ordinary();
        last[key] = value;
        let mut lines = baseline();
        let reading = snapshot(last.clone(), counts(150, 90, 30, 7));
        lines.extend([
            item("reasoning"),
            record("bad", last),
            reading.clone(),
            item("reasoning"),
            reading,
        ]);
        let session = run(&lines, true).session;
        assert!(session.model_calls[2].reported_usage.cache_read.is_some());
    }
}

#[test]
fn inherited_readings_do_not_establish_a_baseline_for_the_child() {
    let mut lines =
        vec![json!({"type":"session_meta","payload":{"id":"turn-0","forked_from_id":"parent"}})];
    let mut history = baseline();
    history[1]["payload"]["turn_id"] = json!("parent-turn");
    history[3]["payload"]["turn_id"] = json!("parent-turn");
    lines.extend(history);
    lines.extend([
        event("task_started"),
        item("reasoning"),
        record("child", ordinary()),
        measurement(),
        item("reasoning"),
        measurement(),
    ]);
    assert_eq!(run(&lines, true).session.model_calls.len(), 2);
    assert_measured(&lines);
}

#[test]
fn compaction_usage_is_counted_once_and_cannot_confirm_an_ordinary_call() {
    let mut lines = confirmed();
    let compact = record("compact", ordinary());
    lines.extend([json!({"type":"compacted","payload":{"compaction_response_id":"compact","latest_token_usage_record":compact["payload"]}}),compact,item("reasoning"),measurement()]);
    for full in [true, false] {
        let calls = run(&lines, full).session.model_calls;
        assert_eq!(calls.len(), 4);
        assert_eq!(calls[2].stop_reason.as_deref(), Some("compaction-call"));
        assert_eq!(calls[2].reported_usage.total_tokens, Some(120));
        assert_eq!(calls[3].reported_usage.total_tokens, Some(120));
    }
}

#[test]
fn a_retry_with_the_same_counts_and_advancing_totals_is_measured() {
    let mut lines = confirmed();
    lines.extend([
        tool("retry"),
        record("retry", ordinary()),
        result("retry"),
        snapshot(ordinary(), counts(250, 170, 50, 12)),
    ]);
    assert_measured(&lines);
}

#[test]
fn fresh_or_ambiguous_readings_are_not_repeats() {
    for intervening in [
        event("task_started"),
        event("task_complete"),
        event("turn_aborted"),
        event("thread_rolled_back"),
        event("token_count"),
        snapshot(counts(0, 0, 0, 0), Value::Null),
        json!({"type":"compacted","payload":{}}),
        measurement(),
    ] {
        let mut lines = confirmed();
        lines.extend([intervening, item("reasoning"), measurement()]);
        assert_measured(&lines);
    }
    for intervening in [
        record("retry", ordinary()),
        json!({"type":"token_usage_record"}),
        item("web_search_call"),
    ] {
        let mut lines = confirmed();
        lines.extend([item("reasoning"), intervening, measurement()]);
        assert_measured(&lines);
    }
    for next in [
        snapshot(ordinary(), counts(250, 170, 50, 12)),
        snapshot(counts(100, 79, 20, 5), counts(150, 90, 30, 7)),
    ] {
        let mut lines = confirmed();
        lines.extend([item("reasoning"), next]);
        assert_measured(&lines);
    }
}

#[test]
fn discarded_repeats_and_distinct_unmatched_usage_stay_unassigned() {
    let mut lines = confirmed();
    let unmatched = counts(120, 90, 4, 4);
    lines.extend([
        measurement(),
        record("unmatched", unmatched.clone()),
        snapshot(unmatched, counts(270, 180, 34, 11)),
        json!({"type":"response_item","payload":{"type":"message","role":"user","content":[]}}),
        item("reasoning"),
        tool("c"),
        record("third", ordinary()),
        result("c"),
        snapshot(ordinary(), counts(370, 260, 54, 16)),
    ]);
    for full in [true, false] {
        let session = run(&lines, full).session;
        assert_eq!(
            session
                .model_calls
                .iter()
                .map(|call| call.reported_usage.total_tokens)
                .collect::<Vec<_>>(),
            [Some(60), Some(120), Some(120)]
        );
    }
}
