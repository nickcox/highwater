use super::super::{discover, session_listing_metadata};
use crate::{
    claude_code::{self, FileKind},
    codex, copilot,
    discovery::{compact_prompt, FileStamp},
    domain::{
        prompt::{typed_prompts, CataloguePrompt, PromptExclusion, PromptRecord},
        ContentPart, NormalizedSession, TokenizationPayload,
    },
    source::{load, FileLocator, FileReader, SessionLocator},
    vscode_copilot,
};
use std::{fs, path::Path};

fn load_session(
    path: &Path,
    reader: FileReader,
) -> Result<NormalizedSession, crate::source::LoadError> {
    load(
        &SessionLocator::File(FileLocator {
            path: path.to_owned(),
            reader,
        }),
        None,
    )
    .map(|loaded| loaded.normalized)
}

fn first(session: &NormalizedSession) -> Option<String> {
    let mut catalogue = CataloguePrompt::default();
    for prompt in &session.prompt_records {
        catalogue.observe(prompt.clone());
    }
    catalogue.finish()
}

fn check(path: &Path, reader: FileReader, discovery: Option<String>) {
    let session = load_session(path, reader).unwrap_or_else(|error| panic!("{path:?}: {error}"));
    assert_eq!(first(&session), discovery, "{path:?}");
}

#[test]
fn first_prompt_matches_discovery_for_every_catalogue_fixture() {
    let root = fs::canonicalize("fixtures").unwrap();
    for entry in discover(&root.join("pi"), None).unwrap() {
        let path = Path::new(&entry.path);
        if entry.file_name == "malformed-parent.jsonl" {
            // Discovery can list an invalid graph. The loader has no session to query.
            assert!(load_session(path, FileReader::Pi).is_err());
        } else {
            check(path, FileReader::Pi, entry.first_prompt);
        }
    }
    for file in
        claude_code::discovery::find_files(&root.join("claude-code/projects"), None).unwrap()
    {
        let first_prompt = claude_code::discovery::read_listing(&file)
            .unwrap()
            .first_prompt;
        if file.path.ends_with("agent-a16.jsonl") {
            assert_eq!(first_prompt.as_deref(), Some("Configure it."));
        }
        check(&file.path, FileReader::ClaudeCode(file.kind), first_prompt);
    }
    // This fixture lives outside the discovery tree to exercise standalone loading.
    let path = root.join("claude-code/copied.jsonl");
    let file = claude_code::discovery::TranscriptFile {
        stamp: FileStamp::of(&fs::metadata(&path).unwrap()),
        path,
        kind: FileKind::Main,
        modified: None,
        metadata_stamp: None,
    };
    check(
        &file.path,
        FileReader::ClaudeCode(file.kind),
        claude_code::discovery::read_listing(&file)
            .unwrap()
            .first_prompt,
    );
    for file in codex::discovery::find_files(&root.join("codex/home"), None).unwrap() {
        let first_prompt = codex::discovery::read_listing(&file).unwrap().first_prompt;
        let filename = file.path.file_name().unwrap().to_string_lossy();
        if filename.ends_with("0004.jsonl") {
            assert_eq!(first_prompt.as_deref(), Some("Synthetic request"));
        } else if filename.ends_with("0008.jsonl") {
            assert_eq!(
                first_prompt.as_deref(),
                Some("Fix the failing test → Try another approach")
            );
        }
        check(&file.path, FileReader::Codex, first_prompt);
    }
    for file in copilot::discovery::find_files(&root.join("copilot/home"), None).unwrap() {
        check(
            &file.path,
            FileReader::Copilot,
            copilot::discovery::read_listing(&file)
                .unwrap()
                .first_prompt,
        );
    }
    for file in
        vscode_copilot::discovery::find_files(&root.join("vscode-copilot/User"), None).unwrap()
    {
        check(
            &file.path,
            FileReader::VsCodeCopilot,
            vscode_copilot::discovery::read_listing(&file)
                .unwrap()
                .first_prompt,
        );
    }
}

fn assert_prompts(session: &NormalizedSession, expected: &[&str], catalogue: Option<String>) {
    assert_eq!(typed_prompts(session).collect::<Vec<_>>(), expected);
    assert_eq!(first(session), catalogue);
}

fn assert_bb_count(session: &NormalizedSession, count: usize) {
    assert_eq!(
        session
            .prompt_records
            .iter()
            .filter(|record| matches!(record, PromptRecord::Bb(_)))
            .count(),
        count,
    );
}

