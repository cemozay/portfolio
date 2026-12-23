import { expect, test, type Page } from "@playwright/test";

const ready = (page: Page) =>
  expect(page.locator("[data-scene] > canvas")).toHaveAttribute(
    "data-ready",
    "true",
    {
      timeout: 15_000,
    },
  );
const slow = { timeout: 15_000 };

const scrollTo = (page: Page, progress: number) =>
  page.evaluate((p) => {
    const work = document.querySelector<HTMLElement>("#work")!;
    const top = work.getBoundingClientRect().top + scrollY;
    const length = work.offsetHeight - innerHeight;
    window.scrollTo({ top: top + length * p, behavior: "instant" });
  }, progress);

test("scrolling puts each app's disk in, one after the other", async ({
  page,
}) => {
  test.slow();
  await page.goto("/en");
  await ready(page);
  const canvas = page.locator("[data-scene] > canvas");
  await scrollTo(page, 0.07);
  await expect(canvas).toHaveAttribute("data-disk", "frames", slow);
  await scrollTo(page, 0.59);
  await expect(canvas).toHaveAttribute("data-disk", "wappi", slow);
  await scrollTo(page, 0.07);
  await expect(canvas).toHaveAttribute("data-disk", "frames", slow);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect(canvas).not.toHaveAttribute("data-disk", /./, slow);
});

test("a light runs along the cable before each app shows on the phone", async ({
  page,
}) => {
  test.slow();
  await page.goto("/en");
  await ready(page);
  const canvas = page.locator("[data-scene] > canvas");
  for (const [progress, lit] of [
    [0.07, false],
    [0.14, true],
    [0.3, false],
    [0.67, true],
    [0.85, false],
  ] as const) {
    await scrollTo(page, progress);
    if (lit) await expect(canvas).toHaveAttribute("data-light", "true", slow);
    else await expect(canvas).not.toHaveAttribute("data-light", /./, slow);
  }
});

test("the light goes out when there is no longer room to pin Work", async ({
  page,
}) => {
  test.slow();
  await page.goto("/en");
  await ready(page);
  await scrollTo(page, 0.14);
  const canvas = page.locator("[data-scene] > canvas");
  await expect(canvas).toHaveAttribute("data-light", "true", slow);
  await page.setViewportSize({ width: 1440, height: 500 });
  await expect(page.locator("#work")).not.toHaveAttribute("data-pinned", /./);
  await page.waitForTimeout(1000);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect(canvas).not.toHaveAttribute("data-light", /./, slow);
});

test("with reduced motion no light runs along the cable", async ({ page }) => {
  test.slow();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en");
  await ready(page);
  for (const progress of [0.14, 0.67]) {
    await scrollTo(page, progress);
    await page.waitForTimeout(1500);
    await expect(page.locator("[data-scene] > canvas")).not.toHaveAttribute(
      "data-light",
      /./,
    );
  }
});

test("a computer that can't keep up gets a less sharp picture", async ({
  page,
}) => {
  // The tests draw without a graphics card, so this one never keeps up.
  test.slow();
  await page.goto("/en");
  await ready(page);
  const sharpness = () =>
    page.locator("[data-scene] > canvas").evaluate((c: HTMLCanvasElement) => {
      return c.width / c.clientWidth;
    });
  await expect.poll(sharpness, { timeout: 40_000 }).toBeLessThan(0.8);
  expect(await sharpness()).toBeGreaterThan(0.5);
});

test("a page the browser holds back stays sharp", async ({ page }) => {
  test.slow();
  // A window behind others is only drawn about once a second.
  await page.addInitScript(() => {
    window.requestAnimationFrame = (act) =>
      window.setTimeout(() => act(performance.now()), 1000);
  });
  await page.goto("/en");
  await ready(page);
  await page.waitForTimeout(12_000);
  const sharpness = await page
    .locator("[data-scene] > canvas")
    .evaluate((c: HTMLCanvasElement) => c.width / c.clientWidth);
  expect(sharpness).toBe(1);
});

/** Everything the scene says about itself from now on, in order. */
const record = (page: Page) =>
  page.locator("[data-scene] > canvas").evaluate((canvas: HTMLElement) => {
    const seen: string[] = [];
    (window as unknown as { seen: string[] }).seen = seen;
    new MutationObserver(() => {
      const { disk, light, app } = canvas.dataset;
      const now = `disk:${disk} light:${light ?? "no"} app:${app}`;
      if (seen.at(-1) !== now) seen.push(now);
    }).observe(canvas, { attributes: true });
  });

