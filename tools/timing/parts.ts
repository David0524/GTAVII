/**
 * PERF's pixparts.ts (claude/perf-74), for High: chosen spots (--spots=name,x,z,yaw;...), finer parts of the city, frame time beside
 * CPU time, --hide=1 (leave a part out instead of painting it flat: no new shaders, so minutes instead of an hour, but what stood behind it
 * is then drawn), rows saved after every reading, and 'shadow redraw' (shadow maps kept as they are, not drawn again). --parts=a,b takes only those.
 *
 * Which part of the picture costs the pixel work? Two builds side by side on Low (oversight 12-24: Low +32% since 9.4). At each spot
 * one part of the scene at a time gets a flat material (same shape, same movement, no lighting or textures) and the GPU
 * process's CPU time per frame (/proc, all threads) is read against the untouched picture. What disappears is that part's shading.
 *   npx tsx tools/perf/pixparts.ts --a=<dist> --b=<dist> [--qa= --qb=] [--tier=low] [--frames=6] [--rounds=2] [--night] --out=<json>
 * Software rendering: compares builds and parts, says nothing about frame rates.
 */
import { chromium, type Page } from 'playwright';
import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path';
import { loadTerrain, heightAt } from '../../src/shared/terrain';
const opt = Object.fromEntries(process.argv.slice(2).map((a) => { const m = /^--([^=]+)=?([\s\S]*)$/.exec(a)!; return [m[1], m[2] || '1']; }));
const TIER = opt.tier ?? 'low', N = +(opt.frames ?? 6), ROUNDS = +(opt.rounds ?? 2), T0 = Date.now(), prog = (s: string) => console.error(`[${((Date.now() - T0) / 1000).toFixed(0)} s] ${s}`);
const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const serve = async (dir: string) => { const D = path.resolve(dir); const srv = http.createServer((q, r) => { const f = path.join(D, decodeURIComponent(new URL(q.url!, 'http://x').pathname)), p = f.endsWith('/') ? f + 'index.html' : f;
  if (!p.startsWith(D) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404).end(); return; } r.writeHead(200, { 'content-type': TYPES[path.extname(p)] ?? 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
  await new Promise<void>((r) => srv.listen(0, r)); return `http://localhost:${(srv.address() as { port: number }).port}`; };
const ticks = (pid: number) => { const s = fs.readFileSync(`/proc/${pid}/stat`, 'utf8'), f = s.slice(s.lastIndexOf(')') + 2).split(' '); return (+f[11] + +f[12]) * 10; };
const gpuOf = (root: number) => { const ps = fs.readdirSync('/proc').filter((d) => /^\d+$/.test(d)).map((d) => { try { const s = fs.readFileSync(`/proc/${d}/stat`, 'utf8'); return { pid: +d, up: +s.slice(s.lastIndexOf(')') + 2).split(' ')[1], cmd: fs.readFileSync(`/proc/${d}/cmdline`, 'utf8') }; } catch { return { pid: 0, up: 0, cmd: '' }; } });
  const mine = new Set([root]); for (let g = true; g;) { g = false; for (const p of ps) if (mine.has(p.up) && !mine.has(p.pid)) { mine.add(p.pid); g = true; } } const g = ps.find((p) => mine.has(p.pid) && p.cmd.includes('--type=gpu-process')); if (!g) throw new Error('no GPU process'); return g.pid; };
// on timing's walk (tools/timing/pair.ts): x, z, yaw toward the next point
const SPOTS: [string, number, number, number][] = opt.spots ? opt.spots.split(';').map((p) => { const [n, x, z, y] = p.split(','); return [n, +x, +z, +y]; }) : [['W 23rd', -100, -42, -90], ['Flatiron', -29, -42, -98], ['park edge', 28, -60, -47], ['park', 62, -92, 51], ['5th Ave north', -29, -100, 0]];
const PARTS = opt.parts?.split(',') ?? ['all', 'ground', 'new fronts', 'shops and rooms', 'other city', 'parks', 'vehicles', 'crowd', 'furniture', 'sky', 'other', 'shadow redraw'], SET = +(opt.settle ?? 2);
type Side = { name: string; page: Page; gpu: number; close: () => Promise<void>; errs: string[] };
const open = async (name: string, dir: string, q: string): Promise<Side> => {
  const base = await serve(dir); await loadTerrain(`${base}/data/terrain.bin`);
  const server = await chromium.launchServer({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), browser = await chromium.connect(server.wsEndpoint());
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } }); page.setDefaultTimeout(900_000); const errs: string[] = []; page.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  await page.addInitScript('globalThis.__name = (f) => f; Element.prototype.requestPointerLock = function () { return Promise.resolve(); };');
  await page.addInitScript(() => { const g = globalThis as any, E = (g.__ev = { frozen: false, held: [] as any[] }), raf = g.requestAnimationFrame.bind(g); const run = (f: any) => raf((t: number) => { if (E.frozen) { E.held.push(f); return; } f(t); }); g.requestAnimationFrame = run; g.__freeze = (on: boolean) => { E.frozen = on; if (!on) for (const f of E.held.splice(0)) run(f); }; });
  const [, x, z, yaw] = SPOTS[0];
  await page.goto(`${base}/?webgl=1&quality=${TIER}&fresh=1&title=0&hud=0&minimap=0&sound=0&seed=1974&autoq=0&adaptive=0&warm=0&timescale=0&time=13:00&cam=${[x, heightAt(x, z) + 1.85, z, yaw, 2].join(',')}${q ? '&' + q : ''}`);
  await page.waitForFunction('window.__T74 && window.__T74.drawnFrames > 0'); await page.evaluate('__T74.whenIdle()');
  await page.evaluate(() => {
    const g = globalThis as any, T = g.__T74, K = T.THREE; if (!K?.MeshBasicNodeMaterial) throw new Error('no three classes on __T74');
    const flat = new WeakMap<object, any>(), put = new Map<any, any>(), hid = new Map<any, number>();
    // same shape and cut-out as the material it stands for: position, alpha test, sides, blending
    const flatOf = (m: any) => { let f = flat.get(m); if (!f) { f = new K.MeshBasicNodeMaterial({ color: 0x808080, side: m.side, transparent: m.transparent, depthWrite: m.depthWrite, depthTest: m.depthTest, blending: m.blending, alphaTest: m.alphaTest, opacity: m.opacity, fog: false }); f.name = 'flat'; f.alphaMap = m.alphaMap ?? null; if (m.alphaTest > 0 && m.map) f.map = m.map; for (const k of ['positionNode', 'opacityNode', 'alphaTestNode', 'maskNode']) if (m[k]) f[k] = m[k]; f.polygonOffset = m.polygonOffset; f.polygonOffsetFactor = m.polygonOffsetFactor; f.polygonOffsetUnits = m.polygonOffsetUnits; flat.set(m, f); } return f; };
    const partOf = (o: any) => { let n = ''; for (let p = o; p && !p.isScene; p = p.parent) n = `${p.name || p.type}/${n}`; const top = n.split('/')[0], m = Array.isArray(o.material) ? o.material[0] : o.material, mn = `${m?.name ?? ''}`;
      if (/sky|Background|cloud/i.test(top + mn)) return 'sky'; if (/ground|asphalt|road|sidewalk|pavement|terrain|street_?decal|curb|paving/i.test(n + mn)) return 'ground'; if (/storefront|interior|room|tierC_windows/i.test(n + (o.name ?? '') + mn)) return 'shops and rooms'; if (/ext_|ext:|hero/i.test(n + mn)) return 'new fronts'; if (/^(world|skyline)/.test(top)) return 'other city'; if (/^parks/.test(top)) return 'parks'; if (/crowd|^character/i.test(top)) return 'crowd'; if (/^(vehicle|static-car|traffic|parked)/i.test(top)) return 'vehicles'; if (/^(streetFurniture|streetLights|signalHeads|furniture)/.test(top)) return 'furniture'; return 'other'; };
    g.__flat = (part: string | null) => { for (const [o, m] of put) if (o.material !== undefined) o.material = m; put.clear(); for (const [o, m] of hid) o.layers.mask = m; hid.clear(); let n = 0; T.scene.traverse((o: any) => { if (o.isLight && o.shadow && o.castShadow) { if (o.__auto === undefined) o.__auto = o.shadow.autoUpdate; o.shadow.autoUpdate = part === 'shadow redraw' ? false : o.__auto; n++; } }); if (part === 'shadow redraw') return n; n = 0; if (!part) return 0; T.scene.traverse((o: any) => { if (!o.material || !(o.isMesh || o.isPoints || o.isSprite) || o.isSprite) return; if (part !== 'all' && partOf(o) !== part) return; if (g.__hideMode) { hid.set(o, o.layers.mask); o.layers.mask = 0; n++; return; } put.set(o, o.material); o.material = Array.isArray(o.material) ? o.material.map(flatOf) : flatOf(o.material); n++; }); return n; };
    g.__names = () => { const c: Record<string, Record<string, number>> = {}; T.scene.traverseVisible((o: any) => { if (!o.material) return; const p = partOf(o), m = Array.isArray(o.material) ? o.material[0] : o.material, k = `${o.name || o.parent?.name || o.type} | ${m.name || m.type}`.replace(/\d+/g, '#'); (c[p] ??= {})[k] = (c[p][k] ?? 0) + 1; }); return Object.fromEntries(Object.entries(c).map(([p, v]) => [p, Object.entries(v).sort((a, b) => b[1] - a[1]).slice(0, 14)])); };
    g.__wait = async (n: number) => { for (let k = 0; k < n; k++) { const d = T.drawnFrames; await new Promise<void>((res) => { const t = () => (T.drawnFrames > d ? res() : requestAnimationFrame(t)); requestAnimationFrame(t); }); } };
    g.__finish = () => { const gl = T.renderer.backend.gl; gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); };
  });
  await page.evaluate(`globalThis.__hideMode = ${!!opt.hide}; __freeze(true)`);
  return { name, page, gpu: gpuOf(server.process().pid!), errs, close: async () => { await Promise.race([server.kill(), new Promise((r) => setTimeout(r, 10_000))]); } };
};
const S = await Promise.all([open('A', opt.a, opt.qa ?? ''), open('B', opt.b, opt.qb ?? '')]); prog('loaded');
type Row = { spot: string; part: string; side: number; ms: number; frame: number; draws: number; tris: number; flat: number }; const rows: Row[] = [];
const one = async (s: number, spot: (typeof SPOTS)[0], part: string | null) => {
  const [, x, z, yaw] = spot, P = S[s].page;
  const flat = await P.evaluate(async ({ settle, pose, part, night }) => { const g = globalThis as any, T = g.__T74; g.__freeze(false); T.worldClock.minutes = night ? 1350 : 780; T.setCamera(...pose); const n = g.__flat(part); await g.__wait(2); await Promise.race([(async () => { while (T.links?.pending?.() > 0) await g.__wait(1); })(), new Promise((r) => setTimeout(r, 60_000))]); await g.__wait(settle); g.__finish(); return n; }, { settle: SET, pose: [x, +(heightAt(x, z) + 1.85).toFixed(2), z, yaw, 2] as any, part, night: !!opt.night });
  const p0 = ticks(S[s].gpu); const r = await P.evaluate(async (n) => { const g = globalThis as any, T = g.__T74; let d = 0, t = 0; const t0 = performance.now(); for (let k = 0; k < n; k++) { await g.__wait(1); d += T.renderer.info.render.drawCalls; t += T.renderer.info.render.triangles; } g.__finish(); const wall = (performance.now() - t0) / n; g.__flat(null); g.__freeze(true); return [d / n, t / n, wall]; }, N);
  rows.push({ spot: spot[0], part: part ?? 'untouched', side: s, ms: (ticks(S[s].gpu) - p0) / N, frame: r[2], draws: r[0], tris: r[1], flat }); if (opt.out) fs.writeFileSync(opt.out + '.part', JSON.stringify(rows));
};
const settle = async (s: number, spot: (typeof SPOTS)[0]) => { const [, x, z, yaw] = spot; await S[s].page.evaluate(async (pose) => { const g = globalThis as any, T = g.__T74; g.__freeze(false); T.setCamera(...(pose as [])); await Promise.race([T.whenIdle(), new Promise((r) => setTimeout(r, 90_000))]); await g.__wait(20); g.__freeze(true); }, [x, +(heightAt(x, z) + 1.85).toFixed(2), z, yaw, 2] as any); };
const out: any = { a: opt.a, b: opt.b, qa: opt.qa, qb: opt.qb, tier: TIER, night: !!opt.night, rows }; const med = (l: number[]) => [...l].sort((x, y) => x - y)[l.length >> 1];
for (const spot of SPOTS) { for (const s of [0, 1]) await settle(s, spot); if (spot === SPOTS[0]) out.names = await Promise.all(S.map((x) => x.page.evaluate('__names()')));
  const conds: (string | null)[] = [null, ...PARTS]; for (let r = 0; r < ROUNDS; r++) for (const c of r % 2 ? [...conds].reverse() : conds) for (const s of r % 2 ? [1, 0] : [0, 1]) await one(s, spot, c);
  prog(`${spot[0]}: untouched ${[0, 1].map((s) => med(rows.filter((x) => x.spot === spot[0] && x.side === s && x.part === 'untouched').map((x) => x.ms)).toFixed(0)).join(' -> ')} ms`); fs.writeFileSync(opt.out, JSON.stringify(out)); }
