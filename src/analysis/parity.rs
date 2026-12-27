use super::*;
use crate::pi;
use std::{fs::File, io::BufReader};

#[test]
fn transitions_borrow_shared_ids_in_context_order() {
    let mut reader = BufReader::new(File::open("fixtures/pi/compaction.jsonl").expect("fixture"));
    let session = pi::parse(&mut reader).expect("normalized fixture");
    let validated = validate_normalized_session(&session).expect("valid fixture");
    let prepared = preparation::prepare(
        &session,
        &validated,
        AnalysisConfig {
            tokenization: TokenizationPolicy::Heuristic,
            perf_diagnostics: false,
        },
        ProfileRegistry::default(),
    );
    for (position, transition) in prepared.transitions.iter().enumerate() {
        let current = &session.model_calls[position].context_item_ids;
        for id in current {
            let item = &session.context_items[validated.item_indices[id.as_ref()]];
            assert!(Arc::ptr_eq(id, &item.id));
        }
        let previous = position
            .checked_sub(1)
            .map(|index| session.model_calls[index].context_item_ids.as_slice())
            .unwrap_or(&[]);
        let added = current
            .iter()
            .filter(|id| !previous.contains(id))
            .map(AsRef::as_ref)
            .collect::<Vec<_>>();
        let retained = current
            .iter()
            .filter(|id| previous.contains(id))
            .map(AsRef::as_ref)
            .collect::<Vec<_>>();
        let dropped = previous
            .iter()
            .filter(|id| !current.contains(id))
            .map(AsRef::as_ref)
            .collect::<Vec<_>>();
        assert_eq!(transition.added_ids, added);
        assert_eq!(transition.retained_ids, retained);
        assert_eq!(transition.dropped_ids, dropped);
        for id in transition.added_ids.iter().chain(&transition.retained_ids) {
            let source = current
                .iter()
                .find(|source| source.as_ref() == *id)
                .expect("current source ID");
            assert!(std::ptr::eq(*id, source.as_ref()));
        }
        for id in &transition.dropped_ids {
            let source = previous
                .iter()
                .find(|source| source.as_ref() == *id)
                .expect("previous source ID");
            assert!(std::ptr::eq(*id, source.as_ref()));
        }
    }
}

// When fixture output changes on purpose, update the digest and say why in the commit message.
#[test]
fn fixture_outputs_match_pinned_digest() {
    assert_eq!(
        fixture_digest(),
        "eb7e18863b93358527bbb8850f56599250e1bc4e9aea5fdbe5d0d52d4330e803"
    );
}

fn fixture_digest() -> String {
    let mut digest = blake3::Hasher::new();
    for fixture in [
        "aborted-assistant",
        "branch",
        "compaction-metadata",
        "compaction",
        "context-entry-kinds",
        "economics-policies",
        "errored-assistant",
        "failed-tool",
        "multiple-compactions",
        "simple",
        "terminal-compaction",
        "tools",
    ] {
        for policy in [
            TokenizationPolicy::Auto,
            TokenizationPolicy::Strict,
            TokenizationPolicy::Heuristic,
            TokenizationPolicy::Off,
        ] {
            let mut reader = BufReader::new(
                File::open(format!("fixtures/pi/{fixture}.jsonl")).expect("fixture"),
            );
            let session = pi::parse(&mut reader).expect("normalized fixture");
            let validated = validate_normalized_session(&session).expect("valid fixture");
            let prepared = preparation::prepare(
                &session,
                &validated,
                AnalysisConfig {
                    tokenization: policy,
                    perf_diagnostics: false,
                },
                ProfileRegistry::default(),
            );
            let stats = prepared.registry.stats();
            let planned_pairs = prepared
                .item_estimates
                .iter()
                .map(BTreeMap::len)
                .sum::<usize>();
            assert_eq!(
                stats.payloads_fingerprinted,
                session.context_items.len() as u64
            );
            assert_eq!(stats.estimate_lookups, planned_pairs as u64);
            assert!(stats.tokenizer_invocations <= stats.unique_estimates);
            drop(prepared);
            let mut with_clocks = session.clone();
            for call in &mut with_clocks.model_calls {
                call.timestamps = CallTimestamps {
                    started_at_ms: Some(1_700_000_000_000),
                    recorded_at_ms: Some(1_700_000_002_000),
                };
            }
            let output = analyze(
                session,
                AnalysisConfig {
                    tokenization: policy,
                    perf_diagnostics: false,
                },
            )
            .expect("analysis");
            let timed = analyze(
                with_clocks,
                AnalysisConfig {
                    tokenization: policy,
                    perf_diagnostics: false,
                },
            )
            .expect("timed analysis");
            let strip = |analysis: &Analysis| {
                let mut value = serde_json::to_value(analysis).expect("JSON");
                for call in value["modelCalls"].as_array_mut().expect("calls") {
                    let call = call.as_object_mut().expect("call");
                    call.remove("timing");
                    // Call timestamps also select the price.
                    call.remove("costAssessment");
                }
                if let Some(turns) = value["turns"].as_array_mut() {
                    for turn in turns {
                        turn["summary"]
                            .as_object_mut()
                            .expect("summary")
                            .remove("costSummary");
                    }
                }
                // The same dated call prices determine the user-turn cost distribution.
                value["userTurnStats"]
                    .as_object_mut()
                    .expect("statistics")
                    .remove("costUsd");
                value["session"]
                    .as_object_mut()
                    .expect("session")
                    .remove("costSummary");
                value
            };
            assert_eq!(
                strip(&output),
                strip(&timed),
                "timing changed non-timing fields: {fixture}"
            );
            let mut value = serde_json::to_value(&output).expect("JSON");
            value["session"]["costSummary"]
                .as_object_mut()
                .unwrap()
                .remove("priceData");
            for turn in value["turns"].as_array_mut().expect("turns") {
                turn["summary"]["costSummary"]
                    .as_object_mut()
                    .unwrap()
                    .remove("priceData");
            }
            let json = value.to_string();
            digest.update(&(json.len() as u64).to_le_bytes());
            digest.update(json.as_bytes());
        }
    }
    digest.finalize().to_hex().to_string()
}
