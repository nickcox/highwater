use crate::domain::prompt::{PromptExclusion, PromptKind, PromptRecord};
use chrono::{DateTime, FixedOffset};
use serde_json::Value;

/// A fork copies entries with their original timestamps under a new session header.
pub(crate) fn forked_at(header: &Value) -> Option<DateTime<FixedOffset>> {
    header.get("parentSession")?;
    timestamp(header)
}

fn timestamp(record: &Value) -> Option<DateTime<FixedOffset>> {
    DateTime::parse_from_rfc3339(record["timestamp"].as_str()?).ok()
}

pub(crate) fn record(
    value: &Value,
    forked_at: Option<DateTime<FixedOffset>>,
) -> Option<PromptRecord> {
    if value["type"] != "message" || value["message"]["role"] != "user" {
        return None;
    }
    let content = &value["message"]["content"];
    let text = content.as_str().map(str::to_owned).unwrap_or_else(|| {
        content
            .as_array()
            .into_iter()
            .flatten()
            .filter(|part| part["type"] == "text")
            .filter_map(|part| part["text"].as_str())
            .collect::<Vec<_>>()
            .join("\n")
    });
    let recorded = timestamp(value);
    let recorded_at_ms = recorded.map(|at| at.timestamp_millis());
    let prompt = if text.trim_start().starts_with("<skill ") {
        typed_skill(&text).map_or(PromptRecord::Excluded(PromptExclusion::Harness), |text| {
            PromptRecord::Typed {
                text,
                kind: PromptKind::Skill,
                recorded_at_ms,
            }
        })
    } else {
        PromptRecord::message(&text, recorded_at_ms)
    };
    Some(match prompt {
        PromptRecord::Typed { text, .. }
            if forked_at.is_some_and(|at| recorded.is_some_and(|recorded| recorded < at)) =>
        {
            PromptRecord::Inherited(text)
        }
        prompt => prompt,
    })
}

fn typed_skill(text: &str) -> Option<String> {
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
    if !remaining.is_empty() {
        invocations.push(remaining.to_owned());
    }
    Some(invocations.join(" "))
}
