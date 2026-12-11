import { describe, expect, it } from 'vitest';
import { responseDuration, effectiveOutputRate, timingExplanation } from './call-timing';

describe('call timing presentation', () => {
  it('formats elapsed intervals without rounding subsecond calls to zero', () => {
    expect(responseDuration(null)).toBe('Unavailable');
    expect(responseDuration(1)).toBe('1 ms');
    expect(responseDuration(2000)).toBe('2 s');
    expect(responseDuration(62300)).toBe('1m 2s');
    expect(responseDuration(152_270)).toBe('2m 32s');
    expect(responseDuration(119_600)).toBe('2m 0s');
  });
  it('distinguishes unknown, real zero and small positive effective rates', () => {
    expect(effectiveOutputRate(null)).toBe('Unavailable');
    expect(effectiveOutputRate(0)).toBe('0 tok/s');
    expect(effectiveOutputRate(0.0001)).toBe('<0.01 tok/s');
    expect(effectiveOutputRate(50)).toBe('50 tok/s');
  });
  it('explains the timing basis and uses neutral wording when it is missing', () => {
    expect(timingExplanation('pi-message-timestamps', false)).toMatch(/^From Pi starting/);
    expect(timingExplanation('copilot-usage-duration', false)).toMatch(
      /recorded by Copilot app and CLI/,
    );
    expect(timingExplanation('vscode-copilot-trace-spans', false)).toMatch(
      /VS Code Copilot Chat.*trace/,
    );
    expect(timingExplanation(null, true)).toMatch(
      /require timing from the VS Code Copilot Chat trace/,
    );
    expect(timingExplanation(null, false)).toMatch(/unavailable for this call/);
  });
});
