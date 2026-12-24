#!/usr/bin/env python3
"""Build Highwater's price table from models.dev history and amendments.

Highwater embeds data/prices/prices.json and never downloads prices at runtime.
This script produces that file offline, from checkouts that are already downloaded:

    # Convert wakamex/model-prices' corrections into Highwater's amendment format.
    python3 scripts/update-prices.py import-amendments --model-prices ../model-prices

    # Replay models.dev's git history, apply every amendment, write prices.json.
    python3 scripts/update-prices.py build --models-dev ../models.dev

    # Fail if prices.json does not match what build would write.
    python3 scripts/update-prices.py build --models-dev ../models.dev --check

See data/prices/README.md for the formats and for why the data is shaped this way.
"""

from __future__ import annotations

import argparse
from bisect import bisect_right
from collections import Counter
from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone
from decimal import Decimal
import json
import math
import posixpath
from pathlib import Path
import re
import subprocess
import sys
import tomllib
from typing import Any, Iterator

REPOSITORY = Path(__file__).resolve().parent.parent
DATA = REPOSITORY / "data" / "prices"
MODELS_DEV_URL = "https://github.com/sst/models.dev"
MODEL_PRICES_URL = "https://github.com/wakamex/model-prices"
SCHEMA = 1
MAX_PRICE_LOSSES = 25

RATE_FIELDS = ("input", "output", "cache_read", "cache_write")
BASES = ("documented", "firstObserved")
BILLING = ("perToken", "subscription")
# models.dev lab IDs whose own API is listed under a different provider ID.
LAB_PROVIDERS = {"bytedance-seed": "volcengine", "stepfun": "stepfun-ai", "zhipuai": "zai"}
# Lower number wins when two amendments cover the same time. Within one file, the
# earlier amendment wins, as in model-prices. A file not listed here comes last.
PRECEDENCE = {
    "manual.toml": 0,
    "corrections.toml": 1,
    "research_corrections.toml": 2,
    "observed.json": 3,
}
EARLIEST = datetime.min.replace(tzinfo=timezone.utc)


class PriceDataError(Exception):
    pass


class InvalidInput(PriceDataError):
    """A fixed diagnostic that is safe to include in the refresh report."""


class ModelDataError(PriceDataError):
    def __init__(self, key, commit):
        super().__init__('invalid model price')
        self.key = key
        self.commit = commit


# Check the offset before fromisoformat can carry excess minutes into hours.
TIMESTAMP = re.compile(
    r"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)",
    re.ASCII,
)


def parse_time(value: str) -> datetime:
    if not isinstance(value, str) or not TIMESTAMP.fullmatch(value):
        raise InvalidInput("expected a timestamp with Z or a signed HH:MM offset (00:00 to 23:59)")
    try:
        return datetime.fromisoformat(value).astimezone(timezone.utc)
    except (ValueError, OverflowError) as error:
        raise InvalidInput("invalid date or time") from error


def format_time(value: datetime) -> str:
    return value.astimezone(timezone.utc).isoformat().replace("+00:00", "Z")


# ---------------------------------------------------------------------------
# Rates
# ---------------------------------------------------------------------------


def price_float(literal: str) -> float:
    """Keep normal float parsing, but never turn a non-zero literal into a free rate."""
    value = float(literal)
    if value == 0 and any(c in '123456789' for c in literal.lower().partition('e')[0]):
        raise InvalidInput('non-zero price or factor rounded to zero')
    return value


def _number(value: Any) -> float | None:
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        return None
    value = float(value)
    return value if math.isfinite(value) and value >= 0 else None


def _values(source: dict[str, Any]) -> dict[str, float]:
    found = {}
    for name in RATE_FIELDS:
        value = _number(source.get(name))
        if value is not None:
            found[name] = value
    return found


def rates_from_cost(cost: Any) -> dict[str, Any] | None:
    """Standard per-million rates and long-prompt tiers from a models.dev `[cost]` table.

    A table without both input and output rates is not a usable price.
    """
    if not isinstance(cost, dict):
        return None
    rates: dict[str, Any] = _values(cost)
    if "input" not in rates or "output" not in rates:
        return None
    tiers = []
    for tier in cost.get("tiers") or []:
        size = (tier.get("tier") or {}).get("size") if isinstance(tier, dict) else None
        values = _values(tier) if isinstance(tier, dict) else {}
        if isinstance(size, int) and values:
            tiers.append({"above": size, **values})
    legacy = cost.get("context_over_200k")
    if not tiers and isinstance(legacy, dict) and _values(legacy):
        tiers.append({"above": 200_000, **_values(legacy)})
    if tiers:
        rates["tiers"] = sorted(tiers, key=lambda tier: tier["above"])
    return rates


def _has_time(value: Any) -> bool:
    if isinstance(value, list):
        return any(map(_has_time, value))
    return isinstance(value, dict) and any(
        key in {"date", "utc_hours", "utc_days", "holiday"} or _has_time(child)
        for key, child in value.items())


def _cutover(when: dict) -> tuple[datetime, datetime | None] | None:
    """Recognise calendar days and a single UTC cutover, not recurring schedules."""
    try:
        if set(when) == {"date"} and isinstance(when["date"], dict) and len(when["date"]) == 1:
            op, day = next(iter(when["date"].items()))
            start = datetime.strptime(day, "%Y-%m-%d").replace(tzinfo=timezone.utc)
            tomorrow = start + timedelta(days=1)
            return {"lt": (EARLIEST, start), "lte": (EARLIEST, tomorrow),
                    "gte": (start, None), "gt": (tomorrow, None),
                    "equals": (start, tomorrow)}.get(op)
        # All days after (before) D, or D itself from (until) HH:MM.
        match when:
            case {"any": [days, {"date": {"equals": day}, "utc_hours": hours} as partial]}:
                if len(when) != 1 or not isinstance(hours, dict):
                    return None
                for op, hour in (("gt", "gte"), ("lt", "lt")):
                    clock = hours.get(hour)
                    if days == {"date": {op: day}} and partial == {
                            "date": {"equals": day}, "utc_hours": {hour: clock}}:
                        at = datetime.strptime(f"{day} {clock}", "%Y-%m-%d %H:%M")
                        at = at.replace(tzinfo=timezone.utc)
                        return (at, None) if op == "gt" else (EARLIEST, at)
    except (ValueError, TypeError, OverflowError):
        pass
    return None


