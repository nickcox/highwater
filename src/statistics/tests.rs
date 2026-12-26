use super::*;
use crate::domain::session::{PlaceholderUsage, ReportedUsage};
use chrono::TimeZone;

fn calculate(
    harness: Harness,
    is_child: bool,
    calls: Option<&[NormalizedModelCall]>,
    prompts: Option<impl IntoIterator<Item = Option<i64>>>,
) -> Daily {
    calculate_with_cost(harness, is_child, calls, prompts).0
}

fn fixture() -> Vec<NormalizedModelCall> {
    crate::pi::parse_figures(&mut &include_bytes!("../../fixtures/pi/session-cost.jsonl")[..])
        .unwrap()
        .model_calls
}

fn call() -> NormalizedModelCall {
    fixture().remove(1)
}

fn totals(calls: &[NormalizedModelCall], harness: Harness) -> Totals {
    let mut groups = calculate(harness, false, Some(calls), Some([]))
        .calls
        .unwrap();
    assert_eq!(groups.len(), 1);
    groups.pop().unwrap().totals
}

#[test]
fn cache_warming_after_midnight_adds_usage_but_no_prompt() {
    let midnight = Local.with_ymd_and_hms(2026, 6, 2, 0, 0, 0).unwrap();
    let mut warm = call();
    warm.stop_reason = Some("cache-warm".into());
    warm.timestamps.recorded_at_ms = Some(midnight.timestamp_millis());
    warm.timestamps.started_at_ms = None;
    warm.reported_usage.input = Some(2);
    warm.reported_usage.cache_read = Some(80);
    warm.reported_usage.cache_write = Some(0);
    warm.reported_usage.output = Some(1);
    warm.reported_usage.cost.total = Some(0.01);
    let daily = calculate(
        Harness::Pi,
        false,
        Some(&[warm]),
        Some([Some(midnight.timestamp_millis() - 1000)]),
    );
    let groups = daily.calls.unwrap();
    assert_eq!(groups[0].date, Some(midnight.date_naive()));
    assert_eq!(groups[0].totals.tokens.sums, Some((82, 1)));
    assert_eq!(groups[0].totals.recorded.bounds, Some((0.01, 0.01)));
    assert_eq!(
        daily.prompts.unwrap().get(&Some(midnight.date_naive())),
        None
    );
}

#[test]
fn monday_and_tuesday_keep_cost_cache_and_prompts_independent() {
    let monday = Local.with_ymd_and_hms(2026, 6, 1, 23, 58, 0).unwrap();
    let tuesday = monday + chrono::Duration::minutes(4);
    let mut a = call();
    a.target.model = Some("A".into());
    a.timestamps.recorded_at_ms = Some(monday.timestamp_millis());
    a.reported_usage.cost.total = Some(0.20);
    a.reported_usage.input = Some(20);
    a.reported_usage.cache_read = Some(80);
    let mut b = a.clone();
    b.target.model = Some("B".into());
    b.timestamps.started_at_ms = a.timestamps.recorded_at_ms;
    b.timestamps.recorded_at_ms = Some(tuesday.timestamp_millis());
    b.reported_usage.cost.total = Some(0.40);
    b.reported_usage.input = Some(280);
    b.reported_usage.cache_read = Some(20);
    let prompts = [a.timestamps.recorded_at_ms];
    let daily = calculate(Harness::Pi, false, Some(&[a, b]), Some(prompts));
    let groups = daily.calls.unwrap();
    assert_eq!(groups.len(), 2);
    for (row, day, model, cost, cache) in [
        (&groups[0], monday, "A", 0.20, (100, 80)),
        (&groups[1], tuesday, "B", 0.40, (300, 20)),
    ] {
        assert_eq!(row.date, Some(day.date_naive()));
        assert_eq!(row.model.as_deref(), Some(model));
        assert_eq!(row.totals.calls, 1);
        assert_eq!(row.totals.recorded.bounds, Some((cost, cost)));
        assert_eq!(row.totals.cache.sums, Some(cache));
    }
    assert_eq!(
        daily.prompts.unwrap(),
        BTreeMap::from([(Some(monday.date_naive()), 1)])
    );
}

