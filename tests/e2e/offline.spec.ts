import { execFileSync, spawn, type ChildProcess } from "node:child_process";
import { constants } from "node:fs";
import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { clickMove, shown } from "./helpers";

const BASE_PATH = process.env.BASE_PATH ?? "/chesslab";
const LIVE = process.env.SITE_URL;

interface Site {
  url: string;
  stop: (page: Page) => Promise<void>;
}

const running = new Set<ChildProcess>();

async function serve(port: number, directory = "out"): Promise<ChildProcess> {
  const server = spawn(process.execPath, ["scripts/preview-pages.mjs"], {
    env: { ...process.env, PORT: String(port), BASE_PATH, OUT_DIR: directory },
    stdio: ["ignore", "pipe", "inherit"],
  });
  running.add(server);
  await new Promise((resolve) => server.stdout?.once("data", resolve));
  return server;
}

async function shutDown(server: ChildProcess) {
  running.delete(server);
  const closed = new Promise((resolve) => server.once("exit", resolve));
  server.kill("SIGKILL");
  await closed;
}

async function open(port: number): Promise<Site> {
  if (LIVE) {
    return { url: LIVE, stop: (page) => page.context().setOffline(true) };
  }
  const server = await serve(port);
  return {
    url: `http://localhost:${port}${BASE_PATH}/`,
    stop: () => shutDown(server),
  };
}

const coreSaved = (page: Page) =>
  expect(
    page.getByText("engine Lite và cây khai cuộc đã dùng được"),
  ).toBeVisible({ timeout: 20_000 });

const allSaved = (page: Page) =>
  expect(page.getByText("Đã tải đủ, dùng được khi không có mạng")).toBeVisible({
    timeout: 30_000,
  });

test.afterEach(async () => {
  await Promise.all([...running].map(shutDown));
});

test("the browser can install the site as an app", async ({ page, baseURL }) => {
  await page.goto("./");
  const session = await page.context().newCDPSession(page);
  const { url, errors } = await session.send("Page.getAppManifest");
  expect(errors).toEqual([]);
  expect(url).toBe(new URL("manifest.webmanifest", baseURL).href);
  const { installabilityErrors } = await session.send(
    "Page.getInstallabilityErrors",
  );
  expect(
    installabilityErrors.filter(({ errorId }) => errorId !== "in-incognito"),
  ).toEqual([]);
});

test("every main page works without a network", async ({ page }) => {
  const site = await open(3211);
  await page.goto(site.url);
  await coreSaved(page);
  await site.stop(page);

  await page.goto(`${site.url}analysis/`);
  expect(await page.evaluate(() => crossOriginIsolated)).toBe(true);
  await clickMove(page, "e2", "e4");
  await expect(shown(page, "move-feedback")).toContainText("e4");
  await expect(page.getByText(/Độ sâu \d+\/\d+/)).toBeVisible();

  await page.getByRole("link", { name: "Khai cuộc" }).click();
  await expect(page).toHaveURL(/\/openings\/$/);
  await page
    .getByRole("textbox", { name: /Tìm khai cuộc|Nhập nước đi/ })
    .first()
    .fill("e4 c5");
  await expect(page.getByText(/Sicilia/).first()).toBeVisible();

  await page.getByRole("link", { name: "Nghiên cứu" }).click();
  const title = `Offline ${Date.now()}`;
  await page.getByRole("textbox", { name: "Tên nghiên cứu mới" }).fill(title);
  await page.getByRole("button", { name: "Tạo", exact: true }).click();
  await expect(page).toHaveURL(/\/study\/open\/\?id=/);
  await clickMove(page, "d2", "d4");
  await expect(
    page.getByRole("status").filter({ visible: true }).first(),
  ).toHaveText("Đã lưu");
  await page.reload();
  await expect(shown(page, "move-tree")).toContainText("d4");

  await page.goto(`${site.url}repertoire`);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Repertoire",
  );

  await page.goto(`${site.url}openings/bird-opening/`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Trang này chưa có trong máy",
  );
});

test("downloaded opening articles work without a network", async ({ page }) => {
  const site = await open(3212);
  await page.goto(site.url);
  await coreSaved(page);
  await page
    .getByRole("button", { name: /Tải thêm bài viết khai cuộc/ })
    .click();
  await allSaved(page);
  await site.stop(page);

  await page.goto(site.url);
  await allSaved(page);
  await page.getByRole("link", { name: /Caro-Kann Defense/ }).first().click();
  await expect(page).toHaveURL(/\/openings\/caro-kann\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Caro-Kann",
  );
  await page.goto(`${site.url}openings/bird-opening`);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Bird");
});

test("a new version replaces the saved one", async ({ context }) => {
  test.skip(LIVE !== undefined, "needs two versions of the site");
  const port = 3213;
  const url = `http://localhost:${port}${BASE_PATH}/`;
  const directory = await mkdtemp(join(tmpdir(), "chesslab-"));
  try {
    await cp("out", directory, {
      recursive: true,
      mode: constants.COPYFILE_FICLONE,
    });
    const home = join(directory, "index.html");
    const html = await readFile(home, "utf8");
    await writeFile(
      home,
      html.replace("<title>ChessLab</title>", "<title>ChessLab mới</title>"),
    );
    execFileSync(process.execPath, ["scripts/offline-files.mjs", directory], {
      env: { ...process.env, BASE_PATH },
    });
    const { version } = JSON.parse(
      await readFile(join(directory, "offline.json"), "utf8"),
    );

    const first = await serve(port);
    const page = await context.newPage();
    await page.goto(url);
    await coreSaved(page);
    await page
      .getByRole("button", { name: /Tải thêm bài viết khai cuộc/ })
      .click();
    await allSaved(page);
    await shutDown(first);

    const second = await serve(port, directory);
    await page.goto(url);
    await allSaved(page);
    await page.close();
    await shutDown(second);

    const later = await context.newPage();
    await later.goto(`${url}openings/caro-kann/`);
    await expect(later.getByRole("heading", { level: 1 })).toContainText(
      "Caro-Kann",
    );
    await expect
      .poll(() => later.evaluate(() => caches.keys()))
      .toEqual(
        expect.arrayContaining([
          `chesslab-core-${version}`,
          `chesslab-openings-${version}`,
        ]),
      );
    await expect
      .poll(() => later.evaluate(async () => (await caches.keys()).length))
      .toBe(3);
    const saved = await later.evaluate(
      async ([path, cacheName]) =>
        (await caches.match(path, { cacheName }))?.text(),
      [`${BASE_PATH}/`, `chesslab-core-${version}`] as const,
    );
    expect(saved).toContain("<title>ChessLab mới</title>");
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
