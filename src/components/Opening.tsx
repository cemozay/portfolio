"use client";

import { usePathname } from "next/navigation";
import { useLayoutEffect } from "react";
import { openUp } from "@/lib/opening";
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

  useLayoutEffect(() => {
    const before = last;
    last = path;
    if (before === null || before === path) return;
    // Movements meant for the first load (see Hero.module.css) stop here.
    document.documentElement.dataset.visited = "true";
    openUp();
  }, [path]);

  return <div className={styles.opening} data-opening hidden />;
}
