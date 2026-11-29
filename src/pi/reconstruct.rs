mod interpret;
mod state;
mod system_context;
#[cfg(test)]
mod system_context_tests;
use state::ReconstructionState;

use super::{
    branch::select_branch,
    parser::{parse_reader, PiEntry, PiParseError},
};
use crate::domain::*;
use serde_json::Value;
use std::{
    collections::{HashMap, HashSet},
    io::BufRead,
};

#[derive(Debug, Default, Clone, Copy)]
pub(crate) struct PiSourceAdapter;

#[derive(Debug, Clone, Copy)]
pub(crate) struct PiParseStats {
    pub entries: usize,
    pub selected_entries: usize,
}

struct ToolInvocation<'a> {
    name: Option<&'a str>,
    arguments: Option<&'a Value>,
}

const MAX_LABEL_CHARS: usize = 160;

fn source_error_from_parse(error: PiParseError) -> SourceError {
    match error {
        PiParseError::Io(source) => SourceError::Io(source),
        PiParseError::Json { line, source } => SourceError::Json { line, source },
    }
}

impl SessionSourceAdapter for PiSourceAdapter {
    fn source_descriptor(&self) -> SourceDescriptor {
        SourceDescriptor {
            kind: Harness::Pi,
            version: "jsonl-v1".into(),
            cost_basis: CostBasis::PiModelRates,
        }
    }

    fn parse(&self, input: &mut dyn BufRead) -> Result<NormalizedSession, SourceError> {
        self.parse_reader_with_stats(input)
            .map(|(session, _)| session)
    }
}

impl PiSourceAdapter {
    fn parse_reader_with_stats(
        &self,
        input: &mut dyn BufRead,
    ) -> Result<(NormalizedSession, PiParseStats), SourceError> {
        let entries = parse_reader(input).map_err(source_error_from_parse)?;
        let selected = select_branch(&entries)?;
        let selected_entries = selected.len();
        let session = reconstruct_selected(&entries, self.source_descriptor(), selected)?;
        Ok((
            session,
            PiParseStats {
                entries: entries.len(),
                selected_entries,
            },
        ))
    }

    pub(crate) fn parse_path_with_stats(
        &self,
        path: &std::path::Path,
    ) -> Result<(NormalizedSession, PiParseStats), SourceError> {
        let file = std::fs::File::open(path).map_err(SourceError::Io)?;
        let mut reader = std::io::BufReader::new(file);
        self.parse_reader_with_stats(&mut reader)
    }
}

