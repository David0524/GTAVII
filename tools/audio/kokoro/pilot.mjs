/**
 * Kokoro pilot (oversight quality gate, 2026-12-09): the M1 cast (Teddy, Mayhew, Mrs. Pruitt, the stick-up man) and
 * two crowd barks, rendered with the cast table and the lexicon; machine-listener word error (Whisper base.en, offline)
 * against the shipped eSpeak renders; a proper-noun pronunciation report; a listening board in scene order.
 *   cd tools/audio/kokoro && npm install && node pilot.mjs
 * Writes shots/audio/kokoro_pilot/ (board.ogg, per-scene oggs, report.md).
 */
import { createRenderer, loadLexicon } from './render.mjs';
import { pipeline } from '@huggingface/transformers';
import { readFileSync, readdirSync, writeFileSync, mkdirSync, existsSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';

const REPO = new URL('../../../', import.meta.url).pathname, C = join(REPO, 'public/content'), OUT = join(REPO, 'shots/audio/kokoro_pilot');
const FF = spawnSync('node', ['-e', "console.log(require('ffmpeg-static'))"], { cwd: REPO, encoding: 'utf8' }).stdout.trim();
const CAST = JSON.parse(readFileSync(new URL('./cast.json', import.meta.url), 'utf8'));
/** Same as src/audio/dialogue/voiceKey.ts (the eSpeak render cache is keyed by it). */
function voiceKey(speaker, emotion, text) { const s = `${speaker}|${emotion}|${text}`; let h1 = 0x811c9dc5, h2 = 0x01000193 ^ 0x5bd1e995; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619); h2 = Math.imul(h2 ^ c, 2246822519); } return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0'); }
const fnv = (t) => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619) >>> 0; return h; };
function castFor(speaker, text) {
  if (CAST.characters[speaker]) return CAST.characters[speaker];
  const list = /woman|female/.test(speaker) ? CAST.crowd.women : fnv(text) % 2 ? CAST.crowd.women : CAST.crowd.men; return list[fnv(text + 'v') % list.length];
}

// The pilot's lines: M1 dialogue in script order, the stick-up man's lines, two crowd barks.
const lines = [];
for (const f of readdirSync(join(C, 'dialogue')).filter((f) => /^m01_.*\.json$/.test(f)).sort()) { const d = JSON.parse(readFileSync(join(C, 'dialogue', f), 'utf8')); for (const l of d.lines ?? []) if (l.text && l.speaker) lines.push({ scene: d.id, speaker: l.speaker, emotion: l.emotion ?? 'neutral', text: l.text }); }
for (const f of readdirSync(join(C, 'dialogue')).sort()) { const d = JSON.parse(readFileSync(join(C, 'dialogue', f), 'utf8')); for (const l of d.lines ?? []) if (l.speaker === 'npc.stickup_man' && l.text) lines.push({ scene: d.id, speaker: l.speaker, emotion: l.emotion ?? 'neutral', text: l.text }); }
for (const [pool, ctx, i] of [['garment', 'greet', 1], ['deuce', 'greet', 0]]) { const d = JSON.parse(readFileSync(join(C, 'barks', `${pool}.json`), 'utf8')); const l = d.lines.filter((x) => x.context === ctx)[i]; lines.push({ scene: `barks.${pool}`, speaker: `npc.${pool}`, emotion: l.emotion ?? 'neutral', text: l.text }); }

mkdirSync(OUT, { recursive: true });
const r = await createRenderer({ dtype: 'fp32' });
const bad = r.validateLexicon(); if (bad.length) { console.log('LEXICON symbols Kokoro does not know:', bad.join(', ')); process.exit(1); }
const asr = await pipeline('automatic-speech-recognition', 'Xenova/whisper-base.en', { dtype: 'fp32' });
const words = (t) => t.toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').split(/\s+/).filter(Boolean);
const wer = (a, b) => { const d = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))); for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length] / Math.max(1, a.length); };
const pcm = (args) => { const o = spawnSync(FF, ['-loglevel', 'error', ...args, '-f', 'f32le', '-ac', '1', '-ar', '16000', '-'], { maxBuffer: 1 << 28 }).stdout; return new Float32Array(o.buffer, o.byteOffset, o.byteLength / 4).slice(); };
const wav = (path, x, sr) => { const b = Buffer.alloc(44 + x.length * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + x.length * 2, 4); b.write('WAVE', 8); b.write('fmt ', 12); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(x.length * 2, 40); for (let i = 0; i < x.length; i++) b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(x[i] * 32767))), 44 + i * 2); writeFileSync(path, b); };

