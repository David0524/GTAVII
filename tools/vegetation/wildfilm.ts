/** Film of the wildlife bench at play speed: one screenshot per exact time step.
 *   npx tsx tools/vegetation/wildfilm.ts <out dir> <walk|flock|sheet> <seconds> [fps] [port]   then: ffmpeg -framerate <fps> -i %04d.jpg ... */
import { chromium } from 'playwright';
import fs from 'node:fs';
const [out, scene, secs, fps = '30', port = '5179'] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1280, height: 720 } });
p.on('pageerror', (e) => console.log('pageerror', e.message)); p.on('console', (m) => { if (m.type() === 'error') console.log(m.text().slice(0, 400)); });
await p.goto(`http://localhost:${port}/wildlab.html?scene=${scene}`); await p.waitForFunction('window.__wild?.ready', null, { timeout: 180_000 });
for (let i = 0; i < Math.max(1, +secs * +fps); i++) { await p.evaluate(`window.__wild.step(${1 / +fps})`); await p.screenshot({ path: `${out}/${String(i).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 92 }); }
await b.close();