def _window(when: dict) -> tuple[datetime, datetime | None] | None:
    if when.get("not") == {"batch": {"equals": True}}:
        when = {k: v for k, v in when.items() if k != "not"}
    # A bounded promotion has one inclusive start and one exclusive end.
    match when:
        case {"all": [dict() as first, dict() as second]} if len(when) == 1:
            lower, upper = _cutover(first), _cutover(second)
            if (lower and upper and lower[1] is None and upper[0] == EARLIEST
                    and upper[1] and lower[0] < upper[1]):
                return lower[0], upper[1]
            return None
    return _cutover(when)


@dataclass(frozen=True)
class Promotion:
    listed_until: datetime
    start: datetime
    end: datetime


def load_promotions(path: Path) -> dict[tuple[str, str], Promotion]:
    promotions = {}
    if not path.exists():
        return promotions
    for item in tomllib.loads(path.read_text(), parse_float=price_float).get("promotion", []):
        for name in ("provider", "source", "listed_until", "valid_until"):
            if not isinstance(item.get(name), str) or not item[name]:
                raise PriceDataError(f"{path}: promotion needs `{name}`")
        start = parse_time(item["valid_from"]) if "valid_from" in item else EARLIEST
        window = Promotion(parse_time(item["listed_until"]), start, parse_time(item["valid_until"]))
        models = item.get("models")
        if start >= window.end or not isinstance(models, list) or not models:
            raise PriceDataError(f"{path}: invalid promotion window or models")
        for model in models:
            key = item["provider"], model
            if key in promotions:
                raise PriceDataError(f"{path}: duplicate promotion for {key}")
            promotions[key] = window
    return promotions


def rates_from_v2_cost(cost: Any, at: datetime = EARLIEST, *, boundaries: set[datetime] | None = None,
                       unsupported: list[dict] | None = None, promotion: Promotion | None = None) -> dict[str, Any] | None:
    """Project standard per-million text token prices into the embedded format."""
    text = cost.get("text") if isinstance(cost, dict) else None
    if not isinstance(text, dict):
        return None

    def active_at(when: dict, *, multiplier: bool = False) -> bool:
        window = _window(when)
        if multiplier and promotion and window == (EARLIEST, promotion.listed_until):
            window = promotion.start, promotion.end
        if not window:
            if unsupported is not None:
                unsupported.append(when)
            return False
        start, end = window
        if boundaries is not None:
            boundaries.update(t for t in window if t and t != EARLIEST)
        return start <= at and (end is None or at < end)

    for side in (text.get("input"), text.get("output")):
        if (not isinstance(side, dict) or side.get("unit", "token") != "token"
                or _number(side.get("price")) is None):
            return None

    multipliers = []
    for rule in cost.get("multipliers") or []:
        when = rule.get("when") if isinstance(rule, dict) else None
        factor = rule.get("factor") if isinstance(rule, dict) else None
        if isinstance(factor, dict) and "text" not in factor:
            continue
        if isinstance(when, dict) and _has_time(when) and active_at(when, multiplier=True):
            multipliers.append(rule)

    def scaled(value: Any, *path: str) -> float | None:
        price = _number(value)
        if price is None:
            return None
        for rule in multipliers:
            factor = rule.get("factor")
            # A number scales a whole subtree. Missing branches are unchanged.
            for part in ("text", *path):
                if not isinstance(factor, dict):
                    break
                factor = factor.get(part, 1)
            if _number(factor) is not None:
                product = Decimal(str(price)) * Decimal(str(factor))
                price = float(product)
                if not math.isfinite(price) or (product and price == 0):
                    raise OverflowError('scaled price out of range')
            elif unsupported is not None:
                unsupported.append(rule)
        return price

    def fields(name: str, side: dict, supplied: dict) -> dict[str, float]:
        # Keep only fields explicitly supplied by the tier, but choose the
        # supported write path from the complete, merged side.
        values = {name: scaled(supplied.get("price"), name, "price")}
        cache = side.get("cache")
        changed = supplied.get("cache")
        if name == "input" and isinstance(cache, dict) and isinstance(changed, dict):
            values["cache_read"] = scaled(changed.get("read"), name, "cache", "read")
            # Like models.dev's v1 output, use the first TTL and fall back to explicit writes.
            for source, path in ((cache, ("write",)), (cache.get("explicit"), ("explicit", "write"))):
                write = source.get("write") if isinstance(source, dict) else None
                if isinstance(write, dict) and write:
                    ttl, write = next(iter(write.items()))
                    path = (*path, ttl)
                if _number(write) is not None:
                    selected = changed
                    for part in path:
                        selected = selected.get(part) if isinstance(selected, dict) else None
                    values["cache_write"] = scaled(selected, name, "cache", *path)
                    break
        return _values(values)

    changes = []
    for name in ("input", "output"):
        side = text[name]
        overrides = side.get("overrides")
        if not isinstance(overrides, list):
            continue
        for override in overrides:
            when = override.get("when") if isinstance(override, dict) else None
            if isinstance(when, dict) and _has_time(when):
                if active_at(when):
                    changes.append((0, name, override))
                continue
            if not isinstance(when, dict) or set(when) != {"context"}:
                continue
            context = when["context"]
            if not isinstance(context, dict) or len(context) != 1:
                continue
            op, count = next(iter(context.items()))
            if op in {"gt", "gte"} and type(count) is int and count >= 0:
                changes.append((count + (op == "gt"), name, override))

    # Merge nested prices before selecting a write lifetime. Each tier must
    # include earlier changes because the runtime selects just one tier.
    tiers = []
    base: dict[str, Any] = {}
    previous = {}
    for start in sorted({0, *(boundary for boundary, _, _ in changes)}):
        overrides = {"input": {}, "output": {}}
        sides = dict(text)
        for boundary, name, override in changes:
            if boundary <= start:
                sides[name] = _merge(sides[name], override)
                overrides[name] = _merge(overrides[name], override)
        active = {}
        for name, supplied in overrides.items():
            side = sides[name]
            if start == 0:
                base.update(fields(name, side, side))
            active.update(fields(name, side, supplied))
        if start and active != previous:
            tiers.append({"above": start - 1, **active})
        previous = active
    if tiers:
        base["tiers"] = tiers
    return base


