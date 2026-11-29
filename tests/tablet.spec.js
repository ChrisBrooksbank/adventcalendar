// The touch paths on a tablet: tapping doors, the Play menu's tap-outside, and pinch / twist in My Village.
const { test, expect } = require('@playwright/test');

const ready = async (page, url) => {
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url); await expect(page.locator('body')).toHaveClass(/ready/, { timeout: 60_000 }); return errors;
};
const tapDoor = async (page, n) => { const p = await page.evaluate((k) => window.__doorXY(k), n); await page.touchscreen.tap(p.x, p.y); };

test('a tap opens a door', async ({ page }) => {
  test.setTimeout(300_000);
  const errors = await ready(page, '/?date=2026-12-24');
  await tapDoor(page, 5);
  await expect(page.locator('body')).toHaveClass(/\bday\b/, { timeout: 210_000 }); // the walk into the door is slow on software WebGL
  expect(errors).toEqual([]);
});

test('a tap outside the Play menu closes it without opening the door underneath', async ({ page }) => {
  const errors = await ready(page, '/?date=2026-12-24');
  await page.getByRole('button', { name: '✦ Play' }).tap();
  await expect(page.locator('#games')).toBeVisible();
  await tapDoor(page, 20);
  await expect(page.locator('#games')).toBeHidden();
  await page.waitForTimeout(1500);
  await expect(page.locator('body')).not.toHaveClass(/\bday\b/);
  expect(errors).toEqual([]);
});

test('the header buttons fit a portrait tablet', async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 1180 });
  const errors = await ready(page, '/?date=2026-12-24');
  for (const id of ['#play-btn', '#village', '#gift-btn', '#sound']) {
    const b = await page.locator(id).boundingBox();
    expect(b.x).toBeGreaterThanOrEqual(0); expect(b.x + b.width).toBeLessThanOrEqual(820);
  }
  expect(errors).toEqual([]);
});

test('My Village: pinch zooms, twist turns, and neither builds anything', async ({ page }) => {
  const errors = await ready(page, '/?date=2026-12-24&village');
  await expect(page.locator('body')).toHaveClass(/village/, { timeout: 30_000 });
  const cdp = await page.context().newCDPSession(page), { width: W, height: H } = page.viewportSize(), cx = W / 2, cy = H * 0.45;
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
  const gesture = async (from, to) => {
    await touch('touchStart', from);
    for (let i = 1; i <= 8; i++) await touch('touchMove', from.map(([x, y], k) => [x + ((to[k][0] - x) * i) / 8, y + ((to[k][1] - y) * i) / 8]));
    await touch('touchEnd', []);
  };
  const v0 = await page.evaluate(() => window.__villageView());
  await gesture([[cx - 40, cy], [cx + 40, cy]], [[cx - 160, cy], [cx + 160, cy]]); // fingers apart: closer in
  const v1 = await page.evaluate(() => window.__villageView());
  expect(v1.dist).toBeLessThan(v0.dist - 3); expect(v1.yaw).toBeCloseTo(v0.yaw, 5);
  await gesture([[cx - 120, cy], [cx + 120, cy]], [[cx - 85, cy - 85], [cx + 85, cy + 85]]); // an eighth of a turn of the fingers
  const v2 = await page.evaluate(() => window.__villageView());
  expect(Math.abs(v2.yaw - v1.yaw)).toBeGreaterThan(0.5);
  await expect(page.locator('#v-ui')).not.toHaveClass(/\bsel\b/); // lifting the fingers never selected or placed a piece
  expect(errors).toEqual([]);
});

test('on a phone, touching a door\'s world folds the caption away, and a tap on it unfolds it', async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 659 });
  const errors = await ready(page, '/?date=2026-12-24&open=7');
  await expect(page.locator('body')).toHaveClass(/\bday\b/, { timeout: 120_000 });
  await expect(page.locator('#text')).toBeVisible();
  await page.touchscreen.tap(260, 180);
  await expect(page.locator('#text')).toBeHidden();
  await expect(page.locator('#title')).toBeVisible();
  await page.locator('#title').tap();
  await expect(page.locator('#text')).toBeVisible();
  await expect(page.locator('body')).toHaveClass(/\bday\b/); // unfolding never leaves the door
  expect(errors).toEqual([]);
});

test('the gift form opens without throwing the keyboard up', async ({ page }) => {
  const errors = await ready(page, '/?date=2026-12-24');
  await page.locator('#gift-btn').tap();
  await expect(page.getByRole('dialog')).toBeVisible();
  expect(await page.evaluate(() => document.activeElement.tagName)).not.toMatch(/INPUT|TEXTAREA/);
  expect(errors).toEqual([]);
});
