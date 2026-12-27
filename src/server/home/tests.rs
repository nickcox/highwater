use super::*;
use crate::{
    analysis::{AnalysisConfig, TokenizationPolicy},
    server,
};
use std::sync::Arc;

#[test]
fn long_excerpts_keep_the_match_and_close_its_marker() {
    let text = format!("{}\u{e000}{}\u{e001}", "前".repeat(500), "後".repeat(500));
    assert_eq!(
        excerpt(&text),
        format!("…{}\u{e000}{}\u{e001}…", "前".repeat(100), "後".repeat(299))
    );
}

#[test]
fn first_pages_are_bounded_by_count_and_encoded_bytes() {
    for count in [0, 1, 128, 129, 10_000] {
        let names: Vec<_> = (0..count)
            .map(|i| format!("example-model-{i:05}"))
            .collect();
        let choices = Choices(
            names
                .iter()
                .map(|name| (reference(Dimension::Model, Some(name)), Some(name.as_str())))
                .collect(),
        );
        let page = choices.first_page().unwrap();
        assert_eq!(page["total"], count);
        assert_eq!(page["items"].as_array().unwrap().len(), count.min(128));
        eprintln!(
            "{count} models: {} bytes",
            serde_json::to_vec(&page).unwrap().len()
        );
        if count > 128 {
            let id = &choices.0[128].0;
            assert_eq!(choices.selected(id)["name"], names[128]);
        }
    }
    let escaped = "\n".repeat(9000);
    let choices = Choices(vec![("id".into(), Some(&escaped))]);
    assert_eq!(choices.selected("id"), 0);
    assert!(choices.first_page().is_none());
    assert_eq!(
        choices.page(Page::default()).unwrap()["items"][0]["name"],
        escaped
    );
}

#[test]
fn ambiguous_options_never_select_the_first_name() {
    let choices = Choices(vec![("same".into(), None), ("same".into(), Some("Atlas"))]);
    assert_eq!(choices.resolve("same", true), Err("ambiguousReference"));
    assert_eq!(choices.resolve("same", false), Err("ambiguousReference"));
}

#[cfg(unix)]
#[test]
fn changed_today_uses_the_reporting_day_across_both_dst_transitions() {
    if std::env::var_os("HW_TEST_CHANGED_TODAY").is_none() {
        let rules = crate::statistics::sydney_rules();
        let status = std::process::Command::new(std::env::current_exe().unwrap())
            .args(["--exact", std::thread::current().name().unwrap()])
            .env("HW_TEST_CHANGED_TODAY", "1")
            .env("TZ", rules.path())
            .status()
            .unwrap();
        assert!(status.success());
        return;
    }
    let list: list::Controls = serde_json::from_value(json!({"changedToday":true})).unwrap();
    for (first, day, hours) in [
        ("2024-04-06T13:00:00Z", "2024-04-07", 25),
        ("2024-10-05T14:00:00Z", "2024-10-06", 23),
    ] {
        let midnight: chrono::DateTime<chrono::Utc> = first.parse().unwrap();
        let today: Date = day.parse().unwrap();
        // A browser on UTC still sees yesterday when the server starts today.
        assert_ne!(midnight.date_naive(), today);
        let next = midnight + chrono::Duration::hours(hours);
        let ms = chrono::Duration::milliseconds(1);
        assert!(!list.matches_change(None, Some(today)));
        assert!(!list.matches_change(Some(midnight - ms), Some(today)));
        assert!(list.matches_change(Some(midnight), Some(today)));
        assert!(list.matches_change(Some(next - ms), Some(today)));
        assert!(!list.matches_change(Some(next), Some(today)));
        assert!(list.matches_change(Some(next), today.succ_opt()));
    }
}