#[test]
fn fixture_charges_and_usage_reconcile_by_provider_even_for_the_same_model() {
    let rows = calculate(Harness::Pi, false, Some(&fixture()), Some([]))
        .calls
        .unwrap();
    assert_eq!(rows.len(), 3);
    let by_provider = |name: &str| {
        &rows
            .iter()
            .find(|row| row.provider.as_deref() == Some(name))
            .unwrap()
            .totals
    };
    let subscription = by_provider("openai-codex");
    let usd = (1000.0 * 5.0 + 1000.0 * 0.5 + 20.0 * 30.0) / 1_000_000.0;
    let (low, high) = subscription.api_equivalent.bounds.unwrap();
    assert!((low - usd).abs() < 1e-12 && low == high);
    assert_eq!(subscription.tokens.sums, Some((2000, 20)));
    assert_eq!(subscription.cache.sums, Some((2000, 1000)));
    assert_eq!(by_provider("openai").recorded.bounds, Some((0.03, 0.03)));
    let unknown = by_provider("example");
    assert_eq!(unknown.no_price, 1);
    assert_eq!(unknown.tokens.sums, Some((1000, 20)));
    assert_eq!(unknown.cache.sums, None);
    assert_eq!(unknown.cache.missing_input, 0);
    assert_eq!(unknown.cache.unavailable, 1);
}

#[test]
fn failed_attempt_fixture_keeps_measured_errors_and_successful_zero() {
    let session =
        crate::pi::parse_figures(&mut &include_bytes!("../../fixtures/pi/failed-usage.jsonl")[..])
            .unwrap();
    let t = totals(&session.model_calls, Harness::Pi);
    assert_eq!(t.calls, 6);
    assert_eq!(t.failed_placeholders, 2);
    assert_eq!(t.tokens.qualifying, 4);
    assert_eq!(t.tokens.sums, Some((450, 21)));
    assert_eq!(t.cache.qualifying, 4);
    assert_eq!(t.cache.sums, Some((450, 0)));
    assert_eq!(t.peak_input, Some(200));
}

#[test]
fn only_selected_branch_calls_count() {
    let session =
        crate::pi::parse_figures(&mut &include_bytes!("../../fixtures/pi/branch.jsonl")[..])
            .unwrap();
    assert_eq!(totals(&session.model_calls, Harness::Pi).calls, 2);
}

#[test]
fn independent_reads_prompt_only_fork_and_recognised_child() {
    let events = [Some(0), Some(0), None, Some(i64::MAX)];
    let fork = calculate(Harness::Pi, false, Some(&[]), Some(events));
    assert!(fork.calls.unwrap().is_empty());
    assert_eq!(
        fork.prompts.unwrap(),
        BTreeMap::from([(local_date(0), 2), (None, 2)])
    );
    let child = calculate(Harness::Pi, true, Some(&[call()]), Some(events));
    assert!(child.prompts.unwrap().is_empty());
    assert_eq!(child.calls.unwrap()[0].totals.recorded.qualifying, 1);
    let no_calls = calculate(Harness::Pi, false, None, Some([]));
    assert!(no_calls.calls.is_none());
    assert!(no_calls.prompts.unwrap().is_empty());
    let no_prompts = calculate(
        Harness::Pi,
        false,
        Some(&[call()]),
        None::<[Option<i64>; 0]>,
    );
    assert!(no_prompts.prompts.is_none());
    assert_eq!(no_prompts.calls.unwrap().len(), 1);
}

#[test]
fn unusable_recorded_time_falls_back_only_to_own_start() {
    let mut a = call();
    a.timestamps.started_at_ms = a.timestamps.recorded_at_ms;
    a.timestamps.recorded_at_ms = Some(i64::MIN);
    let mut b = a.clone();
    b.timestamps.started_at_ms = None;
    let date = a.timestamps.started_at_ms.and_then(local_date);
    let daily = calculate(Harness::Pi, false, Some(&[a, b]), Some([None, Some(0)]));
    let rows = daily.calls.unwrap();
    assert_eq!(rows.len(), 2);
    assert_eq!(rows[0].date, None);
    assert_eq!(rows[0].totals.missing_time, 1);
    assert_eq!(rows[0].totals.recorded.bounds, None);
    assert_eq!(rows[1].date, date);
    assert_eq!(rows[1].totals.recorded.qualifying, 1);
    assert_eq!(
        daily.prompts.unwrap(),
        BTreeMap::from([(None, 1), (local_date(0), 1)])
    );
}

