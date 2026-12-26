mod coverage;
use super::*;
use crate::{
    domain::{NormalizedModelCall, PlaceholderUsage, ReportedUsage, MAX_SAFE_JSON_INTEGER},
    statistics::{calculate_with_cost, Cost, Sample},
};
use chrono::{Local, TimeZone};
use figures::bounds;
use Metric::*;

#[test]
fn calendar_clips_weeks_months_and_rolling_days() {
    let mut q = query();
    let empty = run(&q, &[]);
    assert_eq!((empty.intervals, empty.range), (0, None));
    for (period, n) in [
        (Period::Last7, 7),
        (Period::Last30, 30),
        (Period::Last90, 90),
    ] {
        q.period = period;
        let r = run(&q, &[]);
        assert_eq!((r.intervals, r.chart.len()), (n, n));
        assert_eq!(r.chart[n - 1].interval.end, day(2));
        assert_eq!((day(2) - r.range.unwrap().start).num_days(), n as i64 - 1);
    }
    q.period = Period::Fixed(day(3), day(10));
    q.grain = Grain::Week;
    let r = run(&q, &[]);
    assert_eq!(
        r.chart[0].interval,
        Interval {
            start: day(3),
            end: day(7)
        }
    );
    assert_eq!(
        r.chart[1].interval,
        Interval {
            start: day(8),
            end: day(10)
        }
    );
    q.selection = Selection::Interval(day(3));
    assert!(q.run(&[], day(1), 0, 0).is_ok());
    for invalid in [1, 4, 11] {
        q.selection = Selection::Interval(day(invalid));
        assert!(matches!(
            q.run(&[], day(1), 0, 1),
            Err(Error::InvalidSelection)
        ));
    }
    q.selection = Selection::Range;
    q.grain = Grain::Month;
    let feb = Date::from_ymd_opt(2024, 2, 29).unwrap();
    q.period = Period::Fixed(feb, Date::from_ymd_opt(2024, 3, 15).unwrap());
    let r = run(&q, &[]);
    assert_eq!(r.chart[0].interval.end, feb);
    assert_eq!(r.chart[1].interval.start, feb.succ_opt().unwrap());
}

#[test]
fn long_ranges_page_without_changing_selection_or_grain() {
    let mut q = query();
    q.period = Period::Fixed(day(2), day(1));
    assert!(matches!(q.run(&[], day(1), 0, 1), Err(Error::InvalidRange)));
    q.period = Period::Last7;
    assert!(matches!(
        q.run(&[], Date::MIN, 0, 1),
        Err(Error::InvalidRange)
    ));
    q.period = Period::Fixed(Date::MIN, Date::MAX);
    for grain in [Grain::Day, Grain::Week, Grain::Month] {
        q.grain = grain;
        let r = q.run(&[], day(1), 0, 2).unwrap();
        assert_eq!(r.chart[0].interval.start, Date::MIN);
        let last = q.run(&[], day(1), r.intervals - 1, usize::MAX).unwrap();
        assert_eq!(last.chart[0].interval.end, Date::MAX);
        assert!(q
            .run(&[], day(1), usize::MAX, usize::MAX)
            .unwrap()
            .chart
            .is_empty());
        assert!(matches!(
            q.run(&[], day(1), 0, usize::MAX),
            Err(Error::PageTooLarge)
        ));
    }
    q.grain = Grain::Day;
    q.selection = Selection::Interval(day(2));
    let d = daily(&pair(), &[time(1)]);
    let r = q.run(&[session("one", &d)], day(2), 100, 365).unwrap();
    assert_eq!(r.chart.len(), 365);
    near(r.figures.value(Metric::Cost), 0.4);
    assert_eq!(r.rows[0].models, BTreeMap::from([(Some("B"), 1)]));
}

