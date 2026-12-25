/**
 * A merged set of fronts that was swapped in while nothing of it was in view: does it hitch or flash when it is first seen?
 *   npx tsx tools/integration/firstSight.ts --dist=<dist> [--gpu] [--frames=40] [--q=extra&params]
 * Stands on W 23rd, leaves for W 33rd (the fronts that stay are merged anew, out of view), then looks at one of those fronts from 35 m and
 * times every frame. Then away and back once more, when all of it has been drawn before: that is the measure to compare with.
 * A flash is a frame in which the plain shell is already gone (its tile shows lod0) and the set is not complete yet.
 */
import { chromium } from 'playwright'; import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path';
const opt = Object.fromEntries(process.argv.slice(2).map((a) => { const m = /^--([^=]+)=?([\s\S]*)$/.exec(a)!; return [m[1], m[2] || '1']; })), DIST = path.resolve(opt.dist), GPU = !!opt.gpu, N = Number(opt.frames ?? 40);
const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, r) => { const f = path.join(DIST, decodeURIComponent(new URL(q.url!, 'http://x').pathname)), p = f.endsWith('/') ? f + 'index.html' : f; if (!p.startsWith(DIST) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404).end(); return; } r.writeHead(200, { 'content-type': TYPES[path.extname(p)] ?? 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
await new Promise<void>((r) => srv.listen(0, r)); const base = `http://localhost:${(srv.address() as { port: number }).port}`, t0 = Date.now(), say = (s: string) => console.log(`[${String(Math.round((Date.now() - t0) / 1000)).padStart(4)} s] ${s}`);
const browser = await chromium.launch({ args: GPU ? ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader', '--use-vulkan=swiftshader', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 192, height: 108 } }); page.setDefaultTimeout(1_500_000); await page.addInitScript('globalThis.__name = (f) => f;');
page.on('pageerror', (e) => { say(`PAGEERROR ${e.message.slice(0, 300)}`); process.exitCode = 1; });
const W23 = [-29, 1.58, -42, 103.4, 3.7], W33 = [-770, 3, -831, 60, 2];
await page.goto(`${base}/?${GPU ? '' : 'webgl=1&'}quality=high&fresh=1&title=0&hud=0&minimap=0&sound=0&seed=1974&autoq=0&adaptive=0&warm=0&timescale=0&time=13:00&weather=clear&cam=${W23.join(',')}${opt.q ? '&' + opt.q : ''}`);
await page.waitForFunction('window.__T74 && window.__T74.drawnFrames > 0');
const quiet = async (what: string) => { // tiles in, no set waiting, nothing put off, no program linking, 6 drawn frames in a row
  let n = 0, last = -1; const end = Date.now() + 900_000;
  while (n < 6 && Date.now() < end) { const [f, busy] = await page.evaluate('[__T74.drawnFrames, !__T74.world.idle || (!!__T74.world.heroes.next && [...__T74.world.heroes.heroes.values()].some((h) => h.pending !== undefined)) || (__T74.builds?.skipped ?? 0) > 0 || (__T74.links?.stats?.pending ?? 0) > 0 || (globalThis.__T74.world.heroes.nextBuild ? true : false)]') as [number, boolean]; if (busy) n = 0; else if (f !== last) n++; last = f; await page.waitForTimeout(200); }
  say(`${what}: ${n >= 6 ? 'quiet' : 'NEVER QUIET'}, ${await page.evaluate('(() => { const H = __T74.world.heroes, M = H.merged; return `${H.heroIds.size} fronts in, set drawn complete: ${M && __T74.builds.shown(M.group)}, meshes in view ${M ? M.group.children.filter((o) => o.visible && o.geometry.drawRange.count > 0).length : 0} of ${M ? M.group.children.length : 0}`; })()')}`);
};
const go = (p: number[]) => page.evaluate((q) => (window as any).__T74.setCamera(...q), p);
const look = (p: number[], n: number) => page.evaluate(async ([p, n]) => {
  const T = (window as any).__T74, H = T.world.heroes, out: number[][] = []; let f = T.drawnFrames, t = performance.now(), set = H.merged; T.setCamera(...(p as number[]));
  while (out.length < (n as number)) { await new Promise((r) => requestAnimationFrame(r)); if (T.drawnFrames === f) continue; const now = performance.now(); f = T.drawnFrames;
    const M = H.merged, inView = M.group.children.filter((o: any) => o.visible && o.geometry.drawRange.count > 0).length, whole = T.builds.shown(M.group), shells = [...H.heroes.values()].filter((h: any) => h.group?.visible && H.heroIds.has(h.id)).length;
    out.push([Math.round(now - t), inView, whole ? 1 : 0, shells, T.builds.skipped ?? 0, M === set ? 0 : 1]); set = M; t = now; }
  return out; }, [p, n] as const);
const tell = (what: string, r: number[][]) => { const ms = r.map((q) => q[0]), med = [...ms].sort((a, b) => a - b)[ms.length >> 1], flash = r.filter((q) => q[3] > 0 && q[1] > 0 && !q[2]).length, first = r.findIndex((q) => q[2] && q[1] > 0);
  say(`${what}: longest frame ${Math.max(...ms)} ms (number ${ms.indexOf(Math.max(...ms)) + 1}), median ${med} ms; complete from frame ${first + 1}; flash frames ${flash}`); say(`  frames [ms, meshes, complete, fronts shown, put off, new set]: ${r.slice(0, 16).map((q) => q.join('/')).join('  ')}`); return flash; };
await quiet('W 23rd'); await go(W33); await quiet('W 33rd, W 23rd left');
const spot = await page.evaluate(() => { const T = (window as any).__T74, H = T.world.heroes, c = T.camera.position; let best: number[] | null = null, bd = 1e9; for (const id of H.heroIds) { const h = H.heroes.get(id); if (!h || h.group?.visible) continue; for (const [x, z, nx, nz, L] of H.frontsOf(id)) { if (L < 8) continue; const d = Math.hypot(x - c.x, z - c.z); if (d < bd) { bd = d; const tx = -nz, tz = nx, mx = x + tx * L / 2, mz = z + tz * L / 2; best = [mx + nx * 25, 0, mz + nz * 25, Math.atan2(nx, nz) * 180 / Math.PI, 4, d]; (globalThis as any).__front = id; } } } if (best) best[1] = (T.surfaceAt?.(best[0], best[2]) ?? 0) + 1.7; return best; });
if (!spot) { say('no installed front out of view: nothing to look at'); process.exitCode = 1; } else {
  say(`looking at ${await page.evaluate('globalThis.__front')} from ${spot.slice(0, 5).map((v) => v.toFixed(1)).join(', ')} (${Math.round(spot[5])} m away before)`);
  const flash = tell('first sight', await look(spot.slice(0, 5), N)); if (opt.pic) await page.screenshot({ path: opt.pic }); await quiet('there');
  await go(W33); await quiet('W 33rd again'); tell('second sight', await look(spot.slice(0, 5), N)); await quiet('there');
  await page.evaluate((p) => (window as any).__T74.setCamera(p[0], p[1], p[2], p[3] + 180, p[4]), spot); await quiet('turned away'); tell('turned back', await look(spot.slice(0, 5), 12));
  if (flash) process.exitCode = 1;
}
// the street that was left: are its fronts back, and if not, what does each missing one wait for?
const back = async (what: string) => { await go(W33); await quiet(`${what}: W 33rd`); const f0 = await page.evaluate('__T74.drawnFrames') as number; await go(W23);
  const MISS = `(() => { const T = __T74, H = T.world.heroes, c = T.camera.position; return [...H.heroes.values()].filter((h) => { const b = h.box ?? H.boxOf(h.id); return Math.hypot(Math.max(b[0] - c.x, 0, c.x - b[1]), Math.max(b[2] - c.z, 0, c.z - b[3])) < 120 && !H.heroIds.has(h.id); }).map((h) => ({ id: h.id, group: !!h.group, arrays: !!h.arrays, pending: h.pending ?? null, building: h.building, gone: h.gone, chunks: [...h.chunks].join(' ') })); })()`;
  await page.waitForFunction(`__T74.drawnFrames > ${f0 + 5} && __T74.world.idle`); for (let i = 0; i < 40; i++) { const m = await page.evaluate(MISS) as unknown[], f = await page.evaluate('__T74.drawnFrames') as number; if (!m.length || i % 8 === 0 || i === 39) say(`${what}: ${m.length} near fronts missing ${f - f0} frames after the return ${JSON.stringify(m.slice(0, 6))} ${JSON.stringify(await page.evaluate('(() => { const H = __T74.world.heroes, N = H.next; return { next: N ? [N.ids.size, N.frames, __T74.builds.shown(N.set.group)] : null, queued: !!H.nextBuild, put: __T74.builds.skipped, links: __T74.links?.stats?.pending }; })()'))}`); if (!m.length) return; await page.waitForTimeout(4000); }
  // still not in: which parts of the waiting set does the renderer meet, and which are never ready?
  say(`${what}: the waiting set's parts [met, ready, drawn count, order]: ${await page.evaluate(async () => { const T = (window as any).__T74, H = T.world.heroes, P = T.renderer._pipelines, is = P.isReady, dir = T.renderer._renderObjectDirect, g = H.next?.set.group; if (!g) return 'none waits';
    const met = new Map<string, number[]>(), at = (o: any) => { if (o.parent !== g) return null; const k = o.userData.key + (o.name ? `(${o.name})` : ''); let v = met.get(k); if (!v) met.set(k, (v = [0, 0, 0, o.geometry.drawRange.count])); return v; };
    P.isReady = function (ro: any) { const ok = is.call(P, ro), v = at(ro.object); if (v) { v[1]++; if (ok) v[2]++; } return ok; }; const all = T.renderer._handleObjectFunction === dir; const w = function (this: any, ...a: any[]) { const v = at(a[0]); if (v) v[0]++; return dir.apply(this, a); }; T.renderer._renderObjectDirect = w; if (all) T.renderer._handleObjectFunction = w;
    const f = T.drawnFrames; while (T.drawnFrames < f + 6) await new Promise((r) => requestAnimationFrame(r)); P.isReady = is; T.renderer._renderObjectDirect = dir; if (all) T.renderer._handleObjectFunction = dir;
    return JSON.stringify({ whole: g.userData.whole, visible: g.visible, never: g.children.filter((o: any) => o.visible && o.geometry.drawRange.count > 0 && !met.has(o.userData.key + (o.name ? `(${o.name})` : ''))).map((o: any) => o.userData.key), met: Object.fromEntries(met) }); })}`);
  process.exitCode = 1; };
await back('return 1'); await back('return 2');
const ran = await page.evaluate('__T74.backend'); say(`backend ${ran}`); if (ran !== (GPU ? 'webgpu' : 'webgl2')) { say('FAIL: wrong backend'); process.exitCode = 1; }
await browser.close(); srv.close();
