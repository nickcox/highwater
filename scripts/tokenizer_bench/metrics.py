"""Validation and paired statistics for v1 tokenizer benchmark results.

Only comparable reference counts are scored. Evidence is supplied by the
exporter; result rows cannot independently prove transcript or API completeness.
"""

import math
import random
from collections import Counter, defaultdict
from dataclasses import dataclass

from .corpus import (BASELINE, DIAGNOSTIC_CAVEATS, LEGACY_EVIDENCE_POLICY, OMISSION_CAVEATS,
                     USAGE_EVIDENCE_POLICIES, valid_label, valid_usage_evidence)

BOOTSTRAP_ROUNDS = 2_000
BOOTSTRAP_SEED = 0
MIN_GROUPS = 10
MIN_CASES = 200
SMALL_GROWTH_LIMIT = 10
TRIALS = {"inputGrowth", "output", "wholeContext", "textParity"}
WEIGHTS = ("call", "session", "token")


class ResultError(ValueError):
    """Invalid benchmark results, with a content-free message."""


def _label(value, field, *, nullable=False, model=False):
    if valid_label(value, nullable=nullable, namespaced=model):
        return value
    raise ResultError(f"invalid {field} label")


def _choice(value, choices, field):
    if not isinstance(value, str) or value not in choices:
        raise ResultError(f"invalid {field}")
    return value


def _count(value, field, *, signed=False):
    if value is not None and (
        type(value) is not int or not (-(2**63) if signed else 0) <= value < 2**63
    ):
        raise ResultError(f"invalid {field}")
    return value


@dataclass(frozen=True)
class Case:
    session: str
    group: str
    resampling_group: str
    has_resampling_group: bool
    split: str
    trial: str
    target: tuple
    harness: str
    reference: int | None
    reference_kind: str
    evidence: str
    exclusions: tuple
    evidence_policy: str
    usage: dict | None

    @property
    def scoring_evidence(self):
        if self.evidence == "strict" and self.trial == "inputGrowth" and self.reference is not None:
            if self.reference <= 0:
                return "diagnostic"
        return self.evidence

    @property
    def reference_qualification(self):
        if self.trial == "output" and self.evidence == "strict":
            return "routeInferredRecordedOutput"
        if self.trial == "textParity" and self.evidence == "parity":
            return "encodingParity"
        if self.evidence_policy in USAGE_EVIDENCE_POLICIES and self.reference is not None:
            if self.reference_kind == "reportedOutputMinusRecordedReasoning":
                return "recordedOutputMinusRecordedReasoning"
            if self.reference_kind == "reportedOutputExcludingReasoning":
                return "recordedOutputExcludingReasoning"
            return "recordedProviderUsage"
        if self.evidence in {"strict", "diagnostic"}:
            return "recordedProviderUsage"
        return "unverified"

    def blockers(self, split):
        if self.split != split:
            return ("notScoringSplit",)
        reasons = []
        caveats = DIAGNOSTIC_CAVEATS | OMISSION_CAVEATS if self.evidence_policy in USAGE_EVIDENCE_POLICIES else DIAGNOSTIC_CAVEATS
        if self.exclusions and (self.evidence != "diagnostic" or not caveats.issuperset(self.exclusions)):
            reasons.append("recordedExclusions")
        if self.reference is None:
            reasons.append("missingReference")
        if self.evidence == "unverified":
            reasons.append("unverifiedEvidence")
        if (self.trial == "textParity") != (self.evidence == "parity"):
            reasons.append("trialEvidenceMismatch")
        if self.scoring_evidence == "strict" and None in self.target:
            reasons.append("incompleteStrictTarget")
        return tuple(reasons)


@dataclass(frozen=True)
class Prediction:
    status: str
    tokens: int | None
    diagnostic_only: bool
    mapping_confidence: str | None
    family: str | None
    baseline_method: str | None
    baseline_fallback: bool | None


