// Metadata for the existing audited backend policies, not a frontend derivation engine.
export type EconomicsCacheCategory = 'cacheRead' | 'cacheWrite' | 'fresh' | 'uncached' | 'nonRead';
export const ECONOMICS_POLICIES = {
  'anthropic-messages-cache-v1': {
    provider: 'anthropic',
    api: 'anthropic-messages',
    cacheWriteStatus: 'reported',
    hasFreshRatio: true,
    hasWriteRatio: true,
    inputCategory: 'fresh',
  },
  // Claude through VS Code Copilot, whose trace records split the input as Anthropic does.
  'github-copilot-messages-cache-v1': {
    provider: 'github-copilot',
    api: 'anthropic-messages',
    cacheWriteStatus: 'reported',
    hasFreshRatio: true,
    hasWriteRatio: true,
    inputCategory: 'fresh',
  },
  'github-copilot-responses-cache-v1': {
    provider: 'github-copilot',
    api: 'openai-responses',
    cacheWriteStatus: 'reported',
    hasFreshRatio: true,
    hasWriteRatio: true,
    inputCategory: 'fresh',
  },
  'openai-completions-cache-v1': {
    provider: 'openai',
    api: 'openai-completions',
    cacheWriteStatus: 'notReported',
    hasFreshRatio: true,
    hasWriteRatio: false,
    inputCategory: 'uncached',
  },
  'openai-responses-cache-read-v1': {
    provider: 'openai',
    api: 'openai-responses',
    cacheWriteStatus: 'notRetainedByPi',
    hasFreshRatio: false,
    hasWriteRatio: false,
    inputCategory: 'nonRead',
  },
  'openai-codex-responses-cache-read-v1': {
    provider: 'openai-codex',
    api: 'openai-codex-responses',
    cacheWriteStatus: 'notRetainedByPi',
    hasFreshRatio: false,
    hasWriteRatio: false,
    inputCategory: 'nonRead',
  },
} as const;

export type CachePolicyId = keyof typeof ECONOMICS_POLICIES;

export function cachePolicy(id: unknown) {
  return typeof id === 'string' && Object.prototype.hasOwnProperty.call(ECONOMICS_POLICIES, id)
    ? ECONOMICS_POLICIES[id as CachePolicyId]
    : undefined;
}
