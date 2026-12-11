export type LiveAvailability = 'active' | 'degraded';

const GENERATION_PATTERN = /^[0-9a-f]{32}$/;
const MAX_CATALOG_REVISION = 2n ** 64n - 1n;

export function parseGeneration(value: unknown): string | null {
  return typeof value === 'string' && GENERATION_PATTERN.test(value) ? value : null;
}

export function parseRevision(value: unknown): bigint | 'outOfRange' | null {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) return null;
  try {
    const revision = BigInt(value);
    return revision <= MAX_CATALOG_REVISION ? revision : 'outOfRange';
  } catch {
    return null;
  }
}

export function parseAvailability(value: unknown): LiveAvailability | null {
  return value === 'active' || value === 'degraded' ? value : null;
}
