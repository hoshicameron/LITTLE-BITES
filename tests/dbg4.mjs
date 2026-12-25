import { chromium } from '@playwright/test';
const browser = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
page.on('pageerror', e => console.log('PAGEERROR', e.message));
await page.goto('http://127.0.0.1:12000/', { waitUntil: 'networkidle' });
await page.waitForTimeout(900);
await page.evaluate(() => localStorage.clear());
await page.reload({ waitUntil: 'networkidle' });
await page.waitForTimeout(900);
await page.click('[data-testid="title-new"]');
await page.waitForTimeout(500);
await page.click('[data-testid="start-day"]');
await page.waitForTimeout(300);
await page.click('[data-testid="day-start"]');
await page.waitForTimeout(500);
const r = await page.evaluate(() => {
  const api = window.__LB;
  for (let i = 0; i < 40; i++) {
    const s = api.snapshot();
    if (s.orders.length) break;
    api.advance(1);
  }
  const before = api.snapshot();
  const out = { before: { orders: before.orders, tutorial: before.tutorialStage } };
  try {
    out.served = api.autoServe();
  } catch (e) {
    out.error = String(e);
  }
  const after = api.snapshot();
  out.after = { orders: after.orders.map(o => ({ id: o.id, state: o.state, built: o.built })), customers: after.customers, held: after.held, served: after.served, money: after.money };
  return out;
});
console.log(JSON.stringify(r, null, 1).slice(0, 4000));
await browser.close();
