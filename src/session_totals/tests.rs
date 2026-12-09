use super::*;

fn file() -> tempfile::NamedTempFile {
    tempfile::NamedTempFile::new().unwrap()
}

#[test]
fn opencode_sums_one_copy_in_legacy_and_modern_layouts() {
    let db = file();
    let writer = rusqlite::Connection::open(db.path()).unwrap();
    let total = |id| {
        crate::opencode::storage::session_totals(db.path(), id)
            .unwrap()
            .0
            .unwrap()
    };
    writer
        .execute_batch(include_str!("../../fixtures/opencode/legacy-schema.sql"))
        .unwrap();
    writer
        .execute_batch(include_str!("../../fixtures/opencode/simple.sql"))
        .unwrap();
    assert!((total("ses_synthetic") - 0.20).abs() < 1e-12);
    writer
        .execute_batch(include_str!("../../fixtures/opencode/modern-schema.sql"))
        .unwrap();
    writer
        .execute_batch(include_str!("../../fixtures/opencode/modern.sql"))
        .unwrap();
    assert!((total("ses_modern") - 0.03).abs() < 1e-12);
    assert!((total("ses_synthetic") - 0.20).abs() < 1e-12);
}

#[test]
fn opencode_counts_the_calls_the_replay_counts() {
    let db = file();
    let writer = rusqlite::Connection::open(db.path()).unwrap();
    for script in [
        include_str!("../../fixtures/opencode/legacy-schema.sql"),
        include_str!("../../fixtures/opencode/simple.sql"),
        include_str!("../../fixtures/opencode/modern-schema.sql"),
        include_str!("../../fixtures/opencode/modern.sql"),
        // A compaction with recorded usage is a call; one without is not.
        "INSERT INTO session_message VALUES ('msg_usage_compaction', 'ses_modern', 'compaction', 7, 70, 75,
            '{\"status\":\"failed\",\"reason\":\"auto\",\"time\":{\"created\":70},\"cost\":0.01,\"tokens\":{\"input\":900,\"output\":1,\"reasoning\":0,\"cache\":{\"read\":0,\"write\":0}}}');",
    ] {
        writer.execute_batch(script).unwrap();
    }
    for id in ["ses_synthetic", "ses_modern"] {
        let (_, calls) = crate::opencode::storage::session_totals(db.path(), id).unwrap();
        let replayed = crate::source::load(
            &crate::source::SessionLocator::OpenCode {
                database: db.path().into(),
                native_id: id.into(),
            },
            None,
        )
        .unwrap();
        assert_eq!(
            calls,
            SessionCalls::of(&replayed.normalized.model_calls),
            "{id}"
        );
    }
    let (_, modern) = crate::opencode::storage::session_totals(db.path(), "ses_modern").unwrap();
    assert_eq!(modern.count, 4);
    assert_eq!(modern.peak_input, Some(900));
    assert_eq!(
        modern.models,
        [ModelCalls {
            model: "gpt-4.1".into(),
            calls: 3
        }]
    );
}

#[test]
fn call_figures_leave_out_placeholder_models_and_incomplete_inputs() {
    let calls = SessionCalls::from_calls([
        (Some("small"), Some(10)),
        (Some("<synthetic>"), None),
        (Some("large"), Some(300)),
        (Some("small"), None),
        (None, Some(20)),
        (Some("large"), Some(200)),
        (Some("other"), Some(5)),
    ]);
    assert_eq!(calls.count, 7);
    assert_eq!(calls.peak_input, Some(300));
    assert_eq!(
        calls
            .models
            .iter()
            .map(|model| (model.model.as_str(), model.calls))
            .collect::<Vec<_>>(),
        [("large", 2), ("small", 2), ("other", 1)]
    );
    assert_eq!(
        serde_json::to_value(SessionCalls::from_calls([(Some("m"), None)])).unwrap(),
        serde_json::json!({"count": 1, "peakInput": null, "models": [{"model": "m", "calls": 1}]})
    );
}
