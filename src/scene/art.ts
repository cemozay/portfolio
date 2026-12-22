import { dither, draw2d, makeCanvas, type Picture } from "./core";

/** Pictures for the windows, each in black and white and in color. */
export interface Art {
  photo: [Picture, Picture];
  frames: [Picture, Picture];
  wappi: [Picture, Picture];
  logo: CanvasImageSource;
  /** The site's own logo, for starting up. */
  badge: CanvasImageSource;
}

const W = 480;
const H = 200;

export function makeArt(
  portrait: CanvasImageSource,
  logo: CanvasImageSource,
  badge: CanvasImageSource,
): Art {
  // Twice the size it is shown at, except in dots, which must match the screen's.
  const face = (size: number) => {
    const canvas = makeCanvas(size, size);
    draw2d(canvas).drawImage(portrait, 124, 72, 552, 552, 0, 0, size, size);
    return canvas;
  };
  const wappi = drawWappi();
  return {
    photo: [dither(face(264), 1.25, 0.06), face(528)],
    // The orange logo turns to mud in black and white, so it goes white first.
    frames: [dither(drawFrames(logo, true), 1.3), drawFrames(logo, false)],
    wappi: [dither(wappi, 1.2), wappi],
    logo,
    badge,
  };
}

/** The Frames logo over two rows of invented film posters. */
function drawFrames(logo: CanvasImageSource, whiteLogo: boolean) {
  const canvas = makeCanvas(W, H);
  const x = draw2d(canvas);
  const posters = [
    ["#ff5f14", "#ffd9a0"],
    ["#e8c15a", "#7a2f1c"],
    ["#3a5fc4", "#bcd2ff"],
    ["#c7345f", "#ffd0dc"],
    ["#2f9d86", "#d5fff2"],
    ["#efe6d8", "#33425e"],
    ["#7a4fc0", "#ffcf6b"],
  ];
  x.fillStyle = "#17120f";
  x.fillRect(0, 0, W, H);
  for (let row = 0; row < 2; row++)
    for (let i = 0; i < 9; i++) {
      const left = i * 58 - (row ? 34 : 8);
      const top = row ? 134 : -30;
      const [back, shape] = posters[(i * 3 + row * 2) % 7];
      const fade = x.createLinearGradient(0, top, 0, top + 96);
      fade.addColorStop(0, back);
      fade.addColorStop(1, "#17120f");
      x.fillStyle = fade;
      x.fillRect(left, top, 52, 96);
      x.fillStyle = shape;
      x.beginPath();
      switch ((i + row) % 4) {
        case 0:
          x.arc(left + 26, top + 52, 15, 0, 7);
          break;
        case 1:
          x.moveTo(left + 6, top + 78);
          x.lineTo(left + 26, top + 36);
          x.lineTo(left + 46, top + 78);
          break;
        case 2:
          x.rect(left + 20, top + 36, 12, 46);
          break;
        default:
          x.arc(left + 26, top + 80, 22, Math.PI, 0);
      }
      x.fill();
    }
  x.fillStyle = "#ffffff";
  x.font = '66px "Departure Mono"';
  x.textBaseline = "middle";
  x.fillText("Frames", 210, 100);
  if (whiteLogo) x.filter = "brightness(0) invert(1)";
  x.drawImage(logo, 62, 24, 152, 152);
  x.filter = "none";
  return canvas;
}

/** Boxes on a conveyor belt, and a phone reading a barcode. */
function drawWappi() {
  const canvas = makeCanvas(W, H);
  const x = draw2d(canvas);
  const wall = x.createLinearGradient(0, 0, 0, 150);
  wall.addColorStop(0, "#d9efe9");
  wall.addColorStop(1, "#8fc9bd");
  x.fillStyle = wall;
  x.fillRect(0, 0, W, H);
  x.fillStyle = "#0c4f4c";
  x.fillRect(0, 152, W, 48);
  x.fillStyle = "#093b39";
  for (let i = 0; i < 20; i++) x.fillRect(i * 28, 158, 16, 6);

  const side = (color: string, points: number[][]) => {
    x.fillStyle = color;
    x.beginPath();
    points.forEach(([a, b]) => x.lineTo(a, b));
    x.fill();
  };
  const box = (a: number, b: number, s: number) => {
    const o = s * 0.3;
    const u = s * 0.24;
    x.fillStyle = "#d9964a";
    x.fillRect(a, b, s, s);
    side("#9a5f24", [
      [a + s, b],
      [a + s + o, b - u],
      [a + s + o, b + s - u],
      [a + s, b + s],
    ]);
    side("#f3c88c", [
      [a, b],
      [a + o, b - u],
      [a + s + o, b - u],
      [a + s, b],
    ]);
    x.fillStyle = "#fff";
    x.fillRect(a + s * 0.12, b + s * 0.42, s * 0.52, s * 0.4);
    x.fillStyle = "#111";
    for (let i = 0; i < 9; i++)
      x.fillRect(
        a + s * 0.17 + i * s * 0.05,
        b + s * 0.48,
        i % 3 ? 2 : 4,
        s * 0.28,
      );
  };
  box(26, 72, 80);
  box(148, 52, 100);
  box(300, 92, 60);

  const rect = (color: string, a: number, b: number, w: number, h: number) => {
    x.fillStyle = color;
    x.fillRect(a, b, w, h);
  };
  rect("#14151a", 392, 40, 74, 132);
  rect("#fff", 398, 50, 62, 104);
  rect("#0e7f78", 398, 50, 62, 22);
  for (let i = 0; i < 10; i++)
    rect("#14151a", 407 + i * 5, 84, i % 3 ? 2 : 3, 34);
  rect("#e8352b", 402, 100, 54, 3);
  rect("#0e7f78", 408, 130, 42, 14);
  return canvas;
}