fn reconstruct_selected(
    entries: &[PiEntry],
    source: SourceDescriptor,
    selected: Vec<usize>,
) -> Result<NormalizedSession, SourceError> {
    let header = entries.iter().find(|entry| entry.kind == "session");
    let id = header
        .and_then(|entry| entry.value.get("id"))
        .and_then(Value::as_str)
        .or_else(|| selected.first().map(|index| entries[*index].id.as_str()))
        .unwrap_or("session")
        .to_owned();
    let working_directory = header
        .and_then(|entry| entry.value.get("cwd"))
        .and_then(Value::as_str)
        .map(str::to_owned);

    // Lookahead is prepared on the selected branch before sequential application.
    let failed_tool_call_ids: HashSet<String> = selected
        .iter()
        .filter_map(|index| {
            let entry = &entries[*index];
            let message = message(entry)?;
            (message.get("role").and_then(Value::as_str) == Some("toolResult")
                && message.get("isError").and_then(Value::as_bool) == Some(true))
            .then(|| message.get("toolCallId").and_then(Value::as_str))
            .flatten()
            .map(str::to_owned)
        })
        .collect();
    let branch_positions: HashMap<&str, usize> = selected
        .iter()
        .enumerate()
        .map(|(index, entry_index)| (entries[*entry_index].id.as_str(), index))
        .collect();
    let tool_invocations = collect_tool_invocations(entries, &selected);
    let forked_at = header.and_then(forked_at);
    let mut state = ReconstructionState::new(id, working_directory, source);

    for entry_index in &selected {
        state.record_timestamp(timestamp(&entries[*entry_index]).map(|at| at.timestamp_millis()));
        let inherited = forked_at.is_some_and(|forked_at| {
            timestamp(&entries[*entry_index]).is_some_and(|at| at < forked_at)
        });
        match interpret::interpret(
            &entries[*entry_index],
            &state.id,
            state.working_directory.as_deref(),
            &branch_positions,
            &tool_invocations,
            &failed_tool_call_ids,
        )? {
            interpret::SelectedEntry::Assistant { item, call } if inherited => {
                state.apply_inherited_response(item, call.stop_reason.as_deref());
            }
            interpret::SelectedEntry::Message(mut item) if inherited => {
                item.metadata.insert("inherited".into(), "true".into());
                state.apply_message(item, None);
            }
            interpret::SelectedEntry::Assistant { item, call } => {
                let has_thinking = matches!(
                    &item.payload,
                    TokenizationPayload::AssistantMessage { blocks, .. }
                        if blocks.iter().any(|block| matches!(block, AssistantContentBlock::Thinking { .. }))
                );
                let thinking = call
                    .usage
                    .reasoning
                    .filter(|tokens| has_thinking && *tokens > 0)
                    .zip(call.target.model.clone());
                let response_id = item.id.clone();
                state.apply_message(item, Some(call));
                if let Some((tokens, model)) = thinking {
                    state.apply_reported_thinking(&response_id, tokens, model);
                }
            }
            interpret::SelectedEntry::Message(item) => {
                if item.kind == ContextItemKind::UserMessage {
                    state.start_turn(&item, timestamp(&entries[*entry_index]));
                }
                state.apply_message(item, None);
            }
            interpret::SelectedEntry::System(update) => {
                state.apply_system(*update, &entries[*entry_index])
            }
            interpret::SelectedEntry::Compaction {
                item,
                first_kept_position,
                tokens_before,
                usage,
                recorded_at_ms,
            } => state.apply_compaction(
                item,
                state::CompactionRecord {
                    first_kept_position,
                    tokens_before,
                    usage: usage.map(|usage| *usage),
                    recorded_at_ms,
                },
                &branch_positions,
                &entries[*entry_index],
                !inherited,
            ),
            interpret::SelectedEntry::Ignored => {}
        }
    }
    Ok(state.finish())
}

/// When a fork was made, for a session made with `/fork` or `/clone`. Its file starts with a
/// copy of the parent's entries, which keep their own timestamps, after a header with the
/// time the fork was made. Those entries are context for the fork's first call; their calls
/// and compactions were the parent's.
fn forked_at(header: &PiEntry) -> Option<chrono::DateTime<chrono::FixedOffset>> {
    header.value.get("parentSession")?;
    timestamp(header)
}

fn timestamp(entry: &PiEntry) -> Option<chrono::DateTime<chrono::FixedOffset>> {
    let text = entry.value.get("timestamp")?.as_str()?;
    chrono::DateTime::parse_from_rfc3339(text).ok()
}

fn message(entry: &PiEntry) -> Option<&Value> {
    entry.value.get("message")
}

fn has_content(value: &Value) -> bool {
    value
        .get("content")
        .is_some_and(|content| content.is_string() || content.is_array())
}

