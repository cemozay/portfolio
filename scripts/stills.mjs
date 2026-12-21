// Photographs the 3D objects for the still pictures in public/images/stills and
// the sharing picture. Run after `npm run build`, whenever an object, a text on
// the computer's screen, or an app's screen changes.
import { spawn } from "node:child_process";
import { stat } from "node:fs/promises";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const PORT = 3300;
const SITE = `http://localhost:${PORT}`;

// `unit` is the size in pixels of one unit of the scene, `at` the object's
// center, both as in src/components/Still.module.css. `size` is in units.
const shots = [
  ...["en", "tr", "fr"].flatMap((locale) => [
    {
      name: `computer-wide-${locale}`,
      path: `/${locale}`,
      view: [1000, 860],
      unit: (w) => w * 0.1299,
      at: [0.7, 0.5],
      size: [6, 6],
    },
    {
      name: `computer-narrow-${locale}`,
      path: `/${locale}`,
      view: [410, 844],
      unit: (w) => w * 0.2128,
      at: [0.5, 0.65],
      size: [6, 6],
    },
  ]),
  ...["frames", "wappi"].map((id) => ({
    name: `phone-${id}`,
    path: `/en/work/${id}`,
    view: [1440, 860],
    unit: (_, h) => h * 0.15426,
    at: [0.72, 0.5463],
    size: [3.2, 5.6],
  })),
];

const server = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)],
  { stdio: "ignore" },
);
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});

async function open(path, [width, height], css) {
  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: 2,
    reducedMotion: "reduce",
  });
  await page.goto(SITE + path);
  await page.waitForSelector("canvas[data-ready=true]");
  await page.addStyleTag({ content: css });
  await page.waitForTimeout(500);
  return page;
}

async function photograph({ name, path, view, unit, at, size }) {
  const page = await open(
    path,
    view,
    `html, body { background: none !important; overflow: hidden }
     body * { visibility: hidden } canvas { visibility: visible !important }`,
  );
  const picture = await page.screenshot({ omitBackground: true });
  await page.close();

  // Cut `size` units around the center, adding empty room past the edges.
  const one = unit(...view) * 2;
  const [w, h] = size.map((n) => Math.round(n * one));
  const left = Math.round(view[0] * 2 * at[0] - w / 2);
  const top = Math.round(view[1] * 2 * at[1] - h / 2);
  const room = 1200;
  const padded = await sharp(picture)
    .extend({
      top: room,
      bottom: room,
      left: room,
      right: room,
      background: "#0000",
    })
    .toBuffer();
  const file = `public/images/stills/${name}.webp`;
  await sharp(padded)
    .extract({ left: left + room, top: top + room, width: w, height: h })
    .resize({ height: 1200, withoutEnlargement: true })
    .webp({ quality: 80, alphaQuality: 90 })
    .toFile(file);
  const { size: bytes } = await stat(file);
  console.log(name, `${Math.round(bytes / 1024)} KB`);
}

try {
  for (let i = 0; i < 100; i++) {
    if (await fetch(SITE).catch(() => null)) break;
    await new Promise((r) => setTimeout(r, 100));
  }
  await Promise.all([
    ...shots.map(photograph),
    open(
      "/en",
      [1200, 630],
      "header, [role=group] { display: none !important }",
    ).then(async (page) => {
      await sharp(await page.screenshot())
        .resize(1200)
        .png({ palette: true, quality: 90 })
        .toFile("public/images/share.png");
    }),
  ]);
} finally {
  await browser.close();
  server.kill();
}
