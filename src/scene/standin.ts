import type { AppId } from "@/data/site";
import { draw2d, makeCanvas } from "./core";
import { SHOT } from "./phone";

// Drawings in place of the apps' screens, NOT the real apps. They show until an
// app has `shots` in site.ts. Drawn on 360 by 530, the shape of the phone's
// screen, and in the order of the lines in locales/*.json (projects.*.screens).

type Draw = ReturnType<typeof tools>;

function tools(x: CanvasRenderingContext2D) {
  const path = (color: string, draw: () => void) => {
    x.fillStyle = color;
    x.beginPath();
    draw();
    x.fill();
  };
  const box = (
    color: string,
    a: number,
    b: number,
    w: number,
    h: number,
    r = 0,
  ) => path(color, () => x.roundRect(a, b, w, h, r));
  const dot = (color: string, a: number, b: number, r: number) =>
    path(color, () => x.arc(a, b, r, 0, 7));
  const shape = (color: string, ...points: number[][]) =>
    path(color, () => points.forEach(([a, b]) => x.lineTo(a, b)));
  return { box, dot, shape };
}

const posters = [
  ["#e0300c", "#ffb347"],
  ["#1d6d66", "#9fe0cf"],
  ["#3b3f8f", "#f5c6d6"],
  ["#7a2c4d", "#ffd9a0"],
  ["#c77a1a", "#3a1c10"],
  ["#24506e", "#fdf0d5"],
];

/** An invented film poster: a sun or moon over hills. */
function poster(
  { box, dot, shape }: Draw,
  a: number,
  b: number,
  w: number,
  h: number,
  i: number,
) {
  const [back, front] = posters[i % posters.length];
  box(back, a, b, w, h, 7);
  dot(front, a + w * (i % 2 ? 0.7 : 0.3), b + h * 0.34, w * 0.2);
  shape(
    front + "80",
    [a, b + h * 0.86],
    [a + w * 0.45, b + h * 0.54],
    [a + w, b + h * 0.9],
    [a + w, b + h - 7],
    [a, b + h - 7],
  );
}

const DARK = "#10151b";
const CARD = "#1c232c";
const BRIGHT = "#e8edf2";
const DIM = "#5b6674";

function frames(draw: Draw, tab: number) {
  const { box } = draw;
  box(DARK, 0, 0, 360, 530);
  return () => {
    box("#181d24", 0, 474, 360, 56);
    for (let i = 0; i < 4; i++)
      box(i === tab ? "#ff6a1f" : DIM, 38 + i * 82, 491, 24, 21, 5);
  };
}

const framesHome = (draw: Draw) => {
  const finish = frames(draw, 0);
  draw.box(BRIGHT, 20, 24, 96, 14, 7);
  for (let i = 0; i < 3; i++) poster(draw, 20 + i * 146, 56, 134, 200, i);
  draw.box(BRIGHT, 20, 280, 140, 11, 5);
  for (let i = 0; i < 3; i++) {
    poster(draw, 20 + i * 112, 306, 100, 142, i + 3);
    draw.dot(DARK, 104 + i * 112, 434, 17);
    draw.dot(posters[i][1], 104 + i * 112, 434, 13);
  }
  finish();
};

const framesRate = (draw: Draw) => {
  const { box, dot, shape } = draw;
  const finish = frames(draw, 1);
  box("#1d6d66", 0, 0, 360, 170);
  poster(draw, 20, 92, 122, 180, 1);
  box(BRIGHT, 160, 194, 150, 16, 8);
  box(DIM, 160, 220, 100, 10, 5);
  for (let i = 0; i < 5; i++) {
    const points = Array.from({ length: 10 }, (_, k) => {
      const r = k % 2 ? 6 : 14;
      const turn = (k * Math.PI) / 5 - Math.PI / 2;
      return [174 + i * 36 + Math.cos(turn) * r, 258 + Math.sin(turn) * r];
    });
    shape(i < 4 ? "#ff9507" : "#3a4450", ...points);
  }
  for (let i = 0; i < 2; i++) {
    const y = 298 + i * 84;
    box(CARD, 20, y, 320, 70, 11);
    dot(posters[i * 3][1], 52, y + 35, 17);
    box(BRIGHT, 82, y + 19, 214 - i * 50, 10, 5);
    box(DIM, 82, y + 41, 150 + i * 60, 10, 5);
  }
  finish();
};

