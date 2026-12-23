// What the computer's screen shows, drawn on a canvas: a small old web page
// whose links lead down the real one.
import type { AppId } from "@/data/site";
import { makeCanvas } from "./core";

export const SCREEN_W = 640;
export const SCREEN_H = 480;
/** Drawn at twice its size, so that it stays sharp when the camera is close. */
const SHARP = 2;

const NAME = ["Yunus Cem", "Özay"];
/** Seconds of starting up, and letters typed in a second. */
const START_UP = 1.5;
const TYPING = 20;

/** The pixel font is only sharp at multiples of 11 px. */
const font = (size: 22 | 33 | 44 | 66) => `${size}px "Departure Mono"`;
const INK = "#14151a";
const PAPER = "#fbfaf6";
const AMBER = "#ff9507";
const ORANGE = "#ff6207";
const STRIPES = ["#ff2a04", ORANGE, AMBER];
/** The page's dark brown, while the computer starts. */
const DARK = "#1f0f0a";
const CREAM = "#fdf0d5";
const COPY_BLOCKS = 14;
/** The glass hides a little of the screen's edges, so this has room to spare. */
const MENU_BAR = 42;
const PAGE = { x: 12, y: 52, w: 616, h: 416 };
/** Each dot of the portrait is 2 by 2 here; see scripts/pixels.mjs. */
const PHOTO = 264;

/** A part of the page that the screen has a link to. */
export type Place = AppId | "about";

export interface ScreenText {
  titles: Record<AppId, string>;
  about: string;
  me: string[];
  /** Shown while an app is copied to the phone. */
  copying(app: AppId): string[];
}

const links = (["frames", "wappi", "about"] as const).map((place, i) => ({
  place,
  x: 32 + i * 194,
  y: 392,
  w: 182,
  h: 54,
}));

const clamp = (n: number, low: number, high: number) =>
  Math.min(high, Math.max(low, n));

export type OS = ReturnType<typeof createOS>;

