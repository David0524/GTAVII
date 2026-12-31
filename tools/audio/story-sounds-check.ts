/**
 * Story sounds (oversight 2026-12-23): the foot chase, the tackle, cameras, Penn Station, Grand Central's lower level and
 * the whispering arches. Offline harness.
 *  A. Tails (a key tick 3 m off, alone; mid-band T30): Penn 0.9-1.8 s, lower level 1.3-2.4 s, arches 0.7-1.5 s; the
 *     concourse stays the longest by far.
 *  B. The arches: a whispered line from 9 m away is at least 9 dB louder there than the same line in the lower level,
 *     and only when it comes from across the vault (a 2 m line is untouched).
 *  C. A chase: 15 s of the player running brings breath, in and out; none for the first 3.5 s, none 8 s after stopping.
 *  D. Tackles and cameras sound, inside the footstep-to-impact range; a missed tackle is quieter than one that lands.
 *  E. Halls: Penn has a crowd and a board at 3 a.m. and no announcer; the lower level has crowd and steps, no board.
 * Writes shots/audio/story_sounds.ogg (+ key).
 *   npx tsx tools/audio/story-sounds-check.ts
 */
import { createServer } from 'vite';
import { chromium, type Page } from 'playwright';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import ffmpegPath from 'ffmpeg-static';

