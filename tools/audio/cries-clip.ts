/** The screams and gasps one after another -> shots/audio/cries.ogg, with what makes a scream one: pitch, and how much of its loudness flutters at 30-150 Hz. npx tsx tools/audio/cries-clip.ts */
import { spawnSync } from 'node:child_process'; import { tmpdir } from 'node:os'; import { join } from 'node:path'; import { rmSync } from 'node:fs'; import ffmpegPath from 'ffmpeg-static'; import { BAKERS } from '../../src/audio/synth/bake'; import { writeWavFloat } from './wav';
const sr = 48000, all: number[] = [];
for (const k of ['voice.scream.woman', 'voice.scream.man', 'voice.gasp.woman', 'voice.gasp.man']) for (let v = 0; v < 3; v++) {
  const t0 = performance.now(), x = BAKERS[k].bake(100 + v * 37, sr), ms = performance.now() - t0; let bad = 0, pk = 0; for (const s of x) { if (!Number.isFinite(s)) bad++; pk = Math.max(pk, Math.abs(s)); }
  const dft = (y: Float32Array | number[], f: number, r: number) => { let a = 0, b = 0; for (let i = 0; i < y.length; i++) { a += y[i] * Math.cos(2 * Math.PI * f * i / r); b += y[i] * Math.sin(2 * Math.PI * f * i / r); } return Math.hypot(a, b); };
  const mid = x.slice(Math.round(0.15 * sr), Math.round(0.5 * sr)); let f0 = 0, m = 0; for (let f = 250; f < 5000; f += 10) { const p = dft(mid, f, sr); if (p > m) { m = p; f0 = f; } }
  const e: number[] = [], w = 48; for (let i = 0; i + w * 4 < mid.length; i += w) { let s = 0; for (let j = 0; j < w * 4; j++) s += mid[i + j] ** 2; e.push(Math.sqrt(s / (w * 4))); } const mean = e.reduce((a, b) => a + b, 0) / e.length, ac = e.map((q) => q / mean - 1); let ro = 0; for (let f = 30; f <= 150; f += 3) ro = Math.max(ro, 2 * dft(ac, f, 1000) / ac.length);
  console.log(`${k} ${v}: strongest at ${f0} Hz, flutter ${(ro * 100).toFixed(0)}%, peak ${pk.toFixed(2)}, ${bad} bad, baked in ${ms.toFixed(0)} ms`); all.push(...x, ...new Array(sr * 0.4).fill(0));
}
const w = join(tmpdir(), 'cries.wav'), f = Float32Array.from(all); writeWavFloat(w, f, f, sr); spawnSync(ffmpegPath as unknown as string, ['-loglevel', 'error', '-y', '-i', w, '-c:a', 'libopus', '-b:a', '96k', 'shots/audio/cries.ogg']); rmSync(w);
