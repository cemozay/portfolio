// The rule for all movement on the site: flat parts of the page move in hard
// steps, like on an old machine. Only the 3D objects move with weight.

/** Easing that jumps to the next of `n` levels instead of gliding. */
export const steps = (n: number) => (t: number) => Math.ceil(t * n) / n;

/** Whether the visitor's device asks for less motion. */
export const reducedMotion = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches;
