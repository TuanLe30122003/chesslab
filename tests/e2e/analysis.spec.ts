import { expect, test } from "@playwright/test";
import {
  AFTER_E4,
  clickMove,
  drag,
  expectPlacement,
  shown,
  squareCenter,
  START,
} from "./helpers";

test.beforeEach(async ({ page }) => {
  await page.goto("./analysis");
  await expect(shown(page, "board")).toBeVisible();
});

test("grades each move for both sides", async ({ page }) => {
  await clickMove(page, "f2", "f3");
  await clickMove(page, "e7", "e5");
  await clickMove(page, "g2", "g4");
  const feedback = shown(page, "move-feedback");
  await expect(feedback).toHaveAttribute("data-verdict", "blunder");
  await expect(feedback).toContainText("→");
  const bar = await page.getByRole("meter").boundingBox();
  const boardBox = await shown(page, "board").boundingBox();
  expect(Math.abs((bar?.height ?? 0) - (boardBox?.height ?? 1))).toBeLessThan(2);
  await clickMove(page, "a7", "a6");
  await expect(feedback).toContainText("a6");
  await expect(feedback).toHaveAttribute("data-verdict", /mistake|blunder/);
  await expect(feedback).toContainText("Tốt nhất là Qh4#");
});

test("a new variation keeps the old one", async ({ page }) => {
  await drag(page, "e2", "e4");
  await clickMove(page, "e7", "e5");
  await page.keyboard.press("ArrowLeft");
  await clickMove(page, "c7", "c5");
  const tree = shown(page, "move-tree");
  await expect(tree).toContainText("e5");
  await expect(tree).toContainText("c5");
  await expect(page.getByText("Đang ở nhánh phụ")).toBeVisible();
  await page.keyboard.press("m");
  await expectPlacement(page, AFTER_E4);
  await page.getByRole("button", { name: /Hoàn tác/ }).click();
  await expect(tree).not.toContainText("c5");
  await page.getByRole("button", { name: /Làm lại/ }).click();
  await expect(tree).toContainText("c5");
});

test("rejects illegal moves", async ({ page }) => {
  await drag(page, "e2", "e5");
  await expectPlacement(page, START);
});