#[test]
fn claude_code_records_commands_and_human_queue_entries_in_file_order() {
    let root = fs::canonicalize("fixtures/typed-prompts/claude/projects").unwrap();
    let files = claude_code::discovery::find_files(&root, None).unwrap();
    assert_eq!(files.len(), 2);
    for file in files {
        let session = load_session(&file.path, FileReader::ClaudeCode(file.kind)).unwrap();
        let listing = claude_code::discovery::read_listing(&file)
            .unwrap()
            .first_prompt;
        if file.kind == FileKind::Subagent {
            assert_eq!(listing.as_deref(), Some("Parent task"));
            assert_prompts(&session, &["Child user prompt"], listing);
            assert!(session
                .prompt_records
                .contains(&PromptRecord::ParentTask("Parent task".into())));
        } else {
            assert_eq!(
                listing.as_deref(),
                Some("First inherited prompt → /review two files")
            );
            assert_workflow_item(&session);
            assert_prompts(
                &session,
                &[
                    "/review two files",
                    "Queued by human\nSecond line",
                    "Queued without origin",
                    "A later prompt",
                    "/review",
                ],
                listing,
            );
            assert_bb_count(&session, 4);
            assert!(session
                .prompt_records
                .contains(&PromptRecord::Excluded(PromptExclusion::OtherAgent)));
        }
    }
}

#[test]
fn codex_distinguishes_user_prompts_from_copied_history_and_agent_tasks() {
    let root = fs::canonicalize("fixtures/typed-prompts/codex").unwrap();
    let files = codex::discovery::find_files(&root, None).unwrap();
    assert_eq!(files.len(), 4);
    for file in files {
        let session = load_session(&file.path, FileReader::Codex).unwrap();
        let listing = codex::discovery::read_listing(&file).unwrap().first_prompt;
        if file.path.ends_with("rollout-child.jsonl") {
            assert_eq!(
                listing.as_deref(),
                Some("Copied history → Child user prompt")
            );
            assert_prompts(&session, &["Child user prompt"], listing);
            assert!(session
                .prompt_records
                .iter()
                .all(|prompt| !matches!(prompt, PromptRecord::ParentTask(_))));
            assert!(session
                .prompt_records
                .contains(&PromptRecord::Inherited("Copied history".into())));
            assert!(session
                .prompt_records
                .contains(&PromptRecord::Excluded(PromptExclusion::OtherAgent)));
        } else if file.path.ends_with("rollout-child-plain.jsonl") {
            assert_eq!(listing.as_deref(), Some("Parent task"));
            assert_prompts(&session, &["Child user prompt"], listing);
            assert!(session
                .prompt_records
                .contains(&PromptRecord::ParentTask("Parent task".into())));
        } else if file.path.ends_with("rollout-fork.jsonl") {
            assert_eq!(
                listing.as_deref(),
                Some("Fix the failing test → Try another approach")
            );
            assert_prompts(&session, &["Try another approach"], listing);
            assert!(session.context_items.iter().any(|item| {
                item.kind == crate::domain::ContextItemKind::UserMessage
                    && item.metadata.get("inherited").map(String::as_str) == Some("true")
            }));
        } else {
            assert_workflow_item(&session);
            assert_prompts(
                &session,
                &["First line\nSecond line", "Next prompt in the same call"],
                listing,
            );
            assert_bb_count(&session, 4);
        }
    }
}

#[test]
fn pi_recovers_skill_invocations_and_skips_bb_and_inherited_prompts() {
    let path = Path::new("fixtures/typed-prompts/pi/typed.jsonl");
    let session = load_session(path, FileReader::Pi).unwrap();
    let listing = session_listing_metadata(path, "typed.jsonl")
        .unwrap()
        .first_prompt;
    assert_eq!(
        listing.as_deref(),
        Some("Inherited prompt → /skill:review Review two files")
    );
    assert_prompts(
        &session,
        &[
            "/skill:review Review\ntwo files",
            "Standalone prompt\nSecond line",
        ],
        listing,
    );
    assert_bb_count(&session, 3);
    assert_workflow_item(&session);
}

fn assert_workflow_item(session: &NormalizedSession) {
    assert!(session.context_items.iter().any(|item| {
        item.metadata
            .get("sentBy")
            .is_some_and(|value| value == "harness")
            && item
                .metadata
                .get("turnStarter")
                .is_some_and(|value| value == "bbWorkflow")
    }));
}

