use super::{
    duplicates::{Decision, Duplicates, Observation, CONFLICT, DUPLICATE},
    snapshots::SessionSource,
    Failure, Groups, Id, Identity, Inventory, EVIDENCE_POLICY, SCHEMA,
};
use crate::{
    analysis::{
        reported_prompt_tokens,
        tokenization::{
            payload_fingerprint, project_payload, ProfileRegistry, TokenizationMethod,
            TokenizationPolicy, TokenizationProfile, TokenizerFamily,
        },
    },
    domain::{
        AssistantContentBlock, ContentPart, ContextItemKind, Harness, ModelTarget,
        NormalizedContextItem, NormalizedModelCall, OutputReasoningRelationship, ReportedUsage,
        TokenizationPayload, MAX_SAFE_JSON_INTEGER,
    },
    source::LoadedSession,
};
use serde::Serialize;
use serde_json::{json, Value};
use std::{
    borrow::Cow,
    cell::Cell,
    collections::{BTreeSet, HashMap, HashSet},
    io::Write,
};

const MAX_PART_BYTES: usize = 4 * 1024 * 1024;
const MAX_CASE_BYTES: usize = 8 * 1024 * 1024;
const MAX_PARTS: usize = 10_000;
const MAX_SESSION_TEXT_BYTES: usize = 256 * 1024 * 1024;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct Part<'a> {
    id: String,
    kind: &'a str,
    text: &'a str,
    baseline_tokens: Option<u64>,
}

struct Projected {
    text: String,
    baseline: Option<u64>,
    exclusion: Option<Failure>,
}

struct Parts<'a> {
    values: Vec<Part<'a>>,
    exclusions: BTreeSet<Failure>,
}

struct Call<'a> {
    raw: &'a NormalizedModelCall,
    id: Id,
    occurrence: Id,
    previous: Option<Id>,
    previous_raw: Option<&'a NormalizedModelCall>,
    context: Id,
    response: Option<usize>,
    rejection: Option<Failure>,
}

#[derive(Clone, Copy)]
enum Trial {
    InputGrowth,
    Output,
    WholeContext,
    TextParity,
}

impl Trial {
    fn label(self) -> &'static str {
        match self {
            Self::InputGrowth => "inputGrowth",
            Self::Output => "output",
            Self::WholeContext => "wholeContext",
            Self::TextParity => "textParity",
        }
    }

    fn reference(self) -> &'static str {
        match self {
            Self::InputGrowth => "reportedPromptGrowth",
            Self::Output => "reportedOutput",
            Self::WholeContext => "reportedPromptTotal",
            Self::TextParity => "noTextReference",
        }
    }
}

#[derive(Clone, Copy)]
struct Session<'a> {
    harness: Harness,
    id: Id,
    source: Id,
    branch: Id,
    limitations: &'a [&'a str],
}

struct Case<'a> {
    session: Session<'a>,
    trial: Trial,
    subject: Id,
    call: Option<&'a Call<'a>>,
    target: &'a ModelTarget,
    profile: &'a TokenizationProfile,
    parts: Vec<Part<'a>>,
    exclusions: BTreeSet<Failure>,
    reference: Option<i64>,
    reference_kind: &'static str,
    evidence: &'static str,
}

impl<'a> Case<'a> {
    fn usage(
        session: Session<'a>,
        trial: Trial,
        call: &'a Call<'a>,
        profile: &'a TokenizationProfile,
        parts: Parts<'a>,
        reference: Option<i64>,
        strict: bool,
    ) -> Self {
        let eligible =
            parts.exclusions.is_empty() && reference.is_some() && !parts.values.is_empty();
        Self {
            session,
            trial,
            subject: call.id,
            call: Some(call),
            target: &call.raw.target,
            profile,
            parts: parts.values,
            exclusions: parts.exclusions,
            reference,
            reference_kind: trial.reference(),
            evidence: if !eligible {
                "unverified"
            } else if strict {
                "strict"
            } else {
                "diagnostic"
            },
        }
    }
}

pub(super) struct Extraction<'a> {
    key: &'a Identity,
    groups: Groups,
    duplicates: Duplicates,
    text: HashSet<Id>,
    session_text_bytes: Cell<usize>,
}

impl<'a> Extraction<'a> {
    pub fn new(key: &'a Identity) -> Self {
        Self {
            key,
            groups: Groups::default(),
            duplicates: Duplicates::default(),
            text: HashSet::new(),
            session_text_bytes: Cell::new(0),
        }
    }

    pub fn group(&mut self, session: Id) -> Id {
        self.groups.root(session)
    }

    pub fn resolve_duplicates(&mut self, inventory: &mut Inventory) {
        self.duplicates.resolve(&mut self.groups, inventory);
    }

    pub fn finalise_row(&self, row: &mut Value) -> Result<bool, Failure> {
        let data = row.as_object_mut().ok_or("spoolReadFailed")?;
        let current = data.remove("_occurrence");
        let previous = data.remove("_previousOccurrence");
        let decision = |value: Option<Value>| match value {
            Some(Value::Null) => Ok(None),
            Some(Value::String(value)) => Id::from_hex(value)
                .ok()
                .and_then(|id| self.duplicates.decision(id))
                .map(Some)
                .ok_or("spoolReadFailed"),
            _ => Err("spoolReadFailed"),
        };
        let reason = match decision(current)? {
            Some(Decision::OmitDuplicate | Decision::OmitConflict) => return Ok(false),
            Some(Decision::RejectConflict) => Some(CONFLICT),
            _ => match decision(previous)? {
                Some(Decision::OmitDuplicate) => Some(DUPLICATE),
                Some(Decision::OmitConflict | Decision::RejectConflict) => Some(CONFLICT),
                _ => None,
            },
        };
        if let Some(reason) = reason {
            row["parts"] = json!([]);
            row["referenceTokens"] = Value::Null;
            row["evidence"] = json!("unverified");
            if row["trial"] == "output" {
                row["referenceKind"] = json!(Trial::Output.reference());
            }
            row["exclusions"]
                .as_array_mut()
                .ok_or("spoolReadFailed")?
                .push(json!(reason));
        }
        Ok(true)
    }

