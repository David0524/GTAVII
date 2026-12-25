/**
 * Does New Game's card ever look frozen? Records what reaches the screen (screencast, not the page's own clock, which stands still while the
 * page is busy) from the click on New game until the opening shows, and finds the longest time without a visible change.
 *   npx tsx tools/load/card.ts --dist=dist [--quality=high] [--backend=webgl|webgpu] [--still=3] [--qs=] [--out=folder for the pictures]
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
async function main() {
  const srv = await startServer(path.resolve(arg('dist', 'dist')), { mbit: 100, rttMs: 20 });
  const b = await chromium.launch({ args: [`--ignore-certificate-errors-spki-list=${srv.spki}`, '--autoplay-policy=no-user-gesture-required', ...(GPU ? ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader', '--use-vulkan=swiftshader'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']), '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 640, height: 360 } }); p.setDefaultTimeout(600_000); await p.addInitScript('globalThis.__name = (f) => f;');
  await p.goto(`${srv.url}?quality=${arg('quality', 'high')}&seed=1974&autoq=0&adaptive=0${GPU ? '' : '&webgl=1'}${arg('qs', '')}`, { waitUntil: 'commit' });
  await p.waitForFunction(() => (window as any).__T74?.load?.marks?.some(([k]: [string]) => k === 'title-ready'), null, { polling: 250 });
  const cdp = await p.context().newCDPSession(p), shots: { t: number; data: Buffer }[] = [];
  cdp.on('Page.screencastFrame', (e) => { shots.push({ t: e.metadata.timestamp ?? Date.now() / 1000, data: Buffer.from(e.data, 'base64') }); void cdp.send('Page.screencastFrameAck', { sessionId: e.sessionId }).catch(() => undefined); });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 80, everyNthFrame: 1 });
  await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.textContent?.trim().startsWith('New game'))!.click()); const t0 = Date.now() / 1000;
  await p.waitForFunction(() => { const v = document.querySelector('.t74-veil')!; const T = (window as any).__T74; return !v.classList.contains('on') && !T.ui?.cinema?.warming && T.screen !== 'title'; }, null, { polling: 100 });
  const end = Date.now() / 1000; await cdp.send('Page.stopScreencast').catch(() => undefined); await b.close(); srv.stop();
  let last: Buffer | null = null, since = t0; const gaps: { from: number; s: number }[] = []; let k = 0;
  for (const s of shots) { if (s.t < t0) { last = grey(s.data); continue; } if (s.t > end) break; const g = grey(s.data); let n = 0; if (last) for (let i = 0; i < g.length; i++) if (Math.abs(g[i] - last[i]) > 3) n++; if (last && n < PIXELS) continue; gaps.push({ from: since - t0, s: s.t - since }); since = s.t; last = g; if (k < 400) fs.writeFileSync(path.join(out, `${String(k++).padStart(3, '0')}-${(s.t - t0).toFixed(1)}.jpg`), s.data); }
  gaps.push({ from: since - t0, s: end - since }); const worst = [...gaps].sort((a, c) => c.s - a.s).slice(0, 5);
  console.log(`card: ${(end - t0).toFixed(1)} s, ${shots.length} pictures reached the screen, ${gaps.length - 1} with a visible change; longest without one: ${worst.map((g) => `${g.s.toFixed(1)} s from ${g.from.toFixed(1)}`).join(', ')}`); console.log(`pictures in ${out}`);
  const ok = worst[0].s <= STILL; console.log(`${ok ? 'PASS' : 'FAIL'} no picture stands longer than ${STILL} s`); process.exit(ok ? 0 : 1);
}
void main();
