/**
 * A car beaten many times over on the test lot, to see that it stays a car: `npx tsx tools/vehicles/beaten.ts --dist= --out= [--tiers=low,high] [--n=60] [--car=bancroft_cab]`.
 * Prints how far the drawn mesh reaches past the straight car.
 */
import { chromium } from 'playwright';
import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path';

const opt = Object.fromEntries(process.argv.slice(2).map((a) => { const m = /^--([^=]+)=?([\s\S]*)$/.exec(a)!; return [m[1], m[2] || '1']; }));
const DIST = path.resolve(opt.dist), OUT = path.resolve(opt.out); fs.mkdirSync(OUT, { recursive: true });
const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => { const f = path.join(DIST, decodeURIComponent(new URL(q.url!, 'http://x').pathname)), p = f.endsWith('/') ? f + 'index.html' : f; if (!p.startsWith(DIST) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404).end(); return; } r.writeHead(200, { 'content-type': TYPES[path.extname(p)] ?? 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
await new Promise<void>((r) => srv.listen(0, r));
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const tier of (opt.tiers ?? 'low,high').split(',')) {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 }); page.setDefaultTimeout(120_000); page.on('pageerror', (e) => console.log(`${tier} PAGEERROR ${e.message.slice(0, 300)}`));
  await page.addInitScript('globalThis.__name = (f) => f;');
  await page.goto(`http://localhost:${(srv.address() as { port: number }).port}/?vehicles=1&webgl=1&quality=${tier}&time=13:00`);
  await page.waitForFunction('window.__VEH');
  const r = await page.evaluate(async ([n, id]: any) => {
    const V = (window as any).__VEH; V.pause();
    const car = V.factory.spawn(V.world, V.scene, id, { x: 0, y: 0.4, z: -3, yaw: 2.6 }, 3);
    V.setCamera(0, 1.7, 5, 0, 0.7, -3, 50);
    const size = () => { const out: Record<string, number[]> = {}; car.object.updateMatrixWorld(true); car.object.traverse((m: any) => { if (!m.isMesh || !m.geometry?.getAttribute('position') || !/^car/.test(m.name)) return; const p = m.geometry.getAttribute('position'); let a = 0, b = 0, c = 0; for (let i = 0; i < p.count; i++) { a = Math.max(a, Math.abs(p.getX(i))); b = Math.max(b, p.getY(i)); c = Math.max(c, Math.abs(p.getZ(i))); } out[m.name + '#' + m.id] = [a, b, c].map((x) => +x.toFixed(2)); }); return out; };
    const draw = async (k: number) => { for (let i = 0; i < k; i++) { car.update(1 / 60); V.renderOnce(); await new Promise((q) => setTimeout(q, 10)); } };
    await draw(30); const before = size();
    const o = car.object.position, P = (x: number, y: number, z: number) => car.object.localToWorld(o.clone().set(x, y, z));
    for (let k = 0; k < n; k++) {
      const s = Math.sin(k * 12.9898) * 43758.5453, u = s - Math.floor(s), side = k & 1 ? 1 : -1;
      if (k % 4 === 0) car.roofCrush(o.clone().set(side * 0.4, 1.35, u - 0.5), 0.3); else car.dent(P(side * 0.95, 0.65, (u - 0.5) * 4.6), 0.18, 0.7, k % 4 === 1 ? { flat: [-side, 0, 0] } : undefined);
      car.applyDamage(['front', 'rear', 'left', 'right'][k % 4], 0.12); if (k % 6 === 0) await draw(1);
    }
    await draw(40); let g = 0; while (car.stepDents() && g++ < 9999); await draw(20);
    // which part of the drawn mesh reaches out
    const one = (car as any).one, far: string[] = []; if (one?.base) { const g = one.mesh.geometry.getAttribute('position'), f = one.base.first; one.names.forEach((nm: string, i: number) => { const e = f[i + 1] ?? one.base.plain, src = one.parts.get(nm).geometry.getAttribute('position'); let m = 0; for (let v = f[i]; v < e; v++) m = Math.max(m, Math.abs(g.getX(v)), Math.abs(g.getY(v))); if (m > 1.9 || src.count !== e - f[i]) far.push(`${nm} ${m.toFixed(2)} joined ${e - f[i]} part ${src.count} ${src.isInterleavedBufferAttribute ? 'interleaved' : ''}`); }); }
    return { before, after: size(), far, shot: V.capture() };
  }, [Number(opt.n ?? 60), opt.car ?? 'bancroft_cab']);
  fs.writeFileSync(path.join(OUT, `${tier}.png`), Buffer.from(r.shot.split(',')[1], 'base64')); console.log(tier, JSON.stringify(r.before), '->', JSON.stringify(r.after), r.far.join('; ')); await page.close();
}
await browser.close(); srv.close(); srv.closeAllConnections();
