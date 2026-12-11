//! Turns a Copilot session's event log into normalised model calls, context items and
//! compactions. docs/sources/copilot.md describes the rules.

use crate::{
    claude_code::reconstruct::assistant_label,
    domain::{
        prompt::{bb_message_starter, PromptExclusion, PromptRecord},
        *,
    },
    pi::reconstruct::{bounded_label, display_path_argument, first_nonempty_line},
};
use serde_json::Value;
use std::{
    collections::{BTreeMap, BTreeSet, HashMap, HashSet},
    sync::Arc,
};

pub(crate) struct Reconstruction {
    pub session: NormalizedSession,
    pub limitations: BTreeSet<Limitation>,
    pub records: usize,
}

/// The model call of the assistant turn in progress.
struct OpenCall {
    call: usize,
    /// The usage record's `apiCallId`, which its `assistant.message` repeats.
    api_call_id: Option<String>,
    /// Whether the `assistant.message` has been read, even without a response item.
    has_message: bool,
}

/// A compaction that has started and not yet been applied.
struct CompactionStart {
    attempt: Option<String>,
    /// The items in context when it started, in order.
    items: Vec<usize>,
    /// The first call made after it started.
    next_call: usize,
    background: bool,
}

struct UserTurn {
    item_id: String,
    prompt: Option<String>,
    prompt_is_typed: bool,
    starter: Option<&'static str>,
    line: usize,
    start_at_call: bool,
    started_at: Option<i64>,
    latest_at: Option<i64>,
    range: Option<(usize, usize)>,
    disjoint: bool,
    combined_calls: bool,
    tools: HashSet<String>,
    outcome: Option<TurnStatus>,
    ended_at: Option<i64>,
}

#[derive(Default)]
struct UserTurns {
    requests: Vec<UserTurn>,
    by_interaction: HashMap<String, usize>,
    waiting: Option<usize>,
    window: Option<usize>,
    window_at: Option<i64>,
    last_owner: Option<usize>,
}

impl UserTurns {
    fn start_call(&mut self, data: &Value, at: Option<i64>) {
        self.window = data
            .get("interactionId")
            .and_then(Value::as_str)
            .and_then(|id| self.by_interaction.get(id))
            .copied();
        self.window_at = at;
        if let Some(index) = self.window {
            let request = &mut self.requests[index];
            request.outcome = None;
            request.ended_at = None;
            request.record_time(at);
        }
    }

    fn add_call(&mut self, calls: &[NormalizedModelCall]) {
        self.last_owner = self.window;
        let Some(index) = self.window else {
            return;
        };
        let request = &mut self.requests[index];
        let call = calls.len() + 1;
        let first = if let Some((first, last)) = request.range {
            for between in &calls[last..] {
                match between.stop_reason.as_deref() {
                    Some("compaction-call") => {}
                    Some("compaction-aggregate") => request.combined_calls = true,
                    _ => request.disjoint = true,
                }
            }
            first
        } else {
            if request.start_at_call {
                request.started_at = self.window_at;
            }
            call
        };
        request.range = Some((first, call));
        request.outcome = None;
        request.ended_at = None;
        if self.waiting.is_some_and(|line| line <= request.line) {
            self.waiting = None;
        }
    }

    fn latest_request(&self) -> Option<usize> {
        self.last_owner.filter(|&index| {
            self.waiting
                .is_none_or(|line| line <= self.requests[index].line)
        })
    }

    fn abort(&mut self, at: Option<i64>) {
        if let Some(index) = self.latest_request() {
            let request = &mut self.requests[index];
            if self.window == Some(index) || request.outcome.is_none() {
                request.outcome = Some(TurnStatus::Interrupted);
                request.ended_at = at;
            }
        }
    }

    fn finish(self) -> Vec<RecordedTurn> {
        let last_open = self.latest_request();
        let mut turns: Vec<_> = self
            .requests
            .into_iter()
            .enumerate()
            .filter_map(|(index, request)| {
                let (first_call, last_call) = request.range.filter(|_| !request.disjoint)?;
                let (status, end) = if let Some(status) = request.outcome {
                    (Some(status), request.ended_at)
                } else if Some(index) == last_open {
                    (Some(TurnStatus::Unfinished), request.latest_at)
                } else {
                    (None, None)
                };
                let duration_ms = end
                    .zip(request.started_at)
                    .and_then(|(end, start)| end.checked_sub(start))
                    .and_then(|duration| u64::try_from(duration).ok())
                    .and_then(turn_duration_ms);
                Some(RecordedTurn {
                    starter: request.starter.map(str::to_owned),
                    first_call,
                    last_call,
                    prompt_item_id: Some(request.item_id),
                    prompt: request.prompt,
                    prompt_is_typed: request.prompt_is_typed,
                    duration_ms,
                    duration_estimated: true,
                    status,
                    combined_calls: request.combined_calls,
                })
            })
            .collect();
        turns.sort_unstable_by_key(|turn| turn.first_call);
        turns
    }
}

impl UserTurn {
    fn record_time(&mut self, at: Option<i64>) {
        self.latest_at = at.or(self.latest_at);
    }
}

