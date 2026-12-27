import { formatCost, formatSessionCost } from './context-river/format';
import type { CostAssessment, CostSubtotal, CostTotals } from './types';
import { agentName } from './agent-names';

/** Claude Code and Codex do not record whether a call was covered by a subscription. */
function unknownBilling(cost: CostAssessment, source: string): boolean {
  return (
    ['claude-code', 'codex'].includes(source) && cost.classificationRule === 'billingModeTable'
  );
}

export function costKindLabel(cost: CostAssessment, source: string): string {
  if (cost.kind === 'apiEquivalent' && unknownBilling(cost, source)) return 'API rate';
  switch (cost.kind) {
    case 'recorded':
      return 'Recorded';
    case 'estimated':
      return 'Estimated';
    case 'apiEquivalent':
      return 'Covered by a subscription';
    case 'free':
      return 'Free';
    default:
      return 'Unknown';
  }
}

function range(low: number, high: number | null, format: (value: number) => string): string {
  const lower = format(low);
  const upper = high === null ? lower : format(high);
  return lower === upper ? lower : `${lower}–${upper}`;
}

export function formatAssessedCost(cost: CostAssessment): string {
  if (cost.amount === null) return 'Unknown';
  return range(cost.amount, cost.amountHigh, formatCost);
}

export function formatCostSubtotal(subtotal: CostSubtotal): string {
  if (subtotal.low === null) return 'Unknown';
  return range(subtotal.low, subtotal.high, formatSessionCost);
}

