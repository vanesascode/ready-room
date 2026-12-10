import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";

const local = process.env.LOCALAPPDATA + "/ms-playwright/chromium-1234/chrome-win64/chrome.exe";
export default defineConfig({
  testDir: "e2e",
  use: {
    baseURL: "http://127.0.0.1:5173",
    launchOptions: existsSync(local) ? { executablePath: local } : {},
  },
  webServer: { command: "npx vite --host 127.0.0.1 --port 5173", url: "http://127.0.0.1:5173", reuseExistingServer: true },
});
