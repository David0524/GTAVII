/**
 * Voice-bank sync marker (tools/audio/voices.ts writes it, VoiceLibrary finds it): a 20 ms 1 kHz Hann-windowed tone
 * burst at BANK_MARK_AT in each bank's lead-in, before the first line (which starts at BANK_LEAD), so it's never part
 * of a slice. Cross-correlating the decoded bank against it measures the decoder's lead-in to the sample.
 */
export const BANK_MARK_AT = 0.05, BANK_LEAD = 0.3;
export function bankMarker(sr: number): Float32Array {
  const n = Math.round(0.02 * sr), x = new Float32Array(n);
  for (let i = 0; i < n; i++) x[i] = 0.5 * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / n)) * Math.sin(2 * Math.PI * 1000 * i / sr);
  return x;
}
/** Where the marker starts in `x` (seconds), searched in the first `maxS` seconds; null if no clear peak. */
export function findMarker(x: Float32Array, sr: number, maxS = 0.6): number | null {
  const m = bankMarker(sr), em = Math.sqrt(m.reduce((s, v) => s + v * v, 0)), N = Math.min(x.length - m.length, Math.round(maxS * sr)); let best = 0, at = -1;
  for (let d = 0; d < N; d++) { let s = 0, e = 0; for (let i = 0; i < m.length; i++) { const v = x[d + i]; s += v * m[i]; e += v * v; } const c = s / (em * Math.sqrt(e) + 1e-12); if (c > best) { best = c; at = d; } }
  return best > 0.6 && at >= 0 ? at / sr : null;
}
