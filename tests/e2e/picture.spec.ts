import { expect, test, type Page } from "@playwright/test";
import type { PinnedGame } from "../../src/lib/live-card/pinned-game";
import type { CardMessage } from "../../src/lib/native-app";
import { board, clickMove, placement, START } from "./helpers";

const RUY_LOPEZ = "r1bqkbnr/pppp1ppp/2n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R";
const ENDGAME = "8/5k2/8/3R4/8/8/6r1/3K4";

async function photograph(page: Page, path: string) {
  await page.goto(`./analysis?${path}`);
  await expect(board(page)).toBeVisible();
  await expect(board(page)).not.toHaveAttribute("data-fen", /pppppppp\/8\/8\/8/);
  await page.waitForTimeout(500);
  const picture = await page.screenshot();
  await forgetGame(page);
  return picture;
}

const pick = (page: Page, buffer: Buffer) =>
  page
    .getByLabel("Ảnh bàn cờ")
    .setInputFiles({ name: "board.png", mimeType: "image/png", buffer });

const forgetGame = (page: Page) =>
  page.evaluate(() => localStorage.removeItem("chesslab-analysis"));

const lastMove = (page: Page) =>
  page.locator("main button[aria-current=step]").filter({ visible: true });

async function openImport(page: Page) {
  await page.goto("./analysis?fen=8/8/8/4k3/8/8/4K3/8 w - - 0 1");
  await page.getByRole("button", { name: /^Nhập$/ }).click();
}

const paste = (page: Page, picture: Buffer) =>
  page.evaluate((bytes) => {
    const data = new DataTransfer();
    data.items.add(
      new File([Uint8Array.from(atob(bytes), (c) => c.charCodeAt(0))], "a.png", {
        type: "image/png",
      }),
    );
    window.dispatchEvent(
      new ClipboardEvent("paste", { clipboardData: data, cancelable: true }),
    );
  }, picture.toString("base64"));

interface CardWindow extends Window {
  cardGame?: PinnedGame;
  chesslabCatchUp?: () => Promise<string>;
  webkit: {
    messageHandlers: {
      chesslab: { postMessage: (text: string) => Promise<unknown> };
    };
  };
}

test("reads a position from a picture after a last look", async ({ page }) => {
  const picture = await photograph(page, "moves=e4 e5 Nf3 Nc6 Bb5&side=white");
  await openImport(page);
  await pick(page, picture);

  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("Thế cờ trong ảnh")).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Đen đi" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await dialog.getByRole("button", { name: "Mở thế cờ này" }).click();
  await expect.poll(() => placement(page)).toBe(RUY_LOPEZ);
  await expect(board(page)).toHaveAttribute("data-fen", / b KQkq /);
});

test("keeps the board the way round it was in the picture", async ({ page }) => {
  const picture = await photograph(page, "moves=e4 c5 Nf3 d6&side=black");
  await openImport(page);
  await pick(page, picture);
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("button", { name: "Trắng đi" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await dialog.getByRole("button", { name: "Mở thế cờ này" }).click();
  await expect
    .poll(() => placement(page))
    .toBe("rnbqkbnr/pp2pppp/3p4/2p5/4P3/5N2/PPPP1PPP/RNBQKB1R");
  const topOf = async (square: string) =>
    (await board(page).locator(`[data-square=${square}]`).boundingBox())!.y;
  expect(await topOf("a1")).toBeLessThan(await topOf("a8"));
});

test("a misread square can be corrected before opening", async ({ page }) => {
  const picture = await photograph(page, "moves=e4 e5 Nf3 Nc6 Bb5&side=white");
  await openImport(page);
  await pick(page, picture);
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "b5: Tượng trắng" }).click();
  await dialog.getByRole("button", { name: "Bỏ trống" }).click();
  await dialog.getByRole("button", { name: "c4: trống" }).click();
  await dialog.getByRole("button", { name: "Tượng trắng", exact: true }).click();
  await dialog.getByRole("button", { name: "Mở thế cờ này" }).click();
  await expect
    .poll(() => placement(page))
    .toBe("r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R");
});

test("says so when a picture has no board", async ({ page }) => {
  await page.goto("./study");
  const picture = await page.screenshot();
  await openImport(page);
  await pick(page, picture);
  await expect(page.getByRole("alert")).toHaveText(
    "Không thấy bàn cờ trong ảnh này.",
  );
});

test("a pasted screenshot opens from any page with its moves", async ({
  page,
}) => {
  const picture = await photograph(page, "moves=e4 e5 Nf3 Nc6 Bb5&side=white");
  await page.goto("./study");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.waitForTimeout(500);
  await paste(page, picture);
  await expect(page).toHaveURL(/analysis/);
  await expect.poll(() => placement(page)).toBe(RUY_LOPEZ);
  await expect(
    page.getByText("Đã ghi 1. e4 e5 2. Nf3 Nc6 3. Bb5"),
  ).toBeVisible();
  await expect(lastMove(page)).toContainText("Bb5");
  await page.reload();
  await expect.poll(() => placement(page)).toBe(RUY_LOPEZ);
  await expect(lastMove(page)).toContainText("Bb5");
});

