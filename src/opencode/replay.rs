//! Logical conversation replay, not exact provider wire reconstruction.
//! Limitations are returned alongside the normalized session; callers must expose
//! them rather than discarding them when this source is integrated into the UI.

use super::{
    storage::{Generation, MessageRecord, SessionMetadata, SessionSnapshot},
    usage::{self, OutputAccounting},
};
use crate::domain::*;
use serde_json::Value;
use std::{
    collections::{BTreeMap, BTreeSet, HashMap},
    sync::Arc,
};
use thiserror::Error;

mod modern;

#[derive(Debug)]
pub(crate) struct ReplayResult {
    pub session: NormalizedSession,
    pub limitations: BTreeSet<Limitation>,
}

#[derive(Debug, Error)]
pub(crate) enum ReplayError {
    #[error("opencode conversation contains invalid records")]
    InvalidRecords,
    #[error("opencode conversation uses unsupported replay semantics")]
    UnsupportedHistory,
    #[error("opencode usage is invalid")]
    Usage(#[from] usage::InvalidUsage),
}

struct ActiveItem {
    original: usize,
    pruned: Option<(i64, usize)>,
}

pub(super) struct State {
    track_context: bool,
    session: NormalizedSession,
    active: Vec<ActiveItem>,
    limitations: BTreeSet<Limitation>,
    pending_compaction: Option<String>,
}

fn text<'a>(value: &'a Value, key: &str) -> Result<&'a str, ReplayError> {
    value
        .get(key)
        .and_then(Value::as_str)
        .ok_or(ReplayError::InvalidRecords)
}

fn tool_action(name: &str, input: &Value) -> Option<ToolAction> {
    match name {
        "bash" => Some(ToolAction::Shell {
            command: input.get("command")?.as_str()?.to_owned(),
        }),
        // Read calls use `filePath` in legacy fixtures and `path` in modern fixtures.
        "read" => Some(ToolAction::ReadFile {
            path: input
                .get("filePath")
                .and_then(Value::as_str)
                .or_else(|| input.get("path").and_then(Value::as_str))?
                .to_owned(),
        }),
        "write" | "edit" => Some(ToolAction::EditFile {
            path: input.get("filePath")?.as_str()?.to_owned(),
        }),
        _ => None,
    }
}

#[cfg(test)]
mod tool_action_tests {
    use super::*;

    #[test]
    fn recognises_opencode_tool_actions() {
        use serde_json::json;

        assert_eq!(
            tool_action("bash", &json!({"command": " pwd\n"})),
            Some(ToolAction::Shell {
                command: " pwd\n".into()
            })
        );
        for key in ["filePath", "path"] {
            assert_eq!(
                tool_action("read", &json!({(key): "/tmp/file"})),
                Some(ToolAction::ReadFile {
                    path: "/tmp/file".into()
                })
            );
        }
        let input = json!({"filePath": "/tmp/file"});
        for name in ["write", "edit"] {
            assert_eq!(
                tool_action(name, &input),
                Some(ToolAction::EditFile {
                    path: "/tmp/file".into()
                })
            );
        }
        assert_eq!(tool_action("custom_read", &input), None);
    }
}

fn nonempty<'a>(value: &'a Value, key: &str) -> Result<&'a str, ReplayError> {
    let value = text(value, key)?;
    if value.is_empty() {
        return Err(ReplayError::InvalidRecords);
    }
    Ok(value)
}

/// An explicit policy (used by reference tests) wins; otherwise each record's
/// stored total decides, and a record without that evidence stays Unknown.
pub(super) fn record_accounting(
    policy: OutputAccounting,
    tokens: Option<&Value>,
    evidence: Option<&Value>,
) -> OutputAccounting {
    match policy {
        OutputAccounting::Unknown => usage::evident_accounting(tokens, evidence),
        explicit => explicit,
    }
}

fn instant(value: Option<&Value>) -> Option<i64> {
    value
        .and_then(Value::as_i64)
        .filter(|value| value.unsigned_abs() <= MAX_SAFE_JSON_INTEGER)
}

fn item_id(message: &str, part: Option<&str>, role: &str) -> String {
    let mut hash = blake3::Hasher::new_derive_key("Highwater OpenCode context item v1");
    for value in [message, part.unwrap_or_default(), role] {
        hash.update(&(value.len() as u64).to_le_bytes());
        hash.update(value.as_bytes());
    }
    format!("oc-{}", hash.finalize().to_hex())
}