    pub fn session(
        &mut self,
        loaded: LoadedSession,
        source: SessionSource,
        inventory: &mut Inventory,
        out: &mut impl Write,
    ) -> Result<(), Failure> {
        self.session_text_bytes.set(0);
        let normalized = loaded.normalized;
        let harness = normalized.source.kind;
        if normalized.model_calls.iter().any(|call| {
            [&call.target.provider, &call.target.model, &call.target.api]
                .into_iter()
                .flatten()
                .any(|value| {
                    value.is_empty()
                        || value.chars().count() > 512
                        || value.chars().any(|c| c.is_ascii_control())
                })
        }) {
            inventory.exclude(harness, "invalidTargetLabel");
            return Ok(());
        }
        let id = session_id(self.key, harness, &normalized.id);
        for parent in source.related {
            self.groups.link(id, session_id(self.key, harness, &parent));
        }
        for path in source.pi_paths {
            self.groups.observe(id, path);
        }
        let limitations: Vec<_> = loaded
            .limitations
            .iter()
            .flatten()
            .map(|code| code.as_str())
            .collect();
        let selected_records: Vec<_> = normalized
            .model_calls
            .iter()
            .map(|call| call.source_record_id.as_bytes())
            .collect();
        let session = Session {
            harness,
            id,
            source: source.id,
            branch: self.key.id("active-branch", &selected_records),
            limitations: &limitations,
        };
        let mut items = normalized.context_items;
        if harness == Harness::Pi {
            // Production retains only items that a later request reads. Recover an
            // unambiguous terminal plain-text response from the same frozen transcript,
            // without inserting it into any request context.
            let read_outputs: HashSet<_> = items
                .iter()
                .filter(|item| item.kind == ContextItemKind::AssistantMessage)
                .filter_map(|item| item.source_record_id.as_deref())
                .collect();
            let mut terminal = Vec::new();
            let mut plain = source.pi_plain_outputs;
            for call in &normalized.model_calls {
                if read_outputs.contains(call.source_record_id.as_str()) {
                    continue;
                }
                let Some(Some(text)) = plain.remove(&call.source_record_id) else {
                    continue;
                };
                terminal.push(NormalizedContextItem {
                    id: format!("pi:{}:entry:{}", normalized.id, call.source_record_id).into(),
                    kind: ContextItemKind::AssistantMessage,
                    label: String::new(),
                    source_record_id: Some(call.source_record_id.clone()),
                    source_tool_call_id: None,
                    metadata: Default::default(),
                    serialized_size_bytes: text.len() as u64,
                    payload: TokenizationPayload::AssistantMessage {
                        blocks: vec![AssistantContentBlock::Text(text)],
                        source_provider: call.target.provider.clone(),
                        source_model: call.target.model.clone(),
                        source_api: call.target.api.clone(),
                        thinking_reported: false,
                    },
                    presence: Vec::new(),
                });
            }
            items.extend(terminal);
        }
        let item_index: HashMap<_, _> = items
            .iter()
            .enumerate()
            .map(|(i, item)| (item.id.as_ref(), i))
            .collect();
        let fingerprints: Vec<_> = items
            .iter()
            .map(|item| {
                if derived(&item.payload) {
                    blake3::hash(b"unmeasured")
                } else {
                    payload_fingerprint(&item.payload).0
                }
            })
            .collect();
        let mut by_record = HashMap::<&str, Vec<usize>>::new();
        for (index, item) in items.iter().enumerate() {
            if let Some(record) = &item.source_record_id {
                if item.kind == ContextItemKind::AssistantMessage {
                    by_record.entry(record).or_default().push(index);
                }
                if matches!(
                    item.kind,
                    ContextItemKind::UserMessage
                        | ContextItemKind::AssistantMessage
                        | ContextItemKind::ToolResult
                ) && !derived(&item.payload)
                {
                    let witness = self.key.id(
                        "history-record",
                        &[
                            harness.as_str().as_bytes(),
                            record.as_bytes(),
                            fingerprints[index].as_bytes(),
                        ],
                    );
                    self.groups.observe(id, witness);
                }
            }
        }
        // A copied history may have new record IDs. Group identical opening user text across
        // sources conservatively; unrelated sessions with the same opener may be joined too.
        if let Some(text) = items
            .iter()
            .filter_map(|item| match &item.payload {
                TokenizationPayload::UserMessage(content) => {
                    content.parts.iter().find_map(|part| match part {
                        ContentPart::Text(text) if !text.is_empty() => Some(text),
                        _ => None,
                    })
                }
                _ => None,
            })
            .next()
        {
            self.groups
                .observe(id, self.key.id("first-user-text", &[text.as_bytes()]));
        }
        if normalized.model_calls.is_empty() {
            inventory.exclude(harness, "noRecognisedCalls");
        }
        let mut calls: Vec<Call<'_>> = Vec::with_capacity(normalized.model_calls.len());
        for raw in &normalized.model_calls {
            let target = target_bytes(&raw.target)?;
            let response = response_item(harness, raw, &items, &item_index, &by_record);
            let timestamp = raw
                .timestamps
                .recorded_at_ms
                .or(raw.timestamps.started_at_ms)
                .map(|ms| ms.to_le_bytes());
            let content = response.map(|i| fingerprints[i]);
            // Claude Code's normalised call ID is the provider message ID. Pi's entry
            // ID is not a provider ID; corroborate it with the route and timestamp.
            // Do not use output content to identify a call: copies may contain partial text.
            let dedup_id =
                if harness == Harness::ClaudeCode && raw.source_record_id.starts_with("msg_") {
                    Some(self.key.id(
                        "provider-response",
                        &[b"anthropic", raw.source_record_id.as_bytes()],
                    ))
                } else if harness == Harness::Pi {
                    timestamp.map(|ts| {
                        self.key.id(
                            "pi-response",
                            &[&target, raw.source_record_id.as_bytes(), &ts],
                        )
                    })
                } else {
                    None
                };
            let call_id = self.key.id(
                "call",
                &[id.as_bytes(), raw.source_record_id.as_bytes(), &target],
            );
            let mut rejection = rejection(raw);
            if normalized.turns.iter().any(|turn| {
                turn.combined_calls && (turn.first_call..=turn.last_call).contains(&raw.index)
            }) {
                rejection.get_or_insert("aggregatedCall");
            }
            let native_call = self.key.id(
                "native-call",
                &[id.as_bytes(), raw.source_record_id.as_bytes()],
            );
            let occurrence = self.key.id(
                "call-occurrence",
                &[
                    session.source.as_bytes(),
                    call_id.as_bytes(),
                    &raw.index.to_le_bytes(),
                ],
            );
            let prompt = prompt_tokens(&raw.reported_usage).map(|tokens| tokens as u64);
            let usage = &raw.reported_usage;
            let stopped = matches!(
                raw.stop_reason.as_deref(),
                Some("stop" | "end_turn" | "toolUse" | "tool_use" | "tool_calls")
            );
            let plain = response.is_some_and(|i| plain_output(&items[i]))
                && raw.tool_calls_after.is_empty();
            let accepted = rejection.is_none();
            let count = |count: Option<u64>| count.map(|n| blake3::hash(&n.to_le_bytes()));
            self.duplicates.observe(Observation {
                occurrence,
                session: id,
                harness,
                native_call,
                copied_call: dedup_id,
                quality: [
                    accepted,
                    plain && output_reference(raw).is_ok(),
                    prompt.is_some(),
                    usage.output.is_some(),
                    stopped,
                    content.is_some(),
                ],
                evidence: if accepted {
                    [
                        (prompt.is_some() || stopped && usage.output.is_some())
                            .then(|| blake3::hash(&target)),
                        count(prompt),
                        count(usage.output.filter(|_| stopped)),
                        count(usage.reasoning.filter(|_| stopped)),
                        if stopped { content } else { None },
                        (stopped
                            && usage.output_reasoning_relationship
                                != OutputReasoningRelationship::Unknown)
                            .then(|| blake3::hash(&[usage.output_reasoning_relationship as u8])),
                    ]
                } else {
                    [None; 6]
                },
            });
            let context = context_id(self.key, raw, &item_index, &fingerprints);
            calls.push(Call {
                raw,
                id: call_id,
                occurrence,
                previous: calls.last().map(|call| call.occurrence),
                previous_raw: calls.last().map(|call| call.raw),
                context,
                response,
                rejection,
            });
        }
        let mut registry = ProfileRegistry::default();
        let mut parity_items = HashSet::new();
        let mut projected = HashMap::new();
        for (index, call) in calls.iter().enumerate() {
            let profile = registry.profile(&call.raw.target, TokenizationPolicy::Auto);
            self.output(session, call, &profile, &items, &mut registry, out)?;
            self.request(
                session,
                call,
                index.checked_sub(1).map(|i| &calls[i]),
                &profile,
                &items,
                &item_index,
                &mut registry,
                &mut projected,
                out,
            )?;
            // The parity target is the route at which the text was recorded or read, not
            // a guessed target for sessions without calls. Count each item once per route.
            let response = call.response.filter(|_| call.rejection.is_none());
            let context_indexes = call
                .raw
                .context_item_ids
                .iter()
                .filter_map(|id| item_index.get(id.as_ref()).copied());
            for i in response.into_iter().chain(context_indexes) {
                if parity_items.insert((&call.raw.target, i)) {
                    self.parity(
                        session,
                        &call.raw.target,
                        &profile,
                        &items[i],
                        &mut registry,
                        out,
                    )?;
                }
            }
        }
        Ok(())
    }