def rates_from_amendment(item: dict[str, Any], where: str) -> dict[str, Any]:
    rates: dict[str, Any] = _values(item)
    if "input" not in rates or "output" not in rates:
        raise PriceDataError(f"{where}: input and output rates are required")
    tiers = []
    for tier in item.get("tiers") or []:
        if not isinstance(tier, dict) or not isinstance(tier.get("above"), int):
            raise PriceDataError(f"{where}: each tier needs an integer `above`")
        tiers.append({"above": tier["above"], **_values(tier)})
    if tiers:
        rates["tiers"] = sorted(tiers, key=lambda tier: tier["above"])
    return rates


def output_rates(rates: dict[str, Any] | None) -> dict[str, Any] | None:
    """Rates as prices.json stores them, with camelCase names."""
    if rates is None:
        return None

    def converted(values: dict[str, Any]) -> dict[str, Any]:
        names = {"cache_read": "cacheRead", "cache_write": "cacheWrite"}
        return {names.get(key, key): value for key, value in values.items() if key != "tiers"}

    stored = converted(rates)
    if rates.get("tiers"):
        stored["tiers"] = [converted(tier) for tier in rates["tiers"]]
    return stored


# ---------------------------------------------------------------------------
# models.dev history
# ---------------------------------------------------------------------------


@dataclass
class Entry:
    start: datetime
    commit: str
    rates: dict[str, Any] | None
    link: tuple[str, str] | None = None
    fallback: Entry | None = None


def _dated_change(previous: dict, before: dict, after: dict) -> dict:
    """Apply only the fields that change at a late boundary, at each prompt size."""
    if previous == before or previous == after:
        return after

    def rows(rates):
        base = _values(rates)
        result = {-1: base, **{tier["above"]: base | _values(tier) for tier in rates.get("tiers", [])}}
        # The runtime first checks tier and standard cache prices, then uses
        # this prompt's input price. Resolve each tier before filling the base.
        for row in result.values():
            row.setdefault("cache_read", row["input"])
            row.setdefault("cache_write", row["input"])
        return result

    old, left, right = map(rows, (previous, before, after))
    base = {}
    tiers = []
    last = None
    for threshold in sorted(old.keys() | left.keys() | right.keys()):
        current, start, end = (table[max(t for t in table if t <= threshold)]
                               for table in (old, left, right))
        row = {name: current[name] if start[name] == end[name] else end[name] for name in RATE_FIELDS}
        if threshold == -1:
            base = {k: v for k, v in row.items() if k in ("input", "output") or v != row["input"]}
        elif row != last:
            # Store a tier cache price only if omitting it would change the cost.
            overrides = {k: v for k, v in row.items() if base.get(k, row["input"]) != v}
            tiers.append({"above": threshold, **overrides})
        last = row
    if tiers:
        base["tiers"] = tiers
    return base


@dataclass
class Listing:
    """One models.dev model file's price history."""

    entries: list[Entry] = field(default_factory=list)
    canonical: str | None = None
    deprecated: bool = False

    def _cancel_from(self, start: datetime) -> None:
        while self.entries and self.entries[-1].start >= start:
            self.entries.pop()

    def add(self, start: datetime, commit: str, rates: dict[str, Any] | None,
            link: tuple[str, str] | None = None) -> None:
        self._cancel_from(start)
        if self.entries and self.entries[-1].rates == rates and self.entries[-1].link == link:
            return
        self.entries.append(Entry(start, commit, rates, link))

    def add_v2(self, start: datetime, commit: str, cost: Any, warnings: list,
               promotion: Promotion | None = None) -> None:
        # Only earlier periods can limit how far a late offer applies. Discard
        # the old schedule, including any change due at this commit, first.
        self._cancel_from(start)
        boundaries = set()
        rates = rates_from_v2_cost(cost, start, boundaries=boundaries, unsupported=warnings,
                                   promotion=promotion)
        for at in sorted(boundaries | {start}):
            after = rates if at == start else rates_from_v2_cost(cost, at, unsupported=warnings,
                                                                 promotion=promotion)
            fallback = None
            if at in boundaries and at <= start:
                before = rates_from_v2_cost(cost, at - timedelta(microseconds=1), promotion=promotion)
                if before != after and before and after:
                    # An offer can predate the first file listing its standard rates.
                    # The standard price is a fallback, not evidence of a listing.
                    # Ignore an initial placeholder, but not a link or a gap
                    # following a real listing. Keep the placeholder in history.
                    prior = self.entries
                    if prior and prior[0].rates is None and prior[0].link is None:
                        prior = prior[1:]
                    if not prior:
                        fallback = Entry(EARLIEST, commit, before)
                    elif len(prior) == 1 and prior[0].rates == before and at <= prior[0].start:
                        fallback = self.entries.pop()
                    elif at < start:
                        previous = self.entries[-1]
                        if previous.rates is None or at <= previous.start:
                            continue
                        after = _dated_change(previous.rates, before, after)
                elif at < start:
                    continue
            self.add(at, commit, after)
            if fallback:
                self.entries[-1].fallback = fallback