fn item_label(
    kind: ContextItemKind,
    message: Option<&Value>,
    tool_invocations: &HashMap<&str, Vec<ToolInvocation<'_>>>,
    working_directory: Option<&str>,
) -> String {
    let label = match kind {
        ContextItemKind::UserMessage => message.map_or_else(
            || "User message".into(),
            |message| {
                message_text_line(message).map_or_else(
                    || {
                        if message_has_image(message) {
                            "User · Image".into()
                        } else {
                            "User message".into()
                        }
                    },
                    |text| format!("User · {text}"),
                )
            },
        ),
        ContextItemKind::AssistantMessage => {
            message.map_or_else(|| "Assistant response".into(), assistant_message_label)
        }
        ContextItemKind::ToolResult => message.map_or_else(
            || "Tool result".into(),
            |message| tool_result_label(message, tool_invocations, working_directory),
        ),
        ContextItemKind::CustomMessage => "Agent-added context".into(),
        ContextItemKind::BranchSummary => "Branch summary".into(),
        ContextItemKind::Thinking => "Thinking".into(),
        ContextItemKind::UnrecordedContext => "Unrecorded request context".into(),
        ContextItemKind::CompactionSummary => "Compaction summary".into(),
        ContextItemKind::System => "System context".into(),
        ContextItemKind::ToolDefinition => "Tool definition".into(),
        ContextItemKind::Other => "Context item".into(),
    };
    bounded_label(&label)
}

// Index exact call IDs only on the selected branch; duplicate IDs remain ambiguous and fall back.
fn collect_tool_invocations<'a>(
    entries: &'a [PiEntry],
    selected: &[usize],
) -> HashMap<&'a str, Vec<ToolInvocation<'a>>> {
    let mut invocations = HashMap::<&str, Vec<ToolInvocation<'_>>>::new();
    for entry_index in selected {
        let entry = &entries[*entry_index];
        let Some(message) = message(entry) else {
            continue;
        };
        if message.get("role").and_then(Value::as_str) != Some("assistant") {
            continue;
        }
        let Some(blocks) = message.get("content").and_then(Value::as_array) else {
            continue;
        };
        for block in blocks {
            if block.get("type").and_then(Value::as_str) != Some("toolCall") {
                continue;
            }
            let Some(id) = block
                .get("id")
                .and_then(Value::as_str)
                .filter(|id| !id.is_empty())
            else {
                continue;
            };
            invocations.entry(id).or_default().push(ToolInvocation {
                name: block.get("name").and_then(Value::as_str),
                arguments: block.get("arguments"),
            });
        }
    }
    invocations
}

fn assistant_message_label(message: &Value) -> String {
    if let Some(text) = message_text_line(message) {
        return format!("Assistant · {text}");
    }
    if let Some(tool_summary) = assistant_tool_summary(message) {
        return format!("Assistant · {tool_summary}");
    }
    if message_has_image(message) {
        return "Assistant · Image".into();
    }
    "Assistant response".into()
}

fn assistant_tool_summary(message: &Value) -> Option<String> {
    let blocks = message.get("content")?.as_array()?;
    let mut shown_names = Vec::with_capacity(3);
    let mut tool_count = 0;
    for block in blocks
        .iter()
        .filter(|block| block.get("type").and_then(Value::as_str) == Some("toolCall"))
    {
        tool_count += 1;
        if shown_names.len() < 3 {
            shown_names.push(
                block
                    .get("name")
                    .and_then(Value::as_str)
                    .map(bounded_label)
                    .filter(|name| !name.is_empty())
                    .unwrap_or_else(|| "Tool".into()),
            );
        }
    }
    if tool_count == 0 {
        return None;
    }
    let shown = shown_names.join(", ");
    Some(if tool_count > 3 {
        format!("{shown}, +{} more", tool_count - 3)
    } else {
        shown
    })
}

fn message_text_line(message: &Value) -> Option<String> {
    let content = message.get("content")?;
    if let Some(text) = content.as_str() {
        return if message.get("role").and_then(Value::as_str) == Some("user") {
            user_message_line(text)
        } else {
            first_nonempty_line(text)
        };
    }
    let blocks = content.as_array()?;
    for block in blocks {
        let text = block.as_str().or_else(|| {
            (block.get("type").and_then(Value::as_str) == Some("text"))
                .then(|| block.get("text").and_then(Value::as_str))
                .flatten()
        });
        if let Some(text) = text {
            if let Some(line) = if message.get("role").and_then(Value::as_str) == Some("user") {
                user_message_line(text)
            } else {
                first_nonempty_line(text)
            } {
                return Some(line);
            }
        }
    }
    None
}

