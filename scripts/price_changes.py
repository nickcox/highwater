"""Validate schema 1 and compare prices, not the provenance of each observation."""

from collections import Counter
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


def review(report):
    """Only render bounded plain identifiers and validated numeric/date fields."""
    def safe(value):
        return '`' + re.sub('[^a-zA-Z0-9_./+ -]', '?', str(value)[:80]) + '`'

    lines = [f"Price refresh: {report['status']}", f"Base: {report['base']}",
             f"models.dev: {report['modelsDev']}", f"model-prices: {report['modelPrices']}"]
    if 'error' in report:
        lines.append('Failed at: ' + report['error'] + '. Reason: ' + report['reason'])
    if 'changes' not in report:
        return '\n\n'.join(lines) + '\n'
    changes = report['changes']
    intervals = [(key, change) for key, rows in changes['rates'].items() for change in rows]
    lost = [(key, row) for key, row in intervals if not row['after']]
    gained = [(key, row) for key, row in intervals if not row['before']]
    large = [(key, row) for key, row in intervals if row.get('significant')]
    zero = [(key, item) for key, row in large for item in row['significant']
            if not item['from'] or not item['to']]
    labs = [(key, a, b) for key, (a, b) in changes['labs'].items() if a]
    existing_labs = changes['labs'].keys() - changes['added'].keys() - changes['removed'].keys()
    lines += [f"Added: {len(changes['added'])}. Removed: {len(changes['removed'])}. "
              f"Existing IDs with rate or coverage changes: {len(changes['rates'])}. "
              f"Lab changes on existing IDs: {len(existing_labs)}. "
              f"Billing rules {'changed' if changes['billing'] else 'unchanged'}.",
              f"IDs losing coverage: {report['losses']} (limit {prices.MAX_PRICE_LOSSES})."]

    def example(key, row):
        return f"{safe(key)} from {row['start'] or 'beginning'} to {row['end'] or 'no end date'}"

    # Show changes that have already ended even when current prices also changed.
    rates = sorted(((key, row) for key, row in intervals if row['before'] and row['after']),
                   key=lambda pair: pair[1]['end'] is None)
    reclassified = [(key, row) for key, row in rates if row['before']['free'] != row['after']['free']]
    for title, rows in [('WARNING: gaps', lost), ('Coverage gained', gained),
                        ('WARNING: free listing classification changed', reclassified),
                        ('WARNING: changed rate intervals, dated ends first', rates),
                        ('WARNING: changes of 25% or more', large)]:
        if rows:
            lines.append(f'{title}: {len(rows)}')
            for key, row in rows[:4]:
                text = example(key, row)
                if rows is large:
                    item = row['significant'][0]
                    text += f" {item['field']} {item['from']} to {item['to']}"
                lines.append('- ' + text)
    if zero:
        lines.append(f'WARNING: free or paid rate transitions across tiers and intervals: {len(zero)}')
        lines.extend(f"- {safe(key)} {item['field']} {item['from']} to {item['to']}"
                     for key, item in zero[:3])
    for title in ('removed', 'added'):
        if changes[title]:
            lines.append(title.capitalize() + ' examples: ' + ', '.join(map(safe, list(changes[title])[:3])))
    if labs:
        lines.append(f'WARNING: lab links removed or retargeted: {len(labs)}')
        lines.extend(f'- {safe(k)} from {safe(a)} to {safe(b or "none")}' for k, a, b in labs[:4])
    diagnostics = report['diagnostics']
    if diagnostics:
        groups = Counter(d.split(': unsupported time condition ')[-1] for d in diagnostics)
        lines.append(f'WARNING: unsupported time conditions: {len(diagnostics)} across {len(groups)} rules. '
                     'Least frequent examples first:')
        for rule in sorted(groups, key=lambda r: (groups[r], r))[:4]:
            sample = next(d for d in diagnostics if d.endswith(rule))
            # Keep condition names, dates and times readable without copying syntax.
            words = re.findall(r'[0-9]{2}:[0-9]{2}|[a-zA-Z0-9_-]+', rule[:200])
            description = ' '.join(words)[:80]
            lines.append(f'- {groups[rule]} including {safe(sample.split(": unsupported")[0])}: `{description}`')
    return '\n\n'.join(lines) + '\n'
