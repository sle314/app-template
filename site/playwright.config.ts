import { defineConfig, devices } from "@playwright/test";

// Runs against a production build (`pnpm e2e:build` first).
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  // CI's runner has 4 cores, of which Playwright would take half.
  workers: process.env.CI ? 4 : undefined,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: "http://localhost:3100",
    // Not UTC, and with daylight saving, so a test that only passes in UTC fails here too.
    timezoneId: "Europe/Berlin",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    // Only the tests where browsers differ, so CI stays quick.
    { name: "firefox", use: { ...devices["Desktop Firefox"] }, grep: /@cross-browser/ },
    { name: "webkit", use: { ...devices["Desktop Safari"] }, grep: /@cross-browser/ },
  ],
  webServer: {
    command: "pnpm start --port 3100",
    url: "http://localhost:3100",
    // Never test a server left running from an older build.
    reuseExistingServer: false,
    // Sign-in stays off even when .env.local holds its keys: Next keeps a variable already in the
    // environment, even an empty one, over .env.local, and an empty one counts as unset.
    env: { BETTER_AUTH_SECRET: "", GOOGLE_CLIENT_ID: "", GOOGLE_CLIENT_SECRET: "" },
  },
});
