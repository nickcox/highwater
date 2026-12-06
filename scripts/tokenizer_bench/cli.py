"""Command line for an opt-in local tokenizer benchmark."""

import argparse
import hashlib
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

from . import BenchError
from .corpus import (BASELINE, EVIDENCE_POLICY, EXPORT_GROUPING_POLICY, SOURCE_EXCLUSION_FIELDS, SPLIT_POLICY,
                     USAGE_EVIDENCE_POLICIES,
                     atomic_file, baseline_identity, candidate_policy, evidence_policy, freeze_manifest, integer,
                     inventory_cases, iter_cases,
                     private_dir, private_file, read_json, require, roster_entry, sha256,
                     source_exclusion_summary, versioned, write_json)
from .runner import DEFAULT_TIMEOUT_MS, check_source_locations, prepare, run, verify_prepared

REPO = Path(__file__).resolve().parents[2]
OUTPUT_ROOT = REPO / "target/tokenizer-bench"
CATALOGUE = REPO / "tools/tokenizer-bench/catalogue.json"
EXPORT_TEST = "analysis::tokenizer_bench_export::export_tokenizer_bench_corpus"
VERIFY_TEST = "analysis::tokenizer_bench_export::verify_tokenizer_bench_corpus_blake3"
EXPORT_PATH_VARS = ("HOME", "USERPROFILE", "XDG_DATA_HOME", "XDG_CONFIG_HOME", "XDG_STATE_HOME", "APPDATA",
                    "LOCALAPPDATA", "CLAUDE_CONFIG_DIR", "CODEX_HOME", "COPILOT_HOME", "PI_CODING_AGENT_DIR",
                    "PI_CODING_AGENT_SESSION_DIR", "BB_PI_BRIDGE_SESSION_DIR")


def _managed(path):
    directory = path.resolve()
    require(directory.is_relative_to(OUTPUT_ROOT) and directory != OUTPUT_ROOT,
            "Choose a directory under this repository's ignored target/tokenizer-bench/ directory.")
    return directory


def _new_directory(path):
    require(not path.exists(), "Output directory already exists; choose a new one. Frozen runs are not refreshed.")
    path.mkdir(parents=True, mode=0o700)
    private_dir(path)


def _export_config(args, output):
    require(integer(args.seed, 0, (1 << 64) - 1), "Seed must be an unsigned 64-bit integer.")
    require(args.max_sessions is None or integer(args.max_sessions, 1), "maxSessions must be positive.")
    config = {"schemaVersion": 1, "evidencePolicy": EVIDENCE_POLICY, "outputDir": str(output), "seed": args.seed}
    if args.source_roots is not None:
        roots = read_json(args.source_roots, "source roots")
        require(isinstance(roots, dict) and roots and
                all(isinstance(paths, list) and paths and all(isinstance(p, str) and p and "\0" not in p
                                                              for p in paths) for paths in roots.values()),
                "Source roots must map production source IDs to non-empty arrays of paths.")
        base = args.source_roots.resolve().parent
        try:
            selected = {key: [base / Path(path).expanduser() for path in paths] for key, paths in roots.items()}
        except RuntimeError:
            raise BenchError("Cannot expand a home directory in the source selection.") from None
        # Pi stores the selected spelling in parentSession. Keep it for lineage; the
        # exporter still canonicalises admission, and isolation checks resolve separately.
        config["sourceRoots"] = {key: [str(path if key == "pi" else path.resolve()) for path in paths]
                                 for key, paths in selected.items()}
    if args.max_sessions is not None:
        config["maxSessions"] = args.max_sessions
    return config


def _call_exporter(binary, config):
    # The trusted first-party exporter can read normal production source locations, but
    # it does not need provider credentials or build tooling. Invoke a prebuilt binary.
    env = {name: os.environ[name] for name in EXPORT_PATH_VARS if name in os.environ}
    env["HIGHWATER_TOKENIZER_BENCH_CONFIG"] = str(config)
    env["RUST_BACKTRACE"] = "0"
    try:
        subprocess.run([str(binary), EXPORT_TEST, "--ignored", "--exact"], cwd=REPO, env=env,
                       stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                       check=True)
    except (OSError, subprocess.SubprocessError):
        raise BenchError("The private exporter failed. Check the fixture selection, permissions and exporter build.") from None


def _verify_export(binary, directory):
    env = {"HIGHWATER_TOKENIZER_BENCH_VERIFY_DIR": str(directory), "RUST_BACKTRACE": "0"}
    try:
        process = subprocess.run([str(binary), VERIFY_TEST, "--ignored", "--exact"], cwd=REPO, env=env,
                                 stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
                                 check=True)
    except (OSError, subprocess.SubprocessError):
        raise BenchError("Exporter corpus BLAKE3 verification failed; supply a matching, complete export.") from None
    require(f"test {VERIFY_TEST} ... ok".encode("ascii") in process.stdout.splitlines(),
            "The exporter binary did not run the BLAKE3 verifier; rebuild the Highwater test binary.")


