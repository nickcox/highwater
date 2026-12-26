//! See docs/sources/codex.md for the reconstruction rules.

use crate::{
    claude_code::reconstruct::assistant_label,
    domain::label::{bounded_label, display_path_argument, first_nonempty_line},
    domain::{prompt::PromptRecord, *},
};
use serde_json::Value;
use std::{
    collections::{BTreeSet, HashMap, HashSet},
    sync::Arc,
};

#[cfg(test)]
mod repeated_usage_tests;
mod usage;

pub(crate) struct Reconstruction {
    pub session: NormalizedSession,
    pub limitations: BTreeSet<Limitation>,
    pub records: usize,
}

struct OpenResponse {
    call: usize,
    item: Option<usize>,
    has_reasoning: bool,
    /// An input item (such as a tool output) was recorded after the response's own items.
    /// Another output item then starts a new call.
    after_input: bool,
    starts_turn: bool,
}

struct TurnStart {
    id: String,
    evidence: usage::Evidence,
    first_call: usize,
    prompt: Option<String>,
    started_at_ms: Option<i64>,
    latest_at_ms: Option<i64>,
}

#[derive(Default)]
struct State {
    track_context: bool,
    last_activity_ms: Option<i64>,
    prompt_records: Vec<PromptRecord>,
    pending_turn: Option<TurnStart>,
    prompt_reader: super::prompt::Reader,
    turns: Vec<RecordedTurn>,
    working_directory: Option<String>,
    model: Option<String>,
    version: Option<String>,
    items: Vec<NormalizedContextItem>,
    item_indexes: HashMap<Arc<str>, usize>,
    active: Vec<usize>,
    /// The system prompt and tool definitions at the front of `active`. Compaction only
    /// replaces the conversation after them.
    loadout: usize,
    /// Each input item's recorded JSON, to find the items a compaction keeps.
    recorded: HashMap<String, usize>,
    calls: Vec<NormalizedModelCall>,
    open: Option<OpenResponse>,
    turn_thinking: Vec<usize>,
    tool_calls: HashMap<String, (String, String)>,
    compactions: Vec<NormalizedCompaction>,
    next_compaction: Option<String>,
    limitations: BTreeSet<Limitation>,
    turn_start: usize,
    turn_has_call: bool,
}

#[cfg(test)]
pub(super) fn reconstruct(text: &str, fallback_id: &str) -> Result<Reconstruction, SourceError> {
    replay(text, fallback_id, true)
}

