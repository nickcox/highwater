//! The report as text, for reading in a terminal.

use super::types::{
    FamilyTotal, Finding, FindingCost, Report, SessionCost, SessionReport, UsdRange,
};
use crate::domain::grouped;
use std::io::{self, Write};

/// Tools listed for each session.
const TOOL_LIMIT: usize = 5;
/// Kinds of context item listed for each session.
const KIND_LIMIT: usize = 4;

pub(super) fn write(out: &mut impl Write, report: &Report) -> io::Result<()> {
    let children = report
        .sessions
        .iter()
        .filter(|session| session.parent.is_some())
        .count();
    let count = report.sessions.len() - children;
    let mut heading = plural(count, "session");
    if children > 0 {
        heading.push_str(&format!(" and {}", plural(children, "child session")));
    }
    match (report.scope.kind, &report.scope.directory) {
        ("directory", Some(directory)) => {
            heading.push_str(&format!(" from {directory}"));
            if report.scope.repository.is_some() {
                heading.push_str(" and its repository's other worktrees");
            }
        }
        ("all", _) => heading.push_str(" from every directory"),
        _ => {}
    }
    writeln!(out, "{heading}")?;
    if report.sessions.is_empty() && report.skipped.is_empty() && report.scope.kind == "directory" {
        writeln!(out, "Use --all to include sessions from every directory.")?;
    }
    writeln!(
        out,
        "Amounts are in USD. For calls covered by a subscription, the estimate uses API rates, not the subscription price."
    )?;
    if !report.command_families.is_empty() {
        writeln!(out, "\nShell commands by family, over all sessions")?;
        for family in &report.command_families {
            write_family(out, family)?;
        }
    }
    if !report.across_sessions.is_empty() {
        writeln!(out, "\nAcross sessions")?;
        for finding in &report.across_sessions {
            write_finding(out, finding, None)?;
        }
    }
    for session in &report.sessions {
        write_session(out, session)?;
    }
    for skipped in &report.skipped {
        writeln!(out, "\nSkipped {}: {}", skipped.reference, skipped.reason)?;
    }
    Ok(())
}

fn json_usd(value: &serde_json::Value) -> String {
    value
        .as_f64()
        .map(usd)
        .unwrap_or_else(|| "unknown cost".into())
}

fn json_count(value: &serde_json::Value) -> String {
    value
        .as_u64()
        .map(grouped)
        .unwrap_or_else(|| "unknown".into())
}

