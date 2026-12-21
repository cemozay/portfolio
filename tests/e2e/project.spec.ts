import { expect, test } from "@playwright/test";

const text = {
  en: { frames: "A social app for rating", wappi: "Workcube’s mobile app" },
  tr: { frames: "Film ve dizileri puanlamak", wappi: "Workcube’ün mobil" },
  fr: { frames: "Une application sociale", wappi: "mobile de Workcube" },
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
  await expect(page.getByText("Bu sayfa yok.")).toBeVisible();
});

test("a role that isn't written yet leaves no empty heading", async ({
  page,
}) => {
  await page.goto("/en/work/wappi");
  await expect(page.getByText("What I did")).toHaveCount(0);
});

test("switching language stays on the project", async ({ page }) => {
  await page.goto("/en/work/wappi");
  await page.getByRole("link", { name: "Français" }).click();
  await expect(page).toHaveURL(/\/fr\/work\/wappi$/);
});
