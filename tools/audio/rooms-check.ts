/**
 * Hero interior room tones (oversight 2026-12-03), measured through AudioSystem in headless Chromium:
 *  A. Each hero room, listener inside (blend 1), 20 s, the room alone (^room\. and its events): loudness in a quiet-room
 *     range (home-theatre -48..-22 LUFS), true peak <= -1 dBTP, no NaN.
 *  B. Distinct: every pair differs by >= 2 dB (octave-band profile RMS distance + half the level difference).
 *     Both seasons: 15 January (steam heat) and 21 June (box fans), each compared within its season.
 *  D. Distinct in time: the modulation spectrum (how each of three bands, ~250 Hz / 1 kHz / 4 kHz, fluctuates at
 *     0.5-2, 2-8 and 8-32 Hz: knocks and beeps vs talk vs typing vs steady fans), every pair >= 2 dB apart (RMS over the
 *     9 values). Rooms here differ mostly in time, which the long-term octave profile (B) can't see.
 *  C. Signatures fire: monitor beeps in the ER, radiator knocks at the Corwin in January (and none in June: the heat is off), the projector/film in the auditorium,
 *     the teletype at the precinct desk, coins at the bank (event counts from the voice log).
 *  E. The story's first rooms (hotel lobby, loft, bars, lunch counter, cafeteria) with nobody in them, at work and full:
 *     nobody: no talk, no till, no typing, no machines, only the building; people: talk within 12 dB over the empty room's
 *     tone or more, and a scene line stays clear (index >= 0.6, as mix-check). Clip: shots/audio/story_rooms.ogg.
 *   npx tsx tools/audio/rooms-check.ts            (PART=E for the last alone)
 * Writes shots/audio/hero_rooms.ogg (5 s of each, in order) to listen to.
 */
import { createServer } from 'vite';
import { chromium, type Page } from 'playwright';
import { measure, octaveBands } from './loudness';
import { Biquad } from '../../src/audio/worklets/dsp';
import { writeWav16 } from './wav';
import ffmpegPath from 'ffmpeg-static';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { mkdirSync, rmSync } from 'node:fs';

/** Modulation spectrum: for bands around 250 Hz, 1 kHz, 4 kHz, the envelope (10 ms RMS) normalised by its mean, its
 *  power at 0.5-2, 2-8 and 8-32 Hz, in dB (9 values). */
