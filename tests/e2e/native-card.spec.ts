import { expect, test, type Page } from "@playwright/test";
import type { CardMessage } from "../../src/lib/native-app";
import type { PinnedGame } from "../../src/lib/live-card/pinned-game";
import { AFTER_E4, clickMove, expectPlacement, shown, START } from "./helpers";

interface AppWindow extends Window {
  appGame: PinnedGame | null;
  appRefuses: string | null;
  appKnocks: string[];
  webkit: unknown;
}

test.use({
  viewport: { width: 402, height: 874 },
  hasTouch: true,
  isMobile: true,
});

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const target = window as unknown as AppWindow;
    target.appGame = null;
    target.appRefuses = null;
    target.appKnocks = [];
    target.webkit = {
      messageHandlers: {
        chesslab: {
          postMessage: async (text: string) => {
            const message = JSON.parse(text) as
              | CardMessage
              | { type: "haptic"; strength: string };
            if (message.type === "haptic") {
              target.appKnocks.push(message.strength);
            }
            if (message.type === "pin") {
              if (target.appRefuses) throw new Error(target.appRefuses);
              target.appGame = message.game;
            }
            if (message.type === "update" && target.appGame) {
              target.appGame = message.game;
            }
            if (message.type === "unpin") target.appGame = null;
            return {
              pinned: target.appGame !== null,
              ply: target.appGame?.ply ?? null,
            };
          },
        },
      },
    };
  });
  await page.goto("./analysis");
  await expect(shown(page, "board")).toBeVisible();
});

const card = (page: Page) =>
  page.evaluate(() => {
    const { appGame } = window as unknown as AppWindow;
    return (
      appGame && {
        page: appGame.page,
        flipped: appGame.flipped,
        ply: appGame.ply,
        last: appGame.positions.length - 1,
        ...appGame.positions[appGame.ply],
      }
    );
  });

const tellSite = (page: Page, pinned: boolean, ply: number | null) =>
  page.evaluate(
    (detail) =>
      window.dispatchEvent(new CustomEvent("chesslab-card", { detail })),
    { pinned, ply },
  );

test("the app's card follows the board and the board follows the card", async ({
  page,
}) => {
  await Promise.all([
    expect(page.getByText("Đã ghim ván cờ")).toBeVisible(),
    page.getByRole("button", { name: "Ghim ván cờ" }).click(),
  ]);
  await expect(page.locator("iframe")).toHaveCount(0);
  await clickMove(page, "e2", "e4");
  await clickMove(page, "c7", "c5");
  await expect
    .poll(() => card(page))
    .toMatchObject({
      page: expect.stringMatching(/^\/analysis\/?$/),
      flipped: false,
      ply: 2,
      last: 2,
      move: expect.stringMatching(/^1\.\.\. c5/),
      score: expect.stringMatching(/^[+−]?\d/),
      from: "c7",
      to: "c5",
      opening: "B20 Sicilian Defense",
    });

  await tellSite(page, true, 1);
  await expectPlacement(page, AFTER_E4);
  await expect.poll(() => card(page)).toMatchObject({ ply: 1, last: 2 });
  await tellSite(page, true, 0);
  await expectPlacement(page, START);

  await tellSite(page, false, null);
  await expect(page.getByRole("button", { name: "Ghim ván cờ" })).toBeVisible();
  await expectPlacement(page, START);
});

test("unpinning and leaving the page both remove the app's card", async ({
  page,
}) => {
  await page.getByRole("button", { name: "Ghim ván cờ" }).click();
  await expect.poll(() => card(page)).not.toBeNull();
  await page.getByRole("button", { name: "Bỏ ghim" }).click();
  await expect.poll(() => card(page)).toBeNull();

  await page.getByRole("button", { name: "Ghim ván cờ" }).click();
  await expect.poll(() => card(page)).not.toBeNull();
  await page.getByRole("link", { name: "Khai cuộc" }).click();
  await expect(page).toHaveURL(/\/openings\/?$/);
  await expect.poll(() => card(page)).toBeNull();
});

test("the engine runs when iOS claims isolation without shared memory", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "crossOriginIsolated", { value: true });
    Object.defineProperty(window, "SharedArrayBuffer", { value: undefined });
  });
  await page.route("**/api/analysis/lookup", (route) => route.abort());
  await page.reload();
  await expect(page.getByText(/Độ sâu \d+\/\d+/)).toBeVisible();
  await page.getByRole("button", { name: "Cài đặt engine" }).click();
  await expect(page.getByText(/Đang dùng: .*1 luồng/)).toBeVisible();
});

test("says why the app could not show the card", async ({ page }) => {
  await page.evaluate(() => {
    (window as unknown as AppWindow).appRefuses = "Hãy bật trong Cài đặt";
  });
  await page.getByRole("button", { name: "Ghim ván cờ" }).click();
  await expect(page.getByText("Hãy bật trong Cài đặt")).toBeVisible();
  await expect(page.getByRole("button", { name: "Ghim ván cờ" })).toBeVisible();
});

test("the phone knocks lightly for a move and harder for a capture", async ({
  page,
}) => {
  await clickMove(page, "e2", "e4");
  await clickMove(page, "d7", "d5");
  await clickMove(page, "e4", "e5");
  await clickMove(page, "d5", "d4");
  await clickMove(page, "c2", "c3");
  await clickMove(page, "d4", "c3");
  await page.getByRole("button", { name: /Lùi một nước/ }).tap();
  await expect
    .poll(() =>
      page.evaluate(() => (window as unknown as AppWindow).appKnocks),
    )
    .toEqual(["light", "light", "light", "light", "light", "medium"]);
});