def _parse_row(row):
    if not isinstance(row, dict):
        raise ResultError("result must be an object")
    version = row["schemaVersion"]
    if type(version) is not int or version != 1:
        raise ResultError("unsupported result schema version")
    ids = tuple(row[key] for key in ("caseId", "sessionId", "groupId"))
    if any(not isinstance(value, str) or not value for value in ids):
        raise ResultError("invalid case, session or group identity")
    case_id, session, group = ids
    resampling_group = row.get("resamplingGroupId", group)
    if not isinstance(resampling_group, str) or not resampling_group:
        raise ResultError("invalid resampling group identity")
    trial = _choice(row["trial"], TRIALS, "trial")
    evidence = _choice(row["evidence"], {"strict", "diagnostic", "parity", "unverified"}, "evidence")
    split = _choice(row["split"], {"development", "evaluation"}, "split")
    target = row["target"]
    if not isinstance(target, dict):
        raise ResultError("invalid target")
    target = tuple(_label(target[key], key, nullable=True, model=key == "model")
                   for key in ("provider", "model", "api"))
    exclusions = row["exclusions"]
    if not isinstance(exclusions, list):
        raise ResultError("invalid exclusions")
    exclusions = tuple(sorted({_label(value, "exclusion") for value in exclusions}))
    if not valid_usage_evidence(row):
        raise ResultError("invalid evidence policy or usage classification")
    case = Case(session, group, resampling_group, "resamplingGroupId" in row, split, trial, target,
                _label(row["harness"], "harness"),
                _count(row["referenceTokens"], "referenceTokens", signed=trial == "inputGrowth"),
                _label(row["referenceKind"], "referenceKind"), evidence, exclusions,
                row.get("evidencePolicy", LEGACY_EVIDENCE_POLICY), row.get("usageEvidence"))
    candidate = _label(row["candidate"], "candidate")
    status = _choice(row["status"], {"ok", "unsupported", "error"}, "status")
    tokens = _count(row["predictedTokens"], "predictedTokens")
    code = row["errorCode"]
    if code is not None and (not isinstance(code, str) or not code):
        raise ResultError("invalid errorCode")
    if (status == "ok") != (tokens is not None) or (status == "ok" and code is not None):
        raise ResultError("inconsistent prediction status")
    diagnostic_only = row.get("diagnosticOnly", False)
    if type(diagnostic_only) is not bool:
        raise ResultError("invalid diagnosticOnly")
    mapping_confidence = row.get("mappingConfidence")
    if mapping_confidence is not None:
        mapping_confidence = _choice(mapping_confidence, {"verified", "assumed", "forced", "generic"},
                                     "mappingConfidence")
    family = _label(row.get("family"), "family", nullable=True, model=True)
    baseline_method = _label(row.get("baselineMethod"), "baseline method", nullable=True)
    baseline_fallback = row.get("baselineFallback")
    if baseline_fallback is not None and type(baseline_fallback) is not bool:
        raise ResultError("invalid baselineFallback")
    if candidate != BASELINE and (baseline_method is not None or baseline_fallback is not None):
        raise ResultError("baseline identity on non-baseline result")
    return case_id, case, candidate, Prediction(status, tokens, diagnostic_only, mapping_confidence,
                                                family, baseline_method, baseline_fallback)


def validate_rows(rows):
    """Index rows by opaque ID, rejecting inconsistent metadata and split leakage."""
    cases, sessions, original_groups, group_splits = {}, {}, {}, {}
    results = defaultdict(dict)
    candidates = {BASELINE}
    policy = None
    for number, row in enumerate(rows, 1):
        try:
            case_id, case, candidate, prediction = _parse_row(row)
            if policy is not None and policy != case.evidence_policy:
                raise ResultError("cannot combine results from different evidence policies")
            policy = case.evidence_policy
            if cases.setdefault(case_id, case) != case:
                raise ResultError("inconsistent metadata across candidate rows")
            group = case.resampling_group
            if sessions.setdefault(case.session, group) != group:
                raise ResultError("session appears in multiple resampling groups")
            if original_groups.setdefault(case.group, group) != group:
                raise ResultError("original group appears in multiple resampling groups")
            if group_splits.setdefault(group, case.split) != case.split:
                raise ResultError("resampling group crosses splits")
            if candidate in results[case_id]:
                raise ResultError("duplicate case and candidate row")
            results[case_id][candidate] = prediction
            candidates.add(candidate)
        except KeyError:
            raise ResultError(f"result line {number}: missing required field") from None
        except ResultError as exc:
            raise ResultError(f"result line {number}: {exc}") from None
    return cases, results, sorted(candidates)


def sample_size(cases):
    return {"cases": len(cases), "sessions": len({c.session for c in cases}),
            "groups": len({c.resampling_group for c in cases}), "originalGroups": len({c.group for c in cases}),
            "casesUsingGroupIdFallback": sum(not c.has_resampling_group for c in cases)}


def _size_band(case):
    reference = case.reference
    if reference < 0:
        return "negative"
    if reference == 0:
        return "zero"
    if reference < 10:
        return "1-9"
    if reference < 100:
        return "10-99"
    if reference < 1_000:
        return "100-999"
    return "1000+"


def _weighting(cases):
    sessions = Counter(case.session for case in cases)
    return {
        "call": [1] * len(cases),
        "session": [1 / sessions[case.session] for case in cases],
        "token": [max(0, case.reference) for case in cases],
    }


def _weighted_quantile(errors, total, percent):
    if not total:
        return None
    values = sorted((error, weight) for error, weight in errors if weight)
    integral = all(type(weight) is int for _, weight in values)
    threshold = percent * (sum(weight for _, weight in values) if integral else total)
    cumulative = 0
    for index, (error, weight) in enumerate(values):
        cumulative += weight
        mass = 100 * cumulative
        boundary = mass == threshold if integral else math.isclose(mass, threshold, rel_tol=1e-14, abs_tol=0)
        if percent == 50 and boundary and index + 1 < len(values):
            return (error + values[index + 1][0]) / 2
        if mass >= threshold or boundary:
            return error
    return values[-1][0]


