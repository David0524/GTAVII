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

export function loadLexicon(path = join(here, 'lexicon.json')) {
  const raw = JSON.parse(readFileSync(path, 'utf8'));
  // Whole words, case-insensitive, with Unicode letter boundaries (\b doesn't treat á, ñ, ü as word characters).
  return Object.entries(raw.words ?? {}).map(([word, ipa]) => ({ word, ipa, re: new RegExp(`(?<!\\p{L})${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?!\\p{L})`, 'giu') }));
}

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
    /** Lexicon entries whose IPA uses a symbol Kokoro's tokenizer doesn't know (it would be dropped silently). */
    validateLexicon() { const bad = []; for (const e of lexicon) { const ids = (typeof tok === 'function' ? tok(e.ipa) : tok._call(e.ipa)).input_ids; const n = ids.dims.at(-1) - 2; if (n !== [...e.ipa].length) bad.push(`${e.word} (${n} of ${[...e.ipa].length} symbols)`); } return bad; },
  };
}
