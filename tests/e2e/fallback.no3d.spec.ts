import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  const problems: string[] = [];
  page.on("console", (m) => m.type() === "error" && problems.push(m.text()));
  page.on("pageerror", (e) => problems.push(String(e)));
  await page.goto("/en");
  await expect(page.locator("[data-scene]")).toHaveAttribute(
    "data-scene",
    "off",
  );
  expect(problems).toEqual([]);
});

test("the pictures stand in for the 3D", async ({ page }) => {
  for (const name of ["computer", "phone-frames", "phone-wappi"]) {
    const still = page.locator(`[data-still="${name}"] img`).first();
    await still.scrollIntoViewIfNeeded();
    await expect(still).toBeVisible();
    await expect
      .poll(() => still.evaluate((i: HTMLImageElement) => i.naturalWidth))
      .toBeGreaterThan(0);
  }
});

test("the buttons lead down the page", async ({ page }) => {
  await page.getByRole("link", { name: "See my work" }).click();
  await expect(page.locator("#work h2")).toBeInViewport();
  await page.goto("/en");
  await page.getByRole("link", { name: "About me" }).click();
  await expect(page.locator("#about h2")).toBeInViewport();
});

test("project pages show the phone's picture", async ({ page }) => {
  await page.goto("/en/work/wappi");
  await expect(page.locator('[data-still="phone-wappi"] img')).toBeVisible();
  // Nothing to press, as there is no phone that could change its screen.
  await expect(
    page.locator("main ol").getByText("The day’s events on the calendar."),
  ).toBeVisible();
  await expect(page.locator("main button")).toHaveCount(0);
});

test("without the 3D both projects are listed one after the other", async ({
  page,
}) => {
  const a = (await page.locator("#w-frames").boundingBox())!;
  const b = (await page.locator("#w-wappi").boundingBox())!;
  expect(b.y).toBeGreaterThanOrEqual(a.y + a.height);
  await expect(page.locator("#w-frames")).toHaveCSS("opacity", "1");
  await expect(page.locator("#w-wappi")).toHaveCSS("opacity", "1");
  for (const line of await page.locator("#work li").all())
    await expect(line).toHaveCSS("opacity", "1");
});