def git(repo: Path, *args: str) -> str:
    return subprocess.run(
        ["git", "-C", str(repo), *args], check=True, capture_output=True, text=True
    ).stdout


def _changes(repo: Path) -> Iterator[tuple[str, datetime, list[tuple[str, str, str]]]]:
    """Yield each first-parent change with its new Git mode, object ID and path."""
    log = git(
        repo, "log", "--reverse", "--first-parent", "--diff-merges=first-parent",
        "--no-renames", "--raw", "--no-abbrev", "-z", "--format=%H %cI", "--", "providers",
    )
    commit, committed_at, files = "", EARLIEST, []
    records = iter(log.split("\0"))
    for record in records:
        record = record.lstrip("\n")
        if not record:
            continue
        if not record.startswith(":"):
            if files:
                yield commit, committed_at, files
            commit, stamp = record.split(" ", 1)
            committed_at, files = parse_time(stamp), []
            continue
        # With renames off, each raw header has exactly one NUL-delimited path.
        _, mode, _, oid, _ = record.split()
        path = next(records)
        parts = path.split("/")
        if (path.endswith(".toml") and len(parts) >= 4
                and parts[0] == "providers" and parts[2] == "models"):
            if not path.isprintable() or mode not in {"000000", "100644", "100755", "120000"}:
                raise InvalidInput('unsafe model path or Git mode')
            files.append((mode, oid, path))
    if files:
        yield commit, committed_at, files


def _read_blobs(repo: Path, specs: list[str]) -> list[bytes]:
    process = subprocess.run(
        ["git", "-C", str(repo), "cat-file", "--batch"],
        input="".join(f"{spec}\n" for spec in specs).encode(),
        check=True, capture_output=True,
    )
    output, offset, blobs = process.stdout, 0, []
    for _ in specs:
        end = output.index(b"\n", offset)
        header = output[offset:end].split()
        offset = end + 1
        if len(header) != 3 or header[1] != b"blob":
            raise PriceDataError('missing model blob')
        size = int(header[2])
        blobs.append(output[offset:offset + size])
        offset += size + 1
    return blobs


def _link_target(path: str, blob: bytes) -> tuple[str, str] | None:
    """Resolve only a Git symlink's relative path, never a filesystem path."""
    target = blob.decode(errors='surrogateescape')
    if not target.isprintable() or not target.endswith('.toml') or posixpath.isabs(target):
        return None
    linked = posixpath.normpath(posixpath.join(posixpath.dirname(path), target))
    parts = linked.split('/')
    if len(parts) < 4 or parts[0] != 'providers' or parts[2] != 'models' or parts[-1] == '.toml':
        return None
    return _key(linked)


def _key(path: str) -> tuple[str, str]:
    _, provider, _, *model = path.removesuffix(".toml").split("/")
    return provider, "/".join(model)


def _merge(base: dict[str, Any], overrides: dict[str, Any]) -> dict[str, Any]:
    merged = dict(base)
    for key, value in overrides.items():
        if isinstance(value, dict) and isinstance(merged.get(key), dict):
            merged[key] = _merge(merged[key], value)
        else:
            merged[key] = value
    return merged


def _omit(document: dict[str, Any], paths: list[str]) -> dict[str, Any]:
    document = json.loads(json.dumps(document))
    for path in paths:
        parts, current = path.split("."), document
        for part in parts[:-1]:
            current = current.get(part) if isinstance(current, dict) else None
        if isinstance(current, dict):
            current.pop(parts[-1], None)
    return document


