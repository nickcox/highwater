import type { TokenizationMethod, TokenizationProfileSummary } from './types';

const CLAUDE_GENERATIONS: Record<string, string> = {
  'ctok-claude-v3': 'Claude 3 to Opus 4.6',
  'ctok-claude-v4.7': 'Claude Opus 4.7',
  'ctok-claude-v4.8': 'Claude Opus 4.8, Sonnet 5 and Fable 5',
  'ctok-claude-v5': 'Claude Opus 5 and later, Sonnet 5.5, Haiku 5.5 and Fable 5.1 and later',
};

/** Where a tokenizer that the provider does not publish came from, or null for other
 * profiles. Claude counts come from ctok's reconstruction of each tokenizer generation, and
 * Gemini counts from the Gemma 4 vocabulary. */
export function tokenizerNote(
  profile: Pick<TokenizationProfileSummary, 'tokenizerFamily' | 'rule'> | null | undefined,
): string | null {
  if (profile?.tokenizerFamily === 'gemma4-gemini') {
    return profile.rule === 'gemini-4-gemma4-vocabulary'
      ? 'Gemma 4 vocabulary; Gemini 4 counts differ slightly, especially for code and whitespace'
      : 'Gemma 4 vocabulary, which matches Gemini 3 counts closely';
  }
  const generation = profile ? CLAUDE_GENERATIONS[profile.tokenizerFamily] : undefined;
  if (!profile || !generation) return null;
  if (profile.rule === 'assumed-latest-claude-ctok') {
    return `Reconstructed tokenizer (ctok) for the newest measured generation, ${generation}; this model has not been measured`;
  }
  return `Reconstructed tokenizer (ctok) for ${generation}`;
}

const METHOD_LABELS: Readonly<Partial<Record<TokenizationMethod, string>>> = {
  modelTokenizer: 'Model tokenizer',
  apiSerializationEstimate: 'Estimated API serialization',
  characterHeuristic: 'Character heuristic',
  reportedUsage: 'From reported usage',
};

/** How a token estimate was made. `unavailable` is shown when the method is missing or unknown. */
export function estimateMethodLabel(
  method: string | null | undefined,
  unavailable = 'Unavailable estimate method',
): string {
  return (method && METHOD_LABELS[method as TokenizationMethod]) || unavailable;
}
