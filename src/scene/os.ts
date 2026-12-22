// The small desktop on the computer's screen, drawn on a canvas.
import type { WindowId } from "@/data/site";
import type { Art } from "./art";
import { makeCanvas, type Tone } from "./core";

export type { Art };

export const SCREEN_W = 640;
export const SCREEN_H = 480;
/** Drawn at twice its size, so that it stays sharp when the camera is close. */
const SHARP = 2;

const NAME = ["Yunus Cem", "Özay"];
/** Seconds of starting up, and letters typed in a second. */
const START_UP = 1.5;
const TYPING = 16;

const FONT = '22px "Departure Mono"';
const INK = "#14151a";
/** Letters for the copy window, big enough to read on a phone. */
const BIG = '33px "Departure Mono"';
const COPY_BLOCKS = 14;
const MENU_BAR = 34;
const TITLE_BAR = 32;
/** Where the color label starts in the menu bar. */
const LABEL_X = 90;

export interface ScreenText {
  titles: Record<WindowId, string>;
  color: string;
  me: string[];
  frames: string[];
  wappi: string[];
  /** Shown instead of the stores while Frames isn't out yet. */
  soon: string | null;
  stores: string;
  /** Shown while Frames is copied to the phone. */
  copying: string[];
  resume: { name: string; dates: string; role: string }[];
}

interface OpenWindow {
  id: WindowId;
  x: number;
  y: number;
  w: number;
  h: number;
}

const places: Record<WindowId, Omit<OpenWindow, "id">> = {
  me: { w: 500, h: 312, x: 18, y: 58 },
  frames: { w: 500, h: 344, x: 26, y: 84 },
  wappi: { w: 500, h: 344, x: 14, y: 110 },
  resume: { w: 500, h: 318, x: 30, y: 72 },
};
const ids = Object.keys(places) as WindowId[];
const icons = ids.map((id, i) => ({ id, x: 583, y: 50 + i * 106 }));

const clamp = (n: number, low: number, high: number) =>
  Math.min(high, Math.max(low, n));

export type OS = ReturnType<typeof createOS>;

