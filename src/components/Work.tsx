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
import { drawOutlines, OUTLINES } from "@/lib/outlines";
import { reducedMotion, steps } from "@/lib/steps";
import { appNow, scrollToWork } from "@/lib/go";
import { onSteps } from "@/lib/stepping";
import { appAt, progressFor, screenAt, stepFrom } from "@/lib/work";
import ProjectWindow from "./ProjectWindow";
import { useScene } from "./SceneCanvas";
import Still from "./Still";
import Typed, { typeOut } from "./Typed";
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
 * and the computer copies one app after the other to the phone. Without JavaScript, 3D or room,
 * it is a plain list.
 */
export default function Work() {
  const t = useTranslations("nav");
  const projects = useTranslations("projects");
  const section = useRef<HTMLElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [app, setApp] = useState<AppId>("frames");
  /** Which of that app's screens the phone shows. */
  const [screen, setScreen] = useState(0);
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
      const progress = (scrollY - top) / length;
      const next = appNow(progress);
      const { length: count } = projects.raw(`${next}.screens`);
      setApp(next);
      setScreen(screenAt(next, progress, count));
    };
    update();
    addEventListener("scroll", update, { passive: true });
    const stop = onSteps(section.current!, (way, dry) => {
      const { top, length } = range();
      const progress = (scrollY - top) / length;
      const { length: count } = projects.raw(`${appAt(progress)}.screens`);
      const next = stepFrom(progress, way, count);
      if (next !== null && !dry) scrollToWork(next);
      return next !== null;
    });
    return () => {
      removeEventListener("scroll", update);
      stop();
    };
  }, [pinned, projects]);

  // Outlines grow from the phone to the window, then its lines appear one by
  // one. The first time, the app's name is typed.
  const opened = useRef(app);
  const typed = useRef<AppId[]>([app]);
  useLayoutEffect(() => {
    if (opened.current === app) return;
    opened.current = app;
    const element = document.getElementById(`w-${app}`);
    if (!pinned || !element || reducedMotion()) return;
    const phone = element.parentElement!.querySelector("[data-still]")!;
    const clear = drawOutlines(inner.current!, phone, element);
    const hidden = element.animate([{ opacity: 0 }, { opacity: 0 }], {
      duration: OUTLINES * 1000,
    });
    const [name, ...lines] = element.lastElementChild!.children;
    const first = !typed.current.includes(app);
    if (first) typed.current.push(app);
    const typing = first
      ? typeOut(name.querySelector("[data-typed]")!, OUTLINES)
      : null;
    const rising = animate(
      lines,
      { opacity: [0, 1], y: [14, 0] },
      {
        delay: stagger(0.06, { startDelay: OUTLINES }),
        duration: 0.2,
        ease: steps(3),
      },
    );
    return () => {
      clear();
      hidden.cancel();
      typing?.stop();
      rising.complete();
    };
  }, [app, pinned]);

  /** The hidden window can still be reached with the keyboard; bring it up. */
  function reveal(id: AppId) {
    if (!pinned || id === app) return;
    scrollToWork(progressFor(id));
  }

  return (
    <section
      id="work"
      ref={section}
      className={styles.work}
      data-pinned={pinned || undefined}
      tabIndex={-1}
    >
      <div ref={inner} className={styles.inner} data-backdrop>
        <h2>
          <Typed>{t("work")}</Typed>
        </h2>
        {appIds.map((id) => (
          <div
            key={id}
            className={styles.project}
            data-shown={!pinned || id === app || undefined}
            onFocus={() => reveal(id)}
          >
            <ProjectWindow
              id={id}
              screen={pinned ? screen : undefined}
              onPick={(picked) => {
                const { length } = projects.raw(`${id}.screens`);
                scrollToWork(progressFor(id, picked, length));
              }}
              className={styles.window}
            />
            <Still name={`phone-${id}`} placed={false} />
          </div>
        ))}
      </div>
    </section>
  );
}