#[derive(Default)]
struct State {
    track_context: bool,
    last_activity_ms: Option<i64>,
    prompt_records: Vec<PromptRecord>,
    session_id: Option<String>,
    working_directory: Option<String>,
    model: Option<String>,
    version: Option<String>,
    items: Vec<NormalizedContextItem>,
    item_indexes: HashMap<Arc<str>, usize>,
    /// Items in context for the next call, in order. System messages come first.
    active: Vec<usize>,
    calls: Vec<NormalizedModelCall>,
    /// Whether an assistant turn is in progress.
    in_turn: bool,
    open: Option<OpenCall>,
    user_turns: UserTurns,
    reply: Option<(usize, Option<i64>)>,
    /// Tool name and arguments by tool-call ID, for labelling results.
    tool_calls: HashMap<String, (String, Value)>,
    /// The model call that requested each tool call.
    tool_call_owner: HashMap<String, usize>,
    /// The latest content of each skill, by name.
    skills: HashMap<String, String>,
    compactions: Vec<NormalizedCompaction>,
    next_compaction: Option<String>,
    /// The compaction in progress. A background compaction runs while later calls add to the
    /// context.
    compaction_start: Option<CompactionStart>,
    limitations: BTreeSet<Limitation>,
}

#[cfg(test)]
pub(super) fn reconstruct(text: &str, fallback_id: &str) -> Result<Reconstruction, SourceError> {
    replay(text, fallback_id, true)
}

/// `text` is the session's `events.jsonl`. An unfinished last line (no `\n` after it) is
/// skipped. `fallback_id` is used when `session.start` has no session ID.
pub(super) fn replay(
    text: &str,
    fallback_id: &str,
    track_context: bool,
) -> Result<Reconstruction, SourceError> {
    let mut state = State {
        track_context,
        // Copilot records how many tokens its tool definitions took, but not the definitions.
        limitations: [Limitation::MissingHistoricalToolDefinitions].into(),
        ..State::default()
    };
    let lines: Vec<&str> = text.split('\n').collect();
    let mut records = 0;
    for (index, line) in lines.iter().enumerate() {
        if line.trim().is_empty() {
            continue;
        }
        let record = match serde_json::from_str::<Value>(line) {
            Ok(record) => record,
            Err(_) if index + 1 == lines.len() => break,
            Err(source) => {
                return Err(SourceError::Json {
                    line: index + 1,
                    source,
                })
            }
        };
        records += 1;
        state.apply(index + 1, &record);
    }
    let id = state
        .session_id
        .clone()
        .unwrap_or_else(|| fallback_id.to_owned());
    let working_directory = state.working_directory.clone();
    let version = state
        .version
        .clone()
        .unwrap_or_else(|| "unknown".to_owned());
    Ok(Reconstruction {
        limitations: std::mem::take(&mut state.limitations),
        session: state.finish(
            id,
            working_directory,
            SourceDescriptor {
                kind: Harness::Copilot,
                version,
                cost_basis: CostBasis::Unknown,
            },
        ),
        records,
    })
}

fn text(value: &Value, key: &str) -> Option<String> {
    value
        .get(key)
        .and_then(Value::as_str)
        .filter(|text| !text.is_empty())
        .map(str::to_owned)
}

fn count(value: &Value, key: &str) -> Option<u64> {
    value
        .get(key)
        .and_then(Value::as_u64)
        .filter(|count| *count <= MAX_SAFE_JSON_INTEGER)
}

impl State {
    fn apply(&mut self, line: usize, record: &Value) {
        let data = record.get("data").unwrap_or(&Value::Null);
        match origin(record) {
            Origin::Main => {}
            Origin::Checkpoint => return,
            Origin::Subagent => {
                self.limitations.insert(Limitation::SubagentCallsNotShown);
                return;
            }
        }
        let at = timestamp_ms(record);
        let kind = record.get("type").and_then(Value::as_str).unwrap_or("");
        if kind.starts_with("assistant.")
            || kind.starts_with("tool.execution_")
            || matches!(
                kind,
                "user.message"
                    | "abort"
                    | "model.call_failure"
                    | "session.usage_record"
                    | "session.compaction_complete"
            )
        {
            self.last_activity_ms = self.last_activity_ms.max(at);
        }
        match kind {
            "session.start" => {
                self.session_id = text(data, "sessionId").or(self.session_id.take());
                self.version = text(data, "copilotVersion").or(self.version.take());
                self.model = text(data, "selectedModel").or(self.model.take());
                if let Some(cwd) = data.get("context").and_then(|context| text(context, "cwd")) {
                    self.working_directory.get_or_insert(cwd);
                }
            }
            "session.resume" => {
                self.user_turns.window = None;
                self.user_turns.last_owner = None;
                self.reply = None;
                self.model = text(data, "selectedModel").or(self.model.take());
            }
            "session.model_change" => {
                self.model = text(data, "newModel").or(self.model.take());
            }
            "system.message" if self.track_context => self.apply_system(line, data),
            "user.message" => self.apply_user(line, data, at),
            "skill.invoked" if self.track_context => {
                if let (Some(name), Some(content)) = (text(data, "name"), text(data, "content")) {
                    self.skills.insert(name, content);
                }
            }
            "skill.context_delivered_ref" if self.track_context => {
                self.apply_skill_context(line, data)
            }
            "system.notification" if self.track_context => {
                if let Some(content) = text(data, "content") {
                    let label = crate::pi::reconstruct::user_message_line(&content).map_or_else(
                        || "Notification".into(),
                        |line| format!("Notification · {line}"),
                    );
                    let bytes = content.len() as u64;
                    self.insert(item(
                        format!("copilot:notification:{line}"),
                        ContextItemKind::CustomMessage,
                        label,
                        TokenizationPayload::CustomMessage(MessageContent::text(content)),
                        bytes,
                    ));
                }
            }
            "assistant.turn_start" => {
                self.open = None;
                self.in_turn = true;
                self.reply = None;
                self.user_turns.start_call(data, at);
            }
            "assistant.turn_end" | "abort" => {
                if kind == "abort" {
                    self.user_turns.abort(at);
                }
                self.user_turns.window = None;
                self.open = None;
                self.in_turn = false;
            }
            "model.call_failure" => {
                if let Some(index) = self.user_turns.window {
                    self.reply = None;
                    let request = &mut self.user_turns.requests[index];
                    request.outcome = None;
                    request.record_time(at);
                }
            }
            "session.usage_record" => self.apply_usage(line, data, at),
            "assistant.message" => self.apply_message(line, data, at),
            "tool.execution_start" if self.track_context => {
                if let Some(id) = text(data, "toolCallId") {
                    let name = text(data, "toolName").unwrap_or_default();
                    let arguments = data.get("arguments").cloned().unwrap_or(Value::Null);
                    self.tool_calls.insert(id, (name, arguments));
                }
            }
            "tool.execution_complete" if self.track_context => {
                if let (Some(index), Some(id)) = (
                    self.user_turns.last_owner,
                    data.get("toolCallId").and_then(Value::as_str),
                ) {
                    let request = &mut self.user_turns.requests[index];
                    if request.tools.remove(id) {
                        request.record_time(at);
                    }
                }
                self.apply_tool_result(line, data);
            }
            "session.compaction_start" => {
                self.compaction_start = Some(CompactionStart {
                    attempt: text(data, "compactionAttemptId"),
                    items: self.active.clone(),
                    next_call: self.calls.len() + 1,
                    background: text(data, "execution").as_deref() == Some("background"),
                });
            }
            "session.compaction_complete" => self.apply_compaction(line, data, at),
            "session.truncation" => {
                if let Some(removed) = count(data, "messagesRemovedDuringTruncation") {
                    self.remove_oldest(Some(removed));
                    self.limitations
                        .insert(Limitation::UnverifiedCompactionRetention);
                }
            }
            "session.context_cleared" => {
                self.remove_oldest(None);
                self.user_turns.by_interaction.clear();
                self.user_turns.waiting = None;
                self.user_turns.window = None;
                self.user_turns.last_owner = None;
                self.reply = None;
            }
            _ => {}
        }
    }