def inventory(args):
    output = _managed(args.output)
    config = _export_config(args, output)
    binary = args.exporter_test_bin.resolve()
    require(binary.is_file() and os.access(binary, os.X_OK), "Exporter test executable is missing or not executable.")
    verifier_digest = sha256(binary)
    require(integer(args.worker_timeout_ms, 1, 600_000), "Worker timeout must be 1–600000 milliseconds.")
    prepared = None
    policies = {BASELINE: candidate_policy({})}
    if args.prepared is not None:
        location = _managed(args.prepared)
        if args.corpus_dir is not None:
            sources = [args.corpus_dir]
        elif "sourceRoots" in config:
            sources = [Path(path) for paths in config["sourceRoots"].values() for path in paths]
        else:
            sources = [Path(os.environ[name]).expanduser() for name in EXPORT_PATH_VARS if os.environ.get(name)]
        check_source_locations([output, *sources])
        policies.update({name: candidate_policy(entry) for name, entry in verify_prepared(location).items()})
        prepared = {"directory": os.path.relpath(location, output),
                    "manifestSha256": sha256(location / "manifest.json")}
    _new_directory(output)
    names = ("corpus.jsonl", "export-manifest.json")
    if args.corpus_dir is not None:
        require(args.source_roots is None and args.max_sessions is None,
                "Source selection is only available when invoking the exporter.")
        for name in names:
            source = args.corpus_dir / name
            require(not source.is_symlink() and source.is_file(), "The existing corpus export is incomplete.")
            digest = sha256(source)
            with source.open("rb") as reader, atomic_file(output / name, 0o400, fresh=True) as writer:
                shutil.copyfileobj(reader, writer)
            require(sha256(source) == digest == sha256(output / name),
                    "The existing corpus export changed during inventory.")
    else:
        config_path = output / "export-config.json"
        write_json(config_path, config, frozen=True)
        _call_exporter(binary, config_path)
    for name in names:
        private_file(output / name)
        (output / name).chmod(0o400)
    hashes = {name: sha256(output / name) for name in names}
    exported = read_json(output / "export-manifest.json", "exporter manifest")
    require(versioned(exported) and integer(exported.get("caseCount"))
            and exported.get("groupingPolicy") == EXPORT_GROUPING_POLICY,
            f"Exporter manifest must use schema v1 and lineage policy {EXPORT_GROUPING_POLICY}; "
            "regenerate the export with the current exporter.")
    policy = evidence_policy(exported)
    if args.corpus_dir is None:
        require(policy == config["evidencePolicy"], "Exporter evidence policy does not match the requested revision.")
    digest = exported.get("corpusBlake3")
    require(isinstance(digest, str) and re.fullmatch(r"[0-9a-f]{64}", digest),
            "Invalid exporter corpus BLAKE3 digest.")
    require(sha256(binary) == verifier_digest, "Exporter test binary changed during inventory.")
    _verify_export(binary, output)
    require(sha256(binary) == verifier_digest, "Exporter test binary changed during verification.")
    source_exclusions = source_exclusion_summary({field: exported.get(field) for field in SOURCE_EXCLUSION_FIELDS})
    corpus = output / "corpus.jsonl"
    splits, resampling, summary = inventory_cases(corpus, args.seed, policy)
    require(exported["caseCount"] == summary["cases"], "Exporter case count does not match the corpus.")
    roster, baseline_roster = hashlib.sha256(), hashlib.sha256()
    for case in iter_cases(corpus):
        group = case["groupId"]
        metadata = {**case, "split": splits[group], "resamplingGroupId": resampling[group]}
        roster.update(roster_entry(metadata))
        baseline_roster.update(roster_entry(metadata, baseline=baseline_identity(case)))
    require(all(sha256(output / name) == digest for name, digest in hashes.items()),
            "The corpus changed during inventory.")
    freeze_manifest(output, {"schemaVersion": 1, "kind": "tokenizerRun", "files": hashes,
                             **({"evidencePolicy": policy} if policy in USAGE_EVIDENCE_POLICIES else {}),
                             "prepared": prepared, "workerTimeoutMs": args.worker_timeout_ms,
                             "seed": args.seed, "splitPolicy": SPLIT_POLICY,
                             "exportVerification": {"corpusBlake3": digest, "verifierSha256": verifier_digest},
                             "sourceExclusions": source_exclusions,
                             "predictionProjection": "sum-of-fixed-projection-part-counts-v1",
                             "splits": splits, "resamplingGroups": resampling, "inventory": summary,
                             "candidates": list(policies), "expectedResultRows": summary["cases"] * len(policies),
                             "resultRoster": {"caseMetadataSha256": roster.hexdigest(),
                                              "baselineCaseMetadataSha256": baseline_roster.hexdigest(),
                                              "candidatePolicies": policies}})
    print(f"Frozen {summary['cases']} cases in {summary['components']} connected groups; "
          f"{summary['evaluationComponents']} evaluation groups.")
    if not summary["evaluationComponents"]:
        print("No independent evaluation split is available. Do not use this run for promotion decisions.")


