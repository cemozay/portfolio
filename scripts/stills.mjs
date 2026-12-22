// Photographs the 3D objects for the still pictures in public/images/stills and
// the sharing picture. Run after `npm run build`, whenever an object, a text on
// the computer's screen, or an app's screen changes.
import { spawn } from "node:child_process";
import { stat } from "node:fs/promises";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const PORT = 3300;
const HEIGHT = 700;
const SITE = `http://localhost:${PORT}`;

// Each view is photographed alone, filling a window of its own shape: `size` is
// what the picture shows, in units of the scene (see Still.module.css).
const COMPUTER = { still: "computer", size: [15, 7], tall: 1000 };
const PHONE = { still: "phone", size: [5.4, 4.4], tall: 1000 };
const shots = [
  ...["en", "tr"].map((locale) => ({
    ...COMPUTER,
    path: `/${locale}`,
    names: [`computer-wide-${locale}`, `computer-narrow-${locale}`],
  })),
  ...["frames", "wappi"].map((id) => ({
    ...PHONE,
    path: `/en/work/${id}`,
    names: [`phone-${id}`],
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

async function photograph({ path, still, size: [w, h], tall, names }) {
  const page = await open(
    path,
    [Math.round((HEIGHT * w) / h), HEIGHT],
    `html, body { background: none !important; overflow: hidden }
     body * { visibility: hidden }
     canvas { background: none !important; visibility: visible !important }
     [data-still^="${still}"] {
       --unit: calc(100vh / ${h}) !important;
       left: 50% !important;
       top: 50% !important;
     }`,
  );
  const picture = await page.screenshot({ omitBackground: true });
  await page.close();
  for (const name of names) {
    // On narrow screens only the middle shows, so only that is sent.
    const wide = name.includes("narrow")
      ? tall * 0.8
      : Math.round((tall * w) / h);
    const high = name.includes("narrow") ? tall * 0.8 : tall;
    const file = `public/images/stills/${name}.webp`;
    await sharp(picture)
      .resize(wide, high, { fit: "cover" })
      .webp({ quality: 78, alphaQuality: 85 })
      .toFile(file);
    const { size: bytes } = await stat(file);
    console.log(name, `${Math.round(bytes / 1024)} KB`);
  }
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