impl State {
    fn item(
        &mut self,
        message: &MessageRecord,
        part: Option<&str>,
        role: &str,
        label: &str,
        payload: TokenizationPayload,
        tool: Option<&str>,
    ) -> usize {
        let position = self.session.context_items.len();
        let kind = match &payload {
            TokenizationPayload::UserMessage(_) => ContextItemKind::UserMessage,
            TokenizationPayload::AssistantMessage { .. } => ContextItemKind::AssistantMessage,
            TokenizationPayload::ToolResult { .. } => ContextItemKind::ToolResult,
            TokenizationPayload::CompactionSummary(_) => ContextItemKind::CompactionSummary,
            TokenizationPayload::SystemPrompt { .. } => ContextItemKind::System,
            TokenizationPayload::ToolDefinition { .. } => ContextItemKind::ToolDefinition,
            TokenizationPayload::CustomMessage(_) => ContextItemKind::CustomMessage,
            TokenizationPayload::BranchSummary(_) => ContextItemKind::BranchSummary,
            TokenizationPayload::ReportedThinking { .. } => ContextItemKind::Thinking,
            TokenizationPayload::UnrecordedContext { .. } => ContextItemKind::UnrecordedContext,
            TokenizationPayload::CommandExecution { .. } | TokenizationPayload::Unavailable => {
                ContextItemKind::Other
            }
        };
        let mut metadata = BTreeMap::from([("sourceMessageId".into(), message.id.clone())]);
        if let Some(seq) = message.sequence {
            metadata.insert("sourceSequence".into(), seq.to_string());
        }
        if let Some(kind) = &message.native_kind {
            metadata.insert("sourceRecordType".into(), kind.clone());
        }
        self.session.context_items.push(NormalizedContextItem {
            id: item_id(&message.id, part, role).into(),
            kind,
            label: label.chars().take(160).collect(),
            source_record_id: Some(part.unwrap_or(&message.id).to_owned()),
            source_tool_call_id: tool.map(str::to_owned),
            metadata,
            // No fake byte weighting: the snapshot retains a separate byte metric.
            serialized_size_bytes: 0,
            payload,
            presence: Vec::new(),
        });
        position
    }

    fn admit(&mut self, index: usize) {
        self.active.push(ActiveItem {
            original: index,
            pruned: None,
        });
    }

    fn members(&mut self, at: Option<i64>, call_index: usize, input_end: usize) -> Vec<Arc<str>> {
        let mut result = Vec::with_capacity(input_end);
        for item in &self.active[..input_end] {
            let position = match item.pruned {
                Some((pruned_at, revision)) => match at {
                    Some(at) if at > pruned_at => revision,
                    Some(at) if at < pruned_at => item.original,
                    _ => {
                        self.limitations
                            .insert(Limitation::AmbiguousPruningBoundary);
                        revision
                    }
                },
                None => item.original,
            };
            let item = &mut self.session.context_items[position];
            item.extend_presence(call_index);
            result.push(item.id.clone());
        }
        result
    }
}

impl State {
    pub(super) fn new(
        metadata: SessionMetadata,
        generation: Generation,
        mixed_layout: bool,
        track_context: bool,
    ) -> Result<Self, ReplayError> {
        if metadata.revert.is_some() {
            return Err(ReplayError::UnsupportedHistory);
        }
        let mut state = State {
            track_context,
            session: NormalizedSession {
                prompt_records: Vec::new(),
                turns: Vec::new(),
                id: metadata.id,
                source: SourceDescriptor {
                    kind: Harness::OpenCode,
                    version: match generation {
                        Generation::Legacy => "sqlite-message-part-v1",
                        Generation::Modern => "sqlite-session-message-v2",
                    }
                    .into(),
                    cost_basis: CostBasis::SourceModelRates,
                },
                title: Some(metadata.title),
                working_directory: Some(metadata.directory),
                context_items: Vec::new(),
                model_calls: Vec::new(),
                compactions: Vec::new(),
                lineage: Vec::new(),
            },
            active: Vec::new(),
            limitations: BTreeSet::from([
                Limitation::MissingHistoricalSystemPrompt,
                Limitation::MissingHistoricalToolDefinitions,
                Limitation::UnrecordedRequestTransforms,
            ]),
            pending_compaction: None,
        };
        if mixed_layout {
            state
                .limitations
                .insert(Limitation::StorageGenerationSelection);
        }
        Ok(state)
    }

    pub(super) fn modern_message(
        &mut self,
        message: &MessageRecord,
        accounting: OutputAccounting,
    ) -> Result<(), ReplayError> {
        modern::replay(self, message, accounting)
    }

    pub(super) fn legacy_messages(
        &mut self,
        messages: &[MessageRecord],
        accounting: OutputAccounting,
    ) -> Result<(), ReplayError> {
        let mut users = HashMap::new();
        for message in messages {
            match text(&message.data, "role")? {
                "user" => {
                    if users.insert(message.id.as_str(), message).is_some() {
                        return Err(ReplayError::InvalidRecords);
                    }
                    user(self, message)?;
                }
                "assistant" => assistant(self, message, &users, accounting)?,
                _ => return Err(ReplayError::UnsupportedHistory),
            }
        }
        Ok(())
    }

    pub(super) fn into_calls(self) -> Vec<NormalizedModelCall> {
        self.session.model_calls
    }
}