    #[allow(clippy::too_many_arguments)]
    fn output(
        &self,
        session: Session<'_>,
        call: &Call<'_>,
        profile: &TokenizationProfile,
        items: &[NormalizedContextItem],
        registry: &mut ProfileRegistry,
        out: &mut impl Write,
    ) -> Result<(), Failure> {
        let mut parts = Parts {
            values: Vec::new(),
            exclusions: BTreeSet::new(),
        };
        parts.exclusions.extend(call.rejection);
        if !complete_target(&call.raw.target) {
            parts.exclusions.insert("targetIncomplete");
        }
        if !matches!(call.raw.stop_reason.as_deref(), Some("stop" | "end_turn")) {
            parts.exclusions.insert("outputStopUnverified");
        }
        let usage = &call.raw.reported_usage;
        let recorded = output_bucket(usage);
        let mut reference = recorded;
        let mut kind = Trial::Output.reference();
        match output_comparison_bucket(usage) {
            Ok((count, label)) => {
                reference = Some(count);
                kind = label;
            }
            Err(code) => {
                parts.exclusions.insert(code);
            }
        }
        let mut strict = false;
        let item = call.response.map(|i| &items[i]);
        let mut text_item = None;
        if let Some(item) = item {
            if let Some(text) =
                single_output_text(item).filter(|_| call.raw.tool_calls_after.is_empty())
            {
                if !plain_output(item)
                    && usage.output_reasoning_relationship
                        == OutputReasoningRelationship::IncludesReasoning
                    && usage.reasoning == Some(0)
                {
                    parts.exclusions.insert("outputReasoningRecordMismatch");
                }
                strict = session.harness == Harness::Pi
                    && direct_plain_output_route(&call.raw.target)
                    && usage.reasoning == Some(0)
                    && plain_output(item);
                // Count only the visible text, never the response's own usage or reasoning.
                let mut visible = item.clone();
                visible.payload =
                    TokenizationPayload::UserMessage(crate::domain::MessageContent::text(text));
                text_item = Some((item, projection(&visible, profile, registry)));
            } else {
                parts.exclusions.insert("notPlainTextOutput");
            }
        } else {
            parts.exclusions.insert("outputItemUnmatched");
        }
        if let Some((item, projected)) = &text_item {
            if let Some(code) = projected.exclusion {
                parts.exclusions.insert(code);
            } else {
                parts.values.push(self.part(session.id, item, projected));
            }
        }
        let mut case = Case::usage(
            session,
            Trial::Output,
            call,
            profile,
            parts,
            reference,
            strict,
        );
        case.reference_kind = kind;
        if case.evidence == "diagnostic" {
            case.exclusions.insert("outputCompletenessUnverified");
        }
        self.write(case, out)
    }

