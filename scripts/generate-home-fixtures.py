#!/usr/bin/env python3
"""Generate the synthetic sessions behind the integrated Home browser test.

The test works its expected figures out by hand from these calls and prompts. Times are UTC and
chosen for a server in Australia/Sydney. Each scenario has its own month."""

import argparse
import json
from pathlib import Path


def lines(path, records):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(''.join(json.dumps(record, separators=(',', ':')) + '\n' for record in records))


def pi(root, name, project, entries):
    """Entries are prompts, as (time, text), or calls, as (time, provider, model, usage, stop)."""
    records = [{'type': 'session', 'version': 3, 'id': name,
                'timestamp': '2026-01-01T00:00:00Z'}]
    if project:
        records[0]['cwd'] = f'/synthetic/{project}'
    parent = None
    for index, entry in enumerate(entries):
        if len(entry) == 2:
            message = {'role': 'user', 'content': [{'type': 'text', 'text': entry[1]}]}
        else:
            _, provider, model, usage, stop = entry
            message = {'role': 'assistant', 'content': [{'type': 'text', 'text': 'Done.'}],
                       'usage': usage, 'stopReason': stop}
            if model:
                message.update(provider=provider, model=model, api='openai-responses')
        record = {'type': 'message', 'id': f'{name}-{index}', 'parentId': parent,
                  'message': message}
        if entry[0]:
            record['timestamp'] = entry[0]
        records.append(record)
        parent = record['id']
    lines(root / f'{name}.jsonl', records)


def used(cost=None, input=10, read=0, output=5):
    usage = {'input': input, 'cacheRead': read, 'cacheWrite': 0, 'output': output}
    if cost is not None:
        usage['cost'] = {'total': cost}
    return usage


def call(time, cost, provider='openai', model='model-c', **usage):
    return (time, provider, model, used(cost, **usage), 'stop')


def claude(root, project, session, prompt, time, input_tokens, agent=None):
    """A Claude Code session, or one of its subagents, with one prompt and one Sonnet 5.5 call."""
    common = {'cwd': f'/synthetic/{project}', 'sessionId': session, 'version': '2.1.287',
              'isSidechain': bool(agent), 'userType': 'external'}
    if agent:
        common['agentId'] = agent
    name = agent or session[:8]
    records = [
        {**common, 'type': 'user', 'uuid': f'{name}-u', 'parentUuid': None, 'timestamp': time,
         'message': {'role': 'user', 'content': prompt}},
        {**common, 'type': 'assistant', 'uuid': f'{name}-a', 'parentUuid': f'{name}-u',
         'timestamp': time, 'requestId': f'req-{name}',
         'message': {'model': 'claude-sonnet-5-5', 'id': f'msg-{name}', 'type': 'message',
                     'role': 'assistant', 'content': [{'type': 'text', 'text': 'Done.'}],
                     'stop_reason': 'end_turn',
                     'usage': {'input_tokens': input_tokens, 'cache_creation_input_tokens': 0,
                               'cache_read_input_tokens': 0, 'output_tokens': 0}}},
    ]
    folder = root / f'-synthetic-{project}'
    if not agent:
        lines(folder / f'{session}.jsonl', records)
        return
    child = folder / session / 'subagents' / f'agent-{agent}.jsonl'
    lines(child, records)
    child.with_suffix('.meta.json').write_text(
        json.dumps({'agentType': 'general-purpose', 'description': prompt}))


