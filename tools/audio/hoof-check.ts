/**
 * Horse hooves (vehicles' footfall events, 5dd45e7d), measured through AudioSystem in headless Chromium:
 *  A. Ground: asphalt, cobbles, dirt, wood and metal (8 walk footfalls each, 6 m off, intensity 0.7), each pair >= 2 dB
 *     apart (octave-band profile RMS distance + half the level difference).
 *  B. Gait: a gallop's strike (intensity 1) is >= 4 dB louder than a walk's (0.4), peak level per footfall.
 *  D. Against a person: a hoof on asphalt (walk, 0.7) at 6 m is 4-12 dB louder than a footstep on concrete there
 *     (a ~500 kg animal on a steel shoe vs a shoe sole).
 *  C. Cadence: a four-beat walk (HL, FL, HR, FR, 0.28 s apart) for 8 s: every footfall sounds (onsets = events).
 *   npx tsx tools/audio/hoof-check.ts
 * Writes shots/audio/hooves.ogg (each ground, then walk vs gallop) to listen to.
 */
import { createServer } from 'vite';
import { chromium, type Page } from 'playwright';
import { measure, octaveBands } from './loudness';
import { writeWav16 } from './wav';
import ffmpegPath from 'ffmpeg-static';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { mkdirSync, rmSync } from 'node:fs';