    #[allow(clippy::too_many_arguments)]
    fn request(
        &self,
        session: Session<'_>,
        call: &Call<'_>,
        previous: Option<&Call<'_>>,
        profile: &TokenizationProfile,
        items: &[NormalizedContextItem],
        index: &HashMap<&str, usize>,
        registry: &mut ProfileRegistry,
        projected: &mut HashMap<(String, usize), Projected>,
        out: &mut impl Write,
    ) -> Result<(), Failure> {
        let ids = &call.raw.context_item_ids;
        let preceding = previous.map(|call| call.raw);
        let a = prompt_tokens(&call.raw.reported_usage);
        if session
            .limitations
            .iter()
            .any(|code| matches!(*code, "inferredUnsentHistory" | "inferredContextReset"))
        {
            for trial in [Trial::WholeContext, Trial::InputGrowth] {
                let parts = Parts {
                    values: Vec::new(),
                    exclusions: BTreeSet::from(["usageInferredContext"]),
                };
                self.write(
                    Case::usage(
                        session,
                        trial,
                        call,
                        profile,
                        parts,
                        matches!(trial, Trial::WholeContext).then_some(a).flatten(),
                        false,
                    ),
                    out,
                )?;
            }
            return Ok(());
        }
        let mut whole = BTreeSet::new();
        if let Some(code) = call.rejection {
            whole.insert(code);
        }
        if a.is_none() {
            whole.insert("missingOrInvalidPromptTotal");
        }
        if session.limitations.contains(&"projectedRequestBoundaries") {
            whole.insert("callBoundaryUnverified");
        }
        if session.limitations.contains(&"ambiguousPruningBoundary") {
            whole.insert("contextBoundaryUnverified");
        }
        if call.raw.compaction_before.is_some() {
            whole.insert("compactionBoundary");
        }
        if ids.is_empty() {
            whole.insert("emptyContext");
        }
        if !known_provider_model(&call.raw.target) {
            whole.insert("targetIncomplete");
        }
        let mut growth = whole.clone();
        if !complete_target(&call.raw.target) {
            growth.insert("targetIncomplete");
        }
        let mut growth_caveats = BTreeSet::new();
        let mut whole_caveats = BTreeSet::new();
        let mut added = &ids[ids.len()..];
        let mut delta = None;
        if let Some(previous) = previous {
            if let Some(code) = previous.rejection {
                growth.insert(code);
            }
            if previous.raw.target != call.raw.target {
                growth.insert("targetChanged");
            }
            if previous.raw.compaction_before.is_some() {
                growth.insert("compactionBoundary");
            }
            if call.raw.index.checked_sub(1) != Some(previous.raw.index) {
                growth.insert("callBoundaryUnverified");
            }
            if previous
                .raw
                .reported_usage
                .reasoning
                .is_some_and(|value| value > 0)
            {
                growth.insert("addedReasoningUnmeasured");
            }
            match ids.strip_prefix(previous.raw.context_item_ids.as_slice()) {
                Some([]) => {
                    growth.insert("noAddedContext");
                }
                Some(suffix) => {
                    added = suffix;
                }
                None => {
                    growth.insert("contextNotAppendOnly");
                }
            }
            delta = a
                .zip(prompt_tokens(&previous.raw.reported_usage))
                .map(|(a, b)| a - b);
            if delta.is_none() {
                growth.insert("missingOrInvalidPromptTotal");
            }
        } else {
            growth.insert("noPrecedingCall");
        }
        // Invalid transitions do not define a comparison reference, even if both totals exist.
        if !growth
            .iter()
            .all(|code| matches!(*code, "addedReasoningUnmeasured" | "noAddedContext"))
        {
            delta = None;
        }
        // Claude Code can omit attachments entirely from the item IDs. We cannot
        // tell whether an absent attachment is retained or newly added for this pair.
        if session.harness == Harness::ClaudeCode
            && session.limitations.contains(&"unrenderedAttachments")
        {
            growth.insert("unrenderedAttachmentBoundaryUnverified");
        }
        let mut unique = HashSet::new();
        for (position, id) in ids.iter().enumerate() {
            if !unique.insert(id) {
                whole.insert("duplicateContextItem");
                growth.insert("duplicateContextItem");
                delta = None;
            }
            if let Some(&i) = index.get(id.as_ref()) {
                let item = &items[i];
                if position >= ids.len() - added.len()
                    && matches!(
                        item.payload,
                        TokenizationPayload::SystemPrompt { .. }
                            | TokenizationPayload::ToolDefinition { .. }
                    )
                {
                    growth.insert("systemOrToolLoadoutChanged");
                    delta = None;
                }
                for reason in payload_exclusions(&item.payload) {
                    let whole_omission = match &item.payload {
                        TokenizationPayload::UnrecordedContext { .. } => {
                            Some("wholeUnrecordedContextOmitted")
                        }
                        TokenizationPayload::ReportedThinking { .. } => {
                            Some("wholeReasoningOmitted")
                        }
                        _ if reason == "retainedReasoningUnmeasured"
                            && !payload_exclusions(&item.payload).any(|other| other != reason) =>
                        {
                            Some("wholeReasoningOmitted")
                        }
                        _ => None,
                    };
                    if let Some(code) = whole_omission.filter(|_| session.harness == Harness::Pi) {
                        whole_caveats.insert(code);
                    } else {
                        whole.insert(reason);
                    }
                    if position >= ids.len() - added.len() {
                        growth.insert(match &item.payload {
                            TokenizationPayload::ReportedThinking { .. } => {
                                "addedReasoningUnmeasured"
                            }
                            TokenizationPayload::UnrecordedContext { .. } => {
                                "addedUnrecordedContext"
                            }
                            _ if reason == "retainedReasoningUnmeasured" => {
                                "addedReasoningUnmeasured"
                            }
                            _ => reason,
                        });
                    } else if !added.is_empty() {
                        growth_caveats.insert(match &item.payload {
                            TokenizationPayload::ReportedThinking { .. } => {
                                "retainedReasoningCancellationUnverified"
                            }
                            TokenizationPayload::UnrecordedContext { .. } => {
                                "retainedUnrecordedContextCancellationUnverified"
                            }
                            _ if reason == "retainedReasoningUnmeasured" => {
                                "retainedReasoningCancellationUnverified"
                            }
                            _ => "retainedPayloadCancellationUnverified",
                        });
                    }
                }
                if item.metadata.contains_key("inherited")
                    || item.kind == ContextItemKind::BranchSummary
                {
                    growth.insert("inheritedOrBranchHistory");
                    delta = None;
                }
            } else {
                whole.insert("contextItemMissing");
                growth.insert("contextItemMissing");
                delta = None;
            }
        }
        // Fill the cache before borrowing its strings for the case rows.
        for id in ids.iter().filter(|_| ids.len() <= MAX_PARTS) {
            if let Some(&i) = index.get(id.as_ref()) {
                projected.entry((profile.id.clone(), i)).or_insert_with(|| {
                    if session.harness == Harness::Pi {
                        if let Some(visible) = assistant_without_reasoning(&items[i]) {
                            return projection(&visible, profile, registry);
                        }
                    }
                    projection(&items[i], profile, registry)
                });
            }
        }
        for (trial, selected, errors, reference, caveats) in [
            (Trial::WholeContext, ids.as_slice(), whole, a, whole_caveats),
            (Trial::InputGrowth, added, growth, delta, growth_caveats),
        ] {
            let parts =
                self.request_parts(session, profile, selected, errors, index, items, projected);
            let mut case = Case::usage(session, trial, call, profile, parts, reference, false);
            case.exclusions.extend(caveats);
            if case.evidence == "diagnostic" {
                case.exclusions.insert("requestFramingUnverified");
                case.exclusions.insert("requestSettingsUnverified");
                if !session.limitations.is_empty()
                    || session.harness != Harness::Pi
                    || !complete_target(&call.raw.target)
                    || call.raw.stop_reason.is_none()
                    || preceding.is_some_and(|call| call.stop_reason.is_none())
                {
                    case.exclusions.insert("incompleteSourceContext");
                }
                if !call.raw.tool_loadout_known
                    || matches!(trial, Trial::InputGrowth)
                        && preceding.is_some_and(|p| !p.tool_loadout_known)
                {
                    case.exclusions.insert("toolLoadoutUnverified");
                }
                if !ids
                    .iter()
                    .filter_map(|id| index.get(id.as_ref()))
                    .any(|&i| {
                        matches!(
                            items[i].payload,
                            TokenizationPayload::SystemPrompt { complete: true, .. }
                        )
                    })
                {
                    case.exclusions.insert("systemPromptUnverified");
                }
                if matches!(trial, Trial::InputGrowth)
                    && reference.is_some_and(|tokens| tokens <= 0)
                {
                    case.exclusions.insert("nonPositiveGrowth");
                }
            }
            self.write(case, out)?;
        }
        Ok(())
    }