#[test]
fn zero_is_measured_but_unpaired_counters_and_placeholders_are_not() {
    let mut zero = call();
    zero.stop_reason = Some("error".into());
    zero.reported_usage = ReportedUsage {
        input: Some(0),
        cache_read: Some(0),
        cache_write: Some(0),
        output: Some(0),
        ..Default::default()
    };
    let mut input = zero.clone();
    input.reported_usage = ReportedUsage {
        input_total: Some(42),
        ..Default::default()
    };
    let mut output = zero.clone();
    output.reported_usage = ReportedUsage {
        output: Some(8),
        ..Default::default()
    };
    let mut neither = zero.clone();
    neither.reported_usage = Default::default();
    let mut failed = neither.clone();
    failed.reported_usage.placeholder = Some(PlaceholderUsage {
        cache_write_1h: None,
        reasoning: None,
        cost: Default::default(),
    });
    let calls = [zero, input, output, neither, failed];
    let t = totals(&calls, Harness::Pi);
    assert_eq!(t.calls, 5);
    assert_eq!(t.peak_input, Some(42));
    assert_eq!(t.failed_placeholders, 1);
    assert_eq!(t.tokens.qualifying, 1);
    assert_eq!(t.tokens.sums, Some((0, 0)));
    assert_eq!(t.tokens.missing_input, 1);
    assert_eq!(t.tokens.missing_second, 1);
    assert_eq!(t.tokens.missing_both, 1);
    assert_eq!(t.cache.sums, Some((0, 0)));
    assert_eq!(t.missing_usage, 3);
    assert_eq!(totals(&calls[1..], Harness::Pi).tokens.sums, None);
    // A failed placeholder alone is a call with nothing measured, not a zero.
    let t = totals(&calls[4..], Harness::Pi);
    assert_eq!((t.calls, t.failed_placeholders, t.free), (1, 1, 0));
    assert_eq!(crate::statistics_query::figures::bounds(&t), None);
    assert_eq!((t.tokens.sums, t.cache.sums), (None, None));
}

#[test]
fn free_unpriced_and_ranged_estimates_are_distinct() {
    let mut free = call();
    free.target.provider = Some("aihubmix".into());
    free.target.model = Some("coding-glm-4.6-free".into());
    free.reported_usage.cost = Default::default();
    assert_eq!(totals(&[free], Harness::Pi).free, 1);
    let mut unpriced = call();
    unpriced.target.provider = None;
    unpriced.target.model = None;
    let t = totals(&[unpriced], Harness::Pi);
    assert_eq!(t.no_price, 1);
    assert_eq!(t.recorded.bounds, None);
    let mut ranged = call();
    ranged.reported_usage = ReportedUsage {
        input: Some(0),
        cache_read: Some(0),
        cache_write: Some(0),
        recorded_output: Some(1_000_000),
        reasoning: Some(500_000),
        ..Default::default()
    };
    let mut exact = ranged.clone();
    exact.reported_usage.output = Some(1_000_000);
    let t = totals(&[ranged, exact], Harness::Pi);
    assert_eq!(t.estimated.qualifying, 2);
    assert_eq!(t.estimated.bounds, Some((60.0, 75.0)));
    assert_eq!(t.tokens.sums, Some((0, 1_000_000)));
}

