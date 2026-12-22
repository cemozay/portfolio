// Puts the computer and the phone on the page's one canvas. It reads where the
// page's parts are, but never changes them.
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { animate } from "motion";
import type { AppId, WindowId } from "@/data/site";
import { appAt, shotScroll } from "@/lib/work";
import { makeArt } from "./art";
import { makeComputer } from "./computer";
import { lerp, loadImage } from "./core";
import { createOS, SCREEN_H, SCREEN_W, type ScreenText } from "./os";
import { makePhone, phonePicture } from "./phone";
import { wappiStandIn } from "./standin";

export interface StageOptions {
  canvas: HTMLCanvasElement;
  text: ScreenText;
  reduced: boolean;
  page: { kind: "home" } | { kind: "project"; app: AppId };
  /** Aborting takes everything down again. */
  signal: AbortSignal;
  onOpen(id: WindowId): void;
  onLost(): void;
}

const DISTANCE = 13;
const VIEW = 28;
/** Below this width the objects sit above and below the text, not beside it. */
const NARROW = 760;

/** Lets the browser answer the visitor between the slow steps of building. */
const pause = () => new Promise((resolve) => setTimeout(resolve, 0));

const clamp = (n: number, low: number, high: number) =>
  Math.min(high, Math.max(low, n));