    #[allow(clippy::too_many_arguments)]
    fn request_parts<'b>(
        &self,
        session: Session<'_>,
        profile: &TokenizationProfile,
        selected: &[std::sync::Arc<str>],
        mut exclusions: BTreeSet<Failure>,
        index: &HashMap<&str, usize>,
        items: &'b [NormalizedContextItem],
        projected: &'b HashMap<(String, usize), Projected>,
    ) -> Parts<'b> {
        let mut values = Vec::new();
        let mut part_ids = HashSet::new();
        let mut bytes = 0;
        if selected.len() > MAX_PARTS {
            exclusions.insert("caseTooLarge");
        } else {
            for id in selected {
                if !part_ids.insert(id) {
                    exclusions.insert("duplicateContextItem");
                    continue;
                }
                let Some(&i) = index.get(id.as_ref()) else {
                    continue;
                };
                if session.harness == Harness::Pi && derived(&items[i].payload) {
                    // The omission is reported separately. Neither prior output usage nor
                    // an inferred current request residual is a text prediction.
                    continue;
                }
                let Some(part) = projected.get(&(profile.id.clone(), i)) else {
                    exclusions.insert("caseTooLarge");
                    break;
                };
                if let Some(code) = part.exclusion {
                    exclusions.insert(code);
                    continue;
                }
                bytes += part.text.len();
                if bytes > MAX_CASE_BYTES {
                    values.clear();
                    exclusions.insert("caseTooLarge");
                    break;
                }
                values.push(self.part(session.id, &items[i], part));
            }
        }
        Parts { values, exclusions }
    }

    fn part<'b>(
        &self,
        session: Id,
        item: &'b NormalizedContextItem,
        projected: &'b Projected,
    ) -> Part<'b> {
        Part {
            id: self
                .key
                .id("part", &[session.as_bytes(), item.id.as_bytes()])
                .to_hex()
                .to_string(),
            kind: item.kind.as_str(),
            text: &projected.text,
            baseline_tokens: projected.baseline,
        }
    }

    #[allow(clippy::too_many_arguments)]
    fn parity(
        &mut self,
        session: Session<'_>,
        target: &ModelTarget,
        profile: &TokenizationProfile,
        item: &NormalizedContextItem,
        registry: &mut ProfileRegistry,
        out: &mut impl Write,
    ) -> Result<(), Failure> {
        use TokenizationPayload::*;
        let mut texts = Vec::new();
        match &item.payload {
            UserMessage(content) | ToolResult { content, .. } => {
                for part in &content.parts {
                    if let ContentPart::Text(text) = part {
                        texts.push((item.kind.as_str(), Cow::Borrowed(text.as_str())));
                    }
                }
            }
            AssistantMessage { blocks, .. } => {
                for block in blocks {
                    match block {
                        AssistantContentBlock::Text(text) => {
                            texts.push(("assistantMessage", Cow::Borrowed(text.as_str())));
                        }
                        AssistantContentBlock::ToolCall {
                            name, arguments, ..
                        } => {
                            texts.push(("toolArguments", Cow::Borrowed(arguments.as_str())));
                            if name.len() + arguments.len() <= MAX_PART_BYTES {
                                let rendered = project_payload(
                                    &AssistantMessage {
                                        blocks: vec![block.clone()],
                                        source_provider: None,
                                        source_model: None,
                                        source_api: None,
                                        thinking_reported: false,
                                    },
                                    profile.projection_target(),
                                    profile.projection_rules(),
                                );
                                texts.push(("renderedToolCall", Cow::Owned(rendered.text)));
                            }
                        }
                        _ => (),
                    }
                }
            }
            _ => (),
        }
        let target_key = target_bytes(target)?;
        for (kind, text) in texts {
            let text = text.as_ref();
            let subject = self.key.id(
                "parity-text",
                &[&target_key, kind.as_bytes(), text.as_bytes()],
            );
            if !self.text.insert(subject) {
                continue;
            }
            let mut exclusions = BTreeSet::new();
            let mut parts = Vec::new();
            let encoding = published_encoding(target);
            let mut reference = None;
            if text.len() > MAX_PART_BYTES {
                exclusions.insert("partTooLarge");
            } else {
                let raw = NormalizedContextItem {
                    id: "".into(),
                    kind: item.kind,
                    label: String::new(),
                    source_record_id: None,
                    source_tool_call_id: None,
                    metadata: Default::default(),
                    serialized_size_bytes: text.len() as u64,
                    payload: UserMessage(crate::domain::MessageContent::text(text)),
                    presence: Vec::new(),
                };
                let count = registry.estimate(&raw, profile, target).tokens;
                parts.push(Part {
                    id: subject.to_hex().to_string(),
                    kind,
                    text,
                    baseline_tokens: count,
                });
                reference = encoding
                    .and_then(tiktoken::get_encoding)
                    .and_then(|bpe| i64::try_from(bpe.count(text)).ok());
                if reference.is_none() {
                    exclusions.insert("noVerifiedTextEncoding");
                }
            }
            let case = Case {
                session,
                trial: Trial::TextParity,
                subject,
                target,
                call: None,
                profile,
                parts,
                exclusions,
                reference,
                reference_kind: if reference.is_some() {
                    "publishedEncodingTiktoken4.1.2"
                } else {
                    Trial::TextParity.reference()
                },
                evidence: if reference.is_some() {
                    "parity"
                } else {
                    "unverified"
                },
            };
            self.write(case, out)?;
        }
        Ok(())
    }

    fn write(&self, case: Case<'_>, out: &mut impl Write) -> Result<(), Failure> {
        let Case {
            session,
            trial,
            subject,
            call,
            target,
            profile,
            mut parts,
            mut exclusions,
            mut reference,
            mut reference_kind,
            mut evidence,
        } = case;
        // Transcript labels can be arbitrary strings. Only export identifiers
        // accepted by the aggregate reporter; do not report a path as a model ID.
        let report_target = ModelTarget {
            provider: report_label(&target.provider, false),
            model: report_label(&target.model, true),
            api: report_label(&target.api, false),
        };
        if report_target != *target {
            exclusions.insert("invalidTargetLabel");
            evidence = "unverified";
            // Different raw routes can become the same exported target. Keep coverage
            // rows, but do not submit parity text for an unidentified route or collide
            // with a real parity case whose source explicitly omitted a target field.
            if matches!(trial, Trial::TextParity) {
                parts.clear();
                reference = None;
            }
        }
        let bytes = parts.iter().map(|part| part.text.len()).sum::<usize>();
        let total = self.session_text_bytes.get() + bytes;
        if total > MAX_SESSION_TEXT_BYTES {
            parts.clear();
            exclusions.insert("sessionCaseBudgetExceeded");
            evidence = "unverified";
        } else {
            self.session_text_bytes.set(total);
        }
        if matches!(trial, Trial::Output) && evidence == "unverified" {
            // A non-reasoning comparison bucket applies only to eligible output.
            // Keep the independently recorded bucket for coverage instead.
            if reference.is_some() {
                reference = call.and_then(|call| output_bucket(&call.raw.reported_usage));
            }
            reference_kind = trial.reference();
        }
        let previous = if matches!(trial, Trial::InputGrowth) {
            call.and_then(|call| call.previous)
        } else {
            None
        };
        let trial = trial.label();
        let id = self.key.id(
            "case",
            &[session.id.as_bytes(), subject.as_bytes(), trial.as_bytes()],
        );
        let row = json!({
            "_occurrence": call.map(|call| call.occurrence.to_hex().to_string()),
            "_previousOccurrence": previous.map(|id| id.to_hex().to_string()),
            "schemaVersion": SCHEMA, "evidencePolicy": EVIDENCE_POLICY, "caseId": id.to_hex().as_str(),
            "sessionId": session.id.to_hex().as_str(), "groupId": null,
            "trial": trial, "harness": session.harness, "target": target_json(&report_target),
            "referenceTokens": reference, "referenceKind": reference_kind,
            "evidence": evidence, "exclusions": exclusions, "parts": parts,
            "usageEvidence": call.map(|call| {
                let usage = &call.raw.reported_usage;
                let output = trial == "output";
                let growth = trial == "inputGrowth";
                let outcome = call.rejection.unwrap_or({
                    if matches!(call.raw.stop_reason.as_deref(), Some("stop" | "end_turn" | "toolUse" | "tool_use" | "tool_calls")) {
                        "completedStopRecorded"
                    } else {
                        "completionUnverified"
                    }
                });
                json!({
                    "current": usage_state(usage, output),
                    "preceding": if growth { call.previous_raw.map(|raw| usage_state(&raw.reported_usage, false)) } else { None },
                    "callOutcome": outcome,
                    "outputAccounting": output.then_some(usage.output_reasoning_relationship),
                    "reasoning": if output { Some(reasoning_state(usage)) } else if growth {
                        call.previous_raw.map(|raw| reasoning_state(&raw.reported_usage))
                    } else { None },
                })
            }),
            "metadata": {
                "baselineProfile": profile.id,
                "baselineFamily": profile.family.as_str(), "baselineMethod": profile.method.as_str(),
                "baselineFallback": profile.family == TokenizerFamily::CharacterHeuristic,
                "sourceSnapshotId": session.source.to_hex().as_str(),
                "sourceLimitations": session.limitations, "framing": "contentOnly",
                "callId": call.map(|call| call.id.to_hex().to_string()),
                "contextId": call.map(|call| call.context.to_hex().to_string()),
                "activeBranchId": session.branch.to_hex().as_str(),
                "promptAccounting": call.map(|call| {
                    let usage = &call.raw.reported_usage;
                    match (prompt_tokens(usage), usage.input_total) {
                        (Some(_), Some(_)) => "fullTotal",
                        (Some(_), None) => "separateBuckets",
                        (None, _) => "missingOrInvalid",
                    }
                }),
                "outputAccounting": call.map(|call| call.raw.reported_usage.output_reasoning_relationship),
            },
        });
        serde_json::to_writer(&mut *out, &row).map_err(|_| "writeFailed")?;
        out.write_all(b"\n").map_err(|_| "writeFailed")
    }
}

