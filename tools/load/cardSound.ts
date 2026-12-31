/**
 * What is heard under New game's card, in the real game: the mix's last output is measured on the audio thread, which goes on while the page
 * is blocked. Between the card's coming up and its going it looks for holes (silence after the sound was there) and for pumping (the level
 * falls by 10 dB or more within half a second and comes back).
 *   npx tsx tools/load/cardSound.ts --dist=dist [--quality=low] [--backend=webgl|webgpu] [--qs=] [--out=file.json]
 * exit 1: a hole of more than 60 ms, or pumping.
 */
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { startServer } from './server';

const arg = (k: string, d: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const GPU = arg('backend', 'webgl') === 'webgpu';
const STEP = 0.02;
const TAP = `registerProcessor('tap', class extends AudioWorkletProcessor { constructor() { super(); this.s = 0; this.n = 0; this.out = []; } process(i) { const c = i[0]; for (let k = 0, m = c[0] ? c[0].length : 128; k < m; k++) { let v = 0; for (const x of c) v += x[k] * x[k]; this.s += v; if (++this.n >= sampleRate * ${STEP}) { this.out.push([currentTime + k / sampleRate, Math.sqrt(this.s / this.n)]); this.s = this.n = 0; if (this.out.length >= 50) { this.port.postMessage(this.out); this.out = []; } } } return true; } });`;
async function main() {
  const srv = await startServer(path.resolve(arg('dist', 'dist')), { mbit: 100, rttMs: 20 });
  const b = await chromium.launch({ args: [`--ignore-certificate-errors-spki-list=${srv.spki}`, '--autoplay-policy=no-user-gesture-required', ...(GPU ? ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader', '--use-vulkan=swiftshader'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']), '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 640, height: 360 } }); p.setDefaultTimeout(GPU ? 2_300_000 : 600_000); await p.addInitScript('globalThis.__name = (f) => f;');
  if (GPU) await p.addInitScript({ path: path.join(import.meta.dirname, 'wgpuProbe.js') }); // (no WebGPU canvas in a container: without its stand-in the game falls back to WebGL2)
  await p.addInitScript((code: string) => {
    const W = window as any, con = AudioNode.prototype.connect as any, done = new WeakSet<object>(); W.__tap = []; W.__veil = [];
    (AudioNode.prototype as any).connect = function (this: AudioNode, to: any, ...r: any[]) {
      if (to instanceof AudioDestinationNode && this.context instanceof AudioContext && !done.has(this)) {
        done.add(this); const ctx = this.context as AudioContext, id = W.__tap.length; W.__tap.push({ ctx, rows: [] as number[][] });
        void ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([code], { type: 'text/javascript' }))).then(() => { const n = new AudioWorkletNode(ctx, 'tap', { numberOfOutputs: 1 }); n.port.onmessage = (e) => W.__tap[id].rows.push(...e.data); con.call(this, n); con.call(n, ctx.destination); });
      }
      return con.call(this, to, ...r);
    };
    // the card's times on the audio clock
    let was = ''; const look = () => { const v = document.querySelector('.t74-veil'), s = v?.classList.contains('card') ? 'card' : v?.classList.contains('on') ? 'black' : 'off'; if (s !== was) { was = s; W.__veil.push([s, ...W.__tap.map((t: any) => t.ctx.currentTime)]); } }; new MutationObserver(look).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
  }, TAP);
  await p.goto(`${srv.url}?quality=${arg('quality', 'low')}&seed=1974&autoq=0&adaptive=0${GPU ? '' : '&webgl=1'}${arg('qs', '')}`, { waitUntil: 'commit' });
  await p.waitForFunction(() => (window as any).__T74?.load?.marks?.some(([k]: [string]) => k === 'title-ready'), null, { polling: 250 }); await p.waitForTimeout(8000);
  const drew = String(await p.evaluate(() => (window as any).__T74.backend)); console.log('drawn with', drew); if (GPU !== /webgpu/i.test(drew)) { console.log('FAIL asked for the other one'); process.exit(2); }
  await p.getByRole('button', { name: /^New game/ }).first().click();
  await p.waitForFunction(() => { const v = document.querySelector('.t74-veil')!, T = (window as any).__T74; return !v.classList.contains('on') && !T.ui?.cinema?.warming && T.screen !== 'title'; }, null, { polling: 100 }); await p.waitForTimeout(6000);
  const got = await p.evaluate(() => { const W = window as any; return { veil: W.__veil, taps: W.__tap.map((t: any) => ({ state: t.ctx.state, rows: t.rows })) }; }); await b.close(); srv.stop();
  const k = got.taps.reduce((m: number, t: any, i: number, a: any[]) => (t.rows.length > a[m].rows.length ? i : m), 0), rows = got.taps[k].rows as number[][], db = (v: number) => 20 * Math.log10(Math.max(v, 1e-6));
  const up = got.veil.find((v: any) => v[0] === 'card')?.[k + 1], down = [...got.veil].reverse().find((v: any) => v[0] === 'off')?.[k + 1]; if (arg('out', '')) fs.writeFileSync(arg('out', ''), JSON.stringify({ up, down, rows, veil: got.veil }));
  // the sound may take its time to come up; from its first audible moment under the card on it must stay
  const under = rows.filter(([t]) => t >= up && t <= down), first = under.findIndex(([, v]) => db(v) > -55), heard = first < 0 ? [] : under.slice(first); let holes = 0, longest = 0, run = 0, pumps = 0; const lvl: number[] = [];
  for (const [, v] of heard) { if (db(v) < -65) { run += STEP; if (run > longest) longest = run; } else { if (run > 0.06) holes++; run = 0; } } if (run > 0.06) holes++;
  for (let i = 0; i + 5 <= heard.length; i += 5) lvl.push(db(Math.sqrt(heard.slice(i, i + 5).reduce((s, [, v]) => s + v * v, 0) / 5)));
  for (let i = 5; i + 30 < lvl.length; i++) { const before = Math.min(...lvl.slice(i - 5, i)); if (lvl[i] < before - 10 && Math.max(...lvl.slice(i, i + 30)) > before - 5) { pumps++; i += 10; } }
  const mean = lvl.reduce((s, v) => s + v, 0) / Math.max(1, lvl.length);
  console.log(`card on the audio clock ${up?.toFixed(1)} to ${down?.toFixed(1)} s; heard from ${first < 0 ? 'never' : (under[first][0] - up).toFixed(1) + ' s'} on; mean ${mean.toFixed(0)} dB; holes ${holes}, longest ${longest.toFixed(2)} s; pumping ${pumps} times`);
  const ok = first >= 0 && !holes && !pumps; console.log(`${ok ? 'PASS' : 'FAIL'} the sound under the card runs through`); process.exit(ok ? 0 : 1);
}
void main();
