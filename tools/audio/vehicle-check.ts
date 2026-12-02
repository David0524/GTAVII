/**
 * Vehicles, measured (like the footstep/weapon checks), all through AudioSystem with only vehicle voices audible,
 * a scripted player car 6 m from the listener on a quiet 3 a.m. side street:
 *  A. Firing frequency per engine class at 2,000 rpm: the spectrum's low peak must sit at rpm/60 x cylinders/2
 *     (four-stroke) or x cylinders (the two-stroke bus diesel), within 8%.
 *  B. Load: the same 1,600 rpm at load 0.1 vs 0.9: louder (>= 4 dB) and brighter (>= 3 dB more energy above 500 Hz).
 *  C. Shift: a diesel truck pulling 1,200 -> 2,100 rpm, then dropping to 1,300 under load: a shift is detected and its clunk
 *     (rendered alone) is within 15 dB of the engine over the same half second.
 *  D. Lift-off pops: a big V8 at 4,000 rpm full load, then the throttle shut: pops detected and heard.
 *  E. Skids by surface: dry asphalt, wet, steel, cobble: every pair >= 2 dB apart (profile + level).
 *  F. Horns: every horn kind at 10 m: every pair >= 2 dB apart.
 * Writes shots/audio/vehicles.ogg (every class, the load step, the shift, lift-off pops, skids, horns) to listen to.
 *   npx tsx tools/audio/vehicle-check.ts
 */
import { createServer } from 'vite';
import { chromium, type Page } from 'playwright';
import { Biquad } from '../../src/audio/worklets/dsp';
import { writeWav16 } from './wav';
import ffmpegPath from 'ffmpeg-static';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { rmSync } from 'node:fs';

let page: Page; let fails = 0; const fail = (m: string) => { fails++; console.log(`  FAIL: ${m}`); };
const clips: { L: Float32Array; R: Float32Array; sr: number }[] = [];
const keep = (f: Float32Array, sr: number) => { const n = f.length / 2, L = new Float32Array(n), R = new Float32Array(n); for (let i = 0; i < n; i++) { L[i] = f[i * 2]; R[i] = f[i * 2 + 1]; } clips.push({ L, R, sr }); };
async function render(o: Record<string, unknown>, seconds: number, only: string, events: unknown[] = [], listen = false) {
  const res = await page.evaluate(([oo, s, on, ev]) => (window as any).__T74AUDIO.render('side_3am', { seconds: s, still: true, only: on, events: ev, ...oo }), [o, seconds, only, events] as const);
  const buf = Buffer.from(res.pcm, 'base64'); const f = new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4); const n = f.length / 2, M = new Float32Array(n); for (let i = 0; i < n; i++) M[i] = (f[i * 2] + f[i * 2 + 1]) / 2;
  if (listen) keep(f, res.sr);
  return { M, sr: res.sr as number, res };
}
const seg = (M: Float32Array, sr: number, a: number, b: number) => M.subarray(Math.floor(a * sr), Math.min(M.length, Math.floor(b * sr)));
const rms = (x: Float32Array) => { let s = 0; for (const v of x) s += v * v; return 10 * Math.log10(s / x.length + 1e-14); };
/** Goertzel power scan; returns the strongest frequency in [lo, hi] at 0.5 Hz steps. */
function peak(x: Float32Array, sr: number, lo: number, hi: number) { let best = 0, bf = lo; for (let f = lo; f <= hi; f += 0.5) { const w = 2 * Math.PI * f / sr, c = 2 * Math.cos(w); let s1 = 0, s2 = 0; for (let i = 0; i < x.length; i++) { const s0 = x[i] + c * s1 - s2; s2 = s1; s1 = s0; } const p = s1 * s1 + s2 * s2 - c * s1 * s2; if (p > best) { best = p; bf = f; } } return bf; }
const BANDS = [63, 125, 250, 500, 1000, 2000, 4000, 8000];
function prof(x: Float32Array, sr: number) { const b = BANDS.map((fc) => { const q = new Biquad().set('bp', fc, 1.41, sr); let e = 0; for (const v of x) { const y = q.run(v); e += y * y; } return 10 * Math.log10(e + 1e-14); }); const mx = Math.max(...b); let num = 0, den = 0; BANDS.forEach((fc, k) => { const e = Math.pow(10, b[k] / 10); num += fc * e; den += e; }); return { p: b.map((v) => v - mx), c: num / den }; }
function distinct(rows: { name: string; lvl: number; p: number[] }[], label: string) {
  const pairs: { d: number; s: string }[] = [];
  for (let i = 0; i < rows.length; i++) for (let j = i + 1; j < rows.length; j++) pairs.push({ d: Math.sqrt(rows[i].p.reduce((s, v, k) => s + (v - rows[j].p[k]) ** 2, 0) / BANDS.length) + 0.5 * Math.abs(rows[i].lvl - rows[j].lvl), s: `${rows[i].name} vs ${rows[j].name}` });
  pairs.sort((a, b) => a.d - b.d); const worst = pairs[0];
  if (pairs.length > 6) console.log(`  next closest: ${pairs.slice(1, 5).map((p) => `${p.s} ${p.d.toFixed(1)}`).join(', ')}`);
  console.log(`  closest ${label}: ${worst.s}, ${worst.d.toFixed(1)} dB (pass >= 2)`); if (worst.d < 2) fail(`${label}: ${worst.s} too similar`);
}

