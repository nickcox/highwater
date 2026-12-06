"""Corpus validation, private files and deterministic split assignment."""

import hashlib
import json
import os
import re
import stat
import tempfile
from collections import Counter, defaultdict
from contextlib import contextmanager
from pathlib import Path

from . import BenchError, SCHEMA_VERSION

TRIALS = {"inputGrowth", "output", "wholeContext", "textParity"}
EVIDENCE = {"strict", "diagnostic", "parity", "unverified"}
TARGET_FIELDS = ("provider", "model", "api")
CASE_FIELDS = ("schemaVersion", "caseId", "sessionId", "groupId", "trial", "target",
               "harness", "referenceTokens", "referenceKind", "evidence", "exclusions")
EVIDENCE_POLICY = "provider-usage-and-composition-v3"
PREVIOUS_EVIDENCE_POLICY = "provider-usage-and-composition-v2"
USAGE_EVIDENCE_POLICIES = (EVIDENCE_POLICY, PREVIOUS_EVIDENCE_POLICY)
LEGACY_EVIDENCE_POLICY = "provider-usage-legacy-v1"
EVIDENCE_FIELDS = ("evidencePolicy", "usageEvidence")
USAGE_STATES = {"recorded", "missing", "invalid", "invalidOrIncomplete", "placeholder"}
CALL_OUTCOMES = {"completedStopRecorded", "completionUnverified", "usagePlaceholder", "retriedCall",
                 "unsuccessfulCall", "compactionCall", "aggregatedCall"}
REASONING_STATES = {"zero", "positive", "missing", "invalid"}
OUTPUT_ACCOUNTING = {"includesReasoning", "excludesReasoning", "unknown"}
DIAGNOSTIC_CAVEATS = {
    "requestSettingsUnverified", "requestFramingUnverified", "incompleteSourceContext",
    "systemPromptUnverified", "toolLoadoutUnverified", "nonPositiveGrowth", "outputCompletenessUnverified",
}
OMISSION_CAVEATS = {
    "retainedReasoningCancellationUnverified", "retainedUnrecordedContextCancellationUnverified",
    "retainedPayloadCancellationUnverified", "wholeReasoningOmitted", "wholeUnrecordedContextOmitted",
}
TOKEN_MAX = (1 << 63) - 1
CODE = re.compile(r"[A-Za-z0-9_.:-]{1,128}\Z")
LABEL = re.compile(r"[A-Za-z0-9][A-Za-z0-9_.:+@-]{0,191}\Z")
BASELINE = "highwater-baseline"
MAPPING_CONFIDENCE = {"verified", "assumed", "forced", "generic"}
ROSTER_FIELDS = (*CASE_FIELDS, "split", "resamplingGroupId")
SPLIT_POLICY = "session-fork-copied-history-components-v3"
EXPORT_GROUPING_POLICY = "session-fork-copied-history-v3"
SOURCE_EXCLUSION_FIELDS = ("countsBySource", "countsBySourceExclusion", "countsByCaseExclusion")
BASELINE_METHODS = {"modelTokenizer", "apiSerializationEstimate", "characterHeuristic", "unavailable"}
BASELINE_FAMILY_FALLBACK = "unicode-scalar-div-4"


def require(condition, message):
    if not condition:
        raise BenchError(message)


def integer(value, lower=0, upper=TOKEN_MAX):
    return type(value) is int and lower <= value <= upper


def code(value):
    return isinstance(value, str) and CODE.fullmatch(value) is not None


def identity_allowlist(values):
    return (isinstance(values, list) and all(valid_label(value, namespaced=True) for value in values)
            and len(set(values)) == len(values))


def candidate_policy(candidate):
    return {"diagnosticOnly": candidate.get("diagnosticOnly", False),
            "mappingConfidence": candidate.get("mappingConfidence"),
            "families": sorted(candidate.get("families", [])),
            "provenance": sorted(candidate.get("provenance", []))}


