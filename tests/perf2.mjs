import { chromium } from '@playwright/test';
const browser = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1100, height: 700 } });
await page.goto('http://127.0.0.1:12000/', { waitUntil: 'networkidle' });
await page.waitForTimeout(1000);
await page.click('[data-testid="title-new"]');
await page.waitForTimeout(500);
const measure = async (label) => {
  const fps = await page.evaluate(() => new Promise(res => {
    let n = 0; const t0 = performance.now();
    function tick() { n++; if (performance.now() - t0 < 1500) requestAnimationFrame(tick); else res(n / ((performance.now() - t0) / 1000)); }
    requestAnimationFrame(tick);
  }));
  console.log(label, fps.toFixed(1));
};
await measure('high 1100x700');
await page.evaluate(() => window.__LB__.world.setQuality('low'));
await measure('low 1100x700');
await page.setViewportSize({ width: 800, height: 560 });
await page.waitForTimeout(300);
await measure('low 800x560');
await browser.close();
