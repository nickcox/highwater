use super::*;

#[test]
fn paired_zero_missing_and_placeholder_coverage_matches_direct_usage() {
    let mut calls = vec![call(2, "A", 0., 1, 0); 5];
    calls[0].timestamps.recorded_at_ms = time(1);
    calls[0].reported_usage = ReportedUsage {
        input: Some(0),
        output: Some(0),
        cache_read: Some(0),
        cache_write: Some(0),
        ..Default::default()
    };
    calls[1].reported_usage = ReportedUsage {
        input_total: Some(42),
        combined_rounds: true,
        ..Default::default()
    };
    calls[2].reported_usage = ReportedUsage {
        output: Some(8),
        ..Default::default()
    };
    calls[3].reported_usage = Default::default();
    calls[4].reported_usage = ReportedUsage {
        placeholder: Some(PlaceholderUsage {
            cache_write_1h: None,
            reasoning: None,
            cost: Default::default(),
        }),
        ..Default::default()
    };
    let pairs: Vec<_> = calls
        .iter()
        .map(|c| &c.reported_usage)
        .filter(|u| u.placeholder.is_none())
        .filter_map(|u| u.prompt().total().zip(u.output))
        .collect();
    assert_eq!(pairs, [(0, 0)]);
    let a = daily(&calls, &[]);
    let b = daily(&[call(1, "B", 0.4, 10, 0)], &[]);
    let sessions = [
        session("one", &a),
        Session {
            agent: Harness::Codex,
            ..session("two", &b)
        },
    ];
    let mut q = Query {
        metric: Tokens,
        group: Dimension::Agent,
        grain: Grain::Week,
        ..query()
    };
    assert_eq!(run(&q, &sessions).breakdown.len(), 2);
    q.filters.agent = Some(Harness::Pi);
    let r = run(&q, &sessions);
    for f in [
        &r.figures,
        &r.chart[0].figures,
        &r.chart[0].groups[0],
        &r.breakdown[0].1,
    ] {
        let t = &f.totals;
        assert_eq!(f.value(Tokens), Some(0.));
        assert_eq!(f.value(CacheShare), None);
        assert_eq!(
            (
                t.calls,
                t.failed_placeholders,
                t.combined_entries,
                t.peak_input
            ),
            (5, 1, 1, Some(42))
        );
        let s = &t.tokens;
        assert_eq!(
            (
                s.qualifying,
                s.missing_input,
                s.missing_second,
                s.missing_both
            ),
            (1, 1, 1, 1)
        );
    }
    q.period = Period::Fixed(day(2), day(2));
    let r = run(&q, &sessions);
    assert_eq!((r.figures.active, r.figures.value(Tokens)), (1, None));
    q.period = Period::Fixed(day(3), day(3));
    let r = run(&q, &sessions);
    assert_eq!((r.figures.active, r.figures.value(Tokens)), (0, None));
    q.period = Period::All;
    q.filters.agent = Some(Harness::Codex);
    let r = run(&q, &sessions);
    assert!(r.figures.value(Tokens).unwrap() > 0.);
    assert_eq!(r.figures.value(CacheShare), Some(0.));
}

fn subtotal(totals: Totals) -> CallSubtotal {
    CallSubtotal {
        date: Some(day(1)),
        model: None,
        provider: None,
        totals,
    }
}
fn data(calls: Vec<CallSubtotal>) -> Daily {
    Daily {
        calls: Some(calls),
        prompts: Some(BTreeMap::from([(Some(day(1)), 2)])),
    }
}
fn charge(low: f64, high: f64) -> Cost {
    Cost {
        qualifying: 1,
        bounds: Some((low, high)),
    }
}

#[test]
fn cost_categories_free_unknown_and_no_activity() {
    let mut d = data(vec![
        subtotal(Totals {
            calls: 1,
            recorded: charge(0.2, 0.2),
            ..Default::default()
        }),
        subtotal(Totals {
            calls: 1,
            no_price: 1,
            ..Default::default()
        }),
    ]);
    let q = Query {
        group: Dimension::Project,
        ..query()
    };
    for (n, expected) in [(2, Some(0.1)), (2, Some(0.)), (1, None), (0, None)] {
        let r = run(&q, &[session("one", &d)]);
        for f in [&r.figures, &r.breakdown[0].1, &r.chart[0].groups[0]] {
            assert_eq!(
                (f.prompts, f.totals.calls, f.totals.no_price),
                (2, n, n.min(1))
            );
            assert_eq!(f.value(PerPrompt), expected);
        }
        let rows = d.calls.as_mut().unwrap();
        if expected == Some(0.1) {
            rows[0].totals.recorded = Cost::default();
            rows[0].totals.free = 1;
        } else if n > 0 {
            rows.remove(0);
        }
    }
    let d = data(vec![subtotal(Totals {
        calls: 5,
        recorded: charge(1., 1.),
        estimated: charge(2., 3.),
        api_equivalent: charge(4., 6.),
        missing_time: 1,
        missing_usage: 1,
        ..Default::default()
    })]);
    let r = run(&q, &[session("one", &d)]);
    let t = &r.figures.totals;
    assert_eq!(bounds(t), Some((7., 10.)));
    assert_eq!((t.missing_time, t.missing_usage), (1, 1));
    assert_eq!(r.figures.value(PerPrompt), Some(3.5));
}