def baseline_identity(case):
    metadata = case.get("metadata")
    fields = ("baselineFamily", "baselineMethod", "baselineFallback", "baselineProfile")
    default = {"family": None, "provenance": "frozen-highwater-export",
               "baselineMethod": None, "baselineFallback": None}
    if not isinstance(metadata, dict) or not any(field in metadata for field in fields):
        return default
    family, method, fallback, profile = [metadata.get(field) for field in fields]
    valid_profile = isinstance(profile, str) and re.fullmatch(r"profile-v1-[0-9a-f]{64}", profile)
    require(valid_profile and valid_label(family) and isinstance(method, str) and method in BASELINE_METHODS
            and type(fallback) is bool and fallback == (family == BASELINE_FAMILY_FALLBACK)
            and (not fallback or method in {"characterHeuristic", "apiSerializationEstimate"})
            and (method != "characterHeuristic" or fallback), "Invalid exported baseline identity.")
    return {"family": family, "provenance": profile, "baselineMethod": method, "baselineFallback": fallback}


def evidence_policy(obj):
    require("evidencePolicy" not in obj or obj["evidencePolicy"] in USAGE_EVIDENCE_POLICIES,
            "Incompatible evidence policy; use the matching benchmark version.")
    return obj.get("evidencePolicy", LEGACY_EVIDENCE_POLICY)


def case_fields(row):
    return {field: row[field] for field in (*CASE_FIELDS, *EVIDENCE_FIELDS) if field in row}


def valid_usage_evidence(row):
    if "evidencePolicy" not in row:
        return "usageEvidence" not in row
    if row["evidencePolicy"] not in USAGE_EVIDENCE_POLICIES or "usageEvidence" not in row:
        return False
    usage, trial = row["usageEvidence"], row["trial"]
    if trial == "textParity":
        return usage is None
    if not isinstance(usage, dict) or set(usage) != {"current", "preceding", "callOutcome", "outputAccounting", "reasoning"}:
        return False

    def one_of(value, choices):
        return isinstance(value, str) and value in choices

    output, growth = trial == "output", trial == "inputGrowth"
    fields_valid = (one_of(usage["current"], USAGE_STATES) and one_of(usage["callOutcome"], CALL_OUTCOMES)
            and (one_of(usage["preceding"], USAGE_STATES) if growth and usage["preceding"] is not None
                 else usage["preceding"] is None)
            and (one_of(usage["outputAccounting"], OUTPUT_ACCOUNTING) if output else usage["outputAccounting"] is None)
            and (one_of(usage["reasoning"], REASONING_STATES) if output or growth and usage["preceding"] is not None
                 else usage["reasoning"] is None)
            and (row["referenceTokens"] is None or usage["current"] == "recorded"
                 and (not growth or usage["preceding"] == "recorded")))
    if not fields_valid:
        return False
    if not composition_eligible(row):
        # V2 archives could retain an adjusted bucket even when output was unscorable.
        return (row["evidencePolicy"] != EVIDENCE_POLICY or not output
                or row["referenceKind"] == "reportedOutput")
    if usage["callOutcome"] not in {"completedStopRecorded", "completionUnverified"}:
        return False
    if not output:
        return row["evidence"] == "diagnostic"
    kinds = {("includesReasoning", "zero"): "reportedOutput",
             ("includesReasoning", "positive"): "reportedOutputMinusRecordedReasoning"}
    kind = ("reportedOutputExcludingReasoning" if usage["outputAccounting"] == "excludesReasoning"
            else kinds.get((usage["outputAccounting"], usage["reasoning"])))
    return (kind is not None and row["referenceKind"] == kind and integer(row["referenceTokens"], 1)
            and usage["callOutcome"] == "completedStopRecorded"
            and (row["evidence"] != "strict" or usage["reasoning"] == "zero"))


def composition_eligible(row):
    if row["referenceTokens"] is None or row["evidence"] == "unverified":
        return False
    if (row["trial"] == "textParity") != (row["evidence"] == "parity"):
        return False
    if not row["exclusions"]:
        return True
    allowed = DIAGNOSTIC_CAVEATS | OMISSION_CAVEATS if "evidencePolicy" in row else DIAGNOSTIC_CAVEATS
    return row["evidence"] == "diagnostic" and allowed.issuperset(row["exclusions"])