pub(crate) fn user_message_line(text: &str) -> Option<String> {
    let mut lines = text
        .split(['\r', '\n', '\u{2028}', '\u{2029}'])
        .map(str::trim)
        .filter(|line| !line.is_empty());
    let first = lines.next()?;
    if let Some(tag) = first.strip_prefix('[').and_then(|s| s.strip_suffix(']')) {
        if (1..=80).contains(&tag.chars().count()) && !tag.contains(['[', ']']) {
            if let Some(next) = lines.next() {
                return Some(bounded_label(&format!("{first} {next}")));
            }
        }
    }
    Some(bounded_label(first))
}

pub(crate) fn first_nonempty_line(text: &str) -> Option<String> {
    text.split(['\r', '\n', '\u{2028}', '\u{2029}'])
        .map(bounded_label)
        .find(|line| !line.is_empty())
}

fn message_has_image(message: &Value) -> bool {
    message
        .get("content")
        .and_then(Value::as_array)
        .is_some_and(|blocks| {
            blocks
                .iter()
                .any(|block| block.get("type").and_then(Value::as_str) == Some("image"))
        })
}

fn tool_action(name: &str, arguments: &Value) -> Option<ToolAction> {
    let path = || Some(arguments.get("path")?.as_str()?.to_owned());
    match name {
        "bash" => Some(ToolAction::Shell {
            command: arguments.get("command")?.as_str()?.to_owned(),
        }),
        "read" => Some(ToolAction::ReadFile { path: path()? }),
        "write" | "edit" => Some(ToolAction::EditFile { path: path()? }),
        _ => None,
    }
}

fn tool_result_label(
    message: &Value,
    tool_invocations: &HashMap<&str, Vec<ToolInvocation<'_>>>,
    working_directory: Option<&str>,
) -> String {
    let result_tool_name = message
        .get("toolName")
        .and_then(Value::as_str)
        .filter(|name| !name.is_empty());
    let fallback = || tool_result_fallback(result_tool_name);
    let Some(tool_call_id) = message
        .get("toolCallId")
        .and_then(Value::as_str)
        .filter(|id| !id.is_empty())
    else {
        return fallback();
    };
    let Some([invocation]) = tool_invocations.get(tool_call_id).map(Vec::as_slice) else {
        return fallback();
    };
    let Some(tool_name) = invocation.name.filter(|name| !name.is_empty()) else {
        return fallback();
    };
    if result_tool_name.is_some_and(|result_name| result_name != tool_name) {
        return fallback();
    }
    let Some(arguments) = invocation.arguments.filter(|value| value.is_object()) else {
        return fallback();
    };

    // These names and fields match Pi's built-in read/write/edit, bash, grep, and find schemas.
    // Extensions and other tools intentionally remain generic instead of guessing argument meaning.
    let (display_name, argument) = match tool_action(tool_name, arguments) {
        Some(ToolAction::ReadFile { path } | ToolAction::EditFile { path }) => (
            match tool_name {
                "read" => "Read",
                "write" => "Write",
                _ => "Edit",
            },
            has_visible_label_text(&path)
                .then(|| bounded_label(&display_path_argument(&path, working_directory))),
        ),
        Some(ToolAction::Shell { command }) => (
            "Bash",
            has_visible_label_text(&command).then(|| bounded_label(&command)),
        ),
        None if matches!(tool_name, "grep" | "find") => (
            if tool_name == "grep" { "Grep" } else { "Find" },
            arguments
                .get("pattern")
                .and_then(Value::as_str)
                .filter(|pattern| has_visible_label_text(pattern))
                .map(bounded_label),
        ),
        _ => return fallback(),
    };
    let Some(argument) = argument else {
        return fallback();
    };
    format!("{display_name} result · {argument}")
}

