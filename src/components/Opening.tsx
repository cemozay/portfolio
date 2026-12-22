"use client";

import { animate } from "motion";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";
import { reducedMotion, steps } from "@/lib/steps";
import styles from "./Opening.module.css";

/** The page shown last, or null if this is the visitor's first. */
let last: string | null = null;

/**
 * Opens each new page like a window on an old computer. The new page is already
 * there and usable; a frame that lets clicks through only uncovers it.
 *
 * It belongs in the layout, not in a page or template: Next.js scrolls to the
 * top only if nothing of the new page is in view, and the frame always is.
 */
export default function Opening() {
  const path = usePathname();
  const frame = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const before = last;
    last = path;
    if (before === null || before === path) return;
    // Movements meant for the first load (see Hero.module.css) stop here.
    document.documentElement.dataset.visited = "true";
    const element = frame.current;
    if (!element || reducedMotion()) return;
    element.hidden = false;
    animate(
      element,
      {
        top: ["38%", "0%"],
        bottom: ["38%", "0%"],
        left: ["38%", "0%"],
        right: ["38%", "0%"],
      },
      {
        duration: 0.25,
        ease: steps(5),
        onComplete: () => (element.hidden = true),
      },
    );
  }, [path]);

  // Back and Forward return to where the visitor was at once, instead of
  // gliding there from the top through everything in between.
  useEffect(() => {
    const { style } = document.documentElement;
    let timer: ReturnType<typeof setTimeout>;
    const jump = () => {
      style.scrollBehavior = "auto";
      clearTimeout(timer);
      timer = setTimeout(() => style.removeProperty("scroll-behavior"), 1000);
    };
    addEventListener("popstate", jump);
    return () => removeEventListener("popstate", jump);
  }, []);

  return <div ref={frame} className={styles.opening} data-opening hidden />;
}
