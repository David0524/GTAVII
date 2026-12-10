/**
 * Madison Square slice (oversight 2026-12-10): A/B capture clips plus measurements. A = the system before the slice
 * (render option slice:false: no Flatiron corner wind, no summer-evening benches, no station stops, no Madison Square
 * steam); B = with it. Four spots, 16 s each, A then B: the Flatiron's prow at dusk (Friday 8:25 p.m.) and at 1:40 a.m.,
 * and the middle of Madison Square Park at the same times. At the prow a BMT Broadway train is sent toward the 23rd St
 * station at the start (it brakes in ~14 s) (B: it brakes and stops under you; A: it runs straight through). Home-theatre profile, High.
 * Writes shots/audio/madison_ab.ogg and shots/audio/madison_ab_key.txt; prints per-segment levels by band.
 *   npx tsx tools/audio/madison-slice.ts
 */
import { createServer } from 'vite';
import { chromium, type Page } from 'playwright';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import ffmpegPath from 'ffmpeg-static';

const SEG = 16;
const SPOTS = [
  { id: 'madison_dusk', label: 'Flatiron prow, dusk (Fri 8:25 p.m.)', train: true },
  { id: 'madison_dusk_park', label: 'Madison Square Park, dusk', train: false },
  { id: 'madison_night', label: 'Flatiron prow, 1:40 a.m.', train: true },
  { id: 'madison_night_park', label: 'Madison Square Park, 1:40 a.m.', train: false },
];
let page: Page;
async function render(id: string, slice: boolean, train: boolean) {
  const events = train ? [{ t: 0.3, play: 'subway:Broadway', params: { z: -31 } }] : [];
  const r = await page.evaluate(([i, sl, ev, s]) => (window as any).__T74AUDIO.render(i, { seconds: s, still: true, profile: 'homeTheatre', quality: 'high', content: true, mixLog: true, slice: sl, events: ev }), [id, slice, events, SEG] as const);
  const b = Buffer.from(r.pcm, 'base64'); const f = new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4); const n = f.length / 2;
  const L = new Float32Array(n), R = new Float32Array(n); for (let i = 0; i < n; i++) { L[i] = f[i * 2]; R[i] = f[i * 2 + 1]; }
  return { L, R, sr: r.sr as number, stats: r.stats, mix: r.mixLog as any[] };
}
/** Level (dB) of a band: one-pole sections, low < 150 Hz, mid 150-2k, high > 2 kHz. */
function bands(L: Float32Array, R: Float32Array, sr: number) {
  const n = L.length, a = (fc: number) => Math.exp(-2 * Math.PI * fc / sr); let lp1 = 0, lp2 = 0, lpm = 0; const e = [0, 0, 0, 0];
  const a150 = a(150), a2k = a(2000);
  for (let i = 0; i < n; i++) { const x = (L[i] + R[i]) / 2; lp1 = a150 * lp1 + (1 - a150) * x; lp2 = a150 * lp2 + (1 - a150) * lp1; lpm = a2k * lpm + (1 - a2k) * x; const low = lp2, high = x - lpm, mid = lpm - lp2; e[0] += low * low; e[1] += mid * mid; e[2] += high * high; e[3] += x * x; }
  return e.map((v) => 10 * Math.log10(v / n + 1e-14));
}
function writeWav16(path: string, L: Float32Array, R: Float32Array, sr: number) {
  const n = L.length, buf = Buffer.alloc(44 + n * 4); buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 4, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(sr, 24); buf.writeUInt32LE(sr * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) { buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(L[i] * 32767))), 44 + i * 4); buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(R[i] * 32767))), 46 + i * 4); }
  writeFileSync(path, buf);
}

async function main() {
  const server = await createServer({ server: { port: 5237, host: '127.0.0.1', hmr: false, watch: { ignored: ['**/*'] } }, logLevel: 'error' }); await server.listen();
  const b = await chromium.launch(); page = await b.newPage(); await page.goto('http://127.0.0.1:5237/?audio=offline'); await page.waitForFunction(() => (window as any).__T74AUDIO?.ready);
  const outL: number[] = [], outR: number[] = []; const key: string[] = ['Madison Square slice A/B (16 s each, A then B, 0.6 s gaps). A = before the slice, B = with it.', '']; let t = 0, sr = 48000;
  console.log('segment                                     side   all    <150 Hz  150-2k  >2 kHz (dB)   corner wind  benches  train stops  steam');
  for (const sp of SPOTS) {
    for (const side of ['A', 'B'] as const) {
      const r = await render(sp.id, side === 'B', sp.train); sr = r.sr; const [lo, mi, hi, all] = bands(r.L, r.R, r.sr);
      const m = r.mix ?? [], corner = Math.max(0, ...m.map((x: any) => x.corner ?? 0)), benches = Math.max(0, ...m.map((x: any) => +(x.beds?.bench ?? 0))), stops = r.stats?.ambience?.subwayStops ?? 0, steam = r.stats?.ambience?.activeEmitters ?? 0;
      console.log(`${sp.label.padEnd(44)} ${side}   ${all.toFixed(1).padStart(6)} ${lo.toFixed(1).padStart(8)} ${mi.toFixed(1).padStart(7)} ${hi.toFixed(1).padStart(7)}       ${corner.toFixed(2).padStart(4)}       ${benches.toFixed(2)}     ${stops}           ${steam}`);
      key.push(`${t.toFixed(1).padStart(5)} s  ${side}  ${sp.label}${sp.train ? ' (a BMT Broadway train arrives at 23rd St and stops ~14 s in)' : ''}`);
      for (let i = 0; i < r.L.length; i++) { outL.push(r.L[i]); outR.push(r.R[i]); } for (let i = 0; i < Math.round(0.6 * sr); i++) { outL.push(0); outR.push(0); } t += SEG + 0.6;
    }
  }
  mkdirSync('shots/audio', { recursive: true }); const wav = join(tmpdir(), 'madison_ab.wav'); writeWav16(wav, Float32Array.from(outL), Float32Array.from(outR), sr);
  spawnSync(ffmpegPath as unknown as string, ['-y', '-loglevel', 'error', '-i', wav, '-c:a', 'libopus', '-b:a', '128k', 'shots/audio/madison_ab.ogg']); rmSync(wav);
  writeFileSync('shots/audio/madison_ab_key.txt', key.join('\n') + '\n'); console.log('wrote shots/audio/madison_ab.ogg and madison_ab_key.txt');
  await b.close(); await server.close();
}
void main();
