import { describe, expect, it } from 'vitest';
import { describeCostBasis } from './cost-basis';

describe('cost basis copy', () => {
  it.each(['piModelRates', 'sourceModelRates'] as const)(
    'labels %s as harness-recorded rather than provider billing',
    (basis) => {
      const copy = describeCostBasis(basis);
      const recorder = basis === 'piModelRates' ? 'Pi' : 'the agent';
      expect(copy.label).toBe(`Cost recorded by ${recorder}`);
      expect(copy.totalLabel).toBe(`Total cost recorded by ${recorder}`);
      expect(copy.promptLabel).toBe(`Input cost recorded by ${recorder}`);
      expect(copy.note).toBe(
        `${basis === 'piModelRates' ? 'Pi' : 'The agent'} records cost using its configured model rates. $0 usually means the agent had no price for the model, such as on a subscription login.`,
      );
    },
  );

  it('keeps distinct pricing bases and provider-reported labels', () => {
    expect(describeCostBasis('piModelRates').basisLabel).toBe('Configured Pi model rates');
    expect(describeCostBasis('sourceModelRates').basisLabel).toBe('Model rates set by the agent');
    expect(describeCostBasis('providerReported').label).toBe('Provider-reported cost');
    expect(describeCostBasis('unknown').label).toBe('Reported cost');
  });

  it('names Copilot credits as the basis for VS Code Copilot', () => {
    const copy = describeCostBasis('unknown', 'vscode-copilot');
    expect(copy.label).toBe('Cost recorded by VS Code Copilot Chat');
    expect(copy.basisLabel).toBe('Copilot credits, at $0.01 a credit');
  });
});
