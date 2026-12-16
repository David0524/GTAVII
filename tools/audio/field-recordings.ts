/**
 * CC0 field recordings for the realism layer, blended with the synthesis (which stays as the fallback).
 *   npx tsx tools/audio/field-recordings.ts --build <dir with the downloaded previews> [--only <family prefix>]
 * Every source is Creative Commons 0 (licence read on its own Freesound page; rows in docs/licenses/ASSETS.md and
 * checked by tools/audio/licence-check.ts). Freesound's HQ previews (128 kbit/s MP3) are used because originals need a
 * login. One-shots: each cut is a variant (high-passed, faded, RMS-normalised). Loops: one cut, its seam crossfaded.
 * Output: public/audio/rec/<family>.<k>.{webm,m4a} and public/audio/rec/rec.json (read by the bank: families 'rec.*').
 */
import ffmpegPath from 'ffmpeg-static';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Biquad } from '../../src/audio/worklets/dsp';
import { writeWavFloat } from './wav';
import { decode } from './engine-grains';

interface Src { family: string; group: string; kind: 'oneshot' | 'loop'; id: number; user: string; title: string; file: string; cuts: [number, number][]; hp?: number; lp?: number; note: string }
/** Filled from the survey (each page's licence read: CC0 1.0). */
export const SOURCES: Src[] = [
  // Birds of a 1974 New York June (house sparrow, rock pigeon, starling, robin, mourning dove): single calls, each a variant.
  { family: 'rec.bird.sparrow', group: 'park', kind: 'oneshot', id: 670176, user: 'freemaster2', title: 'House sparrows', file: '670176_334103-hq.mp3', cuts: [[11.18, 11.78], [6.84, 7.58], [1.16, 1.8], [0.28, 0.88], [9.74, 10.4], [8.76, 9.34]], hp: 1200, note: 'sparrows outside a flat' },
  { family: 'rec.bird.robin', group: 'park', kind: 'oneshot', id: 616969, user: 'TRP', title: '210504 American Robin, dawn song close, roof, urban residential', file: '616969_97550-hq.mp3', cuts: [[114.0, 114.54], [88.56, 89.28], [63.66, 64.28], [54.92, 55.56]], hp: 900, note: 'urban dawn song' },
  { family: 'rec.bird.robin', group: 'park', kind: 'oneshot', id: 616529, user: 'TRP', title: '120312 American Robin, early morning song, urban residential', file: '616529_97550-hq.mp3', cuts: [[20.98, 21.52], [8.62, 9.2]], hp: 900, note: 'urban morning song' },
  { family: 'rec.bird.dove', group: 'park', kind: 'oneshot', id: 456930, user: 'nathankwright', title: 'mourning_dove _2017-06-06.wav', file: '456930_5948823-hq.mp3', cuts: [[40.18, 41.38], [56.96, 58.8], [29.36, 30.48], [6.14, 7.84], [19.14, 20.96]], hp: 200, note: 'mourning dove coos' },
  { family: 'rec.bird.pigeon', group: 'park', kind: 'oneshot', id: 701282, user: '5ro4', title: 'pigeon walking and cooing.wav', file: '701282_1629501-hq.mp3', cuts: [[21.74, 22.44], [28.86, 29.92], [34.52, 35.76], [32.1, 33.1]], hp: 180, note: 'a pigeon cooing' },
  { family: 'rec.bird.pigeon', group: 'park', kind: 'oneshot', id: 811709, user: 'vhio', title: 'AMBNaut Rock pigeons nesting in an old dock building', file: '811709_15774433-hq.mp3', cuts: [[196.5, 197.02], [26.68, 27.16]], hp: 180, note: 'rock pigeons in a dock building' },
  { family: 'rec.bird.starling', group: 'park', kind: 'oneshot', id: 264487, user: 'ikayuka', title: 'starlings / sturnus vulgaris', file: '264487_1158384-hq.mp3', cuts: [[141.4, 141.8], [14.22, 14.86], [139.34, 139.66], [43.36, 43.84]], hp: 1200, note: 'starling calls' },
  // More species by hour (oversight priority 3): recorded only (no synthesized counterpart), each level-matched to the
  // nearest synthesized bird. Urban takes where they exist.
  { family: 'rec.bird.cardinal', group: 'park', kind: 'oneshot', id: 616883, user: 'TRP', title: '210218 Cardinal, song, top of tree, pretty close, noisy, roof, 77mel 9am.wav', file: '616883_97550-hq.mp3', cuts: [[78.34, 79.6], [68.04, 71.14], [74.38, 74.8], [82.42, 82.86]], hp: 1200, note: 'cardinal song from a rooftop' },
  { family: 'rec.bird.cardinal', group: 'park', kind: 'oneshot', id: 737543, user: 'itinerantmonk108', title: 'Northern Cardinal Closeup', file: '737543_2397507-hq.mp3', cuts: [[0.3, 0.9], [1.24, 1.94]], hp: 1200, note: 'cardinal close up' },
  { family: 'rec.bird.catbird', group: 'park', kind: 'oneshot', id: 567705, user: 'TRP', title: '200712 Grey Catbird, calls meows, noisy traffic, PEC 8am.flac', file: '567705_97550-hq.mp3', cuts: [[84.58, 85.28], [35.2, 35.96], [90.96, 91.88], [123.06, 123.76]], hp: 900, note: 'catbird mews over traffic' },
  { family: 'rec.bird.jay', group: 'park', kind: 'oneshot', id: 616879, user: 'TRP', title: '210208 Blue Jay, calls, pretty close, noisy urban, roof, 77mel 9am.wav', file: '616879_97550-hq.mp3', cuts: [[38.68, 39.38], [54.16, 54.9], [83.74, 84.48], [71.14, 71.86]], hp: 1200, note: 'blue jay calls, urban roof' },
  { family: 'rec.bird.jay', group: 'park', kind: 'oneshot', id: 616988, user: 'TRP', title: '210913 Blue Jay, calls many, close, urban backyard, TORONTO 9am.wav', file: '616988_97550-hq.mp3', cuts: [[64.44, 65.78], [77.0, 78.5]], hp: 1200, note: 'blue jays in an urban backyard' },
  { family: 'rec.bird.crow', group: 'park', kind: 'oneshot', id: 577094, user: 'TRP', title: 'American Crow, calls, close and distant, urban residential, 2011.wav', file: '577094_97550-hq.mp3', cuts: [[9.28, 9.8], [10.54, 11.06], [4.76, 5.3], [7.7, 8.26]], hp: 300, note: 'crow caws, urban residential' },
  { family: 'rec.bird.gull', group: 'park', kind: 'oneshot', id: 744592, user: 'genghisattenborough', title: 'Herring Gull passing over roof', file: '744592_205108-hq.mp3', cuts: [[9.06, 9.74], [7.22, 7.84], [3.94, 4.6], [10.44, 11.02]], hp: 400, note: 'herring gull over a roof' },
  { family: 'rec.bird.mockingbird', group: 'park', kind: 'oneshot', id: 515108, user: 'may23rd2007', title: 'Northern Mockingbird', file: '515108_2151769-hq.mp3', cuts: [[6.84, 8.1], [33.12, 34.22], [166.32, 167.64], [54.02, 55.36], [50.36, 51.62]], hp: 900, note: 'mockingbird song phrases' },
  { family: 'rec.bird.grackle', group: 'park', kind: 'oneshot', id: 574258, user: 'TRP', title: 'Common Grackle song 2pm Stratford b 190419.flac', file: '574258_97550-hq.mp3', cuts: [[35.9, 37.04], [23.2, 24.2], [24.96, 25.82], [12.72, 13.56], [1.52, 2.48]], hp: 900, note: 'common grackle song' },
  // Dogs on the leash (sim's dog walkers, oversight 2026-12-10): single barks from four different dogs, and the tags on a
  // collar jingling. Sparse and distance-attenuated at the runtime (world/dogs.ts).
  { family: 'rec.dog.bark', group: 'dogs', kind: 'oneshot', id: 698345, user: 'Globofonia', title: 'Street Dog Barking', file: '698345_4905159-hq.mp3', cuts: [[1.89, 2.4]], hp: 150, note: 'one bark, medium dog' },
  { family: 'rec.dog.bark', group: 'dogs', kind: 'oneshot', id: 772715, user: 'SpinOpel', title: 'Street dog barking', file: '772715_16303686-hq.mp3', cuts: [[1.15, 1.66]], hp: 150, note: 'one bark' },
  { family: 'rec.dog.bark', group: 'dogs', kind: 'oneshot', id: 344955, user: 'darranambler', title: 'Dogs Barking', file: '344955_4317299-hq.mp3', cuts: [[4.29, 4.8]], hp: 150, note: 'one bark, a bigger dog' },
  { family: 'rec.dog.bark', group: 'dogs', kind: 'oneshot', id: 638003, user: 'Wax_vibe', title: 'Dog barking in the street.wav', file: '638003_12197619-hq.mp3', cuts: [[0.41, 0.92], [2.36, 2.87]], hp: 150, note: 'two barks, a small dog' },
  { family: 'rec.dog.tags', group: 'dogs', kind: 'oneshot', id: 611827, user: 'AKFeniks', title: 'Dog Collar Jingling.mp3', file: '611827_7493314-hq.mp3', cuts: [[3.33, 3.8], [12.39, 12.86]], hp: 1500, note: 'a collar and tags, two shakes' },
  // Loops (one 8 s loop each after the seam crossfade): rain heard under an umbrella, a city apartment's room tone, distant
  // traffic on a quiet night.
  { family: 'rec.rain.umbrella', group: 'recrain', kind: 'loop', id: 593191, user: 'dannydandanshababaloo', title: 'Rain From Under Umbrella.wav', file: '593191_12165093-hq.mp3', cuts: [[77, 86]], note: 'standing under an umbrella in the rain' },
  // Rain by surface (oversight 2026-12-03): one loop each, blended with the rain synthesis's own surfaces.
  { family: 'rec.rain.pavement', group: 'recrain', kind: 'loop', id: 684816, user: 'itinerantmonk108', title: 'Stereo Midnight City Rain 2', file: '684816_2397507-hq.mp3', cuts: [[41.5, 50.5]], note: 'rain on a city street at night' },
  { family: 'rec.rain.puddle', group: 'recrain', kind: 'loop', id: 202898, user: 'jongrubbs', title: 'EXT_RainInPuddle.wav', file: '202898_46004-hq.mp3', cuts: [[9.5, 18.5]], note: 'rain falling into a puddle' },
  { family: 'rec.rain.metal', group: 'recrain', kind: 'loop', id: 684023, user: 'digimistic', title: 'Rain on Metal Awning.wav', file: '684023_5083868-hq.mp3', cuts: [[37.5, 46.5]], note: 'rain on a metal awning' },
  { family: 'rec.rain.canvas', group: 'recrain', kind: 'loop', id: 554577, user: '1888software', title: 'rain-on-canvas-awning.wav', file: '554577_11447152-hq.mp3', cuts: [[40, 49]], note: 'rain on a canvas awning' },
  { family: 'rec.rain.carroof', group: 'recrain', kind: 'loop', id: 679357, user: 'JohanHauskater', title: 'rain_on_car_roof_inside.flac', file: '679357_14729805-hq.mp3', cuts: [[32.5, 41.5]], note: 'rain on a car roof, heard inside' },
  { family: 'rec.rain.cloth', group: 'recrain', kind: 'loop', id: 575224, user: 'TRP', title: 'red skirt rain on fabric, big raindrops 08.mp3', file: '575224_97550-hq.mp3', cuts: [[14, 23]], note: 'big raindrops on fabric' },
  // Recorded beds per room type (oversight queue item 4): under the hero rooms' recipes in place of the generic air.
  { family: 'rec.room.hospital', group: 'interior', kind: 'loop', id: 618354, user: 'tferrino', title: 'HOSPITAL - LONG CORRIDOR - ATMO / AMB (01)', file: '618354_7891112-hq.mp3', cuts: [[47, 56]], note: 'a long hospital corridor' },
  { family: 'rec.room.cinema_house', group: 'interior', kind: 'loop', id: 853576, user: 'ElevatorFan2020', title: 'Crowd Ambience - Theater', file: '853576_14269391-hq.mp3', cuts: [[159.5, 168.5]], note: 'an audience murmuring in a theater' },
  { family: 'rec.room.cinema_lobby', group: 'interior', kind: 'loop', id: 883181, user: 'ANARKYA', title: 'Movie theater lobby', file: '883181_4448255-hq.mp3', cuts: [[49, 58]], note: 'a movie theater lobby' },
  { family: 'rec.room.precinct', group: 'interior', kind: 'loop', id: 438135, user: 'craigsmith', title: 'G16-11-Police Teletype and Ambience.wav', file: '438135_2524442-hq.mp3', cuts: [[62, 71]], note: 'a police teletype and the room around it' },
  { family: 'rec.room', group: 'rec', kind: 'loop', id: 426767, user: 'cMilan', title: 'Apartment Room Tone.wav', file: '426767_7905750-hq.mp3', cuts: [[2, 11]], note: 'room tone of a city apartment' },
  { family: 'rec.wash', group: 'rec', kind: 'loop', id: 776263, user: 'soundandmelodies', title: 'AMB-Night,Quiet,DistantTraffic,Lisbon,Portugal', file: '776263_10924423-hq.mp3', cuts: [[42.5, 51.5]], note: 'distant traffic over a quiet city at night' },
];

