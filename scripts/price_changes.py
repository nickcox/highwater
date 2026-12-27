"""Validate schema 1 and compare prices, not the provenance of each observation."""

from datetime import UTC, datetime
from decimal import Decimal
import hashlib
import importlib
import json
import re

from price_inputs import require

prices = importlib.import_module('update-prices')
FIELDS = {'input', 'output', 'cacheRead', 'cacheWrite'}


def identifier(value):
    require(isinstance(value, str) and value.strip() and value.isprintable())
    return value


def effective_rates(rates):
    """Resolve rates as pricing::calculate does, and preserve Rates::is_free."""
    require({'input', 'output'} <= rates.keys() <= FIELDS | {'tiers'})
    require(isinstance(rates.get('tiers', []), list))

    def resolve(tier):
        # A tier inherits explicit base cache prices, not base cache fallbacks.
        values = {**rates, **tier}
        row = {}
        for field in FIELDS:
            value = prices._number(values.get(field, values['input']))
            require(value is not None, 'invalid rate in generated price table')
            row[field] = value or 0.0  # normalise signed zero as well as integer rates
        return row

    base = previous_row = resolve({})
    tiers = []
    previous = -1
    for tier in rates.get('tiers', []):
        size = tier['above']
        require(type(size) is int and previous < size < 2**64)
        previous = size
        require({'above'} < tier.keys() <= FIELDS | {'above'})
        row = resolve(tier)
        if row != previous_row:
            tiers.append({'above': size, **row})
            previous_row = row
    # Even a redundant tier prevents a zero-priced listing being classed as free.
    return {**base, 'tiers': tiers, 'free': not rates.get('tiers') and not any(base.values())}


def timestamp(text):
    at = prices.parse_time(text)
    require(prices.format_time(at) == text and at.microsecond % 1000 == 0)
    return at


def effective(table, *, baseline=False):
    require(table['schema'] == 1 and type(table['schema']) is int and table['providers'])
    modes = []
    require(isinstance(table['billingModes'], list))
    for mode in table['billingModes']:
        require(mode.keys() <= {'provider', 'billing', 'priceProvider', 'harness', 'source',
                                'validFrom', 'validUntil'})
        identifier(mode['provider'])
        identifier(mode['source'])
        require(mode['billing'] in prices.BILLING)
        if 'priceProvider' in mode:
            require(mode['priceProvider'] in table['providers'])
        if 'harness' in mode:
            identifier(mode['harness'])
        start = timestamp(mode['validFrom']) if 'validFrom' in mode else prices.EARLIEST
        if 'validUntil' in mode:
            require(timestamp(mode['validUntil']) > start)
        modes.append({k: v for k, v in mode.items() if k != 'source'})

    models = {}
    for provider, listings in table['providers'].items():
        require('/' not in identifier(provider) and listings)
        for model, listing in listings.items():
            key = provider + '/' + identifier(model)
            require(listing.keys() <= {'prices', 'labEquivalent'})
            lab = listing.get('labEquivalent')
            if 'labEquivalent' in listing:
                source, name = identifier(lab).split('/', 1)
                require(baseline or (lab != key and name in table['providers'].get(source, {})))
            periods = {}
            previous = prices.EARLIEST
            require(isinstance(listing['prices'], list))
            for period in listing['prices']:
                start = period['start']
                if periods:
                    at = timestamp(start)
                    require(at > previous)
                    previous = at
                else:
                    require(start is None)
                if 'commit' in period:
                    require(set(period) == {'start', 'rates', 'commit'} and
                            re.fullmatch('[0-9a-f]{12}', period['commit']))
                else:
                    require(set(period) == {'start', 'rates', 'source', 'basis'} and
                            period['basis'] in prices.BASES)
                    identifier(period['source'])
                rates = period['rates']
                if rates is not None:
                    rates = effective_rates(rates)
                if not periods or rates != last:
                    periods[start or ''] = rates
                    last = rates
            require(any(periods.values()))
            models[key] = {'rates': periods, 'lab': lab}
    return {'billing': modes, 'models': models}


def identity(data):
    return hashlib.sha256(json.dumps(data, sort_keys=True, allow_nan=False).encode()).hexdigest()


def significant(before, after):
    """Compare resolved rates above every threshold in either listing."""
    def row(rates, boundary):
        return next((t for t in reversed(rates['tiers']) if t['above'] <= boundary), rates)

    results = []
    for above in sorted({-1, *(t['above'] for r in (before, after) for t in r.get('tiers', []))}):
        old, new = row(before, above), row(after, above)
        for field in sorted(FIELDS):
            a, b = old[field], new[field]
            if a != b and abs(Decimal(str(a)) - Decimal(str(b))) * 4 >= Decimal(str(a)):
                results.append({'above': above, 'field': field, 'from': a, 'to': b})
    return results


