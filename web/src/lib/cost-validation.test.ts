import { describe, expect, it } from 'vitest';
import { assertCostAssessment } from '../../tests/contract/cost-validation';
import { costKindLabel, costRuleText, costRateLine, formatAssessedCost } from './cost-assessment';
import { indexTestAnalysis } from './testing/wire-analysis';
import { costSummaryFor, testAnalysis } from './context-river/test-data';
import type { CostAssessment, SessionAnalysis } from './types';

const rate: CostAssessment['rate'] = {
  provider: 'openai',
  model: 'gpt-6.1-sol',
  labEquivalent: true,
  validFrom: null,
  startBasis: 'modelsDevCommit',
  source: 'https://github.com/sst/models.dev/commit/abc',
};
const apiEquivalent: CostAssessment = {
  kind: 'apiEquivalent',
  amount: 1.5,
  amountHigh: 1.8,
  recordedByHarness: 1.4,
  billingMode: 'subscription',
  classificationRule: 'billingModeTable',
  rate,
};

function withCost(cost: Partial<CostAssessment>): SessionAnalysis {
  const analysis = structuredClone(testAnalysis());
  analysis.modelCalls[1].costAssessment = { ...apiEquivalent, ...cost };
  analysis.session.costSummary = costSummaryFor(analysis.modelCalls);
  return analysis;
}

describe('cost assessment validation', () => {
  it('accepts an API-equivalent range and the matching summary', () => {
    const indexed = indexTestAnalysis(withCost({}));
    expect(indexed.analysis.session.costSummary.apiEquivalent).toEqual({
      low: 1.5,
      high: 1.8,
      calls: 1,
    });
  });

  it.each<[string, Partial<CostAssessment>]>([
    ['an unknown kind', { kind: 'guessed' as never }],
    ['an unknown rule', { classificationRule: 'constructor' as never }],
    ['an unknown billing mode', { billingMode: 'other' as never }],
  ])('does not present %s as a charge', (_, change) => {
    const cost = indexTestAnalysis(withCost(change)).analysis.modelCalls[1].costAssessment;
    expect(formatAssessedCost(cost)).toBe('Unknown');
    expect(costKindLabel(cost, 'pi')).toBe('Unknown');
    expect(costRuleText(cost, 'pi')).toContain('unavailable');
    expect(costRateLine(cost)).toBeNull();
  });
  it.each<[string, Partial<CostAssessment>]>([
    ['a negative amount', { amount: -1 }],
    ['an unknown cost with an amount', { kind: 'unknown', billingMode: null }],
    ['a known cost without an amount', { amount: null, amountHigh: null }],
    ['a range below its amount', { amountHigh: 1 }],
    ['an invalid rate date', { rate: { ...rate!, validFrom: 'yesterday' } }],
  ])('rejects %s', (_, cost) => {
    expect(() => indexTestAnalysis(withCost(cost))).toThrow(/cost/);
  });
  it.each<[string, Partial<CostAssessment>]>([
    ['an API-equivalent cost without a subscription', { billingMode: 'perToken' }],
    ['a lab rate outside a subscription', { kind: 'estimated', billingMode: 'perToken' }],
    ['an estimate without a rate', { kind: 'estimated', billingMode: 'perToken', rate: null }],
  ])('contract rejects %s', (_, cost) => {
    expect(() => assertCostAssessment(withCost(cost).modelCalls[1])).toThrow(/cost/);
  });

  it('rejects an inconsistent session summary', () => {
    const empty = withCost({});
    empty.session.costSummary.apiEquivalent = { low: 1, high: 1, calls: 0 };
    expect(() => indexTestAnalysis(empty)).toThrow(/API-equivalent cost subtotal/);
    const reversed = withCost({});
    reversed.session.costSummary.billed = { low: 2, high: 1, calls: 3 };
    expect(() => indexTestAnalysis(reversed)).toThrow(/billed cost subtotal/);
    const missing = withCost({});
    delete (missing.session as Partial<SessionAnalysis['session']>).costSummary;
    expect(() => indexTestAnalysis(missing)).toThrow(/no cost summary/);
  });
});
