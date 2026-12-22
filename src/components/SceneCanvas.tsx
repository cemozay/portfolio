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
import type { AppId, WindowId } from "@/data/site";
import { reducedMotion } from "@/lib/steps";
import styles from "./SceneCanvas.module.css";
import { useScreenText } from "./useScreenText";

type Stage = Awaited<ReturnType<typeof import("@/scene/stage").createStage>>;

/** `off` means this visitor gets no 3D, so the page has to do without. */
type Status = "waiting" | "ready" | "off";

interface Scene {
  status: Status;
  /** Whether the visitor has opened a window with the buttons. */
  chosen: boolean;
  /** The window last opened on the computer. */
  current: WindowId;
  open(id: WindowId): void;
  /** The screen on a project page's phone, and how to change it. */
  screen: number;
  show(screen: number): void;
}

const SceneContext = createContext<Scene>({
  status: "waiting",
  chosen: false,
  current: "me",
  open() {},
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
  const [current, setCurrent] = useState<WindowId>("me");
  const [chosen, setChosen] = useState(false);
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
        onOpen: setCurrent,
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

  const open = useCallback((id: WindowId) => {
    setCurrent(id);
    setChosen(true);
    stage.current?.open(id);
  }, []);
  const show = useCallback((next: number) => {
    setScreen(next);
    stage.current?.show(next);
  }, []);
  const scene = useMemo(
    () => ({ status, chosen, current, open, screen, show }),
    [status, chosen, current, open, screen, show],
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
