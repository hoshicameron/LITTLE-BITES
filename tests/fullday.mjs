// Runs a whole day quickly, checks results, hub, upgrade purchase and save/restore.
import { chromium } from '@playwright/test';

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

const snap = () => page.evaluate(() => window.__LB__.snapshot());
const advance = (s) => page.evaluate((x) => window.__LB__.advance(x), s);

async function serveOne() {
  let s = await snap();
  const order = s.orders.find((o) => o.state === 'waiting' || o.state === 'cooking');
  if (!order) return false;
  for (const comp of order.components.filter((c) => c.state === 'pending')) {
    s = await snap();
    const station = comp.station;
    const slotIndex = s.stations.find((x) => x.id === station).slots.findIndex((sl) => sl.status === 'empty');
    if (slotIndex < 0) return false;
    await page.click(`[data-testid="slot-${station}-${slotIndex}"]`);
    await advance(station === 'grill' ? 5.2 : station === 'fryer' ? 3.6 : 3.0);
    const mid = await snap();
    if (mid.stations.find((x) => x.id === station).slots[slotIndex].status === 'cooking') {
      await page.click(`[data-testid="slot-${station}-${slotIndex}"]`);
      await advance(2.4);
    }
    await page.click(`[data-testid="slot-${station}-${slotIndex}"]`);
    await advance(0.2);
  }
  s = await snap();
  const ord = s.orders.find((o) => o.id === order.id);
  if (!ord || ord.state !== 'assembling') return false;
  await page.click('[data-testid="slot-prep-0"]');
  await advance(0.2);
  s = await snap();
  for (const ing of s.orders.find((o) => o.id === order.id).assembly) {
    const chip = await page.$(`[data-testid="ingredient-${ing}"]`);
    if (!chip) { console.log('missing chip', ing); return false; }
    await chip.click();
    await advance(0.1);
  }
  s = await snap();
  const ready = s.orders.find((o) => o.id === order.id);
  if (ready.state !== 'ready') { console.log('not ready', ready.state); return false; }
  await page.click(`[data-testid="dish-${order.id}"]`);
  const pos = await page.evaluate((id) => window.__LB__.projectCustomer(id), order.customerId);
  await page.mouse.click(pos.x, pos.y);
  await advance(0.2);
  return true;
}

await page.goto('http://127.0.0.1:12000/', { waitUntil: 'networkidle' });
await page.evaluate(() => localStorage.clear());
await page.reload({ waitUntil: 'networkidle' });
await page.waitForTimeout(1200);
await page.click('[data-testid="title-new"]');
await page.waitForTimeout(500);
await page.click('[data-testid="start-day"]');
await page.waitForTimeout(300);
await page.click('[data-testid="day-start"]');
await page.waitForTimeout(500);

let served = 0;
for (let i = 0; i < 6; i++) {
  await advance(3);
  if (await serveOne()) served++;
  const s = await snap();
  console.log('cycle', i, 'served', s.served, 'money', s.money, 'time', s.timeLeft.toFixed(0));
  if (s.phase === 'done') break;
}
await page.screenshot({ path: '.qa/08-midday.png' });

// run out the clock
for (let i = 0; i < 40; i++) {
  const s = await snap();
  if (s.phase === 'done' || s.state === 'results') break;
  await advance(5);
}
await page.waitForTimeout(1200);
const s = await snap();
console.log('final state', s.state, 'phase', s.phase, 'served', s.served, 'money', s.money);
const results = await page.$('[data-testid="results-modal"]');
console.log('results modal:', Boolean(results));
await page.screenshot({ path: '.qa/09-results.png' });

if (results) {
  await page.click('[data-testid="next-day"]');
  await page.waitForTimeout(800);
  const hub = await page.evaluate(() => window.__LB__.state);
  console.log('after next-day state:', hub);
  await page.screenshot({ path: '.qa/10-hub-day2.png' });
  const p = await page.evaluate(() => ({ money: window.__LB__.progress.money, day: window.__LB__.progress.day, stats: window.__LB__.progress.stats }));
  console.log('progress', p);
  // reload and continue
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(1200);
  const hasContinue = await page.$('[data-testid="title-continue"]');
  console.log('continue available:', Boolean(hasContinue));
  if (hasContinue) {
    await hasContinue.click();
    await page.waitForTimeout(900);
    const p2 = await page.evaluate(() => ({ money: window.__LB__.progress.money, day: window.__LB__.progress.day }));
    console.log('restored', p2);
    await page.screenshot({ path: '.qa/11-restored.png' });
  }
}
console.log('errors:', errors.slice(0, 10));
await browser.close();
