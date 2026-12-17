/**
 * 15x program baseline (perf stream, oversight 2026-12-17). One tier per run; fixed, seeded views; the clock frozen.
 *   idle     on foot at the Madison Sq. start (E 23rd & 5th), no input: CPU% of every Chromium process (power proxy)
 *   day/dusk/night  the start's gameplay camera, frozen in photo mode, at 13:00 / 20:00 / 23:00 (same pose every tier)
 *   crowd    the densest 40 m ped cell near Herald Sq., gameplay camera behind the player
 *   drive    carjack at the start, then 12 s at throttle up 5th Ave (the camera follows the car)
 *   diner    inside the diner at 184 5th Ave (interiors' Ultra build allowed to finish first)
 *   bench    the engine's subtractive ?bench=1 cases at the day view (cost of X = baseline p50 - case p50), plus
 *            shadows off and the whole frame skipped, measured the same way
 * Per view, over a fixed window: rAF interval p50/p95/max; the game loop's CPU ms and its sections (FrameProfile);
 * CPU ms per frame for every Chromium thread (/proc: renderer main, workers, compositor, GPU process incl. SwiftShader
 * = the GPU-cost proxy here); GL draws and framebuffer binds per frame (render passes); renderer.info triangles and
 * draw calls; JS heap and GC pauses (trace); GL buffer and texture bytes (a VRAM proxy). Per run: boot bytes and
 * time to first playable. SwiftShader: no real GPU, so GPU ms are CPU ms of the GPU process (a proxy, labelled).
 *
 *   npx tsx tools/perf/x15.ts --quality=low|medium|high|ultra [--dist=dist-perf] [--out=perf-out/x15-<sha>-<q>] [--sha=]
 *        [--views=idle,day,dusk,night,crowd,drive,diner,bench] [--window=8] [--shots (PNG per view, for the A/B board)]
 */
import { chromium, type CDPSession } from 'playwright';
import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';

const ROOT = path.resolve(import.meta.dirname, '../..');
const arg = (k: string, d: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const QUALITY = arg('quality', 'low'), DIST = arg('dist', 'dist-perf'), SEED = arg('seed', '1974'), QS = arg('qs', '');
const WINDOW = +arg('window', '8') * 1000, SHOTS = process.argv.includes('--shots');
const CUT = arg('cut', ''); // --cut=<cutscene id>: boot straight into that cutscene (?play=) and measure it as the 'cutscene' view
const VIEWS = CUT ? ['cutscene'] : arg('views', 'idle,day,dusk,night,crowd,drive,diner,bench').split(',');
const sha = arg('sha', '') || (() => { try { return execSync('git rev-parse --short=8 HEAD', { cwd: ROOT }).toString().trim(); } catch { return 'unknown'; } })();
const OUT = path.resolve(ROOT, arg('out', `perf-out/x15-${sha}-${QUALITY}`));
fs.mkdirSync(OUT, { recursive: true });
const t00 = Date.now(), prog = (m: string) => console.error(`[${((Date.now() - t00) / 1000).toFixed(0).padStart(4)} s] ${m}`);

// ------------------------------------------------------------ build size (dist bytes by type, gzip-agnostic: raw)
const distDir = path.resolve(ROOT, DIST), sizes: Record<string, number> = {};
const walk = (d: string) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else { const x = path.extname(e.name).slice(1) || '-'; if (x === 'map') continue; sizes[x] = (sizes[x] ?? 0) + fs.statSync(p).size; } } };
walk(distDir);


// build provenance (oversight 12-17 rig check): the served dist's build time and the worktree commit/tree it was built from
const buildInfo = (() => { try { const d = path.resolve(ROOT, DIST), wt = path.dirname(d); const g = (a: string) => execSync(`git -C ${wt} ${a}`, { encoding: 'utf8' }).trim();
  return { dist: d, distBuilt: fs.statSync(path.join(d, 'index.html')).mtime.toISOString(), head: g('rev-parse HEAD'), tree: g('log -1 --format=%T'), dirty: g('status --porcelain --untracked-files=no').length > 0 }; } catch (e) { return { error: String(e).slice(0, 120) }; } })();
