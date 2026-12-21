import { draw2d, makeCanvas } from "./core";

// A drawing in place of Wappi's screen, NOT the real app. Replace it with a
// screenshot in public/images, then take "screen" out of standIns in site.ts.
export function wappiStandIn() {
  const canvas = makeCanvas(640, 1180);
  const x = draw2d(canvas);
  const rect = (fill: string, a: number, b: number, w: number, h: number) => {
    x.fillStyle = fill;
    x.fillRect(a, b, w, h);
  };
  const round = (
    fill: string,
    a: number,
    b: number,
    w: number,
    h: number,
    r: number,
  ) => {
    x.fillStyle = fill;
    x.beginPath();
    x.roundRect(a, b, w, h, r);
    x.fill();
  };

  rect("#eef4f3", 0, 0, 640, 1180);
  rect("#0e6e6a", 0, 0, 640, 116);
  round("#ffffff", 32, 44, 210, 28, 14);

  round("#12211f", 28, 144, 584, 300, 22);
  rect("#fff", 150, 206, 340, 150);
  let bar = 172;
  for (const width of [
    6, 3, 9, 3, 5, 12, 3, 6, 9, 3, 3, 8, 5, 3, 12, 4, 6, 3, 9, 3,
  ]) {
    rect("#111", bar, 222, width, 118);
    bar += width + 9;
  }
  rect("#ff4d3d", 96, 278, 448, 6);

  [0.6, 1, 0, 0, 0].forEach((done, i) => {
    const y = 472 + i * 138;
    round("#fff", 28, y, 584, 120, 20);
    round("#12211f", 56, y + 34, 170 - i * 12, 18, 9);
    round("#9aaba7", 506, y + 34, 78, 18, 9);
    round("#d6e4e1", 56, y + 80, 528, 14, 7);
    if (done) round("#0e8f86", 56, y + 80, 528 * done, 14, 7);
  });
  return canvas;
}
