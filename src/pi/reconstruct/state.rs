use super::interpret::AssistantCall;
use super::*;
use std::sync::Arc;

#[derive(Debug, Clone, Copy, Eq, Hash, PartialEq)]
struct ItemIndex(usize);

pub(super) struct CompactionRecord {
    pub first_kept_position: Option<usize>,
    pub tokens_before: Option<u64>,
    pub usage: Option<ReportedUsage>,
}

fn insert_item(
    items: &mut Vec<NormalizedContextItem>,
    item_indices: &mut HashMap<Arc<str>, ItemIndex>,
    item: NormalizedContextItem,
) -> ItemIndex {
    if let Some(index) = item_indices.get(&item.id).copied() {
        return index;
    }
    let index = ItemIndex(items.len());
    item_indices.insert(item.id.clone(), index);
    items.push(item);
    index
}

fn is_background_call(call: &NormalizedModelCall) -> bool {
    matches!(
        call.stop_reason.as_deref(),
        Some("compaction-call" | "cache-warm")
    ) || call
        .stop_reason
        .as_deref()
        .is_some_and(|reason| reason.starts_with("usage:"))
}

struct TurnStart {
    first_call: usize,
    prompt: Option<String>,
    prompt_item_id: Option<String>,
    recorded_at_ms: Option<i64>,
    latest_at_ms: Option<i64>,
}

/// Keep indexes stable during replay. Compaction changes membership without reordering the stored
/// items.
pub(super) struct ReconstructionState {
    pub(super) id: String,
    source: SourceDescriptor,
    pub(super) working_directory: Option<String>,
    track_context: bool,
    items: Vec<NormalizedContextItem>,
    item_indices: HashMap<Arc<str>, ItemIndex>,
    calls: Vec<NormalizedModelCall>,
    pending_turn: Option<TurnStart>,
    turns: Vec<RecordedTurn>,
    active: Vec<ItemIndex>,
    system: system_context::SystemReplay,
    global: Vec<ItemIndex>,
    legacy_tools: Vec<ItemIndex>,
    turn_thinking: Vec<ItemIndex>,
    compactions: Vec<NormalizedCompaction>,
    last_compaction: Option<String>,
}

impl ReconstructionState {
    pub(super) fn new(
        id: String,
        working_directory: Option<String>,
        source: SourceDescriptor,
        track_context: bool,
    ) -> Self {
        Self {
            id,
            source,
            working_directory,
            track_context,
            items: Vec::new(),
            item_indices: HashMap::new(),
            calls: Vec::new(),
            pending_turn: None,
            turns: Vec::new(),
            active: Vec::new(),
            system: system_context::SystemReplay::default(),
            global: Vec::new(),
            legacy_tools: Vec::new(),
            turn_thinking: Vec::new(),
            compactions: Vec::new(),
            last_compaction: None,
        }
    }

    pub(super) fn start_turn(
        &mut self,
        item: &NormalizedContextItem,
        recorded_at: Option<chrono::DateTime<chrono::FixedOffset>>,
    ) {
        self.finish_turn(false);
        self.pending_turn = Some(TurnStart {
            first_call: self.calls.len() + 1,
            prompt_item_id: Some(item.id.to_string()),
            prompt: item.label.strip_prefix("User · ").map(str::to_owned),
            recorded_at_ms: recorded_at.map(|time| time.timestamp_millis()),
            latest_at_ms: recorded_at.map(|time| time.timestamp_millis()),
        });
    }

    pub(super) fn call_count(&self) -> usize {
        self.calls.len()
    }

    pub(super) fn record_timestamp(&mut self, at: Option<i64>) {
        if let Some(turn) = self.pending_turn.as_mut() {
            turn.latest_at_ms = at.or(turn.latest_at_ms);
        }
    }