    /// Adds an item without putting it in the context. The same ID is the same item.
    fn add(&mut self, item: NormalizedContextItem) -> usize {
        if let Some(index) = self.item_indexes.get(&item.id) {
            return *index;
        }
        let index = self.items.len();
        self.item_indexes.insert(item.id.clone(), index);
        self.items.push(item);
        index
    }

    /// Adds an item and puts it at the end of the context.
    fn insert(&mut self, item: NormalizedContextItem) -> usize {
        let index = self.add(item);
        if !self.active.contains(&index) {
            self.active.push(index);
        }
        index
    }

    /// The number of system messages at the front of the context.
    fn system_count(&self) -> usize {
        self.active
            .iter()
            .take_while(|index| self.items[**index].kind == ContextItemKind::System)
            .count()
    }

    /// A system message replaces the one before it, unless it repeats it exactly.
    fn apply_system(&mut self, line: usize, data: &Value) {
        let Some(content) = text(data, "content") else {
            return;
        };
        let current = self.active[..self.system_count()].to_vec();
        let unchanged = current.iter().any(|index| {
            matches!(&self.items[*index].payload,
                TokenizationPayload::SystemPrompt { text, .. } if *text == content)
        });
        if unchanged {
            return;
        }
        self.active.retain(|index| !current.contains(index));
        let bytes = content.len() as u64;
        let index = self.add(item(
            format!("copilot:system:{line}"),
            ContextItemKind::System,
            "System prompt".into(),
            TokenizationPayload::SystemPrompt {
                text: content,
                complete: true,
            },
            bytes,
        ));
        self.active.insert(0, index);
    }

    /// The model is sent `transformedContent` (the message with the date and any attached
    /// context); the label uses the text the user typed.
    fn apply_user(&mut self, line: usize, data: &Value, at: Option<i64>) {
        let prompt = super::prompt_record(data);
        let injected = matches!(prompt, PromptRecord::Excluded(PromptExclusion::Harness));
        self.prompt_records.push(prompt);
        if !self.track_context {
            return;
        }
        let typed = text(data, "content").unwrap_or_default();
        let sent = text(data, "transformedContent").unwrap_or_else(|| typed.clone());
        let mut content = MessageContent::text(sent);
        for attachment in data
            .get("attachments")
            .and_then(Value::as_array)
            .into_iter()
            .flatten()
        {
            let media_type = text(attachment, "mimeType");
            match attachment.get("type").and_then(Value::as_str) {
                // Text attachments are included in `transformedContent`.
                Some("file" | "directory" | "selection") => {}
                Some("blob")
                    if media_type
                        .as_deref()
                        .is_some_and(|media_type| media_type.starts_with("image/")) =>
                {
                    content
                        .parts
                        .push(ContentPart::Image(ImageDescriptor::from_encoded(
                            media_type.as_deref(),
                            attachment.get("data").and_then(Value::as_str),
                        )));
                }
                _ => {
                    self.limitations.insert(Limitation::UnsupportedContent);
                }
            }
        }
        let label = crate::pi::reconstruct::user_message_line(&typed)
            .map_or_else(|| "User message".into(), |line| format!("User · {line}"));
        let bytes = data.to_string().len() as u64;
        let starter = injected
            .then_some("injectedContext")
            .or_else(|| bb_message_starter(&typed));
        let mut user = item(
            format!("copilot:user:{line}"),
            ContextItemKind::UserMessage,
            label,
            TokenizationPayload::UserMessage(content),
            bytes,
        );
        if let Some(starter) = starter {
            user.metadata.insert("sentBy".into(), "harness".into());
            user.metadata.insert("turnStarter".into(), starter.into());
        }
        let delivery = data.get("delivery").and_then(Value::as_str);
        if delivery == Some("steering") {
            user.metadata.insert("delivery".into(), "steering".into());
        } else if !injected {
            let queued = delivery == Some("queued");
            if !queued {
                self.user_turns.waiting = Some(line);
            }
            if let Some(interaction) = text(data, "interactionId") {
                self.user_turns
                    .by_interaction
                    .insert(interaction, self.user_turns.requests.len());
                let typed_prompt = self
                    .prompt_records
                    .last()
                    .and_then(PromptRecord::turn_prompt);
                self.user_turns.requests.push(UserTurn {
                    item_id: user.id.to_string(),
                    prompt_is_typed: typed_prompt.is_some(),
                    prompt: typed_prompt
                        .or_else(|| crate::pi::reconstruct::user_message_line(&typed)),
                    starter,
                    line,
                    start_at_call: queued,
                    started_at: at,
                    latest_at: None,
                    range: None,
                    disjoint: false,
                    combined_calls: false,
                    tools: HashSet::new(),
                    outcome: None,
                    ended_at: None,
                });
            }
        }
        self.insert(user);
    }

