/**
 * Does New Game's card ever look frozen? Records what reaches the screen (screencast, not the page's own clock, which stands still while the
 * page is busy) from the click on New game until the opening shows, and finds the longest time without a visible change.
 *   npx tsx tools/load/card.ts --dist=dist [--quality=high] [--backend=webgl|webgpu] [--still=3] [--trace: name what the browser did during the longest stand] [--qs=] [--out=folder for the pictures]
 * exit 1: a picture stood longer than --still seconds.
 */
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import ffmpegPath from 'ffmpeg-static';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { startServer } from './server';

const arg = (k: string, d: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const GPU = arg('backend', 'webgl') === 'webgpu', STILL = +arg('still', '3'), out = arg('out', fs.mkdtempSync(path.join(os.tmpdir(), 'card-'))); fs.mkdirSync(out, { recursive: true });
/** a changed picture: this many of the 256 x 144 grey values differ by more than 3 */
const PIXELS = 6;
const grey = (jpg: Buffer) => execFileSync(ffmpegPath as unknown as string, ['-v', 'error', '-f', 'image2pipe', '-i', '-', '-vf', 'scale=256:144', '-pix_fmt', 'gray', '-f', 'rawvideo', '-'], { input: jpg, maxBuffer: 1e7 });
/** the longest pieces of work in the 15 s after the click, by process and thread, and what they were made of */
function longTasks(file: string) {
  type Ev = { ph: string; name: string; ts: number; dur?: number; pid: number; tid: number; args?: { name?: string } }; const ev = (JSON.parse(fs.readFileSync(file, 'utf8')) as { traceEvents: Ev[] }).traceEvents, names = new Map<string, string>(), pn = new Map<number, string>();
  for (const e of ev) if (e.ph === 'M' && e.name === 'thread_name') names.set(`${e.pid}/${e.tid}`, e.args!.name!); else if (e.ph === 'M' && e.name === 'process_name') pn.set(e.pid, e.args!.name!);
  const t0 = ev.find((e) => e.name === 'card-click')!.ts, X = ev.filter((e) => e.ph === 'X' && e.dur! > 1000 && e.ts >= t0 - 3e6).sort((a, c) => a.ts - c.ts || c.dur! - a.dur!), by = new Map<string, Ev[]>(); for (const e of X) { const k = `${e.pid}/${e.tid}`; if (!by.has(k)) by.set(k, []); by.get(k)!.push(e); }
  for (const [k, l] of by) { const top: Ev[] = []; let end = 0; for (const e of l) if (e.ts >= end) { top.push(e); end = e.ts + e.dur!; }
    for (const e of top.filter((x) => x.dur! > 700_000)) { const in_ = new Map<string, number>(); for (const c of l) if (c !== e && c.ts >= e.ts && c.ts + c.dur! <= e.ts + e.dur!) in_.set(c.name, (in_.get(c.name) ?? 0) + c.dur!); console.log(`${pn.get(+k.split('/')[0])} ${names.get(k)}: ${(e.dur! / 1e6).toFixed(1)} s from ${((e.ts - t0) / 1e6).toFixed(1)}, ${[...in_].sort((a, c) => c[1] - a[1]).slice(0, 8).map(([n, d]) => `${n} ${(d / 1e6).toFixed(1)}`).join(', ')}`); } }
}
async function main() {
  const srv = await startServer(path.resolve(arg('dist', 'dist')), { mbit: 100, rttMs: 20 });
  const b = await chromium.launch({ args: [`--ignore-certificate-errors-spki-list=${srv.spki}`, '--autoplay-policy=no-user-gesture-required', ...(GPU ? ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader', '--use-vulkan=swiftshader'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']), '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 640, height: 360 } }); p.setDefaultTimeout(600_000); await p.addInitScript('globalThis.__name = (f) => f;');
  if (GPU) await p.addInitScript({ path: path.join(import.meta.dirname, 'wgpuProbe.js') }); // (no WebGPU canvas in a container: without its stand-in the game falls back to WebGL2)
  await p.goto(`${srv.url}?quality=${arg('quality', 'high')}&seed=1974&autoq=0&adaptive=0${GPU ? '' : '&webgl=1'}${arg('qs', '')}`, { waitUntil: 'commit' });
  await p.waitForFunction(() => (window as any).__T74?.load?.marks?.some(([k]: [string]) => k === 'title-ready'), null, { polling: 250 });
  const cdp = await p.context().newCDPSession(p), shots: { t: number; data: Buffer }[] = [];
  cdp.on('Page.screencastFrame', (e) => { shots.push({ t: e.metadata.timestamp ?? Date.now() / 1000, data: Buffer.from(e.data, 'base64') }); void cdp.send('Page.screencastFrameAck', { sessionId: e.sessionId }).catch(() => undefined); });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 80, everyNthFrame: 1 });
  const TRACE = process.argv.includes('--trace'); if (TRACE) await b.startTracing(p, { path: path.join(out, 'trace.json'), categories: ['toplevel', 'gpu', 'viz', 'blink.user_timing', 'devtools.timeline', 'v8.execute', 'disabled-by-default-gpu.service', 'disabled-by-default-gpu.decoder'] });
  if (TRACE) await p.evaluate(() => performance.mark('card-click'));
  await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.textContent?.trim().startsWith('New game'))!.click()); const t0 = Date.now() / 1000;
  // what is up, whenever it changes: a still picture under the card is the card's; without it, the game's (and on WebGPU in a container the game never shows: stand-in canvas)
  await p.evaluate(() => { const W = window as any; W.__up = []; let was = ''; const look = () => { const v = document.querySelector('.t74-veil'), T = W.__T74, now = `${v?.classList.contains('on') ? (v.classList.contains('card') ? 'card' : 'black') : 'no veil'}${T.ui?.cinema?.warming ? ', film warming up' : ''}, screen ${T.screen}, pictures drawn ${T.drawnFrames > (W.__n ?? -1) ? 'on' : 'none'}`; W.__n = T.drawnFrames; if (now !== was) { was = now; W.__up.push([Date.now() / 1000, now]); } }; look(); setInterval(look, 500); });
  if (TRACE) { await p.waitForTimeout(15_000); await b.stopTracing(); longTasks(path.join(out, 'trace.json')); await b.close(); srv.stop(); process.exit(0); }
  await p.waitForFunction(() => { const v = document.querySelector('.t74-veil')!; const T = (window as any).__T74; return !v.classList.contains('on') && !T.ui?.cinema?.warming && T.screen !== 'title'; }, null, { polling: 100 });
  const end = Date.now() / 1000, up = await p.evaluate(() => (window as any).__up as [number, string][]); await cdp.send('Page.stopScreencast').catch(() => undefined); await b.close(); srv.stop();
  let last: Buffer | null = null, since = t0; const gaps: { from: number; s: number }[] = []; let k = 0;
  for (const s of shots) { if (s.t < t0) { last = grey(s.data); continue; } if (s.t > end) break; const g = grey(s.data); let n = 0; if (last) for (let i = 0; i < g.length; i++) if (Math.abs(g[i] - last[i]) > 3) n++; if (last && n < PIXELS) continue; gaps.push({ from: since - t0, s: s.t - since }); since = s.t; last = g; if (k < 400) fs.writeFileSync(path.join(out, `${String(k++).padStart(3, '0')}-${(s.t - t0).toFixed(1)}.jpg`), s.data); }
  gaps.push({ from: since - t0, s: end - since }); const worst = [...gaps].sort((a, c) => c.s - a.s).slice(0, 5);
  console.log(`card: ${(end - t0).toFixed(1)} s, ${shots.length} pictures reached the screen, ${gaps.length - 1} with a visible change; longest without one: ${worst.map((g) => `${g.s.toFixed(1)} s from ${g.from.toFixed(1)}`).join(', ')}`); console.log(`pictures in ${out}`);
  if (worst[0].s > STILL) { const a = t0 + worst[0].from, z = a + worst[0].s, L = up.filter(([t], i) => t < z && (up[i + 1]?.[0] ?? end) > a); console.log(`during the longest: ${L.slice(0, 12).map(([t, w]) => `${(t - t0).toFixed(1)} s ${w}`).join(' | ')}`); const pic = shots.filter((x) => x.t <= a + 0.1).at(-1); if (pic) fs.writeFileSync(path.join(out, 'longest.jpg'), pic.data); const next = shots.filter((x) => x.t <= end).at(-1); if (next) fs.writeFileSync(path.join(out, 'last.jpg'), next.data); }
  const ok = worst[0].s <= STILL; console.log(`${ok ? 'PASS' : 'FAIL'} no picture stands longer than ${STILL} s`); process.exit(ok ? 0 : 1);
}
void main();