test("pressing Wappi on the computer plays Wappi's own story", async ({
  page,
}) => {
  test.slow();
  await page.goto("/en");
  await ready(page);
  await record(page);
  // Where its link is, in a window of 1440 x 860. It can be pressed once the
  // computer has started.
  await expect(async () => {
    await page.mouse.click(1043, 394);
    await expect
      .poll(() => page.evaluate(() => scrollY), { timeout: 6000 })
      .toBeGreaterThan(0);
  }).toPass({ timeout: 30_000 });
  const canvas = page.locator("[data-scene] > canvas");
  await expect(canvas).toHaveAttribute("data-app", "wappi", slow);
  await expect(canvas).not.toHaveAttribute("data-light", /./, slow);
  await expect(page.locator("#w-wappi")).toHaveCSS("opacity", "1");
  await expect(canvas).toHaveAttribute("data-screen", "0");
  const seen = await page.evaluate(
    () => (window as unknown as { seen: string[] }).seen,
  );
  // The light is on for less time than a frame may take here.
  expect(seen.join()).toContain("disk:wappi");
  expect(seen.join()).not.toContain("disk:frames");
});

test("See my work plays Frames' story until the visitor scrolls", async ({
  page,
}) => {
  test.slow();
  await page.goto("/en");
  await ready(page);
  await page.getByRole("link", { name: "See my work" }).click();
  const canvas = page.locator("[data-scene] > canvas");
  await expect(canvas).toHaveAttribute("data-disk", "frames", slow);
  await page.mouse.move(700, 100);
  await page.mouse.wheel(0, 10);
  await page.waitForTimeout(600);
  const stopped = await page.evaluate(() => scrollY);
  await page.waitForTimeout(1000);
  // The wheel's own 10 pixels may come late; the story goes 300 in a second.
  expect(await page.evaluate(() => scrollY)).toBeLessThanOrEqual(stopped + 10);
});

/** Where the links are with the camera at the drive, in 1440 x 860. */
const near = { frames: [806, 381], wappi: [961, 388], about: [1122, 392] };

for (const [name, progress] of [
  ["about", 0.004],
  ["wappi", 0.004],
  ["wappi", 0.493],
  ["frames", 0.493],
] as const)
  test(`the ${name} link works with the camera close, at ${progress}`, async ({
    page,
  }) => {
    test.slow();
    await page.goto("/en");
    await ready(page);
    await scrollTo(page, progress);
    const canvas = page.locator("[data-scene] > canvas");
    // It can be pressed once the camera has arrived and the computer started.
    const before = await page.evaluate(() => scrollY);
    const [x, y] = near[name];
    await expect(async () => {
      await page.mouse.click(x, y);
      await expect
        .poll(() => page.evaluate(() => scrollY), { timeout: 3000 })
        .not.toBe(before);
    }).toPass({ timeout: 30_000 });
    if (name === "about")
      await expect(page.locator("#about h2")).toBeInViewport();
    else {
      await expect(canvas).toHaveAttribute("data-disk", name, slow);
      await expect(canvas).toHaveAttribute("data-app", name, slow);
      await expect(page.locator(`#w-${name}`)).toHaveCSS("opacity", "1");
    }
  });

test("a window in front of the computer keeps its own clicks", async ({
  page,
}) => {
  test.slow();
  await page.goto("/en");
  await ready(page);
  await scrollTo(page, 0.004);
  await page.waitForTimeout(2500);
  await page.mouse.move(690, 300);
  await page.mouse.move(691, 300);
  expect(await page.evaluate(() => document.body.style.cursor)).toBe("");
});

test("the boxes in a window bring up the app's screens", async ({ page }) => {
  await page.goto("/en#work");
  const canvas = page.locator("[data-scene] > canvas");
  await expect(canvas).toHaveAttribute("data-ready", "true", {
    timeout: 15_000,
  });
  const frames = page.locator("#w-frames");
  // Also from the computer, before anything has been copied.
  for (const [name, screen] of [
    ["Rank it your way.", "3"],
    ["Better with friends.", "1"],
  ]) {
    const box = frames.getByRole("button", { name });
    await box.click();
    await expect(box).toHaveAttribute("aria-pressed", "true");
    await expect(canvas).toHaveAttribute("data-screen", screen);
  }
});
