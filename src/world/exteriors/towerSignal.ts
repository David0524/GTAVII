/**
 * The lantern of the Met Life tower tells the time after dark by flashes: one to four for the quarters, then on the hour a pause and the hour's strokes (the
 * order is narrative's design). Between signals it burns low. Real seconds, whatever the game clock's speed; a jump of the clock (a rest, a scene) rings nothing.
 */
const LIT = 0.55, QUARTER = 1, PAUSE = 1.5, HOUR = 1.3;
/** glow of the lantern: low between signals and between flashes, high in a flash */
export const LOW = 0.3, DARK = 0.04, HIGH = 2.6;
/** the glow `t` seconds into the signal of quarter q (1 to 4) with `hour` strokes (0: none); null when it is over */
export function signalAt(t: number, q: number, hour: number): number | null {
  if (t < q * QUARTER) return t % QUARTER < LIT ? HIGH : DARK;
  const h = t - q * QUARTER - PAUSE; if (!hour || h >= hour * HOUR) return hour || t >= q * QUARTER + PAUSE ? null : DARK;
  return h < 0 ? DARK : h % HOUR < LIT ? HIGH : DARK;
}
export class TowerSignal {
  private last: number | null = null; private t = 0; private q = 0; private hour = 0;
  update(minutes: number, dt: number): number {
    const was = this.last, m = ((minutes % 1440) + 1440) % 1440; this.last = m;
    if (this.q) this.t += dt;
    if (was !== null) { const step = (m - was + 1440) % 1440, now = Math.floor(m / 15); if (step > 0 && step < 3 && now !== Math.floor(was / 15)) { const k = now % 4; this.q = k || 4; this.hour = k ? 0 : (now / 4) % 12 || 12; this.t = 0; } else if (step >= 3) this.q = 0; }
    if (!this.q) return LOW; const g = signalAt(this.t, this.q, this.hour); if (g === null) { this.q = 0; return LOW; } return g;
  }
}
