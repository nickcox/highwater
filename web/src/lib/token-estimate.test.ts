import { describe, expect, it } from 'vitest';
import { tokenizerNote } from './token-estimate';

describe('Tokenizer notes', () => {
  it('names the reconstructed tokenizer generation', () => {
    expect(tokenizerNote({ tokenizerFamily: 'ctok-claude-v4.8', rule: 'claude-v4.8-ctok' })).toBe(
      'Reconstructed tokenizer (ctok) for Claude Opus 4.8, Sonnet 5 and Fable 5',
    );
    expect(tokenizerNote({ tokenizerFamily: 'ctok-claude-v3', rule: 'claude-v3-ctok' })).toBe(
      'Reconstructed tokenizer (ctok) for Claude 3 to Opus 4.6',
    );
  });

  it('says when an unmeasured model uses the newest generation', () => {
    expect(
      tokenizerNote({
        tokenizerFamily: 'ctok-claude-v5',
        rule: 'assumed-latest-claude-ctok',
      }),
    ).toMatch(/newest measured generation.*has not been measured/);
  });

  it('names the Gemma 4 vocabulary for Gemini', () => {
    expect(
      tokenizerNote({ tokenizerFamily: 'gemma4-gemini', rule: 'gemini-3-gemma4-vocabulary' }),
    ).toMatch(/Gemma 4 vocabulary, which matches Gemini 3/);
    expect(
      tokenizerNote({ tokenizerFamily: 'gemma4-gemini', rule: 'gemini-4-gemma4-vocabulary' }),
    ).toMatch(/Gemini 4 counts differ slightly/);
  });

  it('adds nothing for other profiles', () => {
    expect(tokenizerNote({ tokenizerFamily: 'o200k', rule: 'tiktoken-o200k-base' })).toBe(null);
    expect(tokenizerNote(null)).toBe(null);
  });
});