fn tool_result_fallback(tool_name: Option<&str>) -> String {
    let Some(tool_name) = tool_name else {
        return "Tool result".into();
    };
    let display_name = match tool_name {
        "read" => "Read",
        "write" => "Write",
        "edit" => "Edit",
        "bash" => "Bash",
        "grep" => "Grep",
        "find" => "Find",
        other => other,
    };
    let display_name = bounded_label(display_name);
    if display_name.is_empty() {
        "Tool result".into()
    } else {
        format!("{display_name} result")
    }
}

pub(crate) fn display_path_argument(path: &str, working_directory: Option<&str>) -> String {
    // Use lexical components only; historical labels must not depend on the current filesystem.
    // Paths are read in the style of the system that recorded the session, not the one running
    // Highwater, so a session gets the same labels on every platform.
    let fallback = || path.replace('\\', "/");
    let Some((root, rest, windows)) = working_directory.and_then(split_root) else {
        return fallback();
    };
    let Some(directory) = normalize_lexical_path(rest, windows, Vec::new()) else {
        return fallback();
    };
    let target = match split_root(path) {
        Some((target_root, target_rest, target_windows)) if target_root == root => {
            normalize_lexical_path(target_rest, target_windows, Vec::new())
        }
        Some(_) => None,
        None => normalize_lexical_path(path, windows, directory.clone()),
    };
    match target {
        Some(target) if target.starts_with(&directory) => {
            let relative = &target[directory.len()..];
            if relative.is_empty() {
                ".".into()
            } else {
                relative.join("/")
            }
        }
        _ => fallback(),
    }
}

/// Splits an absolute path into its root, the rest, and whether it is a Windows path.
/// A Windows drive letter is upper-cased, so `c:\` and `C:\` are the same root.
fn split_root(path: &str) -> Option<(String, &str, bool)> {
    if let Some(rest) = path.strip_prefix("\\\\") {
        Some(("\\\\".into(), rest, true))
    } else if looks_like_windows_absolute_path(path) {
        Some((path[..2].to_ascii_uppercase(), &path[3..], true))
    } else if let Some(rest) = path.strip_prefix('/') {
        Some(("/".into(), rest, false))
    } else {
        None
    }
}

fn normalize_lexical_path(
    path: &str,
    windows: bool,
    mut normalized: Vec<String>,
) -> Option<Vec<String>> {
    let separators: &[char] = if windows { &['/', '\\'] } else { &['/'] };
    for segment in path.split(separators) {
        match segment {
            "" | "." => {}
            ".." => {
                normalized.pop()?;
            }
            segment => normalized.push(segment.to_owned()),
        }
    }
    Some(normalized)
}

fn looks_like_windows_absolute_path(path: &str) -> bool {
    let bytes = path.as_bytes();
    bytes.len() >= 3
        && bytes[0].is_ascii_alphabetic()
        && bytes[1] == b':'
        && matches!(bytes[2], b'\\' | b'/')
}

fn is_unsafe_label_control(character: char) -> bool {
    character.is_control()
        || matches!(
            character,
            '\u{061c}'
                | '\u{200e}'
                | '\u{200f}'
                | '\u{202a}'..='\u{202e}'
                | '\u{2066}'..='\u{2069}'
        )
}

pub(crate) fn has_visible_label_text(value: &str) -> bool {
    value
        .chars()
        .any(|character| !character.is_whitespace() && !is_unsafe_label_control(character))
}

pub(crate) fn bounded_label(value: &str) -> String {
    let mut bounded = String::with_capacity(MAX_LABEL_CHARS);
    let mut character_count = 0;
    let mut pending_space = false;
    let mut truncated = false;
    for character in value.chars() {
        if character.is_whitespace() {
            pending_space = !bounded.is_empty();
            continue;
        }
        if is_unsafe_label_control(character) {
            continue;
        }
        if pending_space {
            if character_count == MAX_LABEL_CHARS {
                truncated = true;
                break;
            }
            bounded.push(' ');
            character_count += 1;
            pending_space = false;
        }
        if character_count == MAX_LABEL_CHARS {
            truncated = true;
            break;
        }
        bounded.push(character);
        character_count += 1;
    }
    if truncated {
        bounded.pop();
        bounded.push('…');
    }
    bounded
}