function modSpectrum(x: Float32Array, sr: number): number[] {
  const out: number[] = [], hop = Math.round(0.01 * sr);
  for (const fc of [250, 1000, 4000]) {
    const bp1 = new Biquad().set('bp', fc, 1.0, sr), bp2 = new Biquad().set('bp', fc, 1.0, sr); const env: number[] = [];
    let acc = 0, k = 0; for (let i = 0; i < x.length; i++) { const y = bp2.run(bp1.run(x[i])); acc += y * y; if (++k === hop) { env.push(Math.sqrt(acc / hop)); acc = 0; k = 0; } }
    const m = env.reduce((a, b) => a + b, 0) / env.length || 1e-9; const e = env.map((v) => v / m - 1); const N = e.length, fs = 100;
    for (const [lo, hi] of [[0.5, 2], [2, 8], [8, 32]]) { let pw = 0; for (let kk = Math.ceil(lo * N / fs); kk <= Math.floor(hi * N / fs); kk++) { let re = 0, im = 0; for (let n = 0; n < N; n++) { const a = -2 * Math.PI * kk * n / N; re += e[n] * Math.cos(a); im += e[n] * Math.sin(a); } pw += (re * re + im * im) / (N * N); } out.push(10 * Math.log10(pw + 1e-12)); }
  }
  return out;
}
const ROOMS: [string, string, RegExp | null][] = [
  ['interior.bank_branch', 'shop', /impact\.light/], ['interior.velvet_moon_lobby', 'cinema', null], ['interior.velvet_moon_auditorium', 'cinema', null],
  ['interior.pennington_er', 'hospital', /monitor\.beep/], ['interior.corwin_lobby', 'sro', /radiator\.knock/], ['interior.corwin_floor11', 'sro', /radiator\.knock/],
  ['interior.corwin_9f', 'home', null], ['interior.corwin_basement', 'sro', /radiator\.knock/], ['interior.station_house_desk', 'precinct', /teleprinter/],
];
/** SET=new: the rooms added on 30 December, among themselves. */
if (process.env.SET === 'new') ROOMS.splice(0, ROOMS.length, ...(['mcalpin_lobby', 'zelnicks', 'iron_gate', 'hanyang_house', 'kafeneio', 'lucky_quarter', 'seoul_star', 'kallis_salon', 'beauty_shop', 'abend_bail', 'taxi_bureau', 'marty_back_room', 'penn_south_delphine', 'varelas_apartment', 'lisle_conference', 'lisle_records', 'arden_back_stairs', 'pennsylvania_service', 'corwin_elevator_shaft', 'passage_33rd'].map((r) => [`interior.${r}`, 'shop', null] as [string, string, RegExp | null])));
const EVENTS = 'monitor|radiator|pa\\.|teleprinter|vendor\\.change|impact|step\\.|door|phone|ui\\.move|cart|drip|foley|paper|elevator|register|glass|food|billiard|keycut|fence';
let page: Page; let fails = 0; const fail = (m: string) => { fails++; console.log(`  FAIL: ${m}`); };
const STORY: [string, string, string, number, number][] = [['interior.corwin_lobby', 'sro', 'the Corwin, hotel lobby (M1, M2)', 1, 7], ['interior.feld_loft', 'loft', "Feld's loft (M4)", 8, 2], ['interior.arden_lobby', 'bar', 'the Arden bar (M6)', 2, 14], ['interior.shamrock_rail', 'bar', "the cops' bar (M7)", 2, 16], ['interior.royal_cafeteria', 'diner', 'the cafeteria (M9)', 4, 24], ['interior.herald_lunch_counter', 'diner', 'the lunch counter (M12)', 3, 14]];
const MADE = /^(register|vendor\.|ui\.|impact\.|glass|keycut|paper|foley|billiard|fence|cart|step\.)/;
/** Speech over the rest, octave bands weighted as the Speech Intelligibility Index does (mix-check.ts). */
function speechIndex(sp: Float32Array, rest: Float32Array, sr: number) {
  const w = Math.round(0.05 * sr), on: number[] = []; let top = 0; for (let i = 0; i + w <= sp.length; i += w) { let e = 0; for (let k = i; k < i + w; k++) e += sp[k] * sp[k]; on.push(e); top = Math.max(top, e); } let idx = 0, tot = 0;
  for (const [fc, wt] of [[250, 0.0617], [500, 0.1671], [1000, 0.2373], [2000, 0.2648], [4000, 0.2142]]) { const a = new Biquad().set('bp', fc, 1.41, sr), b = new Biquad().set('bp', fc, 1.41, sr); let s = 1e-12, n = 1e-12; for (let i = 0; i < on.length * w; i++) { const x = a.run(sp[i]), y = b.run(rest[i]); if (on[(i / w) | 0] > top * 10 ** -2.5) { s += x * x; n += y * y; } } idx += wt * Math.max(0, Math.min(1, (10 * Math.log10(s / n) + 15) / 30)); tot += wt; }
  return idx / tot;
}
async function storyRooms() {
  console.log('E. the story\'s first rooms: empty, and with their people (June, home-theatre profile, 24 s)'); const cl: number[] = [], cr: number[] = []; let sr = 48000;
  const LINE = [{ t: 14, play: "line:char.teddy_arce|I kept quiet and lost a badge. You talked and kept yours. So. It's a job.|dry" }];
  for (const [id, kind, name, staff, folk] of STORY) {
    const occ = (s: number, f: number) => [...Array.from({ length: s }, (_, i) => ['staff_x', 4 + (i % 3), -2 + i * 0.9, 0]), ...Array.from({ length: f }, (_, i) => ['public_x', 2 + (i * 1.7) % 7, -4 + (i * 2.3) % 8, i % 6 === 5 ? 1.1 : 0])];
    const run = async (o: unknown[], only: string) => { const q = await page.evaluate(([i, k, oc, on, ev]) => (window as any).__T74AUDIO.render('side_3am', { seconds: 24, still: true, interior: k, interiorId: i, occupants: oc, only: on, events: ev, clockAt: 1260, date: '1974-06-21', content: true, profile: 'homeTheatre' }), [id, kind, o, only, LINE] as const); const b = Buffer.from(q.pcm, 'base64'), f = new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4), n = f.length / 2, l = new Float32Array(n), r = new Float32Array(n); for (let i = 0; i < n; i++) { l[i] = f[2 * i]; r[i] = f[2 * i + 1]; } sr = q.sr; return { l, r, plays: q.plays as Record<string, number> }; };
    const rest = '^(?!dlg\\.|traffic|bed\\.|siren|horn|em\\.|veh)', none = await run([], rest), full = await run(occ(staff, folk), rest), say = await run(occ(staff, folk), '^dlg\\.');
    const lv = (x: typeof none) => measure(x.l.slice(3 * sr), x.r.slice(3 * sr), sr).integrated, made = (x: typeof none) => Object.entries(x.plays).filter(([k]) => MADE.test(k)).map(([k, v]) => `${k} ${v}`), c = (x: Float32Array) => x.slice(14 * sr, 20 * sr), idx = speechIndex(c(say.l), c(full.l), sr);
    console.log(`  ${name.padEnd(34)} empty ${lv(none).toFixed(1)} LUFS, ${staff} staff and ${folk} others ${lv(full).toFixed(1)}; speech index ${idx.toFixed(2)}; people's sounds: ${made(full).join(', ') || 'none'}`);
    if (made(none).length) fail(`${name}: ${made(none).join(', ')} with nobody there`); if (!(lv(full) > lv(none) + 1)) fail(`${name}: no fuller with people`); if (idx < 0.6) fail(`${name}: speech index ${idx.toFixed(2)}`); if (lv(full) > -22) fail(`${name}: too loud`);
    const both = await run(occ(staff, folk), '^(?!traffic|bed\\.|siren|horn|em\\.|veh)'); for (let i = 12 * sr; i < 20 * sr; i++) { const g = Math.min(1, (i - 12 * sr) / (0.2 * sr), (20 * sr - i) / (0.2 * sr)); cl.push(both.l[i] * g); cr.push(both.r[i] * g); } for (let i = 0; i < 0.5 * sr; i++) { cl.push(0); cr.push(0); }
  }
  const w = join(tmpdir(), 'story_rooms.wav'); writeWav16(w, Float32Array.from(cl), Float32Array.from(cr), sr); mkdirSync('shots/audio', { recursive: true }); spawnSync(ffmpegPath as unknown as string, ['-loglevel', 'error', '-y', '-i', w, '-c:a', 'libopus', '-b:a', '112k', 'shots/audio/story_rooms.ogg']); rmSync(w);
}
async function main() {
  const server = await createServer({ server: { port: +(process.env.PORT ?? 5215), host: '127.0.0.1', hmr: false, watch: { ignored: ['**/*'] } }, logLevel: 'error' }); await server.listen();
  const b = await chromium.launch(); page = await b.newPage(); await page.goto(`http://127.0.0.1:${process.env.PORT ?? 5215}/?audio=offline`); await page.waitForFunction(() => (window as any).__T74AUDIO?.ready);
  const L: number[] = [], R: number[] = []; let sr = 48000;
  if ((!process.env.PART && !process.env.DATE && !process.env.SET) || process.env.PART?.includes('E')) await storyRooms();
  if (!process.env.PART) for (const date of process.env.DATE ? [process.env.DATE] : ['1974-01-15', '1974-06-21']) {
  const rows: { id: string; lvl: number; p: number[]; mod: number[] }[] = []; const summer = date.includes('-06-');
  console.log(`A/C. hero rooms, 20 s each, inside (home-theatre profile), ${date}`);
  for (const [id, kind, sig0] of ROOMS) {
    const sig = summer && sig0?.source.includes('radiator') ? null : sig0;
    const res = await page.evaluate(([i, k, ev, d, rec]) => (window as any).__T74AUDIO.render('side_3am', { seconds: 20, still: true, interior: k, interiorId: i, only: `^(room\\.|${ev})`, profile: 'homeTheatre', date: d, recordings: rec }), [id, kind, EVENTS, date, !process.env.NOREC] as const);
    sr = res.sr; const buf = Buffer.from(res.pcm, 'base64'); const f = new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4); const n = f.length / 2, l = new Float32Array(n), r = new Float32Array(n);
    for (let i = 0; i < n; i++) { l[i] = f[i * 2]; r[i] = f[i * 2 + 1]; }
    const a = Math.round(3 * sr), m = measure(l.subarray(a), r.subarray(a), sr), ob = octaveBands(l.subarray(a), r.subarray(a), sr), p = Object.values(ob).map((v) => v - m.integrated);
    const plays = res.plays as Record<string, number>; const hits = sig ? Object.entries(plays).filter(([k]) => sig.test(k)).reduce((s, [, v]) => s + v, 0) : -1;
    console.log(`  ${id.padEnd(34)} ${m.integrated.toFixed(1)} LUFS, TP ${m.truePeak.toFixed(1)}${sig ? `, ${sig.source}: ${hits}` : ''}`);
    if (!(m.integrated > -48 && m.integrated < -22)) fail(`${id}: ${m.integrated.toFixed(1)} LUFS outside -48..-22`); if (m.truePeak > -1) fail(`${id}: true peak ${m.truePeak.toFixed(1)}`); if (res.checks.nan) fail(`${id}: NaN`);
    if (sig && hits < 1) fail(`${id}: no ${sig.source} in 20 s`);
    const knocks = Object.entries(res.plays as Record<string, number>).filter(([k]) => /radiator/.test(k)).reduce((s2, [, v]) => s2 + v, 0); if (summer && knocks) fail(`${id}: ${knocks} radiator knocks in June`);
    { const M = new Float32Array(l.length - a); for (let i = 0; i < M.length; i++) M[i] = (l[a + i] + r[a + i]) / 2; rows.push({ id, lvl: m.integrated, p, mod: modSpectrum(M, sr) }); }
    for (let i = a; i < a + 5 * sr; i++) { const g = Math.min(1, (i - a) / (0.05 * sr), (a + 5 * sr - i) / (0.05 * sr)); L.push(l[i] * g); R.push(r[i] * g); } for (let i = 0; i < sr * 0.6; i++) { L.push(0); R.push(0); }
  }
  if (process.env.DBG) (await import('node:fs')).writeFileSync(`${process.env.DBG}/rooms_${date}.json`, JSON.stringify(rows));
  console.log(`B. distinct (octave profile + level), ${date}`);
  let worst = { d: 1e9, s: '' };
  for (let i = 0; i < rows.length; i++) for (let j = i + 1; j < rows.length; j++) { const d = Math.sqrt(rows[i].p.reduce((s, v, k) => s + (v - rows[j].p[k]) ** 2, 0) / rows[i].p.length) + 0.5 * Math.abs(rows[i].lvl - rows[j].lvl); if (d < worst.d) worst = { d, s: `${rows[i].id} / ${rows[j].id}` }; }
  const all: { d: number; s: string }[] = []; for (let i = 0; i < rows.length; i++) for (let j = i + 1; j < rows.length; j++) all.push({ d: Math.sqrt(rows[i].p.reduce((s, v, k) => s + (v - rows[j].p[k]) ** 2, 0) / rows[i].p.length) + 0.5 * Math.abs(rows[i].lvl - rows[j].lvl), s: `${rows[i].id.slice(9)}/${rows[j].id.slice(9)}` });
  console.log(`  next closest: ${all.sort((a, b) => a.d - b.d).slice(1, 4).map((x) => `${x.s} ${x.d.toFixed(1)}`).join(', ')}`);
  console.log(`  closest pair: ${worst.s}, ${worst.d.toFixed(1)} dB (pass >= 2)`); if (worst.d < 2) fail(`${date}: ${worst.s} too similar`);
  console.log(`D. distinct in time (modulation spectrum), ${date}`);
  { const md: { d: number; s: string }[] = []; for (let i = 0; i < rows.length; i++) for (let j = i + 1; j < rows.length; j++) md.push({ d: Math.sqrt(rows[i].mod.reduce((q, v, k) => q + (v - rows[j].mod[k]) ** 2, 0) / rows[i].mod.length), s: `${rows[i].id.slice(9)} / ${rows[j].id.slice(9)}` });
    md.sort((a, b) => a.d - b.d); console.log(`  closest: ${md.slice(0, 4).map((x) => `${x.s} ${x.d.toFixed(1)}`).join(', ')} dB (pass >= 2)`); if (md[0].d < 2) fail(`${date}: ${md[0].s} alike in time (${md[0].d.toFixed(1)} dB)`); }
  }
  mkdirSync('shots/audio', { recursive: true }); const wav = join(tmpdir(), 'hero_rooms.wav'); writeWav16(wav, Float32Array.from(L), Float32Array.from(R), sr);
  spawnSync(ffmpegPath as unknown as string, ['-y', '-loglevel', 'error', '-i', wav, '-c:a', 'libopus', '-b:a', '128k', 'shots/audio/hero_rooms.ogg']); rmSync(wav);
  await b.close(); await server.close(); console.log(fails ? `rooms check FAILED (${fails})` : 'rooms check passed'); process.exit(fails ? 1 : 0);
}
void main();
