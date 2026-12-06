"""Opt-in integration test using prebuilt binaries, public synthetic Pi sessions and real sandboxing."""

import argparse
import contextlib
import io
import json
import platform
import sys
import tempfile
import unittest
from pathlib import Path

SCRIPTS = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(SCRIPTS))

from tokenizer_bench import cli, corpus, runner
from tokenizer_bench.metrics import ResultError, validate_rows

AUTO = "tiktoken-openai-auto"
UNSUPPORTED = "tokwc-claude-auto"
FORCED = "tiktoken-cl100k-base-forced"
CANDIDATES = [corpus.BASELINE, AUTO, UNSUPPORTED, FORCED]
MARKER = "tokenizer-e2e-public-fixture"
COPIED_PROMPT = f"{MARKER}: copied later prompt"
BOILERPLATE = f"{MARKER}: shared later prompt \r\n\0🪐e\u0301\u2028漢字 "


def write_session(path, index):
    def user_id(number):
        return "copied-u2" if number == 2 and index in (4, 5) else f"{index}u{number}"

    def user(number, parent, text):
        return {"type": "message", "id": user_id(number), "parentId": parent,
                "message": {"role": "user", "content": [{"type": "text", "text": text}]}}

    def assistant(number, input_tokens, cache_tokens, reasoning):
        return {"type": "message", "id": f"{index}a{number}", "parentId": user_id(number),
                "timestamp": "2026-01-01T00:00:00Z", "message": {
                    "role": "assistant", "provider": "openai", "model": "gpt-4o", "api": "openai-completions",
                    "stopReason": "stop", "content": [{"type": "text", "text": f"{MARKER}: reply {index}/{number}"}],
                    "usage": {"input": input_tokens, "cacheRead": cache_tokens, "cacheWrite": 0,
                              "output": 3, "reasoning": reasoning}}}

    header = {"type": "session", "version": 3, "id": f"session-{index}", "cwd": f"/{MARKER}"}
    if index == 1:
        header["parentSession"] = "selected-parent.jsonl"  # No surviving shared text or records.
    later_prompt = {2: BOILERPLATE, 3: BOILERPLATE, 4: COPIED_PROMPT, 5: COPIED_PROMPT}.get(
        index, f"{MARKER}: later prompt {index}")
    rows = [header,
            user(1, None, f"{MARKER}: first prompt {index}"),
            assistant(1, 100, 10, 0),
            user(2, f"{index}a1", later_prompt),
            assistant(2, 40, 70, 2)]
    path.write_bytes(b"".join(corpus.json_bytes(row) + b"\n" for row in rows))


def bundle_prebuilt_worker(directory, binary):
    # The public test deliberately skips prepare's dependency fetch/build. It uses
    # the actual catalogue entries and the same frozen bundle format as prepare.
    directory.mkdir(mode=0o700)
    bundle = directory / "bundle"
    bundle.mkdir(mode=0o700)
    entries = runner._candidate_table(corpus.read_json(cli.CATALOGUE, "candidate catalogue"))
    selected = [entries[name] for name in CANDIDATES[1:]]
    executable, = {entry["executable"] for entry in selected}
    if any(entry["requiredAssets"] for entry in selected):
        raise AssertionError("Fixture candidates must not require assets")
    path = bundle / executable
    path.parent.mkdir(parents=True, mode=0o700)
    with corpus.atomic_file(path, mode=0o500, fresh=True) as stream:
        stream.write(binary.read_bytes())
    catalogue = directory / "catalogue.json"
    with corpus.atomic_file(catalogue, mode=0o400, fresh=True) as stream:
        stream.write(cli.CATALOGUE.read_bytes())
    corpus.freeze_manifest(directory, {"schemaVersion": 1, "kind": "preparedWorkers",
                                      "catalogueSha256": corpus.sha256(catalogue), "candidates": selected,
                                      "isolationPolicy": runner.ISOLATION_POLICY,
                                      "platform": [platform.system(), platform.machine()],
                                      "artifacts": {executable: corpus.sha256(path)}})
    return path


