/**
 * Mouth timing from the voice engine itself: each sound's own length, not a guess from the spelling.
 * Kokoro's timestamped export (onnx-community/Kokoro-82M-v1.0-ONNX-timestamped, Apache-2.0; same weights) says how many
 * 25 ms steps every phoneme lasts. Those become the 15 visemes of docs/CUTSCENE_PERFORMANCE.md, [t, viseme, weight].
 * Needs kokoro-js beside it: node tools/faces/lips.mjs <node_modules dir> <lines.json> <out dir>
 * lines.json: [{ "line": "dlg.m06_payout_table#l2", "text": "...", "voice": "af_heart", "speed": 1.04 }]
 */
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const V = { p: 'PP', b: 'PP', m: 'PP', f: 'FF', v: 'FF', 'θ': 'TH', 'ð': 'TH', t: 'DD', d: 'DD', 'ɾ': 'DD', T: 'DD', k: 'kk', 'ɡ': 'kk', g: 'kk', 'ŋ': 'kk', 'ʧ': 'CH', 'ʤ': 'CH', 'ʃ': 'CH', 'ʒ': 'CH', s: 'SS', z: 'SS',
  n: 'nn', l: 'nn', 'ɹ': 'RR', r: 'RR', 'ɜ': 'RR', 'ɚ': 'RR', 'ɝ': 'RR', a: 'aa', 'æ': 'aa', 'ɑ': 'aa', 'ʌ': 'aa', 'ɐ': 'aa', 'ə': 'E', 'ᵊ': 'E', 'ɛ': 'E', e: 'E', i: 'I', 'ɪ': 'I', 'ᵻ': 'I', j: 'I', o: 'O', 'ɔ': 'O', 'ɒ': 'O', u: 'U', 'ʊ': 'U', w: 'U',
  I: 'aa', A: 'E', W: 'aa', Y: 'O', O: 'O' };
const VOWEL = /^(aa|E|I|O|U)$/, WEAK = /[əᵊɐᵻ]/, GLIDE = /^(aɪ|aʊ|eɪ|oʊ|ɔɪ)$/, LEAD = 0.1; // the face eases in over ~100 ms, and lips do move before the sound
/** phoneme symbols and their lengths in seconds -> viseme keys */
export function toVisemes(sym, dur) {
  const out = []; let t = 0, stress = 0;
  const put = (at, v, w) => { const l = out[out.length - 1]; if (l && l[1] === v && Math.abs(l[2] - w) < 0.15) return; out.push([+Math.max(0, at - LEAD).toFixed(3), v, +w.toFixed(2)]); while (out.length > 1 && out[out.length - 2][0] >= out[out.length - 1][0]) out.splice(out.length - 2, 1); };
  const T = [0]; for (const d of dur) T.push(T[T.length - 1] + d);
  for (let i = 0; i < sym.length; i++) {
    const c = sym[i], v = V[c], d = dur[i];
    if (c === 'ˈ' || c === 'ˌ') { stress = c === 'ˈ' ? 1 : 0.5; continue; }
    if (v && VOWEL.test(v) && !/[jw]/.test(c)) {
      // a vowel owns its stress mark before it and its length mark after it; of a two-part vowel the open part is the longer
      const from = /[ˈˌ]/.test(sym[i - 1] ?? '') ? T[i - 1] : T[i], two = GLIDE.test(c + (sym[i + 1] ?? '')); let e = i + 1; if (two) e++; while (sym[e] === 'ː') e++;
      put(from, v, WEAK.test(c) ? 0.45 : 0.72 + 0.33 * stress); if (two) put(from + (T[e] - from) * 0.62, V[sym[i + 1]], 0.6); stress = 0; i = e - 1;
    } else if (v) {
      // lips need about 80 ms to meet, and take it from the sound before; a last consonant lets go before the pause does
      const meet = v === 'PP' || v === 'FF', at = meet ? Math.max(0, Math.min(T[i], T[i + 1] - 0.09)) : T[i]; put(at, v, meet ? 1 : 0.8); if (d > 0.16) put(T[i] + 0.13 + LEAD * 0.5, 'sil', 1);
    }
    else if (/[\s.,!?;:…—"$]/.test(c) && d > 0.09) put(T[i] + Math.min(0.05, d / 3) + LEAD * 0.5, 'sil', 1);
  }
  t = T[T.length - 1];
  return { keys: out, seconds: t };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mods, list, out] = process.argv.slice(2), req = createRequire(path.resolve(mods, 'x.js')), { KokoroTTS } = await import(pathToFileURL(req.resolve('kokoro-js')).href);
  const tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX-timestamped', { dtype: 'fp32', device: 'cpu' });
  const model = tts.model, tok = tts.tokenizer; let last, phon = ''; tts.model = async (i) => (last = await model(i)); tts.tokenizer = (p, o) => { phon = p; return tok(p, o); };
  fs.mkdirSync(out, { recursive: true });
  for (const l of JSON.parse(fs.readFileSync(list, 'utf8'))) {
    const a = await tts.generate(l.text, { voice: l.voice, speed: l.speed }), D = Object.entries(last).find(([k]) => /dur/.test(k)); const dur = [...D[1].data].map(Number), sym = ['$', ...phon, '$'];
    if (dur.length !== sym.length) { console.log('LENGTH', l.line, dur.length, sym.length); continue; }
    const step = 0.025, r = toVisemes(sym, dur.map((d) => d * step));
    fs.writeFileSync(path.join(out, `${l.line}.json`), JSON.stringify({ line: l.line, visemes: r.keys, src: 'kokoro-timestamped@dd4401a9' })); console.log(l.line, (a.audio.length / a.sampling_rate).toFixed(3), 's, steps', (dur.reduce((x, y) => x + y, 0) * step).toFixed(3), r.keys.length, 'keys', phon);
  }
}
