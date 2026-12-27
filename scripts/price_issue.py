"""Preview the nightly price issue, or apply a successful preview with --update."""

import argparse
from datetime import datetime
import json
from pathlib import Path
import re
import subprocess
from types import SimpleNamespace
from zoneinfo import ZoneInfo

from price_changes import counts, identity, review
from price_inputs import git
import refresh_prices

TITLE = 'New model prices are available'
BOT = 'github-actions[bot]'
MARKER = re.compile(r'<!-- highwater-prices: ([0-9a-f]{64}|resolved) -->')
PREVIEW = Path('target/price-issue.md')
# Only changes at these direct providers and model makers, or to billing rules, warrant an issue.
NOTABLE = ('anthropic', 'openai', 'google', 'xai', 'deepseek', 'mistral', 'github-copilot',
           'opencode', 'moonshotai', 'zai', 'alibaba', 'minimax')


def body_for(report, date):
    if not report['changed']:
        return ''
    changes = {'billing': report['changes']['billing']}
    other, providers = {}, set()
    for kind in ('added', 'removed', 'rates', 'labs'):
        changes[kind], other[kind] = {}, {}
        for key, value in report['changes'][kind].items():
            provider = key.split('/', 1)[0]
            if provider in NOTABLE:
                changes[kind][key] = value
            else:
                providers.add(provider)
                other[kind][key] = value
    if not any(changes.values()):
        return ''
    summary = review(dict(report, changes=changes), issue_providers=NOTABLE)
    return (f'<!-- highwater-prices: {identity(changes)} -->\nChecked: {date}\n\n'
            f'{summary}\nOther providers ({len(providers)}): {counts(other)}\n\n'
            'Close this issue to ignore these changes until they differ.\n\n'
            'Refresh from the repository root with both full clones under `target/`:\n\n'
            f"```sh\npython3 scripts/refresh_prices.py --models-dev target/models.dev "
            f"--models-dev-sha {report['modelsDev']} --model-prices target/model-prices "
            f"--model-prices-sha {report['modelPrices']} --apply\n```\n")


def preview():
    PREVIEW.unlink(missing_ok=True)
    models, corrections = Path('target/models.dev'), Path('target/model-prices')
    args = SimpleNamespace(models_dev=models, model_prices=corrections, apply=False,
                           models_dev_sha=git(models, 'rev-parse', 'HEAD').decode().strip(),
                           model_prices_sha=git(corrections, 'rev-parse', 'HEAD').decode().strip())
    if refresh_prices.run(args):
        raise SystemExit(1)
    report = json.loads(Path('target/price-refresh.json').read_bytes())
    PREVIEW.write_text(body_for(report, datetime.now(ZoneInfo('Australia/Sydney')).date()))


class GitHub:
    path = 'repos/nickcox/highwater/issues'

    def issues(self):
        query = '?state=all&creator=github-actions%5Bbot%5D&sort=created&direction=desc&per_page=100'
        pages = subprocess.check_output(['gh', 'api', self.path + query, '--paginate', '--slurp'])
        return (issue for page in json.loads(pages) for issue in page)

    def write(self, number=None, **fields):
        path = self.path if number is None else f'{self.path}/{number}'
        subprocess.run(['gh', 'api', path, '--method', 'POST' if number is None else 'PATCH',
                        '--input', '-', '--silent'], input=json.dumps(fields).encode(), check=True)


def update(api, body):
    def without_date(text):
        return [line for line in text.splitlines() if not line.startswith('Checked: ')]

    owned = [issue for issue in api.issues() if 'pull_request' not in issue
             and issue['user']['login'] == BOT and MARKER.match(issue['body'] or '')]
    if body and any(issue['state'] == 'closed' and issue['body'].startswith(MARKER.match(body)[0])
                    for issue in owned):
        body = ''
    opened = [issue for issue in owned if issue['state'] == 'open']
    for issue in opened[1:] if body else opened:
        # A closed issue with the original marker means the maintainer declined these changes.
        resolved = MARKER.sub('<!-- highwater-prices: resolved -->', issue['body'], count=1)
        api.write(issue['number'], state='closed', body=resolved)
    if not body:
        return
    if opened:
        if without_date(opened[0]['body']) != without_date(body):
            api.write(opened[0]['number'], body=body)
    else:
        api.write(title=TITLE, body=body)


if __name__ == '__main__':
    refresh_prices.isolate_git()
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--update', action='store_true')
    if parser.parse_args().update:
        update(GitHub(), PREVIEW.read_text())
    else:
        preview()
