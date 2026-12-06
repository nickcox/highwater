"""Synthetic tests for tokenizer benchmark statistics and aggregate report privacy."""

import csv
import hashlib
import json
import os
from pathlib import Path
import random
import sys
import tempfile
import unittest

SCRIPTS = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(SCRIPTS))
from tokenizer_bench.corpus import (  # noqa: E402
    EVIDENCE_POLICY, LEGACY_EVIDENCE_POLICY, PREVIOUS_EVIDENCE_POLICY, SPLIT_POLICY,
    baseline_identity, freeze_manifest, roster_entry,
)
from tokenizer_bench.metrics import BASELINE, ResultError  # noqa: E402
from tokenizer_bench.report import BASELINE_IDENTITY_FIELDS, build_report, generate_report  # noqa: E402

TARGET = {"provider": "sample", "model": "vendor/sample-model:4.2", "api": "sample-responses"}
CANDIDATE = "sample-candidate"


def row(case_id, predicted, *, candidate=BASELINE, reference=100, session=None, group=None, **fields):
    group = group or f"group-{case_id}"
    return {
        "schemaVersion": 1, "caseId": str(case_id), "sessionId": session or f"session-{case_id}",
        "groupId": group, "resamplingGroupId": group, "split": "evaluation", "trial": "inputGrowth",
        "target": dict(TARGET), "harness": "sample-harness", "referenceTokens": reference,
        "referenceKind": "promptGrowth", "evidence": "strict", "exclusions": [], "candidate": candidate,
        "status": "ok" if predicted is not None else "unsupported", "predictedTokens": predicted,
        "errorCode": None if predicted is not None else "unsupportedTarget", **fields,
    }


def comparison(summary):
    return summary["pairsVersusBaseline"][CANDIDATE]


