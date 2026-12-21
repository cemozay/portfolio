import { defineConfig, devices } from "@playwright/test";

const chrome = (args: string[]) => ({
  ...devices["Desktop Chrome"],
  channel: "chrome",
  viewport: { width: 1440, height: 860 },
  launchOptions: { args },
});

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  workers: 4,
  reporter: "line",
  timeout: 20_000,
  use: {
    baseURL: "http://localhost:3100",
    locale: "en-US",
    actionTimeout: 8_000,
  },
  webServer: {
    command: "npm run start -- -p 3100",
    url: "http://localhost:3100/en",
    reuseExistingServer: false,
  },
  projects: [
    {
      name: "main",
      testIgnore: ["**/*.no3d.spec.ts", "**/*.alone.spec.ts"],
      use: chrome(["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]),
    },
    {
      name: "no3d",
      testMatch: "**/*.no3d.spec.ts",
      use: chrome(["--disable-3d-apis"]),
    },
    {
      // Timing tests, which need the computer to themselves.
      name: "alone",
      testMatch: "**/*.alone.spec.ts",
      dependencies: ["main", "no3d"],
      use: chrome(["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]),
    },
  ],
});
