import { animate } from "motion";
import type { AppId } from "@/data/site";
import type { Place } from "@/scene/os";
import { openUp } from "./opening";
import { reducedMotion } from "./steps";
import { appAt, lerp, progressFor, smooth, storyStart, travel } from "./work";

function range() {
  const work = document.getElementById("work")!;
  const inner = work.firstElementChild as HTMLElement;
  return {
    top: work.getBoundingClientRect().top + scrollY,
    length: work.offsetHeight - inner.offsetHeight,
  };
}

const jump = (top: number) => scrollTo({ top, behavior: "instant" });
/** Not a setting for the whole page: the browser would also glide on its own,
 * while the page is still being put together, and end up elsewhere. */
const glide = (top: number) =>
  reducedMotion() ? jump(top) : scrollTo({ top, behavior: "smooth" });
const topOf = (id: string) =>
  document.getElementById(id)!.getBoundingClientRect().top + scrollY;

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
  const now = (from - top) / length;
  const end = progressFor(app);
  let start = storyStart(app);
  let approach = APPROACH;
  // Pressed with the camera at the computer already, it starts at once, and
  // doesn't repeat what has been seen of it.
  if (now > 0 && travel(now) < 0.5) {
    approach = 0;
    if (now > start && now < end) start = now;
  }
  const story = (end - start) * WHOLE;
  const touched = new AbortController();
  const moving = animate(0, approach + story, {
    duration: approach + story,
    ease: "linear",
    onUpdate(time) {
      const progress = (time - approach) / story;
      // Both stories begin at the computer, so nobody sees Frames skipped.
      if (progress < 0) jump(lerp(from, top, smooth(time / approach)));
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

/**
 * Goes to the top of the main page or to one of its sections. Far away, it cuts
 * to it, like opening a window: on the way there the whole of Work would run
 * past.
 */
export function goTo(place: "top" | "work" | "about") {
  playing?.stop();
  const top = place === "top" ? 0 : topOf(place);
  if (Math.abs(top - scrollY) < innerHeight * 1.5) return glide(top);
  jump(top);
  openUp();
}

/** Takes the visitor to where a link on the computer's screen leads. */
export function go(place: Place) {
  if (place === "about") goTo(place);
  else if (playable()) play(place);
  else if (document.querySelector("#work[data-pinned]"))
    scrollToWork(progressFor(place));
  else glide(topOf(`w-${place}`));
}