fn day(n: u32) -> Date {
    Date::from_ymd_opt(2026, 6, n).unwrap()
}
fn time(n: u32) -> Option<i64> {
    Some(
        Local
            .with_ymd_and_hms(2026, 6, n, 12, 0, 0)
            .unwrap()
            .timestamp_millis(),
    )
}
fn call(n: u32, name: &str, usd: f64, input: u64, reads: u64) -> NormalizedModelCall {
    let mut c =
        crate::pi::parse_figures(&mut &include_bytes!("../../fixtures/pi/session-cost.jsonl")[..])
            .unwrap()
            .model_calls
            .remove(1);
    c.timestamps.recorded_at_ms = time(n);
    c.target.model = Some(name.into());
    c.reported_usage.cost.total = Some(usd);
    c.reported_usage.input = Some(input - reads);
    c.reported_usage.cache_read = Some(reads);
    c
}
fn daily(calls: &[NormalizedModelCall], prompts: &[Option<i64>]) -> Daily {
    calculate_with_cost(
        Harness::Pi,
        false,
        Some(calls),
        Some(prompts.iter().copied()),
    )
    .0
}
fn session<'a>(key: &'a str, d: &'a Daily) -> Session<'a> {
    Session {
        key,
        project: Some(key),
        agent: Harness::Pi,
        is_child: false,
        daily: Some(d),
    }
}
fn query() -> Query<'static> {
    Query {
        period: Period::All,
        grain: Grain::Day,
        selection: Selection::Range,
        filters: Filters::default(),
        group: Dimension::Model,
        metric: PerPrompt,
    }
}
fn run<'a>(q: &Query, sessions: &[Session<'a>]) -> Report<'a> {
    q.run(sessions, day(2), 0, 100).unwrap()
}
fn near(actual: Option<f64>, expected: f64) {
    assert!(
        (actual.unwrap() - expected).abs() < 1e-12,
        "{actual:?} != {expected}"
    );
}
fn pair() -> [NormalizedModelCall; 2] {
    [call(1, "A", 0.2, 100, 80), call(2, "B", 0.4, 300, 20)]
}

#[test]
fn row_model_counts_follow_direct_calls_across_dates_and_providers() {
    let mut calls = vec![call(1, "A", 0.2, 100, 80); 3];
    let mut another = call(2, "A", 0.2, 100, 80);
    another.target.provider = Some("another".into());
    calls.push(another);
    calls.extend(vec![call(2, "B", 0.4, 300, 20); 2]);
    calls.push(call(1, "Unknown", 0.2, 100, 80));
    let mut unnamed = call(1, "A", 0.2, 100, 80);
    unnamed.target.model = None;
    calls.extend(vec![unnamed; 2]);
    let d = daily(&calls, &[]);
    assert!(d
        .calls
        .as_ref()
        .unwrap()
        .iter()
        .any(|c| c.totals.calls == 3));
    let sessions = [session("one", &d)];
    let mut q = query();
    assert_eq!(
        run(&q, &sessions).rows[0].models,
        BTreeMap::from([
            (Some("A"), 4),
            (Some("B"), 2),
            (Some("Unknown"), 1),
            (None, 2)
        ])
    );
    q.selection = Selection::Interval(day(2));
    assert_eq!(
        run(&q, &sessions).rows[0].models,
        BTreeMap::from([(Some("A"), 1), (Some("B"), 2)])
    );
    q.selection = Selection::Range;
    q.filters.provider = Some(Some("another"));
    assert_eq!(
        run(&q, &sessions).rows[0].models,
        BTreeMap::from([(Some("A"), 1)])
    );
    q.filters.provider = None;
    q.filters.model = Some(Some("A"));
    assert_eq!(
        run(&q, &sessions).rows[0].models,
        BTreeMap::from([(Some("A"), 4)])
    );
    q.filters.model = Some(None);
    assert_eq!(
        run(&q, &sessions).rows[0].models,
        BTreeMap::from([(None, 2)])
    );
}

#[test]
fn populated_chart_page_keeps_full_ranking_and_off_page_selection() {
    let calls = [
        call(1, "A", 4., 100, 0),
        call(2, "B", 2., 100, 0),
        call(3, "A", 3., 100, 0),
        call(4, "B", 6., 100, 0),
    ];
    let d = daily(&calls, &[time(1), time(2), time(2), time(3), time(4)]);
    let sessions = [session("one", &d)];
    let mut q = query();
    let full = run(&q, &sessions);
    q.selection = Selection::Interval(day(1));
    let r = q.run(&sessions, day(4), 1, 2).unwrap();
    assert_eq!((r.intervals, r.chart.len()), (4, 2));
    assert_eq!(r.series, full.series);
    assert_eq!(r.series, [Group::Key(Some("B")), Group::Key(Some("A"))]);
    for (point, n, prompts, group, ratio) in
        [(&r.chart[0], 2, 2, 0, 1.), (&r.chart[1], 3, 1, 1, 3.)]
    {
        assert_eq!(
            point.interval,
            Interval {
                start: day(n),
                end: day(n)
            }
        );
        assert_eq!(
            (point.figures.totals.calls, point.figures.prompts),
            (1, prompts)
        );
        near(point.figures.value(PerPrompt), ratio);
        near(point.groups[group].value(PerPrompt), ratio);
        assert_eq!(point.groups[1 - group].value(PerPrompt), None);
    }
    near(r.figures.value(PerPrompt), 4.);
    assert_eq!(r.breakdown[0].0, Group::Key(Some("A")));
    assert_eq!(r.rows[0].models, BTreeMap::from([(Some("A"), 1)]));
}

