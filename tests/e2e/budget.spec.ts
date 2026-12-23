import { expect, test } from "@playwright/test";

for (const [width, height] of [
  [390, 844],
  [1440, 860],
]) {
  test(`the first load at ${width} wide brings under 500 KB of pictures`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    const sizes: Promise<number>[] = [];
    page.on("response", (response) => {
      if (response.request().resourceType() === "image")
        sizes.push(response.body().then((body) => body.length));
    });
    await page.goto("/en");
    await expect(page.locator("[data-scene] > canvas")).toHaveAttribute(
      "data-ready",
      "true",
      {
        timeout: 12_000,
      },
    );
    await page.waitForLoadState("networkidle");
    const total = (await Promise.all(sizes)).reduce((a, b) => a + b, 0);
    expect(total / 1024).toBeLessThan(500);
  });
}

test("the name and the opening text come with the page itself", async ({
  request,
}) => {
  const html = await (await request.get("/en")).text();
  expect(html).toMatch(/<h1[^>]*>[^]*?Yunus Cem Özay[^]*?<\/h1>/);
  expect(html).toContain("I’m a full-stack developer.");
});

for (const locale of ["en", "tr"])
  for (const width of [375, 768, 1440])
    test(`/${locale} at ${width} wide: no sideways scrolling, no errors`, async ({
      page,
    }) => {
      // Four browsers drawing 3D on the CPU at once can take a while.
      test.slow();
      const problems: string[] = [];
      page.on(
        "console",
        (m) => m.type() === "error" && problems.push(m.text()),
      );
      page.on("pageerror", (e) => problems.push(String(e)));
      await page.setViewportSize({ width, height: 800 });
      await page.goto(`/${locale}`);
      await expect(page.locator("[data-scene] > canvas")).toHaveAttribute(
        "data-ready",
        "true",
        { timeout: 40_000 },
      );
      for (const part of ["#work", "#about"]) {
        const wide = await page.locator(part).evaluate((element) => {
          element.scrollIntoView({ behavior: "instant" });
          return document.documentElement.scrollWidth - innerWidth;
        });
        expect(wide).toBeLessThanOrEqual(0);
      }
      expect(problems).toEqual([]);
    });
