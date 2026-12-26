import { it, expect } from 'vitest';
import { report } from '../../testing/home';
import { incomplete, value, prompts } from './figures';
it('distinguishes zero, unknown, missing prompts and absent denominators', () => {
  const f = structuredClone(report().figures);
  expect(incomplete(f)).toBe(false);
  expect(value(f, 'perPrompt')).toBe('No prompts');
  f.missing.prompts = 1;
  expect(prompts(f)).toBe('Prompt data missing');
  expect(incomplete(f)).toBe(false);
  f.cacheShare = null;
  f.details.cache.sums = [0, 0];
  expect(value(f, 'cacheShare')).toBe('Unknown');
  expect(value({ ...f, cacheShare: 0.00001 }, 'cacheShare')).toBe('<0.1%');
  f.tokens = 0;
  expect(value(f, 'tokens')).toBe('0');
  f.tokens = null;
  expect(value(f, 'tokens')).toBe('Unknown');
  f.details.calls = 0;
  expect(value(f, 'tokens')).toBe('No activity');
});
it('separates placeholders from missing measurements', () => {
  const f = structuredClone(report().figures);
  f.details.failedPlaceholders = 1;
  f.details.bounds = null;
  f.cost = null;
  for (const s of [f.details.tokens, f.details.cache]) {
    s.qualifying = 0;
    s.sums = null;
  }
  expect(incomplete(f)).toBe(false);
});
it('formats the cards and retains exact token totals in details', () => {
  const f = { ...report().figures, cost: 8.4, tokens: 178371234, cacheShare: 0.704 };
  expect(value(f, 'cost')).toBe('$8.40');
  expect(value(f, 'tokens')).toBe('178.37M');
  expect(value(f, 'tokens', true)).toBe('178,371,234');
  expect(value(f, 'cacheShare')).toBe('70.4%');
  expect(value({ ...f, cost: 0.000001 }, 'cost')).not.toBe('$0.00');
});