class ReportStatisticsTest(unittest.TestCase):
    def test_exact_match_signed_bias_quantiles_and_percentage_boundaries(self):
        predictions = (100, 99, 95, 110)
        summary = build_report(row(i, p) for i, p in enumerate(predictions))["strata"][0]
        call = summary["candidates"][BASELINE]["metrics"]["weightings"]["call"]
        self.assertEqual(call["biasTokens"], 1)
        self.assertEqual(call["maeTokens"], 4)
        self.assertEqual(call["medianAbsoluteErrorTokens"], 3)
        self.assertEqual(call["p95AbsoluteErrorTokens"], 10)
        self.assertEqual(call["exactMatchRate"], 0.25)
        self.assertAlmostEqual(call["meanSignedRelativeError"], 0.01)
        self.assertAlmostEqual(call["meanAbsoluteRelativeError"], 0.04)
        self.assertEqual(call["within1PercentRate"], 0.5)
        self.assertEqual(call["within5PercentRate"], 0.75)
        self.assertEqual(call["within10PercentRate"], 1)

    def test_weightings_distinguish_calls_sessions_and_reference_tokens(self):
        summary = build_report([
            row("a1", 100, session="s1", group="g1"), row("a2", 100, session="s1", group="g1"),
            row("b", 230, reference=200),
        ])["strata"][0]
        weights = summary["candidates"][BASELINE]["metrics"]["weightings"]
        self.assertEqual(weights["call"]["maeTokens"], 10)
        self.assertEqual(weights["session"]["maeTokens"], 15)
        self.assertEqual(weights["token"]["maeTokens"], 15)

    def test_paired_subset_does_not_turn_failures_into_zeros_or_bias_baseline(self):
        summary = build_report([
            row("a", 110), row("a", 100, candidate=CANDIDATE),
            row("b", 150), row("b", None, candidate=CANDIDATE),
            row("c", 200), row("c", None, candidate=CANDIDATE, status="error", errorCode="timeout"),
            row("d", 400), row("e", 100, candidate=CANDIDATE),
        ])["strata"][0]
        self.assertEqual(summary["scoringEligible"]["cases"], 5)
        self.assertEqual(summary["candidates"][CANDIDATE]["coverage"],
                         {"ok": 2, "unsupported": 1, "error": 1, "missing": 1})
        self.assertEqual(summary["candidates"][BASELINE]["metrics"]["weightings"]["call"]["maeTokens"], 115)
        pair = comparison(summary)
        call = pair["comparison"]["weightings"]["call"]
        self.assertEqual(pair["comparison"]["sample"]["cases"], 1)
        self.assertEqual(pair["baselineEligibleCoverage"], 0.25)
        self.assertEqual(call["baseline"]["maeTokens"], 10)
        self.assertEqual(call["candidate"]["maeTokens"], 0)
        self.assertEqual(call["maeDeltaTokens"], -10)
        self.assertIsNone(call["maeDeltaCI95Tokens"])

    def test_growth_diagnostics_and_nonpositive_denominators(self):
        summary = build_report([
            row("a", 1, reference=-3), row("b", 0, reference=0), row("c", 5, reference=4),
            row("d", 11, reference=10), row("e", 10, reference=None, evidence="strict"),
        ])["strata"]
        diagnostic = next(s for s in summary if s["scoringEvidence"] == "diagnostic")
        self.assertEqual(diagnostic["observedGrowth"], {"negative": 1, "zero": 1})
        self.assertEqual(diagnostic["evidence"], "strict")
        weights = diagnostic["candidates"][BASELINE]["metrics"]["weightings"]
        self.assertEqual(weights["call"]["biasTokens"], 2)
        self.assertEqual(weights["call"]["relativeCases"], 0)
        self.assertIsNone(weights["call"]["within5PercentRate"])
        self.assertIsNone(weights["token"]["maeTokens"])
        strict = next(s for s in summary if s["scoringEvidence"] == "strict")
        metrics = strict["candidates"][BASELINE]["metrics"]
        self.assertEqual(strict["scoringBlockers"], {"missingReference": 1})
        self.assertEqual(metrics["weightings"]["call"]["relativeCases"], 1)
        self.assertEqual(metrics["sizeBands"]["1-9"]["call"]["maeTokens"], 1)
        self.assertIsNone(metrics["sizeBands"]["1-9"]["call"]["meanAbsoluteRelativeError"])

    def test_only_known_diagnostic_caveats_permit_scoring(self):
        unverified_route = {**TARGET, "api": None}
        rows = [
            row("a", 110, evidence="diagnostic", exclusions=["requestFramingUnverified"]),
            row("b", 100, evidence="diagnostic", exclusions=["unknownExclusion"]),
            row("c", 100, exclusions=["requestFramingUnverified"]),
            row("d", 100, target=unverified_route),
            row("e", 100, evidence="unverified"),
            row("f", 100, evidence="parity"),
            row("g", 100, trial="textParity"),
            row("h", 100, split="development"),
        ]
        report = build_report(rows)
        self.assertEqual(report["allCases"]["cases"], 8)
        self.assertEqual(sum(s["scoringEligible"]["cases"] for s in report["strata"]), 1)
        scored = next(s for s in report["strata"] if s["scoringEligible"]["cases"])
        self.assertEqual(scored["candidates"][BASELINE]["metrics"]["weightings"]["call"]["maeTokens"], 10)
        self.assertEqual(scored["exclusions"], {"requestFramingUnverified": 1, "unknownExclusion": 1})
        self.assertEqual(scored["scoringBlockers"], {"recordedExclusions": 1})

    def test_current_policy_separates_recorded_usage_and_eligibility_by_confound(self):
        growth_usage = {"current": "recorded", "preceding": "recorded", "callOutcome": "completedStopRecorded",
                        "outputAccounting": None, "reasoning": "zero"}
        caveat = "retainedReasoningCancellationUnverified"
        proposal = row("omission", 95, evidence="diagnostic", exclusions=[caveat])
        rows = [
            {**proposal, "evidencePolicy": EVIDENCE_POLICY, "usageEvidence": growth_usage},
            row("plain", 99, evidence="diagnostic", evidencePolicy=EVIDENCE_POLICY, usageEvidence=growth_usage),
            row("blocked", None, trial="output", evidence="unverified", referenceKind="reportedOutput",
                exclusions=["notPlainTextOutput"], evidencePolicy=EVIDENCE_POLICY,
                usageEvidence={**growth_usage, "preceding": None, "outputAccounting": "includesReasoning",
                               "reasoning": "positive"}),
        ]
        report = build_report(rows)
        self.assertEqual(report["method"]["evidencePolicy"], EVIDENCE_POLICY)
        self.assertEqual(len(report["strata"]), 3)
        for stratum in report["strata"]:
            self.assertEqual(stratum["referenceAvailable"]["cases"], 1)
            eligible = 0 if stratum["trial"] == "output" else 1
            self.assertEqual(stratum["compositionEligible"]["cases"], eligible)
            self.assertEqual(stratum["scoringEligible"]["cases"], eligible)
        omissions = next(s for s in report["strata"] if s["comparisonCaveats"] == caveat)
        self.assertEqual(omissions["candidates"][BASELINE]["metrics"]["weightings"]["call"]["maeTokens"], 5)
        legacy = build_report([proposal])
        self.assertEqual(legacy["method"]["evidencePolicy"], LEGACY_EVIDENCE_POLICY)
        self.assertEqual(legacy["strata"][0]["scoringEligible"]["cases"], 0)
        with self.assertRaisesRegex(ResultError, "different evidence policies"):
            build_report([proposal, rows[1]])

    def test_legacy_v2_blocked_output_metadata_is_readable_but_not_current(self):
        old_row = row("old", None, trial="output", evidence="unverified",
                      referenceKind="reportedOutputMinusRecordedReasoning", exclusions=["notPlainTextOutput"],
                      evidencePolicy=PREVIOUS_EVIDENCE_POLICY,
                      usageEvidence={"current": "recorded", "preceding": None, "callOutcome": "completedStopRecorded",
                                     "outputAccounting": "includesReasoning", "reasoning": "positive"})
        legacy = build_report([old_row])
        self.assertEqual(legacy["method"]["evidencePolicy"], PREVIOUS_EVIDENCE_POLICY)
        self.assertTrue(any("predates the blocked-output metadata correction" in note
                            for note in legacy["method"]["notes"]))
        self.assertEqual(legacy["strata"][0]["referenceAvailable"]["cases"], 1)
        self.assertEqual(legacy["strata"][0]["compositionEligible"]["cases"], 0)
        with self.assertRaisesRegex(ResultError, "invalid evidence policy or usage classification"):
            build_report([{**old_row, "evidencePolicy": EVIDENCE_POLICY}])
        corrected = {**old_row, "caseId": "new", "evidencePolicy": EVIDENCE_POLICY, "referenceKind": "reportedOutput"}
        self.assertEqual(build_report([corrected])["strata"][0]["compositionEligible"]["cases"], 0)
        with self.assertRaisesRegex(ResultError, "different evidence policies"):
            build_report([old_row, corrected])

    def test_target_harness_trial_reference_kind_and_evidence_remain_separate(self):
        report = build_report([
            row("a", 100), row("b", 100, target={**TARGET, "api": "other-api"}),
            row("c", 100, target={**TARGET, "provider": "other-provider"}),
            row("d", 100, target={**TARGET, "model": "other-model"}),
            row("e", 100, harness="other-harness"), row("f", 100, trial="wholeContext"),
            row("g", 100, evidence="diagnostic"), row("h", 100, referenceKind="other-reference"),
            row("i", 100, trial="textParity", evidence="parity"),
        ])
        self.assertEqual(len(report["strata"]), 9)
        self.assertTrue(all(s["scoringEligible"]["cases"] == 1 for s in report["strata"]))

    def test_mapping_assumptions_do_not_change_strict_reference_evidence(self):
        summary = build_report([
            row("a", 110), row("a", 100, candidate=CANDIDATE, mappingConfidence="generic"),
            row("b", 110), row("b", 100, candidate=CANDIDATE, mappingConfidence="assumed"),
            row("c", 110), row("c", 100, candidate=CANDIDATE, mappingConfidence="forced", diagnosticOnly=True),
            row("c", 100, candidate="unrelated-forced", mappingConfidence="forced", diagnosticOnly=True),
        ])["strata"][0]
        self.assertEqual(summary["scoringEvidence"], "strict")
        self.assertEqual(comparison(summary)["comparison"]["sample"]["cases"], 2)
        candidate = summary["candidates"][CANDIDATE]
        self.assertEqual(candidate["diagnosticOnlyRows"], 1)
        self.assertEqual(candidate["diagnosticOnlyMetrics"]["sample"]["cases"], 1)
        self.assertEqual(candidate["mappingConfidence"], {"generic": 1, "assumed": 1, "forced": 1})
        self.assertNotIn("unrelated-forced", summary["pairsVersusBaseline"])
        self.assertEqual(summary["candidates"]["unrelated-forced"]["diagnosticOnlyRows"], 1)

    def test_bootstrap_resamples_connected_groups_and_is_reproducible(self):
        rows = []
        for i in range(20):
            cluster = f"connected-{i // 10}"
            rows.extend([row(i, 110, resamplingGroupId=cluster),
                         row(i, 100 if i < 10 else 120, candidate=CANDIDATE, resamplingGroupId=cluster)])
        first = build_report(rows)
        random.Random(457).shuffle(rows)
        self.assertEqual(first, build_report(rows))
        pair = comparison(first["strata"][0])
        self.assertEqual(first["method"]["bootstrapRounds"], 2_000)
        self.assertEqual(pair["comparison"]["sample"]["groups"], 2)
        self.assertEqual(pair["comparison"]["sample"]["originalGroups"], 20)
        self.assertTrue(pair["sparseEvidence"])
        for weight in ("call", "session", "token"):
            stats = pair["comparison"]["weightings"][weight]
            self.assertEqual(stats["maeDeltaTokens"], 0)
            self.assertEqual(stats["maeDeltaCI95Tokens"], {"low": -10, "high": 10})

    def test_promotion_screen_checks_parity_coverage_p95_and_fallback(self):
        rows = []
        for i in range(200):
            fields = {"group": f"group-{i % 10}"}
            rows.extend([row(i, 120, **fields), row(i, 101, candidate=CANDIDATE, **fields)])
        parity_fields = {"trial": "textParity", "evidence": "parity", "referenceKind": "publishedEncodingSample"}
        parity = [row("parity", 100, **parity_fields), row("parity", 100, candidate=CANDIDATE, **parity_fields)]

        def screen(result_rows):
            strict = next(s for s in build_report(result_rows)["strata"] if s["evidence"] == "strict")
            return comparison(strict)["promotion"]

        self.assertIsNone(screen(rows)["checks"]["observedTargetParityExact"])
        passed = screen(rows + parity)
        self.assertTrue(passed["numericalScreenPassed"])
        self.assertFalse(passed["promotionRecommended"])
        parity[1]["predictedTokens"] = 101
        self.assertFalse(screen(rows + parity)["checks"]["observedTargetParityExact"])
        parity[1]["predictedTokens"] = 100
        for i in range(11):
            rows[2 * i + 1]["predictedTokens"] = 121  # 11/200 makes nearest-rank p95 regress.
        regressed = screen(rows + parity)
        self.assertTrue(regressed["checks"]["callMaeReductionAtLeast10Percent"])
        self.assertFalse(regressed["checks"]["callP95NoIncrease"])
        for i in range(11):
            rows[2 * i + 1].update(predictedTokens=None, status="unsupported", errorCode="notSupported")
        uncovered = screen(rows + parity)
        self.assertFalse(uncovered["checks"]["baselineEligibleCoverageAtLeast95Percent"])
        self.assertFalse(uncovered["checks"]["pairedSampleAdequate"])
        for item in rows:
            del item["resamplingGroupId"]
        self.assertFalse(screen(rows + parity)["checks"]["pairedResamplingGroupsRecorded"])


