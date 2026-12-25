import { expect, test, type Page } from "@playwright/test";
import { clickMove, expectPlacement, shown, START } from "./helpers";

interface CardWindow extends Window {
  cardFrame: HTMLIFrameElement | null;
  cardHandlers: Record<string, (() => void) | null>;
  cardPosition: MediaPositionState | undefined;
  cardAudio: HTMLAudioElement | null;
}

test.use({
  viewport: { width: 393, height: 852 },
  hasTouch: true,
  isMobile: true,
});

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (window !== window.top) return;
    const target = window as unknown as CardWindow;
    target.cardFrame = null;
    target.cardHandlers = {};
    target.cardAudio = null;
    const watch = (view: Window & typeof globalThis) => {
      const { mediaSession } = view.navigator;
      const setActionHandler = mediaSession.setActionHandler.bind(mediaSession);
      mediaSession.setActionHandler = (action, handler) => {
        target.cardHandlers[action] = handler as (() => void) | null;
        setActionHandler(action, handler);
      };
      const setPositionState = mediaSession.setPositionState.bind(mediaSession);
      mediaSession.setPositionState = (state) => {
        target.cardPosition = state;
        setPositionState(state);
      };
      const play = view.HTMLMediaElement.prototype.play;
      view.HTMLMediaElement.prototype.play = function playAndRemember() {
        target.cardAudio = this as HTMLAudioElement;
        return play.call(this);
      };
    };
    const { get } = Object.getOwnPropertyDescriptor(
      HTMLIFrameElement.prototype,
      "contentWindow",
    ) as { get: () => (Window & typeof globalThis) | null };
    Object.defineProperty(HTMLIFrameElement.prototype, "contentWindow", {
      get(this: HTMLIFrameElement) {
        const view = get.call(this);
        if (view && target.cardFrame !== this) {
          target.cardFrame = this;
          watch(view);
        }
        return view;
      },
    });
  });
  await page.goto("./analysis");
  await expect(shown(page, "board")).toBeVisible();
});

const card = (page: Page) =>
  page.evaluate(() => {
    const { cardFrame, cardPosition } = window as unknown as CardWindow;
    const metadata = cardFrame?.isConnected
      ? cardFrame.contentWindow?.navigator.mediaSession.metadata
      : null;
    return (
      metadata && {
        title: metadata.title,
        artist: metadata.artist,
        album: metadata.album,
        artwork: metadata.artwork[0].src,
        ply: cardPosition?.position,
        total: cardPosition?.duration,
      }
    );
  });

const pressOnCard = (page: Page, action: string) =>
  page.evaluate(
    (name) => (window as unknown as CardWindow).cardHandlers[name]?.(),
    action,
  );

test("a pinned game follows the board and can be stepped from the card", async ({
  page,
}) => {
  expect(await card(page)).toBeNull();
  await page.getByRole("button", { name: "Ghim ván cờ" }).click();
  await expect(page.getByText("Đã ghim ván cờ")).toBeVisible();
  await expect(page.getByRole("button", { name: "Bỏ ghim" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect.poll(async () => (await card(page))?.title).toMatch(
    /^Thế ban đầu/,
  );
  const start = (await card(page))?.artwork;

  await clickMove(page, "e2", "e4");
  await clickMove(page, "c7", "c5");
  await expect
    .poll(() => card(page))
    .toMatchObject({
      title: expect.stringMatching(/^1\.\.\. c5 {2}[+−]?\d/),
      artist: "1. e4 c5",
      album: "B20 Sicilian Defense",
      ply: 2,
      total: 2,
    });
  const later = (await card(page))?.artwork;
  expect(later).toMatch(/^data:image\/png;base64,/);
  expect(later).not.toBe(start);

  await pressOnCard(page, "previoustrack");
  await pressOnCard(page, "previoustrack");
  await expectPlacement(page, START);
  await expect.poll(() => card(page)).toMatchObject({ ply: 0, total: 2 });
  await pressOnCard(page, "nexttrack");
  await expect
    .poll(() => card(page))
    .toMatchObject({
      title: expect.stringMatching(/^1\. e4/),
      artist: "B00 King's Pawn Game",
      ply: 1,
      total: 2,
    });

  await page.getByRole("button", { name: "Bỏ ghim" }).click();
  await expect(page.getByRole("button", { name: "Ghim ván cờ" })).toBeVisible();
  expect(await card(page)).toBeNull();
  await expect(page.locator("iframe")).toHaveCount(0);

  await page.getByRole("button", { name: "Ghim ván cờ" }).click();
  await expect
    .poll(() => card(page))
    .toMatchObject({ artist: "B00 King's Pawn Game", ply: 1, total: 2 });
});

test("the button follows a stop from the card and leaving the page", async ({
  page,
}) => {
  await page.getByRole("button", { name: "Ghim ván cờ" }).click();
  await expect.poll(() => card(page)).not.toBeNull();
  await page.evaluate(() =>
    (window as unknown as CardWindow).cardAudio?.pause(),
  );
  await expect(page.getByRole("button", { name: "Ghim ván cờ" })).toBeVisible();
  expect(await card(page)).not.toBeNull();

  await page.getByRole("button", { name: "Ghim ván cờ" }).click();
  await expect(page.getByRole("button", { name: "Bỏ ghim" })).toBeVisible();
  await page.getByRole("link", { name: "Khai cuộc" }).click();
  await expect(page).toHaveURL(/\/openings\/?$/);
  await expect.poll(() => card(page)).toBeNull();
  expect(
    await page.evaluate(
      () => (window as unknown as CardWindow).cardAudio?.paused,
    ),
  ).toBe(true);
});

test.describe("with a mouse", () => {
  test.use({
    viewport: { width: 1440, height: 900 },
    hasTouch: false,
    isMobile: false,
  });

  test("the pin button stays out of the way", async ({ page }) => {
    await expect(page.getByRole("button", { name: "Nhập" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Ghim ván cờ" })).toBeHidden();
  });
});
