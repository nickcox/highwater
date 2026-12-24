"""Preview or apply a price refresh from two pinned offline clones. See data/prices/README.md."""

import argparse
from contextlib import contextmanager
import io
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tarfile
import tempfile

from price_changes import compare, effective, identity, review
from price_inputs import RefreshError, check_correction, check_model, corrections, git, pinned, prices, require

ROOT = prices.REPOSITORY
DATA = 'data/prices/'
TABLE = DATA + 'prices.json'
IMPORTED = DATA + 'amendments/imported-model-prices.toml'
VERSION = 'src/analysis/mod.rs'
PARITY = 'src/analysis/parity.rs'
CONTRACT = 'web/tests/contract/backend.test.ts'
FIXTURES = ('copilot-economics', 'failed-tool', 'failed-usage', 'system-context')
OUTPUTS = (TABLE, IMPORTED, DATA + 'README.md', VERSION, PARITY, CONTRACT,
           *(f'fixtures/analysis/{name}.json' for name in FIXTURES))


def replace(path, pattern, value, expected=None):
    text = path.read_text()
    match, = re.finditer(pattern, text, re.MULTILINE)
    require(expected is None or match[1] == expected)
    path.write_text(text[:match.start(1)] + value + text[match.end(1):])


def generate(project, work, report):
    report['step'] = 'checking build prerequisites'
    for command in ('cargo', 'bash', 'npm'):
        require(shutil.which(command), f'{command} not found on PATH')
    require((ROOT / 'web/node_modules').is_dir(), 'missing web dependencies: run scripts/npm-install.sh web')
    report['step'] = 'updating the pinned analysis version'
    version = r'^pub\(crate\) const ANALYSIS_OUTPUT_VERSION: u32 = ([0-9]+);$'
    old = re.search(version, (project / VERSION).read_text(), re.MULTILINE)[1]
    new = str(int(old) + 1)
    replace(project / VERSION, version, new)
    replace(project / CONTRACT, r'^    expect\(manifest.outputVersion\).toBe\(([0-9]+)\);$', new, old)
    report['outputVersion'] = int(new)
    export = work / 'export'
    export.mkdir()
    digest = work / 'digest'
    env = dict(os.environ, CARGO_NET_OFFLINE='true', CARGO_TARGET_DIR=str(ROOT / 'target/price-cargo'),
               HIGHWATER_CONTRACT_DIR=str(export), HIGHWATER_DIGEST_FILE=str(digest), TMPDIR=str(work))

    def test(name, *args):
        report['step'] = 'cargo test --locked ' + name
        result = subprocess.run(['cargo', 'test', '--locked', name, '--', *args], cwd=project,
                                env=env, check=True, capture_output=True)
        require(re.search(rb'test result: ok\. [1-9][0-9]* passed;', result.stdout), 'no matching tests ran')

    test('analysis::parity::export_fixture_digest', '--exact', '--ignored')
    value = digest.read_text()
    require(re.fullmatch('[a-f0-9]{64}', value))
    replace(project / PARITY, r'^        "([a-f0-9]{64})"$', value)
    test('analysis::parity::fixture_outputs_match_pinned_digest', '--exact')
    test('pricing::')
    test('analysis::contract::export_live_contract', '--exact')
    require(json.loads((export / 'manifest.json').read_bytes())['outputVersion'] == int(new))
    for name in FIXTURES:
        shutil.copyfile(export / f'fixture-{name}-auto.json', project / f'fixtures/analysis/{name}.json')
    report['step'] = 'scripts/check-contract.sh'
    (project / 'web/node_modules').symlink_to(ROOT / 'web/node_modules', target_is_directory=True)
    subprocess.run(['bash', 'scripts/check-contract.sh'], cwd=project, env=env,
                   check=True, capture_output=True)


def stage(args, project, work, report):
    report['step'] = 'checking model-prices history and corrections'
    source = pinned(args.model_prices, work / 'correction-repo', args.model_prices_sha)
    data = corrections(source, work / 'corrections')
    amendments = prices.convert_files(data, args.model_prices_sha, validate=check_correction)
    header = prices.IMPORT_HEADER.format(commit=args.model_prices_sha, url=prices.MODEL_PRICES_URL)
    (project / IMPORTED).write_text(prices.write_amendments(amendments, header))
    report['step'] = 'checking models.dev history'
    models = pinned(args.models_dev, work / 'models', args.models_dev_sha)
    report['step'] = 'building and validating prices'
    diagnostics = set()
    table = prices.build(models, project / DATA, diagnostics, validate=check_model)
    before = json.loads((project / TABLE).read_bytes())
    require(table['modelsDev']['commit'] == args.models_dev_sha and
            table['amendmentsImportedFrom']['commit'] == args.model_prices_sha)
    old, new = effective(before, baseline=True), effective(table)
    losses = prices.report_price_losses(before, table, quiet=True)
    changes = compare(old, new)
    report.update(changes=changes, losses=losses, diagnostics=sorted(diagnostics),
                  effectiveSha256=identity(new), baseEffectiveSha256=identity(old), changed=old != new)
    report['step'] = 'price loss limit'
    require(losses <= prices.MAX_PRICE_LOSSES, f'{losses} IDs lost rates, limit {prices.MAX_PRICE_LOSSES}')
    if old == new:
        return
    report['step'] = 'generating snapshot and pins'
    (project / TABLE).write_text(prices.serialize(table))
    pins = f"models.dev `{args.models_dev_sha[:12]}` and model-prices `{args.model_prices_sha[:12]}`."
    replace(project / DATA / 'README.md', r'^Embedded inputs: (models.dev `[0-9a-f]{12}` and model-prices `[0-9a-f]{12}`\.)$', pins)
    generate(project, work, report)


