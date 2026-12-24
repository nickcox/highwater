"""Generate and verify a single, data-only handoff for the model price workflow."""

import hashlib
import json
import math
import os
from pathlib import Path
import re
import stat
import subprocess
import sys
import tempfile
import tomllib

import refresh_prices as refresh
from price_changes import compare, effective, identity, review, timestamp
from price_inputs import check_correction, git, prices, require

REPO = 'nickcox/highwater'
URL = 'https://github.com/' + REPO
BASE = 'refs/heads/main'
TARGET = Path('target')
REPORT = TARGET / 'price-refresh.json'
CANDIDATE = TARGET / 'price-candidate.json'
DIAGNOSTIC = TARGET / 'untrusted-price-check.txt'
LOG_LIMIT = 2 * 1024 * 1024
LIMIT = 48 * 1024 * 1024


def sha(value):
    require(re.fullmatch('[0-9a-f]{40}', value))
    return value


def context():
    env = os.environ
    require(env['GITHUB_REPOSITORY'] == REPO and env['GITHUB_REF'] == BASE and
            env['GITHUB_EVENT_NAME'] in ('schedule', 'workflow_dispatch'))
    base = sha(env['GITHUB_SHA'])
    require(git('.', 'rev-parse', 'HEAD').decode().strip() == base)
    run = env['GITHUB_RUN_ID'] + '/attempts/' + env['GITHUB_RUN_ATTEMPT']
    require(re.fullmatch('[1-9][0-9]*/attempts/[1-9][0-9]*', run))
    return base, run


def read_file(path):
    info = path.lstat()
    require(info.st_mode == (stat.S_IFREG | 0o644) and info.st_nlink == 1 and
            path.resolve() == path.absolute() and info.st_size <= LIMIT)
    return path.read_bytes()


def encode(data):
    return json.dumps(data, sort_keys=True, allow_nan=False).encode()


def decode(text):
    def unique(items):
        require(len(dict(items)) == len(items))
        return dict(items)

    def finite(literal):
        value = prices.price_float(literal)
        require(math.isfinite(value))
        return value

    return json.loads(text, object_pairs_hook=unique, parse_float=finite, parse_constant=finite)


def validate_amendments(text, pin):
    data = tomllib.loads(text, parse_float=prices.price_float)
    require(data.keys() <= {'amendment'})
    rows = data.get('amendment', [])
    header = prices.IMPORT_HEADER.format(commit=pin, url=prices.MODEL_PRICES_URL)
    require(prices.write_amendments(rows, header) == text)
    for row in rows:
        check_correction(row)
        require(row.keys() <= {'provider', 'model', 'source', 'basis', 'valid_from', 'valid_until',
                               'until_listed', 'replaces', 'tiers', 'origin', 'note', *prices.RATE_FIELDS})
        require(row['origin'] in {f'model-prices@{pin[:12]}:data/{name}' for name in
                                  ('corrections.toml', 'research_corrections.toml', 'observed.json')})
        require(row['basis'] in prices.BASES and isinstance(row.get('note', ''), str))
        require(row.get('until_listed', True) is True)
        start = timestamp(row['valid_from'])
        if 'valid_until' in row:
            require(timestamp(row['valid_until']) > start)
        else:
            require(row.get('replaces') or row.get('until_listed') is True)
        require(row.get('replaces', {}).keys() <= set(prices.RATE_FIELDS))
        for tier in row.get('tiers', []):
            require(tier.keys() <= {'above', *prices.RATE_FIELDS})


def check_shape(prior, current):
    """Match fields, array lengths and types by position while allowing prices to change."""
    if isinstance(prior, dict):
        require(isinstance(current, dict) and current.keys() == prior.keys())
        for key, value in prior.items():
            check_shape(value, current[key])
    elif isinstance(prior, list):
        require(isinstance(current, list) and len(current) == len(prior))
        for before, after in zip(prior, current):
            check_shape(before, after)
    elif isinstance(prior, float):
        require(type(current) in (int, float))
    else:
        require(type(current) is type(prior))


def fixture_baseline(name, original):
    prior = decode(original[f'fixtures/analysis/{name}.json'])
    if name == 'failed-usage' and 'turns' not in prior:
        # This older export predates turn statistics and cache measurement flags.
        # Both fixtures have one turn, but only failed-usage has a duration and measured cost.
        template = decode(original['fixtures/analysis/system-context.json'])
        prior['userTurnStats'] = template['userTurnStats']
        prior['userTurnStats']['costUsd'] = template['userTurnStats']['calls']
        prior['turns'] = template['turns']
        turn, = prior['turns']
        turn['durationMs'] = 0
        session = prior['session']
        for key in ('costSummary', 'reportedReasoningTokens'):
            turn['summary'][key] = session[key]
        session.update(recordsCostComponents=True, callTimingBasis='pi-message-timestamps')
        for call in prior['modelCalls']:
            call['economics']['cacheReadMeasured'] = True
    return prior