/// Only ordinary user messages are typed prompts. Extension messages, commands and
/// branch summaries have their own entry types, even if they contain user-role text.
pub(crate) fn typed_user_message(value: &Value) -> Option<MessageContent> {
    if value.get("type").and_then(Value::as_str) != Some("message") {
        return None;
    }
    let message = value.get("message")?;
    if message.get("role").and_then(Value::as_str) != Some("user") {
        return None;
    }
    let content = message_content(Some(message));
    let text = content
        .parts
        .iter()
        .filter_map(|part| match part {
            ContentPart::Text(text) => Some(text.as_str()),
            _ => None,
        })
        .collect::<Vec<_>>()
        .join(" ");
    // Recover the typed skill invocation without including its expanded instructions.
    let mut remaining = text.trim();
    let mut invocations = Vec::new();
    while remaining.starts_with("<skill ") {
        let (header, _) = remaining.split_once('>')?;
        let attribute = header
            .split_whitespace()
            .find_map(|part| part.strip_prefix("name="))?;
        let name = attribute
            .strip_prefix('"')
            .and_then(|name| name.strip_suffix('"'))
            .or_else(|| {
                attribute
                    .strip_prefix('\'')
                    .and_then(|name| name.strip_suffix('\''))
            })?
            .trim();
        if name.is_empty() {
            return None;
        }
        invocations.push(format!("/skill:{name}"));
        remaining = remaining.split_once("</skill>")?.1.trim();
    }
    if !invocations.is_empty() {
        if !remaining.is_empty() {
            invocations.push(remaining.to_owned());
        }
        return Some(MessageContent::text(invocations.join(" ")));
    }
    Some(content)
}

fn message_content(message: Option<&Value>) -> MessageContent {
    let Some(message) = message else {
        return MessageContent::empty();
    };
    let Some(content) = message.get("content") else {
        return MessageContent::empty();
    };
    if let Some(text) = content.as_str() {
        return MessageContent::text(text);
    }
    let Some(blocks) = content.as_array() else {
        return MessageContent {
            parts: vec![ContentPart::Unsupported],
        };
    };
    MessageContent {
        parts: blocks.iter().map(content_part).collect(),
    }
}

fn content_part(value: &Value) -> ContentPart {
    match value.get("type").and_then(Value::as_str) {
        Some("text") | Some("thinking") => value
            .get("text")
            .or_else(|| value.get("thinking"))
            .and_then(Value::as_str)
            .map_or(ContentPart::Unsupported, |text| {
                ContentPart::Text(text.to_owned())
            }),
        Some("image") => ContentPart::Image(image_descriptor(value)),
        _ => value.as_str().map_or(ContentPart::Unsupported, |text| {
            ContentPart::Text(text.to_owned())
        }),
    }
}

fn assistant_blocks(message: &Value) -> Vec<AssistantContentBlock> {
    if let Some(text) = message.get("content").and_then(Value::as_str) {
        return vec![AssistantContentBlock::Text(text.to_owned())];
    }
    let Some(content) = message.get("content").and_then(Value::as_array) else {
        return vec![AssistantContentBlock::Unsupported];
    };
    content
        .iter()
        .map(|block| match block.get("type").and_then(Value::as_str) {
            Some("text") => block
                .get("text")
                .and_then(Value::as_str)
                .map_or(AssistantContentBlock::Unsupported, |text| {
                    AssistantContentBlock::Text(text.to_owned())
                }),
            Some("thinking") => block
                .get("thinking")
                .or_else(|| block.get("text"))
                .and_then(Value::as_str)
                .map_or(AssistantContentBlock::Unsupported, |text| {
                    AssistantContentBlock::Thinking {
                        text: text.to_owned(),
                        provider_signature: block
                            .get("signature")
                            .and_then(Value::as_str)
                            .map(str::to_owned),
                    }
                }),
            Some("toolCall") => {
                let (Some(id), Some(name), Some(arguments)) = (
                    block.get("id").and_then(Value::as_str),
                    block.get("name").and_then(Value::as_str),
                    block.get("arguments"),
                ) else {
                    return AssistantContentBlock::Unsupported;
                };
                AssistantContentBlock::ToolCall {
                    id: id.into(),
                    name: name.into(),
                    arguments: canonical_json(arguments),
                }
            }
            Some("image") => AssistantContentBlock::Image(image_descriptor(block)),
            _ => AssistantContentBlock::Unsupported,
        })
        .collect()
}

