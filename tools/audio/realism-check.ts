/**
 * The CC0 field-recording layer, measured (headless Chromium through AudioSystem, like the other checks):
 *  A. Licence gate: every shipped recording is CC0 with its source logged (tools/audio/licence-check.ts).
 *  B. Distant-traffic wash: the wash plus the roar it shares with has the roar-alone loudness (within 1 dB), and the
 *     wash is really in the mix (its share >= 25% of the bed's power).
 *  C. Birds: recordings replace ~70% of calls in the park at dawn; bird-stem loudness with recordings within 1.5 dB of
 *     synthesis-only (each family's level is matched to its synthesized family at first use; trims printed).
 *  D. Room air: under an SRO room tone, the recorded air sits 6-14 dB under the recipe and moves the room's loudness
 *     by <= 1.5 dB.
 *  E. Umbrella in the rain: the canopy is within -8..+2 dB of the rain bed around it; with recordings off the
 *     synthesis fallback (awning canvas) still answers the umbrella (rain bed louder than without it).
 *  F. A/B, full mix, five scenes (recordings on vs off): integrated loudness within 1 dB, true peak <= -1 dBTP both,
 *     no NaN; main-thread audio cost per frame printed.
 *  H. Rain by surface: each recording alone (weight 1.5) matches its synthesized surface alone (rainSolo) within 1 dB at
 *     rain 0.7 and within 1.5 dB at 0.3 and 1.0 (the loop's level follows the synthesis's slope); the recorded car roof
 *     matches the synthesized roof in the cabin; rain on the player's coat sits 6-14 dB under the rain bed.
 *  I. Birds by hour in Bryant Park (recorded species, 150 s each): dawn has cardinals and the chorus; noon has grackles,
 *     jays and crows and no cardinal chorus; 11:30 p.m. has only the mockingbird. Each new species' level trim printed.
 *  G. Blind A/B montage: shots/audio/realism_ab.ogg, 8 pairs (X then Y, order random); the key goes to
 *     shots/audio/realism_ab_key.txt (look after listening).
 *   npx tsx tools/audio/realism-check.ts        (PART=BC for some)
 */
import { createServer } from 'vite';
import { chromium, type Page } from 'playwright';
import { measure } from './loudness';
import { writeWav16 } from './wav';
import ffmpegPath from 'ffmpeg-static';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';

const want = (x: string) => !process.env.PART || process.env.PART.toUpperCase().includes(x);
let page: Page; let fails = 0; const fail = (m: string) => { fails++; console.log(`  FAIL: ${m}`); };
async function render(o: Record<string, unknown>, seconds: number, only?: string, events: unknown[] = []) {
  const res = await page.evaluate(([oo, s, on, ev]) => (window as any).__T74AUDIO.render((oo as any).scene ?? 'side_3am', { seconds: s, still: true, ...(on ? { only: on } : {}), events: ev, ...oo }), [o, seconds, only, events] as const);
  const buf = Buffer.from(res.pcm, 'base64'); const f = new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4); const n = f.length / 2, L = new Float32Array(n), R = new Float32Array(n);
  for (let i = 0; i < n; i++) { L[i] = f[i * 2]; R[i] = f[i * 2 + 1]; }
  return { L, R, sr: res.sr as number, res };
}
const cut = (r: { L: Float32Array; R: Float32Array; sr: number }, a: number) => ({ L: r.L.subarray(Math.round(a * r.sr)), R: r.R.subarray(Math.round(a * r.sr)), sr: r.sr });
const lufs = (r: { L: Float32Array; R: Float32Array; sr: number }, from = 2) => { const c = cut(r, from); return measure(c.L, c.R, c.sr); };
const pw = (db: number) => 10 ** (db / 10), db = (p: number) => 10 * Math.log10(p);
const HT = { profile: 'homeTheatre' };