/// Conservative default: output semantics remain unknown unless the caller has
/// audited the actual writer history. Creation version is deliberately not used.
pub(crate) fn reconstruct(
    snapshot: SessionSnapshot,
    accounting: OutputAccounting,
) -> Result<ReplayResult, ReplayError> {
    let mut state = State::new(
        snapshot.metadata,
        snapshot.generation,
        snapshot.mixed_layout,
        true,
    )?;
    if snapshot.generation == Generation::Modern {
        state
            .limitations
            .insert(Limitation::ProjectedRequestBoundaries);
        for message in &snapshot.messages {
            state.modern_message(message, accounting)?;
        }
    } else {
        state.legacy_messages(&snapshot.messages, accounting)?;
    }
    // Qualify only when some call's output/reasoning overlap stayed unverified.
    if state.session.model_calls.iter().any(|call| {
        call.reported_usage
            .reasoning
            .is_some_and(|reasoning| reasoning > 0)
            && call.reported_usage.output_reasoning_relationship
                == OutputReasoningRelationship::Unknown
    }) {
        state
            .limitations
            .insert(Limitation::UnknownOutputAccounting);
    }
    if snapshot.generation == Generation::Legacy {
        state.session.turns = legacy_turns(&snapshot.messages, &state.session);
    } else {
        state.session.turns = modern::turns(&snapshot.messages, &state.session);
    }
    // The current normalized contract describes input-context items, not all
    // output transcript records. Like Pi, discard output/revisions never reused
    // by a call, except explicitly structural compaction summaries (terminal
    // or superseded before any observed request reused them).
    let summaries = state
        .session
        .compactions
        .iter()
        .map(|event| event.summary_item_id.as_str())
        .collect::<BTreeSet<_>>();
    state
        .session
        .context_items
        .retain(|item| !item.presence.is_empty() || summaries.contains(item.id.as_ref()));
    // Terminal overflow can retain a marker which never entered any request.
    // Keep it in source storage, not as a fabricated zero-presence context item.
    let exposed_ids = state
        .session
        .context_items
        .iter()
        .map(|item| item.id.as_ref())
        .collect::<BTreeSet<_>>();
    for event in &mut state.session.compactions {
        event
            .retained_item_ids
            .retain(|id| exposed_ids.contains(id.as_str()));
    }
    // Match source-neutral frontend ordering, including adjacent checkpoints
    // that share a recorded-call boundary but have distinct native sequences.
    state.session.compactions.sort_by(|left, right| {
        left.before_model_call
            .cmp(&right.before_model_call)
            .then_with(|| left.id.cmp(&right.id))
    });
    state.session.lineage.sort_by(|left, right| {
        left.to
            .cmp(&right.to)
            .then_with(|| left.from.cmp(&right.from))
            .then_with(|| left.kind.cmp(&right.kind))
    });
    Ok(ReplayResult {
        session: state.session,
        limitations: state.limitations,
    })
}

#[derive(Default)]
struct TurnRange {
    first_call: usize,
    last_call: usize,
    last_owned_call: usize,
    disjoint: bool,
    status: Option<TurnStatus>,
    end_at: Option<i64>,
    latest_at: Option<i64>,
}

impl TurnRange {
    fn observe_legacy(&mut self, call: usize, message: &MessageRecord, summary: bool) {
        self.observe(
            call,
            message,
            summary,
            legacy_turn_status(message),
            legacy_activity_at(message),
        );
    }

    fn observe(
        &mut self,
        call: usize,
        message: &MessageRecord,
        summary: bool,
        status: Option<TurnStatus>,
        activity_at: Option<i64>,
    ) {
        if self.last_owned_call != 0 && self.last_owned_call + 1 != call {
            self.disjoint = true;
        }
        self.last_owned_call = call;
        self.latest_at = self.latest_at.max(activity_at);
        if self.first_call == 0 {
            self.first_call = call;
        }
        if summary {
            // A summary can bridge calls in the same request but is not its final reply.
            self.status = None;
        } else {
            self.last_call = call;
            self.status = status;
            self.end_at = message_time(message, "completed")
                .filter(|end| message_time(message, "created").is_none_or(|start| *end >= start));
        }
    }

    fn finish(
        self,
        prompt: &MessageRecord,
        preview: Option<String>,
        item: Option<&NormalizedContextItem>,
        allow_unfinished: bool,
    ) -> Option<RecordedTurn> {
        if self.last_call == 0 || self.disjoint {
            return None;
        }
        let (status, end_at) = match self.status {
            Some(status) => (status, self.end_at),
            None if allow_unfinished => (TurnStatus::Unfinished, self.latest_at),
            None => return None,
        };
        Some(RecordedTurn {
            prompt_is_typed: false,
            starter: None,
            first_call: self.first_call,
            last_call: self.last_call,
            prompt: preview,
            prompt_item_id: item
                .filter(|item| !item.presence.is_empty())
                .map(|item| item.id.to_string()),
            duration_ms: end_at
                .zip(message_time(prompt, "created"))
                .and_then(|(end, start)| end.checked_sub(start))
                .and_then(|elapsed| u64::try_from(elapsed).ok())
                .and_then(turn_duration_ms),
            duration_estimated: true,
            status: Some(status),
            combined_calls: false,
        })
    }
}

