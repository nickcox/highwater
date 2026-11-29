import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ContextRiverNavigation from './ContextRiverNavigation.svelte';
import RiverCallJump from './RiverCallJump.svelte';
import type { RiverViewportStatus } from '../context-river/viewport';

afterEach(cleanup);

const zoomedViewport: RiverViewportStatus = {
  ready: true,
  isFitAll: false,
  zoomFactor: 3.2,
  canZoomIn: true,
  canZoomOut: true,
  totalCallCount: 73,
  firstVisibleCallIndex: 1,
  lastVisibleCallIndex: 15,
};

const navigationCallbacks = () => ({
  onFitAll: vi.fn<() => void>(),
  onZoomIn: vi.fn<() => void>(),
  onZoomOut: vi.fn<() => void>(),
  onSelectCall: vi.fn<(index: number) => void>(),
});

describe('ContextRiverNavigation', () => {
  it('shows the visible call range, zoom controls, and call navigation', () => {
    const { container } = render(ContextRiverNavigation, {
      props: {
        viewport: zoomedViewport,
        callIndices: Array.from({ length: 73 }, (_, index) => index + 1),
        ...navigationCallbacks(),
      },
    });
    expect(screen.getByTestId('visible-call-range')).toHaveTextContent('Showing 1–15');
    expect(screen.queryByText('Drag a range to zoom · scroll or Shift-drag to pan.')).toBeNull();
    expect(screen.getByRole('button', { name: 'Fit all calls' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Zoom in' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Zoom out' })).toBeEnabled();
    expect(screen.getByText('3.2×')).toBeInTheDocument();
    expect(screen.getByRole('spinbutton', { name: 'Call number' })).toHaveValue(null);
    expect(screen.getByText('/ 73')).toBeInTheDocument();
    expect(screen.queryByText('Go to…')).toBeNull();
    expect(container.querySelector('.go-to-disclosure')).toBeNull();
    expect(screen.getByRole('button', { name: 'Next call' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'First call' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Latest call' })).toBeEnabled();
  });

  it('moves focus to the other step button when the focused one reaches the end', async () => {
    const view = render(ContextRiverNavigation, {
      props: {
        viewport: zoomedViewport,
        callIndices: [1, 2, 3],
        pinnedCallIndex: 2,
        ...navigationCallbacks(),
      },
    });
    const previous = screen.getByRole('button', { name: 'Previous call' });
    const next = screen.getByRole('button', { name: 'Next call' });
    next.focus();
    await view.rerender({ pinnedCallIndex: 3 });
    expect(next).toBeDisabled();
    expect(previous).toHaveFocus();
    await view.rerender({ pinnedCallIndex: 1 });
    expect(previous).toBeDisabled();
    expect(next).toHaveFocus();
  });

  it('moves focus from First or Latest call to an enabled call button', async () => {
    const view = render(ContextRiverNavigation, {
      props: {
        viewport: zoomedViewport,
        callIndices: [1, 2, 3],
        pinnedCallIndex: 2,
        ...navigationCallbacks(),
      },
    });
    const last = screen.getByRole('button', { name: 'Latest call' });
    const first = screen.getByRole('button', { name: 'First call' });
    last.focus();
    await view.rerender({ pinnedCallIndex: 3 });
    expect(last).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Previous call' })).toHaveFocus();
    first.focus();
    await view.rerender({ pinnedCallIndex: 1 });
    expect(first).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Next call' })).toHaveFocus();
  });

  it('pins the first and latest calls', async () => {
    const callbacks = navigationCallbacks();
    const view = render(ContextRiverNavigation, {
      props: { viewport: zoomedViewport, callIndices: [1, 4, 8], pinnedCallIndex: 4, ...callbacks },
    });
    await fireEvent.click(screen.getByRole('button', { name: 'First call' }));
    expect(callbacks.onSelectCall).toHaveBeenLastCalledWith(1);
    await fireEvent.click(screen.getByRole('button', { name: 'Latest call' }));
    expect(callbacks.onSelectCall).toHaveBeenLastCalledWith(8);
    await view.rerender({ pinnedCallIndex: 8 });
    expect(screen.getByRole('button', { name: 'Latest call' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'First call' })).toBeEnabled();
    await view.rerender({ isVisible: false });
    expect(screen.getByRole('button', { name: 'First call' })).toBeDisabled();
  });

  it('places the call number between the call buttons and cancels editing without navigating', async () => {
    const callbacks = navigationCallbacks();
    const view = render(ContextRiverNavigation, {
      props: { viewport: zoomedViewport, callIndices: [1, 4, 8], ...callbacks },
    });
    const controls = screen.getByRole('group', { name: 'Call selection' });
    const input = screen.getByRole<HTMLInputElement>('spinbutton', { name: 'Call number' });
    expect(controls).toContainElement(input);
    await fireEvent.input(input, { target: { value: '5' } });
    await fireEvent.submit(input.form!);
    expect(callbacks.onSelectCall).toHaveBeenCalledWith(4);
    expect(screen.getByRole('status')).toHaveTextContent('moving to call 4');
    await view.rerender({ pinnedCallIndex: 4 });
    expect(input).toHaveValue(4);
    await fireEvent.input(input, { target: { value: '6' } });
    const composingEscape = new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true,
      isComposing: true,
    });
    await fireEvent(input, composingEscape);
    expect(composingEscape.defaultPrevented).toBe(false);
    expect(input).toHaveValue(6);
    expect(screen.getByRole('status')).toHaveTextContent('moving to call 4');
    const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    await fireEvent(input, escape);
    expect(escape.defaultPrevented).toBe(true);
    expect(input).toHaveValue(4);
    expect(screen.queryByRole('status')).toBeNull();
    expect(callbacks.onSelectCall).toHaveBeenCalledTimes(1);
  });

  it('validates and clamps jump requests to available call indices', async () => {
    const callbacks = navigationCallbacks();
    render(ContextRiverNavigation, {
      props: { viewport: zoomedViewport, callIndices: [1, 4, 8], ...callbacks },
    });
    const input = screen.getByRole<HTMLInputElement>('spinbutton', { name: 'Call number' });
    await fireEvent.input(input, { target: { value: '99' } });
    await fireEvent.submit(input.form!);
    expect(callbacks.onSelectCall).toHaveBeenCalledWith(8);
    expect(screen.getByRole('status')).toHaveTextContent('moving to call 8');

    await fireEvent.input(input, { target: { value: '5' } });
    await fireEvent.submit(input.form!);
    expect(callbacks.onSelectCall).toHaveBeenLastCalledWith(4);

    await fireEvent.input(input, { target: { value: '2.5' } });
    await fireEvent.submit(input.form!);
    expect(screen.getByRole('status')).toHaveTextContent('Enter a whole-number call index');
    expect(callbacks.onSelectCall).toHaveBeenCalledTimes(2);
  });

  it('shows the pinned call until a number is typed, and again after leaving the field', async () => {
    const view = render(RiverCallJump, {
      props: { ready: true, callIndices: [1, 4, 8], current: 4, onJumpToCall: vi.fn() },
    });
    const input = screen.getByRole<HTMLInputElement>('spinbutton', { name: 'Call number' });
    expect(input).toHaveValue(4);
    await fireEvent.input(input, { target: { value: '7' } });
    await view.rerender({ current: 8 });
    expect(input).toHaveValue(7);
    await fireEvent.blur(input);
    expect(input).toHaveValue(8);
  });

  it('disables the call number until calls are ready', async () => {
    const view = render(RiverCallJump, {
      props: { ready: false, callIndices: [1, 4, 8], onJumpToCall: vi.fn() },
    });
    const input = screen.getByRole<HTMLInputElement>('spinbutton', { name: 'Call number' });
    expect(input).toBeDisabled();
    await view.rerender({ ready: true });
    expect(input).toBeEnabled();
    await view.rerender({ callIndices: [] });
    expect(input).toBeDisabled();
  });

  it('steps from the pin or viewport centre, starts at the first call in Fit all, and disables boundaries', async () => {
    const callbacks = navigationCallbacks();
    const view = render(ContextRiverNavigation, {
      props: {
        viewport: { ...zoomedViewport, centerCallIndex: 4 },
        callIndices: [1, 4, 8],
        pinnedCallIndex: 4,
        ...callbacks,
      },
    });
    await fireEvent.click(screen.getByRole('button', { name: 'Previous call' }));
    expect(callbacks.onSelectCall).toHaveBeenLastCalledWith(1);
    await fireEvent.click(screen.getByRole('button', { name: 'Next call' }));
    expect(callbacks.onSelectCall).toHaveBeenLastCalledWith(8);
    await view.rerender({ pinnedCallIndex: null });
    await fireEvent.click(screen.getByRole('button', { name: 'Next call' }));
    expect(callbacks.onSelectCall).toHaveBeenLastCalledWith(8);
    await view.rerender({ viewport: { ...zoomedViewport, isFitAll: true }, pinnedCallIndex: null });
    expect(screen.getByRole('button', { name: 'Previous call' })).toBeDisabled();
    await fireEvent.click(screen.getByRole('button', { name: 'Next call' }));
    expect(callbacks.onSelectCall).toHaveBeenLastCalledWith(1);
    await view.rerender({ pinnedCallIndex: 8 });
    expect(screen.getByRole('button', { name: 'Next call' })).toBeDisabled();
  });

  it('requests zoom and Fit all without changing call selection', async () => {
    const callbacks = navigationCallbacks();
    render(ContextRiverNavigation, {
      props: { viewport: zoomedViewport, callIndices: [1, 2], ...callbacks },
    });
    await fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Zoom out' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Fit all calls' }));
    expect(callbacks.onZoomIn).toHaveBeenCalledOnce();
    expect(callbacks.onZoomOut).toHaveBeenCalledOnce();
    expect(callbacks.onFitAll).toHaveBeenCalledOnce();
    expect(callbacks.onSelectCall).not.toHaveBeenCalled();
  });

  it('disables zoom-out and Fit all at the overview while keeping zoom-in available', () => {
    render(ContextRiverNavigation, {
      props: {
        viewport: {
          ...zoomedViewport,
          isFitAll: true,
          zoomFactor: 1,
          canZoomOut: false,
          firstVisibleCallIndex: 1,
          lastVisibleCallIndex: 73,
        },
        callIndices: Array.from({ length: 73 }, (_, index) => index + 1),
        ...navigationCallbacks(),
      },
    });
    expect(screen.getByRole('button', { name: 'Fit all calls' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Zoom out' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Zoom in' })).toBeEnabled();
    expect(screen.getByTestId('visible-call-range')).toHaveTextContent('Showing all');
  });

  it('updates the visible range as viewport measurement and scrolling change', async () => {
    const view = render(ContextRiverNavigation, {
      props: {
        viewport: {
          ...zoomedViewport,
          ready: false,
          firstVisibleCallIndex: null,
          lastVisibleCallIndex: null,
        },
        callIndices: Array.from({ length: 73 }, (_, index) => index + 1),
        ...navigationCallbacks(),
      },
    });
    expect(screen.getByTestId('visible-call-range')).toHaveTextContent('Measuring chart viewport');
    await view.rerender({
      viewport: { ...zoomedViewport, firstVisibleCallIndex: 3, lastVisibleCallIndex: 19 },
      callIndices: Array.from({ length: 73 }, (_, index) => index + 1),
      ...navigationCallbacks(),
    });
    expect(screen.getByTestId('visible-call-range')).toHaveTextContent('Showing 3–19');
  });

  it('does not claim a visible range for empty sessions', () => {
    const view = render(ContextRiverNavigation, {
      props: {
        viewport: { ...zoomedViewport, ready: false, totalCallCount: 0 },
        callIndices: [],
        ...navigationCallbacks(),
      },
    });
    expect(screen.getByTestId('visible-call-range')).toHaveTextContent('No model calls');
    expect(screen.getByRole('button', { name: 'Latest call' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'First call' })).toBeDisabled();
    view.rerender({
      viewport: { ...zoomedViewport, ready: true, totalCallCount: 0 },
      callIndices: [],
      ...navigationCallbacks(),
    });
    expect(screen.getByTestId('visible-call-range')).toHaveTextContent('No model calls');
  });
});