#[test]
fn worked_example_matches_direct_calls_and_prompt_events() {
    let calls = pair();
    let prompts = [time(1)];
    let d = daily(&calls, &prompts);
    let sessions = [session("one", &d)];
    let mut q = query();
    for (first, last) in [(1, 2), (1, 1), (2, 2)] {
        let matching: Vec<_> = calls
            .iter()
            .filter(|c| (time(first)..=time(last)).contains(&c.timestamps.recorded_at_ms))
            .map(|c| &c.reported_usage)
            .collect();
        let cost: f64 = matching.iter().map(|u| u.cost.total.unwrap()).sum();
        let input: u64 = matching
            .iter()
            .map(|u| u.input.unwrap() + u.cache_read.unwrap())
            .sum();
        let reads: u64 = matching.iter().map(|u| u.cache_read.unwrap()).sum();
        let output: u64 = matching.iter().map(|u| u.output.unwrap()).sum();
        let count = prompts
            .iter()
            .filter(|t| (time(first)..=time(last)).contains(t))
            .count();
        for select in [false, true] {
            q.period = if select {
                Period::All
            } else {
                Period::Fixed(day(first), day(last))
            };
            q.selection = if select && first == last {
                Selection::Interval(day(first))
            } else {
                Selection::Range
            };
            let r = run(&q, &sessions);
            let f = &r.figures;
            assert_eq!((f.active, r.rows.len(), f.prompts), (1, 1, count as u64));
            near(f.value(Metric::Cost), cost);
            near(f.value(CacheShare), reads as f64 / input as f64);
            near(f.value(Tokens), (input + output) as f64);
            if count == 0 {
                assert_eq!(f.value(PerPrompt), None);
            } else {
                near(f.value(PerPrompt), cost / count as f64);
            }
            let row = &r.rows[0];
            assert_eq!(row.totals.calls, matching.len() as u64);
            near(bounds(&row.totals).map(|x| x.0), cost);
            assert_eq!(
                row.totals.peak_input,
                Some(if last == 1 { 100 } else { 300 })
            );
            assert_eq!(row.models.len(), matching.len());
            if select {
                assert_eq!(r.chart.len(), 2);
                near(r.chart[0].figures.value(CacheShare), 0.8);
            }
            if first != last {
                near(f.value(PerPrompt), 0.6);
                near(f.value(CacheShare), 0.25);
                near(r.breakdown[0].1.value(PerPrompt), 0.4);
                near(r.breakdown[1].1.value(PerPrompt), 0.2);
            }
        }
    }
}

#[test]
fn later_calls_priced_or_not_do_not_change_monday() {
    let mut calls = pair().to_vec();
    calls.push(call(2, "C", 5., 100, 0));
    let mut unpriced = call(3, "unlisted", 0., 100, 0);
    unpriced.reported_usage.cost = Default::default();
    calls.push(unpriced);
    let d = daily(&calls, &[time(1)]);
    let q = Query {
        period: Period::Fixed(day(1), day(3)),
        selection: Selection::Interval(day(1)),
        ..query()
    };
    let r = q.run(&[session("one", &d)], day(3), 0, 100).unwrap();
    for monday in [&r.figures, &r.chart[0].figures] {
        assert_eq!(
            (monday.active, monday.prompts, monday.totals.calls),
            (1, 1, 1)
        );
        assert_eq!(monday.totals.no_price, 0);
        near(monday.value(Metric::Cost), 0.2);
        near(monday.value(PerPrompt), 0.2);
        near(monday.value(CacheShare), 0.8);
    }
    // The later calls are there, one of them without a price.
    assert_eq!(r.chart[2].figures.totals.no_price, 1);
}

#[test]
fn shared_prompts_include_sessions_without_matching_calls() {
    let mut calls = pair();
    calls[0].target.provider = Some("anthropic".into());
    let d = daily(&calls, &[time(1)]);
    let p = daily(&[], &[time(1)]);
    let sessions = [
        session("one", &d),
        Session {
            agent: Harness::Codex,
            ..session("two", &p)
        },
    ];
    for group in [Dimension::Model, Dimension::Provider] {
        let mut q = Query { group, ..query() };
        if matches!(group, Dimension::Model) {
            q.filters.model = Some(Some("B"));
        } else {
            q.filters.provider = Some(Some("openai"));
        }
        let r = run(&q, &sessions[..1]);
        near(r.figures.value(PerPrompt), 0.4);
        assert_eq!(
            (r.chart[0].figures.active, r.chart[0].figures.prompts),
            (0, 1)
        );
        assert_eq!(
            (r.chart[1].figures.active, r.chart[1].figures.prompts),
            (1, 0)
        );
        assert!(r.chart.iter().all(|p| p.figures.value(PerPrompt).is_none()));
        let r = run(&q, &sessions);
        near(r.figures.value(PerPrompt), 0.2);
        near(r.breakdown[0].1.value(PerPrompt), 0.2);
        assert_eq!(r.figures.active, 1);
        for dimension in [Dimension::Project, Dimension::Agent] {
            q.group = dimension;
            let r = run(&q, &sessions);
            near(r.breakdown[0].1.value(PerPrompt), 0.4);
            assert_eq!((r.breakdown[1].1.active, r.breakdown[1].1.prompts), (0, 1));
            for s in &sessions {
                q.filters.project = matches!(dimension, Dimension::Project).then_some(s.project);
                q.filters.agent = matches!(dimension, Dimension::Agent).then_some(s.agent);
                let r = run(&q, &sessions);
                assert_eq!(r.figures.prompts, 1);
                assert_eq!(r.figures.active, usize::from(s.key == "one"));
            }
            q.filters.agent = None;
            q.filters.project = None;
        }
    }
}

