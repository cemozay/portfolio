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
    .locator("#w-wappi")
    .getByRole("link", { name: "See the project" })
    .click();
  await expect(page).toHaveURL(/work\/wappi$/);
  await ready(page);
  await page.waitForTimeout(1500);
  await expect(page.locator("canvas")).toHaveCount(1);
  await expect(page.locator("canvas")).toHaveAttribute("data-app", "wappi");
  expect(problems).toEqual([]);
});
