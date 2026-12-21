"use client";

import { animate, stagger } from "motion";
import { useTranslations } from "next-intl";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { appIds, type AppId } from "@/data/site";
import { reducedMotion, steps } from "@/lib/steps";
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
      // On leaving the page, React lets go of the section a moment before it
      // removes this listener, and a scroll can come in between.
      if (!section.current) return;
      const { top, length } = range();
      setApp(appAt((scrollY - top) / length));
    };
    update();
    addEventListener("scroll", update, { passive: true });
    return () => removeEventListener("scroll", update);
  }, [pinned]);

  // The window zooms open, then its lines appear one by one.
  const opened = useRef(app);
  useLayoutEffect(() => {
    if (opened.current === app) return;
    opened.current = app;
    const element = document.getElementById(`w-${app}`);
    if (!pinned || !element || reducedMotion()) return;
    const lines = [...element.lastElementChild!.children];
    const movements = [
      animate(
        element,
        { scale: [0.3, 1], x: ["46%", "0%"] },
        { duration: 0.36, ease: steps(6) },
      ),
      animate(
        lines,
        { opacity: [0, 1], y: [14, 0] },
        {
          delay: stagger(0.07, { startDelay: 0.32 }),
          duration: 0.24,
          ease: steps(3),
        },
      ),
    ];
    return () => movements.forEach((movement) => movement.complete());
  }, [app, pinned]);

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