test("imports a position and promotes to a chosen piece", async ({ page }) => {
  await page.getByRole("button", { name: "Nhập" }).click();
  await page.getByLabel("FEN, PGN hoặc nước đi").fill("8/P6k/8/8/8/8/7K/8 w - - 0 1");
  await page.getByRole("button", { name: "Nhập vào bàn cờ" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expectPlacement(page, "8/P6k/8/8/8/8/7K/8");
  await clickMove(page, "a7", "a8");
  await page
    .getByLabel("Chọn quân phong cấp")
    .getByRole("button", { name: "Mã" })
    .click();
  await expectPlacement(page, "N7/7k/8/8/8/8/7K/8");
});

test("round-trips PGN with variations and comments", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const pgn = "1. e4 e5 (1... c5 {Sicilia} 2. Nf3) 2. Nf3 Nc6 *";
  await page.getByRole("button", { name: "Nhập" }).click();
  await page.getByLabel("FEN, PGN hoặc nước đi").fill(pgn);
  await page.getByRole("button", { name: "Nhập vào bàn cờ" }).click();
  await expect(shown(page, "move-tree")).toContainText("Sicilia");
  await page.getByRole("button", { name: "Xuất" }).click();
  await page.getByRole("menuitem", { name: "Sao chép PGN" }).click();
  await expect(page.getByText("Đã sao chép PGN")).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain("(1... c5 { Sicilia } 2. Nf3)");
});

test("keeps the analysis after a reload", async ({ page }) => {
  await clickMove(page, "e2", "e4");
  await expectPlacement(page, AFTER_E4);
  await page.waitForTimeout(700);
  await page.reload();
  await expectPlacement(page, AFTER_E4);
});

test("a move survives leaving right after it is played", async ({ page }) => {
  await clickMove(page, "e2", "e4");
  await expect(shown(page, "move-tree")).toContainText("e4");
  await page.reload();
  await expect(shown(page, "move-tree")).toContainText("e4");
});

test("the engine can be switched off", async ({ page }) => {
  await expect(page.getByText(/Độ sâu \d+\/\d+/)).toBeVisible();
  await page.getByLabel("Bật Stockfish").click();
  await expect(page.getByText(/Độ sâu \d+\/\d+/)).toBeHidden();
});

test("an Elo level changes the suggested move but not the score", async ({
  page,
}) => {
  const caption = page.getByTestId("engine-caption");
  const badge = page.getByRole("region", { name: "Stockfish" }).locator("header");
  await expect(caption).toContainText("Độ sâu 18/18");
  const score = (await badge.innerText()).split("\n")[0];
  await expect(page.getByTestId("level-pick")).toBeHidden();

  await page.getByRole("button", { name: "Cài đặt engine" }).click();
  await page.getByRole("button", { name: "1400", exact: true }).click();
  await expect(page.getByTestId("engine-elo")).toHaveText("1400 Elo");
  await page.keyboard.press("Escape");
  const pick = page.getByTestId("level-pick");
  await expect(pick).toHaveAttribute("data-move", /^[a-h][1-8][a-h][1-8]$/);
  await expect(pick).toContainText("1400");
  await expect(caption).toContainText("Độ sâu 18/18");
  expect((await badge.innerText()).split("\n")[0]).toBe(score);

  const seen = new Set<string | null>();
  await expect
    .poll(async () => {
      seen.add(await pick.getAttribute("data-move"));
      const again = page.getByRole("button", { name: "Chọn lại" });
      if (await again.isEnabled()) await again.click();
      return [...seen].filter(Boolean).length;
    })
    .toBeGreaterThan(1);

  await page.reload();
  await expect(pick).toContainText("1400");
  await page.getByRole("button", { name: "Cài đặt engine" }).click();
  await page.getByRole("button", { name: "Tối đa", exact: true }).click();
  await expect(pick).toBeHidden();
});

test("lists the five best moves of the position on the board", async ({
  page,
}) => {
  await page.getByRole("tab", { name: "Top 5" }).click();
  const panel = shown(page, "top-moves");
  const rows = panel.getByRole("listitem").getByRole("button");
  await expect(panel).toHaveAttribute("data-complete", "true", {
    timeout: 30_000,
  });
  await expect(rows).toHaveCount(5);
  await expect(panel).toContainText("Đến lượt Trắng");
  await expect(rows.first()).toContainText("Nước tốt nhất");
  await expect(
    page.getByRole("list", { name: "Biến thể tốt nhất" }).getByRole("listitem"),
  ).toHaveCount(3);

  await rows.nth(1).click();
  await expect(panel).toContainText("Đến lượt Đen");
  await expect(panel).toHaveAttribute("data-complete", "true", {
    timeout: 30_000,
  });
  await expect(rows).toHaveCount(5);
  await expect(rows.first()).toContainText("1...");
});

test("shows fewer moves when the position has fewer", async ({ page }) => {
  await page.getByRole("button", { name: "Nhập" }).click();
  await page.getByLabel("FEN, PGN hoặc nước đi").fill("7k/8/8/8/8/8/r7/7K w - - 0 1");
  await page.getByRole("button", { name: "Nhập vào bàn cờ" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await page.getByRole("tab", { name: "Top 5" }).click();
  await expect(page.getByText("Thế cờ này chỉ có 1 nước hợp lệ.")).toBeVisible();
});

test("the top moves tab can switch the engine back on", async ({ page }) => {
  await page.getByLabel("Bật Stockfish").click();
  await page.getByRole("tab", { name: "Top 5" }).click();
  await page.getByRole("button", { name: "Bật Stockfish" }).click();
  await expect(shown(page, "top-moves")).toBeVisible();
});

test("a square answers to taps while a piece is still sliding onto it", async ({
  page,
}) => {
  for (const [from, to] of [
    ["e2", "e4"],
    ["d7", "d5"],
    ["e4", "e5"],
    ["d5", "d4"],
  ]) {
    await clickMove(page, from, to);
    await page.waitForTimeout(250);
  }
  const target = await squareCenter(page, "c3");
  const watching = page.evaluate(
    ({ x, y }) =>
      new Promise<{ sliding: number; squares: string[] }>((resolve) => {
        const squares = new Set<string>();
        const start = performance.now();
        let sliding = 0;
        const look = () => {
          const piece = [
            ...document.querySelectorAll('[data-piece][style*="transition"]'),
          ].find((element) => {
            const box = element.getBoundingClientRect();
            return (
              x > box.left && x < box.right && y > box.top && y < box.bottom
            );
          });
          if (piece) {
            sliding++;
            squares.add(
              document
                .elementFromPoint(x, y)
                ?.closest<HTMLElement>("[data-square]")?.dataset.square ?? "",
            );
          }
          if (performance.now() - start < 1500) requestAnimationFrame(look);
          else resolve({ sliding, squares: [...squares] });
        };
        look();
      }),
    target,
  );
  await clickMove(page, "c2", "c3");
  const { sliding, squares } = await watching;
  expect(sliding).toBeGreaterThan(0);
  expect(squares).toEqual(["c3"]);
});