    /// A skill's instructions are sent as their own message, wrapped in a `<skill-context>`
    /// tag. The event names the skill as `skill-<name>`; its text is the latest
    /// `skill.invoked` for that name.
    fn apply_skill_context(&mut self, line: usize, data: &Value) {
        let name = text(data, "source")
            .map(|source| {
                source
                    .strip_prefix("skill-")
                    .map_or(source.clone(), str::to_owned)
            })
            .unwrap_or_default();
        let Some(content) = self.skills.get(&name).cloned() else {
            self.limitations.insert(Limitation::UnrenderedAttachments);
            return;
        };
        let message = format!(
            "{}{}{}",
            text(data, "prefix").unwrap_or_default(),
            content,
            text(data, "suffix").unwrap_or_default()
        );
        let bytes = message.len() as u64;
        let label = if name.is_empty() {
            "Skill".into()
        } else {
            format!("Skill · {}", bounded_label(&name))
        };
        let mut skill = item(
            format!("copilot:skill:{line}"),
            ContextItemKind::CustomMessage,
            label,
            TokenizationPayload::CustomMessage(MessageContent::text(message)),
            bytes,
        );
        skill.metadata.insert("skillName".into(), name);
        self.insert(skill);
    }

    /// The call of the turn in progress, or a new one with the context as it is now. A
    /// usage record and the message it belongs to share an `apiCallId`; a second one in the
    /// same turn is another call.
    fn call_for(&mut self, line: usize, api_call_id: Option<&str>, at: Option<i64>) -> usize {
        if let Some(open) = &self.open {
            let same = match (open.api_call_id.as_deref(), api_call_id) {
                (Some(left), Some(right)) => left == right,
                _ => !open.has_message,
            };
            if same {
                if open.api_call_id.is_none() {
                    if let Some(open) = &mut self.open {
                        open.api_call_id = api_call_id.map(str::to_owned);
                    }
                }
                return self.open.as_ref().map_or(0, |open| open.call);
            }
        }
        let index = self.calls.len() + 1;
        self.user_turns.add_call(&self.calls);
        let context_item_ids = self
            .active
            .iter()
            .map(|item| {
                let item = &mut self.items[*item];
                item.extend_presence(index);
                item.id.clone()
            })
            .collect();
        self.calls.push(NormalizedModelCall {
            retried: false,
            tool_loadout_known: false,
            index,
            source_record_id: format!("line-{line}"),
            target: ModelTarget {
                provider: Some("github-copilot".into()),
                model: self.model.clone(),
                api: None,
            },
            reported_usage: ReportedUsage::default(),
            stop_reason: None,
            timestamps: CallTimestamps {
                started_at_ms: None,
                recorded_at_ms: at,
            },
            context_item_ids,
            tool_calls_after: Vec::new(),
            compaction_before: self.next_compaction.take(),
        });
        self.reply = None;
        self.open = Some(OpenCall {
            call: index - 1,
            api_call_id: api_call_id.map(str::to_owned),
            has_message: false,
        });
        index - 1
    }

    /// Only the usage of the main agent's calls inside an assistant turn is read. Other
    /// records (if any) are Copilot's own calls.
    fn apply_usage(&mut self, line: usize, data: &Value, at: Option<i64>) {
        let Some(usage) = data.get("usage") else {
            return;
        };
        if !self.in_turn {
            self.limitations.insert(Limitation::UnrecordedHarnessCalls);
            return;
        }
        let call = self.call_for(line, text(usage, "apiCallId").as_deref(), at);
        let target = &mut self.calls[call].target;
        if let Some(model) = text(usage, "responseModel").or_else(|| text(usage, "model")) {
            target.model = Some(model);
        }
        target.api = api(usage);
        self.calls[call].stop_reason = text(usage, "finishReason");
        self.calls[call].reported_usage =
            reported_usage(usage, self.calls[call].target.api.as_deref());
        // `duration` runs from sending the request to the end of the response.
        if let (Some(end), Some(duration)) = (at, usage.get("duration").and_then(Value::as_f64)) {
            if duration.is_finite() && duration > 0.0 && duration < 1e12 {
                self.calls[call].timestamps.started_at_ms = Some(end - duration.round() as i64);
            }
        }
        self.calls[call].timestamps.recorded_at_ms = at;
        if let Some(owner) = self.user_turns.window {
            self.user_turns.requests[owner].record_time(at);
        }
        self.check_reply(call);
    }

