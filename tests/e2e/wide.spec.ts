import { expect, test } from "@playwright/test";

// Desktop monitors, less the browser's own bars.
for (const [width, height] of [
  [1920, 950],
  [2560, 1300],
  [3440, 1300],
])
  test.describe(`${width} wide`, () => {
    test.use({ viewport: { width, height } });

    test("the About windows fill the page evenly", async ({ page }) => {
      await page.goto("/en");
      const boxes = await page.locator("#about article").evaluateAll((all) =>
        all.map((window) => {
          const { left, right } = window.getBoundingClientRect();
          return { left, right };
        }),
      );
      const page_ = await page.evaluate(
        () => document.documentElement.clientWidth,
      );
      const left = Math.min(...boxes.map((b) => b.left));
      const right = page_ - Math.max(...boxes.map((b) => b.right));
      expect(Math.abs(left - right)).toBeLessThanOrEqual(14);
      expect(right).toBeLessThan(width * 0.2);
    });

    test("text grows with the screen", async ({ page }) => {
      await page.goto("/en");
      const size = (selector: string) =>
        page
          .locator(selector)
          .first()
          .evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
      // As large, compared to the screen, as on a 1600 by 900 laptop.
      const scale = Math.min(width / 1780, height / 890);
      expect(await size("#about li b")).toBeGreaterThanOrEqual(19 * scale - 1);
      expect(await size("header nav a")).toBeGreaterThanOrEqual(17 * scale - 1);
      expect(await size("#w-frames p")).toBeGreaterThanOrEqual(19 * scale - 1);
    });
  });

test("the portrait is sharp on a big monitor", async ({ page }) => {
  await page.setViewportSize({ width: 2560, height: 1300 });
  await page.goto("/en");
  const portrait = page.locator("#about img");
  await portrait.scrollIntoViewIfNeeded();
  await expect
    .poll(() => portrait.evaluate((i: HTMLImageElement) => i.naturalWidth), {
      timeout: 15_000,
    })
    .toBeGreaterThan(0);
  const { shown, real } = await portrait.evaluate(
    async (i: HTMLImageElement) => {
      // naturalWidth follows `sizes`, so measure the file itself.
      const file = await createImageBitmap(
        await (await fetch(i.currentSrc)).blob(),
      );
      return { shown: i.clientWidth, real: file.width };
    },
  );
  expect(real).toBeGreaterThanOrEqual(shown * 0.95);
});
