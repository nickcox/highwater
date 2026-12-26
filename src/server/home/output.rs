use super::*;
use crate::{
    statistics::{Cost, Sample, Totals},
    statistics_query::{figures, Figures, Group, Interval, Report},
};

// Cost's cache serialiser writes IEEE bit patterns, not JSON dollar amounts.
#[derive(Serialize)]
struct Amount {
    qualifying: u64,
    bounds: Option<(f64, f64)>,
}

impl From<&Cost> for Amount {
    fn from(c: &Cost) -> Self {
        Self {
            qualifying: c.qualifying,
            bounds: c.bounds,
        }
    }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct Coverage {
    qualifying: u64,
    missing_input: u64,
    missing_second: u64,
    missing_both: u64,
    unavailable: u64,
    sums: Option<(u64, u64)>,
}

impl From<&Sample> for Coverage {
    fn from(sample: &Sample) -> Self {
        Self {
            qualifying: sample.qualifying,
            missing_input: sample.missing_input,
            missing_second: sample.missing_second,
            missing_both: sample.missing_both,
            unavailable: sample.unavailable,
            sums: sample.sums,
        }
    }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub(super) struct Details {
    calls: u64,
    peak_input: Option<u64>,
    combined_entries: u64,
    failed_placeholders: u64,
    bounds: Option<(f64, f64)>,
    recorded: Amount,
    estimated: Amount,
    api_equivalent: Amount,
    free: u64,
    missing_time: u64,
    missing_usage: u64,
    no_price: u64,
    tokens: Coverage,
    cache: Coverage,
}

pub(super) fn totals(t: &Totals) -> Details {
    Details {
        calls: t.calls,
        peak_input: t.peak_input,
        combined_entries: t.combined_entries,
        failed_placeholders: t.failed_placeholders,
        bounds: figures::bounds(t),
        recorded: (&t.recorded).into(),
        estimated: (&t.estimated).into(),
        api_equivalent: (&t.api_equivalent).into(),
        free: t.free,
        missing_time: t.missing_time,
        missing_usage: t.missing_usage,
        no_price: t.no_price,
        tokens: (&t.tokens).into(),
        cache: (&t.cache).into(),
    }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct Measurements {
    active: usize,
    prompts: u64,
    missing: q::Missing,
    cost: Option<f64>,
    tokens: Option<f64>,
    per_prompt: Option<f64>,
    cache_share: Option<f64>,
    details: Details,
}

fn figures(f: &Figures) -> Measurements {
    Measurements {
        active: f.active,
        prompts: f.prompts,
        missing: f.missing,
        cost: f.value(Metric::Cost),
        tokens: f.value(Metric::Tokens),
        per_prompt: f.value(Metric::PerPrompt),
        cache_share: f.value(Metric::CacheShare),
        details: totals(&f.totals),
    }
}

#[derive(Serialize)]
struct Point {
    interval: Interval,
    figures: Measurements,
    groups: Vec<Measurements>,
}

pub(super) fn report(r: &Request, report: &Report, result: &mut Value) -> Result<()> {
    r.chart.check(report.intervals)?;
    let group = |g: Group| match g {
        Group::Key(name) => json!({"ref":reference(r.group,name),"name":name}),
        Group::Other => json!({"other":true}),
    };
    let chart: Vec<_> = report
        .chart
        .iter()
        .map(|p| Point {
            interval: p.interval,
            figures: figures(&p.figures),
            groups: p.groups.iter().map(figures).collect(),
        })
        .collect();
    let groups: Vec<_> = r
        .groups
        .slice(&report.breakdown)?
        .iter()
        .map(|(g, f)| json!({"group":group(*g),"figures":figures(f)}))
        .collect();
    result["range"] = json!(report.range);
    result["selected"] = json!(report.selected);
    result["figures"] = json!(figures(&report.figures));
    result["undated"] = json!(figures(&report.undated));
    result["chart"] = json!({
        "total": report.intervals,
        "series": report.series.iter().copied().map(group).collect::<Vec<_>>(),
        "items": chart,
    });
    result["groups"] = json!({"total":report.breakdown.len()});
    result["groups"]["items"] = Value::Array(groups);
    Ok(())
}
