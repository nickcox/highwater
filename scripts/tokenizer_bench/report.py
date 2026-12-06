"""Content-free local reports, computed only from frozen v1 result rows."""

import csv
import hashlib
import json
import os
import tempfile
from collections import Counter, defaultdict
from pathlib import Path

from . import BenchError
from .corpus import (LEGACY_EVIDENCE_POLICY, PREVIOUS_EVIDENCE_POLICY, SPLIT_POLICY, USAGE_EVIDENCE_POLICIES,
                     evidence_policy, private_file, read_manifest, result_roster, roster_entry, source_exclusion_summary)
from .metrics import (
    BASELINE, BOOTSTRAP_ROUNDS, BOOTSTRAP_SEED, MIN_CASES, MIN_GROUPS, SMALL_GROWTH_LIMIT,
    ResultError, compare, describe, sample_size, validate_rows,
)


def _unique_object(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError("duplicate JSON key")
        result[key] = value
    return result


def _invalid_constant(_value):
    raise ValueError("invalid JSON constant")


def _read_rows(path):
    try:
        with path.open("rb") as stream:
            for number, line in enumerate(stream, 1):
                try:
                    yield json.loads(line.decode("utf-8"), object_pairs_hook=_unique_object,
                                     parse_constant=_invalid_constant)
                except (ValueError, RecursionError):
                    raise ResultError(f"result line {number}: invalid UTF-8 JSON") from None
    except OSError:
        raise ResultError("could not read results.jsonl") from None


BASELINE_IDENTITY_FIELDS = ("family", "provenance", "baselineMethod", "baselineFallback")


def _verify_roster(rows, roster, run_policy):
    names, expected_count, expected_digest, policies, baseline_digest = roster
    counts = dict.fromkeys(names, 0)
    digests = {name: hashlib.sha256() for name in names}
    for row in rows:
        name = row.get("candidate") if isinstance(row, dict) else None
        if not isinstance(name, str) or name not in counts:
            raise ResultError("unexpected candidate in frozen result roster")
        try:
            if evidence_policy(row) != run_policy:
                raise ResultError("result evidence policy differs from the frozen manifest")
        except BenchError:
            raise ResultError("invalid result evidence policy") from None
        policy = policies[name]
        diagnostic_only = row.get("diagnosticOnly", False)
        if (type(diagnostic_only) is not bool or diagnostic_only != policy["diagnosticOnly"]
                or row.get("mappingConfidence") != policy["mappingConfidence"]):
            raise ResultError("result candidate policy differs from the frozen manifest")
        try:
            if name == BASELINE:
                identity = {field: row[field] for field in BASELINE_IDENTITY_FIELDS}
                digests[name].update(roster_entry(row, baseline=identity))
            else:
                for field, key in (("family", "families"), ("provenance", "provenance")):
                    value = row[field]
                    allowed = policy[key]
                    if value is None and row.get("status") != "ok":
                        continue
                    if not isinstance(value, str) or value not in allowed:
                        raise ResultError(f"result {field} differs from the frozen manifest")
                digests[name].update(roster_entry(row))
        except ResultError:
            raise
        except (KeyError, ValueError, RecursionError):
            raise ResultError("invalid frozen result case metadata") from None
        counts[name] += 1
        if counts[name] > expected_count:
            raise ResultError("result row count differs from the frozen manifest")
        yield row
    if any(counts[name] != expected_count for name in names):
        raise ResultError("incomplete case × candidate matrix in results")
    if digests[BASELINE].hexdigest() != baseline_digest:
        raise ResultError("baseline case metadata, family, provenance or order differs from the frozen manifest")
    if any(digests[name].hexdigest() != expected_digest for name in names if name != BASELINE):
        raise ResultError("result case metadata or order differs from the frozen manifest")


def _source_summary(summary):
    """Copy only validated count maps, never source locators or snapshot metadata."""
    try:
        return source_exclusion_summary(summary)
    except BenchError:
        raise ResultError("invalid frozen source exclusion summary") from None


def _stratum(case):
    caveats = ("+".join(case.exclusions) if case.evidence_policy in USAGE_EVIDENCE_POLICIES
               and case.evidence == "diagnostic" else "")
    return (case.split, case.trial, *case.target, case.harness, case.reference_kind, case.evidence,
            case.scoring_evidence, caveats)


DIMENSIONS = ("split", "trial", "provider", "model", "api", "harness", "referenceKind", "evidence",
              "scoringEvidence", "comparisonCaveats")


def _coverage(predictions):
    counts = Counter(p.status if p else "missing" for p in predictions)
    return {status: counts[status] for status in ("ok", "unsupported", "error", "missing")}


def _counting_methods(name, predictions):
    successful = [p for p in predictions if p and p.status == "ok"]
    result = {"resolvedFamilies": dict(sorted(Counter(p.family or "unreported" for p in successful).items()))}
    if name == BASELINE:
        fallback = {True: "characterFallback", False: "notCharacterFallback", None: "unreported"}
        result["baselineMethods"] = dict(sorted(Counter(p.baseline_method or "unreported" for p in successful).items()))
        result["baselineFallback"] = dict(sorted(Counter(fallback[p.baseline_fallback] for p in successful).items()))
    return result


def _eligible_candidate(row):
    return row and row.status == "ok" and not row.diagnostic_only


def _parity_summary(strata, cases, results, candidates):
    parity = defaultdict(Counter)
    for ids in strata.values():
        for case_id in ids:
            case = cases[case_id]
            if case.trial != "textParity" or case.blockers("evaluation"):
                continue
            for candidate in candidates:
                count = parity[(case.target, candidate)]
                count["eligibleCases"] += 1
                prediction = results[case_id].get(candidate)
                if _eligible_candidate(prediction):
                    count["exactCases" if prediction.tokens == case.reference else "mismatchCases"] += 1
                else:
                    count["unscoredCases"] += 1
    return parity


def _promotion(paired, baseline_eligible, parity):
    call = paired["weightings"]["call"]
    interval = call["maeDeltaCI95Tokens"]
    reduction = call["relativeMaeReduction"]
    covered = paired["sample"]["cases"]
    checks = {
        "pairedSampleAdequate": not _sparse(paired["sample"]),
        "pairedResamplingGroupsRecorded": bool(covered and not paired["sample"]["casesUsingGroupIdFallback"]),
        "baselineEligibleCoverageAtLeast95Percent": bool(baseline_eligible and 100 * covered >= 95 * baseline_eligible),
        "callMaeCIEntirelyBelowZero": bool(interval and interval["high"] < 0),
        "callMaeReductionAtLeast10Percent": bool(reduction is not None and reduction >= 0.10),
        # v1 has no agreed tolerance for a material regression. Require no
        # call-weighted increase, rather than choose a tolerance after evaluation.
        "callP95NoIncrease": bool(covered and call["candidate"]["p95AbsoluteErrorTokens"]
                                  <= call["baseline"]["p95AbsoluteErrorTokens"]),
        "observedTargetParityExact": (parity["exactCases"] == parity["eligibleCases"]
                                     if parity["eligibleCases"] else None),
    }
    return {"checks": checks, "observedParity": {
        key: parity[key] for key in ("eligibleCases", "exactCases", "mismatchCases", "unscoredCases")
    }, "numericalScreenPassed": all(checks.values()), "promotionRecommended": False}


def _sparse(sample):
    return sample["groups"] < MIN_GROUPS or sample["cases"] < MIN_CASES


def _summarise_stratum(key, ids, cases, results, candidates, parity):
    dimensions = dict(zip(DIMENSIONS, key))
    eligible_ids = [i for i in ids if not cases[i].blockers("evaluation")]
    eligible = sample_size([cases[i] for i in eligible_ids])
    baseline_ids = [i for i in eligible_ids if _eligible_candidate(results[i].get(BASELINE))]
    candidate_entries, pairs = {}, {}
    for name in candidates:
        predictions = [results[i].get(name) for i in ids]
        supported_ids = [i for i in eligible_ids if _eligible_candidate(results[i].get(name))]
        diagnostic_ids = [i for i in eligible_ids if (p := results[i].get(name)) and p.diagnostic_only
                          and p.status == "ok"]

        def errors(on_ids, candidate):
            return [results[i][candidate].tokens - cases[i].reference for i in on_ids]

        candidate_entries[name] = {
            "coverage": _coverage(predictions),
            "eligibleCoverage": _coverage([results[i].get(name) for i in eligible_ids]),
            "diagnosticOnlyRows": sum(bool(p and p.diagnostic_only) for p in predictions),
            **_counting_methods(name, predictions),
            "mappingConfidence": dict(sorted(Counter(p.mapping_confidence or "unreported"
                                                       for p in predictions if p).items())),
            "metrics": describe([cases[i] for i in supported_ids], errors(supported_ids, name))
            if supported_ids else None,
            "diagnosticOnlyMetrics": describe([cases[i] for i in diagnostic_ids], errors(diagnostic_ids, name))
            if diagnostic_ids else None,
        }
        only_diagnostic = any(p and p.diagnostic_only for p in predictions) and not any(
            p and not p.diagnostic_only for p in predictions
        )
        if name == BASELINE or not eligible_ids or only_diagnostic:
            continue
        supported = set(supported_ids)
        common = [i for i in baseline_ids if i in supported]
        paired = compare([cases[i] for i in common], errors(common, BASELINE), errors(common, name))
        promotion = None
        if dimensions["scoringEvidence"] == "strict" and dimensions["trial"] in {"inputGrowth", "output"}:
            target = (dimensions["provider"], dimensions["model"], dimensions["api"])
            promotion = _promotion(paired, len(baseline_ids), parity[(target, name)])
            if dimensions["trial"] == "output":
                promotion["requiresIndependentOutputEvidence"] = True
        pairs[name] = {
            "baselineEligibleCases": len(baseline_ids),
            "baselineEligibleCoverage": len(common) / len(baseline_ids) if baseline_ids else None,
            "sparseEvidence": _sparse(paired["sample"]),
            "comparison": paired,
            "promotion": promotion,
        }
    observed_growth = Counter()
    if dimensions["trial"] == "inputGrowth":
        for case_id in ids:
            reference = cases[case_id].reference
            band = ("missing" if reference is None else "negative" if reference < 0 else "zero" if reference == 0
                    else "smallPositive" if reference < SMALL_GROWTH_LIMIT else "otherPositive")
            observed_growth[band] += 1
    audited = {}
    if cases[ids[0]].evidence_policy in USAGE_EVIDENCE_POLICIES:
        use = [cases[i].usage for i in ids if cases[i].usage is not None]
        audited = {
            "referenceAvailable": sample_size([cases[i] for i in ids if cases[i].reference is not None]),
            "compositionEligible": sample_size([cases[i] for i in ids if not cases[i].blockers(cases[i].split)]),
            "usageEvidence": {field: dict(sorted(Counter(row[field] or "notApplicable" for row in use).items()))
                              for field in ("current", "preceding", "callOutcome", "outputAccounting", "reasoning")},
            "usageByCallOutcome": dict(sorted(Counter(f"{row['current']}+{row['callOutcome']}" for row in use).items())),
            "explanationCombinations": dict(sorted(Counter("+".join(cases[i].exclusions) or "none" for i in ids).items())),
        }
    return {
        **dimensions,
        **audited,
        "referenceQualification": cases[ids[0]].reference_qualification,
        "allCases": sample_size([cases[i] for i in ids]),
        "scoringEligible": eligible,
        "sparseEvidence": bool(eligible_ids and _sparse(eligible)),
        "exclusions": dict(sorted(Counter(reason for i in ids for reason in cases[i].exclusions).items())),
        "scoringBlockers": dict(sorted(Counter(reason for i in ids for reason in cases[i].blockers("evaluation")).items())),
        "observedGrowth": dict(sorted(observed_growth.items())),
        "candidates": candidate_entries,
        "pairsVersusBaseline": pairs,
    }


METHOD = {
    "scoringSplit": "evaluation",
    "bootstrapRounds": BOOTSTRAP_ROUNDS,
    "bootstrapSeed": BOOTSTRAP_SEED,
    "minimumGroups": MIN_GROUPS,
    "minimumCases": MIN_CASES,
    "smallGrowthExclusiveUpperBound": SMALL_GROWTH_LIMIT,
    "baseline": BASELINE,
    "primaryComparisonsVerifiedFrozen": False,
    "calibration": "deferred",
    "notes": [
        "Only held-out cases with applicable reference evidence are scored. Coverage includes observed development cases.",
        "Only recognised caveats permit scoring an excluded case, and only as diagnostic evidence. Other exclusions are coverage-only.",
        "Diagnostics and implementation parity are not provider accuracy. Strict evidence is the exporter's assessment, not proof of exact API framing or complete history.",
        "Strict output uses route-inferred recorded usage, not independently verified exact token counts. The narrow Pi text-only output subset relies on the recorded route, stop reason, output bucket and explicit zero reasoning. It does not independently establish endpoint identity, request settings, provider-side aggregation or omitted output.",
        "An OK row means an estimate was produced; it does not imply native model support. Highwater character fallback counts are reported separately from resolved tokenizer methods.",
        "Zero and negative growth are diagnostic. Relative metrics use positive references, excluding input growth of 1–9 tokens. Rates are fractions, not percentage points.",
        "Call weighting gives each case one vote. Session weighting gives each session one vote within the scored sample. Token weighting uses positive reference tokens; nonpositive references have zero weight.",
        "Differences are candidate minus baseline on the same cases. Intervals use 95% paired percentile bootstrap over the frozen resampling groups and are unadjusted for multiple comparisons.",
        "Managed request splits use session, known fork and copied-history links, not shared short, empty or boilerplate parts. Parity text is deduplicated within target and text kind. Cross-split exact-text controls for fitting would be needed before adding calibration.",
        "Older v1 results without resamplingGroupId use groupId. Intervals using that fallback may understate dependence and cannot pass the numerical screen.",
        "Diagnostic-only rows are not eligible for pairing or promotion.",
        "The numerical screen uses call-weighted MAE and requires no increase in call-weighted p95. It is not a promotion recommendation.",
        "Review preselection of primary comparisons, independent parity provenance, explained coverage gaps, mapping and fallback rules, framing, licences, privacy, performance and memory before promotion. Performance evaluation and calibration are deferred.",
    ],
}


def build_report(rows, *, roster=None, source_exclusions=None, run_policy=LEGACY_EVIDENCE_POLICY):
    sources = _source_summary(source_exclusions) if roster is not None else None
    cases, results, candidates = validate_rows(rows if roster is None else _verify_roster(rows, roster, run_policy))
    policy = next(iter(cases.values())).evidence_policy if cases else run_policy
    note = ("Coverage uses only observed rows; absent cases or candidates cannot be detected without a frozen roster. "
            "Counting identities have not been checked against frozen metadata.")
    if roster is not None:
        candidates = roster[0]
        note = ("The case × candidate matrix, case metadata and per-case baseline identities match the frozen manifest. "
                "Result families and provenance for worker candidates were checked against frozen allowlists. "
                "Counts are not recomputed.")
    strata = defaultdict(list)
    for case_id in sorted(cases):
        strata[_stratum(cases[case_id])].append(case_id)
    parity = _parity_summary(strata, cases, results, candidates)
    summaries = [_summarise_stratum(key, strata[key], cases, results, candidates, parity)
                 for key in sorted(strata, key=lambda key: tuple(value or "" for value in key))]
    pairs = [entry for summary in summaries for entry in summary["pairsVersusBaseline"].values()]
    notes = [*METHOD["notes"], note]
    if policy == PREVIOUS_EVIDENCE_POLICY:
        notes.append("Legacy evidence v2 predates the blocked-output metadata correction. Unscorable output "
                     "rows may retain a reasoning-adjusted bucket instead of the raw recorded bucket. "
                     "Its growth scores also predate the attachment and mixed-omission checks.")
    return {
        "schemaVersion": 1,
        "method": {**METHOD, "frozenRosterVerified": roster is not None,
                   "frozenProvenanceVerified": roster is not None,
                   "splitPolicy": SPLIT_POLICY if roster is not None else None, "evidencePolicy": policy,
                   "notes": notes},
        "sourceExclusions": sources,
        "candidates": candidates,
        "allCases": sample_size(list(cases.values())),
        "eligibleComparisons": len(pairs),
        "comparisonsWithCommonCases": sum(p["comparison"]["sample"]["cases"] > 0 for p in pairs),
        "strata": summaries,
    }


def _leaves(data, prefix=""):
    for key, value in data.items():
        name = f"{prefix}.{key}" if prefix else key
        if isinstance(value, dict):
            yield from _leaves(value, name)
        else:
            yield name, value


def _write_csv(stream, report):
    writer = csv.writer(stream)
    writer.writerow((*DIMENSIONS, "candidate", "section", "metric", "value"))
    writer.writerow((*([""] * len(DIMENSIONS)), "", "method", "evidencePolicy", report["method"]["evidencePolicy"]))
    if report["sourceExclusions"] is not None:
        for metric, count in _leaves(report["sourceExclusions"]):
            writer.writerow((*([""] * len(DIMENSIONS)), "", "sourceExclusions", metric, count))
    for summary in report["strata"]:
        dimensions = tuple(summary[key] for key in DIMENSIONS)
        for section, data in summary.items():
            if section in DIMENSIONS:
                continue
            if section in {"candidates", "pairsVersusBaseline"}:
                for candidate, entry in data.items():
                    for metric, value in _leaves(entry):
                        writer.writerow((*dimensions, candidate, section, metric, value))
            elif isinstance(data, dict):
                for metric, value in _leaves(data):
                    writer.writerow((*dimensions, "", section, metric, value))
            else:
                writer.writerow((*dimensions, "", section, section, data))


def _number(value):
    return "n/a" if value is None else f"{value:.4g}"


def _write_markdown(stream, report):
    def line(value=""):
        print(value, file=stream)

    line("# Tokenizer benchmark")
    line()
    line(f"Observed cases: **{report['allCases']['cases']}**. Pair comparisons with common cases: "
         f"**{report['comparisonsWithCommonCases']} of {report['eligibleComparisons']}**.")
    fallback = report["allCases"]["casesUsingGroupIdFallback"]
    if fallback:
        line(f"Cases using original group IDs for resampling: **{fallback}**.")
    line()
    for note in report["method"]["notes"]:
        line(f"- {note}")
    line(f"- Evidence policy: `{report['method']['evidencePolicy']}`.")
    if report["method"]["evidencePolicy"] in USAGE_EVIDENCE_POLICIES:
        line("- Recorded usage remains visible for unscorable composition. A non-reasoning output bucket is not proof that all remaining usage is visible text.")
        line("- Growth with retained omissions assumes cancellation, which is not verified. Whole-context estimates omit the identified content and use no usage-derived counts. Request residuals include uncertainty about reconstruction and rendering, not just token counting.")
    line(f"- Sparse evidence: fewer than {MIN_GROUPS} history groups or {MIN_CASES} cases.")
    if not any(s["scoringEligible"]["cases"] for s in report["strata"]):
        line("- No eligible held-out reference cases were present.")
    line()
    line("## Export source and exclusion counts")
    line()
    if report["sourceExclusions"] is None:
        line("No frozen source exclusion summary was supplied.")
    else:
        for key, title in (("countsBySourceExclusion", "Source exclusion reasons"),
                           ("countsByCaseExclusion", "Case exclusion reasons")):
            counts = report["sourceExclusions"][key]
            details = ", ".join(f"`{code}`: {count}" for code, count in counts.items()) or "none recorded"
            line(f"- {title}: {details}.")
        for source, counts in report["sourceExclusions"]["countsBySource"].items():
            details = ", ".join(f"`{code}`: {count}" for code, count in counts.items()) or "none recorded"
            line(f"- `{source}` source counts: {details}.")
    for summary in report["strata"]:
        line()
        route = " / ".join(f"`{summary[field] or 'unreported'}`" for field in ("provider", "model", "api", "harness"))
        line(f"## {summary['split']} · {summary['trial']} · {summary['scoringEvidence']} · {route}")
        line()
        line(f"Recorded evidence: `{summary['evidence']}`; reference kind: `{summary['referenceKind']}`; "
             f"qualification: `{summary['referenceQualification']}`. "
             f"Observed {summary['allCases']['cases']} cases; eligible {summary['scoringEligible']['cases']} in "
             f"{summary['scoringEligible']['groups']} groups.")
        if "referenceAvailable" in summary:
            line(f"- Numeric reference available: {summary['referenceAvailable']['cases']}; "
                 f"composition eligible before split: {summary['compositionEligible']['cases']}.")
        for key, title in (("exclusions", "Recorded explanations"), ("scoringBlockers", "Scoring blockers"),
                           ("observedGrowth", "Observed growth")):
            if summary[key]:
                entries = ", ".join(f"`{label}`: {count}" for label, count in summary[key].items())
                line(f"- {title}: {entries}.")
        if summary["sparseEvidence"]:
            line("- Sparse stratum; treat results as exploratory.")
        if summary["referenceQualification"] == "routeInferredRecordedOutput":
            line("- These comparisons use recorded output bucket values under route assumptions, not independently verified exact counts.")
        line()
        line("| Candidate | OK | Unsupported | Error | Missing | Diagnostic-only rows | Scored cases | Exact match | Resolved families (OK rows) |")
        line("| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |")
        for name, entry in summary["candidates"].items():
            coverage = entry["coverage"]
            metrics = entry["metrics"]
            sample = metrics["sample"]["cases"] if metrics else 0
            rate = metrics["weightings"]["call"]["exactMatchRate"] if metrics else None
            exact = f"{rate:.1%}" if rate is not None else "n/a"
            families = ", ".join(f"`{label}`: {count}" for label, count in entry["resolvedFamilies"].items()) or "n/a"
            line(f"| `{name}` | {coverage['ok']} | {coverage['unsupported']} | {coverage['error']} | "
                 f"{coverage['missing']} | {entry['diagnosticOnlyRows']} | {sample} | {exact} | {families} |")
        baseline = summary["candidates"][BASELINE]
        if baseline["coverage"]["ok"]:
            line()
            for key, title in (("baselineMethods", "Highwater counting methods"),
                               ("baselineFallback", "Highwater character fallback breakdown")):
                counts = ", ".join(f"`{label}`: {count}" for label, count in baseline[key].items())
                line(f"- {title} (successful estimates only): {counts}.")
        if not summary["pairsVersusBaseline"]:
            continue
        line()
        line("Common-subset comparison with Highwater (call-weighted; token units):")
        line()
        line("| Candidate | Cases | Groups | Coverage | Baseline MAE | Candidate MAE | MAE difference | 95% CI | Screen |")
        line("| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- | --- |")
        for name, entry in summary["pairsVersusBaseline"].items():
            pair = entry["comparison"]
            call = pair["weightings"]["call"]
            ci = call["maeDeltaCI95Tokens"]
            interval = f"{_number(ci['low'])} to {_number(ci['high'])}" if ci else "n/a"
            coverage = entry["baselineEligibleCoverage"]
            coverage_text = f"{coverage:.1%}" if coverage is not None else "n/a"
            promotion = entry["promotion"]
            screen = ("sparse" if entry["sparseEvidence"] else "not applicable" if promotion is None
                      else "passed numerical checks" if promotion["numericalScreenPassed"] else "not passed")
            line(f"| `{name}` | {pair['sample']['cases']} | {pair['sample']['groups']} | {coverage_text} | "
                 f"{_number(call['baseline']['maeTokens'])} | {_number(call['candidate']['maeTokens'])} | "
                 f"{_number(call['maeDeltaTokens'])} | {interval} | {screen} |")


def _publish(path, write):
    temporary = None
    try:
        with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", newline="", dir=path.parent,
                                         prefix=".report-", delete=False) as stream:
            temporary = Path(stream.name)
            write(stream)
        os.replace(temporary, path)
        temporary = None
    except OSError:
        raise ResultError("could not write aggregate report") from None
    finally:
        if temporary is not None:
            try:
                temporary.unlink(missing_ok=True)
            except OSError:
                raise ResultError("could not remove temporary aggregate report") from None


def generate_report(run_dir, *, verify_frozen=False):
    """Write three aggregate formats. Managed CLI runs require the frozen roster."""
    run_dir = Path(run_dir)
    path = run_dir / "results.jsonl"
    roster = source_exclusions = None
    run_policy = LEGACY_EVIDENCE_POLICY
    markers = [run_dir / name for name in ("manifest.json", "manifest.sha256")]
    if verify_frozen or any(marker.exists() or marker.is_symlink() for marker in markers):
        manifest = read_manifest(run_dir, "tokenizerRun")
        roster = result_roster(manifest)
        run_policy = evidence_policy(manifest)
        source_exclusions = manifest.get("sourceExclusions")
        private_file(path)
    report = build_report(_read_rows(path), roster=roster, source_exclusions=source_exclusions, run_policy=run_policy)

    def write_json(stream):
        json.dump(report, stream, indent=2, allow_nan=False)
        stream.write("\n")

    _publish(run_dir / "report.json", write_json)
    _publish(run_dir / "report.csv", lambda stream: _write_csv(stream, report))
    _publish(run_dir / "report.md", lambda stream: _write_markdown(stream, report))
    return report
