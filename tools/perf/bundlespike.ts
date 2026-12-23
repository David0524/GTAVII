/**
 * Spike: what `static`, render bundles and a patched refresh check save on the main thread, in one fixed view of the city.
 * Everything is switched at run time on an unmodified build (docs/perf/spike-bundles.md). One page, variants interleaved.
 *
 * The GPU work is dropped while measuring (queue.submit on WebGPU, draw calls on WebGL2 do nothing), so SwiftShader never
 * makes the main thread wait: what is left is JS plus encoding, the part that carries over to real machines. Pictures are
 * taken with the GPU work back on, at a second pose and a second hour too, to see what each variant breaks.
 *
 *   npx tsx tools/perf/bundlespike.ts --quality=high --dist=<dist> --out=perf-out/<name> [--webgl] [--variants=base,static+patch] [--rounds=4] [--frames=60] [--qs=...]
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
const WEBGL = process.argv.includes('--webgl'), ROUNDS = +arg('rounds', '4'), FRAMES = +arg('frames', '60');
const browser = await chromium.launch({ args: [...(WEBGL ? [] : ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader', '--use-vulkan=swiftshader']), '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: W, height: H } });
page.setDefaultTimeout(300_000);
await page.addInitScript('globalThis.__name = (f) => f;');
await page.addInitScript({ path: path.join(import.meta.dirname, 'probe.js') });
if (!WEBGL) { await page.addInitScript({ path: path.join(import.meta.dirname, 'wgpuProbe.js') });
  // the garment material needs the adapter's limit until a build asks for it
  await page.addInitScript({ content: `(() => { const r = GPUAdapter.prototype.requestDevice; GPUAdapter.prototype.requestDevice = function (d) { return r.call(this, { ...(d || {}), requiredLimits: { ...(d?.requiredLimits || {}), maxInterStageShaderVariables: this.limits.maxInterStageShaderVariables, maxVertexBuffers: this.limits.maxVertexBuffers } }); }; })()` }); }
await page.addInitScript(() => { // __nogpu: drop GPU work
  const g = globalThis as any; g.__nogpu = false;
  if (g.GPUQueue) { const o = GPUQueue.prototype.submit; GPUQueue.prototype.submit = function (c: any) { return g.__nogpu ? undefined : o.call(this, c); }; }
  for (const m of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) { const o = (WebGL2RenderingContext.prototype as any)[m]; (WebGL2RenderingContext.prototype as any)[m] = function (...a: any[]) { return g.__nogpu ? undefined : o.apply(this, a); }; }
});
// page.evaluate has no timeout of its own: a promise that never settles in the page would hang the run
const ev = <T, A = unknown>(fn: (a: A) => T | Promise<T>, a?: A, sec = 420, what = '') => { let t: NodeJS.Timeout; return Promise.race([page.evaluate(fn as never, a as never) as Promise<T>, new Promise<T>((_, no) => { t = setTimeout(() => no(new Error(`no answer in ${sec} s: ${what || String(fn).slice(0, 80)}`)), sec * 1000); })]).finally(() => clearTimeout(t)); };
const meta: Record<string, unknown> = { build: buildInfo, quality: QUALITY, qs: QS, webgl: WEBGL, size: [W, H], when: new Date().toISOString() };
const errs: string[] = [], glErr: Record<string, number> = {}; page.on('console', (m) => { const t = m.text(); if (/INVALID_|too many errors|GL_OUT_OF_MEMORY/.test(t)) { const k = t.replace(/0x[0-9a-f]+|\d+/gi, '#').slice(0, 160); glErr[k] = (glErr[k] ?? 0) + 1; } if (m.type() === 'error' && errs.length < 40) errs.push(t.slice(0, 300)); }); page.on('pageerror', (e) => errs.push('PAGEERROR ' + String(e).slice(0, 300)));
try {
  const cam = (p: string) => POSES[p].join(',');
  await page.goto(`http://localhost:${PORT}/?${WEBGL ? 'webgl=1&' : ''}quality=${QUALITY}&seed=1974&time=20:00&timescale=0&autoq=0&adaptive=0&hud=0&sound=0&sim=0&cam=${cam('north')}${QS ? '&' + QS.replace(/^&/, '') : ''}`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => (window as any).__T74?.interiors, undefined, { timeout: 300_000 });
  await ev(() => Promise.race([(window as any).__T74.whenIdle(), new Promise((r) => setTimeout(r, 180_000))]));
  await page.waitForTimeout(60_000); prog('ready');
  meta.setup = await ev(() => {
    const T = (window as any).__T74, R = T.renderer, isR = (x: any) => x.isMesh || x.isPoints || x.isLine;
    const roots: any[] = [], skipped: string[] = [];
    for (const c of T.scene.children) {
      if (/^(world|parks)$/.test(c.name)) roots.push(...c.children); else if (/^(streetLights|streetFurniture|storefronts|skyline|signalHeads)$/.test(c.name)) roots.push(c);
    }
    const groups = roots.filter((g) => { let any = 0, light = 0; g.traverse((x: any) => { if (isR(x)) any++; if (x.isLight) light++; }); if (any && light) skipped.push(g.name || g.type); return any && !light && !isR(g); });
    const meshes: any[] = []; for (const g of roots) g.traverse((x: any) => { if (isR(x)) meshes.push(x); });
    const set = new Set(meshes), nodes = R._nodes, orig = nodes.needsRefresh.bind(nodes); let patch = false; const seen = new WeakMap();
    const S: any = (window as any).__spike = { nodeTypes: {}, refresh: [0, 0, 0] };
    nodes.needsRefresh = (ro: any) => {
      const st = ro.object.static === true || (ro.bundle && ro.bundle.static === true);
      if (patch && st && !ro.object.isSkinnedMesh) {
        const n = seen.get(ro) ?? 0; if (n < 2) { seen.set(ro, n + 1); S.refresh[2]++; return orig(ro), 2; } // settle with full refreshes first
        const m = ro.getMonitor(), f = nodes.getNodeFrameForRender(ro); if (m.renderId !== f.renderId) { m.renderId = f.renderId; S.refresh[1]++; return 1; } S.refresh[0]++; return 0;
      }
      const r = orig(ro); S.refresh[r]++; return r;
    };
    // which per-object uniforms the static materials hold: a skipped refresh would leave these stale
    S.scan = () => { const c: Record<string, number> = {}; const o = nodes.updateForRender.bind(nodes); nodes.updateForRender = (ro: any) => { if (set.has(ro.object)) for (const n of ro.getNodeBuilderState().updateNodes) { const k = `${n.constructor.type || n.constructor.name}:${n.scope ?? n.property ?? n.name ?? ''}:${n.getUpdateType?.()}`; c[k] = (c[k] ?? 0) + 1; } return o(ro); }; return () => { nodes.updateForRender = o; S.nodeTypes = c; }; };
    const hide = (on: boolean) => { for (const x of meshes) { if (on) { x.__m ??= x.layers.mask; x.layers.mask = 0; } else if (x.__m !== undefined) { x.layers.mask = x.__m; delete x.__m; } } };
    const stat = (on: boolean) => { for (const x of meshes) x.static = on; };
    const mat = (on: boolean) => { for (const g of roots) { g.matrixWorldAutoUpdate = !on; g.traverse((x: any) => { if (on) { x.__a ??= x.matrixAutoUpdate; x.matrixAutoUpdate = false; } else if (x.__a !== undefined) { x.matrixAutoUpdate = x.__a; delete x.__a; } }); } };
    const bun = (on: boolean) => { for (const g of groups) { g.isBundleGroup = on; g.static = on; g.version = (g.version ?? 0) + 1; } };
    const V: Record<string, (on: boolean) => void> = { base: () => {}, hidden: hide, matrix: mat, static: stat, 'static+patch': (o) => { stat(o); patch = o; }, 'static+patch+matrix': (o) => { stat(o); mat(o); patch = o; }, bundle: bun, 'bundle+patch': (o) => { bun(o); patch = o; }, 'bundle+patch+matrix': (o) => { bun(o); mat(o); patch = o; } };
    S.V = V; return { roots: roots.length, groups: groups.length, meshes: meshes.length, skipped, variants: Object.keys(V) };
  });
  console.log('setup ' + JSON.stringify(meta.setup));
  const vs = (meta.setup as { variants: string[] }).variants.filter((v) => (!WEBGL || !v.startsWith('bundle')) && (!arg('variants', '') || arg('variants', '').split(',').includes(v))), res: Record<string, any[]> = {};
  // what breaks: same view, another pose, another hour; base twice for the noise floor
  const shot = async (name: string) => { const b64 = await ev(async () => { const g = window as any, T = g.__T74, raf = () => new Promise((r) => requestAnimationFrame(r)); for (let k = 0; k < 4; k++) await raf(); g.__step = 'frames drawn';
      if (g.__wgpu?.readCanvas) return g.__wgpu.readCanvas(); await raf(); return T.renderer.domElement.toDataURL('image/png').split(',')[1]; }, undefined, 180, `picture ${name}`); fs.writeFileSync(path.join(OUT, `${name}.png`), Buffer.from(b64 as string, 'base64')); prog(`picture ${name}`); };
  const set = (p: string, h: number) => ev(async ([p, h]: any) => { const T = (window as any).__T74; T.worldClock.minutes = h * 60; T.worldClock.scale = 1; await new Promise((r) => setTimeout(r, 1500)); T.worldClock.scale = 0; T.setCamera(...p); }, [POSES[p], h], 180, `pose ${p} ${h}`);
  // --noon=<seconds>: only the 13:00 view, given that long to draw, then a second picture as long again
  const NOON = +arg('noon', '0'); if (NOON) { for (const n of [1, 2]) { await set('north', 13); await page.waitForTimeout(NOON * 1000); await shot(`noon${n}`); console.log(`noon${n} frames drawn ${await ev(() => (window as any).__T74.drawnFrames)}`); }
    // every render pass of a frame by name, the same way on both backends
    const passes = await ev(async () => { const R = (window as any).__T74.renderer, B = R.backend, raf = () => new Promise((r) => requestAnimationFrame(r)), c: Record<string, number> = {}, o = B.beginRender, n0 = (window as any).__T74.drawnFrames; B.beginRender = function (x: any) { const t = x.textures?.[0] ?? x.depthTexture, k = `${t ? t.name || '(no name)' : 'canvas'} ${x.width}x${x.height}${x.textures?.length > 1 ? ' x' + x.textures.length + ' targets' : ''}${x.sampleCount > 1 ? ' msaa' : ''}`; c[k] = (c[k] ?? 0) + 1; return o.call(this, x); }; while ((window as any).__T74.drawnFrames < n0 + 12) await raf(); B.beginRender = o; const n = (window as any).__T74.drawnFrames - n0; return { n, total: Object.values(c).reduce((a, b) => a + b, 0) / n, by: Object.entries(c).map(([k, v]) => [k, +(v / n).toFixed(2)]).sort((a: any, b: any) => b[1] - a[1]) }; }, undefined, 400, 'passes');
    meta.passes = passes; console.log('passes per frame ' + JSON.stringify(passes));
    // stand on two of the sunlit strips and look at the sun: sky there means a real gap, a wall means light leaks through it
    const pts = await ev(() => { const T = (window as any).__T74, C = T.camera; C.updateMatrixWorld(); let sun: any = null; T.scene.traverse((x: any) => { if (x.isDirectionalLight && (!sun || x.intensity > sun.intensity)) sun = x; }); sun.updateMatrixWorld(); sun.target.updateMatrixWorld(); const V = C.position.constructor, d = new V().setFromMatrixPosition(sun.matrixWorld).sub(new V().setFromMatrixPosition(sun.target.matrixWorld)).normalize(); return { sun: d.toArray(), name: sun.name, at: [[78, 250], [72, 297], [180, 250]].map(([x, y]) => { const v = new V(x / 320 - 1, 1 - y / 180, 0.5).unproject(C).sub(C.position).normalize(), k = (0.15 - C.position.y) / v.y; return [C.position.x + v.x * k, 0.35, C.position.z + v.z * k]; }) }; });
    meta.noon = pts; console.log('sun ' + JSON.stringify(pts)); const [dx, dy, dz] = pts.sun, yaw = Math.atan2(-dx, -dz) * 180 / Math.PI, pitch = Math.asin(dy) * 180 / Math.PI;
    for (const [i, q] of pts.at.entries()) { await ev(([q, yaw, pitch]: any) => (window as any).__T74.setCamera(q[0], q[1], q[2], yaw, pitch), [q, yaw, pitch]); await page.waitForTimeout(Math.min(NOON, 60) * 1000); await shot(`sun${i}`); }
    throw new Error('noon pictures done'); }
  // before measuring, so dropped GPU work cannot affect them; a failure here must not lose the measurements
  if (!process.argv.includes('--no-shots')) try { for (const v of ['base', 'base', ...vs.filter((x) => x !== 'base' && x !== 'hidden')]) {
    const tag = v + (v === 'base' && fs.existsSync(path.join(OUT, 'base-north20.png')) ? '2' : ''); await set('north', 20); await page.waitForTimeout(5000);
    await ev((v: string) => { (window as any).__spike.V[v](true); }, v); await shot(`${tag}-north20`); await set('south', 20); await page.waitForTimeout(8000); await shot(`${tag}-south20`); await set('north', 13); await page.waitForTimeout(8000); await shot(`${tag}-north13`); if (process.argv.includes('--late')) { await set('north', 22); await page.waitForTimeout(8000); await shot(`${tag}-north22`); meta[`lamps-${tag}`] = await ev(() => { const g = window as any, T = g.__T74; return { minutes: T.worldClock.minutes, drawn: T.drawnFrames }; }); await set('south', 22); await page.waitForTimeout(8000); await shot(`${tag}-south22`); }
    await ev((v: string) => { (window as any).__spike.V[v](false); }, v); prog(`shots ${tag}`);
  } } catch (e) { meta.shotError = String(e); console.log('PICTURES FAILED ' + e + ' step ' + await ev(() => (window as any).__step ?? 'no frames', undefined, 20).catch(() => 'page not answering') + ' wgpu ' + JSON.stringify(await ev(() => { const w = (window as any).__wgpu; return w && { lost: w.lost, n: w.errorCount, e: w.errors.slice(0, 3) }; }, undefined, 20).catch(() => null))); }
  const measure = (v: string) => ev(async ({ v, n }: { v: string; n: number }) => {
    const g = window as any, S = g.__spike, P = g.__perf, T = g.__T74, raf = () => new Promise((r) => requestAnimationFrame(r)); S.V[v](true); g.__nogpu = true;
    for (let k = 0; k < 12; k++) await raf(); // re-record, settle
    S.refresh = [0, 0, 0]; const a = P.frames.length, w0 = g.__wgpu?.totalsNow?.() ?? null; const d: number[] = [];
    for (let k = 0; k < n; k++) { await raf(); d.push(T.renderer.info.render.drawCalls); }
    const F = P.frames.slice(a + 1), w1 = g.__wgpu?.totalsNow?.() ?? null, med = (z: number[]) => [...z].sort((x, y) => x - y)[z.length >> 1]; const sec = P.sections.slice(-n).map((s: any) => s['render submit'] ?? 0);
    g.__nogpu = false; S.V[v](false); for (let k = 0; k < 2; k++) await raf();
    return { cpu: med(F.map((f: number[]) => f[2])), frame: med(F.map((f: number[]) => f[1])), render: med(sec), draws: med(d), refresh: S.refresh.map((x: number) => Math.round(x / n)), writes: w0 && w1 ? Math.round((w1.writeN - w0.writeN) / n) : null };
  }, { v, n: FRAMES });
  for (let r = 0; r < ROUNDS; r++) { for (const v of r % 2 ? [...vs].reverse() : vs) (res[v] ??= []).push(await measure(v)); prog(`round ${r}`); }
  meta.res = res; const med = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1];
  for (const v of vs) { const x = res[v]; console.log(`${v.padEnd(22)} loop cpu ${med(x.map((z) => z.cpu)).toFixed(1).padStart(6)} ms (${x.map((z) => z.cpu.toFixed(1)).join(' ')})  render ${med(x.map((z) => z.render)).toFixed(1).padStart(6)}  draws ${med(x.map((z) => z.draws))}  refresh none/shared/full ${x[0].refresh.join('/')}  writeBuffer ${x[0].writes}`); }
  meta.nodeTypes = await ev(async () => { const S = (window as any).__spike, raf = () => new Promise((r) => requestAnimationFrame(r)); const end = S.scan(); await raf(); await raf(); end(); return S.nodeTypes; });
  console.log('per-object nodes on static objects (2 frames): ' + JSON.stringify(Object.fromEntries(Object.entries(meta.nodeTypes as Record<string, number>).sort((a, b) => b[1] - a[1]).slice(0, 24))));
  const w = await ev(() => { const w = (window as any).__wgpu; return w ? { lost: w.lost, errorCount: w.errorCount, errors: w.errors.slice(0, 6), failed: w.failed.map((f: any) => [f.label, f.message.slice(0, 160)]), bundles: w.bundles, executed: w.executed } : null; }); meta.wgpu = w; console.log('wgpu ' + JSON.stringify(w)?.slice(0, 1500));
} catch (e) { meta.error = String(e); prog(`ERROR ${e}`); console.log('ERROR ' + e); }
meta.glErrors = glErr; console.log('GL errors ' + JSON.stringify(glErr)); meta.errs = errs; console.log('console errors ' + errs.length + ' ' + JSON.stringify(errs.slice(0, 5)));
fs.writeFileSync(path.join(OUT, 'bundlespike.json'), JSON.stringify(meta, null, 1));
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 15000))]); stop();
prog(`wrote ${OUT}`);
