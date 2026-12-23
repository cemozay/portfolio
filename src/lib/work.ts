import type { AppId } from "@/data/site";

// How far through the Work section the visitor is, from 0 to 1, decides which
// app shows and where the camera is. The page and the 3D scene both use these,
// so they always agree.
//
// Each app has a chapter with the same story: its disk goes in, the computer
// copies the app, a light takes it along the cable with the camera beside it,
// and the phone wakes up and shows its screens. In between, the phone goes back
// to its stand, the camera to the computer, and the first disk comes out.

export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const clamp = (n: number) => Math.min(1, Math.max(0, n));
export const smooth = (n: number) => {
  const k = clamp(n);
  return k * k * (3 - 2 * k);
};

// Times are in steps of the scroll. How far one step is to scroll depends only on
// the section's height, in Work.module.css: 500vh makes it about half a screen.
const LENGTH = 7.5;
/** When each chapter begins. */
const BEGINS: Record<AppId, number> = { frames: 0, wappi: 3.97 };
/** The way back from Frames, before Wappi's chapter begins. */
const BACK = 0.77;
/** From when to when a chapter shows the app's screens. */
const [SCREENS, END] = [1.7, 3.2];

/** The app whose chapter it is, with the way back to it. */
export const appAt = (progress: number): AppId =>
  progress * LENGTH < BEGINS.wappi - BACK ? "frames" : "wappi";

/** Steps scrolled since that chapter began; less than 0 on the way back. */
const since = (progress: number) => progress * LENGTH - BEGINS[appAt(progress)];

/** Which of an app's screens the phone shows. Each has an equal part of the
 * scroll, from the phone waking up until its chapter ends. */
export function screenAt(app: AppId, progress: number, count: number) {
  const at = progress * LENGTH - BEGINS[app];
  const part = clamp((at - SCREENS) / (END - SCREENS));
  return Math.min(count - 1, Math.floor(part * count));
}

/** Where the phone shows one of an app's `count` screens, or else its first. */
export const progressFor = (app: AppId, screen = 0, count = 1) =>
  (BEGINS[app] + SCREENS + (screen / count) * (END - SCREENS) + 0.15) / LENGTH;

/** Where one scroll down (1) or up (-1) leads while the phone shows an app: to
 * its next screen or the one before, or past them all. Null where the page just
 * scrolls. */
export function stepFrom(progress: number, way: 1 | -1, count: number) {
  const app = appAt(progress);
  const [wakes, done] = [SCREENS - 0.35, END + 0.02].map(
    (at) => (BEGINS[app] + at) / LENGTH,
  );
  if (progress < wakes || progress > done) return null;
  const screens = Array.from({ length: count }, (_, i) =>
    progressFor(app, i, count),
  );
  const stops = [wakes, ...screens, done];
  // Scrolled to a whole pixel, a place is never exactly where it should be.
  const near = 0.002;
  return (
    (way > 0
      ? stops.find((stop) => stop > progress + near)
      : stops.findLast((stop) => stop < progress - near)) ?? null
  );
}

/** Where an app's disk starts to go in, with the camera at the computer. */
export const storyStart = (app: AppId) =>
  app === "frames" ? 0 : (BEGINS[app] - 0.27) / LENGTH;

/** Between the disk drive (0) and the phone (1), where the camera is. */
export function travel(progress: number) {
  const at = since(progress);
  return progress > 0 && at < 0
    ? 1 - smooth((at + 0.72) / 0.45)
    : smooth((at - 0.73) / 0.65);
}

/** An app's disk: 0 on the desk, 1 in the drive. `approach` is how far the
 * visitor has scrolled towards the section. */
export function diskIn(app: AppId, approach: number, progress: number) {
  const at = since(progress);
  const now = appAt(progress);
  if (app !== now) return app === "frames" ? 1 - clamp((at + 0.6) / 0.3) : 0;
  return app === "frames"
    ? 0.7 * clamp(approach) + 0.3 * clamp(at / 0.18)
    : clamp((at + 0.27) / 0.45);
}

/** How much of the chapter's app the computer has copied. */
export const copied = (progress: number) =>
  clamp((since(progress) - 0.18) / 0.55);

/** Where the light is on the cable, from the computer (0) to the phone (1), or
 * null while there is none. */
export function lightAlong(progress: number) {
  const k = (since(progress) - 0.73) / 0.65;
  return k > 0 && k < 1 ? k : null;
}

/** The app on the phone. It changes with the light, while the phone sleeps. */
export const onPhone = (progress: number): AppId =>
  appAt(progress) === "wappi" && since(progress) > 1 ? "wappi" : "frames";

/** The phone: 0 in its stand, 1 held up. It goes back after each app. */
export function lift(progress: number) {
  const at = since(progress);
  if (progress > 0 && at < 0) return 1 - smooth((at + BACK) / 0.2);
  const last = appAt(progress) === "wappi" ? smooth((at - END) / 0.33) : 0;
  return smooth((at - 1.35) / 0.35) - last;
}