def read_history(repo: Path, diagnostics: set[str] | None = None,
                 promotions: dict[tuple[str, str], Promotion] | None = None, *,
                 validate=None) -> dict[tuple[str, str], Listing]:
    """Replay every models.dev model file change on the first-parent history.

    Files written with `[extends]` (used by some providers, including GitHub Copilot,
    from late May to early June 2026) take the extended file's fields at the same
    commit, and change again whenever the extended file changes.
    """
    changes = list(_changes(repo))
    blobs = iter(_read_blobs(repo, [
        oid for _, _, files in changes for mode, oid, _ in files if mode != "000000"
    ]))
    listings: dict[tuple[str, str], Listing] = {}
    documents: dict[tuple[str, str], dict[str, Any]] = {}
    extends: dict[tuple[str, str], dict[str, Any]] = {}
    links: dict[tuple[str, str], tuple[str, str]] = {}

    def resolved(key: tuple[str, str], seen: frozenset = frozenset()) -> dict[str, Any] | None:
        if key in seen:
            return None
        if key in links:
            return resolved(links[key], seen | {key})
        if key in extends:
            config = extends[key]["extends"]
            source = config.get("from", "")
            target = tuple(source.split("/", 1)) if "/" in source else None
            if target is None or target in seen:
                return None
            base = resolved(target, seen | {key})
            if base is None:
                return None
            overrides = {name: value for name, value in extends[key].items() if name != "extends"}
            return _omit(_merge(base, overrides), config.get("omit") or [])
        return documents.get(key)

    def check(document, key, commit, blob=None):
        if validate:
            try:
                validate(document, blob)
            except (ValueError, KeyError, TypeError, AttributeError, OverflowError) as error:
                raise ModelDataError(key, commit) from error

    for commit, committed_at, files in changes:
        touched: set[tuple[str, str]] = set()
        for mode, _, path in files:
            key = _key(path)
            touched.add(key)
            listing = listings.setdefault(key, Listing())
            documents.pop(key, None)
            extends.pop(key, None)
            links.pop(key, None)
            if mode == "000000":  # deleted
                continue
            blob = next(blobs)
            if mode == "120000":
                link = _link_target(path, blob)
                if validate and not link:
                    raise ModelDataError(key, commit) from InvalidInput('invalid model symlink target')
                if link:
                    links[key] = link
                listing.canonical = None
                listing.add(committed_at, commit[:12], None, link)
                continue
            try:
                document = tomllib.loads(blob.decode(), parse_float=price_float)
            except InvalidInput as error:
                raise ModelDataError(key, commit) from error
            except (tomllib.TOMLDecodeError, UnicodeDecodeError):
                document = None
            check(document, key, commit, blob)
            if document is None:
                listing.add(committed_at, commit[:12], None)
                continue
            if isinstance(document.get("extends"), dict):
                extends[key] = document
                listing.canonical = document["extends"].get("from")
            else:
                documents[key] = document
                base = document.get("base_model")
                listing.canonical = base if isinstance(base, str) else None
            listing.deprecated = document.get("status") == "deprecated"
        # Re-resolve every file whose own content or extended file changed in this commit.
        if extends:
            dependencies = {key: tuple(doc["extends"].get("from", "").split("/", 1))
                            for key, doc in extends.items()}
            dependencies.update(links)
            while dependants := {key for key, target in dependencies.items() if target in touched} - touched:
                touched.update(dependants)
        for key in sorted(touched):
            if key in documents or key in extends:
                document = resolved(key)
                # A child can inherit its schema, including on a later parent change.
                if key in extends and document is not None:
                    check(document, key, commit)
                cost = document.get("cost") if document else None
                if document and document.get("schema") == 2:
                    warnings = []
                    try:
                        listings[key].add_v2(committed_at, commit[:12], cost, warnings,
                                             promotions.get(key) if promotions else None)
                    except OverflowError as error:
                        raise ModelDataError(key, commit) from error
                    if diagnostics is not None:
                        for rule in warnings:
                            diagnostics.add(f"{'/'.join(key)}: unsupported time condition {rule!r}")
                else:
                    listings[key].add(committed_at, commit[:12], rates_from_cost(cost))
    return listings


# ---------------------------------------------------------------------------
# Amendments
# ---------------------------------------------------------------------------


@dataclass
class Amendment:
    provider: str
    model: str
    start: datetime
    end: datetime | None
    rates: dict[str, Any]
    source: str
    basis: str
    file: str
    replaces: dict[str, float] | None = None
    until_listed: bool = False

    @property
    def precedence(self) -> int:
        return PRECEDENCE.get(self.file, len(PRECEDENCE))


def load_amendments(path: Path) -> list[Amendment]:
    document = tomllib.loads(path.read_text(), parse_float=price_float)
    found = []
    for index, item in enumerate(document.get("amendment", [])):
        where = f"{path.name} amendment {index + 1}"
        for name in ("provider", "model", "valid_from", "source", "basis"):
            if not isinstance(item.get(name), str) or not item[name]:
                raise PriceDataError(f"{where}: `{name}` is required")
        if item["basis"] not in BASES:
            raise PriceDataError(f"{where}: `basis` must be one of {', '.join(BASES)}")
        start = parse_time(item["valid_from"])
        end = parse_time(item["valid_until"]) if "valid_until" in item else None
        if end is not None and end <= start:
            raise PriceDataError(f"{where}: `valid_until` must be after `valid_from`")
        replaces = item.get("replaces")
        until_listed = item.get("until_listed", False) is True
        if end is None and not replaces and not until_listed:
            raise PriceDataError(
                f"{where}: an amendment without `valid_until` needs `replaces` or `until_listed`")
        if replaces is not None and (not isinstance(replaces, dict) or not _values(replaces)):
            raise PriceDataError(f"{where}: `replaces` must list rates")
        file = item.get("origin", "").rsplit("/", 1)[-1] if path.name != "manual.toml" else ""
        found.append(Amendment(
            provider=item["provider"], model=item["model"], start=start, end=end,
            rates=rates_from_amendment(item, where), source=item["source"],
            basis=item["basis"], file=file or path.name,
            replaces=_values(replaces) if replaces else None, until_listed=until_listed,
        ))
    return found


def _toml_value(value: Any) -> str:
    if isinstance(value, bool):
        return "true" if value else "false"
    if isinstance(value, int):
        return str(value)
    if isinstance(value, float):
        return repr(value)
    if isinstance(value, str):
        return json.dumps(value, ensure_ascii=False)
    if isinstance(value, list):
        return "[" + ", ".join(_toml_value(item) for item in value) + "]"
    if isinstance(value, dict):
        return "{ " + ", ".join(f"{key} = {_toml_value(item)}" for key, item in value.items()) + " }"
    raise TypeError(f"cannot write {type(value).__name__} as TOML")


def write_amendments(amendments: list[dict[str, Any]], header: str) -> str:
    lines = [f"# {line}" if line else "#" for line in header.splitlines()]
    for amendment in amendments:
        lines += ["", "[[amendment]]"]
        lines += [f"{key} = {_toml_value(value)}" for key, value in amendment.items()]
    return "\n".join(lines) + "\n"


def convert_model_prices(repo: Path) -> tuple[list[dict[str, Any]], str]:
    """Convert model-prices' correction and observation files into amendments."""
    commit = git(repo, "rev-parse", "HEAD").strip()
    return convert_files(repo / "data", commit), commit


