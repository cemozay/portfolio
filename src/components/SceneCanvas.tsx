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
import styles from "./SceneCanvas.module.css";
import { useScreenText } from "./useScreenText";

/** `off` means this visitor gets no 3D, so the page has to do without. */
type Status = "waiting" | "ready" | "off";

interface Scene {
  status: Status;
  /** The window last opened on the computer. */
  current: WindowId;
  open(id: WindowId): void;
}

const SceneContext = createContext<Scene>({
  status: "waiting",
  current: "me",
  open() {},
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
  const stage = useRef<{ open(id: WindowId): void } | null>(null);
  const [status, setStatus] = useState<Status>("waiting");
  const [current, setCurrent] = useState<WindowId>("me");

  useEffect(() => {
    const visit = new AbortController();
    const { signal } = visit;

    async function load() {
      const { createStage } = await import("@/scene/stage");
      if (signal.aborted || !canvas.current) return null;
      return createStage({
        canvas: canvas.current,
        text,
        reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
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
    stage.current?.open(id);
  }, []);
  const scene = useMemo(
    () => ({ status, current, open }),
    [status, current, open],
  );

  return (
    <SceneContext value={scene}>
      <canvas
        ref={canvas}
        className={styles.canvas}
        data-ready={status === "ready" || undefined}
        aria-hidden="true"
      />
      {children}
    </SceneContext>
  );
}