fn session_id(key: &Identity, harness: Harness, native: &str) -> Id {
    key.id("session", &[harness.as_str().as_bytes(), native.as_bytes()])
}

fn target_json(target: &ModelTarget) -> Value {
    json!({"provider": target.provider, "model": target.model, "api": target.api})
}

fn report_label(value: &Option<String>, namespaced: bool) -> Option<String> {
    let value = value.as_ref()?;
    let bytes = value.as_bytes();
    if bytes.len() > 192
        || (bytes.first().is_some_and(u8::is_ascii_alphabetic) && bytes.get(1..3) == Some(b":/"))
        || (!namespaced && value.contains('/'))
        || !value.split('/').all(|segment| {
            segment
                .as_bytes()
                .first()
                .is_some_and(u8::is_ascii_alphanumeric)
                && segment
                    .bytes()
                    .all(|byte| byte.is_ascii_alphanumeric() || b"_.:+@-".contains(&byte))
        })
    {
        return None;
    }
    Some(value.clone())
}

fn target_bytes(target: &ModelTarget) -> Result<Vec<u8>, Failure> {
    serde_json::to_vec(&target_json(target)).map_err(|_| "invalidTarget")
}

fn context_id(
    key: &Identity,
    call: &NormalizedModelCall,
    indexes: &HashMap<&str, usize>,
    fingerprints: &[Id],
) -> Id {
    let mut hash = blake3::Hasher::new_keyed(&key.0);
    hash.update(b"request-context-v1\0");
    for id in &call.context_item_ids {
        hash.update(&(id.len() as u64).to_le_bytes());
        hash.update(id.as_bytes());
        if let Some(&i) = indexes.get(id.as_ref()) {
            hash.update(fingerprints[i].as_bytes());
        } else {
            hash.update(&[0; 32]);
        }
    }
    hash.finalize()
}

