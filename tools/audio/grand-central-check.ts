/**
 * Grand Central (interiors Phase 2: the Main Concourse and the main waiting room), measured in the offline harness:
 *  A. The rooms' tails: one marble footstep 10 m off at 3 a.m. (the terminal closed: nothing else plays), rendered alone;
 *     T20 in the mid band (500 Hz-2 kHz) from the Schroeder decay (-5 to -25 dB) x3. The concourse must ring longest (> 4 s), the waiting room less
 *     (2-4 s), both far beyond the street outside (< 1.5 s).
 *  B. The terminal's day: 40 s in the concourse at 8:30 a.m., noon, 5:40 p.m., 11:30 p.m. and 3 a.m.: the crowd bed's
 *     level and the footsteps, board cascades and PA announcements in that time. Rush > noon > late; closed = silent.
 *  C. The waiting room at 5:40 p.m.: quieter than the concourse at the same hour, the PA and board heard from there.
 *  D. The PA speaks narrative's copy (content/barks/pa_grand_central.json), rendered: no announcement on the placeholder voice.
 * Writes shots/audio/grand_central.ogg (+ key): the concourse at the evening rush, the waiting room, the concourse late.
 *   npx tsx tools/audio/grand-central-check.ts
 */
import { createServer } from 'vite';
import { chromium, type Page } from 'playwright';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import ffmpegPath from 'ffmpeg-static';

let page: Page; let fails = 0; const fail = (m: string) => { fails++; console.log(`  FAIL: ${m}`); };
const CONC = 'interior.grand_central_concourse', WAIT = 'interior.grand_central_waiting_room';
async function render(o: Record<string, unknown>, seconds: number) {
  const r = await page.evaluate(([oo, s]) => (window as any).__T74AUDIO.render('side_3am', { seconds: s, still: true, profile: 'homeTheatre', quality: 'high', content: true, ...(oo as object) }), [o, seconds] as const);
  const b = Buffer.from(r.pcm, 'base64'); const f = new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4); const n = f.length / 2;
  const L = new Float32Array(n), R = new Float32Array(n); for (let i = 0; i < n; i++) { L[i] = f[i * 2]; R[i] = f[i * 2 + 1]; }
  return { L, R, sr: r.sr as number, stats: r.stats };
}
const db = (x: number) => 10 * Math.log10(x + 1e-20);
/** RBJ band-pass (constant 0 dB peak), applied forward. */
function bandpass(x: Float32Array, sr: number, f0: number, q: number) { const w = 2 * Math.PI * f0 / sr, al = Math.sin(w) / (2 * q), c = Math.cos(w), a0 = 1 + al; const b0 = al / a0, b2 = -al / a0, a1 = -2 * c / a0, a2 = (1 - al) / a0; const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = b0 * x[i] + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; } return y; }
/** Mid-band T20 x 3 (500 Hz-2 kHz, the usual way to quote a hall's RT) from the Schroeder integral after `t0`. */
function t20(L0: Float32Array, R0: Float32Array, sr: number, t0: number) {
  const mid = (x: Float32Array) => bandpass(bandpass(x, sr, 1000, 0.7), sr, 1000, 0.7), L = mid(L0), R = mid(R0);
  const a = Math.round(t0 * sr), n = L.length - a, e = new Float64Array(n); for (let i = 0; i < n; i++) e[i] = L[a + i] ** 2 + R[a + i] ** 2;
  const sch = new Float64Array(n); let acc = 0; for (let i = n - 1; i >= 0; i--) { acc += e[i]; sch[i] = acc; }
  const s0 = sch[0]; let i5 = -1, i25 = -1; for (let i = 0; i < n; i++) { const d = db(sch[i] / s0); if (i5 < 0 && d <= -5) i5 = i; if (i25 < 0 && d <= -25) { i25 = i; break; } }
  return i5 >= 0 && i25 > i5 ? 3 * (i25 - i5) / sr : NaN;
}
const rmsDb = (L: Float32Array, R: Float32Array) => { let s = 0; for (let i = 0; i < L.length; i++) s += L[i] * L[i] + R[i] * R[i]; return db(s / (2 * L.length)); };
function writeWav16(path: string, L: number[], R: number[], sr: number) {
  const n = L.length, buf = Buffer.alloc(44 + n * 4); buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 4, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(sr, 24); buf.writeUInt32LE(sr * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) { buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(L[i] * 32767))), 44 + i * 4); buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(R[i] * 32767))), 46 + i * 4); }
  writeFileSync(path, buf);
}

