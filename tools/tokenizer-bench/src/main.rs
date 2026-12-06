use std::{collections::HashSet, time::Instant};
use tokenizer_bench_protocol::{LOAD_PROBE, Outcome, Request, Target, elapsed_ns, run};
use tokwc::claude::{ClaudeTokenizer, ClaudeVersion};

const TIKTOKEN: &str = "tiktoken@5.7.4/tiktoken-vocab-openai@1.0.0/ordinary-v1";
const TOKWC: &str = "tokwc@0.1.0/embedded-claude/frame-subtracted-v1";
const TOKENX: &str = "tokenx-rs@0.1.0/default-v1";

fn is_openai(target: &Target) -> bool {
    matches!(
        (target.provider.as_deref(), target.api.as_deref()),
        (
            Some("openai"),
            Some("openai-responses" | "openai-completions")
        ) | (
            Some("openai-codex"),
            Some("openai-codex-responses" | "openai-responses")
        )
    )
}

fn model_stem(model: &str) -> &str {
    for (len, delimiter_positions) in [(10, &[4, 7][..]), (8, &[][..])] {
        if let Some((stem, suffix)) = model
            .len()
            .checked_sub(len + 1)
            .and_then(|i| model.split_at_checked(i))
            .and_then(|(s, date)| date.strip_prefix('-').map(|date| (s, date)))
            && suffix.bytes().enumerate().all(|(i, b)| {
                if delimiter_positions.contains(&i) {
                    b == b'-'
                } else {
                    b.is_ascii_digit()
                }
            })
        {
            return stem;
        }
    }
    model
}

fn tiktoken_auto(target: &Target) -> Option<&'static str> {
    if !is_openai(target) {
        return None;
    }
    let model = model_stem(target.model.as_deref()?);
    match model {
        "gpt-4" | "gpt-3.5-turbo" | "gpt-4o" | "gpt-4o-mini" | "gpt-4.1" | "gpt-4.1-mini"
        | "gpt-4.1-nano" | "o1" | "o1-mini" | "o3" | "o3-mini" | "o4-mini" | "gpt-5"
        | "gpt-5-mini" | "gpt-5-nano" | "gpt-5.1" | "gpt-5.2" | "gpt-5.3-codex" | "gpt-5.4"
        | "gpt-5.4-mini" | "gpt-5.4-nano" | "gpt-5.5" | "gpt-5.6-sol" | "gpt-5.6-terra"
        | "gpt-5.6-luna" => tiktoken::model_to_encoding(model),
        _ => None,
    }
}

fn tiktoken_gpt6_assumption(target: &Target) -> Option<&'static str> {
    if !is_openai(target) {
        return None;
    }
    match model_stem(target.model.as_deref()?) {
        "gpt-6" | "gpt-6-astra" | "gpt-6-sol" | "gpt-6-luna" | "gpt-6.1-sol" | "gpt-6.2-astra" => {
            Some("o200k_base")
        }
        _ => None,
    }
}

fn claude_auto(target: &Target) -> Option<ClaudeVersion> {
    if !target.is_anthropic() {
        return None;
    }
    ClaudeVersion::for_model(target.model.as_deref()?).ok()
}

fn overhead(version: ClaudeVersion) -> usize {
    // tokwc 0.1.0, src/claude/model.rs, FamilyConfig::for_version.
    match version {
        ClaudeVersion::V4_7 => 11,
        ClaudeVersion::V4_8 | ClaudeVersion::V5 => 6,
        ClaudeVersion::FableV5_1 | ClaudeVersion::V5_5 => 8,
    }
}

fn count_tiktoken(
    req: &Request,
    family: Option<&'static str>,
    ready: &mut HashSet<&'static str>,
) -> Outcome {
    let Some(family) = family else {
        return Outcome::unsupported("unsupported_target");
    };
    let load = Instant::now();
    let Some(encoding) = tiktoken::get_encoding(family) else {
        return Outcome::error("encoding_unavailable");
    };
    let load_ns = ready.insert(family).then(|| {
        std::hint::black_box(encoding.count(LOAD_PROBE));
        elapsed_ns(load)
    });
    let start = Instant::now();
    Outcome::ok(
        encoding.count(&req.text) as u64,
        family,
        TIKTOKEN,
        elapsed_ns(start),
        load_ns,
    )
}

fn count_claude(
    req: &Request,
    version: Option<ClaudeVersion>,
    ready: &mut HashSet<&'static str>,
) -> Outcome {
    let Some(version) = version else {
        return Outcome::unsupported("unsupported_target");
    };
    let family = version.encoding_name();
    let encoding = ClaudeTokenizer::new(version);
    let load_ns = ready.insert(family).then(|| {
        let start = Instant::now();
        std::hint::black_box(encoding.token_count(LOAD_PROBE));
        elapsed_ns(start)
    });
    let start = Instant::now();
    let Some(n) = encoding
        .token_count(&req.text)
        .checked_sub(overhead(version))
    else {
        return Outcome::error("frame_underflow");
    };
    Outcome::ok(n as u64, family, TOKWC, elapsed_ns(start), load_ns)
}

fn main() {
    let mut ready = HashSet::new();
    run(move |req| match req.candidate.as_str() {
        "tiktoken-openai-auto" => count_tiktoken(req, tiktoken_auto(&req.target), &mut ready),
        "tiktoken-gpt6-o200k-assumed" => {
            count_tiktoken(req, tiktoken_gpt6_assumption(&req.target), &mut ready)
        }
        "tiktoken-o200k-base-forced" => count_tiktoken(req, Some("o200k_base"), &mut ready),
        "tiktoken-cl100k-base-forced" => count_tiktoken(req, Some("cl100k_base"), &mut ready),
        "tiktoken-p50k-base-forced" => count_tiktoken(req, Some("p50k_base"), &mut ready),
        "tiktoken-r50k-base-forced" => count_tiktoken(req, Some("r50k_base"), &mut ready),
        "tokwc-claude-auto" => count_claude(req, claude_auto(&req.target), &mut ready),
        "tokwc-claude-v47-forced" => count_claude(req, Some(ClaudeVersion::V4_7), &mut ready),
        "tokwc-claude-v48-forced" => count_claude(req, Some(ClaudeVersion::V4_8), &mut ready),
        "tokwc-claude-v5-forced" => count_claude(req, Some(ClaudeVersion::V5), &mut ready),
        "tokwc-claude-fable-v51-forced" => {
            count_claude(req, Some(ClaudeVersion::FableV5_1), &mut ready)
        }
        "tokwc-claude-v55-forced" => count_claude(req, Some(ClaudeVersion::V5_5), &mut ready),
        "tokenx-generic" => {
            let start = Instant::now();
            Outcome::ok(
                tokenx_rs::estimate_token_count(&req.text) as u64,
                "generic",
                TOKENX,
                elapsed_ns(start),
                None,
            )
        }
        _ => Outcome::unsupported("unknown_candidate"),
    });
}