def generate(pi_root, claude_root):
    # June: the design's worked example, then five more models that week at $1 and 90 of 100.
    pi(pi_root, 'worked', 'Atlas', [
        ('2026-06-01T00:00:00Z', 'Example request'),
        call('2026-06-01T13:58:00Z', 0.2, 'openai', 'model-a', input=20, read=80),
        call('2026-06-01T14:02:00Z', 0.4, 'github-copilot', 'model-b', input=280, read=20),
        *(call('2026-06-02T01:00:00Z', 1, model=f'model-{letter}', read=90) for letter in 'cdefg'),
    ])

    # July: one prompt and $1 in each of five projects, then $0.20 for one and $1.20 for three.
    costs = {'Birch': (1, 1), 'Cedar': (1, 1), 'Dune': (1, 1), 'Elm': (1, 1), 'Fern': (1, 1),
             'Gum': (1, 0.2), 'Hazel': (3, 1.2)}
    for project, (prompts, cost) in costs.items():
        pi(pi_root, f'other-{project}', project, [
            *(('2026-07-07T01:00:00Z', f'Request {n}') for n in range(prompts)),
            call('2026-07-07T02:00:00Z', cost),
        ])

    # August: token coverage. A measured zero on the 3rd, then on the 4th input only, output only,
    # neither and a failed placeholder. Claude Code has the one fully measured call, on the 5th.
    free = ('agnes', 'agnes-2.0-flash')
    pi(pi_root, 'coverage', 'Ivy', [
        ('2026-08-03T01:00:00Z', *free, used(input=0, output=0), 'stop'),
        ('2026-08-04T01:00:00Z', *free, {'input': 10, 'cacheRead': 0, 'cacheWrite': 0}, 'stop'),
        ('2026-08-04T01:00:01Z', *free, {'output': 5}, 'stop'),
        ('2026-08-04T01:00:02Z', *free, {}, 'stop'),
        ('2026-08-04T01:00:03Z', *free, {**used(input=0, output=0), 'totalTokens': 0}, 'error'),
    ])
    claude(claude_root, 'Ivy', '00000001-0000-4000-8000-000000000000', 'Measure the tokens',
           '2026-08-05T01:00:00Z', 1000)

    # September: two prompts, one $0.20 call and one call without a price.
    pi(pi_root, 'unpriced', 'Juniper', [
        ('2026-09-08T01:00:00Z', 'First'),
        call('2026-09-08T01:01:00Z', 0.2),
        ('2026-09-08T01:02:00Z', 'Second, about the quokka'),
        call('2026-09-08T01:03:00Z', None, 'example', 'unlisted-model'),
    ])

    # A parent with $0.20 of calls and one prompt, and a child with $0.40 and a searchable prompt.
    session = '00000002-0000-4000-8000-000000000000'
    claude(claude_root, 'Orchard', session, 'Plan the orchard', '2026-11-10T01:00:00Z', 100_000)
    claude(claude_root, 'Orchard', session, 'Find the zebrafish', '2026-11-10T01:00:01Z', 200_000,
           agent='a1')

    # Half an hour either side of two Sydney midnights around each daylight saving transition:
    # April ends it (UTC+11 to +10) and October starts it (+10 to +11).
    pi(pi_root, 'clocks', 'Larch', [
        call(time, cost) for time, cost in (
            ('2026-04-04T12:30:00Z', 1), ('2026-04-04T13:30:00Z', 2),
            ('2026-04-05T13:30:00Z', 4), ('2026-04-05T14:30:00Z', 8),
            ('2026-10-03T13:30:00Z', 1), ('2026-10-03T14:30:00Z', 2),
            ('2026-10-04T12:30:00Z', 4), ('2026-10-04T13:30:00Z', 8))
    ])

    # May: no working directory, no model or provider, and a call and two prompts without times.
    pi(pi_root, 'unknown', None, [
        ('2026-05-05T01:00:00Z', 'Unknown names'),
        call('2026-05-05T01:01:00Z', 0.5, None, None),
        (None, 'Undated request'),
        (None, 'Second undated request'),
        call(None, 0.25),
    ])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--pi-root', type=Path, required=True)
    parser.add_argument('--claude-root', type=Path, required=True)
    args = parser.parse_args()
    generate(args.pi_root, args.claude_root)


if __name__ == '__main__':
    main()
