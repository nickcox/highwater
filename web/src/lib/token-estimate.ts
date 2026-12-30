import type { TokenizationMethod, TokenizationProfileSummary } from './types';

const CLAUDE_GENERATIONS: Record<string, string> = {
  'ctok-claude-v3': 'Claude 3 to Opus 4.6',
  'ctok-claude-v4.7': 'Claude Opus 4.7',
  'ctok-claude-v4.8': 'Claude Opus 4.8, Sonnet 5 and Fable 5',
  'ctok-claude-v5': 'Claude Opus 5 and later, Sonnet 5.5, Haiku 5.5 and Fable 5.1 and later',
};

/** Claude counts use ctok's reconstructed tokenizers; Gemini uses the Gemma 4 vocabulary. */
export function tokenizerNote(
  profile: Pick<TokenizationProfileSummary, 'tokenizerFamily' | 'rule'> | null | undefined,
): string | null {
  if (profile?.tokenizerFamily === 'gemma4-gemini') {
    return profile.rule === 'gemini-4-gemma4-vocabulary'
      ? 'Gemma 4 vocabulary; Gemini 4 counts differ slightly, especially for code and whitespace'
      : 'Gemma 4 vocabulary, which matches Gemini 3 counts closely';
  }
  const generation =
    profile && Object.prototype.hasOwnProperty.call(CLAUDE_GENERATIONS, profile.tokenizerFamily)
      ? CLAUDE_GENERATIONS[profile.tokenizerFamily]
      : undefined;
  if (!profile || !generation) return null;
  if (profile.rule === 'assumed-latest-claude-ctok') {
    return `Reconstructed tokeniser (ctok) for the newest measured generation, ${generation}; this model has not been measured`;
  }
  return `Reconstructed tokeniser (ctok) for ${generation}`;
}

export function tokenEstimation(
  profile: TokenizationProfileSummary | null | undefined,
  method = profile?.method,
): string {
  // An item can use a different method from the call's default.
  if (method === 'reportedUsage') return estimateMethodLabel(method);
  if (method === 'characterHeuristic') return 'Character-based approximation';
  if (method !== 'modelTokenizer' && method !== 'apiSerializationEstimate') return 'Unavailable';

  let basis = tokenizerNote(profile);
  switch (profile?.tokenizerFamily) {
    case 'o200k':
      basis = profile.rule === 'assumed-gpt6-o200k-base' ? 'o200k_base (assumed)' : 'o200k_base';
      break;
    case 'cl100k':
      basis = 'cl100k_base';
      break;
    case 'unicode-scalar-div-4':
      basis = 'Character-based approximation';
      break;
  }
  if (method === 'apiSerializationEstimate') {
    return basis ? `Estimated API serialisation · ${basis}` : 'Estimated API serialisation';
  }
  return basis ?? 'Model tokeniser (family unavailable)';
}

const METHOD_LABELS: Readonly<Partial<Record<TokenizationMethod, string>>> = {
  modelTokenizer: 'Model tokenizer',
  apiSerializationEstimate: 'Estimated API serialization',
  characterHeuristic: 'Character heuristic',
  reportedUsage: 'From reported usage',
};

export function estimateMethodLabel(
  method: string | null | undefined,
  unavailable = 'Unavailable estimate method',
): string {
  return (
    (method &&
      Object.prototype.hasOwnProperty.call(METHOD_LABELS, method) &&
      METHOD_LABELS[method as TokenizationMethod]) ||
    unavailable
  );
}