def _parser():
    parser = argparse.ArgumentParser(
        description=__doc__,
        epilog="Preparing candidates requires macOS sandbox-exec and Apple Command Line Tools. "
               "Linux candidate runtime uses bubblewrap with user namespaces; Linux preparation is unavailable. "
               "Only prepare may download dependencies. Inventory, baseline-only runs and reports do not launch candidates.",
    )
    commands = parser.add_subparsers(dest="command", required=True)
    build = commands.add_parser("prepare", help="Build isolated candidates before exporting private data.")
    build.add_argument("--output", type=Path, required=True, help="New directory under target/tokenizer-bench/.")
    build.add_argument("--catalogue", type=Path, default=CATALOGUE)
    build.add_argument("--candidate", action="append", help="Candidate ID to build; repeat for multiple IDs.")
    scan = commands.add_parser("inventory", help="Freeze a private export and split assignments.")
    scan.add_argument("--output", type=Path, required=True, help="New directory under target/tokenizer-bench/.")
    scan.add_argument("--corpus-dir", type=Path, help="Import an existing export; otherwise invoke production discovery.")
    scan.add_argument("--exporter-test-bin", type=Path, required=True, help="Prebuilt trusted Highwater test binary from "
                      "cargo test --locked --bin highwater --no-run; verifies BLAKE3 and can export without rebuilding.")
    scan.add_argument("--source-roots", type=Path, help="JSON source ID to path array map. Relative paths are based on "
                      "this file's directory. Explicit Pi aliases are retained for lineage, not to authorise extra reads.")
    scan.add_argument("--max-sessions", type=int, help="Bound source export to at most this many sessions.")
    scan.add_argument("--seed", type=int, default=1, help="Seed for the split (and exporter if invoked).")
    scan.add_argument("--prepared", type=Path, help="Frozen preparation directory. Omit to run only the baseline.")
    scan.add_argument("--worker-timeout-ms", type=int, default=DEFAULT_TIMEOUT_MS)
    execute = commands.add_parser("run", help="Run exactly the corpus and candidates in the frozen manifest.")
    execute.add_argument("--manifest", type=Path, required=True)
    report = commands.add_parser("report", help="Regenerate aggregates from existing results; no live source reads.")
    report.add_argument("--run", type=Path, required=True)
    return parser


def main(argv=None):
    args = _parser().parse_args(argv)
    previous_umask = os.umask(0o077)
    try:
        if args.command == "prepare":
            directory = _managed(args.output)
            _new_directory(directory)
            catalogue = args.catalogue.resolve()
            require(catalogue.is_relative_to(CATALOGUE.parent),
                    "Prepare requires a public candidate catalogue in tools/tokenizer-bench/.")
            prepare(directory, catalogue, args.candidate)
            print("Prepared and froze candidate workers. No corpus was read.")
        elif args.command == "inventory":
            inventory(args)
        elif args.command == "run":
            require(args.manifest.name == "manifest.json" and not args.manifest.is_symlink(),
                    "Select the frozen run's manifest.json.")
            counters = run(_managed(args.manifest.parent))
            for candidate, counts in counters.items():
                print(f"{candidate}: {sum(counts.values())} cases, {counts.get('ok', 0)} counted.")
        elif args.command == "report":
            directory = _managed(args.run)
            private_dir(directory)
            private_file(directory / "results.jsonl")
            for suffix in ("json", "csv", "md"):
                require(not (directory / f"report.{suffix}").is_symlink(), "Report destination must not be a symlink.")
            from .report import ResultError, generate_report

            try:
                generate_report(directory, verify_frozen=True)
            except ResultError as error:
                raise BenchError(str(error)) from None
            print("Wrote local aggregate reports.")
    except BenchError as error:
        print(f"Tokenizer benchmark: {error}", file=sys.stderr)
        return 1
    except (OSError, ValueError, RecursionError):
        # These exceptions may contain a path or raw data. Never print them here.
        print("Tokenizer benchmark: local I/O or data validation failed; check files and permissions.", file=sys.stderr)
        return 1
    finally:
        os.umask(previous_umask)
    return 0
