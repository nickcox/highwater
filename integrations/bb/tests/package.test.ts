import { describe, expect, it } from 'vitest';
import { fileURLToPath } from 'node:url';
import { experimental_scanPublicSdkOnly } from '@get-bb/plugin-sdk/testing';
import manifest from '../package.json';
import { hostContract } from '../contract';

describe('package boundaries', () => {
  it('uses public SDK imports and no private bb packages', async () => {
    const result = await experimental_scanPublicSdkOnly(
      fileURLToPath(new URL('..', import.meta.url)),
      {
        allow: [
          /^(semver|tar-stream|yauzl)$/,
          /^semver\/functions\/(gte|lt|valid)\.js$/,
          /^vitest(?:\/config)?$/,
          /^(react(?:-dom)?(?:\/.*)?|@testing-library\/react|@radix-ui\/react-tooltip|class-variance-authority|clsx|tailwind-merge)$/,
        ],
      },
    );
    expect(result.violations).toEqual([]);
    expect(result.privateDependencies).toEqual([]);
  });
  it('declares the app, no agent skills and the expected RPC retry policy', () => {
    expect(manifest.bb.skills).toEqual([]);
    expect(manifest.bb.app).toBe('./app.tsx');
    expect(hostContract.status.experimental_retryable).toBe(true);
    expect(hostContract.openAnalysis).not.toHaveProperty('experimental_retryable');
  });
});