    fn check_reply(&mut self, call: usize) {
        let Some(owner) = self.user_turns.window else {
            return;
        };
        if let Some((_, at)) = self.reply.filter(|(index, _)| *index == call) {
            let terminal = matches!(
                self.calls[call].stop_reason.as_deref(),
                Some("stop" | "end_turn" | "stop_sequence")
            );
            let request = &mut self.user_turns.requests[owner];
            if terminal && request.tools.is_empty() {
                request.outcome = Some(TurnStatus::Completed);
                request.ended_at = at;
            } else {
                request.outcome = None;
            }
        }
    }

    fn apply_message(&mut self, line: usize, data: &Value, at: Option<i64>) {
        let call = self.call_for(line, text(data, "apiCallId").as_deref(), at);
        if self.calls[call].target.model.is_none() {
            self.calls[call].target.model = text(data, "model");
        }
        if let Some(open) = &mut self.open {
            open.has_message = true;
        }
        if let Some(owner) = self.user_turns.window {
            let request = &mut self.user_turns.requests[owner];
            request.record_time(at);
            if let Some(tools) = data
                .get("toolRequests")
                .and_then(Value::as_array)
                .filter(|tools| !tools.is_empty())
            {
                request
                    .tools
                    .extend(tools.iter().filter_map(|tool| text(tool, "toolCallId")));
            }
            let no_tools = data
                .get("toolRequests")
                .is_none_or(|requests| requests.as_array().is_some_and(Vec::is_empty));
            self.reply = (no_tools
                && data
                    .get("content")
                    .and_then(Value::as_str)
                    .is_some_and(|text| !text.trim().is_empty()))
            .then_some((call, at));
            if self.reply.is_some() {
                self.check_reply(call);
            } else {
                request.outcome = None;
            }
        }
        if !self.track_context {
            return;
        }
        let target = self.calls[call].target.clone();
        let mut blocks = Vec::new();
        let reasoning = self.calls[call]
            .reported_usage
            .reasoning
            .filter(|tokens| *tokens > 0);
        let reasoning_text = text(data, "reasoningText");
        let has_reasoning = reasoning_text.is_some()
            || text(data, "reasoningOpaque").is_some()
            || text(data, "encryptedContent").is_some();
        if let (Some(text), None) = (&reasoning_text, reasoning) {
            blocks.push(AssistantContentBlock::Thinking {
                text: text.clone(),
                provider_signature: None,
            });
        }
        if let Some(content) = text(data, "content") {
            blocks.push(AssistantContentBlock::Text(content));
        }
        for request in data
            .get("toolRequests")
            .and_then(Value::as_array)
            .into_iter()
            .flatten()
        {
            let id = text(request, "toolCallId").unwrap_or_default();
            let name = text(request, "name").unwrap_or_default();
            let input = request.get("arguments");
            let arguments = match input {
                Some(Value::String(arguments)) => arguments.clone(),
                Some(arguments) => arguments.to_string(),
                None => String::new(),
            };
            self.tool_call_owner.insert(id.clone(), call);
            self.calls[call].tool_calls_after.push(NormalizedToolCall {
                id: id.clone(),
                name: name.clone(),
                failed: false,
                action: input.and_then(|input| tool_action(&name, input)),
            });
            blocks.push(AssistantContentBlock::ToolCall {
                id,
                name,
                arguments,
            });
        }
        let thinking_reported = has_reasoning && reasoning.is_some();
        let bytes = data.to_string().len() as u64;
        let response = self.insert(item(
            format!("copilot:response:{line}"),
            ContextItemKind::AssistantMessage,
            String::new(),
            TokenizationPayload::AssistantMessage {
                blocks,
                source_provider: target.provider.clone(),
                source_model: target.model.clone(),
                source_api: target.api.clone(),
                thinking_reported,
            },
            bytes,
        ));
        // Encrypted reasoning is sent back with later calls. Its size is the reported
        // reasoning tokens, and it comes before the response's text and tool calls.
        if let (true, Some(tokens)) = (thinking_reported, reasoning) {
            let thinking = NormalizedContextItem::reported_thinking(
                format!("copilot:thinking:{line}"),
                None,
                tokens,
                target.model.unwrap_or_default(),
            );
            let index = self.add(thinking);
            if let Some(position) = self.active.iter().position(|active| *active == response) {
                self.active.insert(position, index);
            }
        }
    }