const dateFormat = new Intl.DateTimeFormat('en-AU', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

const BASIS_TEXT: Record<NonNullable<CostAssessment['rate']>['startBasis'], string> = {
  documented: 'date from the provider',
  firstObserved: "date first seen on the provider's pricing page",
  modelsDevCommit: 'date recorded by models.dev, which may lag the provider',
};

export function costRateLine(cost: CostAssessment): string | null {
  const rate = cost.rate;
  if (!rate || !Object.prototype.hasOwnProperty.call(BASIS_TEXT, rate.startBasis)) return null;
  const from = rate.validFrom
    ? `from ${dateFormat.format(new Date(rate.validFrom))}`
    : 'its first listed rate';
  // A subscription call is always priced at an API rate, even on the lab's own provider.
  const whose =
    cost.kind === 'apiEquivalent' ? `${rate.provider} API rate` : `${rate.provider} rate`;
  return `${whose} for ${rate.model}, ${from} (${BASIS_TEXT[rate.startBasis]})`;
}

export function recordedByHarnessLine(cost: CostAssessment, source: string): string | null {
  if (cost.kind === 'recorded' || cost.recordedByHarness === null) return null;
  if (cost.amount !== null && cost.amountHigh === null && cost.recordedByHarness === cost.amount) {
    return null;
  }
  return `Recorded by ${agentName(source)}: ${formatCost(cost.recordedByHarness)}`;
}

export function classificationUnavailable(cost: CostAssessment): boolean {
  return (
    cost.kind === 'unknown' &&
    !['failedAttempt', 'missingTime', 'noPrice', 'missingUsage'].includes(cost.classificationRule)
  );
}

export function costRuleText(cost: CostAssessment, source: string): string {
  const harness = agentName(source);
  if (classificationUnavailable(cost)) return 'Cost classification is unavailable.';
  switch (cost.classificationRule) {
    case 'recordedCost':
      return source === 'vscode-copilot' || source === 'copilot'
        ? `Billed per token; this is what ${harness} recorded charging, in credits at $0.01 each.`
        : `Billed per token; this is the cost ${harness} recorded.`;
    case 'billingModeTable':
      if (unknownBilling(cost, source))
        return `At ${source === 'codex' ? 'OpenAI' : 'Anthropic'}'s API rate.`;
      return cost.billingMode === 'subscription'
        ? 'This provider is covered by a subscription, so this is what the call would have cost at the API rate.'
        : cost.kind === 'free'
          ? 'Billed per token, and the provider listed this model as free at the time.'
          : `Billed per token. ${harness} recorded no cost, so it is estimated at the provider's rate.`;
    case 'opencodeZeroWithListedPrice':
      return 'OpenCode recorded $0 although OpenAI listed a price, which happens when OpenCode signs in with a ChatGPT plan. Treated as a subscription: this is what the call would have cost at the API rate.';
    case 'perTokenDefault':
      return cost.kind === 'free'
        ? 'The provider listed this model as free at the time.'
        : `${harness} recorded no cost, so it is estimated at the provider's rate.`;
    case 'failedAttempt':
      return 'The attempt failed; its recorded zeros are not a measurement, so no cost is shown.';
    case 'missingTime':
      return 'The call has no time to choose a price by.';
    case 'noPrice':
      return 'No price is known for this model at the time.';
    case 'missingUsage':
      return 'Token counts needed to estimate the cost were not recorded.';
    default:
      return 'Cost classification is unavailable.';
  }
}

export const RANGE_EXPLANATION =
  'A range because the agent did not record whether its output count already includes reasoning tokens.';

export const SESSION_COST_EXPLANATION =
  'Recorded charges where the agent logs them, otherwise API prices, including for calls covered by a subscription.';

export function sessionCostCopy(
  source: string,
  calls: readonly { costAssessment: CostAssessment }[],
) {
  // A newer reader may include prices in the subtotal that we cannot explain per call.
  if (calls.some(({ costAssessment }) => classificationUnavailable(costAssessment)))
    return {
      label: 'Cost (USD)',
      help: 'Cost classification is unavailable for some calls. Any total shown comes from the session summary.',
      showPrices: false,
      estimated: false,
      showSplit: false,
    };
  const kinds = new Set(calls.map(({ costAssessment }) => costAssessment.kind));
  const recorded = kinds.has('recorded');
  const estimated = kinds.has('estimated');
  const subscription = kinds.has('apiEquivalent');
  const api = estimated || subscription;
  const label = api && !recorded ? 'Estimated cost (USD)' : 'Cost (USD)';
  const help: string[] = [];
  if (recorded) {
    if (source === 'copilot' || source === 'vscode-copilot') {
      help.push('Highwater values recorded Copilot credits at US$0.01 each.');
    } else {
      const agent = agentName(source);
      help.push(`${agent} uses its configured model prices to record costs.`);
    }
  }
  if (api && (source === 'claude-code' || source === 'codex')) {
    help.push('Estimated at API prices. Your subscription may cover this usage.');
  } else {
    if (estimated) help.push('Highwater estimates missing or zero costs at API prices.');
    if (subscription) help.push('Subscription usage is shown at API prices.');
  }
  if (kinds.has('free')) help.push('Calls at a listed price of $0 count as free.');
  if (!help.length) help.push('No call has a known or estimated cost.');
  return {
    label,
    help: help.join(' '),
    showPrices: api || kinds.has('free'),
    estimated,
    showSplit: true,
  };
}

export function sessionCostValue(cost: SessionCostLine | null, partial: boolean): string {
  return cost?.amount != null ? `${cost.value}${partial ? ' (Partial)' : ''}` : 'Unknown';
}

export interface SessionCostLine {
  amount: number | null;
  value: string;
  note: string;
  split: string | null;
}

export function sumSubtotals(parts: CostSubtotal[]): CostSubtotal {
  const included = parts.filter((part) => part.calls > 0);
  const sum = (key: 'low' | 'high') =>
    included.length && included.every((part) => part[key] !== null)
      ? included.reduce((total, part) => total + part[key]!, 0)
      : null;
  return {
    low: sum('low'),
    high: sum('high'),
    calls: included.reduce((total, part) => total + part.calls, 0),
  };
}

/** Show a split only when the total includes both per-token and subscription calls. */
export function sessionCost(
  summary: CostTotals,
  includesPerTokenEstimate = false,
): SessionCostLine | null {
  const total = sumSubtotals([summary.billed, summary.apiEquivalent]);
  if (total.calls === 0) return null;
  const calls = (count: number) => `${count.toLocaleString('en-AU')} call${count === 1 ? '' : 's'}`;
  return {
    amount: total.low,
    value: formatCostSubtotal(total),
    note: calls(total.calls),
    split:
      summary.billed.calls > 0 && summary.apiEquivalent.calls > 0
        ? `${formatCostSubtotal(summary.billed)} ${includesPerTokenEstimate ? 'for per-token calls (includes estimates)' : 'billed per token'} · ${formatCostSubtotal(summary.apiEquivalent)} covered by a subscription`
        : null,
  };
}

export function sessionCostCoverage(summary: CostTotals): string | null {
  const parts = [];
  if (summary.unknownCalls > 0) {
    parts.push(
      `${summary.unknownCalls.toLocaleString('en-AU')} call${summary.unknownCalls === 1 ? '' : 's'} without a price`,
    );
  }
  if (summary.failedAttemptCalls > 0) {
    parts.push(
      `${summary.failedAttemptCalls.toLocaleString('en-AU')} failed attempt${summary.failedAttemptCalls === 1 ? '' : 's'} not counted`,
    );
  }
  return parts.length ? parts.join(' · ') : null;
}