fn write_session(out: &mut impl Write, session: &SessionReport) -> io::Result<()> {
    let date = session
        .updated_at
        .as_deref()
        .and_then(|at| at.get(..10))
        .unwrap_or("undated");
    let child = if session.parent.is_some() {
        "child session · "
    } else {
        ""
    };
    writeln!(
        out,
        "\n{} · {child}{} · {} · {date}",
        session.reference, session.title, session.harness
    )?;
    let mut facts = vec![plural(session.calls, "call")];
    if !session.models.is_empty() {
        facts.push(session.models.join(", "));
    }
    if let Some(cost) = session_cost(&session.cost) {
        facts.push(cost);
    }
    if let Some(average) = session.average_context_tokens {
        // Failed attempts are left out of the count: they recorded nothing to miss.
        let prompt = session.tokens.coverage.prompt;
        let coverage = if prompt.missing_calls > 0 {
            format!(
                " ({} of {} recorded)",
                grouped(prompt.recorded_calls as u64),
                plural(prompt.recorded_calls + prompt.missing_calls, "call")
            )
        } else {
            String::new()
        };
        facts.push(format!(
            "average context {} tokens{coverage}",
            grouped(average)
        ));
    }
    if let Some(peak) = session.peak_context_tokens {
        facts.push(format!("peak {}", grouped(peak)));
    }
    if session.user_turns > 0 {
        facts.push(plural(session.user_turns, "user turn"));
    }
    if session.compactions > 0 {
        let calls = session.compaction_calls;
        facts.push(match calls.usd {
            Some(amount) if calls.calls > 0 => format!(
                "{} (their calls {})",
                plural(session.compactions, "compaction"),
                usd(amount)
            ),
            _ => plural(session.compactions, "compaction"),
        });
    }
    writeln!(out, "  {}", facts.join(" · "))?;
    let input = &session.cost_by_input;
    writeln!(out, "  Input cost: uncached {} · reads {} · writes {} · output {} · median/max uncached {}/{} tokens",
        json_usd(&input["uncached"]["usd"]), json_usd(&input["cacheRead"]["usd"]), json_usd(&input["cacheWrite"]["usd"]), json_usd(&input["output"]["usd"]), json_count(&input["medianUncached"]), json_count(&input["largestUncached"]))?;
    let bands: Vec<_> = session
        .cost_by_context_size
        .iter()
        .filter(|b| b.calls > 0)
        .map(|b| {
            format!(
                "{}: {} {}",
                b.prompt,
                plural(b.calls, "call"),
                b.usd.map(usd).unwrap_or_else(|| "unknown cost".into())
            )
        })
        .collect();
    writeln!(
        out,
        "  Context: {} · cache rewrites: {} ({} after expiry), {}",
        bands.join(" · "),
        session.cache_rewrites.calls,
        session.cache_rewrites.after_expiry,
        session
            .cache_rewrites
            .usd
            .map(usd)
            .unwrap_or_else(|| "unknown cost".into())
    )?;
    let starters: Vec<_> = session
        .turns_by_starter
        .iter()
        .map(|(starter, total)| {
            format!(
                "{starter}: {}, {}, {}",
                plural(total.turns, "turn"),
                plural(total.calls, "call"),
                total.usd.map(usd).unwrap_or_else(|| "unknown cost".into())
            )
        })
        .collect();
    writeln!(out, "  Turns by starter: {}", starters.join(" · "))?;
    let expensive: Vec<_> = session
        .expensive_turns
        .iter()
        .map(|turn| {
            let first = json_count(&turn["firstCall"]);
            let calls = if turn["firstCall"] == turn["lastCall"] {
                format!("call {first}")
            } else {
                format!("calls {first}–{}", json_count(&turn["lastCall"]))
            };
            format!(
                "t{} ({calls}, {}, {})",
                json_count(&turn["turn"]),
                json_usd(&turn["usd"]),
                turn["starter"].as_str().unwrap_or("")
            )
        })
        .collect();
    writeln!(out, "  Expensive turns: {}", expensive.join(" · "))?;
    if let Some(item) = session.largest_items.first() {
        writeln!(
            out,
            "  Largest item: {} · {} · {}",
            item["id"].as_str().unwrap_or(""),
            item["label"].as_str().unwrap_or(""),
            json_usd(&item["usd"])
        )?;
    }
    let kinds: Vec<String> = session
        .context_by_kind
        .iter()
        .take(KIND_LIMIT)
        .map(|kind| {
            format!(
                "{} {:.0}%",
                kind_group_label(&kind.kind),
                kind.share * 100.0
            )
        })
        .collect();
    writeln!(out, "  Context, by tokens sent: {}", kinds.join(", "))?;
    let carried = &session.carried_context;
    if carried.token_turns > 0 {
        writeln!(
            out,
            "  Conversation from {} or more user turns earlier: {:.0}% of tokens sent",
            carried.older_than_turns,
            carried.share * 100.0
        )?;
    }
    for tool in session
        .tools
        .iter()
        .filter(|tool| tool.calls > 0)
        .take(TOOL_LIMIT)
    {
        let failed = if tool.failed > 0 {
            format!(" ({} failed)", tool.failed)
        } else {
            String::new()
        };
        writeln!(
            out,
            "  {:>8}  {} · {}{failed} · {} tokens",
            cost(&FindingCost {
                usd: tool.result_estimated_cost,
                token_turns: tool.result_token_turns
            }),
            tool.name,
            plural(tool.calls, "result"),
            grouped(tool.result_tokens.total)
        )?;
    }
    if !session.command_families.is_empty() {
        writeln!(out, "  Shell commands")?;
    }
    for family in &session.command_families {
        write_family(out, family)?;
    }
    if !session.findings.is_empty() {
        writeln!(out, "  Findings")?;
        for finding in &session.findings {
            write_finding(out, finding, Some(&session.reference))?;
        }
    }
    Ok(())
}