const framesDiary = (draw: Draw) => {
  const { box } = draw;
  const finish = frames(draw, 2);
  box(BRIGHT, 20, 24, 96, 14, 7);
  for (let i = 0; i < 4; i++) {
    const y = 58 + i * 102;
    box("#ff9507", 20, y + 28, 32, 32, 6);
    poster(draw, 68, y, 62, 88, i + 2);
    box(BRIGHT, 148, y + 20, 160 - i * 20, 12, 6);
    box(DIM, 148, y + 46, 96, 10, 5);
  }
  finish();
};

const framesLists = (draw: Draw) => {
  const { box } = draw;
  const finish = frames(draw, 3);
  box(BRIGHT, 20, 24, 96, 14, 7);
  for (let i = 0; i < 3; i++) {
    const y = 56 + i * 136;
    box(CARD, 20, y, 320, 124, 12);
    for (let k = 0; k < 4; k++)
      poster(draw, 34 + k * 74, y + 12, 62, 78, i * 2 + k);
    box(BRIGHT, 34, y + 102, 130 + i * 30, 10, 5);
  }
  finish();
};

const PALE = "#eef4f3";
const GREEN = "#0e6e6a";
const INK = "#12211f";

const wappiShipment = ({ box }: Draw) => {
  box(PALE, 0, 0, 360, 530);
  box(GREEN, 0, 0, 360, 62);
  box("#ffffff", 20, 24, 120, 14, 7);
  box(INK, 18, 80, 324, 168, 14);
  box("#ffffff", 84, 114, 192, 92);
  let bar = 96;
  for (const w of [
    3, 2, 5, 2, 3, 7, 2, 3, 5, 2, 2, 5, 3, 2, 7, 2, 3, 2, 5, 2,
  ]) {
    box("#111111", bar, 124, w, 72);
    bar += w + 5.2;
  }
  box("#ff4d3d", 54, 158, 252, 4);
  [1, 0.6, 0].forEach((done, i) => {
    const y = 264 + i * 86;
    box("#ffffff", 18, y, 324, 74, 12);
    box(INK, 34, y + 20, 120 - i * 14, 11, 5);
    box("#9aaba7", 284, y + 20, 42, 11, 5);
    box("#d6e4e1", 34, y + 48, 292, 9, 4);
    if (done) box("#0e8f86", 34, y + 48, 292 * done, 9, 4);
  });
};

const wappiCheckIn = ({ box }: Draw) => {
  box(PALE, 0, 0, 360, 530);
  box(GREEN, 0, 0, 360, 62);
  box("#ffffff", 20, 24, 90, 14, 7);
  box("#ffffff", 40, 88, 280, 280, 18);
  // Not a working code: the corners are real, the rest is made up.
  const size = 11;
  const cell = (color: string, a: number, b: number, n = 1) =>
    box(color, 64 + a * size, 112 + b * size, n * size, n * size);
  for (let i = 0; i < 21 * 21; i++) {
    const [a, b] = [i % 21, Math.floor(i / 21)];
    const corner = (a < 8 || a > 12) && b < 8;
    if (!corner && !(a < 8 && b > 12) && (a * 7 + b * 13 + a * b) % 5 < 2)
      cell(INK, a, b);
  }
  for (const [a, b] of [
    [0, 0],
    [14, 0],
    [0, 14],
  ]) {
    cell(INK, a, b, 7);
    cell("#ffffff", a + 1, b + 1, 5);
    cell(INK, a + 2, b + 2, 3);
  }
  box("#9aaba7", 100, 392, 160, 11, 5);
  box("#0e8f86", 40, 434, 280, 58, 14);
  box("#ffffff", 128, 457, 104, 13, 6);
};

export const drawnScreens: Record<AppId, ((draw: Draw) => void)[]> = {
  frames: [framesHome, framesRate, framesDiary, framesLists],
  wappi: [wappiShipment, wappiCheckIn],
};

export const drawScreens = (app: AppId) =>
  drawnScreens[app].map((draw) => {
    const canvas = makeCanvas(SHOT.width, SHOT.height);
    const x = draw2d(canvas);
    x.scale(SHOT.width / 360, SHOT.width / 360);
    draw(tools(x));
    return canvas;
  });