def publish(path, content):
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as file:
        temp = Path(file.name)
        try:
            file.write(content)
            file.close()
            temp.chmod(0o644)
            temp.replace(path)
        finally:
            temp.unlink(missing_ok=True)


@contextmanager
def apply(root, base, original, candidate):
    require(git(root, 'rev-parse', 'HEAD').decode().strip() == base, 'HEAD changed during refresh')
    require(not git(root, 'diff', '--cached', '--name-only', base, '--', *OUTPUTS),
            'staged output changes: review git diff --cached')
    current = {}
    for name in OUTPUTS:
        path = root / name
        require(path.is_file() and path.resolve() == path and path.stat().st_mode & 0o777 == 0o644,
                f'missing or unsafe output: {name}')
        current[name] = path.read_bytes()
    if current != original and current != candidate:
        edited = next(name for name in OUTPUTS if current[name] != original[name])
        raise RefreshError(f'edited or partially applied outputs: review git diff starting with {edited}')
    written = []
    try:
        for name, content in candidate.items():
            if current[name] != content:
                require((root / name).read_bytes() == current[name], f'output changed during refresh: {name}')
                publish(root / name, content)
                written.append(name)
        yield
    except BaseException:
        for name in reversed(written):
            publish(root / name, current[name])
        raise


def save(target, report):
    summary = review(report)
    publish(target / 'price-refresh.md', summary.encode())
    publish(target / 'price-refresh.json', json.dumps(report, sort_keys=True, allow_nan=False).encode())
    print(summary)


def clear_reports(target):
    require(not target.is_symlink())
    target.mkdir(exist_ok=True)
    for extension in ('json', 'md'):
        (target / ('price-refresh.' + extension)).unlink(missing_ok=True)


def failure_reason(error):
    """Never copy arbitrary exception messages, file paths or child process output into CI logs."""
    if isinstance(error, (RefreshError, prices.InvalidInput)):
        return str(error)
    if isinstance(error, prices.ModelDataError):
        model = re.sub('[^a-zA-Z0-9_./+ -]', '?', '/'.join(error.key)[:100])
        commit = error.commit[:12] if re.fullmatch('[0-9a-f]{40}', error.commit) else 'unknown'
        return f'model `{model}` at {commit}: ' + failure_reason(error.__cause__)
    if isinstance(error, OverflowError):
        return 'price or date outside the supported range'
    if isinstance(error, subprocess.CalledProcessError):
        return f'command exited with status {error.returncode}; check prerequisites and rerun the named check'
    if isinstance(error, OSError):
        return 'file or command unavailable: check dependencies, permissions and disk space'
    if isinstance(error, (prices.PriceDataError, ValueError, KeyError, TypeError, AttributeError)):
        return 'invalid price structure or value: check source files and amendments'
    return 'unexpected refresh failure; inspect the named step locally'


def run(args=None):
    target = ROOT / 'target'
    clear_reports(target)
    if args is None:
        args = arguments()
    report = dict(status='failed', base=None, modelsDev=None, modelPrices=None, step='input revisions')
    try:
        base = git(ROOT, 'rev-parse', 'HEAD').decode().strip()
        require(re.fullmatch('[0-9a-f]{40}', base))
        report['base'] = base
        for key, sha in [('modelsDev', args.models_dev_sha), ('modelPrices', args.model_prices_sha)]:
            require(re.fullmatch('[0-9a-f]{40}', sha), f'{key} requires a full lowercase commit SHA')
            report[key] = sha
        with tempfile.TemporaryDirectory(dir=target) as directory:
            work = Path(directory)
            project = work / 'project'
            report['step'] = 'reading committed base'
            with tarfile.open(fileobj=io.BytesIO(git(ROOT, 'archive', base))) as archive:
                archive.extractall(project, filter='data')
            original = {name: (project / name).read_bytes() for name in OUTPUTS}
            stage(args, project, work, report)
            candidate = {name: (project / name).read_bytes() for name in OUTPUTS}
        # Finish temporary directory cleanup before publishing anything.
        report['step'] = 'writing report'
        if args.apply and report['changed']:
            report['step'] = 'applying validated files'
            with apply(ROOT, base, original, candidate):
                report['status'] = 'applied'
                save(target, report)
        else:
            report['status'] = 'preview' if report['changed'] else 'unchanged'
            save(target, report)
    except Exception as error:
        clear_reports(target)
        report.update(status='failed', error=report['step'], reason=failure_reason(error))
        save(target, report)
        return 1
    return 0


def arguments():
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    for source in ('models-dev', 'model-prices'):
        parser.add_argument('--' + source, required=True, type=Path)
        parser.add_argument('--' + source + '-sha', required=True)
    parser.add_argument('--apply', action='store_true')
    return parser.parse_args()


if __name__ == '__main__':
    # Do not inherit Git overrides, alternates, external diffs or user configuration.
    for key in list(os.environ):
        if key.startswith('GIT_'):
            del os.environ[key]
    os.environ.update(GIT_CONFIG_NOSYSTEM='1', GIT_CONFIG_GLOBAL=os.devnull,
                      GIT_NO_REPLACE_OBJECTS='1', GIT_ALLOW_PROTOCOL='', GIT_TERMINAL_PROMPT='0')
    raise SystemExit(run())
