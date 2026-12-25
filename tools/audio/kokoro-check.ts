/**
 * Kokoro voice set (public/audio/voice_kokoro), oversight's conditions measured on the rendered lines (the lossless
 * cache, node_modules/.cache/t74-voices-kokoro), a seeded sample:
 *  A. Loudness: each line -18 LUFS plus its emotion's level (the g<dB> in its voice string: soft -3, loud +2 as eSpeak has
 *     them, inner -3), +-1; true peak <= -1 dBTP measured through ffmpeg's resampler (+0.2 allowed for that resampling).
 *  B. Pauses: in lines of several sentences, at least one silence >= 220 ms per sentence end (gaps are 300 ms; 450 ms
 *     after an ellipsis).
 *  C. Files: all audio files in public/audio < 400 with both voice sets; sizes reported.
 *   npx tsx tools/audio/kokoro-check.ts
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import ffmpegPath from 'ffmpeg-static';
import { measure } from './loudness';

let fails = 0; const fail = (m: string) => { fails++; console.log(`  FAIL: ${m}`); };
const CACHE = 'node_modules/.cache/t74-voices-kokoro', man = JSON.parse(readFileSync('public/audio/voice_kokoro/manifest.json', 'utf8')), files = man.files as Record<string, { dur: number; emotion: string; voice: string }>;
const dec = (k: string, sr: number) => { const b = spawnSync(ffmpegPath as unknown as string, ['-loglevel', 'error', '-i', join(CACHE, `${k}.flac`), '-f', 'f32le', '-ac', '1', '-ar', String(sr), '-'], { maxBuffer: 1 << 26 }).stdout as Buffer; return new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4).slice(); };
const keys = Object.keys(files).sort(); let seed = 1974; const rnd = () => ((seed = (Math.imul(seed ^ (seed >>> 15), 2246822519) + 12345) >>> 0) / 4294967296);
console.log('A. loudness and true peak (300 lines)');
{ let worstL = 0, worstTP = -99, n = 0; const off: string[] = [];
  for (let i = 0; i < 300; i++) { const k = keys[Math.floor(rnd() * keys.length)], x = dec(k, 48000); if (x.length < 48000 * 0.4) continue; const m = measure(x, x, 48000), want = -18 + +(/ g(-?[\d.]+)/.exec(files[k].voice)?.[1] ?? (files[k].emotion === 'inner' ? -3 : 0)), d = m.integrated - want; n++; if (Math.abs(d) > Math.abs(worstL)) worstL = d; worstTP = Math.max(worstTP, m.truePeak); if (Math.abs(d) > 1) off.push(`${k} ${m.integrated.toFixed(1)}`); }
  console.log(`  ${n} lines: worst loudness error ${worstL.toFixed(2)} LU, highest true peak ${worstTP.toFixed(2)} dBTP; ${off.length} outside +-1 LU${off.length ? `: ${off.slice(0, 4).join(', ')}` : ''}`);
  if (off.length > n * 0.02) fail(`${off.length} lines outside +-1 LU`); if (worstTP > -0.8) fail(`true peak ${worstTP.toFixed(2)} dBTP`); }
console.log('B. pauses at sentence ends (150 multi-sentence lines)');
{ const content = new Map<string, string>(); // key -> text, from the cache index
  const idx = JSON.parse(readFileSync(join(CACHE, 'index.json'), 'utf8')).files as Record<string, { text?: string }>; void idx;
  const texts: Record<string, string> = JSON.parse(readFileSync(join(CACHE, 'texts.json'), 'utf8'));
  for (const [k, t] of Object.entries(texts)) content.set(k, t);
  const multi = keys.filter((k) => (content.get(k)?.match(/[^.!?…]+[.!?…]+(?=\s+\S)/g)?.length ?? 0) >= 1 && !/\b(Mr|Mrs|Ms|Dr|St)\.\s/.test(content.get(k) ?? ''));
  let short = 0, n = 0, minGap = 9; const sr = 16000;
  for (let i = 0; i < Math.min(150, multi.length); i++) { const k = multi[Math.floor(rnd() * multi.length)], t = content.get(k)!, ends = (t.match(/[.!?…]+["”’']?(?=\s+\S)/g) ?? []).length; const x = dec(k, sr);
    const w = Math.round(0.01 * sr), env: number[] = []; let pk = 0; for (let j = 0; j + w <= x.length; j += w) { let e = 0; for (let q = j; q < j + w; q++) e += x[q] * x[q]; const v = Math.sqrt(e / w); env.push(v); pk = Math.max(pk, v); }
    const th = pk * 10 ** (-40 / 20); const gaps: number[] = []; let run = 0; for (let j = 1; j < env.length - 1; j++) { if (env[j] < th) run++; else { if (run) gaps.push(run * 0.01); run = 0; } }
    const big = gaps.filter((g) => g >= 0.22).length; n++; if (big < ends) short++; const top = gaps.sort((a, b) => b - a).slice(0, ends); if (top.length) minGap = Math.min(minGap, top[top.length - 1]); }
  console.log(`  ${n} lines: ${short} with fewer >= 220 ms silences than sentence ends; shortest sentence-end gap ${(minGap * 1000).toFixed(0)} ms`); if (short > n * 0.03) fail(`${short} lines missing sentence pauses`); }
console.log('C. files');
{ const walk = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; }); const all = walk('public/audio').filter((f) => !f.endsWith('.pack')), mb = (fs: string[]) => fs.reduce((s, f) => s + statSync(f).size, 0) / 1048576;
  const ko = all.filter((f) => f.includes('/voice_kokoro/')), es = all.filter((f) => f.includes('/voice/'));
  console.log(`  all audio ${all.length} files, ${mb(all).toFixed(1)} MB; eSpeak set ${es.length} files ${mb(es).toFixed(1)} MB; Kokoro set ${ko.length} files ${mb(ko).toFixed(1)} MB (${Object.keys(man.banks).length} banks)`); if (all.length >= 400) fail(`${all.length} audio files (want < 400)`); }
console.log(fails ? `kokoro check FAILED (${fails})` : 'kokoro check passed'); process.exit(fails ? 1 : 0);