def convert_files(data: Path, commit: str, *, validate=None) -> list[dict[str, Any]]:
    converted: list[dict[str, Any]] = []

    def common(item: dict[str, Any], origin: str) -> dict[str, Any]:
        def timestamp(field):
            try:
                return parse_time(item.get(field))
            except InvalidInput as error:
                # The next observation's valid_from also ends the preceding one.
                label = 'observed.json valid_from' if origin.endswith('/observed.json') else f'correction {field}'
                raise InvalidInput(f'invalid {label}: {error}') from error

        if validate:
            validate(item)
        rates = {name: float(item[name]) for name in RATE_FIELDS
                 if _number(item.get(name)) is not None}
        if "input" not in rates or "output" not in rates:
            return {}
        result: dict[str, Any] = {"provider": item["provider"], "model": item["model"]}
        start = timestamp("valid_from")
        result["valid_from"] = format_time(start)
        if "valid_until" in item:
            end = timestamp("valid_until")
            if end <= start:
                raise InvalidInput('correction valid_until must follow valid_from')
            result["valid_until"] = format_time(end)
        if item.get("replaces"):
            result["replaces"] = {name: float(value) for name, value in item["replaces"].items()
                                  if name in RATE_FIELDS}
        elif item.get("replaces") == {}:
            # An empty replaces table covers a model until models.dev prices it.
            result["until_listed"] = True
        result.update(rates)
        tiers = [{"above": tier["above"], **{name: float(tier[name]) for name in RATE_FIELDS
                                            if _number(tier.get(name)) is not None}}
                 for tier in item.get("tiers") or []]
        if tiers:
            result["tiers"] = tiers
        result["source"] = item["source"]
        result["basis"] = item.get("basis", "documented")
        if item.get("note"):
            result["note"] = " ".join(str(item["note"]).split())
        result["origin"] = origin
        return result

    for name in ("corrections.toml", "research_corrections.toml"):
        document = tomllib.loads((data / name).read_text(), parse_float=price_float)
        if validate and not isinstance(document.get("correction"), list):
            raise PriceDataError('invalid correction list')
        for item in document.get("correction", []):
            amendment = common(item, f"model-prices@{commit[:12]}:data/{name}")
            if amendment:
                converted.append(amendment)

    observed = json.loads((data / "observed.json").read_text(), parse_float=price_float)["providers"]
    for provider, models in sorted(observed.items()):
        for model, entries in sorted(models.items()):
            if validate and (not isinstance(entries, list) or not entries):
                raise PriceDataError('invalid observations')
            for position, entry in enumerate(entries):
                if validate and 'valid_until' in entry:
                    raise InvalidInput('unexpected valid_until: observations end at the next valid_from')
                if validate and {'provider', 'model', 'valid_until', 'replaces'} & entry['rates'].keys():
                    raise PriceDataError('invalid observed rates')
                item = {"provider": provider, "model": model, **entry["rates"],
                        "valid_from": entry["valid_from"], "source": entry["source"],
                        "basis": "firstObserved"}
                if position + 1 < len(entries):
                    item["valid_until"] = entries[position + 1]["valid_from"]
                amendment = common(item, f"model-prices@{commit[:12]}:data/observed.json")
                if amendment:
                    if "valid_until" not in amendment:
                        # model-prices applies an observation until models.dev lists the model.
                        amendment = {**{key: value for key, value in amendment.items()
                                        if key not in {"source", "basis", "note", "origin"}},
                                     "until_listed": True,
                                     **{key: amendment[key] for key in ("source", "basis", "origin")}}
                    converted.append(amendment)
    return converted


# ---------------------------------------------------------------------------
# Building the table
# ---------------------------------------------------------------------------


@dataclass
class Rated:
    rates: dict[str, Any] | None
    basis: str
    source: str


