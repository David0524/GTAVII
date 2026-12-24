/**
 * Frame-time harness (perf stream). One fixed, seeded route through the game, recorded per phase:
 *   boot      page load to title-ready
 *   intro     New game -> the intro (cutscene + period card) in real time, until play
 *   dialogue  first 20 s of play at the Madison Square start (E 23rd & 5th): M1's opening lines
 *   walk      on foot up 5th Ave from the start, sprinting, 20 s (world + crowd streaming)
 *   diner     teleport onto 5th Ave by 184 5th Ave, walk to the diner door, step inside, 10 s (interior stream + first draw)
 *   corwin    teleport to the Corwin (1255 Broadway), step into room 9F, 10 s
 *   car-enter teleport back to the start, carjack the nearest car (first spawn of a player vehicle)
 *   drive     drive up the avenue, 20 s (vehicle spawn, physics, traffic, streaming at speed)
 *   crowd     the densest ped crossing found near Herald Sq. (sim peds on a 40 m grid), 15 s walking through it
 * Records per frame: rAF interval, the game loop's CPU ms (FrameProfile begin..end) and its section split; long tasks,
 * long animation frames with script attribution, JS heap each second; and a Chrome trace (GC, RunTask, CPU samples).
 *
 *   npx tsx tools/perf/run.ts [--quality=low|medium|high|ultra] [--dist=dist-perf] [--out=perf-out/<name>] [--no-trace]
 *        [--phases=boot,intro,...] [--seed=1974] [--sha=<label>] [--qs=peds=650 (extra URL parameters)] [--webgpu (the game's default backend instead of ?webgl=1)] [--walkup=door (car-enter: walk in to the driver door from 8 m)] [--soak=30 --snaps=5,30 (long play; heap snapshots)] [--gc-every-min (soak: forced GC before each minute's sample)] [--skip=21 [--skip-mode=sleep] (clock skip via gameplay wait(h), or sleep(hour) with atHome forced)] [--carpref=wagon (car-enter class)] [--heap (snapshot at the end -> tools/perf/heap.ts)]
 * The build should be unminified with source maps (npm run perf:build) so the trace names files and functions.
 * SwiftShader: absolute ms are meaningless; compare relative cost, long tasks and hitches (frames > 3x the phase median).
 */
import { chromium, type CDPSession } from 'playwright';
import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import zlib from 'node:zlib';