test("the turn can be swapped when the moves are not known", async ({
  page,
}) => {
  await page.goto(`./analysis?fen=${ENDGAME} w - - 0 1`);
  await expect.poll(() => placement(page)).toBe(ENDGAME);
  await clickMove(page, "d5", "h5");
  await page.waitForTimeout(700);
  const picture = await page.screenshot();
  await forgetGame(page);
  await page.goto("./study");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.waitForTimeout(500);
  await paste(page, picture);
  await expect(page.getByText("Đã đọc từ ảnh: Đen đi")).toBeVisible();
  await expect(board(page)).toHaveAttribute("data-fen", / b - /);
  await page.getByRole("button", { name: "Đổi thành Trắng đi" }).click();
  await expect(board(page)).toHaveAttribute("data-fen", / w - /);
});

test.describe("in the iPhone app", () => {
  test.use({ serviceWorkers: "block" });

  test("screenshots taken during a game become its moves", async ({ page }) => {
    const pictures: Buffer[] = [];
    for (const sans of [
      "e4 e5",
      "e4 e5 Nf3 Nc6",
      "e4 e5 Nf3 Nc6 Bb5 a6",
      "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6",
    ]) {
      pictures.push(await photograph(page, `moves=${sans}&side=white`));
    }
    const waiting: Buffer[] = [];
    await page.addInitScript(() => {
      (window as unknown as { webkit: unknown }).webkit = {
        messageHandlers: {
          chesslab: { postMessage: async () => ({ pinned: false, ply: null }) },
        },
      };
    });
    await page.route("**/__picture", (route) => {
      const body = waiting.shift();
      return body
        ? route.fulfill({ body, contentType: "image/png" })
        : route.fulfill({ status: 204 });
    });

    await page.goto("./study");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.waitForTimeout(500);
    await expect(page).toHaveURL(/study/);

    waiting.push(...pictures.slice(0, 3));
    await page.evaluate(() =>
      window.dispatchEvent(new Event("chesslab-picture")),
    );
    await expect(page.getByText("Đã ghi 6 nước từ 3 ảnh")).toBeVisible();
    await expect(page).toHaveURL(/analysis/);
    await expect(lastMove(page)).toContainText("a6");

    waiting.push(pictures[3]);
    await page.goto("./repertoire");
    await expect(page.getByText("Đã ghi 4. Ba4 Nf6")).toBeVisible();
    await expect(page).toHaveURL(/analysis/);
    await expect(lastMove(page)).toContainText("Nf6");
    await page.keyboard.press("Home");
    await expect.poll(() => placement(page)).toBe(START);
  });

  test("the pinned card catches up without the board being touched", async ({
    page,
  }) => {
    const pictures = [
      await photograph(page, "moves=e4 e5&side=white"),
      await photograph(page, "moves=e4 e5 Nf3 Nc6&side=white"),
    ];
    const waiting = [pictures[0]];
    await page.addInitScript(() => {
      const target = window as unknown as CardWindow;
      target.webkit = {
        messageHandlers: {
          chesslab: {
            postMessage: async (text) => {
              const message = JSON.parse(text) as CardMessage;
              if ("game" in message) target.cardGame = message.game;
              return { pinned: true, ply: target.cardGame?.ply ?? null };
            },
          },
        },
      };
    });
    await page.route("**/__picture", (route) => {
      const body = waiting.shift();
      return body
        ? route.fulfill({ body, contentType: "image/png" })
        : route.fulfill({ status: 204 });
    });
    const catchUp = () =>
      page.evaluate(async () => {
        const target = window as unknown as CardWindow;
        const outcome = await target.chesslabCatchUp?.();
        const game = target.cardGame;
        return { outcome, ply: game?.ply, ...game?.positions[game.ply] };
      });

    await page.goto("./analysis");
    await expect(page.getByText("Đã ghi 1. e4 e5")).toBeVisible();
    expect(await catchUp()).toMatchObject({ outcome: "none", ply: 2 });
    waiting.push(pictures[1]);
    expect(await catchUp()).toMatchObject({
      outcome: "read",
      ply: 4,
      move: expect.stringMatching(/^2\.\.\. Nc6/),
      score: expect.stringMatching(/^[+−]?\d/),
      best: expect.stringMatching(/^3\. /),
      bestFrom: expect.stringMatching(/^[a-h][1-8]$/),
    });

    await page.getByRole("link", { name: "Khai cuộc" }).first().click();
    await expect(page).toHaveURL(/openings/);
    await expect
      .poll(() =>
        page.evaluate(
          () => typeof (window as unknown as CardWindow).chesslabCatchUp,
        ),
      )
      .toBe("undefined");
  });
});
