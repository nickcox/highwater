"""Offline tests of the nightly handoff, GitHub responses and publication decisions."""

from contextlib import chdir, redirect_stdout
from io import StringIO
from copy import deepcopy
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import nightly_prices as nightly
import publish_prices as bot
import refresh_prices as refresh
import test_refresh_prices as local
from price_inputs import git

BASE, HEAD, NEXT = ('a' * 40, 'b' * 40, 'c' * 40)
RUN = '123/attempts/1'


class Handoff(unittest.TestCase):
    def setUp(self):
        # Reuse the local command's three real repositories and stub only Rust and TypeScript.
        case = local.Refresh()
        self.addCleanup(case.doCleanups)
        case.setUp()
        self.enterContext(chdir(case.root))
        Path('.gitignore').write_text('/target/\n')
        Path(refresh.VERSION).write_text('pub(crate) const ANALYSIS_OUTPUT_VERSION: u32 = 9;\n')
        Path(refresh.CONTRACT).write_text('    expect(manifest.outputVersion).toBe(9);\n')
        Path(refresh.PARITY).write_text('        "' + '0' * 64 + '"\n')
        # Use the actual browser fixtures as structural examples in the synthetic Git project.
        for name in refresh.FIXTURES:
            path = Path(f'fixtures/analysis/{name}.json')
            path.write_bytes((Path(__file__).resolve().parents[2] / path).read_bytes())
        self.base = local.commit(case.root)
        self.args = case.args
        self.models, self.corrections = self.args.models_dev_sha, self.args.model_prices_sha
        case.generate.side_effect = self.export
        self.directory = Path('artifact')
        self.path = self.directory / nightly.CANDIDATE.name
        self.directory.mkdir()

    def export(self, project, work, report):
        report['outputVersion'] = 10
        for name in (refresh.VERSION, refresh.CONTRACT):
            path = project / name
            path.write_text(path.read_text().replace('9', '10'))
        (project / refresh.PARITY).write_text('        "' + '1' * 64 + '"\n')
        table = json.loads((project / refresh.TABLE).read_text())
        pins = dict(modelsDevCommit=self.models, modelsDevCommittedAt=table['modelsDev']['committedAt'],
                    amendmentsImportedFrom=self.corrections)
        for name in refresh.FIXTURES:
            fixture = json.loads((project / f'fixtures/analysis/{name}.json').read_text())
            session = fixture['session']
            session['costSummary']['priceData'] = pins
            if name == 'failed-usage':
                session['costSummary']['apiEquivalent']['low'] = 0.002
                if 'turns' not in fixture:
                    template = json.loads((project / 'fixtures/analysis/system-context.json').read_text())
                    stats = template['userTurnStats']
                    stats['costUsd'] = dict(stats['calls'], average=0.002, median=0.002, p90=0.002, max=0.002)
                    turn, = template['turns']
                    turn.update(lastCall=len(fixture['modelCalls']), durationMs=12000, status='failed')
                    turn['summary'].update(costSummary=session['costSummary'], reportedReasoningTokens=0)
                    fixture.update(userTurnStats=stats, turns=[turn])
                    session.update(recordsCostComponents=True, callTimingBasis='pi-message-timestamps')
                    for call in fixture['modelCalls']:
                        call['economics']['cacheReadMeasured'] = False
            for turn in fixture.get('turns', []):
                turn['summary']['costSummary']['priceData'] = pins
            (project / f'fixtures/analysis/{name}.json').write_text(json.dumps(fixture))

    def candidate(self):
        self.assertEqual(refresh.run(self.args), 0)
        return nightly.snapshot(self.base, RUN, self.models, self.corrections)

    def receive(self, data, **overrides):
        self.path.write_bytes(data)
        env = dict(PRICE_DIGEST=hashlib.sha256(data).hexdigest(), MODELS_SHA=self.models,
                   CORRECTIONS_SHA=self.corrections)
        return bot.handoff(self.directory, self.base, RUN, {**env, **overrides})

    def test_real_refresh_round_trip_and_commit(self):
        bundle, report = self.receive(self.candidate())
        self.assertTrue(report['changed'])
        head = bot.commit(self.base, bundle['files'])
        self.assertEqual(git('.', 'rev-parse', head + '^').decode().strip(), self.base)
        for path, text in bundle['files'].items():
            self.assertEqual(git('.', 'show', head + ':' + path).decode(), text)
            self.assertTrue(git('.', 'ls-tree', head, path).startswith(b'100644 blob '))

    def test_reject_incomplete_fixture_structures_with_matching_digest(self):
        bundle = nightly.decode(self.candidate())
        for name in ('system-context', 'failed-usage'):
            path = f'fixtures/analysis/{name}.json'
            original = nightly.decode(bundle['files'][path])
            for keys, value in [(('modelCalls', 0), None), (('modelCalls', 0, 'economics'), {}),
                                (('modelCalls', 0, 'economics', 'cacheReadMeasured'), 1),
                                (('turns',), []), (('turns', 0, 'summary', 'reportedUsageCoverage'), None),
                                (('userTurnStats',), 'invalid'), (('userTurnStats', 'calls', 'count'), False)]:
                fixture = deepcopy(original)
                target = fixture
                for key in keys[:-1]:
                    target = target[key]
                target[keys[-1]] = value
                files = {**bundle['files'], path: json.dumps(fixture)}
                with self.subTest(name=name, keys=keys), self.assertRaises(ValueError):
                    self.receive(nightly.encode(dict(bundle, files=files)))
            for key in ('userTurnStats', 'turns'):
                fixture = original.copy()
                del fixture[key]
                files = {**bundle['files'], path: json.dumps(fixture)}
                with self.subTest(name=name, missing=key), self.assertRaises(ValueError):
                    self.receive(nightly.encode(dict(bundle, files=files)))

    def test_billing_modes_must_match_committed_rules_even_with_consistent_report(self):
        rules = Path(refresh.DATA) / 'billing-modes.toml'
        rules.write_text('[[mode]]\nprovider="p"\nbilling="subscription"\nsource="maintained"\n')
        self.base = local.commit(Path('.'))
        before = nightly.effective(json.loads(Path(refresh.TABLE).read_text()), baseline=True)
        data = self.candidate()
        rules.write_text('mode = []')  # A worktree edit must not decide which rules to publish.
        bundle, report = self.receive(data)
        self.assertTrue(report['changes']['billing'])
        table = nightly.decode(bundle['files'][refresh.TABLE])
        mode, = table['billingModes']
        for modes in ([], [dict(mode, provider='other')], [dict(mode, source='other')]):
            table['billingModes'] = modes
            new = nightly.effective(table)
            bundle['report'].update(changes=nightly.compare(before, new), effectiveSha256=nightly.identity(new))
            bundle['files'][refresh.TABLE] = nightly.prices.serialize(table)
            with self.subTest(modes=modes), self.assertRaises(ValueError):
                self.receive(nightly.encode(bundle))

    def test_noop_and_failure_cannot_be_confused(self):
        table = local.table()
        table['providers']['p']['0']['prices'][0]['rates'] = dict(input=3, output=2)
        Path(refresh.TABLE).write_text(json.dumps(table))
        self.base = local.commit(Path('.'))
        bundle, report = self.receive(self.candidate())
        self.assertEqual(bundle['files'], {})
        self.assertFalse(report['changed'])
        for field, value in [('status', 'failed'), ('changed', 0), ('losses', 1), ('effectiveSha256', 'a' * 64)]:
            invalid = deepcopy(bundle)
            invalid['report'][field] = value
            with self.subTest(field=field), self.assertRaises(ValueError):
                self.receive(nightly.encode(invalid))

    def test_unsafe_artifact_and_wrong_digests(self):
        data = self.candidate()
        for value in (data + b'\0', b'{"run":1,"run":2}', b'\xff', b'{}'):
            with self.assertRaises(ValueError):
                self.receive(value)
        for key in ('PRICE_DIGEST', 'MODELS_SHA', 'CORRECTIONS_SHA'):
            with self.assertRaises(ValueError):
                self.receive(data, **{key: HEAD})
        self.path.chmod(0o755)
        with self.assertRaises(ValueError):
            self.receive(data)
        self.path.unlink()
        self.path.symlink_to(nightly.REPORT.absolute())
        with self.assertRaises(ValueError):
            nightly.read_file(self.path)
        Path(refresh.VERSION).chmod(0o755)
        with self.assertRaises(ValueError):
            nightly.snapshot(self.base, RUN, self.models, self.corrections)

    def test_reject_unexpected_paths_data_code_and_report_even_with_matching_digest(self):
        bundle = nightly.decode(self.candidate())
        for key in ('run', '../evil'):
            with self.assertRaises(ValueError):
                self.receive(nightly.encode({**bundle, key: 'other'}))
        for path in (*refresh.OUTPUTS, '../evil'):
            files = bundle['files'].copy()
            files[path] = files.get(path, '') + 'x\n'
            with self.subTest(path=path), self.assertRaises(ValueError):
                self.receive(nightly.encode(dict(bundle, files=files)))
        for field, value in [('changes', {}), ('losses', 0.0), ('changed', False), ('base', HEAD),
                             ('diagnostics', ['@team']), ('extra', 'value'), ('outputVersion', 99)]:
            with self.subTest(field=field), self.assertRaises(ValueError):
                self.receive(nightly.encode(dict(bundle, report={**bundle['report'], field: value})))
        with patch.object(nightly.prices, 'report_price_losses', return_value=26), self.assertRaises(ValueError):
            self.receive(nightly.encode(bundle))
        files = bundle['files']
        files[refresh.VERSION] = files[refresh.VERSION].replace('10', '11')
        with self.assertRaises(ValueError):
            self.receive(nightly.encode(bundle))
        del files[refresh.VERSION]
        with self.assertRaises(ValueError):
            self.receive(nightly.encode(bundle))