console.error('[build] ' + JSON.stringify(buildInfo));
const PORT = await new Promise<number>((res) => { const s = net.createServer(); s.listen(0, () => { const p = (s.address() as net.AddressInfo).port; s.close(() => res(p)); }); });
const server = spawn('npx', ['vite', 'preview', '--outDir', DIST, '--port', String(PORT), '--strictPort'], { cwd: ROOT, stdio: 'ignore', detached: true });
const stop = () => { try { process.kill(-server.pid!, 'SIGTERM'); } catch { /* gone */ } };
process.on('exit', stop);
for (let k = 0; k < 120; k++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch { /* */ } await new Promise((r) => setTimeout(r, 500)); }

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-precise-memory-info', '--autoplay-policy=no-user-gesture-required', '--js-flags=--expose-gc'] });
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
page.setDefaultTimeout(300_000);
await page.addInitScript('globalThis.__name = (f) => f; globalThis.__perfGL = true; globalThis.__perfPasses = true;');
await page.addInitScript({ path: path.join(import.meta.dirname, 'probe.js') });
const consoleErr: string[] = [];
page.on('pageerror', (e) => consoleErr.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') consoleErr.push(m.text().slice(0, 300)); });
const cdp: CDPSession = await page.context().newCDPSession(page);
const ev = <T, A = unknown>(fn: (a: A) => T | Promise<T>, a?: A) => page.evaluate(fn as never, a as never) as Promise<T>;
const wait = (ms: number) => page.waitForTimeout(ms);
const hold = async (key: string, ms: number) => { await page.keyboard.down(key); await wait(ms); await page.keyboard.up(key); };

// boot bytes over the wire (the preview server is local: bytes are the download, not the time)
let bootBytes = 0, bootReqs = 0, counting = true;
await cdp.send('Network.enable');
cdp.on('Network.loadingFinished', (e: { encodedDataLength: number }) => { if (counting) { bootBytes += e.encodedDataLength; bootReqs++; } });

// GC pauses: a trace per measurement window (devtools.timeline + v8: MinorGC / MajorGC on the renderer main thread)
let gcEv: { dur: number; name: string }[] = [];
cdp.on('Tracing.dataCollected', (e: any) => { for (const v of e.value) if ((v.name === 'MinorGC' || v.name === 'MajorGC') && v.ph === 'X') gcEv.push({ dur: (v.dur ?? 0) / 1000, name: v.name }); });
const traceOn = async () => { gcEv = []; await cdp.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { recordMode: 'recordAsMuchAsPossible', includedCategories: ['v8'] } } as never); };
const traceOff = async () => { const done = new Promise<void>((r) => cdp.once('Tracing.tracingComplete', () => r())); await cdp.send('Tracing.end'); await Promise.race([done, new Promise((r) => setTimeout(r, 20000))]); return gcEv; };

// per-thread CPU (clock ticks -> ms) of every chrome process, grouped as main / workers / compositor / gpu / other
const HZ = 100;
const procs = () => {
  const out: { pid: number; type: string }[] = [];
  for (const line of execSync("ps -eo pid=,args= | grep chrome-headless-shell | grep -v grep || true", { encoding: 'utf8' }).trim().split('\n')) {
    const m = line.trim().match(/^(\d+)\s+(.*)$/); if (!m) continue;
    out.push({ pid: +m[1], type: m[2].match(/--type=([\w-]+)/)?.[1] ?? 'browser' });
  }
  return out;
};
const threadTicks = () => {
  const t: Record<string, number> = {};
  for (const p of procs()) {
    let tasks: string[] = []; try { tasks = fs.readdirSync(`/proc/${p.pid}/task`); } catch { continue; }
    for (const tid of tasks) {
      let st = ''; try { st = fs.readFileSync(`/proc/${p.pid}/task/${tid}/stat`, 'utf8'); } catch { continue; }
      const comm = st.slice(st.indexOf('(') + 1, st.lastIndexOf(')')), f = st.slice(st.lastIndexOf(')') + 2).split(' ');
      const ticks = +f[11] + +f[12];
      const k = `${p.type}:${comm.replace(/\d+$/, '')}`;
      t[k] = (t[k] ?? 0) + ticks;
    }
  }
  return t;
};
// the renderer's main thread keeps the process name (chrome-headless-shell); the audio worklet runs on its own thread
const group = (k: string) => /^renderer:(CrRendererMain|chrome-headless)/.test(k) ? 'main' : /^renderer:.*(Audio)/i.test(k) ? 'audio' : k.startsWith('renderer:') && /Worker/i.test(k) ? 'workers'
  : k.startsWith('renderer:') ? 'renderer-other' : k.startsWith('gpu-process:') ? 'gpu' : 'other';

