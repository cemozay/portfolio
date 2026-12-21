"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { appIds, type AppId } from "@/data/site";
import { appAt, progressFor } from "@/lib/work";
import ProjectWindow from "./ProjectWindow";
import { useScene } from "./SceneCanvas";
import Still from "./Still";
import styles from "./Work.module.css";

// Pinning needs room for a window and the phone. A phone held sideways hasn't.
const TALL = "(min-height: 600px)";

const useTall = () =>
  useSyncExternalStore(
    (changed) => {
      const query = matchMedia(TALL);
      query.addEventListener("change", changed);
      return () => query.removeEventListener("change", changed);
    },
    () => matchMedia(TALL).matches,
    () => false,
  );

/**
 * The two projects. Pinned, the section stays in view while the visitor scrolls
 * and the phone turns from one app to the other. Without JavaScript, 3D or room,
 * it is a plain list.
 */
export default function Work() {
  const t = useTranslations("nav");
  const section = useRef<HTMLElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [app, setApp] = useState<AppId>("frames");
  const { status } = useScene();
  const tall = useTall();
  const pinned = tall && status !== "off";

  /** Where the pinned part starts on the page, and how far it scrolls. */
  function range() {
    const top = section.current!.getBoundingClientRect().top + scrollY;
    const length = section.current!.offsetHeight - inner.current!.offsetHeight;
    return { top, length };
  }

  useEffect(() => {
    if (!pinned) return;
    // Pinning makes the section longer, which moves whatever comes after it.
    if (location.hash)
      document.getElementById(location.hash.slice(1))?.scrollIntoView();

    const update = () => {
      const { top, length } = range();
      setApp(appAt((scrollY - top) / length));
    };
    update();
    addEventListener("scroll", update, { passive: true });
    return () => removeEventListener("scroll", update);
  }, [pinned]);

  /** The hidden window can still be reached with the keyboard; bring it up. */
  function reveal(id: AppId) {
    if (!pinned || id === app) return;
    const { top, length } = range();
    scrollTo({ top: top + length * progressFor(id), behavior: "instant" });
  }

  return (
    <section
      id="work"
      ref={section}
      className={styles.work}
      data-pinned={pinned || undefined}
    >
      <div ref={inner} className={styles.inner} data-backdrop>
        <h2>{t("work")}</h2>
        {appIds.map((id) => (
          <div
            key={id}
            className={styles.project}
            data-shown={!pinned || id === app || undefined}
            onFocus={() => reveal(id)}
          >
            <ProjectWindow id={id} className={styles.window} />
            <Still name={`phone-${id}`} placed={false} />
          </div>
        ))}
      </div>
    </section>
  );
}
