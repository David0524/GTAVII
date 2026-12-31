/**
 * Instance data that changes without saying so. src/render/stillTables.ts sends a "dynamic" attribute only when its version moved, so code
 * that writes into the array and forgets `needsUpdate = true` leaves something standing still that should move. This walks a built game past
 * four places at four hours, in rain, and compares the content of every instance matrix and every dynamic attribute with its version.
 *
 *   npx tsx tools/perf/unmarked.ts --dist=dist [--tier=low,high] [--q=extra=1&params=2] [--sec=20]      exit code 1 when it finds one
 *   --proof changes one instance matrix behind the game's back: the tool must report it
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { chromium } from 'playwright';
import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path';

const opt = Object.fromEntries(process.argv.slice(2).map((a) => { const m = /^--([^=]+)=?([\s\S]*)$/.exec(a)!; return [m[1], m[2] || '1']; })), DIST = path.resolve(opt.dist ?? 'dist');
const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => {
  const f = path.join(DIST, decodeURIComponent(new URL(q.url!, 'http://x').pathname)), p = f.endsWith('/') ? f + 'index.html' : f;
  if (!p.startsWith(DIST) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404).end(); return; }
  r.writeHead(200, { 'content-type': TYPES[path.extname(p)] ?? 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
await new Promise<void>((r) => srv.listen(0, r)); const base = `http://localhost:${(srv.address() as { port: number }).port}`; let bad = 0;
for (const tier of (opt.tier ?? 'low,high').split(',')) {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), page = await b.newPage({ viewport: { width: 640, height: 360 } }); page.setDefaultTimeout(600_000);
  await page.addInitScript('globalThis.__name = (f) => f;');
  await page.addInitScript(() => { for (const m of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) (WebGL2RenderingContext.prototype as any)[m] = () => undefined; });
  await page.goto(`${base}/?webgl=1&quality=${tier}&fresh=1&title=0&hud=0&sound=0&seed=1974&autoq=0&adaptive=0&weather=rain&wetness=1&time=13:00&cam=-118,3.5,-42,-90,2${opt.q ? '&' + opt.q : ''}`);
  await page.waitForFunction('window.__T74 && window.__T74.drawnFrames > 3'); await page.evaluate('Promise.race([__T74.whenIdle(), new Promise((r) => setTimeout(r, 120000))])');
  const res = await page.evaluate(async ({ ms, proof }) => {
    const T = (globalThis as any).__T74, raf = () => new Promise((r) => requestAnimationFrame(r)), seen = new WeakMap<object, [number, number]>(), found = new Map<string, number>(), kinds = new Set<string>(); let checks = 0, marked = 0, frames = 0, victim: any = null;
    const hash = (a: Float32Array) => { const w = new Uint32Array(a.buffer, a.byteOffset, Math.min(a.byteLength, 1 << 17) >> 2); let h = w.length; for (let i = 0; i < w.length; i++) h = Math.imul(h ^ w[i], 16777619); return h; };
    const look = (o: any, name: string, at: any) => {
      const q = at?.isInterleavedBufferAttribute ? at.data : at; if (!(q?.array instanceof Float32Array) || !q.array.length) return; checks++;
      let t = o; while (t.parent && !t.parent.isScene) t = t.parent;
      const k = `${t.name || t.type}/${o.name || o.type}:${name}`.replace(/-?\d+/g, '#'), h = hash(q.array), p = seen.get(q); kinds.add(k);
      if (p && p[1] !== h) { if (p[0] === q.version) found.set(k, (found.get(k) ?? 0) + 1); else marked++; } seen.set(q, [q.version, h]);
    };
    for (const [x, y, z, yaw, hour] of [[-118, 3.5, -42, -90, 13], [45, 3.5, -76, -60, 22], [-29, 3.5, -105, 0, 6], [-20, 30, -44, -80, 18]]) {
      if (T.worldClock) T.worldClock.minutes = hour * 60; const t = performance.now();
      while (performance.now() - t < ms) {
        const s = (performance.now() - t) / 1000; T.setCamera(x + s * 1.5, y, z, yaw + s * 3.3, 0); await raf(); if (++frames % 2) continue;
        T.scene.traverse((o: any) => {
          if (o.isInstancedMesh) { look(o, 'instanceMatrix', o.instanceMatrix); victim ??= o; }
          const g = o.geometry; if (g) for (const k in g.attributes) { const a = g.attributes[k]; if ((a.isInterleavedBufferAttribute ? a.data.usage : a.usage) === 35048) look(o, k, a); }
        });
        if (proof && victim && frames % 20 === 0) victim.instanceMatrix.array[12] += 0.01; // no needsUpdate, on purpose
      }
    }
    return { frames, checks, marked, kinds: kinds.size, found: [...found] };
  }, { ms: +(opt.sec ?? 20) * 1000, proof: !!opt.proof });
  console.log(`${tier}: ${res.frames} frames, ${res.checks} checks of ${res.kinds} kinds, ${res.marked} changes said so, ${res.found.length ? 'NOT SAID: ' + res.found.map(([k, n]) => `${k} (${n}x)`).join(', ') : 'none unsaid'}`); bad += res.found.length; await b.close();
}
srv.close(); process.exit(bad ? 1 : 0);
