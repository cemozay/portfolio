"use client";

import { animate, inView, stagger } from "motion";
import { useEffect, useRef } from "react";
import { reducedMotion, steps } from "@/lib/steps";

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
    const element = list.current!;
    const below = element.getBoundingClientRect().top > innerHeight;
    if (!below || reducedMotion()) return;
    const rows = [...element.children] as HTMLElement[];
    const show = () => rows.forEach((row) => (row.style.clipPath = ""));
    for (const row of rows) row.style.clipPath = "inset(0 100% 0 0)";
    let printing: { stop(): void } | null = null;
    const stopLooking = inView(
      element,
      () => {
        printing = animate(
          rows,
          { clipPath: ["inset(0 100% 0 0)", "inset(0 0% 0 0)"] },
          { delay: stagger(0.12), duration: 0.5, ease: steps(14) },
        );
      },
      { amount: 0.25 },
    );
    return () => {
      stopLooking();
      printing?.stop();
      show();
    };
  }, []);

  return (
    <ul ref={list} className={className} data-jobs>
      {children}
    </ul>
  );
}