async function main() {
  if (want('A')) { console.log('A. licence gate'); const r = spawnSync('npx', ['tsx', 'tools/audio/licence-check.ts'], { encoding: 'utf8' }); process.stdout.write(r.stdout.split('\n').map((l) => l && `  ${l}`).join('\n') + '\n'); if (r.status) fail('licence check'); }
  const server = await createServer({ server: { port: 5211, host: '127.0.0.1', hmr: false, watch: { ignored: ['**/*'] } }, logLevel: 'error' }); await server.listen();
  const b = await chromium.launch(); page = await b.newPage(); await page.goto('http://127.0.0.1:5211/?audio=offline');
  await page.waitForFunction(() => (window as any).__T74AUDIO?.ready);
  if (want('B')) {
    console.log('B. distant-traffic wash under the roar');
    for (const scene of ['side_3am', 'avenue_2pm']) {
      const off = lufs(await render({ scene, recordings: false, ...HT }, 14, '^bed\\.roar$')).integrated;
      const roar = lufs(await render({ scene, ...HT }, 14, '^bed\\.roar$')).integrated, wash = lufs(await render({ scene, ...HT }, 14, '^bed\\.wash$')).integrated;
      const both = db(pw(roar) + pw(wash)), share = pw(wash) / (pw(roar) + pw(wash));
      console.log(`  ${scene}: roar alone (synthesis only) ${off.toFixed(1)} LUFS; with recordings roar ${roar.toFixed(1)} + wash ${wash.toFixed(1)} = ${both.toFixed(1)} (wash ${(100 * share).toFixed(0)}% of the bed); level match: WASH_K x${(Math.sqrt(Math.max(1e-12, pw(off) - pw(roar)) / pw(wash))).toFixed(2)} for exact`);
      if (Math.abs(both - off) > 1) fail(`${scene}: roar+wash ${both.toFixed(1)} vs roar alone ${off.toFixed(1)} (> 1 dB)`); if (share < 0.25) fail(`${scene}: wash only ${(100 * share).toFixed(0)}% of the bed`);
    }
  }
  if (want('C')) {
    console.log('C. birds in Bryant Park at 5:45 a.m. (dawn chorus), 90 s');
    const on = await render({ scene: 'bryant_noon', clockAt: 345, ...HT }, 90, '^(rec\\.)?bird\\.'), off = await render({ scene: 'bryant_noon', clockAt: 345, recordings: false, ...HT }, 90, '^(rec\\.)?bird\\.');
    const st = on.res.realism, share = st.rec / Math.max(1, st.rec + st.synth), a = lufs(on).integrated, o = lufs(off).integrated;
    console.log(`  calls: ${st.rec} recorded, ${st.synth} synthesized (${(100 * share).toFixed(0)}% recorded); trims ${JSON.stringify(st.trims)} dB`);
    console.log(`  bird stem: recordings ${a.toFixed(1)} LUFS, synthesis only ${o.toFixed(1)} LUFS (${(a - o).toFixed(1)} dB)`);
    if (share < 0.55 || share > 0.85) fail(`recorded share ${(100 * share).toFixed(0)}% (want ~70%)`); if (Math.abs(a - o) > 1.5) fail(`bird stem moved ${(a - o).toFixed(1)} dB`);
    if (on.res.checks.nan) fail('NaN in the bird stem');
  }
  if (want('D')) {
    console.log('D. room air under an SRO room (recipe)');
    const recipe = lufs(await render({ scene: 'side_3am', interior: 'sro', ...HT }, 14, '^room\\.sro$')).integrated, air = lufs(await render({ scene: 'side_3am', interior: 'sro', ...HT }, 14, '^room\\.air$')).integrated;
    const allOn = lufs(await render({ scene: 'side_3am', interior: 'sro', ...HT }, 14, '^room\\.')).integrated, allOff = lufs(await render({ scene: 'side_3am', interior: 'sro', recordings: false, ...HT }, 14, '^room\\.')).integrated;
    console.log(`  recipe ${recipe.toFixed(1)} LUFS, recorded air ${air.toFixed(1)} LUFS (${(recipe - air).toFixed(1)} dB under); room with air ${allOn.toFixed(1)} vs without ${allOff.toFixed(1)}`);
    if (!(recipe - air >= 6 && recipe - air <= 14)) fail(`air ${(recipe - air).toFixed(1)} dB under the recipe (want 6-14)`); if (Math.abs(allOn - allOff) > 1.5) fail('room loudness moved > 1.5 dB');
  }
  if (want('E')) {
    console.log('E. an open umbrella in the rain (Eighth Ave, 11:15 p.m.)');
    const rain = lufs(await render({ scene: 'eighth_rain', umbrella: true, ...HT }, 14, '^bed\\.rain$')).integrated, umb = lufs(await render({ scene: 'eighth_rain', umbrella: true, ...HT }, 14, '^bed\\.umbrella$')).integrated;
    console.log(`  rain bed ${rain.toFixed(1)} LUFS, umbrella canopy ${umb.toFixed(1)} LUFS (${(umb - rain).toFixed(1)} dB)`);
    if (!(umb - rain >= -8 && umb - rain <= 2)) fail(`umbrella ${(umb - rain).toFixed(1)} dB re the rain (want -8..+2)`);
    // 22 s measured from 4 s (was 14 s from 2 s): once flaked at +0.8 dB near the 1 dB line in a busy suite run; the
    // longer, settled window averages more of the drop synthesis (2026-12-16).
    const fbOn = lufs(await render({ scene: 'eighth_rain', umbrella: true, recordings: false, ...HT }, 22, '^bed\\.rain$'), 4).integrated, fbOff = lufs(await render({ scene: 'eighth_rain', recordings: false, ...HT }, 22, '^bed\\.rain$'), 4).integrated;
    console.log(`  synthesis fallback: rain bed with umbrella ${fbOn.toFixed(1)} vs without ${fbOff.toFixed(1)} LUFS`); if (fbOn - fbOff < 1) fail('the synthesis fallback does not answer the umbrella');
  }
  if (want('H')) {
    console.log('H. rain by surface: recording vs synthesis, each alone');
    const lvl = async (o: Record<string, unknown>, only: string) => lufs(await render({ scene: 'side_3am', ...HT, ...o }, 8, only)).integrated;
    for (const sfc of ['pavement', 'puddle', 'metal', 'canvas']) {
      const row: string[] = []; let k07 = 0;
      for (const rn of [0.3, 0.7, 1.0]) {
        const syn = await lvl({ rain: [[0, rn]], rainSolo: sfc }, '^bed\\.rain$'), rec = await lvl({ rain: [[0, rn]], rainRecSolo: sfc }, `^bed\\.rrain\\.${sfc}$`);
        row.push(`${rn}: synth ${syn.toFixed(1)} / rec ${rec.toFixed(1)}`); if (rn === 0.7) k07 = syn - rec;
        if (Math.abs(syn - rec) > (rn === 0.7 ? 1 : 1.5)) fail(`${sfc} at ${rn}: recording ${(rec - syn).toFixed(1)} dB re synthesis`);
      }
      console.log(`  ${sfc.padEnd(9)} ${row.join(' | ')} LUFS; RAIN_K x${(10 ** (k07 / 20)).toFixed(2)} for exact`);
    }
    const drive = { profile: 'v8_small', cabin: true, keys: [[0, 700, 0.15, 0], [9, 700, 0.15, 0]] };
    const syn = await lvl({ rain: [[0, 0.7]], drive, recordings: false }, '^cabin\\.rain$'), rec = await lvl({ rain: [[0, 0.7]], drive, rainRecSolo: 'roof' }, '^cabin\\.rrain$');
    console.log(`  car roof  synth ${syn.toFixed(1)} / rec ${rec.toFixed(1)} LUFS; RAIN_K.roof x${(10 ** ((syn - rec) / 20)).toFixed(2)} for exact`); if (Math.abs(syn - rec) > 1) fail(`car roof: recording ${(rec - syn).toFixed(1)} dB re synthesis`);
    const bed = await lvl({ scene: 'eighth_rain' }, '^bed\\.rain$'), cloth = await lvl({ scene: 'eighth_rain' }, '^bed\\.cloth$');
    console.log(`  rain on the coat ${cloth.toFixed(1)} LUFS vs the rain bed ${bed.toFixed(1)} (${(cloth - bed).toFixed(1)} dB)`); if (!(bed - cloth >= 6 && bed - cloth <= 14)) fail(`coat ${(cloth - bed).toFixed(1)} dB re the rain bed (want -14..-6)`);
  }
  if (want('I')) {
    console.log('I. birds by hour, Bryant Park (recorded species), 150 s each');
    const by: Record<string, Record<string, number>> = {};
    for (const [lab, min] of [['5:30', 330], ['12:00', 720], ['23:30', 1410]] as const) {
      const r = await render({ scene: 'bryant_noon', clockAt: min, ...HT }, 150, '^(rec\\.)?bird\\.');
      const c: Record<string, number> = {}; for (const [k, v] of Object.entries(r.res.plays as Record<string, number>)) if (/bird\./.test(k)) c[k.replace(/^rec\.bird\.|^bird\./, (m) => m.startsWith('rec') ? '' : 'synth:')] = v as number;
      by[lab] = c; console.log(`  ${lab.padEnd(5)} ${Object.entries(c).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ')}`);
      if (r.res.checks.nan) fail(`${lab}: NaN`);
      if (lab === '23:30') console.log(`        trims (dB re the reference synthesized bird): ${JSON.stringify(r.res.realism.trims)}`);
    }
    const n = (lab: string, k: string) => by[lab][k] ?? 0;
    if (!(n('5:30', 'cardinal') >= 3)) fail('no cardinals in the dawn chorus'); if (!(n('12:00', 'grackle') + n('12:00', 'jay') + n('12:00', 'crow') >= 3)) fail('no grackles/jays/crows at noon');
    if (n('12:00', 'cardinal') > n('5:30', 'cardinal') / 2) fail('cardinals as busy at noon as at dawn');
    const night = Object.entries(by['23:30']).filter(([k]) => k !== 'mockingbird').reduce((s2, [, v]) => s2 + v, 0); if (night > 0) fail(`${night} non-mockingbird calls at 11:30 p.m.`); if (!(n('23:30', 'mockingbird') >= 1)) fail('no mockingbird at night');
  }
  const pairs: { name: string; a: ReturnType<typeof cut>; b: ReturnType<typeof cut> }[] = [];
  if (want('F') || want('G')) {
    console.log('F. A/B, full mix (mobile profile), recordings on vs off');
    const scenes: [string, Record<string, unknown>][] = [['herald_rush', {}], ['side_3am', {}], ['bryant_noon', { clockAt: 345 }], ['eighth_rain', { umbrella: true }], ['side_3am', { interior: 'sro' }], ['bryant_edge', {}], ['garment_dawn', {}], ['deuce_night', {}]];
    for (const [scene, extra] of scenes) {
      const on = await render({ scene, ...extra }, 30), off = await render({ scene, recordings: false, ...extra }, 30); const a = lufs(on), o = lufs(off);
      const label = `${scene}${extra.interior ? ' (inside)' : extra.umbrella ? ' (umbrella)' : extra.clockAt ? ' (dawn)' : ''}`;
      console.log(`  ${label.padEnd(26)} on ${a.integrated.toFixed(2)} LUFS TP ${a.truePeak.toFixed(1)} | off ${o.integrated.toFixed(2)} TP ${o.truePeak.toFixed(1)} | ${(a.integrated - o.integrated).toFixed(2)} dB; main thread mean ${on.res.timing.mean.toFixed(3)} ms, p95 ${on.res.timing.p95.toFixed(3)} ms (off: ${off.res.timing.mean.toFixed(3)})`);
      if (Math.abs(a.integrated - o.integrated) > 1) fail(`${label}: ${(a.integrated - o.integrated).toFixed(2)} dB`); if (a.truePeak > -1 || o.truePeak > -1) fail(`${label}: true peak over -1 dBTP`);
      if (on.res.checks.nan) fail(`${label}: NaN`);
      pairs.push({ name: label, a: cut(on, 8), b: cut(off, 8) });
    }
  }
  if (want('G') && pairs.length) {
    console.log('G. blind A/B montage');
    const sr = pairs[0].a.sr, seg = 10, gap = Math.round(sr * 0.8), beep = Math.round(sr * 0.15); const key: string[] = []; const L: number[] = [], R: number[] = [];
    const push = (x: { L: Float32Array; R: Float32Array }) => { const n = Math.min(x.L.length, seg * sr), fl = Math.round(sr * 0.05); for (let i = 0; i < n; i++) { const g = Math.min(1, i / fl, (n - i) / fl); L.push(x.L[i] * g); R.push(x.R[i] * g); } };
    const sil = (n: number, tone = 0) => { for (let i = 0; i < n; i++) { const v = tone && i < beep ? 0.1 * Math.sin(2 * Math.PI * tone * i / sr) : 0; L.push(v); R.push(v); } };
    let seed = Date.now() % 9973;
    pairs.forEach((p, i) => { seed = (seed * 16807) % 2147483647; const swap = seed % 2 === 1; key.push(`${i + 1}. ${p.name}: X = ${swap ? 'synthesis only' : 'with recordings'}, Y = ${swap ? 'with recordings' : 'synthesis only'}`); sil(gap, 660); push(swap ? p.b : p.a); sil(gap, 990); push(swap ? p.a : p.b); });
    mkdirSync('shots/audio', { recursive: true }); const wav = join(tmpdir(), 'realism_ab.wav'); writeWav16(wav, Float32Array.from(L), Float32Array.from(R), sr);
    spawnSync(ffmpegPath as unknown as string, ['-y', '-loglevel', 'error', '-i', wav, '-c:a', 'libopus', '-b:a', '128k', 'shots/audio/realism_ab.ogg']); rmSync(wav);
    writeFileSync('shots/audio/realism_ab_key.txt', `Blind A/B (each pair: a low beep, X, a high beep, Y). Key:\n${key.join('\n')}\n`);
    console.log(`  shots/audio/realism_ab.ogg (${pairs.length} pairs, ${(L.length / sr).toFixed(0)} s); key in shots/audio/realism_ab_key.txt`);
  }
  await b.close(); await server.close();
  console.log(fails ? `realism check FAILED (${fails})` : 'realism check passed'); process.exit(fails ? 1 : 0);
}
void main();