def report():
    hostile = '@team\n::warning::[link](url)<script>`'
    return dict(base=BASE, changed=True, effectiveSha256='d' * 64, status='applied', modelsDev=HEAD,
                modelPrices=NEXT, losses=0, diagnostics=[hostile + ': unsupported time condition ' + hostile],
                changes=dict(added={hostile: {}}, removed={}, rates={}, labs={}, billing=None))


def pull(**fields):
    repo = dict(nameWithOwner=bot.REPO)
    return dict(dict(number=7, title=bot.TITLE, body=bot.description(report(), HEAD, RUN), state='OPEN',
                     isDraft=True, author=bot.BOT, editor=None, lastEditedAt=None, headRefOid=HEAD,
                     headRefName=bot.BRANCH, baseRefName='main', headRepository=repo, baseRepository=repo), **fields)


def response(head=HEAD, pr=None):
    return dict(nameWithOwner=bot.REPO, defaultBranchRef=dict(name='main', target=dict(oid=BASE)),
                ref=dict(target=dict(oid=head)) if head else None,
                active=dict(nodes=[pr] if pr and pr['state'] == 'OPEN' else []),
                previous=dict(nodes=[pr] if pr and pr['state'] != 'OPEN' else []))


class Publication(unittest.TestCase):
    def setUp(self):
        self.api = bot.GitHub('fake')
        self.request = self.enterContext(patch.object(self.api, 'request'))
        self.push = self.enterContext(patch.object(self.api, 'push'))
        self.commit = self.enterContext(patch.object(bot, 'commit', return_value=NEXT))
        self.report = report()

    def run_with(self, *states, manual=False):
        self.request.side_effect = [dict(data=dict(repository=s)) if isinstance(s, dict) and 'ref' in s else s
                                    for s in states]
        return bot.publish(self.api, dict(files={}, run=RUN), self.report, manual)

    def test_create_and_sanitise(self):
        empty = response(None)
        body = bot.description(self.report, NEXT, RUN)
        for token in ('@', '::', '<script>', '[link]', 'warning::'):
            self.assertNotIn(token, body)
        self.assertIn('WARNING', body)
        self.assertIn('/actions/runs/' + RUN, body)
        final = response(NEXT, pull(headRefOid=NEXT, body=body))
        self.assertEqual(self.run_with(empty, empty, response(NEXT), {'number': 7}, final), 'create')
        self.push.assert_called_once_with(None, NEXT)
        self.assertTrue(self.request.call_args_list[-2].args[1]['draft'])

    def test_update_and_regenerate_old_base(self):
        for prior in (dict(base=NEXT), dict(effectiveSha256='f' * 64)):
            pr = pull(body=bot.description(dict(self.report, **prior), HEAD, RUN))
            old = response(HEAD, pr)
            pushed = response(NEXT, dict(pr, headRefOid=NEXT))
            updated = response(NEXT, pull(headRefOid=NEXT, body=bot.description(self.report, NEXT, RUN)))
            self.assertEqual(self.run_with(old, old, pushed, {'number': 7}, updated), 'update')
            self.push.assert_called_with(HEAD, NEXT)

    def test_repeat_metadata_only_and_ready(self):
        self.assertEqual(self.run_with(response(HEAD, pull())), 'unchanged')
        self.report.update(modelsDev=BASE, modelPrices=BASE)
        self.assertEqual(self.run_with(response(HEAD, pull())), 'unchanged')
        self.report['changed'] = False
        self.assertEqual(self.run_with(response(HEAD, pull(isDraft=False))), 'paused')
        self.assertEqual(self.run_with(response(None)), 'unchanged')
        self.push.assert_not_called()
        self.commit.assert_not_called()

    def test_revert_and_recovery(self):
        self.report['changed'] = False
        old = response(HEAD, pull())
        closed = pull(state='CLOSED', timelineItems={'nodes': [{'actor': bot.BOT}]})
        self.assertEqual(self.run_with(old, old, {'number': 7}, response(HEAD, closed)), 'close')
        self.push.assert_not_called()
        self.assertEqual(self.request.call_args_list[-2].args[1], {'state': 'closed'})
        self.report['changed'] = True
        for pr in (closed, pull(state='MERGED')):
            self.assertEqual(bot.decide(bot.State(HEAD, pr), self.report, False), 'create')
        closed['timelineItems'] = {'nodes': [{'actor': {'login': 'human'}}]}
        self.assertEqual(self.run_with(response(HEAD, closed), manual=True), 'paused')
        self.assertEqual(self.run_with(response(None, closed)), 'paused')
        self.assertEqual(bot.decide(bot.State(None, closed), self.report, True), 'create')

    def test_refuse_stale_base_unowned_branch_edited_body_or_foreign_pr(self):
        duplicate = response(HEAD, pull())
        duplicate['active']['nodes'].append(pull(number=8))
        stale = response(HEAD, pull())
        stale['defaultBranchRef']['target']['oid'] = NEXT
        for repo in (duplicate, stale, response(HEAD), response(NEXT, pull()), response(None, pull()),
                     *(response(HEAD, pull(**fields)) for fields in [dict(body='fake'), dict(headRefOid=NEXT),
                       dict(author={'login': 'github-actions', '__typename': 'User'}), dict(editor={'login': 'human'}),
                       dict(lastEditedAt='now'), dict(baseRefName='other'), dict(headRefName='different'),
                       dict(headRepository={'nameWithOwner': 'fork/highwater'})])):
            with self.assertRaises(ValueError):
                self.run_with(repo)
        self.push.assert_not_called()

    def test_races_and_partial_failure(self):
        old = response(HEAD, pull())
        self.report['changed'] = False
        with self.assertRaises(ValueError):
            self.run_with(old, response(HEAD, pull(isDraft=False)))
        self.report.update(changed=True, effectiveSha256='a' * 64)
        with self.assertRaises(ValueError):
            self.run_with(old, response(NEXT, pull()))
        self.push.assert_not_called()
        with self.assertRaises(ValueError):
            self.run_with(old, old, response(NEXT, pull(isDraft=False, headRefOid=NEXT)))
        with self.assertRaises(ValueError):
            self.run_with({'errors': [{}]})
        with self.assertRaises(OSError):
            self.run_with(old, old, response(NEXT, pull(headRefOid=NEXT)), OSError())
        with self.assertRaises(ValueError):
            self.run_with(response(NEXT, pull(headRefOid=NEXT)))
        self.request.reset_mock()
        self.push.side_effect = subprocess.CalledProcessError(1, ['git'])
        with self.assertRaises(subprocess.CalledProcessError):
            self.run_with(old, old)
        self.assertEqual(self.request.call_count, 2)

    def test_explicit_push_lease_no_token_in_argv(self):
        with patch.object(subprocess, 'run') as run:
            for old in (None, HEAD):
                bot.GitHub('test-secret').push(old, NEXT)
                args, = run.call_args.args
                self.assertIn('--force-with-lease=' + bot.REF + ':' + (old or ''), args)
                self.assertNotIn('--force', args)
                self.assertNotIn('test-secret', ' '.join(args))