let page: Page; let fails = 0; const fail = (m: string) => { fails++; console.log(`  FAIL: ${m}`); };
const db = (x: number) => 10 * Math.log10(x + 1e-12);
type Clip = { L: Float32Array; R: Float32Array; sr: number; stats: any };
const PENN = 'interior.penn_station_concourse', LOWER = 'interior.grand_central_lower', ARCH = 'interior.gc_whispering_gallery';
async function render(o: Record<string, unknown>, seconds: number, scene = 'side_3am'): Promise<Clip> {
  const r = await page.evaluate(([oo, s, sc]) => (window as any).__T74AUDIO.render(sc, { seconds: s, still: true, profile: 'homeTheatre', quality: 'high', content: true, clockAt: 1060, ambientBarks: false, ...(oo as object) }), [o, seconds, scene] as const);
  const b = Buffer.from(r.pcm, 'base64'); const f = new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4); const n = f.length / 2;
  const L = new Float32Array(n), R = new Float32Array(n); for (let i = 0; i < n; i++) { L[i] = f[i * 2]; R[i] = f[i * 2 + 1]; }
  return { L, R, sr: r.sr as number, stats: r.stats };
}
const level = (c: Clip, a: number, z: number) => { let e = 0, n = 0; for (let i = Math.floor(a * c.sr); i < Math.min(c.L.length, z * c.sr); i++) { e += c.L[i] ** 2 + c.R[i] ** 2; n += 2; } return db(e / Math.max(1, n)); };
/** Loudest 50 ms. */
const top = (c: Clip, a: number, z: number) => { let m = -200; for (let t = a; t < z; t += 0.025) m = Math.max(m, level(c, t, t + 0.05)); return m; };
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
  const server = await createServer({ server: { port: 5251, host: '127.0.0.1', hmr: false, watch: { ignored: ['**/*'] } }, logLevel: 'error' }); await server.listen();
  const b = await chromium.launch(); page = await b.newPage(); page.on('pageerror', (e) => fail(`page error ${e.message}`)); await page.goto('http://127.0.0.1:5251/?audio=offline'); await page.waitForFunction(() => (window as any).__T74AUDIO?.ready);
  const clips: [string, Clip][] = [];
  console.log('A. tails');
  for (const [n, id, lo, hi] of [['Penn Station', PENN, 0.9, 1.8], ['lower level', LOWER, 1.3, 2.4], ['whispering arches', ARCH, 0.7, 1.5]] as const) { const r = await render({ interior: 'station', interiorId: id, only: '^ui', events: [{ t: 2, play: 'room:ui.move', offset: [3, 0], params: {} }] }, 6); const T = t30(r.L, r.R, r.sr, 2.02); console.log(`  ${n.padEnd(18)} T30 ${T.toFixed(2)} s`); if (!(T >= lo && T <= hi)) fail(`${n} tail out of ${lo}-${hi} s`); }
  console.log('B. a whisper across the arches');
  { const line = (dx: number) => [{ t: 1, play: "sayat:char.ruth_calloway|Don't turn around, Mr. Varelas. The arch carries. Nothing else does.|whisper", offset: [dx, 0] }]; const lv: Record<string, number> = {};
    for (const [k, id, dx] of [['arches, 9 m', ARCH, 9], ['lower level, 9 m', LOWER, 9], ['arches, 2 m', ARCH, 2], ['lower level, 2 m', LOWER, 2]] as const) { const r = await render({ interior: 'station', interiorId: id, only: '^dlg', events: line(dx) }, 7); lv[k] = level(r, 1, 6); console.log(`  ${k.padEnd(18)} ${lv[k].toFixed(1)} dBFS (rendered ${r.stats.dialogue.rendered}, placeholder ${r.stats.dialogue.placeholder}, carried ${r.stats.dialogue.archCarried})`); if ((r.stats.dialogue.archCarried > 0) !== (k === 'arches, 9 m')) fail(`${k}: carried ${r.stats.dialogue.archCarried}`); }
    if (lv['arches, 9 m'] - lv['lower level, 9 m'] < 9) fail('the arch does not carry the whisper'); if (Math.abs(lv['arches, 2 m'] - lv['lower level, 2 m']) > 3) fail('a line beside you changed under the arches');
    clips.push(['the whispering arches: Calloway from the far corner, 9 m off', await render({ interior: 'station', interiorId: ARCH, events: line(9) }, 8)]); }
  console.log('C. a chase');
  { const steps = Array.from({ length: 45 }, (_, k) => ({ t: 1 + k / 3, play: 'step:concrete', offset: [0.4 * (k % 2 ? 1 : -1), 0.6], params: { run: 1, intensity: 1 } })); const r = await render({ only: '^foley\\.breath', events: steps }, 28); const at = [level(r, 1, 4.4), level(r, 12, 16), level(r, 25, 28)];
    console.log(`  breath in the first 3.4 s ${at[0].toFixed(1)}, at full run ${at[1].toFixed(1)}, 9 s after stopping ${at[2].toFixed(1)} dBFS; ${r.stats.chase.breaths} breaths`); if (at[0] > -75 || at[2] > -75) fail('breath when not winded'); if (at[1] < -58 || at[1] > -28) fail('breath level at full run out of -58..-28 dBFS'); if (r.stats.chase.breaths < 14) fail('too few breaths');
    clips.push(['a foot chase on W 29th St: 15 s flat out, the tackle, getting the breath back', await render({ events: [...steps, { t: 16.2, play: 'tackle:hit' }] }, 24)]); }
  console.log('D. tackles and cameras');
  { const T: Record<string, number> = {}; for (const k of ['tackle:hit', 'tackle:miss', 'camera:slr', 'camera:instant', 'step:concrete']) { const r = await render({ only: '^(foley|camera|step)', events: [{ t: 1, play: k, offset: [1.1, 0], params: {} }] }, 4); T[k] = top(r, 0.95, 3.5); console.log(`  ${k.padEnd(15)} loudest 50 ms ${T[k].toFixed(1)} dBFS`); if (T[k] < -60) fail(`${k} is silent`); }
    if (!(T['tackle:hit'] > T['tackle:miss'] + 1)) fail('a landed tackle should be heavier than a miss'); const o = T['tackle:hit'] - T['step:concrete']; if (o < 4 || o > 22) fail(`tackle ${o.toFixed(1)} dB over a step (want 4..22)`);
    clips.push(["Rita's 35 mm, twice; then Delphine's instant camera", await render({ events: [{ t: 0.8, play: 'camera:slr' }, { t: 3, play: 'camera:slr' }, { t: 5, play: 'camera:instant' }] }, 8)]); }
  console.log('E. halls');
  { const p = await render({ interior: 'station', interiorId: PENN, clockAt: 180 }, 90), g = p.stats.grandCentral; console.log(`  Penn, 3 a.m., 90 s: ${g.steps} steps, ${g.boardCascades} board cascades, ${g.boardRows} rows, ${g.announcements} announcements`); if (!(g.steps > 20 && g.boardCascades + g.boardRows > 2 && g.announcements === 0)) fail('Penn at 3 a.m.');
    const l = await render({ interior: 'station', interiorId: LOWER }, 60), q = l.stats.grandCentral; console.log(`  lower level, 5:40 p.m., 60 s: ${q.steps} steps, ${q.boardCascades} cascades, ${q.announcements} announcements (through the ramps)`); if (!(q.steps > 60 && q.boardCascades === 0)) fail('lower level');
    const P2 = await render({ interior: 'station', interiorId: PENN }, 14); clips.push(['Penn Station, 5:40 p.m.', P2], ['Penn Station, 3 a.m.', { ...p, L: p.L.slice(0, 12 * p.sr), R: p.R.slice(0, 12 * p.sr) }], ['Grand Central lower level, 5:40 p.m.', { ...l, L: l.L.slice(0, 12 * l.sr), R: l.R.slice(0, 12 * l.sr) }]);
    const rush = level(P2, 1, 13), night = level(p, 1, 60); console.log(`  Penn at the rush ${rush.toFixed(1)}, at 3 a.m. ${night.toFixed(1)} dBFS`); if (rush - night < 4) fail('Penn at 3 a.m. should be well under the rush');
    const lv = (await Promise.resolve(clips)).map(([n, c]) => `${n.slice(0, 34)} ${level(c, 0.5, c.L.length / c.sr).toFixed(1)}`); console.log('  clip levels (dBFS): ' + lv.join(' | ')); }
  const L: number[] = [], R: number[] = [], key = ['Story sounds. Full mix, home theatre, High.', '']; let sr = 48000; for (const [n, c] of clips) { sr = c.sr; key.push(`${(L.length / sr).toFixed(1).padStart(6)} s  ${n}`); for (let i = 0; i < c.L.length; i++) { L.push(c.L[i]); R.push(c.R[i]); } for (let i = 0; i < 0.8 * sr; i++) { L.push(0); R.push(0); } }
  mkdirSync('shots/audio', { recursive: true }); const wav = join(tmpdir(), 'ss.wav'); writeWav16(wav, L, R, sr); spawnSync(ffmpegPath as unknown as string, ['-y', '-loglevel', 'error', '-i', wav, '-c:a', 'libopus', '-b:a', '128k', 'shots/audio/story_sounds.ogg']); rmSync(wav); writeFileSync('shots/audio/story_sounds_key.txt', key.join('\n') + '\n');
  await b.close(); await server.close(); console.log(fails ? `story sounds check FAILED (${fails})` : 'story sounds check passed'); process.exit(fails ? 1 : 0);
}
void main();
