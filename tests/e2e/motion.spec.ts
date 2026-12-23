import { expect, test, type Page } from "@playwright/test";

const ready = (page: Page) =>
  expect(page.locator("[data-scene] > canvas")).toHaveAttribute(
    "data-ready",
    "true",
    {
      timeout: 12_000,
    },
  );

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
/** What a clip that hides nothing looks like. */
const WHOLE = /^(none|inset\((-[\d.]+px|0px|0%| )+\))$/;
const letters = "h1 [aria-hidden] span";

test("with reduced motion everything is in place at once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en");
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  for (const letter of await page.locator(letters).all())
    await expect(letter).toHaveCSS("visibility", "visible");
  await ready(page);
  for (const row of await page.locator("[data-jobs] > li").all())
    await expect(row).toHaveCSS("clip-path", "none");

  for (const words of await page.locator("[data-typed] > span").all())
    await expect(words).toHaveCSS("clip-path", "none");
  await expect(page.locator("[data-dots]")).toBeHidden();

  await watchFor(
    page,
    `${OPENING} || document.querySelector("[data-lit], [data-outline]")`,
  );
  await page.getByRole("link", { name: "View project: Frames" }).click();
  await expect(page).toHaveURL(/work\/frames$/, { timeout: 15_000 });
  await ready(page);
  expect(await wasSeen(page)).toBe(false);
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test("the name is typed on the first load only", async ({ page }) => {
  await page.goto("/en");
  await expect(page.locator(letters)).toHaveCount(14);
  const first = page.locator(letters).first();
  await expect(first).not.toHaveCSS("animation-name", "none");
  await expect(page.locator(letters).last()).toHaveCSS("visibility", "visible");

  await page.goto("/en/work/frames");
  await page.locator("header").getByRole("link").first().click();
  await expect(page).toHaveURL(/\/en$/, { timeout: 15_000 });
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

test("a project's window opens with outlines when the phone turns to it", async ({
  page,
}) => {
  test.slow();
  await page.goto("/en");
  await ready(page);
  const wappi = page.locator("#w-wappi");
  // Counted as they are added: on a slow frame they can come and go unseen.
  await page.evaluate(() => {
    const counted = window as unknown as { outlines: number };
    counted.outlines = 0;
    new MutationObserver((changes) => {
      for (const { addedNodes } of changes)
        for (const node of addedNodes)
          if ((node as HTMLElement).dataset?.outline === "") counted.outlines++;
    }).observe(document.body, { subtree: true, childList: true });
  });
  const go = (progress: number) =>
    page.evaluate((p) => {
      const work = document.querySelector<HTMLElement>("#work")!;
      const top = work.getBoundingClientRect().top + scrollY;
      const length = work.offsetHeight - innerHeight;
      window.scrollTo({ top: top + length * p, behavior: "instant" });
    }, progress);
  await go(0.75);
  await expect
    .poll(() =>
      page.evaluate(() => (window as unknown as { outlines: number }).outlines),
    )
    .toBe(12);
  await expect(page.locator("[data-outline]")).toHaveCount(0);
  await expect(wappi).toHaveCSS("opacity", "1");
  await expect(wappi.getByRole("link").last()).toHaveCSS("opacity", "1");
  await expect(wappi.locator("[data-typed] > span")).toHaveCSS(
    "clip-path",
    WHOLE,
  );

  // Turning back and forth quickly leaves nothing half open or half hidden.
  for (const progress of [0.25, 0.75, 0.25]) await go(progress);
  await expect(wappi).toHaveCSS("opacity", "0");
  const frames = page.locator("#w-frames");
  await expect(frames).toHaveCSS("opacity", "1");
  await expect(page.locator("[data-outline]")).toHaveCount(0);
  for (const line of await frames.locator("h3, p").all())
    await expect(line).toHaveCSS("opacity", "1");
});

test("a heading is typed and the photo fills in, once they are reached", async ({
  page,
}) => {
  test.slow();
  await page.goto("/en");
  await ready(page);
  const heading = page.locator("#about h2 [data-typed] > span");
  const dots = page.locator("[data-dots]");
  await expect(heading).toHaveCSS("clip-path", / 100% /);
  await expect(dots).toBeVisible();
  await heading.scrollIntoViewIfNeeded();
  await expect(heading).toHaveCSS("clip-path", WHOLE);
  await page.locator("#about img").scrollIntoViewIfNeeded();
  await expect(dots).toBeHidden();
  await expect(page.locator("[data-typed] > i:visible")).toHaveCount(0);
});

test("a pressed button blinks, then acts", async ({ page }) => {
  await page.goto("/en/work/frames");
  await ready(page);
  // Counted as they happen: a blink can be shorter than a slow frame.
  await page.evaluate(() => {
    const counted = window as unknown as { blinks: number };
    counted.blinks = 0;
    new MutationObserver((changes) => {
      for (const { target } of changes)
        if ((target as HTMLElement).dataset.lit === "") counted.blinks++;
    }).observe(document.body, { subtree: true, attributeFilter: ["data-lit"] });
  });
  await page.getByRole("link", { name: "Next: Wappi" }).click();
  await expect(page).toHaveURL(/work\/wappi$/);
  expect(
    await page.evaluate(() => (window as unknown as { blinks: number }).blinks),
  ).toBe(2);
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

for (const [name, from] of [
  ["About me", 0],
  ["About", 0],
  ["Work", 1e6],
] as const)
  test(`the link "${name}" cuts to its section, past nothing in between`, async ({
    page,
  }) => {
    await page.goto("/en");
    await expect(page.locator("#work")).toHaveAttribute("data-pinned", "true");
    await page.evaluate((top) => {
      scrollTo({ top, behavior: "instant" });
      const seen = new Set<number>();
      Object.assign(window, { seen });
      const look = () => {
        seen.add(Math.round(scrollY));
        requestAnimationFrame(look);
      };
      look();
    }, from);
    await page
      .getByRole("link", { name, exact: true })
      .first()
      // The header is at the top of the page, out of sight from below.
      .evaluate((link: HTMLElement) => link.click());
    const place = name === "Work" ? "#work" : "#about";
    await expect(page.locator(place)).toBeFocused();
    await expect(page).toHaveURL(new RegExp(`${place}$`));
    await page.waitForTimeout(500);
    const seen = await page.evaluate(() => [
      ...(window as unknown as { seen: Set<number> }).seen,
    ]);
    expect(seen.length).toBeLessThanOrEqual(2);
    const { y } = (await page.locator(place).boundingBox())!;
    expect(Math.abs(y)).toBeLessThan(2);
  });

test("the opening text is typed on the first load, but not the buttons", async ({
  page,
}) => {
  await page.goto("/en", { waitUntil: "commit" });
  const letters = page.locator("h1 + p [aria-hidden] span");
  await expect(letters.first()).toBeVisible();
  const [first, last] = await letters.evaluateAll((all) =>
    [all[0], all.at(-1)!].map((l) =>
      parseFloat(getComputedStyle(l).animationDelay),
    ),
  );
  expect(last - first).toBeGreaterThan(1);
  await expect(letters.last()).toHaveCSS("visibility", "visible");
});