fn message_time(message: &MessageRecord, key: &str) -> Option<i64> {
    instant(message.data.get("time").and_then(|time| time.get(key)))
}

fn legacy_activity_at(message: &MessageRecord) -> Option<i64> {
    [
        message_time(message, "created"),
        message_time(message, "completed"),
    ]
    .into_iter()
    .flatten()
    .chain(
        message
            .parts
            .iter()
            .filter(|part| part.data["type"] == "tool")
            .flat_map(|part| {
                let time = &part.data["state"]["time"];
                [instant(time.get("start")), instant(time.get("end"))]
                    .into_iter()
                    .flatten()
            }),
    )
    .max()
}

fn legacy_turn_status(message: &MessageRecord) -> Option<TurnStatus> {
    let finish = message.data["finish"].as_str();
    match message.data["error"].get("name").and_then(Value::as_str) {
        Some("MessageAbortedError") => Some(TurnStatus::Interrupted),
        Some(name) if !name.is_empty() => Some(TurnStatus::Failed),
        _ if finish == Some("error") => Some(TurnStatus::Failed),
        _ if finish == Some("stop")
            && message.data["error"].is_null()
            && !message.parts.iter().any(|part| part.data["type"] == "tool") =>
        {
            Some(TurnStatus::Completed)
        }
        _ => None,
    }
}

fn legacy_turns(messages: &[MessageRecord], session: &NormalizedSession) -> Vec<RecordedTurn> {
    let user_items: HashMap<_, _> = session
        .context_items
        .iter()
        .filter(|item| {
            item.kind == ContextItemKind::UserMessage && !item.metadata.contains_key("sentBy")
        })
        .map(|item| (item.metadata["sourceMessageId"].as_str(), item))
        .collect();
    let mut owners = HashMap::new();
    let mut ranges = BTreeMap::<usize, TurnRange>::new();
    let mut latest_prompt = None;
    let mut latest_user = None;
    let mut continuation = None;
    let mut call = 0;
    for (index, message) in messages.iter().enumerate() {
        let resumed = continuation.take();
        if message.data["role"] == "user" {
            if compaction_marker(message).is_some() {
                continue;
            }
            let owner = if let Some(owner) = resumed.filter(|_| {
                matches!(message.parts.as_slice(), [part]
                    if part.data["type"] == "text" && part.data["synthetic"] == true)
            }) {
                if let Some(range) = ranges.get_mut(&owner) {
                    range.latest_at = range.latest_at.max(message_time(message, "created"));
                }
                Some(owner)
            } else if user_items.contains_key(message.id.as_str()) {
                latest_prompt = Some(index);
                Some(index)
            } else {
                None
            };
            if let Some(owner) = owner {
                owners.insert(message.id.as_str(), owner);
            }
            latest_user = Some(message.id.as_str());
            continue;
        }
        call += 1;
        let parent = message.data["parentID"].as_str().unwrap_or_default();
        let summary = message.data["summary"] == true;
        if summary {
            // The writer inserts an automatic marker and its summary before any
            // generated continuation. Do not cross intervening records to join them.
            let automatic = index
                .checked_sub(1)
                .and_then(|i| messages.get(i))
                .filter(|marker| marker.id == parent)
                .and_then(compaction_marker)
                .is_some_and(|marker| marker["auto"] == true);
            if !automatic {
                continue;
            }
            let Some(&owner) = latest_user.and_then(|user| owners.get(user)) else {
                continue;
            };
            ranges
                .entry(owner)
                .or_default()
                .observe_legacy(call, message, true);
            if legacy_turn_status(message) == Some(TurnStatus::Completed) {
                continuation = Some(owner);
            }
        } else if let Some(&owner) = owners.get(parent) {
            ranges
                .entry(owner)
                .or_default()
                .observe_legacy(call, message, false);
        }
    }
    let mut turns: Vec<_> = ranges
        .into_iter()
        .filter_map(|(owner, range)| {
            let allow_unfinished = Some(owner) == latest_prompt && range.last_owned_call == call;
            let prompt = &messages[owner];
            let preview = prompt
                .parts
                .iter()
                .filter(|part| {
                    part.data["type"] == "text"
                        && part.data["synthetic"] != true
                        && part.data["ignored"] != true
                })
                .filter_map(|part| part.data["text"].as_str())
                .find_map(crate::pi::reconstruct::user_message_line);
            range.finish(
                prompt,
                preview,
                user_items.get(prompt.id.as_str()).copied(),
                allow_unfinished,
            )
        })
        .collect();
    turns.sort_unstable_by_key(|turn| turn.first_call);
    turns
}

