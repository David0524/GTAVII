/**
 * Kokoro-82M renderer for the game's speech (build time only; oversight GO 2026-12-09).
 * Model: onnx-community/Kokoro-82M-v1.0-ONNX (hexgrad/Kokoro-82M, Apache-2.0 weights), run by kokoro-js 1.2.1 (Apache-2.0).
 * Stock voices only (see CAST in tools/audio/voices.ts); no cloning.
 *
 * Lexicon (lexicon.json: word -> IPA, in the en-us phoneme set Kokoro reads): pronunciations are fixed here, never by
 * respelling the text. A lexicon word is replaced by a punctuation-only sentinel ({[[}, {[[[}, ...), which Kokoro's
 * text front end passes through untouched, and the sentinel is swapped for the word's IPA just before tokenising.
 * The phoneme string actually spoken is returned, so tests can check every lexicon word was applied.
 */
import { KokoroTTS } from 'kokoro-js';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

export const MODEL_ID = 'onnx-community/Kokoro-82M-v1.0-ONNX';
export const SAMPLE_RATE = 24000;
const here = dirname(fileURLToPath(import.meta.url));

export function loadLexicon(paths = [join(here, 'lexicon.json'), join(here, 'lexicon_names.json')]) {
  const raw = { words: Object.assign({}, ...[paths].flat().map((p) => JSON.parse(readFileSync(p, 'utf8')).words)) };
  // Whole words, case-insensitive, with Unicode letter boundaries (\b doesn't treat á, ñ, ü as word characters).
  return Object.entries(raw.words ?? {}).map(([word, ipa]) => ({ word, ipa, re: new RegExp(`(?<!\\p{L})${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?!\\p{L})`, 'giu') }));
}

/** Minimum silences between rendered pieces (oversight 2026-12-09: >= 220 ms at sentence ends, >= 120 ms at commas, longer for an ellipsis). */
export const GAP = { sentence: 0.30, ellipsis: 0.45, dash: 0.20, comma: 0.14 };
const ABBR = /\b(Mr|Mrs|Ms|Dr|St|Ave|Sgt|Lt|Capt|Jr|Sr|No)\.$/;
/**
 * A line split into pieces at sentence ends (always) and at commas between real clauses (both sides >= 3 words), each
 * with the pause that follows it. Rendering the pieces apart and joining them with fixed silences guarantees the pauses
 * (Kokoro otherwise runs "two hundred. Forty more" together).
 */
export function pieces(text) {
  const out = []; let cur = '';
  const toks = text.match(/[^\s]+\s*/g) ?? [];
  for (let i = 0; i < toks.length; i++) {
    cur += toks[i]; const w = toks[i].trim(), last = i === toks.length - 1;
    if (last) break;
    let gap = 0;
    if (/(…|\.\.\.)["”’']?$/.test(w)) gap = GAP.ellipsis;
    else if (/[.!?]["”’']?$/.test(w) && !ABBR.test(w)) gap = GAP.sentence;
    else if (/[—–]$/.test(w) || /^[—–]$/.test(toks[i + 1]?.trim() ?? '')) gap = GAP.dash;
    else if (/,["”’']?$/.test(w)) { const before = cur.trim().split(/\s+/).length, after = toks.slice(i + 1).join('').split(/[,.!?…]/)[0].trim().split(/\s+/).filter(Boolean).length; if (before >= 3 && after >= 3) gap = GAP.comma; }
    if (gap) { out.push({ text: cur.trim(), gap }); cur = ''; }
  }
  if (cur.trim()) out.push({ text: cur.trim(), gap: 0 });
  return out;
}
/** Trim a piece's own leading/trailing silence (below -45 dB re its peak), keeping 20 ms. */
function trim(x, sr) { let pk = 0; for (const v of x) pk = Math.max(pk, Math.abs(v)); const th = pk * 10 ** (-45 / 20), pad = Math.round(0.02 * sr); let a = 0, b = x.length - 1; while (a < b && Math.abs(x[a]) < th) a++; while (b > a && Math.abs(x[b]) < th) b--; return x.subarray(Math.max(0, a - pad), Math.min(x.length, b + pad)); }

export async function createRenderer({ dtype = 'fp32', lexicon = loadLexicon() } = {}) {
  const tts = await KokoroTTS.from_pretrained(MODEL_ID, { dtype, device: 'cpu' });
  const tok = tts.tokenizer; let swap = null, lastPhonemes = '';
  // Kokoro calls this.tokenizer(phonemes) inside generate(): swap the sentinels for the lexicon's IPA there.
  tts.tokenizer = (phonemes, opts) => { let p = phonemes; if (swap) for (const [s, ipa] of swap) p = p.split(s).join(ipa); p = p.replace(/ +([,.!?;:…»”"])/g, '$1').replace(/([«“"¡¿]) +/g, '$1').replace(/ +/g, ' '); lastPhonemes = p; return typeof tok === "function" ? tok(p, opts) : tok._call(p, opts); };
  for (const k of Object.getOwnPropertyNames(tok)) try { tts.tokenizer[k] = tok[k]; } catch { /* */ }
  return {
    async render(text, { voice, speed = 1 }) {
      const hits = []; let t = text; swap = [];
      lexicon.forEach((e, i) => { if (e.re.test(t)) { e.re.lastIndex = 0; const s = `{${'['.repeat(i + 2)}}`; t = t.replace(e.re, ` ${s} `); swap.push([s, ` ${e.ipa} `]); hits.push(e.word); } e.re.lastIndex = 0; });
      swap.sort((a, b) => b[0].length - a[0].length); // longest sentinel first ({[[[} before {[[})
      const out = await tts.generate(t.replace(/ +/g, ' '), { voice, speed }); swap = null;
      return { audio: Float32Array.from(out.audio), sampleRate: out.sampling_rate, phonemes: lastPhonemes.replace(/ +/g, ' ').trim(), lexiconHits: hits };
    },
    /** A whole line: pieces rendered apart, trimmed and joined with the minimum pauses. */
    async renderLine(text, { voice, speed = 1 }) {
      const ps = pieces(text), parts = [], phon = [], hits = new Set(); let sr = SAMPLE_RATE, n = 0;
      for (const p of ps) { const o = await this.render(p.text, { voice, speed }); sr = o.sampleRate; const t = trim(o.audio, sr); parts.push([t, Math.round(p.gap * sr)]); n += t.length + Math.round(p.gap * sr); phon.push(o.phonemes); for (const h of o.lexiconHits) hits.add(h); }
      const y = new Float32Array(n); let off = 0; for (const [t, g] of parts) { y.set(t, off); off += t.length + g; }
      return { audio: y, sampleRate: sr, phonemes: phon.join(' | '), lexiconHits: [...hits], pieces: ps.length };
    },
    /** Lexicon entries whose IPA uses a symbol Kokoro's tokenizer doesn't know (it would be dropped silently). */
    validateLexicon() { const bad = []; for (const e of lexicon) { const ids = (typeof tok === 'function' ? tok(e.ipa) : tok._call(e.ipa)).input_ids; const n = ids.dims.at(-1) - 2; if (n !== [...e.ipa].length) bad.push(`${e.word} (${n} of ${[...e.ipa].length} symbols)`); } return bad; },
  };
}
