/**
 * Pictures of cars in the running game from a fixed camera, WebGL2 in software. The sim runs, so the cars are the street's own.
 *
 *   npx tsx tools/vehicles/street.ts --dist=<dist> --out=<dir> --shots=jam@22:30,jam@20:45 [--tier=high] [--size=1920x1080] [--wait=60] [--q=extra&params]
 *
 * --wait: drawn frames between arriving and the picture (near cars take a few dozen to reach full detail; which ones are is
 * printed). --cars=<json>: cars of our own, [{ model, variant, x, z, yaw }], and --at=<json>: more views, { name: [x, y, z, yaw, pitch] },
 * or { at: [x, eye height, z], to: [x, height, z] } above the ground.
 */
import { chromium } from 'playwright';
import { loadTerrain, heightAt } from '../../src/shared/terrain';
import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path';

type View = number[] | { at: number[]; to: number[] };
const VIEWS: Record<string, View> = {
  jam: [-14.6, 1.343, -24.6, 81.976, 3.103], // look critic's lead view: Fifth at W 23rd looking west
  marquee: { at: [-707, 1.7, -1537.6], to: [-760, 2.6, -1537.2] }, // W 42nd, south sidewalk, parked cars under the marquees
  herald: { at: [-386, 1.7, -908], to: [-300, 37, -880] }, // look critic's McAlpin view: a parked row at right front
  row: { at: [-386, 1.7, -908], to: [-372, 1.2, -905] }, // the same spot, eyes on that row
  w23: [17, 1.85, -52, -55, 0], // timing's view of W 23rd full of cars
};
const opt = Object.fromEntries(process.argv.slice(2).map((a) => { const m = /^--([^=]+)=?([\s\S]*)$/.exec(a)!; return [m[1], m[2] || '1']; }));
if (opt.at) Object.assign(VIEWS, JSON.parse(opt.at));
const DIST = path.resolve(opt.dist), OUT = path.resolve(opt.out), [W, H] = (opt.size ?? '1920x1080').split('x').map(Number), wait = Number(opt.wait ?? 60);
const shots = opt.shots.split(',').map((s) => { const [view, time] = s.split('@'); return { view, time: time ?? '13:00', name: `${view}_${(time ?? '13:00').replace(':', '')}` }; });
fs.mkdirSync(OUT, { recursive: true });
const T0 = Date.now(), say = (m: string) => console.log(`[${((Date.now() - T0) / 1000).toFixed(0).padStart(4)} s] ${m}`);
const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => {
  const f = path.join(DIST, decodeURIComponent(new URL(q.url!, 'http://x').pathname)), p = f.endsWith('/') ? f + 'index.html' : f;
  if (!p.startsWith(DIST) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404).end(); return; }
  r.writeHead(200, { 'content-type': TYPES[path.extname(p)] ?? 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
await new Promise<void>((r) => srv.listen(0, r));
await loadTerrain(`http://localhost:${(srv.address() as { port: number }).port}/data/terrain.bin`);
const pose = (n: string): number[] => {
  const v = VIEWS[n]; if (Array.isArray(v)) return v;
  const [x, h, z] = v.at, y = h + heightAt(x, z) + 0.15, dx = v.to[0] - x, dz = v.to[2] - z, dy = v.to[1] + heightAt(v.to[0], v.to[2]) + 0.15 - y;
  return [x, y, z, -Math.atan2(dx, -dz) * 180 / Math.PI, Math.atan2(dy, Math.hypot(dx, dz)) * 180 / Math.PI];
};
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 192, height: 108 }, deviceScaleFactor: 1 }); page.setDefaultTimeout(600_000);
const log: string[] = [];
page.on('console', (m) => { if ((m.type() === 'error' && !/404/.test(m.text())) || m.text().startsWith('[vehicles]')) log.push(m.text().slice(0, 400)); }); page.on('pageerror', (e) => log.push(`PAGEERROR ${e.message.slice(0, 400)}`));
await page.addInitScript('globalThis.__name = (f) => f;');
let failed = 0;
try {
  await page.goto(`http://localhost:${(srv.address() as { port: number }).port}/?webgl=1&quality=${opt.tier ?? 'high'}&fresh=1&title=0&hud=0&minimap=0&sound=0&seed=1974&autoq=0&adaptive=0&warm=0&asynclink=0&timescale=0&story=0${/weather=/.test(opt.q ?? '') ? '' : '&clouds=clear&weather=clear'}&time=${shots[0].time}&cam=${pose(shots[0].view).join(',')}${opt.q ? '&' + opt.q : ''}`);
  await page.waitForFunction('window.__T74 && window.__T74.drawnFrames > 0');
  await page.addStyleTag({ content: 'body *{visibility:hidden!important}canvas[data-shot]{visibility:visible!important}' });
  await page.evaluate(`__T74.renderer.domElement.setAttribute('data-shot','1')`);
  const frames = async (n: number) => { const k = await page.evaluate('__T74.drawnFrames') as number; await page.waitForFunction(`__T74.drawnFrames >= ${k + n}`, undefined, { polling: 100 }); };
  const settle = async () => {
    await Promise.race([page.evaluate('__T74.whenIdle()'), new Promise((r) => setTimeout(r, 240_000))]);
    await page.waitForFunction(`!(__T74.builds?.skipped) && !(__T74.interiors?.stats?.pending) && (!__T74.atmosphere?.hdri || __T74.atmosphere.hdri.amount.value >= __T74.atmosphere.hdri.maxAmount - 0.01) && (!__T74.gi || ((__T74.gi.slices = 9999), (__T74.gi.settled ?? (__T74.gi.mix === 1 && !__T74.gi.busy)) === true))`, undefined, { polling: 200, timeout: 240_000 }).catch(() => { say('NOT SETTLED'); failed = 1; });
  };
  await settle(); say('city in');
  if (opt.cars) await page.evaluate((cars) => { const T = (window as any).__T74; for (const c of cars) T.createStaticCar(T.scene, c.model, { x: c.x, y: T.surfaceAt(c.x, c.z) ?? 0, z: c.z, yaw: c.yaw }, { onGround: true, quality: T.quality, merged: true, share: true, variant: c.variant, closeUp: true }); if (T.contact) T.contact.staged = cars.map((c: any) => ({ x: c.x, y: T.surfaceAt(c.x, c.z) ?? 0, z: c.z, yaw: c.yaw, vclass: 'taxi' })); }, JSON.parse(opt.cars));
  for (const s of shots) {
    await page.evaluate((t) => { const T = (window as any).__T74, [h, m] = t.split(':').map(Number); if (T.setTime) T.setTime(t); else T.worldClock.minutes = h * 60 + m; }, s.time);
    await page.evaluate((p) => (window as any).__T74.setCamera(...p), pose(s.view)); await frames(wait); await settle();
    say(`full detail: ${await page.evaluate(`(() => { const c = __T74.camera.position, r = []; __T74.scene.traverse((o) => { if (o.name.startsWith('static-car:') && o.position.y > -100) r.push(o.name.slice(11) + '@' + Math.round(Math.hypot(o.position.x - c.x, o.position.z - c.z))); }); return r.join(' ') + ' | shaders with wrong outputs: ' + (__T74.shaderOutputs?.wrong?.length ?? 'unknown'); })()`)}`);
    say(`sky and eye: ${await page.evaluate(`(() => { const T = __T74, h = T.atmosphere?.hemi, f = T.scene.fog.color, n = (x) => +x.toFixed(4); return JSON.stringify({ fog: [f.r, f.g, f.b].map(n), hemi: h && [h.color.r, h.color.g, h.color.b, h.intensity].map(n), exposure: n(T.renderer.toneMappingExposure) }); })()`)}`);
    await page.setViewportSize({ width: W, height: H }); await page.waitForFunction('__T74.renderer.domElement.width > 192'); await frames(4);
    const ran = await page.evaluate('__T74.backend'); if (ran !== 'webgl2') throw new Error(`the game runs on ${ran}`);
    await page.screenshot({ path: path.join(OUT, `${s.name}.png`) }); say(`${s.name} done`);
    // --js=file.json: { name: code }, each run in the page at full size and pictured (what draws this pixel?)
    if (opt.js) for (const [n, code] of Object.entries(JSON.parse(fs.readFileSync(opt.js, 'utf8')) as Record<string, string>)) { say(`${n}: ${await page.evaluate(code)}`); await frames(3); await page.screenshot({ path: path.join(OUT, `${s.name}_${n}.png`) }); }
    await page.setViewportSize({ width: 192, height: 108 });
  }
} catch (e) { failed = 1; say(`FAILED ${(e as Error).message.slice(0, 600)}`); }
for (const l of log.slice(0, 8)) say(`  ${l}`);
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 10_000))]); srv.close(); srv.closeAllConnections();
process.exit(failed);