def validate_outputs(original, files, models, corrections):
    require(set(files) == set(refresh.OUTPUTS))
    for text in files.values():
        require(isinstance(text, str) and '\0' not in text and '\r' not in text)
        text.encode('utf-8')

    def substitution(name, pattern, replacement=None):
        before, = re.finditer(pattern, original[name], re.MULTILINE)
        after, = re.finditer(pattern, files[name], re.MULTILINE)
        require(files[name] == original[name][:before.start(1)] + after[1] + original[name][before.end(1):])
        if replacement is not None:
            require(after[1] == replacement)
        return before[1], after[1]

    old, new = substitution(refresh.VERSION, r'^pub\(crate\) const ANALYSIS_OUTPUT_VERSION: u32 = ([0-9]+);$')
    require(new == str(int(old) + 1))
    require(substitution(refresh.CONTRACT, r'^    expect\(manifest.outputVersion\).toBe\(([0-9]+)\);$', new)[0] == old)
    substitution(refresh.PARITY, r'^        "([a-f0-9]{64})"$')
    substitution(refresh.DATA + 'README.md',
                 r'^Embedded inputs: (models.dev `[0-9a-f]{12}` and model-prices `[0-9a-f]{12}`\.)$',
                 f'models.dev `{models[:12]}` and model-prices `{corrections[:12]}`.')
    validate_amendments(files[refresh.IMPORTED], corrections)
    table = decode(files[refresh.TABLE])
    require(set(table) == {'schema', 'modelsDev', 'amendmentsImportedFrom', 'providers', 'billingModes'})
    require(prices.serialize(table) == files[refresh.TABLE])
    date = table['modelsDev']['committedAt']
    timestamp(date)
    require(table['modelsDev'] == dict(source=prices.MODELS_DEV_URL, commit=models, committedAt=date))
    require(table['amendmentsImportedFrom'] == dict(source=prices.MODEL_PRICES_URL, commit=corrections))
    metadata = dict(modelsDevCommit=models, modelsDevCommittedAt=date, amendmentsImportedFrom=corrections)
    for name in refresh.FIXTURES:
        path = f'fixtures/analysis/{name}.json'
        fixture, prior = decode(files[path]), fixture_baseline(name, original)
        check_shape(prior, fixture)
        require(fixture['schemaVersion'] == prior['schemaVersion'])
        require(fixture['session']['costSummary']['priceData'] == metadata)
        for field in ('id', 'source', 'title'):
            require(fixture['session'][field] == prior['session'][field])
        for call, old_call in zip(fixture['modelCalls'], prior['modelCalls']):
            require(call['index'] == old_call['index'])
        for turn in fixture.get('turns', []):
            require(turn['summary']['costSummary']['priceData'] == metadata)
    return table, int(new)


def validate(bundle, base, run, models, corrections):
    require(set(bundle) == {'run', 'report', 'files'} and bundle['run'] == run)
    original = {name: git('.', 'show', base + ':' + name).decode() for name in refresh.OUTPUTS}
    before = decode(original[refresh.TABLE])
    report, files = bundle['report'], bundle['files']
    require(isinstance(files, dict))
    old = effective(before, baseline=True)
    diagnostics = report['diagnostics']
    require(isinstance(diagnostics, list) and diagnostics == sorted(set(diagnostics)) and
            all(isinstance(item, str) and ': unsupported time condition ' in item for item in diagnostics))
    expected = dict(base=base, modelsDev=sha(models), modelPrices=sha(corrections), diagnostics=diagnostics,
                    baseEffectiveSha256=identity(old), changed=bool(files))
    if files:
        table, version = validate_outputs(original, files, models, corrections)
        # The importer takes a path. Give it only the committed rules, never a candidate file.
        with tempfile.TemporaryDirectory() as directory:
            rules = Path(directory) / 'billing-modes.toml'
            rules.write_bytes(git('.', 'show', base + ':' + refresh.DATA + rules.name))
            require(table['billingModes'] == prices.load_billing_modes(rules))
        new = effective(table)
        require(old != new)
        losses = prices.report_price_losses(before, table, quiet=True)
        require(losses <= prices.MAX_PRICE_LOSSES)
        expected.update(status='applied', step='applying validated files', outputVersion=version)
    else:
        new, losses = old, 0
        expected.update(status='unchanged', step='writing report')
    expected.update(changes=compare(old, new), effectiveSha256=identity(new), losses=losses)
    require(encode(report) == encode(expected))
    return expected