    fn apply_tool_result(&mut self, line: usize, data: &Value) {
        let Some(call_id) = text(data, "toolCallId") else {
            return;
        };
        let success = data.get("success").and_then(Value::as_bool).unwrap_or(true);
        let result = data.get("result");
        let mut content = match result.and_then(|result| result.get("content")) {
            Some(Value::String(text)) => MessageContent::text(text.clone()),
            _ => match data.get("error").and_then(|error| text(error, "message")) {
                Some(message) => MessageContent::text(message),
                None => MessageContent::empty(),
            },
        };
        if result
            .and_then(|result| result.get("binaryResultsForLlm"))
            .and_then(Value::as_array)
            .is_some_and(|results| !results.is_empty())
        {
            content.parts.push(ContentPart::Unsupported);
            self.limitations.insert(Limitation::UnsupportedContent);
        }
        let (name, arguments) = self
            .tool_calls
            .get(&call_id)
            .cloned()
            .unwrap_or((String::new(), Value::Null));
        if !success {
            if let Some(owner) = self.tool_call_owner.get(&call_id) {
                if let Some(tool_call) = self.calls[*owner]
                    .tool_calls_after
                    .iter_mut()
                    .find(|tool_call| tool_call.id == call_id)
                {
                    tool_call.failed = true;
                }
            }
        }
        let bytes = data.to_string().len() as u64;
        let mut result = item(
            format!("copilot:tool-result:{line}"),
            ContextItemKind::ToolResult,
            tool_result_label(&name, &arguments, self.working_directory.as_deref()),
            TokenizationPayload::ToolResult {
                tool_call_id: call_id.clone(),
                tool_name: name.clone(),
                content,
                is_error: !success,
            },
            bytes,
        );
        result.source_tool_call_id = Some(call_id);
        if !name.is_empty() {
            result.metadata.insert("toolName".into(), name);
        }
        self.insert(result);
    }

    /// Removes the oldest conversation messages, or all of them, keeping the system
    /// messages. A response's reported reasoning comes before it and goes with it, and is
    /// not counted.
    fn remove_oldest(&mut self, messages: Option<u64>) {
        let systems = self.system_count();
        let mut remaining = messages.unwrap_or(u64::MAX);
        let mut position = systems;
        while position < self.active.len() && remaining > 0 {
            if self.items[self.active[position]].kind != ContextItemKind::Thinking {
                remaining -= 1;
            }
            position += 1;
        }
        self.active.drain(systems..position);
    }

    /// A compaction keeps the last `preCompactionMessagesLength` less `messagesRemoved`
    /// messages of the context it started from, and everything added while it ran, and
    /// replaces the rest with its summary at the front of the conversation. Without those
    /// counts only the summary is kept. Its own call (`compactionTokensUsed`) comes before it.
    fn apply_compaction(&mut self, line: usize, data: &Value, at: Option<i64>) {
        let start = self.compaction_start.take();
        if data.get("success").and_then(Value::as_bool) != Some(true) {
            return;
        }
        let attempt = text(data, "compactionAttemptId");
        let start = start.filter(|start| start.attempt.is_none() || start.attempt == attempt);
        // The summariser was sent the context as it was when the compaction started.
        let summarised = start
            .as_ref()
            .map_or_else(|| self.active.clone(), |start| start.items.clone());
        let summary_call = self.compaction_call(line, data, at, &summarised);
        if summary_call.is_none() {
            self.limitations.insert(Limitation::MissingCompactionUsage);
        }
        if !self.track_context {
            return;
        }
        let systems = self.system_count();
        // Where the compaction started: just after the last item that was in context then.
        let end = match &start {
            Some(start) => {
                let items: HashSet<usize> = start.items.iter().copied().collect();
                self.active
                    .iter()
                    .rposition(|index| items.contains(index))
                    .map_or(systems, |position| position + 1)
            }
            None => self.active.len(),
        };
        let messages = |indexes: &[usize], items: &[NormalizedContextItem]| {
            indexes
                .iter()
                .filter(|index| items[**index].kind != ContextItemKind::Thinking)
                .count() as u64
        };
        let added_while_running = start
            .as_ref()
            .map(|_| messages(&self.active[end.max(systems)..], &self.items));
        let (before, removed) = (
            count(data, "preCompactionMessagesLength"),
            count(data, "messagesRemoved"),
        );
        let kept = match (before, removed) {
            (Some(before), Some(removed)) => Some(before.saturating_sub(removed)),
            _ => {
                self.limitations
                    .insert(Limitation::UnverifiedCompactionRetention);
                None
            }
        };
        // Counted back from where the compaction started. A response's reported reasoning
        // comes before it and goes with it.
        let mut cut = end.max(systems);
        let mut remaining = kept.unwrap_or(0);
        while cut > systems && remaining > 0 {
            cut -= 1;
            if self.items[self.active[cut]].kind != ContextItemKind::Thinking {
                remaining -= 1;
            }
        }
        if cut > systems && self.items[self.active[cut - 1]].kind == ContextItemKind::Thinking {
            cut -= 1;
        }
        let sources: Vec<usize> = self.active.drain(systems..cut).collect();
        // What remains up to where it started is what it kept; later items were added while
        // it ran.
        let kept_end = end.max(systems) - sources.len();
        let retained_item_ids: Vec<String> = self.active[systems..kept_end]
            .iter()
            .map(|index| self.items[*index].id.to_string())
            .collect();
        let summary = text(data, "summaryContent").unwrap_or_default();
        let bytes = summary.len() as u64;
        let index = self.add(item(
            format!("copilot:compaction:{line}"),
            ContextItemKind::CompactionSummary,
            "Compaction summary".into(),
            TokenizationPayload::CompactionSummary(summary),
            bytes,
        ));
        self.active.insert(systems, index);
        let summary_item_id = self.items[index].id.to_string();
        let duration = data
            .pointer("/summarizerProgress/durationMs")
            .or_else(|| data.pointer("/compactionTokensUsed/duration"))
            .and_then(Value::as_f64)
            .filter(|ms| ms.is_finite() && *ms >= 0.0 && *ms < 1e15)
            .map(|ms| ms.round() as u64);
        let details = CompactionDetails {
            trigger: match text(data, "trigger").as_deref() {
                Some("manual") => Some(CompactionTrigger::Manual),
                Some("threshold" | "context_limit_retry" | "memory_pressure" | "model_switch") => {
                    Some(CompactionTrigger::Automatic)
                }
                _ => None,
            },
            instructions: text(data, "customInstructions"),
            rule: Some(if kept.is_some() {
                CompactionRule::KeptLastMessages
            } else {
                CompactionRule::SummaryOnly
            }),
            started_before_model_call: start
                .as_ref()
                .filter(|start| start.background)
                .map(|start| start.next_call),
            summary_call,
            duration_ms: duration,
            messages_before: before,
            messages_removed: removed,
            messages_kept: kept,
            messages_added_while_running: added_while_running,
            tokens_after: count(data, "postCompactionTokens"),
            system_tokens_after: count(data, "systemTokens"),
            tool_definition_tokens_after: count(data, "toolDefinitionsTokens"),
            conversation_tokens_after: count(data, "conversationTokens"),
        };
        self.compactions.push(NormalizedCompaction {
            id: summary_item_id.clone(),
            before_model_call: self.calls.len() + 1,
            source_item_ids: sources
                .iter()
                .map(|index| self.items[*index].id.to_string())
                .collect(),
            retained_item_ids,
            summary_item_id: summary_item_id.clone(),
            tokens_before: count(data, "preCompactionTokens"),
            details,
        });
        self.next_compaction = Some(summary_item_id);
    }