const results: Record<string, unknown> = {};
const notes: Record<string, string> = {};

/** Measure the current view for WINDOW ms after `settle` ms. */
const measure = async (name: string, settle = 3000) => {
  await wait(settle);
  const f0 = await ev(() => { const P = (window as any).__perf; return { frames: P.frames.length, fb: P.fb ? P.fb.perFrame.length : 0, sections: P.sections.length }; });
  const th0 = threadTicks(), w0 = Date.now();
  await traceOn();
  const ts0 = await ev(() => performance.now());
  await wait(WINDOW);
  const th1 = threadTicks(), wall = Date.now() - w0;
  const gcs = await traceOff();
  const r = await ev(([f0, ts0]: [{ frames: number; fb: number; sections: number }, number]) => {
    const P = (window as any).__perf, T = (window as any).__T74, R = T.renderer;
    const fr = P.frames.slice(f0.frames), iv = fr.map((x: number[]) => x[1]).sort((a: number, b: number) => a - b), cpu = fr.map((x: number[]) => x[2]).filter((x: number) => x >= 0).sort((a: number, b: number) => a - b);
    const q = (a: number[], p: number) => a.length ? a[Math.min(a.length - 1, Math.floor(a.length * p))] : NaN;
    const secs: Record<string, number> = {}; const ss = P.sections.slice(f0.sections);
    for (const s of ss) for (const k in s) secs[k] = (secs[k] ?? 0) + s[k];
    for (const k in secs) secs[k] = +(secs[k] / Math.max(1, ss.length)).toFixed(3);
    const fb = P.fb ? P.fb.perFrame.slice(f0.fb) : [], avg = (a: number[]) => a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN;
    const info = R.info, m = (performance as any).memory;
    const lt = P.longTasks.filter((x: number[]) => x[0] >= ts0);
    return {
      frames: fr.length, p50: q(iv, 0.5), p95: q(iv, 0.95), max: iv[iv.length - 1], hitches: iv.filter((x: number) => x > 3 * q(iv, 0.5)).length,
      loopCpuP50: q(cpu, 0.5), loopCpuMean: avg(cpu), sections: secs,
      glDraws: +avg(fb.map((x: number[]) => x[1])).toFixed(1), fbBinds: +avg(fb.map((x: number[]) => x[0])).toFixed(1),
      drawCalls: info.render?.drawCalls ?? info.render?.calls, triangles: info.render?.triangles, geometries: info.memory?.geometries, textures: info.memory?.textures,
      programs: (R.backend?.programs?.size ?? R._programs?.size ?? info.programs?.length) ?? null,
      heapMB: +(m.usedJSHeapSize / 1048576).toFixed(1), glBufMB: P.gl ? +(P.gl.bufBytes / 1048576).toFixed(1) : null, glTexMB: P.gl ? +(P.gl.texBytes / 1048576).toFixed(1) : null,
      longTasks: lt.length, longTaskMs: +lt.reduce((s: number, x: number[]) => s + x[1], 0).toFixed(0),
      clock: T.worldClock.minutes, mode: T.mode, pos: [T.camera.position.x, T.camera.position.y, T.camera.position.z].map((v: number) => +v.toFixed(1)),
    };
  }, [f0, ts0] as [typeof f0, number]);
  const cpuMs: Record<string, number> = {}, detail: Record<string, number> = {};
  for (const k of Object.keys(th1)) { const d = ((th1[k] - (th0[k] ?? 0)) * 1000) / HZ; if (d <= 0) continue; detail[k] = d; const g = group(k); cpuMs[g] = (cpuMs[g] ?? 0) + d; }
  const n = Math.max(1, r.frames), perFrame: Record<string, number> = {};
  for (const k in cpuMs) perFrame[k] = +(cpuMs[k] / n).toFixed(2);
  const total = Object.values(cpuMs).reduce((a, b) => a + b, 0);
  const res = { ...r, wallMs: wall, cpuPerFrameMs: perFrame, cpuTotalPerFrameMs: +(total / n).toFixed(2), cpuPct: +((100 * total) / wall).toFixed(0),
    threadsMs: Object.fromEntries(Object.entries(detail).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => [k, +v.toFixed(0)])),
    gc: { n: gcs.length, ms: +gcs.reduce((a, g) => a + g.dur, 0).toFixed(1), maxMs: +Math.max(0, ...gcs.map((g) => g.dur)).toFixed(1), major: gcs.filter((g) => g.name === 'MajorGC').length } };
  results[name] = res;
  prog(`${name}: p50 ${r.p50?.toFixed(1)} p95 ${r.p95?.toFixed(1)} · cpu/frame ${JSON.stringify(perFrame)} total ${res.cpuTotalPerFrameMs} · draws ${r.glDraws} fb ${r.fbBinds} tris ${r.triangles}`);
  if (SHOTS) await page.screenshot({ path: path.join(OUT, `${name}.png`) });
  return res;
};

