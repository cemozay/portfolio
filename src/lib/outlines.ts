import { lerp } from "./work";

const COUNT = 12;
/** Milliseconds between two outlines, and how long each one stays. */
const APART = 19;
const STAY = 70;
/** How long until the last outline is as big as the window. */
export const OUTLINES = (COUNT * APART) / 1000;

/**
 * A run of outlines from one place to another, ever faster, the way old
 * computers opened a window. Returns a function that takes them away.
 */
export function drawOutlines(parent: HTMLElement, from: Element, to: Element) {
  const box = parent.getBoundingClientRect();
  /** The place of an element, or of a part around its middle. */
  const place = (element: Element, part: number) => {
    const { left, top, width, height } = element.getBoundingClientRect();
    return {
      left: left - box.left + (width * (1 - part)) / 2,
      top: top - box.top + (height * (1 - part)) / 2,
      width: width * part,
      height: height * part,
    };
  };
  const [a, b] = [place(from, 0.2), place(to, 1)];
  const outlines = Array.from({ length: COUNT }, (_, i) => {
    const k = (i / (COUNT - 1)) ** 1.6;
    const outline = document.createElement("i");
    outline.dataset.outline = "";
    for (const side of ["left", "top", "width", "height"] as const)
      outline.style[side] = `${lerp(a[side], b[side], k)}px`;
    parent.append(outline);
    outline.animate([{ opacity: 1 }, { opacity: 1 }], {
      delay: i * APART,
      duration: STAY,
    });
    return outline;
  });
  const clear = () => outlines.forEach((outline) => outline.remove());
  // Not when the animations end: a slow computer can be very late to say so.
  setTimeout(clear, COUNT * APART + STAY);
  return clear;
}
