import { expect, type Page } from "@playwright/test";

const ANIMATION = 250;
const CLICKS_IGNORED_AFTER_DROP = 60;

export const shown = (page: Page, testId: string) =>
  page.getByTestId(testId).filter({ visible: true });

export const board = (page: Page) => shown(page, "board");

export const placement = async (page: Page) =>
  (await board(page).getAttribute("data-fen"))?.split(" ")[0];

export async function expectPlacement(page: Page, expected: string) {
  await expect
    .poll(() => placement(page), { message: "placement" })
    .toBe(expected);
}

export async function squareCenter(page: Page, square: string, flipped = false) {
  const box = await board(page).boundingBox();
  if (!box) throw new Error("Không thấy bàn cờ");
  const file = square.charCodeAt(0) - 97;
  const rank = Number(square[1]) - 1;
  const column = flipped ? 7 - file : file;
  const row = flipped ? rank : 7 - rank;
  return {
    x: box.x + ((column + 0.5) * box.width) / 8,
    y: box.y + ((row + 0.5) * box.height) / 8,
  };
}

export async function clickMove(page: Page, from: string, to: string) {
  const start = await squareCenter(page, from);
  const end = await squareCenter(page, to);
  await page.mouse.click(start.x, start.y);
  await page.mouse.click(end.x, end.y);
}

export async function drag(
  page: Page,
  from: string,
  to: string,
  button: "left" | "right" = "left",
) {
  await page.waitForTimeout(ANIMATION);
  const start = await squareCenter(page, from);
  const end = await squareCenter(page, to);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down({ button });
  await page.mouse.move(end.x, end.y, { steps: 12 });
  await page.mouse.up({ button });
  await page.waitForTimeout(CLICKS_IGNORED_AFTER_DROP);
}

export const AFTER_E4 = "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR";
export const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR";
