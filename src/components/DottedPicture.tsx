"use client";

import { animate } from "motion";
import { useEffect, useRef } from "react";
import { onArrival } from "@/lib/arrival";
import { steps } from "@/lib/steps";
import styles from "./DottedPicture.module.css";

/** The order in which each block of 4 by 4 dots fills in. */
const ORDER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const DOTS = 64;

/** A picture that fills in as dots, once, when the visitor scrolls to it. */
export default function DottedPicture({
  children,
}: {
  children: React.ReactNode;
}) {
  const cover = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = cover.current!;
    // Kept out of the graphics card, which is busy starting the 3D.
    const x = canvas.getContext("2d", { willReadFrequently: true })!;
    const uncover = (part: number) => {
      for (let i = 0; i < DOTS * DOTS; i++) {
        const [a, b] = [i % DOTS, Math.floor(i / DOTS)];
        if (ORDER[(b % 4) * 4 + (a % 4)] < part * 16) x.clearRect(a, b, 1, 1);
      }
    };
    const reset = () => (canvas.hidden = true);
    return onArrival(canvas.parentElement!, {
      hide() {
        x.fillStyle = getComputedStyle(canvas).color;
        x.fillRect(0, 0, DOTS, DOTS);
        canvas.hidden = false;
      },
      play: () =>
        animate(0, 1, {
          duration: 0.45,
          ease: steps(8),
          onUpdate: uncover,
          onComplete: reset,
        }),
      reset,
    });
  }, []);

  return (
    <div className={styles.picture}>
      {children}
      <canvas
        ref={cover}
        width={DOTS}
        height={DOTS}
        aria-hidden="true"
        data-dots
        hidden
      />
    </div>
  );
}