fn response_item(
    harness: Harness,
    call: &NormalizedModelCall,
    items: &[NormalizedContextItem],
    index: &HashMap<&str, usize>,
    by_record: &HashMap<&str, Vec<usize>>,
) -> Option<usize> {
    if harness == Harness::ClaudeCode {
        index
            .get(format!("claude-code:assistant:{}", call.source_record_id).as_str())
            .copied()
    } else if harness == Harness::Codex {
        let line = call.source_record_id.strip_prefix("line-")?;
        index
            .get(format!("codex:response:{line}").as_str())
            .copied()
    } else {
        match by_record.get(call.source_record_id.as_str())?.as_slice() {
            [i] if !items[*i].metadata.contains_key("inherited") => Some(*i),
            _ => None,
        }
    }
}

fn rejection(call: &NormalizedModelCall) -> Option<Failure> {
    if call.reported_usage.placeholder.is_some() {
        return Some("usagePlaceholder");
    }
    if call.retried {
        return Some("retriedCall");
    }
    match call.stop_reason.as_deref() {
        Some("error" | "aborted" | "cancelled" | "canceled" | "failed" | "incomplete") => {
            Some("unsuccessfulCall")
        }
        Some("compaction-call" | "compaction") => Some("compactionCall"),
        _ => None,
    }
}

fn prompt_tokens(usage: &ReportedUsage) -> Option<i64> {
    if usage.placeholder.is_some() {
        return None;
    }
    let (total, _) = reported_prompt_tokens(usage);
    total
        .filter(|&total| total > 0 && usage.input_total.is_none_or(|recorded| recorded == total))
        .and_then(|total| i64::try_from(total).ok())
}

fn usage_state(usage: &ReportedUsage, output: bool) -> &'static str {
    if usage.placeholder.is_some() {
        return "placeholder";
    }
    if output {
        return match (output_bucket(usage), usage.recorded_output) {
            (Some(_), _) => "recorded",
            (None, Some(_)) => "invalid",
            (None, None) => "missing",
        };
    }
    if prompt_tokens(usage).is_some() {
        "recorded"
    } else if [
        usage.input,
        usage.cache_read,
        usage.cache_write,
        usage.input_total,
    ]
    .into_iter()
    .all(|bucket| bucket.is_none())
    {
        "missing"
    } else {
        "invalidOrIncomplete"
    }
}

fn reasoning_state(usage: &ReportedUsage) -> &'static str {
    match usage.reasoning {
        None => "missing",
        Some(0) => "zero",
        Some(count) if count <= MAX_SAFE_JSON_INTEGER => "positive",
        _ => "invalid",
    }
}

fn single_output_text(item: &NormalizedContextItem) -> Option<&str> {
    let TokenizationPayload::AssistantMessage { blocks, .. } = &item.payload else {
        return None;
    };
    let mut text = None;
    for block in blocks {
        match block {
            AssistantContentBlock::Text(value) if text.is_none() && !value.is_empty() => {
                text = Some(value.as_str());
            }
            AssistantContentBlock::Thinking { .. } => (),
            _ => return None,
        }
    }
    text
}

fn assistant_without_reasoning(item: &NormalizedContextItem) -> Option<NormalizedContextItem> {
    if !payload_exclusions(&item.payload).any(|reason| reason == "retainedReasoningUnmeasured") {
        return None;
    }
    let mut visible = item.clone();
    if let TokenizationPayload::AssistantMessage {
        thinking_reported,
        blocks,
        ..
    } = &mut visible.payload
    {
        *thinking_reported = false;
        blocks.retain(|block| !matches!(block, AssistantContentBlock::Thinking { .. }));
    }
    Some(visible)
}

fn plain_output(item: &NormalizedContextItem) -> bool {
    matches!(&item.payload, TokenizationPayload::AssistantMessage { blocks, thinking_reported: false, .. }
        if matches!(blocks.as_slice(), [AssistantContentBlock::Text(text)] if !text.is_empty()))
}

fn output_bucket(usage: &ReportedUsage) -> Option<i64> {
    if usage.placeholder.is_some() {
        return None;
    }
    usage
        .recorded_output
        .filter(|&count| count <= MAX_SAFE_JSON_INTEGER)
        .map(|count| count as i64)
}

fn output_comparison_bucket(usage: &ReportedUsage) -> Result<(i64, &'static str), Failure> {
    let total = output_bucket(usage).ok_or("missingOrInvalidOutputTotal")?;
    match usage.output_reasoning_relationship {
        OutputReasoningRelationship::Unknown => Err("outputAccountingUnverified"),
        OutputReasoningRelationship::ExcludesReasoning if total > 0 => {
            Ok((total, "reportedOutputExcludingReasoning"))
        }
        OutputReasoningRelationship::IncludesReasoning => {
            let reasoning = usage.reasoning.ok_or("outputReasoningUnmeasured")?;
            if reasoning > total as u64 {
                return Err("invalidOutputReasoningBreakdown");
            }
            if total == reasoning as i64 {
                return Err("nonPositiveNonReasoningOutput");
            }
            if reasoning == 0 {
                Ok((total, "reportedOutput"))
            } else {
                Ok((
                    total - reasoning as i64,
                    "reportedOutputMinusRecordedReasoning",
                ))
            }
        }
        _ => Err("nonPositiveNonReasoningOutput"),
    }
}

