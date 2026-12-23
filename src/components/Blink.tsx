"use client";

import { useEffect } from "react";
import { reducedMotion } from "@/lib/steps";

const BLINK = 45;

/**
 * Makes whatever has `data-blink` swap its colours twice when it is pressed,
 * before it acts, like a command in an old menu. The colours are in globals.css.
 */
export default function Blink() {
  useEffect(() => {
    let blinking: HTMLElement | null = null;
    let done = false;
    const blink = (e: MouseEvent) => {
      const pressed =
        e.target instanceof Element &&
        e.target.closest<HTMLElement>("[data-blink]");
      // Opening a link in a new tab is left to the browser.
      const special = e.ctrlKey || e.metaKey || e.shiftKey || e.altKey;
      if (!pressed || special || done || reducedMotion()) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (blinking) return;
      blinking = pressed;
      pressed.dataset.lit = "";
      setTimeout(() => delete pressed.dataset.lit, BLINK);
      setTimeout(() => (pressed.dataset.lit = ""), BLINK * 2);
      setTimeout(() => {
        delete pressed.dataset.lit;
        blinking = null;
        done = true;
        pressed.click();
        done = false;
      }, BLINK * 3);
    };
    // Before anything else on the page hears of it.
    addEventListener("click", blink, { capture: true });
    return () => removeEventListener("click", blink, { capture: true });
  }, []);

  return null;
}
