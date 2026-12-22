import type { AppId } from "@/data/site";

// How far through the Work section the visitor is, from 0 to 1, decides which
// app shows and where the camera is. The page and the 3D scene both use these,
// so they always agree.

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const smooth = (n: number) => {
  const k = clamp(n);
  return k * k * (3 - 2 * k);
};

export const appAt = (progress: number): AppId =>
  progress < 0.56 ? "frames" : "wappi";

/** How far the app's own screen has scrolled. It rests at both ends. */
export const shotScroll = (app: AppId, progress: number) =>
  clamp((progress - (app === "frames" ? 0.27 : 0.65)) / 0.24);

export const progressFor = (app: AppId) => (app === "frames" ? 0.3 : 0.75);

/** The camera's way from the disk drive (0) to the phone (1). */
export const travel = (progress: number) => smooth((progress - 0.05) / 0.14);

/** The Frames disk: 0 on the desk, 1 in the drive. `approach` is how far the
 * visitor has scrolled towards the section. */
export const diskIn = (approach: number, progress: number) =>
  0.7 * clamp(approach) + 0.3 * clamp(progress / 0.05);

/** The phone: 0 in its stand, 1 held up. It goes back at the end. */
export const lift = (progress: number) =>
  smooth((progress - 0.13) / 0.09) - smooth((progress - 0.93) / 0.07);
