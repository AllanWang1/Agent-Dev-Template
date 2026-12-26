import { defineConfig, devices } from "@playwright/test";
const baseURL = "http://127.0.0.1:3187";
export default defineConfig({
  testDir: "tests/e2e",
  forbidOnly: true,
  reporter: [["list"], ["./tooling/history.mjs"]],
  use: {
    baseURL,
    trace: "on",
    screenshot: "on",
    ...(process.env["USE_CHROME"] ? { channel: "chrome" } : {}),
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 5"] } },
  ],
  webServer: {
    env: { PLANNER_DATA_DIR: ".data/e2e" },
    command: "npm run start -- --hostname 127.0.0.1 --port 3187",
    url: baseURL,
  },
});
