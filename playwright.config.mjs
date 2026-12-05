import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/browser",
  workers: 1,
  timeout: 45000,
  use: {
    baseURL: "http://127.0.0.1:4397",
    viewport: { width: 1440, height: 1000 },
    channel:
      process.env.PLAYWRIGHT_CHANNEL ||
      (process.platform === "win32" ? "msedge" : undefined),
    screenshot: "only-on-failure",
  },
  webServer: {
    command: "node server/index.mjs",
    url: "http://127.0.0.1:4397",
    reuseExistingServer: false,
    env: {
      HOST: "127.0.0.1",
      PORT: "4397",
      NODE_ENV: "test",
      XAI_API_KEY: "",
      OPENAI_API_KEY: "",
      COMPAT_API_KEY: "",
      TEXT_PROVIDER: "xai",
      IMAGE_PROVIDER: "xai",
      ENABLE_MOCK: "true",
    },
  },
});
