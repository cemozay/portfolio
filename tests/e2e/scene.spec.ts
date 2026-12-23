import { expect, test, type Page } from "@playwright/test";

const ready = (page: Page) =>
  expect(page.locator("[data-scene] > canvas")).toHaveAttribute(
    "data-ready",
    "true",
    {
      timeout: 12_000,
    },
  );

/** Collects everything that goes wrong on the page. */
function watch(page: Page) {
  const problems: string[] = [];
  page.on("console", (m) => m.type() === "error" && problems.push(m.text()));
  page.on("pageerror", (e) => problems.push(String(e)));
  return problems;
}

for (const path of ["/en", "/tr", "/en/work/frames", "/tr/work/wappi"]) {
  test(`the 3D loads on ${path}`, async ({ page }) => {
    const problems = watch(page);
    await page.goto(path);
    await ready(page);
    expect(problems).toEqual([]);
  });
}

test("the 3D is only called ready once it has been drawn", async ({ page }) => {
  // On a computer that is slow to draw. The first frame also says which screen
  // the phone shows.
  await page.addInitScript(() => {
    window.requestAnimationFrame = (draw) =>
      window.setTimeout(() => draw(performance.now()), 400);
    const watcher = new MutationObserver(() => {
      const canvas = document.querySelector<HTMLElement>("canvas[data-ready]");
      if (!canvas) return;
      watcher.disconnect();
      document.documentElement.dataset.drawn = String(
        "screen" in canvas.dataset,
      );
    });
    watcher.observe(document, {
      subtree: true,
      childList: true,
      attributeFilter: ["data-ready"],
    });
  });
  await page.goto("/en");
  await ready(page);
  await expect(page.locator("html")).toHaveAttribute("data-drawn", "true");
});

/** Where the links are on the computer's screen, in a window of 1440 x 860. */
const links = { frames: [942, 388], wappi: [1043, 394], about: [1148, 400] };

for (const [name, [x, y]] of Object.entries(links))
  test(`the ${name} link on the computer's screen leads down the page`, async ({
    page,
  }) => {
    // Reduced motion keeps the computer still, so the link is where we expect it.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/en");
    await ready(page);
    await page.mouse.click(x, y);
    const place = name === "about" ? "#about h2" : `#w-${name}`;
    await expect(page.locator(place)).toBeInViewport();
    await expect(page.locator(place)).toHaveCSS("opacity", "1");
  });

test("leaving before the 3D has loaded leaves nothing behind", async ({
  page,
}) => {
  const problems = watch(page);
  await page.route("**/images/portrait-pixels.png", async (route) => {
    await new Promise((r) => setTimeout(r, 1500));
    await route.continue().catch(() => {});
  });
  const asked = page.waitForRequest("**/images/portrait-pixels.png");
  await page.goto("/en", { waitUntil: "commit" });
  await asked;
  await page
    .locator("#w-frames")
    .getByRole("link", { name: "View project" })
    .click();
  await expect(page).toHaveURL(/work\/frames$/);
  await ready(page);
  await page.waitForTimeout(1500);
  await expect(page.locator("[data-scene] > canvas")).toHaveCount(1);
  await expect(page.locator("[data-scene] > canvas")).toHaveAttribute(
    "data-app",
    "frames",
  );
  expect(problems).toEqual([]);
});

test("the picture makes way for the 3D, and returns if the 3D is lost", async ({
  page,
}) => {
  await page.goto("/en");
  const still = page.locator('[data-still="computer"]');
  // Four test browsers drawing 3D without a graphics chip can slow each other
  // down a lot, so these waits are longer than usual.
  const slow = { timeout: 15_000 };
  await expect(still).toHaveCSS("opacity", "1", slow);
  await ready(page);
  await expect(still).toHaveCSS("opacity", "0", slow);

  await page
    .locator("[data-scene] > canvas")
    .evaluate((canvas: HTMLCanvasElement) => {
      canvas
        .getContext("webgl2")!
        .getExtension("WEBGL_lose_context")!
        .loseContext();
    });
  await expect(still).toHaveCSS("opacity", "1", slow);
  await expect(page.locator("[data-scene] > canvas")).toHaveCSS(
    "opacity",
    "0",
    slow,
  );
});

test("once the 3D is lost, the pictured screen no longer takes the pointer", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en");
  await ready(page);
  await page
    .locator("[data-scene] > canvas")
    .evaluate((canvas: HTMLCanvasElement) => {
      canvas
        .getContext("webgl2")!
        .getExtension("WEBGL_lose_context")!
        .loseContext();
    });
  await expect(page.locator("[data-scene]")).toHaveAttribute(
    "data-scene",
    "off",
  );
  // Where the Frames link was on the computer's screen.
  const [x, y] = links.frames;
  await page.mouse.move(x, y);
  await page.mouse.move(x + 2, y + 2);
  expect(await page.evaluate(() => document.body.style.cursor)).toBe("");
  await page.mouse.click(x, y);
  expect(await page.evaluate(() => scrollY)).toBe(0);
});
