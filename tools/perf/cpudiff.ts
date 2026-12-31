/**
 * Which functions make one build's frame dearer than another's on the main thread? Each side is opened by itself on a fresh page (a start without rooms is opened
 * again), stands at each spot by day and at night with GL draws dropped until the fronts are complete and nothing new was built for 5 s, and is profiled (CPU samples, 0.5 ms) for --sec.
 * Time of every function with all it calls, per drawn frame, summed by name; the median over the visits. Sides go in the order A B B A ...
 *   npx tsx tools/perf/cpudiff.ts "--sides=<distA>[?query];<distB>[?query]" --spots='17,-52,0;-588,-1728,0' --out=perf-out/<name> [--quality=high] [--rounds=2] [--sec=15] [--night=0|1|both]
 * More than two sides: each against the first. Needs unminified builds. Software machine: shares and differences, not real times.
 */
import { chromium } from 'playwright';
import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path';
import { loadTerrain, heightAt } from '../../src/shared/terrain';
import { FRONTS } from './frontsready';
const arg = (k: string, d: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const SIDES = arg('sides', '').split(';').map((s) => { const i = s.indexOf('?'); return { dir: path.resolve(i < 0 ? s : s.slice(0, i)), q: i < 0 ? '' : s.slice(i + 1) }; }), SPOTS = arg('spots', '').split(';').map((s) => s.split(',').map(Number)), OUT = path.resolve(arg('out', 'perf-out/cpudiff')), Q = arg('quality', 'high'), ROUNDS = +arg('rounds', '2'), SEC = +arg('sec', '15'), NIGHTS = arg('night', 'both') === 'both' ? [false, true] : [arg('night', '0') === '1'];
fs.mkdirSync(OUT, { recursive: true });
const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ogg': 'audio/ogg', '.svg': 'image/svg+xml' };
const serve = async (dir: string) => { const srv = http.createServer((q, r) => { const f = path.join(dir, decodeURIComponent(new URL(q.url!, 'http://x').pathname)), p = f.endsWith('/') ? f + 'index.html' : f;
  if (!p.startsWith(dir) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404).end(); return; } r.writeHead(200, { 'content-type': TYPES[path.extname(p)] ?? 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }); await new Promise<void>((r) => srv.listen(0, r)); return `http://localhost:${(srv.address() as { port: number }).port}`; };
const t0 = Date.now(), say = (m: string) => console.log(`[${String(Math.round((Date.now() - t0) / 1000)).padStart(4)} s] ${m}`), wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
type Visit = { side: number; spot: number; night: boolean; frames: number; frameMs: number; longest: number; cars: number; peds: number; draws: number; carts: number | null; incl: [string, number][]; self: [string, number][] };
const V: Visit[] = [], bases = await Promise.all(SIDES.map((s) => serve(s.dir))); await loadTerrain(`${bases[0]}/data/terrain.bin`);
const pose = (i: number) => { const [x, z, yaw] = SPOTS[i]; return [x, +(1.85 + heightAt(x, z)).toFixed(2), z, yaw ?? 0, 2]; };
const visit = async (side: number) => {
  for (let tries = 1; ; tries++) {
    const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), page = await browser.newPage({ viewport: { width: 960, height: 540 } }); page.setDefaultTimeout(600_000);
    try {
      await page.addInitScript(() => { const g = globalThis as any; g.__name = (f: unknown) => f; Element.prototype.requestPointerLock = function () { return Promise.resolve(); }; g.__cb = []; const raf = g.requestAnimationFrame.bind(g); g.requestAnimationFrame = (f: FrameRequestCallback) => raf((t: number) => { const a = performance.now(); try { f(t); } finally { g.__cb.push(performance.now() - a); } });
        const G = WebGL2RenderingContext.prototype as any; for (const m of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) { const o = G[m]; G[m] = function (...a: unknown[]) { return g.__drop ? undefined : o.apply(this, a); }; } });
      await page.goto(`${bases[side]}/?webgl=1&quality=${Q}&fresh=1&title=0&hud=0&minimap=0&sound=0&seed=1974&autoq=0&adaptive=0&timescale=0&time=13:00&cam=${pose(0).join(',')}${SIDES[side].q ? '&' + SIDES[side].q : ''}`);
      await page.waitForFunction('window.__T74 && window.__T74.drawnFrames > 0'); await page.evaluate('window.__drop = true'); await wait(45_000);
      if (!await page.evaluate('!!window.__T74.interiors')) { say(`side ${side}: no rooms, opened again (${tries})`); if (tries < 6) continue; throw new Error('no rooms in 6 starts'); }
      const cdp = await page.context().newCDPSession(page); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 });
      for (const night of NIGHTS) for (let spot = 0; spot < SPOTS.length; spot++) {
        await page.evaluate(({ p, night }) => { const T = (window as any).__T74; T.worldClock.minutes = night ? 1350 : 780; T.setCamera(...p); }, { p: pose(spot), night }); await wait(8000);
        let n = 0; for (const end = Date.now() + 240_000; n < 3 && Date.now() < end;) { n = (await page.evaluate(FRONTS) as { ready: boolean }).ready ? n + 1 : 0; await wait(1000); } if (n < 3) say(`side ${side} spot ${spot}: FRONTS NOT COMPLETE`);
        for (let was = -1, still = Date.now(), end = Date.now() + 90_000; Date.now() < end && Date.now() - still < 5000;) { const b = await page.evaluate('__T74.nodeBuilds?.builds ?? 0') as number; if (b !== was) { was = b; still = Date.now(); } await wait(500); }
        await page.evaluate('__cb.length = 0; window.__f0 = __T74.drawnFrames'); await cdp.send('Profiler.start'); await wait(SEC * 1000); const { profile } = await cdp.send('Profiler.stop');
        const s = await page.evaluate(() => { const g = window as any, T = g.__T74, c = T.camera.position, cb = g.__cb.filter((x: number) => x > 3).sort((a: number, b: number) => a - b), near = (l: any[]) => (l ?? []).filter((v) => Math.hypot(v.x - c.x, v.z - c.z) < 60).length; return { frames: T.drawnFrames - g.__f0, frameMs: cb[cb.length >> 1] ?? 0, longest: cb[cb.length - 1] ?? 0, cars: near(T.sim?.vehicles), peds: near(T.sim?.peds), draws: T.renderer.info.render.drawCalls, carts: T.carts?.count ?? null }; });
        const N = new Map(profile.nodes.map((x) => [x.id, x])), up = new Map<number, number>(); for (const x of profile.nodes) for (const c of x.children ?? []) up.set(c, x.id);
        const nm = (id: number) => { const c = N.get(id)!.callFrame; return c.functionName || `(anonymous ${path.basename(c.url || '')})`; }, incl = new Map<string, number>(), self = new Map<string, number>(), lists = new Map<number, string[]>();
        const names = (id: number) => { let l = lists.get(id); if (!l) { const S = new Set<string>(); for (let x: number | undefined = id; x !== undefined; x = up.get(x)) S.add(nm(x)); lists.set(id, (l = [...S])); } return l; };
        profile.samples!.forEach((id, i) => { const d = (profile.timeDeltas![i + 1] ?? 0) / 1000 / Math.max(1, s.frames); self.set(nm(id), (self.get(nm(id)) ?? 0) + d); for (const k of names(id)) incl.set(k, (incl.get(k) ?? 0) + d); });
        V.push({ side, spot, night, ...s, incl: [...incl], self: [...self] }); fs.writeFileSync(path.join(OUT, 'cpudiff.json'), JSON.stringify({ sides: SIDES, spots: SPOTS, visits: V })); say(`side ${side} spot ${spot} ${night ? 'night' : 'day'}: ${s.frames} frames, typical ${s.frameMs.toFixed(1)} ms, longest ${s.longest.toFixed(0)}, cars ${s.cars}, people ${s.peds}, draws ${s.draws}, carts ${s.carts}`);
      }
      return;
    } finally { await Promise.race([browser.close(), wait(10_000)]); }
  }
};
for (let r = 0; r < ROUNDS; r++) { const o = SIDES.map((_, i) => i); if (r % 2) o.reverse(); for (const i of o) await visit(i); }
const med = (l: number[]) => { const a = [...l].sort((x, y) => x - y); return a.length ? (a[(a.length - 1) >> 1] + a[a.length >> 1]) / 2 : 0; };
for (let b = 1; b < SIDES.length; b++) for (let spot = 0; spot < SPOTS.length; spot++) for (const night of NIGHTS) {
  const of = (s: number) => V.filter((v) => v.side === s && v.spot === spot && v.night === night), A = of(0), B = of(b); console.log(`\n== spot ${SPOTS[spot]} ${night ? 'night' : 'day'}: ${path.basename(path.dirname(SIDES[0].dir))}?${SIDES[0].q} -> ${path.basename(path.dirname(SIDES[b].dir))}?${SIDES[b].q}; typical callback ${med(A.map((v) => v.frameMs)).toFixed(1)} -> ${med(B.map((v) => v.frameMs)).toFixed(1)} ms`);
  for (const k of ['incl', 'self'] as const) { const M = (l: Visit[]) => { const m = l.map((v) => new Map(v[k])), all = new Set(m.flatMap((x) => [...x.keys()])); return new Map([...all].map((n) => [n, m.map((x) => x.get(n) ?? 0)])); }, a = M(A), c = M(B);
    const d = [...new Set([...a.keys(), ...c.keys()])].filter((n) => !/^\((root|idle|program)\)$/.test(n)).map((n) => { const x = a.get(n) ?? [0], y = c.get(n) ?? [0]; return { n, x, y, d: med(y) - med(x), clear: Math.min(...y) > Math.max(...x) || Math.max(...y) < Math.min(...x) }; }).sort((p, q) => Math.abs(q.d) - Math.abs(p.d)).slice(0, k === 'incl' ? 34 : 14);
    console.log(k === 'incl' ? '  with all it calls, ms a frame (* = every visit of one side above every visit of the other)' : '  itself only'); for (const e of d) console.log(`   ${e.d >= 0 ? '+' : ''}${e.d.toFixed(2).padStart(5)} ${e.clear ? '*' : ' '} ${med(e.x).toFixed(2).padStart(6)} -> ${med(e.y).toFixed(2).padEnd(6)} ${e.n}`); }
}
process.exit(0);