// Preserve the existing duplicate selection quality rule, independently of scoring policy.
fn output_reference(call: &NormalizedModelCall) -> Result<i64, Failure> {
    if !complete_target(&call.target) {
        return Err("targetIncomplete");
    }
    if !matches!(call.stop_reason.as_deref(), Some("stop" | "end_turn")) {
        return Err("outputStopUnverified");
    }
    if call.reported_usage.output_reasoning_relationship == OutputReasoningRelationship::Unknown {
        return Err("outputAccountingUnverified");
    }
    if call.reported_usage.reasoning != Some(0) {
        return Err("outputReasoningUnmeasured");
    }
    call.reported_usage
        .output
        .filter(|&tokens| tokens > 0 && tokens <= MAX_SAFE_JSON_INTEGER)
        .and_then(|tokens| i64::try_from(tokens).ok())
        .ok_or("missingOrInvalidOutputTotal")
}

fn complete_target(target: &ModelTarget) -> bool {
    [&target.provider, &target.model, &target.api]
        .into_iter()
        .all(|value| value.as_ref().is_some_and(|text| !text.is_empty()))
}

#[test]
fn output_bucket_qualifies_raw_components_without_inventing_a_breakdown() {
    use OutputReasoningRelationship::*;
    let mut usage = ReportedUsage {
        recorded_output: Some(10),
        output: Some(13),
        reasoning: Some(3),
        output_reasoning_relationship: ExcludesReasoning,
        ..ReportedUsage::default()
    };
    assert_eq!(
        output_comparison_bucket(&usage),
        Ok((10, "reportedOutputExcludingReasoning"))
    );
    usage.reasoning = None;
    assert_eq!(
        output_comparison_bucket(&usage),
        Ok((10, "reportedOutputExcludingReasoning"))
    );
    usage.output_reasoning_relationship = Unknown;
    assert_eq!(output_bucket(&usage), Some(10));
    assert_eq!(
        output_comparison_bucket(&usage),
        Err("outputAccountingUnverified")
    );
    usage.output_reasoning_relationship = IncludesReasoning;
    assert_eq!(
        output_comparison_bucket(&usage),
        Err("outputReasoningUnmeasured")
    );
    usage.reasoning = Some(11);
    assert_eq!(
        output_comparison_bucket(&usage),
        Err("invalidOutputReasoningBreakdown")
    );
    usage.reasoning = Some(10);
    assert_eq!(
        output_comparison_bucket(&usage),
        Err("nonPositiveNonReasoningOutput")
    );
    usage.reasoning = Some(3);
    assert_eq!(
        output_comparison_bucket(&usage),
        Ok((7, "reportedOutputMinusRecordedReasoning"))
    );
    usage.recorded_output = None;
    assert_eq!(usage_state(&usage, true), "missing");
    usage.recorded_output = Some(MAX_SAFE_JSON_INTEGER + 1);
    assert_eq!(usage_state(&usage, true), "invalid");
    assert_eq!(
        output_comparison_bucket(&usage),
        Err("missingOrInvalidOutputTotal")
    );
}

fn direct_plain_output_route(target: &ModelTarget) -> bool {
    // Restrict strict output to direct Chat Completions on the text-only reply path
    // of specifically identified GPT-4o models. Other routes may aggregate provider tools
    // even when the recording displays only text.
    published_encoding(target).is_some()
}

fn published_encoding(target: &ModelTarget) -> Option<&'static str> {
    if target.provider.as_deref() != Some("openai")
        || target.api.as_deref() != Some("openai-completions")
    {
        return None;
    }
    match target.model.as_deref()? {
        // Exact published OpenAI model names only, not the production prefix heuristics.
        "gpt-4o"
        | "gpt-4o-2024-05-13"
        | "gpt-4o-2024-08-06"
        | "gpt-4o-2024-11-20"
        | "gpt-4o-mini"
        | "gpt-4o-mini-2024-07-18" => Some("o200k_base"),
        _ => None,
    }
}

fn known_provider_model(target: &ModelTarget) -> bool {
    [&target.provider, &target.model]
        .into_iter()
        .all(|value| value.as_ref().is_some_and(|text| !text.is_empty()))
}

fn derived(payload: &TokenizationPayload) -> bool {
    matches!(
        payload,
        TokenizationPayload::ReportedThinking { .. }
            | TokenizationPayload::UnrecordedContext { .. }
    )
}

fn payload_exclusions(payload: &TokenizationPayload) -> impl Iterator<Item = Failure> {
    use TokenizationPayload::*;
    let text_only = |content: &crate::domain::MessageContent| {
        content
            .parts
            .iter()
            .all(|part| matches!(part, ContentPart::Text(_)))
    };
    let reason = match payload {
        ReportedThinking { .. } | UnrecordedContext { .. } => Some("usageDerivedPayloadExcluded"),
        Unavailable | CommandExecution { .. } => Some("unmeasuredPayload"),
        SystemPrompt {
            complete: false, ..
        }
        | ToolDefinition {
            complete: false, ..
        } => Some("incompleteSystemOrToolDefinition"),
        UserMessage(content) | CustomMessage(content) | ToolResult { content, .. }
            if !text_only(content) =>
        {
            Some("unmeasuredPayload")
        }
        AssistantMessage {
            blocks,
            thinking_reported,
            ..
        } => {
            let reasoning = *thinking_reported
                || blocks
                    .iter()
                    .any(|block| matches!(block, AssistantContentBlock::Thinking { .. }));
            let unmeasured = blocks.iter().any(|block| {
                matches!(
                    block,
                    AssistantContentBlock::Unsupported | AssistantContentBlock::Image(_)
                )
            });
            return [
                reasoning.then_some("retainedReasoningUnmeasured"),
                unmeasured.then_some("unmeasuredPayload"),
            ]
            .into_iter()
            .flatten();
        }
        _ => None,
    };
    [reason, None].into_iter().flatten()
}

fn projection(
    item: &NormalizedContextItem,
    profile: &TokenizationProfile,
    registry: &mut ProfileRegistry,
) -> Projected {
    let excluded = |reason| Projected {
        text: String::new(),
        baseline: None,
        exclusion: Some(reason),
    };
    if let Some(reason) = payload_exclusions(&item.payload).next() {
        return excluded(reason);
    }
    let projected = project_payload(
        &item.payload,
        profile.projection_target(),
        profile.projection_rules(),
    );
    if projected.unavailable || projected.image_tokens != 0 {
        return excluded("unmeasuredPayload");
    }
    if projected.text.len() > MAX_PART_BYTES {
        return excluded("partTooLarge");
    }
    let estimate = registry.estimate(item, profile, profile.projection_target());
    let baseline = (estimate.method != TokenizationMethod::ReportedUsage)
        .then_some(estimate.tokens)
        .flatten();
    Projected {
        text: projected.text,
        baseline,
        exclusion: None,
    }
}