    fn finish_turn(&mut self, last_turn: bool) {
        let Some(turn) = self.pending_turn.take() else {
            return;
        };
        // Only an assistant response can end the turn.
        let Some(last) = self.calls[turn.first_call - 1..]
            .iter()
            .rev()
            .find(|call| !is_background_call(call))
        else {
            return;
        };
        let status = match last.stop_reason.as_deref() {
            Some("stop") => TurnStatus::Completed,
            Some("error") => TurnStatus::Failed,
            Some("aborted") => TurnStatus::Interrupted,
            _ if last_turn => TurnStatus::Unfinished,
            _ => return,
        };
        let duration_ms = (if status == TurnStatus::Unfinished {
            turn.latest_at_ms
        } else {
            last.timestamps.recorded_at_ms
        })
        .zip(turn.recorded_at_ms)
        .and_then(|(end, start)| elapsed_turn_ms(start, end));
        self.turns.push(RecordedTurn {
            prompt_is_typed: false,
            starter: None,
            first_call: turn.first_call,
            last_call: last.index,
            prompt_item_id: turn.prompt_item_id,
            prompt: turn.prompt,
            duration_ms,
            duration_estimated: true,
            status: Some(status),
            combined_calls: false,
        });
    }

    pub(super) fn apply_system(&mut self, update: system_context::SystemUpdate, entry: &PiEntry) {
        if !self.track_context {
            return;
        }
        let items = self.system.apply(update, entry, &self.id);
        if self.system.loadout_known {
            self.legacy_tools.clear();
        }
        self.global = items
            .into_iter()
            .map(|item| insert_item(&mut self.items, &mut self.item_indices, item))
            .collect();
    }

    pub(super) fn apply_reported_thinking(
        &mut self,
        response_id: &str,
        tokens: u64,
        model: String,
    ) {
        if !self.track_context {
            return;
        }
        let Some(keeps) = crate::analysis::claude_keeps_prior_thinking(&model) else {
            return;
        };
        let Some(response) = self.item_indices.get(response_id).copied() else {
            return;
        };
        let Some(position) = self.active.iter().position(|index| *index == response) else {
            return;
        };
        if let TokenizationPayload::AssistantMessage {
            thinking_reported, ..
        } = &mut self.items[response.0].payload
        {
            *thinking_reported = true;
        }
        let item = NormalizedContextItem::reported_thinking(
            format!("{response_id}:thinking"),
            self.items[response.0].source_record_id.clone(),
            tokens,
            model,
        );
        let index = insert_item(&mut self.items, &mut self.item_indices, item);
        self.active.insert(position, index);
        if !keeps {
            self.turn_thinking.push(index);
        }
    }

    pub(super) fn apply_message(
        &mut self,
        item: NormalizedContextItem,
        call: Option<Box<AssistantCall>>,
    ) {
        if self.track_context && call.is_none() && item.kind == ContextItemKind::ToolDefinition {
            // Legacy declaration records have no verified delta identity. Keep them
            // out of summary lineage; an authoritative modern loadout supersedes them.
            let index = insert_item(&mut self.items, &mut self.item_indices, item);
            if !self.system.loadout_known {
                self.legacy_tools.push(index);
            }
            return;
        }
        if self.track_context && call.is_none() && item.kind == ContextItemKind::UserMessage {
            let ending: HashSet<ItemIndex> = self.turn_thinking.drain(..).collect();
            self.active.retain(|index| !ending.contains(index));
        }
        let contextual = if let Some(call) = call {
            let index = self.calls.len() + 1;
            let context_item_ids = self
                .global
                .iter()
                .chain(&self.legacy_tools)
                .chain(&self.active)
                .map(|item_index| {
                    let item = &mut self.items[item_index.0];
                    item.extend_presence(index);
                    item.id.clone()
                })
                .collect();
            let contextual = assistant_response_is_contextual(call.stop_reason.as_deref());
            self.calls.push(NormalizedModelCall {
                retried: false,
                tool_loadout_known: self.system.loadout_known,
                index,
                source_record_id: item
                    .source_record_id
                    .clone()
                    .expect("interpreted message has a source record"),
                target: call.target,
                reported_usage: call.usage,
                stop_reason: call.stop_reason,
                timestamps: call.timestamps,
                context_item_ids,
                tool_calls_after: call.tools,
                compaction_before: self.last_compaction.take(),
            });
            contextual
        } else {
            true
        };
        if self.track_context {
            let index = insert_item(&mut self.items, &mut self.item_indices, item);
            if contextual {
                self.active.push(index);
            }
        }
    }

