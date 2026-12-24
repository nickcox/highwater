"""Read offline SHA-1 clones without using their config, refs, filters or worktrees."""

import hashlib
import importlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess


prices = importlib.import_module('update-prices')


class RefreshError(ValueError):
    """Only use trusted messages here. Other exception text may contain upstream data."""


def require(condition, reason='invalid price data or structure'):
    if not condition:
        raise RefreshError(reason)


def git(repo, *args):
    return subprocess.run(['git', '-C', repo, *args], capture_output=True, check=True).stdout


def pinned(source: Path, destination: Path, sha: str):
    require(re.fullmatch('[0-9a-f]{40}', sha))
    # Only copy ordinary object files. In particular, never follow alternates,
    # replacements, grafts, gitdir pointers or promisor remotes.
    directory = Path(os.path.abspath(source)) / '.git'
    objects = directory / 'objects'
    require(objects.is_dir() and objects.resolve() == objects, 'expected a local clone with regular Git objects')
    require(not (directory / 'shallow').exists(), 'shallow clone: supply full history')
    destination.mkdir()
    git(destination, 'init', '--bare', '--template=', '--object-format=sha1')
    for folder in objects.iterdir():
        require(not folder.is_symlink() and folder.is_dir(), 'unsafe Git object directory')
        if folder.name == 'info':
            require(not (folder / 'alternates').exists(), 'Git alternates not supported: use a full clone')
            continue
        pack = folder.name == 'pack'
        require(pack or re.fullmatch('[a-f0-9]{2}', folder.name), 'unexpected Git object directory')
        output = destination / 'objects' / folder.name
        output.mkdir(exist_ok=True)
        for obj in folder.iterdir():
            pattern = r'pack-[a-f0-9]{40}\.(pack|idx|rev)' if pack else '[a-f0-9]{38}'
            require(re.fullmatch(pattern, obj.name) and not obj.is_symlink() and obj.is_file(),
                    'unsafe or unsupported Git object file: check for a partial clone')
            shutil.copyfile(obj, output / obj.name)
    (destination / 'HEAD').write_text(sha + '\n')
    try:
        require(git(destination, 'cat-file', '-t', sha) == b'commit\n', 'revision is not a commit')
        git(destination, 'fsck', '--no-dangling', '--no-reflogs', sha)
    except subprocess.CalledProcessError as error:
        raise RefreshError('missing revision or incomplete Git history: verify the SHA and clone') from error
    return destination


def corrections(repo, work):
    data = work / 'data'
    data.mkdir(parents=True)
    for name in ('corrections.toml', 'research_corrections.toml', 'observed.json'):
        path = 'data/' + name
        entry = git(repo, 'ls-tree', 'HEAD', '--', path)
        require(entry.startswith(b'100644 blob '), f'missing or unsafe regular file: {path}')
        (data / name).write_bytes(git(repo, 'cat-file', 'blob', 'HEAD:' + path))

    def unique(pairs):
        require(len(dict(pairs)) == len(pairs))
        return dict(pairs)

    json.loads((data / 'observed.json').read_bytes(), object_pairs_hook=unique, parse_float=prices.price_float)
    return data


def check_fields(row):
    for name in set(prices.RATE_FIELDS) & row.keys():
        require(prices._number(row[name]) is not None)


def check_correction(item):
    require({'input', 'output'} <= item.keys())
    for field in ('provider', 'model', 'source'):
        value = item[field]
        require(isinstance(value, str) and value.strip() and value.isprintable())
    require('/' not in item['provider'])
    check_fields(item)
    check_fields(item.get('replaces', {}))
    require(isinstance(item.get('tiers', []), list))
    previous = -1
    for tier in item.get('tiers', []):
        check_fields(tier)
        require(type(tier['above']) is int and previous < tier['above'] < 2**64)
        previous = tier['above']


# These three historical TOML blobs were unreadable. Preserve the importer's
# existing gaps, but never treat a different parse failure as a price removal.
KNOWN_BROKEN = {
    'c736a3337dac0861858313e3eb8ac3a3d4c3077cdfe9b611354977ea0965eb6a',
    'ed7fcbafcd14f35066cf4ae1764281597b1ebc290725fa18c0a6a3e1143abeca',
    'fbfff16d403acad9a8fe9a44d56467d72cce60df4f1c2ffb8d8ec179dccfae25',
}


