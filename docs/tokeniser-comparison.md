# Comparing tokenisers with provider counts

Recorded session usage covered whole requests. Sessions omitted hidden system prompts, request formatting, reasoning and some attachments. Too few comparable requests from independent sessions remained to rank tokenisers. On 6 December 2026 we instead compared counts for exactly the same text.

## How to repeat the comparison

Test each model with synthetic text first. Repeat empty and one-character requests, then add known tokens to check the fixed overhead. We found:

- **OpenAI** `POST /v1/responses/input_tokens` rejected empty text but accepted all 14 GPT models initially tested. One character counted as 7 tokens on GPT-5.x and GPT-6.x and 8 on GPT-4o and GPT-4.1. Subtract 6 or 7 respectively. No usage charge appeared.
- **Anthropic** `POST /v1/messages/count_tokens` was free but required a positive credit balance. The overhead varied by model. See [Data semantics](data-semantics.md) for Claude message counts and the tokenisers Highwater now uses.
- **Google** Gemini `models.countTokens` was free. Empty text counted as one token. Gemini 3 Pro preview was retired. Gemini 2.5 models and Gemini 4 Argon rejected counting requests.

We selected text from 80 sessions covering different models. Deduplicate identical text, limit each session to 50 samples and vary size and content: user and assistant prose, tool results, code, JSON, shell output, non-Latin scripts and text with lots of whitespace.

Before sending anything, scan locally for credentials, private keys, long random strings, email and street addresses, phone numbers and payment card numbers. Discard flagged samples rather than editing them. This excluded 198 samples, leaving 2,202 from 63 sessions in 59 independent groups. Sessions connected by forks, subagent relationships or copied history counted as one group. Scans can miss names and confidential details. Have the maintainer review a summary and at least 50 randomly chosen samples, then record approval and the sample set digest. Repeat the review whenever the set changes.

Send only the text as one user message, without metadata, tools or a system prompt. Subtract the model's fixed overhead. Save the count locally with the sample digest, model, endpoint, overhead and date so another tokeniser can use the same references without resending text. Count the unformatted text locally. Group models only if every count agrees. Compare exact matches and mean absolute error (MAE) by size and content, check bias and the 95th percentile of absolute error, and resample whole sessions for confidence intervals.

Treat results for a model as exploratory below 1,000 approved samples or 20 sessions. To recommend a change, require at least 10% lower MAE than Highwater, a paired 95% confidence interval entirely in favour of lower MAE and no material increase in the 95th percentile of absolute error for any content kind. Check that the candidate performs no worse on held-out session requests and meets performance, dependency and licence requirements.

## Results on all 2,202 samples

The comparison used [tokwc](https://github.com/hourianto/tokwc) 0.1.0, [cortexkit-tokens](https://github.com/cortexkit/commons) 0.2.0 and Rust [tiktoken](https://docs.rs/crate/tiktoken/5.7.4) 5.7.4. Highwater used tiktoken 4.1.2. Each pair gives the exact match rate and MAE in tokens. The last column describes Highwater **before** the resulting changes.

| Models with identical counts | Best tokeniser | Highwater at the time |
| --- | --- | --- |
| 20 GPT models from GPT-4o and 4.1 to 6.2, including mini and Codex variants | All `o200k_base` implementations: 100%, 0 | Same |
| Haiku 4.5, Sonnet and Opus 4.6 | Highwater v3: 100%, 0 | Same |
| Opus 4.7 | Highwater, tokwc and CortexKit v4.7: 100%, 0 | Same |
| Opus 4.8, Sonnet 5, Fable 5 | Highwater and tokwc v4.8: 100%, 0 | Same |
| Opus 5 and 5.5, Sonnet and Haiku 5.5, Fable 5.1 and 5.2 | tokwc v5.5 and CortexKit v5: 100%, 0 | v4.8: 99.5%, 0.01 (11 errors of one token) |
| Gemini 3 Flash preview, 3.1 Pro preview, 3.1 and 3.5 Flash Lite, 3.5 to 3.8 Flash | CortexKit with Gemma 4: 97.3%, 1.44 | Characters ÷ 4: 2.0%, 211 |
| Gemini 4 Carbon, Hydrogen and Neon | CortexKit with Gemma 4: 27.8%, 18.4 | Characters ÷ 4: 2.0%, 208 |

Most Gemini 4 errors were in code, shell output and whitespace.

## Export Highwater's counts locally

Run these commands in PowerShell 7 from the repository root. Choose an output file that does not exist:

```powershell
New-Item -ItemType Directory -Force target | Out-Null
'{"digest":"sample","text":"Hello"}' | Set-Content -Encoding utf8NoBOM target/input.jsonl
$env:HIGHWATER_COUNT_INPUT = 'target/input.jsonl'
$env:HIGHWATER_COUNT_OUTPUT = 'target/counts.jsonl'
$env:HIGHWATER_COUNT_TARGETS = 'openai:gpt-4o:responses'
cargo test --locked export_highwater_counts -- --ignored
```

The first JSON line maps optional comma-separated `provider:model:api` targets to the families selected in automatic mode. Each subsequent line contains the input digest and every family's count. The export makes no provider calls.

Commit `282c50d` was the last with the full benchmark. It includes `tools/tokenizer-bench/` for running other tokenisers and a Rust session exporter under `src/analysis/`. Its Python scorer (`scripts/tokenizer_bench/metrics.py`) does not accept provider counts. You would need to rewrite the code that selected samples, scanned them for secrets and personal details, called the providers and scored their counts. It was never committed.
