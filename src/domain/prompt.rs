use super::{ContentPart, NormalizedSession, TokenizationPayload};
use std::collections::BTreeMap;

const TURN_PROMPT_LIMIT: usize = 640;
const LINE_BREAKS: [char; 4] = ['\r', '\n', '\u{2028}', '\u{2029}'];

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
    Typed {
        text: String,
        kind: PromptKind,
        recorded_at_ms: Option<i64>,
    },
    ParentTask(String),
    Bb(String),
    Inherited(String),
    Excluded(PromptExclusion),
}

impl PromptRecord {
    pub(crate) fn message(text: &str, recorded_at_ms: Option<i64>) -> Self {
        if let Some(line) = first_nonempty_line(text).filter(|line| bb_starter(line).is_some()) {
            Self::Bb(line.to_owned())
        } else if text.trim().is_empty() {
            Self::Excluded(PromptExclusion::Empty)
        } else {
            Self::Typed {
                text: text.to_owned(),
                kind: PromptKind::Message,
                recorded_at_ms,
            }
        }
    }

    pub(crate) fn typed_text(&self) -> Option<&str> {
        match self {
            Self::Typed { text, .. } => Some(text),
            Self::ParentTask(_) | Self::Inherited(_) | Self::Bb(_) | Self::Excluded(_) => None,
        }
    }

    pub(crate) fn turn_prompt(&self) -> Option<String> {
        let text = self.typed_text()?.trim();
        let tag = text
            .split_once(LINE_BREAKS)
            .filter(|(first, _)| is_short_bracketed_tag(first.trim_end()));
        let mut chars = tag
            .map_or("", |(first, _)| first.trim_end())
            .chars()
            .chain(tag.map(|_| ' '))
            .chain(tag.map_or(text, |(_, rest)| rest.trim_start()).chars());
        let mut preview: String = chars.by_ref().take(TURN_PROMPT_LIMIT).collect();
        if chars.next().is_some() {
            preview.pop();
            preview.truncate(preview.trim_end().len());
            preview.push('…');
        }
        Some(preview)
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

pub(crate) fn bb_harness_metadata(payload: &TokenizationPayload) -> BTreeMap<String, String> {
    let TokenizationPayload::UserMessage(content) = payload else {
        return BTreeMap::new();
    };
    let first = content.parts.iter().find_map(|part| match part {
        ContentPart::Text(text) => text.lines().map(str::trim).find(|line| !line.is_empty()),
        _ => None,
    });
    let Some(starter) = first.and_then(bb_message_starter) else {
        return BTreeMap::new();
    };
    BTreeMap::from([
        ("sentBy".into(), "harness".into()),
        ("turnStarter".into(), starter.into()),
    ])
}

pub(crate) fn is_short_bracketed_tag(line: &str) -> bool {
    line.strip_prefix('[')
        .and_then(|s| s.strip_suffix(']'))
        .is_some_and(|tag| (1..=80).contains(&tag.chars().count()) && !tag.contains(['[', ']']))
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

/// One entry per accepted prompt, including those without a recorded time.
pub(crate) fn typed_prompt_times(
    session: &NormalizedSession,
) -> impl Iterator<Item = Option<i64>> + '_ {
    session
        .prompt_records
        .iter()
        .filter_map(|record| match record {
            PromptRecord::Typed { recorded_at_ms, .. } => Some(*recorded_at_ms),
            _ => None,
        })
}

/// Parent tasks have provenance on the session but were not typed into this session.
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

pub(crate) fn append_prompt(text: &mut String, prompt: &str) {
    if !text.is_empty() {
        text.push('\n');
    }
    text.push_str(prompt);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn turn_prompt_trims_joins_a_tag_and_caps_unicode_text() {
        let tail = "猫".repeat(650);
        let prompt = PromptRecord::message(&format!(" \r\n[tag]\n\n First line\n{tail}  "), None);
        let preview = prompt.turn_prompt().unwrap();
        assert!(preview.starts_with("[tag] First line\n"));
        assert!(preview.ends_with('…'));
        assert_eq!(preview.chars().count(), TURN_PROMPT_LIMIT);
        assert_eq!(
            PromptRecord::message(" \n First\nSecond  ", None)
                .turn_prompt()
                .as_deref(),
            Some("First\nSecond")
        );
    }
}