def compare(base, candidate):
    old, new = base['models'], candidate['models']
    result = {'added': {}, 'removed': {}, 'labs': {}, 'rates': {}, 'billing': None}
    if base['billing'] != candidate['billing']:
        result['billing'] = [base['billing'], candidate['billing']]
    for key in sorted(old.keys() | new.keys()):
        a, b = old.get(key, {}), new.get(key, {})
        if a.get('lab') != b.get('lab'):
            result['labs'][key] = [a.get('lab'), b.get('lab')]
        if not a or not b:
            result['added' if b else 'removed'][key] = b or a
            continue
        if a == b:
            continue
        timelines = a['rates'], b['rates']
        starts = sorted(set().union(*timelines), key=lambda t: timestamp(t) if t else prices.EARLIEST)
        current = [None, None]
        for start, end in zip(starts, starts[1:] + [None]):
            for side, timeline in enumerate(timelines):
                current[side] = timeline.get(start, current[side])
            before, after = current
            if before == after:
                continue
            change = {'start': start or None, 'end': end, 'before': before, 'after': after}
            if before and after:
                change['significant'] = significant(before, after)
            result['rates'].setdefault(key, []).append(change)
    return result


def counts(changes):
    added, removed = changes['added'], changes['removed']
    changed = (changes['rates'].keys() | changes['labs'].keys()) - added.keys() - removed.keys()
    return f'Added: {len(added)}. Removed: {len(removed)}. Changed: {len(changed)}.'


def review(report, *, issue_providers=()):
    """Only render bounded plain identifiers and validated numeric/date fields."""
    def safe(value):
        return '`' + re.sub('[^a-zA-Z0-9_./+ -]', '?', value[:100]) + '`'

    def price(rates):
        if not rates:
            return 'no price'
        if rates['free']:
            return 'free'

        def amounts(row):
            return '/'.join(str(row[field]) for field in ('input', 'output', 'cacheRead', 'cacheWrite'))

        tiers = rates['tiers']
        text = amounts(rates)
        for tier in tiers[:4]:
            text += f" (above {tier['above']}: {amounts(tier)})"
        if len(tiers) > 4:
            text += f' ({len(tiers) - 4} more tiers)'
        return text

    sources = f"models.dev: `{report['modelsDev']}`  \nmodel-prices: `{report['modelPrices']}`"
    lines = [] if issue_providers else [f"Price refresh: {report['status']} at {report['base']}", sources]
    if 'error' in report:
        lines.append('Failed at: ' + report['error'] + '. Reason: ' + report['reason'])
    if 'changes' not in report:
        return '\n\n'.join(lines) + '\n'
    changes = report['changes']
    added, removed, rates = changes['added'], changes['removed'], changes['rates']
    labs = changes['labs'].keys() - added.keys() - removed.keys()
    lines.append(counts(changes))
    if not issue_providers and report['losses']:
        lines.append(f"Warning: {report['losses']} models lost coverage for at least one period.")
    if changes['billing']:
        lines.append('Warning: billing rules changed.')
    if not issue_providers and report['diagnostics']:
        lines.append(f"Unsupported time conditions (including history): {len(report['diagnostics'])}.")
    lines.append('USD per million tokens: input/output/cache read/cache write. Dates are UTC.')
    now = datetime.now(UTC)
    headings = ('No price in main now', 'Different prices now', 'Future changes',
                'Lost coverage and lab links', 'Past corrections')
    entries = []

    def add(key, start, end, before, after, significant=False):
        if end and timestamp(end) <= now:
            group = 4
        elif start and timestamp(start) > now:
            group = 2
        elif not after:
            group = 3
        else:
            group = 1 if before else 0
        dates = f'from {start} ' if start else ''
        if end:
            dates += f'until {end} '
        warning = ' (at least 25%)' if significant else ''
        text = f"{dates.strip()}: " if dates else ''
        entries.append((group, key, f'{text}{price(before)} to {price(after)}{warning}'))

    for key, rows in rates.items():
        for row in rows:
            add(key, row['start'], row['end'], row['before'], row['after'], row.get('significant'))
    for listings in (removed, added):
        for key, listing in listings.items():
            timeline = listing['rates']
            starts = sorted(timeline, key=lambda t: timestamp(t) if t else prices.EARLIEST)
            for start, end in zip(starts, starts[1:] + [None]):
                if timeline[start]:
                    before, after = (timeline[start], None) if listings is removed else (None, timeline[start])
                    add(key, start, end, before, after)
    for key in labs:
        before, after = changes['labs'][key]
        entries.append((3, key, f"lab equivalent: {safe(before or 'none')} to {safe(after or 'none')}"))

    order = {provider: i for i, provider in enumerate(issue_providers)}
    entries.sort(key=lambda row: (row[0], order.get(row[1].split('/', 1)[0], 0), row[1]))
    body = '\n\n'.join(lines) + '\n'
    previous = None
    for index, (group, key, text) in enumerate(entries):
        heading = f'\n### {headings[group]}\n\n' if group != previous else ''
        entry = f'{heading}- {safe(key)}: {text}'
        if len(body) + len(entry) > 24000:
            body += f'\n{len(entries) - index} entries omitted.\n'
            break
        body += entry + '\n'
        previous = group
    return body + (f'\n{sources}\n' if issue_providers else '')
