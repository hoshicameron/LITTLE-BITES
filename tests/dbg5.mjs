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
  const out = [];
  for (let i = 0; i < 8; i++) {
    api.advance(1);
    const s = api.snapshot();
    const actorPos = s.customers.map(c => { const a = api.world.getActor(c.id); return a ? { id: c.id, st: c.state, x: +a.root.position.x.toFixed(2), z: +a.root.position.z.toFixed(2) } : { id: c.id, st: c.state, gone: true }; });
    out.push({ t: i + 1, cust: actorPos });
  }
  return out;
});
console.log(JSON.stringify(r, null, 0));
await browser.close();
