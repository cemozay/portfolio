import { expect, test } from "@playwright/test";

for (const [from, to] of [
  ["/about", "/en#about"],
  ["/contact", "/en#contact"],
  ["/tr/about", "/tr#about"],
  // The old site was also in French.
  ["/fr", "/en"],
  ["/fr/about", "/en#about"],
  ["/fr/contact", "/en#contact"],
  ["/fr/work/wappi", "/en/work/wappi"],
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
  const response = await page.goto("/tr/nothing");
  expect(response?.status()).toBe(404);
  await expect(page.locator("html")).toHaveAttribute("lang", "tr");
  await expect(page.getByText("Aradığınız sayfa bulunamadı.")).toBeVisible();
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
  for (const locale of ["en", "tr"]) {
    const html = await (await request.get(`/${locale}`)).text();
    seen.add(html.match(/<meta name="description" content="([^"]+)"/)![1]);
    expect(html).toContain('hrefLang="tr"');
    expect(html).not.toContain('hrefLang="fr"');
  }
  expect(seen.size).toBe(2);
});

test("the sitemap lists the six pages", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  const pages = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  expect(pages).toHaveLength(6);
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

test("the header shows the logo and offers English and Turkish", async ({
  page,
}) => {
  await page.goto("/en/work/frames");
  const header = page.locator("header");
  const logo = header.getByRole("img", { name: "Yunus Cem Özay" });
  await expect(logo).toBeVisible();
  expect(
    await logo.evaluate((image: HTMLImageElement) => image.naturalWidth),
  ).toBeGreaterThan(0);
  await expect(header.locator("nav a")).toHaveText(["EN", "TR"]);
  await logo.click();
  await expect(page).toHaveURL(/\/en$/);
});
