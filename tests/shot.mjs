// Quick visual check: loads the game, clicks through to gameplay and saves screenshots.
import { chromium } from '@playwright/test';
import fs from 'node:fs';

const OUT = '.qa';
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const errors = [];
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(msg.text());
});
page.on('pageerror', (err) => errors.push(`PAGEERROR: ${err.message}`));

await page.goto('http://127.0.0.1:12000/', { waitUntil: 'networkidle' });
await page.waitForTimeout(2500);
await page.screenshot({ path: `${OUT}/01-title.png` });

const state = await page.evaluate(() => window.__LB__?.state);
console.log('state after load:', state);

await page.click('[data-testid="title-new"]');
await page.waitForTimeout(1500);
await page.screenshot({ path: `${OUT}/02-hub.png` });

await page.click('[data-testid="start-day"]');
await page.waitForTimeout(1200);
await page.screenshot({ path: `${OUT}/03-intro.png` });

await page.click('[data-testid="day-start"]');
await page.waitForTimeout(2500);
await page.screenshot({ path: `${OUT}/04-play.png` });

console.log('errors:', errors);
await browser.close();