const ROOT = path.resolve(import.meta.dirname, '../..');
const arg = (k: string, d: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const DOOR = arg('walkup', '') === 'door', CARPREF = arg('carpref', 'sedan'); // --carpref=wagon: the car class car-enter prefers
const SKIPH = +arg('skip', '0') || 0, SKIPMODE = arg('skip-mode', 'wait'), GCMIN = process.argv.includes('--gc-every-min'), SOAK = +arg('soak', '0') || 0, SNAPS = arg('snaps', '5,30').split(',').map(Number);
const QUALITY = arg('quality', 'low'), DIST = arg('dist', 'dist-perf'), SEED = arg('seed', '1974'), QS = arg('qs', '');
const TRACE = !process.argv.includes('--no-trace'), HEAP = process.argv.includes('--heap');
const ALL = ['boot', 'intro', 'dialogue', 'walk', 'diner', 'corwin', 'car-enter', 'drive', 'crowd'];
const PHASES = arg('phases', ALL.join(',')).split(',');
const sha = arg('sha', '') || (() => { try { return execSync('git rev-parse --short=8 HEAD', { cwd: ROOT }).toString().trim(); } catch { return 'unknown'; } })();
const OUT = path.resolve(ROOT, arg('out', `perf-out/${sha}-${QUALITY}`));
fs.mkdirSync(OUT, { recursive: true });
const t00 = Date.now(), prog = (m: string) => console.error(`[${((Date.now() - t00) / 1000).toFixed(0).padStart(4)} s] ${m}`);


// build provenance (oversight 12-17 rig check): the served dist's build time and the worktree commit/tree it was built from
const buildInfo = (() => { try { const d = path.resolve(ROOT, DIST), wt = path.dirname(d); const g = (a: string) => execSync(`git -C ${wt} ${a}`, { encoding: 'utf8' }).trim();
  return { dist: d, distBuilt: fs.statSync(path.join(d, 'index.html')).mtime.toISOString(), head: g('rev-parse HEAD'), tree: g('log -1 --format=%T'), dirty: g('status --porcelain --untracked-files=no').length > 0 }; } catch (e) { return { error: String(e).slice(0, 120) }; } })();
console.error('[build] ' + JSON.stringify(buildInfo));
const PORT = await new Promise<number>((res) => { const s = net.createServer(); s.listen(0, () => { const p = (s.address() as net.AddressInfo).port; s.close(() => res(p)); }); });
const server = spawn('npx', ['vite', 'preview', '--outDir', DIST, '--port', String(PORT), '--strictPort'], { cwd: ROOT, stdio: 'ignore', detached: true });
const stop = () => { try { process.kill(-server.pid!, 'SIGTERM'); } catch { /* gone */ } };
process.on('exit', stop);
for (let k = 0; k < 120; k++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch { /* */ } await new Promise((r) => setTimeout(r, 500)); }

// --webgpu: run the game on its default backend (WebGPU, as most desktop players get) instead of ?webgl=1
const WEBGPU = process.argv.includes('--webgpu');
const browser = await chromium.launch({ args: [...(WEBGPU ? ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader', '--use-vulkan=swiftshader'] : []), '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-precise-memory-info', '--autoplay-policy=no-user-gesture-required', '--js-flags=--expose-gc'] });
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
page.setDefaultTimeout(300_000);
await page.addInitScript('globalThis.__name = (f) => f;');
if (SOAK > 0 || process.argv.includes('--gl')) await page.addInitScript('globalThis.__perfGL = true;'); // --gl: GL counters on any run
// --ngemu: engine's stand-in KHR_parallel_shader_compile (tools/tests/newgame.ts NG_EMU=1; SwiftShader has none):
// COMPLETION_STATUS reads true 3 frames after linkProgram, so the game takes its non-blocking link path. SwiftShader still
// links when LINK_STATUS is read, so those reads show as links in the probe (an emulation cost real drivers do off-thread)
if (process.argv.includes('--ngemu')) await page.addInitScript({ content: `(() => {
  const P = WebGL2RenderingContext.prototype, gx = P.getExtension, gp = P.getProgramParameter, lp = P.linkProgram;
  const t = new WeakMap(); let frame = 0; const tick = () => { frame++; requestAnimationFrame(tick); }; requestAnimationFrame(tick);
  P.getExtension = function (n) { return n === 'KHR_parallel_shader_compile' ? { COMPLETION_STATUS_KHR: 0x91B1, MAX_SHADER_COMPILER_THREADS_KHR: 0x91B0, maxShaderCompilerThreadsKHR() {} } : gx.call(this, n); };
  P.linkProgram = function (pr) { t.set(pr, frame); return lp.call(this, pr); };
  P.getProgramParameter = function (pr, q) { if (q === 0x91B1) return frame - (t.get(pr) ?? 0) >= 3; return gp.call(this, pr, q); };
})()` });
if (process.argv.includes('--counts')) await page.addInitScript('globalThis.__perfCounts = true;'); // node updates, skinned draws, skeletons, live peds and cars (P.counts)
if (process.argv.includes('--drawby')) await page.addInitScript('globalThis.__perfDrawBy = true;'); // renderObject calls per owner in play (P.drawBy / P.drawByN frames)
if (process.argv.includes('--promo')) await page.addInitScript('globalThis.__perfPromo = true;'); // parked LOD0 promotion count per second // GL object counters only on soaks (they wrap hot GL calls)
if (process.argv.includes('--linktext')) await page.addInitScript('globalThis.__perfLinkText = true;'); // shader text of the last programs linked -> linktext.json
await page.addInitScript({ path: path.join(import.meta.dirname, 'probe.js') });
if (process.argv.includes('--popin')) await page.addInitScript({ path: path.join(import.meta.dirname, 'popinProbe.js') }); // time from asked for to drawn, by object (popin.py)
if (WEBGPU) await page.addInitScript({ path: path.join(import.meta.dirname, 'wgpuProbe.js') });
// --wgpu-limits: ask for the adapter's own maxInterStageShaderVariables from outside the game (stands in for a build that requests it)
if (process.argv.includes('--wgpu-limits')) await page.addInitScript({ content: `(() => { const r = GPUAdapter.prototype.requestDevice; GPUAdapter.prototype.requestDevice = function (d) {
  return r.call(this, { ...(d || {}), requiredLimits: { ...(d?.requiredLimits || {}), maxInterStageShaderVariables: this.limits.maxInterStageShaderVariables } }); }; })()` });
const consoleErr: string[] = [];
page.on('pageerror', (e) => consoleErr.push(String(e)));
// GL errors come as warnings, so 'error' alone misses them (engine 12-23: heads and hands gone, no error counted)
const glErr: Record<string, number> = {};
page.on('console', (m) => { if (/INVALID_|too many errors|GL_OUT_OF_MEMORY/.test(m.text())) { const k = m.text().replace(/0x[0-9a-f]+|\d+/gi, '#').slice(0, 160); glErr[k] = (glErr[k] ?? 0) + 1; }
  if (m.type() === 'error') consoleErr.push(m.text().slice(0, 300));
  // characters' staged-build fallbacks (engine 12-17: the 40 s card hold) and similar main-thread fallbacks, with time
  else if (/staged build|finished in one task|worker assemble|building on the main thread|warm-capped|castReady/i.test(m.text())) consoleNote.push(`${((Date.now() - t00) / 1000).toFixed(1)} s ${m.text().slice(0, 240)}`); });
const consoleNote: string[] = [];
const cdp: CDPSession = await page.context().newCDPSession(page);
const traceChunks: string[] = [];
if (TRACE) {
  // keep only what analyze.ts reads (the full trace of a High run is > 512 MB of JSON)
  const KEEP = /^(RunTask|ThreadControllerImpl::RunTask|Commit|GLES2::ReadPixels|GLES2Implementation::GetProgramiv|GLES2Implementation::GetShaderiv|MinorGC|MajorGC|thread_name|perf:.*)$/;
  cdp.on('Tracing.dataCollected', (e: any) => {
    for (const v of e.value as { name: string; ph: string; dur?: number }[]) if (KEEP.test(v.name) && (v.ph !== 'X' || !/RunTask/.test(v.name) || (v.dur ?? 0) > 20_000)) traceChunks.push(JSON.stringify(v));
  });
  await cdp.send('Tracing.start', {
    transferMode: 'ReportEvents',
    traceConfig: { recordMode: 'recordAsMuchAsPossible', traceBufferSizeInKb: 2_000_000, includedCategories: ['toplevel', 'devtools.timeline', 'blink.user_timing', 'v8.execute', 'gpu'] },
  } as never);
}

// CPU sampling profile of the page's main thread, one per phase (1 ms interval): attribution of long tasks
const profiles: Record<string, unknown> = {};
let profPhase = '';
await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 1000 });
const profSwitch = async (name: string) => {
  if (!TRACE) return;
  if (profPhase) profiles[profPhase] = (await cdp.send('Profiler.stop')).profile;
  profPhase = name; if (name !== 'end') await cdp.send('Profiler.start');
};
await profSwitch('boot');
const ev = <T, A = unknown>(fn: (a: A) => T | Promise<T>, a?: A) => page.evaluate(fn as never, a as never) as Promise<T>;
let allocOn = false;
const phase = async (name: string) => {
  prog(`phase ${name}`); await profSwitch(name);
  // --heap: sample every allocation from the first play phase to the end, including objects the GC already collected
  // (what drives the peak), for tools/perf/alloc.ts
  if (HEAP && !allocOn && name !== 'boot' && name !== 'intro') { allocOn = true; await cdp.send('HeapProfiler.enable'); await cdp.send('HeapProfiler.startSampling', { samplingInterval: 65536, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true } as never); }
  if (HEAP && allocOn && name === 'end') { const r = await cdp.send('HeapProfiler.stopSampling'); fs.writeFileSync(path.join(OUT, 'alloc.json'), JSON.stringify(r.profile)); allocOn = false; }
  return ev((n: string) => (window as any).__perf.setPhase(n), name);
};
const wait = (ms: number) => page.waitForTimeout(ms);
const notes: Record<string, string> = {};

// teleport onto the ground at (x, z): a ray down from 40 m finds the street or a roof-less floor
const groundTeleport = (x: number, z: number, headingRad: number) => ev(([x, z, h]: number[]) => {
  const T = (window as any).__T74, R = T.RAPIER;
  const hit = T.physics.world.castRay(new R.Ray({ x, y: 60, z }, { x: 0, y: -1, z: 0 }), 120, true);
  const y = 60 - (hit?.timeOfImpact ?? 60) + 0.1;
  T.player.teleport(x, y, z, h); T.orbit?.snap?.({ x, y, z }, h); return y;
}, [x, z, headingRad]);

// stream an interior in (as the game does near its door), then stand in one of its cells: `cell` by name, else the
// biggest ground-floor cell. Polls the live set (ensure()'s promise can miss an interior that was already building).
const enterInterior = (id: string, live: string, cell: string | null) => ev(async ([id, live, cell]: (string | null)[]) => {
  const T = (window as any).__T74, I = T.interiors, t0 = performance.now();
  void I.ensure(id);
  while (!I.live.get(live) && performance.now() - t0 < 30_000) await new Promise((r) => setTimeout(r, 50));
  const L = I.live.get(live); if (!L) return `not live after 30 s (live: ${[...I.live.keys()].join(',')})`;
  const cells = L.built.cells as { name: string; box: number[] }[];
  const c = cell ? cells.find((c) => c.name === cell) : [...cells].filter((c) => c.box[1] < 1).sort((a, b) => (b.box[3] - b.box[0]) * (b.box[5] - b.box[2]) - (a.box[3] - a.box[0]) * (a.box[5] - a.box[2]))[0];
  if (!c) return `no cell ${cell}`;
  const b = c.box, v = new T.THREE.Vector3((b[0] + b[3]) / 2, b[1] + 0.2, (b[2] + b[5]) / 2).applyMatrix4(L.matrix);
  T.player.teleport(v.x, v.y, v.z, T.player.heading);
  const ins = I.inside(v.x, v.y, v.z);
  return `live ${(performance.now() - t0).toFixed(0)} ms after the door walk; in ${c.name} at ${v.x.toFixed(1)},${v.y.toFixed(1)},${v.z.toFixed(1)}; inside=${ins?.unit}/${ins?.kind}`;
}, [id, live, cell]);
const hold = async (key: string, ms: number) => { await page.keyboard.down(key); await wait(ms); await page.keyboard.up(key); };

let castAt: (() => Promise<string>) | null = null;
try {
  // ------------------------------------------------------------ boot
  // without the intro phases the route starts in play (?title=0), for quick partial runs
  const skipTitle = !PHASES.includes('intro') && !PHASES.includes('dialogue');
  await page.goto(`http://localhost:${PORT}/?${WEBGPU ? '' : 'webgl=1&'}quality=${QUALITY}&seed=${SEED}${process.argv.includes("--notime") ? "" : "&time=12:30"}&autoq=0&adaptive=0&hud=0${skipTitle ? '&title=0' : ''}${QS ? '&' + QS.replace(/^&/, '') : ''}`, { waitUntil: 'domcontentloaded' });
  if (skipTitle) { await page.waitForFunction(() => (window as any).__T74?.interiors, undefined, { timeout: 300_000 }); await ev(() => Promise.race([(window as any).__T74.whenIdle(), new Promise((r) => setTimeout(r, 120_000))])); }
  else await page.waitForFunction(() => ((window as any).__T74?.load.marks ?? []).some(([m]: [string]) => m === 'title-ready'), undefined, { timeout: 300_000 });
  prog('title ready');
  await wait(3000);
  // ------------------------------------------------------------ intro (+ the start's dialogue)
  if (PHASES.includes('intro') || PHASES.includes('dialogue')) {
    await phase('intro');
    await page.mouse.click(5, 5);
    await ev(() => [...document.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.trim().startsWith('New game'))!.click());
    const tIntro = Date.now();
    // real time, capped: the cutscene plays for up to 60 s from its first frame (the card before it is not capped: the
    // warm-up runs there), then is skipped to its end (noted); the whole intro gives up at 600 s
    let tCut = 0;
    for (let scr = ''; (scr = await ev(() => (window as any).__T74.screen)) !== 'play';) {
      if (scr === 'cutscene' && !tCut) { tCut = Date.now(); notes.cutsceneAt = String(await ev(() => performance.now())); await page.screenshot({ path: path.join(OUT, 'cutscene-first.png') }).catch(() => {}); }
      if (tCut && Date.now() - tCut > 3000 && !notes.cutShot3) { notes.cutShot3 = '1'; await page.screenshot({ path: path.join(OUT, 'cutscene-3s.png') }).catch(() => {}); }
      // the cutscene's black start: the canvas's mean luma, polled each loop pass for up to 120 s (SwiftShader frames there can last tens of seconds); first poll over 3
      if (tCut && Date.now() - tCut < 120000 && !notes.cutFirstLit) {
        const png = await page.screenshot({ type: 'jpeg', quality: 40, clip: { x: 0, y: 40, width: 640, height: 280 } }).catch(() => null);
        if (png) { const lum = await ev((b64: string) => new Promise<number>((res) => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = 64; c.height = 28; const g = c.getContext('2d')!; g.drawImage(im, 0, 0, 64, 28); const d = g.getImageData(0, 0, 64, 28).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; res(s / (d.length / 4)); }; im.onerror = () => res(-1); im.src = 'data:image/jpeg;base64,' + b64; }), png.toString('base64'));
          (notes as any).cutLuma = ((notes as any).cutLuma ?? '') + `${((Date.now() - tCut) / 1000).toFixed(1)}:${lum.toFixed(1)} `;
          if (lum > 3) notes.cutFirstLit = `${((Date.now() - tCut) / 1000).toFixed(1)} s after the cutscene screen (luma ${lum.toFixed(1)})`; }
      }
      if (tCut && Date.now() - tCut > 60_000) { notes.intro = 'cutscene capped at 60 s of real time, seeked to end'; await ev(() => { const T = (window as any).__T74; try { T.ui.cinema.seek(T.ui.cinema.tl.duration - 0.05); } catch { /* */ } window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter' })); }); }
      if (Date.now() - tIntro > 600_000) throw new Error('never reached play (600 s)');
      await wait(tCut && !notes.cutFirstLit && Date.now() - tCut < 120000 ? 100 : 500);
    }
    notes.intro = (notes.intro ? notes.intro + '; ' : '') + `play after ${((Date.now() - tIntro) / 1000).toFixed(0)} s`;
    await phase('dialogue');
    await wait(20_000);
    notes.dialogue = `lines ended: ${await ev(() => (window as any).__T74.lines.length)}; subtitles seen in page: ${await ev(() => document.body.innerText.length)}`;
    // which named characters are in the scene at the start (gameplay 12-17: Mayhew missing from M1 on High): id, shown,
    // world-visible (every ancestor visible), distance from the player
    // named characters in the scene: every object whose name holds a char.<id> (bodies, companions, cutscene actors),
    // shown (every ancestor visible) and distance from the player; plus the party (companions) and mission state
    castAt = async () => JSON.stringify(await ev(() => {
      const T = (window as any).__T74, P = T.player.pos, out: Record<string, string> = {};
      T.scene.traverse((o: any) => { const m = /(char\.[a-z0-9_]+)/.exec(o.name ?? ''); if (!m || out[m[1]]?.startsWith('shown')) return;
        let vis = true; for (let p = o; p; p = p.parent) if (!p.visible) vis = false;
        const w = o.getWorldPosition(new T.THREE.Vector3()); const par: string[] = []; for (let p = o.parent, k = 0; p && k < 4; p = p.parent, k++) par.push(p.name || p.type);
        out[m[1]] = `${vis ? 'shown' : 'hidden'} ${Math.hypot(w.x - P.x, w.z - P.z).toFixed(1)} m (${String(o.name).slice(0, 40)} under ${par.join(' < ')})`; });
      // gameplay's getters (12-17): T.party.activeId is the lead; T.missions.active = { def, idx, leg, busy }
      let party: unknown = null; try { party = T.party?.activeId ?? null; } catch { /* */ }
      let mission: unknown = null; try { const a = T.missions?.active; mission = a ? `${a.def.id}/${a.def.objectives[a.idx]?.id} leg ${a.leg ?? '-'}${a.busy ? ' busy' : ''}` : null; } catch { /* */ }
      return { cast: out, party, mission };
    }));
    notes.cast = await castAt();
    // Mayhew is M1's companion: spawned by the cast build worker after the mission's begin (no timeout on that promise);
    // gameplay: no character:char.carl_mayhew:* root 30 s after begin means missing, not renamed
    await wait(8000); notes.cast8s = await castAt();
    await wait(22000); notes.cast30s = await castAt();
  }
  // gameplay up? (title skip paths may not have it)
  const pos = await ev(() => { const p = (window as any).__T74.player.pos; return [p.x, p.y, p.z]; });
  notes.start = `player at ${pos.map((v: number) => v.toFixed(1)).join(',')}`;
  // ------------------------------------------------------------ walk: up 5th Ave from the Madison Square start
  if (PHASES.includes('walk')) {
    await groundTeleport(-2.15, -19.4, 0.2588);
    await wait(1500);
    await phase('walk');
    await page.keyboard.down('ShiftLeft');
    await hold('KeyW', 20_000);
    await page.keyboard.up('ShiftLeft');
    const p = await ev(() => { const p = (window as any).__T74.player.pos; return [p.x, p.z]; });
    notes.walk = `walked to ${p.map((v: number) => v.toFixed(0)).join(',')}`;
  }
  // ------------------------------------------------------------ diner: 184 5th Ave
  if (PHASES.includes('diner')) {
    const d = await ev(() => {
      const I = (window as any).__T74.interiors; if (!I) return null;
      for (const { b, u } of I.allUnits()) if (/^184 5 AVE/.test(b.address ?? '') && /diner|lunch|coffee/.test(u.kind)) {
        const x = u.ox + u.ux * u.door.t, z = u.oz + u.uz * u.door.t;
        return { id: u.id, kind: u.kind, x, z, nx: u.nx ?? 0, nz: u.nz ?? 0 };
      }
      const all: string[] = []; for (const { b, u } of I.allUnits()) if (/^184 5 AVE/.test(b.address ?? '')) all.push(`${u.id}:${u.kind}`);
      return { error: all.join(' ') };
    });
    if (!d || 'error' in d) notes.diner = `diner not found at 184 5th Ave: ${JSON.stringify(d)}`;
    else {
      // start 18 m off the door on the avenue (cold: not streamed), walk up, step in
      await phase('diner');
      await groundTeleport(d.x - 18 * Math.sin(0.2588), d.z - 18 * Math.cos(0.2588), 0.2588 + Math.PI);
      await wait(500);
      await hold('KeyW', 4000);
      const ok = await enterInterior(d.id, d.id, null);
      notes.diner = `${d.id} (${d.kind}): ${ok}`;
      await wait(4000);
      await hold('KeyA', 2000); // turn about the room
      await wait(4000);
      notes.dinerStats = JSON.stringify(await ev(() => (window as any).__T74.interiors.stats));
    }
  }
  // ------------------------------------------------------------ corwin 9F
  if (PHASES.includes('corwin')) {
    await phase('corwin');
    await groundTeleport(-278.14 - 12 * Math.sin(3.1409), -675.09 - 12 * Math.cos(3.1409), 3.1409);
    await wait(500);
    await hold('KeyW', 2000);
    const r = await enterInterior('interior.corwin_9f', 'interior.corwin_lobby', 'room_9F');
    notes.corwin = r;
    await wait(4000);
    await hold('KeyD', 2000);
    await wait(4000);
    notes.corwinStats = JSON.stringify(await ev(() => (window as any).__T74.interiors.stats));
  }
  // ------------------------------------------------------------ drive
  if (PHASES.includes('drive')) {
    await phase('car-enter');
    await groundTeleport(-2.15, -19.4, 0.2588);
    await wait(3000);
    // pick the car (the same kind every run where the street allows: sedans first, lowest variant, then nearest; the
    // model decides how many materials are new at first sight), stand 8 m off it for a 4 s walk-up (a player walking
    // up gives vehicles' vf.prepare frames to stage the car), then step to the door and carjack
    const pick = await ev(([DOOR, CARPREF]: [boolean, string]) => {
      const T = (window as any).__T74, P = T.player.pos;
      if (!T.driving) return null;
      const rank = (v: any) => (v.vclass === CARPREF ? 0 : 1000) + (v.variant ?? 0) * 100 + Math.hypot(v.x - P.x, v.z - P.z) / 10;
      const near = (T.sim?.vehicles ?? []).filter((v: any) => v.vclass !== 'police' && v.vclass !== 'bus' && Math.hypot(v.x - P.x, v.z - P.z) < 250);
      // Driving takes a traffic car under 6 m/s; prefer one that is stopped (it is still there after the walk-up)
      const vs = near.filter((v: any) => (v.speed ?? 0) < 6).sort((a: any, b: any) => ((a.speed ?? 0) < 0.5 ? 0 : 500) + rank(a) - (((b.speed ?? 0) < 0.5 ? 0 : 500) + rank(b)));
      const v = vs[0]; if (!v) return null;
      // --walkup=door: start 8 m off the driver's (left) side and walk in (see below); default: 8 m off the right side
      const sd = DOOR ? -1 : 1, ax = v.x + sd * 8 * Math.cos(v.yaw), az = v.z - sd * 8 * Math.sin(v.yaw);
      const R = T.RAPIER, hit = T.physics.world.castRay(new R.Ray({ x: ax, y: 60, z: az }, { x: 0, y: -1, z: 0 }), 120, true);
      T.player.teleport(ax, 60 - (hit?.timeOfImpact ?? 60) + 0.1, az, v.yaw);
      return { id: v.id, ids: vs.slice(0, 20).map((u: any) => u.id) };
    }, [DOOR, CARPREF] as [boolean, string]);
    if (pick && DOOR) {
      // walk to the driver's door at ~1.6 m/s: 8 m -> 1.6 m over 4 s, 20 steps, as a player walking up (vehicles 2026-12-16 (a))
      for (let k = 1; k <= 20; k++) {
        await ev(([id, d]: [number, number]) => {
          const T = (window as any).__T74, v = (T.sim?.vehicles ?? []).find((u: any) => u.id === id); if (!v) return;
          const P = T.player.pos; T.player.teleport(v.x - d * Math.cos(v.yaw), P.y, v.z + d * Math.sin(v.yaw), v.yaw + Math.PI / 2);
        }, [pick.id, 8 - (6.4 * k) / 20] as [number, number]);
        await wait(200);
      }
    } else await wait(4000);
    // hang guard (vehicles a792fd3b5 P0: a sync spawn spun forever): car-enter must answer within 180 s
    const hang = new Promise<string>((res) => setTimeout(() => res('HANG'), 180000));
    const r = !pick ? 'no driving or no stopped car' : await Promise.race([hang, ev(([ids, DOOR]: [number[], boolean]) => {
      const T = (window as any).__T74, D = T.driving, P = T.player.pos;
      for (const id of ids) {
        const v = (T.sim?.vehicles ?? []).find((u: any) => u.id === id); if (!v) continue;
        const sd = DOOR ? -1 : 1;
        T.player.teleport(v.x + sd * 1.5 * Math.cos(v.yaw), P.y + 0.5, v.z - sd * 1.5 * Math.sin(v.yaw), v.yaw);
        if (D.tryEnter()) return `entered ${v.vclass} v${v.variant} (${D.car?.v?.object?.name ?? '?'}) at ${v.x.toFixed(0)},${v.z.toFixed(0)} via ${D.lastEnter}, after a 4 s walk-up ${DOOR ? 'to the driver door from 8 m' : 'at 8 m'}${id === ids[0] ? '' : ' (first pick gone)'}`;
      }
      return 'no car entered';
    }, [pick.ids, DOOR] as [number[], boolean])]);
    notes.drive = r;
    if (r === 'HANG') { prog('HANG: car-enter did not return in 180 s (page unresponsive)'); throw new Error('car-enter HANG'); }
    notes.shadowWarm = JSON.stringify(await ev(() => (window as any).__T74?.shadowWarm?.stats ?? null)).slice(0, 300);
    await wait(1000);
    await phase('drive');
    await page.keyboard.down('KeyW');
    await wait(8000); await hold('KeyA', 1200); await wait(6000); await hold('KeyD', 1200); await wait(3600);
    await page.keyboard.up('KeyW');
    const sp = await ev(() => { const T = (window as any).__T74, c = T.driving?.car?.v; return c ? `speed ${c.speed.toFixed(1)} m/s at ${c.object.position.x.toFixed(0)},${c.object.position.z.toFixed(0)}` : 'not in a car'; });
    notes.drive += '; ' + sp;
    await ev(() => { const T = (window as any).__T74; const c = T.driving?.car?.v; if (c) { c.setInput({ throttle: 0, brake: 1, steer: 0, handbrake: true }); } });
    await wait(2500);
    await ev(() => (window as any).__T74.driving?.tryExit());
  }
  // ------------------------------------------------------------ crowd: Herald Square (Broadway & 34th / 6th Ave)
  if (PHASES.includes('crowd')) {
    // the densest ped crossing near Herald Sq. at this seed and hour: sample the sim's peds on a 40 m grid
    await phase('crowd');
    await groundTeleport(-430, -930, 0);
    await wait(3000);
    const c = await ev(() => {
      const T = (window as any).__T74, peds = T.sim?.peds ?? [], P = T.player.pos, g = new Map<string, number>();
      for (const p of peds) { if (Math.hypot(p.x - P.x, p.z - P.z) > 300) continue; const k = `${Math.round(p.x / 40)},${Math.round(p.z / 40)}`; g.set(k, (g.get(k) ?? 0) + 1); }
      const best = [...g].sort((a, b) => b[1] - a[1])[0]; if (!best) return null;
      const [i, j] = best[0].split(',').map(Number); return { x: i * 40, z: j * 40, n: best[1], total: peds.length };
    });
    if (c) await groundTeleport(c.x, c.z, 0);
    await wait(1000);
    const nNear = await ev(() => { const T = (window as any).__T74, P = T.player.pos; return (T.sim?.peds ?? []).filter((p: any) => Math.hypot(p.x - P.x, p.z - P.z) < 40).length; });
    await hold('KeyW', 7000); await hold('KeyS', 4000); await wait(4000);
    notes.crowd = `crossing at ${c ? `${c.x},${c.z} (${c.n} peds in its 40 m cell, ${c.total} sim peds)` : 'Herald Sq. default'}; ${nNear} peds within 40 m at phase start`;
  }
  // ------------------------------------------------------------ skip (--skip=H): a clock skip of H hours via gameplay's
  // wait() (the same timeAdvanced -> advanceClock path as sleep, without the bed check or the autosave); --skip-save also
  // autosaves first if gameplay exposes it. LoAF/long-task attribution and the CPU profile of this phase name the stall.
  if (SKIPH > 0) {
    await phase('skip');
    await wait(2000);
    notes.skip = String(await ev(([h, mode]: [number, string]) => {
      const T = (window as any).__T74, g = T?.gameplay?.g, c = T?.worldClock; if (!g?.wait) return 'no gameplay.g.wait';
      const before = c ? `${c.date} ${c.minutes}` : '?', t = performance.now();
      let r: unknown;
      if (mode === 'sleep') { const pc = g.pc, was = pc?.atHome; if (pc) pc.atHome = true; try { r = g.sleep(h); } finally { if (pc) pc.atHome = was; } }
      else r = g.wait(h);
      const ms = performance.now() - t;
      return `${mode}(${h}) returned ${JSON.stringify(r)?.slice(0, 100)} in ${ms.toFixed(0)} ms (synchronous part); clock ${before} -> ${c ? `${c.date} ${c.minutes}` : '?'}`;
    }, [SKIPH, SKIPMODE] as [number, string]));
    prog(`skip ${notes.skip}`);
    await wait(15000);
  }
  // ------------------------------------------------------------ soak (--soak=MIN [--snaps=5,30]): long play for leaks
  // a loop of walks between four Madison Sq. waypoints (streaming and actors stay live), a per-minute sample of actors,
  // heap and the probe's frames, and a heap snapshot after a forced GC at each --snaps minute (heap-<m>.heapsnapshot)
  if (SOAK > 0) {
    await phase('soak');
    const WP: [number, number, number][] = [[-2.2, -19.4, 0.26], [60, -120, 1.8], [-80, -160, 3.4], [-120, 20, 4.9]];
    const t0 = Date.now(), snaps = new Set(SNAPS), samples: unknown[] = [];
    let k = 0, lastMin = -1;
    while (Date.now() - t0 < SOAK * 60000) {
      const m = Math.floor((Date.now() - t0) / 60000);
      if (m !== lastMin) {
        lastMin = m;
        if (GCMIN) { await cdp.send('HeapProfiler.enable'); await cdp.send('HeapProfiler.collectGarbage'); await cdp.send('HeapProfiler.collectGarbage'); }
        samples.push(await ev((mm: number) => { const T = (window as any).__T74, me = (performance as any).memory; return { min: mm, peds: T.sim?.peds?.length ?? -1, vehicles: T.sim?.vehicles?.length ?? -1, heapMB: +(me.usedJSHeapSize / 1048576).toFixed(1), sceneChildren: T.renderer?.info?.render ? T.renderer.info.render.drawCalls : -1, gl: (window as any).__perf?.gl ? { c: (window as any).__perf.gl.created, d: (window as any).__perf.gl.deleted, bufMB: +((window as any).__perf.gl.bufBytes / 1048576).toFixed(1), texMB: +((window as any).__perf.gl.texBytes / 1048576).toFixed(1) } : null, geometries: T.renderer?.info?.memory?.geometries ?? -1, textures: T.renderer?.info?.memory?.textures ?? -1 }; }, m));
        // process RSS by Chromium process type (the GPU process holds SwiftShader's buffers; the JS heap is in the renderer)
        try {
          const rss: Record<string, number> = {};
          for (const line of execSync("ps -eo rss=,args= | grep chrome-headless-shell | grep -v grep", { encoding: 'utf8' }).trim().split('\n')) {
            const m2 = line.trim().match(/^(\d+)\s+(.*)$/); if (!m2) continue;
            const ty = m2[2].match(/--type=([\w-]+)/)?.[1] ?? 'browser'; rss[ty] = +(((rss[ty] ?? 0) + +m2[1] / 1024)).toFixed(0);
          }
          (samples[samples.length - 1] as Record<string, unknown>).rssMB = rss;
        } catch { /* ps missing */ }
        prog(`soak ${m} min ${JSON.stringify(samples[samples.length - 1])}`);
        if (snaps.has(m) && m > 0) {
          await cdp.send('HeapProfiler.enable'); await cdp.send('HeapProfiler.collectGarbage'); await cdp.send('HeapProfiler.collectGarbage');
          const ws = fs.createWriteStream(path.join(OUT, `heap-${m}.heapsnapshot`)); const on = (e: { chunk: string }) => { ws.write(e.chunk); };
          cdp.on('HeapProfiler.addHeapSnapshotChunk', on); await cdp.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false }); cdp.off('HeapProfiler.addHeapSnapshotChunk', on);
          await new Promise<void>((r) => ws.end(() => r())); prog(`soak snapshot at ${m} min`);
        }
      }
      const w = WP[k++ % WP.length]; await groundTeleport(w[0], w[1], w[2]);
      await hold('KeyW', 8000); await hold('KeyA', 600); await hold('KeyW', 6000); await wait(2000);
    }
    if (snaps.has(SOAK)) {
      await cdp.send('HeapProfiler.enable'); await cdp.send('HeapProfiler.collectGarbage'); await cdp.send('HeapProfiler.collectGarbage');
      const ws = fs.createWriteStream(path.join(OUT, `heap-${SOAK}.heapsnapshot`)); const on = (e: { chunk: string }) => { ws.write(e.chunk); };
      cdp.on('HeapProfiler.addHeapSnapshotChunk', on); await cdp.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false }); cdp.off('HeapProfiler.addHeapSnapshotChunk', on);
      await new Promise<void>((r) => ws.end(() => r())); prog(`soak snapshot at ${SOAK} min`);
    }
    notes.soak = JSON.stringify(samples);
  }
  if (castAt) notes.castEnd = await castAt().catch(() => 'n/a');
  await phase('end');
  await wait(500);
  // --heap: after a forced GC, the heap at the end of the route (performance.memory, CDP metrics, and a snapshot that
  // tools/perf/heap.ts charges to owners)
  // every run: the heap still live at the end of the route after a forced GC (the gate's deterministic memory number;
  // the in-play peak also carries garbage the GC hasn't collected yet, which depends on V8's timing)
  await cdp.send('HeapProfiler.enable'); await cdp.send('HeapProfiler.collectGarbage'); await cdp.send('HeapProfiler.collectGarbage');
  try { const rss: Record<string, number> = {}; for (const line of execSync("ps -eo rss=,args= | grep chrome-headless-shell | grep -v grep", { encoding: 'utf8' }).trim().split('\n')) { const m2 = line.trim().match(/^(\d+)\s+(.*)$/); if (!m2) continue; const ty = m2[2].match(/--type=([\w-]+)/)?.[1] ?? 'browser'; rss[ty] = +(((rss[ty] ?? 0) + +m2[1] / 1024)).toFixed(0); } notes.rssMB = JSON.stringify(rss); } catch { /* */ }
  // engine's per-material link tally and node-build owners (cc603453+): which materials the queue linked, and how long
  notes.linkStats = JSON.stringify(await ev(() => { const T = (window as any).__T74; let a: unknown = null, b: unknown = null; try { a = T.links?.stats ?? null; } catch { /* */ } try { b = T.nodeBuilds?.topOwners?.() ?? null; } catch { /* */ } return { links: a, nodeBuilds: b }; })).slice(0, 8000);
  notes.texNames = JSON.stringify(await ev(() => { const N = (window as any).__perf.texNames; return N ? Object.entries(N).sort((a: any, b: any) => b[1] - a[1]).slice(0, 120) : null; })).slice(0, 12000);
  notes.gl = JSON.stringify(await ev(() => { const P = (window as any).__perf, G = P.gl; if (!G) return null; return { created: G.created, deleted: G.deleted, texMB: +(G.texBytes / 1048576).toFixed(1), bufMB: +(G.bufBytes / 1048576).toFixed(1), arrays: G.arraySummary ? G.arraySummary() : null, arrayList: G.arrayList ? G.arrayList() : null, tex2d: G.tex2d ? Object.entries(G.tex2d).filter((e: any) => e[1][0] > 0).sort((a: any, b: any) => b[1][1] - a[1][1]) : null, compressedBy: G.compressedBy ? Object.entries(G.compressedBy).sort((a: any, b: any) => b[1] - a[1]).slice(0, 30) : null, texOwner: G.texOwner ? Object.entries(G.texOwner).sort((a: any, b: any) => b[1][1] - a[1][1]).slice(0, 40) : null }; }));
  notes.heapAfterGcMB = String(await ev(() => +((performance as any).memory.usedJSHeapSize / 1048576).toFixed(1)));
  // CDP precise heap after the same GC: V8 used + ArrayBuffer backing stores (+ embedder), not bucketed (oversight 12-16)
  try { const hu = await cdp.send('Runtime.getHeapUsage' as never) as { usedSize: number; totalSize: number; embedderHeapUsedSize?: number; backingStorageSize?: number };
    notes.heapCdpMB = JSON.stringify({ v8: +(hu.usedSize / 1048576).toFixed(1), backing: hu.backingStorageSize != null ? +(hu.backingStorageSize / 1048576).toFixed(1) : null, embedder: hu.embedderHeapUsedSize != null ? +(hu.embedderHeapUsedSize / 1048576).toFixed(1) : null, total: +((hu.usedSize + (hu.backingStorageSize ?? 0) + (hu.embedderHeapUsedSize ?? 0)) / 1048576).toFixed(1) });
  } catch (e) { notes.heapCdpMB = 'n/a ' + String(e).slice(0, 60); }
  prog(`heap after GC ${notes.heapAfterGcMB} MB`); prog(`heap CDP ${notes.heapCdpMB}`);
  if (HEAP) {
    await cdp.send('Performance.enable'); await cdp.send('HeapProfiler.collectGarbage');
    const pm = await ev(() => { const m = (performance as any).memory; return { usedMB: +(m.usedJSHeapSize / 1048576).toFixed(1), totalMB: +(m.totalJSHeapSize / 1048576).toFixed(1) }; });
    const mt = await cdp.send('Performance.getMetrics').catch(() => null) as { metrics: { name: string; value: number }[] } | null;
    // workers' isolates (chunk, interiors, crowd build, ...) are not in performance.memory: sum them over CDP
    const workers: Record<string, number> = {};
    for (const wk of page.workers()) {
      const mb = await wk.evaluate(() => { const m = (performance as any).memory; return m ? m.usedJSHeapSize / 1048576 : -1; }).catch(() => -1);
      const k = wk.url().split('/').pop()!.replace(/-[\w-]{8}\.js$/, ''); workers[k] = +((workers[k] ?? 0) + mb).toFixed(1);
    }
    notes.workerHeapsMB = JSON.stringify(workers);
    notes.heapEnd = JSON.stringify({ ...pm, cdpUsedMB: mt ? +((mt.metrics.find((x) => x.name === 'JSHeapUsedSize')?.value ?? 0) / 1048576).toFixed(1) : null });
    const ws = fs.createWriteStream(path.join(OUT, 'heap.heapsnapshot'));
    const on = (e: { chunk: string }) => { ws.write(e.chunk); };
    cdp.on('HeapProfiler.addHeapSnapshotChunk', on);
    await cdp.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false });
    cdp.off('HeapProfiler.addHeapSnapshotChunk', on);
    await new Promise<void>((r) => ws.end(() => r()));
    prog(`heap snapshot ${notes.heapEnd}`);
  }
} catch (e) {
  notes.error = String(e);
  prog(`ERROR ${e}`);
}

