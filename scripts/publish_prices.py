"""Publish one validated nightly result. Never check out the proposed tree or the remote head."""

import base64
from dataclasses import dataclass
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
from urllib.error import HTTPError
from urllib.request import build_opener, HTTPRedirectHandler, Request

from nightly_prices import (CANDIDATE, REPO, URL, context, decode, encode, git, read_file,
                            reproduce, require, review, sha, summary, validate)

BRANCH = 'automation/update-model-prices'
REF = 'refs/heads/' + BRANCH
TITLE = 'Update model prices'
BOT = {'login': 'github-actions', '__typename': 'Bot'}
MARKER = r'<!-- highwater-prices ([0-9a-f]{40}) ([0-9a-f]{40}) ([0-9a-f]{64}) -->'

# Include closed requests so that a surviving branch can only be reused at its last published head.
QUERY = '''
fragment Details on PullRequest {
  number state isDraft title body lastEditedAt editor { login __typename } author { login __typename }
  baseRefName baseRepository { nameWithOwner } headRefName headRepository { nameWithOwner } headRefOid
}
query {
  repository(owner:"nickcox", name:"highwater") {
    nameWithOwner defaultBranchRef { name target { oid } }
    ref(qualifiedName:"refs/heads/automation/update-model-prices") { target { oid } }
    active: pullRequests(headRefName:"automation/update-model-prices", states:[OPEN], first:2) {
      nodes { ...Details }
    }
    previous: pullRequests(headRefName:"automation/update-model-prices", states:[CLOSED, MERGED],
                           orderBy:{field:CREATED_AT,direction:DESC}, first:1) {
      nodes { ...Details timelineItems(last:1, itemTypes:[CLOSED_EVENT]) {
        nodes { ... on ClosedEvent { actor { login __typename } } }
      } }
    }
  }
}'''


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


@dataclass(frozen=True)
class State:
    head: str | None
    pr: dict | None


def inspect(repo, base):
    default = repo['defaultBranchRef']
    require(repo['nameWithOwner'] == REPO and default['name'] == 'main' and default['target']['oid'] == base,
            'default branch changed')
    head = None if repo['ref'] is None else sha(repo['ref']['target']['oid'])
    active = repo['active']['nodes']
    require(len(active) <= 1, 'ambiguous pull requests')
    prs = active or repo['previous']['nodes']
    require(isinstance(active, list) and isinstance(prs, list))
    if not prs:
        return State(head, None)
    pr, = prs
    require(pr['baseRepository']['nameWithOwner'] == pr['headRepository']['nameWithOwner'] == REPO and
            pr['baseRefName'] == 'main' and pr['headRefName'] == BRANCH and
            pr['author'] == BOT and pr['title'] == TITLE and type(pr['isDraft']) is bool and
            type(pr['number']) is int and pr['number'] > 0)
    # A maintainer could forge the marker in an editable body. Only accept bot edits.
    require(pr['editor'] == BOT or (pr['editor'] is None and pr['lastEditedAt'] is None))
    require(pr['state'] == 'OPEN' if active else pr['state'] in ('MERGED', 'CLOSED'))
    sha(pr['headRefOid'])
    return State(head, pr)


def decide(state, report, manual):
    head, pr = state.head, state.pr
    if pr:
        marker = re.fullmatch(MARKER, pr['body'].splitlines()[0])
        require(marker, 'unrecognised publication marker')
        if pr['state'] == 'CLOSED' and pr['timelineItems']['nodes'] != [{'actor': BOT}]:
            # After a partial update the closed PR can name a newer commit than its body.
            # Only start afresh if a maintainer removed the branch and explicitly dispatched.
            if head or not manual:
                return 'paused'
            return 'create' if report['changed'] else 'unchanged'
        require(marker[1] == pr['headRefOid'], 'unrecognised published head')
        require(head == marker[1] or (head is None and pr['state'] != 'OPEN'), 'branch moved')
        if pr['state'] == 'OPEN':
            if not pr['isDraft']:
                return 'paused'
            if not report['changed']:
                return 'close'
            if (marker[2], marker[3]) == (report['base'], report['effectiveSha256']):
                return 'unchanged'
            return 'update'
    else:
        require(head is None, 'unowned branch')
    return 'create' if report['changed'] else 'unchanged'


def description(report, head, run):
    marker = f"<!-- highwater-prices {sha(head)} {report['base']} {report['effectiveSha256']} -->"
    text = f'''{marker}
{review(report)}
[Download the exact price-report JSON from this run]({URL}/actions/runs/{run}).

Check lost coverage, lab links, warnings and fixture changes. Reproduce from the base above with full clones and the prerequisites in `data/prices/README.md`:

{reproduce(report['modelsDev'], report['modelPrices'])}

Run `scripts/check.sh --full`. Select **Approve workflows to run** for the latest proposed merge, then review separately. Mark ready to pause updates. Merge manually only after review and passing checks.'''
    require(len(text) < 16000)
    return text


