"""Offline price refresh tests. The integration cases stub only the Rust/TS build."""

from contextlib import redirect_stderr, redirect_stdout
from copy import deepcopy
from io import StringIO
import json
import os
import subprocess
from pathlib import Path
import sys
import tempfile
from types import SimpleNamespace
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import refresh_prices as refresh
from price_changes import compare, effective, effective_rates, identity, review, significant
from price_inputs import check_model, check_correction, git

DAY = '2026-01-01T00:00:00Z'
LATER = '2026-01-02T00:00:00Z'
RATES = {'input': 1.0, 'output': 2.0}
V2 = 'schema=2\n[cost.text.input]\nprice=3\n[cost.text.output]\nprice=2\n'
CORRECTION = ('[[correction]]\nprovider="p"\nmodel="unlisted"\nsource="1e-400 is text"\n'
              'valid_from="2026-01-01T00:00:00Z"\nreplaces={}\noutput=2\n')


def period(start=None, rates=RATES):
    return {'start': start, 'rates': rates, 'commit': 'abcdef123456'}


def table(count=1):
    models = {str(i): {'prices': [period()]} for i in range(count)}
    return {'schema': 1, 'providers': {'p': models}, 'billingModes': []}


class Changes(unittest.TestCase):
    def test_timestamp_requires_a_valid_offset_before_normalising(self):
        for zone in ('', '+24:00', '-24:00', '+00:60', '-12:99', '+05', '-0530', '+5:30',
                     '+00:00:30', '-01:00.5', 'Z+01:00', '+00:00\n'):
            with self.subTest(zone=zone), self.assertRaises(refresh.prices.InvalidInput):
                refresh.prices.parse_time('2026-01-02T00:00:00' + zone)
        for stamp in ('2026-01-02T05:45:00.123+05:45', '2026-01-01T20:30:00.123000-03:30'):
            self.assertEqual(refresh.prices.parse_time(stamp), refresh.prices.parse_time('2026-01-02T00:00:00.123Z'))

    def test_no_churn_from_sources_and_equivalent_splits(self):
        old = table()
        new = deepcopy(old)
        new['providers']['p']['0']['prices'].append(dict(period(DAY), commit='123456789abc'))
        new['modelsDev'] = {'commit': 'different'}
        self.assertEqual(identity(effective(old)), identity(effective(new)))
        self.assertFalse(any(compare(effective(old), effective(new)).values()))

    def test_effective_cache_fallback_and_redundant_tiers(self):
        tier = {'above': 100, 'input': 2}
        rates = dict(RATES, tiers=[tier])
        explicit = dict(rates, cacheRead=1)
        self.assertEqual(effective_rates(rates)['tiers'][0]['cacheRead'], 2)
        self.assertEqual(effective_rates(explicit)['tiers'][0]['cacheRead'], 1)
        self.assertEqual(significant(effective_rates(rates), effective_rates(explicit)),
                         [{'above': 100, 'field': 'cacheRead', 'from': 2, 'to': 1}])
        redundant = dict(rates, tiers=[{'above': 10, 'input': 1}, tier, dict(tier, above=200)])
        self.assertEqual(identity(effective_rates(rates)), identity(effective_rates(redundant)))
        self.assertNotEqual(effective_rates(rates), effective_rates(dict(rates, tiers=[dict(tier, above=101)])))

    def test_free_classification_and_numeric_identity(self):
        free = {'input': 0, 'output': -0.0}
        self.assertEqual(identity(effective_rates(free)),
                         identity(effective_rates({'input': 0.0, 'output': 0, 'cacheRead': 0})))
        tiered = dict(free, tiers=[{'above': 100, 'input': 0}])
        self.assertTrue(effective_rates(free)['free'])
        self.assertFalse(effective_rates(tiered)['free'])
        self.assertNotEqual(identity(effective_rates(free)), identity(effective_rates(tiered)))

    def test_dates_cache_tiers_and_free_prices(self):
        old, new = table(), table()
        old['providers']['p']['0']['prices'].append(period(LATER, dict(RATES, cacheWrite=0)))
        tier = {'above': 100, 'cacheRead': 0, 'input': 1.25}
        new['providers']['p']['0']['prices'].append(period(DAY, dict(RATES, tiers=[tier])))
        changes = compare(effective(old), effective(new))['rates']['p/0']
        self.assertEqual([(c['start'], c['end']) for c in changes], [(DAY, LATER), (LATER, None)])
        self.assertEqual({c['field'] for c in changes[0]['significant']}, {'input', 'cacheRead', 'cacheWrite'})
        self.assertIn({'above': -1, 'field': 'cacheWrite', 'from': 0, 'to': 1}, changes[1]['significant'])

    def test_exact_decimal_threshold(self):
        self.assertEqual(significant(effective_rates(dict(RATES, cacheRead=0.4)),
                                     effective_rates(dict(RATES, cacheRead=0.5))),
                         [{'above': -1, 'field': 'cacheRead', 'from': 0.4, 'to': 0.5}])

    def test_labs_removals_gaps_gains_and_billing(self):
        old, new = table(3), table(2)
        old['providers']['p']['0']['labEquivalent'] = 'p/missing'
        new['providers']['p']['0']['labEquivalent'] = 'p/1'
        new['providers']['p']['1']['prices'] += [period(DAY, None), period(LATER)]
        new['billingModes'] = [{'provider': 'p', 'source': 's', 'billing': 'subscription'}]
        with self.assertRaises(ValueError):
            effective(old)
        a, b = effective(old, baseline=True), effective(new)
        diff = compare(a, b)
        self.assertEqual(diff['labs']['p/0'], ['p/missing', 'p/1'])
        self.assertEqual(set(diff['removed']), {'p/2'})
        self.assertTrue(diff['billing'])
        self.assertIsNone(diff['rates']['p/1'][0]['after'])
        self.assertIsNone(compare(b, a)['rates']['p/1'][0]['before'])
        self.assertIn('p/2', compare(b, a)['added'])

    def test_invalid_inputs(self):
        for value in (True, -1, float('inf'), float('nan'), 'free'):
            with self.assertRaises(ValueError):
                check_correction(dict(RATES, provider='p', model='m', source='s', cache_read=value))
            with self.assertRaises(ValueError):
                check_model({'cost': {'input': value}}, b'')
        with self.assertRaises(ValueError):
            check_model({'schema': 2, 'cost': {'text': {'input': {}}}}, b'')
        for timeline in ([], [period(DAY)], [period(), period(DAY), period(DAY)],
                         [period(), period(LATER), period(DAY)], [period(None, None)],
                         [period(None, dict(RATES, tiers=[{'above': -1, 'output': 1}]))],
                         [period(None, dict(RATES, cacheRead=float('nan')))]):
            invalid = table()
            invalid['providers']['p']['0']['prices'] = timeline
            with self.assertRaises(ValueError):
                effective(invalid)

    def test_nested_conditions_and_factors(self):
        for condition in ({'not': {}}, {'any': [False]}, {'context': {'gte': True}},
                          {'date': {'lt': '2025-02-29'}}, {'utc_hours': {'gte': '25:00'}},
                          {'all': [{'date': {'gte': '2026-02-01'}}, {'date': {'lt': '2026-01-01'}}]}):
            with self.subTest(condition=condition), self.assertRaises(ValueError):
                check_model({'schema': 2, 'cost': {'multipliers': [{'when': condition, 'factor': 1}]}}, b'')
        for factor in ({}, {'text': {'input': {'price': {'nested': 2}}}}, {'text': -1}):
            with self.assertRaises(ValueError):
                check_model({'schema': 2, 'cost': {'multipliers': [
                    {'when': {'date': {'gt': '2025-01-01'}}, 'factor': factor}]}}, b'')

    def test_missing_prerequisite_names_command(self):
        with patch.object(refresh.shutil, 'which', return_value=None), self.assertRaisesRegex(ValueError, 'cargo'):
            refresh.generate(None, None, {})

    def test_summary_is_bounded_plain_text(self):
        hostile = '@team\n::warning::<script>[link](url)\x1b' * 200
        diff = compare(effective(table()), effective(table(2)))
        diff['added'][hostile] = {}
        summary = review(dict(status='preview', base=None, modelsDev=None, modelPrices=None,
                              changes=diff, diagnostics=[hostile], losses=0))
        self.assertLess(len(summary), 2000)
        for token in ('@', '::', '<', '[', '\x1b'):
            self.assertNotIn(token, summary)