// ------------------------------------------------------------ collect
await ev(() => (window as any).__perf?.popinEnd?.()).catch(() => {});
// the headless shell floods a page whose mouse is locked with events (lockprobe.ts): record it, a locked run is not valid
notes.pointerLocked = String(await ev(() => !!document.pointerLockElement).catch(() => 'unknown'));
const data = await Promise.race([new Promise<Record<string, unknown>>((res) => setTimeout(() => res({ frames: [], phases: [], hung: true }), 30000)), ev(() => { const P = (window as any).__perf, T = (window as any).__T74; return { ...P, wgpu: (globalThis as any).__wgpu, setPhase: undefined, load: T?.load?.marks, guard: T?.frameGuard ? { total: T.frameGuard.total } : null, backend: T?.backend, quality: T?.quality, ua: navigator.userAgent }; })]);
const meta = { build: buildInfo, sha, quality: QUALITY, seed: SEED, qs: QS, dist: DIST, when: new Date().toISOString(), notes, consoleErrors: consoleErr.slice(0, 40), glErrors: glErr, consoleNotes: consoleNote.slice(0, 60), phases: PHASES };
{ const d = data as { linkText?: unknown }; if (d.linkText) { fs.writeFileSync(path.join(OUT, 'linktext.json'), JSON.stringify({ text: d.linkText, notes: notes.linkStats })); delete d.linkText; } }
fs.writeFileSync(path.join(OUT, 'probe.json'), JSON.stringify({ meta, ...data }));
let traceFile = '';
if (TRACE && !(data as { hung?: boolean }).hung) {
  const done = new Promise<void>((r) => cdp.once('Tracing.tracingComplete', () => r()));
  await cdp.send('Tracing.end'); await done;
  if (profPhase && profPhase !== 'end') profiles[profPhase] = (await cdp.send('Profiler.stop')).profile;
  fs.writeFileSync(path.join(OUT, 'profiles.json.gz'), zlib.gzipSync(JSON.stringify(profiles)));
  traceFile = path.join(OUT, 'trace.json.gz');
  fs.writeFileSync(traceFile, zlib.gzipSync('{"traceEvents":[' + traceChunks.join(',') + ']}'));
  prog(`trace ${traceChunks.length} events`);
}
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 15000))]); stop();
if ((data as { hung?: boolean }).hung || notes.drive === 'HANG') process.exitCode = 3;
prog(`wrote ${OUT}`);
console.log(JSON.stringify(meta.notes, null, 1));