    pub(super) fn apply_inherited_response(
        &mut self,
        mut item: NormalizedContextItem,
        stop_reason: Option<&str>,
    ) {
        if !self.track_context {
            return;
        }
        item.metadata.insert("inherited".into(), "true".into());
        let index = insert_item(&mut self.items, &mut self.item_indices, item);
        if assistant_response_is_contextual(stop_reason) {
            self.active.push(index);
        }
    }

    /// `record` is false for a compaction a fork copied from its parent, which only shapes
    /// the context the fork starts with.
    pub(super) fn apply_compaction(
        &mut self,
        item: NormalizedContextItem,
        record: CompactionRecord,
        branch_positions: &HashMap<&str, usize>,
        entry: &PiEntry,
        own: bool,
    ) {
        let CompactionRecord {
            first_kept_position,
            tokens_before,
            usage,
        } = record;
        let record_id = item
            .source_record_id
            .clone()
            .expect("interpreted compaction has a source record");
        let usage = usage.filter(|_| own);
        if !self.track_context {
            if let Some(usage) = usage {
                self.push_compaction_call(&[], usage, entry);
            }
            return;
        }
        let previous_globals: HashSet<ItemIndex> = self
            .global
            .iter()
            .chain(&self.legacy_tools)
            .copied()
            .collect();
        if entry.value.get("systemMessage").is_some() {
            self.apply_system(system_context::SystemUpdate::parse(entry, true), entry);
        }
        let summary_id = item.id.to_string();
        let summary_index = insert_item(&mut self.items, &mut self.item_indices, item);
        let (old, retained): (Vec<ItemIndex>, Vec<ItemIndex>) =
            self.active.iter().copied().partition(|index| {
                let Some(boundary) = first_kept_position else {
                    return true;
                };
                self.items[index.0]
                    .source_record_id
                    .as_deref()
                    .and_then(|id| branch_positions.get(id).copied())
                    .is_none_or(|position| position < boundary)
            });
        let source_item_ids = old
            .iter()
            .map(|index| self.items[index.0].id.to_string())
            .collect();
        let retained_item_ids = self
            .global
            .iter()
            .chain(&self.legacy_tools)
            .filter(|index| previous_globals.contains(index))
            .chain(retained.iter())
            .map(|index| self.items[index.0].id.to_string())
            .collect();
        // The call that wrote the summary read a shortened form of the removed items (about
        // half their size, measured on local sessions) and Pi's summarising prompt.
        let summary_call = match usage {
            Some(usage) => {
                let input_id = format!("{summary_id}:input");
                let input = insert_item(
                    &mut self.items,
                    &mut self.item_indices,
                    NormalizedContextItem::compaction_input(
                        input_id,
                        Some(record_id.clone()),
                        &usage,
                    ),
                );
                Some(self.push_compaction_call(&[input], usage, entry))
            }
            None => None,
        };
        self.active.clear();
        self.active.push(summary_index);
        self.active.extend(retained);
        if !own {
            self.items[summary_index.0]
                .metadata
                .insert("inherited".into(), "true".into());
            return;
        }
        self.last_compaction = Some(summary_id.clone());
        self.compactions.push(NormalizedCompaction {
            id: summary_id.clone(),
            summary_item_id: summary_id,
            source_item_ids,
            retained_item_ids,
            before_model_call: self.calls.len() + 1,
            tokens_before,
            details: CompactionDetails {
                rule: Some(CompactionRule::KeptFromEntry),
                summary_call,
                ..CompactionDetails::default()
            },
        });
    }

