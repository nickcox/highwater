"""Exercise built release workers with public and purpose-written data only."""

import hashlib
import json
from pathlib import Path
import random
import struct
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
CATALOGUE = json.loads((ROOT / "catalogue.json").read_bytes())
TABLE = {c["id"]: c for c in CATALOGUE["candidates"]}
PRIMARY = ROOT / "target/release/tokenizer-bench-worker"
EMPTY_TARGET = dict(provider=None, model=None, api=None)
OPENAI = dict(provider="openai", model="gpt-4o-2024-08-06", api="openai-responses")
CLAUDE = dict(provider="anthropic", model="claude-opus-5-5-20260921", api="anthropic-messages")
GOOGLE = dict(provider="google", model="gemini-3.1-pro-preview", api="google-generative-ai")
HF_TARGET = dict(provider="synthetic", model="three-colours", api="fixture")


def request(candidate, text, target=EMPTY_TARGET, **overrides):
    return dict(schemaVersion=1, requestId="test-01", candidate=candidate,
                target=target, text=text) | overrides


def frame(data):
    return struct.pack(">I", len(data)) + data


def replies(data):
    while data:
        size, = struct.unpack(">I", data[:4])
        assert len(data) >= size + 4
        yield json.loads(data[4:size + 4])
        data = data[size + 4:]


def run(exe, payload, *args):
    return subprocess.run([exe, *args], input=payload, capture_output=True,
                          cwd=ROOT, env={"LC_ALL": "C", "RAYON_NUM_THREADS": "1"}, timeout=90)


