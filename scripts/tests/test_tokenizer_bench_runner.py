"""Synthetic tests for tokenizer benchmark run management (no live source reads)."""

import contextlib
import hashlib
import io
import json
import os
import platform
import shutil
import socket
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

SCRIPTS = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(SCRIPTS))

from tokenizer_bench import BenchError
from tokenizer_bench import cli, corpus, runner

SECRET = "test-only confidential text"
EDGE = "  \r\n\0é e\u0301 \u2028漢字🙂\t  "
REAL_EXPORTER = os.environ.get("HIGHWATER_TOKENIZER_BENCH_TEST_EXPORTER")
FAKE_WORKER = r'''
import json, struct, sys, time

while header := sys.stdin.buffer.read(4):
    length = struct.unpack(">I", header)[0]
    request = json.loads(sys.stdin.buffer.read(length).decode("utf-8"))
    text = request["text"]
    r = dict(schemaVersion=1, requestId=request["requestId"], status="ok",
             tokens=len(text.encode("utf-8")), family="fake", provenance="fake@1",
             errorCode=None, countNs=4)
    if text == "bad-json":
        output = b"\xff"
    elif text == "oversized-frame":
        sys.stdout.buffer.write(struct.pack(">I", 2 ** 31))
        sys.stdout.buffer.flush()
        continue
    elif text == "missing-frame":
        break
    elif text == "truncated-frame":
        sys.stdout.buffer.write(struct.pack(">I", 20) + b"{")
        break
    elif text == "timeout":
        time.sleep(60)
        continue
    elif text == "blocked-write":
        time.sleep(60)
        continue
    elif text == "negative":
        r["tokens"] = -1
    elif text == "bool":
        r["tokens"] = True
    elif text == "huge-count":
        r["tokens"] = (1 << 63) - 1
    elif text == "wrong-id":
        r["requestId"] = "bad"
    elif text == "unsupported":
        r.update(status="unsupported", tokens=None, errorCode="test-only confidential text")
    elif text == "bad-error-count":
        r.update(status="error", tokens=0)
    elif text.startswith("echo:"):
        print(text[5:], file=sys.stderr)
        r["family"] = text[5:]
        r["provenance"] = text[5:]
    elif text == "alternate-family":
        r["family"] = "other-fake"
    if text != "bad-json":
        output = json.dumps(r).encode("utf-8")
    sys.stdout.buffer.write(struct.pack(">I", len(output)) + output)
    sys.stdout.buffer.flush()
'''


# Test double checks exact bytes using the standard library, so ordinary Python
# tests do not need Rust or a third-party module. The real verifier is run in the E2E fixture.
FAKE_VERIFIER = r'''
import hashlib, json, os, sys
from pathlib import Path
name = "analysis::tokenizer_bench_export::verify_tokenizer_bench_corpus_blake3"
assert sys.argv[1:] == [name, "--ignored", "--exact"]
assert "OPENAI_API_KEY" not in os.environ
assert "PI_CODING_AGENT_SESSION_DIR" not in os.environ
root = Path(os.environ["HIGHWATER_TOKENIZER_BENCH_VERIFY_DIR"])
manifest = json.loads((root / "export-manifest.json").read_bytes())
assert hashlib.sha256((root / "corpus.jsonl").read_bytes()).hexdigest() == manifest["corpusBlake3"]
print(f"test {name} ... ok")
'''

ISOLATION_PROBE = r'''
#include <arpa/inet.h>
#include <stdio.h>
#include <stdlib.h>
#include <sys/socket.h>
#include <unistd.h>
int main(int argc, char **argv) {
    if (argc != 5 || getenv("OPENAI_API_KEY") || getenv("ANTHROPIC_API_KEY") ||
        getenv("CARGO_REGISTRIES_CRATES_IO_TOKEN")) return 1;
    FILE *allowed = fopen(argv[1], "rb");
    if (!allowed || fgetc(allowed) == EOF) return 2;
    if (fopen(argv[2], "rb") || fopen(argv[3], "rb")) return 3;
    int port = atoi(argv[4]);
    if (port) {
        int fd = socket(AF_INET, SOCK_STREAM, 0);
        struct sockaddr_in addr = {0};
        addr.sin_family = AF_INET;
        addr.sin_port = htons(port);
        addr.sin_addr.s_addr = htonl(INADDR_LOOPBACK);
        if (fd >= 0 && connect(fd, (struct sockaddr *)&addr, sizeof addr) == 0) return 4;
    }
    return 0;
}
'''


