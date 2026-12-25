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
  const s = api.session;
  const log = [];
  const step = 1/60;
  let ticks = 0;
  const tick = (n=1) => { for (let i=0;i<n;i++) { api.advance(step); ticks++; } };
  for (let i=0;i<400 && !s.orders.length;i++) tick();
  const order = s.orders[0];
  const cust = () => s.getCustomer(order.customerId);
  let g = 0;
  while (cust().state !== 'waiting' && g++ < 900) tick();
  log.push(['arrived', ticks, cust().patience.toFixed(1)]);
  for (let ci = 0; ci < order.components.length; ci++) {
    if (order.components[ci].state !== 'pending') continue;
    const station = order.components[ci].spec.station;
    const index = s.stations[station].findIndex(sl => sl.status === 'empty');
    const slot = () => s.stations[station][index];
    const live = () => slot().status === 'cooking' || slot().status === 'ready';
    s.interactStation(station, index);
    const spec = order.components[ci].spec;
    log.push(['placed', station, spec.item, spec.flip, slot().status, 'pat', cust().patience.toFixed(1)]);
    if (spec.flip) {
      let g2 = 0;
      while (live() && slot().elapsed < spec.cookTime * 0.45 && g2++ < 4000) tick();
      if (live() && !slot().flipped) { s.interactStation(station, index); log.push(['flipped', slot().flipped, slot().status]); }
    }
    const ideal = spec.cookTime + spec.window * 0.5;
    let g3 = 0;
    while (live() && slot().elapsed < ideal && g3++ < 4000) tick();
    log.push(['ready to collect', g3, slot().status, slot().elapsed.toFixed(2), 'pat', cust().patience.toFixed(1)]);
    if (live()) s.interactStation(station, index);
    log.push(['collected', slot().status, order.components[ci].state, order.state, 'pat', cust().patience.toFixed(1)]);
  }
  log.push(['pre-assembly', order.state, 'pat', cust().patience.toFixed(1), 'ticks', ticks]);
  if (order.state === 'assembling') {
    s.openAssembly(order.id);
    log.push(['assembly open', !!s.assembly, s.assembly ? s.assembly.chips : null]);
    for (const ing of order.assembly) { s.addIngredient(ing); log.push(['add', ing, order.built.length]); }
    log.push(['after assembly', order.state, order.built.length]);
    s.pickDish(order.id);
    log.push(['held', s.heldOrderId]);
    s.serveCustomer(order.customerId);
    log.push(['served', order.state, s.served, s.money]);
  }
  return log;
});
console.log(JSON.stringify(r, null, 0).replace(/\],\[/g, '],\n['));
await browser.close();
