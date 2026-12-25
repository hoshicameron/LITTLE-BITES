// Plays one full order through the real UI: cook -> collect -> assemble -> serve.
import { chromium } from '@playwright/test';

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

const snap = () => page.evaluate(() => window.__LB__.snapshot());
const advance = (s) => page.evaluate((x) => window.__LB__.advance(x), s);

await page.goto('http://127.0.0.1:12000/', { waitUntil: 'networkidle' });
await page.waitForTimeout(1200);
await page.click('[data-testid="title-new"]');
await page.waitForTimeout(600);
await page.click('[data-testid="start-day"]');
await page.waitForTimeout(400);
await page.click('[data-testid="day-start"]');
await page.waitForTimeout(600);

let s = await snap();
let guard = 0;
while (!s.customers.some((c) => c.state === 'waiting') && guard++ < 40) {
  await advance(1);
  s = await snap();
}
const order = s.orders[0];
console.log('order:', order.recipe, order.components.map((c) => c.station).join(','));

// cook each component
for (const comp of order.components) {
  const station = comp.station;
  const slotIndex = s.stations.find((st) => st.id === station).slots.findIndex((sl) => sl.status === 'empty');
  await page.click(`[data-testid="slot-${station}-${slotIndex}"]`);
  await page.waitForTimeout(200);
  const cookTime = station === 'grill' ? 6.0 : station === 'fryer' ? 4.0 : 3.2;
  // flip if needed partway
  await advance(cookTime * 0.6);
  const mid = await snap();
  const st = mid.stations.find((x) => x.id === station).slots[slotIndex];
  if (st.status === 'cooking') {
    await page.click(`[data-testid="slot-${station}-${slotIndex}"]`);
    await page.waitForTimeout(150);
  }
  await advance(cookTime * 0.45);
  await page.click(`[data-testid="slot-${station}-${slotIndex}"]`);
  await page.waitForTimeout(250);
  s = await snap();
  console.log(`after ${station}:`, s.stations.find((x) => x.id === station).slots[slotIndex], s.orders[0].components);
}

// assemble
await page.click('[data-testid="slot-prep-0"]');
await page.waitForTimeout(400);
const panel = await page.$('[data-testid="assembly-panel"]');
console.log('assembly panel:', Boolean(panel));
s = await snap();
const seq = s.orders[0].assembly;
for (const ing of seq) {
  const chip = await page.$(`[data-testid="ingredient-${ing}"]`);
  if (!chip) { console.log('missing chip', ing, s.assembly); break; }
  await chip.click();
  await page.waitForTimeout(150);
}
s = await snap();
console.log('order state after assembly:', s.orders[0].state, 'built', s.orders[0].built);

// serve
if (s.orders[0].state === 'ready') {
  await page.click(`[data-testid="dish-${s.orders[0].id}"]`);
  await page.waitForTimeout(250);
  const pos = await page.evaluate((id) => window.__LB__.projectCustomer(id), s.orders[0].customerId);
  console.log('customer screen pos', pos);
  await page.mouse.click(pos.x, pos.y);
  await page.waitForTimeout(400);
}
s = await snap();
console.log('served:', s.served, 'money:', s.money, 'orders:', s.orders.map((o) => o.state));
await page.screenshot({ path: '.qa/07-after-serve.png' });
console.log('errors:', errors);
await browser.close();