class FrozenReportTest(unittest.TestCase):
    def setUp(self):
        self.baseline = row("output", 100, trial="output", referenceKind="reportedOutput",
                            family="unicode-scalar-div-4", provenance="profile-v1-" + "a" * 64,
                            baselineMethod="apiSerializationEstimate", baselineFallback=True)
        self.candidate = row("output", 99, trial="output", referenceKind="reportedOutput", candidate=CANDIDATE,
                             mappingConfidence="assumed", family="sample-family/1", provenance="fixture@1/count-v1")
        self.source_exclusions = {
            "countsBySourceExclusion": {"snapshotFailed": 2},
            "countsByCaseExclusion": {"contextUnavailable": 3},
            "countsBySource": {"pi": {"snapshotFailed": 2, "loadedSessions": 1}},
        }

    def freeze(self, run, *, candidate_identity=None):
        family, provenance = candidate_identity or (self.candidate["family"], self.candidate["provenance"])
        identity = baseline_identity({"metadata": {
            "baselineFamily": self.baseline["family"], "baselineProfile": self.baseline["provenance"],
            "baselineMethod": self.baseline["baselineMethod"], "baselineFallback": self.baseline["baselineFallback"],
        }})
        self.assertEqual(identity, {key: self.baseline[key] for key in BASELINE_IDENTITY_FIELDS})
        freeze_manifest(run, {
            "schemaVersion": 1,
            "kind": "tokenizerRun",
            "splitPolicy": SPLIT_POLICY,
            "candidates": [BASELINE, CANDIDATE],
            "inventory": {"cases": 1},
            "expectedResultRows": 2,
            "resultRoster": {
                "caseMetadataSha256": hashlib.sha256(roster_entry(self.candidate)).hexdigest(),
                "baselineCaseMetadataSha256": hashlib.sha256(roster_entry(self.baseline, baseline=identity)).hexdigest(),
                "candidatePolicies": {
                    BASELINE: {"diagnosticOnly": False, "mappingConfidence": None, "families": [], "provenance": []},
                    CANDIDATE: {"diagnosticOnly": False, "mappingConfidence": "assumed",
                                "families": [family], "provenance": [provenance]},
                },
            },
            "sourceExclusions": self.source_exclusions,
            "unreportedTestPath": "/private-source-fixture/do-not-emit.jsonl",
        })

    def write_results(self, run, rows):
        path = run / "results.jsonl"
        path.touch(mode=0o600)
        path.write_text("".join(json.dumps(item) + "\n" for item in rows), encoding="utf-8")

    def test_report_only_validates_and_discloses_fallback_source_exclusions_and_reference_limits(self):
        with tempfile.TemporaryDirectory(dir=SCRIPTS.parent, prefix=".report-test-") as tmp:
            run = Path(tmp)
            self.freeze(run)
            self.write_results(run, [self.baseline, self.candidate])
            # There is no corpus, export manifest, prepared worker or source file.
            report = generate_report(run)
            self.assertTrue(report["method"]["frozenProvenanceVerified"])
            self.assertEqual(report["method"]["splitPolicy"], SPLIT_POLICY)
            self.assertEqual(report["sourceExclusions"], self.source_exclusions)
            summary = report["strata"][0]
            baseline = summary["candidates"][BASELINE]
            self.assertEqual(baseline["coverage"]["ok"], 1)
            self.assertEqual(baseline["resolvedFamilies"], {"unicode-scalar-div-4": 1})
            self.assertEqual(baseline["baselineMethods"], {"apiSerializationEstimate": 1})
            self.assertEqual(baseline["baselineFallback"], {"characterFallback": 1})
            self.assertEqual(summary["scoringEvidence"], "strict")
            self.assertEqual(summary["referenceQualification"], "routeInferredRecordedOutput")
            self.assertEqual(comparison(summary)["comparison"]["sample"]["cases"], 1)
            self.assertTrue(comparison(summary)["promotion"]["requiresIndependentOutputEvidence"])
            self.assertFalse(comparison(summary)["promotion"]["promotionRecommended"])
            for suffix in ("json", "csv", "md"):
                text = (run / f"report.{suffix}").read_text(encoding="utf-8")
                self.assertIn("snapshotFailed", text)
                self.assertIn("characterFallback", text)
                self.assertNotIn("/private-source-fixture/", text)
                self.assertNotIn(self.candidate["provenance"], text)
                self.assertNotIn(self.baseline["provenance"], text)

    def test_redacted_parity_is_coverage_only_in_frozen_report(self):
        for result in (self.baseline, self.candidate):
            result.update(trial="textParity", target={**TARGET, "model": None}, evidence="unverified",
                          referenceTokens=None, referenceKind="noTextReference",
                          exclusions=["invalidTargetLabel", "noVerifiedTextEncoding"],
                          status="unsupported", predictedTokens=None, errorCode="no_parts")
        self.candidate.update(family=None, provenance=None)
        # The pinned allowlists still describe the prepared candidate even when
        # it was not called for this redacted case.
        with tempfile.TemporaryDirectory(dir=SCRIPTS.parent, prefix=".report-test-") as tmp:
            run = Path(tmp)
            self.freeze(run, candidate_identity=("sample-family/1", "fixture@1/count-v1"))
            self.write_results(run, [self.baseline, self.candidate])
            report = generate_report(run)
            self.assertEqual(report["method"]["splitPolicy"], SPLIT_POLICY)
            summary, = report["strata"]
            self.assertIsNone(summary["model"])
            self.assertEqual(summary["scoringEligible"]["cases"], 0)
            self.assertEqual(summary["exclusions"], {"invalidTargetLabel": 1, "noVerifiedTextEncoding": 1})
            self.assertEqual(summary["pairsVersusBaseline"], {})
            self.assertTrue(all(entry["coverage"]["unsupported"] == 1 and entry["metrics"] is None
                                for entry in summary["candidates"].values()))

    def test_report_only_rejects_tampered_or_missing_count_identities(self):
        with tempfile.TemporaryDirectory(dir=SCRIPTS.parent, prefix=".report-test-") as tmp:
            run = Path(tmp)
            self.freeze(run)
            for field, value, error in (
                ("family", "unlisted-family", "result family"),
                ("provenance", "wrong-profile@2/count-v1", "result provenance"),
                ("family", None, "result family"),
                ("provenance", None, "result provenance"),
            ):
                with self.subTest(candidate_field=field, value=value):
                    self.write_results(run, [self.baseline, {**self.candidate, field: value}])
                    with self.assertRaisesRegex(ResultError, error):
                        generate_report(run)
            for field, value in (("family", "other"), ("provenance", "frozen-highwater-export"),
                                 ("baselineMethod", "otherMethod"), ("baselineFallback", False)):
                with self.subTest(baseline_field=field):
                    self.write_results(run, [{**self.baseline, field: value}, self.candidate])
                    with self.assertRaisesRegex(ResultError, "baseline case metadata"):
                        generate_report(run)
            self.assertEqual(list(run.glob("report.*")), [])

    def test_rejects_private_paths_and_non_count_fields_in_source_summary(self):
        for invalid in ({"/private-source-fixture/session.jsonl": 1}, {"snapshotFailed": True},
                        {"snapshotFailed": {"count": 2}}):
            with self.subTest(invalid=invalid), tempfile.TemporaryDirectory(
                dir=SCRIPTS.parent, prefix=".report-test-"
            ) as tmp:
                run = Path(tmp)
                self.source_exclusions["countsBySourceExclusion"] = invalid
                self.freeze(run)
                self.write_results(run, [self.baseline, self.candidate])
                with self.assertRaisesRegex(ResultError, "invalid frozen source exclusion summary"):
                    generate_report(run, verify_frozen=True)
                self.assertEqual(list(run.glob("report.*")), [])


