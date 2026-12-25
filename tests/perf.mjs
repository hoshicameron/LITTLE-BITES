import { chromium } from '@playwright/test';
const browser = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', e => console.log('PAGEERROR', e.message));
await page.goto('http://127.0.0.1:12000/', { waitUntil: 'networkidle' });
await page.waitForTimeout(1200);
await page.click('[data-testid="title-new"]');
await page.waitForTimeout(600);
const info = await page.evaluate(() => {
  const w = window.__LB__.world;
  const r = w.renderer;
  const counts = { meshes: 0, sprites: 0, lights: 0, materials: 0 };
  w.scene.traverse(o => {
    if (o.isMesh) counts.meshes++;
    if (o.isSprite) counts.sprites++;
    if (o.isLight) counts.lights++;
  });
  return { ...counts, info: { calls: r.info.render.calls, tris: r.info.render.triangles }, geometries: r.info.memory.geometries, textures: r.info.memory.textures, programs: r.info.programs?.length };
});
console.log(JSON.stringify(info));
const fps = await page.evaluate(() => new Promise(res => {
  let n = 0; const t0 = performance.now();
  function tick() { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(tick); else res(n / ((performance.now() - t0) / 1000)); }
  requestAnimationFrame(tick);
}));
console.log('fps', fps.toFixed(1));
await browser.close();