const rows = [], nouns = new Map(); let sumK = 0, sumE = 0, nE = 0, synthS = 0, audioS = 0; const byScene = new Map();
for (const [i, l] of lines.entries()) {
  const c = castFor(l.speaker, l.text), speed = c.speed * (CAST.emotionSpeed[l.emotion] ?? 1);
  const t0 = Date.now(); const o = await r.render(l.text, { voice: c.voice, speed }); synthS += (Date.now() - t0) / 1000; audioS += o.audio.length / o.sampleRate;
  const raw = join(OUT, `_l${i}.wav`), fin = join(OUT, `_l${i}f.wav`); wav(raw, o.audio, o.sampleRate);
  const k = 2 ** ((c.pitch ?? 0) / 12), af = [(c.pitch ? `asetrate=${Math.round(o.sampleRate * k)},aresample=${o.sampleRate},atempo=${(1 / k).toFixed(5)}` : 'anull'), 'loudnorm=I=-20:TP=-2'].join(',');
  spawnSync(FF, ['-y', '-loglevel', 'error', '-i', raw, '-af', af, '-ar', '24000', fin]); rmSync(raw);
  const hk = (await asr(pcm(['-i', fin]))).text.trim(), wk = wer(words(l.text), words(hk)); sumK += wk;
  const ef = join(REPO, 'node_modules/.cache/t74-voices', `${voiceKey(l.speaker, l.emotion, l.text)}.flac`); let we = null;
  if (existsSync(ef)) { we = wer(words(l.text), words((await asr(pcm(['-i', ef]))).text)); sumE += we; nE++; }
  for (const m of l.text.matchAll(/(?<![.!?]\s|^)\b[A-Z][a-zà-ÿ'’]+/g)) { const w = m[0]; if (!nouns.has(w)) nouns.set(w, { n: 0, ph: '' }); nouns.get(w).n++; }
  if (!byScene.has(l.scene)) byScene.set(l.scene, []); byScene.get(l.scene).push(fin);
  rows.push(`| ${l.scene} | ${l.speaker} | ${l.emotion} | ${l.text.replace(/\|/g, '/')} | \`${c.voice}\` ${speed.toFixed(2)}${c.pitch ? ` ${c.pitch > 0 ? '+' : ''}${c.pitch} st` : ''} | ${o.lexiconHits.join(', ')} | ${we === null ? '-' : `${(100 * we).toFixed(0)}%`} | ${(100 * wk).toFixed(0)}% | ${hk.replace(/\|/g, '/')} |`);
  console.log(`${i + 1}/${lines.length} ${l.speaker} kokoro ${(100 * wk).toFixed(0)}%${we === null ? '' : ` espeak ${(100 * we).toFixed(0)}%`}`);
}
// How Kokoro says each proper noun in the pilot (after the lexicon), for review.
for (const w of nouns.keys()) nouns.get(w).ph = (await r.render(`${w}.`, { voice: 'am_michael' })).phonemes.replace(/\.$/, '');
// Board: scenes in script order, a short gap between lines and a tone between scenes.
const parts = []; let k = 0; for (const [scene, files] of byScene) { const list = join(OUT, `_list${k}.txt`); writeFileSync(list, files.map((f) => `file '${f}'`).join('\n')); spawnSync(FF, ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-af', 'apad=pad_dur=0.4', '-c:a', 'libopus', '-b:a', '64k', join(OUT, `${scene.replace(/^dlg\./, '')}.ogg`)]); rmSync(list); parts.push(join(OUT, `${scene.replace(/^dlg\./, '')}.ogg`)); k++; }
{ const list = join(OUT, '_all.txt'); writeFileSync(list, parts.map((f) => `file '${f}'`).join('\n')); spawnSync(FF, ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c:a', 'libopus', '-b:a', '64k', join(OUT, 'board.ogg')]); rmSync(list); }
for (const f of readdirSync(OUT)) if (/^_l\d+f\.wav$/.test(f)) rmSync(join(OUT, f));
const lex = loadLexicon();
writeFileSync(join(OUT, 'report.md'), [
  `# Kokoro pilot: M1 cast (${lines.length} lines)`, '',
  `Mean machine-listener word error: **Kokoro ${(100 * sumK / lines.length).toFixed(0)}%**, eSpeak ${nE ? (100 * sumE / nE).toFixed(0) : '-'}% (${nE} lines with an eSpeak render). Kokoro render speed ${(synthS / audioS).toFixed(2)}x real time (CPU, fp32). Lexicon: ${lex.length} entries, all symbols known to Kokoro.`, '',
  '| Scene | Speaker | Emotion | Line | Voice, speed, pitch | Lexicon | eSpeak WER | Kokoro WER | Kokoro heard as |', '|---|---|---|---|---|---|---|---|---|', ...rows, '',
  '## Proper nouns in the pilot, as Kokoro says them (after the lexicon)', '', '| Word | Count | Phonemes |', '|---|---|---|',
  ...[...nouns].sort((a, b) => b[1].n - a[1].n).map(([w, v]) => `| ${w} | ${v.n} | ${v.ph} |`), '',
].join('\n'));
console.log(`mean WER kokoro ${(100 * sumK / lines.length).toFixed(1)}%, espeak ${nE ? (100 * sumE / nE).toFixed(1) : '-'}%; rtf ${(synthS / audioS).toFixed(2)}`);