async function main() {
  const server = await createServer({ server: { port: 5204, host: '127.0.0.1', hmr: false, watch: { ignored: ['**/*'] } }, logLevel: 'error' }); await server.listen();
  const b = await chromium.launch(); page = await b.newPage(); await page.goto('http://127.0.0.1:5204/?audio=offline');
  await page.waitForFunction(() => (window as any).__T74AUDIO?.ready);
  const CYL: Record<string, [number, number]> = { v8_big: [8, 4], v8_small: [8, 4], i6_worn: [6, 4], i4_compact: [4, 4], diesel_bus: [6, 2], diesel_truck: [6, 4], v8_truck: [8, 4] };
  if (!process.env.HORNS_ONLY) {
  console.log('A. firing frequency at 2,000 rpm');
  for (const [p, [cyl, strokes]] of Object.entries(CYL)) {
    const { M, sr } = await render({ drive: { profile: p, keys: [[0, 2000, 0.5], [9, 2000, 0.5]] } }, 4, '^veh\\.', [], true);
    const exp = 2000 / 60 * (strokes === 4 ? cyl / 2 : cyl), got = peak(seg(M, sr, 1.5, 3.5), sr, exp * 0.5, exp * 1.5);
    const ok = Math.abs(got / exp - 1) < 0.08; if (!ok) fail(`${p}: firing peak ${got.toFixed(1)} Hz, expected ${exp.toFixed(1)}`);
    console.log(`  ${p.padEnd(13)} expected ${exp.toFixed(1).padStart(6)} Hz  measured ${got.toFixed(1).padStart(6)} Hz  ${ok ? 'OK' : 'FAIL'}`);
  }
  console.log('B. load (v8_small, 1,600 rpm)');
  { const { M, sr } = await render({ drive: { profile: 'v8_small', keys: [[0, 1600, 0.1], [3, 1600, 0.1], [3.2, 1600, 0.9], [7, 1600, 0.9]] } }, 6.5, '^veh\\.', [], true);
    const lo = seg(M, sr, 1, 2.8), hi = seg(M, sr, 4, 6); const dl = rms(hi) - rms(lo);
    // Brightness: energy in the 500 Hz..8 kHz octaves relative to the whole (the firing fundamental dominates any centroid).
    const bright = (x: Float32Array) => { const p = prof(x, sr).p.map((v) => Math.pow(10, v / 10)); return 10 * Math.log10(p.slice(3).reduce((a, b) => a + b, 0) / p.reduce((a, b) => a + b, 0)); };
    const bl = bright(lo), bh = bright(hi);
    console.log(`  load 0.1: ${rms(lo).toFixed(1)} dB, upper share ${bl.toFixed(1)} dB; load 0.9: ${rms(hi).toFixed(1)} dB, upper share ${bh.toFixed(1)} dB (+${dl.toFixed(1)} dB louder, ${(bh - bl).toFixed(1)} dB brighter)`);
    if (dl < 4 || bh - bl < 3) fail('load should make the engine louder (>= 4 dB) and brighter (>= 3 dB more above 500 Hz)'); }
  console.log('C. shift (diesel truck)');
  { const { M, sr, res } = await render({ drive: { profile: 'diesel_truck', keys: [[0, 1200, 0.8], [3, 2100, 0.9], [3.15, 1300, 0.9], [6, 1700, 0.9]] } }, 5, '^(veh\\.|gear\\.|air\\.)', [], true);
    const shifts = res.stats.vehicles.shifts; const mix = rms(seg(M, sr, 3.1, 3.6)) - rms(seg(M, sr, 2.4, 2.9));
    const only = await render({ drive: { profile: 'diesel_truck', keys: [[0, 1200, 0.8], [3, 2100, 0.9], [3.15, 1300, 0.9], [6, 1700, 0.9]] } }, 5, '^(gear|air)\\.');
    const cl = rms(seg(only.M, only.sr, 3.1, 3.6)), eng = rms(seg(M, sr, 3.1, 3.6));
    console.log(`  shifts detected ${shifts}; clunk alone ${cl.toFixed(1)} dB vs the engine ${eng.toFixed(1)} dB over the same 0.5 s (mix ${mix >= 0 ? '+' : ''}${mix.toFixed(1)} dB vs just before)`);
    if (shifts < 1) fail('no shift detected'); if (cl < eng - 15) fail('shift clunk inaudible under the engine'); }
  console.log('D. lift-off pops (v8_big)');
  { const only = await render({ drive: { profile: 'v8_big', keys: [[0, 2500, 0.9], [2, 4000, 0.95], [2.1, 3800, 0.03], [4, 1500, 0.03]] } }, 4.5, '^exhaust\\.');
    await render({ drive: { profile: 'v8_big', keys: [[0, 2500, 0.9], [2, 4000, 0.95], [2.1, 3800, 0.03], [4, 1500, 0.03]] } }, 4.5, '^(veh|exhaust)\\.', [], true); // to listen to: engine + pops
    const pops = only.res.stats.vehicles.pops, e = rms(seg(only.M, only.sr, 2.05, 3.2)), bg = rms(seg(only.M, only.sr, 0.5, 1.8));
    console.log(`  pops ${pops}; pop-only track ${e.toFixed(1)} dB after the lift vs ${bg.toFixed(1)} dB before`); if (pops < 2 || e < bg + 20) fail('no pops on lift-off'); }
  console.log('E. skids by surface');
  { const S = ['asphalt', 'wet', 'steel', 'cobble']; const { M, sr } = await render({ drive: { profile: 'v8_small', keys: [[0, 900, 0.2], [20, 900, 0.2]], skids: S.map((x, i) => [1 + i * 2.5, x]) } }, 11.5, '^skid$', [], true);
    const rows = S.map((x, i) => { const v = seg(M, sr, 1.2 + i * 2.5, 1.9 + i * 2.5); const q = prof(v, sr); return { name: x, lvl: rms(v), p: q.p, c: q.c }; });
    for (const r of rows) console.log(`  ${r.name.padEnd(8)} ${r.lvl.toFixed(1).padStart(6)} dB  centroid ${r.c.toFixed(0).padStart(5)} Hz  ${r.p.map((v) => v.toFixed(0).padStart(4)).join('')}`);
    distinct(rows, 'skid surfaces'); }
  }
  console.log('F. horns at 10 m');
  { const K = ['car', 'car_low', 'car_single', 'car_worn', 'taxi', 'compact', 'compact_dual', 'police', 'bus', 'truck'];
    const rows: { name: string; lvl: number; p: number[]; c: number }[] = [];
    // Horns by kind go through audio.play('horn', at, {kind}) only for 5 classes; test the kinds directly via the debug hook.
    const res = await page.evaluate((kinds) => (window as any).__T74AUDIO.hornKinds(kinds), K);
    const buf = Buffer.from(res.pcm, 'base64'); const f = new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4); keep(f, res.sr); const sr = res.sr, n = f.length / 2, M = new Float32Array(n); for (let i = 0; i < n; i++) M[i] = (f[i * 2] + f[i * 2 + 1]) / 2;
    K.forEach((k, i) => { const v = seg(M, sr, 0.5 + i * 1.5, 1.2 + i * 1.5); const q = prof(v, sr); rows.push({ name: k, lvl: rms(v), p: q.p, c: q.c }); });
    for (const r of rows) console.log(`  ${r.name.padEnd(13)} ${r.lvl.toFixed(1).padStart(6)} dB  centroid ${r.c.toFixed(0).padStart(5)} Hz  ${r.p.map((v) => v.toFixed(0).padStart(4)).join('')}`);
    distinct(rows, 'horns'); }
  await b.close(); await server.close();
  if (clips.length && !process.env.HORNS_ONLY) {
    const sr = clips[0].sr, gap = Math.round(0.6 * sr), n = clips.reduce((a, c) => a + c.L.length + gap, 0), L = new Float32Array(n), R = new Float32Array(n); let o = 0;
    for (const c of clips) { L.set(c.L, o); R.set(c.R, o); o += c.L.length + gap; }
    const tmp = join(tmpdir(), 't74-vehicles.wav'); writeWav16(tmp, L, R, sr);
    spawnSync(ffmpegPath as unknown as string, ['-hide_banner', '-loglevel', 'error', '-y', '-i', tmp, '-c:a', 'libopus', '-b:a', '96k', 'shots/audio/vehicles.ogg']); rmSync(tmp);
    console.log(`wrote shots/audio/vehicles.ogg (${(n / sr).toFixed(0)} s)`);
  }
  console.log(fails ? `vehicle check FAILED (${fails})` : 'vehicle check passed'); if (fails) process.exit(1);
}
main().catch((e) => { console.error(e); process.exit(1); });