// GC events arrive with trace buffer flushes; ask for one now and then (Tracing.requestMemoryDump is not needed)
const groundTeleport = (x: number, z: number, h: number) => ev(([x, z, h]: number[]) => {
  const T = (window as any).__T74, R = T.RAPIER, hit = T.physics.world.castRay(new R.Ray({ x, y: 60, z }, { x: 0, y: -1, z: 0 }), 120, true);
  const y = 60 - (hit?.timeOfImpact ?? 60) + 0.1; T.player.teleport(x, y, z, h); T.orbit?.snap?.({ x, y, z }, h); return y;
}, [x, z, h]);
// the clock: 2 game minutes before the hour, run to it (so the 'hour' listeners fire: window lights, lamps), then freeze
const setClock = async (hh: number) => {
  await ev((m: number) => { const C = (window as any).__T74.worldClock; C.minutes = m; C.scale = 1; }, hh * 60 - 2);
  await wait(2500);
  await ev(() => { (window as any).__T74.worldClock.scale = 0; });
};

try {
  const ultra = QUALITY === 'ultra' ? '&ultrapost=1' : '';
  const tNav = Date.now();
  await page.goto(`http://localhost:${PORT}/?webgl=1&quality=${QUALITY}&seed=${SEED}&time=12:58&autoq=0&adaptive=0&hud=0${CUT ? `&play=${CUT}` : '&title=0'}${ultra}${QS ? '&' + QS.replace(/^&/, '') : ''}`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => (window as any).__T74?.interiors, undefined, { timeout: 300_000 });
  if (CUT) {
    await page.waitForFunction(() => (window as any).__T74?.screen === 'cutscene', undefined, { timeout: 300_000 });
    prog(`cutscene ${CUT} playing`); await wait(8000); // past the first-sight compiles of its opening shots
    await measure('cutscene', 0);
    notes.cut = `${CUT}; screen after ${await ev(() => (window as any).__T74.screen)}`;
    throw new Error('cutscene view done');
  }
  await ev(() => Promise.race([(window as any).__T74.whenIdle(), new Promise((r) => setTimeout(r, 180_000))]));
  const ttfp = Date.now() - tNav;
  counting = false;
  notes.boot = JSON.stringify({ ttfpMs: ttfp, bootMB: +(bootBytes / 1048576).toFixed(1), requests: bootReqs, marks: await ev(() => ((window as any).__T74.load.marks ?? []).slice(-12)) });
  prog(`first playable ${ttfp} ms, ${(bootBytes / 1048576).toFixed(1)} MB in ${bootReqs} requests`);
  await wait(20000); // streaming, first-sight compiles and the post-boot GC settle before the first window
  // ---------------------------------------------------------- idle: on foot at the start, nothing pressed
  if (VIEWS.includes('idle')) await measure('idle', 4000);
  // the start's gameplay camera becomes the fixed view (photo mode copies the camera pose), recorded for the A/B board
  await ev(() => (window as any).__T74.setMode('photo'));
  const pose = await ev(() => { const T = (window as any).__T74, F = T.fly; return { x: T.camera.position.x, y: T.camera.position.y, z: T.camera.position.z, yaw: F.yaw ?? null, pitch: F.pitch ?? null }; });
  notes.dayPose = JSON.stringify(pose);
  for (const [v, hh] of [['day', 13], ['dusk', 20], ['night', 23]] as [string, number][]) {
    if (!VIEWS.includes(v)) continue;
    await setClock(hh);
    await measure(v, 4000);
  }
  if (VIEWS.includes('bench')) {
    await setClock(13);
    await ev(() => (window as any).__T74.host.benchmark.start());
    const t0 = Date.now();
    let st: any = null;
    while (Date.now() - t0 < 600_000) { st = await ev(() => (window as any).__T74.host.benchmark.state()); if (st.done) break; await wait(2000); }
    results.bench = st?.rows ?? null; notes.benchReport = st?.report?.slice(0, 6000) ?? 'bench did not finish in 600 s';
    prog(`bench ${st?.done ? 'done' : 'TIMEOUT'} ${st?.rows?.length ?? 0} rows`);
    // cases the runtime bench lacks (shadow maps, the post stack at boot, audio) are separate boots of the day view:
    // --views=day --qs=shadows=0 | post=0 | sound=0 (a runtime castShadow toggle leaves CachedCSM's passes in place)
    await measure('bench-base', 2000);
    await wait(4000);
  }
  await ev(() => { const T = (window as any).__T74; T.worldClock.scale = 0; T.setMode('onfoot'); });
  // ---------------------------------------------------------- crowd (Herald Sq.): the densest 40 m cell, as run.ts
  if (VIEWS.includes('crowd')) {
    await groundTeleport(-430, -930, 0); await wait(3000);
    const c = await ev(() => {
      const T = (window as any).__T74, peds = T.sim?.peds ?? [], P = T.player.pos, g = new Map<string, number>();
      for (const p of peds) { if (Math.hypot(p.x - P.x, p.z - P.z) > 300) continue; const k = `${Math.round(p.x / 40)},${Math.round(p.z / 40)}`; g.set(k, (g.get(k) ?? 0) + 1); }
      const best = [...g].sort((a, b) => b[1] - a[1])[0]; if (!best) return null;
      const [i, j] = best[0].split(',').map(Number); return { x: i * 40, z: j * 40, n: best[1] };
    });
    if (c) await groundTeleport(c.x, c.z, 0);
    await ev(() => Promise.race([(window as any).__T74.whenIdle(), new Promise((r) => setTimeout(r, 60_000))]));
    notes.crowd = JSON.stringify(c);
    await measure('crowd', 3000);
  }
  // ---------------------------------------------------------- drive: carjack near the start, 12 s at throttle
  if (VIEWS.includes('drive')) {
    await groundTeleport(-2.15, -19.4, 0.2588); await wait(3000);
    const r = await ev(() => {
      const T = (window as any).__T74, D = T.driving, P = T.player.pos; if (!D) return 'no driving';
      const vs = (T.sim?.vehicles ?? []).filter((v: any) => v.vclass !== 'police' && v.vclass !== 'bus' && (v.speed ?? 0) < 6 && Math.hypot(v.x - P.x, v.z - P.z) < 250)
        .sort((a: any, b: any) => (a.vclass === 'sedan' ? 0 : 1000) + Math.hypot(a.x - P.x, a.z - P.z) - ((b.vclass === 'sedan' ? 0 : 1000) + Math.hypot(b.x - P.x, b.z - P.z)));
      for (const v of vs.slice(0, 20)) { T.player.teleport(v.x - 1.5 * Math.cos(v.yaw), P.y + 0.5, v.z + 1.5 * Math.sin(v.yaw), v.yaw); if (D.tryEnter()) return `entered ${v.vclass} v${v.variant}`; }
      return 'no car entered';
    });
    notes.drive = r;
    await wait(4000);
    await page.keyboard.down('KeyW'); await wait(3000);
    await measure('drive', 0);
    await page.keyboard.up('KeyW');
    await ev(() => { const c = (window as any).__T74.driving?.car?.v; if (c) c.setInput({ throttle: 0, brake: 1, steer: 0, handbrake: true }); });
    await wait(2500); await ev(() => (window as any).__T74.driving?.tryExit());
  }
  // ---------------------------------------------------------- diner (184 5th Ave): stand inside once it is built
  if (VIEWS.includes('diner')) {
    const d = await ev(async () => {
      const T = (window as any).__T74, I = T.interiors;
      for (const { b, u } of I.allUnits()) if (/^184 5 AVE/.test(b.address ?? '') && /diner|lunch|coffee/.test(u.kind)) {
        const id = u.id ?? u.unitId; const t0 = performance.now(); void I.ensure(id);
        while (!I.live.get(id) && performance.now() - t0 < 60_000) await new Promise((r) => setTimeout(r, 100));
        const L = I.live.get(id); if (!L) return { error: 'not live', id };
        const c = [...L.built.cells].filter((c: any) => c.box[1] < 1).sort((a: any, b: any) => (b.box[3] - b.box[0]) * (b.box[5] - b.box[2]) - (a.box[3] - a.box[0]) * (a.box[5] - a.box[2]))[0] as any;
        const bx = c.box, v = new T.THREE.Vector3((bx[0] + bx[3]) / 2, bx[1] + 0.2, (bx[2] + bx[5]) / 2).applyMatrix4(L.matrix);
        T.player.teleport(v.x, v.y, v.z, T.player.heading); return { id, cell: c.name, ms: performance.now() - t0 };
      }
      return { error: 'no diner at 184 5 AVE' };
    });
    notes.diner = JSON.stringify(d);
    await wait(8000);
    await measure('diner', 3000);
  }
  // end-of-run memory after a forced GC
  await cdp.send('HeapProfiler.enable'); await cdp.send('HeapProfiler.collectGarbage'); await cdp.send('HeapProfiler.collectGarbage');
  try { const hu = await cdp.send('Runtime.getHeapUsage' as never) as { usedSize: number; backingStorageSize?: number; embedderHeapUsedSize?: number };
    notes.heapCdpMB = String(+((hu.usedSize + (hu.backingStorageSize ?? 0) + (hu.embedderHeapUsedSize ?? 0)) / 1048576).toFixed(1)); } catch { /* */ }
  try {
    const rss: Record<string, number> = {};
    for (const line of execSync("ps -eo rss=,args= | grep chrome-headless-shell | grep -v grep", { encoding: 'utf8' }).trim().split('\n')) {
      const m2 = line.trim().match(/^(\d+)\s+(.*)$/); if (!m2) continue;
      const ty = m2[2].match(/--type=([\w-]+)/)?.[1] ?? 'browser'; rss[ty] = +(((rss[ty] ?? 0) + +m2[1] / 1024)).toFixed(0);
    }
    notes.rssMB = JSON.stringify(rss);
  } catch { /* */ }
} catch (e) {
  notes.error = String(e); prog(`ERROR ${e}`);
}
const meta = { build: buildInfo, sha, quality: QUALITY, seed: SEED, qs: QS, dist: DIST, when: new Date().toISOString(), windowMs: WINDOW, distBytes: sizes, notes, consoleErrors: consoleErr.slice(0, 30) };
fs.writeFileSync(path.join(OUT, 'x15.json'), JSON.stringify({ meta, results }, null, 1));
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 15000))]); stop();
prog(`wrote ${OUT}/x15.json`);
