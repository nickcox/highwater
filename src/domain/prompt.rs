//! Prompt provenance is kept separately from the model's context items.

use super::NormalizedSession;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(crate) enum PromptKind {
    Message,
    Command,
    Queued,
    Skill,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(crate) enum PromptExclusion {
    Harness,
    OtherAgent,
    Empty,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub(crate) enum PromptRecord {
    Typed { text: String, kind: PromptKind },
    ParentTask(String),
    Bb(String),
    Inherited(String),
    Excluded(PromptExclusion),
}

impl PromptRecord {
    pub(crate) fn message(text: &str) -> Self {
        if let Some(line) = first_nonempty_line(text).filter(|line| bb_starter(line).is_some()) {
            Self::Bb(line.to_owned())
        } else if text.trim().is_empty() {
            Self::Excluded(PromptExclusion::Empty)
        } else {
            Self::Typed {
                text: text.to_owned(),
                kind: PromptKind::Message,
            }
        }
    }

    pub(crate) fn typed_text(&self) -> Option<&str> {
        match self {
            Self::Typed { text, .. } => Some(text),
            Self::ParentTask(_) | Self::Inherited(_) | Self::Bb(_) | Self::Excluded(_) => None,
        }
    }

    pub(crate) fn mark_parent_task(&mut self) -> bool {
        if let Self::Typed { text, .. } = self {
            *self = Self::ParentTask(std::mem::take(text));
            true
        } else {
            false
        }
    }
}

/// Prefer user prompts and parent tasks. Use only the header line as a bb fallback.
#[derive(Default)]
pub(crate) struct CataloguePrompt {
    own: Option<String>,
    inherited: Option<String>,
    parent_task: Option<String>,
    bb: Option<String>,
}

impl CataloguePrompt {
    pub(crate) fn observe(&mut self, record: PromptRecord) {
        match record {
            PromptRecord::Typed { text, .. } if self.own.is_none() => {
                self.own = crate::discovery::compact_prompt(&text);
            }
            PromptRecord::ParentTask(text) if self.parent_task.is_none() => {
                self.parent_task = crate::discovery::compact_prompt(&text);
            }
            PromptRecord::Bb(header) if self.bb.is_none() => {
                self.bb = crate::discovery::compact_prompt(&header);
            }
            PromptRecord::Inherited(text) if self.inherited.is_none() => {
                // Allow space for the ellipsis within the inherited prompt's 100 characters.
                self.inherited = crate::discovery::compact_prompt(&text).map(|compacted| {
                    if compacted.chars().count() > 100 {
                        crate::discovery::compact_prompt_with_limit(&text, 99)
                            .expect("a non-empty prompt at a positive limit")
                    } else {
                        compacted
                    }
                });
            }
            _ => {}
        }
    }

    pub(crate) fn has_own_or_task(&self) -> bool {
        self.own.is_some() || self.parent_task.is_some()
    }

    pub(crate) fn finish(self) -> Option<String> {
        self.parent_task
            .or_else(|| match (self.inherited, self.own) {
                (Some(inherited), Some(own)) => {
                    crate::discovery::compact_prompt(&format!("{inherited} → {own}"))
                }
                (inherited, own) => own.or(inherited).or(self.bb),
            })
    }
}

/// Full text in source-record order. Parent tasks remain available on the session
/// with their provenance, but are excluded here.
pub(crate) fn typed_prompts(session: &NormalizedSession) -> impl Iterator<Item = &str> {
    session
        .prompt_records
        .iter()
        .filter_map(PromptRecord::typed_text)
}

pub(crate) fn bb_message_starter(text: &str) -> Option<&'static str> {
    first_nonempty_line(text).and_then(bb_starter)
}

fn first_nonempty_line(text: &str) -> Option<&str> {
    text.lines().map(str::trim).find(|line| !line.is_empty())
}

fn bb_starter(line: &str) -> Option<&'static str> {
    match line {
        "[bb system]" => Some("bbSystem"),
        line if line.starts_with("[bb message from thread:") && line.ends_with(']') => {
            Some("agentMessage")
        }
        line if line.starts_with("[BB workflow ") && line.ends_with(']') => Some("bbWorkflow"),
        _ => None,
    }
}

// Keep a word boundary between adjacent prompts or text parts.
pub(crate) fn append_prompt(text: &mut String, prompt: &str) {
    if !text.is_empty() {
        text.push('\n');
    }
    text.push_str(prompt);
}
