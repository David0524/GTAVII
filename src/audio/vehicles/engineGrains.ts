/**
 * Recorded engine sources for the hybrid player-car engine (CC0; docs/licenses/ASSETS.md, built by
 * tools/audio/engine-grains.ts into public/audio/engines/). Loaded per class when a car is attached; the firing
 * pulses are found here (pitch marks) so the 't74-grains' worklet can re-time them to any rpm.
 */
import { Biquad } from '../worklets/dsp';

export interface GrainSource { cls: string; data: Float32Array; marks: Float32Array; f0: number; rpm: number; cyl: number; strokes: number; bytes: number }
interface IndexEntry { opus: string; aac: string; f0: number; rpm: number; cyl: number; strokes: number }

/**
 * Pitch marks: one per firing pulse. Band-pass the recording around its firing frequency (twice, forward then
 * backward, so there is no phase drift), take upward zero crossings, and keep their spacing within 0.55-1.8 of the
 * local period (merging stutters, filling dropouts) so every grain is one pulse.
 */
export function pitchMarks(x: Float32Array, sr: number, f0: number): Float32Array {
  const y = new Float32Array(x.length); let b = new Biquad().set('bp', f0, 1.2, sr);
  for (let i = 0; i < x.length; i++) y[i] = b.run(x[i]);
  b = new Biquad().set('bp', f0, 1.2, sr); for (let i = x.length - 1; i >= 0; i--) y[i] = b.run(y[i]);
  const P0 = sr / f0, out: number[] = []; let P = P0;
  for (let i = 1; i < y.length; i++) {
    if (!(y[i - 1] < 0 && y[i] >= 0)) continue;
    const t = i - 1 + -y[i - 1] / (y[i] - y[i - 1]);
    if (!out.length) { out.push(t); continue; }
    const d = t - out[out.length - 1];
    if (d < 0.55 * P) continue;
    if (d > 1.8 * P) { const n = Math.round(d / P); for (let k = 1; k < n; k++) out.push(out[out.length - 1] + d / n); }
    out.push(t); P += (Math.min(1.4 * P0, Math.max(0.7 * P0, d / Math.max(1, Math.round(d / P)))) - P) * 0.2;
  }
  return Float32Array.from(out);
}

export class EngineGrains {
  private index: Promise<Record<string, IndexEntry> | null> | null = null;
  private cache = new Map<string, Promise<GrainSource | null>>();
  stats = { loaded: [] as string[], bytes: 0, markMs: 0, failures: [] as string[] };
  constructor(private ctx: BaseAudioContext, private baseUrl: string) {}
  private codec(): 'opus' | 'aac' { try { return document.createElement('audio').canPlayType('audio/webm; codecs="opus"') === 'probably' ? 'opus' : 'aac'; } catch { return 'aac'; } }
  /** The class's recording, or null when there is none (the engine stays fully procedural). */
  get(cls: string): Promise<GrainSource | null> {
    let p = this.cache.get(cls); if (p) return p;
    p = (async () => {
      this.index ??= fetch(this.baseUrl + 'audio/engines/engines.json').then((r) => (r.ok ? r.json() : null)).catch(() => null);
      const idx = await this.index; const e = idx?.[cls]; if (!e) return null;
      for (const c of this.codec() === 'opus' ? ['opus', 'aac'] as const : ['aac'] as const) {
        try {
          const r = await fetch(this.baseUrl + e[c]); if (!r.ok) throw new Error(String(r.status));
          const buf = await this.ctx.decodeAudioData(await r.arrayBuffer()); const data = buf.getChannelData(0).slice();
          const t0 = performance.now(); const marks = pitchMarks(data, buf.sampleRate, e.f0); this.stats.markMs += performance.now() - t0;
          this.stats.loaded.push(cls); this.stats.bytes += data.byteLength;
          return { cls, data, marks, f0: e.f0, rpm: e.rpm, cyl: e.cyl, strokes: e.strokes, bytes: data.byteLength };
        } catch (err) { this.stats.failures.push(`${cls} ${c}: ${err}`); }
      }
      return null;
    })();
    this.cache.set(cls, p); return p;
  }
}