#[test]
fn retries_and_compaction_count_but_cache_requires_the_summary_policy() {
    let mut retry = call();
    retry.retried = true;
    retry.target.provider = Some("openrouter".into());
    retry.target.api = Some("openai-completions".into());
    retry.reported_usage.cache_write = Some(100);
    retry.reported_usage.cache_read = Some(50);
    let mut compact = retry.clone();
    compact.stop_reason = Some("compaction-call".into());
    let calls = [retry, compact];
    let t = totals(&calls, Harness::Pi);
    assert_eq!(t.calls, 2);
    assert_eq!(t.combined_entries, 0);
    assert_eq!(t.recorded.bounds, Some((0.06, 0.06)));
    assert_eq!(t.tokens.sums, Some((2300, 40)));
    assert_eq!(t.cache.sums, Some((1150, 50)));
    assert_eq!(
        totals(&calls, Harness::OpenCode).cache.sums,
        Some((2300, 100))
    );
}

#[test]
fn inclusive_cache_never_uses_defaulted_reads_or_unpaired_input() {
    let mut explicit = call();
    explicit.reported_usage.cache_share_input = Some(1000);
    let mut missing = explicit.clone();
    missing.reported_usage.cache_read = None;
    for source in [Harness::Codex, Harness::Copilot, Harness::VsCodeCopilot] {
        let t = totals(&[explicit.clone(), missing.clone(), call()], source);
        assert_eq!(t.cache.sums, Some((1000, 0)));
        assert_eq!(t.cache.qualifying, 1);
        assert_eq!(t.cache.missing_input, 0);
        assert_eq!(t.cache.missing_second, 1);
        assert_eq!(t.cache.unavailable, 1);
    }
}

#[test]
fn codex_fixture_defaulted_zero_is_not_a_measured_read_or_missing_input() {
    use crate::source::{load_file_for_figures, FileLocator, FileReader};
    let session = load_file_for_figures(&FileLocator {
        path: std::path::Path::new(env!("CARGO_MANIFEST_DIR"))
            .join("fixtures/typed-prompts/codex/sessions/2026/11/01/rollout-typed.jsonl"),
        reader: FileReader::Codex,
    })
    .unwrap();
    let t = totals(&session.model_calls, Harness::Codex);
    assert_eq!(t.tokens.sums, Some((130, 5)));
    assert_eq!(t.cache.sums, None);
    assert_eq!(t.cache.missing_input, 0);
    assert_eq!(t.cache.unavailable, 1);
}

#[test]
fn invalid_inclusive_pairs_do_not_identify_a_missing_counter() {
    for harness in [Harness::Codex, Harness::Copilot, Harness::VsCodeCopilot] {
        let mut invalid = call();
        // Reads exceeded inclusive input. Copilot drops all three buckets.
        invalid.reported_usage = ReportedUsage::default();
        if harness == Harness::Codex {
            invalid.reported_usage.cache_read = Some(200);
            invalid.reported_usage.cache_write = Some(0);
        }
        let cache = totals(&[invalid], harness).cache;
        assert_eq!(cache.unavailable, 1);
        assert_eq!(
            cache.missing_input + cache.missing_second + cache.missing_both,
            0
        );
        assert_eq!(cache.qualifying, 0);
    }
}

#[test]
fn cache_counts_missing_counters_when_the_reader_preserves_them() {
    let mut missing_input = call();
    missing_input.reported_usage.input = None;
    let mut missing_read = call();
    missing_read.reported_usage.cache_read = None;
    let mut neither = call();
    neither.reported_usage = Default::default();
    let cache = totals(&[missing_input, missing_read, neither], Harness::Pi).cache;
    assert_eq!(cache.missing_input, 1);
    assert_eq!(cache.missing_second, 1);
    assert_eq!(cache.missing_both, 1);
    assert_eq!(cache.unavailable, 0);
}

#[test]
fn combined_entries_count_once_and_only_in_their_own_group() {
    for (harness, reason) in [
        (Harness::Codex, "web-search-aggregate"),
        (Harness::Copilot, "compaction-aggregate"),
        (Harness::OpenCode, "compaction-aggregate"),
    ] {
        let mut combined = call();
        // Use a per-token provider across all three harnesses.
        combined.target.provider = Some("example".into());
        combined.reported_usage.cache_share_input = Some(1000);
        combined.stop_reason = Some(reason.into());
        let mut other = call();
        other.target.model = Some("other".into());
        let calls = [combined.clone(), combined, other];
        let rows = calculate(harness, false, Some(&calls), Some([]))
            .calls
            .unwrap();
        assert_eq!(rows.len(), 2);
        let t = &rows[0].totals;
        assert_eq!(t.combined_entries, 2);
        assert_eq!(t.calls, 2);
        assert_eq!(t.tokens.sums, Some((2000, 40)));
        assert_eq!(t.cache.sums, Some((2000, 0)));
        assert_eq!(t.recorded.bounds, Some((0.06, 0.06)));
        assert_eq!(rows[1].totals.combined_entries, 0);
    }
}

