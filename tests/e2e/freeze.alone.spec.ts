import { expect, test } from "@playwright/test";

// Runs alone, after every other test (see playwright.config.ts): other test
// browsers drawing 3D at the same time would make every task look long.

test("building the 3D never freezes a slow phone for long", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    const seen: number[] = [];
    (window as unknown as { tasks: number[] }).tasks = seen;
    new PerformanceObserver((list) =>
      list.getEntries().forEach((task) => seen.push(task.duration)),
    ).observe({ type: "longtask", buffered: true });
  });
  // A mid-range phone's processor, about four times slower than this one's.
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await page.goto("/en");
  await expect(page.locator("[data-scene] > canvas")).toHaveAttribute(
    "data-ready",
    "true",
    {
      timeout: 30_000,
    },
  );
  await page.waitForTimeout(1500);
  const longest = await page.evaluate(() =>
    Math.max(0, ...(window as unknown as { tasks: number[] }).tasks),
  );
  expect(longest).toBeLessThan(300);
});
