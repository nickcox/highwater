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
        assert!(!list.matches_change(None, today));
        assert!(!list.matches_change(Some(midnight - ms), today));
        assert!(list.matches_change(Some(midnight), today));
        assert!(list.matches_change(Some(next - ms), today));
        assert!(!list.matches_change(Some(next), today));
        assert!(list.matches_change(Some(next), today.succ_opt().unwrap()));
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
    let first = query(&state, &snapshot, &request, today).unwrap();
    request.revision = Some(first["revision"].as_str().unwrap().to_owned());
    assert_eq!(
        query(&state, &snapshot, &request, today.succ_opt().unwrap()),
        Err("staleRevision")
    );
    snapshot.generation = "restart".into();
    assert_eq!(
        query(&state, &snapshot, &request, today),
        Err("staleRevision")
    );
}
