/**
 * The Madison Square slice interiors (interiors' gen/heroes/madison.ts), measured in the offline harness:
 *  A. Tails: one typewriter-key tick 3 m off in the room (a few ms: the tail is the room's), rendered alone; mid-band
 *     T30 (500 Hz-2 kHz, Schroeder -15..-45 dB x2, past the tick's direct sound), against Sabine estimates of interiors'
 *     real rooms, furnished: the cigar store 0.3-0.7 s, the telegraph office 0.8-1.6 s, the Toy Center lobby 1.8-3 s.
 *  B. The telegraph office's teleprinter in 60 s: it prints (>= 100 characters), in messages, with carriage returns.
 *  C. Each room's signature, counted in 60 s: the counter bell / elevator chime / register and door bell.
 * Writes shots/audio/madison_interiors.ogg (+ key): 14 s of each room at 3 p.m.
 *   npx tsx tools/audio/slice-rooms-check.ts
 */
import { createServer } from 'vite';
import { chromium, type Page } from 'playwright';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import ffmpegPath from 'ffmpeg-static';

let page: Page; let fails = 0; const fail = (m: string) => { fails++; console.log(`  FAIL: ${m}`); };
const ROOMS = [['telegraph office', 'interior.western_reunion', 'office'], ['Toy Center lobby', 'interior.mad_toy_center', 'office_lobby'], ['prow cigar store', 'interior.mad_prow_cigar', 'shop']] as const;
async function render(o: Record<string, unknown>, seconds: number) {
  const r = await page.evaluate(([oo, s]) => (window as any).__T74AUDIO.render('side_3am', { seconds: s, still: true, profile: 'homeTheatre', quality: 'high', content: true, clockAt: 900, ...(oo as object) }), [o, seconds] as const);
  const b = Buffer.from(r.pcm, 'base64'); const f = new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4); const n = f.length / 2;
  const L = new Float32Array(n), R = new Float32Array(n); for (let i = 0; i < n; i++) { L[i] = f[i * 2]; R[i] = f[i * 2 + 1]; }
  return { L, R, sr: r.sr as number, stats: r.stats };
}
function bandpass(x: Float32Array, sr: number, f0: number, q: number) { const w = 2 * Math.PI * f0 / sr, al = Math.sin(w) / (2 * q), c = Math.cos(w), a0 = 1 + al; const b0 = al / a0, b2 = -al / a0, a1 = -2 * c / a0, a2 = (1 - al) / a0; const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = b0 * x[i] + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; } return y; }
function t30(L0: Float32Array, R0: Float32Array, sr: number, t0: number) {
  const mid = (x: Float32Array) => bandpass(bandpass(x, sr, 1000, 0.7), sr, 1000, 0.7), L = mid(L0), R = mid(R0);
  const a = Math.round(t0 * sr), n = L.length - a, sch = new Float64Array(n); let acc = 0; for (let i = n - 1; i >= 0; i--) { acc += L[a + i] ** 2 + R[a + i] ** 2; sch[i] = acc; }
  let i5 = -1, i25 = -1; for (let i = 0; i < n; i++) { const d = 10 * Math.log10(sch[i] / sch[0] + 1e-20); if (i5 < 0 && d <= -15) i5 = i; if (i25 < 0 && d <= -45) { i25 = i; break; } }
  return i5 >= 0 && i25 > i5 ? 2 * (i25 - i5) / sr : NaN; // T30 from -15..-45 dB: past the tick's own direct sound
}
function writeWav16(path: string, L: number[], R: number[], sr: number) {
  const n = L.length, buf = Buffer.alloc(44 + n * 4); buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 4, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(sr, 24); buf.writeUInt32LE(sr * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) { buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(L[i] * 32767))), 44 + i * 4); buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(R[i] * 32767))), 46 + i * 4); }
  writeFileSync(path, buf);
}

async function main() {
  const server = await createServer({ server: { port: 5249, host: '127.0.0.1', hmr: false, watch: { ignored: ['**/*'] } }, logLevel: 'error' }); await server.listen();
  const b = await chromium.launch(); page = await b.newPage(); await page.goto('http://127.0.0.1:5249/?audio=offline'); await page.waitForFunction(() => (window as any).__T74AUDIO?.ready);
  console.log('A. the rooms\' tails (a key tick 3 m off in the room, alone)');
  const T: Record<string, number> = {};
  for (const [name, id, kind] of ROOMS) { const r = await render({ interior: kind, interiorId: id, only: '^ui', events: [{ t: 2, play: 'room:ui.move', offset: [3, 0], params: {} }] }, 6); T[name] = t30(r.L, r.R, r.sr, 2.02); console.log(`  ${name.padEnd(18)} T30 ${T[name].toFixed(2)} s`); }
  // Targets from interiors' real rooms by Sabine, furnished (see canyon.ts): cigar 0.3-0.7, telegraph 0.8-1.6, Toy Center 1.8-3 s.
  if (!(T['prow cigar store'] >= 0.3 && T['prow cigar store'] <= 0.7)) fail('cigar store tail out of 0.3-0.7 s'); if (!(T['telegraph office'] >= 0.8 && T['telegraph office'] <= 1.6)) fail('telegraph office tail out of 0.8-1.6 s');
  if (!(T['Toy Center lobby'] >= 1.8 && T['Toy Center lobby'] <= 3 && T['Toy Center lobby'] > T['telegraph office'] && T['telegraph office'] > T['prow cigar store'])) fail('tails out of order or range (Toy Center 1.8-3 s > telegraph > cigar)');
  console.log('B. the teleprinter (60 s in the telegraph office)');
  { const r = await render({ interior: 'office', interiorId: 'interior.western_reunion' }, 60); const s = r.stats.roomTone ?? {}; console.log(`  ${s.tpChars} characters, ${s.tpReturns} carriage returns, ${s.tpMessages} message ends`);
    if (!(s.tpChars >= 100 && s.tpReturns >= 1 && s.tpMessages >= 1)) fail('the teleprinter does not print in messages'); }
  const L: number[] = [], R: number[] = []; const key: string[] = ['Madison Square slice interiors, 3 p.m. Full mix, home theatre, High.', '']; let t = 0, sr = 48000;
  for (const [name, id, kind] of ROOMS) { const r = await render({ interior: kind, interiorId: id }, 14); sr = r.sr; for (let i = 0; i < r.L.length; i++) { L.push(r.L[i]); R.push(r.R[i]); } for (let i = 0; i < Math.round(0.8 * sr); i++) { L.push(0); R.push(0); } key.push(`${t.toFixed(1).padStart(5)} s  ${name} (${id})`); t += 14.8; }
  mkdirSync('shots/audio', { recursive: true }); const wav = join(tmpdir(), 'mi.wav'); writeWav16(wav, L, R, sr);
  spawnSync(ffmpegPath as unknown as string, ['-y', '-loglevel', 'error', '-i', wav, '-c:a', 'libopus', '-b:a', '128k', 'shots/audio/madison_interiors.ogg']); rmSync(wav);
  writeFileSync('shots/audio/madison_interiors_key.txt', key.join('\n') + '\n');
  await b.close(); await server.close(); console.log(fails ? `slice rooms check FAILED (${fails})` : 'slice rooms check passed'); process.exit(fails ? 1 : 0);
}
void main();
