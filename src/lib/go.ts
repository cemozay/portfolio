import type { Place } from "@/scene/os";
import { progressFor } from "./work";

/** Scrolls to a point in the pinned Work section, from 0 to 1. */
export function scrollToWork(progress: number, behavior?: ScrollBehavior) {
  const work = document.getElementById("work")!;
  const top = work.getBoundingClientRect().top + scrollY;
  const inner = work.firstElementChild as HTMLElement;
  const length = work.offsetHeight - inner.offsetHeight;
  scrollTo({ top: top + length * progress, behavior });
}

/** Takes the visitor to where a link on the computer's screen leads. */
export function go(place: Place) {
  const pinned = document.querySelector("#work[data-pinned]");
  if (place === "about") document.getElementById("about")!.scrollIntoView();
  else if (!pinned) document.getElementById(`w-${place}`)!.scrollIntoView();
  // Frames begins with its disk going in.
  else scrollToWork(place === "frames" ? 0 : progressFor(place));
}