def make_case(index, *texts, group=None, session=None, counts=None, evidence="strict"):
    return {"schemaVersion": 1, "caseId": f"c{index}", "sessionId": session or f"s{index}",
            "groupId": group or f"g{index}", "trial": "output",
            "target": {"provider": "test", "model": "synthetic", "api": None},
            "harness": "synthetic", "referenceTokens": len(texts), "referenceKind": "outputUsage",
            "evidence": evidence, "exclusions": [],
            "parts": [{"id": f"p{i}", "kind": "assistant", "text": text,
                       "baselineTokens": counts[i] if counts is not None else 1}
                      for i, text in enumerate(texts)]}


def write_pi_fixture(path, name, *, parent=None, model="gpt-4o", prompt=None):
    header = {"type": "session", "version": 3, "id": name, "cwd": "/public-tokenizer-fixture"}
    if parent is not None:
        header["parentSession"] = str(parent)
    rows = [header, {"type": "message", "id": f"{name}-user", "parentId": None, "message": {
        "role": "user", "content": [{"type": "text", "text": prompt or f"Synthetic prompt for {name}"}]}},
        {"type": "message", "id": f"{name}-reply", "parentId": f"{name}-user",
         "timestamp": "2026-01-01T00:00:00Z", "message": {
             "role": "assistant", "provider": "openai", "model": model, "api": "openai-completions",
             "stopReason": "stop", "content": [{"type": "text", "text": f"Synthetic reply for {name}"}],
             "usage": {"input": 15, "cacheRead": 0, "cacheWrite": 0, "output": 5, "reasoning": 0}}}]
    path.write_bytes(b"".join(corpus.json_bytes(row) + b"\n" for row in rows))
    return path