def roster_entry(row, *, baseline=None):
    entry = {**case_fields(row), **{field: row[field] for field in ROSTER_FIELDS}}
    if baseline is not None:
        entry["baseline"] = baseline
    return json_bytes(entry) + b"\n"


def source_exclusion_summary(obj):
    def counts(value):
        return isinstance(value, dict) and all(valid_label(key) and integer(count) for key, count in value.items())

    require(isinstance(obj, dict) and obj.keys() == set(SOURCE_EXCLUSION_FIELDS)
            and isinstance(obj["countsBySource"], dict)
            and all(valid_label(key) and counts(value) for key, value in obj["countsBySource"].items())
            and all(counts(obj[field]) for field in SOURCE_EXCLUSION_FIELDS[1:]),
            "Invalid frozen source exclusion counts.")
    return obj


def result_roster(manifest):
    inventory = manifest.get("inventory")
    count = inventory.get("cases") if isinstance(inventory, dict) else None
    names = manifest.get("candidates")
    roster = manifest.get("resultRoster")
    evidence_policy(manifest)
    require(manifest.get("splitPolicy") == SPLIT_POLICY,
            "Frozen split policy is incompatible; regenerate the export and inventory it in a new run.")
    require(integer(count) and isinstance(names, list) and names and names[0] == BASELINE
            and all(code(name) and valid_label(name) for name in names) and len(set(names)) == len(names)
            and integer(manifest.get("expectedResultRows"), count * len(names), count * len(names))
            and isinstance(roster, dict) and isinstance(roster.get("caseMetadataSha256"), str)
            and re.fullmatch(r"[0-9a-f]{64}", roster["caseMetadataSha256"])
            and isinstance(roster.get("baselineCaseMetadataSha256"), str)
            and re.fullmatch(r"[0-9a-f]{64}", roster["baselineCaseMetadataSha256"])
            and isinstance(roster.get("candidatePolicies"), dict)
            and roster["candidatePolicies"].keys() == set(names),
            "Frozen result roster is incompatible; inventory the corpus into a new run.")
    policies = roster["candidatePolicies"]
    require(all(isinstance(policy, dict) and policy.keys() == set(candidate_policy({}))
                and type(policy["diagnosticOnly"]) is bool
                and all(identity_allowlist(policy[field]) and (name == BASELINE or policy[field])
                        for field in ("families", "provenance"))
                and (policy["mappingConfidence"] is None or (isinstance(policy["mappingConfidence"], str)
                     and policy["mappingConfidence"] in MAPPING_CONFIDENCE)) for name, policy in policies.items())
            and policies[BASELINE] == candidate_policy({}), "Frozen candidate policies are incompatible.")
    return names, count, roster["caseMetadataSha256"], policies, roster["baselineCaseMetadataSha256"]


def utf8(value):
    return value.encode("utf-8", errors="strict")


def json_bytes(value):
    return utf8(json.dumps(value, ensure_ascii=False, allow_nan=False, sort_keys=True,
                           separators=(",", ":")))


def _unique_fields(pairs):
    fields = dict(pairs)
    if len(fields) != len(pairs):
        raise ValueError("duplicate field")
    return fields


def _reject_constant(_):
    raise ValueError("non-finite constant")


def decode_json(blob):
    return json.loads(blob.decode("utf-8"), object_pairs_hook=_unique_fields,
                      parse_constant=_reject_constant)


def read_json(path, label):
    try:
        return decode_json(path.read_bytes())
    except (OSError, ValueError, RecursionError):
        raise BenchError(f"Cannot read valid {label} JSON.") from None


def versioned(obj):
    return isinstance(obj, dict) and integer(obj.get("schemaVersion"), SCHEMA_VERSION, SCHEMA_VERSION)


