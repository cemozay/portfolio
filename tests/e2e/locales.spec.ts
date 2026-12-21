import { expect, test } from "@playwright/test";

for (const locale of ["en", "tr", "fr"]) {
  test(`html lang is ${locale} in the server's HTML`, async ({ request }) => {
    const html = await (await request.get(`/${locale}`)).text();
    expect(html.match(/<html[^>]*>/)?.[0]).toContain(`lang="${locale}"`);
  });
}

test("an address without a locale gets one", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/en$/);
});
