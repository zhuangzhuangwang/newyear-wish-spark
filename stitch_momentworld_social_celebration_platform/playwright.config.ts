import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { outputFolder: "playwright-report", open: "never" }]],
  outputDir: "test-results",
  use: {
    baseURL: "http://127.0.0.1:8787",
    timezoneId: "UTC",
    ...devices["Desktop Chrome"],
    // Reuse the installed Chrome on macOS; CI installs Playwright's Chromium build.
    ...(process.platform === "darwin" ? { channel: "chrome" as const } : {}),
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  webServer: {
    command: "npm run db:e2e && VITE_APP_ENV=development VITE_TURNSTILE_SITE_KEY= npm run build && npm run cf:e2e -- --port 8787 --var SESSION_SECRET:momentworld-e2e-only-secret-never-production",
    url: "http://127.0.0.1:8787/",
    reuseExistingServer: false,
    timeout: 120_000,
    stdout: "pipe",
    stderr: "pipe",
  },
});
