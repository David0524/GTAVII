/** Pictures of the street pole models: npx tsx tools/dev/polesShot.ts <out dir> [view ...] (starts its own vite). */
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { mkdirSync } from 'node:fs';

const [out = 'shots/poles', ...views] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const server = await createServer({ server: { port: 5199, strictPort: false }, logLevel: 'error' }); await server.listen();
const base = server.resolvedUrls!.local[0];
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  for (const view of views.length ? views : ['all', 'foot', 'head', 'signal', 'ped', 'sign']) {
    const page = await browser.newPage({ viewport: { width: 1500, height: 800 } });
    page.on('pageerror', (e) => console.error('page', e.message)); page.on('console', (m) => { if (m.type() === 'error') console.error(m.text()); });
    await page.goto(`${base}tools/dev/poles.html?view=${view}`);
    await page.waitForFunction('window.__poles', undefined, { timeout: 50000 });
    await page.locator('canvas').screenshot({ path: `${out}/${view}.png` });
    console.log(view, JSON.stringify(await page.evaluate('window.__poles'))); await page.close();
  }
} finally { await browser.close(); await server.close(); }
