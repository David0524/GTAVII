/**
 * Render worker for tools/audio/voices.ts (--engine kokoro): reads one JSON job per stdin line
 * {id, text, voice, speed, out}, writes the line as raw 32-bit float PCM (mono, 24 kHz) to `out`, and answers one JSON
 * line {id, ok, sampleRate, samples, phonemes, lexiconHits, pieces} or {id, ok: false, error}. Raw synthesis only: pitch,
 * emotion level, film sound, loudness and limiting are voices.ts's shared post chain.
 */
import { createRenderer } from './render.mjs';
import { writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
const r = await createRenderer({ dtype: process.env.KOKORO_DTYPE ?? 'fp32', timed: process.env.KOKORO_TIMED === '1' });
const bad = r.validateLexicon(); if (bad.length) { console.log(JSON.stringify({ fatal: `lexicon symbols unknown to Kokoro: ${bad.join(', ')}` })); process.exit(1); }
console.log(JSON.stringify({ ready: true }));
for await (const line of createInterface({ input: process.stdin })) {
  if (!line.trim()) continue; let j; try { j = JSON.parse(line); } catch { continue; }
  try { const o = await r.renderLine(j.text, { voice: j.voice, speed: j.speed }); if (j.out) writeFileSync(j.out, Buffer.from(o.audio.buffer, o.audio.byteOffset, o.audio.byteLength)); console.log(JSON.stringify({ id: j.id, ok: true, sampleRate: o.sampleRate, samples: o.audio.length, phonemes: o.phonemes, lexiconHits: o.lexiconHits, pieces: o.pieces, ...(o.sounds ? { sounds: o.sounds } : {}) })); }
  catch (e) { console.log(JSON.stringify({ id: j.id, ok: false, error: String(e?.message ?? e).slice(0, 300) })); }
}
