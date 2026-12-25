// Long-run progression test: plays the full 15 day campaign with the session API.
import { chromium } from '@playwright/test';
const browser = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

await page.goto('http://127.0.0.1:12000/', { waitUntil: 'networkidle' });
await page.waitForTimeout(1000);
await page.evaluate(() => localStorage.clear());
await page.reload({ waitUntil: 'networkidle' });
await page.waitForTimeout(1000);
await page.click('[data-testid="title-new"]');
await page.waitForTimeout(600);

const rows = [];
for (let day = 1; day <= 15; day++) {
  const started = await page.evaluate(() => {
    const btn = document.querySelector('[data-testid="start-day"]');
    if (btn) { btn.click(); return true; }
    return false;
  });
  if (!started) { console.log('cannot start day', day, await page.evaluate(() => window.__LB.state)); break; }
  await page.waitForTimeout(350);
  const ok = await page.evaluate(() => Boolean(document.querySelector('[data-testid="day-start"]')));
  if (ok) await page.click('[data-testid="day-start"]');
  await page.waitForTimeout(350);
  // play the day
  const result = await page.evaluate(() => {
    const api = window.__LB;
    let guard = 0;
    while (guard++ < 400) {
      const snap = api.snapshot();
      if (snap.phase === 'done') break;
      if (!api.autoServe()) api.advance(1.5);
    }
    const snap = api.snapshot();
    return { served: snap.served, lost: snap.lost, money: snap.money, phase: snap.phase };
  });
  await page.waitForTimeout(500);
  const state = await page.evaluate(() => window.__LB.state);
  const prog = await page.evaluate(() => ({ money: window.__LB.progress.money, rep: window.__LB.progress.reputation, ach: window.__LB.progress.achievements.length, recipes: window.__LB.progress.unlockedRecipes.length, tier: window.__LB.progress.truckTier, loc: window.__LB.progress.location }));
  rows.push({ day, ...result, state, ...prog });
  console.log(JSON.stringify(rows[rows.length - 1]));
  if (state === 'results') {
    const next = await page.$('[data-testid="next-day"]');
    if (next) { await next.click(); await page.waitForTimeout(500); }
  }
  if (state === 'ending') { console.log('ENDING reached'); break; }
  // buy sensible upgrades
  await page.evaluate(() => {
    const api = window.__LB;
    const p = api.progress;
    const order = ['grill', 'fryer', 'prep', 'sign', 'patio', 'warmer', 'drink'];
    for (let i = 0; i < 4; i++) {
      const id = order[i % order.length];
      if ((p.upgrades[id] ?? 0) < 3) api.buyUpgrade(id);
    }
  });
  await page.waitForTimeout(250);
}
console.log('final', await page.evaluate(() => ({ state: window.__LB.state, money: window.__LB.progress.money, day: window.__LB.progress.day, achievements: window.__LB.progress.achievements, endingSeen: window.__LB.progress.endingSeen })));
await page.screenshot({ path: '.qa/12-progression-end.png' });
console.log('errors:', errors.slice(0, 8));
await browser.close();
