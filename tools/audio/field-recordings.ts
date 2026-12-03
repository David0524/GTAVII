/**
 * CC0 field recordings for the realism layer, blended with the synthesis (which stays as the fallback).
 *   npx tsx tools/audio/field-recordings.ts --build <dir with the downloaded previews>
 * Every source is Creative Commons 0 (licence read on its own Freesound page; rows in docs/licenses/ASSETS.md and
 * checked by tools/audio/licence-check.ts). Freesound's HQ previews (128 kbit/s MP3) are used because originals need a
 * login. One-shots: each cut is a variant (high-passed, faded, RMS-normalised). Loops: one cut, its seam crossfaded.
 * Output: public/audio/rec/<family>.<k>.{webm,m4a} and public/audio/rec/rec.json (read by the bank: families 'rec.*').
 */
import ffmpegPath from 'ffmpeg-static';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Biquad } from '../../src/audio/worklets/dsp';
import { writeWavFloat } from './wav';
import { decode } from './engine-grains';

interface Src { family: string; group: string; kind: 'oneshot' | 'loop'; id: number; user: string; title: string; file: string; cuts: [number, number][]; hp?: number; lp?: number; note: string }
/** Filled from the survey (each page's licence read: CC0 1.0). */
export const SOURCES: Src[] = [];

const SR = 48000;
if (process.argv[2] === '--build') {
  const dir = process.argv[3], OUT = 'public/audio/rec'; mkdirSync(OUT, { recursive: true });
  for (const f of readdirSync(OUT)) if (/\.(webm|m4a)$/.test(f)) rmSync(join(OUT, f));
  const index: Record<string, { group: string; kind: string; variants: { opus: string; aac: string; bytesOpus: number; bytesAac: number; seconds: number }[]; sources: unknown[] }> = {};
  const ff = (a: string[]) => { const r = spawnSync(ffmpegPath as unknown as string, ['-hide_banner', '-loglevel', 'error', '-y', ...a]); if (r.status) throw new Error(String(r.stderr)); };
  for (const s of SOURCES) {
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
      ff(['-i', tmp, '-ac', '1', '-c:a', 'libopus', '-b:a', '96k', '-application', 'audio', '-map_metadata', '-1', `${base}.webm`]); ff(['-i', tmp, '-ac', '1', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', '-map_metadata', '-1', `${base}.m4a`]); rmSync(tmp);
      e.variants.push({ opus: `audio/rec/${s.family}.${v}.webm`, aac: `audio/rec/${s.family}.${v}.m4a`, bytesOpus: statSync(`${base}.webm`).size, bytesAac: statSync(`${base}.m4a`).size, seconds: +(y.length / SR).toFixed(2) });
    }
    console.log(`${s.family}: +${s.cuts.length} from #${s.id} (${s.user})`);
  }
  writeFileSync(`${OUT}/rec.json`, JSON.stringify(index, null, 1) + '\n');
}
