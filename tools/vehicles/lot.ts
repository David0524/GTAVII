/**
 * What the traffic shader costs, on the test lot: 16 simple cars filling the view, WebGL2 in software, 960 x 540. Prints the
 * median frame with and without them; about a minute for four variants. Run nothing else meanwhile. Says nothing about a graphics card, only which of two builds is dearer.
 *
 *   npx tsx tools/vehicles/lot.ts --dist=<dist> --out=<dir> --flags="now:,before:&vehnight=0" [--tier=high] [--lights] [--detail] [--cam=x,y,z,atx,aty,atz,fov] [--cars=taxi,ice_cream:4 (class:variant)]
 */
import { chromium } from 'playwright';
import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path';

const opt = Object.fromEntries(process.argv.slice(2).map((a) => { const m = /^--([^=]+)=?([\s\S]*)$/.exec(a)!; return [m[1], m[2] || '1']; }));
const DIST = path.resolve(opt.dist), OUT = path.resolve(opt.out); fs.mkdirSync(OUT, { recursive: true });
const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
const srv = http.createServer((q, r) => {
  const f = path.join(DIST, decodeURIComponent(new URL(q.url!, 'http://x').pathname)), p = f.endsWith('/') ? f + 'index.html' : f;
  if (!p.startsWith(DIST) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404).end(); return; }
  r.writeHead(200, { 'content-type': TYPES[path.extname(p)] ?? 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
await new Promise<void>((r) => srv.listen(0, r));
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const f of (opt.flags ?? 'now:').split(',')) {
  const i = f.indexOf(':'), name = f.slice(0, i), page = await browser.newPage({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 }); page.setDefaultTimeout(120_000);
  page.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) console.log(`${name} ERROR ${m.text().slice(0, 1800)}`); }); page.on('pageerror', (e) => console.log(`${name} PAGEERROR ${e.message.slice(0, 600)}`));
  await page.addInitScript('globalThis.__name = (f) => f;');
  await page.goto(`http://localhost:${(srv.address() as { port: number }).port}/?vehicles=1&webgl=1&quality=${opt.tier ?? 'high'}${f.slice(i + 1)}${opt.pano ? '&vehtool=1' : ''}`);
  await page.waitForFunction('window.__VEH');
  // --pano=file: mirror a street photographed in the city (1024 x 512 x 3 bytes, value v = (2^(b/28) - 1) / 256; streetShot.ts)
  if (opt.pano) await page.evaluate((b64) => { const s = atob(b64), f = new Float32Array(1024 * 512 * 4).fill(1); for (let i = 0; i < 1024 * 512; i++) for (let j = 0; j < 3; j++) f[i * 4 + j] = (2 ** (s.charCodeAt(i * 3 + j) / 28) - 1) / 256; (window as any).__VEHTOOL.holdPanorama(f); }, fs.readFileSync(opt.pano).toString('base64'));
  const r = await page.evaluate(async ([lights, detail, cam, cars]: any) => {
    const V = (window as any).__VEH; V.pause();
    const R = V.factory.createTrafficRenderer(40); V.scene.add(R.object); if (!detail) R.lod0Near = 0; // simple cars only
    const list = Array.from({ length: 16 }, (_, k) => ({ id: 900 + k, vclass: k % 3 ? 'sedan' : 'taxi', variant: k * 3, x: -4.2 + (k % 4) * 2.8, y: 0, z: -(3 - Math.floor(k / 4)) * 6.2, yaw: Math.PI, lights: lights ? 1 : 0, speed: 0 }));
    if (cars) { const n = cars.split(','); list.splice(n.length); list.forEach((v, i) => Object.assign(v, { vclass: n[i].split(':')[0], variant: Number(n[i].split(':')[1] ?? i), x: (i - (n.length - 1) / 2) * 3.4, z: -3 })); }
    const c = (cam || '0,1.6,6.5,0,1,-4,60').split(',').map(Number); V.setCamera(c[0], c[1], c[2], c[3], c[4], c[5], c[6]);
    const gl = V.renderer.backend.gl, px = new Uint8Array(4);
    const frame = () => { const t = performance.now(); V.renderOnce(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - t; };
    const many = (n: number) => Array.from({ length: n }, frame).sort((a, b) => a - b)[n >> 1];
    for (let k = 0; k < (detail ? 90 : 40); k++) { R.setInstances(list, V.camera.position); await new Promise((q) => setTimeout(q, 30)); frame(); }
    const calls = () => { const i = V.renderer.info.render, a = i.drawCalls; V.renderOnce(); return i.drawCalls >= a && !V.renderer.info.autoReset ? i.drawCalls - a : i.drawCalls; };
    const on = many(9), dOn = calls(), shot = V.capture(); R.object.visible = false; frame(); const dOff = calls(), off = many(9); return { on, off, shot, draws: dOn - dOff, full: [...R.promo.values()].filter((p: any) => p.live).length, close: [...R.promo.values()].filter((p: any) => p.fine).length };
  }, [!!opt.lights, !!opt.detail, opt.cam ?? '', opt.cars ?? '']);
  fs.writeFileSync(path.join(OUT, `${name}.png`), Buffer.from(r.shot.split(',')[1], 'base64'));
  console.log(`${name}: frame ${r.on.toFixed(0)} ms, without cars ${r.off.toFixed(0)} ms, cars ${(r.on - r.off).toFixed(0)} ms, ${r.draws} draws (all passes; ${r.full} in full detail, ${r.close} close-up)`); await page.close();
}
await browser.close(); srv.close(); srv.closeAllConnections();
