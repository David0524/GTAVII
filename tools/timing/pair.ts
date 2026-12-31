/**
 * Two builds (or one build with two switches) timed against each other on one machine, frame for frame.
 * Both pages load at once; then short blocks alternate (A B, B A, ...) with the other page frozen, so timed work never overlaps
 * and machine drift falls on both. Same poses both sides: the result is the median of per-pose ratios with a 95% bootstrap range.
 *
 *   npx tsx tools/timing/pair.ts --a=<dist> --b=<dist> [--qa=..] [--qb=..] --tier=low --frames=120 --out=<json>
 *   more than two, each against the first: --sides='<dist>;<dist>?vehinst=0;<dist>?vehone=0'  (up to 4 on Low, 2 on High; there no more than 2 or 3 far-apart spots a run, or the page dies for lack of memory)
 *   --stations=4 stands still at 4 spots instead of walking, each warmed first: use it on High, where a walk of few frames streams and builds all the time
 *   --spots='x,z,yaw;x,z,yaw' stands at given spots instead (yaw in degrees); people and cars within 60 m are counted
 *   --pace=1.5 walks at a player's speed (m/s): a real-time walk of --walksec=20 s a stretch with draws dropped (main thread: typical, 99th
 *   percentile, longest, frames over 50 ms), and pictures every 0.9 m. Without it the walk jumps metres a frame, and loading counts too much.
 *   FRONTS: __T74.whenIdle() does not wait for the modelled fronts, and builds before 9bcaf1b92 could draw a new set over the plain houses for up
 *   to 600 frames (PERF, 12-25). Every block now waits for complete fronts (120 s at most; --nowait=1: as before) and their state is read before
 *   and after the timed frames; the count of blocks that were not complete is printed. A run with any such block does not count.
 *   --gpu=1 runs on WebGPU (SwiftShader, or --exe=<folder>/chrome-headless-shell.real from own-engine's tools/engine/fastcard, both sides alike). A page that
 *   is not on WebGPU, before or after a block, ends the run. Frame time there is paced by the probe. --size=480x270 for a smaller picture, --only=night|day for one time of day, --quiet=600 seconds to wait for a complete scene (120).
 *   --aniso=1 holds every texture's anisotropic filtering at 1, both sides: it is very dear in software and cheap on a graphics card, so views
 *   along road and walls look worse here than they are. The number of textures changed is printed; 0 means the switch did nothing.
 *   --warm=60 seconds of running with draws dropped after loading. The replay's own check (__T74.lean.fault) is printed for every side.
 *   --reps=2 runs every block twice; a side may end in #spin=10,gpu=100 for a known extra load
 *   proof: --spinB=10 (ms of main thread a frame on B), --gpuB=200 (extra pixel work on B)
 *
 * Three measures, no hook on GL while pictures are drawn:
 *   frame  wall ms between drawn frames. The renderer draws while the main thread goes on, so this is NOT main + pixels.
 *   main   ms in the frame callbacks with every GL draw dropped (PERF's method), blocks of their own.
 *   pix    CPU ms a frame of the GPU process, read from /proc: all its threads, so it can exceed the wall time.
 * Software rendering: compares builds, says nothing about frame rates. Load times are not reported, as the pages load side by side.
 */
import { chromium, type Page } from 'playwright';
import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path';
import { loadTerrain, heightAt } from '../../src/shared/terrain';

const opt = Object.fromEntries(process.argv.slice(2).map((a) => { const m = /^--([^=]+)=?([\s\S]*)$/.exec(a)!; return [m[1], m[2] || '1']; }));
const TIER = opt.tier ?? 'low', N = opt.stations || opt.spots ? 2 * (opt.spots?.split(';').length ?? +opt.stations) * +(opt.seg ?? 4) : +(opt.frames ?? 120), SPOTS = opt.spots?.split(';').map((p) => p.split(',').map(Number)), ST = SPOTS?.length ?? +(opt.stations ?? 0), SEG = +(opt.seg ?? (ST ? 4 : 12)), MAIN = +(opt.mainrounds ?? 3), REPS = +(opt.reps ?? 1), HALF = Math.ceil(N / 2);
/** --hour=18:00: the time of day of the "day" half (default 13:00) */
const DAY = String(opt.hour ?? '13:00'), DAYMIN = DAY.split(':').reduce((h, m) => +h * 60 + +m, 0 as any) as number;
const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ogg': 'audio/ogg', '.svg': 'image/svg+xml' };
const serve = async (dir: string) => {
  const DIST = path.resolve(dir);
  const srv = http.createServer((q, r) => {
    const f = path.join(DIST, decodeURIComponent(new URL(q.url!, 'http://x').pathname)), p = f.endsWith('/') ? f + 'index.html' : f;
    if (!p.startsWith(DIST) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404).end(); return; }
    r.writeHead(200, { 'content-type': TYPES[path.extname(p)] ?? 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
  });
  await new Promise<void>((r) => srv.listen(0, r)); return `http://localhost:${(srv.address() as { port: number }).port}`;
};
// split.ts's route
const ROUTE: [number, number, number][] = [[-140, -42, 1.7], [-60, -42, 1.7], [-29, -42, 1.7], [11, -48, 1.7], [28, -60, 1.7], [62, -92, 1.7], [40, -110, 1.7], [-8, -67, 1.7], [-29, -70, 1.7], [-29, -140, 1.7]];
const at = (t: number) => { const u = Math.min(t, 0.99999) * (ROUTE.length - 1), i = Math.floor(u), f = u - i, a = ROUTE[i], b = ROUTE[i + 1]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2]]; };