#[test]
fn overflow_does_not_restart_sums_or_lose_coverage() {
    let mut large = call();
    large.reported_usage.input = Some(MAX_SAFE_JSON_INTEGER);
    large.reported_usage.cost.total = Some(f64::MAX);
    let t = totals(&[large.clone(), large, call()], Harness::Pi);
    assert_eq!(t.cache.qualifying, 3);
    assert_eq!(t.cache.sums, None);
    assert_eq!(t.tokens.qualifying, 3);
    assert_eq!(t.tokens.sums, None);
    assert_eq!(t.recorded.qualifying, 3);
    assert_eq!(t.recorded.bounds, None);
}

// A minimal TZif v1 file with Sydney's two 2024 transitions. Sandboxed
// builds need not have a system zoneinfo database.
#[cfg(unix)]
pub(crate) fn sydney_rules() -> tempfile::NamedTempFile {
    use std::io::Write;
    let mut file = tempfile::NamedTempFile::new().unwrap();
    let mut bytes = b"TZif".to_vec();
    bytes.resize(32, 0);
    for n in [2_i32, 2, 10] {
        // transitions, offset types, abbreviation bytes
        bytes.extend(n.to_be_bytes());
    }
    for time in ["2024-04-06T16:00:00Z", "2024-10-05T16:00:00Z"] {
        let seconds = DateTime::parse_from_rfc3339(time).unwrap().timestamp();
        bytes.extend(i32::try_from(seconds).unwrap().to_be_bytes());
    }
    bytes.extend([1, 0]);
    bytes.extend(39_600_i32.to_be_bytes());
    bytes.extend([1, 0]);
    bytes.extend(36_000_i32.to_be_bytes());
    bytes.extend([0, 5]);
    bytes.extend(b"AEDT\0AEST\0");
    file.write_all(&bytes).unwrap();
    file
}

// Chrono reads TZ on Unix. Use a subprocess to leave parallel tests' local zone alone.
#[cfg(unix)]
#[test]
fn historical_local_midnights_span_both_sydney_daylight_saving_changes() {
    if std::env::var_os("HW_TEST_SYDNEY").is_none() {
        let rules = sydney_rules();
        let status = std::process::Command::new(std::env::current_exe().unwrap())
            .args(["--exact", std::thread::current().name().unwrap()])
            .env("HW_TEST_SYDNEY", "1")
            .env("TZ", rules.path())
            .status()
            .unwrap();
        assert!(status.success());
        return;
    }
    for (start, date, hours) in [
        ("2024-04-06T13:00:00Z", "2024-04-07", 25),
        ("2024-10-05T14:00:00Z", "2024-10-06", 23),
    ] {
        let midnight = DateTime::parse_from_rfc3339(start)
            .unwrap()
            .timestamp_millis();
        let next = midnight + hours * 3_600_000;
        let date: NaiveDate = date.parse().unwrap();
        let times = [midnight - 1, midnight, next - 1, next].map(Some);
        let calls = times.map(|time| {
            let mut c = call();
            c.timestamps.recorded_at_ms = time;
            c
        });
        let daily = calculate(Harness::Pi, false, Some(&calls), Some(times));
        let expected =
            BTreeMap::from([(date.pred_opt(), 1), (Some(date), 2), (date.succ_opt(), 1)]);
        assert_eq!(daily.prompts.unwrap(), expected);
        assert_eq!(
            daily
                .calls
                .unwrap()
                .into_iter()
                .map(|row| (row.date, row.totals.calls))
                .collect::<BTreeMap<_, _>>(),
            expected
        );
    }
}
