import { expect, test, type Page } from "@playwright/test";

const ready = (page: Page) =>
  expect(page.locator("canvas")).toHaveAttribute("data-ready", "true", {
    timeout: 12_000,
  });

/** Runs `check` in the page on every frame and remembers if it was ever true. */
const watchFor = (page: Page, check: string) =>
  page.evaluate((code) => {
    const seen = window as unknown as { seen: boolean };
    const test = new Function(`return ${code}`);
    seen.seen = false;
    const look = () => {
      seen.seen ||= !!test();
      requestAnimationFrame(look);
    };
    look();
  }, check);
const wasSeen = (page: Page) =>
  page.evaluate(() => (window as unknown as { seen: boolean }).seen);

const OPENING = `document.querySelector("[data-opening]")?.checkVisibility()`;
const letters = "h1 [aria-hidden] span";

test("with reduced motion everything is in place at once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en");
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  for (const letter of await page.locator(letters).all())
    await expect(letter).toHaveCSS("opacity", "1");
  await ready(page);
  for (const row of await page.locator("[data-jobs] > li").all())
    await expect(row).toHaveCSS("clip-path", "none");

  await watchFor(page, OPENING);
  await page.getByRole("link", { name: "See the project: Frames" }).click();
  await expect(page).toHaveURL(/work\/frames$/);
  await ready(page);
  expect(await wasSeen(page)).toBe(false);
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test("the name is typed on the first load only", async ({ page }) => {
  await page.goto("/en");
  await expect(page.locator(letters)).toHaveCount(14);
  const first = page.locator(letters).first();
  await expect(first).not.toHaveCSS("animation-name", "none");
  await expect(page.locator(letters).last()).toHaveCSS("opacity", "1");

  await page.goto("/en/work/frames");
  await page.locator("header").getByRole("link").first().click();
  await expect(page).toHaveURL(/\/en$/);
  await expect(first).toHaveCSS("animation-name", "none");
});

test("a new page opens like a window, but the first one is just there", async ({
  page,
}) => {
  await page.goto("/en/work/frames");
  await watchFor(page, OPENING);
  await ready(page);
  expect(await wasSeen(page)).toBe(false);

  await page.getByRole("link", { name: "Wappi" }).click();
  await expect(page).toHaveURL(/work\/wappi$/);
  await expect.poll(() => wasSeen(page)).toBe(true);
  await expect(page.locator("[data-opening]")).toBeHidden();
});

test("a link works while a page is still opening", async ({ page }) => {
  await page.goto("/en/work/frames");
  await ready(page);
  // On the first frame of the opening, press a link the frame still covers.
  await page.evaluate((opening) => {
    const test = new Function(`return ${opening}`);
    const look = () => {
      if (!test()) return requestAnimationFrame(look);
      const hole = document
        .querySelector("[data-opening]")!
        .getBoundingClientRect();
      for (const link of document.querySelectorAll<HTMLElement>(
        'a[href^="/"]',
      )) {
        const { x, y, width, height } = link.getBoundingClientRect();
        const [cx, cy] = [x + width / 2, y + height / 2];
        const inHole =
          cx > hole.left &&
          cx < hole.right &&
          cy > hole.top &&
          cy < hole.bottom;
        if (inHole || cy < 0 || cy > innerHeight) continue;
        const top = document.elementFromPoint(cx, cy) as HTMLElement;
        (window as unknown as { pressed: string }).pressed =
          link.getAttribute("href")!;
        return top.click();
      }
    };
    look();
  }, OPENING);
  await page.getByRole("link", { name: "Wappi" }).click();
  const pressed = await expect
    .poll(() =>
      page.evaluate(() => (window as unknown as { pressed?: string }).pressed),
    )
    .toBeTruthy()
    .then(() =>
      page.evaluate(() => (window as unknown as { pressed: string }).pressed),
    );
  expect(pressed).not.toBe("/en/work/wappi");
  await expect(page).toHaveURL(new RegExp(`${pressed}$`));
});

test("a project's window zooms open when the phone turns to it", async ({
  page,
}) => {
  await page.goto("/en");
  await ready(page);
  const wappi = page.locator("#w-wappi");
  const { width } = (await wappi.boundingBox())!;
  await watchFor(
    page,
    `document.querySelector("#w-wappi").getBoundingClientRect().width < ${width * 0.9}`,
  );
  const go = (progress: number) =>
    page.evaluate((p) => {
      const work = document.querySelector<HTMLElement>("#work")!;
      const top = work.getBoundingClientRect().top + scrollY;
      const length = work.offsetHeight - innerHeight;
      window.scrollTo({ top: top + length * p, behavior: "instant" });
    }, progress);
  await go(0.75);
  await expect.poll(() => wasSeen(page)).toBe(true);
  await expect
    .poll(async () => (await wappi.boundingBox())!.width)
    .toBeCloseTo(width, 0);
  await expect(wappi.getByRole("link").last()).toHaveCSS("opacity", "1");

  // Turning back and forth quickly leaves nothing half open or half hidden.
  for (const progress of [0.25, 0.75, 0.25]) await go(progress);
  await expect(wappi).toHaveCSS("opacity", "0");
  const frames = page.locator("#w-frames");
  await expect
    .poll(async () => (await frames.boundingBox())!.width)
    .toBeCloseTo(width, 0);
  for (const line of await frames.locator("h3, p").all())
    await expect(line).toHaveCSS("opacity", "1");
});

test("the jobs are printed when they come into view", async ({ page }) => {
  await page.goto("/en");
  await ready(page);
  const row = page.locator("[data-jobs] > li").last();
  await expect(row).toHaveCSS("clip-path", "inset(0px 100% 0px 0px)");
  await page.locator("[data-jobs]").scrollIntoViewIfNeeded();
  await expect(row).toHaveCSS("clip-path", /^(none|inset\(0px( 0%.*)?\))$/);
});

test("the jobs are there when the page is opened at About", async ({
  page,
}) => {
  await page.goto("/en#about");
  await ready(page);
  await page.locator("[data-jobs]").scrollIntoViewIfNeeded();
  for (const row of await page.locator("[data-jobs] > li").all())
    await expect(row).toHaveCSS("clip-path", /^(none|inset\(0px( 0%.*)?\))$/);
});
