use cortexkit_tokens::{Family, count, family_for_model};
use std::{collections::HashSet, time::Instant};
use tokenizer_bench_protocol::{LOAD_PROBE, Outcome, Target, elapsed_ns, run};

const PROVENANCE: &str = "cortexkit-tokens@0.2.0/embedded-tables/content-v1";

fn claude_auto(target: &Target) -> Option<Family> {
    if !target.is_anthropic() {
        return None;
    }
    let model = target.model.as_deref()?;
    let stem = model
        .rsplit_once('-')
        .filter(|(_, date)| date.len() == 8 && date.bytes().all(|b| b.is_ascii_digit()))
        .map_or(model, |(stem, _)| stem);
    // Upstream's name predicates also match unknown future revisions and unrelated aliases.
    match stem {
        "claude-3-haiku" | "claude-3-opus" | "claude-3-sonnet" | "claude-3-5-sonnet"
        | "claude-3-5-haiku" | "claude-3-7-sonnet" | "claude-opus-4" | "claude-opus-4-1"
        | "claude-opus-4-5" | "claude-opus-4-6" | "claude-sonnet-4" | "claude-sonnet-4-5"
        | "claude-sonnet-4-6" | "claude-haiku-4-5" | "claude-opus-4-7" | "claude-opus-4-8"
        | "claude-opus-5" | "claude-opus-5-5" | "claude-sonnet-5" | "claude-sonnet-5-5"
        | "claude-fable-5" | "claude-fable-5-1" => {
            let choice = family_for_model(stem);
            (choice.exact && choice.family != Family::O200k).then_some(choice.family)
        }
        _ => None,
    }
}

fn gemini_assumption(target: &Target) -> Option<Family> {
    match (
        target.provider.as_deref(),
        target.model.as_deref(),
        target.api.as_deref(),
    ) {
        (
            Some("google"),
            Some(
                "gemini-3-pro"
                | "gemini-3-pro-preview"
                | "gemini-3-flash"
                | "gemini-3-flash-preview"
                | "gemini-3.1-pro"
                | "gemini-3.1-pro-preview"
                | "gemini-3.1-flash-lite"
                | "gemini-3.1-flash-lite-preview",
            ),
            Some("google-generative-ai"),
        ) => Some(Family::Gemini),
        _ => None,
    }
}

fn main() {
    let mut ready = HashSet::new();
    run(move |req| {
        let family = match req.candidate.as_str() {
            "cortexkit-claude-auto" => claude_auto(&req.target),
            "cortexkit-gemini3-gemma4-assumed" => gemini_assumption(&req.target),
            id => {
                let Some(family) = id
                    .strip_prefix("cortexkit-")
                    .and_then(|s| s.strip_suffix("-forced"))
                    .and_then(Family::from_name)
                else {
                    return Outcome::unsupported("unknown_candidate");
                };
                Some(family)
            }
        };
        let Some(family) = family else {
            return Outcome::unsupported("unsupported_target");
        };
        if !family.is_built() {
            return Outcome::unsupported("encoding_unavailable");
        }
        let load_ns = ready.insert(family).then(|| {
            let start = Instant::now();
            std::hint::black_box(count(family, LOAD_PROBE));
            elapsed_ns(start)
        });
        let start = Instant::now();
        let Some(tokens) = count(family, &req.text) else {
            return Outcome::error("encoding_unavailable");
        };
        Outcome::ok(
            tokens,
            family.token_family(),
            PROVENANCE,
            elapsed_ns(start),
            load_ns,
        )
    });
}