def snapshot(base, run, models, corrections):
    require(git('.', 'rev-parse', 'HEAD').decode().strip() == base)
    report = decode(read_file(REPORT))
    files = {name: read_file(Path(name)).decode() for name in refresh.OUTPUTS}
    changed = git('.', 'diff', '--name-only', '-z', base).decode().split('\0')[:-1]
    require(set(changed) <= set(refresh.OUTPUTS) and not git('.', 'diff', '--cached', '--name-only'))
    require(not git('.', 'ls-files', '--others', '--exclude-standard'))
    bundle = dict(run=run, report=report, files=files if changed else {})
    validate(bundle, base, run, models, corrections)
    content = encode(bundle)
    require(len(content) <= LIMIT)
    return content


def clone(repo, path, branch=None):
    options = ['--branch', branch] if branch else []
    git('.', 'clone', '--no-checkout', '--template=', '--no-tags', *options,
        'https://github.com/' + repo + '.git', path)
    ref = git(path, 'symbolic-ref', 'HEAD').decode().strip()
    require(ref.startswith('refs/heads/') and (not branch or ref == 'refs/heads/' + branch))
    return sha(git(path, 'rev-parse', 'HEAD^{commit}').decode().strip())


def reproduce(models, corrections):
    return ('```sh\npython3 scripts/refresh_prices.py --models-dev ../models.dev --models-dev-sha '
            f'{sha(models)} --model-prices ../model-prices --model-prices-sha {sha(corrections)} --apply\n```')


def summary(text):
    print(text)
    with open(os.environ['GITHUB_STEP_SUMMARY'], 'a') as output:
        print(text, file=output)


def full_check(env):
    # The check log can contain upstream text. Never replay it as runner output.
    with tempfile.TemporaryFile(dir=TARGET) as log:
        result = subprocess.run(['scripts/check.sh', '--full'], env=env, stdout=log, stderr=subprocess.STDOUT)
        if result.returncode:
            size = log.seek(0, os.SEEK_END)
            log.seek(max(0, size - LOG_LIMIT))
            tail = re.sub(rb'[^\t\n -~]', b'?', log.read(LOG_LIMIT))
            with DIAGNOSTIC.open('xb') as output:
                output.write(b'Untrusted output from scripts/check.sh --full. Read as plain text only.\n')
                if size > LOG_LIMIT:
                    output.write(b'[Earlier output omitted]\n')
                output.write(tail)
        return result.returncode


def generate():
    base, run = context()
    require(git('.', 'ls-remote', '--exit-code', URL, BASE) == f'{base}\t{BASE}\n'.encode())
    TARGET.mkdir(exist_ok=True)
    summary('Reading the full public histories of models.dev and model-prices.')
    models = clone('anomalyco/models.dev', TARGET / 'models.dev', 'dev')
    corrections = clone('wakamex/model-prices', TARGET / 'model-prices')
    summary('Reproduce from `' + base + '` with full local clones:\n\n' + reproduce(models, corrections))
    # Do not forward child output or let a child write workflow commands.
    env = {k: v for k, v in os.environ.items() if not k.startswith(('GITHUB_', 'ACTIONS_'))}
    result = subprocess.run([sys.executable, 'scripts/refresh_prices.py', '--apply',
                             '--models-dev', TARGET / 'models.dev', '--models-dev-sha', models,
                             '--model-prices', TARGET / 'model-prices', '--model-prices-sha', corrections],
                            env=env, capture_output=True)
    if result.returncode:
        summary(f'Refresh exited with status {result.returncode}. See the error and reason in the price-report JSON.')
        return 1
    content = snapshot(base, run, models, corrections)
    report = decode(content)['report']
    summary(review(report))
    if report['changed']:
        summary('Checking the applied files with `scripts/check.sh --full`.')
        status = full_check(env)
        if status:
            summary(f'**Validation failed** (`scripts/check.sh --full` exited with status {status}). '
                    'No publication. Download the `untrusted-price-check` artifact and read it as plain text.')
            return 1
        require(snapshot(base, run, models, corrections) == content)
    CANDIDATE.write_bytes(content)
    with open(os.environ['GITHUB_OUTPUT'], 'a') as output:
        print('digest=' + hashlib.sha256(content).hexdigest(), 'models=' + models,
              'corrections=' + corrections, sep='\n', file=output)
    return 0


if __name__ == '__main__':
    os.environ.update(GIT_CONFIG_NOSYSTEM='1', GIT_CONFIG_GLOBAL=os.devnull, GIT_ALLOW_PROTOCOL='https',
                      GIT_TERMINAL_PROMPT='0')
    try:
        raise SystemExit(generate())
    except Exception:
        summary('Generation or validation failed. Check the base, public histories, report and full checks locally.')
        raise SystemExit(1)