fn compaction_marker(message: &MessageRecord) -> Option<&Value> {
    (message.data["role"] == "user").then_some(())?;
    message
        .parts
        .iter()
        .find(|part| part.data["type"] == "compaction")
        .map(|part| &part.data)
}

// Legacy parts arrive in part ID order, not grouped by message. Keep the
// fields replay needs for validation until each part can be joined to its message.
pub(super) fn discard_legacy_part_payload(data: &mut Value) {
    let part = data.as_object_mut().expect("storage validates objects");
    part.retain(|key, value| match key.as_str() {
        "text" => {
            *value = if value.is_string() {
                Value::String(String::new())
            } else {
                Value::Null
            };
            true
        }
        "state" => {
            if let Some(state) = value.as_object_mut() {
                state.retain(|key, value| match key.as_str() {
                    "input" => {
                        *value = Value::Null;
                        true
                    }
                    "output" | "error" => {
                        *value = if value.is_string() {
                            Value::String(String::new())
                        } else {
                            Value::Null
                        };
                        true
                    }
                    "status" | "time" => true,
                    _ => false,
                });
            } else {
                *value = Value::Null;
            }
            true
        }
        "type" | "callID" | "tool" | "ignored" | "mime" | "tail_start_id" | "tokens" | "cost" => {
            true
        }
        _ => false,
    });
}

fn user(state: &mut State, message: &MessageRecord) -> Result<(), ReplayError> {
    let mut parts = Vec::new();
    let mut user_written = false;
    let mut starter = "injectedContext";
    for part in &message.parts {
        match text(&part.data, "type")? {
            "text" => {
                if part.data.get("ignored").and_then(Value::as_bool) != Some(true) {
                    user_written |=
                        part.data.get("synthetic").and_then(Value::as_bool) != Some(true);
                    let value = text(&part.data, "text")?;
                    if state.track_context {
                        parts.push(ContentPart::Text(value.to_owned()));
                    }
                }
            }
            "file" => {
                user_written = true;
                match text(&part.data, "mime")? {
                    "text/plain" | "application/x-directory" => {}
                    _ if !state.track_context => {}
                    mime => match embedded_image(mime, &part.data) {
                        Some(image) => parts.push(image),
                        None => {
                            // Do not resolve live files/URLs as historical attachments.
                            parts.push(ContentPart::Unsupported);
                            state.limitations.insert(Limitation::UnsupportedContent);
                        }
                    },
                }
            }
            "compaction" => {
                starter = "compaction";
                if part.data.get("tail_start_id").is_some() {
                    return Err(ReplayError::UnsupportedHistory);
                }
                parts.push(ContentPart::Text("What did we do so far?".into()));
            }
            "subtask" => {
                user_written = true;
                parts.push(ContentPart::Text(
                    "The following tool was executed by the user".into(),
                ));
            }
            // Known structural parts are omitted by the legacy serializer.
            "agent" | "snapshot" | "patch" | "retry" | "step-start" | "step-finish" => {}
            _ => {
                state.limitations.insert(Limitation::UnsupportedContent);
                parts.push(ContentPart::Unsupported);
            }
        }
    }
    if state.track_context && !parts.is_empty() {
        let index = state.item(
            message,
            None,
            "user",
            "User message",
            TokenizationPayload::UserMessage(MessageContent { parts }),
            None,
        );
        if !user_written {
            let metadata = &mut state.session.context_items[index].metadata;
            metadata.insert("sentBy".into(), "harness".into());
            metadata.insert("turnStarter".into(), starter.into());
        }
        state.admit(index);
    }
    Ok(())
}