class TokenizerBenchIntegration(unittest.TestCase):
    def command(self, *args, expected=0):
        output = io.StringIO()
        with contextlib.redirect_stdout(output), contextlib.redirect_stderr(output):
            result = cli.main([str(arg) for arg in args])
        self.assertFalse(MARKER in output.getvalue(), "CLI output contains fixture text")
        self.assertEqual(result, expected, output.getvalue())
        return output.getvalue()

    def test_export_run_and_report(self):
        cli.OUTPUT_ROOT.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory(prefix="fixture-e2e-", dir=cli.OUTPUT_ROOT) as temp:
            root = Path(temp)
            prepared, run = root / "prepared", root / "run"
            worker = bundle_prebuilt_worker(prepared, self.worker)
            source = root / "sessions"
            source.mkdir(mode=0o700)
            for index in range(7):
                write_session(source / f"fixture-{index}.jsonl", index)
            parent_alias = source / "selected-parent.jsonl"
            parent_alias.symlink_to("fixture-0.jsonl")
            roots = root / "roots.json"
            corpus.write_json(roots, {"pi": ["sessions/selected-parent.jsonl",
                                             *(f"sessions/fixture-{i}.jsonl" for i in range(1, 7)),
                                             "missing-session-root"]})
            self.command("inventory", "--exporter-test-bin", self.exporter, "--source-roots", roots,
                         "--prepared", prepared, "--output", run, "--seed", 42, "--max-sessions", 7)
            manifest = corpus.read_manifest(run, "tokenizerRun")
            exporter = corpus.read_json(run / "export-manifest.json", "exporter manifest")
            cases = list(corpus.iter_cases(run / "corpus.jsonl"))
            self.assertEqual(manifest["splitPolicy"], corpus.SPLIT_POLICY)
            self.assertEqual(exporter["groupingPolicy"], corpus.EXPORT_GROUPING_POLICY)
            self.assertEqual(manifest["evidencePolicy"], corpus.EVIDENCE_POLICY)
            self.assertEqual(corpus.read_json(run / "export-config.json", "exporter config")["evidencePolicy"],
                             corpus.EVIDENCE_POLICY)
            self.assertEqual(exporter["evidencePolicy"], corpus.EVIDENCE_POLICY)
            self.assertTrue(all(c["evidencePolicy"] == corpus.EVIDENCE_POLICY for c in cases))
            self.assertEqual(manifest["exportVerification"], {"corpusBlake3": exporter["corpusBlake3"],
                                                              "verifierSha256": corpus.sha256(self.exporter)})
            inventory = manifest["inventory"]
            self.assertEqual(inventory["sessions"], 7)
            self.assertEqual(exporter["countsByTrial"], {"inputGrowth": 14, "output": 14, "wholeContext": 14,
                                                        "textParity": 26})
            self.assertEqual(exporter["caseCount"], len(cases))
            self.assertEqual(exporter["countsBySourceExclusion"]["sourceRootUnavailable"], 1)
            adjusted = [case for case in cases if case["referenceKind"] == "reportedOutputMinusRecordedReasoning"]
            self.assertEqual(len(adjusted), 7)
            self.assertTrue(all(case["evidence"] == "diagnostic" and case["referenceTokens"] == 1
                                and case["usageEvidence"]["reasoning"] == "positive" for case in adjusted))
            self.assertEqual(exporter["countsByCaseExclusion"]["nonPositiveGrowth"], 7)
            self.assertEqual(inventory["groups"], 5)
            self.assertEqual(inventory["components"], 5)
            self.assertEqual(inventory["evaluationComponents"], 2)
            for text, expected_groups in ((COPIED_PROMPT, 1), (BOILERPLATE, 2)):
                matches = [case for case in cases if any(p["text"] == text for p in case["parts"])]
                request_cases = [c for c in matches if c["trial"] in ("wholeContext", "inputGrowth")]
                self.assertEqual(len({c["sessionId"] for c in request_cases}), 2)
                groups = {c["groupId"] for c in request_cases}
                self.assertEqual(len(groups), expected_groups)
                self.assertEqual(len({manifest["resamplingGroups"][g] for g in groups}), expected_groups)
                self.assertEqual(sum(c["trial"] == "textParity" for c in matches), 1)
            fork_pair = [case for case in cases if case["trial"] == "output" and any(
                p["text"] in {f"{MARKER}: reply 0/1", f"{MARKER}: reply 1/1"} for p in case["parts"])]
            self.assertEqual(len({c["sessionId"] for c in fork_pair}), 2)
            self.assertEqual(len({c["groupId"] for c in fork_pair}), 1)
            self.assertEqual(len({manifest["splits"][c["groupId"]] for c in fork_pair}), 1)
            self.assertEqual({case["trial"] for case in cases}, corpus.TRIALS)
            strict = [case for case in cases if case["evidence"] == "strict"]
            self.assertEqual(len(strict), 7)
            self.assertTrue(all(c["trial"] == "output" and c["referenceTokens"] == 3 for c in strict))

            # Both fresh exports and imports require the real BLAKE3 verifier.
            imported = root / "import"
            self.command("inventory", "--exporter-test-bin", self.exporter, "--corpus-dir", run, "--output", imported)
            imported_manifest = corpus.read_manifest(imported, "tokenizerRun")
            self.assertEqual(imported_manifest["exportVerification"], manifest["exportVerification"])
            self.assertEqual(imported_manifest["evidencePolicy"], corpus.EVIDENCE_POLICY)
            import_corpus = imported / "corpus.jsonl"
            import_corpus.chmod(0o600)
            import_corpus.write_bytes(b" " + import_corpus.read_bytes())  # Valid JSONL, same row count.
            rejected = root / "rejected-import"
            self.assertIn("BLAKE3 verification failed", self.command(
                "inventory", "--exporter-test-bin", self.exporter, "--corpus-dir", imported,
                "--output", rejected, expected=1))
            self.assertFalse((rejected / "manifest.json").exists())

            self.command("run", "--manifest", run / "manifest.json")
            path = run / "results.jsonl"
            data = path.read_bytes()
            self.assertFalse(MARKER.encode() in data, "Results contain fixture text")
            rows = [json.loads(line) for line in data.splitlines()]
            matrix = {(row["caseId"], row["candidate"]): row for row in rows}
            self.assertEqual(len(rows), len(matrix))
            self.assertEqual(len(rows), 272)
            self.assertEqual(len(rows), manifest["expectedResultRows"])
            self.assertEqual(manifest["candidates"], CANDIDATES)
            self.assertEqual(matrix.keys(), {(case["caseId"], name) for case in cases for name in CANDIDATES})
            self.assertFalse(any(row["status"] == "error" for row in rows))
            legacy = [{k: v for k, v in row.items() if k not in corpus.EVIDENCE_FIELDS}
                      for row in rows if row["evidence"] == "strict"]
            self.assertTrue(all(case.evidence_policy == corpus.LEGACY_EVIDENCE_POLICY
                                for case in validate_rows(legacy)[0].values()))
            with self.assertRaisesRegex(ResultError, "different evidence policies"):
                validate_rows([legacy[0], rows[0]])
            for case in cases:
                identity = case["caseId"]
                counts = [part["baselineTokens"] for part in case["parts"]]
                expected = sum(counts) if counts and None not in counts else None
                baseline = matrix[identity, corpus.BASELINE]
                self.assertEqual(baseline["predictedTokens"], expected)
                baseline_identity = corpus.baseline_identity(case)
                self.assertEqual({key: baseline[key] for key in baseline_identity}, baseline_identity)
                self.assertEqual(baseline["family"], "o200k")
                self.assertIs(baseline["baselineFallback"], False)
                self.assertIsNotNone(baseline["baselineMethod"])
                self.assertIsNone(matrix[identity, UNSUPPORTED]["predictedTokens"])
                self.assertEqual(matrix[identity, UNSUPPORTED]["status"], "unsupported")
                if counts:
                    self.assertEqual(matrix[identity, AUTO]["status"], "ok")
                    self.assertEqual(matrix[identity, AUTO]["family"], "o200k_base")
                    self.assertEqual(matrix[identity, FORCED]["status"], "ok")
                    self.assertTrue(matrix[identity, FORCED]["diagnosticOnly"])
                    if case["evidence"] == "parity":
                        self.assertEqual(matrix[identity, AUTO]["predictedTokens"], case["referenceTokens"])

            self.command("report", "--run", run)
            reports = {run / f"report.{suffix}": (run / f"report.{suffix}").read_bytes()
                       for suffix in ("json", "csv", "md")}
            tamper = ((corpus.BASELINE, "family", "cl100k", "baseline case metadata"),
                      (corpus.BASELINE, "provenance", f"profile-v1-{'0' * 64}", "baseline case metadata"),
                      (AUTO, "family", "unlistedFamily", "result family differs"),
                      (AUTO, "provenance", "unlistedProvenance", "result provenance differs"),
                      (AUTO, "evidencePolicy", "unrecognised-policy", "invalid result evidence policy"),
                      (AUTO, "evidencePolicy", corpus.PREVIOUS_EVIDENCE_POLICY, "result evidence policy differs"),
                      (AUTO, "usageEvidence", None, "invalid evidence policy or usage classification"))

            def check_tampering():
                for name, field, value, error in tamper:
                    with self.subTest(candidate=name, field=field):
                        index = next(i for i, row in enumerate(rows) if row["candidate"] == name and row["status"] == "ok")
                        changed = [*rows[:index], {**rows[index], field: value}, *rows[index + 1:]]
                        path.write_bytes(b"".join(corpus.json_bytes(row) + b"\n" for row in changed))
                        self.assertIn(error, self.command("report", "--run", run, expected=1))
                        self.assertTrue(all(file.read_bytes() == original for file, original in reports.items()))
                index = next(i for i, row in enumerate(rows) if row["candidate"] == AUTO
                             and row["trial"] == "wholeContext" and row["evidence"] == "diagnostic")
                usage = {**rows[index]["usageEvidence"], "callOutcome": "completionUnverified"}
                altered = {**rows[index], "usageEvidence": usage}
                self.assertTrue(corpus.valid_usage_evidence(altered))
                mixed = [{**row, "usageEvidence": usage} if row["caseId"] == altered["caseId"]
                         else row for row in rows]
                path.write_bytes(b"".join(corpus.json_bytes(row) + b"\n" for row in mixed))
                self.assertIn("baseline case metadata", self.command("report", "--run", run, expected=1))
                self.assertTrue(all(file.read_bytes() == original for file, original in reports.items()))
                path.write_bytes(data)

            check_tampering()
            # Report-only mode must not depend on any source, text export or prepared bundle.
            for path_to_remove in (worker, prepared / "manifest.json", run / "corpus.jsonl",
                                   run / "export-manifest.json", *source.glob("*.jsonl")):
                path_to_remove.unlink()
            self.command("report", "--run", run)
            self.assertTrue(all(file.read_bytes() == original for file, original in reports.items()))
            check_tampering()
            for report_file in reports:
                self.assertEqual(report_file.stat().st_mode & 0o077, 0)
                report_text = report_file.read_text()
                self.assertFalse(MARKER in report_text, "Report contains fixture text")
                self.assertFalse(str(root) in report_text, "Report contains a run path")
            report = corpus.read_json(run / "report.json", "report")
            self.assertTrue(report["method"]["frozenRosterVerified"])
            self.assertTrue(report["method"]["frozenProvenanceVerified"])
            self.assertEqual(report["method"]["evidencePolicy"], corpus.EVIDENCE_POLICY)
            self.assertEqual(report["allCases"]["cases"], len(cases))
            self.assertEqual(report["sourceExclusions"]["countsBySourceExclusion"]["sourceRootUnavailable"], 1)
            scored = [s for s in report["strata"] if s["scoringEvidence"] == "strict" and s["split"] == "evaluation"]
            self.assertEqual(len(scored), 1)
            strict_report = scored[0]
            self.assertEqual(strict_report["referenceQualification"], "routeInferredRecordedOutput")
            baseline_summary = strict_report["candidates"][corpus.BASELINE]
            self.assertEqual(baseline_summary["resolvedFamilies"], {"o200k": baseline_summary["coverage"]["ok"]})
            self.assertEqual(baseline_summary["baselineFallback"],
                             {"notCharacterFallback": baseline_summary["coverage"]["ok"]})
            pair = strict_report["pairsVersusBaseline"][AUTO]
            self.assertGreater(pair["comparison"]["sample"]["cases"], 0)
            self.assertTrue(pair["sparseEvidence"])
            self.assertTrue(pair["promotion"]["requiresIndependentOutputEvidence"])
            self.assertFalse(pair["promotion"]["promotionRecommended"])
            path.write_bytes(b"".join(line + b"\n" for line in data.splitlines()[:-1]))
            self.assertIn("incomplete case", self.command("report", "--run", run, expected=1))
            path.write_bytes(data)
            manifest_path = run / "manifest.json"
            manifest_path.chmod(0o600)
            policy = manifest["resultRoster"]["candidatePolicies"][AUTO]
            policy["families"].append("unlistedFamily")
            policy["provenance"].append("unlistedProvenance")
            corpus.write_json(manifest_path, manifest)
            self.assertIn("manifest has changed", self.command("report", "--run", run, expected=1))
            self.assertTrue(all(file.read_bytes() == original for file, original in reports.items()))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--exporter-test-bin", type=Path, required=True)
    parser.add_argument("--worker", type=Path, required=True)
    args = parser.parse_args()
    TokenizerBenchIntegration.exporter = args.exporter_test_bin.resolve(strict=True)
    TokenizerBenchIntegration.worker = args.worker.resolve(strict=True)
    unittest.main(argv=[sys.argv[0]], verbosity=2)