#[cfg(any(unix, windows))]
#[tokio::test]
async fn disabled_without_a_calendar_keeps_the_legacy_date_only_for_non_opt_in_requests() {
    let state = server::tests::test_state_with_executor(
        Vec::new(),
        AnalysisConfig {
            tokenization: TokenizationPolicy::Off,
            perf_diagnostics: false,
        },
        Arc::default(),
        Arc::new(server::execute_analysis),
    );
    let mut snapshot = state.catalog.snapshot().unwrap();
    snapshot.figures_enabled = false;
    for status_only in [false, true] {
        for allow_catalogue_fallback in [false, true] {
            let before = system_day().unwrap();
            let request = Request {
                status_only,
                allow_catalogue_fallback,
                list: serde_json::from_value(json!({"changedToday":true})).unwrap(),
                ..Default::default()
            };
            let reply = response(
                &state,
                &snapshot,
                &request,
                None,
                || None,
                || panic!("must not convert with missing reporting rules"),
            )
            .unwrap();
            let bytes = axum::body::to_bytes(reply.into_body(), 65536)
                .await
                .unwrap();
            let result: Value = serde_json::from_slice(&bytes).unwrap();
            assert_eq!(result["status"], "disabled");
            assert_eq!(result.get("zone"), Some(&Value::Null));
            assert_eq!(
                result.get("sessions").is_some(),
                allow_catalogue_fallback && !status_only
            );
            if allow_catalogue_fallback {
                assert_eq!(result.get("today"), Some(&Value::Null));
                if !status_only {
                    assert_eq!(result.get("sessions"), Some(&Value::Null));
                }
            } else {
                let today = result["today"].as_str().unwrap().parse::<Date>().unwrap();
                assert!(today == before || today == system_day().unwrap());
            }
        }
    }
}

#[tokio::test]
async fn a_missing_calendar_never_reads_local_time_even_after_serialisation() {
    let state = server::tests::test_state_with_executor(
        vec![server::tests::opencode_session("missing-calendar")],
        AnalysisConfig {
            tokenization: TokenizationPolicy::Off,
            perf_diagnostics: false,
        },
        Arc::default(),
        Arc::new(server::execute_analysis),
    );
    let snapshot = state.catalog.snapshot().unwrap();
    let no_clock = || -> Date { panic!("local date requested without a calendar") };
    for body in [
        r#"{"allowCatalogueFallback":true}"#,
        r#"{"allowCatalogueFallback":true,"list":{"changedToday":true}}"#,
        r#"{"allowCatalogueFallback":true,"statusOnly":true}"#,
    ] {
        let request: Request = serde_json::from_str(body).unwrap();
        let checked = std::cell::Cell::new(false);
        let reply = response(
            &state,
            &snapshot,
            &request,
            None,
            || {
                checked.set(true);
                None
            },
            no_clock,
        )
        .unwrap();
        assert!(checked.get());
        assert_eq!(reply.status(), StatusCode::OK);
        let bytes = axum::body::to_bytes(reply.into_body(), 65536)
            .await
            .unwrap();
        let result: Value = serde_json::from_slice(&bytes).unwrap();
        assert_eq!(result["status"], "calendarUnavailable");
        assert_eq!(result.get("today"), Some(&Value::Null));
        if request.status_only {
            assert!(result.get("sessions").is_none());
        } else if body.contains("changedToday") {
            assert_eq!(result.get("sessions"), Some(&Value::Null));
        } else {
            assert_eq!(result["sessions"]["total"], 1);
        }
        let restored = || {
            Some(totals::daily::Calendar {
                zone: "Test".into(),
                metadata: "restored".into(),
            })
        };
        assert!(matches!(
            response(&state, &snapshot, &request, None, restored, no_clock),
            Err("staleRevision")
        ));
    }
}

#[test]
fn midnight_and_restart_expire_tokens_without_a_catalogue_edit() {
    let state = server::tests::test_state_with_executor(
        Vec::new(),
        AnalysisConfig {
            tokenization: TokenizationPolicy::Off,
            perf_diagnostics: false,
        },
        Arc::default(),
        Arc::new(server::execute_analysis),
    );
    let mut snapshot = state.catalog.snapshot().unwrap();
    let today = Date::from_ymd_opt(2026, 6, 1).unwrap();
    let mut request = Request::default();
    let calendar = totals::daily::local().unwrap();
    assert_eq!(query(&state, &snapshot, &request, None), Err("unavailable"));
    request.allow_catalogue_fallback = true;
    let unavailable = query(&state, &snapshot, &request, None).unwrap();
    assert_eq!(unavailable["catalogueOnly"], "calendar");
    let day = Some((&calendar, today));
    request.revision = Some(unavailable["revision"].as_str().unwrap().into());
    assert_eq!(
        query(&state, &snapshot, &request, day),
        Err("staleRevision")
    );
    request.revision = None;
    let first = query(&state, &snapshot, &request, day).unwrap();
    request.revision = Some(first["revision"].as_str().unwrap().to_owned());
    assert_eq!(
        query(
            &state,
            &snapshot,
            &request,
            Some((&calendar, today.succ_opt().unwrap()))
        ),
        Err("staleRevision")
    );
    snapshot.generation = "restart".into();
    assert_eq!(
        query(&state, &snapshot, &request, day),
        Err("staleRevision")
    );
}
