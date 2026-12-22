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

test("an app's button puts its disk in the computer, one at a time", async ({
  page,
}) => {
  test.slow();
  await page.goto("/en");
  await ready(page);
  const canvas = page.locator("[data-scene] > canvas");
  const press = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await press("Frames");
  await expect(canvas).toHaveAttribute("data-disk", "frames", slow);
  await press("Wappi");
  await expect(canvas).toHaveAttribute("data-disk", "wappi", slow);
  await press("Resume");
  await expect(canvas).not.toHaveAttribute("data-disk", /./, slow);
});

test("scrolling to Work puts the Frames disk in, and back out", async ({
  page,
}) => {
  await page.goto("/en");
  await ready(page);
  await page.getByRole("button", { name: "Me", exact: true }).click();
  const canvas = page.locator("[data-scene] > canvas");
  await scrollTo(page, 0.1);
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
    [0.1, false],
    [0.24, true],
    [0.45, false],
    [0.6, true],
    [0.8, false],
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
  await scrollTo(page, 0.24);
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
  for (const progress of [0.24, 0.6]) {
    await scrollTo(page, progress);
    await page.waitForTimeout(1500);
    await expect(page.locator("[data-scene] > canvas")).not.toHaveAttribute(
      "data-light",
      /./,
    );
  }
});

test("with reduced motion a disk is simply in the computer", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en");
  await ready(page);
  await page.getByRole("button", { name: "Wappi", exact: true }).click();
  await expect(page.locator("[data-scene] > canvas")).toHaveAttribute(
    "data-disk",
    "wappi",
  );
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