    /// The compaction's own call, from `compactionTokensUsed`, with `summarised` as its
    /// context. It is added when the compaction is applied, so a background compaction's
    /// call comes after the calls made while it ran, although it started before them.
    /// One that covers several requests is marked as an aggregate. Returns its index.
    fn compaction_call(
        &mut self,
        line: usize,
        data: &Value,
        at: Option<i64>,
        summarised: &[usize],
    ) -> Option<usize> {
        let used = data
            .get("compactionTokensUsed")
            .filter(|used| used.is_object())?;
        let model = text(used, "model").or_else(|| text(data, "model"));
        // The API is not recorded; a call to the same model earlier in the session used it.
        let api = self
            .calls
            .iter()
            .rev()
            .find(|call| call.target.model == model && call.target.api.is_some())
            .and_then(|call| call.target.api.clone());
        let index = self.calls.len() + 1;
        for item in summarised {
            self.items[*item].extend_presence(index);
        }
        let started_at_ms = match (at, used.get("duration").and_then(Value::as_f64)) {
            (Some(end), Some(duration))
                if duration.is_finite() && duration > 0.0 && duration < 1e12 =>
            {
                Some(end - duration.round() as i64)
            }
            _ => None,
        };
        let aggregate = used
            .get("requestCount")
            .and_then(Value::as_u64)
            .is_some_and(|count| count > 1);
        self.calls.push(NormalizedModelCall {
            retried: false,
            tool_loadout_known: false,
            index,
            source_record_id: format!("line-{line}"),
            reported_usage: reported_usage(used, api.as_deref()),
            target: ModelTarget {
                provider: Some("github-copilot".into()),
                model,
                api,
            },
            stop_reason: Some(if aggregate {
                "compaction-aggregate".into()
            } else {
                "compaction-call".into()
            }),
            timestamps: CallTimestamps {
                started_at_ms,
                recorded_at_ms: at,
            },
            context_item_ids: summarised
                .iter()
                .map(|item| self.items[*item].id.clone())
                .collect(),
            tool_calls_after: Vec::new(),
            compaction_before: self.next_compaction.take(),
        });
        Some(index)
    }

    fn finish(
        self,
        id: String,
        working_directory: Option<String>,
        source: SourceDescriptor,
    ) -> NormalizedSession {
        let Self {
            mut items,
            calls,
            compactions,
            ..
        } = self;
        for item in &mut items {
            if item.label.is_empty() {
                item.label = assistant_label(&item.payload);
            }
        }
        NormalizedSession {
            last_activity_ms: self.last_activity_ms,
            prompt_records: self.prompt_records,
            turns: self.user_turns.finish(),
            id,
            source,
            title: None,
            working_directory,
            context_items: items,
            model_calls: calls,
            compactions,
            lineage: Vec::new(),
        }
        .finish_reconstruction()
    }
}

/// The API a call used, from the endpoint its usage record names.
fn api(usage: &Value) -> Option<String> {
    match usage.get("apiEndpoint").and_then(Value::as_str)? {
        "/responses" | "ws:/responses" => Some("openai-responses".into()),
        "/v1/messages" => Some("anthropic-messages".into()),
        "/chat/completions" => Some("openai-completions".into()),
        _ => None,
    }
}

/// The US dollar value of a Copilot credit, as for VS Code Copilot (see
/// `vscode_copilot::reconstruct::CREDIT_USD`). The charge is recorded in billionths of a
/// credit.
const CREDIT_USD: f64 = 0.01;

fn nano_aiu_usd(value: Option<&Value>) -> Option<f64> {
    let nano = value?.as_f64()?;
    (nano.is_finite() && nano >= 0.0).then(|| nano / 1e9 * CREDIT_USD)
}

