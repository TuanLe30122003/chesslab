import { expect, test } from "@playwright/test";
import { squareCenter } from "./helpers";

test("dragging stays smooth while Stockfish is thinking", async ({ page }) => {
  await page.goto("./analysis?moves=e4+e5+Nf3+Nc6+Bc4+Bc5+c3+Nf6+d3+d6");
  await expect(page.getByText(/Độ sâu \d+\/\d+/)).toBeVisible();

  await page.evaluate(() => {
    const frames: number[] = [];
    let last = performance.now();
    const tick = (now: number) => {
      frames.push(now - last);
      last = now;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    Object.assign(window, { frames });
  });

  const squares = ["e1", "e2", "f1", "g1", "h3", "f4", "d4", "b4", "e2", "g1"];
  const start = await squareCenter(page, squares[0]);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  for (let round = 0; round < 4; round += 1) {
    for (const square of squares) {
      const target = await squareCenter(page, square);
      await page.mouse.move(target.x, target.y, { steps: 8 });
    }
  }
  await page.mouse.up();

  const frames = await page.evaluate(
    () => (window as unknown as { frames: number[] }).frames.slice(1),
  );
  const sorted = [...frames].sort((a, b) => a - b);
  const p95 = sorted[Math.floor(sorted.length * 0.95)];
  const slow = frames.filter((frame) => frame > 50).length;
  console.log(
    `frames=${frames.length} p50=${sorted[Math.floor(sorted.length / 2)].toFixed(1)}ms p95=${p95.toFixed(1)}ms max=${sorted[sorted.length - 1].toFixed(1)}ms >50ms=${slow}`,
  );
  expect(p95).toBeLessThan(34);
  expect(slow).toBeLessThanOrEqual(2);
});
