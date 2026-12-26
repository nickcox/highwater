use super::*;
use crate::domain::prompt::{typed_prompt_times, typed_prompts};
use serde_json::json;

fn times(reader: FileReader, log: &str) -> Vec<Option<i64>> {
    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().join("events.jsonl");
    std::fs::write(&path, log).unwrap();
    let file = FileLocator { reader, path };
    let session = load_file_for_figures(&file).unwrap();
    let times: Vec<_> = typed_prompt_times(&session).collect();
    assert_eq!(typed_prompts(&session).count(), times.len());
    assert_eq!(
        session.prompt_records,
        load_file(&file).unwrap().normalized.prompt_records
    );
    times
}

#[test]
fn pi_dates_the_skill_once_and_excludes_copied_history() {
    let log = include_str!("../../fixtures/typed-prompts/pi/typed.jsonl").replace(
        r#""id":"z-skill""#,
        r#""id":"z-skill","timestamp":"2026-11-01T00:02:00.123Z""#,
    );
    assert_eq!(times(FileReader::Pi, &log), [Some(1_793_491_320_123), None]);
    assert!(times(
        FileReader::Pi,
        include_str!("../../fixtures/typed-prompts/pi/bb-only.jsonl")
    )
    .is_empty());
    assert!(load_file_for_figures(&FileLocator {
        reader: FileReader::Pi,
        path: tempfile::tempdir().unwrap().path().join("absent")
    })
    .is_err());
}

#[test]
fn pi_keeps_only_the_selected_branch_times() {
    let log = include_str!("../../fixtures/pi/branch.jsonl")
        .replace(
            r#""id":"u2a""#,
            r#""id":"u2a","timestamp":"1970-01-01T00:00:01Z""#,
        )
        .replace(
            r#""id":"u2b""#,
            r#""id":"u2b","timestamp":"1970-01-01T00:00:02Z""#,
        );
    assert_eq!(times(FileReader::Pi, &log), [None, Some(2000)]);
}

#[test]
fn claude_buffers_the_command_and_queue_times_not_the_expansion_time() {
    let log = r#"{"type":"user","uuid":"a","sessionId":"s","timestamp":"1970-01-01T00:00:01Z","message":{"role":"user","content":"<command-name>/review</command-name>"}}
{"type":"attachment","uuid":"b","parentUuid":"a","sessionId":"s","timestamp":"1970-01-01T00:00:02Z","attachment":{"type":"queued_command","commandMode":"prompt","prompt":"Also check this"}}
{"type":"user","uuid":"c","parentUuid":"b","sessionId":"s","timestamp":"1970-01-01T00:00:03Z","isMeta":true,"message":{"role":"user","content":"Base directory for this skill: /skills/review"}}
{"type":"user","uuid":"d","parentUuid":"c","sessionId":"s","timestamp":"invalid","message":{"role":"user","content":"Again"}}
{"type":"assistant","uuid":"e","parentUuid":"d","sessionId":"s","timestamp":"1970-01-01T00:00:05Z","message":{"id":"a1","role":"assistant","model":"claude-test","content":[{"type":"text","text":"Done"}],"usage":{"input_tokens":10,"output_tokens":3}}}
"#;
    assert_eq!(
        times(
            FileReader::ClaudeCode(crate::claude_code::FileKind::Main),
            log
        ),
        [Some(1000), Some(2000), None]
    );
}

#[test]
fn codex_keeps_the_first_accepted_representation_and_repeated_submissions() {
    let log =
        include_str!("../../fixtures/typed-prompts/codex/sessions/2026/11/01/rollout-typed.jsonl");
    let event = log
        .lines()
        .find(|line| line.contains(r#""message":"First line"#))
        .unwrap();
    let dated = event.replacen('{', r#"{"timestamp":"1970-01-01T01:00:01.234+01:00","#, 1);
    let log = log.replace(event, &format!("{dated}\n{dated}"));
    assert_eq!(
        times(FileReader::Codex, &log),
        [Some(1234), Some(1234), None]
    );
    assert_eq!(
        times(
            FileReader::Codex,
            include_str!(
                "../../fixtures/typed-prompts/codex/sessions/2026/11/01/rollout-fork.jsonl"
            )
        ),
        [Some(1_790_830_808_000)]
    );
    assert_eq!(
        times(
            FileReader::Codex,
            include_str!(
                "../../fixtures/typed-prompts/codex/sessions/2026/11/01/rollout-child.jsonl"
            )
        ),
        [None]
    );
}

#[test]
fn codex_leaves_out_injected_context_with_a_tag_attribute() {
    let log = [
        r#"<codex_internal_context source="goal">\nContinue the goal.\n</codex_internal_context>"#,
        "Typed by the user",
        r#"<config source="prod"> Why does this fail?"#,
    ]
    .map(|text| {
        json!({
            "type":"response_item",
            "payload":{"type":"message", "role":"user",
                "content":[{"type":"input_text", "text":text.replace("\\n", "\n")}]}
        })
        .to_string()
    })
    .join("\n");
    assert_eq!(times(FileReader::Codex, &log), [None, None]);
}

#[test]
fn copilot_counts_queued_and_steering_events_without_another_call() {
    let log = include_str!("../../fixtures/typed-prompts/copilot/session-state/typed/events.jsonl");
    let log = format!(
        r#"{log}
{{"type":"user.message","timestamp":"1970-01-01T00:00:01Z","data":{{"content":"Same","delivery":"queued"}}}}
{{"type":"user.message","timestamp":"1970-01-01T00:00:02Z","data":{{"content":"Same","delivery":"steering"}}}}
"#
    );
    assert_eq!(
        times(FileReader::Copilot, &log),
        [None, Some(1000), Some(2000)]
    );
}

#[test]
fn vscode_unanswered_requests_are_independent_of_search_limits() {
    let mut requests: Vec<_> = (0..205)
        .map(|i| {
            json!({
                "requestId":i.to_string(), "timestamp":i,
                "message":{"text":"Same\nquestion"}, "response":[]
            })
        })
        .collect();
    requests[0]["timestamp"] = json!(null);
    requests[1]["timestamp"] = json!("invalid");
    let log = json!({"kind":0,"v":{"sessionId":"test","requests":requests}});
    let actual = times(FileReader::VsCodeCopilot, &format!("{log}\n"));
    assert_eq!(actual.len(), 205);
    assert_eq!(&actual[..3], &[None, None, Some(2)]);
    assert_eq!(actual[204], Some(204));
}
