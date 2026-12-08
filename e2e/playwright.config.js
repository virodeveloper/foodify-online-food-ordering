import { defineConfig, devices } from "@playwright/test";

/**
 * System tests run against a complete, running Foodify stack:
 *   local Docker:  npm test                       (http://localhost:8080)
 *   AWS:           BASE_URL=http://<public-ip> npm test
 * Admin credentials are the ones configured in the stack's .env file.
 */
export default defineConfig({
  testDir: "./tests",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [["list"], ["html", { outputFolder: "playwright-report", open: "never" }]],
  use: {
    baseURL: process.env.BASE_URL || "http://localhost:8080",
    screenshot: "on",
    trace: "retain-on-failure",
    viewport: { width: 1366, height: 850 },
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], viewport: { width: 1366, height: 850 } } }],
});
