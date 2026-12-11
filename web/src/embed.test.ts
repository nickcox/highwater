import { afterEach, describe, expect, it, vi } from 'vitest';
import { waitFor } from '@testing-library/svelte';
import {
  mountHighwater,
  type HighwaterEmbed,
} from '../../integrations/bb/vendor/highwater-embed.js';
import { testAnalysis } from './lib/context-river/test-data';
import { toWireAnalysis } from './lib/testing/wire-analysis';

let embed: HighwaterEmbed | undefined;
let host: HTMLElement;
afterEach(() => {
  embed?.destroy();
  embed = undefined;
  host?.remove();
  vi.unstubAllGlobals();
});

describe('built embeddable session view', () => {
  it('mounts styles and the view only inside its shadow root and can remount after destroy', async () => {
    host = document.createElement('div');
    document.body.append(host);
    const previousHead = document.head.innerHTML;
    const previousTheme = document.documentElement.getAttribute('data-theme');
    const stored = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => stored.set(key, value),
      removeItem: (key: string) => stored.delete(key),
    });
    const loadAnalysis = vi.fn(async () => ({
      status: 'ok' as const,
      etag: 'v1',
      analysis: toWireAnalysis(testAnalysis()),
    }));
    embed = mountHighwater({
      target: host,
      theme: 'light',
      preferencesKey: 'test.embed.presentation',
      loadAnalysis,
    });
    await waitFor(() => expect(host.shadowRoot?.querySelector('.river-scroll')).not.toBeNull());
    expect(host.shadowRoot?.querySelectorAll('style').length).toBeGreaterThan(1);
    expect(host.shadowRoot?.textContent).toContain('Context River');
    expect(document.querySelector('.river-scroll')).toBeNull();
    expect(document.head.innerHTML).toBe(previousHead);
    embed.setTheme('dark');
    expect(host.dataset.theme).toBe('dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe(previousTheme);
    expect(localStorage.getItem('highwater.theme.v1')).toBeNull();
    embed.destroy();
    expect(host.shadowRoot?.childNodes.length).toBe(0);
    expect(host.hasAttribute('data-theme')).toBe(false);
    embed = mountHighwater({
      target: host,
      theme: 'light',
      preferencesKey: 'test.embed.presentation',
      loadAnalysis,
    });
    await waitFor(() => expect(host.shadowRoot?.querySelector('.river-scroll')).not.toBeNull());
  });
});

async function selectItems(host: HTMLElement) {
  const items = await waitFor(() => {
    const button = [...host.shadowRoot!.querySelectorAll('button')].find(
      (node) => node.textContent?.trim() === 'Items',
    );
    expect(button).toBeDefined();
    return button!;
  });
  items.click();
}

it('caches resolved and unknown IDs across replacements and requests new IDs', async () => {
  host = document.createElement('div');
  document.body.append(host);
  const analysis = testAnalysis();
  analysis.contextItems[0].label = '@thread:thr_first @thread:thr_missing';
  const resolveThreadLabels = vi.fn(async (_ids: string[], _signal: AbortSignal) => ({
    thr_first: 'First worker',
  }));
  embed = mountHighwater({
    target: host,
    theme: 'light',
    preferencesKey: 'mention-test',
    loadAnalysis: async () => ({ status: 'ok', etag: null, analysis: toWireAnalysis(analysis) }),
    resolveThreadLabels,
  });
  await waitFor(() => expect(resolveThreadLabels).toHaveBeenCalledTimes(1));
  await selectItems(host);
  embed.refresh();
  await waitFor(() => expect(host.shadowRoot?.textContent).toContain('First worker'));
  expect(resolveThreadLabels).toHaveBeenCalledTimes(1);
  analysis.contextItems[0].label += ' @thread:thr_next';
  embed.refresh();
  await waitFor(() => expect(resolveThreadLabels).toHaveBeenCalledTimes(2));
  expect(resolveThreadLabels.mock.calls[1][0]).toEqual(['thr_next']);
});

it('keeps original IDs after a failed lookup and limits retries', async () => {
  host = document.createElement('div');
  document.body.append(host);
  const analysis = testAnalysis();
  analysis.contextItems[0].label = '@thread:thr_failed';
  const resolveThreadLabels = vi.fn(async () => {
    throw new Error('offline');
  });
  embed = mountHighwater({
    target: host,
    theme: 'light',
    preferencesKey: 'failed-mention-test',
    loadAnalysis: async () => ({ status: 'ok', etag: null, analysis: toWireAnalysis(analysis) }),
    resolveThreadLabels,
  });
  await waitFor(() => expect(resolveThreadLabels).toHaveBeenCalledTimes(1));
  await selectItems(host);
  embed.refresh();
  await waitFor(() => expect(host.shadowRoot?.textContent).toContain('@thread:thr_failed'));
  expect(resolveThreadLabels).toHaveBeenCalledTimes(1);
});