/** Onset times (s), as in weather-check. */
function onsets(M: Float32Array, sr: number, gap: number, floor = -60) {
  const w = Math.round(sr * 0.005), n = Math.floor(M.length / w), e: number[] = [];
  for (let i = 0; i < n; i++) { let s = 0; for (let j = i * w; j < (i + 1) * w; j++) s += M[j] * M[j]; e.push(10 * Math.log10(s / w + 1e-14)); }
  const out: number[] = []; for (let i = 6; i < n; i++) { const prev = Math.max(...e.slice(i - 6, i)); if (e[i] > floor && e[i] > prev + 12 && (!out.length || i * w / sr - out[out.length - 1] >= gap)) out.push(i * w / sr); }
  return out;
}
let page: Page; let fails = 0; const fail = (m: string) => { fails++; console.log(`  FAIL: ${m}`); };
const L: number[] = [], R: number[] = []; let SR = 48000;
async function render(events: unknown[], seconds: number, listen = true, only = '^hoof\\.') {
  const res = await page.evaluate(([ev, s, on]) => (window as any).__T74AUDIO.render('side_3am', { seconds: s, still: true, only: on, events: ev, profile: 'homeTheatre' }), [events, seconds, only] as const);
  SR = res.sr; const buf = Buffer.from(res.pcm, 'base64'); const f = new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4); const n = f.length / 2, l = new Float32Array(n), r = new Float32Array(n), M = new Float32Array(n);
  for (let i = 0; i < n; i++) { l[i] = f[i * 2]; r[i] = f[i * 2 + 1]; M[i] = (l[i] + r[i]) / 2; if (listen) { L.push(l[i]); R.push(r[i]); } }
  if (listen) for (let i = 0; i < SR * 0.5; i++) { L.push(0); R.push(0); }
  return { l, r, M, res };
}
const walk = (surface: string, gait: string, inten: number, n: number, t0 = 1, dt = 0.28) => Array.from({ length: n }, (_, i) => ({ t: t0 + i * dt, play: `hoof:${surface}:${gait}:${inten}:${['HL', 'FL', 'HR', 'FR'][i % 4]}`, offset: [6, 0] }));
async function main() {
  const server = await createServer({ server: { port: 5217, host: '127.0.0.1', hmr: false, watch: { ignored: ['**/*'] } }, logLevel: 'error' }); await server.listen();
  const b = await chromium.launch(); page = await b.newPage(); await page.goto('http://127.0.0.1:5217/?audio=offline'); await page.waitForFunction(() => (window as any).__T74AUDIO?.ready);
  console.log('A. ground (8 walk footfalls at 6 m, intensity 0.7)');
  const rows: { s: string; lvl: number; p: number[] }[] = [];
  for (const s of ['asphalt', 'cobbles', 'dirt', 'wood', 'metal']) {
    const { l, r, res } = await render(walk(s, 'walk', 0.7, 8), 4.5); const a = Math.round(0.9 * SR), m = measure(l.subarray(a), r.subarray(a), SR), ob = octaveBands(l.subarray(a), r.subarray(a), SR);
    rows.push({ s, lvl: m.integrated, p: Object.values(ob).map((v) => v - m.integrated) }); console.log(`  ${s.padEnd(8)} ${m.integrated.toFixed(1)} LUFS, TP ${m.truePeak.toFixed(1)}; bands ${Object.values(ob).map((v) => (v - m.integrated).toFixed(0)).join(' ')}`);
    if (res.checks.nan) fail(`${s}: NaN`); if (!isFinite(m.integrated) || m.integrated < -60) fail(`${s}: silent`);
  }
  let worst = { d: 1e9, s: '' }; for (let i = 0; i < rows.length; i++) for (let j = i + 1; j < rows.length; j++) { const d = Math.sqrt(rows[i].p.reduce((s, v, k) => s + (v - rows[j].p[k]) ** 2, 0) / rows[i].p.length) + 0.5 * Math.abs(rows[i].lvl - rows[j].lvl); if (d < worst.d) worst = { d, s: `${rows[i].s} / ${rows[j].s}` }; }
  console.log(`  closest grounds: ${worst.s}, ${worst.d.toFixed(1)} dB (pass >= 2)`); if (worst.d < 2) fail(`${worst.s} too similar`);
  console.log('B. walk (0.4) vs gallop (1.0) on asphalt, peak per footfall');
  const pk = async (gait: string, k: number) => { const { M } = await render(walk('asphalt', gait, k, 8, 1, 0.35), 4.5); const w = Math.round(0.005 * SR); let best: number[] = []; for (let e = 0; e < 8; e++) { const a = Math.round((1 + e * 0.35) * SR); let m = 0; for (let i = a; i < a + 0.2 * SR; i += w) { let s = 0; for (let j = i; j < i + w; j++) s += M[j] * M[j]; m = Math.max(m, s / w); } best.push(10 * Math.log10(m + 1e-14)); } best = best.sort((x, y) => x - y); return best[4]; };
  const wk = await pk('walk', 0.4), gl = await pk('gallop', 1); console.log(`  walk ${wk.toFixed(1)} dB, gallop ${gl.toFixed(1)} dB (${(gl - wk).toFixed(1)} dB)`); if (gl - wk < 4) fail(`gallop only ${(gl - wk).toFixed(1)} dB over walk`);
  console.log('C. four-beat walk for 8 s (28 footfalls)');
  { const ev = walk('cobbles', 'walk', 0.5, 28); const { M, res } = await render(ev, 10); const o = onsets(M, SR, 0.15, -70); console.log(`  ${o.length} onsets heard, ${res.stats.hooves} footfalls played`); if (res.stats.hooves !== 28) fail(`${res.stats.hooves} of 28 footfalls played`); if (Math.abs(o.length - 28) > 1) fail(`${o.length} onsets for 28 footfalls`); }
  console.log('D. a hoof vs a person\'s step, both at 6 m');
  { const lv = async (ev: unknown[], only: string) => { const { l, r } = await render(ev, 4.5, false, only); const a = Math.round(0.9 * SR); return measure(l.subarray(a), r.subarray(a), SR).integrated; };
    const hoofL = await lv(walk('asphalt', 'walk', 0.7, 8), '^hoof\\.'), stepL = await lv(Array.from({ length: 8 }, (_, i) => ({ t: 1 + i * 0.28, play: 'step:concrete', offset: [6, 0], params: { intensity: 0.8 } })), '^step\\.');
    console.log(`  hoof ${hoofL.toFixed(1)} LUFS, footstep ${stepL.toFixed(1)} LUFS (${(hoofL - stepL).toFixed(1)} dB)`); if (!(hoofL - stepL >= 4 && hoofL - stepL <= 12)) fail(`hoof ${(hoofL - stepL).toFixed(1)} dB re a footstep (want 4-12)`); }
  mkdirSync('shots/audio', { recursive: true }); const wav = join(tmpdir(), 'hooves.wav'); writeWav16(wav, Float32Array.from(L), Float32Array.from(R), SR);
  spawnSync(ffmpegPath as unknown as string, ['-y', '-loglevel', 'error', '-i', wav, '-c:a', 'libopus', '-b:a', '96k', 'shots/audio/hooves.ogg']); rmSync(wav);
  await b.close(); await server.close(); console.log(fails ? `hoof check FAILED (${fails})` : 'hoof check passed'); process.exit(fails ? 1 : 0);
}
void main();