#[test]
fn other_models_share_one_denominator_and_keep_membership_on_selection() {
    let mut calls = pair().to_vec();
    for name in ["G", "F", "E", "D", "C"] {
        calls.push(call(1, name, 1., 100, 90));
    }
    let d = daily(&calls, &[time(1)]);
    let sessions = [session("one", &d)];
    for metric in [PerPrompt, CacheShare, Metric::Cost] {
        let mut q = Query {
            grain: Grain::Week,
            metric,
            ..query()
        };
        let r = run(&q, &sessions);
        assert_eq!(r.series[0], Group::Key(Some("C")));
        assert_eq!(r.series[5], Group::Other);
        let other = &r.chart[0].groups[5];
        assert_eq!((other.active, other.prompts, other.totals.calls), (1, 1, 2));
        near(other.value(CacheShare), 0.25);
        near(other.value(PerPrompt), 0.6);
        near(r.chart[0].figures.value(PerPrompt), 5.6);
        assert_eq!(r.breakdown.len(), 7);
        q.grain = Grain::Day;
        q.selection = Selection::Interval(day(2));
        let selected = run(&q, &sessions);
        assert_eq!(selected.series, r.series);
        assert_eq!(selected.breakdown[0].0, Group::Key(Some("B")));
        near(selected.chart[1].groups[5].value(Metric::Cost), 0.4);
        near(selected.chart[0].figures.value(Metric::Cost), 5.2);
        assert_eq!(selected.figures.value(PerPrompt), None);
    }
}

#[test]
fn other_projects_pool_their_own_prompts() {
    let data: Vec<_> = [1., 1., 1., 1., 1., 0.2, 1.2]
        .into_iter()
        .map(|usd| {
            daily(
                &[call(1, "A", usd, 1, 0)],
                &vec![time(1); if usd > 1. { 3 } else { 1 }],
            )
        })
        .collect();
    let sessions: Vec<_> = ["e", "a", "c", "b", "d", "f", "g"]
        .into_iter()
        .zip(&data)
        .map(|(k, d)| session(k, d))
        .collect();
    let r = run(
        &Query {
            group: Dimension::Project,
            ..query()
        },
        &sessions,
    );
    let other = &r.chart[0].groups[5];
    assert_eq!((other.active, other.prompts), (2, 4));
    near(other.value(PerPrompt), 0.35);
    assert_eq!(r.series[0], Group::Key(Some("a")));
}

#[test]
fn own_projects_and_unknown_targets_do_not_match_literal_names() {
    let parent = daily(&[call(1, "Unknown", 0.2, 10, 0)], &[time(1)]);
    let mut child = calculate_with_cost(
        Harness::Pi,
        true,
        Some(&[call(1, "B", 0.4, 10, 0)]),
        Some([time(1)]),
    )
    .0;
    let target = &mut child.calls.as_mut().unwrap()[0];
    target.model = None;
    target.provider = None;
    let sessions = [
        session("No project", &parent),
        Session {
            project: None,
            ..session("child", &child)
        },
    ];
    let mut q = query();
    let r = run(&q, &sessions);
    near(r.figures.value(PerPrompt), 0.6);
    assert_eq!(r.breakdown.len(), 2);
    q.group = Dimension::Project;
    q.filters.model = Some(None);
    q.filters.provider = Some(None);
    let r = run(&q, &sessions);
    near(r.figures.value(PerPrompt), 0.4);
    assert_eq!(r.rows[0].key, "child");
    assert_eq!(r.rows[0].models, BTreeMap::from([(None, 1)]));
    q.filters.project = Some(None);
    let r = run(&q, &sessions);
    assert_eq!((r.figures.active, r.figures.prompts), (1, 0));
    assert_eq!(r.breakdown[0].0, Group::Key(None));
}