def check_condition(when):
    """Check boundaries even in compound rules the importer cannot apply."""
    require(isinstance(when, dict) and when, 'missing or empty rule condition (when)')
    for name, test in when.items():
        if name in ('any', 'all'):
            require(isinstance(test, list) and test, 'expected a list of conditions')
            for child in test:
                check_condition(child)
            if name == 'all' and len(test) == 2:
                first, second = map(prices._cutover, test)
                if first and second:
                    start = max(first[0], second[0])
                    require(all(not end or start < end for end in (first[1], second[1])),
                            'empty or reversed date window')
            continue
        if name == 'not':
            check_condition(test)
            continue
        require(isinstance(test, dict) and len(test) == 1, 'invalid condition operator')
        op, value = next(iter(test.items()))
        values = value if op == 'in' else [value]
        require(isinstance(values, list) and values, 'expected condition values')
        if name in ('date', 'utc_hours', 'context'):
            require(op in ('lt', 'lte', 'gt', 'gte', 'equals', 'in'), 'invalid boundary operator')
        for item in values:
            if name == 'context':
                require(type(item) is int and 0 <= item < 2**64, 'invalid context threshold')
            elif name == 'date':
                require(isinstance(item, str) and re.fullmatch(r'[0-9]{4}-[0-9]{2}-[0-9]{2}', item)
                        and prices._cutover({'date': {'equals': item}}), 'invalid calendar date')
            elif name == 'utc_hours':
                require(isinstance(item, str) and re.fullmatch(r'(?:[01][0-9]|2[0-3]):[0-5][0-9]', item),
                        'invalid UTC hour')
            elif name == 'batch':
                require(isinstance(item, bool), 'invalid batch condition')
            elif name == 'utc_days':
                require(item in ('mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'), 'invalid UTC weekday')
            else:
                require(not isinstance(item, (dict, list)), 'invalid nested condition value')


def check_rate(value):
    require(prices._number(value) is not None, 'expected a finite non-negative rate or factor')


def check_factor(value, path=()):
    if not isinstance(value, dict):
        check_rate(value)
        return
    require(value, 'empty price factor')
    if path and path[0] == 'text':
        require(path[-1] not in ('read', 'price') and 'write' not in path[:-1], 'invalid nested text factor')
        if path == ('text',):
            require(value.keys() <= {'input', 'output'}, 'invalid text factor target')
    for key, nested in value.items():
        check_factor(nested, (*path, key))


def check_model(document, blob):
    if document is None:
        require(hashlib.sha256(blob).hexdigest() in KNOWN_BROKEN, 'unreadable model TOML')
        return
    schema = document.get('schema', 1)
    require(type(schema) is int and schema in (1, 2))
    cost = document.get('cost', {})
    require(isinstance(cost, dict))
    if schema == 1:
        check_fields(cost)
        if cost and 'extends' not in document:
            require({'input', 'output'} <= cost.keys())
        check_fields(cost.get('context_over_200k', {}))
        for tier in cost.get('tiers', []):
            check_fields(tier)
            require(type(tier['tier']['size']) is int and 0 <= tier['tier']['size'] < 2**64)
        return
    # Input-only and non-token services are valid listings, not text prices.
    text = cost.get('text', {})
    require(isinstance(text, dict), 'invalid text cost')
    for name in ('input', 'output'):
        side = text.get(name, {})
        require(isinstance(side, dict), 'invalid text price structure')
        if name in text and 'extends' not in document:
            require('price' in side, 'missing text price')
        overrides = side.get('overrides', [])
        require(isinstance(overrides, list), 'expected a list of price overrides')
        for row in [side, *overrides]:
            if row is not side:
                require(isinstance(row, dict) and 'overrides' not in row, 'invalid nested override')
                check_condition(row.get('when'))
                require(row.keys() - {'when'}, 'empty price override')
            if 'price' in row:
                check_rate(row['price'])
            cache = row.get('cache', {})
            require(isinstance(cache, dict), 'invalid cache price structure')
            for section in [cache, cache.get('explicit', {})]:
                require(isinstance(section, dict), 'invalid explicit cache prices')
                if 'read' in section:
                    check_rate(section['read'])
                if 'write' in section:
                    write = section['write']
                    if isinstance(write, dict):
                        require(write, 'empty cache write prices')
                        for rate in write.values():
                            check_rate(rate)
                    else:
                        check_rate(write)
    rules = cost.get('multipliers', [])
    require(isinstance(rules, list), 'expected a list of price multipliers')
    for rule in rules:
        require(isinstance(rule, dict) and 'factor' in rule, 'missing price multiplier factor')
        check_condition(rule.get('when'))
        check_factor(rule['factor'])
