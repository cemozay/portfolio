import { expect, test } from "@playwright/test";

for (const [from, to] of [
  ["/about", "/en#about"],
  ["/contact", "/en#contact"],
  ["/fr/about", "/fr#about"],
  ["/tr/contact", "/tr#contact"],
]) {
  test(`old address ${from} leads to ${to}`, async ({ page, baseURL }) => {
    await page.goto(from);
    await expect(page).toHaveURL(`${baseURL}${to}`);
  });
}

test("an unknown address says so in the visitor's language", async ({
  page,
}) => {
  const response = await page.goto("/fr/nothing");
  expect(response?.status()).toBe(404);
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  await expect(page.getByText("Cette page n’existe pas.")).toBeVisible();
});

test("the language switcher changes the language", async ({ page }) => {
  await page.goto("/en");
  await page.getByRole("link", { name: "Türkçe" }).click();
  await expect(page).toHaveURL(/\/tr$/);
  await expect(page.getByRole("link", { name: "Türkçe" })).toHaveAttribute(
    "aria-current",
    "true",
  );
});

test("search engines get a description in each language", async ({
  request,
}) => {
  const seen = new Set<string>();
  for (const locale of ["en", "tr", "fr"]) {
    const html = await (await request.get(`/${locale}`)).text();
    seen.add(html.match(/<meta name="description" content="([^"]+)"/)![1]);
    expect(html).toContain('hrefLang="fr"');
  }
  expect(seen.size).toBe(3);
});

test("the sitemap lists the nine pages", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  const pages = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  expect(pages).toHaveLength(9);
  expect(pages).toContain("https://cemozay.com/tr/work/wappi");
  expect(xml).not.toContain("about");
});

test("a shared link shows a picture", async ({ request }) => {
  const html = await (await request.get("/en")).text();
  const picture = html.match(/<meta property="og:image" content="([^"]+)"/)![1];
  const { pathname, search } = new URL(picture);
  const response = await request.get(pathname + search);
  expect(response.headers()["content-type"]).toBe("image/png");
  expect(html).toContain('rel="icon"');
});
