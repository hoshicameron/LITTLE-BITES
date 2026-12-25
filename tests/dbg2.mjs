import { chromium } from '@playwright/test';
const browser = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto('http://127.0.0.1:12000/', { waitUntil: 'networkidle' });
await page.waitForTimeout(1000);
await page.evaluate(() => { localStorage.clear(); });
await page.reload({ waitUntil: 'networkidle' });
await page.waitForTimeout(1000);
await page.click('[data-testid="title-new"]');
await page.waitForTimeout(900);
await page.screenshot({ path: '.qa/02-hub.png' });
await page.click('[data-testid="start-day"]');
await page.waitForFunction(() => {
  const el = document.querySelector('.day-intro-card');
  return el && Number(getComputedStyle(el).opacity) > 0.99;
}, null, { timeout: 25000 });
await page.screenshot({ path: '.qa/03-intro.png' });
await page.click('[data-testid="day-start"]');
await page.waitForTimeout(1000);
await page.evaluate(() => { window.__LB__.advance(12); window.__LB__.endDay(); });
await page.waitForFunction(() => {
  const el = document.querySelector('.modal');
  return el && Number(getComputedStyle(el).opacity) > 0.99;
}, null, { timeout: 25000 });
await page.screenshot({ path: '.qa/09-results.png' });
await browser.close();