class RunTests(unittest.TestCase):
    def setUp(self):
        cli.OUTPUT_ROOT.mkdir(parents=True, exist_ok=True)
        self.temp = tempfile.TemporaryDirectory(prefix="task2-tests-", dir=cli.OUTPUT_ROOT)
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.fixture = self.root / "fixture"
        self.fixture.mkdir(mode=0o700)
        self.path = self.fixture / "corpus.jsonl"
        self.output = self.root / "run"
        self.worker_path = self.root / "worker.py"
        self.worker_path.write_text(FAKE_WORKER, encoding="utf-8")
        self.verifier = self.root / "fake-verifier"
        self.verifier.write_text(f"#!{sys.executable}\n" + FAKE_VERIFIER, encoding="utf-8")
        self.verifier.chmod(0o700)

    def fixtures(self, rows):
        rows = list(rows)
        self.path.write_bytes(b"".join(corpus.json_bytes(row) + b"\n" for row in rows))
        corpus.write_json(self.fixture / "export-manifest.json", {
            "schemaVersion": 1, "caseCount": len(rows), "groupingPolicy": corpus.EXPORT_GROUPING_POLICY,
            "corpusBlake3": hashlib.sha256(self.path.read_bytes()).hexdigest(),
            "countsBySource": {"pi": {"loaded": len(rows), "excluded": 2}},
            "countsBySourceExclusion": {"excluded": 2}, "countsByCaseExclusion": {},
            "privatePath": SECRET})

    def command(self, *args, expected=0):
        stdout, stderr = io.StringIO(), io.StringIO()
        with contextlib.redirect_stdout(stdout), contextlib.redirect_stderr(stderr):
            status = cli.main([str(arg) for arg in args])
        self.assertEqual(status, expected, stderr.getvalue())
        self.assertNotIn(SECRET, stdout.getvalue() + stderr.getvalue())
        return stdout.getvalue() + stderr.getvalue()

    def inventory(self, *args, expected=0):
        return self.command("inventory", "--corpus-dir", self.fixture, "--output", self.output,
                            "--exporter-test-bin", self.verifier, *args, expected=expected)

    def fake_worker(self, argv=None, timeout=1000):
        worker = runner.Worker(argv or [sys.executable, str(self.worker_path)], self.root, timeout)
        self.addCleanup(worker.close)
        return worker

    def prepared(self):
        output = self.root / "prepared"
        bundle = output / "bundle"
        output.mkdir(mode=0o700)
        bundle.mkdir(mode=0o700)
        (bundle / "worker").write_text(f"#!{sys.executable}\n" + FAKE_WORKER, encoding="utf-8")
        (bundle / "vocab").write_bytes(b"synthetic vocab")
        for name, mode in [("worker", 0o500), ("vocab", 0o400)]:
            (bundle / name).chmod(mode)
        self.candidate = {"id": "fake", "executable": "worker", "requiredAssets": ["vocab"],
                          "inputs": ["Cargo.toml", "Cargo.lock"], "provenance": ["fake@1"],
                          "families": ["fake", "other-fake"], "build": ["cargo", "build", "--locked", "--release"],
                          "mappingConfidence": "forced", "diagnosticOnly": True}
        catalogue = output / "catalogue.json"
        corpus.write_json(catalogue, {"schemaVersion": 1, "candidates": [self.candidate]}, frozen=True)
        corpus.freeze_manifest(output, {"schemaVersion": 1, "kind": "preparedWorkers",
                                        "catalogueSha256": corpus.sha256(catalogue),
                                        "isolationPolicy": runner.ISOLATION_POLICY,
                                        "platform": [platform.system(), platform.machine()],
                                        "candidates": [self.candidate], "artifacts": {
                                            name: corpus.sha256(bundle / name) for name in ("vocab", "worker")}})
        return output

    def results(self):
        data = (self.output / "results.jsonl").read_bytes()
        self.assertNotIn(SECRET.encode(), data)
        return [json.loads(line) for line in data.splitlines()]

    def test_history_and_session_links_survive_shared_boilerplate_without_text_join(self):
        rows = [make_case(1, "parent", "", group="b"), make_case(2, "fork", "", group="b", session="shared"),
                make_case(3, "copy", group="a", session="shared"),
                make_case(4, "copy", group="a"),
                *[make_case(i, "everywhere", "", evidence="unverified") for i in range(5, 24)]]
        self.fixtures(rows)
        first = corpus.inventory_cases(self.path, 12)
        self.fixtures(reversed(rows))
        self.assertEqual(first, corpus.inventory_cases(self.path, 12))
        splits, components, summary = first
        self.assertEqual({components[group] for group in "ab"}, {"a"})
        self.assertEqual(len({splits[group] for group in "ab"}), 1)
        self.assertEqual(len({components[f"g{i}"] for i in range(5, 24)}), 19)
        self.assertEqual(summary["components"], 20)
        self.assertEqual(summary["evaluationComponents"], 6)
        self.assertNotEqual(splits, corpus.inventory_cases(self.path, 13)[0])

    def test_collapsed_groups_stay_in_development(self):
        self.fixtures([make_case(i, "different" + str(i), group="explicit-relatives") for i in range(8)])
        self.assertIn("No independent evaluation split", self.inventory())
        manifest = corpus.read_manifest(self.output, "tokenizerRun")
        self.assertEqual(set(manifest["splits"].values()), {"development"})
        self.assertEqual(manifest["inventory"]["components"], 1)

    def test_reproducible_baseline_and_frozen_hashes(self):
        self.fixtures([make_case(0, SECRET, counts=[0]), make_case(1, "other", counts=[None]), make_case(2)])
        self.inventory()
        manifest = self.output / "manifest.json"
        first = manifest.read_bytes()
        self.command("run", "--manifest", manifest)
        rows = self.results()
        self.assertEqual([r["predictedTokens"] for r in rows], [0, None, None])
        self.assertEqual([r["errorCode"] for r in rows], [None, "missing_baseline_part", "no_parts"])
        self.inventory(expected=1)
        self.fixtures([])  # The frozen run no longer needs its original export.
        self.command("run", "--manifest", manifest)
        self.assertEqual(self.results(), rows)
        self.assertEqual(manifest.read_bytes(), first)
        self.assertEqual(self.output.stat().st_mode & 0o777, 0o700)
        for name in ("manifest.json", "manifest.sha256", "corpus.jsonl", "results.jsonl", "export-manifest.json"):
            self.assertEqual((self.output / name).stat().st_mode & 0o077, 0)
        path = self.output / "corpus.jsonl"
        path.chmod(0o600)
        path.write_bytes(b"")
        self.assertIn("changed", self.command("run", "--manifest", manifest, expected=1))
        self.assertEqual(self.results(), rows)
        manifest.chmod(0o600)
        manifest.write_bytes(first + b"\n")
        self.assertIn("manifest has changed", self.command("run", "--manifest", manifest, expected=1))

    def test_prebuilt_exporter_gets_private_fixture_config_and_no_credentials(self):
        roots = self.root / "roots.json"
        corpus.write_json(roots, {"pi": ["fixture"]})
        exporter = self.root / "fake-exporter"
        exporter.write_text(f"#!{sys.executable}\n" + r'''
import hashlib, json, os, sys
from pathlib import Path
if "HIGHWATER_TOKENIZER_BENCH_VERIFY_DIR" in os.environ:
''' + '\n'.join("    " + line for line in FAKE_VERIFIER.splitlines()) + r'''
    sys.exit(0)
assert sys.argv[1:] == ["analysis::tokenizer_bench_export::export_tokenizer_bench_corpus", "--ignored", "--exact"]
assert "OPENAI_API_KEY" not in os.environ
path = Path(os.environ["HIGHWATER_TOKENIZER_BENCH_CONFIG"])
assert os.environ["PI_CODING_AGENT_SESSION_DIR"] == str(path.parent.parent / "fixture")
assert path.stat().st_mode & 0o077 == 0
cfg = json.loads(path.read_bytes())
assert cfg == {"schemaVersion": 1, "evidencePolicy": "provider-usage-and-composition-v3",
               "outputDir": str(path.parent), "seed": 9, "maxSessions": 2,
               "sourceRoots": {"pi": [str(path.parent.parent / "fixture")]}}
assert path.parent.stat().st_mode & 0o777 == 0o700
(path.parent / "corpus.jsonl").write_bytes(b"")
(path.parent / "export-manifest.json").write_text(json.dumps(dict(schemaVersion=1,caseCount=0,
    groupingPolicy="session-fork-copied-history-v3", corpusBlake3=hashlib.sha256(b"").hexdigest(),
    evidencePolicy=cfg["evidencePolicy"], countsBySource={}, countsByCaseExclusion={}, countsBySourceExclusion={})))
print("test-only confidential text")
''', encoding="utf-8")
        exporter.chmod(0o700)
        with patch.dict(os.environ, {"OPENAI_API_KEY": SECRET, "PI_CODING_AGENT_SESSION_DIR": str(self.fixture)}):
            self.command("inventory", "--output", self.output, "--exporter-test-bin", exporter,
                         "--source-roots", roots, "--seed", 9, "--max-sessions", 2)
        self.assertEqual(corpus.read_manifest(self.output, "tokenizerRun")["expectedResultRows"], 0)

    def test_pi_selections_keep_only_the_original_absolute_path_spelling(self):
        actual = self.root / "actual"
        actual.mkdir()
        alias = self.root / "alias"
        alias.symlink_to(actual, target_is_directory=True)
        roots = self.root / "source-roots.json"
        corpus.write_json(roots, {"pi": ["alias/session.jsonl", "alias/../session.jsonl", str(alias)],
                                  "vscode-copilot": ["alias/session.jsonl"]})
        parsed = cli._parser().parse_args(["inventory", "--exporter-test-bin", str(self.verifier),
                                           "--source-roots", str(roots), "--output", str(self.output)])
        config = cli._export_config(parsed, self.output)
        self.assertEqual(config["sourceRoots"], {
            "pi": [str(alias / "session.jsonl"), str(alias / "../session.jsonl"), str(alias)],
            "vscode-copilot": [str(actual / "session.jsonl")],
        })
        self.assertEqual(set(config), {"schemaVersion", "evidencePolicy", "outputDir", "seed", "sourceRoots"})
        for malformed in ({"pi": []}, {"pi": "alias"}, {"pi": [None]}, {"pi": ["bad\0path"]}):
            with self.subTest(malformed=malformed):
                corpus.write_json(roots, malformed)
                with self.assertRaisesRegex(BenchError, "Source roots must map"):
                    cli._export_config(parsed, self.output)

    def test_pi_alias_does_not_bypass_canonical_private_overlap_check(self):
        prepared = self.prepared()
        exposed = self.root / "exposed-tree"
        exposed.mkdir()
        alias = self.root / "lexical-alias"
        alias.symlink_to(exposed, target_is_directory=True)
        roots = self.root / "source-roots.json"
        corpus.write_json(roots, {"pi": [alias.name]})
        with patch.object(runner.platform, "system", return_value="Darwin"), \
                patch.object(runner, "APPLE_BOOT_TREES", (exposed,)), \
                patch.object(runner, "_apple_build_trees", return_value=()):
            self.assertIn("overlap", self.command("inventory", "--exporter-test-bin", self.verifier,
                          "--source-roots", roots, "--prepared", prepared, "--output", self.output, expected=1))
        self.assertFalse(self.output.exists())

    @unittest.skipUnless(REAL_EXPORTER, "Set HIGHWATER_TOKENIZER_BENCH_TEST_EXPORTER to run the real exporter fixture.")
    def test_real_cli_preserves_admitted_pi_aliases_without_discovering_extra_parents(self):
        parent = write_pi_fixture(self.fixture / "parent.jsonl", "parent")
        explicit = self.root / "selected-parent.jsonl"
        explicit.symlink_to(parent)
        unselected = self.root / "unselected-parent.jsonl"
        unselected.symlink_to(parent)
        alias_child = write_pi_fixture(self.fixture / "alias-child.jsonl", "alias-child", parent=explicit)
        canonical_child = write_pi_fixture(self.fixture / "canonical-child.jsonl", "canonical-child", parent=parent)
        unselected_child = write_pi_fixture(self.fixture / "unselected-child.jsonl", "unselected-child", parent=unselected)
        outside = write_pi_fixture(self.fixture / "unselected.jsonl", "unselected")
        witness_one = write_pi_fixture(self.fixture / "witness-one.jsonl", "witness-one", parent=outside)
        witness_two = write_pi_fixture(self.fixture / "witness-two.jsonl", "witness-two", parent=outside)
        directory = self.fixture / "parent-directory"
        directory.mkdir()
        directory_alias = self.root / "selected-directory"
        directory_alias.symlink_to(directory, target_is_directory=True)
        dir_parent = write_pi_fixture(directory / "parent.jsonl", "dir-parent")
        dir_child = write_pi_fixture(self.fixture / "dir-child.jsonl", "dir-child", parent=directory_alias / dir_parent.name)
        roots = self.root / "source-roots.json"
        selections = [parent, explicit, alias_child, canonical_child, unselected_child,
                      witness_one, witness_two, directory_alias, dir_child]
        corpus.write_json(roots, {"pi": [str(path.relative_to(self.root)) for path in selections]})
        self.command("inventory", "--exporter-test-bin", REAL_EXPORTER, "--source-roots", roots,
                     "--output", self.output, "--seed", 9)
        manifest = corpus.read_manifest(self.output, "tokenizerRun")
        groups = {}
        for case in corpus.iter_cases(self.output / "corpus.jsonl"):
            if case["trial"] == "output" and case["parts"]:
                text = case["parts"][0]["text"]
                if text.startswith("Synthetic reply for "):
                    groups[text.removeprefix("Synthetic reply for ")] = case["groupId"]
        self.assertEqual(set(groups), {"parent", "alias-child", "canonical-child", "unselected-child",
                                       "witness-one", "witness-two", "dir-parent", "dir-child"})
        for relatives in (("parent", "alias-child", "canonical-child"), ("witness-one", "witness-two"),
                          ("dir-parent", "dir-child")):
            original = {groups[name] for name in relatives}
            self.assertEqual(len(original), 1)
            self.assertEqual(len({manifest["resamplingGroups"][group] for group in original}), 1)
            self.assertEqual(len({manifest["splits"][group] for group in original}), 1)
        self.assertEqual(manifest["inventory"]["sessions"], 8)
        self.assertEqual(manifest["inventory"]["components"], 4)
        self.assertNotEqual(groups["unselected-child"], groups["parent"])

    @unittest.skipUnless(REAL_EXPORTER, "Set HIGHWATER_TOKENIZER_BENCH_TEST_EXPORTER to run the real exporter fixture.")
    def test_real_cli_keeps_redacted_parity_coverage_without_duplicate_text(self):
        for name in ("redacted-one", "redacted-two"):
            write_pi_fixture(self.fixture / f"{name}.jsonl", name, model=f"invalid model label: {name}",
                             prompt="identical synthetic prompt")
        roots = self.root / "source-roots.json"
        corpus.write_json(roots, {"pi": [self.fixture.name]})
        self.command("inventory", "--exporter-test-bin", REAL_EXPORTER, "--source-roots", roots,
                     "--output", self.output)
        manifest = corpus.read_manifest(self.output, "tokenizerRun")
        parity = [case for case in corpus.iter_cases(self.output / "corpus.jsonl") if case["trial"] == "textParity"]
        self.assertEqual(manifest["inventory"]["sessions"], 2)
        self.assertTrue(parity)
        self.assertTrue(all(case["target"]["model"] is None and case["evidence"] == "unverified"
                            and case["referenceTokens"] is None and not case["parts"]
                            and "invalidTargetLabel" in case["exclusions"] for case in parity))

    def test_bad_case_counts_and_metadata_are_rejected_without_text(self):
        for counts in ([True], [-1], [2 ** 63]):
            with self.subTest(counts=counts):
                self.fixtures([make_case(0, SECRET, counts=counts)])
                with self.assertRaisesRegex(BenchError, r"^Invalid corpus case at line 1\.$"):
                    list(corpus.iter_cases(self.path))
        case = make_case(0, SECRET)
        self.fixtures([case, case])
        with self.assertRaisesRegex(BenchError, "line 2"):
            list(corpus.iter_cases(self.path))
        case.update(trial="inputGrowth", evidence="diagnostic", referenceTokens=-10)
        self.fixtures([case])
        self.assertEqual(next(corpus.iter_cases(self.path))["referenceTokens"], -10)

    def test_protocol_failures_do_not_produce_counts(self):
        worker = self.fake_worker(timeout=250)
        for text, expected in (("bad-json", "invalid_worker_json"), ("oversized-frame", "invalid_worker_frame_size"),
                               ("missing-frame", "worker_eof"), ("truncated-frame", "truncated_worker_frame"),
                               ("timeout", "worker_timeout"), ("negative", "invalid_worker_count"),
                               ("bool", "invalid_worker_count"), ("wrong-id", "invalid_worker_response"),
                               ("bad-error-count", "invalid_worker_count")):
            with self.subTest(text=text):
                self.assertEqual(worker.count("fake", {}, text), {"status": "error", "errorCode": expected})
                self.assertEqual(worker.count("fake", {}, EDGE)["tokens"], len(EDGE.encode("utf-8")))
        with patch.object(runner, "FRAME_LIMIT", 256):
            self.assertEqual(worker.count("fake", {}, "x" * 300)["errorCode"], "request_frame_too_large")
        self.assertEqual(worker.count("fake", {}, "unsupported")["errorCode"], "worker_unsupported")

    def test_timeout_includes_blocked_write(self):
        # This fixture never reads stdin, so the request exceeds pipe capacity.
        worker = self.fake_worker([sys.executable, "-c", "import time; time.sleep(60)"], timeout=100)
        self.assertEqual(worker.count("fake", {}, "x" * 500_000)["errorCode"], "worker_timeout")

    def test_full_roster_partial_failures_bad_provenance_and_changed_asset(self):
        prepared = self.prepared()
        self.fixtures([make_case(0, EDGE), make_case(1, "ok", "unsupported"),
                       make_case(2, "echo:" + SECRET), make_case(3, "huge-count", "huge-count"),
                       make_case(4), make_case(5, "ok", "alternate-family")])
        self.inventory("--prepared", prepared)
        manifest = self.output / "manifest.json"
        # The synthetic protocol script is used without isolation only in this test.
        # The native probe below exercises actual filesystem and network restrictions.
        with patch.object(runner, "_sandbox", return_value=[]):
            self.command("run", "--manifest", manifest)
            rows = self.results()
            frozen = corpus.read_manifest(self.output, "tokenizerRun")
            self.assertEqual(len(rows), frozen["expectedResultRows"])
            self.assertEqual({row["candidate"] for row in rows}, {"highwater-baseline", "fake"})
            candidates = [row for row in rows if row["candidate"] == "fake"]
            self.assertEqual([row["predictedTokens"] for row in candidates],
                             [len(EDGE.encode("utf-8")), None, None, None, None, None])
            self.assertEqual([row["errorCode"] for row in candidates], [None, "worker_unsupported",
                             "invalid_worker_metadata", "count_overflow", "no_parts", "mixed_worker_identity"])
            self.assertTrue(all(row["family"] is None and row["provenance"] is None for row in candidates[1:]))
            self.assertTrue(all(row["evidence"] == "strict" and row["diagnosticOnly"] for row in candidates))
            self.assertEqual(candidates[0]["family"], "fake")
            self.assertEqual(candidates[0]["provenance"], "fake@1")
            self.assertEqual(candidates[0]["countNs"], 4)
            self.assertEqual(candidates[0]["resamplingGroupId"], candidates[0]["groupId"])
            with patch.object(runner, "iter_cases", return_value=iter([])):
                self.assertIn("Incomplete result roster",
                              self.command("run", "--manifest", manifest, expected=1))
            self.assertEqual(self.results(), rows)
            asset = prepared / "bundle/vocab"
            asset.chmod(0o600)
            asset.write_bytes(b"changed")
            self.assertIn("asset has changed", self.command("run", "--manifest", manifest, expected=1))
            self.assertEqual(self.results(), rows)

    def test_export_manifest_count_must_match(self):
        self.fixtures([make_case(0, SECRET)])
        manifest = self.fixture / "export-manifest.json"
        corpus.write_json(manifest, dict(corpus.read_json(manifest, "fixture"), caseCount=2))
        self.assertIn("case count does not match", self.inventory(expected=1))
        self.assertFalse((self.output / "manifest.json").exists())

    def test_export_blake3_must_match_even_when_case_count_and_json_are_unchanged(self):
        self.fixtures([make_case(0, SECRET)])
        self.path.write_bytes(b" " + self.path.read_bytes())
        self.assertIn("BLAKE3 verification failed", self.inventory(expected=1))
        self.assertFalse((self.output / "manifest.json").exists())

    def test_rejects_old_lineage_policy_and_zero_test_verifier(self):
        self.fixtures([make_case(0, SECRET)])
        manifest = self.fixture / "export-manifest.json"
        corpus.write_json(manifest, dict(corpus.read_json(manifest, "fixture"),
                                         groupingPolicy="session-fork-copied-history-v2"))
        self.assertIn("lineage policy", self.inventory(expected=1))
        self.assertFalse((self.output / "manifest.json").exists())
        self.output = self.root / "second-run"
        self.fixtures([make_case(0, SECRET)])
        self.verifier.write_text("#!/bin/sh\nexit 0\n", encoding="utf-8")
        self.assertIn("did not run the BLAKE3 verifier", self.inventory(expected=1))
        self.assertFalse((self.output / "manifest.json").exists())

    def test_v2_frozen_run_requires_regeneration_for_run_and_report(self):
        self.fixtures([make_case(0, "public fixture")])
        self.inventory()
        self.command("run", "--manifest", self.output / "manifest.json")
        old = self.root / "v2-run"
        shutil.copytree(self.output, old)
        frozen = corpus.read_manifest(old, "tokenizerRun")
        for name in ("manifest.json", "manifest.sha256"):
            (old / name).unlink()
        corpus.freeze_manifest(old, dict(frozen, splitPolicy="session-fork-copied-history-components-v2"))
        self.assertIn("regenerate the export", self.command("run", "--manifest", old / "manifest.json", expected=1))
        self.assertIn("regenerate the export", self.command("report", "--run", old, expected=1))

    def test_duplicate_parity_text_is_not_reintroduced_by_import(self):
        rows = [dict(make_case(i, "same", evidence="parity"), trial="textParity") for i in range(2)]
        self.fixtures(rows)
        self.assertIn("Duplicate parity text", self.inventory(expected=1))
        self.assertFalse((self.output / "manifest.json").exists())

    def test_report_rejects_incomplete_or_changed_matrix_without_corpus_or_workers(self):
        prepared = self.prepared()
        cases = [make_case(i, f"{SECRET}-{i}") for i in range(5)]
        cases[0]["metadata"] = {"baselineFamily": "unicode-scalar-div-4", "baselineMethod": "apiSerializationEstimate",
                                "baselineFallback": True, "baselineProfile": "profile-v1-" + "a" * 64}
        self.fixtures(cases)
        self.inventory("--prepared", prepared)
        with patch.object(runner, "_sandbox", return_value=[]):
            self.command("run", "--manifest", self.output / "manifest.json")
        rows = self.results()
        for path in (self.output / "corpus.jsonl", self.output / "export-manifest.json",
                     prepared / "bundle/worker", prepared / "manifest.json"):
            path.unlink()
        results = self.output / "results.jsonl"
        report = self.output / "report.json"
        self.command("report", "--run", self.output)
        original = report.read_bytes()
        self.assertTrue(json.loads(original)["method"]["frozenRosterVerified"])
        self.assertEqual(rows[0]["family"], "unicode-scalar-div-4")
        self.assertTrue(rows[0]["baselineFallback"])
        first_case = rows[0]["caseId"]
        for corrupted, message in (
            ([r for r in rows if r["candidate"] != "fake"], "incomplete case"),
            ([r for r in rows if r["caseId"] != first_case], "incomplete case"),
            (rows[:-1], "incomplete case"),
            (rows[:-1] + [rows[-2]], "duplicate case and candidate"),
            ([dict(r, caseId="other") if r["caseId"] == first_case else r for r in rows], "case metadata"),
            ([dict(r, referenceTokens=51) if r["caseId"] == first_case else r for r in rows], "case metadata"),
            (rows[:-1] + [dict(rows[-1], candidate="other")], "unexpected candidate"),
            (rows[:-1] + [dict(rows[-1], diagnosticOnly=False)], "candidate policy"),
            (rows[:-1] + [dict(rows[-1], family="invented")], "result family"),
            ([dict(rows[0], provenance="profile-v1-" + "b" * 64), *rows[1:]], "baseline"),
        ):
            with self.subTest(message=message):
                results.write_bytes(b"".join(corpus.json_bytes(row) + b"\n" for row in corrupted))
                self.assertIn(message, self.command("report", "--run", self.output, expected=1))
                self.assertEqual(report.read_bytes(), original)

    def test_report_reads_results_not_corpus(self):
        self.fixtures([make_case(i, f"{SECRET}-{i}") for i in range(5)])
        self.inventory()
        self.command("run", "--manifest", self.output / "manifest.json")
        (self.output / "corpus.jsonl").unlink()
        self.command("report", "--run", self.output)
        for suffix in ("json", "md", "csv"):
            report = self.output / f"report.{suffix}"
            self.assertNotIn(SECRET, report.read_text())
            self.assertNotIn(str(self.root), report.read_text())
            self.assertEqual(report.stat().st_mode & 0o077, 0)

    def test_isolation_rejects_ancestor_descendant_and_symlink_overlap(self):
        exposed = self.root / "licensed-sdk"
        exposed.mkdir()
        alias = self.root / "alias"
        alias.symlink_to(exposed, target_is_directory=True)
        for path in (self.root, exposed / "nested", alias / "nested"):
            with self.subTest(path=path.name), self.assertRaisesRegex(BenchError, "overlap"):
                runner._reject_overlap([path], [exposed])
        runner._reject_overlap([self.root / "independent"], [exposed])

    def test_linux_build_fails_closed_and_runtime_mounts_files_only(self):
        with patch.object(runner.platform, "system", return_value="Linux"), patch.object(runner.shutil, "which",
                                                                                          return_value="/usr/bin/bwrap"):
            with self.assertRaisesRegex(BenchError, "not available on Linux"):
                runner._sandbox(self.root, build=True)
            with patch.object(runner, "_linux_runtime_files", return_value=[Path("/usr/bin/true")]):
                prefix = runner._sandbox(self.root)
        self.assertNotIn("--share-net", prefix)
        self.assertFalse({"/usr", "/usr/local", "/lib", "/lib64", "/etc"}.intersection(prefix))
        mounts = [(prefix[i + 1], prefix[i + 2]) for i, flag in enumerate(prefix) if flag == "--ro-bind"]
        self.assertEqual(mounts, [(str(Path("/usr/bin/true").resolve()), "/usr/bin/true"),
                                  (str(self.root), str(self.root))])

    def test_candidate_sandbox_blocks_previously_readable_public_prefix_sentinel(self):
        bundle = self.root / "bundle"
        bundle.mkdir()
        allowed = bundle / "allowed"
        allowed.write_text("public fixture")
        source = bundle / "probe.c"
        source.write_text(ISOLATION_PROBE)
        protected = self.root / "protected"
        protected.write_text(SECRET, encoding="utf-8")
        system = platform.system()
        sentinels = {"Darwin": ("/opt/homebrew/bin/brew", "/opt/homebrew/bin/python3"),
                     "Linux": ("/usr/share/doc/bash/copyright", "/usr/share/common-licenses/GPL-3")}
        sentinel = next((Path(name) for name in sentinels.get(system, ()) if Path(name).is_file()), None)
        if sentinel is None:
            self.skipTest("No public file found under the formerly broad sandbox prefix.")
        with sentinel.open("rb") as stream:
            self.assertTrue(stream.read(1))
        env = runner._clean_env(bundle)
        native = bundle / "probe"
        try:
            prefix = runner._sandbox(bundle, private_paths=(protected, sentinel))
            runner._probe(prefix, bundle)
            build_prefix = []
            if system == "Darwin":
                cargo, _ = runner._toolchain((1, 88, 0))
                build_env = runner._apple_build_env()
                compiler = build_env["CC"]
                env.update(build_env)
                build_prefix = runner._sandbox(bundle, build=True, toolchain=cargo.parent.parent,
                                               build_env=build_env, private_paths=(protected, sentinel))
            else:
                compiler = shutil.which("cc")
                if compiler is None:
                    self.skipTest("No local compiler for the public sandbox probe.")
        except BenchError as error:
            self.skipTest(str(error))
        subprocess.run(build_prefix + [compiler, str(source), "-o", str(native)], cwd=bundle, env=env, check=True)
        if build_prefix:
            # On macOS this is the same network-enabled profile that runs Cargo build scripts.
            subprocess.run(build_prefix + [str(native), str(allowed), str(protected), str(sentinel), "0"],
                           cwd=bundle, env=env, check=True)
        with socket.socket() as local, patch.dict(os.environ, {"OPENAI_API_KEY": SECRET,
                "ANTHROPIC_API_KEY": SECRET, "CARGO_REGISTRIES_CRATES_IO_TOKEN": SECRET}):
            local.bind(("127.0.0.1", 0))
            local.listen()
            port = local.getsockname()[1]
            subprocess.run(prefix + [str(native), str(allowed), str(protected), str(sentinel), str(port)],
                           cwd=bundle, env=runner._clean_env(bundle), check=True)

    def test_worker_isolation_failure_keeps_results_unpublished(self):
        prepared = self.prepared()
        self.fixtures([make_case(0, EDGE)])
        self.inventory("--prepared", prepared)
        with patch.object(runner, "_sandbox", side_effect=BenchError("isolation unavailable")):
            self.assertIn("isolation unavailable",
                          self.command("run", "--manifest", self.output / "manifest.json", expected=1))
        self.assertFalse((self.output / "results.jsonl").exists())


if __name__ == "__main__":
    unittest.main()
