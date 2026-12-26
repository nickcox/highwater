use crate::domain::prompt::{PromptExclusion, PromptKind, PromptRecord};
use serde_json::Value;

pub(super) struct Reader {
    parent_task: bool,
    pending_command: Option<(PromptRecord, bool)>,
    // Queue attachments can occur between a command and its next user record.
    pending_attachments: Vec<(PromptRecord, bool)>,
}

impl Reader {
    pub(super) fn new(parent_task: bool) -> Self {
        Self {
            parent_task,
            pending_command: None,
            pending_attachments: Vec::new(),
        }
    }

    pub(super) fn read(&mut self, value: &Value, mut emit: impl FnMut(PromptRecord)) {
        let inherited = value.get("forkedFrom").is_some();
        let (text, kind) = match value["type"].as_str() {
            Some("user") => {
                let text = text_parts(&value["message"]["content"]);
                let skill_expansion =
                    value["isMeta"] == true && text.starts_with("Base directory for this skill:");
                self.flush_command(skill_expansion.then_some(inherited), &mut emit);
                (text, PromptKind::Message)
            }
            Some("attachment") if value["attachment"]["type"] == "queued_command" => {
                let attachment = &value["attachment"];
                let exclusion = if attachment["commandMode"] != "prompt" {
                    Some(PromptExclusion::Harness)
                } else if attachment.get("origin").is_some()
                    && attachment["origin"]["kind"] != "human"
                {
                    Some(PromptExclusion::OtherAgent)
                } else if attachment["isMeta"] == true {
                    Some(PromptExclusion::Harness)
                } else {
                    None
                };
                if let Some(exclusion) = exclusion {
                    self.emit_or_buffer(PromptRecord::Excluded(exclusion), inherited, emit);
                    return;
                }
                (text_parts(&attachment["prompt"]), PromptKind::Queued)
            }
            _ => return,
        };
        let trimmed = text.trim_start();
        let recorded_at_ms = value["timestamp"]
            .as_str()
            .and_then(|time| chrono::DateTime::parse_from_rfc3339(time).ok())
            .map(|time| time.timestamp_millis());
        let mut prompt = PromptRecord::message(&text, recorded_at_ms);
        if matches!(prompt, PromptRecord::Typed { .. }) {
            prompt = if value["isMeta"] == true
                || value["isCompactSummary"] == true
                || super::reconstruct::harness_starter(trimmed).is_some()
            {
                PromptRecord::Excluded(PromptExclusion::Harness)
            } else if trimmed.starts_with("<command-name>")
                || trimmed.starts_with("<command-message>")
            {
                match typed_command(trimmed) {
                    Some(text) if kind == PromptKind::Message => {
                        self.pending_command = Some((
                            PromptRecord::Typed {
                                text,
                                kind: PromptKind::Command,
                                recorded_at_ms,
                            },
                            inherited,
                        ));
                        return;
                    }
                    _ => PromptRecord::Excluded(PromptExclusion::Harness),
                }
            } else if trimmed.starts_with('<') {
                PromptRecord::Excluded(PromptExclusion::Harness)
            } else {
                PromptRecord::Typed {
                    text,
                    kind,
                    recorded_at_ms,
                }
            };
        }
        self.emit_or_buffer(prompt, inherited, emit);
    }

    pub(super) fn finish(&mut self, mut emit: impl FnMut(PromptRecord)) {
        self.flush_command(None, &mut emit);
    }

    fn flush_command(
        &mut self,
        expansion_history: Option<bool>,
        emit: &mut impl FnMut(PromptRecord),
    ) {
        if let Some((command, inherited)) = self.pending_command.take() {
            let prompt = if expansion_history == Some(inherited) {
                command
            } else {
                PromptRecord::Excluded(PromptExclusion::Harness)
            };
            emit(self.with_origin(prompt, inherited));
        }
        for (prompt, inherited) in std::mem::take(&mut self.pending_attachments) {
            emit(self.with_origin(prompt, inherited));
        }
    }

    fn emit_or_buffer(
        &mut self,
        prompt: PromptRecord,
        inherited: bool,
        mut emit: impl FnMut(PromptRecord),
    ) {
        if self.pending_command.is_some() {
            self.pending_attachments.push((prompt, inherited));
        } else {
            emit(self.with_origin(prompt, inherited));
        }
    }

    fn with_origin(&mut self, mut prompt: PromptRecord, inherited: bool) -> PromptRecord {
        if inherited {
            if let PromptRecord::Typed { text, .. } = prompt {
                return PromptRecord::Inherited(text);
            }
        } else if self.parent_task && prompt.mark_parent_task() {
            self.parent_task = false;
        }
        prompt
    }
}

fn text_parts(content: &Value) -> String {
    content.as_str().map(str::to_owned).unwrap_or_else(|| {
        content
            .as_array()
            .into_iter()
            .flatten()
            .filter(|part| part["type"] == "text")
            .filter_map(|part| part["text"].as_str())
            .collect::<Vec<_>>()
            .join("\n")
    })
}

fn typed_command(text: &str) -> Option<String> {
    let tag = |name: &str| {
        let start = text.find(&format!("<{name}>"))? + name.len() + 2;
        let end = start + text[start..].find(&format!("</{name}>"))?;
        Some(text[start..end].trim())
    };
    let name = tag("command-name").filter(|name| name.starts_with('/'))?;
    Some(match tag("command-args").filter(|args| !args.is_empty()) {
        Some(args) => format!("{name} {args}"),
        None => name.to_owned(),
    })
}
