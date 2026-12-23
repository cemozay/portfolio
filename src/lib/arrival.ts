import { inView } from "motion";
import { reducedMotion } from "./steps";

/**
 * Plays something once, when the visitor first scrolls to an element. What is
 * already on the screen is left alone, and so is everything with reduced
 * motion. `hide` gets it ready out of sight, `reset` takes back whatever the
 * others changed. Returns the clean-up for an effect.
 */
export function onArrival(
  element: Element,
  { hide, play, reset }: { hide(): void; play(): Playing; reset(): void },
) {
  const below = element.getBoundingClientRect().top > innerHeight;
  if (!below || reducedMotion()) return;
  hide();
  let playing: Playing | null = null;
  const stopLooking = inView(element, () => void (playing ??= play()), {
    amount: 0.25,
  });
  return () => {
    stopLooking();
    playing?.stop();
    reset();
  };
}

interface Playing {
  stop(): void;
}