/** Resolves to null if there is no 3D, or if the visitor has already left. */
export async function createStage(options: StageOptions) {
  const { canvas, text, reduced, page, signal, onOpen, onLost } = options;
  const context = canvas.getContext("webgl2", { antialias: true, alpha: true });
  if (!context) return null;

  const styles = getComputedStyle(document.documentElement);
  const css = (name: string) => styles.getPropertyValue(name).trim();
  const home = page.kind === "home";
  const [portrait, logo, framesShot] = await Promise.all([
    home ? loadImage("/images/portrait.jpg") : null,
    home ? loadImage("/images/frames-logo.png") : null,
    loadImage("/images/frames-home.jpg"),
    document.fonts.load('22px "Departure Mono"', "aÖ"),
  ]);
  if (signal.aborted) return null;

  // Ends when the visitor leaves or the 3D is lost, whichever comes first.
  const live = new AbortController();
  signal.addEventListener("abort", () => live.abort(), { once: true });
  const gone = () => live.signal.aborted;

  const renderer = new THREE.WebGLRenderer({ canvas, context });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const camera = new THREE.PerspectiveCamera(VIEW, 1, 0.1, 60);
  camera.position.z = DISTANCE;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = pmrem.fromScene(new RoomEnvironment(), 0.04);
  pmrem.dispose();
  scene.environment = room.texture;
  scene.environmentIntensity = 0.22;
  const key = new THREE.DirectionalLight("#ffe9cc", 1.9);
  key.position.set(-5, 6, 5);
  const rim = new THREE.DirectionalLight("#ff7a2a", 3);
  rim.position.set(5, 3, -5);
  scene.add(key, rim);
  let turning: { stop(): void } | null = null;
  let sizes: ResizeObserver | null = null;

  function dispose() {
    renderer.setAnimationLoop(null);
    turning?.stop();
    sizes?.disconnect();
    document.body.style.cursor = "";
    scene.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      object.geometry.dispose();
      const material = object.material as THREE.Material;
      if (material instanceof THREE.ShaderMaterial)
        material.uniforms.t.value.dispose();
      material.dispose();
    });
    room.dispose();
    renderer.dispose();
  }
  live.signal.addEventListener("abort", dispose, { once: true });
  canvas.addEventListener(
    "webglcontextlost",
    () => {
      live.abort();
      onLost();
    },
    { signal: live.signal },
  );
  await pause();
  if (gone()) return null;

  const os =
    portrait && logo
      ? createOS({
          art: makeArt(portrait, logo),
          text,
          desk: { fill: css("--desk"), dot: css("--desk-dot") },
          reduced,
          onOpen,
        })
      : null;
  os?.first();
  await pause();
  if (gone()) return null;
  const computer = os && makeComputer(os.canvas);
  if (computer) scene.add(computer.group);
  await pause();
  if (gone()) return null;
  const phone = makePhone(
    { frames: phonePicture(framesShot), wappi: wappiStandIn() },
    text.titles,
  );
  scene.add(phone.group);
  await pause();
  if (gone()) return null;
  // Shaders are the slowest part; where the browser can, it prepares them aside.
  await renderer.compileAsync(scene, camera);
  if (gone()) return null;

  // Where things are. The page decides: each object is drawn exactly where its
  // still picture is (see Still.tsx), so the two can't disagree.
  const worldH = 2 * DISTANCE * Math.tan((VIEW * Math.PI) / 360);
  let width = 1;
  let height = 1;
  let narrow = false;
  let phoneAt = { x: 0, y: 0 };
  let computerAt = { x: 0, y: 0 };
  /** The pinned Work section: where it starts and ends, or null if not pinned. */
  let work: { start: number; end: number } | null = null;

  const stillOf = (name: string) =>
    document.querySelector<HTMLElement>(`[data-still^="${name}"]`);

  /** Moves an object onto its picture, which is `units` of the scene high. */
  function place(
    object: THREE.Group,
    still: HTMLElement | null,
    units: number,
  ) {
    const backdrop = still?.closest("[data-backdrop]");
    if (!still || !backdrop) return { x: 0, y: 0 };
    const at = still.getBoundingClientRect();
    const top = at.top - backdrop.getBoundingClientRect().top;
    const unit = height / worldH;
    object.scale.setScalar(at.height / units / unit);
    return {
      x: (at.left + at.width / 2 - width / 2) / unit,
      y: (height / 2 - top - at.height / 2) / unit,
    };
  }

  function measure() {
    width = canvas.clientWidth || 1;
    height = canvas.clientHeight || 1;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    narrow = width < NARROW;
    if (computer) computerAt = place(computer.group, stillOf("computer"), 6);
    phoneAt = place(phone.group, stillOf("phone"), 5.6);
    const section = document.querySelector<HTMLElement>("#work[data-pinned]");
    if (section) {
      const start = section.getBoundingClientRect().top + scrollY;
      work = { start, end: start + section.offsetHeight - height };
    } else work = null;
  }
  measure();
  sizes = new ResizeObserver(measure);
  sizes.observe(document.body);
  sizes.observe(canvas);
  for (const name of ["computer", "phone"]) {
    const still = stillOf(name);
    if (still) sizes.observe(still);
  }

  // The visitor's pointer, on the page and on the computer's screen.
  const pointer = { x: 0, y: 0, smoothX: 0, smoothY: 0 };
  const ray = new THREE.Raycaster();
  const point = new THREE.Vector2();
  const onControl = (e: Event) =>
    e.target instanceof Element && !!e.target.closest("a, button");
  /** The spot on the computer's screen under the pointer, if any. */
  function screenSpot(e: MouseEvent): [number, number] | null {
    if (!computer || scrollY > height || onControl(e)) return null;
    point.set((e.clientX / width) * 2 - 1, 1 - (e.clientY / height) * 2);
    ray.setFromCamera(point, camera);
    const uv = ray.intersectObject(computer.screen)[0]?.uv;
    if (!uv) return null;
    // The same bend as in the tube's shader.
    const x = uv.x - 0.5;
    const y = uv.y - 0.5;
    const bend = 1.02 + 0.07 * (x * x + y * y);
    return [(x * bend + 0.5) * SCREEN_W, (0.5 - y * bend) * SCREEN_H];
  }

  let touch: { x: number; y: number } | null = null;
  const listen = <K extends keyof WindowEventMap>(
    type: K,
    act: (e: WindowEventMap[K]) => void,
  ) => addEventListener(type, act, { signal: live.signal });
  listen("pointermove", (e) => {
    pointer.x = (e.clientX / width) * 2 - 1;
    pointer.y = (e.clientY / height) * 2 - 1;
    if (!os || e.pointerType !== "mouse") return;
    const spot = screenSpot(e);
    document.body.style.cursor = spot ? "none" : "";
    if (spot) os.move(...spot);
    else os.leave();
  });
  listen("pointerdown", (e) => {
    const spot = screenSpot(e);
    if (!os || !spot) return;
    // A finger may be starting to scroll, so it only counts once it lets go.
    if (e.pointerType === "mouse") os.down(...spot);
    else touch = { x: e.clientX, y: e.clientY };
  });
  listen("mousedown", (e) => {
    if (screenSpot(e)) e.preventDefault();
  });
  listen("pointerup", (e) => {
    if (os && touch) {
      const moved = Math.hypot(e.clientX - touch.x, e.clientY - touch.y);
      const spot = moved < 10 ? screenSpot(e) : null;
      if (spot) os.down(...spot);
      os.leave();
    }
    touch = null;
    os?.up();
  });
  listen("pointercancel", () => {
    touch = null;
    os?.up();
  });

  // The phone turns once around for each change of app. The picture changes
  // while its back is showing.
  let app: AppId = home ? "frames" : page.app;
  let shown = app;
  let turn = 0;
  let goal = 0;
  canvas.dataset.app = shown;
  function show(next: AppId) {
    shown = next;
    canvas.dataset.app = next;
  }
  function setApp(next: AppId) {
    if (next === app) return;
    app = next;
    if (reduced) return show(next);
    const from = turn;
    goal += (next === "wappi" ? 1 : -1) * Math.PI * 2;
    const to = goal;
    turning?.stop();
    turning = animate(0, 1, {
      type: "spring",
      duration: 1.25,
      bounce: 0.22,
      onUpdate(k) {
        turn = from + (to - from) * k;
        if (k > 0.3 && shown !== app) show(app);
      },
    });
  }

  let switchedOn = reduced ? 1 : 0;
  if (!reduced && computer)
    animate(0, 1, {
      duration: 0.9,
      ease: [0.2, 0.9, 0.2, 1],
      onUpdate: (k) => (switchedOn = k),
    });

  let last = 0;
  let time = 0;
  let speed = 0;
  let lastScroll = scrollY;
  let blank = false;

  function frame(now: number) {
    const seconds = Math.min((now - last) / 1000 || 0, 0.25);
    last = now;
    time += seconds;
    const scroll = scrollY;
    const unit = worldH / height;
    const pace = reduced ? 0 : clamp((scroll - lastScroll) / 60, -1, 1);
    speed = lerp(speed, pace, 0.12);
    lastScroll = scroll;
    pointer.smoothX = lerp(pointer.smoothX, reduced ? 0 : pointer.x, 0.05);
    pointer.smoothY = lerp(pointer.smoothY, reduced ? 0 : pointer.y, 0.05);

    const seesComputer = !!computer && scroll < height * 1.1;
    const seesPhone = home
      ? !!work &&
        scroll > work.start - height * 1.1 &&
        scroll < work.end + height * 1.1
      : scroll < height * 1.1;
    if (computer) computer.group.visible = seesComputer;
    phone.group.visible = seesPhone;
    if (!seesComputer && !seesPhone) {
      if (!blank) renderer.clear();
      blank = true;
      return;
    }
    blank = false;

    if (os && computer && seesComputer) {
      if (os.draw(seconds)) computer.map.needsUpdate = true;
      computer.uniforms.time.value = reduced ? 0 : time;
      computer.uniforms.on.value = switchedOn;
      const gone = reduced ? 0 : scroll / height;
      computer.group.position.set(
        computerAt.x,
        computerAt.y + scroll * unit,
        0,
      );
      computer.group.rotation.set(
        0.14 + pointer.smoothY * 0.05 + gone * 0.25,
        (narrow ? -0.06 : -0.26) + pointer.smoothX * 0.1 + gone * 0.9,
        0,
      );
      if (!reduced) computer.press(Math.floor(time * 6) * 17);
    }

    if (seesPhone) {
      let offset = 0;
      let arrival = 0;
      let read = clamp(scroll / (height * 0.6), 0, 1);
      if (work) {
        const progress =
          (scroll - work.start) / Math.max(1, work.end - work.start);
        setApp(appAt(progress));
        read = shotScroll(shown, progress);
        if (scroll < work.start) offset = scroll - work.start;
        if (scroll > work.end) offset = scroll - work.end;
        if (!reduced) arrival = clamp((work.start - scroll) / height, 0, 1);
      } else if (!home) offset = scroll;
      phone.draw(shown, read, os?.color ?? 1);
      phone.uniforms.sheen.value =
        pointer.smoothX * 0.35 + Math.sin(turn) * 0.6;
      const float = reduced ? 0 : Math.sin(time * 1.1) * 0.045;
      phone.group.position.set(phoneAt.x, phoneAt.y + offset * unit + float, 0);
      phone.group.rotation.set(
        0.05 + pointer.smoothY * 0.1 - speed * 0.18 + arrival * 0.5,
        (narrow ? -0.2 : -0.36) + pointer.smoothX * 0.22 + turn - arrival * 2.2,
        (narrow ? 0.03 : 0.06) + speed * 0.05,
      );
    }
    renderer.render(scene, camera);
  }
  renderer.setAnimationLoop(frame);

  return { open: (id: WindowId) => os?.open(id) };
}
