/**
 * How many shader graphs a scene of people asks for, and which clothing files it loads: distinct materials among the drawn meshes, by kind
 * (three builds a graph per material and layout). npx tsx tools/characters/graphs.mts <base url> [query] [seconds]
 */
import { chromium } from 'playwright';
const [base, q = '/?characters=1&scene=crowd&n=200&quality=high', secs = '40'] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 320, height: 200 } }), t0 = Date.now(), files: [number, string, number][] = [], errs: string[] = [];
p.on('response', (r) => { const u = new URL(r.url()).pathname; if (/\/rbg\/[^/]*\.bin$/.test(u)) void r.body().then((x) => files.push([Math.round((Date.now() - t0) / 100) / 10, u.split('/').pop()!, x.length])).catch(() => 0); });
p.on('console', (m) => { if (/characters:|error/i.test(m.text()) && m.type() !== 'log') errs.push(m.text().slice(0, 200)); }); p.on('pageerror', (e) => errs.push(e.message));
await p.goto(base + q + '&webgl=1', { waitUntil: 'load', timeout: 120000 }); await p.waitForFunction(() => (window as any).__CHAR?.ready, null, { timeout: 300000 }); const ready = (Date.now() - t0) / 1000; await p.waitForTimeout(+secs * 1000);
const r = await p.evaluate(() => { const by: Record<string, Set<string>> = {}, n: Record<string, number> = {}; (window as any).__charScene.traverse((o: any) => { if (!o.isMesh || !o.material || !o.isSkinnedMesh) return; for (const m of [o.material].flat()) { const k = (o.name || 'body').replace(/^garment\..*/, 'garment'); (by[k] ??= new Set()).add(m.uuid); n[k] = (n[k] ?? 0) + 1; } }); return Object.fromEntries(Object.keys(by).map((k) => [k, `${n[k]} meshes, ${by[k].size} materials`])); });
const rep = await p.evaluate(() => (window as any).__CHAR?.report); console.log('ready', ready.toFixed(1), 's', JSON.stringify(r, null, 1)); console.log('kit shapes:', files.length, 'files', (files.reduce((s, f) => s + f[2], 0) / 1e6).toFixed(2), 'MB; before ready', files.filter((f) => f[0] < ready).length); console.log(files.map((f) => `${f[0]}s ${f[1]}`).join(', ').slice(0, 1500)); console.log('crowd', JSON.stringify({ a: rep?.crowdStreetReadyMs, b: rep?.crowdPoolReadyMs })); console.log(errs.slice(0, 8).join('\n')); await b.close();
