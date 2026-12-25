/** Same frozen views on Low with different switches, for before/after pictures. npx tsx tools/perf/lowshots.ts --dist=<dist> --out=<dir> --v='name=query;name=query' [--time=13:00] [--tier=high] [--views=graze|corwin|wall] */
import { FRONTS } from './frontsready'; import { chromium } from 'playwright'; import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path'; import { loadTerrain, heightAt } from '../../src/shared/terrain';
const o = Object.fromEntries(process.argv.slice(2).map((a) => { const m = /^--([^=]+)=?([\s\S]*)$/.exec(a)!; return [m[1], m[2]]; })), D = path.resolve(o.dist); fs.mkdirSync(o.out, { recursive: true });
const TY: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { const f = path.join(D, decodeURIComponent(new URL(q.url!, 'http://x').pathname)), p = f.endsWith('/') ? f + 'index.html' : f; if (!p.startsWith(D) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404).end(); return; } r.writeHead(200, { 'content-type': TY[path.extname(p)] ?? 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
await new Promise<void>((r) => srv.listen(0, r)); const base = `http://localhost:${(srv.address() as { port: number }).port}`; await loadTerrain(`${base}/data/terrain.bin`);
// x, z, height above the ground, yaw, pitch: across the avenue, down at the sidewalk, along the street
const V: [string, number, number, number, number, number][] = [['avenue', -29, -42, 1.7, -98, -6], ['sidewalk', -29, -100, 1.7, 0, -28], ['street', -100, -42, 1.7, -90, -4], ['above', -29, -70, 14, -20, -42]];
// low over the ground, where filtering shows: along the avenue, along a sidewalk, across the crossing
if (o.views === 'graze') V.splice(0, V.length, ['road', -20, -140, 1.1, 0, -3], ['walk', -31, -110, 0.9, 0, -3], ['crossing', -29, -42, 1.2, -98, -4]);
// the Tenderloin fronts at the Corwin: timing's two cameras, and a wall close to
if (o.views === 'corwin') V.splice(0, V.length, ['corwin1', -256, -661, 1.7, 54.9, 4], ['corwin2', -245, -661, 1.7, 75, 4], ['facade', -256, -661, 1.7, 54.9, 28]);
// the Corwin's wall on the side street, square on: limestone and brick, from 10 m and from 1.5 m
if (o.views === 'wall') V.splice(0, V.length, ['stone10', -282, -665.1, 8, 0, 0], ['brick10', -282, -665.1, 22, 0, 0], ['stone1.5', -282, -673.6, 8, 0, 0], ['brick1.5', -282, -673.6, 22, 0, 0]);
for (const v of o.v.split(';')) { const i = v.indexOf('='), name = v.slice(0, i), q = v.slice(i + 1);
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), pg = await b.newPage({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 }); pg.setDefaultTimeout(600_000);
  await pg.addInitScript('globalThis.__name=(f)=>f;Element.prototype.requestPointerLock=function(){return Promise.resolve()};');
  const c = (k: number) => [V[k][1], +(heightAt(V[k][1], V[k][2]) + V[k][3]).toFixed(2), V[k][2], V[k][4], V[k][5]];
  await pg.goto(`${base}/?webgl=1&quality=${o.tier || 'low'}&fresh=1&title=0&hud=0&minimap=0&sound=0&seed=1974&autoq=0&adaptive=0&warm=0&timescale=0&peds=0&time=${o.time || '13:00'}&cam=${c(0).join(',')}${q ? '&' + q : ''}`);
  await pg.waitForFunction('window.__T74 && window.__T74.drawnFrames > 0');
  // the street itself first: its textures, and every shader put off (the first High picture had a black road, 12-25)
  await pg.evaluate(async () => { const T = (window as any).__T74, t0 = performance.now(); await T.whenIdle(); while (performance.now() - t0 < 240000 && (!(T.world?.groundMat?.detail?.ready?.value) || T.builds?.skipped > 0 || T.links?.pending?.() > 0)) await new Promise((r) => setTimeout(r, 1000)); await new Promise((r) => setTimeout(r, 20000)); console.log('ready'); });
  for (let k = 0; k < V.length; k++) { await pg.evaluate(async ({ p, F }) => { const T = (window as any).__T74; T.setCamera(...(p as [])); await Promise.race([T.whenIdle(), new Promise((r) => setTimeout(r, 90000))]); for (let n = 0, t0 = performance.now(); n < 3; ) { await new Promise((r) => setTimeout(r, 1500)); n = (0, eval)(F).ready ? n + 1 : 0; if (performance.now() - t0 > 400000) throw new Error('fronts not in: ' + JSON.stringify((0, eval)(F))); } const d = T.drawnFrames; await new Promise<void>((r) => { const t = () => (T.drawnFrames > d + 12 ? r() : requestAnimationFrame(t)); t(); }); }, { p: c(k) as any, F: FRONTS }); await pg.screenshot({ path: path.join(o.out, `${V[k][0]}-${name}.png`) }); console.log(V[k][0], name); }
  await b.close(); }
process.exit(0);
