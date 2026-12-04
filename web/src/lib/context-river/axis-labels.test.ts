import { describe, expect, it } from 'vitest';
import { nonOverlappingCallLabelPositions, turnTicksFit } from './axis-labels';

describe('nonOverlappingCallLabelPositions', () => {
  it('keeps the pinned turn label and removes nearby regular labels', () => {
    const columns = Array.from({ length: 12 }, (_, position) => ({
      callIndex: position + 1,
      x: 42 + position * 10,
    }));
    const visible = nonOverlappingCallLabelPositions(columns, 52, 7);

    expect(visible.has(6)).toBe(true);
    expect(visible.has(5)).toBe(false);
    expect(visible.has(11)).toBe(true);
    const labels = [...visible]
      .map((position) => columns[position])
      .filter((column) => column !== undefined)
      .sort((first, second) => first.x - second.x);
    for (let position = 1; position < labels.length; position += 1) {
      expect(labels[position]!.x - labels[position - 1]!.x).toBeGreaterThanOrEqual(15);
    }
  });

  it('allows dense labels only when their measured-width estimate fits', () => {
    const columns = [
      { callIndex: 100, x: 0 },
      { callIndex: 101, x: 25 },
      { callIndex: 102, x: 50 },
      { callIndex: 103, x: 75 },
    ];
    const visible = nonOverlappingCallLabelPositions(columns, 52, null);
    const positions = [...visible].sort((a, b) => a - b);
    expect(positions).toEqual([0, 3]);
  });

  it('handles empty and invalid-stride input', () => {
    expect(nonOverlappingCallLabelPositions([], 0, null)).toEqual(new Set());
    expect(nonOverlappingCallLabelPositions([{ callIndex: 1, x: 0 }], Number.NaN, null)).toEqual(
      new Set([0]),
    );
  });
});

describe('turnTicksFit', () => {
  it('fits when every pair of neighbouring ticks in view is far enough apart', () => {
    expect(turnTicksFit([50, 10, 30], 0, 100, 20)).toBe(true);
    expect(turnTicksFit([], 0, 100, 20)).toBe(true);
  });

  it('does not fit when any two ticks in view are too close', () => {
    expect(turnTicksFit([10, 40, 45, 90], 0, 100, 20)).toBe(false);
  });

  it('ignores crowded ticks outside the view', () => {
    expect(turnTicksFit([10, 40, 45, 90], 0, 42, 20)).toBe(true);
    expect(turnTicksFit([10, 40, 45, 90], 44, 100, 20)).toBe(true);
  });
});
