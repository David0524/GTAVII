/**
 * Fixed-camera captures for the 15x quality guard (A/B board). One build and tier per run; the world only (?sim=0: no
 * peds or traffic, so two builds see the same frame), the clock frozen, photo mode at fixed poses around the Madison Sq.
 * start, at 13:00 / 20:00 / 23:00. Each shot waits `--settle` seconds at the pose (TRAA history, streaming, the
 * shadow cascades' refresh) and is taken twice 1 s apart (shot noise for the A-vs-A floor).
 * Compare two runs with tools/perf/abboard.py <dirA> <dirB> <outDir>.
 *
 *   npx tsx tools/perf/abshots.ts --quality=high --dist=<dist> --out=perf-out/ab-<sha>-high [--size=960x540] [--settle=4]
 *        [--times=13,20,23] [--poses=north,east,south,aerial] [--qs=extra=1]
 */
import { chromium } from 'playwright';
import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';

const ROOT = path.resolve(import.meta.dirname, '../..');
const arg = (k: string, d: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const QUALITY = arg('quality', 'high'), DIST = arg('dist', 'dist-perf'), QS = arg('qs', ''), SETTLE = +arg('settle', '4') * 1000;
const [W, H] = arg('size', '960x540').split('x').map(Number);
const OUT = path.resolve(ROOT, arg('out', `perf-out/ab-${QUALITY}`));
const TIMES = arg('times', '13,20,23').split(',').map(Number);
// poses: [x, y (absolute; the start's street is at y ~ 0), z, yaw deg (0 = north/-Z, +90 = west/-X), pitch deg]. All over
// 5th Ave / E 23rd street space near the start (the gameplay camera at play start sits at -1.7, 1.75, -16.5, yaw -5)
const POSES: Record<string, [number, number, number, number, number]> = {
  north: [-1.7, 1.75, -16.5, -5, -4],  // the start's own gameplay view: up 5th Ave, Madison Sq. Park on the right
  east: [-1.7, 1.75, -19.4, -90, 0],   // across E 23rd toward the park
  south: [-1.7, 1.75, -22, 175, 2],    // down 5th Ave past the Flatiron
  aerial: [-2, 45, -40, 0, -30],       // above 5th Ave north of the start, looking north (LOD, skyline, distant shadows)
};
// --parked: the sim runs (parked cars are the sim's), the crowd and the moving traffic are hidden at every shot, and the
// computed pose 'carlamp' frames the parked car nearest the start that stands within 5 m of a street lamp (oversight's
// key frame for car materials at night), 6 m off its side at eye height
const PARKED = process.argv.includes('--parked');
const POSESEL = arg('poses', Object.keys(POSES).join(',') + (PARKED ? ',carlamp' : '')).split(',');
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
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: W, height: H } });
page.setDefaultTimeout(300_000);
await page.addInitScript('globalThis.__name = (f) => f;');
const ev = <T, A = unknown>(fn: (a: A) => T | Promise<T>, a?: A) => page.evaluate(fn as never, a as never) as Promise<T>;
const wait = (ms: number) => page.waitForTimeout(ms);
const meta: Record<string, unknown> = { build: buildInfo, quality: QUALITY, dist: DIST, qs: QS, size: [W, H], settleMs: SETTLE, poses: POSES, times: TIMES, when: new Date().toISOString(), shots: [] as unknown[] };
try {
  const ultra = QUALITY === 'ultra' ? '&ultrapost=1' : '';
  const [x, y, z, yaw, pitch] = POSES[POSESEL[0]];
  await page.goto(`http://localhost:${PORT}/?webgl=1&quality=${QUALITY}&seed=1974&time=${TIMES[0]}:00&timescale=0&autoq=0&adaptive=0&hud=0${PARKED ? '' : '&sim=0'}&sound=0&cam=${x},${y},${z},${yaw},${pitch}${ultra}${QS ? '&' + QS.replace(/^&/, '') : ''}`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => (window as any).__T74?.interiors, undefined, { timeout: 300_000 });
  await ev(() => Promise.race([(window as any).__T74.whenIdle(), new Promise((r) => setTimeout(r, 180_000))]));
  prog('ready');
  if (PARKED) {
    const cl = await ev(async () => {
      const T = (window as any).__T74, lamps = T.lampSpots?.lamps ?? [];
      let cars = T.sim.call ? await T.sim.call('parkedCars', -2, -19, 150) : T.sim.parkedCars(-2, -19, 150);
      cars = [...(await cars)].sort((a: any, b: any) => Math.hypot(a.x + 2, a.z + 19) - Math.hypot(b.x + 2, b.z + 19));
      for (const c of cars) for (const l of lamps) if (Math.hypot(l.x - c.x, l.z - c.z) < 5) {
        // stand 6 m off the car's side (the street side or the kerb side, whichever is nearer the lamp's other side), look at it
        const sx = Math.cos(c.yaw), sz = -Math.sin(c.yaw), cx = c.x + 6 * sx, cz = c.z + 6 * sz;
        const yaw = (Math.atan2(-(c.x - cx), -(c.z - cz)) * 180) / Math.PI;
        return { pose: [cx, (c.y ?? 0) + 1.6, cz, yaw, -6], car: { id: c.id, vclass: c.vclass, variant: c.variant, x: c.x, z: c.z }, lamp: { x: l.x, z: l.z }, nCars: cars.length, nLamps: lamps.length };
      }
      return { error: 'no parked car within 5 m of a lamp', nCars: cars.length, nLamps: lamps.length };
    });
    meta.carlamp = cl; prog(`carlamp ${JSON.stringify(cl)}`);
    if ((cl as any).pose) POSES.carlamp = (cl as any).pose; else POSESEL.splice(POSESEL.indexOf('carlamp'), 1);
  }
  // moving actors off (both TrafficRenderers hold a 'traffic-paint' mesh; the moving one is added to the scene first)
  const hideActors = () => ev(() => {
    const T = (window as any).__T74; if (T.crowd?.object) T.crowd.object.visible = false;
    const tr = T.scene.children.filter((o: any) => o.getObjectByName?.('traffic-paint'));
    if (tr.length >= 2) tr[0].visible = false;
    // what is still drawn that moves: every top-level child with its name and descendant count (for the run log)
    return { traffic: tr.length, crowd: !!T.crowd?.object, top: T.scene.children.filter((o: any) => o.visible).map((o: any) => `${o.name || o.type}:${o.children.length}`).slice(0, 60) };
  });
  // the frame only: every DOM overlay (HUD, minimap, prompts) hidden, the canvas kept
  await ev(() => { (window as any).__T74.renderer.domElement.classList.add('ab-keep'); const st = document.createElement('style'); st.textContent = 'body * { visibility: hidden !important } canvas.ab-keep { visibility: visible !important }'; document.head.appendChild(st); });
  for (const hh of TIMES) {
    // run the clock over the hour (its listeners fire: lights, lamps), then freeze
    await ev((m: number) => { const C = (window as any).__T74.worldClock; C.minutes = m; C.scale = 1; }, hh * 60 - 2);
    await wait(2500);
    await ev(() => { const C = (window as any).__T74.worldClock; C.scale = 0; });
    for (const pn of POSESEL) {
      const [x, y, z, yaw, pitch] = POSES[pn];
      await ev(([x, y, z, yaw, pitch]: number[]) => (window as any).__T74.setCamera(x, y, z, yaw, pitch), [x, y, z, yaw, pitch]);
      await ev(() => Promise.race([(window as any).__T74.whenIdle(), new Promise((r) => setTimeout(r, 60_000))]));
      if (PARKED) { const h = await hideActors(); if (!meta.actors) { meta.actors = h; prog(`actors ${JSON.stringify(h).slice(0, 1500)}`); } }
      // async links (engine P0): draws are skipped until their pipeline links, so wait for an empty link queue first
      await ev(async () => { const T = (window as any).__T74, t0 = performance.now(); while (performance.now() - t0 < 120_000) { const p = typeof T.links?.pending === 'function' ? T.links.pending() : (T.links?.stats?.pending ?? 0); if (!p) break; await new Promise((r) => setTimeout(r, 250)); } });
      await wait(SETTLE);
      for (const k of [0, 1]) {
        const f = `${pn}-${String(hh).padStart(2, '0')}-${k}.png`;
        await page.screenshot({ path: path.join(OUT, f) });
        (meta.shots as unknown[]).push({ file: f, pose: pn, hour: hh, clock: await ev(() => (window as any).__T74.worldClock.minutes) });
        if (!k) await wait(1000);
      }
      prog(`${pn} ${hh}:00`);
    }
  }
} catch (e) { meta.error = String(e); prog(`ERROR ${e}`); }
fs.writeFileSync(path.join(OUT, 'shots.json'), JSON.stringify(meta, null, 1));
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 15000))]); stop();
prog(`wrote ${OUT}`);
