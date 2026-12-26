import { defineConfig, devices } from "@playwright/test";
import { APP_PORT, STORE_PORT, STORE_URL } from "./e2e/ports";

const baseURL = `http://localhost:${APP_PORT}`;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  reporter: "list",
  use: {
    baseURL,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], channel: "chrome" } },
    { name: "mobile", use: { ...devices["Pixel 7"], channel: "chrome" } },
  ],
  webServer: [
    {
      command: "node e2e/store/server.mjs",
      url: `${STORE_URL}/health`,
      reuseExistingServer: false,
      env: { STORE_PORT: String(STORE_PORT) },
    },
    {
      command: `npm run build && npm run start -- --port ${APP_PORT}`,
      url: `${baseURL}/login`,
      timeout: 240_000,
      reuseExistingServer: false,
      env: {
        NEXT_DIST_DIR: ".next-e2e",
        BETTER_AUTH_URL: baseURL,
        BETTER_AUTH_SECRET: "e2e-only-secret-not-used-anywhere-else-0123456789",
        DATABASE_POOL_MAX: "1",
        ALLOW_PRIVATE_PRODUCT_HOSTS: "true",
      },
    },
  ],
});
