import { expect, test } from "@playwright/test";
import { AFTER_E4, drag, expectPlacement, shown, START } from "./helpers";

test.beforeEach(async ({ page }) => {
  await page.goto("./openings");
  await expect(shown(page, "opening-tree")).toBeVisible();
});

const search = "Tìm khai cuộc theo tên, mã ECO, nước đi, FEN hoặc PGN";

test("typing the first moves drives the board and the results", async ({
  page,
}) => {
  await page.getByLabel(search).pressSequentially("e4 e5 Nf3 Nc6 Bb5", {
    delay: 20,
  });
  await expect(shown(page, "opening-title")).toContainText("Ruy Lopez");
  await expect(shown(page, "opening-results")).toContainText(
    "Berlin Defense",
  );
  await page.getByLabel(search).fill("e4 e5 Ke3");
  await expect(page.getByText("Ke3 không hợp lệ")).toBeVisible();
});

test("finds openings by Vietnamese name, ECO and FEN", async ({ page }) => {
  await page.getByLabel(search).fill("phong thu phap");
  await expect(shown(page, "opening-results")).toContainText(
    "French Defense",
  );
  await page.getByLabel(search).fill("E97");
  await expect(shown(page, "opening-results")).toContainText(
    "King's Indian Defense",
  );
  await page.getByLabel(search).fill(`${AFTER_E4} b KQkq - 0 1`);
  await expectPlacement(page, AFTER_E4);
  await expect(shown(page, "opening-title")).toContainText("King's Pawn");
});

test("the tree expands, collapses and moves the board", async ({ page }) => {
  const tree = shown(page, "opening-tree");
  await tree.getByRole("button", { name: "Mở rộng e4" }).click();
  await tree.getByRole("button", { name: /c5 Sicilian/ }).click();
  await expect(shown(page, "opening-title")).toContainText(
    "Sicilian Defense",
  );
  await tree.getByRole("button", { name: "Thu gọn e4" }).click();
  await expect(tree.getByRole("button", { name: /c5 Sicilian/ })).toBeHidden();
  await page.keyboard.press("Home");
  await expectPlacement(page, START);
  await drag(page, "e2", "e4");
  await expectPlacement(page, AFTER_E4);
});

test("says that game statistics are unavailable", async ({ page }) => {
  await expect(
    page.getByText("Thống kê ván đấu chưa khả dụng."),
  ).toBeVisible();
});

test("an opening page covers all three phases", async ({ page }) => {
  await page.goto("./openings/caro-kann");
  for (const name of ["Khai cuộc", "Trung cuộc", "Tàn cuộc"]) {
    await expect(
      page.getByRole("heading", { level: 2, name, exact: true }),
    ).toBeVisible();
  }
  await expect(page.getByText("Kế hoạch của Trắng")).toBeVisible();
  await expect(page.getByText("Kế hoạch của Đen")).toBeVisible();
  await page.goto("./openings/khong-co-that");
  await expect(page.getByText("404")).toBeVisible();
});
