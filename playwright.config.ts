import { defineConfig, devices } from "@playwright/test";

const built = process.env.IGNITE_E2E_BUILD === "1";
const address = built ? "http://localhost:3178" : "http://localhost:3000";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: "list",
  use: {
    baseURL: built ? address : process.env.PLAYWRIGHT_TEST_BASE_URL ?? address,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: built ? "npm run start -- --hostname localhost --port 3178" : "npm run dev",
    url: address,
    reuseExistingServer: !built && !process.env.CI,
    timeout: 120_000,
  },
});