fn assistant_response_is_contextual(stop_reason: Option<&str>) -> bool {
    !matches!(stop_reason, Some("error" | "aborted"))
}

fn assistant_tool_calls(message: &Value, failed: &HashSet<String>) -> Vec<NormalizedToolCall> {
    message
        .get("content")
        .and_then(Value::as_array)
        .map(|blocks| {
            blocks
                .iter()
                .filter(|block| block.get("type").and_then(Value::as_str) == Some("toolCall"))
                .map(|block| {
                    let id = block
                        .get("id")
                        .and_then(Value::as_str)
                        .unwrap_or("")
                        .to_owned();
                    let name = block
                        .get("name")
                        .and_then(Value::as_str)
                        .unwrap_or("unknown");
                    NormalizedToolCall {
                        failed: failed.contains(&id),
                        action: block
                            .get("arguments")
                            .and_then(|input| tool_action(name, input)),
                        id,
                        name: name.to_owned(),
                    }
                })
                .collect()
        })
        .unwrap_or_default()
}

fn image_descriptor(value: &Value) -> ImageDescriptor {
    ImageDescriptor::from_encoded(
        value
            .get("mimeType")
            .or_else(|| value.get("media_type"))
            .and_then(Value::as_str),
        value.get("data").and_then(Value::as_str),
    )
}

fn parse_safe_u64(value: Option<&Value>, field: &'static str) -> Result<Option<u64>, SourceError> {
    let Some(value) = value else {
        return Ok(None);
    };
    if let Some(number) = value.as_u64() {
        if number > crate::domain::MAX_SAFE_JSON_INTEGER {
            return Err(SourceError::UnsafeInteger { field });
        }
        return Ok(Some(number));
    }
    if value.as_f64().is_some_and(|number| {
        number.is_finite() && number > crate::domain::MAX_SAFE_JSON_INTEGER as f64
    }) {
        return Err(SourceError::UnsafeInteger { field });
    }
    Ok(None)
}

pub(crate) fn parse_assistant_usage(message: &Value) -> Result<ReportedUsage, SourceError> {
    let usage = parse_usage(message.get("usage"))?;
    // Pi initializes every core counter and cost component to zero before
    // streaming. A failed/aborted all-zero record is not evidence that the
    // provider measured zero consumption, even if partial content was saved.
    let unsuccessful = matches!(
        message.get("stopReason").and_then(Value::as_str),
        Some("error" | "aborted")
    );
    let default_counters = [
        usage.input,
        usage.output,
        usage.cache_read,
        usage.cache_write,
        usage.total_tokens,
    ]
    .iter()
    .all(|value| *value == Some(0));
    let default_breakdowns = [usage.cache_write_1h, usage.reasoning]
        .iter()
        .all(|value| value.is_none_or(|value| value == 0));
    let default_cost = [
        usage.cost.input,
        usage.cost.output,
        usage.cost.cache_read,
        usage.cost.cache_write,
        usage.cost.total,
    ]
    .iter()
    .all(|value| value.is_none_or(|value| value == 0.0));
    if unsuccessful && default_counters && default_breakdowns && default_cost {
        Ok(ReportedUsage {
            placeholder: Some(PlaceholderUsage {
                cache_write_1h: usage.cache_write_1h,
                reasoning: usage.reasoning,
                cost: usage.cost,
            }),
            output_reasoning_relationship: usage.output_reasoning_relationship,
            ..ReportedUsage::default()
        })
    } else {
        Ok(usage)
    }
}

