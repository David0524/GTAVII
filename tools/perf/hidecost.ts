/**
 * Frame cost by owner: hides each scene group in turn in one fixed view (3 rounds, base interleaved). Based on abshots.ts. One build and tier per run; the world only (?sim=0: no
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
const meta: Record<string, unknown> = { build: buildInfo, quality: QUALITY, dist: DIST, qs: QS, size: [W, H], settleMs: SETTLE, poses: POSES, times: TIMES, when: new Date().toISOString(), };
try {
  const ultra = QUALITY === 'ultra' ? '&ultrapost=1' : '';
  const [x, y, z, yaw, pitch] = POSES[POSESEL[0]];
  await page.goto(`http://localhost:${PORT}/?webgl=1&quality=${QUALITY}&seed=1974&time=${TIMES[0]}:00&timescale=0&autoq=0&adaptive=0&hud=0&sound=0&cam=${x},${y},${z},${yaw},${pitch}${ultra}${QS ? '&' + QS.replace(/^&/, '') : ''}`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => (window as any).__T74?.interiors, undefined, { timeout: 300_000 });
  await ev(() => Promise.race([(window as any).__T74.whenIdle(), new Promise((r) => setTimeout(r, 180_000))]));
  prog('ready');
  // frame cost by hiding: each scene group's meshes leave every pass (layers.mask = 0; lights stay, so no shader rebuilds)
  await ev(async (m: number) => { const C = (window as any).__T74.worldClock; C.minutes = m; C.scale = 1; await new Promise((r) => setTimeout(r, 2500)); C.scale = 0; }, TIMES[0] * 60 - 2);
  await wait(60_000);
  await ev(async () => { const T = (window as any).__T74, t0 = performance.now(); while (performance.now() - t0 < 120_000) { const p = typeof T.links?.pending === 'function' ? T.links.pending() : 0; if (!p) break; await new Promise((r) => setTimeout(r, 250)); } });
  await page.screenshot({ path: path.join(OUT, 'view.png') });
  meta.view = await ev(() => { const T = (window as any).__T74, R = T.renderer, d = R.domElement, P = T.postfx ?? T.post ?? null; return { canvas: [d.width, d.height], pixelRatio: R.getPixelRatio?.(), size: P?.size, scale: T.renderScale ?? P?.scale ?? null, peds: T.sim?.peds?.length ?? T.sim?.peds?.size, cars: T.sim?.vehicles?.length ?? T.sim?.vehicles?.size, crowd: T.crowd?.object?.userData?.crowdStats, passes: T.gpuPasses?.text?.() ?? null }; });
  console.log('view ' + JSON.stringify(meta.view));
  const groups = await ev(() => {
    const T = (window as any).__T74, G: Record<string, any[]> = {}; (window as any).__hg = G;
    for (const c of T.scene.children) {
      const n = c.name || c.type;
      const put = (k: string, o: any) => { let any = false; o.traverse((x: any) => { if (x.isMesh || x.isPoints || x.isLine || x.isSprite) any = true; }); if (any) (G[k.replace(/\d{2,}/g, '#')] ??= []).push(o); };
      if (n === 'world' || n === 'parks') for (const k of c.children) put(`${n}/${/^exteriors/.test(k.name) ? 'exteriors' : /^chunk/.test(k.name) ? 'chunks' : k.name || k.type}`, k); else put(n, c);
    }
    (window as any).__hide = (keys: string[]) => { const S: [any, number][] = []; for (const k of keys) for (const o of G[k]) o.traverse((x: any) => { if (x.isMesh || x.isPoints || x.isLine || x.isSprite) { S.push([x, x.layers.mask]); x.layers.mask = 0; } }); return () => { for (const [x, m] of S) x.layers.mask = m; }; };
    return Object.keys(G);
  });
  prog(`groups ${groups.join(', ')}`);
  const measure = (keys: string[]) => ev(async (keys: string[]) => {
    const T = (window as any).__T74, raf = () => new Promise<number>((r) => requestAnimationFrame(r)); const undo = (window as any).__hide(keys);
    for (let k = 0; k < 3; k++) await raf();
    const v: number[] = [], d: number[] = [], tr: number[] = []; let t = await raf();
    for (let k = 0; k < 7; k++) { const u = await raf(); v.push(u - t); t = u; d.push(T.renderer.info.render.drawCalls); tr.push(T.renderer.info.render.triangles); }
    undo(); const med = (a: number[]) => a.sort((x, y) => x - y)[a.length >> 1]; return [med(v), med(d), med(tr)];
  }, keys);
  const res: Record<string, number[][]> = {}; const rec = async (n: string, k: string[]) => { (res[n] ??= []).push(await measure(k)); };
  for (let round = 0; round < 3; round++) {
    const order = round % 2 ? [...groups].reverse() : groups;
    for (let q = 0; q < order.length; q++) { if (q % 4 === 0) await rec('(base)', []); await rec(order[q], [order[q]]); }
    await rec('(all hidden)', groups); prog(`round ${round}`);
  }
  meta.res = res; const med = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1];
  const b = med(res['(base)'].map((x) => x[0])), bd = med(res['(base)'].map((x) => x[1]));
  console.log(`base ${b.toFixed(0)} ms (${res['(base)'].map((x) => x[0].toFixed(0)).join(' ')}), ${bd} draws`);
  for (const [k, v] of Object.entries(res).sort((p, q) => med(p[1].map((x) => x[0])) - med(q[1].map((x) => x[0])))) console.log(`${(b - med(v.map((x) => x[0]))).toFixed(0).padStart(6)} ms  ${String(bd - med(v.map((x) => x[1]))).padStart(5)} draws  ${k}  (${v.map((x) => x[0].toFixed(0)).join(' ')})`);
} catch (e) { meta.error = String(e); prog(`ERROR ${e}`); }
fs.writeFileSync(path.join(OUT, 'hidecost.json'), JSON.stringify(meta, null, 1));
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 15000))]); stop();
prog(`wrote ${OUT}`);
