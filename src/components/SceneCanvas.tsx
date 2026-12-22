"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { AppId } from "@/data/site";
import { go } from "@/lib/go";
import { reducedMotion } from "@/lib/steps";
import styles from "./SceneCanvas.module.css";
import { useScreenText } from "./useScreenText";

type Stage = Awaited<ReturnType<typeof import("@/scene/stage").createStage>>;

/** `off` means this visitor gets no 3D, so the page has to do without. */
type Status = "waiting" | "ready" | "off";

interface Scene {
  status: Status;
  /** The screen on a project page's phone, and how to change it. */
  screen: number;
  show(screen: number): void;
}

const SceneContext = createContext<Scene>({
  status: "waiting",
  screen: 0,
  show() {},
});

export const useScene = () => useContext(SceneContext);

/** Runs once the browser has nothing more urgent to do. */
function whenIdle(act: () => void, signal: AbortSignal) {
  const run = () => signal.aborted || act();
  if ("requestIdleCallback" in window)
    requestIdleCallback(run, { timeout: 1500 });
  else setTimeout(run, 200);
}

/**
 * The 3D scene behind a page. Give `app` on a project's page; without it, the
 * scene is the main page's.
 */
export default function SceneCanvas({
  app,
  children,
}: {
  app?: AppId;
  children: React.ReactNode;
}) {
  const text = useScreenText();
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<Stage>(null);
  const [status, setStatus] = useState<Status>("waiting");
  const [screen, setScreen] = useState(0);

  useEffect(() => {
    const visit = new AbortController();
    const { signal } = visit;

    async function load() {
      const { createStage } = await import("@/scene/stage");
      if (signal.aborted || !canvas.current) return null;
      return createStage({
        canvas: canvas.current,
        text,
        reduced: reducedMotion(),
        page: app ? { kind: "project", app } : { kind: "home" },
        signal,
        onGo: go,
        onLost: () => setStatus("off"),
      });
    }

    whenIdle(
      () =>
        load()
          .catch(() => null)
          .then((made) => {
            if (signal.aborted) return;
            stage.current = made;
            setStatus(made ? "ready" : "off");
          }),
      signal,
    );
    return () => {
      visit.abort();
      stage.current = null;
    };
  }, [app, text]);

  const show = useCallback((next: number) => {
    setScreen(next);
    stage.current?.show(next);
  }, []);
  const scene = useMemo(
    () => ({ status, screen, show }),
    [status, screen, show],
  );

  return (
    <SceneContext value={scene}>
      <div className={styles.scene} data-scene={status}>
        <canvas
          ref={canvas}
          className={styles.canvas}
          data-ready={status === "ready" || undefined}
          aria-hidden="true"
        />
        {children}
      </div>
    </SceneContext>
  );
}
