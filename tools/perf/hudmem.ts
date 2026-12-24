/**
 * Does the HUD's 2D canvas and DOM work pile up in the page process? (mission play, 12-24: page memory rises by 2 GB and
 * falls again while the JS heap, buffers, geometries and textures stay flat; only the browser's own objects follow it.)
 * One page, on foot, walking; timed segments, memory every 3 s, 2D canvas calls counted per canvas:
 *   draw      the game as it is
 *   skip      postfx.render skipped, as the bot does: the loop runs at full rate and no frame is drawn
 *   skip+nocanvas   the same, with every 2D canvas call dropped
 *   skip+hidden     the same, with the page's HUD hidden (display: none)
 *   +mouse          the mouse put on the page by one click first, as the bot does (the click locks the pointer)
 *   +unlock         the pointer lock given back
 *   npx tsx tools/perf/hudmem.ts --quality=low --dist=<dist> --out=perf-out/<name> [--webgl] [--sec=120] [--segs=...]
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
const browser = await chromium.launch({ headless: !process.argv.includes('--headed'), ...(process.argv.includes('--headed') ? { env: { ...process.env, DISPLAY: process.env.DISPLAY || ':97' } as any } : {}), args: [...(WEBGL ? [] : ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader', '--use-vulkan=swiftshader']), '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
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
const SEC = +arg('sec', '120'), SEGS = arg('segs', 'draw,skip,skip+nocanvas,skip,skip+hidden,draw').split(',');
const meta: Record<string, unknown> = { build: buildInfo, quality: QUALITY, qs: QS, webgl: WEBGL, size: [W, H], when: new Date().toISOString() };
page.on('crash', () => console.log('PAGE CRASHED'));
await page.addInitScript(() => {
  const g = window as any, C = (g.__c2d = { off: false, n: {} as Record<string, number>, dom: 0 }), P = CanvasRenderingContext2D.prototype as any, id = new WeakMap<object, string>(); let k = 0;
  for (const m of ['drawImage', 'fill', 'stroke', 'fillRect', 'strokeRect', 'clearRect', 'fillText', 'strokeText', 'putImageData', 'beginPath', 'lineTo', 'arc', 'save', 'restore', 'clip']) { const o = P[m]; P[m] = function (...a: any[]) { const c = this.canvas; let n = id.get(c); if (!n) { const e = c instanceof HTMLCanvasElement ? c : null; n = `${e?.isConnected ? 'on page' : 'off page'} ${(e?.className || e?.parentElement?.className || e?.id || '')}`.slice(0, 50) + ` ${c.width}x${c.height} #${k++}`; id.set(c, n); } C.n[n] = (C.n[n] ?? 0) + 1; return C.off ? undefined : o.apply(this, a); }; }
  // (how many it carries is asked only for every 20th: asking may itself make the objects)
  // pointer events that reach the page, and how many earlier ones each carries with it (mission play's dump, 12-24: 704,000 of them)
  const pt = (g.__ptr = {} as Record<string, number>); for (const n of ['pointermove', 'pointerrawupdate', 'mousemove', 'pointerdown']) addEventListener(n, (e: any) => { pt[n] = (pt[n] ?? 0) + 1; if (e.getCoalescedEvents && pt[n] % 20 === 0) { const k = e.getCoalescedEvents().length; pt[n + ' carried (every 20th)'] = (pt[n + ' carried (every 20th)'] ?? 0) + k; pt[n + ' most'] = Math.max(pt[n + ' most'] ?? 0, k); } if (!e.isTrusted) pt[n + ' made by script'] = (pt[n + ' made by script'] ?? 0) + 1; if (n === 'pointermove' && !e.movementX && !e.movementY) pt['pointermove without movement'] = (pt['pointermove without movement'] ?? 0) + 1; }, { capture: true, passive: true });
  // other browser objects that could hold memory outside the JS heap: made per second, by kind
  const mk = (g.__made = {} as Record<string, number>), inc = (n: string) => { mk[n] = (mk[n] ?? 0) + 1; };
  for (const m of Object.getOwnPropertyNames(BaseAudioContext.prototype)) if (/^create/.test(m)) { const o = (BaseAudioContext.prototype as any)[m]; if (typeof o === 'function') (BaseAudioContext.prototype as any)[m] = function (...a: any[]) { inc('audio ' + m.slice(6)); return o.apply(this, a); }; }
  { const o = AudioNode.prototype.connect as any; (AudioNode.prototype as any).connect = function (...a: any[]) { inc('audio connect'); return o.apply(this, a); }; const W0 = g.AudioWorkletNode; if (W0) g.AudioWorkletNode = class extends W0 { constructor(c: any, n: string, x: any) { super(c, n, x); inc('worklet ' + n); } }; }
  { const o = document.createElement; document.createElement = function (this: Document, n: string, ...a: any[]) { if (/canvas|img|video|audio/i.test(n)) inc('element ' + n); return (o as any).call(this, n, ...a); } as any; const c = g.createImageBitmap; g.createImageBitmap = (...a: any[]) => { inc('ImageBitmap'); return c(...a); }; const f = g.fetch; g.fetch = (...a: any[]) => { inc('fetch'); return f(...a); }; const q = MessagePort.prototype.postMessage as any; (MessagePort.prototype as any).postMessage = function (...a: any[]) { inc('port message'); return q.apply(this, a); }; const w = Worker.prototype.postMessage as any; (Worker.prototype as any).postMessage = function (...a: any[]) { inc('worker message'); return w.apply(this, a); }; }
  document.addEventListener('DOMContentLoaded', () => new MutationObserver((l) => { C.dom += l.length; }).observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true }));
});
const cdp = await page.context().newCDPSession(page);
const proc = () => { const o: Record<string, number> = {}; for (const l of execSync('ps -eo rss=,args=', { encoding: 'utf8' }).split('\n')) { const m = l.trim().match(/^(\d+)\s+(.*)$/); if (!m || !/pw-browsers\/.*(chrome|chromium)/.test(m[2])) continue; const t = m[2].match(/--type=([\w-]+)/)?.[1] ?? 'browser'; o[t] = (o[t] ?? 0) + Math.round(+m[1] / 1024); } return o; };
const rows: any[] = (meta.rows = []) as any[];
try {
  await page.goto(`http://localhost:${PORT}/?${WEBGL ? 'webgl=1&' : ''}quality=${QUALITY}&seed=1974&time=13:58&title=0&autoq=0&adaptive=0${QS ? '&' + QS.replace(/^&/, '') : ''}`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => (window as any).__T74?.interiors, undefined, { timeout: 300_000 });
  await ev(() => Promise.race([(window as any).__T74.whenIdle(), new Promise((r) => setTimeout(r, 180_000))]), undefined, 200); await page.waitForTimeout(30_000);
  console.log('screen ' + JSON.stringify(await ev(() => { const T = (window as any).__T74; return { screen: T.screen, mode: T.mode, postfx: !!T.postfx, canvases: [...document.querySelectorAll('canvas')].map((c) => `${c.className || c.id || c.parentElement?.className} ${c.width}x${c.height}`) }; })));
  await page.keyboard.down('KeyW');
  // walk to and fro on the avenue, turning every 12 s, so he never stands against a wall for long
  await ev(() => { const g = window as any, T = g.__T74; let h = 0; g.__walked = 0; let l: any = null; setInterval(() => { h = h ? 0 : Math.PI; const p = T.player.pos; T.orbit?.snap?.({ x: p.x, y: p.y, z: p.z }, h); }, 12000); setInterval(() => { const p = T.player.pos; if (l) g.__walked += Math.hypot(p.x - l[0], p.z - l[1]); l = [p.x, p.z]; }, 500); });
  for (const [i, seg] of SEGS.entries()) {
    await ev((seg: string) => { const g = window as any, T = g.__T74; T.postfx && (g.__pf ??= T.postfx.render.bind(T.postfx)); if (T.postfx) T.postfx.render = seg.includes('skip') ? () => {} : g.__pf; g.__c2d.off = seg.includes('nocanvas'); let st = document.getElementById('__nohud'); if (seg.includes('hidden') && !st) { st = document.createElement('style'); st.id = '__nohud'; st.textContent = 'body > *:not(#app) { display: none !important }'; document.head.appendChild(st); } else if (!seg.includes('hidden')) st?.remove(); }, seg);
    if (seg.includes('mouse')) { await page.mouse.click(W / 2, H / 2); await page.waitForTimeout(1500); } if (seg.includes('unlock')) await ev(() => document.exitPointerLock());
    const p0 = await ev(() => ({ ...(window as any).__ptr, locked: !!document.pointerLockElement })) as any;
    const c0 = await ev(() => ({ n: { ...(window as any).__c2d.n }, dom: (window as any).__c2d.dom, f: (window as any).__perf.frames.length, made: { ...(window as any).__made }, walked: (window as any).__walked })) as any, t0 = Date.now(), S: any[] = [];
    while (Date.now() - t0 < SEC * 1000) { await page.waitForTimeout(3000); const h = await Promise.race([cdp.send('Runtime.getHeapUsage') as Promise<any>, new Promise<null>((r) => setTimeout(() => r(null), 2500))]), p = proc(); S.push({ t: Math.round((Date.now() - t00) / 1000), page: p.renderer, browser: p.browser, gpu: p['gpu-process'], heap: h && Math.round(h.usedSize / 1048576), embedder: h && Math.round((h.embedderHeapUsedSize ?? 0) / 1048576), buffers: h && Math.round((h.backingStorageSize ?? 0) / 1048576) }); if (p.renderer > 7000) { console.log('page over 7 GB: segment cut short'); break; } }
    { const dead = S.slice(-5).every((x) => x.heap === null); if (dead) { console.log(`\n## ${i} ${seg}: THE PAGE STOPPED ANSWERING, page MB ${S[0].page} -> ${S[S.length - 1].page}, browser ${S[0].browser} -> ${S[S.length - 1].browser}; last answer at ${S.filter((x) => x.heap !== null).pop()?.t ?? 'never'} s, segment began at ${S[0].t} s`); break; } }
    const c1 = await ev(() => ({ n: { ...(window as any).__c2d.n }, dom: (window as any).__c2d.dom, f: (window as any).__perf.frames.length, made: { ...(window as any).__made }, walked: (window as any).__walked })) as any, sec = (Date.now() - t0) / 1000, r = { seg, S }; rows.push(r);
    const v = (k: string) => S.map((x) => x[k]).filter((x) => x !== null && x !== undefined) as number[], mm = (k: string) => `${v(k)[0]} -> ${v(k)[v(k).length - 1]} (max ${Math.max(...v(k))})`;
    console.log(`\n## ${i} ${seg}: page MB ${mm('page')} | browser ${mm('browser')} | gpu ${mm('gpu')} | embedder ${mm('embedder')} | JS heap ${mm('heap')} | buffers ${mm('buffers')} | frames/s ${((c1.f - c0.f) / sec).toFixed(1)} | DOM changes/s ${((c1.dom - c0.dom) / sec).toFixed(0)} | no answer ${S.filter((x) => x.heap === null).length} of ${S.length}`);
    { const p1 = await ev(() => ({ ...(window as any).__ptr })) as any; console.log(`   pointer locked ${p0.locked}; events in this segment ` + JSON.stringify(Object.fromEntries(Object.entries(p1).map(([k, n]) => [k, k.endsWith('most') ? n : (n as number) - (p0[k] ?? 0)])))); }
    console.log(`   walked ${(c1.walked - c0.walked).toFixed(0)} m; made per second: ` + Object.entries(c1.made as Record<string, number>).map(([k, n]) => [k, (n - (c0.made[k] ?? 0)) / sec] as [string, number]).filter((x) => x[1] > 0.2).sort((a, b) => b[1] - a[1]).slice(0, 14).map((x) => `${x[0]} ${x[1].toFixed(1)}`).join(' | '));
    for (const [k, n] of Object.entries(c1.n as Record<string, number>).map(([k, n]) => [k, (n - (c0.n[k] ?? 0)) / sec] as [string, number]).filter((x) => x[1] >= 1).sort((a, b) => b[1] - a[1]).slice(0, 8)) console.log(`   ${n.toFixed(0).padStart(7)} canvas calls/s  ${k}`);
  }
} catch (e) { meta.error = String(e); console.log('ERROR ' + String(e).slice(0, 500)); }
fs.writeFileSync(path.join(OUT, 'hudmem.json'), JSON.stringify(meta));
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 15000))]); stop(); prog(`wrote ${OUT}`); process.exit(0);
