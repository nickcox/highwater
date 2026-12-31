// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, waitFor } from '@testing-library/react';
import { loadPluginApp, renderSlot } from '@get-bb/plugin-sdk/testing/app';
import app from '../app';
import { formatTokens } from '../app/ContextRow';
import type { ContextComposition, ThreadState } from '../state';
import { skippableTimers } from './helpers';

const metrics = {
  callCount: 84,
  compactionCount: 1,
  latestInputTokens: 99000,
  peakInputTokens: 120000,
};
const composition: ContextComposition = {
  segments: [
    { kind: 'system', tokens: 2500 },
    { kind: 'customMessage', tokens: 1 },
    { kind: 'toolResult', tokens: 7499 },
  ],
  incomplete: true,
};
const ok = (
  usage: { usedTokens: number; contextWindowTokens: number } | null = {
    usedTokens: 62400,
    contextWindowTokens: 200000,
  },
  latestComposition: ContextComposition | null = composition,
) => ({
  ok: true,
  result: {
    state: 'ok',
    etag: '"v1"',
    summary: { ...metrics, ...(latestComposition ? { latestComposition } : {}) },
    usage,
  },
});
const slots: ReturnType<typeof renderSlot>[] = [];
let serial = 0;
afterEach(async () => {
  for (const slot of slots.splice(0)) slot.lifecycle.unmount();
  await act(async () => {
    await Promise.resolve();
  });
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
async function mount(
  kind: 'card' | 'banner' = 'card',
  threadId = `thr_row${++serial}`,
  settings?: { showContextSummary: boolean },
) {
  const captured = await loadPluginApp(app);
  expect(captured.threadContextItems).toHaveLength(1);
  expect(captured.threadContextCardRows).toHaveLength(0);
  expect(captured.threadContextSegments).toHaveLength(0);
  const [{ banner, card }] = captured.threadContextItems;
  expect(card?.kind).toBe('row');
  const { summary: Summary, useVisible } = banner!;
  const options = {
    pluginId: 'highwater-row-test',
    realtimeConnectionState: 'connected' as const,
    experimental_panel: { openTab: () => true },
    settings,
  };
  const props = { threadId, projectId: 'proj_test', environment: null };
  const slot =
    kind === 'card'
      ? renderSlot(card!, props, options)
      : renderSlot(
          {
            component: (input: typeof props) =>
              useVisible?.(input) === false ? null : (
                <Summary
                  {...input}
                  segments={[{ key: 'highwater-row-test/context', pluginId: 'highwater-row-test' }]}
                  isExpanded={false}
                  onToggle={() => {}}
                  toggleRef={() => {}}
                  collapseRef={() => {}}
                />
              ),
          },
          props,
          options,
        );
  slots.push(slot);
  return slot;
}

it.each([
  [0, '0'],
  [999, '999'],
  [62400, '62.4k'],
  [200000, '200k'],
  [1000000, '1m'],
])('formats %s tokens as %s', (value, expected) => {
  expect(formatTokens(value as number)).toBe(expected);
});
it('leaves out compactions when there are none', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn<typeof fetch>().mockImplementation(async () =>
      Response.json({
        ok: true,
        result: {
          ...ok().result,
          summary: { ...metrics, compactionCount: 0 },
        },
      }),
    ),
  );
  const slot = await mount('card');
  await slot.findByText('62.4k / 200k');
  const row = slot.getByRole('button', { name: /Context/ });
  expect(row.getAttribute('title')).toBe('Current window · 62k of 200k tokens (31%)\n84 calls');
});
describe('Context row and segment', () => {
  it.each(['card', 'banner'] as const)('disables the %s summary and its requests', async (kind) => {
    const fetcher = vi.fn<typeof fetch>().mockImplementation(async () => Response.json(ok()));
    vi.stubGlobal('fetch', fetcher);
    const threadId = `thr_row${++serial}`;
    const slot = await mount(kind, threadId, { showContextSummary: false });
    await slot.behavior.emitRealtime('thread-advanced', { threadId, idle: false });
    expect(slot.container.textContent).toBe('');
    expect(fetcher).not.toHaveBeenCalled();
  });
  it.each(['card', 'banner'] as const)(
    'shows context usage in the %s layout and opens the Context tab',
    async (kind) => {
      const fetcher = vi.fn<typeof fetch>().mockImplementation(async () => Response.json(ok()));
      vi.stubGlobal('fetch', fetcher);
      const slot = await mount(kind);
      expect(await slot.findByText(kind === 'card' ? '62.4k / 200k' : '31%')).toBeTruthy();
      const bar = slot.container.querySelector('[data-context-composition]')!;
      expect(Array.from(bar.querySelectorAll('span'), (part) => part.style.width)).toEqual([
        '25%',
        '0.01%',
        '74.99%',
      ]);
      if (kind === 'card') {
        const row = slot.getByRole('button', { name: /Context/ });
        expect(row.textContent).toBe('Context62.4k / 200k');
        expect(row.getAttribute('title')).toBe(
          'Current window · 62k of 200k tokens (31%)\nBar: Latest call · estimated input tokens (partial)\n84 calls · 1 compaction',
        );
      } else {
        const button = slot.getByRole('button', { name: /Open Context tab/ });
        expect(button.textContent).toBe('31%');
        expect(button.firstElementChild?.getAttribute('data-icon')).toBe('highwater/gauge');
        act(() => button.focus());
        const tooltip = await slot.findByRole('tooltip');
        expect(button.classList.contains('tabular-nums')).toBe(true);
        expect(button.getAttribute('aria-describedby')).toBe(tooltip.id);
        expect(Array.from(tooltip.querySelectorAll('p'), (p) => p.textContent)).toEqual([
          'Current window · 62k of 200k tokens (31%)',
          'Latest call · estimated input tokens (partial)',
        ]);
        expect(tooltip.textContent).toContain('Agent-added context');
        expect(Array.from(tooltip.querySelectorAll('dd'), (value) => value.textContent)).toEqual([
          '25% (2,500)',
          '<0.1% (1)',
          '75% (7,499)',
        ]);
        expect(tooltip.textContent).not.toContain(
          'Some items have partial or missing token estimates.',
        );
      }
      // The row uses bb's 62.4k, not Highwater's 99k last reported input.
      expect(slot.queryByText('99k / 200k')).toBeNull();
      fireEvent.click(slot.getByRole('button', { name: /Context/ }));
      expect(slot.inspection.experimental_panelCalls).toMatchObject([
        {
          method: 'openTab',
          options: { tab: { id: 'context', context: { kind: 'thread' }, availability: 'action' } },
        },
      ]);
      expect(fetcher).toHaveBeenCalledTimes(1);
      expect(String(fetcher.mock.calls[0][0])).toContain('/rpc/threadSummary');
      expect(fetcher.mock.calls.some(([url]) => String(url).includes('/http/analysis'))).toBe(
        false,
      );
    },
  );
  it('shows complete estimates without a partial marker when usage is unavailable', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn<typeof fetch>()
        .mockImplementation(async () =>
          Response.json(ok(null, { ...composition, incomplete: false })),
        ),
    );
    const card = await mount('card');
    await card.findByText('Usage unavailable');
    expect(card.getByRole('button').getAttribute('title')).toBe(
      'No current usage from bb\nBar: Latest call · estimated input tokens\n84 calls · 1 compaction',
    );
    const banner = await mount('banner');
    const button = await banner.findByRole('button', {
      name: 'Open Context tab, usage unavailable',
    });
    act(() => button.focus());
    const tooltip = await banner.findByRole('tooltip');
    expect(Array.from(tooltip.querySelectorAll('p'), (p) => p.textContent)).toEqual([
      'No current usage from bb',
      'Latest call · estimated input tokens',
    ]);
  });
  it.each(['card', 'banner'] as const)(
    'keeps usage visible in the %s layout when composition is unavailable',
    async (kind) => {
      vi.stubGlobal(
        'fetch',
        vi.fn<typeof fetch>().mockImplementation(async () => Response.json(ok(undefined, null))),
      );
      const slot = await mount(kind);
      expect(await slot.findByText(kind === 'card' ? '62.4k / 200k' : '31%')).toBeTruthy();
      expect(slot.container.querySelector('[data-context-composition]')).toBeNull();
    },
  );
  it.each(['unsupportedAgent', 'noSession'] as const)(
    'shows nothing for %s in either layout',
    async (state) => {
      const fetcher = vi.fn<typeof fetch>().mockImplementation(async () =>
        Response.json({
          ok: true,
          result: state === 'unsupportedAgent' ? { state, providerId: 'other-agent' } : { state },
        }),
      );
      vi.stubGlobal('fetch', fetcher);
      const card = await mount('card');
      const banner = await mount('banner');
      await waitFor(() => {
        expect(card.container.textContent).toBe('');
        expect(banner.container.textContent).toBe('');
      });
    },
  );
  it('reveals a hidden no-session segment after the thread starts a session', async () => {
    const skip = skippableTimers();
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json({ ok: true, result: { state: 'noSession' } }))
      .mockImplementation(async () => Response.json(ok()));
    vi.stubGlobal('fetch', fetcher);
    const threadId = `thr_row${++serial}`;
    const slot = await mount('banner', threadId);
    await waitFor(() => expect(slot.container.textContent).toBe(''));
    await slot.behavior.emitRealtime('thread-advanced', { threadId, idle: false });
    await skip();
    expect(await slot.findByText('31%')).toBeTruthy();
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
  it('stops redundant realtime reads once an immutable unsupported provider is known', async () => {
    const fetcher = vi.fn<typeof fetch>().mockImplementation(async () =>
      Response.json({
        ok: true,
        result: { state: 'unsupportedAgent', providerId: 'other-agent' },
      }),
    );
    vi.stubGlobal('fetch', fetcher);
    const threadId = `thr_row${++serial}`;
    const slot = await mount('card', threadId);
    await waitFor(() => expect(slot.container.textContent).toBe(''));
    await slot.behavior.emitRealtime('thread-advanced', { threadId, idle: false });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it('explains the first download in the row', async () => {
    vi.stubGlobal('fetch', async () =>
      Response.json({ ok: true, result: { state: 'installing' } }),
    );
    const slot = await mount();
    expect(await slot.findByText('Downloading Highwater…')).toBeTruthy();
    expect(slot.getByTitle(/first download can take several minutes/i)).toBeTruthy();
  });
  it('describes a download beside earlier figures without reporting a failure', async () => {
    const skip = skippableTimers();
    vi.stubGlobal(
      'fetch',
      vi
        .fn<typeof fetch>()
        .mockResolvedValueOnce(Response.json(ok()))
        .mockImplementation(async () =>
          Response.json({ ok: true, result: { state: 'installing' } }),
        ),
    );
    const threadId = `thr_row${++serial}`;
    const slot = await mount('card', threadId);
    await slot.findByText('62.4k / 200k');
    await slot.behavior.emitRealtime('thread-advanced', { threadId, idle: false });
    await skip();
    const row = await slot.findByTitle(/first download can take several minutes/i);
    expect(row.getAttribute('title')).not.toContain('failed');
    expect(slot.getByText('62.4k / 200k')).toBeTruthy();
  });
  it('shows a missing binary message that opens the tab', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn<typeof fetch>()
        .mockImplementation(async () =>
          Response.json({ ok: true, result: { state: 'binaryMissing' } }),
        ),
    );
    const slot = await mount();
    expect(await slot.findByText('Highwater binary not found')).toBeTruthy();
    fireEvent.click(slot.getByRole('button', { name: /Context/ }));
    expect(slot.inspection.experimental_panelCalls).toHaveLength(1);
    expect(slot.container.querySelector('[data-context-composition]')).toBeNull();
  });
  it.each([null, { usedTokens: 0, contextWindowTokens: 200000 }])(
    'preserves unknown or zero usage: %s',
    async (usage) => {
      vi.stubGlobal(
        'fetch',
        vi.fn<typeof fetch>().mockImplementation(async () => Response.json(ok(usage))),
      );
      const slot = await mount();
      expect(await slot.findByText(usage ? '0 / 200k' : 'Usage unavailable')).toBeTruthy();
    },
  );
  it.each([
    [{ state: 'noEnvironment' }, 'No machine assigned'],
    [
      {
        state: 'error',
        httpStatus: 501,
        code: 'openCodeUnsupported',
        message: 'Set Highwater binary in the plugin settings.',
      },
      'OpenCode needs an updated Highwater binary',
    ],
    [
      { state: 'error', httpStatus: 503, code: 'busy', message: 'Please retry' },
      'Analysis could not be updated',
    ],
  ] as [ThreadState, string][])(
    'shows state %s without misleading token figures',
    async (state, text) => {
      vi.stubGlobal(
        'fetch',
        vi
          .fn<typeof fetch>()
          .mockImplementation(async () => Response.json({ ok: true, result: state })),
      );
      const slot = await mount();
      expect(await slot.findByText(text)).toBeTruthy();
      expect(slot.queryByText('62.4k / 200k')).toBeNull();
    },
  );
});