fn write_family(out: &mut impl Write, family: &FamilyTotal) -> io::Result<()> {
    let failed = if family.failed > 0 {
        format!(" ({} failed)", family.failed)
    } else {
        String::new()
    };
    let sessions = family.sessions.map_or_else(String::new, |count| {
        format!(" in {}", plural(count, "session"))
    });
    writeln!(
        out,
        "  {:>8}  `{}` · {}{failed}{sessions} · {} tokens",
        cost(&FindingCost {
            usd: family.result_estimated_cost,
            token_turns: family.result_token_turns
        }),
        family.family,
        plural(family.runs, "run"),
        grouped(family.result_tokens)
    )
}

fn write_finding(out: &mut impl Write, finding: &Finding, session: Option<&str>) -> io::Result<()> {
    writeln!(
        out,
        "  {:>8}  {}",
        cost(&finding.estimated_cost),
        finding.summary
    )?;
    if let Some(item) = finding.items.first() {
        let reference = session.or(item.reference.as_deref()).unwrap_or("");
        writeln!(
            out,
            "            highwater session show {reference} '{}'",
            item.item_id
        )?;
    }
    Ok(())
}

// Keep these labels in sync with web/src/lib/kind-labels.ts. JSON keeps the internal names.
pub(super) fn kind_label(kind: &str) -> &str {
    match kind {
        "system" => "System",
        "toolDefinition" => "Tool definition",
        "userMessage" => "User message",
        "assistantMessage" => "Assistant message",
        "toolResult" => "Tool result",
        "compactionSummary" => "Compaction summary",
        "customMessage" => "Agent-added context",
        "branchSummary" => "Branch summary",
        "thinking" => "Thinking",
        "unrecordedContext" => "Unrecorded request context",
        "other" => "Other",
        _ => kind,
    }
}

fn kind_group_label(kind: &str) -> &str {
    match kind {
        "toolDefinition" => "Tool definitions",
        "userMessage" => "User messages",
        "assistantMessage" => "Assistant messages",
        "toolResult" => "Tool results",
        "compactionSummary" => "Compaction summaries",
        "branchSummary" => "Branch summaries",
        "other" => "Other context",
        _ => kind_label(kind),
    }
}

fn cost(cost: &FindingCost) -> String {
    cost.usd
        .map_or_else(|| format!("{}tt", grouped(cost.token_turns)), usd)
}

fn session_cost(cost: &SessionCost) -> Option<String> {
    let total = match (cost.billed, cost.api_equivalent) {
        (Some(billed), Some(api)) => Some(UsdRange {
            low: billed.low + api.low,
            high: billed.high + api.high,
        }),
        (billed, api) => billed.or(api),
    };
    let label = if cost.billed.is_none() && cost.api_equivalent.is_some() {
        "Cost at API rates"
    } else {
        "Cost"
    };
    let mut text = match total {
        Some(total) => format!("{label}: ≈ {}", usd_range(total)),
        None if cost.unknown_calls > 0 => "Cost: unknown".into(),
        None => return None,
    };
    if cost.unknown_calls > 0 {
        if total.is_some() {
            text.push_str(" (partial)");
        }
        text.push_str(&format!(
            "; {} without a price",
            plural(cost.unknown_calls, "call")
        ));
    }
    if let (Some(billed), Some(api)) = (cost.billed, cost.api_equivalent) {
        text.push_str(&format!(
            "; {} billed per token, {} at API rates for other calls",
            usd_range(billed),
            usd_range(api)
        ));
    }
    Some(text)
}

fn usd_range(value: UsdRange) -> String {
    let low = usd(value.low);
    let high = usd(value.high);
    if low == high {
        low
    } else {
        format!("{low}–{high}")
    }
}

pub(super) fn usd(value: f64) -> String {
    if value > 0.0 && value < 0.01 {
        return "<$0.01".into();
    }
    let rounded = format!("{value:.2}");
    if let Some((whole, fraction)) = rounded.split_once('.') {
        if let Ok(whole) = whole.parse::<u64>() {
            return format!("${}.{fraction}", grouped(whole));
        }
    }
    format!("${rounded}")
}

pub(super) fn plural(count: usize, noun: &str) -> String {
    let count_text = grouped(count as u64);
    if count == 1 {
        format!("{count_text} {noun}")
    } else {
        format!("{count_text} {noun}s")
    }
}