#[test]
fn unavailable_reads_and_undated_are_not_empty_dates() {
    let mut c = call(1, "A", 1., 10, 0);
    c.timestamps.recorded_at_ms = None;
    c.timestamps.started_at_ms = None;
    let a = daily(&[c], &[time(1), None]);
    let b = Daily {
        calls: Some(vec![]),
        prompts: None,
    };
    let empty = daily(&[], &[]);
    let sessions = [
        session("a", &a),
        session("b", &b),
        Session {
            daily: None,
            ..session("c", &empty)
        },
        session("d", &empty),
    ];
    let mut q = Query {
        group: Dimension::Project,
        ..query()
    };
    let r = run(&q, &sessions);
    assert_eq!(
        r.figures.missing,
        Missing {
            calls: 1,
            prompts: 2
        }
    );
    assert_eq!(r.chart[0].figures.missing, r.figures.missing);
    assert_eq!(r.breakdown[0].1.missing, Missing::default());
    assert_eq!((r.figures.active, r.figures.prompts), (0, 1));
    assert_eq!((r.undated.active, r.undated.prompts), (1, 1));
    assert!(r.rows.is_empty());
    q.selection = Selection::Undated;
    let r = run(&q, &sessions);
    assert_eq!((r.figures.active, r.figures.prompts), (1, 1));
    assert_eq!(r.rows[0].totals.missing_time, 1);
    assert_eq!(r.chart[0].figures.active, 0);
    assert!(matches!(
        q.run(&[session("a", &a), session("a", &a)], day(1), 0, 0),
        Err(Error::DuplicateSession)
    ));
}

#[test]
fn partial_reads_keep_measured_subtotals_and_shared_missing_counts() {
    let mut calls_only = daily(&pair(), &[]);
    calls_only.prompts = None;
    let mut prompts_only = daily(&[], &[time(1), time(1)]);
    prompts_only.calls = None;
    let sessions = [
        session("calls", &calls_only),
        session("prompts", &prompts_only),
    ];
    let r = run(&query(), &sessions);
    near(r.figures.value(PerPrompt), 0.3);
    assert_eq!(
        r.figures.missing,
        Missing {
            calls: 1,
            prompts: 1
        }
    );
    assert_eq!(r.chart[0].groups[0].missing, r.figures.missing);
    assert_eq!(r.breakdown[1].1.missing, r.figures.missing);
    let r = run(
        &Query {
            group: Dimension::Project,
            ..query()
        },
        &sessions,
    );
    let calls = &r
        .breakdown
        .iter()
        .find(|(k, _)| *k == Group::Key(Some("calls")))
        .unwrap()
        .1;
    assert_eq!(
        calls.missing,
        Missing {
            calls: 0,
            prompts: 1
        }
    );
    assert_eq!(calls.value(PerPrompt), None);
    assert_eq!(calls.active, 1);
}

#[test]
fn provider_groups_keep_unpriced_calls_below_measured_zeros() {
    let mut d = data(vec![
        subtotal(Totals {
            calls: 1,
            no_price: 1,
            cache: Sample {
                unavailable: 1,
                ..Default::default()
            },
            ..Default::default()
        }),
        subtotal(Totals {
            calls: 1,
            free: 1,
            ..Default::default()
        }),
    ]);
    d.calls.as_mut().unwrap()[1].provider = Some("Unknown".into());
    let r = run(
        &Query {
            group: Dimension::Provider,
            ..query()
        },
        &[session("one", &d)],
    );
    assert_eq!(r.series, [Group::Key(Some("Unknown")), Group::Key(None)]);
    assert_eq!(r.breakdown[0].1.value(PerPrompt), Some(0.));
    assert_eq!(r.breakdown[1].1.value(PerPrompt), None);
    assert_eq!(r.figures.totals.cache.unavailable, 1);
    assert_eq!(r.figures.active, 1);
    assert!(r
        .breakdown
        .iter()
        .all(|(_, f)| f.active == 1 && f.prompts == 2));
}

#[test]
fn unsafe_sums_stay_unknown_without_losing_counts() {
    let max = MAX_SAFE_JSON_INTEGER;
    for (amount, pair) in [
        (f64::NAN, Some((10, 11))),
        (f64::MAX, Some((max, 0))),
        (-1., None),
    ] {
        let d = data(
            [amount, amount, 1.]
                .into_iter()
                .map(|usd| {
                    subtotal(Totals {
                        calls: 1,
                        recorded: charge(usd, usd),
                        cache: Sample {
                            qualifying: 1,
                            sums: pair,
                            ..Default::default()
                        },
                        tokens: Sample {
                            qualifying: 1,
                            sums: Some((max / 3, 1)),
                            ..Default::default()
                        },
                        ..Default::default()
                    })
                })
                .collect(),
        );
        let r = run(&query(), &[session("one", &d)]);
        assert_eq!(r.figures.totals.cache.qualifying, 3);
        for metric in [Metric::Cost, Tokens, PerPrompt, CacheShare] {
            assert_eq!(r.figures.value(metric), None);
        }
    }
    let mut d = data(vec![]);
    d.prompts.as_mut().unwrap().insert(Some(day(2)), max);
    assert!(matches!(
        query().run(&[session("unsafe", &d)], day(1), 0, 1),
        Err(Error::UnsafeCount)
    ));
}
