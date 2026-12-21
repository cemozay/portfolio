import { expect, test, type Page } from "@playwright/test";

const ready = (page: Page) =>
  expect(page.locator("canvas")).toHaveAttribute("data-ready", "true", {
    timeout: 12_000,
  });

/** Collects everything that goes wrong on the page. */
function watch(page: Page) {
  const problems: string[] = [];
  page.on("console", (m) => m.type() === "error" && problems.push(m.text()));
  page.on("pageerror", (e) => problems.push(String(e)));
  return problems;
}

for (const path of ["/en", "/tr", "/fr", "/en/work/frames", "/tr/work/wappi"]) {
  test(`the 3D loads on ${path}`, async ({ page }) => {
    const problems = watch(page);
    await page.goto(path);
    await ready(page);
    expect(problems).toEqual([]);
  });
}

test("the buttons open windows on the computer", async ({ page }) => {
  await page.goto("/en");
  await ready(page);
  const resume = page.getByRole("button", { name: "Resume" });
  await resume.click();
  await expect(resume).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator('button[data-open="me"]')).toHaveAttribute(
    "aria-pressed",
    "false",
  );
});

test("clicking an icon on the computer opens it", async ({ page }) => {
  // Reduced motion keeps the computer still, so the icon is where we expect it.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en");
  await ready(page);
  await page.mouse.click(1190, 300);
  await expect(page.locator('button[data-open="frames"]')).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("leaving before the 3D has loaded leaves nothing behind", async ({
  page,
}) => {
  const problems = watch(page);
  await page.route("**/images/portrait.jpg", async (route) => {
    await new Promise((r) => setTimeout(r, 1500));
    await route.continue().catch(() => {});
  });
  const asked = page.waitForRequest("**/images/portrait.jpg");
  await page.goto("/en", { waitUntil: "commit" });
  await asked;
  await page
    .locator("#w-frames")
    .getByRole("link", { name: "See the project" })
    .click();
  await expect(page).toHaveURL(/work\/frames$/);
  await ready(page);
  await page.waitForTimeout(1500);
  await expect(page.locator("canvas")).toHaveCount(1);
  await expect(page.locator("canvas")).toHaveAttribute("data-app", "frames");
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

  await page.locator("canvas").evaluate((canvas: HTMLCanvasElement) => {
    canvas
      .getContext("webgl2")!
      .getExtension("WEBGL_lose_context")!
      .loseContext();
  });
  await expect(still).toHaveCSS("opacity", "1", slow);
  await expect(page.locator("canvas")).toHaveCSS("opacity", "0", slow);
});

test("once the 3D is lost, the pictured screen no longer takes the pointer", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en");
  await ready(page);
  await page.locator("canvas").evaluate((canvas: HTMLCanvasElement) => {
    canvas
      .getContext("webgl2")!
      .getExtension("WEBGL_lose_context")!
      .loseContext();
  });
  await expect(page.locator("[data-scene]")).toHaveAttribute(
    "data-scene",
    "off",
  );
  // Where the Frames icon was on the computer's screen.
  await page.mouse.move(1190, 300);
  await page.mouse.move(1192, 302);
  expect(await page.evaluate(() => document.body.style.cursor)).toBe("");
  await page.mouse.click(1192, 302);
  await expect(page.locator('button[data-open="frames"]')).toHaveAttribute(
    "aria-pressed",
    "false",
  );
});

test("with the 3D on, a button's window is also given in words", async ({
  page,
}) => {
  await page.goto("/en");
  await ready(page);
  await page.getByRole("button", { name: "Resume", exact: true }).click();
  const words = page.getByRole("status");
  await expect(words).toContainText("Electrical Engineering");
  // Sighted visitors read it on the computer, so it isn't shown twice.
  const box = await words.boundingBox();
  expect((box?.width ?? 0) * (box?.height ?? 0)).toBeLessThanOrEqual(1);
});
