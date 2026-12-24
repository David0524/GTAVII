/**
 * What the tyres roll on (streets' surface map, through AudioSystem.setRoadBlocks), each case alone, home theatre profile:
 *  A. from the kerb, 6 m off, at 5, 10 and 15 m/s: Belgian block over asphalt by 3 dB(A) at 5 m/s (the engine is still the louder part) and 5 to 16 above that; nothing at a standstill;
 *  B. the drumming rises with speed: its peak within 25 % of speed / 0.13 m, the joints' spacing;
 *  C. from the driver's seat: heard through the floor, 3 dB or more over asphalt, and the trim rattles more;
 *  D. crossing patches: the level is back on asphalt's within 0.5 s of leaving the block;
 *  E. traffic going by: the nearest cars drum too, and a street without block sounds exactly as before.
 *  F. manhole covers: they clank where the game has one, and nowhere else.
 *   npx tsx tools/audio/road-check.ts      -> shots/audio/road_surfaces.ogg
 */
import { createServer } from 'vite'; import { chromium } from 'playwright'; import { spawnSync } from 'node:child_process'; import { tmpdir } from 'node:os'; import { join } from 'node:path'; import { rmSync } from 'node:fs'; import ffmpegPath from 'ffmpeg-static';
import { Biquad } from '../../src/audio/worklets/dsp'; import { writeWavFloat } from './wav';
let fails = 0; const fail = (m: string) => { fails++; console.log(`  FAIL: ${m}`); }, PORT = Number(process.env.PORT ?? 5251);
const server = await createServer({ server: { port: PORT, host: '127.0.0.1', hmr: false, watch: { ignored: ['**/*'] } }, logLevel: 'error' }); await server.listen();
const br = await chromium.launch(), page = await br.newPage(); await page.goto(`http://127.0.0.1:${PORT}/?audio=offline`); await page.waitForFunction(() => (window as any).__T74AUDIO?.ready);
const cl: number[] = [], cr: number[] = []; let sr = 48000;
async function render(o: Record<string, unknown>, seconds: number, only: string, keep = false) {
  const q = await page.evaluate(([oo, s, on]) => (window as any).__T74AUDIO.render((oo as any).scene ?? 'side_3am', { seconds: s, still: true, only: on, events: [], profile: 'homeTheatre', ...oo }), [o, seconds, only] as const);
  const b = Buffer.from(q.pcm, 'base64'), f = new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4), n = f.length / 2, M = new Float32Array(n); sr = q.sr; for (let i = 0; i < n; i++) { M[i] = (f[2 * i] + f[2 * i + 1]) / 2; if (keep) { cl.push(f[2 * i]); cr.push(f[2 * i + 1]); } } return { M, q };
}
const seg = (M: Float32Array, a: number, b: number) => M.subarray(Math.floor(a * sr), Math.floor(b * sr));
/** third-octave levels, 25 Hz to 10 kHz; `A`: the A-weighted total */
const FC = Array.from({ length: 27 }, (_, i) => 25 * 2 ** (i / 3)), third = (x: Float32Array) => FC.map((f) => { const q = new Biquad().set('bp', f, 4.32, sr); let e = 0; for (const v of x) { const y = q.run(v); e += y * y; } return 10 * Math.log10(e / x.length + 1e-14); });
const aw = (f: number) => { const g = f * f; return 20 * Math.log10(12194 ** 2 * g * g / ((g + 20.6 ** 2) * Math.sqrt((g + 107.7 ** 2) * (g + 737.9 ** 2)) * (g + 12194 ** 2))) + 2; }, A = (p: number[]) => 10 * Math.log10(p.reduce((s, v, i) => s + 10 ** ((v + aw(FC[i])) / 10), 0));
const drive = (v: number, surface: string, cabin = false) => ({ drive: { profile: 'v8_small', keys: [[0, 700 + v * 90, 0.12, v], [99, 700 + v * 90, 0.12, v]], surface, cabin } });
console.log('A, B. from the kerb, 6 m off'); const stand = A(third(seg((await render(drive(0, 'cobble'), 4, '^veh\\.')).M, 1, 3.9))), standA = A(third(seg((await render(drive(0, 'asphalt'), 4, '^veh\\.')).M, 1, 3.9)));
for (const v of [5, 10, 15]) {
  const a = third(seg((await render(drive(v, 'asphalt'), 5, '^veh\\.', true)).M, 1, 4.9)), c = third(seg((await render(drive(v, 'cobble'), 5, '^veh\\.', true)).M, 1, 4.9)), d = A(c) - A(a), more = c.map((x, i) => 10 ** (x / 10) - 10 ** (a[i] / 10)), lowPart = FC.map((f, i) => (f < v / 0.13 * 1.9 ? more[i] : 0)), pk = FC[lowPart.indexOf(Math.max(...lowPart))], want = v / 0.13;
  console.log(`  ${v} m/s: block ${d.toFixed(1)} dB(A) over asphalt; drums at about ${pk.toFixed(0)} Hz (joints pass at ${want.toFixed(0)} a second)`); if (!(d > (v > 5 ? 5 : 3) && d < 16)) fail('block against asphalt'); if (Math.abs(Math.log2(pk / want)) > 0.45) fail('drumming at the wrong pitch');
}
console.log(`  standing still: ${(stand - standA).toFixed(2)} dB`); if (Math.abs(stand - standA) > 0.3) fail('a standing car drums');
console.log("C. from the driver's seat, 10 m/s"); { const a = await render(drive(10, 'asphalt', true), 8, '^(veh|cabin)\\.', true), c = await render(drive(10, 'cobble', true), 8, '^(veh|cabin)\\.', true), d = A(third(seg(c.M, 1.5, 7.9))) - A(third(seg(a.M, 1.5, 7.9))), ra = a.q.stats.vehicles.rattles, rc = c.q.stats.vehicles.rattles; console.log(`  block ${d.toFixed(1)} dB(A) over asphalt; rattles ${ra} and ${rc} in 8 s`); if (d < 3) fail('not felt in the car'); if (rc < ra * 1.8) fail('the trim does not rattle more'); }
console.log('D. over patches'); { const o = drive(10, '') as any; delete o.drive.surface; const r = await render({ ...o, blocks: [[0, 0], [3, 1], [4.2, 0], [6, 0.5], [7, 0]] }, 10, '^veh\\.', true), L = (a: number, b: number) => A(third(seg(r.M, a, b))); const base = L(1, 3), on = L(3.3, 4.2), off = L(4.7, 5.9), half = L(6.3, 7); console.log(`  asphalt ${base.toFixed(1)}, block ${on.toFixed(1)}, 0.5 s after it ${off.toFixed(1)}, half worn ${half.toFixed(1)} dB(A)`); if (on < base + 4 || Math.abs(off - base) > 1.5 || !(half > base + 1 && half < on)) fail('patches'); }
console.log('E. traffic'); { const T = '^traffic\\.\\d', none = await render({ scene: 'deuce_night' }, 14, T), zero = await render({ scene: 'deuce_night', blocks: [[0, 0]] }, 14, T), all = await render({ scene: 'deuce_night', blocks: [[0, 1]] }, 14, T, true), l = [none, zero, all].map((r) => A(third(seg(r.M, 2, 13.9)))); const added = A(third(seg(all.M.map((v, i) => v - none.M[i]), 2, 13.9))); let diff = 0; for (let i = 0; i < none.M.length; i++) diff = Math.max(diff, Math.abs(none.M[i] - zero.M[i])); console.log(`  the nearest cars: no map ${l[0].toFixed(1)}, map says asphalt ${l[1].toFixed(1)}, block everywhere ${l[2].toFixed(1)} dB(A), the drumming alone ${added.toFixed(1)}; largest difference without block ${diff.toExponential(1)}`); if (Math.abs(l[0] - l[1]) > 0.1) fail('the map alone changes the sound'); if (added < l[0] - 12 || l[2] <= l[0]) fail('traffic does not drum'); }
console.log('F. manhole covers'); { const M = '^manhole', n: number[] = []; for (const covers of [-1, 6, 3]) n.push((await render({ scene: 'garment_10am', covers }, 25, M, covers === 6)).q.stats.vehicles.manholes); console.log(`  clanks in 25 s of traffic: street without covers ${n[0]}, one every 6 m ${n[1]}, every 3 m ${n[2]}`); if (n[0] !== 0) fail('a clank with no cover there'); if (!(n[1] > 0 && n[2] > n[1])) fail('covers do not clank'); }
const w = join(tmpdir(), 'road.wav'); writeWavFloat(w, Float32Array.from(cl), Float32Array.from(cr), sr); spawnSync(ffmpegPath as unknown as string, ['-loglevel', 'error', '-y', '-i', w, '-c:a', 'libopus', '-b:a', '112k', 'shots/audio/road_surfaces.ogg']); rmSync(w);
await br.close(); await server.close(); console.log(fails ? `road check FAILED (${fails})` : 'road check passed'); process.exit(fails ? 1 : 0);
