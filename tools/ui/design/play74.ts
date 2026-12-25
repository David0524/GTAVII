import { chromium } from 'playwright'; import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path'; import { loadTerrain, heightAt } from '../../src/shared/terrain';
const DIST = path.resolve('../dist2'), OUT = path.resolve(process.argv[2]), W = 1920, H = 1080; fs.mkdirSync(OUT, { recursive: true });
const T0 = Date.now(), say = (m: string) => fs.appendFileSync(path.join(OUT, 'log.txt'), `[${((Date.now() - T0) / 1000) | 0} s] ${m}\n`);
const TY: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { const f = path.join(DIST, decodeURIComponent(new URL(q.url!, 'http://x').pathname)), p = f.endsWith('/') ? f + 'index.html' : f; if (!p.startsWith(DIST) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404).end(); return; } r.writeHead(200, { 'content-type': TY[path.extname(p)] ?? 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
await new Promise<void>((r) => srv.listen(0, r)); const base = `http://localhost:${(srv.address() as any).port}`; await loadTerrain(`${base}/data/terrain.bin`);
const BWAY = JSON.parse(fs.readFileSync('../bway.json', 'utf8')).filter((p: number[]) => p[1] < 40 && p[1] > -1100);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await b.newPage({ viewport: { width: 192, height: 108 } }); page.setDefaultTimeout(1_200_000); page.on('pageerror', (e) => say('PAGEERROR ' + e.message.slice(0, 200)));
await page.addInitScript('globalThis.__name=(f)=>f; Element.prototype.requestPointerLock=function(){return Promise.resolve()};');
await page.goto(`${base}/?webgl=1&quality=high&fresh=1&title=0&sound=0&seed=1974&autoq=0&adaptive=0&warm=0&peds=70&maxveh=50&time=20:10&weather=clear&timescale=0`);
await page.waitForFunction('window.__T74 && window.__T74.drawnFrames > 0'); say('up');
await page.addStyleTag({ content: 'body *{visibility:hidden!important}canvas[data-shot]{visibility:visible!important}' }); await page.evaluate(`__T74.renderer.domElement.setAttribute('data-shot','1')`);
const frames = async (n: number) => { const k = await page.evaluate('__T74.drawnFrames') as number; await page.waitForFunction(`__T74.drawnFrames >= ${k + n}`, undefined, { polling: 100 }); };
const idle = async (ms: number) => { await page.waitForFunction('__T74.world.idle && !(__T74.builds?.skipped)', undefined, { timeout: ms, polling: 500 }).catch(() => say('not idle')); };
for (let i = 0; i < 200; i++) {
  const s = await page.evaluate(`(() => { const T = __T74; if (T.screen === 'cutscene') { try { T.ui.cinema.seek(T.ui.cinema.tl.duration - 0.05); } catch {} window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter' })); } return T.screen + ' ' + T.mode + ' ' + T.drawnFrames; })()`) as string;
  if (true) say(s); if (s.startsWith('play')) break; await page.waitForTimeout(2500);
}
const mask = async (k: any) => { await page.evaluate(([k, B]: any) => { const T = (window as any).__T74, H = T.THREE; if (T.__m) { T.scene.remove(T.__m); T.__m = null; } if (!k) return;
  const mat = new H.MeshBasicNodeMaterial({ color: 0xff00ff, side: 2, fog: false }); mat.toneMapped = false; let g;
  if (k === 'line') { const c = new H.CatmullRomCurve3(B.map(([x, z]: number[]) => new H.Vector3(x, 0, z)), false, 'centripetal'), n = 900, pos: number[] = [], idx: number[] = [], w = 1.5; for (let i = 0; i <= n; i++) { const p = c.getPointAt(i / n), t = c.getTangentAt(i / n), y = (T.surfaceAt(p.x, p.z) ?? 0) + 0.12; pos.push(p.x - t.z * w, y, p.z + t.x * w, p.x + t.z * w, y, p.z - t.x * w); if (i < n) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } g = new H.BufferGeometry(); g.setAttribute('position', new H.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); }
  else g = new H.PlaneGeometry(k * 8, k * 5);
  const m = new H.Mesh(g, mat); m.frustumCulled = false; if (k !== 'line') { const d = new H.Vector3(); T.camera.getWorldDirection(d); m.position.copy(T.camera.position).addScaledVector(d, k); m.quaternion.copy(T.camera.quaternion); } T.scene.add(m); T.__m = m; }, [k, BWAY]); };
const shot = async (n: string, masks: any[]) => {
  await page.setViewportSize({ width: W, height: H }); await page.waitForFunction('__T74.renderer.domElement.width > 192'); await page.evaluate('__T74.freeze(true)'); await frames(5);
  await page.screenshot({ path: path.join(OUT, n + '.png'), timeout: 300_000 }); say(n + ' ' + await page.evaluate('JSON.stringify([__T74.camera.position.toArray().map((v)=>+v.toFixed(1)), __T74.mode, __T74.screen, __T74.player.pos])'));
  for (const k of masks) { await mask(k); await frames(3); await page.screenshot({ path: path.join(OUT, `${n}_m${k}.png`), timeout: 300_000 }); say(`${n} mask ${k}`); }
  fs.writeFileSync(path.join(OUT, n + '_cam.json'), await page.evaluate('(() => { const c = __T74.camera; return JSON.stringify({ p: c.position.toArray(), view: c.matrixWorldInverse.elements, proj: c.projectionMatrix.elements }); })()') as string);
  await mask(null); await page.setViewportSize({ width: 192, height: 108 }); await page.evaluate('__T74.freeze(false)');
};
await page.evaluate(() => { const T = (window as any).__T74; const x = 4.5, z = -72; T.player.teleport(x, (T.surfaceAt(x, z) ?? 0) + 0.05, z, 0.3); });
await frames(14); await idle(150_000); await frames(4); await shot('hud', ['line', 40]);
const at = (x: number, h: number, z: number, yaw: number, pitch: number) => page.evaluate((p) => (window as any).__T74.setCamera(...p), [x, heightAt(x, z) + h, z, yaw, pitch]);
for (const [n, p, m] of [['flat', [33, 1.8, -74, 162, 20], [135]], ['bway', [-1, 1.8, -106, 16, 6], []]] as [string, number[], any[]][]) { await at(p[0], p[1], p[2], p[3], p[4]); await frames(4); await idle(60_000); await shot(n, m); }
say('done'); await b.close(); srv.close(); process.exit(0);
