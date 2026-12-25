// Visual QA: walks the whole game and writes screenshots to .qa/.
// Run the dev server first (npm run dev), then: node tests/qa-screens.mjs
import { chromium } from '@playwright/test';
const OUT = '.qa';
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
const shot = async (name) => { await page.waitForTimeout(420); await page.screenshot({ path: `${OUT}/${name}.png` }); await hero(name); };
// Hero shots for the README live in docs/screenshots (JPEG keeps them small).
const HERO = new Set(['01-title', '03-hub-map', '12-cooking', '15-results']);
const hero = async (name) => { if (!HERO.has(name)) return; await page.screenshot({ path: `docs/screenshots/${name}.jpg`, type: 'jpeg', quality: 84 }); };

await page.goto('http://127.0.0.1:12000/', { waitUntil: 'networkidle' });
await page.evaluate(() => localStorage.clear());
await page.reload({ waitUntil: 'networkidle' });
await page.waitForTimeout(1100);
await shot('01-title');

await page.click('[data-testid="title-how"]').catch(() => {});
await shot('02-how-to-play');
await page.keyboard.press('Escape');

await page.click('[data-testid="title-new"]');
await shot('03-hub-map');
await page.click('[data-testid="tab-menu"]'); await shot('04-hub-menu');
await page.click('[data-testid="tab-upgrades"]'); await shot('05-hub-upgrades');
await page.click('[data-testid="tab-truck"]'); await shot('06-hub-truck');
await page.click('[data-testid="tab-records"]'); await shot('07-hub-records');
await page.click('[data-testid="open-awards"]').catch(() => {});
await shot('08-awards');
await page.keyboard.press('Escape');
await page.click('[data-testid="open-settings"]').catch(() => {});
await shot('09-settings');
await page.keyboard.press('Escape');

await page.click('[data-testid="start-day"]'); await shot('10-day-intro');
await page.click('[data-testid="day-start"]');
await page.waitForTimeout(4200);
await page.evaluate(() => { const a = window.__LB; for (let i = 0; i < 9; i++) a.advance(1); });
await shot('11-service');
await page.evaluate(() => {
  const s = window.__LB.session;
  const o = s.orders.find((o) => o.state === 'waiting' || o.state === 'cooking');
  if (!o) return;
  const c = o.components[0];
  const i = s.stations[c.spec.station].findIndex((sl) => sl.status === 'empty');
  s.interactStation(c.spec.station, i);
  window.__LB.advance(2.2);
});
await shot('12-cooking');
await page.evaluate(() => window.__LB.autoServe());
await page.waitForTimeout(400);
await shot('13-served');
await page.evaluate(() => {
  const a = window.__LB;
  for (let i = 0; i < 40; i++) {
    if (a.autoServe(true)) return;
    a.advance(1);
  }
});
await page.waitForTimeout(300);
await shot('14-assembly');
await page.keyboard.press('Escape');
await page.evaluate(() => window.__LB.endDay());
await shot('15-results');

// late game: jump to the finale and a couple of locations
await page.click('[data-testid="results-hub"]');
await page.evaluate(() => {
  const a = window.__LB;
  a.giveMoney(6000);
  Object.assign(a.progress, { day: 15, reputation: 88, truckTier: 3, location: 'night' });
  a.progress.unlockedLocations = ['park', 'plaza', 'beach', 'night'];
  a.progress.stats.daysWorked = 14;
  a.save();
});
await page.evaluate(() => window.__LB.showHub && window.__LB.showHub());
await page.waitForTimeout(300);
await page.reload({ waitUntil: 'networkidle' });
await page.waitForTimeout(900);
await page.click('[data-testid="title-continue"]');
await shot('16-hub-late');
await page.click('[data-testid="tab-map"]');
await page.evaluate(() => { window.__LB.selectLocation('beach'); });
await shot('17-beach');
await page.evaluate(() => { window.__LB.selectLocation('night'); });
await shot('18-night');
await page.evaluate(() => { window.__LB.selectLocation('park'); });
await page.click('[data-testid="start-day"]');
await page.click('[data-testid="day-start"]');
await page.waitForTimeout(4200);
await shot('19-final-day');
await page.evaluate(() => window.__LB.endDay());
await page.waitForTimeout(300);
await shot('20-finale');
await page.click('[data-testid="next-day"]').catch(() => {});
await shot('21-ending');
console.log('console errors:', errors.length ? errors.slice(0, 8) : 'none');
await browser.close();
