import { pinchZoomFactor, wheelZoomFactor } from '../../context-river/gestures';

/** Takes hold of the point at clientX. The returned function zooms by a factor of the width at
 * that time, and keeps the point at the clientX it is given. */
export type Grab = (clientX: number) => (factor: number, clientX: number) => void;

/** Zoom with a Ctrl or Cmd wheel, or two fingers. A plain wheel and one finger scroll as usual. */
export function zoomGestures(element: HTMLElement, grab: Grab) {
  let pinch: { distance: number; zoom: ReturnType<Grab> } | undefined;
  // Stays set until a new gesture, so that lifting either finger of a pinch selects nothing.
  let pinched = false;

  // Fingers elsewhere on the screen take no part.
  const onChart = (event: TouchEvent) =>
    [...event.touches].filter((t) => element.contains(t.target as Node));
  function fingers(event: TouchEvent) {
    const [a, b] = onChart(event);
    if (!b) return;
    return {
      distance: Math.max(1, Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY)),
      centre: (a.clientX + b.clientX) / 2,
    };
  }
  // The browser cannot be stopped once it has started scrolling.
  function prevent(event: Event) {
    if (event.cancelable) event.preventDefault();
  }
  function restart(event: TouchEvent) {
    const two = fingers(event);
    pinch = two && { distance: two.distance, zoom: grab(two.centre) };
    pinched ||= !!two;
  }
  function start(event: TouchEvent) {
    // No finger was on the chart before these.
    if (onChart(event).length === event.changedTouches.length) pinched = false;
    restart(event);
    if (pinch) prevent(event);
  }
  function move(event: TouchEvent) {
    const two = fingers(event);
    if (!pinch || !two) return;
    prevent(event);
    pinch.zoom(pinchZoomFactor(two.distance / pinch.distance), two.centre);
  }
  function end(event: TouchEvent) {
    // Preventing the end of a touch also prevents its click.
    if (pinched) prevent(event);
    restart(event);
  }
  function wheel(event: WheelEvent) {
    if (!(event.ctrlKey || event.metaKey)) return;
    // Even at the limits, so that the browser does not zoom the page instead.
    event.preventDefault();
    grab(event.clientX)(wheelZoomFactor(event, element.clientHeight), event.clientX);
  }

  const listeners = {
    wheel,
    touchstart: start,
    touchmove: move,
    touchend: end,
    touchcancel: restart,
  };
  const entries = Object.entries(listeners) as [string, EventListener][];
  for (const [type, listener] of entries)
    element.addEventListener(type, listener, { passive: false });
  return () => {
    for (const [type, listener] of entries) element.removeEventListener(type, listener);
  };
}