class ReportValidationTest(unittest.TestCase):
    def test_rejects_bad_types_statuses_labels_and_inconsistent_metadata(self):
        invalid_rows = [
            row("a", 100, schemaVersion=True), row("a", -1), row("a", True), row("a", 2**63),
            row("a", 100, reference=1.5), row("a", 100, reference=-1, trial="output"),
            row("a", None, status="ok"), row("a", 1, status="error"), row("a", 1, errorCode="bad"),
            row("a", None, status=[]), row("a", 100, diagnosticOnly=1),
            row("a", 100, mappingConfidence="unknown"), row("a", 100, resamplingGroupId=None),
            row("a", 100, target={**TARGET, "model": "/Users/private/file"}),
            row("a", 100, target={**TARGET, "model": "C:/private/file"}),
            row("a", 100, target={**TARGET, "model": "../private/file"}),
            row("a", 100, candidate="=FORMULA"), row("a", 100, exclusions=["prompt text with spaces"]),
        ]
        for invalid in invalid_rows:
            with self.subTest(invalid=invalid), self.assertRaisesRegex(ResultError, "result line 1:"):
                build_report([invalid])
        with self.assertRaisesRegex(ResultError, "duplicate case and candidate"):
            build_report([row("a", 100), row("a", 90)])
        with self.assertRaisesRegex(ResultError, "inconsistent metadata"):
            build_report([row("a", 100), row("a", 100, candidate=CANDIDATE, reference=101)])

    def test_rejects_leakage_and_allows_original_groups_joined_into_split_component(self):
        joined = [row("a", 100, session="shared-session", resamplingGroupId="connected"),
                  row("b", 100, session="shared-session", resamplingGroupId="connected")]
        self.assertEqual(build_report(joined)["allCases"]["groups"], 1)
        joined[1]["split"] = "development"
        with self.assertRaisesRegex(ResultError, "resampling group crosses splits"):
            build_report(joined)
        joined[1]["resamplingGroupId"] = "different"
        with self.assertRaisesRegex(ResultError, "session appears in multiple resampling groups"):
            build_report(joined)
        joined[1].update(sessionId="different", groupId=joined[0]["groupId"])
        with self.assertRaisesRegex(ResultError, "original group appears in multiple resampling groups"):
            build_report(joined)

    def test_reports_are_private_content_free_and_reproducible(self):
        secret = "do-not-export-private-fixture"
        synthetic = row(secret, None, session=secret, group=secret, text=f"{secret} prompt",
                        metadata={"path": f"/home/{secret}/session.jsonl"}, provenance=secret, errorCode=secret)
        with tempfile.TemporaryDirectory(dir=SCRIPTS.parent, prefix=".report-test-") as tmp:
            run = Path(tmp)
            (run / "results.jsonl").write_text(json.dumps(synthetic) + "\n", encoding="utf-8")
            generate_report(run)
            paths = [run / f"report.{extension}" for extension in ("json", "csv", "md")]
            first = [path.read_bytes() for path in paths]
            for bundle in first:
                self.assertNotIn(secret.encode(), bundle)
                self.assertNotIn(os.fsencode(run), bundle)
            for path in paths:
                self.assertEqual(path.stat().st_mode & 0o077, 0)
            with paths[1].open(newline="", encoding="utf-8") as stream:
                csv_rows = list(csv.DictReader(stream))
            self.assertTrue(any(r["metric"] == "coverage.unsupported" and r["value"] == "1" for r in csv_rows))
            self.assertIn(b"Tokenizer benchmark", first[2])
            generate_report(run)
            self.assertEqual(first, [path.read_bytes() for path in paths])

    def test_malformed_input_does_not_publish_partial_output_or_echo_text(self):
        invalid = [b'{"private": "unsafely-printed-text"', b'{"k": 1, "k": 2}', b'\xff', b'{"k":NaN}']
        with tempfile.TemporaryDirectory(dir=SCRIPTS.parent, prefix=".report-test-") as tmp:
            run = Path(tmp)
            for bad in invalid:
                (run / "results.jsonl").write_bytes(json.dumps(row("a", 100)).encode() + b"\n" + bad + b"\n")
                with self.assertRaisesRegex(ResultError, r"^result line 2: invalid UTF-8 JSON$"):
                    generate_report(run)
                self.assertEqual(list(run.glob("report.*")), [])


if __name__ == "__main__":
    unittest.main()
