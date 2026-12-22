"use client";

import { animate } from "motion";
import { useEffect, useRef } from "react";
import { onArrival } from "@/lib/arrival";
import { steps } from "@/lib/steps";
import styles from "./Typed.module.css";

/** Types out a <Typed>, given its outer element. */
export function typeOut(element: HTMLElement, delay = 0) {
  const [words, cursor] = element.children as unknown as HTMLElement[];
  const letters = words.textContent!.length;
  const timing = {
    delay,
    duration: Math.min(0.45, letters * 0.06),
    ease: steps(letters),
  };
  // The letters are all equally wide, so each step uncovers one of them.
  const typing = animate(
    words,
    { clipPath: ["inset(-1em 100% -1em 0)", "inset(-1em 0% -1em 0)"] },
    timing,
  );
  cursor.hidden = false;
  const moving = animate(cursor, { left: ["0%", "100%"] }, timing);
  const reset = () => {
    words.style.clipPath = "";
    cursor.hidden = true;
  };
  moving.then(reset);
  return {
    stop() {
      typing.stop();
      moving.stop();
      reset();
    },
  };
}

/** Words that are typed once, when the visitor first scrolls to them. */
export default function Typed({ children }: { children: string }) {
  const element = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const words = element.current!.children[0] as HTMLElement;
    return onArrival(element.current!, {
      hide: () => (words.style.clipPath = "inset(-1em 100% -1em 0)"),
      play: () => typeOut(element.current!),
      reset: () => (words.style.clipPath = ""),
    });
  }, []);

  return (
    <span ref={element} className={styles.typed} data-typed>
      <span>{children}</span>
      <i aria-hidden="true" hidden />
    </span>
  );
}
