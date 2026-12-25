import { chromium } from '@playwright/test';
const browser = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto('http://127.0.0.1:12000/', { waitUntil: 'networkidle' });
await page.waitForTimeout(900);
await page.evaluate(() => localStorage.clear());
await page.reload({ waitUntil: 'networkidle' });
await page.waitForTimeout(900);
await page.click('[data-testid="title-new"]');
await page.waitForTimeout(600);
await page.evaluate(() => { window.__LB__.giveMoney(2000); window.__LB__.setDay(5); });
await page.reload({ waitUntil: 'networkidle' });
await page.waitForTimeout(900);
await page.click('[data-testid="title-continue"]');
await page.waitForTimeout(700);

for (const tab of ['menu', 'upgrades', 'truck', 'records']) {
  await page.click(`[data-testid="tab-${tab}"]`);
  await page.waitForTimeout(500);
  await page.screenshot({ path: `.qa/tab-${tab}.png` });
  console.log('tab', tab, 'ok');
}

// buy things
await page.click('[data-testid="tab-upgrades"]');
await page.waitForTimeout(300);
await page.click('[data-testid="buy-upgrade-grill"]');
await page.waitForTimeout(400);
await page.click('[data-testid="tab-menu"]');
await page.waitForTimeout(300);
const buy = await page.$('[data-testid="buy-recipe-burger"]');
console.log('recipe buy button:', Boolean(buy));
if (buy) await buy.click();
await page.waitForTimeout(400);
await page.click('[data-testid="tab-truck"]');
await page.waitForTimeout(300);
const tier = await page.$('[data-testid="buy-tier"]');
if (tier) await tier.click();
await page.waitForTimeout(400);
const cos = await page.$('[data-testid="buy-cosmetic-paint_mint"]');
if (cos) await cos.click();
await page.waitForTimeout(600);
const p = await page.evaluate(() => ({ money: window.__LB__.progress.money, upgrades: window.__LB__.progress.upgrades, recipes: window.__LB__.progress.unlockedRecipes, tier: window.__LB__.progress.truckTier, cosmetics: window.__LB__.progress.cosmetics }));
console.log('progress after purchases', p);
await page.screenshot({ path: '.qa/tab-truck.png' });
console.log('errors', errors.slice(0, 6));
await browser.close();
