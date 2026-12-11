import { describe, expect, it } from 'vitest';
import { describeCostBasis } from './cost-basis';
import { describeEconomicsCode } from './economics';

describe('describeEconomicsCode', () => {
  it('explains adapter-dropped writes and Pi rate costs in plain language', () => {
    expect(describeEconomicsCode('cacheWriteNotRetainedByPi')?.impact).toContain(
      'not a measured zero',
    );
    expect(describeEconomicsCode('piModelRateCostBasis')).toEqual({
      title: 'Cost basis: Configured Pi model rates',
      impact:
        '$0 usually means the harness had no price for the model, such as on a subscription login.',
    });
  });

  it('uses neutral cost copy for non-Pi provenance', () => {
    const copy = describeCostBasis('providerReported');
    expect(copy.label).toBe('Provider-reported cost');
    expect(copy.note).toBe('The provider reported these costs.');
    expect(describeEconomicsCode('piCostMissing', 'providerReported')).toMatchObject({
      title: 'Provider-reported cost data is missing',
    });
  });

  it('does not repeat the cost basis in an explanation', () => {
    expect(describeEconomicsCode('providerReportedCostBasis', 'providerReported')).toEqual({
      title: 'Cost was reported by the provider',
    });
    expect(describeEconomicsCode('unknownCostBasis', 'unknown')).toEqual({
      title: 'Cost basis is not identified',
    });
  });

  it('leaves unknown explanation codes available to the technical view', () => {
    expect(describeEconomicsCode('futureEconomicsCode')).toBeNull();
    expect(describeEconomicsCode('toString')).toBeNull();
  });
});
