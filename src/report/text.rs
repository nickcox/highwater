use super::types::{
    FamilyTotal, Finding, FindingCost, Report, SessionCost, SessionReport, UsdRange,
};
use crate::domain::{grouped, Harness};
use std::{
    collections::HashMap,
    io::{self, Write},
    sync::LazyLock,
};

const TOOL_LIMIT: usize = 5;
const KIND_LIMIT: usize = 4;

#[derive(Default)]
pub(super) struct ShowSources<'a> {
    pub args: crate::server::SourceArgs,
    pub sessions: &'a [crate::server::SessionFile],
}

pub(super) fn write(
    out: &mut impl Write,
    report: &Report,
    sources: &ShowSources<'_>,
) -> io::Result<()> {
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
        "Cost is in USD: recorded charges where the agent logs them, otherwise API prices, including for calls covered by a subscription."
    )?;
    if !report.sessions.is_empty() {
        let c = &report.cost_concentration;
        let s = &report.subagent_cost;
        let share = |value: Option<f64>| {
            value
                .map(|v| format!("{:.1}%", v * 100.0))
                .unwrap_or_else(|| "share unavailable".into())
        };
        if count == 0 {
            writeln!(
                out,
                "Cost concentration: unavailable because the report contains only child sessions."
            )?;
        } else if c.user_turns == 0 {
            writeln!(
                out,
                "Cost concentration: no user-started turns in top-level sessions."
            )?;
        } else if let (Some(top), Some(total)) = (c.top_usd, c.fully_priced_usd) {
            let concentration = if c.fully_priced_turns < 10 {
                "share needs at least 10 fully priced turns".into()
            } else {
                share(c.share)
            };
            writeln!(out,
                "Cost concentration (direct costs in top-level sessions, top 10% rounded up): {} of {} fully priced user turns ({} total), {} of {} ({concentration}).",
                grouped(c.top_turns as u64), grouped(c.fully_priced_turns as u64), plural(c.user_turns, "user turn"), usd(top), usd(total),
            )?;
        } else {
            writeln!(
                out,
                "Cost concentration: no fully priced turns among {} in top-level sessions.",
                plural(c.user_turns, "user turn")
            )?;
        }
        let children = s.child_sessions;
        match (s.child_sessions, s.child_usd, s.total_usd) {
            (0, _, None) => writeln!(
                out,
                "Child sessions: none identified. No calls were priced."
            )?,
            (0, _, Some(total)) => writeln!(
                out,
                "Child sessions: none identified. All priced calls total {}.",
                usd(total)
            )?,
            (_, _, None) => writeln!(
                out,
                "Child sessions ({children}): no calls were priced in any session."
            )?,
            (_, None, Some(total)) => writeln!(
                out,
                "Child sessions ({children}): no child calls were priced. All priced calls total {}.",
                usd(total)
            )?,
            (_, Some(child), Some(total)) => writeln!(
                out,
                "Child sessions ({children}): {} of {} across all priced calls ({}).",
                usd(child),
                usd(total),
                share(s.share)
            )?,
        }
        if s.unknown_calls + s.failed_attempt_calls > 0 {
            writeln!(
                out,
                "Unpriced calls: {} in child sessions, {} overall. Failed attempts excluded: {}.",
                s.child_unknown_calls, s.unknown_calls, s.failed_attempt_calls
            )?;
        }
        if s.total_usd.is_some() {
            writeln!(out, "These figures use the low end of price ranges. Subscription equivalents are not charges.")?;
        }
    }
    if !report.command_families.is_empty() {
        writeln!(out, "\nShell commands by family, over all sessions")?;
        for family in &report.command_families {
            write_family(out, family)?;
        }
    }
    if !report.across_sessions.is_empty() {
        writeln!(out, "\nAcross sessions")?;
        for finding in &report.across_sessions {
            write_finding(out, finding, None, sources)?;
        }
    }
    for session in &report.sessions {
        write_session(out, session, sources)?;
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

fn write_session(
    out: &mut impl Write,
    session: &SessionReport,
    sources: &ShowSources<'_>,
) -> io::Result<()> {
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
        session.reference,
        session.title,
        agent_name(&session.harness)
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
            "average recorded input {} tokens{coverage}",
            compact_tokens(average)
        ));
    }
    if let Some(peak) = session.peak_context_tokens {
        facts.push(format!("peak context {}", compact_tokens(peak)));
    }
    if session.user_turns > 0 {
        facts.push(plural(session.user_turns, "user turn"));
    }
    let warming = session.cache_warming_calls;
    if warming.calls > 0 {
        let mut label = plural(warming.calls, "cache warming call");
        if let Some(amount) = warming.usd {
            label.push_str(&format!(" ({})", usd(amount)));
        }
        facts.push(label);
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
    if session.failed_attempt_calls > 0 {
        writeln!(
            out,
            "  {} not counted",
            plural(session.failed_attempt_calls, "failed attempt")
        )?;
    }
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
        "  Recorded input: {} · cache rewrites: {} ({} after expiry), {}",
        if bands.is_empty() {
            "unknown".into()
        } else {
            bands.join(" · ")
        },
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
                "{}: {}, {}, {}",
                starter_label(starter),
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
            let first = grouped(turn.first_call as u64);
            let calls = if turn.first_call == turn.last_call {
                format!("call {first}")
            } else {
                format!("calls {first}–{}", grouped(turn.last_call as u64))
            };
            format!(
                "t{} ({calls}, {}, {})",
                grouped(turn.turn as u64),
                turn.usd
                    .filter(|v| v.is_finite())
                    .map(usd)
                    .unwrap_or_else(|| "unknown cost".into()),
                starter_label(&turn.starter)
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
            write_finding(out, finding, Some(&session.reference), sources)?;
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

enum Shell {
    Posix,
    PowerShell,
}

const SHELL: Shell = if cfg!(windows) {
    Shell::PowerShell
} else {
    Shell::Posix
};

impl Shell {
    fn quote(&self, value: &str) -> Option<String> {
        if value.chars().any(char::is_control) {
            return None;
        }
        let apostrophe = match self {
            Self::Posix => "'\\''",
            // PowerShell also recognises typographic quotes as string delimiters.
            Self::PowerShell if value.contains(['‘', '’', '‚', '‛', '“', '”', '„', '‟']) => {
                return None
            }
            Self::PowerShell => "''",
        };
        Some(format!("'{}'", value.replace('\'', apostrophe)))
    }
}

#[test]
fn show_arguments_are_quoted_for_the_target_shell() {
    let path = r"C:\Users\O'Brien\pi sessions";
    assert_eq!(
        Shell::PowerShell.quote(path).as_deref(),
        Some(r"'C:\Users\O''Brien\pi sessions'")
    );
    assert_eq!(
        Shell::Posix.quote(path).as_deref(),
        Some(r"'C:\Users\O'\''Brien\pi sessions'")
    );
    assert_eq!(Shell::PowerShell.quote("O’Brien"), None);
    assert_eq!(Shell::PowerShell.quote("“sessions”"), None);
    assert_eq!(Shell::Posix.quote("O’Brien").as_deref(), Some("'O’Brien'"));
    assert_eq!(Shell::Posix.quote("a\nb"), None);
}

impl ShowSources<'_> {
    fn options(&self, reference: &str) -> Option<String> {
        let mut matches = self
            .sessions
            .iter()
            .filter(|session| session.id == reference);
        let session = matches.next()?;
        if matches.next().is_some() {
            return None;
        }
        let args = &self.args;
        let (option, roots) = match session.harness {
            Harness::Pi => ("--pi-root", &args.pi_root),
            Harness::ClaudeCode => ("--claude-root", &args.claude_root),
            Harness::OpenCode => ("--opencode-db", &args.opencode_db),
            Harness::VsCodeCopilot => ("--vscode-user-dir", &args.vscode_user_dir),
            Harness::Codex => ("--codex-home", &args.codex_home),
            Harness::Copilot => ("--copilot-home", &args.copilot_home),
            #[cfg(test)]
            Harness::Test(_) => return None,
        };
        let mut options = String::new();
        if args.no_default_sources {
            options.push_str(" --no-default-sources");
        }
        // Only print the supplied path for this session, never a default or unrelated root.
        let root = match roots.as_slice() {
            [] => return Some(options),
            [root] => root,
            roots => roots.iter().find(|root| {
                root.canonicalize()
                    .is_ok_and(|path| session.source_locator().path().starts_with(path))
            })?,
        };
        let path = SHELL.quote(root.to_str()?)?;
        options.push_str(&format!(" {option} {path}"));
        Some(options)
    }
}

fn write_finding(
    out: &mut impl Write,
    finding: &Finding,
    session: Option<&str>,
    sources: &ShowSources<'_>,
) -> io::Result<()> {
    let summary = (finding.pattern == "fixedOverhead").then(|| fixed_overhead_summary(finding));
    writeln!(
        out,
        "  {:>8}  {}",
        cost(&finding.estimated_cost),
        summary.as_deref().unwrap_or(&finding.summary)
    )?;
    let mut recorded = false;
    for item in &finding.items {
        if item.item_id.starts_with("unrecorded-context:") {
            continue;
        }
        recorded = true;
        let Some(reference) = session.or(item.reference.as_deref()) else {
            continue;
        };
        let (Some(options), Some(id)) = (sources.options(reference), SHELL.quote(&item.item_id))
        else {
            continue;
        };
        return writeln!(
            out,
            "            highwater session show {reference} {id}{options}"
        );
    }
    if recorded {
        writeln!(out, "            Use session show with the reference and item ID from the JSON report. Repeat the source options for just that session's location.")?;
    }
    Ok(())
}

fn fixed_overhead_summary(finding: &Finding) -> String {
    let facts = &finding.facts;
    let agent = agent_name(facts["harness"].as_str().expect("fixed overhead agent"));
    let start = facts["medianFirstCallTokens"].as_u64().map_or_else(
        || format!("{agent} sessions' fixed overhead"),
        |tokens| {
            format!(
                "{agent} sessions start with a median of {} tokens before any work; this part",
                compact_tokens(tokens)
            )
        },
    );
    let shares = [("shareOfInput", "input cost"), ("shareOfCost", "all cost")]
        .into_iter()
        .filter_map(|(key, label)| {
            facts[key]
                .as_f64()
                .map(|share| format!("{:.1}% of {label}", share * 100.0))
        })
        .collect::<Vec<_>>();
    let shares = if shares.is_empty() {
        String::new()
    } else {
        format!(" ({})", shares.join(", "))
    };
    let amount = |usd_value: Option<f64>, tokens| {
        usd_value.map_or_else(|| format!("{} token-turns", grouped(tokens)), usd)
    };
    let largest = facts["parts"]
        .as_array()
        .expect("fixed overhead parts")
        .iter()
        .take(3)
        .map(|part| {
            let label = part["label"].as_str().expect("part label");
            let part_cost = &part["estimatedCost"];
            format!(
                "{label} ({})",
                amount(
                    part_cost["usd"].as_f64(),
                    part_cost["tokenTurns"].as_u64().expect("part token-turns")
                )
            )
        })
        .collect::<Vec<_>>()
        .join(", ");
    format!(
        "{start} cost {}{shares} over {} sessions. Largest: {largest}",
        amount(
            finding.estimated_cost.usd,
            finding.estimated_cost.token_turns
        ),
        json_count(&facts["sessions"])
    )
}

pub(super) fn starter_label(starter: &str) -> &str {
    match starter {
        "harness" => "agent",
        "agentMessage" => "message from another bb thread",
        "bbSystem" => "bb system message",
        "bbWorkflow" => "bb workflow",
        "guardianReview" => "guardian review",
        "injectedContext" => "agent-added context",
        "taskNotification" => "background task notification",
        _ => starter,
    }
}

static ITEM_TYPE_LABELS: LazyLock<HashMap<&str, [&str; 2]>> = LazyLock::new(|| {
    serde_json::from_str(include_str!("../../data/kind-labels.json"))
        .expect("valid item type labels")
});

pub(super) fn kind_label(kind: &str) -> &str {
    ITEM_TYPE_LABELS
        .get(kind)
        .map_or("Other", |labels| labels[0])
}

fn kind_group_label(kind: &str) -> &str {
    ITEM_TYPE_LABELS
        .get(kind)
        .map_or("Other context", |labels| labels[1])
}

pub(super) fn agent_name(id: &str) -> &str {
    Harness::ALL
        .into_iter()
        .find(|agent| agent.as_str() == id)
        .map(Harness::display_name)
        .unwrap_or(id)
}

pub(super) fn compact_tokens(tokens: u64) -> String {
    for (unit, suffix) in [
        (1_000_000_000_000, 'T'),
        (1_000_000_000, 'B'),
        (1_000_000, 'M'),
        (1_000, 'K'),
    ] {
        if tokens >= unit - unit / 20_000 {
            let tenths = (tokens as u128 * 10 + unit as u128 / 2) / unit as u128;
            return if tenths.is_multiple_of(10) {
                format!("{}{suffix}", tenths / 10)
            } else {
                format!("{}.{}{suffix}", tenths / 10, tenths % 10)
            };
        }
    }
    grouped(tokens)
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
    let missing = (cost.unknown_calls > 0)
        .then(|| format!("{} without a price", plural(cost.unknown_calls, "call")));
    let Some(total) = total else { return missing };
    let mut text = format!("Cost: {}", usd_range(total));
    if let Some(missing) = missing {
        text.push_str(&format!(" (partial); {missing}"));
    }
    if let (Some(billed), Some(api)) = (cost.billed, cost.api_equivalent) {
        text.push_str(&format!(
            " · {} billed per token · {} covered by a subscription",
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
