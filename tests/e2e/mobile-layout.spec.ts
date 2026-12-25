import { expect, test, type Page } from "@playwright/test";
import { board, expectPlacement, shown, squareCenter } from "./helpers";

const MOVES = "e4+e5+Nf3+Nc6+Bc4+Bc5+c3+Nf6+d3+d6+O-O+O-O";
const ANALYSIS_TABS = ["Nước đi", "Top 5", "Khai cuộc", "Chiến lược", "Ghi chú"];
const EXPLORER_TABS = ["Cây khai cuộc", "Nước tiếp theo", "Chiến lược"];
const SCREENS = [
  { name: "iPhone SE", width: 375, height: 667, inset: 0 },
  { name: "iPhone 17 Pro", width: 402, height: 812, inset: 34 },
  { name: "iPhone Pro Max", width: 428, height: 879, inset: 34 },
  { name: "iPhone SE xoay ngang", width: 667, height: 375, inset: 0 },
  { name: "iPhone 17 Pro xoay ngang", width: 750, height: 402, inset: 21 },
  { name: "iPhone Pro Max xoay ngang", width: 832, height: 381, inset: 21 },
];

interface Point {
  x: number;
  y: number;
}

test.use({
  viewport: { width: 402, height: 812 },
  hasTouch: true,
  isMobile: true,
});

async function setInset(page: Page, bottom: number) {
  const session = await page.context().newCDPSession(page);
  await session.send("Emulation.setSafeAreaInsetsOverride", {
    insets: { bottom, bottomMax: bottom },
  });
}

async function swipe(page: Page, from: Point, to: Point, steps = 10) {
  const session = await page.context().newCDPSession(page);
  const send = (type: "touchStart" | "touchMove" | "touchEnd", points: Point[]) =>
    session.send("Input.dispatchTouchEvent", { type, touchPoints: points });
  await send("touchStart", [from]);
  for (let step = 1; step <= steps; step += 1) {
    await send("touchMove", [
      {
        x: from.x + ((to.x - from.x) * step) / steps,
        y: from.y + ((to.y - from.y) * step) / steps,
      },
    ]);
    await page.waitForTimeout(16);
  }
  await send("touchEnd", []);
  await session.detach();
}

async function floor(page: Page, inset: number) {
  const { width, height } = page.viewportSize()!;
  if (width >= 768 || height <= 500) return height - inset;
  const nav = await page
    .getByRole("navigation", { name: "Điều hướng chính" })
    .boundingBox();
  return nav!.y;
}

async function expectAbove(page: Page, selector: string, limit: number) {
  const bottoms = await page
    .locator(selector)
    .filter({ visible: true })
    .evaluateAll((items) =>
      items.map((item) => item.getBoundingClientRect().bottom),
    );
  expect(bottoms.length).toBeGreaterThan(0);
  expect(Math.max(...bottoms)).toBeLessThanOrEqual(limit + 0.5);
}

