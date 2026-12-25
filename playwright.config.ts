import { defineConfig } from "@playwright/test";

const PORT = 3100;
const DATABASE_URL =
  process.env.TEST_DATABASE_URL ??
  "postgresql://chesslab:chesslab@127.0.0.1:5463/chesslab_test";

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 45_000,
  expect: { timeout: 15_000 },
  fullyParallel: true,
  workers: 4,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: "chrome",
    viewport: { width: 1440, height: 900 },
    trace: "retain-on-failure",
  },
  projects: [
    { name: "features", testIgnore: [/smoothness/, /pages/, /offline/] },
    {
      name: "performance",
      testMatch: /smoothness/,
      dependencies: ["features"],
    },
  ],
  webServer: {
    command: `npx prisma migrate deploy && npx next start -H localhost -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    env: { DATABASE_URL },
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