def _stats(cases, errors, weights):
    total = math.fsum(weights)
    absolute = [abs(error) for error in errors]
    relative = [(error, case.reference, weight) for case, error, weight in zip(cases, errors, weights)
                if case.reference > 0 and (case.trial != "inputGrowth" or case.reference >= SMALL_GROWTH_LIMIT)]
    relative_total = math.fsum(weight for _, _, weight in relative)
    return {
        "biasTokens": math.fsum(e * w for e, w in zip(errors, weights)) / total if total else None,
        "maeTokens": math.fsum(e * w for e, w in zip(absolute, weights)) / total if total else None,
        "medianAbsoluteErrorTokens": _weighted_quantile(zip(absolute, weights), total, 50),
        "p95AbsoluteErrorTokens": _weighted_quantile(zip(absolute, weights), total, 95),
        "exactMatchRate": math.fsum(w for e, w in zip(errors, weights) if e == 0) / total if total else None,
        "relativeCases": len(relative),
        "meanSignedRelativeError": math.fsum(e / r * w for e, r, w in relative) / relative_total
        if relative_total else None,
        "meanAbsoluteRelativeError": math.fsum(abs(e) / r * w for e, r, w in relative) / relative_total
        if relative_total else None,
        **{f"within{p}PercentRate": math.fsum(w for e, r, w in relative if 100 * abs(e) <= p * r)
           / relative_total if relative_total else None for p in (1, 5, 10)},
    }


def _size_stats(cases, errors):
    buckets = defaultdict(list)
    for case, error in zip(cases, errors):
        buckets[_size_band(case)].append((case, error))
    result = {}
    for band, pairs in sorted(buckets.items()):
        bucket_cases, bucket_errors = zip(*pairs)
        result[band] = {"sample": sample_size(bucket_cases),
                        "call": _stats(bucket_cases, bucket_errors, [1] * len(pairs))}
    return result


def describe(cases, errors):
    """Describe one set of signed errors (prediction minus reference)."""
    return {
        "sample": sample_size(cases),
        "weightings": {name: _stats(cases, errors, weights) for name, weights in _weighting(cases).items()},
        "sizeBands": _size_stats(cases, errors),
    }


def _bootstrap(cases, deltas, weightings, rounds, seed):
    grouped = defaultdict(list)
    for index, case in enumerate(cases):
        grouped[case.resampling_group].append(index)
    if len(grouped) < 2:
        return {name: None for name in WEIGHTS}
    # All calls in a sampled group are repeated together. The group-level sums
    # let each resample reuse the exact session and token weight denominators.
    groups = [grouped[group] for group in sorted(grouped)]
    totals = [[(math.fsum(deltas[i] * w[i] for i in group), math.fsum(w[i] for i in group))
               for group in groups] for w in weightings.values()]
    rng = random.Random(seed)
    samples = [[] for _ in WEIGHTS]
    for _ in range(rounds):
        draws = [rng.randrange(len(groups)) for _ in groups]
        for sample, per_group in zip(samples, totals):
            numerator = denominator = 0
            for index in draws:
                num, denom = per_group[index]
                numerator += num
                denominator += denom
            if denominator:
                sample.append(numerator / denominator)
    intervals = {}
    for name, sample in zip(WEIGHTS, samples):
        sample.sort()
        # Do not issue an interval conditional on drawing positive-token groups.
        intervals[name] = ({"low": sample[math.ceil(0.025 * rounds) - 1],
                            "high": sample[math.ceil(0.975 * rounds) - 1]}
                           if len(sample) == rounds else None)
    return intervals


def compare(cases, baseline_errors, candidate_errors, *, rounds=BOOTSTRAP_ROUNDS, seed=BOOTSTRAP_SEED):
    """Compare the same ordered cases, resampling independent history groups."""
    weights = _weighting(cases)
    deltas = [abs(c) - abs(b) for b, c in zip(baseline_errors, candidate_errors)]
    intervals = _bootstrap(cases, deltas, weights, rounds, seed)
    comparisons = {}
    for name, weight in weights.items():
        baseline = _stats(cases, baseline_errors, weight)
        candidate = _stats(cases, candidate_errors, weight)
        total = math.fsum(weight)
        delta = math.fsum(d * w for d, w in zip(deltas, weight)) / total if total else None
        comparisons[name] = {
            "baseline": baseline,
            "candidate": candidate,
            "maeDeltaTokens": delta,
            "maeDeltaCI95Tokens": intervals[name],
            "relativeMaeReduction": -delta / baseline["maeTokens"] if baseline["maeTokens"] else None,
        }
    return {"sample": sample_size(cases), "weightings": comparisons,
            "baselineSizeBands": _size_stats(cases, baseline_errors),
            "candidateSizeBands": _size_stats(cases, candidate_errors)}