#[test]
fn bb_only_session_lists_the_first_header_without_the_body() {
    let path = Path::new("fixtures/typed-prompts/pi/bb-only.jsonl");
    let listing = session_listing_metadata(path, "bb-only.jsonl")
        .unwrap()
        .first_prompt;
    let session = load_session(path, FileReader::Pi).unwrap();
    assert_eq!(listing.as_deref(), Some("[bb system]"));
    assert_prompts(&session, &[], listing);
    assert_bb_count(&session, 2);
}

#[test]
fn pi_fork_lists_inherited_prompt_when_own_prompt_is_beyond_scan_limit() {
    let temp = tempfile::tempdir().unwrap();
    let path = temp.path().join("fork.jsonl");
    let inherited = "猫".repeat(110);
    let own = "🦀".repeat(310);
    let header = serde_json::json!({"type":"session","id":"fork","parentSession":"parent.jsonl","timestamp":"2026-10-01T00:00:01Z"});
    let parent = serde_json::json!({"type":"message","id":"inherited","timestamp":"2026-10-01T00:00:00Z","message":{"role":"user","content":inherited}});
    let prompt = serde_json::json!({"type":"message","id":"own","parentId":"inherited","message":{"role":"user","content":own}});
    let padding = serde_json::json!({"type":"session_info","id":"after","parentId":"own","unused":"x".repeat(1024 * 1024)});
    fs::write(&path, format!("{header}\n{parent}\n{prompt}\n{padding}\n")).unwrap();
    let prefix = format!("{}…", "猫".repeat(99));
    assert_eq!(
        session_listing_metadata(&path, "fork.jsonl")
            .unwrap()
            .first_prompt,
        Some(format!("{prefix} → {}…", "🦀".repeat(197))),
    );
    let padding = serde_json::json!({"type":"session_info","id":"padding","parentId":"inherited","unused":"x".repeat(1024 * 1024)});
    let mut prompt = prompt;
    prompt["parentId"] = "padding".into();
    fs::write(&path, format!("{header}\n{parent}\n{padding}\n{prompt}\n")).unwrap();
    assert_eq!(
        session_listing_metadata(&path, "fork.jsonl")
            .unwrap()
            .first_prompt,
        Some(prefix)
    );
    let session = load_session(&path, FileReader::Pi).unwrap();
    assert_eq!(typed_prompts(&session).collect::<Vec<_>>(), [&own]);
    assert_eq!(
        first(&session),
        compact_prompt(&format!("{}… → {own}", "猫".repeat(99)))
    );
}

#[test]
fn copilot_readers_keep_full_typed_text_beside_the_rendered_message() {
    let root = fs::canonicalize("fixtures/typed-prompts").unwrap();
    let cli = copilot::discovery::find_files(&root.join("copilot"), None)
        .unwrap()
        .pop()
        .unwrap();
    let ide = vscode_copilot::discovery::find_files(&root.join("vscode"), None)
        .unwrap()
        .pop()
        .unwrap();
    let prompt = format!("First line\n{}last line", "long text ".repeat(40));
    for (path, reader, listing, sent) in [
        (
            &cli.path,
            FileReader::Copilot,
            copilot::discovery::read_listing(&cli).unwrap().first_prompt,
            "<current_datetime>Today</current_datetime>\nAttached file text",
        ),
        (
            &ide.path,
            FileReader::VsCodeCopilot,
            vscode_copilot::discovery::read_listing(&ide)
                .unwrap()
                .first_prompt,
            "<context>Attached file text</context><userRequest>Wrapped prompt</userRequest>",
        ),
    ] {
        let session = load_session(path, reader).unwrap();
        assert_prompts(&session, &[&prompt], listing);
        assert_bb_count(&session, 3);
        let item = session
            .context_items
            .iter()
            .find(|item| {
                matches!(&item.payload, TokenizationPayload::UserMessage(message)
                if matches!(message.parts.as_slice(), [ContentPart::Text(text)] if text == sent))
            })
            .unwrap();
        assert_eq!(item.label, "User · First line");
        let turn = session
            .turns
            .iter()
            .find(|turn| turn.prompt_item_id.as_deref() == Some(item.id.as_ref()))
            .unwrap();
        assert_eq!(turn.prompt.as_deref(), Some(prompt.as_str()));
        assert!(turn.prompt_is_typed);
    }
}
