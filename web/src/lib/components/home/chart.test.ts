import { describe, expect, it } from 'vitest';
import { report } from '../../testing/home';
import { palettes } from '../../theme/palettes';
import {
  defaultPage,
  fittedInterval,
  groupColour,
  groupName,
  intervalValue,
  mark,
  pageOffset,
  seriesColour,
  tickLabel,
  ticks,
  zoomInterval,
} from './chart';

const figures = report().figures;
const calls = (n: number) => ({ ...figures.details, calls: n });

describe('chart values', () => {
  it('keeps measured zero, unknown and no activity apart', () => {
    expect(mark({ ...figures, cost: 0 }, 'cost')).toBe('zero');
    expect(mark({ ...figures, cost: null }, 'cost')).toBe('unknown');
    expect(mark({ ...figures, cost: null, details: calls(0) }, 'cost')).toBe('none');
    expect(mark({ ...figures, perPrompt: null, prompts: 0 }, 'perPrompt')).toBe('none');
  });

  it('reads no activity for an interval without calls when sessions were not read', () => {
    const empty = { ...figures, cost: null, missing: { calls: 1, prompts: 0 }, details: calls(0) };
    expect(intervalValue(empty, 'cost')).toBe('No activity');
  });

  it('scales to four round steps', () => {
    expect(ticks([8.2, null], 'cost')).toEqual([10, 7.5, 5, 2.5, 0]);
    expect(ticks([], 'tokens')).toEqual([4000, 3000, 2000, 1000, 0]);
    expect(ticks([0.6], 'cacheShare')).toEqual([1, 0.75, 0.5, 0.25, 0]);
    expect(ticks([0.0009], 'perPrompt')[0]).toBeCloseTo(0.001);
    expect(ticks([10, 7.5], 'cost').map((n) => tickLabel(n, 'cost'))).toEqual([
      '$10',
      '$7.50',
      '$5',
      '$2.50',
      '$0',
    ]);
  });

  it('counts pages back from the end, keeping the oldest page full', () => {
    for (const [total, offsets] of [
      [90, [0]],
      [128, [0]],
      [129, [0, 1]],
      [300, [0, 44, 172]],
    ] as const) {
      const pages = Array.from({ length: total }, (_, i) => pageOffset(i, total));
      expect([...new Set(pages)]).toEqual(offsets);
      // Every interval is on the page chosen for it.
      expect(pages.every((offset, i) => i >= offset && i < offset + 128)).toBe(true);
    }
  });

  it('opens the latest page, or the one holding the selected interval', () => {
    const range = { start: '2020-01-01', end: '2026-06-01' };
    expect(defaultPage(90, undefined, range, 'day')).toBe(0);
    expect(defaultPage(300, undefined, range, 'day')).toBe(172);
    expect(defaultPage(300, '2020-02-13', range, 'day')).toBe(0);
    expect(defaultPage(300, '2020-02-14', range, 'day')).toBe(44);
    expect(defaultPage(300, '2020-06-20', range, 'day')).toBe(44);
    expect(defaultPage(300, '2020-06-21', range, 'day')).toBe(172);
    // The first week starts on a Wednesday, and week 44 on Monday 2 November.
    expect(defaultPage(300, '2020-10-26', range, 'week')).toBe(0);
    expect(defaultPage(300, '2020-11-02', range, 'week')).toBe(44);
    expect(defaultPage(200, '2025-12-01', range, 'month')).toBe(0);
    expect(defaultPage(200, '2026-01-01', range, 'month')).toBe(72);
  });

  it('names unnamed groups and colours groups outside the top five as Other', () => {
    expect(groupName('project', { ref: 'a', name: null })).toBe('No project');
    expect(groupName('model', { ref: 'a', name: null })).toBe('Unknown model');
    expect(groupName('agent', { ref: 'a', name: 'claude-code' })).toBe('Claude Code');
    const series = [{ ref: 'a', name: 'Atlas' }, { other: true as const }];
    expect(groupColour(palettes.dark, series, 'a')).toBe(seriesColour(palettes.dark, 0));
    expect(groupColour(palettes.dark, series, 'b')).toBe(seriesColour(palettes.dark, 5));
  });
});

describe('chart zoom', () => {
  it('fits a page to the panel, but not below 3 px per interval', () => {
    expect(fittedInterval(640, 64)).toBe(10);
    expect(fittedInterval(256, 128)).toBe(3);
    expect(fittedInterval(640, 0)).toBe(3);
  });

  it('stops at the fitted view and at 100 px per interval', () => {
    expect(zoomInterval(10, 2, 5)).toBe(20);
    expect(zoomInterval(10, 0.5, 5)).toBeNull();
    expect(zoomInterval(10, 0.1, 5)).toBeNull();
    expect(zoomInterval(10, 50, 5)).toBe(100);
    expect(zoomInterval(100, 2, 5)).toBe(100);
  });

  it('does not zoom when fitted intervals are already 100 px or wider', () => {
    expect(zoomInterval(150, 2, 150)).toBeNull();
    expect(zoomInterval(150, 0.5, 150)).toBeNull();
    expect(zoomInterval(100, 2, 100)).toBeNull();
  });
});