for (const { name, width, height, inset } of SCREENS) {
  for (const [path, tabs] of [
    [`./analysis?moves=${MOVES}`, ANALYSIS_TABS],
    [`./openings?moves=${MOVES}`, EXPLORER_TABS],
  ] as const) {
    test(`${path.split("?")[0].slice(2)} fits the screen of ${name}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await setInset(page, inset);
      await page.goto(path);
      await expect(board(page)).toBeVisible();
      await expect(page.getByRole("tab")).toHaveText([...tabs]);
      const limit = await floor(page, inset);

      await expectAbove(page, "[data-testid=board], [role=tab]", limit);
      await expectAbove(page, "button[aria-label^='Lật bàn cờ']", limit);
      const square = (await board(page).boundingBox())!;
      const controls = (await page
        .getByRole("button", { name: /Lật bàn cờ/ })
        .boundingBox())!;
      expect(square.y).toBeGreaterThanOrEqual(0);
      expect(square.y + square.height).toBeLessThanOrEqual(controls.y + 0.5);

      for (const label of tabs) {
        await page.getByRole("tab", { name: label }).tap();
        const panel = page.getByRole("tabpanel", { name: label, exact: true });
        await expect(panel).toBeVisible();
        if (label === "Chiến lược") {
          await expect(panel.getByRole("tabpanel")).toBeVisible();
        }
        const last = await panel.evaluate((element) => {
          for (const part of [element, ...element.querySelectorAll("*")]) {
            if (part.scrollHeight > part.clientHeight + 1) {
              part.scrollTop = part.scrollHeight;
            }
          }
          const items = [...element.querySelectorAll("p, li, button, textarea")];
          const end = Math.max(
            ...items.map((item) => item.getBoundingClientRect().bottom),
          );
          return { end, bottom: element.getBoundingClientRect().bottom };
        });
        expect(last.bottom, label).toBeLessThanOrEqual(limit + 0.5);
        expect(last.end, label).toBeLessThanOrEqual(limit + 0.5);
      }

      await page.evaluate(() => window.scrollTo(0, 600));
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBe(true);
    });
  }
}

test("controls, tabs and moves are big enough for a finger", async ({
  page,
}) => {
  await page.goto(`./analysis?moves=${MOVES}`);
  await expect(board(page)).toBeVisible();
  const small = await page.evaluate(() =>
    [
      ...document.querySelectorAll<HTMLElement>(
        "main button, main [role=tab], nav a",
      ),
    ]
      .filter((item) => item.checkVisibility() && !item.closest("[role=switch]"))
      .map((item) => {
        const box = item.getBoundingClientRect();
        const reach = getComputedStyle(item, "::after");
        const extra =
          reach.position === "absolute"
            ? Math.max(0, -parseFloat(reach.top || "0")) +
              Math.max(0, -parseFloat(reach.bottom || "0"))
            : 0;
        return {
          label: item.getAttribute("aria-label") ?? item.textContent,
          height: Math.round(box.height + extra),
          needed: item.closest("ol") ? 36 : 44,
        };
      })
      .filter(({ height, needed }) => height > 0 && height < needed),
  );
  expect(small.filter(({ label }) => label !== "Đổi cỡ bàn cờ")).toEqual([]);
});

test("the panel follows the finger and resizes the board", async ({ page }) => {
  await page.goto(`./analysis?moves=${MOVES}`);
  const stage = page.getByTestId("stage");
  const handle = page.getByRole("button", { name: "Đổi cỡ bàn cờ" });
  await expect(stage).toHaveAttribute("data-raised", "false");
  const full = (await board(page).boundingBox())!.width;

  let grip = (await handle.boundingBox())!;
  await swipe(page, { x: 200, y: grip.y + 6 }, { x: 200, y: grip.y - 160 });
  await expect(stage).toHaveAttribute("data-raised", "true");
  await expect
    .poll(async () => (await board(page).boundingBox())!.width / full)
    .toBeLessThan(0.6);

  grip = (await handle.boundingBox())!;
  await swipe(page, { x: 200, y: grip.y + 6 }, { x: 200, y: grip.y + 20 });
  await expect(stage).toHaveAttribute("data-raised", "true");
  await page.waitForTimeout(350);
  await swipe(page, { x: 200, y: grip.y + 6 }, { x: 200, y: grip.y + 170 });
  await expect(stage).toHaveAttribute("data-raised", "false");
  await expect
    .poll(async () => (await board(page).boundingBox())!.width)
    .toBeCloseTo(full, 0);

  await handle.tap();
  await expect(stage).toHaveAttribute("data-raised", "true");
});

test("a finger draws on the board only while the pen is on", async ({
  page,
}) => {
  await page.goto("./analysis?moves=e4+e5");
  await page.getByRole("tab", { name: "Ghi chú" }).tap();
  await expect(page.getByText(/chuột phải/)).toBeHidden();
  await page.getByRole("button", { name: "Vẽ màu đỏ" }).tap();
  await expect(board(page)).toHaveAttribute("data-pen", "red");
  const before = await board(page).getAttribute("data-fen");

  await swipe(page, await squareCenter(page, "g1"), await squareCenter(page, "f3"));
  await expect(page.getByText("Mũi tên và ô đánh dấu (1)")).toBeVisible();
  const f7 = await squareCenter(page, "f7");
  await page.touchscreen.tap(f7.x, f7.y);
  await expect(page.getByText("Mũi tên và ô đánh dấu (2)")).toBeVisible();
  expect(await board(page).getAttribute("data-fen")).toBe(before);

  await page.getByRole("button", { name: "Vẽ xong" }).tap();
  await swipe(page, await squareCenter(page, "g1"), await squareCenter(page, "f3"));
  await expectPlacement(
    page,
    "rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R",
  );
  await page.getByRole("tab", { name: "Nước đi" }).tap();
  await expect(board(page)).not.toHaveAttribute("data-pen");
});

test("engine settings open as a sheet that a swipe closes", async ({
  page,
}) => {
  await page.goto("./analysis?moves=e4+e5");
  const stage = page.getByTestId("stage");
  await page.getByRole("button", { name: "Đổi cỡ bàn cờ" }).tap();
  await expect(stage).toHaveAttribute("data-raised", "true");
  await page.waitForTimeout(350);
  await page.getByRole("button", { name: "Cài đặt engine" }).tap();
  const sheet = page.getByTestId("bottom-sheet");
  await sheet.getByRole("button", { name: "1600", exact: true }).tap();
  await page.waitForTimeout(350);
  const box = (await sheet.boundingBox())!;
  expect(box.y + box.height).toBeCloseTo(812, 0);
  await swipe(page, { x: 200, y: box.y + 12 }, { x: 200, y: box.y + 40 }, 20);
  await expect(sheet).toBeVisible();
  await page.waitForTimeout(250);
  await swipe(page, { x: 200, y: box.y + 12 }, { x: 200, y: box.y + 260 });
  await expect(sheet).toBeHidden();
  await expect(stage).toHaveAttribute("data-raised", "true");
  await expect(page.getByTestId("level-pick")).toContainText("1600");
});

test("searching openings gives the list the whole screen", async ({ page }) => {
  await page.goto("./openings");
  await expect(shown(page, "opening-tree")).toBeVisible();
  await page.getByLabel(/Tìm khai cuộc/).tap();
  await expect(board(page)).toBeHidden();
  await page.keyboard.type("caro");
  const results = shown(page, "opening-results").getByRole("button");
  await expect(results.first()).toContainText("Caro-Kann");
  await expect(results.first()).toBeInViewport();
  await results.first().tap();
  await expect(board(page)).toBeVisible();
  await expect(shown(page, "opening-title")).toContainText("Caro-Kann");
});

test("a study keeps its tabs and save status on screen", async ({ page }) => {
  await page.goto("./study");
  await page
    .getByRole("textbox", { name: "Tên nghiên cứu mới" })
    .fill(`Điện thoại ${Date.now()}`);
  await page.getByRole("button", { name: "Tạo", exact: true }).click();
  await expect(board(page)).toBeVisible();
  const limit = await floor(page, 0);
  await expectAbove(page, "[data-testid=board], [role=tab]", limit);
  await expect(page.getByRole("tab")).toHaveCount(6);
  await page.getByRole("tab", { name: "Nhánh" }).tap();
  await expect(page.getByLabel("Lưu nhánh đang xem")).toBeInViewport();
  await expect(
    page.getByRole("status").filter({ visible: true }).first(),
  ).toBeInViewport();
});

test("the logo stays in the side navigation on a computer", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    baseURL,
    viewport: { width: 1280, height: 800 },
    hasTouch: false,
    isMobile: false,
  });
  const page = await context.newPage();
  await page.goto("./analysis");
  await expect(
    page.getByRole("link", { name: "ChessLab" }),
  ).toBeInViewport();
  await context.close();
});

test("fields are large enough that iOS does not zoom into them", async ({
  page,
}) => {
  const size = (label: RegExp) =>
    page
      .getByLabel(label)
      .evaluate((field) => parseFloat(getComputedStyle(field).fontSize));
  await page.goto("./analysis");
  await page.getByRole("tab", { name: "Ghi chú" }).tap();
  expect(await size(/Ghi chú cho nước đi/)).toBeGreaterThanOrEqual(16);
  await page.goto("./openings");
  expect(await size(/Tìm khai cuộc/)).toBeGreaterThanOrEqual(16);
  await page.goto("./repertoire");
  expect(await size(/Tìm trong repertoire/)).toBeGreaterThanOrEqual(16);
});

test("the markers slide to the chosen tab and section", async ({ page }) => {
  const under = (marker: string, active: string) =>
    page.evaluate(
      ([first, second]) => {
        const mark = document.querySelector(first)?.getBoundingClientRect();
        const item = document.querySelector(second)?.getBoundingClientRect();
        if (!mark || !item) return Number.MAX_SAFE_INTEGER;
        return Math.round(
          Math.max(
            Math.abs(mark.left - item.left),
            Math.abs(mark.right - item.right),
          ),
        );
      },
      [marker, active] as const,
    );
  const tab = ["[data-slot=tabs-marker]", "[role=tab][data-state=active]"] as const;
  const section = ["nav > span[aria-hidden]", "nav a[aria-current=page]"] as const;

  await page.goto("./analysis");
  await expect.poll(() => under(...tab)).toBeLessThanOrEqual(1);
  await expect.poll(() => under(...section)).toBeLessThanOrEqual(1);
  await page.getByRole("tab", { name: "Ghi chú" }).tap();
  await expect.poll(() => under(...tab)).toBeLessThanOrEqual(1);
  await page.getByRole("link", { name: "Repertoire" }).tap();
  await expect(page.getByRole("link", { name: "Repertoire" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect.poll(() => under(...section)).toBeLessThanOrEqual(1);
});

test("a second tap on the navigation counts while the page still fades", async ({
  page,
}) => {
  await page.goto("./");
  const nav = page.getByRole("navigation", { name: "Điều hướng chính" });
  const spot = async (name: string) => {
    const box = (await nav.getByRole("link", { name }).boundingBox())!;
    return [box.x + box.width / 2, box.y + box.height / 2] as const;
  };
  const openings = await spot("Khai cuộc");
  const analysis = await spot("Phân tích");
  await expect(nav.getByRole("link", { name: "Tổng quan" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  for (let round = 0; round < 3; round += 1) {
    await page.touchscreen.tap(...openings);
    await page.waitForTimeout(60 + round * 60);
    await page.touchscreen.tap(...analysis);
    await expect(page).toHaveURL(/analysis/);
    await page.waitForTimeout(400);
    await expect(page).toHaveURL(/analysis/);
  }
});

for (const [width, height] of [
  [375, 667],
  [402, 812],
  [428, 879],
  [768, 1024],
]) {
  test(`no page is wider than a ${width}px touch screen`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    for (const path of ["", "openings", "openings/caro-kann", "analysis", "study", "repertoire"]) {
      await page.goto(`./${path}`);
      await expect(page.getByRole("main")).toBeVisible();
      if (path.startsWith("openings") || path === "analysis") {
        await expect(board(page)).toBeVisible();
        const box = (await board(page).boundingBox())!;
        expect(box.x + box.width, path).toBeLessThanOrEqual(width);
        const last = (await page
          .getByRole("button", { name: /Làm lại/ })
          .boundingBox())!;
        expect(last.x + last.width, path).toBeLessThanOrEqual(width);
      }
      const extra = await page.evaluate(() =>
        Math.max(
          document.documentElement.scrollWidth - window.innerWidth,
          document.querySelector("main")!.scrollWidth -
            document.querySelector("main")!.clientWidth,
        ),
      );
      expect(extra, path).toBeLessThanOrEqual(0);
    }
  });
}

test("the tree leads back to the article it was opened from", async ({
  page,
}) => {
  const back = page.getByRole("link", { name: "Về bài khai cuộc" });
  await page.goto("./openings");
  await expect(board(page)).toBeVisible();
  await expect(back).toBeHidden();

  await page.goto("./openings/caro-kann");
  await page.getByRole("link", { name: "Xem trong cây" }).tap();
  await expect(shown(page, "opening-title")).toContainText("Caro-Kann");
  await expect(back).toBeInViewport();
  await page.getByRole("button", { name: /Lùi một nước/ }).tap();
  await back.tap();
  await expect(page).toHaveURL(/openings\/caro-kann/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Caro-Kann",
  );
});