const SR = 48000;
if (process.argv[2] === '--build') {
  const dir = process.argv[3], OUT = 'public/audio/rec'; mkdirSync(OUT, { recursive: true });
  // --only <family prefix>: build just those families (their previews in <dir>), keeping every other family's files and
  // index entry as they are (the other previews needn't be on this machine).
  const oi = process.argv.indexOf('--only'), only = oi > 0 ? process.argv[oi + 1] : null;
  type Ix = Record<string, { group: string; kind: string; variants: { opus: string; aac: string; bytesOpus: number; bytesAac: number; seconds: number }[]; sources: unknown[] }>;
  const index: Ix = only && existsSync(`${OUT}/rec.json`) ? JSON.parse(readFileSync(`${OUT}/rec.json`, 'utf8')) : {};
  if (only) { for (const f of Object.keys(index)) if (f.startsWith(only)) delete index[f]; for (const f of readdirSync(OUT)) if (f.startsWith(only) && /\.(webm|m4a)$/.test(f)) rmSync(join(OUT, f)); }
  else for (const f of readdirSync(OUT)) if (/\.(webm|m4a)$/.test(f)) rmSync(join(OUT, f));
  const ff = (a: string[]) => { const r = spawnSync(ffmpegPath as unknown as string, ['-hide_banner', '-loglevel', 'error', '-y', ...a]); if (r.status) throw new Error(String(r.stderr)); };
  for (const s of SOURCES) {
    if (only && !s.family.startsWith(only)) continue;
    const all = decode(join(dir, s.file), SR); const e = (index[s.family] ??= { group: s.group, kind: s.kind, variants: [], sources: [] });
    e.sources.push({ freesound: s.id, url: `https://freesound.org/people/${s.user}/sounds/${s.id}/`, author: s.user, title: s.title, licence: 'CC0 1.0', excerpts: s.cuts, note: s.note });
    for (const [a, b] of s.cuts) {
      const x = all.slice(Math.round(a * SR), Math.round(b * SR)); const hp = new Biquad().set('hp', s.hp ?? 40, 0.7, SR), lp = s.lp ? new Biquad().set('lp', s.lp, 0.7, SR) : null;
      for (let i = 0; i < x.length; i++) { const v = hp.run(x[i]); x[i] = lp ? lp.run(v) : v; }
      let y = x;
      if (s.kind === 'loop') { // crossfade the last second into the first (equal power): a seamless loop of length - 1 s
        const F = SR, n = x.length - F; y = x.slice(0, n); for (let i = 0; i < F; i++) { const t = i / F; y[i] = x[i] * Math.sin(t * Math.PI / 2) + x[n + i] * Math.cos(t * Math.PI / 2); }
      } else { const F = Math.round(0.01 * SR); for (let i = 0; i < F; i++) { y[i] *= i / F; y[y.length - 1 - i] *= i / F; } }
      let en = 0; for (const v of y) en += v * v; const k = Math.pow(10, -20 / 20) / Math.sqrt(en / y.length); let pk = 0; for (let i = 0; i < y.length; i++) { y[i] *= k; pk = Math.max(pk, Math.abs(y[i])); } if (pk > 0.98) for (let i = 0; i < y.length; i++) y[i] *= 0.98 / pk;
      const v = e.variants.length, base = `${OUT}/${s.family}.${v}`, tmp = join(tmpdir(), `t74-rec-${s.family}-${v}.wav`); writeWavFloat(tmp, y, y, SR);
      ff(['-i', tmp, '-ac', '1', '-c:a', 'libopus', '-b:a', '96k', '-application', 'audio', '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact', `${base}.webm`]); ff(['-i', tmp, '-ac', '1', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact', `${base}.m4a`]); rmSync(tmp);
      e.variants.push({ opus: `audio/rec/${s.family}.${v}.webm`, aac: `audio/rec/${s.family}.${v}.m4a`, bytesOpus: statSync(`${base}.webm`).size, bytesAac: statSync(`${base}.m4a`).size, seconds: +(y.length / SR).toFixed(2) });
    }
    console.log(`${s.family}: +${s.cuts.length} from #${s.id} (${s.user})`);
  }
  writeFileSync(`${OUT}/rec.json`, JSON.stringify(index, null, 1) + '\n');
}

/**
 * --pick <file> <oneshot|loop> <lo Hz> <hi Hz> [n | seconds]: cut suggestions.
 *  oneshot: calls in the band standing >= 10 dB over the band's median, merged and padded, the cleanest n first.
 *  loop: the steadiest `seconds` (lowest spread of 0.5 s levels) - no passing events in the loop.
 */
if (process.argv[2] === '--pick') {
  const [file, kind, lo, hi, arg] = process.argv.slice(3); const x = decode(file, SR);
  const h1 = new Biquad().set('hp', +lo, 0.7, SR), h2 = new Biquad().set('hp', +lo, 0.7, SR), l1 = new Biquad().set('lp', +hi, 0.7, SR), l2 = new Biquad().set('lp', +hi, 0.7, SR);
  const y = new Float32Array(x.length); for (let i = 0; i < x.length; i++) y[i] = l2.run(l1.run(h2.run(h1.run(x[i]))));
  const db = (a: Float32Array, s: number, e: number) => { let t = 0; for (let i = s; i < e; i++) t += a[i] * a[i]; return 10 * Math.log10(t / Math.max(1, e - s) + 1e-14); };
  if (kind === 'oneshot') {
    const w = Math.round(0.02 * SR), lv: number[] = []; for (let i = 0; i + w <= y.length; i += w) lv.push(db(y, i, i + w));
    const med = [...lv].sort((a, b) => a - b)[lv.length >> 1]; const on = lv.map((v) => v > med + 10);
    const evs: { a: number; b: number; snr: number }[] = []; let s = -1;
    for (let i = 0; i <= on.length; i++) { if (i < on.length && on[i]) { if (s < 0) s = i; } else if (s >= 0) { let e = i; while (e < on.length && !on[e] && e - i < 6) e++; if (e < on.length && on[e] && e - i < 6) { i = e; continue; } const a = Math.max(0, s * 0.02 - 0.06), b = Math.min(x.length / SR, i * 0.02 + 0.2); if (b - a > 0.15 && b - a < 3.2) evs.push({ a, b, snr: Math.max(...lv.slice(s, i)) - med }); s = -1; } }
    evs.sort((p, q) => q.snr - p.snr); console.log(`${(x.length / SR).toFixed(1)} s; band median ${med.toFixed(1)} dB; ${evs.length} calls; best: ${evs.slice(0, +(arg ?? 8)).map((e) => `[${e.a.toFixed(2)}, ${e.b.toFixed(2)}] +${e.snr.toFixed(0)}`).join('  ')}`);
  } else {
    const L = +(arg ?? 12), w = Math.round(0.5 * SR), lv: number[] = []; for (let i = 0; i + w <= y.length; i += w) lv.push(db(y, i, i + w));
    const n = Math.round(L / 0.5); let best = { t: 0, sd: 1e9, m: 0 };
    for (let k = 0; k + n <= lv.length; k++) { const a = lv.slice(k, k + n), m = a.reduce((p, q) => p + q, 0) / n, sd = Math.sqrt(a.reduce((p, q) => p + (q - m) ** 2, 0) / n); if (sd < best.sd) best = { t: k * 0.5, sd, m }; }
    console.log(`${(x.length / SR).toFixed(1)} s; steadiest ${L} s: [${best.t.toFixed(1)}, ${(best.t + L).toFixed(1)}] level ${best.m.toFixed(1)} dB, spread ${best.sd.toFixed(1)} dB`);
  }
}