class Workers(unittest.TestCase):
    def exchange(self, exe, requests, *args):
        data = b"".join(frame(json.dumps(req, ensure_ascii=False).encode()) for req in requests)
        result = run(exe, data, *args)
        self.assertEqual(result.returncode, 0)
        self.assertEqual(result.stderr, b"")
        response = list(replies(result.stdout))
        self.assertEqual(len(response), len(requests))
        for req, out in zip(requests, response):
            self.assertEqual(out["requestId"], req["requestId"])
            self.assertEqual(out["schemaVersion"], 1)
        return response

    def test_catalogue_declared_profiles(self):
        self.assertEqual(len(TABLE), len(CATALOGUE["candidates"]))
        targets = {
            "tiktoken-openai-auto": OPENAI,
            "tiktoken-gpt6-o200k-assumed": OPENAI | {"model": "gpt-6.2-astra"},
            "tokwc-claude-auto": CLAUDE,
            "cortexkit-claude-auto": CLAUDE,
            "cortexkit-gemini3-gemma4-assumed": GOOGLE,
        }
        by_exe = {}
        for candidate, entry in TABLE.items():
            for path in entry["inputs"]:
                self.assertTrue((ROOT / path).is_file())
            if candidate == "hf-local":
                self.assertFalse(entry["enabled"])
                self.assertTrue(entry["requiredAssets"])
                continue
            if entry["mappingConfidence"] == "forced":
                self.assertTrue(entry["diagnosticOnly"])
                self.assertFalse(entry["enabled"])
            by_exe.setdefault(ROOT / entry["executable"], []).append(
                request(candidate, "a ꕯ🧪\x00\r\n  ", targets.get(candidate, EMPTY_TARGET)))
        for exe, requests in by_exe.items():
            for req, out in zip(requests, self.exchange(exe, requests)):
                with self.subTest(candidate=req["candidate"]):
                    self.assertEqual(out["status"], "ok")
                    self.assertGreaterEqual(out["tokens"], 0)
                    self.assertIn(out["family"], TABLE[req["candidate"]]["families"])
                    self.assertIn(out["provenance"], TABLE[req["candidate"]]["provenance"])

    def test_automatic_mappings_fail_closed(self):
        pairs = [
            ("tiktoken-openai-auto", OPENAI | {"model": "gpt-6.2-astra"}),
            ("tiktoken-openai-auto", OPENAI | {"model": "gpt-4o-unknown"}),
            ("tiktoken-openai-auto", OPENAI | {"provider": "gateway"}),
            ("tiktoken-openai-auto", OPENAI | {"api": None}),
            ("tiktoken-openai-auto", OPENAI | {"model": None}),
            ("tiktoken-gpt6-o200k-assumed", OPENAI | {"model": "gpt-6-future"}),
            ("tokwc-claude-auto", CLAUDE | {"model": "claude-opus-5-6"}),
            ("cortexkit-claude-auto", CLAUDE | {"model": "claude-haiku-5-5"}),
            ("cortexkit-claude-auto", CLAUDE | {"model": "unrelated-opus-9"}),
            ("cortexkit-gemini3-gemma4-assumed", GOOGLE | {"model": "gemini-2.5-pro"}),
            ("cortexkit-gemini3-gemma4-assumed", GOOGLE | {"model": "ipnext/avocado-5.17-v2"}),
        ]
        for candidate, target in pairs:
            exe = ROOT / TABLE[candidate]["executable"]
            out, = self.exchange(exe, [request(candidate, "a", target)])
            self.assertEqual(out["status"], "unsupported")
            self.assertEqual(out["errorCode"], "unsupported_target")
            self.assertIsNone(out["tokens"])

    def test_edge_text_and_timing(self):
        repeat = "{\"status\":\"OK\",\"文\":42}\n" * 4096
        rng = random.Random(2026)
        random_data = " ".join(f"{rng.getrandbits(64):016x}" for _ in range(4096))
        edge = ["", " " * 456, "\r\n", "e\u0301", "é", "漢字", "🧑🏽‍💻", "עברית العربية",
                "123456789" * 123, "fn f() { println!(\"ok\"); }", "{\"key\":\"\\n\"}",
                "<|endoftext|>", "\ue000\x00\x01\u2028\u2029", repeat, random_data]
        for candidate in ("tiktoken-openai-auto", "tokwc-claude-auto", "cortexkit-claude-auto", "tokenx-generic"):
            exe = ROOT / TABLE[candidate]["executable"]
            target = OPENAI if candidate.startswith("tiktoken") else CLAUDE
            responses = self.exchange(exe, [request(candidate, text, target, requestId=f"edge-{i}")
                                            for i, text in enumerate(edge + [edge[2]])])
            for out in responses:
                self.assertEqual(out["status"], "ok", out.get("errorCode"))
                self.assertGreaterEqual(out["countNs"], 0)
            self.assertEqual(responses[2]["tokens"], responses[-1]["tokens"])
            if candidate != "tokenx-generic":
                self.assertGreaterEqual(responses[0]["engineLoadNs"], 0)
                self.assertNotIn("engineLoadNs", responses[1])
            if candidate.startswith("tiktoken"):
                self.assertEqual(responses[0]["tokens"], 0)
                self.assertGreater(responses[11]["tokens"], 1)
                self.assertGreater(responses[12]["tokens"], 0)

    def test_frame_subtraction(self):
        # tokwc release tests measured 15 and 10 respectively with a single message frame.
        for candidate in ("tokwc-claude-v47-forced", "tokwc-claude-v5-forced"):
            out, = self.exchange(PRIMARY, [request(candidate, "hello, world")])
            self.assertEqual(out["tokens"], 4)
        exe = ROOT / TABLE["cortexkit-claude-auto"]["executable"]
        # Per upstream's content-count contract, empty v3 and v4.7 still have one boundary token.
        outputs = self.exchange(exe, [request(f"cortexkit-{family}-forced", "")
                                      for family in ("claude-v3", "claude-v47", "claude-v5")])
        self.assertEqual([out["tokens"] for out in outputs], [1, 1, 0])

    def test_protocol_failures_are_content_free(self):
        marker = b"synthetic-private-marker"
        candidate = "tokenx-generic"
        invalid_target = request(candidate, marker.decode(), {"model": None, "provider": None})
        for payload, code in [
            (b"\x00\x00", b"truncated_header"),
            (struct.pack(">I", len(marker) + 1) + marker, b"truncated_body"),
            (struct.pack(">I", CATALOGUE["maxFrameBytes"] + 1), b"oversized_frame"),
            (frame(marker), b"invalid_request_json"),
            (frame(json.dumps(invalid_target).encode()), b"invalid_request_json"),
            (frame(json.dumps(request(candidate, "BAD_UTF8")).encode().replace(b"BAD_UTF8", b"\xff")), b"invalid_request_json"),
            (frame(json.dumps(request(candidate, "text", requestId="bad id")).encode()), b"invalid_request_id"),
            (frame(b""), b"invalid_request_json"),
        ]:
            result = run(PRIMARY, payload)
            self.assertEqual((result.returncode, result.stdout, result.stderr), (2, b"", b"tokenizer_bench: " + code + b"\n"))
        out = self.exchange(PRIMARY, [request(candidate, "text", schemaVersion=2),
                                      request("missing-candidate", "text"),
                                      request(candidate, "text", OPENAI | {"api": "invalid\napi"}),
                                      request(candidate, "ok")])
        self.assertEqual([r["errorCode"] for r in out], ["unsupported_schema", "unknown_candidate", "invalid_request_fields", None])
        self.assertEqual([r["tokens"] for r in out[:3]], [None, None, None])

    def test_hf_local_only_and_checksum(self):
        exe = ROOT / TABLE["hf-local"]["executable"]
        with tempfile.TemporaryDirectory(dir=ROOT / "target") as directory:
            profile, asset = Path(directory) / "profile.json", Path(directory) / "tokenizer.json"
            args = (profile, asset)
            req = request("hf-local", "red red red", HF_TARGET)
            self.assertEqual(self.exchange(exe, [req], *args)[0]["errorCode"], "missing_asset")
            config = {"version": "1.0", "truncation": {"direction": "Right", "max_length": 2,
                      "strategy": "LongestFirst", "stride": 0}, "padding": {"strategy": {"Fixed": 9},
                      "direction": "Right", "pad_to_multiple_of": None, "pad_id": 0,
                      "pad_type_id": 0, "pad_token": "[UNK]"}, "normalizer": None,
                      "pre_tokenizer": {"type": "Whitespace"}, "post_processor": None,
                      "decoder": None, "model": {"type": "WordLevel", "vocab": {"[UNK]": 0,
                      "red": 1, "[CLS]": 2}, "unk_token": "[UNK]"}, "added_tokens": [{"id": 2,
                      "content": "[CLS]", "single_word": False, "lstrip": False, "rstrip": False,
                      "normalized": False, "special": True}]}
            asset.write_text(json.dumps(config), encoding="utf-8")
            digest = hashlib.sha256(asset.read_bytes()).hexdigest()
            p = dict(schemaVersion=1, target=HF_TARGET, upstream="synthetic fixture",
                     revision="f" * 40, sha256=digest, license="synthetic test only",
                     approvedForLocalBenchmark=True)
            profile.write_text(json.dumps(p), encoding="utf-8")
            out = self.exchange(exe, [req, req | {"text": "red"}, req | {"text": "[CLS]"},
                                      req | {"target": EMPTY_TARGET}], *args)
            self.assertEqual([r["tokens"] for r in out], [3, 1, 3, None])
            self.assertEqual(out[0]["provenance"], f"tokenizers@0.22.2/hf-local-v1/{'f' * 40}+{digest}")
            self.assertEqual(out[-1]["errorCode"], "unsupported_target")
            asset.write_bytes(asset.read_bytes() + b" ")
            self.assertEqual(self.exchange(exe, [req], *args)[0]["errorCode"], "asset_sha256_mismatch")
            profile.write_text(json.dumps(p | {"approvedForLocalBenchmark": False}), encoding="utf-8")
            self.assertEqual(self.exchange(exe, [req], *args)[0]["errorCode"], "invalid_asset_profile")


if __name__ == "__main__":
    unittest.main()