class Table:
    def __init__(self, listings: dict[tuple[str, str], Listing], amendments: list[Amendment]):
        self.listings = listings
        self.amendments: dict[tuple[str, str], list[Amendment]] = {}
        for amendment in sorted(amendments, key=lambda item: item.precedence):
            self.amendments.setdefault((amendment.provider, amendment.model), []).append(amendment)

    def _listing_at(self, key: tuple[str, str], at: datetime, *, inherit: bool = False) -> Entry | None:
        listing = self.listings.get(key)
        if listing is None or not listing.entries:
            return None
        starts = [entry.start for entry in listing.entries]
        index = bisect_right(starts, at) - 1
        # Only the requested alias inherits its initial target's earlier history.
        # A link reached through another alias must already exist at this time.
        if index < 0:
            return listing.entries[0] if inherit and listing.entries[0].link else None
        return listing.entries[index]

    def _listed_by(self, key: tuple[str, str], at: datetime, seen: frozenset) -> bool:
        """Whether models.dev listed a price for the model at or before `at`."""
        for time in self.change_times(key):
            if time <= at:
                entry = self._recorded(key, time, seen)
                if entry and entry.rates is not None:
                    return True
        return False

    def _recorded(self, key: tuple[str, str], at: datetime, seen: frozenset) -> Entry | None:
        """What models.dev alone listed for the model at `at`, following an alias."""
        entry = self._listing_at(key, at, inherit=not seen)
        if entry and entry.link and entry.link not in seen:
            return self._recorded(entry.link, at, seen | {key})
        return entry

    def rated(self, key: tuple[str, str], at: datetime, seen: frozenset = frozenset()) -> Rated | None:
        for amendment in self.amendments.get(key, []):
            if not (amendment.start <= at and (amendment.end is None or at < amendment.end)):
                continue
            if amendment.replaces is not None:
                recorded = self._recorded(key, at, seen)
                if recorded is None or recorded.rates is None or any(
                        recorded.rates.get(name) != value
                        for name, value in amendment.replaces.items()):
                    continue
                # A manual correction is evidence about one specific listing.
                # Do not reapply it if a later listing happens to match again.
                if amendment.file == "manual.toml" and any(
                        self._recorded(key, time, seen) != recorded
                        for time in self.change_times(key) if amendment.start <= time < at):
                    continue
            if amendment.until_listed and self._listed_by(key, at, seen):
                continue
            return Rated(amendment.rates, amendment.basis, amendment.source)
        entry = self._listing_at(key, at, inherit=not seen)
        if entry is None:
            return None
        if entry.link and entry.link not in seen:
            followed = self.rated(entry.link, at, seen | {key})
            if followed is not None:
                return followed
        return Rated(entry.rates, "modelsDevCommit", entry.commit)

    def change_times(self, key: tuple[str, str], seen: frozenset = frozenset()) -> set[datetime]:
        times = {entry.start for entry in self.listings.get(key, Listing()).entries}
        for amendment in self.amendments.get(key, []):
            times |= {amendment.start} | ({amendment.end} if amendment.end else set())
        for entry in self.listings.get(key, Listing()).entries:
            if entry.link and entry.link not in seen:
                times |= self.change_times(entry.link, seen | {key})
        return times

    def timeline(self, key: tuple[str, str]) -> list[dict[str, Any]]:
        intervals: list[dict[str, Any]] = []
        for at in sorted(self.change_times(key)):
            found = self.rated(key, at)
            if found is None:
                if intervals and intervals[-1]["rates"] is not None:
                    # No listing resumes when an amendment expires. Keep its
                    # provenance for the explicit gap required by schema 1.
                    intervals.append({**intervals[-1], "start": format_time(at), "rates": None})
                continue
            if not intervals:
                if found.rates is None:
                    # An ordinary placeholder allows first-price fallback. A real
                    # link to a missing or cyclic target records a known gap.
                    entry = self._listing_at(key, at)
                    if not entry or not entry.link:
                        continue
                    target = self._recorded(key, at, frozenset())
                    if target and not target.link:
                        continue  # The target exists but is itself a placeholder.
                else:
                    recorded = self._recorded(key, at, frozenset())
                    if recorded and recorded.fallback and recorded.start == at:
                        fallback = recorded.fallback
                        intervals.append({"start": None, "rates": output_rates(fallback.rates),
                                          "commit": fallback.commit})
            interval = {"start": None if at is EARLIEST else format_time(at),
                        "rates": output_rates(found.rates)}
            # Most intervals come from a models.dev commit, so that basis is implied by
            # `commit`; an amendment's interval has `basis` and `source` instead.
            if found.basis == "modelsDevCommit":
                interval["commit"] = found.source
            else:
                interval["basis"] = found.basis
                interval["source"] = found.source
            if intervals and {**intervals[-1], "start": None} == {**interval, "start": None}:
                continue
            intervals.append(interval)
        if not any(period["rates"] is not None for period in intervals):
            return []
        intervals[0]["start"] = None
        return intervals

    def lab_equivalent(self, key: tuple[str, str], priced: set[tuple[str, str]]) -> str | None:
        """The lab's own API entry for a model, from its models.dev canonical ID."""
        listing = self.listings.get(key)
        canonical = listing.canonical if listing else None
        if not canonical or "/" not in canonical:
            return None
        lab, model = canonical.split("/", 1)
        provider = LAB_PROVIDERS.get(lab, lab)
        if (provider, model) == key:
            return None
        if (provider, model) in priced:
            return f"{provider}/{model}"
        # The lab's own provider may list the model under another ID, such as a dated one.
        serving = sorted(
            (other.deprecated, other_key[1])
            for other_key, other in self.listings.items()
            if other_key[0] == provider and other_key != key
            and other.canonical == canonical and other_key in priced
        )
        return f"{provider}/{serving[0][1]}" if serving else None


def load_billing_modes(path: Path) -> list[dict[str, Any]]:
    document = tomllib.loads(path.read_text())
    modes = []
    for index, item in enumerate(document.get("mode", [])):
        where = f"{path.name} mode {index + 1}"
        for name in ("provider", "billing", "source"):
            if not isinstance(item.get(name), str) or not item[name]:
                raise PriceDataError(f"{where}: `{name}` is required")
        if item["billing"] not in BILLING:
            raise PriceDataError(f"{where}: `billing` must be one of {', '.join(BILLING)}")
        mode = {"provider": item["provider"], "billing": item["billing"]}
        for name in ("harness", "price_provider", "valid_from", "valid_until"):
            if name in item:
                value = item[name]
                if name.startswith("valid_"):
                    value = format_time(parse_time(value))
                mode[{"price_provider": "priceProvider", "valid_from": "validFrom",
                      "valid_until": "validUntil"}.get(name, name)] = value
        mode["source"] = item["source"]
        modes.append(mode)
    return modes


def build(models_dev: Path, data: Path, diagnostics: set[str] | None = None, *, validate=None) -> dict[str, Any]:
    promotions = load_promotions(data / "amendments" / "manual.toml")
    listings = read_history(models_dev, diagnostics, promotions, validate=validate)
    if validate and not listings:
        raise PriceDataError('missing models.dev history')
    amendments = [amendment for path in sorted((data / "amendments").glob("*.toml"))
                  for amendment in load_amendments(path)]
    table = Table(listings, amendments)
    keys = sorted({*listings, *table.amendments})
    providers: dict[str, dict[str, Any]] = {}
    timelines = {key: prices for key in keys if (prices := table.timeline(key))}
    # Keep the existing requirement for a lab listing of its own, not just an
    # alias or an amendment. Never link to an ID omitted from this build.
    priced = {key for key in timelines if key in listings
              and any(not entry.link for entry in listings[key].entries)}
    for key, prices in timelines.items():
        model: dict[str, Any] = {"prices": prices}
        equivalent = table.lab_equivalent(key, priced)
        if equivalent:
            model["labEquivalent"] = equivalent
        providers.setdefault(key[0], {})[key[1]] = model
    head = git(models_dev, "log", "-1", "--format=%H %cI").split()
    imported = data / "amendments" / "imported-model-prices.toml"
    origin = next((line.split("@", 1)[1].split()[0] for line in imported.read_text().splitlines()
                   if line.startswith("# Source: model-prices@")), None) if imported.exists() else None
    return {
        "schema": SCHEMA,
        "modelsDev": {"source": MODELS_DEV_URL, "commit": head[0],
                      "committedAt": format_time(parse_time(head[1]))},
        "amendmentsImportedFrom": {"source": MODEL_PRICES_URL, "commit": origin} if origin else None,
        "billingModes": load_billing_modes(data / "billing-modes.toml"),
        "providers": providers,
    }


