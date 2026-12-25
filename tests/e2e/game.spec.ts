import { expect, test, type Page } from '@playwright/test';

/** Small helper layer around the debug bridge the game exposes in dev builds. */
class Game {
  constructor(private page: Page) {}

  async boot(fresh = true) {
    await this.page.goto('/');
    await this.page.waitForFunction(() => Boolean(window.__LB), null, { timeout: 60_000 });
    if (fresh) {
      await this.page.evaluate(() => localStorage.clear());
      await this.page.reload();
      await this.page.waitForFunction(() => Boolean(window.__LB), null, { timeout: 60_000 });
    }
  }

  async newGame() {
    await this.page.click('[data-testid="title-new"]');
    await expect(this.page.locator('.hub')).toBeVisible();
  }

  async startDay() {
    await this.page.click('[data-testid="start-day"]');
    await expect(this.page.locator('[data-testid="day-start"]')).toBeVisible();
    await this.page.click('[data-testid="day-start"]');
    await expect(this.page.locator('.hud-bottom')).toBeVisible();
  }

  snapshot() {
    return this.page.evaluate(() => window.__LB.snapshot());
  }

  advance(seconds: number) {
    return this.page.evaluate((s) => window.__LB.advance(s), seconds);
  }

  async waitForCustomer() {
    for (let i = 0; i < 30; i++) {
      const snap = await this.snapshot();
      if (snap.customers.some((c: { state: string }) => c.state === 'waiting')) return snap;
      await this.advance(1);
    }
    throw new Error('no customer arrived');
  }

  /** Cooks every pending component of an order through the real station buttons. */
  async cookOrder(orderId: string) {
    for (let guard = 0; guard < 8; guard++) {
      const snap = await this.snapshot();
      const order = snap.orders.find((o: { id: string }) => o.id === orderId);
      if (!order) return;
      const pending = order.components.filter((c: { state: string }) => c.state === 'pending');
      if (pending.length === 0) return;
      const comp = pending[0];
      const station = snap.stations.find((s: { id: string }) => s.id === comp.station);
      const index = station.slots.findIndex((s: { status: string }) => s.status === 'empty');
      expect(index, `free ${comp.station} slot`).toBeGreaterThanOrEqual(0);
      await this.page.click(`[data-testid="slot-${comp.station}-${index}"]`);
      await this.advance(comp.station === 'grill' ? 4.6 : comp.station === 'fryer' ? 3.4 : 2.8);
      const mid = await this.snapshot();
      const slot = mid.stations.find((s: { id: string }) => s.id === comp.station).slots[index];
      if (slot.status === 'cooking') {
        await this.page.click(`[data-testid="slot-${comp.station}-${index}"]`);
        await this.advance(2.6);
      }
      await this.page.click(`[data-testid="slot-${comp.station}-${index}"]`);
      await this.advance(0.2);
    }
  }

  /** Builds the dish at the prep counter following the requested assembly. */
  async assemble(orderId: string) {
    await this.page.click('[data-testid="slot-prep-0"]');
    await expect(this.page.locator('[data-testid="assembly-panel"]')).toBeVisible();
    for (let guard = 0; guard < 10; guard++) {
      const snap = await this.snapshot();
      const order = snap.orders.find((o: { id: string }) => o.id === orderId);
      if (!order) return;
      if (order.built >= order.assembly.length) break;
      const next = order.assembly[order.built];
      await this.page.click(`[data-testid="ingredient-${next}"]`);
      await this.advance(0.1);
    }
  }

  async serve(orderId: string, customerId: string) {
    await this.page.click(`[data-testid="dish-${orderId}"]`);
    const pos = await this.page.evaluate((id) => window.__LB.projectCustomer(id), customerId);
    expect(pos).not.toBeNull();
    expect(pos!.visible).toBe(true);
    await this.page.mouse.click(pos!.x, pos!.y);
    await this.advance(0.4);
  }

  /** Serves one order end to end. Returns true when the customer was served. */
  async serveFirstOrder(): Promise<boolean> {
    const snap = await this.waitForCustomer();
    const order = snap.orders.find(
      (o: { state: string }) => o.state === 'waiting' || o.state === 'cooking',
    );
    if (!order) return false;
    await this.cookOrder(order.id);
    await this.assemble(order.id);
    const after = await this.snapshot();
    const ready = after.orders.find((o: { id: string }) => o.id === orderId(order));
    if (!ready || ready.state !== 'ready') return false;
    await this.serve(order.id, order.customerId);
    return true;
  }
}

const orderId = (o: { id: string }) => o.id;

