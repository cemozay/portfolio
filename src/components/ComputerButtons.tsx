"use client";

import { useTranslations } from "next-intl";
import type { WindowId } from "@/data/site";
import { useScene } from "./SceneCanvas";
import styles from "./ComputerButtons.module.css";

const ids: WindowId[] = ["me", "frames", "wappi", "resume"];

/** Opens the windows on the computer's screen without needing to touch it. */
export default function ComputerButtons() {
  const t = useTranslations();
  const { current, open } = useScene();

  return (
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
  );
}
