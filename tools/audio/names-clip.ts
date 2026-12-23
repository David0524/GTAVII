/**
 * Every name and foreign word in tools/audio/kokoro/lexicon_names.json, heard in the shortest game line that says it
 * (Kokoro set, dry, through the shipping codec, -18 LUFS each, 1.2 s apart), with a timestamped list to follow along.
 *   npx tsx tools/audio/names-clip.ts      -> shots/audio/voice_compare/names_kokoro.mp3 (+ .txt)
 */
import { spawnSync } from 'node:child_process'; import { mkdirSync, readFileSync, writeFileSync, statSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path'; import ffmpegPath from 'ffmpeg-static';
import { measure, truePeak } from './loudness'; import { writeWavFloat } from './wav';
const FF = ffmpegPath as unknown as string, SR = 48000, OUT = 'shots/audio/voice_compare', CACHE = 'node_modules/.cache/t74-voices-kokoro'; mkdirSync(OUT, { recursive: true });
const ff = (a: string[]) => { const r = spawnSync(FF, ['-hide_banner', '-loglevel', 'error', '-y', ...a], { maxBuffer: 1 << 28 }); if (r.status) throw new Error(String(r.stderr)); return r.stdout; };
const J = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const words = Object.keys(J('tools/audio/kokoro/lexicon_names.json').words), T: Record<string, string> = J(`${CACHE}/texts.json`), F: Record<string, { dur: number; speaker: string }> = J('public/audio/voice_kokoro/manifest.json').files;
const says = (w: string, t: string) => new RegExp(`(?<!\\p{L})${w}(?!\\p{L})`, 'iu').test(t);
const lines: { key: string; words: string[] }[] = [], silent: string[] = [];
for (const w of words) {
  const had = lines.find((l) => says(w, T[l.key])); if (had) { had.words.push(w); continue; }
  const key = Object.keys(T).filter((k) => F[k] && says(w, T[k])).sort((a, b) => F[a].dur - F[b].dur)[0];
  if (key) lines.push({ key, words: [w] }); else silent.push(w);
}
const y: number[] = [], gap = (s: number) => { for (let i = 0; i < s * SR; i++) y.push(0); };
const at = () => { const s = y.length / SR; return `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`; };
const txt = ['How the Kokoro voices say the names and foreign words. One game line for each.', ''];
gap(0.5);
for (const l of lines) {
  const t = join(tmpdir(), 'names.webm'); ff(['-i', `${CACHE}/${l.key}.flac`, '-c:a', 'libopus', '-b:a', '16k', '-application', 'voip', t]);
  const b = ff(['-i', t, '-ar', String(SR), '-ac', '1', '-f', 'f32le', '-']), x = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length - (b.length % 4)));
  const g = 10 ** ((-18 - measure(x, x, SR).integrated) / 20);
  txt.push(`${at()}  ${l.words.join(', ')}  -  "${T[l.key]}"`); for (const v of x) y.push(v * g); gap(1.2);
}
if (silent.length) txt.push('', `Never spoken in any line, so not here: ${silent.join(', ')}.`);
let X = Float32Array.from(y); const tp = 20 * Math.log10(truePeak(X)); if (tp > -1) X = X.map((v) => v * 10 ** ((-1.2 - tp) / 20));
const wav = join(tmpdir(), 'names.wav'), mp3 = `${OUT}/names_kokoro.mp3`; writeWavFloat(wav, X, X, SR); ff(['-i', wav, '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '128k', mp3]);
writeFileSync(`${OUT}/names_kokoro.txt`, txt.join('\n') + '\n'); console.log(`${mp3} ${(X.length / SR).toFixed(1)} s, ${(statSync(mp3).size / 1024).toFixed(0)} KB, peak ${tp.toFixed(1)} dBTP before the limit\n${txt.join('\n')}`);
