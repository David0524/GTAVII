/**
 * Two builds (or one build with two switches) timed against each other on one machine, frame for frame.
 * Both pages load at once; then short blocks alternate (A B, B A, ...) with the other page frozen, so timed work never overlaps
 * and machine drift falls on both. Same poses both sides: the result is the median of per-pose ratios with a 95% bootstrap range.
 *
 *   npx tsx tools/timing/pair.ts --a=<dist> --b=<dist> [--qa=..] [--qb=..] --tier=low --frames=120 --out=<json>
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
const TIER = opt.tier ?? 'low', N = +(opt.frames ?? 120), SEG = +(opt.seg ?? 12), MAIN = +(opt.mainrounds ?? 3), HALF = Math.ceil(N / 2);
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

type Side = { name: string; page: Page; gpu: number; close: () => Promise<void>; errors: string[] };
type Frame = { k: number; night: boolean; ms: number; cpu: number; draws: number; tris: number };
const ticks = (pid: number) => { const s = fs.readFileSync(`/proc/${pid}/stat`, 'utf8'), f = s.slice(s.lastIndexOf(')') + 2).split(' '); return (+f[11] + +f[12]) * 10; }; // user + system, ms at 100 Hz
const gpuOf = (root: number) => {
  const ps = fs.readdirSync('/proc').filter((d) => /^\d+$/.test(d)).map((d) => { try { const s = fs.readFileSync(`/proc/${d}/stat`, 'utf8'); return { pid: +d, up: +s.slice(s.lastIndexOf(')') + 2).split(' ')[1], cmd: fs.readFileSync(`/proc/${d}/cmdline`, 'utf8') }; } catch { return null; } }).filter((p) => p !== null);
  const mine = new Set([root]); for (let grew = true; grew;) { grew = false; for (const p of ps) if (mine.has(p.up) && !mine.has(p.pid)) { mine.add(p.pid); grew = true; } }
  const g = ps.find((p) => mine.has(p.pid) && p.cmd.includes('--type=gpu-process')); if (!g) throw new Error('no GPU process found'); return g.pid;
};
const open = async (name: string, dir: string, q: string, spin: number, gpu: number): Promise<Side> => {
  const base = await serve(dir); await loadTerrain(`${base}/data/terrain.bin`);
  const server = await chromium.launchServer({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), browser = await chromium.connect(server.wsEndpoint());
  const page = await browser.newPage({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 }); page.setDefaultTimeout(900_000);
  const errors: string[] = []; page.on('pageerror', (e) => errors.push((e.stack ?? e.message).slice(0, 300)));
  await page.addInitScript('globalThis.__name = (f) => f;');
  await page.addInitScript('Element.prototype.requestPointerLock = function () { return Promise.resolve(); };'); // a locked mouse floods headless frames (PERF)
  await page.addInitScript(({ spin, gpu }) => {
    const g = globalThis as any, E = (g.__ev = { cpu: 0, frozen: false, held: [] as FrameRequestCallback[], proof: false }), raf = g.requestAnimationFrame.bind(g);
    const run = (f: FrameRequestCallback) => raf((t: number) => { if (E.frozen) { E.held.push(f); return; } const a = performance.now(); try { f(t); } finally { E.cpu += performance.now() - a; } });
    g.requestAnimationFrame = (f: FrameRequestCallback) => run(f);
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
  await page.goto(`${base}/?webgl=1&quality=${TIER}&fresh=1&title=0&hud=0&minimap=0&sound=0&seed=1974&autoq=0&adaptive=0&warm=0&timescale=0&time=13:00&cam=${[x, y, z, yaw, p].join(',')}${q ? '&' + q : ''}`);
  await page.waitForFunction('window.__T74 && window.__T74.drawnFrames > 0'); await page.evaluate('__T74.whenIdle()');
  await page.evaluate('__freeze(true)');
  return { name, page, gpu: gpuOf(server.process().pid!), errors, close: async () => { await Promise.race([server.kill(), new Promise((r) => setTimeout(r, 10_000))]); } };
};
const poses = (k: number) => { const t = (k % HALF) / HALF, [x, z, h] = at(t), [x2, z2] = at(Math.min(1, t + 0.02)); return [x, +(h + heightAt(x, z) + 0.15).toFixed(2), z, +(-Math.atan2(x2 - x, -(z2 - z)) * 180 / Math.PI).toFixed(1), 2]; };
/** one block: thaw, two frames thrown away, the timed frames, wait for the renderer to finish, freeze */
const block = async (s: Side, ks: number[], night: boolean, real: boolean) => {
  const settle = await s.page.evaluate(async ({ pose, night, real }) => {
    const g = globalThis as any, T = g.__T74; g.__freeze(false); T.worldClock.minutes = night ? 22 * 60 + 30 : 13 * 60; T.setCamera(...pose);
    const G = WebGL2RenderingContext.prototype as any; if (!real && !g.__own) { g.__own = {}; for (const m of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) { g.__own[m] = G[m]; G[m] = () => undefined; } }
    g.__wait = async (n: number) => { for (let k = 0; k < n; k++) { const d = T.drawnFrames; await new Promise<void>((res) => { const t = () => (T.drawnFrames > d ? res() : requestAnimationFrame(t)); requestAnimationFrame(t); }); } };
    g.__finish = () => { const gl = T.renderer.backend?.gl ?? T.renderer.getContext?.(); if (gl) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); return !!gl; };
    await g.__wait(real ? 3 : 6); return g.__finish();
  }, { pose: poses(ks[0]), night, real });
  const p0 = ticks(s.gpu);
  const F = await s.page.evaluate(async ({ ks, P, night }) => {
    const g = globalThis as any, T = g.__T74, E = g.__ev, out: Frame[] = []; let last = performance.now(), cpu = E.cpu;
    for (let i = 0; i < ks.length; i++) { T.setCamera(...P[i]); g.__proof(); await g.__wait(1); const now = performance.now(); out.push({ k: ks[i], night, ms: now - last, cpu: E.cpu - cpu, draws: T.renderer.info.render.drawCalls, tris: T.renderer.info.render.triangles }); last = now; cpu = E.cpu; }
    g.__finish(); if (g.__own) { const G = WebGL2RenderingContext.prototype as any; for (const m of Object.keys(g.__own)) G[m] = g.__own[m]; g.__own = null; }
    g.__freeze(true); return out;
  }, { ks, P: ks.map(poses), night });
  return { F, pix: (ticks(s.gpu) - p0) / ks.length, settle };
};
const med = (l: number[]) => { const a = [...l].sort((x, y) => x - y); return a.length % 2 ? a[a.length >> 1] : (a[a.length / 2 - 1] + a[a.length / 2]) / 2; };
let seedR = 7; const rnd = () => ((seedR = (seedR * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
/** median ratio B/A - 1 in %, with a 95% range from resampling */
const cmp = (a: number[], b: number[]) => { const r = a.map((x, i) => b[i] / x), bs = Array.from({ length: 1000 }, () => med(r.map(() => r[Math.floor(rnd() * r.length)]))).sort((x, y) => x - y), pc = (x: number) => +((x - 1) * 100).toFixed(1); return { a: +med(a).toFixed(1), b: +med(b).toFixed(1), diff: +med(a.map((x, i) => b[i] - x)).toFixed(1), pct: pc(med(r)), lo: pc(bs[25]), hi: pc(bs[975]) }; };

const t0 = Date.now();
const [A, B] = await Promise.all([open('A', opt.a, opt.qa ?? '', +(opt.spinA ?? 0), +(opt.gpuA ?? 0)), open('B', opt.b ?? opt.a, opt.qb ?? '', +(opt.spinB ?? 0), +(opt.gpuB ?? 0))]);
const loaded = (Date.now() - t0) / 1000;
// what the frozen pages still burn (workers, timers): it must be near nothing
const idle0 = [ticks(A.gpu), ticks(B.gpu)]; const cpus = () => fs.readFileSync('/proc/stat', 'utf8').split('\n')[0].split(/\s+/).slice(1).map(Number); const c0 = cpus(); await new Promise((r) => setTimeout(r, 2000)); const c1 = cpus();
const busy = +(1 - (c1[3] + c1[4] - c0[3] - c0[4]) / c1.reduce((s, v, i) => s + v - c0[i], 0)).toFixed(3), idleGpu = [ticks(A.gpu) - idle0[0], ticks(B.gpu) - idle0[1]];
const R: Record<'A' | 'B', { real: Frame[]; main: Frame[]; pix: number[]; pixK: string[] }> = { A: { real: [], main: [], pix: [], pixK: [] }, B: { real: [], main: [], pix: [], pixK: [] } };
let turn = 0, finished = true;
for (const night of [false, true]) {
  const segs = Array.from({ length: Math.ceil(HALF / SEG) }, (_, i) => Array.from({ length: Math.min(SEG, HALF - i * SEG) }, (_, j) => i * SEG + j));
  for (const ks of segs) for (const s of turn++ % 2 ? [B, A] : [A, B]) { const r = await block(s, ks, night, true), o = R[s.name as 'A']; o.real.push(...r.F); o.pix.push(r.pix); finished &&= r.settle; }
  for (let m = 0; m < MAIN; m++) for (const ks of segs) for (const s of turn++ % 2 ? [B, A] : [A, B]) R[s.name as 'A'].main.push(...(await block(s, ks, night, false)).F);
}
// main: the median over rounds for each pose first
const mainOf = (o: { main: Frame[] }, night?: boolean) => { const m = new Map<string, number[]>(); for (const f of o.main) if (night === undefined || f.night === night) { const k = `${f.night}${f.k}`; (m.get(k) ?? m.set(k, []).get(k)!).push(f.cpu); } return [...m.keys()].sort().map((k) => med(m.get(k)!)); };
const msOf = (o: { real: Frame[] }, night?: boolean) => o.real.filter((f) => night === undefined || f.night === night).map((f) => f.ms);
const half = R.A.pix.length / 2;
const res = {
  a: opt.a, b: opt.b ?? opt.a, qa: opt.qa ?? '', qb: opt.qb ?? '', tier: TIER, frames: N, spinB: opt.spinB, gpuB: opt.gpuB, loadBothS: +loaded.toFixed(1), totalS: 0, busyWhenFrozen: busy, idleGpuMsIn2s: idleGpu, rendererFinishedBetweenBlocks: finished,
  frame: cmp(msOf(R.A), msOf(R.B)), frameDay: cmp(msOf(R.A, false), msOf(R.B, false)), frameNight: cmp(msOf(R.A, true), msOf(R.B, true)),
  main: cmp(mainOf(R.A), mainOf(R.B)), mainDay: cmp(mainOf(R.A, false), mainOf(R.B, false)), mainNight: cmp(mainOf(R.A, true), mainOf(R.B, true)),
  pix: cmp(R.A.pix, R.B.pix), pixDay: cmp(R.A.pix.slice(0, half), R.B.pix.slice(0, half)), pixNight: cmp(R.A.pix.slice(half), R.B.pix.slice(half)),
  draws: cmp(R.A.real.map((f) => f.draws), R.B.real.map((f) => f.draws)), tris: cmp(R.A.real.map((f) => f.tris), R.B.real.map((f) => f.tris)),
  errors: { A: A.errors, B: B.errors }, raw: R,
};
res.totalS = Math.round((Date.now() - t0) / 1000); if (opt.out) fs.writeFileSync(opt.out, JSON.stringify(res));
const line = (n: string, c: ReturnType<typeof cmp>) => `  ${n.padEnd(12)} A ${String(c.a).padStart(8)}  B ${String(c.b).padStart(8)}  diff ${String(c.diff).padStart(7)}  ${c.pct >= 0 ? '+' : ''}${c.pct}%  (${c.lo} to ${c.hi})`;
console.log(`A ${path.basename(opt.a)} ${opt.qa ?? ''} | B ${path.basename(opt.b ?? opt.a)} ${opt.qb ?? ''}${opt.spinB ? ` +${opt.spinB} ms spin` : ''}${opt.gpuB ? ` +gpu ${opt.gpuB}` : ''} | ${TIER}, ${N} frames each, ${res.totalS} s in all (load ${res.loadBothS}), machine ${(busy * 100).toFixed(0)}% busy when both frozen, page errors ${A.errors.length}/${B.errors.length}, finish ${finished}`);
for (const k of ['frame', 'frameDay', 'frameNight', 'main', 'mainDay', 'mainNight', 'pix', 'pixDay', 'pixNight', 'draws', 'tris'] as const) console.log(line(k, res[k]));
await Promise.all([A.close(), B.close()]); process.exit(finished && !A.errors.length && !B.errors.length ? 0 : 1);