fn assistant(
    state: &mut State,
    message: &MessageRecord,
    users: &HashMap<&str, &MessageRecord>,
    accounting: OutputAccounting,
) -> Result<(), ReplayError> {
    let parent = nonempty(&message.data, "parentID")?;
    let parent_message = users.get(parent).ok_or(ReplayError::InvalidRecords)?;
    let provider = nonempty(&message.data, "providerID")?;
    let model = nonempty(&message.data, "modelID")?;
    let finishes = message
        .parts
        .iter()
        .filter(|part| part.data.get("type").and_then(Value::as_str) == Some("step-finish"))
        .collect::<Vec<_>>();
    let starts = message
        .parts
        .iter()
        .filter(|part| part.data.get("type").and_then(Value::as_str) == Some("step-start"))
        .count();
    if finishes.len() > 1 || starts > 1 {
        return Err(ReplayError::UnsupportedHistory);
    }
    // v1.4.0 shellImpl and handleSubtask synthesize tool-bearing assistants
    // without model steps; mode is the agent name, not a "shell" discriminator.
    // Without either boundary, these cannot be distinguished safely from an
    // incomplete model attempt. Reject the ambiguous history, not invent a call.
    if starts == 0
        && finishes.is_empty()
        && message
            .parts
            .iter()
            .any(|part| part.data.get("type").and_then(Value::as_str) == Some("tool"))
    {
        return Err(ReplayError::UnsupportedHistory);
    }
    let usage_source = finishes
        .first()
        .map(|part| &part.data)
        .unwrap_or(&message.data);
    let measured = !finishes.is_empty();
    let accounting = record_accounting(
        accounting,
        usage_source.get("tokens"),
        usage_source.get("tokens"),
    );
    let reported_usage = usage::normalize(
        usage_source.get("tokens"),
        usage_source.get("cost"),
        measured,
        accounting,
    )?;
    // Validate the mirrored assistant usage too, but never sum the two copies.
    usage::normalize(
        message.data.get("tokens"),
        message.data.get("cost"),
        false,
        accounting,
    )?;
    let time = message.data.get("time");
    let started_at_ms = instant(time.and_then(|time| time.get("created")));
    let recorded_at_ms = instant(time.and_then(|time| time.get("completed")));
    let summary = message.data.get("summary").and_then(Value::as_bool) == Some(true);
    let has_marker = parent_message
        .parts
        .iter()
        .any(|part| part.data.get("type").and_then(Value::as_str) == Some("compaction"));
    if summary && !has_marker {
        // The audited filter only truncates at a matching compaction user part.
        // A bare summary flag is insufficient evidence of a history reset.
        state
            .limitations
            .insert(Limitation::UnpairedCompactionSummary);
    }
    // The compaction request's `auto` flag says whether OpenCode started it.
    let trigger = parent_message
        .parts
        .iter()
        .find(|part| part.data.get("type").and_then(Value::as_str) == Some("compaction"))
        .and_then(|part| part.data.get("auto").and_then(Value::as_bool))
        .map(|auto| {
            if auto {
                CompactionTrigger::Automatic
            } else {
                CompactionTrigger::Manual
            }
        });
    let overflow = summary
        && parent_message
            .parts
            .iter()
            .any(|part| part.data.get("overflow").and_then(Value::as_bool) == Some(true));
    let mut input_end = state.active.len();
    if overflow {
        // Audited v1.4.0 compaction: remove the most recent ordinary user turn
        // from summary input if an earlier ordinary user remains. Subsequent
        // recorded replay/continuation messages are admitted independently.
        let ordinary_users = state
            .active
            .iter()
            .enumerate()
            .filter(|(_, item)| {
                let item = &state.session.context_items[item.original];
                item.kind == ContextItemKind::UserMessage
                    && item
                        .metadata
                        .get("sourceMessageId")
                        .and_then(|id| users.get(id.as_str()))
                        .is_some_and(|message| {
                            !message.parts.iter().any(|part| {
                                part.data.get("type").and_then(Value::as_str) == Some("compaction")
                            })
                        })
            })
            .map(|(index, _)| index)
            .collect::<Vec<_>>();
        if ordinary_users.len() > 1 {
            input_end = ordinary_users[ordinary_users.len() - 1];
        }
    }
    let call_index = state.session.model_calls.len() + 1;
    let mut context_item_ids = state.members(started_at_ms, call_index, input_end);
    let summarized_ids = (state.track_context && summary).then(|| context_item_ids.clone());
    if state.track_context && summary {
        state
            .limitations
            .insert(Limitation::UnknownCompactionPrompt);
        // A plugin may replace this prompt; the installed default isn't evidence.
        let index = state.item(
            message,
            None,
            "compaction-prompt",
            "Unrecorded compaction prompt",
            TokenizationPayload::Unavailable,
            None,
        );
        let item = &mut state.session.context_items[index];
        item.extend_presence(call_index);
        context_item_ids.push(item.id.clone());
    }
    let mut blocks = Vec::new();
    let mut tool_calls = Vec::new();
    let mut tools = Vec::new();
    let mut tool_ids = BTreeSet::new();
    let mut has_blocks = false;
    for part in &message.parts {
        let kind = text(&part.data, "type")?;
        match kind {
            "text" | "reasoning" => {
                let value = text(&part.data, "text")?;
                if state.track_context {
                    blocks.push(if kind == "text" {
                        AssistantContentBlock::Text(value.to_owned())
                    } else {
                        AssistantContentBlock::Thinking {
                            text: value.to_owned(),
                            provider_signature: None,
                        }
                    });
                }
            }
            "tool" => {
                let call_id = nonempty(&part.data, "callID")?;
                if !tool_ids.insert(call_id) {
                    return Err(ReplayError::InvalidRecords);
                }
                let name = nonempty(&part.data, "tool")?;
                let tool_state = part
                    .data
                    .get("state")
                    .filter(|value| value.is_object())
                    .ok_or(ReplayError::InvalidRecords)?;
                let status = text(tool_state, "status")?;
                if !matches!(status, "completed" | "error" | "pending" | "running") {
                    return Err(ReplayError::UnsupportedHistory);
                }
                let arguments = tool_state.get("input").ok_or(ReplayError::InvalidRecords)?;
                if state.track_context {
                    blocks.push(AssistantContentBlock::ToolCall {
                        id: call_id.into(),
                        name: name.into(),
                        arguments: arguments.to_string(),
                    });
                    tool_calls.push(NormalizedToolCall {
                        id: call_id.into(),
                        name: name.into(),
                        failed: status != "completed",
                        action: tool_action(name, arguments),
                    });
                }
                tools.push(part);
            }
            "step-start" | "step-finish" | "patch" | "snapshot" | "retry" | "agent" => continue,
            _ if state.track_context => {
                blocks.push(AssistantContentBlock::Unsupported);
                state.limitations.insert(Limitation::UnsupportedContent);
            }
            _ => {}
        }
        has_blocks = true;
    }
    let stop_reason = message
        .data
        .get("finish")
        .and_then(Value::as_str)
        .map(str::to_owned);
    let successful_summary = summary
        && has_marker
        && stop_reason.is_some()
        && stop_reason.as_deref() != Some("error")
        && message.data.get("error").is_none();
    if successful_summary && !has_blocks {
        return Err(ReplayError::InvalidRecords);
    }
    let error = message.data.get("error");
    let reusable = error.is_none()
        || (error
            .and_then(|error| error.get("name"))
            .and_then(Value::as_str)
            == Some("MessageAbortedError")
            // Match toModelMessages' eligibility test against the source parts,
            // before projection removes structural parts such as step-finish.
            && message.parts.iter().any(|part| {
                !matches!(
                    part.data.get("type").and_then(Value::as_str),
                    Some("step-start" | "reasoning")
                )
            }));
    let call_compaction = state.pending_compaction.take();
    state.session.model_calls.push(NormalizedModelCall {
        retried: false,
        tool_loadout_known: false,
        index: call_index,
        source_record_id: message.id.clone(),
        target: ModelTarget {
            provider: Some(provider.into()),
            model: Some(model.into()),
            api: None,
        },
        reported_usage,
        stop_reason,
        timestamps: CallTimestamps {
            started_at_ms,
            recorded_at_ms,
        },
        context_item_ids,
        tool_calls_after: tool_calls,
        compaction_before: call_compaction,
    });
    // The legacy serializer reuses reasoning (and any other assistant blocks)
    // even on summary messages. Keep the plain-text summary payload only when
    // it can represent every block; otherwise use structured assistant content.
    let summary_text = if summary
        && blocks
            .iter()
            .all(|block| matches!(block, AssistantContentBlock::Text(_)))
    {
        Some(
            blocks
                .iter()
                .filter_map(|block| match block {
                    AssistantContentBlock::Text(text) => Some(text.as_str()),
                    _ => None,
                })
                .collect::<Vec<_>>()
                .join("\n"),
        )
    } else {
        None
    };
    let output = if !blocks.is_empty() {
        let index = state.item(
            message,
            None,
            "assistant",
            if summary {
                "Compaction summary"
            } else {
                "Assistant message"
            },
            match summary_text {
                Some(text) => TokenizationPayload::CompactionSummary(text),
                None => TokenizationPayload::AssistantMessage {
                    blocks,
                    source_provider: Some(provider.into()),
                    source_model: Some(model.into()),
                    source_api: None,
                    thinking_reported: false,
                },
            },
            None,
        );
        if summary {
            // Structural identity and lineage are independent of payload shape.
            state.session.context_items[index].kind = ContextItemKind::CompactionSummary;
        }
        Some(index)
    } else {
        None
    };
    if successful_summary && state.track_context {
        let summary_index = output.ok_or(ReplayError::InvalidRecords)?;
        let summary_id = state.session.context_items[summary_index].id.to_string();
        let marker_positions = state
            .active
            .iter()
            .filter(|item| {
                state.session.context_items[item.original]
                    .metadata
                    .get("sourceMessageId")
                    .map(String::as_str)
                    == Some(parent)
            })
            .map(|item| item.original)
            .collect::<BTreeSet<_>>();
        let marker_ids = marker_positions
            .iter()
            .map(|position| state.session.context_items[*position].id.as_ref())
            .collect::<BTreeSet<_>>();
        let source_item_ids = summarized_ids
            .ok_or(ReplayError::InvalidRecords)?
            .into_iter()
            .filter(|id| !marker_ids.contains(id.as_ref()))
            .map(|id| id.to_string())
            .collect::<Vec<_>>();
        state
            .active
            .retain(|item| marker_positions.contains(&item.original));
        let retained_item_ids = state
            .active
            .iter()
            .map(|item| state.session.context_items[item.original].id.to_string())
            .collect();
        let id = item_id(&message.id, None, "compaction");
        for source in &source_item_ids {
            state.session.lineage.push(NormalizedLineageEdge {
                from: source.clone(),
                to: summary_id.clone(),
                kind: "frameworkCompaction".into(),
            });
        }
        state.session.compactions.push(NormalizedCompaction {
            id: id.clone(),
            before_model_call: call_index + 1,
            source_item_ids,
            retained_item_ids,
            summary_item_id: summary_id,
            tokens_before: None,
            details: CompactionDetails {
                trigger,
                rule: Some(CompactionRule::SummaryOnly),
                // The summary message is the compaction's own call.
                summary_call: Some(call_index),
                ..CompactionDetails::default()
            },
        });
        state.pending_compaction = Some(id);
        state.admit(summary_index);
    } else if reusable {
        if let Some(output) = output {
            state.admit(output);
        }
    }
    if reusable && !summary {
        for part in tools {
            let tool_state = &part.data["state"];
            let status = text(tool_state, "status")?;
            let call_id = nonempty(&part.data, "callID")?;
            let name = nonempty(&part.data, "tool")?;
            let output = match status {
                "completed" => text(tool_state, "output")?,
                "error" => text(tool_state, "error")?,
                _ => "[Tool execution was interrupted]",
            };
            let compacted = tool_state
                .get("time")
                .and_then(|time| time.get("compacted"))
                .map(|value| instant(Some(value)).ok_or(ReplayError::InvalidRecords))
                .transpose()?;
            if !state.track_context {
                continue;
            }
            let attachments = tool_state
                .get("attachments")
                .and_then(Value::as_array)
                .map(Vec::as_slice)
                .unwrap_or_default();
            let mut content = MessageContent::text(output);
            let mut has_unsupported_attachment = false;
            for attachment in attachments {
                let mime = attachment.get("mime").and_then(Value::as_str).unwrap_or("");
                match embedded_image(mime, attachment) {
                    Some(image) => content.parts.push(image),
                    None => has_unsupported_attachment = true,
                }
            }
            if has_unsupported_attachment {
                content.parts.push(ContentPart::Unsupported);
                state.limitations.insert(Limitation::UnsupportedContent);
            }
            let result = state.item(
                message,
                Some(&part.id),
                "tool-result",
                &format!("{name} result"),
                TokenizationPayload::ToolResult {
                    tool_call_id: call_id.into(),
                    tool_name: name.into(),
                    content,
                    is_error: status != "completed",
                },
                Some(call_id),
            );
            let child_session = child_session(tool_state);
            if let Some(child_session) = &child_session {
                state.session.context_items[result]
                    .metadata
                    .insert("childSession".into(), child_session.clone());
            }
            let pruned = if let Some(at) = compacted {
                let revision = state.item(
                    message,
                    Some(&part.id),
                    "tool-result-pruned",
                    &format!("{name} result · cleared"),
                    TokenizationPayload::ToolResult {
                        tool_call_id: call_id.into(),
                        tool_name: name.into(),
                        content: MessageContent::text("[Old tool result content cleared]"),
                        is_error: false,
                    },
                    Some(call_id),
                );
                if let Some(child_session) = child_session {
                    state.session.context_items[revision]
                        .metadata
                        .insert("childSession".into(), child_session);
                }
                Some((at, revision))
            } else {
                None
            };
            state.active.push(ActiveItem {
                original: result,
                pruned,
            });
        }
    }
    Ok(())
}

