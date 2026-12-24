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
import { rmSync, writeFileSync } from 'node:fs';

/** PART=GH runs only those parts (A-E run together). */
const want = (x: string) => !process.env.PART || process.env.PART.toUpperCase().includes(x);
/** Onset times (s): 5 ms RMS frames rising above `floor` dB and 12 dB over the previous 30 ms, at least `gap` s apart. */
function onsets(M: Float32Array, sr: number, gap: number, floor = -60) {
  const w = Math.round(sr * 0.005), n = Math.floor(M.length / w), e: number[] = [];
  for (let i = 0; i < n; i++) { let s = 0; for (let j = i * w; j < (i + 1) * w; j++) s += M[j] * M[j]; e.push(10 * Math.log10(s / w + 1e-14)); }
  const out: number[] = []; for (let i = 6; i < n; i++) { const prev = Math.max(...e.slice(i - 6, i)); if (e[i] > floor && e[i] > prev + 12 && (!out.length || i * w / sr - out[out.length - 1] >= gap)) out.push(i * w / sr); }
  return out;
}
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
/** In-place radix-2 FFT. */
function fft(re: Float64Array, im: Float64Array) {
  const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) { const a = -2 * Math.PI / len; for (let i = 0; i < n; i += len) for (let k = 0; k < len / 2; k++) { const c = Math.cos(a * k), s = Math.sin(a * k), xr = re[i + k + len / 2] * c - im[i + k + len / 2] * s, xi = re[i + k + len / 2] * s + im[i + k + len / 2] * c; re[i + k + len / 2] = re[i + k] - xr; im[i + k + len / 2] = im[i + k] - xi; re[i + k] += xr; im[i + k] += xi; } }
}
/** Share of energy above `split` Hz (dB), from a Hann-windowed Welch power spectrum: no filter-skirt leakage from the strong firing harmonics. */
function welch(x: Float32Array, sr: number, lo: number, hi: number) {
  const N = 8192, w = Float64Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N)); let e = 0;
  for (let o = 0; o + N <= x.length; o += N / 2) { const re = new Float64Array(N), im = new Float64Array(N); for (let i = 0; i < N; i++) re[i] = x[o + i] * w[i]; fft(re, im); for (let k = 1; k < N / 2; k++) { const f = k * sr / N; if (f >= lo && f < hi) e += re[k] * re[k] + im[k] * im[k]; } }
  return 10 * Math.log10(e + 1e-20);
}
function upperShare(x: Float32Array, sr: number, split = 500) { return welch(x, sr, split, sr / 2) - welch(x, sr, 40, sr / 2); }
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
  if (['A', 'B', 'C', 'D', 'E'].some(want)) {
  console.log('A. firing frequency at 2,000 rpm');
  for (const [p, [cyl, strokes]] of Object.entries(CYL)) {
    const { M, sr } = await render({ drive: { profile: p, keys: [[0, 2000, 0.5], [9, 2000, 0.5]] } }, 4, '^veh\\.', [], true);
    const exp = 2000 / 60 * (strokes === 4 ? cyl / 2 : cyl), got = peak(seg(M, sr, 1.5, 3.5), sr, exp * 0.5, exp * 1.5);
    const ok = Math.abs(got / exp - 1) < 0.08; if (!ok) fail(`${p}: firing peak ${got.toFixed(1)} Hz, expected ${exp.toFixed(1)}`);
    console.log(`  ${p.padEnd(13)} expected ${exp.toFixed(1).padStart(6)} Hz  measured ${got.toFixed(1).padStart(6)} Hz  ${ok ? 'OK' : 'FAIL'}`);
  }
  // The hybrid's two layers must not cancel: the firing note's level across six cars of one class (each its own phase).
  for (const [p, order] of [['v8_big', 4], ['v8_small', 4], ['i6_worn', 3]] as const) {
    const v: number[] = [];
    for (const id of ['test.car', 'a1', 'b2', 'c3', 'd4', 'e5']) { const { M, sr } = await render({ drive: { profile: p, id, keys: [[0, 2000, 0.5], [9, 2000, 0.5]] } }, 4, '^veh\\.'); const f = order * 2000 / 60; v.push(welch(seg(M, sr, 1.5, 3.5), sr, f - 9, f + 9)); }
    const d = Math.max(...v) - Math.min(...v); console.log(`  ${p.padEnd(13)} firing note across six cars: ${d.toFixed(1)} dB apart (pass <= 5)`); if (d > 5) fail(`${p}: firing note ${d.toFixed(1)} dB apart between cars`);
  }
  console.log('B. load (v8_small, 1,600 rpm)');
  { const { M, sr } = await render({ drive: { profile: 'v8_small', keys: [[0, 1600, 0.1], [3, 1600, 0.1], [3.2, 1600, 0.9], [7, 1600, 0.9]] } }, 6.5, '^veh\\.', [], true);
    const lo = seg(M, sr, 1, 2.8), hi = seg(M, sr, 4, 6); const dl = rms(hi) - rms(lo);
    // Brightness: energy in the 500 Hz..8 kHz octaves relative to the whole (the firing fundamental dominates any centroid).
    const bl = upperShare(lo, sr), bh = upperShare(hi, sr);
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
  if (want('F')) {
  console.log('F. horns at 10 m');
  { const K = ['car', 'car_low', 'car_single', 'car_worn', 'taxi', 'compact', 'compact_dual', 'police', 'bus', 'truck'];
    const rows: { name: string; lvl: number; p: number[]; c: number }[] = [];
    // Horns by kind go through audio.play('horn', at, {kind}) only for 5 classes; test the kinds directly via the debug hook.
    const res = await page.evaluate((kinds) => (window as any).__T74AUDIO.hornKinds(kinds), K);
    const buf = Buffer.from(res.pcm, 'base64'); const f = new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4); keep(f, res.sr); const sr = res.sr, n = f.length / 2, M = new Float32Array(n); for (let i = 0; i < n; i++) M[i] = (f[i * 2] + f[i * 2 + 1]) / 2;
    K.forEach((k, i) => { const v = seg(M, sr, 0.5 + i * 1.5, 1.2 + i * 1.5); const q = prof(v, sr); rows.push({ name: k, lvl: rms(v), p: q.p, c: q.c }); });
    for (const r of rows) console.log(`  ${r.name.padEnd(13)} ${r.lvl.toFixed(1).padStart(6)} dB  centroid ${r.c.toFixed(0).padStart(5)} Hz  ${r.p.map((v) => v.toFixed(0).padStart(4)).join('')}`);
    distinct(rows, 'horns'); }
  }
  if (want('G')) {
    console.log('G. cabin perspective (v8_small 1,800 rpm, 10 m/s; a horn 12 m up the street at 3 s)');
    const drive = (cabin: boolean) => ({ drive: { profile: 'v8_small', cabin, keys: [[0, 1800, 0.5, 10], [9, 1800, 0.5, 10]] } });
    const horn = [{ t: 3, play: 'horn', offset: [12, 0], params: { kind: 0, duration: 1.2 } }];
    const eo = await render(drive(false), 5, '^veh\\.'), ei = await render(drive(true), 5, '^veh\\.');
    // Level comparisons through the uncompressed (home theatre) mix: mobile's 2:1 bus compressor would halve the difference.
    const ho = await render({ ...drive(false), profile: 'homeTheatre' }, 5, '^horn\\.', horn), hi = await render({ ...drive(true), profile: 'homeTheatre' }, 5, '^horn\\.', horn);
    const ue = upperShare(seg(eo.M, eo.sr, 1, 2.8), eo.sr), ui = upperShare(seg(ei.M, ei.sr, 1, 2.8), ei.sr), le = rms(seg(ei.M, ei.sr, 1, 2.8));
    const hb = (r: { M: Float32Array; sr: number }) => welch(seg(r.M, r.sr, 3.05, 4.3), r.sr, 1500, r.sr / 2); // (from 1.5 kHz: the car horn's own peak is at 1.23 kHz, on the edge of the old 1 kHz limit)
    if (process.env.DBG) for (const [lo, h2] of [[200, 500], [500, 1000], [1000, 2000], [2000, 4000], [4000, 8000]]) console.log(`   ${lo}-${h2} Hz: outside ${welch(seg(ho.M, ho.sr, 3.05, 4.3), ho.sr, lo, h2).toFixed(1)}, seat ${welch(seg(hi.M, hi.sr, 3.05, 4.3), hi.sr, lo, h2).toFixed(1)}`);
    const hd = hb(ho) - hb(hi), hl = rms(seg(ho.M, ho.sr, 3.1, 4)) - rms(seg(hi.M, hi.sr, 3.1, 4));
    console.log(`  own engine, energy share above 500 Hz: outside ${ue.toFixed(1)} dB, driver's seat ${ui.toFixed(1)} dB (${(ui - ue).toFixed(1)} dB; level in the seat ${le.toFixed(1)} dB)`);
    console.log(`  street horn from the seat: ${hl.toFixed(1)} dB quieter overall, ${hd.toFixed(1)} dB quieter above 1.5 kHz`);
    if (ui - ue > -6) fail('the firewall should take >= 6 dB off the engine\'s upper share'); if (le < -40) fail('own engine inaudible in the cabin');
    if (hd < 10 || hl < 4) fail('the body and glass should muffle street sounds (>= 10 dB above 1.5 kHz, >= 4 dB overall)');
    await render({ drive: { profile: 'v8_small', cabin: true, indicator: [4, 9], keys: [[0, 750, 0.2, 0], [2, 750, 0.2, 0], [3, 2600, 0.8, 6], [6, 1900, 0.5, 13], [7, 1200, 0.05, 11], [9, 900, 0.1, 6]] } }, 10, '.', [], true); // to listen to: a drive from the seat
  }
  if (want('H')) {
    console.log('H. turn-signal flasher and dash clock (cabin, idle)');
    const r = await render({ drive: { profile: 'v8_small', cabin: true, indicator: [1, 7], keys: [[0, 700, 0.15, 0], [9, 700, 0.15, 0]] } }, 7.5, '^flasher\\.');
    const on = onsets(r.M, r.sr, 0.12); const per = on.length > 3 ? (on[on.length - 1] - on[0]) / (on.length - 1) * 2 : 0;
    const ticks = on.filter((_, i) => i % 2 === 0), tocks = on.filter((_, i) => i % 2 === 1);
    const pr = (ts: number[]) => { const rows = ts.map((t) => prof(seg(r.M, r.sr, t, t + 0.08), r.sr)); return { p: BANDS.map((_, k) => rows.reduce((a, q) => a + q.p[k], 0) / rows.length), lvl: ts.reduce((a, t) => a + rms(seg(r.M, r.sr, t, t + 0.08)), 0) / ts.length }; };
    const a = pr(ticks), bb = pr(tocks); const dd = Math.sqrt(a.p.reduce((s, v, k) => s + (v - bb.p[k]) ** 2, 0) / BANDS.length) + 0.5 * Math.abs(a.lvl - bb.lvl);
    console.log(`  ${on.length} clicks, ${per > 0 ? (60 / per).toFixed(0) : '?'} flashes a minute (pass 60-120, the period standard); tick vs tock ${dd.toFixed(1)} dB apart (pass >= 2)`);
    if (!(per > 0.5 && per < 1)) fail('flash rate outside 60-120 a minute'); if (dd < 2) fail('tick and tock too alike');
    const c = await render({ drive: { profile: 'v8_small', cabin: true, keys: [[0, 700, 0.15, 0], [9, 700, 0.15, 0]] } }, 4, '^dash\\.');
    const ct = onsets(c.M, c.sr, 0.1); const rate = ct.length > 2 ? (ct.length - 1) / (ct[ct.length - 1] - ct[0]) : 0;
    console.log(`  dash clock: ${rate.toFixed(2)} ticks a second (pass 4.5-5.5)`); if (rate < 4.5 || rate > 5.5) fail('clock tick rate');
  }
  if (want('I')) {
    console.log('I. brake squeal (a worn-brake sedan slowing from 12 m/s at pedal 0.3; a control with brakes that do not squeal)');
    const keys = [[0, 1400, 0.3, 12], [1, 1400, 0.3, 12], [1.2, 900, 0.02, 12], [5.5, 650, 0.02, 0.4], [7, 650, 0.02, 0]];
    const r = await render({ drive: { profile: 'v8_small', id: 'test.worn', keys, brake: [[0, 0], [1.1, 0], [1.2, 0.3], [7, 0.3]] } }, 7, '^brake\\.', [], true);
    const c = await render({ drive: { profile: 'v8_small', id: 'test.car', keys, brake: [[0, 0], [1.1, 0], [1.2, 0.3], [7, 0.3]] } }, 7, '^brake\\.');
    const fast = rms(seg(r.M, r.sr, 1.3, 2.0)), slow = rms(seg(r.M, r.sr, 3.6, 5.2)), ctl = rms(seg(c.M, c.sr, 3.6, 5.2)); const f0 = peak(seg(r.M, r.sr, 3.6, 5.2), r.sr, 1500, 8000);
    console.log(`  above 7 m/s ${fast.toFixed(1)} dB; below 5 m/s ${slow.toFixed(1)} dB, tone at ${f0.toFixed(0)} Hz; the non-squealing car ${ctl.toFixed(1)} dB`);
    if (slow < fast + 20 || slow < -50) fail('no squeal on the slow stop'); if (ctl > -100) fail('control squealed');
    const e = await render({ drive: { profile: 'v8_small', id: 'test.worn', keys } }, 7, '^brake\\.');
    const es = rms(seg(e.M, e.sr, 3.6, 5.2)); console.log(`  no pedal signal (estimated from deceleration with the throttle shut): ${es.toFixed(1)} dB`); if (es < -50) fail('deceleration estimate never squeals');
  }
  if (want('J')) {
    console.log('J. drivetrain whine (cabin): pinion = wheel rev/s x 3.0 axle x 11 teeth; planetary = engine rev/s x 23 in the low gears');
    for (const [v, rpm] of [[15, 1900], [25, 3100]] as const) {
      const r = await render({ drive: { profile: 'v8_small', cabin: true, keys: [[0, rpm, 0.8, v], [9, rpm, 0.8, v]] } }, 4, '^cabin\\.test');
      const exp = v / (2 * Math.PI * 0.34) * 3 * 11, got = peak(seg(r.M, r.sr, 1.5, 3.5), r.sr, exp * 0.7, exp * 1.3);
      const ok = Math.abs(got / exp - 1) < 0.03; console.log(`  ${v} m/s: pinion expected ${exp.toFixed(1)} Hz, measured ${got.toFixed(1)} Hz ${ok ? 'OK' : 'FAIL'}`); if (!ok) fail('pinion whine off');
    }
    const r = await render({ drive: { profile: 'v8_small', cabin: true, keys: [[0, 2000, 0.8, 4], [9, 2000, 0.8, 4]] } }, 4, '^cabin\\.test');
    const exp = 2000 / 60 * 23, got = peak(seg(r.M, r.sr, 1.5, 3.5), r.sr, exp * 0.8, exp * 1.2); const ok = Math.abs(got / exp - 1) < 0.03;
    console.log(`  first gear, 2,000 rpm at 4 m/s: planetary expected ${exp.toFixed(0)} Hz, measured ${got.toFixed(0)} Hz ${ok ? 'OK' : 'FAIL'}`); if (!ok) fail('planetary whine off');
    const cr = await render({ drive: { profile: 'v8_small', cabin: true, keys: [[0, 1900, 0.3, 15], [9, 1900, 0.3, 15]] } }, 4, '^cabin\\.test'), dr = await render({ drive: { profile: 'v8_small', cabin: true, keys: [[0, 1900, 0.8, 15], [9, 1900, 0.8, 15]] } }, 4, '^cabin\\.test');
    const dl = rms(seg(dr.M, dr.sr, 1.5, 3.5)) - rms(seg(cr.M, cr.sr, 1.5, 3.5)); console.log(`  on drive vs steady cruise at 15 m/s: +${dl.toFixed(1)} dB (pass >= 3); whine on drive ${rms(seg(dr.M, dr.sr, 1.5, 3.5)).toFixed(1)} dB vs the engine in the seat (G) around -10 dB`); if (dl < 3) fail('whine should rise on drive');
  }
  if (want('K')) {
    console.log('K. trim rattles by speed and surface (cabin)');
    const rr = async (v: number, surface: string) => { const r = await render({ drive: { profile: 'v8_small', cabin: true, surface, keys: [[0, 1500, 0.4, v], [20, 1500, 0.4, v]] } }, 8, '^cabin\\.rattle'); return { n: onsets(r.M, r.sr, 0.03, -55).length / 7, l: rms(seg(r.M, r.sr, 1, 8)) }; };
    const a5 = await rr(5, 'asphalt'), a15 = await rr(15, 'asphalt'), c5 = await rr(5, 'cobble');
    console.log(`  asphalt 5 m/s: ${a5.n.toFixed(1)}/s ${a5.l.toFixed(1)} dB; asphalt 15 m/s: ${a15.n.toFixed(1)}/s ${a15.l.toFixed(1)} dB; cobbles 5 m/s: ${c5.n.toFixed(1)}/s ${c5.l.toFixed(1)} dB`);
    if (a15.n < a5.n * 1.5) fail('rattles should come faster with speed'); if (c5.n < a5.n * 2) fail('cobbles should shake the trim more');
  }
  if (want('L')) {
    console.log('L. hybrid engines (CC0 recordings under the synthesis): layer levels, loudness match to the all-synth engine, cycle-to-cycle life');
    const HY: [string, number][] = [['v8_big', 620], ['v8_small', 680], ['i6_worn', 650]];
    for (const [p, idle] of HY) {
      const pts: [string, number, number][] = [['idle', idle, 0.15], ['2,000 rpm half load', 2000, 0.5], ['3,500 rpm full load', 3500, 0.9]];
      const row: string[] = [];
      for (const [label, rpm, load] of pts) {
        const lv = async (o: Record<string, unknown>) => { const r = await render({ drive: { profile: p, keys: [[0, rpm, load], [9, rpm, load]], ...o } }, 3.5, '^veh\\.'); return { db: rms(seg(r.M, r.sr, 1, 3.3)), r }; };
        // The two layers fire at the same rate from whatever phase they started in, so one render is one phase (+-2 dB): the
        // power mean over six cars (seeds) is the class's level.
        const syn = await lv({ hybrid: false }), hs = []; for (let c = 0; c < 6; c++) hs.push((await lv({ id: `test.car${c}` })).db); const spread = Math.max(...hs) - Math.min(...hs); const hy = { db: 10 * Math.log10(hs.reduce((s, v) => s + 10 ** (v / 10), 0) / hs.length) }, gl = await lv({ layer: 'grains' }), sl = await lv({ layer: 'synth' });
        const d = hy.db - syn.db; row.push(`${label}: synth layer ${sl.db.toFixed(1)}, recorded layer ${gl.db.toFixed(1)}, hybrid ${hy.db.toFixed(1)} vs all-synth ${syn.db.toFixed(1)} dB (${d >= 0 ? '+' : ''}${d.toFixed(1)}; car to car ${Math.min(...hs).toFixed(1)}..${Math.max(...hs).toFixed(1)}, spread ${spread.toFixed(1)})`); if (spread > 6) fail(`${p} ${label}: cars of one class ${spread.toFixed(1)} dB apart (pass <= 6)`);
        if (Math.abs(d) > 2) fail(`${p} ${label}: hybrid ${d.toFixed(1)} dB off the all-synth loudness (pass +-2)`);
        if (gl.db < sl.db - 10) fail(`${p} ${label}: recorded layer too quiet to matter`);
      }
      console.log(`  ${p}\n    ${row.join('\n    ')}`);
    }
  }
  if (want('M')) {
    console.log('M. cycle-to-cycle life (std dev of the level of each engine cycle, 2 revolutions) and the blind A/B montage');
    const life = (M: Float32Array, sr: number, rpm: number) => { const n = Math.round(sr * 120 / rpm), v: number[] = []; for (let o = Math.round(sr); o + n <= M.length; o += n) v.push(rms(M.subarray(o, o + n))); const m = v.reduce((a, b) => a + b, 0) / v.length; return Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length); };
    for (const [p, idle] of [['v8_big', 620], ['v8_small', 680], ['i6_worn', 650]] as const) {
      const out: string[] = [];
      for (const rpm of [idle, 2000]) {
        const a = await render({ drive: { profile: p, hybrid: false, keys: [[0, rpm, 0.3], [9, rpm, 0.3]] } }, 5, '^veh\\.'), b = await render({ drive: { profile: p, keys: [[0, rpm, 0.3], [9, rpm, 0.3]] } }, 5, '^veh\\.');
        const la = life(a.M, a.sr, rpm), lb = life(b.M, b.sr, rpm); out.push(`${rpm} rpm: synth ${la.toFixed(2)} dB, hybrid ${lb.toFixed(2)} dB`);
        if (lb < la - 0.1) fail(`${p} ${rpm} rpm: hybrid more regular than the synthesis`); if (lb > 2) fail(`${p} ${rpm} rpm: hybrid level pumps (${lb.toFixed(1)} dB cycle to cycle)`);
      }
      console.log(`  ${p.padEnd(9)} ${out.join('; ')}`);
    }
    // Cost: the same 10 s scene rendered with and without the recorded layer (whole scene, so the difference is the grains).
    { const t: Record<string, number[]> = { s: [], h: [] }; let leaked = 0, p95s = 0, p95h = 0;
      for (let k = 0; k < 3; k++) for (const hy of [false, true]) { const r = await render({ drive: { profile: 'v8_big', hybrid: hy, keys: [[0, 2000, 0.5], [9, 2000, 0.5]] } }, 10, '.'); t[hy ? 'h' : 's'].push(r.res.renderMs); leaked += r.res.checks.leakedNodes; if (hy) p95h = Math.max(p95h, r.res.timing.p95); else p95s = Math.max(p95s, r.res.timing.p95); }
      const med = (a: number[]) => a.sort((x, y) => x - y)[1];
      console.log(`  cost (10 s scene, median of 3): ${med(t.s).toFixed(0)} ms synthesis only, ${med(t.h).toFixed(0)} ms hybrid (${((med(t.h) - med(t.s)) / 10000 * 100).toFixed(2)}% of one core for the grains); main-thread update p95 ${p95s.toFixed(2)} vs ${p95h.toFixed(2)} ms; leaked nodes ${leaked}`);
      if (leaked) fail('nodes leaked'); }
    // Blind A/B: the same drive, synthesis only vs hybrid, per class, in a seeded random order; the key is a separate file.
    const keys = [[0, 650, 0.15], [3, 650, 0.15], [3.3, 1400, 0.85], [6, 3200, 0.9], [6.15, 2000, 0.85], [8, 2700, 0.6], [8.3, 2500, 0.05], [10.5, 900, 0.05], [11, 680, 0.15], [13, 680, 0.15]];
    const ab: { L: Float32Array; R: Float32Array; sr: number }[] = []; const key: string[] = []; let seed = 20261202;
    const rnd = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296);
    let n = 0;
    for (const p of ['v8_big', 'v8_small', 'i6_worn']) {
      const pair = [false, true]; if (rnd() < 0.5) pair.reverse();
      for (const hy of pair) {
        n++; const before = clips.length; await render({ drive: { profile: p, hybrid: hy, keys } }, 13, '^(veh|exhaust)\\.', [], true); ab.push(clips.pop()!); clips.length = before;
        key.push(`| ${n} | ${p} | ${(n - 1) % 2 ? 'B' : 'A'} | ${hy ? 'hybrid (CC0 recording + synthesis)' : 'synthesis only'} |`);
      }
    }
    const sr = ab[0].sr, gap = Math.round(1.5 * sr), len = ab.reduce((a, c) => a + c.L.length + gap, 0), L = new Float32Array(len), R = new Float32Array(len); let o = 0;
    for (const c of ab) { L.set(c.L, o); R.set(c.R, o); o += c.L.length + gap; }
    const tmp = join(tmpdir(), 't74-engine-ab.wav'); writeWav16(tmp, L, R, sr);
    spawnSync(ffmpegPath as unknown as string, ['-hide_banner', '-loglevel', 'error', '-y', '-i', tmp, '-c:a', 'libopus', '-b:a', '128k', 'shots/audio/engine_ab.ogg']); rmSync(tmp);
    writeFileSync('shots/audio/engine_ab_key.md', `# Engine A/B key (shots/audio/engine_ab.ogg)\n\nListen first, then read. Six 13 s clips with 1.5 s gaps: per class an A and a B, the same drive (idle, a pull to 3,200 rpm with a shift, part throttle, a lift back to idle), 6 m from the car. Order drawn by a seeded coin (vehicle-check M).\n\n| Clip | Class | | Engine |\n|---|---|---|---|\n${key.join('\n')}\n`);
    console.log(`  wrote shots/audio/engine_ab.ogg (${(len / sr).toFixed(0)} s) and its key shots/audio/engine_ab_key.md`);
  }
  await b.close(); await server.close();
  if (clips.length && !process.env.PART) {
    const sr = clips[0].sr, gap = Math.round(0.6 * sr), n = clips.reduce((a, c) => a + c.L.length + gap, 0), L = new Float32Array(n), R = new Float32Array(n); let o = 0;
    for (const c of clips) { L.set(c.L, o); R.set(c.R, o); o += c.L.length + gap; }
    const tmp = join(tmpdir(), 't74-vehicles.wav'); writeWav16(tmp, L, R, sr);
    spawnSync(ffmpegPath as unknown as string, ['-hide_banner', '-loglevel', 'error', '-y', '-i', tmp, '-c:a', 'libopus', '-b:a', '96k', 'shots/audio/vehicles.ogg']); rmSync(tmp);
    console.log(`wrote shots/audio/vehicles.ogg (${(n / sr).toFixed(0)} s)`);
  }
  console.log(fails ? `vehicle check FAILED (${fails})` : 'vehicle check passed'); if (fails) process.exit(1);
}
main().catch((e) => { console.error(e); process.exit(1); });
