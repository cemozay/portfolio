import type { AppId } from "@/data/site";

// How far through the Work section the visitor is, from 0 to 1, decides which
// app shows. The page and the 3D scene both use these, so they always agree.

const clamp = (n: number) => Math.min(1, Math.max(0, n));

export const appAt = (progress: number): AppId =>
  progress < 0.5 ? "frames" : "wappi";

/** How far the app's own screen has scrolled. It rests at both ends. */
export const shotScroll = (app: AppId, progress: number) =>
  clamp(progress * 2.8 - (app === "frames" ? 0.35 : 1.7));

export const progressFor = (app: AppId) => (app === "frames" ? 0.25 : 0.75);