/// The child session a tool call started, which the task tool records in its state.
fn child_session(tool_state: &Value) -> Option<String> {
    tool_state
        .get("metadata")
        .and_then(|metadata| metadata.get("sessionId"))
        .and_then(Value::as_str)
        .filter(|id| !id.is_empty())
        .map(crate::source::opencode_reference)
}

/// An image whose `url` is a base64 `data:` URL holds the image itself, so its size can be
/// read from it. Any other URL would need a file or network read, which replay never does.
fn embedded_image(mime: &str, value: &Value) -> Option<ContentPart> {
    if !mime.starts_with("image/") {
        return None;
    }
    let url = value.get("url").and_then(Value::as_str)?;
    let data = url.strip_prefix("data:")?.split_once(";base64,")?.1;
    Some(ContentPart::Image(
        crate::domain::ImageDescriptor::from_encoded(Some(mime), Some(data)),
    ))
}

#[cfg(test)]
mod embedded_image_tests {
    use super::*;

    #[test]
    fn only_base64_data_urls_of_images_become_images() {
        // A 1 × 1 PNG header: signature, IHDR length and type, width 1, height 1.
        let png = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB";
        let attachment = |mime: &str, url: &str| serde_json::json!({ "mime": mime, "url": url });
        let Some(ContentPart::Image(image)) = embedded_image(
            "image/png",
            &attachment("image/png", &format!("data:image/png;base64,{png}")),
        ) else {
            panic!("embedded image");
        };
        assert_eq!(image.dimensions, Some((1, 1)));
        assert_eq!(image.media_type.as_deref(), Some("image/png"));
        for (mime, url) in [
            ("image/png", "file:///tmp/shot.png"),
            ("image/png", "data:image/png,raw"),
            ("application/pdf", "data:application/pdf;base64,JVBERi0="),
        ] {
            assert!(
                embedded_image(mime, &attachment(mime, url)).is_none(),
                "{url}"
            );
        }
    }
}
