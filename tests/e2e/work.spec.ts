import { expect, test, type Page } from "@playwright/test";

const ready = (page: Page) =>
  expect(page.locator("[data-scene] > canvas")).toHaveAttribute(
    "data-ready",
    "true",
    {
      timeout: 12_000,
    },
  );

/** Scrolls to a point of the Work section, from 0 (start) to 1 (end). */
const scrollTo = (page: Page, progress: number) =>
  page.evaluate((p) => {
    const work = document.querySelector<HTMLElement>("#work")!;
    const top = work.getBoundingClientRect().top + scrollY;
    const length = work.offsetHeight - innerHeight;
    window.scrollTo({ top: top + length * p, behavior: "instant" });
  }, progress);

const shows = async (page: Page, shown: string, hidden: string) => {
  await expect(page.locator(`#w-${shown}`)).toHaveCSS("opacity", "1");
  await expect(page.locator(`#w-${hidden}`)).toHaveCSS("opacity", "0");
};

test("scrolling moves from Frames to Wappi, on the page and on the phone", async ({
  page,
}) => {
  await page.goto("/en");
  await ready(page);
  await scrollTo(page, 0.25);
  await shows(page, "frames", "wappi");
  await expect(page.locator("[data-scene] > canvas")).toHaveAttribute(
    "data-app",
    "frames",
  );
  await scrollTo(page, 0.75);
  await shows(page, "wappi", "frames");
  await expect(page.locator("[data-scene] > canvas")).toHaveAttribute(
    "data-app",
    "wappi",
  );
});

test("the phone shows one whole screen at a time, each with its line", async ({
  page,
}) => {
  test.slow();
  await page.goto("/en");
  await ready(page);
  const canvas = page.locator("[data-scene] > canvas");
  const lines = page.locator("#w-frames li");
  for (const [progress, at] of [
    [0.25, 0],
    [0.3, 1],
    [0.35, 2],
    [0.4, 3],
  ]) {
    await scrollTo(page, progress);
    await expect(canvas).toHaveAttribute("data-screen", String(at));
    for (let i = 0; i < 4; i++)
      await expect(lines.nth(i)).toHaveCSS("opacity", i === at ? "1" : "0");
  }
});

test("one notch of the wheel is one screen on the phone", async ({ page }) => {
  test.slow();
  await page.goto("/en");
  await ready(page);
  await page.mouse.move(200, 300);
  for (const [app, start] of [
    ["frames", 0.247],
    ["wappi", 0.776],
  ] as const) {
    await scrollTo(page, start);
    const boxes = page.locator(`#w-${app} button`);
    const shown = (screen: number) =>
      expect(boxes.nth(screen)).toHaveAttribute("aria-pressed", "true");
    await shown(0);
    for (const screen of [1, 2, 3]) {
      await page.mouse.wheel(0, 100);
      await shown(screen);
    }
    for (const screen of [2, 1, 0]) {
      await page.mouse.wheel(0, -100);
      await shown(screen);
    }
  }
});

test("Tab goes from the Frames window on to the Wappi window", async ({
  page,
}) => {
  await page.goto("/en");
  await ready(page);
  await scrollTo(page, 0.25);
  await shows(page, "frames", "wappi");
  await page.locator("#w-frames a").last().focus();
  await page.keyboard.press("Tab");
  await expect(page.locator("#w-wappi button").first()).toBeFocused();
  await shows(page, "wappi", "frames");
  await expect(page.locator("#w-wappi")).toBeInViewport({ ratio: 1 });

  await page.keyboard.press("Shift+Tab");
  await shows(page, "frames", "wappi");
});

test("on a phone held sideways both projects are listed in full", async ({
  page,
}) => {
  await page.setViewportSize({ width: 812, height: 375 });
  await page.goto("/en");
  await ready(page);
  const frames = page.locator("#w-frames");
  const wappi = page.locator("#w-wappi");
  await expect(frames).toHaveCSS("opacity", "1");
  await expect(wappi).toHaveCSS("opacity", "1");
  const a = (await frames.boundingBox())!;
  const b = (await wappi.boundingBox())!;
  expect(b.y).toBeGreaterThanOrEqual(a.y + a.height);
  for (const id of ["frames", "wappi"])
    await expect(page.locator(`[data-still="phone-${id}"]`)).toHaveCSS(
      "opacity",
      "1",
    );
});

test("on small phones the window fits, and the phone doesn't cover it", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 640 });
  for (const locale of ["en", "tr"]) {
    await page.goto(`/${locale}`);
    await ready(page);
    for (const [progress, id] of [
      [0.25, "frames"],
      [0.75, "wappi"],
    ] as const) {
      await scrollTo(page, progress);
      const window = page.locator(`#w-${id}`);
      await expect(window).toBeInViewport({ ratio: 1 });
      // The 3D phone is drawn where its picture is.
      const still = page.locator(`[data-still="phone-${id}"]`);
      const { y, height } = (await still.boundingBox())!;
      expect(y + height).toBeLessThanOrEqual((await window.boundingBox())!.y);
      expect(height).toBeGreaterThan(200);
    }
  }
});

test("with reduced motion the window changes at once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en");
  await ready(page);
  await scrollTo(page, 0.75);
  await shows(page, "wappi", "frames");
  await expect(page.locator("[data-scene] > canvas")).toHaveAttribute(
    "data-app",
    "wappi",
  );
});

test("an address with #about ends up at About", async ({ page }) => {
  await page.goto("/en#about");
  await ready(page);
  await page.waitForTimeout(300);
  const { y } = (await page.locator("#about").boundingBox())!;
  expect(Math.abs(y)).toBeLessThan(5);
});
