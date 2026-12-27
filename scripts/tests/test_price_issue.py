"""Issue tests use no network or credentials."""

import unittest

from test_refresh_prices import DAY, period, table
from price_changes import compare, effective
from price_issue import BOT, TITLE, body_for, update


class FakeGitHub:
    def __init__(self):
        self.items = []
        self.writes = 0

    def issues(self):
        return self.items

    def write(self, number=None, **fields):
        self.writes += 1
        if number is None:
            self.items.insert(0, dict(number=len(self.items) + 1, user={'login': BOT}, state='open', **fields))
        else:
            next(i for i in self.items if i['number'] == number).update(fields)


def report(rate=2, provider='anthropic'):
    before, after = table(), table()
    after['providers']['p']['0']['prices'].append(period(DAY, {'input': rate, 'output': 2}))
    for data in (before, after):
        data['providers'][provider] = data['providers'].pop('p')
    changes = compare(effective(before), effective(after))
    return dict(modelsDev='a' * 40, modelPrices='b' * 40, changed=True, changes=changes, losses=0, diagnostics=[])


class PriceIssue(unittest.TestCase):
    def test_only_bot_issue_changes_and_date_alone_does_not_edit(self):
        api = FakeGitHub()
        body = body_for(report(), '2026-01-01')
        person = dict(title=TITLE, user={'login': 'person'}, state='open', body=body)
        pr = dict(person, user={'login': BOT}, pull_request={})
        api.items.extend([person, pr])
        update(api, body)
        issue = api.items[0]
        self.assertEqual(issue['title'], TITLE)
        update(api, body_for(report(), '2026-01-02'))
        self.assertEqual(api.writes, 1)
        changed = body_for(report(3), '2026-01-03')
        update(api, changed)
        self.assertEqual(issue['body'], changed)
        update(api, body_for({'changed': False}, '2026-01-04'))
        self.assertEqual(issue['state'], 'closed')
        update(api, changed)
        self.assertEqual(api.writes, 4)
        self.assertEqual(len(api.items), 4)
        self.assertEqual(api.items[0]['state'], 'open')
        for other in (person, pr):
            self.assertEqual((other['body'], other['state']), (body, 'open'))

    def test_reseller_changes_alone_close_the_issue_but_billing_rules_count(self):
        api = FakeGitHub()
        data = report(provider='reseller')
        quiet = body_for(data, '2026-01-01')
        update(api, quiet)
        self.assertEqual(api.writes, 0)
        data['changes']['billing'] = [[], [{'provider': 'reseller'}]]
        update(api, body_for(data, '2026-01-02'))
        self.assertIn('billing rules changed', api.items[0]['body'])
        update(api, quiet)
        self.assertEqual(api.items[0]['state'], 'closed')

    def test_manual_closure_ignores_new_pins_and_resellers_but_not_new_notable_rates(self):
        api = FakeGitHub()
        update(api, body_for(report(), '2026-01-01'))
        api.items[0]['state'] = 'closed'
        data = report(provider='reseller')
        update(api, body_for(data, '2026-01-02'))
        data['changes']['rates'].update(report()['changes']['rates'])
        update(api, body_for(dict(data, modelsDev='c' * 40), '2026-01-02'))
        self.assertEqual(api.writes, 1)
        update(api, body_for(report(4), '2026-01-03'))
        self.assertEqual([i['state'] for i in api.items], ['open', 'closed'])

    def test_older_declined_changes_stay_closed_with_or_without_an_open_issue(self):
        api = FakeGitHub()
        declined = body_for(report(), '2026-01-01')
        update(api, declined)
        api.items[0]['state'] = 'closed'
        update(api, body_for(report(3), '2026-01-02'))
        update(api, declined)
        self.assertEqual(api.items[0]['state'], 'closed')
        self.assertIn('resolved', api.items[0]['body'])
        update(api, declined)
        self.assertEqual(len(api.items), 2)

    def test_new_source_revisions_update_the_command_without_creating_an_issue(self):
        api = FakeGitHub()
        update(api, body_for(report(), '2026-01-01'))
        latest = body_for(dict(report(), modelsDev='c' * 40), '2026-01-02')
        update(api, latest)
        self.assertEqual([i['body'] for i in api.items], [latest])
        self.assertIn('--models-dev-sha ' + 'c' * 40, latest)

    def test_missing_prices_precede_current_future_lost_and_past_prices(self):
        data = report()
        changes = data['changes']
        row, = changes['rates']['anthropic/0']
        row['start'] = None
        changes['added']['anthropic/new'] = {'rates': {'': row['after']}}
        changes['rates']['openai/future'] = [dict(row, start='2099-01-01T00:00:00Z')]
        changes['rates']['google/past'] = [dict(row, end='2000-01-01T00:00:00Z')]
        changes['rates']['xai/lost'] = [dict(row, after=None)]
        body = body_for(data, '2026-01-01')
        self.assertNotIn('from the beginning', body)
        self.assertEqual([line.split('`')[1] for line in body.splitlines() if line.startswith('- ')],
                         ['anthropic/new', 'anthropic/0', 'openai/future', 'xai/lost', 'google/past'])

    def test_bounded_safe_first_party_details(self):
        data = report()
        rates = data['changes']['rates']
        rows = rates.pop('anthropic/0')
        rates.update({f'xai/{i}': rows for i in range(1000)})
        rates['aaa/reseller'] = rows
        rates['anthropic/@team`[x](https://example.org)<b>'] = rows
        body = body_for(data, '2026-01-01')
        self.assertLess(len(body), 26000)
        self.assertIn('entries omitted', body)
        self.assertIn('anthropic/', body)
        self.assertNotIn('aaa/', body)
        self.assertIn('Other providers (1): Added: 0. Removed: 0. Changed: 1.', body)
        self.assertIn(f'from {DAY}: 1.0/2.0/1.0/1.0 to 2.0/2.0/2.0/2.0', body)
        self.assertIn('25%', body)
        self.assertIn('--apply', body)
        for token in ('@', '[x]', 'https:', '<b>', 'team`'):
            self.assertNotIn(token, body)