class Workflow(unittest.TestCase):
    def test_full_check_gates_handoff_and_no_change_skips_it(self):
        self.enterContext(chdir(self.enterContext(tempfile.TemporaryDirectory())))
        self.enterContext(patch.dict(os.environ, GITHUB_OUTPUT='output', GITHUB_STEP_SUMMARY='summary'))
        self.enterContext(patch.object(nightly, 'context', return_value=(BASE, RUN)))
        self.enterContext(patch.object(nightly, 'git', return_value=f'{BASE}\t{nightly.BASE}\n'.encode()))
        self.enterContext(patch.object(nightly, 'clone', side_effect=[HEAD, NEXT] * 4))
        run = self.enterContext(patch.object(subprocess, 'run'))
        snapshot = self.enterContext(patch.object(nightly, 'snapshot'))
        logs = self.enterContext(redirect_stdout(StringIO()))
        success = subprocess.CompletedProcess([], 0)
        failed = subprocess.CompletedProcess([], 1, stderr=b'::warning::@everyone')
        for changed, results in [(True, [failed]), (True, [success, success]),
                                 (False, [success]), (True, [success, failed])]:
            responses = iter(results)

            def invoke(command, **kwargs):
                if command == ['scripts/check.sh', '--full']:
                    self.assertEqual(kwargs['stderr'], subprocess.STDOUT)
                    self.assertNotIn('GITHUB_STEP_SUMMARY', kwargs['env'])
                    kwargs['stdout'].write(b'x' * nightly.LOG_LIMIT + b'\n::warning::@everyone\x1b\nFAILED: example.py:420\n')
                return next(responses)

            snapshot.return_value = nightly.encode(dict(report=dict(report(), changed=changed)))
            run.reset_mock()
            run.side_effect = invoke
            if nightly.CANDIDATE.exists():
                nightly.CANDIDATE.unlink()
                Path('output').unlink()
            self.assertEqual(nightly.generate(), int(failed in results))
            self.assertEqual(nightly.CANDIDATE.exists(), failed not in results)
            self.assertEqual(Path('output').exists(), failed not in results)
            self.assertEqual(nightly.DIAGNOSTIC.exists(), results == [success, failed])
            self.assertIn('--apply', run.call_args_list[0].args[0])
            self.assertNotIn('GITHUB_OUTPUT', run.call_args_list[0].kwargs['env'])
            if changed and results[0] == success:
                self.assertEqual(run.call_args.args[0], ['scripts/check.sh', '--full'])
            else:
                self.assertEqual(run.call_count, 1)
        diagnostic = nightly.DIAGNOSTIC.read_bytes()
        self.assertLess(len(diagnostic), nightly.LOG_LIMIT + 128)
        self.assertIn(b'Earlier output omitted', diagnostic)
        self.assertIn(b'::warning::@everyone', diagnostic)
        self.assertIn(b'FAILED: example.py:420', diagnostic)
        self.assertNotIn(b'\x1b', diagnostic)
        for text in (logs.getvalue(), Path('summary').read_text()):
            self.assertNotIn('::warning::', text)
            self.assertNotIn('@everyone', text)
            self.assertIn('Validation failed', text)

    def test_exact_context_guard_runs_first_and_blocks_publication_on_failure(self):
        workflow = (Path(__file__).resolve().parents[2] / '.github/workflows/prices.yml').read_text()
        generation, publication = workflow.split('\n  publish:\n')
        steps = generation.split('    steps:')[1].split('\n      - ')
        guard, checkout = steps[1:3]
        self.assertTrue(guard.startswith('name: Verify trusted event and branch'))
        self.assertIn('DEFAULT_BRANCH: ${{ github.event.repository.default_branch }}', guard)
        self.assertTrue(checkout.startswith('uses: actions/checkout@'))
        self.assertNotIn('continue-on-error', generation)
        self.assertIn('needs: generate', publication)
        self.assertNotIn('if:', publication)
        script = guard.split('run: |\n')[1]
        self.assertNotIn('${{', script)
        trusted = dict(GITHUB_REPOSITORY=nightly.REPO, GITHUB_REF=nightly.BASE,
                       DEFAULT_BRANCH='main', GITHUB_EVENT_NAME='workflow_dispatch')
        for event in ('schedule', 'workflow_dispatch'):
            subprocess.run(['bash', '-c', script], env=dict(trusted, GITHUB_EVENT_NAME=event), check=True)
        for key, value in [('GITHUB_REPOSITORY', 'Nickcox/highwater'), ('GITHUB_REPOSITORY', 'other/highwater'),
                           ('GITHUB_REF', 'refs/heads/Main'), ('GITHUB_REF', 'refs/tags/main'),
                           ('DEFAULT_BRANCH', 'Main'), ('GITHUB_EVENT_NAME', 'Schedule'),
                           ('GITHUB_EVENT_NAME', 'pull_request')]:
            with self.subTest(key=key, value=value):
                result = subprocess.run(['bash', '-c', script], env={**trusted, key: value})
                self.assertNotEqual(result.returncode, 0)

    def test_isolation(self):
        workflow = (Path(__file__).resolve().parents[2] / '.github/workflows/prices.yml').read_text()
        generation, publication = workflow.split('\n  publish:\n')
        for line in workflow.splitlines():
            if 'uses:' in line:
                self.assertRegex(line, r'^\s*- uses: actions/[a-z-]+@[0-9a-f]{40} # v\d+\.\d+\.\d+$')
        self.assertIn("cron: '17 3 * * *'", generation)
        self.assertIn('timezone: Australia/Sydney', generation)
        self.assertIn('workflow_dispatch:', generation)
        self.assertIn('cancel-in-progress: false', generation)
        self.assertNotIn('pull_request', workflow)
        self.assertNotIn('write', generation)
        self.assertNotIn('github.token', generation)
        self.assertIn("if: failure() && steps.refresh.outcome == 'failure'", generation)
        self.assertIn('path: target/untrusted-price-check.txt', generation)
        self.assertNotIn('untrusted-price-check', publication)
        self.assertIn('needs: generate', publication)
        self.assertEqual(workflow.count('persist-credentials: false'), 2)
        self.assertEqual(workflow.count('ref: ${{ github.sha }}'), 2)
        self.assertEqual(workflow.count('runs-on: ubuntu-latest'), 2)
        self.assertEqual(publication.count(': write'), 2)
        self.assertEqual(publication.count('github.token'), 1)
        self.assertNotIn('cache@', workflow)
        self.assertNotIn('--allow-price-loss', workflow)

    def test_context_requires_exact_base_event_repo_and_branch(self):
        values = dict(GITHUB_REPOSITORY=nightly.REPO, GITHUB_REF=nightly.BASE, GITHUB_EVENT_NAME='schedule',
                      GITHUB_SHA=BASE, GITHUB_RUN_ID='123', GITHUB_RUN_ATTEMPT='1')
        with patch.dict(os.environ, values), patch.object(nightly, 'git', return_value=BASE.encode()):
            self.assertEqual(nightly.context(), (BASE, RUN))
            for key, value in zip(values, ('foreign/repo', 'refs/tags/main', 'pull_request', HEAD, 'x', '0')):
                with patch.dict(os.environ, {key: value}), self.assertRaises(ValueError):
                    nightly.context()
