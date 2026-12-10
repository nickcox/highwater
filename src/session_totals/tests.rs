use super::*;
use crate::domain::{ModelTarget, ReportedUsage};

fn call(model: Option<&str>, input_total: Option<u64>) -> NormalizedModelCall {
    NormalizedModelCall {
        tool_loadout_known: false,
        retried: false,
        index: 0,
        source_record_id: String::new(),
        target: ModelTarget {
            model: model.map(str::to_owned),
            ..Default::default()
        },
        reported_usage: ReportedUsage {
            input_total,
            ..Default::default()
        },
        stop_reason: None,
        timestamps: Default::default(),
        context_item_ids: Vec::new(),
        tool_calls_after: Vec::new(),
        compaction_before: None,
    }
}

#[test]
fn call_figures_leave_out_placeholder_models_and_incomplete_inputs() {
    let calls = SessionCalls::of(&[
        call(Some("small"), Some(10)),
        call(Some("<synthetic>"), None),
        call(Some("large"), Some(300)),
        call(Some("small"), None),
        call(None, Some(20)),
        call(Some("large"), Some(200)),
        call(Some("other"), Some(5)),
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
        serde_json::to_value(SessionCalls::of(&[call(Some("m"), None)])).unwrap(),
        serde_json::json!({"count": 1, "peakInput": null, "models": [{"model": "m", "calls": 1}]})
    );
}
