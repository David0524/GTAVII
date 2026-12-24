/**
 * Do textures come back? A roam through several places and back to the first, with every live texture listed once a minute by
 * owner. Sizes are three's own (`renderer.info`: compressed textures at their packed size). Owner: the scene branch whose
 * material or object uses the texture now; one that nothing in the scene uses any more counts as held, under its last owner.
 *   npx tsx tools/perf/texroam.ts --quality=high --dist=<dist> --out=perf-out/<name> [--webgl] [--stay=210] [--back=300] [--places=x,z;x,z;...] [--fly] [--real]
 * --route=15x: 15X's roam instead (12-24): a free camera, seven places, 12 s at each and 12 s sliding on, turning 25 degrees a
 * second, the clock 190 minutes ahead every 90 s; --rounds=10 of 168 s, a sample every 56 s, so each third one is at the first place.
 * The player is moved to each place (--fly moves only the camera). GPU drawing is dropped unless --real; uploads still happen.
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
await page.addInitScript('globalThis.__perfGL = true;');
await page.addInitScript({ path: path.join(import.meta.dirname, 'probe.js') });
if (!WEBGL) { await page.addInitScript({ path: path.join(import.meta.dirname, 'wgpuProbe.js') });
  // the garment material needs the adapter's limit until a build asks for it
  await page.addInitScript({ content: `(() => { const r = GPUAdapter.prototype.requestDevice; GPUAdapter.prototype.requestDevice = function (d) { return r.call(this, { ...(d || {}), requiredLimits: { ...(d?.requiredLimits || {}), maxInterStageShaderVariables: this.limits.maxInterStageShaderVariables, maxVertexBuffers: this.limits.maxVertexBuffers } }); }; })()` }); }
await page.addInitScript(() => { // three files each texture's size in a WeakMap (Info.memoryMap): note it there, weakly
  const L = ((globalThis as any).__tex = { live: new Map<number, any>(), id: new WeakMap<object, number>(), n: 0, made: 0, gone: 0 });
  const set = WeakMap.prototype.set, del = WeakMap.prototype.delete;
  WeakMap.prototype.set = function (k: any, v: any) { if (typeof v === 'number' && k && k.isTexture && k !== L.id && this !== (L.id as any)) { let i = L.id.get(k); if (i === undefined) { i = ++L.n; set.call(L.id, k, i); } if (!L.live.has(i)) L.made++; L.live.set(i, { ref: new WeakRef(k), size: v, t: performance.now() }); } return set.call(this, k, v); };
  WeakMap.prototype.delete = function (k: any) { if (k && k.isTexture && typeof this.get(k) === 'number' && this !== (L.id as any)) { const i = L.id.get(k); if (i !== undefined && L.live.delete(i)) L.gone++; } return del.call(this, k); };
});
await page.addInitScript(() => { // __nogpu: drop GPU work
  const g = globalThis as any; g.__nogpu = false;
  if (g.GPUQueue) { const o = GPUQueue.prototype.submit; GPUQueue.prototype.submit = function (c: any) { return g.__nogpu ? undefined : o.call(this, c); }; }
  for (const m of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) { const o = (WebGL2RenderingContext.prototype as any)[m]; (WebGL2RenderingContext.prototype as any)[m] = function (...a: any[]) { return g.__nogpu ? undefined : o.apply(this, a); }; }
});
// page.evaluate has no timeout of its own: a promise that never settles in the page would hang the run
const ev = <T, A = unknown>(fn: (a: A) => T | Promise<T>, a?: A, sec = 420, what = '') => { let t: NodeJS.Timeout; return Promise.race([page.evaluate(fn as never, a as never) as Promise<T>, new Promise<T>((_, no) => { t = setTimeout(() => no(new Error(`no answer in ${sec} s: ${what || String(fn).slice(0, 80)}`)), sec * 1000); })]).finally(() => clearTimeout(t)); };
const REAL = process.argv.includes('--real'), FLY = process.argv.includes('--fly'), STAY = +arg('stay', '210'), BACK = +arg('back', '300');
const PLACES = arg('places', '-1.7,-16.5;-430,-930;-420,-1600;-1200,-1600;-1200,-16.5;-600,600;0,700').split(';').map((p) => p.split(',').map(Number));
const meta: Record<string, unknown> = { build: buildInfo, quality: QUALITY, qs: QS, webgl: WEBGL, size: [W, H], places: PLACES, stay: STAY, back: BACK, fly: FLY, real: REAL, when: new Date().toISOString() };
const glErr: Record<string, number> = {}, errs: string[] = []; page.on('console', (m) => { const t = m.text(); if (/INVALID_|too many errors|GL_OUT_OF_MEMORY/.test(t)) glErr[t.slice(0, 120)] = (glErr[t.slice(0, 120)] ?? 0) + 1; if (m.type() === 'error' && errs.length < 40) errs.push(t.slice(0, 300)); }); page.on('pageerror', (e) => errs.push('PAGEERROR ' + String(e).slice(0, 300))); page.on('crash', () => { console.log('PAGE CRASHED'); });
const cdp = await page.context().newCDPSession(page);
// resident memory of one Chromium process, split: private (heaps, array buffers) and shared (command and transfer buffers)
const maps = (type: string) => { const pid = execSync('ps -eo pid,args', { encoding: 'utf8' }).split('\n').find((l) => l.includes(`--type=${type}`) && l.includes('chrome-headless-shell'))?.trim().split(' ')[0]; if (!pid) return null; const r = fs.readFileSync(`/proc/${pid}/status`, 'utf8'), g = (k: string) => Math.round(+(r.match(new RegExp(`${k}:\\s+(\\d+)`))?.[1] ?? 0) / 1024); return { rss: g('VmRSS'), priv: g('RssAnon'), shared: g('RssShmem'), peak: g('VmHWM') }; };
const rows: any[] = []; meta.rows = rows;
const look = async (tag: string) => {
  const r = await ev(() => {
    const g = window as any, T = g.__T74, L = g.__tex, seen = new Map<any, string>(), mats = new Map<any, any[]>(), MB = 1048576;
    const texOf = (m: any) => { let l = mats.get(m); if (l) return l; l = []; mats.set(m, l); const nodes = new Set<any>();
      const node = (n: any) => { if (!n || nodes.has(n)) return; nodes.add(n); if (n.value?.isTexture) l!.push(n.value); if (n.getChildren) for (const c of n.getChildren()) node(c); };
      for (const v of Object.values(m) as any[]) { if (!v || typeof v !== 'object') continue; if (v.isTexture) l.push(v); else if (v.isNode) { try { node(v); } catch { /* */ } } } return l; };
    const owner = (o: any) => { const n: string[] = []; for (let p = o; p && p !== T.scene; p = p.parent) n.push(p.name || p.type); return n.reverse().slice(0, 2).join('/').replace(/-?\d+(\.\d+)?/g, '#'); };
    const put = (t: any, who: string) => { if (t?.isTexture && !seen.has(t)) seen.set(t, who); };
    put(T.scene.background, 'sky'); put(T.scene.environment, 'sky');
    T.scene.traverse((o: any) => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; if (!ms.length && !o.shadow) return; const who = owner(o);
      for (const m of ms) for (const t of texOf(m)) put(t, who); if (o.customDepthMaterial) for (const t of texOf(o.customDepthMaterial)) put(t, who);
      put(o.skeleton?.boneTexture, who); put(o.morphTexture, who); put(o.shadow?.map?.texture, 'shadow maps'); put(o.shadow?.map?.depthTexture, 'shadow maps'); });
    g.__texLast = g.__texLast || new Map(); let used = 0, held = 0, rt = 0, lost = 0; const by: Record<string, number[]> = {}, list: any[] = [];
    for (const [i, x] of L.live) { const t = x.ref.deref(); let mb = x.size / MB;
      // three counts a compressed texture as 0 bytes: size it from its format (bytes a pixel: 1/2 for BC1, BC4, ETC1/ETC2 RGB, EAC R11; else 1), mips x1.33
      if (t?.isCompressedTexture && !x.size) { const half = [33776, 33777, 36196, 37492, 36283, 36284, 37488, 37489].includes(t.format); mb = (t.image?.width ?? 0) * (t.image?.height ?? 0) * (t.image?.depth || 1) * (half ? 0.5 : 1) * (t.mipmaps?.length > 1 ? 1.33 : 1) / MB; } if (!t) { lost += mb; continue; }
      const target = t.isRenderTargetTexture || t.isDepthTexture || t.isFramebufferTexture, own = g.__own?.get(t) ?? [], inScene = (o: any) => { for (; o; o = o.parent) if (o === T.scene) return true; return false; }, liveOwn = own.find((w: any) => inScene(w.ref.deref())), now = seen.get(t) ?? liveOwn?.who; if (now ?? own[0]) g.__texLast.set(i, now ?? own[0].who);
      const src = t.name || (t.image?.src || t.source?.data?.src || '').split('/').pop() || t.userData?.url || '', who = target ? 'render targets' : now || `held: ${g.__texLast.get(i) ?? 'never in the scene'}`;
      if (target) rt += mb; else if (now) used += mb; else held += mb; const e = (by[who] = by[who] || [0, 0]); e[0]++; e[1] += mb;
      list.push([i, +mb.toFixed(2), who, String(src).slice(0, 80), `${t.image?.width ?? '?'}x${t.image?.height ?? '?'}${t.image?.depth > 1 ? 'x' + t.image.depth : ''}`, t.format, Math.round(x.t / 1000)]); }
    const m = T.renderer.info.memory, P = g.__perf; if (P) for (const k of Object.keys(P)) if (Array.isArray(P[k]) && !['phases', 'phaseAt'].includes(k)) P[k].length = 0;
    return { totalMB: +(used + held + rt).toFixed(1), threeMB: +(m.texturesSize / MB).toFixed(1), roomsMB: +list.filter((x) => (/^1024x1024x\d\d/.test(x[4]) || /^interiors:(albedo|relief|wear)/.test(x[3]))).reduce((q, x) => q + x[1], 0).toFixed(1), wgpuMB: g.__wgpu?.totalsNow ? Math.round(g.__wgpu.totalsNow().texMB) : null, textures: m.textures, used: +used.toFixed(1), held: +held.toFixed(1), targets: +rt.toFixed(1), lost: +lost.toFixed(1), made: L.made, gone: L.gone, by: Object.fromEntries(Object.entries(by).sort((a, b) => b[1][1] - a[1][1]).map(([k, v]) => [k, [v[0], +v[1].toFixed(1)]])), list };
  }, undefined, 240, 'look') as any;
  const { list, ...o } = r, row = { tag, t: Math.round((Date.now() - t00) / 1000), page: maps('renderer')?.rss, gpu: maps('gpu-process')?.rss, ...o }; rows.push(row); meta.last = list; if (!meta.first) meta.first = list; (meta.lists = (meta.lists as any) ?? {} as any)[tag] = list;
  console.log(JSON.stringify({ ...row, by: Object.fromEntries(Object.entries(o.by).slice(0, 14)) })); return row; };