def sha256(path):
    h = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def private_dir(path):
    require(not path.is_symlink() and path.is_dir() and
            path.stat().st_uid == os.getuid() and stat.S_IMODE(path.stat().st_mode) == 0o700,
            "Run or preparation directory must be owned by you and have mode 0700.")


def private_file(path):
    require(not path.is_symlink() and path.is_file() and path.stat().st_uid == os.getuid()
            and not path.stat().st_mode & 0o077,
            "A run file is missing, not a regular file, or not private.")


@contextmanager
def atomic_file(path, mode=0o600, *, fresh=False):
    fd, name = tempfile.mkstemp(prefix=".write-", dir=path.parent)
    tmp = Path(name)
    try:
        with os.fdopen(fd, "wb") as stream:
            yield stream
            stream.flush()
            os.fchmod(stream.fileno(), mode)
            os.fsync(stream.fileno())
        if fresh:
            # Do not replace a frozen file, even if a second invocation races us.
            os.link(tmp, path)
        else:
            os.replace(tmp, path)
    finally:
        tmp.unlink(missing_ok=True)


def write_json(path, value, *, frozen=False):
    with atomic_file(path, 0o400 if frozen else 0o600, fresh=frozen) as stream:
        stream.write(json_bytes(value) + b"\n")


def freeze_manifest(directory, manifest):
    path = directory / "manifest.json"
    with atomic_file(directory / "manifest.sha256", 0o400, fresh=True) as stream:
        stream.write(hashlib.sha256(json_bytes(manifest) + b"\n").hexdigest().encode("ascii") + b"\n")
    write_json(path, manifest, frozen=True)


def read_manifest(directory, kind):
    private_dir(directory)
    path = directory / "manifest.json"
    checksum = directory / "manifest.sha256"
    private_file(path)
    private_file(checksum)
    require(checksum.read_bytes() == sha256(path).encode("ascii") + b"\n",
            "Frozen manifest has changed; create a new directory instead.")
    manifest = read_json(path, "manifest")
    require(versioned(manifest) and manifest.get("kind") == kind,
            "Incompatible frozen manifest.")
    return manifest


def valid_label(value, *, nullable=False, namespaced=False):
    if value is None:
        return nullable
    if not isinstance(value, str) or len(value) > 192 or re.match(r"^[A-Za-z]:[/\\]", value):
        return False
    return all(LABEL.fullmatch(part) for part in (value.split("/") if namespaced else [value]))


def _validate_case(row, seen):
    if not versioned(row) or not all(field in row for field in CASE_FIELDS):
        return False
    ref = row["referenceTokens"]
    ids = [row[field] for field in ("caseId", "groupId", "sessionId")]
    if not all(code(value) for value in ids) or ids[0] in seen:
        return False
    target = row["target"]
    if (not isinstance(target, dict) or set(target) != set(TARGET_FIELDS)
            or not all(valid_label(value, nullable=True, namespaced=key == "model")
                       for key, value in target.items())):
        return False
    trial = row["trial"]
    evidence = row["evidence"]
    if (not isinstance(trial, str) or trial not in TRIALS or not isinstance(evidence, str)
            or evidence not in EVIDENCE or not valid_label(row["harness"])
            or not valid_label(row["referenceKind"]) or not isinstance(row["exclusions"], list)
            or not all(valid_label(reason) for reason in row["exclusions"])):
        return False
    if not valid_usage_evidence(row):
        return False
    if ref is not None and not integer(ref, -TOKEN_MAX - 1 if trial == "inputGrowth" else 0):
        return False
    parts = row.get("parts")
    if not isinstance(parts, list):
        return False
    for part in parts:
        if not isinstance(part, dict) or not {"id", "kind", "text", "baselineTokens"} <= part.keys():
            return False
        count = part["baselineTokens"]
        if (not code(part["id"]) or not code(part["kind"]) or not isinstance(part["text"], str)
                or (count is not None and not integer(count))):
            return False
        utf8(part["text"])
    seen.add(ids[0])
    return True


