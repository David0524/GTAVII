/**
 * Pictures of one build at fixed poses: no crowd, no traffic, clock frozen. For before/after of a loading change.
 *   npx tsx tools/load/shots.ts --dist=dist --out=dir [--quality=high] [--backend=webgl|webgpu] [--qs=&finetex=0] [--poses=a,b]
 * Waits for the textures' full files unless --qs has finetex=0. Compare with tools/load/diff.py.
 */
import { chromium } from 'playwright';
import fs from 'node:fs'; import path from 'node:path';
import { startServer } from './server';
const arg = (k: string, d: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const OUT = path.resolve(arg('out', 'shots-load')), QS = arg('qs', ''), Q = arg('quality', 'high'), HOUR = arg('hour', '13'); fs.mkdirSync(OUT, { recursive: true });
/** x, y, z, yaw, pitch: PERF's street views, and close ones where a small texture would show most */
const POSES: Record<string, number[]> = { north: [-1.7, 1.75, -16.5, -5, -4], east: [-1.7, 1.75, -19.4, -90, 0], south: [-1.7, 1.75, -22, 175, 2], ground: [-1.7, 1.75, -16.5, -5, -50], front: [-1.7, 1.75, -22, 120, 4], aerial: [-2, 45, -40, 0, -30] };
const [W, H] = arg('size', '960x540').split('x').map(Number);
const sel = arg('poses', Object.keys(POSES).join(',')).split(',');
const srv = await startServer(path.resolve(arg('dist', 'dist')), { mbit: 0, rttMs: 0 });
const b = await chromium.launch({ args: [`--ignore-certificate-errors-spki-list=${srv.spki}`, '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await b.newPage({ viewport: { width: W, height: H } }); page.setDefaultTimeout(240_000);
await page.addInitScript('globalThis.__name = (f) => f;');
const errs: string[] = []; page.on('console', (m) => { if (m.type() === 'error' || /GL_INVALID|WebGL:/.test(m.text())) errs.push(m.text().slice(0, 200)); }); page.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
const T0 = Date.now(), say = (m: string) => console.log(`[${((Date.now() - T0) / 1000).toFixed(0)} s] ${m}`);
await page.goto(`${srv.url}?webgl=1&quality=${Q}&seed=1974&time=${HOUR}:00&timescale=0&autoq=0&adaptive=0&hud=0&sim=0&sound=0&warm=0&cam=${POSES[sel[0]].join(',')}${QS}`);
await page.waitForFunction(() => (window as any).__T74?.interiors);
await page.evaluate(() => Promise.race([(window as any).__T74.whenIdle(), new Promise((r) => setTimeout(r, 60_000))])); say('idle');
// the slice's detailed buildings replace their plain shells some frames later: every picture is of the finished street
await page.waitForFunction(() => (window as any).__T74.load.marks.filter(([k]: [string]) => /^exteriors hero/.test(k)).length >= 5, undefined, { timeout: 90_000 }).catch(() => say('fewer than 5 detailed buildings'));
await page.waitForTimeout(4000);
if (!/finetex=0/.test(QS)) await page.waitForFunction(() => { const f = (window as any).__T74.fineTextures; return !f || (f.queued > 0 && f.done + f.broken >= f.queued); });
say('textures ' + JSON.stringify(await page.evaluate(() => (window as any).__T74.fineTextures ?? null)));
for (const n of sel) {
  await page.evaluate((p) => { const T = (window as any).__T74; T.camera.position.set(p[0], p[1], p[2]); T.fly.set(p[0], p[1], p[2], (p[3] * Math.PI) / 180, (p[4] * Math.PI) / 180); }, POSES[n]);
  await page.evaluate(() => new Promise<void>((r) => { let k = 5; const f = () => (--k ? requestAnimationFrame(f) : r()); requestAnimationFrame(f); }));
  await page.screenshot({ path: path.join(OUT, `${n}.png`) }); say(n);
}
console.log('errors', errs.length, errs.slice(0, 4)); await b.close(); srv.stop(); process.exit(0);
