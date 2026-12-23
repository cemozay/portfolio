import { animate } from "motion";
import { reducedMotion, steps } from "./steps";

/**
 * Opens what the page shows now like a window on an old computer: a frame that
 * lets clicks through uncovers it. The frame is <Opening>'s, in the layout.
 */
export function openUp() {
  const frame = document.querySelector<HTMLElement>("[data-opening]");
  if (!frame || reducedMotion()) return;
  frame.hidden = false;
  animate(
    frame,
    {
      top: ["38%", "0%"],
      bottom: ["38%", "0%"],
      left: ["38%", "0%"],
      right: ["38%", "0%"],
    },
    {
      duration: 0.25,
      ease: steps(5),
      onComplete: () => (frame.hidden = true),
    },
  );
}