it.each(['card', 'banner'] as const)(
  'keeps the %s figures after a failed refresh and says they may be out of date',
  async (kind) => {
    const skip = skippableTimers();
    let failing = false;
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>().mockImplementation(async () =>
        Response.json(
          failing
            ? {
                ok: true,
                result: {
                  state: 'error',
                  httpStatus: 409,
                  code: 'SESSION_SOURCE_CHANGED',
                  message: 'session changed while it was being analysed',
                },
              }
            : ok(),
        ),
      ),
    );
    const threadId = `thr_row${++serial}`;
    const slot = await mount(kind, threadId);
    const figures = () =>
      kind === 'card' ? slot.queryByText('62.4k / 200k') : slot.queryByText('31%');
    await waitFor(() => expect(figures()).toBeTruthy());
    const button = () => slot.getByRole('button');
    const layout = () => button().querySelectorAll('*').length;
    const before = layout();
    const description = () => button().getAttribute('title') ?? button().getAttribute('aria-label');
    expect(description()).not.toMatch(/out of date/);
    failing = true;
    await slot.behavior.emitRealtime('thread-advanced', { threadId, idle: false });
    await skip();
    await waitFor(() => expect(description()).toMatch(/out of date/));
    expect(figures()).toBeTruthy();
    expect(slot.queryByText('Analysis could not be updated')).toBeNull();
    expect(layout()).toBe(before);
    failing = false;
    await skip();
    await waitFor(() => expect(description()).not.toMatch(/out of date/));
  },
);