for (const spot of SPOTS) { const v = (s: number, p: string, k: 'ms' | 'frame') => med(rows.filter((x) => x.spot === spot[0] && x.side === s && x.part === p).map((x) => x[k])); console.log(`${spot[0]}: frame ms untouched ${v(0, 'untouched', 'frame').toFixed(0)} -> ${v(1, 'untouched', 'frame').toFixed(0)}; frame ms each part takes, A -> B:`); for (const p of PARTS) console.log(`  ${p.padEnd(16)} ${(v(0, 'untouched', 'frame') - v(0, p, 'frame')).toFixed(0).padStart(6)} -> ${(v(1, 'untouched', 'frame') - v(1, p, 'frame')).toFixed(0).padStart(6)}`); }
const mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length), of = (s: number, p: string) => mean(rows.filter((x) => x.side === s && x.part === p).map((x) => x.ms)), base = [of(0, 'untouched'), of(1, 'untouched')];
console.log(`pixel work, CPU ms a frame of the GPU process, ${TIER}${opt.night ? ' night' : ' day'}: A ${base[0].toFixed(0)}, B ${base[1].toFixed(0)} (${((base[1] / base[0] - 1) * 100).toFixed(1)}%)`);
console.log('shading that disappears when a part goes flat: A -> B, growth, as % of A\'s frame');
for (const p of PARTS) { const a = base[0] - of(0, p), b = base[1] - of(1, p); console.log(`  ${p.padEnd(10)} ${a.toFixed(0).padStart(6)} -> ${b.toFixed(0).padStart(6)}   ${(b - a >= 0 ? '+' : '') + (b - a).toFixed(0)}   ${(((b - a) / base[0]) * 100).toFixed(1)}%   objects ${rows.find((x) => x.part === p && x.side === 0)?.flat} -> ${rows.find((x) => x.part === p && x.side === 1)?.flat}`); }
console.log('page errors', S.map((s) => s.errs.length), S.flatMap((s) => s.errs).slice(0, 3)); await Promise.all(S.map((s) => s.close())); process.exit(0);
