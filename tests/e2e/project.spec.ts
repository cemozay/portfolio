import { expect, test } from "@playwright/test";

const text = {
  en: { frames: "A social app for film", wappi: "The mobile app for Workcube" },
  tr: { frames: "Film ve dizi severler", wappi: "Workcube ERP’nin mobil" },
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

test("a role that isn't written yet leaves no empty heading", async ({
  page,
}) => {
  await page.goto("/en/work/wappi");
  await expect(page.getByText("My role")).toHaveCount(0);
});

test("a line on a project's page brings up its screen on the phone", async ({
  page,
}) => {
  await page.goto("/en/work/frames");
  const canvas = page.locator("[data-scene] > canvas");
  await expect(canvas).toHaveAttribute("data-screen", "0", { timeout: 12_000 });
  const diary = page.getByRole("button", { name: /diary/ });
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