/// Split only on `\n` because records can contain U+2028. Ignore an invalid final line without `\n`
/// because Codex may still be writing it.
pub(super) fn replay(
    text: &str,
    fallback_id: &str,
    track_context: bool,
) -> Result<Reconstruction, SourceError> {
    let mut state = State {
        track_context,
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
    state.close_response();
    let working_directory = state.working_directory.clone();
    let thread_id = state
        .prompt_reader
        .thread_id
        .clone()
        .unwrap_or_else(|| fallback_id.to_owned());
    let version = state
        .version
        .clone()
        .unwrap_or_else(|| "unknown".to_owned());
    Ok(Reconstruction {
        limitations: std::mem::take(&mut state.limitations),
        session: state.finish(
            thread_id,
            working_directory,
            SourceDescriptor {
                kind: Harness::Codex,
                version,
                cost_basis: CostBasis::Unknown,
            },
        ),
        records,
    })
}

pub(super) fn text(value: &Value, key: &str) -> Option<String> {
    value
        .get(key)
        .and_then(Value::as_str)
        .filter(|text| !text.is_empty())
        .map(str::to_owned)
}

impl State {
    fn apply(&mut self, line: usize, record: &Value) {
        let at = timestamp_ms(record);
        self.prompt_records
            .extend(self.prompt_reader.record(record, at));
        if let Some(turn) = self.pending_turn.as_mut() {
            turn.latest_at_ms = at.or(turn.latest_at_ms);
        }
        let payload = record.get("payload").unwrap_or(&Value::Null);
        let kind = payload.get("type").and_then(Value::as_str).unwrap_or("");
        let record_type = record.get("type").and_then(Value::as_str);
        if matches!(record_type, Some("response_item" | "compacted"))
            || (record_type == Some("event_msg")
                && matches!(
                    kind,
                    "task_started"
                        | "task_complete"
                        | "turn_aborted"
                        | "user_message"
                        | "agent_message"
                        | "token_count"
                ))
        {
            self.last_activity_ms = self.last_activity_ms.max(at);
        }
        if let Some(turn) = &mut self.pending_turn {
            if self.prompt_reader.inherited
                || matches!(record_type, Some("session_meta" | "compacted"))
                || (record_type == Some("event_msg")
                    && matches!(
                        kind,
                        "thread_rolled_back"
                            | "context_compacted"
                            | "task_complete"
                            | "turn_aborted"
                    ))
                || (record_type == Some("token_usage_record") && self.open.is_none())
            {
                turn.evidence = usage::Evidence::default();
            } else if record_type == Some("token_usage_record") {
                turn.evidence.record(payload, &turn.id);
            }
        }
        match record_type {
            Some("session_meta") => self.apply_meta(payload),
            Some("turn_context") => {
                self.model = text(payload, "model").or(self.model.take());
                if let Some(cwd) = text(payload, "cwd") {
                    self.working_directory.get_or_insert(cwd);
                }
            }
            Some("event_msg") => match kind {
                "task_started" => {
                    self.end_turn();
                    self.turn_start = self.items.len();
                    self.turn_has_call = false;
                    self.pending_turn = text(payload, "turn_id").map(|id| TurnStart {
                        id,
                        evidence: usage::Evidence::default(),
                        first_call: self.calls.len(),
                        prompt: None,
                        started_at_ms: at,
                        latest_at_ms: at,
                    });
                }
                "user_message" => {
                    if let Some(turn) = self.pending_turn.as_mut() {
                        if turn.prompt.is_none() {
                            turn.prompt = payload
                                .get("message")
                                .and_then(Value::as_str)
                                .and_then(crate::domain::label::user_message_line);
                        }
                    }
                }
                "task_complete" | "turn_aborted" => {
                    self.record_turn(payload, kind, at);
                }
                "token_count" => self.apply_usage(payload),
                _ => {}
            },
            Some("response_item") => self.apply_item(line, record, payload, kind),
            Some("compacted") => self.apply_compaction(line, record, payload),
            _ => {}
        }
    }

    fn record_turn(&mut self, payload: &Value, kind: &str, ended_at_ms: Option<i64>) {
        if !self.pending_turn.as_ref().is_some_and(|turn| {
            payload.get("turn_id").and_then(Value::as_str) == Some(turn.id.as_str())
        }) {
            return;
        }
        let Some(turn) = self.pending_turn.take() else {
            return;
        };
        let status = if kind == "turn_aborted" {
            TurnStatus::Interrupted
        } else if payload.get("error").is_some_and(|error| !error.is_null()) {
            TurnStatus::Failed
        } else {
            TurnStatus::Completed
        };
        let (duration_ms, estimated) = match payload.get("duration_ms") {
            Some(recorded) => (recorded.as_u64().and_then(turn_duration_ms), false),
            None => {
                let elapsed = ended_at_ms
                    .zip(turn.started_at_ms)
                    .and_then(|(end, start)| elapsed_turn_ms(start, end));
                (elapsed, elapsed.is_some())
            }
        };
        self.push_turn(turn, duration_ms, estimated, status);
    }

    fn push_turn(
        &mut self,
        turn: TurnStart,
        duration_ms: Option<u64>,
        duration_estimated: bool,
        status: TurnStatus,
    ) {
        let first_call = turn.first_call;
        if !self.track_context || first_call == self.calls.len() {
            return;
        }
        let prompt = turn.prompt.clone().or_else(|| {
            self.items[self.turn_start..]
                .iter()
                .find(|item| item.kind == ContextItemKind::UserMessage)
                .and_then(|item| item.label.strip_prefix("User · "))
                .map(str::to_owned)
        });
        let starter = if prompt.is_none() {
            Some(
                if self.calls[first_call].stop_reason.as_deref() == Some("compaction-call") {
                    "compaction"
                } else {
                    "heartbeat"
                }
                .into(),
            )
        } else {
            None
        };
        let prompt_item_id = self.items[self.turn_start..]
            .iter()
            .find(|item| item.kind == ContextItemKind::UserMessage)
            .map(|item| item.id.to_string());
        self.turns.push(RecordedTurn {
            prompt_is_typed: false,
            prompt_item_id,
            starter,
            first_call: first_call + 1,
            last_call: self.calls.len(),
            prompt,
            duration_ms,
            duration_estimated,
            status: Some(status),
            combined_calls: self.calls[first_call..].iter().any(|call| {
                matches!(
                    call.stop_reason.as_deref(),
                    Some("web-search-aggregate" | "compaction-aggregate")
                )
            }),
        });
    }

    fn add(&mut self, item: NormalizedContextItem) -> usize {
        if let Some(index) = self.item_indexes.get(&item.id) {
            return *index;
        }
        let index = self.items.len();
        self.item_indexes.insert(item.id.clone(), index);
        self.items.push(item);
        index
    }

    fn insert(&mut self, item: NormalizedContextItem) -> usize {
        let index = self.add(item);
        if !self.active.contains(&index) {
            self.active.push(index);
        }
        index
    }

    fn apply_meta(&mut self, meta: &Value) {
        if !self.prompt_reader.apply_meta(meta) {
            return;
        }
        self.version = text(meta, "cli_version");
        self.working_directory = text(meta, "cwd");
        if !self.track_context {
            return;
        }
        if let Some(instructions) = meta
            .get("base_instructions")
            .and_then(|instructions| text(instructions, "text"))
        {
            let bytes = instructions.len() as u64;
            self.insert(item(
                "codex:system".into(),
                ContextItemKind::System,
                "System prompt".into(),
                TokenizationPayload::SystemPrompt {
                    text: instructions,
                    complete: true,
                },
                bytes,
            ));
        }
        // App tools come as namespaces of functions, or as single functions.
        let mut tools = Vec::new();
        for entry in meta
            .get("dynamic_tools")
            .and_then(Value::as_array)
            .into_iter()
            .flatten()
        {
            match entry.get("tools").and_then(Value::as_array) {
                Some(members) => {
                    let namespace = text(entry, "name");
                    for member in members {
                        let name = text(member, "name").unwrap_or_default();
                        let name = match &namespace {
                            Some(namespace) => format!("{namespace}.{name}"),
                            None => name,
                        };
                        tools.push((name, member));
                    }
                }
                None => tools.push((text(entry, "name").unwrap_or_default(), entry)),
            }
        }
        for (name, definition) in tools {
            let definition = definition.to_string();
            let bytes = definition.len() as u64;
            let mut tool = item(
                format!("codex:tool-definition:{name}"),
                ContextItemKind::ToolDefinition,
                format!("{} definition", bounded_label(&name)),
                TokenizationPayload::ToolDefinition {
                    text: definition,
                    complete: true,
                },
                bytes,
            );
            tool.metadata.insert("toolName".into(), name);
            self.insert(tool);
        }
        self.loadout = self.active.len();
    }

    fn end_turn(&mut self) {
        self.close_response();
        let ending: HashSet<usize> = self.turn_thinking.drain(..).collect();
        self.active.retain(|item| !ending.contains(item));
    }

    fn apply_item(&mut self, line: usize, record: &Value, payload: &Value, kind: &str) {
        if self.prompt_reader.inherited {
            if self.track_context {
                self.apply_inherited_item(line, payload, kind);
            }
            return;
        }
        match kind {
            "reasoning" => {
                self.response(line, record).has_reasoning = true;
            }
            "message" if payload.get("role").and_then(Value::as_str) == Some("assistant") => {
                if let Some(item) = self.response(line, record).item {
                    let text = output_text(payload);
                    if !text.is_empty() {
                        self.push_block(item, AssistantContentBlock::Text(text));
                    }
                }
            }
            "function_call" | "custom_tool_call" | "web_search_call" | "tool_search_call" => {
                let open = self.response(line, record);
                let (call, item) = (open.call, open.item);
                // OpenAI runs a web search inside the response, with further model steps, and
                // reports the usage of every step together.
                if kind == "web_search_call" {
                    self.calls[call].stop_reason = Some("web-search-aggregate".into());
                }
                let Some(item) = item else { return };
                let (id, name, arguments) = tool_call(payload, kind);
                self.calls[call].tool_calls_after.push(NormalizedToolCall {
                    id: id.clone(),
                    name: name.clone(),
                    failed: false,
                    action: tool_action(&name, &arguments),
                });
                self.tool_calls
                    .insert(id.clone(), (name.clone(), arguments.clone()));
                self.push_block(
                    item,
                    AssistantContentBlock::ToolCall {
                        id,
                        name,
                        arguments,
                    },
                );
            }
            "message"
            | "function_call_output"
            | "custom_tool_call_output"
            | "tool_search_output"
            | "agent_message" => {
                if let Some(open) = &mut self.open {
                    open.after_input = true;
                }
                if self.track_context {
                    if let Some(item) = self.input_item(format!("codex:item:{line}"), payload, kind)
                    {
                        if let TokenizationPayload::ToolResult {
                            tool_call_id,
                            is_error: true,
                            ..
                        } = &item.payload
                        {
                            if let Some(tool) = self
                                .calls
                                .iter_mut()
                                .rev()
                                .flat_map(|call| &mut call.tool_calls_after)
                                .find(|tool| !tool.id.is_empty() && tool.id == *tool_call_id)
                            {
                                tool.failed = true;
                            }
                        }
                        let index = self.insert(item);
                        self.recorded.insert(payload.to_string(), index);
                    }
                }
            }
            _ => {
                self.limitations.insert(Limitation::UnsupportedContent);
            }
        }
    }

    /// Inherited responses provide context but are not calls by this thread. Their reasoning is
    /// left out because it does not outlast the parent's turn.
    fn apply_inherited_item(&mut self, line: usize, payload: &Value, kind: &str) {
        let id = format!("codex:item:{line}");
        let block = match kind {
            "reasoning" => return,
            "message" if payload.get("role").and_then(Value::as_str) == Some("assistant") => {
                AssistantContentBlock::Text(output_text(payload))
            }
            "function_call" | "custom_tool_call" | "web_search_call" | "tool_search_call" => {
                let (call_id, name, arguments) = tool_call(payload, kind);
                self.tool_calls
                    .insert(call_id.clone(), (name.clone(), arguments.clone()));
                AssistantContentBlock::ToolCall {
                    id: call_id,
                    name,
                    arguments,
                }
            }
            _ => {
                if let Some(mut item) = self.input_item(id, payload, kind) {
                    item.metadata.insert("inherited".into(), "true".into());
                    let index = self.insert(item);
                    self.recorded.insert(payload.to_string(), index);
                } else {
                    self.limitations.insert(Limitation::UnsupportedContent);
                }
                return;
            }
        };
        let bytes = payload.to_string().len() as u64;
        let mut response = item(
            id,
            ContextItemKind::AssistantMessage,
            String::new(),
            TokenizationPayload::AssistantMessage {
                blocks: vec![block],
                source_provider: Some("openai".into()),
                source_model: self.model.clone(),
                source_api: Some("openai-responses".into()),
                thinking_reported: false,
            },
            bytes,
        );
        response.metadata.insert("inherited".into(), "true".into());
        self.insert(response);
    }

    fn response(&mut self, line: usize, record: &Value) -> &mut OpenResponse {
        if self.open.as_ref().is_some_and(|open| open.after_input) {
            // The previous response ended without a measurement.
            if let Some(turn) = &mut self.pending_turn {
                turn.evidence = usage::Evidence::default();
            }
            self.close_response();
        }
        if self.open.is_none() {
            let index = self.calls.len() + 1;
            let context_item_ids = self.context_item_ids(index);
            self.calls.push(NormalizedModelCall {
                retried: false,
                tool_loadout_known: false,
                index,
                source_record_id: format!("line-{line}"),
                target: ModelTarget {
                    provider: Some("openai".into()),
                    model: self.model.clone(),
                    api: Some("openai-responses".into()),
                },
                reported_usage: ReportedUsage::default(),
                stop_reason: None,
                timestamps: CallTimestamps {
                    started_at_ms: None,
                    recorded_at_ms: timestamp_ms(record),
                },
                context_item_ids,
                tool_calls_after: Vec::new(),
                compaction_before: self.next_compaction.take(),
            });
            let item = self.track_context.then(|| {
                self.insert(item(
                    format!("codex:response:{line}"),
                    ContextItemKind::AssistantMessage,
                    String::new(),
                    TokenizationPayload::AssistantMessage {
                        blocks: Vec::new(),
                        source_provider: Some("openai".into()),
                        source_model: self.model.clone(),
                        source_api: Some("openai-responses".into()),
                        thinking_reported: false,
                    },
                    0,
                ))
            });
            self.open = Some(OpenResponse {
                call: index - 1,
                item,
                has_reasoning: false,
                after_input: false,
                starts_turn: !self.turn_has_call,
            });
            self.turn_has_call = true;
        }
        self.open.as_mut().expect("a response is open")
    }

    fn push_block(&mut self, item: usize, block: AssistantContentBlock) {
        if let TokenizationPayload::AssistantMessage { blocks, .. } = &mut self.items[item].payload
        {
            blocks.push(block);
        }
    }

    /// `token_count` follows each response. One with no input or output, such as the one
    /// written after a compaction, is not a call.
    fn apply_usage(&mut self, payload: &Value) {
        let usage = &payload["info"]["last_token_usage"];
        let count = |key: &str| usage.get(key).and_then(Value::as_u64);
        let Some(open) = self.open.as_ref().filter(|_| {
            !self.prompt_reader.inherited
                && (count("input_tokens").unwrap_or(0) > 0
                    || count("output_tokens").unwrap_or(0) > 0)
        }) else {
            if let Some(turn) = &mut self.pending_turn {
                turn.evidence = usage::Evidence::default();
            }
            return;
        };
        let (call, starts_turn) = (open.call, open.starts_turn);
        let repeated = self.pending_turn.as_mut().is_some_and(|turn| {
            if self.calls[call].stop_reason.is_some() {
                // A combined web response is not an ordinary measurement.
                turn.evidence = usage::Evidence::default();
                return false;
            }
            turn.evidence.repeated(&payload["info"])
        });
        // A repeat still ends this response, but its counts belong to the previous call.
        if !repeated {
            self.calls[call].reported_usage = reported_usage(usage);
            self.check_reported_input(call, starts_turn);
        }
        self.close_response();
    }

    /// Codex does not record two things that change what a call is sent: how much of its
    /// parent's history a forked or spawned thread is given, and a context reset without a
    /// compaction. Both show when a call's reported input is under half its calculated
    /// context, which is judged here from text length (characters ÷ 4), enough for a gap
    /// that size.
    fn check_reported_input(&mut self, call: usize, starts_turn: bool) {
        let usage = &self.calls[call].reported_usage;
        let (Some(input), Some(read), Some(write)) =
            (usage.input, usage.cache_read, usage.cache_write)
        else {
            return;
        };
        let reported = input + read + write;
        let context: Vec<usize> = self.calls[call]
            .context_item_ids
            .iter()
            .filter_map(|id| self.item_indexes.get(id).copied())
            .collect();
        let size = |indexes: &[usize], items: &[NormalizedContextItem]| -> u64 {
            indexes
                .iter()
                .map(|index| rough_tokens(&items[*index].payload))
                .sum()
        };
        if reported.saturating_mul(2) >= size(&context, &self.items) {
            return;
        }
        let inherited: Vec<usize> = context
            .iter()
            .copied()
            .filter(|index| self.items[*index].metadata.contains_key("inherited"))
            .collect();
        if call == 0 && !inherited.is_empty() {
            // The thread was given only its parent's latest turns, or none: the oldest
            // inherited items go until the context fits the reported input.
            let mut total = size(&context, &self.items);
            let mut unsent = Vec::new();
            for index in inherited {
                if total <= reported {
                    break;
                }
                total = total.saturating_sub(rough_tokens(&self.items[index].payload));
                unsent.push(index);
            }
            self.leave_out(call, &unsent);
            self.limitations.insert(Limitation::InferredUnsentHistory);
        } else if starts_turn && call > 0 && self.calls[call].compaction_before.is_none() {
            let loadout: HashSet<usize> = self.active[..self.loadout].iter().copied().collect();
            let earlier: Vec<usize> = context
                .iter()
                .copied()
                .filter(|index| !loadout.contains(index) && *index < self.turn_start)
                .collect();
            if earlier.is_empty() {
                return;
            }
            self.leave_out(call, &earlier);
            let summary = self.summary_item(
                format!("codex:reset:{}", self.calls[call].source_record_id),
                "Context reset · inferred from usage",
            );
            let index = call + 1;
            self.items[summary].extend_presence(index);
            let summary_id = &self.items[summary].id;
            self.calls[call]
                .context_item_ids
                .insert(self.loadout, summary_id.clone());
            let summary_id = summary_id.to_string();
            self.active.insert(self.loadout, summary);
            self.calls[call].compaction_before = Some(summary_id.clone());
            self.compactions.push(NormalizedCompaction {
                before_model_call: index,
                source_item_ids: earlier
                    .iter()
                    .map(|index| self.items[*index].id.to_string())
                    .collect(),
                retained_item_ids: Vec::new(),
                id: summary_id.clone(),
                summary_item_id: summary_id,
                tokens_before: None,
                details: CompactionDetails::default(),
            });
            self.limitations.insert(Limitation::InferredContextReset);
        }
    }

    fn leave_out(&mut self, call: usize, indexes: &[usize]) {
        let leaving: HashSet<usize> = indexes.iter().copied().collect();
        let ids: HashSet<&str> = indexes
            .iter()
            .map(|index| self.items[*index].id.as_ref())
            .collect();
        self.calls[call]
            .context_item_ids
            .retain(|id| !ids.contains(id.as_ref()));
        for index in indexes {
            self.items[*index].remove_latest_presence(call + 1);
        }
        self.active.retain(|index| !leaving.contains(index));
        self.turn_thinking.retain(|index| !leaving.contains(index));
    }

    /// The response's reasoning is sent back with the rest of its turn's calls. Its text is
    /// encrypted, so its size is the response's reported reasoning tokens.
    fn close_response(&mut self) {
        let Some(open) = self.open.take() else {
            return;
        };
        let tokens = self.calls[open.call]
            .reported_usage
            .reasoning
            .filter(|tokens| *tokens > 0);
        let (Some(item), true, Some(tokens)) = (open.item, open.has_reasoning, tokens) else {
            return;
        };
        if let TokenizationPayload::AssistantMessage {
            thinking_reported, ..
        } = &mut self.items[item].payload
        {
            *thinking_reported = true;
        }
        let model = self.calls[open.call]
            .target
            .model
            .clone()
            .unwrap_or_default();
        let keeps = keeps_prior_reasoning(&model);
        let thinking = NormalizedContextItem::reported_thinking(
            format!("codex:thinking:{}", self.calls[open.call].source_record_id),
            None,
            tokens,
            model,
        );
        let index = self.items.len();
        self.item_indexes.insert(thinking.id.clone(), index);
        self.items.push(thinking);
        if let Some(position) = self.active.iter().position(|active| *active == item) {
            self.active.insert(position, index);
            if !keeps {
                self.turn_thinking.push(index);
            }
        }
    }

    fn input_item(&self, id: String, payload: &Value, kind: &str) -> Option<NormalizedContextItem> {
        let bytes = payload.to_string().len() as u64;
        match kind {
            "message" => {
                let role = payload.get("role").and_then(Value::as_str).unwrap_or("");
                let content = message_content(payload.get("content"));
                let first_line = content.parts.iter().find_map(|part| match part {
                    ContentPart::Text(text) => crate::domain::label::user_message_line(text),
                    _ => None,
                });
                let harness = Some(role)
                    .filter(|role| *role != "assistant")
                    .and_then(|role| harness_label(role, first_line.as_deref()));
                let (kind, label, payload) = match harness {
                    Some(label) => (
                        ContextItemKind::CustomMessage,
                        label,
                        TokenizationPayload::CustomMessage(content),
                    ),
                    None if role == "assistant" => (
                        ContextItemKind::AssistantMessage,
                        String::new(),
                        TokenizationPayload::AssistantMessage {
                            blocks: vec![AssistantContentBlock::Text(content_text(&content))],
                            source_provider: Some("openai".into()),
                            source_model: self.model.clone(),
                            source_api: Some("openai-responses".into()),
                            thinking_reported: false,
                        },
                    ),
                    None => (
                        ContextItemKind::UserMessage,
                        match first_line {
                            Some(line) => format!("User · {line}"),
                            None if has_image(&content) => "User · Image".into(),
                            None => "User message".into(),
                        },
                        TokenizationPayload::UserMessage(content),
                    ),
                };
                let mut item = item(id, kind, label, payload, bytes);
                if self.prompt_reader.guardian && item.kind == ContextItemKind::UserMessage {
                    item.metadata.insert("sentBy".into(), "harness".into());
                    item.metadata
                        .insert("turnStarter".into(), "guardianReview".into());
                }
                Some(item)
            }
            "function_call_output" | "custom_tool_call_output" | "tool_search_output" => {
                let call_id = text(payload, "call_id").unwrap_or_default();
                let (name, arguments) =
                    self.tool_calls.get(&call_id).cloned().unwrap_or_else(|| {
                        let name = if kind == "tool_search_output" {
                            "tool_search"
                        } else {
                            ""
                        };
                        (name.to_owned(), String::new())
                    });
                let output = payload.get("output").or_else(|| payload.get("tools"));
                let content = match output {
                    Some(Value::String(text)) => MessageContent::text(text.clone()),
                    Some(Value::Array(_)) if kind != "tool_search_output" => {
                        message_content(output)
                    }
                    Some(other) => MessageContent::text(other.to_string()),
                    None => MessageContent::empty(),
                };
                let is_error = tool_output_failed(&content);
                let mut result = item(
                    id,
                    ContextItemKind::ToolResult,
                    tool_result_label(&name, &arguments, self.working_directory.as_deref()),
                    TokenizationPayload::ToolResult {
                        tool_call_id: call_id.clone(),
                        tool_name: name.clone(),
                        content,
                        is_error,
                    },
                    bytes,
                );
                result.source_tool_call_id = Some(call_id);
                if !name.is_empty() {
                    result.metadata.insert("toolName".into(), name);
                }
                Some(result)
            }
            "agent_message" => {
                let content = message_content(payload.get("content"));
                let label = content_first_line(&content)
                    .map_or_else(|| "Agent message".into(), |line| format!("Agent · {line}"));
                Some(item(
                    id,
                    ContextItemKind::CustomMessage,
                    label,
                    TokenizationPayload::CustomMessage(content),
                    bytes,
                ))
            }
            _ => None,
        }
    }

    /// `replacement_history` is the whole conversation after the compaction. Items it
    /// repeats exactly are retained; the encrypted `compaction` item is the summary.
    fn apply_compaction(&mut self, line: usize, record: &Value, payload: &Value) {
        self.close_response();
        let summary_call = if self.prompt_reader.inherited {
            None
        } else {
            self.compaction_call(line, record, payload)
        };
        if summary_call.is_none() {
            self.limitations.insert(Limitation::MissingCompactionUsage);
        }
        if !self.track_context {
            return;
        }
        let replacement = payload
            .get("replacement_history")
            .and_then(Value::as_array)
            .map(Vec::as_slice)
            .unwrap_or_default();
        let previous: Vec<usize> = self.active.split_off(self.loadout);
        let current: HashSet<usize> = previous.iter().copied().collect();
        let mut kept = Vec::new();
        let mut retained = Vec::new();
        let mut summary = None;
        for (position, entry) in replacement.iter().enumerate() {
            let kind = entry.get("type").and_then(Value::as_str).unwrap_or("");
            if kind == "compaction" {
                let index = self.summary_item(
                    format!("codex:summary:{line}:{position}"),
                    "Compaction summary · encrypted",
                );
                summary.get_or_insert(index);
                kept.push(index);
                continue;
            }
            if let Some(index) = self
                .recorded
                .get(&entry.to_string())
                .copied()
                .filter(|index| current.contains(index) && !kept.contains(index))
            {
                retained.push(index);
                kept.push(index);
                continue;
            }
            match self.input_item(format!("codex:compaction:{line}:{position}"), entry, kind) {
                Some(item) => {
                    let index = self.add(item);
                    self.recorded.insert(entry.to_string(), index);
                    kept.push(index);
                }
                None => {
                    self.limitations.insert(Limitation::UnsupportedContent);
                }
            }
        }
        // Without a summary of its own, a compaction straight after another (with no call
        // between them) finishes that one: Codex can record the empty history of a new
        // context window and then the history it starts with. Otherwise what the compaction
        // kept is not known, and a summary stands in for it.
        let pending = self.next_compaction.as_ref().and_then(|id| {
            let index = *self.item_indexes.get(id.as_str())?;
            current.contains(&index).then_some(index)
        });
        let merged = summary.is_none() && pending.is_some();
        if merged {
            kept.insert(0, pending.expect("checked above"));
        } else if summary.is_none() {
            self.limitations
                .insert(Limitation::UnverifiedCompactionRetention);
            let index = self.summary_item(
                format!("codex:summary:{line}"),
                "Compaction summary · encrypted",
            );
            summary = Some(index);
            kept.push(index);
        }
        self.active.extend(&kept);
        self.turn_thinking.clear();
        let kept: HashSet<usize> = kept.into_iter().collect();
        let source_item_ids: Vec<String> = previous
            .iter()
            .filter(|index| !kept.contains(index))
            .map(|index| self.items[*index].id.to_string())
            .collect();
        let retained_item_ids: Vec<String> = retained
            .iter()
            .map(|index| self.items[*index].id.to_string())
            .collect();
        // A compaction in the parent's history only shapes the context the thread starts with.
        if self.prompt_reader.inherited {
            return;
        }
        if merged {
            if let Some(compaction) = self.compactions.last_mut() {
                compaction.source_item_ids.extend(source_item_ids);
                compaction.retained_item_ids.extend(retained_item_ids);
                compaction.details.summary_call = compaction.details.summary_call.or(summary_call);
            }
            return;
        }
        let summary_id = self.items[summary.expect("set above")].id.to_string();
        self.compactions.push(NormalizedCompaction {
            before_model_call: self.calls.len() + 1,
            source_item_ids,
            retained_item_ids,
            id: summary_id.clone(),
            summary_item_id: summary_id.clone(),
            tokens_before: None,
            details: CompactionDetails {
                rule: Some(CompactionRule::ReplacementHistory),
                summary_call,
                ..CompactionDetails::default()
            },
        });
        self.next_compaction = Some(summary_id);
    }

    /// Codex 0.167 and later record `latest_token_usage_record` for `compaction_response_id`. In
    /// local sessions its input matched the previous input and output plus the later tool output
    /// and a short prompt.
    fn compaction_call(&mut self, line: usize, record: &Value, payload: &Value) -> Option<usize> {
        let response = text(payload, "compaction_response_id")?;
        let usage_record = payload.get("latest_token_usage_record")?;
        if text(usage_record, "response_id").as_deref() != Some(response.as_str()) {
            return None;
        }
        let usage = usage_record.get("usage")?;
        let index = self.calls.len() + 1;
        let context_item_ids = self.context_item_ids(index);
        self.calls.push(NormalizedModelCall {
            retried: false,
            tool_loadout_known: false,
            index,
            source_record_id: format!("line-{line}"),
            target: ModelTarget {
                provider: Some("openai".into()),
                model: self.model.clone(),
                api: Some("openai-responses".into()),
            },
            reported_usage: reported_usage(usage),
            stop_reason: Some("compaction-call".into()),
            timestamps: CallTimestamps {
                started_at_ms: None,
                recorded_at_ms: timestamp_ms(record),
            },
            context_item_ids,
            tool_calls_after: Vec::new(),
            compaction_before: self.next_compaction.take(),
        });
        Some(index)
    }

    fn context_item_ids(&mut self, index: usize) -> Vec<Arc<str>> {
        self.active
            .iter()
            .map(|item| {
                let item = &mut self.items[*item];
                item.extend_presence(index);
                item.id.clone()
            })
            .collect()
    }

    /// The summary is encrypted, so it has no countable text.
    fn summary_item(&mut self, id: String, label: &str) -> usize {
        self.add(item(
            id,
            ContextItemKind::CompactionSummary,
            label.into(),
            TokenizationPayload::CompactionSummary(String::new()),
            0,
        ))
    }

    fn finish(
        mut self,
        id: String,
        working_directory: Option<String>,
        source: SourceDescriptor,
    ) -> NormalizedSession {
        if let Some(turn) = self.pending_turn.take() {
            let duration = turn
                .latest_at_ms
                .zip(turn.started_at_ms)
                .and_then(|(end, start)| elapsed_turn_ms(start, end));
            self.push_turn(turn, duration, true, TurnStatus::Unfinished);
        }
        let Self {
            mut items,
            calls,
            turns,
            prompt_records,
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
            prompt_records,
            turns,
            id,
            source,
            title: None,
            working_directory,
            context_items: items,
            model_calls: calls,
            compactions,
        }
        .finish_reconstruction()
    }
}

/// A rough size for an item: characters ÷ 4, an image as 1,000 tokens, and reasoning at its
/// reported size. Only used to notice inputs far smaller than the calculated context.
fn rough_tokens(payload: &TokenizationPayload) -> u64 {
    let content = |content: &MessageContent| -> u64 {
        content
            .parts
            .iter()
            .map(|part| match part {
                ContentPart::Text(text) | ContentPart::ToolReference(text) => text.len() as u64 / 4,
                ContentPart::Image(_) => 1_000,
                ContentPart::Unsupported => 0,
            })
            .sum()
    };
    match payload {
        TokenizationPayload::UserMessage(message) | TokenizationPayload::CustomMessage(message) => {
            content(message)
        }
        TokenizationPayload::ToolResult {
            content: message, ..
        } => content(message),
        TokenizationPayload::AssistantMessage { blocks, .. } => blocks
            .iter()
            .map(|block| match block {
                AssistantContentBlock::Text(text) => text.len() as u64 / 4,
                AssistantContentBlock::ToolCall { arguments, .. } => arguments.len() as u64 / 4,
                _ => 0,
            })
            .sum(),
        TokenizationPayload::SystemPrompt { text, .. }
        | TokenizationPayload::ToolDefinition { text, .. }
        | TokenizationPayload::CompactionSummary(text) => text.len() as u64 / 4,
        TokenizationPayload::ReportedThinking { tokens, .. } => *tokens,
        _ => 0,
    }
}

/// Whether a model sends reasoning from earlier turns with later calls. Measured on Codex
/// sessions: GPT-5.5's input falls by the reasoning of the turn before at each new turn, while
/// GPT-5.6 and GPT-6 models' input does not. A model this does not recognise is assumed to
/// behave like the newest ones.
fn keeps_prior_reasoning(model: &str) -> bool {
    let Some(version) = model.strip_prefix("gpt-") else {
        return true;
    };
    let version = version.split('-').next().unwrap_or("");
    let mut parts = version.split('.').map(|part| part.parse::<u32>().ok());
    match (parts.next().flatten(), parts.next().flatten().unwrap_or(0)) {
        (Some(major), minor) => (major, minor) >= (5, 6),
        (None, _) => true,
    }
}

fn item(
    id: String,
    kind: ContextItemKind,
    label: String,
    payload: TokenizationPayload,
    bytes: u64,
) -> NormalizedContextItem {
    let metadata = crate::domain::prompt::bb_harness_metadata(&payload);
    NormalizedContextItem {
        id: id.into(),
        kind,
        label,
        source_record_id: None,
        source_tool_call_id: None,
        metadata,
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

fn output_text(payload: &Value) -> String {
    payload
        .get("content")
        .and_then(Value::as_array)
        .into_iter()
        .flatten()
        .filter_map(|part| part.get("text").and_then(Value::as_str))
        .collect::<Vec<_>>()
        .join("\n")
}

/// Web and tool searches record their request rather than arguments.
fn tool_call(payload: &Value, kind: &str) -> (String, String, String) {
    let id = text(payload, "call_id")
        .or_else(|| text(payload, "id"))
        .unwrap_or_default();
    match kind {
        "function_call" => (
            id,
            text(payload, "name").unwrap_or_default(),
            text(payload, "arguments").unwrap_or_default(),
        ),
        "custom_tool_call" => (
            id,
            text(payload, "name").unwrap_or_default(),
            text(payload, "input").unwrap_or_default(),
        ),
        "web_search_call" => (
            id,
            "web_search".into(),
            payload
                .get("action")
                .map(Value::to_string)
                .unwrap_or_default(),
        ),
        _ => (
            id,
            "tool_search".into(),
            payload
                .get("arguments")
                .map(|arguments| match arguments {
                    Value::String(text) => text.clone(),
                    other => other.to_string(),
                })
                .unwrap_or_default(),
        ),
    }
}

/// Images are recorded as `data:` URLs.
fn message_content(content: Option<&Value>) -> MessageContent {
    let parts = match content {
        Some(Value::String(text)) => vec![ContentPart::Text(text.clone())],
        Some(Value::Array(parts)) => parts
            .iter()
            .map(|part| match part.get("type").and_then(Value::as_str) {
                Some("input_text" | "output_text" | "text") => ContentPart::Text(
                    part.get("text")
                        .and_then(Value::as_str)
                        .unwrap_or_default()
                        .to_owned(),
                ),
                Some("input_image") => image(part),
                _ => ContentPart::Unsupported,
            })
            .collect(),
        _ => Vec::new(),
    };
    MessageContent { parts }
}

fn image(part: &Value) -> ContentPart {
    let url = part.get("image_url").and_then(Value::as_str).unwrap_or("");
    let Some((media_type, data)) = url
        .strip_prefix("data:")
        .and_then(|rest| rest.split_once(";base64,"))
    else {
        return ContentPart::Unsupported;
    };
    ContentPart::Image(ImageDescriptor::from_encoded(Some(media_type), Some(data)))
}

pub(super) fn prompt_text(payload: &Value) -> String {
    let content = &payload["content"];
    content.as_str().map(str::to_owned).unwrap_or_else(|| {
        content
            .as_array()
            .into_iter()
            .flatten()
            .filter(|part| {
                matches!(
                    part["type"].as_str(),
                    Some("input_text" | "output_text" | "text")
                )
            })
            .filter_map(|part| part["text"].as_str())
            .collect::<Vec<_>>()
            .join("\n")
    })
}

fn content_text(content: &MessageContent) -> String {
    content
        .parts
        .iter()
        .filter_map(|part| match part {
            ContentPart::Text(text) => Some(text.as_str()),
            _ => None,
        })
        .collect::<Vec<_>>()
        .join("\n")
}

fn content_first_line(content: &MessageContent) -> Option<String> {
    content.parts.iter().find_map(|part| match part {
        ContentPart::Text(text) => first_nonempty_line(text),
        _ => None,
    })
}

fn has_image(content: &MessageContent) -> bool {
    content
        .parts
        .iter()
        .any(|part| matches!(part, ContentPart::Image(_)))
}

/// Codex records its own instructions and environment details as developer messages or user
/// messages that start with a tag.
pub(super) fn harness_label(role: &str, first_line: Option<&str>) -> Option<String> {
    let line = first_line.unwrap_or("");
    let tag = line
        .strip_prefix('<')
        .and_then(|rest| rest.split_once('>'))
        // Goal continuations carry an attribute: `<codex_internal_context source="goal">`.
        // A person's prompt can open with any other tag that has one.
        .map(|(tag, _)| match tag.split_once(' ') {
            Some((name @ "codex_internal_context", _)) => name,
            _ => tag,
        })
        .filter(|tag| {
            !tag.is_empty()
                && !tag.starts_with('/')
                && tag.chars().all(|character| {
                    character.is_ascii_alphanumeric() || matches!(character, '_' | '-' | ' ')
                })
        });
    if let Some(tag) = tag {
        let words = tag.replace(['_', '-'], " ");
        let mut characters = words.chars();
        let label = characters
            .next()
            .map(|first| first.to_uppercase().chain(characters).collect::<String>())
            .unwrap_or_default();
        return Some(bounded_label(&label));
    }
    if line.starts_with("# AGENTS.md") {
        return Some("AGENTS.md instructions".into());
    }
    match role {
        "developer" if line.is_empty() => Some("Developer message".into()),
        "developer" => Some(format!("Developer · {line}")),
        _ => None,
    }
}

/// Whether a tool's output says it failed. Codex writes the outcome in a header before the
/// `Output:` line: `Process exited with code N` (`exec_command` and `write_stdin`),
/// `Exit code: N` (`apply_patch`) or `Script failed` (`exec`). A tool stopped by the user
/// returns `aborted by user after …`. Only the header is read, so the command's own output
/// cannot match.
pub(super) fn tool_output_failed(content: &MessageContent) -> bool {
    let Some(text) = content.parts.iter().find_map(|part| match part {
        ContentPart::Text(text) => Some(text.as_str()),
        _ => None,
    }) else {
        return false;
    };
    let nonzero = |code: &str| code.trim().parse::<i64>().is_ok_and(|code| code != 0);
    text.lines()
        .take_while(|line| *line != "Output:")
        .take(8)
        .any(|line| {
            line == "Script failed"
                || line.starts_with("aborted by user")
                || line
                    .strip_prefix("Process exited with code ")
                    .or_else(|| line.strip_prefix("Exit code: "))
                    .is_some_and(nonzero)
        })
}

fn tool_action(name: &str, arguments: &str) -> Option<ToolAction> {
    match name {
        "exec_command" => Some(ToolAction::Shell {
            command: serde_json::from_str::<Value>(arguments)
                .ok()?
                .get("cmd")?
                .as_str()?
                .to_owned(),
        }),
        "shell" => Some(ToolAction::Shell {
            command: serde_json::from_str::<Value>(arguments)
                .ok()?
                .get("command")?
                .as_array()?
                .iter()
                .filter_map(Value::as_str)
                .collect::<Vec<_>>()
                .join(" "),
        }),
        "apply_patch" => arguments.lines().find_map(|line| {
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

fn tool_result_label(name: &str, arguments: &str, working_directory: Option<&str>) -> String {
    let path = |path: &str| bounded_label(&display_path_argument(path, working_directory));
    let argument = |key: &str| {
        serde_json::from_str::<Value>(arguments)
            .ok()?
            .get(key)?
            .as_str()
            .and_then(first_nonempty_line)
    };
    let detail = match tool_action(name, arguments) {
        Some(ToolAction::Shell { command }) => first_nonempty_line(&command),
        Some(ToolAction::EditFile { path: file }) => Some(path(&file)),
        _ if name == "view_image" => argument("path").map(|value| path(&value)),
        _ if name == "spawn_agent" => argument("task_name"),
        _ => None,
    }
    .filter(|detail| !detail.is_empty());
    let name = bounded_label(name);
    match (name.is_empty(), detail) {
        (true, _) => "Tool result".into(),
        (false, Some(detail)) => format!("{name} result · {detail}"),
        (false, None) => format!("{name} result"),
    }
}

/// OpenAI counts cached input inside `input_tokens` and reasoning inside `output_tokens`.
fn reported_usage(usage: &Value) -> ReportedUsage {
    let count = |key: &str| {
        usage
            .get(key)
            .and_then(Value::as_u64)
            .filter(|count| *count <= MAX_SAFE_JSON_INTEGER)
    };
    let cache_read = count("cached_input_tokens");
    let cache_write = count("cache_write_input_tokens");
    let inclusive = count("input_tokens");
    let input = inclusive
        .and_then(|input| input.checked_sub(cache_read.unwrap_or(0) + cache_write.unwrap_or(0)));
    let output = count("output_tokens");
    let total_tokens = count("total_tokens");
    let cache_share_input = inclusive.filter(|&total_input| {
        input.is_some()
            && cache_read.is_some()
            && (usage.get("cache_write_input_tokens").is_none() || cache_write == Some(0))
            && (usage.get("output_tokens").is_none() || output.is_some())
            && (usage.get("total_tokens").is_none()
                || total_tokens.is_some_and(|total| {
                    ReportedUsage::consistent_total(total_input, output, total)
                }))
    });
    ReportedUsage {
        cache_share_input,
        combined_rounds: false,
        placeholder: None,
        input,
        input_total: None,
        output,
        recorded_output: output,
        output_reasoning_relationship: OutputReasoningRelationship::IncludesReasoning,
        cache_read: cache_read.or(Some(0)),
        cache_write: cache_write.or(Some(0)),
        cache_write_1h: None,
        reasoning: count("reasoning_output_tokens"),
        total_tokens,
        cost: ReportedCost::default(),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn recognises_codex_tool_actions() {
        for (name, arguments, command) in [
            ("exec_command", r#"{"cmd":" pwd\n"}"#, " pwd\n"),
            ("shell", r#"{"command":["git","status"]}"#, "git status"),
        ] {
            assert_eq!(
                tool_action(name, arguments),
                Some(ToolAction::Shell {
                    command: command.into()
                })
            );
        }
        assert_eq!(
            tool_action(
                "apply_patch",
                "*** Begin Patch\n*** Add File: first.txt\n*** Delete File: second.txt"
            ),
            Some(ToolAction::EditFile {
                path: "first.txt".into()
            })
        );
        assert_eq!(tool_action("mcp__exec", r#"{"cmd":"pwd"}"#), None);
    }

    #[test]
    fn newer_gpt_models_keep_reasoning_from_earlier_turns() {
        assert!(!keeps_prior_reasoning("gpt-5.5"));
        assert!(!keeps_prior_reasoning("gpt-5.4-mini"));
        assert!(!keeps_prior_reasoning("gpt-5"));
        assert!(keeps_prior_reasoning("gpt-5.6-sol"));
        assert!(keeps_prior_reasoning("gpt-6-astra"));
        assert!(keeps_prior_reasoning("gpt-6.1-sol"));
        assert!(keeps_prior_reasoning("codex-auto-review"));
    }

    #[test]
    fn matches_turn_end_by_id_without_using_a_later_turn_as_the_end() {
        let records = [
            r#"{"type":"event_msg","payload":{"type":"task_started","turn_id":"t1"}}"#,
            r#"{"type":"event_msg","payload":{"type":"user_message","message":"Try it"}}"#,
            r#"{"type":"response_item","payload":{"type":"message","role":"assistant","content":[{"type":"output_text","text":"Done"}]}}"#,
            r#"{"type":"event_msg","payload":{"type":"task_complete","turn_id":"other","duration_ms":999}}"#,
            r#"{"type":"event_msg","payload":{"type":"task_complete","turn_id":"t1","duration_ms":1500}}"#,
            r#"{"type":"event_msg","payload":{"type":"task_started","turn_id":"t2"}}"#,
            r#"{"type":"response_item","payload":{"type":"message","role":"assistant","content":[{"type":"output_text","text":"Still running"}]}}"#,
        ];
        let session = reconstruct(&records.join("\n"), "session").unwrap().session;
        assert_eq!(session.model_calls.len(), 2);
        assert_eq!(session.turns.len(), 2);
        assert_eq!(session.turns[1].status, Some(TurnStatus::Unfinished));
        let turn = &session.turns[0];
        assert_eq!((turn.first_call, turn.last_call), (1, 1));
        assert_eq!(turn.prompt.as_deref(), Some("Try it"));
        assert_eq!(turn.duration_ms, Some(1500));
        assert_eq!(turn.status, Some(TurnStatus::Completed));
    }

    #[test]
    fn unfinished_turn_without_a_user_message_has_a_heartbeat_starter() {
        let records = [
            r#"{"type":"event_msg","payload":{"type":"task_started","turn_id":"t"}}"#,
            r#"{"type":"response_item","payload":{"type":"message","role":"assistant","content":[{"type":"output_text","text":"Working"}]}}"#,
        ];
        let session = reconstruct(&records.join("\n"), "test").unwrap().session;
        assert_eq!(session.turns.len(), 1);
        let turn = &session.turns[0];
        assert_eq!(turn.prompt, None);
        assert_eq!(turn.starter.as_deref(), Some("heartbeat"));
        assert_eq!(turn.status, Some(TurnStatus::Unfinished));
        assert!(turn.duration_estimated);
    }

    #[test]
    fn completed_turn_followed_by_an_unfinished_turn() {
        let records = [
            r#"{"type":"event_msg","payload":{"type":"task_started","turn_id":"t1"}}"#,
            r#"{"type":"response_item","payload":{"type":"message","role":"assistant","content":[{"type":"output_text","text":"Done"}]}}"#,
            r#"{"type":"event_msg","payload":{"type":"task_complete","turn_id":"t1","duration_ms":3000}}"#,
            r#"{"type":"event_msg","payload":{"type":"task_started","turn_id":"t2"}}"#,
            r#"{"type":"response_item","payload":{"type":"message","role":"assistant","content":[{"type":"output_text","text":"Working"}]}}"#,
        ];
        let session = reconstruct(&records.join("\n"), "test").unwrap().session;
        assert_eq!(session.turns.len(), 2);
        let first = &session.turns[0];
        assert_eq!((first.first_call, first.last_call), (1, 1));
        assert_eq!(first.status, Some(TurnStatus::Completed));
        assert_eq!(first.duration_ms, Some(3000));
        assert!(!first.duration_estimated);
        let second = &session.turns[1];
        assert_eq!((second.first_call, second.last_call), (2, 2));
        assert_eq!(second.status, Some(TurnStatus::Unfinished));
        assert!(second.duration_estimated);
    }

    #[test]
    fn unfinished_turn_uses_the_start_and_latest_entry_timestamps() {
        let start = r#"{"timestamp":"2026-10-01T00:00:00Z","type":"event_msg","payload":{"type":"task_started","turn_id":"t"}}"#;
        assert!(reconstruct(&format!("{start}\n"), "test")
            .unwrap()
            .session
            .turns
            .is_empty());
        let prompt = r#"{"type":"event_msg","payload":{"type":"user_message","message":"Try it"}}"#;
        let call = r#"{"timestamp":"2026-10-01T00:00:02Z","type":"response_item","payload":{"type":"message","role":"assistant","content":[{"type":"output_text","text":"Working"}]}}"#;
        let latest = r#"{"timestamp":"2026-10-01T00:00:05Z","type":"event_msg","payload":{"type":"notice"}}"#;
        let session = reconstruct(&format!("{start}\n{prompt}\n{call}\n{latest}\n"), "test")
            .unwrap()
            .session;
        let turn = &session.turns[0];
        assert_eq!(turn.prompt.as_deref(), Some("Try it"));
        assert_eq!(turn.duration_ms, Some(5000));
        assert_eq!(turn.status, Some(TurnStatus::Unfinished));
        assert!(turn.duration_estimated);
    }

    fn two_turns(model: &str) -> NormalizedSession {
        let usage = |reasoning: u64| {
            format!(
                r#"{{"type":"event_msg","payload":{{"type":"token_count","info":{{"last_token_usage":{{"input_tokens":1000,"cached_input_tokens":0,"output_tokens":50,"reasoning_output_tokens":{reasoning}}}}}}}}}"#
            )
        };
        let lines = [
            r#"{"type":"session_meta","payload":{"id":"thread","cli_version":"0.160.0"}}"#.to_owned(),
            format!(r#"{{"type":"turn_context","payload":{{"model":"{model}"}}}}"#),
            r#"{"type":"event_msg","payload":{"type":"task_started","turn_id":"turn-1"}}"#.to_owned(),
            r#"{"type":"response_item","payload":{"type":"message","role":"user","content":[{"type":"input_text","text":"First"}]}}"#.to_owned(),
            r#"{"type":"response_item","payload":{"type":"reasoning","encrypted_content":"x"}}"#.to_owned(),
            r#"{"type":"response_item","payload":{"type":"message","role":"assistant","content":[{"type":"output_text","text":"One"}]}}"#.to_owned(),
            usage(40),
            r#"{"type":"event_msg","payload":{"type":"task_started","turn_id":"turn-2"}}"#.to_owned(),
            r#"{"type":"response_item","payload":{"type":"message","role":"user","content":[{"type":"input_text","text":"Second"}]}}"#.to_owned(),
            r#"{"type":"response_item","payload":{"type":"message","role":"assistant","content":[{"type":"output_text","text":"Two"}]}}"#.to_owned(),
            usage(0),
        ];
        reconstruct(&(lines.join("\n") + "\n"), "thread")
            .expect("reconstructs")
            .session
    }

    fn second_call_has_thinking(session: &NormalizedSession) -> bool {
        session.model_calls[1]
            .context_item_ids
            .iter()
            .any(|id| id.starts_with("codex:thinking:"))
    }

    fn record(kind: &str, payload: &str) -> String {
        format!(r#"{{"type":"{kind}","payload":{payload}}}"#)
    }
    fn message(role: &str, text: &str) -> String {
        record(
            "response_item",
            &format!(
                r#"{{"type":"message","role":"{role}","content":[{{"type":"input_text","text":"{text}"}}]}}"#
            ),
        )
    }
    fn turn(id: &str) -> String {
        record(
            "event_msg",
            &format!(r#"{{"type":"task_started","turn_id":"{id}"}}"#),
        )
    }
    fn usage(input: u64) -> String {
        record(
            "event_msg",
            &format!(
                r#"{{"type":"token_count","info":{{"last_token_usage":{{"input_tokens":{input},"cached_input_tokens":0,"output_tokens":10,"reasoning_output_tokens":0}}}}}}"#
            ),
        )
    }
    fn read(lines: &[String]) -> Reconstruction {
        reconstruct(&(lines.join("\n") + "\n"), "thread").expect("reconstructs")
    }

    #[test]
    fn typed_prompt_without_cache_reads_has_unknown_session_share() {
        let log = include_str!(
            "../../fixtures/typed-prompts/codex/sessions/2026/11/01/rollout-typed.jsonl"
        );
        let loaded = reconstruct(log, "typed").unwrap();
        let analysis = crate::analysis::analyze_without_tokenization(loaded.session);
        assert_eq!(
            analysis.model_calls[0].economics.cache_read_ratio,
            Some(0.0)
        );
        assert!(!analysis.model_calls[0].economics.cache_read_measured);
        assert_eq!(analysis.economics.cache_read_eligible_calls, 0);
        assert_eq!(analysis.economics.cache_read_ratio, None);
    }

    #[test]
    fn cache_share_uses_only_consistent_explicit_reads() {
        let mut lines = vec![record("session_meta", r#"{"id":"thread"}"#), turn("t1")];
        use serde_json::json;
        for mut counters in [
            json!({"input_tokens":100,"cached_input_tokens":0}),
            json!({"input_tokens":300,"cached_input_tokens":200,"total_tokens":310}),
            json!({"input_tokens":100,"cached_input_tokens":"bad"}),
            json!({"input_tokens":100,"cached_input_tokens":9007199254740992_u64}),
            json!({"input_tokens":100,"cached_input_tokens":101}),
            json!({"input_tokens":100,"cached_input_tokens":50,"cache_write_input_tokens":1}),
            json!({"input_tokens":100,"cached_input_tokens":50,"cache_write_input_tokens":null}),
            json!({"input_tokens":100,"cached_input_tokens":50,"total_tokens":111}),
            json!({"cached_input_tokens":0}),
        ] {
            counters["output_tokens"] = json!(10);
            let event = json!({"type":"token_count","info":{"last_token_usage":counters}});
            lines.extend([
                message("user", "Continue"),
                message("assistant", "Done"),
                record("event_msg", &event.to_string()),
            ]);
        }
        let analysis = crate::analysis::analyze_without_tokenization(read(&lines).session);
        for (index, call) in analysis.model_calls.iter().enumerate() {
            assert_eq!(call.economics.cache_read_measured, index < 2);
        }
        let summary = analysis.economics;
        assert_eq!(summary.cache_read_eligible_calls, 2);
        assert_eq!(summary.cache_read_prompt_tokens, Some(400));
        assert_eq!(summary.cache_read_tokens, Some(200));
        assert_eq!(summary.cache_read_ratio, Some(0.5));
    }

    #[test]
    fn cache_share_is_unknown_for_zero_or_overflowing_input() {
        for input in [0, MAX_SAFE_JSON_INTEGER] {
            let loaded = read(&[
                record("session_meta", r#"{"id":"thread"}"#),
                turn("t1"),
                message("user", "Start"),
                message("assistant", "One"),
                usage(input),
                message("user", "Continue"),
                message("assistant", "Two"),
                usage(input),
            ]);
            let summary = crate::analysis::analyze_without_tokenization(loaded.session).economics;
            assert_eq!(summary.cache_read_eligible_calls, 2);
            assert_eq!(summary.cache_read_ratio, None);
            assert_eq!(summary.cache_read_prompt_tokens, (input == 0).then_some(0));
        }
    }

    #[test]
    fn replacement_history_does_not_mark_a_live_tool_as_failed() {
        let text = [
            r#"{"type":"response_item","payload":{"type":"function_call","call_id":"a","name":"exec_command"}}"#,
            r#"{"type":"response_item","payload":{"type":"function_call_output","call_id":"a","output":"Process exited with code 0\nOutput:\n"}}"#,
            r#"{"type":"compacted","payload":{"replacement_history":[{"type":"function_call_output","call_id":"a","output":"Process exited with code 1\nOutput:\n"}]}}"#,
        ].join("\n");
        let session = reconstruct(&text, "test").unwrap().session;
        assert!(!session.model_calls[0].tool_calls_after[0].failed);
    }

    #[test]
    fn failed_result_marks_only_its_tool_call() {
        let text = [
            r#"{"type":"response_item","payload":{"type":"function_call","call_id":"a","name":"exec_command"}}"#,
            r#"{"type":"response_item","payload":{"type":"function_call","call_id":"b","name":"exec_command"}}"#,
            r#"{"type":"response_item","payload":{"type":"function_call_output","call_id":"a","output":"Process exited with code 1\nOutput:\n"}}"#,
        ].join("\n");
        let session = reconstruct(&text, "test").unwrap().session;
        let tools = &session.model_calls[0].tool_calls_after;
        assert!(tools[0].failed);
        assert!(!tools[1].failed);
    }

    #[test]
    fn a_response_with_web_searches_has_combined_usage() {
        let loaded = read(&[
            record("session_meta", r#"{"id":"thread"}"#),
            turn("t1"),
            message("user", "Search"),
            record(
                "response_item",
                r#"{"type":"web_search_call","status":"completed","action":{"type":"search","query":"q"}}"#,
            ),
            message("assistant", "Found"),
            usage(9000),
            message("user", "Thanks"),
            message("assistant", "Welcome"),
            usage(1200),
        ]);
        let calls = &loaded.session.model_calls;
        assert_eq!(
            calls[0].stop_reason.as_deref(),
            Some("web-search-aggregate")
        );
        assert_eq!(calls[1].stop_reason, None);
        let summary = crate::analysis::analyze_without_tokenization(loaded.session).economics;
        assert_eq!(summary.cache_read_eligible_calls, 2);
        assert_eq!(summary.cache_read_prompt_tokens, Some(10_200));
        assert_eq!(summary.cache_read_ratio, Some(0.0));
    }

    #[test]
    fn a_thread_given_little_of_its_parent_history_leaves_the_oldest_out() {
        let long = "x".repeat(40_000);
        let loaded = read(&[
            record(
                "session_meta",
                r#"{"id":"01b00000-0000-7000-8000-000000000000","forked_from_id":"parent"}"#,
            ),
            turn("01a00000-0000-7000-8000-000000000001"),
            message("user", &long),
            turn("01a00000-0000-7000-8000-000000000002"),
            message("user", "Recent parent message"),
            turn("01c00000-0000-7000-8000-000000000003"),
            message("user", "The thread's own message"),
            message("assistant", "Reply"),
            usage(500),
        ]);
        let call = &loaded.session.model_calls[0];
        assert_eq!(
            call.context_item_ids.len(),
            2,
            "{:?}",
            call.context_item_ids
        );
        assert!(loaded
            .limitations
            .contains(&Limitation::InferredUnsentHistory));
        assert!(loaded
            .session
            .context_items
            .iter()
            .all(|item| !item.label.contains("xxxx")));
    }

    fn reset_session(second_input: u64) -> Reconstruction {
        let long = "x".repeat(40_000);
        read(&[
            record("session_meta", r#"{"id":"thread"}"#),
            turn("t1"),
            message("user", &long),
            message("assistant", "First"),
            usage(12_000),
            turn("t2"),
            message("user", "Second"),
            message("assistant", "Done"),
            usage(second_input),
        ])
    }

    #[test]
    fn a_turn_whose_input_falls_far_below_the_context_starts_after_a_reset() {
        let loaded = reset_session(400);
        let session = &loaded.session;
        assert_eq!(session.compactions.len(), 1);
        let compaction = &session.compactions[0];
        assert_eq!(compaction.before_model_call, 2);
        // The first reply would first have been sent at call 2, so it is in no call.
        assert_eq!(compaction.source_item_ids.len(), 1);
        let summary = session
            .context_items
            .iter()
            .find(|item| item.id.as_ref() == compaction.summary_item_id)
            .expect("summary");
        assert_eq!(summary.label, "Context reset · inferred from usage");
        assert_eq!(
            session.model_calls[1].compaction_before.as_deref(),
            Some(compaction.id.as_str())
        );
        assert_eq!(session.model_calls[1].context_item_ids.len(), 2);
        assert!(loaded
            .limitations
            .contains(&Limitation::InferredContextReset));

        let normal = reset_session(12_200);
        assert!(normal.session.compactions.is_empty());
        assert!(!normal
            .limitations
            .contains(&Limitation::InferredContextReset));
    }

    #[test]
    fn a_compaction_with_its_usage_record_is_a_call_with_the_whole_context() {
        let compacted = record(
            "compacted",
            r#"{"message":"","compaction_response_id":"resp_c","replacement_history":[{"type":"compaction","encrypted_content":"x"}],"latest_token_usage_record":{"response_id":"resp_c","usage":{"input_tokens":5000,"cached_input_tokens":4900,"cache_write_input_tokens":0,"output_tokens":300,"reasoning_output_tokens":0,"total_tokens":5300}}}"#,
        );
        let loaded = read(&[
            record("session_meta", r#"{"id":"thread"}"#),
            turn("t1"),
            message("user", "First"),
            message("assistant", "One"),
            usage(4000),
            compacted,
            turn("t2"),
            message("user", "Second"),
            message("assistant", "Two"),
            usage(900),
        ]);
        let session = &loaded.session;
        assert_eq!(session.model_calls.len(), 3);
        let call = &session.model_calls[1];
        assert_eq!(call.stop_reason.as_deref(), Some("compaction-call"));
        assert_eq!(call.reported_usage.cache_read, Some(4900));
        assert_eq!(
            call.context_item_ids
                .iter()
                .map(AsRef::as_ref)
                .collect::<Vec<_>>(),
            ["codex:item:3", "codex:response:4"]
        );
        let compaction = &session.compactions[0];
        assert_eq!(compaction.before_model_call, 3);
        assert_eq!(compaction.details.summary_call, Some(2));
        assert_eq!(
            compaction.details.rule,
            Some(CompactionRule::ReplacementHistory)
        );
        assert!(!loaded
            .limitations
            .contains(&Limitation::MissingCompactionUsage));

        let summary = crate::analysis::analyze_without_tokenization(loaded.session).economics;
        assert_eq!(summary.cache_read_eligible_calls, 3);
        assert_eq!(summary.cache_read_tokens, Some(4900));
        assert_eq!(summary.cache_read_prompt_tokens, Some(9900));
        assert_eq!(summary.cache_read_ratio, Some(4900.0 / 9900.0));

        let without = read(&[
            record("session_meta", r#"{"id":"thread"}"#),
            turn("t1"),
            message("user", "First"),
            message("assistant", "One"),
            usage(4000),
            record(
                "compacted",
                r#"{"message":"","replacement_history":[{"type":"compaction","encrypted_content":"x"}]}"#,
            ),
            turn("t2"),
            message("user", "Second"),
            message("assistant", "Two"),
            usage(900),
        ]);
        assert_eq!(without.session.model_calls.len(), 2);
        assert!(without.session.compactions[0]
            .details
            .summary_call
            .is_none());
        assert!(without
            .limitations
            .contains(&Limitation::MissingCompactionUsage));
    }

    #[test]
    fn reasoning_reaches_the_next_turn_only_for_models_that_keep_it() {
        assert!(second_call_has_thinking(&two_turns("gpt-5.6-sol")));
        assert!(!second_call_has_thinking(&two_turns("gpt-5.5")));
    }
}
