/**
 * One desktop frame by system: main-thread ms per loop section, and what each part of the scene adds to the render submit,
 * in draws and in triangles. Player standing on foot, sim and crowd running, GPU work dropped, so SwiftShader neither makes
 * the main thread wait nor takes the processor. Parts are hidden one at a time (layers), interleaved with the full scene.
 *   npx tsx tools/perf/budget.ts --quality=high --dist=<dist> --out=perf-out/<name> [--webgl] [--rounds=3] [--frames=90]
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
  // --nodes: keep the callback a node is given in onUpdate (three binds it, and a bound function hides its code)
  if (process.argv.includes('--nodes')) await page.route('**/assets/vendor-three-*.js', async (r) => { const f = await r.fetch(), t = await f.text(), k = 'onUpdate(callback, updateType) {'; const n = t.split(k).length - 1; prog(`three served with callbacks kept, ${n} places`); await r.fulfill({ response: f, body: t.split(k).join(k + ' this.__cb ??= callback;') }); });
  await page.goto(`http://localhost:${PORT}/?${WEBGL ? 'webgl=1&' : ''}quality=${QUALITY}&seed=1974&time=13:58&title=0&autoq=0&adaptive=0&hud=0${QS ? '&' + QS.replace(/^&/, '') : ''}`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => (window as any).__T74?.interiors, undefined, { timeout: 300_000 });
  await ev(() => Promise.race([(window as any).__T74.whenIdle(), new Promise((r) => setTimeout(r, 180_000))]), undefined, 200);
  await page.waitForTimeout(60_000); prog('ready');
  await ev(() => {
    const g = window as any, isR = (x: any) => x.isMesh || x.isPoints || x.isLine || x.isSprite;
    // system of a drawable, by the names on its way up to the scene
    g.__sys = (x: any) => { let n = ''; for (let o = x; o && !o.isScene; o = o.parent) n = `${o.name || o.type}/${n}`; const top = n.split('/')[0];
      return /^(world|storefronts|skyline)$/.test(top) ? 'city: ' + top : /^parks$/.test(top) ? 'parks + trees' : /^streetLights$/.test(top) ? 'street lights' : /^(streetFurniture|signalHeads)$/.test(top) ? 'street furniture' : /crowd/i.test(top) ? 'crowd' : /^(vehicle|static-car|traffic|parked|taxi|veh)/i.test(top) ? 'vehicles' : /^character/i.test(top) ? 'named characters' : /interior/i.test(top) ? 'interiors' : 'other: ' + top.replace(/\d+/g, '#').slice(0, 30); };
    g.__groups = () => { const c: Record<string, number> = {}; g.__T74.scene.traverse((x: any) => { if (isR(x)) { const s = g.__sys(x); c[s] = (c[s] ?? 0) + 1; } }); return c; };
    g.__hide = (sys: string | null) => { g.__T74.scene.traverse((x: any) => { if (!isR(x)) return; if (x.__m !== undefined) { x.layers.mask = x.__m; delete x.__m; } if (sys && (sys === 'everything' || g.__sys(x).startsWith(sys))) { x.__m = x.layers.mask; x.layers.mask = 0; } }); };
  });
  // the functions this tool hooks, as the game left them: a timing taken while any of them is still replaced is worthless (12-24)
  await ev(() => { const g = window as any, R = g.__T74.renderer, B = R.backend; g.__asLeft = { _renderObjectDirect: R._renderObjectDirect, updateBinding: B.updateBinding, updateAttribute: B.updateAttribute, beginRender: B.beginRender, draw: B.draw };
    g.__hooked = () => Object.entries(g.__asLeft).filter(([k, f]) => (k === '_renderObjectDirect' ? R : B)[k] !== f).map(([k]) => k);
    g.__unhook = () => { for (const [k, f] of Object.entries(g.__asLeft)) (k === '_renderObjectDirect' ? R : B)[k] = f; }; });
  if (process.argv.includes('--keephooks')) await ev(() => { (window as any).__keephooks = true; });
  const measure = (sys: string | null) => ev(async ({ sys, n }: { sys: string | null; n: number }) => {
    const g = window as any, P = g.__perf, T = g.__T74, raf = () => new Promise((r) => requestAnimationFrame(r)), med = (z: number[]) => [...z].sort((x, y) => x - y)[z.length >> 1];
    const on = g.__hooked(); if (on.length && !g.__keephooks) throw new Error(`HOOKS LEFT ON while timing the loop: ${on.join(', ')}`); const fix = sys === 'fix'; g.__instfix = fix; for (const d of g.__fix?.dyn ?? []) d.usage = fix ? 35044 : 35048; g.__hide(fix ? null : sys); g.__nogpu = true; for (let k = 0; k < 15; k++) await raf(); const a = P.frames.length, s0 = P.sections.length, dr: number[] = [], tr: number[] = [];
    for (let k = 0; k < n; k++) { await raf(); if (k % 10 === 0 && sys && !fix) g.__hide(sys); dr.push(T.renderer.info.render.drawCalls); tr.push(T.renderer.info.render.triangles); }
    const F = P.frames.slice(a + 1).filter((f: number[]) => f[2] >= 0), S = P.sections.slice(s0), sec: Record<string, number> = {}; for (const k of new Set(S.flatMap((s: any) => Object.keys(s))) as Set<string>) sec[k] = med(S.map((s: any) => s[k] ?? 0));
    g.__hide(null); await raf(); await raf(); return { sys, cpu: med(F.map((f: number[]) => f[2])), p95: [...F.map((f: number[]) => f[2])].sort((x: number, y: number) => x - y)[Math.floor(F.length * 0.95)], frame: med(F.map((f: number[]) => f[1])), sec, draws: med(dr), tris: med(tr) };
  }, { sys, n: FRAMES }, 900, `measure ${sys}`);
  if (process.argv.includes('--selftest')) { // the guard must refuse to time the loop with each of the hooks on, and accept it with none
    const bad: string[] = []; for (const k of ['_renderObjectDirect', 'updateBinding', 'updateAttribute', 'beginRender', 'draw']) { await ev((k: string) => { const g = window as any, R = g.__T74.renderer, o = k === '_renderObjectDirect' ? R : R.backend, f = o[k]; o[k] = function (...a: any[]) { return f.apply(this, a); }; }, k); const r = await measure(null).then(() => 'timed', (e) => String(e)); if (!r.includes('HOOKS LEFT ON') || !r.includes(k)) bad.push(k); await ev(() => (window as any).__unhook()); }
    if (await measure(null).then(() => false, () => true)) bad.push('refused without hooks'); console.log(bad.length ? `SELFTEST FAILED ${bad.join(', ')}` : 'SELFTEST passed: every leftover hook is refused'); if (bad.length) throw new Error('selftest'); }
  const clock = async (hh: number) => { await ev((m: number) => { const C = (window as any).__T74.worldClock; C.minutes = m; C.scale = 1; }, hh * 60 - 2); await page.waitForTimeout(2500); await ev(() => { (window as any).__T74.worldClock.scale = 0; }); await page.waitForTimeout(15_000); };
  const views: Record<string, unknown> = (meta.views = {}) as Record<string, unknown>;
  for (const [view, hh] of [['start 14:00', 14], ['start 22:00', 22], ['Herald Sq 14:00', 14]] as [string, number][]) {
    if (view.startsWith('Herald')) { await ev(() => { const T = (window as any).__T74, R = T.RAPIER, x = -430, z = -930, hit = T.physics.world.castRay(new R.Ray({ x, y: 60, z }, { x: 0, y: -1, z: 0 }), 120, true), y = 60 - (hit?.timeOfImpact ?? 60) + 0.1; T.player.teleport(x, y, z, 0); T.orbit?.snap?.({ x, y, z }, 0); }); await page.waitForTimeout(20_000); await ev(() => Promise.race([(window as any).__T74.whenIdle(), new Promise((r) => setTimeout(r, 60_000))]), undefined, 90); }
    await clock(hh);
    // --spikes: frames that draw far more than the usual one, and which passes the extra is in (crowd and exteriors 12-24:
    // one frame in seven or so has about twice the draws). --real keeps the GPU work, so frames take their real, slow time
    if (process.argv.includes('--spikes')) {
      const X = await ev(async ({ n, real }: { n: number; real: boolean }) => {
        const g = window as any, T = g.__T74, R = T.renderer, B = R.backend, raf = () => new Promise((r) => requestAnimationFrame(r)), F: any[] = []; let P: Record<string, number> = {}, key = '';
        const br = B.beginRender, dr = B.draw; B.beginRender = function (x: any) { const t = x.textures?.[0] ?? x.depthTexture, c = x.camera; key = `${t ? t.name || '(no name)' : 'canvas'} ${x.width}x${x.height}${c?.isOrthographicCamera && /Shadow/.test(t?.name ?? '') ? ` half-width ${Math.round(c.right ?? 0)}` : ''}`; P['# ' + key] = (P['# ' + key] ?? 0) + 1; return br.call(this, x); };
        B.draw = function (ro: any, i: any) { P[key] = (P[key] ?? 0) + 1; return dr.call(this, ro, i); };
        g.__nogpu = !real; for (let k = 0; k < 20; k++) await raf(); let last = performance.now();
        for (let k = 0; k < n; k++) { P = {}; const d0 = T.drawnFrames ?? k; await raf(); const t = performance.now(); if ((T.drawnFrames ?? k + 1) !== d0) F.push([Math.round(t), Math.round(t - last), T.renderer.info.render.drawCalls, T.renderer.info.render.triangles, P]); last = t; }
        B.beginRender = br; B.draw = dr; g.__nogpu = false; return F;
      }, { n: +arg('spikeframes', '600'), real: process.argv.includes('--real') }, 1500, 'spikes') as any[];
      views[view + ' spikes'] = X; const mid = [...X.map((x) => x[2])].sort((a, b) => a - b)[X.length >> 1], hi = X.filter((x) => x[2] > 1.25 * mid), lo = X.filter((x) => x[2] <= 1.25 * mid);
      const mean = (L: any[]) => { const c: Record<string, number> = {}; for (const x of L) for (const [k, v] of Object.entries(x[4])) c[k] = (c[k] ?? 0) + (v as number) / Math.max(1, L.length); return c; }, a = mean(lo), b = mean(hi);
      console.log(`\n## ${view} spikes: ${X.length} frames, median draws ${mid}; ${hi.length} frames over 1.25x: draws ${hi.slice(0, 12).map((x) => x[2]).join(' ')}; gaps between them in frames ${hi.slice(1, 14).map((x, i) => X.indexOf(x) - X.indexOf(hi[i])).join(' ')}; triangles M usual ${(lo.reduce((s, x) => s + x[3], 0) / Math.max(1, lo.length) / 1e6).toFixed(2)} spike ${(hi.reduce((s, x) => s + x[3], 0) / Math.max(1, hi.length) / 1e6).toFixed(2)}; frame ms usual ${(lo.reduce((s, x) => s + x[1], 0) / Math.max(1, lo.length)).toFixed(1)} spike ${(hi.reduce((s, x) => s + x[1], 0) / Math.max(1, hi.length)).toFixed(1)}`);
      for (const k of [...new Set([...Object.keys(a), ...Object.keys(b)])].sort((x, y) => Math.abs((b[y] ?? 0) - (a[y] ?? 0)) - Math.abs((b[x] ?? 0) - (a[x] ?? 0))).slice(0, 12)) console.log(`   ${k.padEnd(56)} usual ${(a[k] ?? 0).toFixed(2)}  spike ${(b[k] ?? 0).toFixed(2)}`);
      if (process.argv.includes('--only-spikes')) continue;
    }
    // --loop: the loop time on its own, before anything is hooked. With --keephooks the --draws hooks stay on and it is measured
    // again: until 12-24 a stray comment left them on in every --draws run, and the loop times came after them
    const loop = async (tag: string) => { const R: any[] = []; for (let k = 0; k < ROUNDS; k++) R.push(await measure(null)); const mid = (z: number[]) => [...z].sort((x, y) => x - y)[z.length >> 1]; views[`${view} ${tag}`] = R; console.log(`\n## ${view} ${tag}: loop ${mid(R.map((r) => r.cpu)).toFixed(1)} ms (${R.map((r) => r.cpu.toFixed(1)).join(' ')}), render submit ${mid(R.map((r) => r.sec['render submit'] ?? 0)).toFixed(1)}, draws ${mid(R.map((r) => r.draws))}`); };
    if (process.argv.includes('--loop')) { await ev(() => { const g = window as any; g.__unhook(); g.__clean = g.__keephooks; g.__keephooks = false; }); await loop('clean'); await ev(() => { const g = window as any; g.__keephooks = g.__clean; }); }
    if (process.argv.includes('--only-loop')) continue;
    // --nodes: which nodes three updates for each draw, by name or by the code that updates them (oversight 12-24: 71 -> 83 a draw)
    if (process.argv.includes('--nodes')) {
      const Q = await ev(async (n: number) => {
        const g = window as any, T = g.__T74, N = T.renderer._nodes, up = N.updateForRender, raf = () => new Promise((r) => requestAnimationFrame(r)), by: Record<string, any> = {}, sys: Record<string, number[]> = {}, objs: Record<string, number> = {}; let on = false, draws = 0, ids = new WeakMap<object, number>(), id = 0;
        const label = (x: any) => { const f = x.__cb ? String(x.__cb).replace(/\s+/g, ' ').slice(0, 130) : '', q = x.updateReference && Object.prototype.hasOwnProperty.call(x, 'updateReference') ? ' ref' : '';
          return `${x.type ?? x.constructor?.name}${x.scope ? ':' + x.scope : ''} ${x.name || x.property || x.uniformName || ''} <${x.nodeType ?? x.uniformType ?? ''}> every ${x.getUpdateType?.() ?? '?'}, group ${x.groupNode?.name ?? '-'}${x.groupNode?.shared ? ' (shared)' : ''}${q} ${f}`; };
        N.updateForRender = function (ro: any) { if (on) { draws++; const st = ro.getNodeBuilderState?.() ?? ro._nodeBuilderState, sh = !!ro.material.isShadowPassMaterial, w = g.__sys(ro.object).replace(/^city: .*/, 'city') + (sh ? ' [shadow]' : ''), e = (sys[w] ??= [0, 0]); e[0]++; e[1] += st.updateNodes.length; { const o = ro.object, nm = `${w} | ${(o.name || o.parent?.name || o.type).replace(/-?\d+(\.\d+)?/g, '#').slice(0, 50)} | ${(ro.material.name || ro.material.type).replace(/\d+/g, '#').slice(0, 40)}`; objs[nm] = (objs[nm] ?? 0) + 1; }
          for (const x of st.updateNodes) { let i = ids.get(x); if (i === undefined) ids.set(x, (i = ++id)); const k = label(x), b = (by[k] ??= { n: 0, set: new Set(), sys: {} }); b.n++; b.set.add(i); b.sys[w] = (b.sys[w] ?? 0) + 1; } } return up.call(this, ro); };
        // every visit to a node, wherever it comes from: three's walk per draw and 15X's lean refresh both end in NodeFrame.updateNode
        const NF = N.nodeFrame, own = Object.prototype.hasOwnProperty.call(NF, 'updateNode'), un = NF.updateNode, vis: Record<string, number> = {}, lab = new WeakMap<object, string>();
        NF.updateNode = function (x: any) { if (on) { let k = lab.get(x); if (k === undefined) lab.set(x, (k = label(x))); vis[k] = (vis[k] ?? 0) + 1; } return un.call(this, x); };
        g.__nogpu = true; for (let k = 0; k < 10; k++) await raf(); const f0 = T.renderer.info.render.frame ?? 0; on = true; for (let k = 0; k < n; k++) await raf(); on = false; N.updateForRender = up; if (own) NF.updateNode = un; else delete NF.updateNode; void f0;
        return { frames: n, draws: draws / n, visits: Object.entries(vis).map(([k, v]) => [k, +(v / n).toFixed(1)]).sort((x: any, y: any) => y[1] - x[1]), objs: Object.entries(objs).map(([k, v]) => [k, +(v / n).toFixed(1)]).sort((x: any, y: any) => y[1] - x[1]), sys: Object.fromEntries(Object.entries(sys).map(([k, v]) => [k, [+(v[0] / n).toFixed(1), Math.round(v[1] / v[0])]])), list: Object.entries(by).map(([k, b]: [string, any]) => ({ k, perFrame: +(b.n / n).toFixed(1), perDraw: +(b.n / draws).toFixed(2), nodes: b.set.size, sys: Object.fromEntries(Object.entries(b.sys).map(([w, v]) => [w, +((v as number) / n).toFixed(1)]).sort((x: any, y: any) => y[1] - x[1]).slice(0, 5)) })).sort((x, y) => y.perFrame - x.perFrame) };
      }, 30, 900, 'nodes') as any;
      views[view + ' nodes'] = Q; console.log(`\n## ${view} nodes updated: ${Q.draws.toFixed(0)} refreshed draws a frame, ${Q.list.reduce((x: number, y: any) => x + y.perFrame, 0).toFixed(0)} updates a frame`);
      for (const x of Q.list.slice(0, 70)) console.log(`  ${String(x.perFrame).padStart(7)} a frame ${String(x.perDraw).padStart(5)} a draw, ${String(x.nodes).padStart(4)} nodes  ${x.k}`);
      console.log(`-- visits to nodes, all paths: ${Q.visits.reduce((x: number, y: any) => x + y[1], 0).toFixed(0)} a frame`); for (const [k, v] of Q.visits.slice(0, 45)) console.log(`  ${String(v).padStart(8)}  ${k}`);
      console.log('-- draws by object'); for (const [k, v] of Q.objs.slice(0, 60)) console.log(`  ${String(v).padStart(6)}  ${k}`);
      if (process.argv.includes('--only-nodes')) continue;
    }
    // --prof: a CPU profile of the main thread without GPU work and without any timing hook: self time a frame by function
    if (process.argv.includes('--prof')) {
      const c2 = await page.context().newCDPSession(page); await c2.send('Profiler.enable'); await c2.send('Profiler.setSamplingInterval', { interval: 200 });
      await ev(async () => { (window as any).__nogpu = true; for (let k = 0; k < 60; k++) await new Promise((r) => requestAnimationFrame(r)); });
      const N = 400; await c2.send('Profiler.start'); await ev(async (n: number) => { for (let k = 0; k < n; k++) await new Promise((r) => requestAnimationFrame(r)); }, N, 900, 'prof'); const { profile } = await c2.send('Profiler.stop') as any; await c2.detach();
      const self: Record<string, number> = {}, id = new Map<number, any>(profile.nodes.map((x: any) => [x.id, x]));
      profile.samples.forEach((x: number, i: number) => { const f = id.get(x)?.callFrame; const k = `${f?.functionName || '(anon)'} @ ${(f?.url || '').split('/').pop()?.split('?')[0] || 'native'}:${(f?.lineNumber ?? 0) + 1}`; self[k] = (self[k] ?? 0) + profile.timeDeltas[i] / 1000 / N; });
      const L = Object.entries(self).sort((x, y) => y[1] - x[1]); views[view + ' prof'] = L.slice(0, 400).map(([k, v]) => [k, +v.toFixed(3)]);
      console.log(`\n## ${view} profile, self ms a frame over ${N} frames`); for (const [k, v] of L.slice(0, 45)) console.log(`   ${v.toFixed(2).padStart(6)}  ${k}`);
      if (process.argv.includes('--only-prof')) continue;
    }
    // --draws: what one draw costs, step by step in three's _renderObjectDirect, by system; and every car by name
    if (process.argv.includes('--draws')) {
      for (const fixed of process.argv.includes('--parts=fix') ? [false, true] : [false]) {
      const D = await ev(async ({ n, fixed }: { n: number; fixed: boolean }) => {
        const g = window as any, T = g.__T74, R = T.renderer, N = R._nodes, raf = () => new Promise((r) => requestAnimationFrame(r)), now = () => performance.now(), ST = ['get', 'needsRefresh', 'updateBefore', 'geometry', 'nodes', 'bindings', 'pipeline', 'draw', 'after'];
        const by: Record<string, any> = {}, cars: Record<string, any> = {}, mats: Record<string, any> = {}, orig = R._renderObjectDirect; let on = false, frames = 0;
        const add = (m: Record<string, any>, k: string, t: number[], ro: any, full: boolean) => { const e = (m[k] ??= { n: 0, full: 0, nodes: 0, binds: 0, tris: 0, t: new Array(9).fill(0) }); e.n++; if (full) e.full++; const st = ro.getNodeBuilderState(); e.nodes += st.updateNodes.length; e.binds += ro.getBindings().length; const q = ro.object.geometry; e.tris += ((q.index ? q.index.count : q.attributes.position?.count ?? 0) / 3) * (q.isInstancedBufferGeometry && Number.isFinite(q.instanceCount) ? q.instanceCount : ro.object.count ?? 1); for (let i = 0; i < 9; i++) e.t[i] += t[i]; };
        // what goes up to the GPU while an object is drawn: KB a frame by object name
        const up: Record<string, any> = {}, BE = R.backend, ub = BE.updateBinding, ua = BE.updateAttribute; let cur: any = null;
        const name = (x: any) => `${g.__sys(x)} | ${(x.name || x.parent?.name || x.type).replace(/\d+/g, '#').slice(0, 40)} | ${(x.material?.name || x.material?.type || '').replace(/\d+/g, '#').slice(0, 30)}`;
        const note = (kind: string, bytes: number) => { if (!on || !cur) return; const e = (up[name(cur)] ??= { inst: !!cur.isInstancedMesh, live: 0, cap: 0, KB: 0, n: 0, kinds: {} }); e.KB += bytes / 1024; e.n++; e.live = Math.max(e.live, cur.count ?? 0); e.cap = Math.max(e.cap, cur.instanceMatrix?.count ?? 0); e.kinds[kind] = (e.kinds[kind] ?? 0) + bytes / 1024; };
        const part = (x: any, full: number, el: number) => { const q = x.updateRanges; return q?.length ? q.reduce((y: number, z: any) => y + z.count, 0) * el : full; };
        BE.updateBinding = function (b: any) { note(b.isNodeUniformBuffer ? (b.buffer === cur?.instanceMatrix?.array ? 'instance table' : 'other array') : 'uniforms', part(b, b.buffer?.byteLength ?? 0, 4)); return ub.call(this, b); };
        BE.updateAttribute = function (a: any) { { const d = a.data ?? a; note('attribute', part(d, d.array.byteLength, d.array.BYTES_PER_ELEMENT)); } return ua.call(this, a); };
        // the fix under test: an instance table goes up only when its version changed, and only its live part. Off unless __instfix; `stale` lists
        // tables whose contents changed without needsUpdate, which the fix would freeze
        const F = (g.__fix ??= { seen: new WeakSet(), tables: [] as any[], dyn: new Set<any>() }), sum = (a: any) => { let h = 0; for (let i = 0; i < a.length; i += 1) h = (h * 31 + a[i] * 1000) % 1e9; return h; };
        const find = (ro: any) => { if (F.seen.has(ro)) return; F.seen.add(ro); const o = ro.object; if (!o.isInstancedMesh) return; for (const bg of ro.getBindings()) for (const b of bg.bindings) if (b.isNodeUniformBuffer && (b.buffer === o.instanceMatrix.array || b.buffer === o.instanceColor?.array) && !b.__fixed) { const at = b.buffer === o.instanceMatrix.array ? o.instanceMatrix : o.instanceColor, u = b.update.bind(b); b.__fixed = true; let v = -1, sent = 0; const w = at.itemSize; b.update = () => { if (!g.__instfix) { v = -1; sent = 0; return u(); } if (v === at.version && o.count <= sent) return false; v = at.version; sent = o.count; b.clearUpdateRanges(); b.addUpdateRange(0, Math.max(1, o.count) * w); return true; }; F.tables.push({ o, at, v: at.version, h: sum(at.array) }); }
          for (const at of [o.instanceMatrix, o.instanceColor, ...Object.values(o.geometry.attributes)] as any[]) { const d = at?.data ?? at; if (d && d.usage === 35048) F.dyn.add(d); } };
        R._renderObjectDirect = function (object: any, material: any, scene: any, camera: any, lightsNode: any, group: any, clip: any, passId: any) {
          if (!on || this._currentRenderBundle !== null) return orig.call(this, object, material, scene, camera, lightsNode, group, clip, passId);
          const t = new Array(9).fill(0); let a = now(), b; const lap = (i: number) => { b = now(); t[i] += b - a; a = b; };
          const ro = this._objects.get(object, material, scene, camera, lightsNode, this._currentRenderContext, clip, passId); ro.drawRange = object.geometry.drawRange; ro.group = group; cur = object; find(ro); a = now(); t[0] = 0;
          const f = N.needsRefresh(ro); lap(1);
          if (f === 2) { N.updateBefore(ro); lap(2); this._geometries.updateForRender(ro); lap(3); N.updateForRender(ro); lap(4); this._bindings.updateForRender(ro); lap(5); }
          else if (f === 1) { N.updateBefore(ro); lap(2); N.updateForRender(ro); lap(4); this._bindings.updateSharedForRender(ro); lap(5); }
          this._pipelines.updateForRender(ro); lap(6);
          if (this._pipelines.isReady(ro)) { this.backend.draw(ro, this.info); lap(7); if (f !== 0) { N.updateAfter(ro); lap(8); } }
          const sh = material.isShadowPassMaterial ? ' [shadow]' : '', sys = g.__sys(object).replace(/^city: .*/, 'city'); add(by, sys + sh, t, ro, f === 2);
          if (sys === 'vehicles') { let top = object; while (top.parent && !top.parent.isScene) top = top.parent; let v = object; while (v.parent && !/^(vehicle|static-car):/.test(v.name)) v = v.parent; const nm = /^(vehicle|static-car):/.test(v.name) ? `${v.name}#${v.id}` : `${top.name}/${object.name || object.type}`; add(cars, nm + sh, t, ro, f === 2); add(mats, (material.name || material.type).replace(/\d+/g, '#') + sh, t, ro, f === 2); }
        };
        g.__instfix = fixed; for (const d of F.dyn) d.usage = fixed ? 35044 : 35048;
        g.__nogpu = true; for (let k = 0; k < 40; k++) await raf(); on = true; const f0 = T.drawnFrames ?? 0; for (let k = 0; k < n; k++) await raf(); on = false; frames = (T.drawnFrames ?? n) - f0; /* builds before 6037f1df don't count drawn frames */ if (!g.__keephooks) { R._renderObjectDirect = orig; BE.updateBinding = ub; BE.updateAttribute = ua; } g.__nogpu = false;
        const stale: Record<string, number> = {}; for (const x of F.tables) { const h = sum(x.at.array); if (h !== x.h && x.at.version === x.v) stale[name(x.o)] = (stale[name(x.o)] ?? 0) + 1; x.h = h; x.v = x.at.version; }
        const uploads = Object.entries(up).map(([k, e]) => ({ k, inst: e.inst, live: e.live, cap: e.cap, KBframe: +(e.KB / frames).toFixed(1), perFrame: +(e.n / frames).toFixed(1), kinds: Object.fromEntries(Object.entries(e.kinds).map(([a, b]) => [a, +((b as number) / frames).toFixed(1)])) })).sort((x, y) => y.KBframe - x.KBframe);
        const out = (m: Record<string, any>) => Object.entries(m).map(([k, e]) => ({ k, draws: +(e.n / frames).toFixed(2), full: +(e.full / e.n).toFixed(2), nodes: Math.round(e.nodes / e.n), binds: +(e.binds / e.n).toFixed(1), tris: Math.round(e.tris / frames), usDraw: +(1000 * e.t.reduce((x: number, y: number) => x + y, 0) / e.n).toFixed(1), msFrame: +(e.t.reduce((x: number, y: number) => x + y, 0) / frames).toFixed(3), us: Object.fromEntries(e.t.map((x: number, i: number) => [ST[i], +(1000 * x / e.n).toFixed(1)])) })).sort((x, y) => y.msFrame - x.msFrame);
        // every InstancedMesh: up to the uniform-buffer limit three sends its whole matrix table at every draw (Instance.js +
        // Buffer.update), and any DynamicDrawUsage attribute likewise (Attributes.js), changed or not
        const inst: Record<string, any> = {}, lim = R.backend.gl ? R.backend.gl.getParameter(R.backend.gl.MAX_UNIFORM_BLOCK_SIZE) : R.backend.device?.limits.maxUniformBufferBindingSize ?? 65536;
        T.scene.traverseVisible((x: any) => { if (!x.isInstancedMesh || !x.count) return; const cap = x.instanceMatrix.count, kb = cap * 64 / 1024, k = `${g.__sys(x)} ${(x.name || x.material?.name || '').replace(/\d+/g, '#').slice(0, 40)}`, e = (inst[k] ??= { meshes: 0, live: 0, cap: 0, uniformKB: 0, dynamicKB: 0 }); e.meshes++; e.live += x.count; e.cap += cap; if (kb * 1024 <= lim) e.uniformKB += kb; else if (x.instanceMatrix.usage === 35048) e.dynamicKB += kb; for (const a of Object.values(x.geometry.attributes) as any[]) if ((a.data ?? a).usage === 35048) e.dynamicKB += (a.data ?? a).array.byteLength / 1024; });
        const instances = Object.entries(inst).map(([k, e]) => ({ k, ...e, uniformKB: Math.round(e.uniformKB), dynamicKB: Math.round(e.dynamicKB) })).sort((x, y) => y.uniformKB + y.dynamicKB - x.uniformKB - x.dynamicKB);
        return { frames, limit: lim, instances, uploads, stale, tables: F.tables.length, dynamic: F.dyn.size, by: out(by), cars: out(cars), mats: out(mats) };
      }, { n: 240, fixed }) as any;
      views[view + ' draws' + (fixed ? ' fixed' : '')] = D; console.log(`\n## ${view}${fixed ? ' WITH THE FIX' : ''}: cost per draw over ${D.frames} frames`); for (const [t, L, m] of [['system', D.by, 30], ['car', D.cars, 30], ['car material', D.mats, 30]] as [string, any[], number][]) { console.log(`-- by ${t}`); for (const x of L.slice(0, m)) console.log(`  ${x.k.slice(0, 74).padEnd(76)} draws ${String(x.draws).padStart(6)}  ${String(x.usDraw).padStart(6)} us/draw  ${x.msFrame.toFixed(2).padStart(6)} ms/frame  nodes ${x.nodes} binds ${x.binds} full ${x.full} tris ${x.tris}  ${JSON.stringify(x.us)}`); }
      console.log(`-- instanced meshes in view or not, KB sent per draw of all of them (uniform limit ${D.limit})`); for (const x of D.instances.slice(0, 24)) console.log('  ' + JSON.stringify(x));
      console.log(`-- sent to the GPU per frame, by object: ${D.uploads.reduce((x: number, y: any) => x + y.KBframe, 0).toFixed(0)} KB (instance tables ${D.uploads.reduce((x: number, y: any) => x + (y.kinds['instance table'] ?? 0), 0).toFixed(0)}, attributes ${D.uploads.reduce((x: number, y: any) => x + (y.kinds.attribute ?? 0), 0).toFixed(0)}); tables ${D.tables}, dynamic ${D.dynamic}, changed without needsUpdate ${JSON.stringify(D.stale)}`); for (const x of D.uploads.slice(0, 30)) console.log('  ' + JSON.stringify(x));
      }
      if (process.argv.includes('--loop') && process.argv.includes('--keephooks')) await loop('with the hooks left on');
      if (process.argv.includes('--only-draws')) continue;
    }
    const groups = await ev(() => (window as any).__groups()) as Record<string, number>, minor = Object.entries(groups).sort((a, b) => b[1] - a[1]).filter((x) => x[1] >= 3 || !x[0].startsWith('other')).map((x) => x[0]).slice(0, 14);
    const list: (string | null)[] = process.argv.includes('--parts=fix') ? [null, 'fix'] : [null, 'city:', 'everything', ...minor.filter((x) => !x.startsWith('city:'))], res: Record<string, any[]> = {};
    for (let r = 0; r < ROUNDS; r++) { for (const s of r % 2 ? [...list].reverse() : list) (res[s ?? 'full scene'] ??= []).push(await measure(s)); prog(`${view} round ${r}`); }
    await ev(() => { const g = window as any; g.__instfix = false; for (const d of g.__fix?.dyn ?? []) d.usage = 35048; g.__nogpu = false; }); // on WebGPU here a drawn frame takes about 10 s, so draw only between views
    views[view] = { groups, res }; const med = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1], B = res['full scene'], m = (x: any[], f: (z: any) => number) => med(x.map(f)), rs = (z: any) => z.sec['render submit'] ?? 0;
    console.log(`\n## ${view}: loop ${m(B, (z) => z.cpu).toFixed(1)} ms (${B.map((z) => z.cpu.toFixed(1)).join(' ')}), p95 ${m(B, (z) => z.p95).toFixed(1)}, draws ${m(B, (z) => z.draws)}, triangles ${(m(B, (z) => z.tris) / 1e6).toFixed(2)} M`);
    console.log('sections ' + Object.entries(B[0].sec).filter((x) => !x[0].startsWith('(')).map(([k]) => [k, m(B, (z) => z.sec[k] ?? 0)] as [string, number]).sort((a, b) => b[1] - a[1]).map((x) => `${x[0]} ${x[1].toFixed(2)}`).join(' | '));
    for (const [s, x] of Object.entries(res)) if (s !== 'full scene') console.log(`  without ${s.padEnd(34)} render submit ${(m(x, rs) - m(B, rs)).toFixed(2).padStart(7)} ms (${x.map((z) => rs(z).toFixed(1)).join(' ')} vs ${B.map((z) => rs(z).toFixed(1)).join(' ')})  draws ${m(x, (z) => z.draws) - m(B, (z) => z.draws)}  tris ${((m(x, (z) => z.tris) - m(B, (z) => z.tris)) / 1e6).toFixed(2)} M  meshes ${groups[s] ?? ''}`);
  }
} catch (e) { meta.error = String(e); console.log('ERROR ' + String(e).slice(0, 500)); }
meta.glErrors = glErr; console.log('GL errors ' + JSON.stringify(glErr)); meta.errs = errs; console.log('console errors ' + errs.length + ' ' + JSON.stringify(errs.slice(0, 5)));
{ const lean = await ev(() => { const l = (window as any).__T74?.lean; return l ? { fault: l.fault ?? null, keys: Object.keys(l).slice(0, 20) } : null; }, undefined, 30).catch(() => 'no answer'); meta.lean = lean; if (lean) console.log('recorded draws (15X): ' + JSON.stringify(lean)); }
fs.writeFileSync(path.join(OUT, 'budget.json'), JSON.stringify(meta, null, 1));
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 15000))]); stop(); prog(`wrote ${OUT}`); process.exit(meta.error ? 1 : 0);
