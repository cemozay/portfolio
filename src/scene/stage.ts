// The desk with the computer and the phone, on the page's one canvas. It reads
// where the page's parts are, but never changes them.
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { animate } from "motion";
import { projects, type AppId, type WindowId } from "@/data/site";
import {
  appAt,
  copied,
  diskIn,
  lift,
  lightAlong,
  screenAt,
  travel,
} from "@/lib/work";
import { makeArt } from "./art";
import { makeCable } from "./cable";
import { makeComputer } from "./computer";
import { lerp, loadImage } from "./core";
import { makeDesk, makeMouse } from "./desk";
import { makeDisks } from "./disks";
import { makeKeyboard } from "./keyboard";
import { createOS, SCREEN_H, SCREEN_W, type ScreenText } from "./os";
import { makePhone, makeStand, phonePicture } from "./phone";
import { drawScreens } from "./standin";
import { aim, between, lean, viewOf, type Frame, type View } from "./views";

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

/** How many units of the scene each still picture is high. */
const COMPUTER_UNITS = 7;
const PHONE_UNITS = 4.4;
const PHONE_X = 13;
/** Everything of the computer is turned a little towards the text. */
const TURNED = -0.24;

/** Slower than this many seconds a frame, movement stops looking smooth. */
const SLOW_FRAME = 0.04;
/** Longer than this, the browser is holding back a page that isn't in view. */
const HELD_BACK = 0.7;
const LEAST_SHARP = 0.6;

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
  const screensOf = async (app: AppId) => {
    if (!home && page.app !== app) return [];
    const { shots } = projects[app];
    if (!shots.length) return drawScreens(app);
    return (await Promise.all(shots.map(loadImage))).map(phonePicture);
  };
  const [portrait, logo, badge, frames, wappi] = await Promise.all([
    home ? loadImage("/images/portrait.jpg") : null,
    home ? loadImage("/images/frames-logo.png") : null,
    home ? loadImage("/images/logo.webp") : null,
    screensOf("frames"),
    screensOf("wappi"),
    document.fonts.load('22px "Departure Mono"', "aÖ"),
  ]);
  if (signal.aborted) return null;

  // Ends when the visitor leaves or the 3D is lost, whichever comes first.
  const live = new AbortController();
  signal.addEventListener("abort", () => live.abort(), { once: true });
  const gone = () => live.signal.aborted;

  const renderer = new THREE.WebGLRenderer({ canvas, context });
  let sharpness = Math.min(devicePixelRatio, 2);
  renderer.setPixelRatio(sharpness);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  // Shadows are only drawn again when something has moved.
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  const camera = new THREE.PerspectiveCamera(26, 1, 0.5, 60);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = pmrem.fromScene(new RoomEnvironment(), 0.04);
  pmrem.dispose();
  scene.environment = room.texture;
  scene.environmentIntensity = 0.38;
  const sun = new THREE.DirectionalLight("#ffe4bd", 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 5;
  sun.shadow.normalBias = 0.03;
  sun.shadow.bias = -0.0002;
  const reach = { left: -6.5, right: 6.5, top: 6.5, bottom: -6.5, far: 26 };
  Object.assign(sun.shadow.camera, reach);
  const rim = new THREE.DirectionalLight("#ff7a3a", 1.8);
  scene.add(sun, sun.target, rim, rim.target);
  /** The light, and with it the shadows, are where the camera looks. */
  function lightAt(x: number) {
    if (sun.target.position.x === x) return;
    sun.target.position.set(x, 0, 1);
    sun.position.set(x - 5.5, 6.5, 9.5);
    rim.target.position.set(x, 1, 0);
    rim.position.set(x + 6, 4, -6);
    renderer.shadowMap.needsUpdate = true;
  }
  lightAt(home ? 0 : PHONE_X);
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
      for (const value of Object.values(material))
        if (value instanceof THREE.Texture) value.dispose();
      material.dispose();
    });
    sun.dispose();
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

  const desk = makeDesk();
  scene.add(desk);
  await pause();
  if (gone()) return null;

  /** The app whose disk the visitor has asked for. */
  let wanted: AppId | null = null;
  /** The app to open once its disk is in. */
  let waiting: AppId | null = null;
  const typing = { key: null as string | null, left: 0 };
  function hold(letter: string | null, seconds = 0) {
    // The key says O: the dots of Ö are typed with the same finger.
    const key = letter && letter.normalize("NFD")[0].toUpperCase();
    typing.left = seconds;
    if (typing.key === key) return;
    typing.key = key;
    keyboard?.press(key);
  }
  const isApp = (id: WindowId): id is AppId =>
    id === "frames" || id === "wappi";
  const os =
    portrait && logo && badge
      ? createOS({
          art: makeArt(portrait, logo, badge),
          text,
          desk: { fill: css("--desk"), dot: css("--desk-dot") },
          reduced,
          onOpen(id) {
            wanted = isApp(id) ? id : null;
            onOpen(id);
          },
          onType: (letter) => hold(letter, 0.05),
        })
      : null;
  await pause();
  if (gone()) return null;
  const computer = os && makeComputer(os.canvas, badge!);
  await pause();
  if (gone()) return null;
  const keyboard = computer && makeKeyboard();
  await pause();
  if (gone()) return null;
  if (computer && keyboard) {
    keyboard.group.position.set(0, 0, 2.38);
    const set = new THREE.Group();
    set.add(computer.group, keyboard.group);
    set.rotation.y = TURNED;
    scene.add(set, makeMouse());
  }
  const disks = computer && makeDisks(computer.group, text.titles);
  if (disks) scene.add(disks.group);
  await pause();
  if (gone()) return null;
  const screens = { frames, wappi };
  const phone = makePhone(screens, text.titles);
  phone.group.rotation.order = "YXZ";
  const stand = makeStand();
  stand.position.set(PHONE_X, 0, 1.2);
  stand.rotation.y = -0.3;
  const cable = makeCable();
  scene.add(phone.group, stand, cable.group);
  await pause();
  if (gone()) return null;
  os?.first();
  // Shaders are the slowest part; where the browser can, it prepares them aside.
  await renderer.compileAsync(scene, camera);
  if (gone()) return null;
  // The first time anything is drawn it goes to the graphics card, which is slow.
  // So draw one thing at a time, very small and still out of sight.
  renderer.setSize(64, 64, false);
  await pause();
  if (gone()) return null;
  aim(
    camera,
    viewOf(home ? "computer" : "phone", { x: 32, y: 32, unit: 8 }),
    64,
    64,
  );
  const things = scene.children.filter(
    (thing) => thing instanceof THREE.Mesh || thing instanceof THREE.Group,
  );
  for (const thing of things) thing.visible = false;
  for (const thing of things) {
    thing.visible = true;
    renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);
    await pause();
    if (gone()) return null;
  }

  // The page decides where things are: each view is framed by the place of its
  // still picture (see Still.tsx), so the two can't disagree.
  let width = 1;
  let height = 1;
  const nowhere: Frame = { x: 0, y: 0, unit: 100 };
  let views = {
    computer: viewOf("computer", nowhere),
    drive: viewOf("drive", nowhere),
    phone: viewOf("phone", nowhere),
  };
  /** The pinned Work section: where it starts and ends, or null if not pinned. */
  let work: { start: number; end: number } | null = null;

  const stillOf = (name: string) =>
    document.querySelector<HTMLElement>(`[data-still^="${name}"]`);

  /** The frame a still picture gives, being `units` of the scene high. */
  function frameOf(name: string, units: number): Frame {
    const still = stillOf(name);
    const backdrop = still?.closest("[data-backdrop]");
    if (!still || !backdrop) return nowhere;
    const at = still.getBoundingClientRect();
    const top = at.top - backdrop.getBoundingClientRect().top;
    return {
      x: at.left + at.width / 2,
      y: top + at.height / 2,
      unit: at.height / units,
    };
  }

  function measure() {
    const before = [width, height].join();
    width = canvas.clientWidth || 1;
    height = canvas.clientHeight || 1;
    // Even to the same size, this empties the canvas and waits for the graphics.
    if ([width, height].join() !== before)
      renderer.setSize(width, height, false);
    const atPhone = frameOf("phone", PHONE_UNITS);
    views = {
      computer: viewOf("computer", frameOf("computer", COMPUTER_UNITS)),
      drive: viewOf("drive", { ...atPhone, unit: atPhone.unit * 1.15 }),
      phone: viewOf("phone", atPhone),
    };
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

  // Whatever the visitor types, the computer's keyboard types too.
  listen("keydown", (e) => {
    if (!reduced && e.key.length === 1 && scrollY < height) hold(e.key, 0.12);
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
    at = -1;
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
  /** Where the camera is: 0 at the computer, 1 at the drive, 2 at the phone. */
  let place: number | null = null;
  let held: number | null = null;
  /** The phone's screen: the one asked for on a project's page, and where the
   * phone is, between two numbers while one swipes to the next. */
  let asked = 0;
  let at = 0;
  /** How far through Work the light on the cable is; it runs, never jumps. */
  let sent: number | null = null;
  let phonePose = "";

  /** What the camera sees now, or null if the desk is out of sight. */
  function viewAt(scroll: number, seconds: number): View | null {
    const moved = (view: View, by: number) => ({ ...view, y: view.y + by });
    if (!home)
      return scroll < height * 1.1 ? moved(views.phone, -scroll) : null;
    if (!work) {
      place = 0;
      return scroll < height * 1.1 ? moved(views.computer, -scroll) : null;
    }
    const past = Math.max(0, scroll - work.end);
    if (past > height * 1.1) return null;
    if (reduced) {
      // No travelling: each view scrolls with its own part of the page.
      place = scroll < work.start / 2 ? 0 : 2;
      return place
        ? moved(views.phone, Math.max(0, work.start - scroll) - past)
        : moved(views.computer, -scroll);
    }
    const approach = clamp(scroll / Math.max(1, work.start), 0, 1);
    const progress = (scroll - work.start) / Math.max(1, work.end - work.start);
    const goal = approach * approach * (3 - 2 * approach) + travel(progress);
    place = lerp(place ?? goal, goal, 1 - Math.exp(-seconds * 8));
    if (Math.abs(place - goal) < 0.0005) place = goal;
    const view =
      place < 1
        ? between(views.computer, views.drive, place)
        : between(views.drive, views.phone, place - 1);
    return moved(view, -past);
  }

  function moveDisks(scroll: number, seconds: number) {
    if (!disks || !os) return;
    const amounts = { frames: 0, wappi: 0 };
    if (work && !reduced) {
      const approach = clamp(scroll / Math.max(1, work.start), 0, 1);
      const progress =
        (scroll - work.start) / Math.max(1, work.end - work.start);
      if (approach > 0.05 && wanted === "wappi") wanted = waiting = null;
      if (progress > 0.05) wanted = waiting = null;
      amounts.frames = diskIn(approach, progress);
    }
    if (wanted) amounts[wanted] = 1;
    if (disks.move(amounts, seconds, reduced))
      renderer.shadowMap.needsUpdate = true;
    if (disks.inside) canvas.dataset.disk = disks.inside;
    else delete canvas.dataset.disk;
    if (waiting && disks.inside === waiting) {
      os.open(waiting);
      waiting = null;
    }
  }

  /** The computer copies Frames, and a light takes each app to the phone. */
  function send(scroll: number, seconds: number) {
    if (!os || !disks || reduced) return;
    const progress = work
      ? (scroll - work.start) / Math.max(1, work.end - work.start)
      : 0;
    sent = lerp(sent ?? progress, progress, 1 - Math.exp(-seconds * 10));
    const copying = disks.inside === "frames" && progress > 0.03;
    os.copy(copying ? copied(sent) : null);
    const at = lightAlong(sent);
    cable.light(at);
    if (at === null) delete canvas.dataset.light;
    else canvas.dataset.light = "true";
  }

  function movePhone(scroll: number, seconds: number) {
    let screen = asked;
    let up = 1;
    if (work) {
      const progress =
        (scroll - work.start) / Math.max(1, work.end - work.start);
      setApp(appAt(progress));
      screen = screenAt(shown, progress, screens[shown].length);
      if (!reduced) up = lift(progress);
    }
    held = reduced ? up : lerp(held ?? up, up, 1 - Math.exp(-seconds * 7));
    // It swipes to another screen, but another app's is simply there.
    if (at < 0 || reduced || Math.abs(screen - at) < 0.003) at = screen;
    else at = lerp(at, screen, 1 - Math.exp(-seconds * 13));
    phone.draw(shown, at);
    canvas.dataset.screen = String(screen);
    phone.uniforms.on.value = clamp(held * 1.6 - 0.3, 0, 1);
    phone.uniforms.sheen.value = pointer.smoothX * 0.35 + Math.sin(turn) * 0.6;
    const float = reduced ? 0 : Math.sin(time * 1.1) * 0.03 * held;
    const { position, rotation } = phone.group;
    position.set(
      PHONE_X,
      lerp(1.72, 2.12, held) + float,
      lerp(1.13, 1.65, held),
    );
    rotation.set(
      lerp(-0.26, 0.02 + pointer.smoothY * 0.1 - speed * 0.12, held),
      lerp(-0.3, -0.34 + pointer.smoothX * 0.2, held) + turn,
      (0.05 + speed * 0.05) * held,
    );
    // Its shadow follows, but not for movements too small to see.
    const pose = [position.y * 40, rotation.x * 25, rotation.y * 25]
      .map(Math.round)
      .join();
    if (pose !== phonePose) renderer.shadowMap.needsUpdate = true;
    phonePose = pose;
  }

  /** Seconds spent on slow frames. */
  let late = 0;
  /** Draws fewer pixels if this computer can't keep up. */
  function keepUp(seconds: number) {
    if (seconds > HELD_BACK) return;
    late = seconds > SLOW_FRAME ? late + seconds : Math.max(0, late - seconds);
    if (late < 2 || sharpness <= LEAST_SHARP) return;
    late = 0;
    sharpness = Math.max(LEAST_SHARP, sharpness * 0.75);
    renderer.setPixelRatio(sharpness);
  }

  function frame(now: number) {
    const since = (now - last) / 1000 || 0;
    const seconds = Math.min(since, 0.25);
    last = now;
    time += seconds;
    keepUp(since);
    const scroll = scrollY;
    const pace = reduced ? 0 : clamp((scroll - lastScroll) / 60, -1, 1);
    speed = lerp(speed, pace, 0.12);
    lastScroll = scroll;
    pointer.smoothX = lerp(pointer.smoothX, reduced ? 0 : pointer.x, 0.05);
    pointer.smoothY = lerp(pointer.smoothY, reduced ? 0 : pointer.y, 0.05);

    const view = viewAt(scroll, seconds);
    if (!view) {
      if (!blank) renderer.clear();
      blank = true;
      return;
    }
    blank = false;
    // In whole steps, so that shadows don't shimmer on the way.
    lightAt(clamp(Math.round(view.look.x), 0, PHONE_X));
    moveDisks(scroll, seconds);
    send(scroll, seconds);
    movePhone(scroll, seconds);

    if (os && computer && (place ?? 0) < 1.9) {
      if (typing.key && (typing.left -= seconds) <= 0) hold(null);
      if (os.draw(seconds)) computer.map.needsUpdate = true;
      computer.uniforms.time.value = reduced ? 0 : time;
      computer.uniforms.on.value = switchedOn;
    }

    const leaning = lean(view, pointer.smoothX, pointer.smoothY);
    aim(camera, leaning, width, height);
    renderer.render(scene, camera);
  }
  // Ready once there is something to see and to click on.
  await new Promise<void>((drawn) =>
    renderer.setAnimationLoop((now) => {
      frame(now);
      drawn();
    }),
  );

  return {
    open(id: WindowId) {
      wanted = isApp(id) ? id : null;
      waiting = null;
      os?.settle();
      // An app's window opens once its disk is in.
      if (isApp(id) && !reduced && scrollY < height) waiting = id;
      else os?.open(id);
    },
    /** Swipes a project page's phone to another of the app's screens. */
    show(screen: number) {
      asked = screen;
    },
  };
}