export function createOS(options: {
  art: Art;
  text: ScreenText;
  /** The desktop's two colours, from --desk and --desk-dot in globals.css. */
  desk: { fill: string; dot: string };
  reduced: boolean;
  onOpen(id: WindowId): void;
  /** Called for each letter the computer types. */
  onType?(letter: string): void;
}) {
  const { art, text, desk, reduced, onOpen, onType } = options;
  const canvas = makeCanvas(SCREEN_W * SHARP, SCREEN_H * SHARP);
  const x = canvas.getContext("2d")!;
  x.scale(SHARP, SHARP);

  let color: Tone = 1;
  let dirty = true;
  let windows: OpenWindow[] = [];
  let zoom: { to: OpenWindow; icon: (typeof icons)[number]; k: number } | null =
    null;
  let drag: { window: OpenWindow; dx: number; dy: number } | null = null;
  let cursor = { x: 420, y: 400 };
  let over = false;
  // The pointer shows each window once, until the visitor takes over.
  let demoSteps = reduced ? 0 : ids.length;
  let demoTime = 0;
  /** Seconds since the computer was switched on, until it has started. */
  let starting: number | null = null;
  /** How many blocks the copy window's bar has, or null if it isn't open. */
  let copying: number | null = null;
  /** How much of the name has been typed; it can't be typed twice. */
  let typed = Infinity;

  const paper = () => (color ? "#fbfaf6" : "#f0f3f6");
  const rect = (fill: string, a: number, b: number, w: number, h: number) => {
    x.fillStyle = fill;
    x.fillRect(a, b, w, h);
  };
  const write = (
    words: string,
    a: number,
    b: number,
    fill = INK,
    align: CanvasTextAlign = "left",
    font = FONT,
  ) => {
    x.font = font;
    x.textAlign = align;
    x.textBaseline = "alphabetic";
    x.fillStyle = fill;
    x.fillText(words, a, b);
  };
  const widthOf = (words: string) => {
    x.font = FONT;
    return x.measureText(words).width;
  };
  const framed = (a: number, b: number, w: number, h: number, line = 2) => {
    rect(INK, a, b, w, h);
    rect(paper(), a + line, b + line, w - 2 * line, h - 2 * line);
  };
  const colorLabel = () => `[${color ? "x" : " "}] ${text.color}`;

  const drawIcon: Record<WindowId, () => void> = {
    me() {
      framed(-20, -22, 40, 44, 3);
      rect(INK, -14, -16, 28, 22);
      rect(color ? "#ffa629" : paper(), -11, -13, 22, 16);
      rect(INK, -6, -9, 3, 5);
      rect(INK, 3, -9, 3, 5);
      rect(INK, -5, -1, 10, 2);
      rect(INK, 2, 12, 12, 3);
    },
    frames() {
      rect(paper(), -24, -22, 48, 44);
      if (!color) x.filter = "brightness(0)";
      x.drawImage(art.logo, -32, -32, 64, 64);
      x.filter = "none";
    },
    wappi() {
      framed(-20, -16, 40, 36, 3);
      if (color) rect("#e8a75c", -17, -13, 34, 30);
      rect(INK, -20, -6, 40, 3);
      rect(INK, -4, -13, 8, 12);
      [-12, -8, -5, 0, 3, 7, 11].forEach((a, i) =>
        rect(INK, a, 3, i % 2 ? 1 : 3, 11),
      );
    },
    resume() {
      framed(-17, -22, 34, 44, 3);
      for (let i = 0; i < 5; i++)
        rect(INK, -10, -13 + i * 7, i === 4 ? 12 : 20, 3);
    },
  };

  const lines = (words: string[], a: number, b: number) =>
    words.forEach((line, i) => write(line, a, b + i * 28));

  const drawBody: Record<WindowId, (a: number, b: number) => void> = {
    me(a, b) {
      x.drawImage(art.photo[color], a + 12, b + 12, 264, 264);
      x.strokeStyle = INK;
      x.lineWidth = 2;
      x.strokeRect(a + 11, b + 11, 266, 266);
      const count = Math.floor(typed);
      const [first, last] = NAME;
      const words = [
        first.slice(0, count),
        last.slice(0, Math.max(0, count - first.length - 1)),
      ];
      lines(words, a + 294, b + 36);
      if (count < NAME.join(" ").length) {
        const line = count > first.length ? 1 : 0;
        rect(INK, a + 296 + widthOf(words[line]), b + 18 + line * 28, 11, 20);
        return;
      }
      rect(INK, a + 294, b + 82, 184, 2);
      lines(text.me, a + 294, b + 114);
    },
    frames(a, b) {
      x.drawImage(art.frames[color], a + 8, b + 8);
      lines(text.frames, a + 16, b + 238);
      const last = text.soon ?? text.stores;
      write(last, a + 16, b + 300, color ? "#c2410c" : INK);
    },
    wappi(a, b) {
      x.drawImage(art.wappi[color], a + 8, b + 8);
      lines(text.wappi, a + 16, b + 238);
      write(text.stores, a + 16, b + 300, color ? "#0b6b66" : INK);
    },
    resume(a, b) {
      text.resume.forEach(({ name, dates, role }, i) => {
        const y = b + 36 + i * 92;
        write(name, a + 16, y);
        write(dates, a + 480, y, INK, "right");
        write(role, a + 16, y + 30);
        if (i < text.resume.length - 1)
          for (let k = 0; k < 58; k++) rect(INK, a + 16 + k * 8, y + 50, 4, 2);
      });
    },
  };

  function drawWindow(w: OpenWindow, active: boolean) {
    const title = text.titles[w.id];
    rect(INK, w.x + 5, w.y + 5, w.w, w.h);
    framed(w.x, w.y, w.w, w.h);
    if (active) {
      for (let i = 0; i < 6; i++)
        rect(INK, w.x + 6, w.y + 6 + i * 4, w.w - 12, 2);
      rect(paper(), w.x + 14, w.y + 4, 30, 26);
      framed(w.x + 19, w.y + 7, 20, 20);
    }
    const room = widthOf(title) + 24;
    rect(paper(), w.x + w.w / 2 - room / 2, w.y + 4, room, 26);
    write(title, w.x + w.w / 2, w.y + 24, INK, "center");
    rect(INK, w.x, w.y + TITLE_BAR, w.w, 2);
    drawBody[w.id](w.x, w.y + TITLE_BAR);
  }

  function drawZoom() {
    if (!zoom) return;
    const { to, icon } = zoom;
    x.strokeStyle = INK;
    x.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const k = clamp(zoom.k - i * 0.1, 0, 1);
      const between = (a: number, b: number) => Math.round(a + (b - a) * k);
      x.strokeRect(
        between(icon.x - 20, to.x),
        between(icon.y, to.y),
        between(40, to.w),
        between(44, to.h),
      );
    }
  }

  function drawCopy() {
    if (copying === null) return;
    const [w, h] = [530, 196];
    const a = (SCREEN_W - w) / 2;
    const b = 152;
    rect(INK, a + 6, b + 6, w, h);
    framed(a, b, w, h, 3);
    text.copying.forEach((line, i) =>
      write(line, a + 30, b + 52 + i * 40, INK, "left", BIG),
    );
    framed(a + 30, b + 124, w - 60, 44, 3);
    const step = (w - 72) / COPY_BLOCKS;
    for (let i = 0; i < copying; i++)
      rect(color ? "#ff6207" : INK, a + 37 + i * step, b + 131, step - 4, 30);
  }

  function drawPointer() {
    const outline = [
      [0, 0],
      [0, 26],
      [6, 20],
      [11, 31],
      [16, 29],
      [11, 18],
      [20, 18],
    ];
    x.beginPath();
    outline.forEach(([a, b]) => x.lineTo(cursor.x + a, cursor.y + b));
    x.closePath();
    x.fillStyle = INK;
    x.fill();
    x.lineWidth = 2;
    x.strokeStyle = "#fff";
    x.stroke();
  }

  /** The desktop's pattern, drawn once for each tone. */
  const backdrops: Partial<Record<Tone, HTMLCanvasElement>> = {};
  function backdrop() {
    const made = backdrops[color];
    if (made) return made;
    const picture = makeCanvas(SCREEN_W, SCREEN_H);
    const p = picture.getContext("2d")!;
    p.fillStyle = color ? desk.fill : "#f0f3f6";
    p.fillRect(0, 0, SCREEN_W, SCREEN_H);
    p.fillStyle = color ? desk.dot : INK;
    for (let b = 0; b < SCREEN_H; b += 4)
      for (let a = (b / 4) % 2 ? 2 : 0; a < SCREEN_W; a += 4)
        p.fillRect(a, b, 2, 2);
    return (backdrops[color] = picture);
  }

  /** The logo over a bar that fills in steps. */
  function drawStart(seconds: number) {
    rect("#1f0f0a", 0, 0, SCREEN_W, SCREEN_H);
    x.drawImage(art.badge, SCREEN_W / 2 - 134, 120, 268, 120);
    const [left, width] = [SCREEN_W / 2 - 100, 200];
    rect("#fdf0d5", left - 4, 296, width + 8, 22);
    rect("#1f0f0a", left - 2, 298, width + 4, 18);
    const blocks = Math.floor(clamp(seconds / (START_UP - 0.2), 0, 1) * 10);
    for (let i = 0; i < blocks; i++)
      rect("#ff9507", left + i * 20 + 1, 301, 18, 12);
  }

  /** Ends the start-up, with the first window opening or already open. */
  function started(atOnce: boolean) {
    if (starting === null) return;
    starting = null;
    const to = { id: "me" as const, ...places.me };
    if (atOnce) {
      typed = Infinity;
      show(to);
    } else zoom = { to, icon: icons[0], k: 0 };
    dirty = true;
  }

  function type(seconds: number) {
    const name = NAME.join(" ");
    if (typed >= name.length || zoom || starting !== null) return;
    const before = Math.floor(typed);
    typed += Math.min(seconds * TYPING, 1);
    dirty = true;
    if (Math.floor(typed) > before) onType?.(name[before]);
  }

  function show(w: OpenWindow) {
    windows = [...windows, w].slice(-2);
  }

  function openWindow(id: WindowId, animate = true) {
    started(true);
    const existing = windows.find((w) => w.id === id);
    if (existing) {
      windows = [...windows.filter((w) => w !== existing), existing];
    } else {
      const to = { id, ...places[id] };
      const icon = icons.find((i) => i.id === id)!;
      if (animate && !reduced) zoom = { to, icon, k: 0 };
      else show(to);
    }
    dirty = true;
    onOpen(id);
  }

  function runDemo(seconds: number) {
    if (!demoSteps || copying !== null) return;
    demoTime += seconds;
    const icon = icons[(ids.length - demoSteps + 1) % ids.length];
    if (demoTime > 3.6) {
      cursor.x += (icon.x - cursor.x) * 0.09;
      cursor.y += (icon.y + 24 - cursor.y) * 0.09;
      dirty = true;
    }
    if (demoTime > 5) {
      demoTime = 0;
      demoSteps--;
      openWindow(icon.id);
    }
  }

  /** Redraws if anything changed, and says whether it did. */
  function draw(seconds: number) {
    if (starting !== null) {
      starting += seconds;
      if (starting < START_UP) {
        drawStart(starting);
        return true;
      }
      started(false);
    }
    runDemo(seconds);
    type(seconds);
    if (zoom) {
      zoom.k += seconds * 4.5;
      dirty = true;
      if (zoom.k >= 1) {
        show(zoom.to);
        zoom = null;
      }
    }
    if (!dirty) return false;
    dirty = false;

    x.imageSmoothingEnabled = false;
    x.drawImage(backdrop(), 0, 0);
    x.imageSmoothingEnabled = true;

    for (const icon of icons) {
      x.save();
      x.translate(icon.x, icon.y + 26);
      drawIcon[icon.id]();
      x.restore();
      const label = text.titles[icon.id];
      const active = windows.at(-1)?.id === icon.id;
      const w = widthOf(label) + 10;
      rect(active ? INK : paper(), icon.x - w / 2, icon.y + 54, w, 26);
      write(label, icon.x, icon.y + 74, active ? paper() : INK, "center");
    }
    windows.forEach((w, i) => drawWindow(w, i === windows.length - 1 && !zoom));
    drawZoom();
    drawCopy();

    rect(paper(), 0, 0, SCREEN_W, MENU_BAR);
    rect(INK, 0, MENU_BAR, SCREEN_W, 2);
    write("YCÖ", 16, 25);
    write(colorLabel(), LABEL_X, 25);
    const now = new Date();
    const two = (n: number) => String(n).padStart(2, "0");
    const clock = `${two(now.getHours())}:${two(now.getMinutes())}`;
    write(clock, SCREEN_W - 16, 25, INK, "right");
    if (over || (demoSteps && copying === null)) drawPointer();
    return true;
  }

  function move(a: number, b: number) {
    over = true;
    demoSteps = 0;
    cursor = { x: a, y: b };
    if (drag) {
      drag.window.x = clamp(a - drag.dx, -300, SCREEN_W - 80);
      drag.window.y = clamp(b - drag.dy, MENU_BAR + 2, SCREEN_H - 40);
    }
    dirty = true;
  }

  function down(a: number, b: number) {
    started(true);
    move(a, b);
    if (b < MENU_BAR + 4) {
      if (a > LABEL_X - 10 && a < LABEL_X + widthOf(colorLabel()) + 10)
        color = color ? 0 : 1;
      return;
    }
    const hit = windows.findLast(
      (w) => a >= w.x && a <= w.x + w.w && b >= w.y && b <= w.y + w.h,
    );
    if (hit) {
      const onTitle = b < hit.y + TITLE_BAR;
      windows = windows.filter((w) => w !== hit);
      if (onTitle && a < hit.x + 48) return;
      windows.push(hit);
      onOpen(hit.id);
      if (onTitle) drag = { window: hit, dx: a - hit.x, dy: b - hit.y };
      return;
    }
    const icon = icons.find(
      (i) => Math.abs(i.x - a) < 52 && b > i.y - 6 && b < i.y + 86,
    );
    if (icon) openWindow(icon.id);
  }

  return {
    canvas,
    draw,
    move,
    down,
    up() {
      drag = null;
    },
    leave() {
      if (!over) return;
      over = false;
      drag = null;
      dirty = true;
    },
    open(id: WindowId) {
      demoSteps = 0;
      openWindow(id);
    },
    /** Shows how much of an app is copied, from 0 to 1, or null for nothing. */
    copy(amount: number | null) {
      const blocks =
        amount === null ? null : Math.floor(amount * COPY_BLOCKS + 0.001);
      if (blocks === copying) return;
      copying = blocks;
      started(true);
      dirty = true;
    },
    /** Stops the pointer from opening windows by itself. */
    settle() {
      demoSteps = 0;
    },
    /** Starts the computer. Without motion, its first window is simply there. */
    first() {
      if (reduced) return openWindow("me", false);
      starting = 0;
      typed = 0;
      onOpen("me");
    },
    get color() {
      return color;
    },
    windows: () => windows.map((w) => ({ ...w })),
  };
}
