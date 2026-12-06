//! Opt-in export of Highwater's current text counts for the tokenizer benchmark's
//! provider-count trial. Ordinary test runs skip it; run it with `--ignored` and the
//! environment variables below.

use std::fs::File;
use std::io::{BufRead, BufReader, BufWriter, Write};

use serde_json::{json, Value};
use tiktoken::get_encoding;

use super::{claude, heuristic, profile, TokenizationPolicy, TokenizerFamily};
use crate::domain::ModelTarget;

/// Reads `{"digest", "text"}` rows from `HIGHWATER_TRIAL_G_INPUT` and writes one row per
/// sample with every family's count to `HIGHWATER_TRIAL_G_OUTPUT`. For each
/// `provider:model:api` in `HIGHWATER_TRIAL_G_TARGETS`, the first output row records the
/// family Highwater selects in automatic mode.
#[test]
#[ignore = "opt-in benchmark export; needs private input"]
fn export_trial_g_highwater_counts() {
    let input = std::env::var("HIGHWATER_TRIAL_G_INPUT").unwrap();
    let output = std::env::var("HIGHWATER_TRIAL_G_OUTPUT").unwrap();
    let targets = std::env::var("HIGHWATER_TRIAL_G_TARGETS").unwrap_or_default();
    let mut out = BufWriter::new(File::create_new(output).unwrap());

    let mapping: serde_json::Map<String, Value> = targets
        .split(',')
        .filter(|item| !item.is_empty())
        .map(|item| {
            let mut fields = item.splitn(3, ':');
            let target = ModelTarget {
                provider: fields.next().map(str::to_owned),
                model: fields.next().map(str::to_owned),
                api: fields.next().map(str::to_owned),
            };
            let resolved = profile::resolve_profile(&target, TokenizationPolicy::Auto);
            (item.to_owned(), json!(resolved.family.as_str()))
        })
        .collect();
    writeln!(out, "{}", json!({ "mapping": mapping })).unwrap();

    let o200k = get_encoding("o200k_base").unwrap();
    let cl100k = get_encoding("cl100k_base").unwrap();
    for line in BufReader::new(File::open(input).unwrap()).lines() {
        let row: Value = serde_json::from_str(&line.unwrap()).unwrap();
        let text = row["text"].as_str().unwrap();
        let claude =
            |family: TokenizerFamily| claude::count(text, family.claude_generation().unwrap());
        let counts = json!({
            TokenizerFamily::O200k.as_str(): o200k.count(text),
            TokenizerFamily::Cl100k.as_str(): cl100k.count(text),
            TokenizerFamily::ClaudeV3.as_str(): claude(TokenizerFamily::ClaudeV3),
            TokenizerFamily::ClaudeV4_7.as_str(): claude(TokenizerFamily::ClaudeV4_7),
            TokenizerFamily::ClaudeV4_8.as_str(): claude(TokenizerFamily::ClaudeV4_8),
            TokenizerFamily::ClaudeV5.as_str(): claude(TokenizerFamily::ClaudeV5),
            TokenizerFamily::Gemini.as_str():
                cortexkit_tokens::count(cortexkit_tokens::Family::Gemini, text),
            TokenizerFamily::CharacterHeuristic.as_str(): heuristic::count(text),
        });
        writeln!(
            out,
            "{}",
            json!({ "digest": row["digest"], "counts": counts })
        )
        .unwrap();
    }
}