def serialize(table: dict[str, Any]) -> str:
    """One model per line, so price updates show as small diffs."""
    compact = {"separators": (",", ":"), "sort_keys": True, "ensure_ascii": False}
    lines = ["{"]
    header = {key: value for key, value in table.items() if key != "providers"}
    for key in sorted(header):
        lines.append(f"{json.dumps(key)}:{json.dumps(header[key], **compact)},")
    lines.append('"providers":{')
    providers = sorted(table["providers"].items())
    for provider_index, (provider, models) in enumerate(providers):
        lines.append(f"{json.dumps(provider)}:{{")
        items = sorted(models.items())
        for index, (model, value) in enumerate(items):
            comma = "," if index + 1 < len(items) else ""
            lines.append(f"{json.dumps(model, ensure_ascii=False)}:{json.dumps(value, **compact)}{comma}")
        lines.append("}" + ("," if provider_index + 1 < len(providers) else ""))
    lines += ["}", "}"]
    return "\n".join(lines) + "\n"


def report_price_losses(before: dict[str, Any], after: dict[str, Any], *, quiet=False) -> int:
    """Count IDs that lose a price at any time, even if a later period restores it."""
    groups: Counter[tuple[str, str]] = Counter()
    total = 0
    for provider, models in before["providers"].items():
        candidates = after["providers"].get(provider, {})
        for model, listing in models.items():
            old = listing["prices"]
            new = candidates.get(model, {}).get("prices", [{"start": None, "rates": None}])
            periods = sorted(
                (parse_time(period["start"]) if period["start"] else EARLIEST, side, index)
                for side, timeline in enumerate((old, new)) for index, period in enumerate(timeline)
            )
            indices = [0, 0]
            commits = set()
            # Apply coincident boundaries before comparing the periods they start.
            for position, (at, side, index) in enumerate(periods):
                indices[side] = index
                if position + 1 < len(periods) and periods[position + 1][0] == at:
                    continue
                candidate = new[indices[1]]
                if old[indices[0]]["rates"] is not None and candidate["rates"] is None:
                    commits.add(candidate.get("commit", "no source commit"))
            if commits:
                total += 1
                groups.update((provider, commit) for commit in commits)
    if quiet:
        return total
    print(f"Price refresh: {total:,} previously priced provider/model IDs lost rates")
    for (provider, commit), count in sorted(groups.items()):
        print(f"  {provider} / {commit}: {count:,}")
    return total


IMPORT_HEADER = """Generated by scripts/update-prices.py import-amendments. Do not edit: add corrections
to manual.toml, which takes precedence.

Source: model-prices@{commit} ({url})
Converted from data/corrections.toml, data/research_corrections.toml and
data/observed.json. Copyright (c) 2026 wakamex, MIT licence: see data/prices/LICENSE.model-prices."""


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    commands = parser.add_subparsers(dest="command", required=True)
    importer = commands.add_parser("import-amendments", help="convert model-prices corrections")
    importer.add_argument("--model-prices", type=Path, required=True)
    importer.add_argument("--data", type=Path, default=DATA)
    builder = commands.add_parser("build", help="write prices.json")
    builder.add_argument("--models-dev", type=Path, required=True)
    builder.add_argument("--data", type=Path, default=DATA)
    builder.add_argument("--check", action="store_true",
                         help="fail instead of writing when prices.json would change")
    builder.add_argument("--allow-price-loss", action="store_true",
                         help=f"accept losses affecting more than {MAX_PRICE_LOSSES} previously priced IDs")
    args = parser.parse_args(argv)

    try:
        if args.command == "import-amendments":
            amendments, commit = convert_model_prices(args.model_prices)
            output = args.data / "amendments" / "imported-model-prices.toml"
            output.parent.mkdir(parents=True, exist_ok=True)
            output.write_text(write_amendments(
                amendments, IMPORT_HEADER.format(commit=commit, url=MODEL_PRICES_URL)))
            # The written file must load under the same rules build applies.
            load_amendments(output)
            print(f"wrote {len(amendments)} amendments to {output}")
            return 0
        diagnostics = set()
        table = build(args.models_dev, args.data, diagnostics)
        for warning in sorted(diagnostics):
            print(f"warning: {warning}", file=sys.stderr)
        text = serialize(table)
        output = args.data / "prices.json"
        previous = output.read_text() if output.exists() else None
        if previous is not None:
            losses = report_price_losses(json.loads(previous), table)
            if losses > MAX_PRICE_LOSSES and not args.allow_price_loss:
                raise PriceDataError(f"more than {MAX_PRICE_LOSSES} IDs lost rates; review the losses "
                                     "and rerun with --allow-price-loss if expected")
        if args.check:
            if previous != text:
                print(f"{output} does not match its inputs; run build", file=sys.stderr)
                return 1
            print(f"{output} matches its inputs")
            return 0
        output.write_text(text)
        print(f"wrote {output} ({len(text.encode()):,} bytes)")
        return 0
    except PriceDataError as error:
        print(f"error: {error}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
