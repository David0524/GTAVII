/**
 * The CC0 field-recording layer, blended with the synthesis (which stays as the fallback: recordings off, not yet
 * loaded, or a family with no recording plays exactly what it did before).
 *
 * Level matching is measured, not guessed: the first time a recorded family is used, its variants' active level (mean
 * square of the loudest half of 10 ms frames, so the gaps between calls don't count) is matched to the synthesized
 * family's, whose level the mix was already tuned with. The choice between the two draws from its own generator, so
 * turning recordings on or off never moves any other random event.
 */
import type { Env } from '../env';
import { Rng } from '../worklets/dsp';

/**
 * Active-level matching leaves the recorded calls 1.2 dB under the synthesized ones by loudness (K-weighted, the bird
 * stem at dawn in Bryant Park: tools/audio/realism-check.ts C): the recordings' energy sits lower in the band. +1.2 dB.
 */
const PERCEIVED = 10 ** (1.2 / 20);

export function activeMs(bufs: AudioBuffer[]): number {
  const fr: number[] = [];
  for (const b of bufs) { const x = b.getChannelData(0), n = Math.max(1, Math.round(0.01 * b.sampleRate)); for (let i = 0; i + n <= x.length; i += n) { let a = 0; for (let j = i; j < i + n; j++) a += x[j] * x[j]; fr.push(a / n); } }
  if (!fr.length) return 0; fr.sort((a, b) => b - a); const h = Math.max(1, fr.length >> 1); let s = 0; for (let i = 0; i < h; i++) s += fr[i]; return s / h;
}

export class RecBlend {
  private trims = new Map<string, number>(); private rng = new Rng(5150);
  stats = { rec: 0, synth: 0, trims: {} as Record<string, number> };
  constructor(private env: Env) {}
  /**
   * Which family to play for the synthesized family `fam` ('bird.robin'), with the gain factor that matches the
   * recording to it. `share`: how often the recording plays when it's there (the rest stay synthesized: two sources of
   * variation instead of one, and the synthesis keeps calls the recordings don't have).
   */
  pick(fam: string, share = 0.7): { fam: string; gain: number } {
    const env = this.env, r = `rec.${fam}`, u = this.rng.next();
    if (!env.recordings || !env.bank.has(r) || u >= share) { this.stats.synth++; return { fam, gain: 1 }; }
    this.stats.rec++; return { fam: r, gain: this.trim(fam, r) };
  }
  /**
   * A species with no synthesized counterpart: recorded or nothing (with recordings off, the synthesized birds stand in
   * as before). `ref`: the synthesized bird its active level is matched to.
   */
  recOnly(fam: string, ref: string): { fam: string; gain: number } | null {
    const env = this.env, r = `rec.${fam}`; if (!env.recordings || !env.bank.has(r)) return null;
    this.stats.rec++; return { fam: r, gain: this.trim(ref, r) };
  }
  /** Gain that brings recorded family `r` to synthesized family `fam`'s active level (1 when the synth isn't resident). */
  trim(fam: string, r: string): number {
    let t = this.trims.get(r); if (t !== undefined) return t;
    const a = activeMs(this.env.bank.buffersOf(fam)) * this.env.bank.gainOf(fam) ** 2, b = activeMs(this.env.bank.buffersOf(r));
    t = a > 0 && b > 0 ? Math.min(4, Math.max(0.05, Math.sqrt(a / b) * PERCEIVED)) : 1; this.trims.set(r, t); this.stats.trims[r] = +(20 * Math.log10(t)).toFixed(1); return t;
  }
}