def commit(base, files):
    # The fresh checkout's index starts at base. Never materialise paths from the artifact.
    require(not git('.', 'diff', '--cached', '--name-only', base))
    for name, text in files.items():
        blob = subprocess.run(['git', 'hash-object', '-w', '--stdin'], input=text.encode(),
                              capture_output=True, check=True).stdout.decode().strip()
        git('.', 'update-index', '--cacheinfo', '100644', sha(blob), name)
    tree = git('.', 'write-tree').decode().strip()
    return sha(git('.', '-c', 'user.name=github-actions[bot]',
                   '-c', 'user.email=41898282+github-actions[bot]@users.noreply.github.com',
                   'commit-tree', tree, '-p', base, '-m', TITLE).decode().strip())


class GitHub:
    def __init__(self, token):
        self.token = token

    def request(self, path, data, method='POST'):
        request = Request('https://api.github.com' + path, encode(data), method=method, headers={
            'Authorization': 'Bearer ' + self.token, 'Content-Type': 'application/json',
            'Accept': 'application/vnd.github+json', 'User-Agent': 'highwater-price-refresh'})
        with build_opener(NoRedirect).open(request, timeout=30) as response:
            return json.load(response)

    def state(self, base):
        response = self.request('/graphql', {'query': QUERY})
        require('errors' not in response)
        return inspect(response['data']['repository'], base)

    def push(self, old, new):
        auth = base64.b64encode(('x-access-token:' + self.token).encode()).decode()
        env = dict(os.environ, GIT_CONFIG_COUNT='1', GIT_CONFIG_KEY_0='http.https://github.com/.extraheader',
                   GIT_CONFIG_VALUE_0='Authorization: Basic ' + auth, GIT_TERMINAL_PROMPT='0')
        subprocess.run(['git', '-c', 'http.followRedirects=false', 'push', '--no-verify',
                        '--force-with-lease=' + REF + ':' + (old or ''), URL + '.git', new + ':' + REF],
                       env=env, capture_output=True, check=True)

    def change(self, action, pr, body):
        path = '/repos/' + REPO + '/pulls'
        if action == 'create':
            return self.request(path, dict(base='main', head=BRANCH, title=TITLE, draft=True, body=body))
        fields = {'state': 'closed'} if action == 'close' else {'body': body}
        return self.request(path + '/' + str(pr['number']), fields, 'PATCH')


def publish(api, bundle, report, manual):
    base = report['base']
    state = api.state(base)
    action = decide(state, report, manual)
    if action in ('paused', 'unchanged'):
        return action
    pr = state.pr
    head, body = state.head, None
    if action != 'close':
        head = commit(base, bundle['files'])
        body = description(report, head, bundle['run'])
        require(api.state(base) == state, 'state changed before push')
        api.push(state.head, head)
        if action == 'update':
            pr = dict(pr, headRefOid=head)
    # GitHub has no atomic operation covering the base, the leased ref and PR metadata.
    require(api.state(base) == State(head, pr), 'state changed before PR mutation')
    result = api.change(action, pr, body)
    final = api.state(base)
    require(final.head == head and final.pr['number'] == result['number'] and
            final.pr['headRefOid'] == head and final.pr['isDraft'])
    if action == 'close':
        require(final.pr['state'] == 'CLOSED' and final.pr['number'] == pr['number'])
    else:
        require(final.pr['state'] == 'OPEN' and final.pr['body'].splitlines() == body.splitlines())
    return action


def handoff(directory, base, run, env):
    path = directory / CANDIDATE.name
    require(list(directory.iterdir()) == [path])
    content = read_file(path)
    require(hashlib.sha256(content).hexdigest() == env['PRICE_DIGEST'])
    bundle = decode(content.decode())
    require(encode(bundle) == content)
    report = validate(bundle, base, run, env['MODELS_SHA'], env['CORRECTIONS_SHA'])
    return bundle, report


if __name__ == '__main__':
    try:
        token = os.environ.pop('GH_TOKEN')
        base, run = context()
        bundle, report = handoff(Path(os.environ['RUNNER_TEMP']) / 'candidate', base, run, os.environ)
        result = publish(GitHub(token), bundle, report, os.environ['GITHUB_EVENT_NAME'] == 'workflow_dispatch')
        summary('Price draft: ' + result)
    except Exception as error:
        if isinstance(error, HTTPError):
            summary(f'GitHub API request failed (HTTP {int(error.code)}).')
        elif isinstance(error, subprocess.CalledProcessError):
            summary(f'Git exited with status {error.returncode}. Check branch rules and the expected head.')
        summary('Publication stopped. Check the handoff, current base, branch and PR before retrying. '
                'See docs/development.md for recovery.')
        raise SystemExit(1)
