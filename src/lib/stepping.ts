/** How far a finger moves before it counts as a swipe, in px. */
const SWIPE = 24;

/**
 * Makes one notch of the wheel, or one swipe, one step. How far a notch scrolls
 * differs from one computer to the next, so no length of page could do that.
 * `step` takes the step and says whether there was one to take; if not, the page
 * scrolls as always.
 */
export function onSteps(
  element: HTMLElement,
  step: (way: 1 | -1, dry?: boolean) => boolean,
) {
  const over = new AbortController();
  const { signal } = over;
  const way = (distance: number) => (distance > 0 ? 1 : -1);

  let last = { time: 0, size: 0, way: 0, notch: true };
  let stepped = 0;
  /** Whether the page stands still for the rest of this touchpad swipe. */
  let still = false;
  element.addEventListener(
    "wheel",
    (event) => {
      const { deltaX, deltaY, timeStamp: time } = event;
      if (event.ctrlKey || Math.abs(deltaX) >= Math.abs(deltaY)) return;
      const size = Math.abs(deltaY);
      const now = way(deltaY);
      // A wheel sends one event a notch. A touchpad sends a stream of them, also
      // for a while after the fingers have left it: that is all one step.
      const { wheelDeltaY = 0 } = event as WheelEvent & {
        wheelDeltaY?: number;
      };
      const fresh = time - last.time > 120;
      // In a touchpad's stream, one event can look like a notch by chance.
      const notch =
        wheelDeltaY !== 0 && wheelDeltaY % 120 === 0 && (fresh || last.notch);
      const begins =
        notch ||
        fresh ||
        now !== last.way ||
        (size > last.size * 1.5 && time - stepped > 250) ||
        (still && time - stepped > 700);
      last = { time, size, way: now, notch };
      if (begins) still = step(now);
      // A swipe from further away ends at the first screen it comes to.
      else if (!still) still = step(now, true);
      else return event.preventDefault();
      if (!still) return;
      event.preventDefault();
      stepped = time;
    },
    { passive: false, signal },
  );

  let from: number | null = null;
  /** Whether this swipe is a step, once that is known. */
  let holds: boolean | null = null;
  let done = false;
  element.addEventListener(
    "touchstart",
    ({ touches }) => {
      from = touches.length === 1 ? touches[0].clientY : null;
      holds = null;
      done = false;
    },
    { passive: true, signal },
  );
  element.addEventListener(
    "touchmove",
    (event) => {
      if (from === null || !event.cancelable) return;
      const moved = from - event.touches[0].clientY;
      if (moved) holds ??= step(way(moved), true);
      if (!holds) return;
      event.preventDefault();
      if (done || Math.abs(moved) < SWIPE) return;
      done = true;
      step(way(moved));
    },
    { passive: false, signal },
  );
  return () => over.abort();
}
