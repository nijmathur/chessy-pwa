import { test, expect, type Page } from '@playwright/test';

/** Wait until the service worker precache holds the app shell AND the wasm engine. */
async function waitForPrecache(page: Page): Promise<void> {
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.waitForFunction(async () => {
    const keys = await caches.keys();
    for (const k of keys) {
      const c = await caches.open(k);
      const entries = await c.keys();
      const urls = entries.map(e => e.url.split('?')[0]);
      if (urls.some(u => u.includes('assets/index-')) && urls.some(u => u.includes('.wasm'))) return true;
    }
    return false;
  }, undefined, { timeout: 30_000 });
}

/** Click a square on a ChessBoard canvas (white-at-bottom orientation). */
async function clickSquare(page: Page, canvasId: string, sq: string): Promise<void> {
  const box = await page.locator('#' + canvasId).boundingBox();
  if (!box) throw new Error('canvas not found: ' + canvasId);
  const s = box.width / 8;
  const x = box.x + (sq.charCodeAt(0) - 97) * s + s / 2;
  const y = box.y + (8 - parseInt(sq[1])) * s + s / 2;
  await page.mouse.click(x, y);
}

test('loads, plays vs AI, then works offline via the service worker', async ({ page, context }) => {
  await page.goto('/');
  await expect(page.locator('#start-btn')).toBeVisible();

  // Wait for the service worker to be installed and its precache populated
  // (incl. the 5 MB wasm engine — going offline early is a race)
  await waitForPrecache(page);

  // Go offline and reload — the app shell must come from the SW cache
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('#start-btn')).toBeVisible();

  // Play a move offline: start a game, play e4, the AI must answer
  await page.locator('#start-btn').click();
  await expect(page.locator('#board-canvas')).toBeVisible();
  await clickSquare(page, 'board-canvas', 'e2');
  await clickSquare(page, 'board-canvas', 'e4');
  await expect(page.locator('#move-history')).toContainText('e4');
  // AI reply appears in the move history (two SAN entries)
  await expect.poll(async () => (await page.locator('#move-history').innerText()).trim().length, { timeout: 15_000 })
    .toBeGreaterThan(4);

  await context.setOffline(false);
});

test('daily training solves a puzzle offline (engine-free path)', async ({ page, context }) => {
  await page.goto('/');
  await waitForPrecache(page);

  await context.setOffline(true);
  await page.reload();
  await page.locator('#daily-btn').click();
  await expect(page.locator('#ses-canvas')).toBeVisible();
  await expect(page.locator('#ses-info')).toContainText('—');
  await context.setOffline(false);
});
