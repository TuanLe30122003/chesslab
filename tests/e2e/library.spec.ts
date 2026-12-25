import { expect, test } from "@playwright/test";
import { AFTER_E4, clickMove, drag, expectPlacement, shown } from "./helpers";

test("a study saves itself and survives a reload", async ({ page }) => {
  const title = `Thử nghiệm ${Date.now()}`;
  await page.goto("./study");
  await page.getByRole("textbox", { name: "Tên nghiên cứu mới" }).fill(title);
  await page.getByRole("button", { name: "Tạo", exact: true }).click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();

  await clickMove(page, "e2", "e4");
  await clickMove(page, "e7", "e5");
  await page.keyboard.press("ArrowLeft");
  await clickMove(page, "c7", "c5");
  await drag(page, "g1", "f3", "right");
  await page.getByRole("tab", { name: "Ghi chú" }).click();
  await page.getByLabel("Ghi chú cho nước đi").fill("Đen chọn thế bất đối xứng");
  await page.getByRole("tab", { name: "Nhánh" }).click();
  await page.getByLabel("Lưu nhánh đang xem").fill("Hướng Sicilia");
  await page.getByRole("button", { name: "Lưu", exact: true }).last().click();
  await expect(page.getByRole("status").filter({ visible: true }).first()).toHaveText("Đã lưu");

  await page.reload();
  const tree = shown(page, "move-tree");
  await expect(tree).toContainText("e5");
  await expect(tree).toContainText("c5");
  await expect(tree).toContainText("Đen chọn thế bất đối xứng");
  await page.keyboard.press("Home");
  await page.getByRole("tab", { name: "Nhánh" }).click();
  await page.getByRole("button", { name: /Hướng Sicilia 1\. e4 c5/ }).click();
  await expectPlacement(
    page,
    "rnbqkbnr/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/RNBQKBNR",
  );

  await page.goto("./study");
  await page.getByRole("button", { name: `Xóa ${title}` }).click();
  await page.getByRole("button", { name: "Xóa nghiên cứu" }).click();
  await expect(page.getByRole("link", { name: new RegExp(title) })).toBeHidden();
});

test("a second tab cannot overwrite newer study changes", async ({
  page,
  context,
}) => {
  await page.goto("./study");
  await page.getByRole("textbox", { name: "Tên nghiên cứu mới" }).fill(`Hai tab ${Date.now()}`);
  await page.getByRole("button", { name: "Tạo", exact: true }).click();
  await expect(shown(page, "board")).toBeVisible();
  const other = await context.newPage();
  await other.goto(page.url());
  await expect(shown(other, "board")).toBeVisible();

  await clickMove(page, "e2", "e4");
  await expect(page.getByRole("status").filter({ visible: true }).first()).toHaveText("Đã lưu");
  await clickMove(other, "d2", "d4");
  await expect(other.getByRole("status").filter({ visible: true }).first()).toContainText(
    "đã đổi ở nơi khác",
  );
  await page.reload();
  await expectPlacement(page, AFTER_E4);
});

test("a repertoire keeps lines, progress and key moves", async ({ page }) => {
  await page.goto("./openings?q=e4+c6+d4+d5+e5+Bf5&side=black");
  await expect(shown(page, "opening-title")).toContainText("Advance");
  await page.getByRole("button", { name: "Lưu", exact: true }).click();
  const dialog = page.getByRole("dialog");
  const title = `Caro ${Date.now()}`;
  await dialog.getByLabel("Tên", { exact: true }).fill(title);
  await expect(dialog.getByLabel("Repertoire", { exact: true })).toContainText(
    /Đen/,
  );
  await dialog.getByRole("button", { name: "Lưu vào repertoire" }).click();
  await expect(page.getByText("Đã lưu vào repertoire")).toBeVisible();

  await page.goto("./repertoire");
  await page.getByRole("textbox", { name: "Tìm trong repertoire" }).fill(title);
  const detail = shown(page, "entry-detail");
  await expect(detail).toContainText(title);
  await detail.getByLabel("Đã học").click();
  await detail.getByRole("button", { name: "Yêu thích" }).click();
  await detail.getByRole("button", { name: "Cần nhớ nước Bf5" }).click();
  const mark = title.slice(-6);
  await detail.getByLabel("Ghi chú").fill(`Đưa Tượng ra trước khi đi e6 ${mark}`);
  await page.waitForTimeout(1200);

  await page.reload();
  await page.getByRole("textbox", { name: "Tìm trong repertoire" }).fill(`tuong ra truoc ${mark}`);
  await expect(detail).toContainText(title);
  await expect(detail.getByLabel("Đã học")).toBeChecked();
  await expect(
    detail.getByRole("button", { name: "Cần nhớ nước Bf5" }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(
    detail.getByRole("button", { name: "Yêu thích" }),
  ).toHaveAttribute("aria-pressed", "true");
  await detail.getByRole("button", { name: "Xóa khỏi repertoire" }).click();
  await page.getByRole("button", { name: "Xóa mục này" }).click();
  await expect(page.getByText("Không có mục nào khớp.")).toBeVisible();
});