def iter_cases(path):
    seen = set()
    with path.open("rb") as stream:
        for number, line in enumerate(stream, 1):
            try:
                row = decode_json(line)
                if _validate_case(row, seen):
                    yield row
                    continue
            except (ValueError, RecursionError):
                pass
            raise BenchError(f"Invalid corpus case at line {number}.")


class _DisjointGroups:
    def __init__(self):
        self.parent = {}
        self.size = {}

    def add(self, item):
        if item not in self.parent:
            self.parent[item] = item
            self.size[item] = 1

    def root(self, item):
        while item != self.parent[item]:
            self.parent[item] = self.parent[self.parent[item]]
            item = self.parent[item]
        return item

    def join(self, left, right):
        left, right = self.root(left), self.root(right)
        if left != right:
            if self.size[left] < self.size[right]:
                left, right = right, left
            self.parent[right] = left
            self.size[left] += self.size[right]


def _rank(seed, component):
    return (hashlib.sha256(json_bytes([seed, component])).digest(), component)


def inventory_cases(path, seed, policy=LEGACY_EVIDENCE_POLICY):
    """Keep exporter history/lineage groups and all rows from each session together."""
    groups = _DisjointGroups()
    parity_texts = set()
    session_groups = {}
    targets = defaultdict(Counter)
    strata = Counter()
    reasons = Counter()
    for row in iter_cases(path):
        require(evidence_policy(row) == policy, "Corpus case evidence policy differs from the export manifest.")
        group = row["groupId"]
        groups.add(group)
        groups.join(group, session_groups.setdefault(row["sessionId"], group))
        target = tuple(row["target"][field] for field in TARGET_FIELDS)
        key = (target, row["harness"], row["trial"], row["evidence"],
               bool(row["parts"] and (
                   composition_eligible(row) if policy in USAGE_EVIDENCE_POLICIES
                   else not row["exclusions"] and row["referenceTokens"] is not None)))
        strata[key] += 1
        targets[group][target] += 1
        reasons.update(set(row["exclusions"]))
        if row["trial"] == "textParity":
            for part in row["parts"]:
                item = (target, part["kind"], hashlib.sha256(utf8(part["text"])).digest())
                require(item not in parity_texts, "Duplicate parity text within an exported target and part kind.")
                parity_texts.add(item)

    components = defaultdict(list)
    for group in groups.parent:
        components[groups.root(group)].append(group)
    by_target = defaultdict(list)
    for members in components.values():
        combined = Counter()
        for group in members:
            combined.update(targets[group])
        dominant = min(combined, key=lambda target: (-combined[target], json_bytes(target)))
        by_target[dominant].append(min(members))

    evaluation = set()
    remainders = []
    for members in by_target.values():
        ordered = sorted(members, key=lambda item: _rank(seed, item))
        count, remainder = divmod(3 * len(ordered), 10)
        evaluation.update(ordered[:count])
        if remainder:
            remainders.append((-remainder, _rank(seed, ordered[count])))
    # Largest remainders preserve the global 30% target without forcing every
    # sparse stratum to have a held-out component. One component stays in development.
    wanted = (3 * len(components) + 5) // 10
    evaluation.update(item for _, (_, item) in sorted(remainders)[:wanted - len(evaluation)])
    resampling = {group: canonical for members in components.values()
                  for canonical in [min(members)] for group in members}
    splits = {group: "evaluation" if canonical in evaluation else "development"
              for group, canonical in resampling.items()}
    summary = {
        "cases": sum(strata.values()), "sessions": len(session_groups), "groups": len(splits),
        "components": len(components), "evaluationComponents": len(evaluation),
        "largestComponentGroups": max(map(len, components.values()), default=0),
        "groupsBySplit": dict(Counter(splits.values())), "exclusions": dict(reasons),
        "strata": [{"target": dict(zip(TARGET_FIELDS, target)), "harness": harness,
                    "trial": trial, "evidence": evidence, "hasUnexcludedReferenceAndParts": eligible,
                    "cases": count}
                   for (target, harness, trial, evidence, eligible), count in
                   sorted(strata.items(), key=lambda entry: json_bytes(entry[0]))],
    }
    return splits, resampling, summary
