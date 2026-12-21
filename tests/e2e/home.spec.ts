import { expect, test } from "@playwright/test";

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("everything can be read", async ({ page }) => {
    await page.goto("/en");
    const work = page.locator("#work");
    await expect(work.getByText("A social app for rating")).toBeVisible();
    await expect(work.getByText("Workcube’s mobile app")).toBeVisible();

    const about = page.locator("#about");
    for (const text of [
      "I’m a full-stack developer at Workcube",
      "Software developer",
      "Yıldız Technical University",
      "IEEE YTU",
      "Saint Benoît French High School",
      "2022 – now",
      "2016 – 2021",
      "PostgreSQL",
      "Docker",
      "French",
    ])
      await expect(about.getByText(text).first()).toBeVisible();
  });

  test("links work, and buttons that need JavaScript are hidden", async ({
    page,
  }) => {
    await page.goto("/en");
    await expect(
      page.locator("#contact").getByRole("link", { name: "LinkedIn" }),
    ).toHaveAttribute("href", "https://www.linkedin.com/in/yunuscemozay");
    await expect(page.locator("[data-open]").first()).toBeHidden();
  });
});

test("Frames says it is coming, Wappi links to its stores", async ({
  page,
}) => {
  await page.goto("/en");
  const frames = page.locator("#w-frames");
  await expect(frames.getByText("Launching soon")).toBeVisible();
  await expect(frames.getByRole("link")).toHaveCount(1);

  const wappi = page.locator("#w-wappi");
  await expect(wappi.getByText("Launching soon")).toHaveCount(0);
  for (const name of ["App Store", "Google Play"])
    await expect(wappi.getByRole("link", { name })).toBeVisible();
});

test("there is no way for a bot to write", async ({ request }) => {
  const html = await (await request.get("/en")).text();
  expect(html).not.toMatch(/<form|mailto:|@gmail/);
});

test("the name is the page's only main heading", async ({ page }) => {
  await page.goto("/en");
  const h1 = page.getByRole("heading", { level: 1 });
  await expect(h1).toHaveCount(1);
  await expect(h1).toHaveAccessibleName("Yunus Cem Özay");
});

for (const locale of ["en", "tr", "fr"]) {
  test(`nothing sticks out sideways on a small phone in ${locale}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto(`/${locale}`);
    const widest = await page.evaluate(() =>
      Math.max(
        ...[
          ...document.querySelectorAll(
            "main *:not(picture, picture *), header *",
          ),
        ].map((e) => e.getBoundingClientRect().right),
      ),
    );
    expect(widest).toBeLessThanOrEqual(360);
  });
}

for (const locale of ["en", "tr", "fr"]) {
  test(`the header doesn't cover the name on a small phone in ${locale}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto(`/${locale}`);
    const header = (await page.locator("header").boundingBox())!;
    const name = (await page.locator("h1").boundingBox())!;
    expect(header.y + header.height).toBeLessThanOrEqual(name.y);
  });
}

test("the parts of the page share one left edge", async ({ page }) => {
  await page.goto("/en");
  const left = async (selector: string) =>
    (await page.locator(selector).first().boundingBox())!.x;
  expect(await left("#about article")).toBe(await left("#work article"));
});
