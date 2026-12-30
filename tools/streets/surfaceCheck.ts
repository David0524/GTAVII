/** Does world/streets/surface.ts say what the ground shader draws?   npx tsx tools/streets/surfaceCheck.ts */
import { chromium } from 'playwright'; import { createServer } from 'vite'; import fs from 'node:fs'; import path from 'node:path';
import { blockShowing, setRoadNoise } from '../../src/world/streets/surface';
setRoadNoise(fs.readFileSync('public/data/roadnoise.bin'));
// where the function finds the most block, and a few places without
const streets = (JSON.parse(fs.readFileSync('public/data/streets.json', 'utf8')) as { w: number; p: number[]; g?: number }[]).filter((s) => !s.g), at: [number, number, number][] = [];
for (const s of streets) for (let k = 2; k < s.p.length; k += 2) { const x = (s.p[k] + s.p[k - 2]) / 2, z = (s.p[k + 1] + s.p[k - 1]) / 2; if (x < -650 || x > 150 || z > 50 || z < -1500) continue; let n = 0; for (let a = -5; a <= 5; a++) for (let b = -5; b <= 5; b++) n += blockShowing(x + a, z + b) / 121; at.push([x, z, n]); }
const onRoad = (x: number, z: number) => streets.some((s) => { for (let k = 2; k < s.p.length; k += 2) { const ax = s.p[k - 2], az = s.p[k - 1], dx = s.p[k] - ax, dz = s.p[k + 1] - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - ax - dx * t, z - az - dz * t) < s.w / 2 - 0.4) return true; } return false; });
at.sort((a, b) => b[2] - a[2]); const spots = [...at.slice(0, 40).filter((_, i) => i % 5 === 0), ...at.slice(-2)];
const srv = await createServer({ root: path.resolve(import.meta.dirname, '../..'), logLevel: 'error', server: { port: 0, hmr: false, watch: null } }); await srv.listen(); const base = `http://localhost:${(srv.httpServer!.address() as { port: number }).port}`;
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try { const p = await b.newPage(); p.on('pageerror', (e) => console.log('PAGEERROR', e.message)); await p.addInitScript('globalThis.__name = (f) => f;'); await p.goto(`${base}/tools/streets/lab.html?w=64&h=36`); await p.waitForFunction('window.lab', undefined, { timeout: 60_000 }); let same = 0, all = 0, block = 0;
  for (const [x, z, n] of spots) { const px = await p.evaluate(([x, z]) => (window as never as { lab: { block(x: number, z: number): Promise<number[]> } }).lab.block(x, z), [x, z]); let ok = 0, m = 0, up = 0, seen = 0;
    // rows run from the bottom of the picture (south, +z) up
    px.forEach((v, k) => { const wx = x - 5.75 + (k % 24) * 0.5, r = Math.floor(k / 24) * 0.5; if (!onRoad(wx, z + 5.75 - r)) return; m++; if (v > 0.5) seen++; if ((v > 0.5) === (blockShowing(wx, z + 5.75 - r) > 0.5)) ok++; if ((v > 0.5) === (blockShowing(wx, z - 5.75 + r) > 0.5)) up++; });
    same += ok; all += m; block += seen; console.log(`${x.toFixed(0)}, ${z.toFixed(0)}: function ${(n * 100).toFixed(0)}% block, shader ${((seen / m) * 100).toFixed(0)}%, same answer at ${((ok / m) * 100).toFixed(0)}% of the points (upside down ${((up / m) * 100).toFixed(0)}%)`); }
  console.log(`${((same / all) * 100).toFixed(1)}% of ${all} points agree, ${block} of them block`);
} finally { await b.close(); await srv.close(); } process.exit();
