import { expect, test } from "@playwright/test";
import { clickMove, shown } from "./helpers";

test("the static site unlocks the threaded engines", async ({ page }) => {
  await page.goto("./analysis/");
  await clickMove(page, "e2", "e4");
  await page.getByRole("button", { name: "Cài đặt engine" }).click();
  await expect(page.getByText(/Đang dùng: .*1 luồng/)).toBeVisible();
  await page
    .getByRole("button", { name: "Tải lại trang để bật đa luồng" })
    .click();
  await page.waitForFunction(() => crossOriginIsolated);
  await expect(shown(page, "move-tree")).toContainText("e4");
  await page.getByRole("button", { name: "Cài đặt engine" }).click();
  await expect(page.getByText(/Đang dùng: .*đa luồng \(2 luồng\)/)).toBeVisible();
  await expect(
    page.getByRole("link", { name: "giấy phép GPL-3.0" }),
  ).toHaveAttribute("href", /\/engine\/COPYING\.txt$/);
});

test("the static site still analyses without a service worker", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    baseURL,
    serviceWorkers: "block",
  });
  const page = await context.newPage();
  await page.goto("./analysis/");
  await clickMove(page, "e2", "e4");
  await expect(shown(page, "move-feedback")).toContainText("e4");
  await page.getByRole("button", { name: "Cài đặt engine" }).click();
  await expect(page.getByText(/Đang dùng: .*1 luồng/)).toBeVisible();
  await page.getByRole("combobox", { name: "Phiên bản engine" }).click();
  await expect(page.getByRole("option")).toHaveCount(2);
  await context.close();
});

test("saved work shows up on the other pages", async ({ page }) => {
  const title = `Trang tĩnh ${Date.now()}`;
  await page.goto("./study/");
  await page.getByRole("textbox", { name: "Tên nghiên cứu mới" }).fill(title);
  await page.getByRole("button", { name: "Tạo", exact: true }).click();
  await expect(page).toHaveURL(/\/study\/open\/\?id=/);
  await clickMove(page, "e2", "e4");
  await expect(
    page.getByRole("status").filter({ visible: true }).first(),
  ).toHaveText("Đã lưu");

  await page.getByRole("tab", { name: "Khai cuộc" }).click();
  await expect(page.getByText("Bạn đã lưu thế cờ này ở")).toBeVisible();
  await page.getByRole("link", { name: "Tổng quan" }).click();
  await expect(page.getByRole("link", { name: new RegExp(title) })).toContainText(
    "1 nước",
  );
  await page.goto("./study/open/?id=khong-co");
  await expect(
    page.getByRole("heading", { name: "Không tìm thấy nghiên cứu" }),
  ).toBeVisible();
});

test("the first visit never reloads by itself", async ({ page }) => {
  await page.goto("./study/");
  const field = page.getByRole("textbox", { name: "Tên nghiên cứu mới" });
  await field.fill("Najdorf");
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await page.waitForTimeout(2000);
  await expect(field).toHaveValue("Najdorf");

  await page.goto("./analysis?moves=e4+c5+Nf3&side=black");
  await expect(shown(page, "move-tree")).toContainText("Nf3");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Sicilian",
  );
});

test("an opening article shows before any script runs", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    baseURL,
    javaScriptEnabled: false,
  });
  const page = await context.newPage();
  await page.goto("./openings/caro-kann/");
  await expect(
    page.getByRole("heading", { level: 2, name: "Trung cuộc", exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Kế hoạch của Trắng")).toBeVisible();
  await context.close();
});
