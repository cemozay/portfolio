import type { AppId } from "@/data/site";

// How far through the Work section the visitor is, from 0 to 1, decides which
// app shows and where the camera is. The page and the 3D scene both use these,
// so they always agree.
//
// The story: the Frames disk goes in, the computer copies the app, a light takes
// it along the cable with the camera beside it, and the phone wakes up. Later a
// second light brings Wappi.

export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const clamp = (n: number) => Math.min(1, Math.max(0, n));
const smooth = (n: number) => {
  const k = clamp(n);
  return k * k * (3 - 2 * k);
};

/** Where the light with Wappi arrives. */
const WAPPI = 0.64;

export const appAt = (progress: number): AppId =>
  progress < WAPPI ? "frames" : "wappi";

/** Which of an app's screens the phone shows. Each has an equal part of the
 * scroll, from the phone waking up until the next app or the end. */
export function screenAt(app: AppId, progress: number, count: number) {
  const [from, to] = app === "frames" ? [0.34, WAPPI] : [WAPPI, 0.93];
  const part = clamp((progress - from) / (to - from));
  return Math.min(count - 1, Math.floor(part * count));
}

export const progressFor = (app: AppId) => (app === "frames" ? 0.37 : 0.7);

/** The camera's way from the disk drive (0) to the phone (1). */
export const travel = (progress: number) => smooth((progress - 0.145) / 0.13);

/** The Frames disk: 0 on the desk, 1 in the drive. `approach` is how far the
 * visitor has scrolled towards the section. */
export const diskIn = (approach: number, progress: number) =>
  0.7 * clamp(approach) + 0.3 * clamp(progress / 0.035);

/** How much of Frames the computer has copied. */
export const copied = (progress: number) => clamp((progress - 0.035) / 0.11);

/** Where the light is on the cable, from the computer (0) to the phone (1), or
 * null while there is none. */
export function lightAlong(progress: number) {
  const k =
    progress < 0.4
      ? (progress - 0.145) / 0.13
      : (progress - (WAPPI - 0.09)) / 0.09;
  return k > 0 && k < 1 ? k : null;
}

/** The phone: 0 in its stand, 1 held up. It goes back at the end. */
export const lift = (progress: number) =>
  smooth((progress - 0.27) / 0.07) - smooth((progress - 0.93) / 0.07);