it('steps between recognised turns and hides the buttons without turns', async () => {
  const callbacks = navigationCallbacks();
  const view = render(ContextRiverNavigation, {
    props: {
      ...callbacks,
      callIndices: [1, 2, 3, 4, 5, 6, 7],
      viewport: { ...zoomedViewport, centerCallIndex: 4 },
      pinnedCallIndex: 4,
      turns: [
        { firstCall: 2, lastCall: 4 },
        { firstCall: 6, lastCall: 7 },
      ],
    },
  });
  await fireEvent.click(screen.getByRole('button', { name: 'Previous turn' }));
  expect(callbacks.onSelectCall).toHaveBeenLastCalledWith(2);
  await fireEvent.click(screen.getByRole('button', { name: 'Next turn' }));
  expect(callbacks.onSelectCall).toHaveBeenLastCalledWith(6);
  await view.rerender({ pinnedCallIndex: 2 });
  expect(screen.getByRole('button', { name: 'Previous turn' })).toBeDisabled();
  await view.rerender({ pinnedCallIndex: 6 });
  expect(screen.getByRole('button', { name: 'Next turn' })).toBeDisabled();
  await view.rerender({ turns: [] });
  expect(screen.queryByRole('button', { name: 'Next turn' })).toBeNull();
});

it.each([
  ['Previous turn', 6, 2],
  ['Next turn', 2, 6],
] as const)('moves focus when %s becomes disabled', async (name, start, end) => {
  const view = render(ContextRiverNavigation, {
    props: {
      ...navigationCallbacks(),
      callIndices: [2, 3, 6, 7],
      viewport: zoomedViewport,
      pinnedCallIndex: start,
      turns: [
        { firstCall: 2, lastCall: 3 },
        { firstCall: 6, lastCall: 7 },
      ],
    },
  });
  const button = screen.getByRole('button', { name });
  button.focus();
  await view.rerender({ pinnedCallIndex: end });
  expect(button).toBeDisabled();
  expect(document.activeElement).not.toBe(button);
  expect(document.activeElement?.tagName).toBe('BUTTON');
  expect(document.activeElement).not.toBeDisabled();
});
