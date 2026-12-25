import { expect, test } from "@playwright/test";
import sharp from "sharp";

const text = {
  en: {
    frames: "A diary for the movies",
    wappi: "The mobile app for Workcube",
  },
  tr: {
    frames: "İzlediğin filmlerin ve dizilerin günlüğü",
    wappi: "Workcube ERP’nin mobil",
  },
};

for (const [locale, projects] of Object.entries(text))
  for (const [id, words] of Object.entries(projects)) {
    const name = id === "frames" ? "Frames" : "Wappi";

    test(`/${locale}/work/${id} describes the app`, async ({ page }) => {
      await page.goto(`/${locale}/work/${id}`);
      await expect(page).toHaveTitle(`${name} | Yunus Cem Özay`);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
      await expect(page.getByText(words)).toBeVisible();
    });
  }

test("each project leads to the other", async ({ page }) => {
  await page.goto("/en/work/frames");
  await page.getByRole("link", { name: "Next: Wappi" }).click();
  await expect(page).toHaveURL(/\/en\/work\/wappi$/);
  await expect(page.getByRole("link", { name: "Next: Frames" })).toBeVisible();
});

test("an unknown project is not found, in the visitor's language", async ({
  page,
}) => {
  const response = await page.goto("/tr/work/moview");
  expect(response?.status()).toBe(404);
  await expect(page.getByText("Aradığınız sayfa bulunamadı.")).toBeVisible();
});

test("each project's page says what the role was", async ({ page }) => {
  for (const [address, heading] of [
    ["/en/work/frames", "My role"],
    ["/tr/work/wappi", "Projedeki rolüm"],
  ]) {
    await page.goto(address);
    await expect(page.getByRole("heading", { name: heading })).toBeVisible();
  }
});

test("a line on a project's page brings up its screen on the phone", async ({
  page,
}) => {
  await page.goto("/en/work/frames");
  const canvas = page.locator("[data-scene] > canvas");
  await expect(canvas).toHaveAttribute("data-screen", "0", { timeout: 12_000 });
  const diary = page.getByRole("button", { name: "Day by day." });
  await expect(diary).toHaveAttribute("aria-pressed", "false");
  await diary.click();
  await expect(canvas).toHaveAttribute("data-screen", "2");
  await expect(diary).toHaveAttribute("aria-pressed", "true");
});

test("switching language stays on the project", async ({ page }) => {
  await page.goto("/en/work/wappi");
  await page.getByRole("link", { name: "Türkçe" }).click();
  await expect(page).toHaveURL(/\/tr\/work\/wappi$/);
});

test("the 3D desk doesn't cover the row of screenshots", async ({ page }) => {
  await page.goto("/en/work/wappi");
  await expect(page.locator("[data-scene] > canvas")).toHaveAttribute(
    "data-ready",
    "true",
    { timeout: 15_000 },
  );
  const shot = page.locator("main ul img").first();
  await shot.evaluate((image) =>
    image.scrollIntoView({ behavior: "instant", block: "center" }),
  );
  // A picture's top left corner is white, and the desk is dark.
  await expect
    .poll(
      async () => {
        const { x, y } = (await shot.boundingBox())!;
        const clip = { x: x + 8, y: y + 8, width: 12, height: 12 };
        const { channels } = await sharp(
          await page.screenshot({ clip }),
        ).stats();
        return Math.min(...channels.slice(0, 3).map(({ mean }) => mean));
      },
      { timeout: 15_000 },
    )
    .toBeGreaterThan(245);
});

test("a new page opens at its top, and Back returns to the same place", async ({
  page,
}) => {
  test.slow();
  const slow = { timeout: 15_000 };
  const canvas = page.locator("[data-scene] > canvas");
  const scrolled = () => page.evaluate(() => Math.round(scrollY));
  await page.goto("/en");
  await expect(canvas).toHaveAttribute("data-ready", "true", slow);
  await page.evaluate(() => {
    const work = document.querySelector<HTMLElement>("#work")!;
    const length = work.offsetHeight - innerHeight;
    scrollTo({ top: work.offsetTop + length * 0.75, behavior: "instant" });
  });
  await expect(page.locator("#w-wappi")).toHaveCSS("opacity", "1", slow);
  const before = await scrolled();
  await page.getByRole("link", { name: "View project: Wappi" }).click();
  await expect(page).toHaveURL(/wappi$/, slow);
  await expect.poll(scrolled, slow).toBe(0);

  const next = page.getByRole("link", { name: "Next: Frames" });
  await next.scrollIntoViewIfNeeded();
  await next.click();
  await expect(page).toHaveURL(/frames$/, slow);
  await expect.poll(scrolled, slow).toBe(0);

  await page.goBack();
  await page.goBack();
  await expect(page).toHaveURL(/\/en$/, slow);
  await expect.poll(scrolled, slow).toBeGreaterThan(before - 50);
});
