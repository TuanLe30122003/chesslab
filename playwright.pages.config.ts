import { defineConfig } from "@playwright/test";
import base from "./playwright.config";

const PORT = 3200;
const BASE_PATH = process.env.BASE_PATH ?? "/chesslab";
const live = process.env.SITE_URL;
const url = live ?? `http://localhost:${PORT}${BASE_PATH}/`;

export default defineConfig({
  ...base,
  use: { ...base.use, baseURL: url },
  projects: [
    { name: "features", testIgnore: /smoothness/ },
    {
      name: "performance",
      testMatch: /smoothness/,
      dependencies: ["features"],
    },
  ],
  webServer: live
    ? undefined
    : {
        command: "node scripts/preview-pages.mjs",
        url,
        env: { PORT: String(PORT), BASE_PATH },
        reuseExistingServer: false,
        timeout: 30_000,
      },
});
