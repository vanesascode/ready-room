import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vitest/config";

import serverAddress from "../server-address.json" with { type: "json" };

export default defineConfig({
  plugins: [vue()],
  server: {
    host: "127.0.0.1",
    port: 5173,
    proxy: {
      "/api": `http://${serverAddress.apiHost}:${serverAddress.apiPort}`,
    },
  },
  test: { environment: "jsdom", setupFiles: ["./src/testSetup.ts"] },
});