test.describe('Little Bites', () => {
  test('boots to the title screen without console errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    const game = new Game(page);
    await game.boot();
    await expect(page.locator('[data-testid="title-new"]')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('new game opens the hub and starts a day', async ({ page }) => {
    const game = new Game(page);
    await game.boot();
    await game.newGame();
    await expect(page.locator('.hub-head h2')).toContainText('Day 1');
    await game.startDay();
    const snap = await game.snapshot();
    expect(snap.state).toBe('play');
    expect(snap.day).toBe(1);
  });

  test('cooks, assembles and serves a real order', async ({ page }) => {
    const game = new Game(page);
    await game.boot();
    await game.newGame();
    await game.startDay();
    const served = await game.serveFirstOrder();
    expect(served).toBe(true);
    const snap = await game.snapshot();
    expect(snap.served).toBeGreaterThanOrEqual(1);
    expect(snap.money).toBeGreaterThan(0);
  });

  test('shows an assembly error when the wrong ingredient is added', async ({ page }) => {
    const game = new Game(page);
    await game.boot();
    await game.newGame();
    await game.startDay();
    const snap = await game.waitForCustomer();
    const order = snap.orders[0];
    await game.cookOrder(order.id);
    await page.click('[data-testid="slot-prep-0"]');
    await expect(page.locator('[data-testid="assembly-panel"]')).toBeVisible();
    const withChips = await game.snapshot();
    const chips: string[] = withChips.assembly?.chips ?? [];
    expect(chips.length).toBeGreaterThan(1);
    const wrong = chips.find((id) => id !== order.assembly[0])!;
    await page.click(`[data-testid="ingredient-${wrong}"]`);
    const after = await game.snapshot();
    expect(after.orders[0].mistakes).toBeGreaterThan(0);
  });

  test('a day ends with a results summary', async ({ page }) => {
    const game = new Game(page);
    await game.boot();
    await game.newGame();
    await game.startDay();
    await game.serveFirstOrder();
    await page.evaluate(() => window.__LB.endDay());
    await expect(page.locator('[data-testid="results-modal"]')).toBeVisible();
    await expect(page.locator('[data-testid="next-day"]')).toBeVisible();
    await page.click('[data-testid="next-day"]');
    await expect(page.locator('.hub-head h2')).toContainText('Day 2');
  });

  test('upgrades, recipes and cosmetics can be purchased', async ({ page }) => {
    const game = new Game(page);
    await game.boot();
    await game.newGame();
    await page.evaluate(() => window.__LB.giveMoney(3000));
    await page.click('[data-testid="tab-upgrades"]');
    await page.click('[data-testid="buy-upgrade-grill"]');
    let progress = await page.evaluate(() => window.__LB.progress);
    expect(progress.upgrades.grill).toBe(1);
    await page.click('[data-testid="tab-menu"]');
    await page.click('[data-testid="buy-recipe-burger"]');
    progress = await page.evaluate(() => window.__LB.progress);
    expect(progress.unlockedRecipes).toContain('burger');
    await page.click('[data-testid="tab-truck"]');
    await page.click('[data-testid="buy-cosmetic-paint_mint"]');
    progress = await page.evaluate(() => window.__LB.progress);
    expect(progress.cosmetics).toContain('paint_mint');
  });

  test('purchased grill upgrade speeds up cooking', async ({ page }) => {
    const game = new Game(page);
    await game.boot();
    await game.newGame();
    const base = await page.evaluate(() => window.__LB.cookTimeFor('patty'));
    await page.evaluate(() => {
      window.__LB.giveMoney(3000);
      window.__LB.buyUpgrade('grill');
      window.__LB.buyUpgrade('grill');
    });
    const faster = await page.evaluate(() => window.__LB.cookTimeFor('patty'));
    expect(faster).toBeLessThan(base);
  });

  test('progress survives a reload', async ({ page }) => {
    const game = new Game(page);
    await game.boot();
    await game.newGame();
    await page.evaluate(() => {
      window.__LB.giveMoney(777);
      window.__LB.setDay(4);
      window.__LB.save();
    });
    await page.reload();
    await page.waitForFunction(() => Boolean(window.__LB));
    await page.click('[data-testid="title-continue"]');
    await expect(page.locator('.hub-head h2')).toContainText('Day 4');
    const money = await page.evaluate(() => window.__LB.progress.money);
    expect(money).toBeGreaterThanOrEqual(777);
  });

  test('pause menu can resume and quit to the hub', async ({ page }) => {
    const game = new Game(page);
    await game.boot();
    await game.newGame();
    await game.startDay();
    await page.click('[data-testid="pause"]');
    await expect(page.locator('.modal')).toBeVisible();
    await page.click('[data-testid="resume"]');
    await expect(page.locator('.modal')).toHaveCount(0);
    await page.click('[data-testid="pause"]');
    await page.click('[data-testid="quit-hub"]');
    await expect(page.locator('.hub')).toBeVisible();
  });

  test('keyboard shortcuts start cooking', async ({ page }) => {
    const game = new Game(page);
    await game.boot();
    await game.newGame();
    await game.startDay();
    const snap = await game.waitForCustomer();
    const station = snap.orders[0].components[0].station as string;
    const key = { grill: '1', fryer: '2', drink: '3', prep: '4' }[station]!;
    await page.keyboard.press(key);
    await game.advance(0.2);
    const after = await game.snapshot();
    const busy = after.stations.some((s: { slots: { status: string }[] }) =>
      s.slots.some((slot) => slot.status === 'cooking'),
    );
    expect(busy).toBe(true);
  });

  test('canvas follows a window resize', async ({ page }) => {
    const game = new Game(page);
    await game.boot();
    await game.newGame();
    await game.startDay();
    await page.setViewportSize({ width: 1024, height: 700 });
    await page.waitForTimeout(600);
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.waitForTimeout(600);
    const size = await page.evaluate(() => ({
      w: document.querySelector('canvas')!.clientWidth,
      h: document.querySelector('canvas')!.clientHeight,
    }));
    expect(size.w).toBeGreaterThan(900);
    expect(size.h).toBeGreaterThan(600);
  });
});