fn parse_usage(value: Option<&Value>) -> Result<ReportedUsage, SourceError> {
    let Some(usage) = value else {
        return Ok(ReportedUsage::default());
    };
    let cost = usage.get("cost");
    let output = parse_safe_u64(usage.get("output"), "usage.output")?;
    Ok(ReportedUsage {
        placeholder: None,
        input: parse_safe_u64(usage.get("input"), "usage.input")?,
        input_total: None,
        output,
        recorded_output: output,
        // Pi's normalized usage output already includes reasoning; keep the
        // stored counter and never add an optional reasoning breakdown again.
        output_reasoning_relationship: OutputReasoningRelationship::IncludesReasoning,
        cache_read: parse_safe_u64(usage.get("cacheRead"), "usage.cacheRead")?,
        cache_write: parse_safe_u64(usage.get("cacheWrite"), "usage.cacheWrite")?,
        cache_write_1h: parse_safe_u64(usage.get("cacheWrite1h"), "usage.cacheWrite1h")?,
        reasoning: parse_safe_u64(usage.get("reasoning"), "usage.reasoning")?,
        total_tokens: parse_safe_u64(usage.get("totalTokens"), "usage.totalTokens")?,
        cost: ReportedCost {
            input: cost
                .and_then(|value| value.get("input"))
                .and_then(Value::as_f64),
            output: cost
                .and_then(|value| value.get("output"))
                .and_then(Value::as_f64),
            cache_read: cost
                .and_then(|value| value.get("cacheRead"))
                .and_then(Value::as_f64),
            cache_write: cost
                .and_then(|value| value.get("cacheWrite"))
                .and_then(Value::as_f64),
            total: cost
                .and_then(|value| value.get("total"))
                .and_then(Value::as_f64),
        },
    })
}

fn canonical_json(value: &Value) -> String {
    // serde_json::Map uses its deterministic sorted-key representation unless
    // the crate's `preserve_order` feature is enabled. This crate does not
    // enable that feature, so Serde provides the escaping and ordering here
    // without a second handwritten JSON serializer.
    serde_json::to_string(value).expect("serde_json::Value is serializable")
}

use std::collections::BTreeMap;

#[cfg(test)]
mod tests;

#[cfg(test)]
#[test]
fn user_message_tag_lines() {
    for (text, expected) in [
        ("[tag]\n\nhello", "[tag] hello"),
        ("[tag]", "[tag]"),
        ("[tag] hello\nmore", "[tag] hello"),
        ("\n  [tag]\nhello", "[tag] hello"),
    ] {
        assert_eq!(user_message_line(text).as_deref(), Some(expected));
    }
    let long = format!("[{}]", "x".repeat(81));
    assert_eq!(user_message_line(&format!("{long}\nhello")), Some(long));
}

pub(crate) fn bb_harness_metadata(payload: &TokenizationPayload) -> BTreeMap<String, String> {
    let TokenizationPayload::UserMessage(content) = payload else {
        return BTreeMap::new();
    };
    let first = content.parts.iter().find_map(|part| match part {
        ContentPart::Text(text) => text.lines().map(str::trim).find(|line| !line.is_empty()),
        _ => None,
    });
    let starter = match first {
        Some("[bb system]") => "bbSystem",
        Some(line) if line.starts_with("[bb message from thread:") && line.ends_with(']') => {
            "agentMessage"
        }
        _ => return BTreeMap::new(),
    };
    BTreeMap::from([
        ("sentBy".into(), "harness".into()),
        ("turnStarter".into(), starter.into()),
    ])
}
