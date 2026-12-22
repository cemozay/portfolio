import { animate } from "motion";
import type { AppId } from "@/data/site";
import type { Place } from "@/scene/os";
import { reducedMotion } from "./steps";
import { appAt, lerp, progressFor, smooth, storyStart } from "./work";

function range() {
  const work = document.getElementById("work")!;
  const inner = work.firstElementChild as HTMLElement;
  return {
    top: work.getBoundingClientRect().top + scrollY,
    length: work.offsetHeight - inner.offsetHeight,
  };
}

const jump = (top: number) => scrollTo({ top, behavior: "instant" });

/** Scrolls to a point in the pinned Work section, from 0 to 1. */
export function scrollToWork(progress: number) {
  const { top, length } = range();
  jump(top + length * progress);
}

/** Seconds from the top of the page to Work, and for its whole length. */
const APPROACH = 0.9;
const WHOLE = 20;

let playing: { app: AppId; stop(): void } | null = null;

/**
 * Plays an app's story, from its disk going in to its first screen on the
 * phone, by scrolling through it. It stops as soon as the visitor scrolls,
 * presses or types anything.
 */
function play(app: AppId) {
  playing?.stop();
  const { top, length } = range();
  const from = scrollY;
  const [start, end] = [storyStart(app), progressFor(app)];
  const story = (end - start) * WHOLE;
  const touched = new AbortController();
  const moving = animate(0, APPROACH + story, {
    duration: APPROACH + story,
    ease: "linear",
    onUpdate(time) {
      const progress = (time - APPROACH) / story;
      // Both stories begin at the computer, so nobody sees Frames skipped.
      if (progress <= 0) jump(lerp(from, top, smooth(time / APPROACH)));
      else jump(top + length * lerp(start, end, progress));
    },
    onComplete: () => stop(),
  });
  function stop() {
    moving.stop();
    touched.abort();
    playing = null;
  }
  for (const type of ["wheel", "touchstart", "pointerdown", "keydown"])
    addEventListener(type, stop, { signal: touched.signal, passive: true });
  playing = { app, stop };
}

/** The app whose story it is. On the way to Work, that is the one pressed. */
export const appNow = (progress: number) =>
  progress <= 0 && playing ? playing.app : appAt(progress);

/** Whether pressing a link to an app can play its story. */
export const playable = () =>
  !!document.querySelector("#work[data-pinned]") &&
  !!document.querySelector('[data-scene="ready"]') &&
  !reducedMotion();

/** Takes the visitor to where a link on the computer's screen leads. */
export function go(place: Place) {
  if (place === "about") document.getElementById("about")!.scrollIntoView();
  else if (playable()) play(place);
  else if (document.querySelector("#work[data-pinned]"))
    scrollToWork(progressFor(place));
  else document.getElementById(`w-${place}`)!.scrollIntoView();
}