    pub(super) fn apply_usage(&mut self, entry: &PiEntry, repeated: Option<(usize, Option<&str>)>) {
        let value = &entry.value;
        let Some(kind) = value["kind"].as_str() else {
            return;
        };
        let Some(usage) = interpret::standalone_usage(entry) else {
            return;
        };
        let warm = kind == "cache_warm";
        let mut target = ModelTarget {
            provider: value["provider"].as_str().map(str::to_owned),
            model: value["model"].as_str().map(str::to_owned),
            api: None,
        };
        let mut known = false;
        let mut members = Vec::new();
        if let Some((position, response_model)) = repeated.filter(|_| warm) {
            let original = &self.calls[position];
            if target.provider.is_some()
                && target.provider == original.target.provider
                && target.model.as_deref().is_some_and(|model| {
                    Some(model) == response_model || Some(model) == original.target.model.as_deref()
                })
            {
                target = original.target.clone();
            }
            known = original.tool_loadout_known;
            members.extend(
                original
                    .context_item_ids
                    .iter()
                    .map(|id| self.item_indices[id]),
            );
        } else if self.track_context {
            let item = NormalizedContextItem::unrecorded_input(
                format!("pi:{}:usage:{}:input", self.id, entry.id),
                Some(entry.id.clone()),
                &usage,
            );
            members.push(insert_item(&mut self.items, &mut self.item_indices, item));
        }
        let reason = if warm {
            "cache-warm".to_owned()
        } else {
            let label = bounded_label(kind);
            let label = if label.is_empty() {
                "Other usage"
            } else {
                &label
            };
            format!("usage:{label}")
        };
        let index = self.push_background_call(&members, usage, entry, target, reason, known);
        if let Some(turn) = self
            .pending_turn
            .as_mut()
            .filter(|turn| turn.first_call == index)
        {
            turn.first_call += 1;
        }
    }

    fn push_compaction_call(
        &mut self,
        members: &[ItemIndex],
        usage: ReportedUsage,
        entry: &PiEntry,
    ) -> usize {
        let target = self
            .calls
            .iter()
            .rev()
            .find(|call| !is_background_call(call))
            .map(|call| call.target.clone())
            .unwrap_or_default();
        self.push_background_call(
            members,
            usage,
            entry,
            target,
            "compaction-call".into(),
            false,
        )
    }

    fn push_background_call(
        &mut self,
        members: &[ItemIndex],
        usage: ReportedUsage,
        entry: &PiEntry,
        target: ModelTarget,
        reason: String,
        tool_loadout_known: bool,
    ) -> usize {
        let index = self.calls.len() + 1;
        for member in members {
            self.items[member.0].extend_presence(index);
        }
        self.calls.push(NormalizedModelCall {
            retried: false,
            tool_loadout_known,
            index,
            source_record_id: entry.id.clone(),
            target,
            reported_usage: usage,
            stop_reason: Some(reason),
            timestamps: CallTimestamps {
                started_at_ms: None,
                recorded_at_ms: timestamp(entry)
                    .map(|at| at.timestamp_millis())
                    .filter(|ms| ms.unsigned_abs() <= MAX_SAFE_JSON_INTEGER),
            },
            context_item_ids: members
                .iter()
                .map(|member| self.items[member.0].id.clone())
                .collect(),
            tool_calls_after: Vec::new(),
            compaction_before: self.last_compaction.take(),
        });
        index
    }

    pub(super) fn finish(mut self, last_activity_ms: Option<i64>) -> NormalizedSession {
        self.finish_turn(true);
        NormalizedSession {
            last_activity_ms,
            prompt_records: Vec::new(),
            turns: self.turns,
            id: self.id,
            source: self.source,
            title: None,
            working_directory: self.working_directory,
            context_items: self.items,
            model_calls: self.calls,
            compactions: self.compactions,
        }
        .finish_reconstruction()
    }
}
