"use client";

import { useTranslations } from "next-intl";
import type { WindowId } from "@/data/site";
import { useScene } from "./SceneCanvas";
import { useScreenText } from "./useScreenText";
import styles from "./ComputerButtons.module.css";

const ids: WindowId[] = ["me", "frames", "wappi", "resume"];

/** Opens the windows on the computer's screen without needing to touch it. */
export default function ComputerButtons() {
  const t = useTranslations();
  const { status, chosen, current, open } = useScene();
  const screen = useScreenText();

  const words = {
    me: [screen.me.join(" ")],
    frames: [screen.frames.join(" "), screen.soon ?? screen.stores],
    wappi: [screen.wappi.join(" "), screen.stores],
    resume: screen.resume.map((r) => `${r.name}, ${r.role}, ${r.dates}`),
  };

  return (
    <>
      <div className={styles.buttons} role="group" aria-label={t("hero.pick")}>
        {ids.map((id) => (
          <button
            key={id}
            type="button"
            data-open={id}
            aria-pressed={id === current}
            onClick={() => open(id)}
          >
            {t(`windows.${id}`)}
          </button>
        ))}
      </div>
      {/* Without the 3D, the computer can't show its windows, so this does. */}
      <div role="status">
        {status === "off" && chosen && (
          <div className={styles.panel}>
            {words[current].map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
