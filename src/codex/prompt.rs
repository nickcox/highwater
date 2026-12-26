use crate::domain::prompt::{PromptExclusion, PromptRecord};
use serde_json::Value;

#[derive(Default)]
pub(super) struct Reader {
    meta_seen: bool,
    pub(super) thread_id: Option<String>,
    forked: bool,
    pub(super) inherited: bool,
    pub(super) guardian: bool,
    parent_task: bool,
    agent_path: Option<String>,
    // Some versions write the user text in both an event and a response item.
    previous: Option<(bool, String)>,
}

impl Reader {
    pub(super) fn apply_meta(&mut self, meta: &Value) -> bool {
        if self.meta_seen {
            return false;
        }
        self.meta_seen = true;
        self.thread_id = super::reconstruct::text(meta, "id");
        self.forked = super::reconstruct::text(meta, "forked_from_id")
            .or_else(|| super::reconstruct::text(meta, "parent_thread_id"))
            .is_some();
        self.inherited = self.forked;
        self.guardian = meta
            .pointer("/source/subagent/other")
            .and_then(Value::as_str)
            == Some("guardian");
        let spawn = meta.pointer("/source/subagent/thread_spawn");
        self.parent_task = spawn.is_some();
        self.agent_path = spawn
            .and_then(|spawn| spawn["agent_path"].as_str())
            .map(str::to_owned);
        true
    }

    pub(super) fn record(&mut self, value: &Value, at: Option<i64>) -> Option<PromptRecord> {
        let payload = &value["payload"];
        let kind = payload["type"].as_str();
        let event = match value["type"].as_str()? {
            "event_msg" if kind == Some("task_started") => {
                self.previous = None;
                if let (true, Some(thread), Some(turn)) = (
                    self.forked,
                    &self.thread_id,
                    super::reconstruct::text(payload, "turn_id"),
                ) {
                    // The thread and turn UUIDv7 values sort in creation order.
                    self.inherited = turn < *thread;
                }
                return None;
            }
            "event_msg" if kind == Some("user_message") => true,
            "response_item" if kind == Some("agent_message") => {
                return Some(self.agent_message(payload));
            }
            "response_item" if kind == Some("message") && payload["role"] == "user" => false,
            _ => return None,
        };
        if self.guardian {
            return Some(PromptRecord::Excluded(PromptExclusion::Harness));
        }
        let text = if event {
            payload["message"].as_str()?.to_owned()
        } else {
            super::reconstruct::prompt_text(payload)
        };
        let mut record = PromptRecord::message(&text, at);
        if matches!(record, PromptRecord::Typed { .. }) {
            if super::reconstruct::harness_label(
                "user",
                text.lines().map(str::trim).find(|line| !line.is_empty()),
            )
            .is_some()
            {
                return Some(PromptRecord::Excluded(PromptExclusion::Harness));
            }
            if self
                .previous
                .as_ref()
                .is_some_and(|(previous_event, previous_text)| {
                    *previous_event != event && previous_text.trim() == text.trim()
                })
            {
                self.previous = None;
                return None;
            }
            self.previous = Some((event, text.clone()));
            if self.inherited {
                return Some(PromptRecord::Inherited(text));
            }
            if self.parent_task && record.mark_parent_task() {
                self.parent_task = false;
            }
        }
        Some(record)
    }

    fn agent_message(&mut self, payload: &Value) -> PromptRecord {
        if self.inherited {
            return PromptRecord::Excluded(PromptExclusion::OtherAgent);
        }
        let from_parent = self.agent_path.as_deref().is_some_and(|path| {
            path.rsplit_once('/').is_some_and(|(parent, _)| {
                payload["author"].as_str() == Some(parent)
                    && payload["recipient"].as_str() == Some(path)
            })
        });
        if self.parent_task && (from_parent || self.agent_path.is_none()) {
            self.parent_task = false;
            if from_parent {
                let text = super::reconstruct::prompt_text(payload);
                if !text.trim().is_empty() && !encrypted_task_header(payload, &text) {
                    return PromptRecord::ParentTask(text);
                }
            }
        }
        PromptRecord::Excluded(PromptExclusion::OtherAgent)
    }
}

// Codex can record the task in an encrypted part and leave only these routing fields visible.
fn encrypted_task_header(payload: &Value, text: &str) -> bool {
    let encrypted = payload["content"]
        .as_array()
        .is_some_and(|parts| parts.iter().any(|part| part["type"] == "encrypted_content"));
    let mut lines = text.trim().lines().map(str::trim);
    encrypted
        && lines
            .next()
            .is_some_and(|line| line.starts_with("Message Type:"))
        && lines
            .next()
            .is_some_and(|line| line.starts_with("Task name:"))
        && lines.next().is_some_and(|line| line.starts_with("Sender:"))
        && lines.next() == Some("Payload:")
        && lines.next().is_none()
}