def commit(root, *, independent=False):
    git(root, 'add', '.')
    if independent:
        # Do not replay a different malformed input from a previous test case.
        tree = git(root, 'write-tree').decode().strip()
        return git(root, '-c', 'user.name=Test', '-c', 'user.email=test@example.invalid',
                   'commit-tree', tree, '-m', 'test input').decode().strip()
    git(root, '-c', 'user.name=Test', '-c', 'user.email=test@example.invalid',
        'commit', '-qm', 'test input')
    return git(root, 'rev-parse', 'HEAD').decode().strip()


class Refresh(unittest.TestCase):
    def setUp(self):
        self.enterContext(patch.dict(os.environ, GIT_CONFIG_NOSYSTEM='1', GIT_CONFIG_GLOBAL=os.devnull,
                                     GIT_AUTHOR_DATE=DAY, GIT_COMMITTER_DATE=DAY))
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        parent = Path(temp.name).resolve()
        self.root, models, source = [parent / name for name in ('project', 'models', 'corrections')]
        for path in (self.root, models, source):
            path.mkdir()
            git(path, 'init', '--template=')
        for name in refresh.OUTPUTS:
            path = self.root / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text('base')
        (self.root / refresh.TABLE).write_text(json.dumps(table()))
        (self.root / refresh.DATA / 'README.md').write_text(
            'Embedded inputs: models.dev `aaaaaaaaaaaa` and model-prices `bbbbbbbbbbbb`.\n')
        (self.root / refresh.DATA / 'billing-modes.toml').write_text('mode = []')
        self.base = commit(self.root)
        self.model = models / 'providers/p/models/0.toml'
        self.model.parent.mkdir(parents=True)
        self.model.write_text('[cost]\ninput=3\noutput=2')
        (source / 'data').mkdir()
        for name in ('corrections.toml', 'research_corrections.toml'):
            (source / 'data' / name).write_text('correction = []')
        self.observed = source / 'data/observed.json'
        self.observed.write_text('{"providers":{}}')
        self.args = SimpleNamespace(models_dev=models, models_dev_sha=commit(models),
                                    model_prices=source, model_prices_sha=commit(source), apply=True)
        self.enterContext(patch.object(refresh, 'ROOT', self.root))
        self.generate = self.enterContext(patch.object(refresh, 'generate'))
        self.enterContext(redirect_stdout(StringIO()))

    def invoke(self, status):
        self.assertEqual(refresh.run(self.args), int(status == 'failed'))
        result = json.loads((self.root / 'target/price-refresh.json').read_bytes())
        self.assertEqual(result['status'], status)
        self.assertEqual(result['base'], self.base)
        return result

    def snapshot(self):
        return [(self.root / name).read_bytes() for name in refresh.OUTPUTS]

    def test_pinned_preview_apply_and_repeat_ignore_worktrees(self):
        initial = self.snapshot()
        self.model.write_text('invalid')
        commit(self.args.models_dev)
        self.observed.unlink()
        self.observed.symlink_to(self.model)
        # A malformed local config would make even a read-only git command fail.
        for repo in (self.args.models_dev, self.args.model_prices):
            (repo / '.git/config').write_text('[not a valid Git config')
        (self.root / 'unrelated').write_text('local change')
        self.args.apply = False
        preview = self.invoke('preview')
        self.assertEqual(initial, self.snapshot())
        self.args.apply = True
        first = self.invoke('applied')
        self.assertEqual(first['modelsDev'], self.args.models_dev_sha)
        self.assertEqual(preview['effectiveSha256'], first['effectiveSha256'])
        self.assertEqual(first['changes']['rates']['p/0'][0]['after']['input'], 3)
        applied = self.snapshot()
        self.assertNotEqual(initial, applied)
        self.assertEqual(first, self.invoke('applied'))
        self.assertEqual(applied, self.snapshot())

    def test_noop_skips_generation(self):
        base = table()
        base['providers']['p']['0']['prices'] = [period(None, dict(RATES, input=3.0))]
        (self.root / refresh.TABLE).write_text(json.dumps(base))
        self.base = commit(self.root)
        initial = self.snapshot()
        for extra in ('', 'cache_read=3', 'cache_write=3', 'tiers=[{tier={size=100},input=3}]'):
            if extra:
                self.model.write_text('[cost]\ninput=3\noutput=2\n' + extra)
                self.args.models_dev_sha = commit(self.args.models_dev)
            result = self.invoke('unchanged')
            self.assertEqual(result['effectiveSha256'], result['baseEffectiveSha256'])
            self.assertFalse(result['changes']['rates'])
            self.assertEqual(initial, self.snapshot())
        self.generate.assert_not_called()

    def assert_blocked(self, reason, model=None):
        initial = self.snapshot()
        target = self.root / 'target'
        target.mkdir(exist_ok=True)
        for ext in ('json', 'md'):
            (target / f'price-refresh.{ext}').write_text('stale success')
        self.args.apply = True
        self.generate.reset_mock()
        result = self.invoke('failed')
        self.assertIn(reason, result['reason'])
        if model:
            self.assertIn(model, result['reason'])
            self.assertIn(self.args.models_dev_sha[:12], result['reason'])
        summary = (target / 'price-refresh.md').read_text()
        self.assertNotIn('stale success', summary)
        self.assertIn(result['reason'], summary)
        self.assertEqual(initial, self.snapshot())
        self.generate.assert_not_called()
        return summary

    def test_resolved_schema_and_parent_changes(self):
        child = self.model.with_name('child.toml')
        extends = '[extends]\nfrom="p/0"\n'
        child.write_text(extends + '[cost.text.input.cache]\nread=-1')
        commit(self.args.models_dev)
        # Only the parent changes. The previously unused text overrides now apply.
        self.model.write_text(V2)
        self.args.models_dev_sha = commit(self.args.models_dev)
        self.assert_blocked('non-negative', 'p/child')
        for override, reason in [('[cost.text.input]\nprice=-1', 'non-negative'),
                                 ('[[cost.text.input.overrides]]\nprice=4\nwhen={context={gt="abc"}}',
                                  'context threshold')]:
            child.write_text(extends + override)
            self.args.models_dev_sha = commit(self.args.models_dev, independent=True)
            self.assert_blocked(reason, 'p/child')
        child.write_text(extends + '[cost.text.input.cache]\nread=0.5')
        self.args.models_dev_sha = commit(self.args.models_dev, independent=True)
        added = self.invoke('applied')['changes']['added']
        self.assertEqual(added['p/child']['rates']['']['cacheRead'], 0.5)

    def test_alias_requires_git_symlink_mode(self):
        alias = self.model.with_name('alias.toml')
        alias.symlink_to('0.toml')
        self.args.models_dev_sha = commit(self.args.models_dev)
        self.args.apply = False
        self.assertIn('p/alias', self.invoke('preview')['changes']['added'])
        alias.unlink()
        alias.write_text('0.toml')  # Same blob, only the mode changed.
        self.args.models_dev_sha = commit(self.args.models_dev)
        self.assert_blocked('unreadable model TOML', 'p/alias')
        alias.unlink()
        alias.symlink_to('../../../../outside.toml')
        self.args.models_dev_sha = commit(self.args.models_dev, independent=True)
        self.assert_blocked('invalid model symlink target', 'p/alias')

    def test_invalid_end_never_becomes_indefinite(self):
        path = self.observed.with_name('corrections.toml')
        for end in ('false', '0', '""', '[]', '{}', '"invalid"', f'"{DAY}"', '"2025-12-01T00:00:00Z"'):
            with self.subTest(end=end):
                path.write_text(CORRECTION + f'input=3\nvalid_until={end}')
                self.args.model_prices_sha = commit(self.args.model_prices)
                self.assert_blocked('valid_until')
        path.write_text(CORRECTION + 'input=-0.0e-400')
        self.args.model_prices_sha = commit(self.args.model_prices)
        added = self.invoke('applied')['changes']['added']
        self.assertEqual(added['p/unlisted']['rates']['']['input'], 0)

    def test_correction_offsets_on_both_boundaries(self):
        path = self.observed.with_name('corrections.toml')
        for start, end, field in [('2026-01-01T00:00:00-01:60', LATER, 'valid_from'),
                                  (DAY, '2026-01-02T00:00:00+00:99', 'valid_until')]:
            path.write_text(CORRECTION.replace(DAY, start) + f'input=3\nvalid_until="{end}"')
            self.args.model_prices_sha = commit(self.args.model_prices)
            self.assert_blocked(f'correction {field}')
        path.write_text(CORRECTION.replace(DAY, '2026-01-01T05:45:00+05:45') +
                        'input=3\nvalid_until="2026-01-01T20:30:00-03:30"')
        self.args.model_prices_sha = commit(self.args.model_prices)
        self.invoke('applied')
        imported = (self.root / refresh.IMPORTED).read_text()
        self.assertIn(f'valid_from = "{DAY}"', imported)
        self.assertIn(f'valid_until = "{LATER}"', imported)

    def test_observation_offsets_including_implicit_end(self):
        def observations(first, second):
            entries = [{'rates': dict(RATES, input=i), 'valid_from': stamp, 'source': 's'}
                       for i, stamp in enumerate((first, second), 1)]
            self.observed.write_text(json.dumps({'providers': {'p': {'other': entries}}}))
            self.args.model_prices_sha = commit(self.args.model_prices)

        observations('2026-01-01T00:00:00+00:90', LATER)
        self.assert_blocked('observed.json valid_from')
        observations(DAY, '2026-01-02T00:00:00-00:99')
        self.assert_blocked('observed.json valid_from')
        observations('2025-12-31T20:30:00-03:30', '2026-01-02T05:45:00.123+05:45')
        added = self.invoke('applied')['changes']['added']
        self.assertEqual(added['p/other']['rates']['2026-01-02T00:00:00.123000Z']['input'], 2)

    def test_observation_cannot_supply_an_ignored_end(self):
        entry = {'rates': RATES, 'valid_from': DAY, 'valid_until': False, 'source': 's'}
        self.observed.write_text(json.dumps({'providers': {'p': {'other': [entry]}}}))
        self.args.model_prices_sha = commit(self.args.model_prices)
        self.assert_blocked('valid_until')

    def test_nonzero_literals_cannot_underflow_to_free_prices(self):
        path = self.observed.with_name('corrections.toml')
        entry = {'rates': {'input': 'literal', 'output': 0}, 'valid_from': DAY, 'source': 's'}
        text = json.dumps({'providers': {'p': {'other': [entry]}}})
        for literal in ('1e-400', '-1e-400'):
            with self.subTest(literal=literal):
                path.write_text(CORRECTION + 'input=' + literal)
                self.args.model_prices_sha = commit(self.args.model_prices)
                self.assert_blocked('rounded to zero')
                path.write_text('correction=[]')
                self.observed.write_text(text.replace('"literal"', literal))
                self.args.model_prices_sha = commit(self.args.model_prices)
                self.assert_blocked('rounded to zero')
        self.observed.write_text(text.replace('"literal"', '-0e-400'))
        self.args.model_prices_sha = commit(self.args.model_prices)
        self.assertTrue(self.invoke('applied')['changes']['added']['p/other']['rates']['']['free'])

    def test_invalid_rules_never_apply_and_report_the_model(self):
        models = self.args.models_dev
        path = self.model.with_name('@team::warning::<unsafe>.toml')
        override = '[[cost.text.input.overrides]]\nprice=4\n'
        multiplier = '[[cost.multipliers]]\n'
        for rule, reason in [(multiplier + 'factor=0.5', 'when'), (override, 'when'),
                             (override + 'when={context={gt="abc"}}', 'context threshold'),
                             (multiplier + 'factor=0.5\nwhen={date={gte="not-a-date"}}', 'calendar date'),
                             (multiplier + 'factor=-1e-400\nwhen={date={gte="2025-01-01"}}', 'rounded to zero'),
                             (override.replace('price=4', 'price=1e-400'), 'rounded to zero'),
                             (multiplier + 'factor=1e308\nwhen={date={gte="2025-01-01"}}', 'range')]:
            with self.subTest(rule=rule):
                path.write_text(V2 + rule)
                self.args.models_dev_sha = commit(models, independent=True)
                summary = self.assert_blocked(reason, 'p/?team')
                for unsafe in ('@team', '::', '<unsafe>', 'not-a-date', str(models)):
                    self.assertNotIn(unsafe, summary)

    def test_valid_recurring_condition_still_warns(self):
        self.model.write_text(V2 + '[[cost.multipliers]]\nfactor=0.5\nwhen={utc_hours={gte="01:00"}}')
        self.args.models_dev_sha = commit(self.args.models_dev)
        result = self.invoke('applied')
        self.assertEqual(len(result['diagnostics']), 1)
        self.assertIn('unsupported time condition', result['diagnostics'][0])
        self.assertEqual(result['changes']['rates']['p/0'][0]['after']['input'], 3)

    def test_validation_failure_does_not_log_subprocess_output(self):
        initial = self.snapshot()

        def fail(project, work, report):
            report['step'] = 'scripts/check-contract.sh'
            raise subprocess.CalledProcessError(1, ['bad', '@team'], stderr=b'::error::secret')

        self.generate.side_effect = fail
        result = self.invoke('failed')
        self.assertEqual(result['error'], 'scripts/check-contract.sh')
        self.assertIn('status 1', result['reason'])
        self.assertNotIn('secret', json.dumps(result))
        self.assertNotIn('@team', json.dumps(result))
        self.assertEqual(initial, self.snapshot())

    def test_loss_limit_and_failure_replaces_success(self):
        for count, status in [(26, 'preview'), (27, 'failed')]:
            (self.root / refresh.TABLE).write_text(json.dumps(table(count)))
            self.base = commit(self.root)
            self.args.apply = False
            result = self.invoke(status)
            self.assertEqual(result['losses'], count - 1)
        self.generate.assert_called_once()

    def test_bad_revision_missing_history_and_unsafe_input(self):
        initial = self.snapshot()
        sha = self.args.models_dev_sha
        for invalid in ('--help', 'f' * 40):
            self.args.models_dev_sha = invalid
            self.assertIn('SHA', self.invoke('failed')['reason'])
        self.args.models_dev_sha = sha
        self.observed.unlink()
        self.args.model_prices_sha = commit(self.args.model_prices)
        self.invoke('failed')
        self.observed.symlink_to(self.model)
        self.args.model_prices_sha = commit(self.args.model_prices)
        self.invoke('failed')
        (self.args.model_prices / '.git/shallow').write_text(self.args.model_prices_sha)
        self.invoke('failed')
        self.assertEqual(initial, self.snapshot())
        self.generate.assert_not_called()

    def test_generation_failure_and_protected_edits(self):
        initial = self.snapshot()
        self.generate.side_effect = RuntimeError('::warning::@team')
        self.invoke('failed')
        self.assertEqual(initial, self.snapshot())
        self.generate.side_effect = None
        path = self.root / refresh.PARITY
        path.write_text('edited')
        self.assertIn(refresh.PARITY, self.invoke('failed')['reason'])
        self.assertEqual(path.read_text(), 'edited')
        path.unlink()
        path.symlink_to(self.model)
        self.invoke('failed')
        self.assertTrue(path.is_symlink())

    def test_usage_error_removes_stale_reports(self):
        target = self.root / 'target'
        target.mkdir()
        for extension in ('md', 'json'):
            (target / ('price-refresh.' + extension)).write_text('applied')
        with patch.object(sys, 'argv', ['refresh_prices.py']), redirect_stderr(StringIO()):
            with self.assertRaises(SystemExit):
                refresh.run()
        self.assertEqual(list(target.iterdir()), [])

    def test_rollback_after_write_failure(self):
        real = refresh.publish
        initial = self.snapshot()

        def fail(path, data):
            if path == self.root / refresh.IMPORTED:
                raise OSError('disk error')
            real(path, data)

        with patch.object(refresh, 'publish', fail):
            self.invoke('failed')
        self.assertEqual(initial, self.snapshot())