const [VW, VH] = (opt.size ?? '960x540').split('x').map(Number), GPU = !!opt.gpu;
type Side = { still?: boolean; name: string; page: Page; gpu: number; close: () => Promise<void>; errors: string[] };
type Frame = { cars?: number; people?: number; maps?: number[]; k: number; night: boolean; ms: number; cpu: number; draws: number; tris: number };
const ticks = (pid: number) => { const s = fs.readFileSync(`/proc/${pid}/stat`, 'utf8'), f = s.slice(s.lastIndexOf(')') + 2).split(' '); return (+f[11] + +f[12]) * 10; }; // user + system, ms at 100 Hz
const gpuOf = (root: number) => {
  const ps = fs.readdirSync('/proc').filter((d) => /^\d+$/.test(d)).map((d) => { try { const s = fs.readFileSync(`/proc/${d}/stat`, 'utf8'); return { pid: +d, up: +s.slice(s.lastIndexOf(')') + 2).split(' ')[1], cmd: fs.readFileSync(`/proc/${d}/cmdline`, 'utf8') }; } catch { return null; } }).filter((p) => p !== null);
  const mine = new Set([root]); for (let grew = true; grew;) { grew = false; for (const p of ps) if (mine.has(p.up) && !mine.has(p.pid)) { mine.add(p.pid); grew = true; } }
  const g = ps.find((p) => mine.has(p.pid) && p.cmd.includes('--type=gpu-process')); if (!g) throw new Error('no GPU process found'); return g.pid;
};
const open = async (name: string, dir: string, q: string, spin: number, gpu: number): Promise<Side> => {
  const base = await serve(dir); await loadTerrain(`${base}/data/terrain.bin`);
  const server = await chromium.launchServer(opt.gpu ? { ...(opt.exe ? { executablePath: path.resolve(opt.exe), env: { ...process.env, GALLIUM_OVERRIDE_CPU_CAPS: 'avx' } as Record<string, string> } : {}), args: [...(opt.exe ? ['--no-sandbox', '--disable-gpu-sandbox'] : []), '--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader', '--use-vulkan=swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'] } : { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), browser = await chromium.connect(server.wsEndpoint());
  const page = await browser.newPage({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1 }); page.setDefaultTimeout(900_000);
  const errors: string[] = []; page.on('console', (m) => { if (/^interiors /.test(m.text()) && m.type() === 'warning') console.error(`${name.slice(0, 9)} says: ${m.text().slice(0, 300)}`); if (m.text().startsWith('[timing]')) console.error(`${((Date.now() - t0) / 1000).toFixed(0)} s ${name.slice(0, 9)}${m.text().slice(8)}`); }); page.on('pageerror', (e) => errors.push((e.stack ?? e.message).slice(0, 300)));
  await page.addInitScript('globalThis.__name = (f) => f;');
  if (GPU) await page.addInitScript({ path: path.join(import.meta.dirname, '../integration/wgpuProbe.js') }); // this container cannot show a WebGPU canvas, and trying loses the device: the probe hands out a texture and holds each frame until the card has drawn the last but one
  if (opt.aniso) await page.addInitScript((max) => { const g = globalThis as any, G = WebGL2RenderingContext.prototype as any; g.__aniso = 0; for (const m of ['texParameterf', 'texParameteri', 'samplerParameterf', 'samplerParameteri']) { const o = G[m]; G[m] = function (t: unknown, p: number, v: number) { if (p === 0x84fe && v > max) { g.__aniso++; v = max; } return o.call(this, t, p, v); }; } }, +opt.aniso);
  await page.addInitScript('Element.prototype.requestPointerLock = function () { return Promise.resolve(); };'); // a locked mouse floods headless frames (PERF)
  await page.addInitScript(({ spin, gpu }) => {
    const g = globalThis as any, E = (g.__ev = { cpu: 0, frozen: false, held: [] as FrameRequestCallback[], proof: false }), raf = g.requestAnimationFrame.bind(g);
    const run = (f: FrameRequestCallback) => raf((t: number) => { if (E.frozen) { E.held.push(f); return; } const a = performance.now(); try { f(t); } finally { E.cpu += performance.now() - a; } });
    g.requestAnimationFrame = (f: FrameRequestCallback) => run(f);
    const DR = ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements'];
    /** what the modelled fronts still wait for: 0 = complete, null = this build has none (a merged set that waits, a front on its way, programs or builds put off, near fronts not in) */
    g.__fronts = () => { const T = g.__T74, H = T.world?.heroes; if (!H?.heroes?.values) return null; const c = T.camera.position, all = [...H.heroes.values()] as any[]; let miss = 0, near = 0;
      if (H.heroIds) for (const h of all) { const b = h.box ?? H.boxOf?.(h.id); if (!b) continue; if (Math.hypot(Math.max(b[0] - c.x, 0, c.x - b[1]), Math.max(b[2] - c.z, 0, c.z - b[3])) < 120) { near++; if (!H.heroIds.has(h.id)) miss++; } }
      const waiting = all.filter((h) => !h.gone && (!h.group || h.pending !== undefined || (H.heroIds && !H.heroIds.has(h.id)))).length; /* PERF's rule, tools/perf/frontsready.ts */ const v = { waiting, set: H.next && ([...H.next.ids].some((id: string) => H.heroes.get(id)?.pending !== undefined) || H.next.set.group.children.some((o: any) => o.visible && o.geometry.drawRange.count > 0)) ? 1 : 0 /* engine, 12-30: after fronts have left, a smaller set waits on purpose and holds nothing back */, close: H.closeNext ? 1 : 0, build: H.nextBuild || H.closeQueued ? 1 : 0, world: T.world.idle ? 0 : 1, light: T.gi && !(T.gi.stats.ready && !T.gi.cut && T.gi.show === 1 && T.gi.mix > 0.999 /* six sixths add up to 0.9999999999999999 */ && !T.gi.fresh && ![...T.gi.state.values()].some((q: any) => q.low === 'loading' || q.full === 'loading')) ? 1 : 0 /* baked light still loading or blending in. Not gi.settled: that is also false while it is worked out anew for changing light, which in rain never stops */, put: T.builds?.skipped ? 1 : 0, links: T.links?.pending?.() ?? 0, miss, rooms: T.interiors?.stats?.pending ?? 0, maps: T.lampShadows ? T.lampShadows.stats.waiting + T.lampShadows.slots.filter((q: any) => q.id >= 0 && q.fade < 1).length : 0 /* own engine's lamp maps */ }; return { ...v, near, live: T.interiors?.stats ? T.interiors.stats.live : -1 /* rooms in the scene; -1: this session has no interiors at all */, open: Object.values(v).reduce((a, b) => a + (b ? 1 : 0), 0) }; };
    g.__light = () => { const L = g.__T74.gi; return L ? { ready: L.stats.ready, cut: L.cut, show: L.show, mix: L.mix, fresh: L.fresh, loading: [...L.state].filter(([, q]: any) => q.low === 'loading' || q.full === 'loading').map(([id]: any) => id).slice(0, 6) } : null; };
    g.__quiet = async (ms: number) => { const T = g.__T74, end = performance.now() + ms; const L = T.gi, had = L?.slices; if (L && had !== undefined) L.slices = 9999; /* baked light, 12-30: the whole refill in one frame while waiting; at 7 slices a file blends in over some 390 frames, minutes in software */ let n = 0, said = performance.now(); while (n < 6 && performance.now() < end) { await g.__wait(1); const f = g.__fronts(); n = !f || f.open === 0 ? n + 1 : 0; if (performance.now() - said > 30_000) { said = performance.now(); console.log(`[timing] waits, frame ${T.drawnFrames}: ${f ? Object.entries(f).filter(([k, v]) => v && !['open', 'near', 'live'].includes(k)).map(([k, v]) => k + v).join(' ') : ''}`); } } if (L && had !== undefined) L.slices = had; return n >= 6; };
    const on2 = [[WebGL2RenderingContext, DR], [g.GPURenderPassEncoder, ['draw', 'drawIndexed', 'drawIndirect', 'drawIndexedIndirect', 'executeBundles']], [g.GPUComputePassEncoder, ['dispatchWorkgroups', 'dispatchWorkgroupsIndirect']]].filter(([c]) => c).flatMap(([c, l]) => (l as string[]).map((m) => [(c as any).prototype, m]));
    g.__drop = (on: boolean) => { if (on && !g.__own) { g.__blank = true; g.__own = on2.map(([G, m]) => [G, m, G[m]]); for (const [G, m] of on2) G[m] = () => undefined; } else if (!on && g.__own) { for (const [G, m, f] of g.__own) G[m] = f; g.__own = null; } };
    g.__freeze = (on: boolean) => { E.frozen = on; if (!on) for (const f of E.held.splice(0)) run(f); };
    let gl: WebGL2RenderingContext | null = null;
    g.__proof = () => { // the known extra load, once a drawn frame
      if (spin) { const a = performance.now(); while (performance.now() - a < spin); E.cpu += spin; }
      if (gpu) {
        if (!gl) { const c = document.createElement('canvas'); c.width = c.height = 512; gl = c.getContext('webgl2')!; const p = gl.createProgram()!; const sh = (t: number, s: string) => { const x = gl!.createShader(t)!; gl!.shaderSource(x, s); gl!.compileShader(x); gl!.attachShader(p, x); };
          sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0,1);}');
          sh(gl.FRAGMENT_SHADER, `#version 300 es\nprecision highp float;out vec4 o;void main(){vec2 v=gl_FragCoord.xy;for(int i=0;i<${gpu};i++)v=sin(v.yx*1.1+float(i));o=vec4(v,0,1);}`); gl.linkProgram(p); gl.useProgram(p); }
        gl.drawArrays(gl.TRIANGLES, 0, 3); gl.flush();
      }
    };
  }, { spin, gpu });
  const [x, y, z, yaw, p] = poses(0);
  await page.addInitScript((m) => { (globalThis as any).__dayMin = m; }, DAYMIN);
  await page.goto(`${base}/?${GPU ? '' : 'webgl=1&'}quality=${TIER}&fresh=1&title=0&hud=0&minimap=0&sound=0&seed=1974&autoq=0&adaptive=0&warm=0&timescale=0&time=${DAY}&cam=${[x, y, z, yaw, p].join(',')}${q ? '&' + q : ''}`);
  await page.waitForFunction('window.__T74 && window.__T74.drawnFrames > 0'); await page.evaluate('__T74.whenIdle()');
  // now and then a session never gets its rooms (the start of the interiors throws, the game warns and plays on): such a page is started afresh, three times at most
  for (let k = 1; k <= 3 && await page.evaluate("'interiors' in __T74"); k++) {
    if (await page.waitForFunction('!!__T74.interiors', undefined, { timeout: 90_000 }).then(() => true, () => false)) break;
    console.error(`${name.slice(0, 9)}: session ${k} has no rooms${k < 3 ? ', started afresh' : ''}`); if (k === 3) break; await page.reload(); await page.waitForFunction('window.__T74 && window.__T74.drawnFrames > 0'); await page.evaluate('__T74.whenIdle()');
  }
  if (opt.warm) { await page.evaluate('__drop(true)'); await new Promise((r) => setTimeout(r, +opt.warm * 1000)); await page.evaluate('__drop(false)'); }
  await page.evaluate('__freeze(true)');
  return { name, page, gpu: gpuOf(server.process().pid!), errors, close: async () => { await Promise.race([server.kill(), new Promise((r) => setTimeout(r, 10_000))]); } };
};
const poses = (k: number) => { if (PACE) { const j = k % HALF, nb = Math.ceil(HALF / SEG), b = Math.floor(j / SEG); return along(LEN * (b + 0.3) / nb + (j % SEG) * 0.9); } if (SPOTS) { const [x, z, yaw, pitch = 2] = SPOTS[Math.floor((k % HALF) / SEG)]; return [x, +(1.85 + heightAt(x, z)).toFixed(2), z, yaw, pitch]; } const t = ST ? (Math.floor((k % HALF) / SEG) + 0.5) / ST : (k % HALF) / HALF, [x, z, h] = at(t), [x2, z2] = at(Math.min(1, t + 0.02)); return [x, +(h + heightAt(x, z) + 0.15).toFixed(2), z, +(-Math.atan2(x2 - x, -(z2 - z)) * 180 / Math.PI).toFixed(1), 2]; };
type Fronts = Record<string, number> | null; const states: { side: string; x: number; z: number; night: boolean; before: Fronts; after: Fronts }[] = [];
/** one block: thaw, two frames thrown away, the timed frames, wait for the renderer to finish, freeze */
const block = async (s: Side, ks: number[], night: boolean, real: boolean, settleN = real ? 3 : 6): ReturnType<typeof block1> => {
  for (let go = 1; ; go++) { // guard (oversight, 12-31): a frame under a third of its block's median is a wrong reading, so the block is void and is taken again, twice at most
    const at = states.length, r = await block1(s, ks, night, real, settleN), tiny = real && opt.guard !== '0' ? tooShort(r.F.map((f) => f.ms)) : [];
    if (!tiny.length) return r;
    console.error(`${s.name.slice(0, 9)}: VOID BLOCK at ${poses(ks[0])[0]},${poses(ks[0])[2]} ${night ? 'night' : 'day'}, frames of ${tiny.map((x) => x.toFixed(0)).join(', ')} ms among ${r.F.map((f) => f.ms.toFixed(0)).join(', ')}${go < 3 ? ': taken again' : ': given up'}`);
    if (go === 3) { voids.push({ side: s.name, k: ks[0], night, ms: r.F.map((f) => f.ms) }); return r; } states.length = at;
  }
};
const voids: { side: string; k: number; night: boolean; ms: number[] }[] = [], tooShort = (l: number[]) => { const a = [...l].sort((x, y) => x - y), h = a.length >> 1, m = a.length % 2 ? a[h] : (a[h - 1] + a[h]) / 2; return l.filter((x) => x < m / 3); };
const block1 = async (s: Side, ks: number[], night: boolean, real: boolean, settleN: number) => {
  const settle = await s.page.evaluate(async ({ pose, night, real, settleN, wait, gpu, quietMs }) => {
    const g = globalThis as any, T = g.__T74; if (T.gi) delete T.gi.update; /* #gistill=1 held it */ g.__freeze(false); T.worldClock.minutes = night ? 22 * 60 + 30 : (g.__dayMin ?? 13 * 60); T.setCamera(...pose);
    g.__drop(!real);
    g.__wait = async (n: number) => { for (let k = 0; k < n; k++) { const d = T.drawnFrames; await new Promise<void>((res) => { const t = () => (T.drawnFrames > d ? res() : requestAnimationFrame(t)); requestAnimationFrame(t); }); } };
    g.__finish = async () => { const b = T.renderer.backend; if (gpu) { if (T.backend !== 'webgpu' || !b?.device || g.__wgpu?.lost?.length) throw new Error(`not on WebGPU: ${T.backend}, lost ${g.__wgpu?.lost?.length}`); await b.device.queue.onSubmittedWorkDone(); return true; } const gl = b?.gl ?? T.renderer.getContext?.(); if (gl) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); return !!gl; };
    if (settleN > 20) await Promise.race([T.whenIdle(), new Promise((r) => setTimeout(r, 60_000))]); await g.__wait(settleN); let fronts = null; if (real && g.__blank) { g.__blank = false; for (const q of T.lampShadows?.slots ?? []) if (q.drawn) q.stale = true; /* own engine's maps are drawn once and kept: what was drawn while draws were dropped is blank */ } if (real) { if (wait) await g.__quiet(quietMs); fronts = g.__fronts(); if (fronts?.light) fronts.lightWhy = JSON.stringify(g.__light()); } return { ok: await g.__finish(), fronts };
  }, { pose: poses(ks[0]), night, real, settleN, wait: !opt.nowait, gpu: GPU, quietMs: +(opt.quiet ?? 120) * 1000 });
  const p0 = ticks(s.gpu);
  const { F, after } = await s.page.evaluate(async ({ ks, P, night, real, still }) => {
    const g = globalThis as any, T = g.__T74, E = g.__ev, out: Frame[] = []; if (still) { if (!T.gi?.update) throw new Error('#gistill: this page has no baked light'); T.gi.update = () => {}; } /* shaders stay, but no upload and no relighting while timed (baked light, 12-31) */
    if (real) { T.setCamera(...P[0]); await g.__wait(1); } /* 12-31: one frame unrecorded. A frame's time holds the drawing of the frame BEFORE it, and the renderer was just made to finish: without this the first reading of every block was the main thread alone, about 30 ms on High */
    let last = performance.now(), cpu = E.cpu;
    for (let i = 0; i < ks.length; i++) { T.setCamera(...P[i]); g.__proof(); await g.__wait(1); const now = performance.now(); const c = P[i]; const LS = T.lampShadows?.stats; out.push({ people: [...(T.sim?.peds ?? []), ...(T.sim?.occupants ?? [])].filter((v: { x: number; z: number }) => Math.hypot(v.x - c[0], v.z - c[2]) < 60).length, ...(LS ? { maps: [LS.drawn, LS.live, LS.waiting] } : {}), cars: (T.sim?.vehicles ?? []).filter((v: { x: number; z: number }) => Math.hypot(v.x - c[0], v.z - c[2]) < 60).length, k: ks[i], night, ms: now - last, cpu: E.cpu - cpu, draws: T.renderer.info.render.drawCalls, tris: T.renderer.info.render.triangles }); last = now; cpu = E.cpu; }
    await g.__finish(); const after = g.__fronts(); g.__drop(false);
    g.__freeze(true); return { F: out, after };
  }, { ks, P: ks.map(poses), night, real, still: !!s.still });
  if (real) states.push({ side: s.name, x: poses(ks[0])[0], z: poses(ks[0])[2], night, before: settle.fronts, after });
  return { F, pix: (ticks(s.gpu) - p0) / ks.length, settle: settle.ok };
};
/** a real-time walk with draws dropped: the camera goes by the clock, so streets load as they do for a player */
const LEN = ROUTE.slice(1).reduce((a, b, i) => a + Math.hypot(b[0] - ROUTE[i][0], b[1] - ROUTE[i][1]), 0), PACE = +(opt.pace ?? 0), WALK = +(opt.walksec ?? 20);
const along = (m: number) => { let i = 0, left = Math.max(0, Math.min(m, LEN - 0.01)); for (;;) { const a = ROUTE[i], b = ROUTE[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (left < d) { const f = left / d, x = a[0] + (b[0] - a[0]) * f, z = a[1] + (b[1] - a[1]) * f; return [x, +(1.85 + heightAt(x, z)).toFixed(2), z, +(-Math.atan2(b[0] - a[0], -(b[1] - a[1])) * 180 / Math.PI).toFixed(1), 2]; } left -= d; i++; } };
const stroll = async (s: Side, from: number, night: boolean) => {
  const P = Array.from({ length: Math.ceil(PACE * WALK / 0.1) + 1 }, (_, i) => along(from + i * 0.1));
  return s.page.evaluate(async ({ P, night, pace, sec, wait }) => {
    const g = globalThis as any, T = g.__T74, E = g.__ev; g.__freeze(false); g.__drop(true); T.worldClock.minutes = night ? 22 * 60 + 30 : (g.__dayMin ?? 13 * 60); T.setCamera(...P[0]);
    await Promise.race([T.whenIdle(), new Promise((r) => setTimeout(r, 60_000))]); await g.__wait(60); if (wait) await g.__quiet(120_000);
    const t0 = performance.now(), out: number[] = []; let cpu = E.cpu;
    while (performance.now() - t0 < sec * 1000) { T.setCamera(...P[Math.min(P.length - 1, Math.floor((performance.now() - t0) / 1000 * pace / 0.1))]); g.__proof(); await g.__wait(1); out.push(+(E.cpu - cpu).toFixed(1)); cpu = E.cpu; }
    g.__drop(false); g.__freeze(true); return out;
  }, { P, night, pace: PACE, sec: WALK, wait: !opt.nowait });
};
const med = (l: number[]) => { const a = [...l].sort((x, y) => x - y); return a.length % 2 ? a[a.length >> 1] : (a[a.length / 2 - 1] + a[a.length / 2]) / 2; };
let seedR = 7; const rnd = () => ((seedR = (seedR * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
/** median ratio B/A - 1 in %, with a 95% range from resampling */
const cmp = (a: number[], b: number[]) => { const r = a.map((x, i) => b[i] / x), bs = Array.from({ length: 1000 }, () => med(r.map(() => r[Math.floor(rnd() * r.length)]))).sort((x, y) => x - y), pc = (x: number) => +((x - 1) * 100).toFixed(1); return { a: +med(a).toFixed(1), b: +med(b).toFixed(1), diff: +med(a.map((x, i) => b[i] - x)).toFixed(1), pct: pc(med(r)), lo: pc(bs[25]), hi: pc(bs[975]) }; };

const t0 = Date.now();
const specs = opt.sides ? opt.sides.split(';').map((x) => { const [u, load = ''] = x.split('#'), i = u.indexOf('?'), n = (k: string) => +(new RegExp(`${k}=(\\d+)`).exec(load)?.[1] ?? 0); return { dir: i < 0 ? u : u.slice(0, i), q: i < 0 ? '' : u.slice(i + 1), spin: n('spin'), gpu: n('gpu'), still: n('gistill') }; })
  : [{ dir: opt.a, q: opt.qa ?? '', spin: +(opt.spinA ?? 0), gpu: +(opt.gpuA ?? 0) }, { dir: opt.b ?? opt.a, q: opt.qb ?? '', spin: +(opt.spinB ?? 0), gpu: +(opt.gpuB ?? 0) }];
const label = (x: (typeof specs)[0]) => `${path.basename(x.dir)}${x.q ? '?' + x.q : ''}${x.spin ? ` +${x.spin} ms spin` : ''}${x.gpu ? ` +gpu ${x.gpu}` : ''}${(x as { still?: number }).still ? ' +light held still' : ''}`;
const S = await Promise.all(specs.map((x) => open(label(x), x.dir, x.q, x.spin, x.gpu))); S.forEach((x, i) => { x.still = !!(specs[i] as { still?: number }).still; });
const loaded = (Date.now() - t0) / 1000, freeGB = +(+/MemAvailable:\s+(\d+)/.exec(fs.readFileSync('/proc/meminfo', 'utf8'))![1] / 1048576).toFixed(1);
// what the frozen pages still burn (workers, timers): it must be near nothing
const cpus = () => fs.readFileSync('/proc/stat', 'utf8').split('\n')[0].split(/\s+/).slice(1).map(Number); const c0 = cpus(); await new Promise((r) => setTimeout(r, 2000)); const c1 = cpus();
const busy = +(1 - (c1[3] + c1[4] - c0[3] - c0[4]) / c1.reduce((s, v, i) => s + v - c0[i], 0)).toFixed(3);
type Rec = { real: Frame[]; main: Frame[]; pix: number[] };
const w0 = cpus();
const R: Rec[] = S.map(() => ({ real: [], main: [], pix: [] }));
let turn = 0, finished = true; const W: { night: boolean; seg: number; f: number[] }[][] = S.map(() => []);
/** readings so far, after every block: a page that dies (High, several far-apart spots: memory) must not take the run with it */
const save = () => { if (opt.out) fs.writeFileSync(opt.out + '.part', JSON.stringify({ sides: S.map((x) => x.name), tier: TIER, frames: N, states, strolls: W, raw: R })); };
/** every side goes first equally often, and the direction flips */
const order = () => { const n = S.length, t = turn++, l = S.map((_, i) => (i + (t >> 1)) % n); return t % 2 ? l.reverse() : l; };
for (const night of opt.only ? [opt.only === 'night'] : [false, true]) {
  const segs = Array.from({ length: Math.ceil(HALF / SEG) }, (_, i) => Array.from({ length: Math.min(SEG, HALF - i * SEG) }, (_, j) => i * SEG + j));
  if (ST) { // stand: warm every side at the spot, then its real and its main blocks, before moving on
    for (let n = 0; n < REPS; n++) for (const ks of segs) { // each rep is a fresh visit: who happens to stand or drive there changes
      for (const i of order()) await block(S[i], ks.slice(0, 1), night, false, +(opt.settle ?? 60));
      for (const i of order()) { const r = await block(S[i], ks, night, true, 2); R[i].real.push(...r.F); R[i].pix.push(r.pix); finished &&= r.settle; save(); }
      const mk = Array.from({ length: 10 }, (_, j) => ks[0] + (j % ks.length)); // ten frames a round at the same spot
      for (let m = 0; m < MAIN; m++) for (const i of order()) R[i].main.push(...(await block(S[i], mk, night, false, 3)).F.map((f, j) => ({ ...f, k: ks[0] * 100 + j })));
    }
    continue;
  }
  for (let n = 0; n < REPS; n++) for (const ks of segs) for (const i of order()) { const r = await block(S[i], ks, night, true); R[i].real.push(...r.F); R[i].pix.push(r.pix); finished &&= r.settle; save(); }
  if (PACE) { const nb = +(opt.stretches ?? 4); for (let n = 0; n < REPS; n++) for (let b = 0; b < nb; b++) for (const i of order()) W[i].push({ night, seg: b, f: await stroll(S[i], LEN * (b + 0.3) / nb, night) }), save(); continue; }
  for (let m = 0; m < MAIN; m++) for (const ks of segs) for (const i of order()) R[i].main.push(...(await block(S[i], ks, night, false)).F);
}
/** --profile=N: after the timing, N frames a visit (four visits a side, turn about) under the browser's own profiler with draws dropped, to see WHERE the main thread's time goes.
 *  Needs builds with names (vite build --minify false). The profiler itself costs time: read shares and differences, never these milliseconds as the frame's cost. Saved as <out>.profile.json. */
if (opt.profile) {
  const NF = +opt.profile, night = opt.only === 'night', prof = S.map(() => [] as { spot: number; frames: number; self: Record<string, number>; total: Record<string, number>; at: Record<string, number>; by: Record<string, number> }[]), cdp = await Promise.all(S.map((x) => x.page.context().newCDPSession(x.page)));
  for (const c of cdp) { await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval', { interval: 250 }); }
  for (let n = 0; n < 4; n++) for (let sp = 0; sp < Math.ceil(HALF / SEG); sp++) for (const i of n % 2 ? S.map((_, j) => S.length - 1 - j) : S.map((_, j) => j)) {
    const k = sp * SEG; await block(S[i], [k], night, false, n ? 10 : 60); await cdp[i].send('Profiler.start'); await block(S[i], Array.from({ length: NF }, () => k), night, false, 1);
    const { profile } = await cdp[i].send('Profiler.stop'), by = new Map(profile.nodes.map((q) => [q.id, q])), up = new Map<number, number>(), own = new Map<number, number>(); for (const q of profile.nodes) for (const c of q.children ?? []) up.set(c, q.id);
    profile.samples!.forEach((id, j) => own.set(id, (own.get(id) ?? 0) + profile.timeDeltas![j] / 1000)); const self: Record<string, number> = {}, total: Record<string, number> = {}, /** self time by name and place in the file (many classes have an update), and by who called it */ place: Record<string, number> = {}, caller: Record<string, number> = {}, name = (id: number) => { const c = by.get(id)!.callFrame; return c.functionName || `(anonymous ${path.basename(c.url).replace(/-[\w-]{8}\.js/, '')}:${c.lineNumber})`; };
    for (const [id, ms] of own) { self[name(id)] = (self[name(id)] ?? 0) + ms / NF; { const c = by.get(id)!.callFrame, w = `${name(id)} ${path.basename(c.url)}:${c.lineNumber + 1}`, u = up.get(id), v = `${name(id)} < ${u === undefined ? '' : name(u)}`; place[w] = (place[w] ?? 0) + ms / NF; caller[v] = (caller[v] ?? 0) + ms / NF; } const seen = new Set<string>(); for (let q: number | undefined = id; q !== undefined; q = up.get(q)) { const w = name(q); if (!seen.has(w)) { seen.add(w); total[w] = (total[w] ?? 0) + ms / NF; } } }
    prof[i].push({ spot: sp, frames: NF, self, total, at: place, by: caller });
  }
  fs.writeFileSync(`${opt.out ?? 'timing'}.profile.json`, JSON.stringify({ sides: S.map((x) => x.name), prof }));
}
const w1 = cpus(), stolen = +(((w1[7] - w0[7]) / w1.slice(0, 8).reduce((s, v, i) => s + v - w0[i], 0)) * 100).toFixed(1); // % of CPU time the host gave to others
/** each block's own ratio against the first side: a real cost shows in all, a disturbance in one */
const blocks = (a: Rec, b: Rec) => Array.from({ length: Math.ceil(a.real.length / SEG) }, (_, i) => +med(a.real.slice(i * SEG, (i + 1) * SEG).map((f, j) => b.real[i * SEG + j].ms / f.ms)).toFixed(2));
// main: the median over rounds for each pose first
const mainOf = (o: Rec, night?: boolean) => { const m = new Map<string, number[]>(); for (const f of o.main) if (night === undefined || f.night === night) { const k = `${f.night}${f.k}`; (m.get(k) ?? m.set(k, []).get(k)!).push(f.cpu); } return [...m.keys()].sort().map((k) => med(m.get(k)!)); };
const msOf = (o: Rec, night?: boolean) => o.real.filter((f) => night === undefined || f.night === night).map((f) => f.ms);
const pct = (l: number[], p: number) => { const a = [...l].sort((x, y) => x - y); return a[Math.min(a.length - 1, Math.floor(a.length * p))]; };
const tail = (l: number[]) => ({ n: l.length, typical: +med(l).toFixed(1), p99: +pct(l, 0.99).toFixed(1), longest: +Math.max(...l).toFixed(1), over50: +(100 * l.filter((x) => x > 50).length / l.length).toFixed(2) });
const tails = S.map((s, i) => ({ side: s.name, frame: tail(msOf(R[i])), main: tail(PACE ? W[i].flatMap((w) => w.f) : R[i].main.map((f) => f.cpu)), busyMsPerSecond: PACE ? Math.round(W[i].reduce((a, w) => a + w.f.reduce((x, y) => x + y, 0), 0) / (W[i].length * WALK)) : undefined }));
const against = (a: Rec, b: Rec) => { const h = a.pix.length / 2; return {
  frame: cmp(msOf(a), msOf(b)), frameDay: cmp(msOf(a, false), msOf(b, false)), frameNight: cmp(msOf(a, true), msOf(b, true)),
  ...(PACE ? { main: cmp(W[R.indexOf(a)].map((w) => med(w.f)), W[R.indexOf(b)].map((w) => med(w.f))), main99: cmp(W[R.indexOf(a)].map((w) => pct(w.f, 0.99)), W[R.indexOf(b)].map((w) => pct(w.f, 0.99))) } : { main: cmp(mainOf(a), mainOf(b)), mainDay: cmp(mainOf(a, false), mainOf(b, false)), mainNight: cmp(mainOf(a, true), mainOf(b, true)) }),
  pix: cmp(a.pix, b.pix), pixDay: cmp(a.pix.slice(0, h), b.pix.slice(0, h)), pixNight: cmp(a.pix.slice(h), b.pix.slice(h)),
  people: cmp(a.real.map((f) => (f.people ?? 0) + 1e-6), b.real.map((f) => (f.people ?? 0) + 1e-6)), cars: cmp(a.real.map((f) => f.cars! + 1e-6), b.real.map((f) => f.cars! + 1e-6)), draws: cmp(a.real.map((f) => f.draws), b.real.map((f) => f.draws)), tris: cmp(a.real.map((f) => f.tris), b.real.map((f) => f.tris)) }; };
const faults = await Promise.all(S.map((s) => s.page.evaluate(() => { const l = (globalThis as any).__T74.lean; return l ? String(l.fault ?? null) : 'no lean'; })));
const aniso = opt.aniso ? await Promise.all(S.map((s) => s.page.evaluate('globalThis.__aniso') as Promise<number>)) : null;
const frontsOpen = S.map((x) => { const l = states.filter((q) => q.side === x.name && q.before); return { side: x.name, blocks: l.length, notComplete: l.filter((q) => (q.before!.open || q.after!.open)).length }; });
const res = { voids, frontsOpen, states, aniso, faults, stations: ST, sides: S.map((s) => s.name), tier: TIER, frames: N, loadS: +loaded.toFixed(1), totalS: Math.round((Date.now() - t0) / 1000), busyWhenFrozen: busy, stolenPct: stolen, reps: REPS, freeGB, finished, against: S.slice(1).map((s, i) => ({ side: s.name, blocks: blocks(R[0], R[i + 1]), ...against(R[0], R[i + 1]) })), errors: S.map((s) => s.errors), tails, strolls: W, raw: R };
if (opt.out) fs.writeFileSync(opt.out, JSON.stringify(res));
console.log(`== ${TIER}, ${N} frames each, ${res.totalS} s (load ${res.loadS}), ${(busy * 100).toFixed(0)}% busy frozen, ${freeGB} GB free, host took ${stolen}%, page errors ${res.errors.map((e) => e.length).join('/')}, finish ${finished}, replay fault ${faults.join('/')}${aniso ? `, anisotropy held at ${opt.aniso} on ${aniso.join('/')} textures` : ''}`);
{ const L = S.map((x) => [...new Set(states.filter((q) => q.side === x.name && q.after).map((q) => q.after!.live))].sort((a, b) => a - b)); console.log(`  rooms in the scene, all blocks: ${L.map((l) => l.join(',')).join(' / ')}${L.some((l) => l.includes(-1)) ? '  <-- A SESSION WITHOUT INTERIORS: void' : ''}`); }
console.log(`  scene not complete in ${frontsOpen.map((o) => `${o.notComplete} of ${o.blocks}`).join(' / ')} blocks${opt.nowait ? ' (did not wait)' : ''}${frontsOpen.some((o) => o.notComplete) ? '  <-- DOES NOT COUNT until looked at: ' + [...new Set(states.filter((q) => q.before && (q.before.open || q.after!.open)).map((q) => `${q.side.slice(0, 9)}@${Math.round(q.x)},${Math.round(q.z)}:${Object.entries({ ...q.before! }).filter(([k, v]) => v && !['open', 'near', 'live'].includes(k)).map(([k, v]) => k + v).join('+') || 'after ' + Object.entries(q.after!).filter(([k, v]) => v && !['open', 'near', 'live'].includes(k)).map(([k, v]) => k + v).join('+')}`))].slice(0, 8).join('  ') : ''}`);
if (voids.length) console.log(`  <-- ${voids.length} VOID BLOCKS with frames under a third of the block's median: THIS RUN DOES NOT COUNT`);
for (const t of tails) console.log(`  ${t.side}: frame typical ${t.frame.typical}, p99 ${t.frame.p99}, longest ${t.frame.longest} (${t.frame.n}) | main typical ${t.main.typical}, p99 ${t.main.p99}, longest ${t.main.longest}, over 50 ms ${t.main.over50}% (${t.main.n})${t.busyMsPerSecond !== undefined ? `, busy ${t.busyMsPerSecond} ms/s` : ''}`);
for (const c of res.against) { console.log(`A ${S[0].name} | B ${c.side}\n  frame ratio by block: ${c.blocks.join(' ')}`); for (const k of ['frame', 'frameDay', 'frameNight', 'main', 'main99', 'mainDay', 'mainNight', 'pix', 'people', 'cars', 'draws', 'tris'] as const) { const x = (c as unknown as Record<string, ReturnType<typeof cmp> | undefined>)[k]; if (!x) continue; console.log(`  ${k.padEnd(11)} A ${String(x.a).padStart(9)}  B ${String(x.b).padStart(9)}  diff ${String(x.diff).padStart(7)}  ${x.pct >= 0 ? '+' : ''}${x.pct}%  (${x.lo} to ${x.hi})`); } }
await Promise.all(S.map((s) => s.close())); process.exit(finished && res.errors.every((e) => !e.length) ? 0 : 1);