export function createOS(options: {
  portrait: CanvasImageSource;
  text: ScreenText;
  /** The desktop's two colours, from --desk and --desk-dot in globals.css. */
  desk: { fill: string; dot: string };
  reduced: boolean;
  onGo(place: Place): void;
  /** Called for each letter the computer types. */
  onType?(letter: string): void;
}) {
  const { portrait, text, desk, reduced, onGo, onType } = options;
  const canvas = makeCanvas(SCREEN_W * SHARP, SCREEN_H * SHARP);
  const x = canvas.getContext("2d")!;
  x.scale(SHARP, SHARP);

  /** What the computer types after starting up. */
  const lines = [
    ...NAME.map((words, i) => ({ words, y: 142 + i * 50, size: 44 as const })),
    ...text.me.map((words, i) => ({
      words,
      y: 274 + i * 40,
      size: 33 as const,
    })),
  ];
  const all = lines.map(({ words }) => words).join("");
  const nameEnds = NAME.join("").length;

  let dirty = true;
  /** Where the visitor's pointer is, if it is on the screen. */
  let cursor: { x: number; y: number } | null = null;
  /** Seconds since the computer was switched on, until it has started. */
  let starting: number | null = null;
  /** How many blocks the copy window's bar has, or null if it isn't open. */
  let copying: number | null = null;
  let copied: AppId = "frames";
  /** How many letters have been typed; nothing is typed twice. */
  let typed = Infinity;

  const rect = (fill: string, a: number, b: number, w: number, h: number) => {
    x.fillStyle = fill;
    x.fillRect(a, b, w, h);
  };
  const write = (
    words: string,
    a: number,
    b: number,
    {
      fill = INK,
      align = "left" as CanvasTextAlign,
      size = 22 as Parameters<typeof font>[0],
    } = {},
  ) => {
    x.font = font(size);
    x.textAlign = align;
    x.textBaseline = "alphabetic";
    x.fillStyle = fill;
    x.fillText(words, a, b);
  };
  const framed = (a: number, b: number, w: number, h: number, line = 2) => {
    rect(INK, a, b, w, h);
    rect(PAPER, a + line, b + line, w - 2 * line, h - 2 * line);
  };
  const stripes = (a: number, b: number, w: number, h: number, gap: number) =>
    STRIPES.forEach((fill, i) => rect(fill, a, b + i * (h + gap), w, h));

  const linkAt = (a: number, b: number) =>
    links.find(
      (l) => a > l.x && a < l.x + l.w && b > l.y - 6 && b < l.y + l.h + 6,
    );

  /** As much as has been typed, with a block after the last letter. */
  function drawTyped(a: number) {
    let left = Math.floor(typed);
    for (const { words, y, size } of lines) {
      const part = words.slice(0, left);
      write(part, a, y, { size });
      left -= words.length;
      if (left >= 0) continue;
      const after = x.measureText(part).width;
      const high = (size * 3) / 4;
      rect(ORANGE, a + 4 + after, y - high + 1, size * 0.45, high + 1);
      return;
    }
  }

  function drawPage() {
    const { x: a, y: b, w, h } = PAGE;
    rect(INK, a + 5, b + 5, w, h);
    framed(a, b, w, h);
    for (let i = 0; i < 6; i++) {
      rect(INK, a + 8, b + 7 + i * 4, 196, 2);
      rect(INK, a + w - 204, b + 7 + i * 4, 196, 2);
    }
    write("cemozay.com", a + w / 2, b + 25, { align: "center" });
    rect(INK, a, b + 34, w, 2);

    x.imageSmoothingEnabled = false;
    x.drawImage(portrait, a + 20, b + 56, PHOTO, PHOTO);
    x.strokeStyle = INK;
    x.lineWidth = 2;
    x.strokeRect(a + 19, b + 55, PHOTO + 2, PHOTO + 2);
    drawTyped(a + 306);
    if (typed >= nameEnds) stripes(a + 306, b + 158, 280, 5, 2);

    const aimed = cursor && linkAt(cursor.x, cursor.y);
    for (const link of links) {
      const { place, x: left, y: top, w: wide, h: high } = link;
      const fill = link === aimed ? INK : PAPER;
      rect(INK, left, top, wide, high);
      if (link === aimed) rect(AMBER, left + 2, top + 2, wide - 4, high - 4);
      const name = place === "about" ? text.about : text.titles[place];
      write(name, left + 16, top + 34, { fill });
      write("↓", left + wide - 16, top + 34, { fill, align: "right" });
    }
  }

  function drawCopy() {
    if (copying === null) return;
    const [w, h] = [530, 196];
    const a = (SCREEN_W - w) / 2;
    const b = 152;
    rect(INK, a + 6, b + 6, w, h);
    framed(a, b, w, h, 3);
    // Big enough to read on a phone.
    text
      .copying(copied)
      .forEach((line, i) => write(line, a + 30, b + 52 + i * 40, { size: 33 }));
    framed(a + 30, b + 124, w - 60, 44, 3);
    const step = (w - 72) / COPY_BLOCKS;
    for (let i = 0; i < copying; i++)
      rect(ORANGE, a + 37 + i * step, b + 131, step - 4, 30);
  }

  function drawMenuBar() {
    rect(PAPER, 0, 0, SCREEN_W, MENU_BAR);
    rect(INK, 0, MENU_BAR, SCREEN_W, 2);
    stripes(20, 13, 26, 6, 2);
    write("YCÖ", 56, 32);
    const now = new Date();
    const two = (n: number) => String(n).padStart(2, "0");
    const clock = `${two(now.getHours())}:${two(now.getMinutes())}`;
    write(clock, SCREEN_W - 20, 32, { align: "right" });
  }

  function drawPointer() {
    if (!cursor) return;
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
    for (const [a, b] of outline) x.lineTo(cursor.x + a, cursor.y + b);
    x.closePath();
    x.fillStyle = INK;
    x.fill();
    x.lineWidth = 2;
    x.strokeStyle = "#fff";
    x.stroke();
  }

  /** The desktop's pattern. */
  const backdrop = makeCanvas(SCREEN_W, SCREEN_H);
  const p = backdrop.getContext("2d")!;
  p.fillStyle = desk.fill;
  p.fillRect(0, 0, SCREEN_W, SCREEN_H);
  p.fillStyle = desk.dot;
  for (let b = 0; b < SCREEN_H; b += 4)
    for (let a = (b / 4) % 2 ? 2 : 0; a < SCREEN_W; a += 4)
      p.fillRect(a, b, 2, 2);

  /** The stripes and letters over a bar that fills in steps. */
  function drawStart(seconds: number) {
    rect(DARK, 0, 0, SCREEN_W, SCREEN_H);
    stripes(208, 186, 76, 14, 5);
    write("YCÖ", 302, 238, { fill: CREAM, size: 66 });
    const [left, width] = [SCREEN_W / 2 - 100, 200];
    rect(CREAM, left - 4, 296, width + 8, 22);
    rect(DARK, left - 2, 298, width + 4, 18);
    const blocks = Math.floor(clamp(seconds / (START_UP - 0.2), 0, 1) * 10);
    for (let i = 0; i < blocks; i++)
      rect(AMBER, left + i * 20 + 1, 301, 18, 12);
  }

  function type(seconds: number) {
    if (typed >= all.length) return;
    const before = Math.floor(typed);
    typed += Math.min(seconds * TYPING, 1);
    dirty = true;
    if (Math.floor(typed) > before) onType?.(all[before]);
  }

  return {
    canvas,
    /** Redraws if anything changed, and says whether it did. */
    draw(seconds: number) {
      if (starting !== null) {
        starting += seconds;
        if (starting < START_UP) {
          drawStart(starting);
          return true;
        }
        starting = null;
        dirty = true;
      }
      type(seconds);
      if (!dirty) return false;
      dirty = false;

      x.imageSmoothingEnabled = false;
      x.drawImage(backdrop, 0, 0);
      drawPage();
      drawCopy();
      drawMenuBar();
      drawPointer();
      return true;
    },
    /** The visitor's pointer is here. */
    move(a: number, b: number) {
      cursor = { x: a, y: b };
      dirty = true;
    },
    leave() {
      if (!cursor) return;
      cursor = null;
      dirty = true;
    },
    press(a: number, b: number) {
      const link = starting === null && linkAt(a, b);
      if (link) onGo(link.place);
    },
    /** Shows how much of an app is copied, from 0 to 1, or null for nothing. */
    copy(app: AppId, amount: number | null) {
      const blocks =
        amount === null ? null : Math.floor(amount * COPY_BLOCKS + 0.001);
      if (blocks === copying && app === copied) return;
      copying = blocks;
      copied = app;
      // The visitor is past the start-up.
      starting = null;
      typed = Infinity;
      dirty = true;
    },
    /** Starts the computer. Without motion, its page is simply there. */
    first() {
      if (reduced) return;
      starting = 0;
      typed = 0;
    },
  };
}
