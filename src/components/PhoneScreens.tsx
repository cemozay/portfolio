"use client";

import { useTranslations } from "next-intl";
import type { AppId } from "@/data/site";
import styles from "./PhoneScreens.module.css";
import { useScene } from "./SceneCanvas";

/**
 * One line for each screen of an app: all of them as a list, or only the line
 * of the screen on the phone now, if `at` says which. Screen readers always get
 * the whole list.
 */
export function PhoneScreens({ id, at }: { id: AppId; at?: number }) {
  const lines: string[] = useTranslations("projects").raw(`${id}.screens`);
  const one = at !== undefined;

  return (
    <div className={one ? styles.one : styles.all}>
      <ol>
        {lines.map((line, i) => (
          <li key={line} data-at={i === at || undefined}>
            {line}
          </li>
        ))}
      </ol>
      {one && (
        <div className={styles.marks} aria-hidden="true">
          {lines.map((line, i) => (
            <i key={line} data-at={i === at || undefined} />
          ))}
        </div>
      )}
    </div>
  );
}

/** The same list, where pressing a line brings up its screen on the phone. */
export function PhoneButtons({ id }: { id: AppId }) {
  const lines: string[] = useTranslations("projects").raw(`${id}.screens`);
  const { status, screen, show } = useScene();
  if (status !== "ready") return <PhoneScreens id={id} />;

  return (
    <div className={styles.all}>
      <ol>
        {lines.map((line, i) => (
          <li key={line} data-at={i === screen || undefined}>
            <button
              type="button"
              aria-pressed={i === screen}
              onClick={() => show(i)}
            >
              {line}
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
