"use client";

import { animate, stagger } from "motion";
import { useEffect, useRef } from "react";
import { onArrival } from "@/lib/arrival";
import { steps } from "@/lib/steps";

/**
 * A list whose rows are printed from left to right, once, when it comes into
 * view. If it is already in view, the rows are simply there.
 */
export default function PrintedRows({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const rows = [...list.current!.children] as HTMLElement[];
    const clip = (value: string) =>
      rows.forEach((row) => (row.style.clipPath = value));
    return onArrival(list.current!, {
      hide: () => clip("inset(0 100% 0 0)"),
      play: () =>
        animate(
          rows,
          { clipPath: ["inset(0 100% 0 0)", "inset(0 0% 0 0)"] },
          { delay: stagger(0.12), duration: 0.5, ease: steps(14) },
        ),
      reset: () => clip(""),
    });
  }, []);

  return (
    <ul ref={list} className={className} data-jobs>
      {children}
    </ul>
  );
}