/// `inputTokens` is the whole input, including cache reads and writes. For the Responses
/// API, `outputTokens` includes reasoning; for the others it is not known.
fn reported_usage(usage: &Value, api: Option<&str>) -> ReportedUsage {
    let cache_read = count(usage, "cacheReadTokens");
    let cache_write = count(usage, "cacheWriteTokens");
    let input = count(usage, "inputTokens").and_then(|input| {
        input
            .checked_sub(cache_read.unwrap_or(0))?
            .checked_sub(cache_write.unwrap_or(0))
    });
    let output = count(usage, "outputTokens");
    ReportedUsage {
        placeholder: None,
        input,
        input_total: None,
        output,
        recorded_output: output,
        output_reasoning_relationship: match api {
            Some("openai-responses") if output.is_some() => {
                OutputReasoningRelationship::IncludesReasoning
            }
            _ => OutputReasoningRelationship::Unknown,
        },
        cache_read: input.map(|_| cache_read.unwrap_or(0)),
        cache_write: input.map(|_| cache_write.unwrap_or(0)),
        cache_write_1h: None,
        reasoning: count(usage, "reasoningTokens"),
        total_tokens: None,
        cost: reported_cost(usage),
    }
}

/// Token detail rates are in nano-AIU per batch, not dollars per token.
fn reported_cost(usage: &Value) -> ReportedCost {
    let component = |kind: &str| -> Option<f64> {
        let details = usage.pointer("/copilotUsage/tokenDetails")?.as_array()?;
        let mut total = 0.0;
        for detail in details
            .iter()
            .filter(|d| d.get("tokenType").and_then(Value::as_str) == Some(kind))
        {
            let tokens = detail.get("tokenCount")?.as_f64()?;
            let rate = detail.get("costPerBatch")?.as_f64()?;
            let batch = detail.get("batchSize")?.as_f64()?;
            if !tokens.is_finite()
                || tokens < 0.0
                || !rate.is_finite()
                || rate < 0.0
                || !batch.is_finite()
                || batch <= 0.0
            {
                return None;
            }
            total += tokens * rate / batch;
        }
        nano_aiu_usd(Some(&Value::from(total)))
    };
    ReportedCost {
        input: component("input"),
        cache_read: component("cache_read"),
        cache_write: component("cache_write"),
        output: component("output"),
        total: nano_aiu_usd(usage.pointer("/copilotUsage/totalNanoAiu")),
    }
}

/// Who an event belongs to.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(super) enum Origin {
    Main,
    /// A subagent's event carries its `agentId`, and its calls a `parentToolCallId`.
    Subagent,
    /// A replay checkpoint repeats earlier history.
    Checkpoint,
}

pub(super) fn origin(record: &Value) -> Origin {
    let present = |value: Option<&Value>| value.is_some_and(|value| !value.is_null());
    if record.get("checkpoint").and_then(Value::as_bool) == Some(true) {
        Origin::Checkpoint
    } else if present(record.get("agentId")) || present(record.pointer("/data/parentToolCallId")) {
        Origin::Subagent
    } else {
        Origin::Main
    }
}

fn item(
    id: String,
    kind: ContextItemKind,
    label: String,
    payload: TokenizationPayload,
    bytes: u64,
) -> NormalizedContextItem {
    NormalizedContextItem {
        id: id.into(),
        kind,
        label,
        source_record_id: None,
        source_tool_call_id: None,
        metadata: BTreeMap::new(),
        serialized_size_bytes: bytes,
        payload,
        presence: Vec::new(),
    }
}

fn timestamp_ms(record: &Value) -> Option<i64> {
    record
        .get("timestamp")
        .and_then(Value::as_str)
        .and_then(|timestamp| chrono::DateTime::parse_from_rfc3339(timestamp).ok())
        .map(|timestamp| timestamp.timestamp_millis())
}

pub(super) fn tool_action(name: &str, arguments: &Value) -> Option<ToolAction> {
    let path = || Some(arguments.get("path")?.as_str()?.to_owned());
    match name {
        "bash" | "powershell" => Some(ToolAction::Shell {
            command: arguments.get("command")?.as_str()?.to_owned(),
        }),
        "view" => Some(ToolAction::ReadFile { path: path()? }),
        "edit" | "create" => Some(ToolAction::EditFile { path: path()? }),
        "apply_patch" => arguments.as_str()?.lines().find_map(|line| {
            ["*** Update File: ", "*** Add File: ", "*** Delete File: "]
                .iter()
                .find_map(|prefix| line.strip_prefix(prefix))
                .map(|path| ToolAction::EditFile {
                    path: path.to_owned(),
                })
        }),
        _ => None,
    }
}

fn tool_result_label(name: &str, arguments: &Value, working_directory: Option<&str>) -> String {
    let argument = |key: &str| {
        arguments
            .get(key)
            .and_then(Value::as_str)
            .and_then(first_nonempty_line)
    };
    let path = |path: &str| bounded_label(&display_path_argument(path, working_directory));
    let detail = match tool_action(name, arguments) {
        Some(ToolAction::Shell { command }) => first_nonempty_line(&command),
        Some(ToolAction::EditFile { path: file }) if name == "apply_patch" => Some(path(&file)),
        Some(ToolAction::ReadFile { path: file } | ToolAction::EditFile { path: file }) => {
            first_nonempty_line(&file).map(|value| path(&value))
        }
        None if name == "skill" => argument("skill"),
        None if matches!(name, "grep" | "glob") => argument("pattern"),
        None => None,
    }
    .filter(|detail| !detail.is_empty());
    let name = bounded_label(name);
    match (name.is_empty(), detail) {
        (true, _) => "Tool result".into(),
        (false, Some(detail)) => format!("{name} result · {detail}"),
        (false, None) => format!("{name} result"),
    }
}