const go = ([x, z]: number[]) => ev(([x, z, fly]: number[]) => { const T = (window as any).__T74; if (fly) { T.setCamera(x, 1.75, z, 0, -2); return 'camera'; }
  const R = T.RAPIER, hit = T.physics.world.castRay(new R.Ray({ x, y: 60, z }, { x: 0, y: -1, z: 0 }), 80, true), y = 60 - (hit?.timeOfImpact ?? 60) + 0.1; T.player.teleport(x, y, z, 0); T.orbit?.snap?.({ x, y, z }, 0); return `player at y ${y.toFixed(1)}`; }, [x, z, FLY ? 1 : 0]);
try {
  await page.goto(`http://localhost:${PORT}/?${WEBGL ? 'webgl=1&' : ''}quality=${QUALITY}&seed=1974&time=13:58&title=0&autoq=0&adaptive=0&hud=0${QS ? '&' + QS.replace(/^&/, '') : ''}`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => (window as any).__T74?.interiors, undefined, { timeout: 300_000 });
  await ev(() => Promise.race([(window as any).__T74.whenIdle(), new Promise((r) => setTimeout(r, 180_000))]), undefined, 200);
  await page.waitForTimeout(45_000); if (!REAL) await ev(() => { (window as any).__nogpu = true; });
  const stay = async (name: string, sec: number) => { const end = Date.now() + sec * 1000; let k = 0; while (Date.now() < end) { await page.waitForTimeout(Math.min(60_000, Math.max(1000, end - Date.now()))); await look(`${name} +${++k}`); } };
  // owners as three draws them: the textures bound to each render object, noted once per object
  await ev(() => { const g = window as any, T = g.__T74, B = T.renderer._bindings, up = B.updateForRender, seen = new WeakSet(); const own = (g.__own = new WeakMap<object, any[]>());
    const name = (o: any) => { const n: string[] = []; for (let p = o; p && p !== T.scene; p = p.parent) n.push(p.name || p.type); return n.reverse().slice(0, 3).join('/').replace(/-?\d+(\.\d+)?/g, '#'); };
    B.updateForRender = function (ro: any) { if (!seen.has(ro)) { seen.add(ro); try { for (const bg of ro.getBindings()) for (const b of bg.bindings) { const t = b.texture; if (!t?.isTexture) continue; let l = own.get(t); if (!l) own.set(t, (l = [])); if (l.length < 12) l.push({ ref: new WeakRef(ro.object), who: `${name(ro.object)} [${(ro.material?.name || ro.material?.type || '?').replace(/\d+/g, '#')}]` }); } } catch { /* a render object still being built */ } } return up.call(this, ro); }; });
  if (arg('route', '') === '15x') {
    const P = [[-1.7, 1.75, -16.5], [-22, 1.7, -33], [-150, 1.7, -300], [-430, 1.75, -930], [-300, 25, -600], [120, 1.7, -500], [30, 60, 40]];
    await ev((P: number[][]) => (window as any).__T74.setCamera(P[0][0], P[0][1], P[0][2], 0, -2), P); await page.waitForTimeout(15_000);
    // the loading patch brings full textures after the menu: the first visit counts once they have all arrived
    { let w = 0; for (; w < 60; w++) { const f = await ev(() => { const f = (window as any).__T74.fineTextures; return f ? [f.done, f.queued] : null; }) as number[] | null; if (!f || f[0] >= f[1]) { console.log(`fine textures ${f ? f.join(' of ') : 'not in this build'}, waited ${w * 5} s`); break; } await page.waitForTimeout(5000); } if (w === 60) console.log('fine textures still arriving after 300 s'); }
    await look('p1 start');
    await ev((P: number[][]) => { const g = window as any, T = g.__T74, t0 = performance.now(); let clock = 0; g.__roam = setInterval(() => {
      const t = (performance.now() - t0) / 1000, leg = Math.floor(t / 24) % P.length, a = P[leg], b = P[(leg + 1) % P.length], k = Math.max(0, (t % 24 - 12) / 12);
      T.setCamera(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, (t * 25) % 360, -2);
      if (Math.floor(t / 90) > clock) { clock++; T.worldClock.minutes += 190; } }, 16); }, P);
    const t0 = Date.now(), N = +arg('rounds', '10') * 3;
    for (let n = 1; n <= N; n++) { await page.waitForTimeout(Math.max(0, t0 + n * 56_000 - Date.now())); await look(n % 3 ? `round ${Math.ceil(n / 3)} way` : `round ${n / 3} back at 1`); }
    await ev((P: number[][]) => { clearInterval((window as any).__roam); (window as any).__T74.setCamera(P[0][0], P[0][1], P[0][2], 0, -2); }, P); await page.waitForTimeout(60_000); await look('back, after 60 s');
  } else {
  for (let i = 0; i < PLACES.length; i++) { prog(`place ${i + 1} ${PLACES[i]}: ${await go(PLACES[i])}`); await stay(`p${i + 1}`, STAY); }
  prog(`back at 1: ${await go(PLACES[0])}`); await stay('back', BACK);
  }
  { const key = (x: any[]) => `${x[4]} | ${x[2]}`, tot = (l: any[]) => { const o: Record<string, number[]> = {}; for (const x of l) { const e = (o[key(x)] ??= [0, 0]); e[0]++; e[1] += x[1]; } return o; };
    const lists = meta.lists as Record<string, any[]>, names = Object.keys(lists), A = tot(lists[names.find((n) => n === 'round 1 back at 1') ?? names[0]]), Z = tot(lists[names[names.length - 1]]);
    console.log('GROWTH by size and owner, from the first return (count, MB)'); for (const k of [...new Set([...Object.keys(A), ...Object.keys(Z)])].sort((a, b) => ((Z[b]?.[1] ?? 0) - (A[b]?.[1] ?? 0)) - ((Z[a]?.[1] ?? 0) - (A[a]?.[1] ?? 0))).slice(0, 40)) console.log(`  ${(A[k]?.[0] ?? 0)} -> ${(Z[k]?.[0] ?? 0)}   ${(A[k]?.[1] ?? 0).toFixed(1)} -> ${(Z[k]?.[1] ?? 0).toFixed(1)} MB   ${k}`); }
  const first = rows.filter((r) => r.tag.startsWith('p1 ')).pop(), last = rows[rows.length - 1], pct = (last.totalMB / first.totalMB - 1) * 100;
  const one = rows.find((r) => r.tag === 'round 1 back at 1'); if (one) console.log(`FROM THE FIRST RETURN: ${one.totalMB} -> ${last.totalMB} MB (${((last.totalMB / one.totalMB - 1) * 100).toFixed(1)}%), without the rooms' two arrays ${(one.totalMB - one.roomsMB).toFixed(0)} -> ${(last.totalMB - last.roomsMB).toFixed(0)} MB; graphics API ${one.wgpuMB} -> ${last.wgpuMB} MB`);
  console.log(`RETURN: ${first.totalMB} MB on the first visit, ${last.totalMB} MB after coming back (${pct >= 0 ? '+' : ''}${pct.toFixed(1)}%, limit +10%); highest ${Math.max(...rows.map((r) => r.totalMB))} MB (High limit 700); held ${first.held} -> ${last.held} MB`);
} catch (e) { meta.error = String(e); console.log('ERROR ' + String(e).slice(0, 500)); }
meta.glErrors = glErr; meta.errs = errs; console.log('GL errors ' + JSON.stringify(glErr) + ' console errors ' + errs.length + ' ' + JSON.stringify(errs.slice(0, 4)));
fs.writeFileSync(path.join(OUT, 'texroam.json'), JSON.stringify(meta));
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 15000))]); stop(); prog(`wrote ${OUT}`); process.exit(0);