async function main() {
  const server = await createServer({ server: { port: 5241, host: '127.0.0.1', hmr: false, watch: { ignored: ['**/*'] } }, logLevel: 'error' }); await server.listen();
  const b = await chromium.launch(); page = await b.newPage(); await page.goto('http://127.0.0.1:5241/?audio=offline'); await page.waitForFunction(() => (window as any).__T74AUDIO?.ready);
  console.log('A. the rooms\' tails (one marble footstep 10 m off at 3 a.m., alone)');
  const step = [{ t: 2, play: 'step:granite', offset: [10, 0], params: { intensity: 1 } }]; // 10 m off: the hall's own steps are 3-30 m away
  const tails: Record<string, number> = {};
  for (const [name, o] of [['concourse', { interior: 'station', interiorId: CONC }], ['waiting room', { interior: 'station', interiorId: WAIT }], ['street outside', {}]] as const) {
    const r = await render({ ...o, clockAt: 180, only: '^step', events: step }, 9); tails[name] = t20(r.L, r.R, r.sr, 2.05);
    console.log(`  ${name.padEnd(15)} T20 ${tails[name].toFixed(2)} s`);
  }
  if (!(tails.concourse > 4)) fail(`concourse tail ${tails.concourse.toFixed(2)} s (want > 4)`); if (!(tails['waiting room'] >= 2 && tails['waiting room'] <= 4)) fail(`waiting room tail ${tails['waiting room'].toFixed(2)} s (want 2-4)`);
  if (!(tails.concourse > tails['waiting room'] && tails['waiting room'] > tails['street outside'] && tails['street outside'] < 1.5)) fail('tails out of order (concourse > waiting room > street < 1.5 s)');
  console.log('B. the terminal\'s day (40 s in the concourse)');
  const day: Record<string, { crowd: number; steps: number; casc: number; pa: number }> = {};
  for (const [label, min] of [['8:30 a.m.', 510], ['noon', 720], ['5:40 p.m.', 1060], ['11:30 p.m.', 1410], ['3 a.m. (closed)', 180]] as const) {
    const r = await render({ interior: 'station', interiorId: CONC, clockAt: min, only: '^gc\\.crowd' }, 40); const g = r.stats.grandCentral ?? {};
    day[label] = { crowd: rmsDb(r.L, r.R), steps: g.steps ?? 0, casc: g.boardCascades ?? 0, pa: g.announcements ?? 0 };
    console.log(`  ${label.padEnd(16)} crowd bed ${day[label].crowd.toFixed(1).padStart(6)} dB, footsteps ${String(day[label].steps).padStart(4)}, board cascades ${day[label].casc}, PA ${day[label].pa}`);
  }
  const d = day; if (!(d['5:40 p.m.'].crowd > d['noon'].crowd && d['noon'].crowd > d['11:30 p.m.'].crowd)) fail('crowd not rush > noon > late');
  if (!(d['5:40 p.m.'].steps > d['11:30 p.m.'].steps)) fail('footsteps not more at the rush'); if (d['3 a.m. (closed)'].steps || d['3 a.m. (closed)'].crowd > -100) fail('the closed terminal is not silent');
  console.log('C. the waiting room at 5:40 p.m.');
  const wr = await render({ interior: 'station', interiorId: WAIT, clockAt: 1060 }, 30), cr = await render({ interior: 'station', interiorId: CONC, clockAt: 1060 }, 30);
  const lw = rmsDb(wr.L, wr.R), lc = rmsDb(cr.L, cr.R); console.log(`  waiting room ${lw.toFixed(1)} dB vs concourse ${lc.toFixed(1)} dB (${(lw - lc).toFixed(1)}); room ${wr.stats.grandCentral?.room}`);
  if (!(lw < lc - 3)) fail('the waiting room is not quieter than the concourse by 3 dB');
  console.log('D. the PA speaks narrative\'s copy, rendered (not the placeholder voice)');
  { const r = await render({ interior: 'station', interiorId: CONC, clockAt: 1060 }, 60); const g = r.stats.grandCentral ?? {}, dl = r.stats.dialogue ?? {};
    console.log(`  60 s at 5:40 p.m.: ${g.announcements} announcement(s); speech rendered ${dl.rendered ?? 0}, placeholder ${dl.placeholder ?? 0}`);
    if (!(g.announcements >= 1)) fail('no announcement in 60 s'); if ((dl.placeholder ?? 0) > 0 || (dl.rendered ?? 0) < g.announcements) fail('an announcement fell back to the placeholder voice'); }
  // Clips: the concourse at the rush (full mix), the waiting room, the concourse late.
  const L: number[] = [], R: number[] = []; const key: string[] = ['Grand Central (interiors Phase 2). Full mix, home theatre, High.', '']; let t = 0, sr = 48000;
  for (const [label, o, s] of [['Main Concourse, 5:40 p.m. (the rush)', { interior: 'station', interiorId: CONC, clockAt: 1060 }, 24], ['Main waiting room, 5:40 p.m.', { interior: 'station', interiorId: WAIT, clockAt: 1060 }, 16], ['Main Concourse, 11:30 p.m.', { interior: 'station', interiorId: CONC, clockAt: 1410 }, 16]] as const) {
    const r = await render(o, s); sr = r.sr; for (let i = 0; i < r.L.length; i++) { L.push(r.L[i]); R.push(r.R[i]); } for (let i = 0; i < Math.round(0.8 * sr); i++) { L.push(0); R.push(0); }
    key.push(`${t.toFixed(1).padStart(5)} s  ${label}`); t += s + 0.8;
  }
  mkdirSync('shots/audio', { recursive: true }); const wav = join(tmpdir(), 'gc.wav'); writeWav16(wav, L, R, sr);
  spawnSync(ffmpegPath as unknown as string, ['-y', '-loglevel', 'error', '-i', wav, '-c:a', 'libopus', '-b:a', '128k', 'shots/audio/grand_central.ogg']); rmSync(wav);
  writeFileSync('shots/audio/grand_central_key.txt', key.join('\n') + '\n');
  await b.close(); await server.close(); console.log(fails ? `grand central check FAILED (${fails})` : 'grand central check passed'); process.exit(fails ? 1 : 0);
}
void main();
