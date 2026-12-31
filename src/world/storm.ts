/**
 * Thunderstorms (weather, 2026-12-24). Pure (no three): tests/storm.test.ts. Some rainy days are stormy, by their date. A strike is a place and
 * up to three strokes; the picture (render/Lightning.ts) and the sound (thunder comes `distance / 340` s later) read the same ones.
 */
export interface Strike { /** m from the camera */ distance: number; /** radians, world: atan2(z, x) */ bearing: number; /** cloud to ground: a bolt can be seen */ ground: boolean; /** s after the strike began, and how bright, 0..1 */ strokes: { t: number; k: number }[]; seed: number }

export function stormy(date: string): boolean {
  let h = 2166136261; for (let i = 0; i < date.length; i++) h = Math.imul(h ^ date.charCodeAt(i), 16777619);
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15; return (h >>> 0) / 4294967296 < 0.4;
}
const rng = (s: number) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

export function makeStrike(seed: number): Strike {
  const r = rng(seed), distance = 350 + 8500 * r() ** 1.6, n = 1 + Math.floor(r() * 2.99), strokes = [{ t: 0, k: 0.7 + 0.3 * r() }];
  for (let i = 1; i < n; i++) strokes.push({ t: strokes[i - 1].t + 0.34 + 0.12 * r(), k: 0.35 + 0.6 * r() }); // never more than three flashes a second (WCAG 2.3.1)
  return { distance, bearing: r() * Math.PI * 2, ground: r() < 0.6, strokes, seed };
}
/** seconds until the next strike, for a storm of strength 0..1 */
export const nextStrikeIn = (u: number, strength: number): number => 2.2 - Math.log(Math.max(1e-4, 1 - u)) * (24 - 17 * strength);
/** how bright the street is lit `t` seconds in: 1 is a strike overhead. `gentle` (the "reduce flashing" setting): one slow, dim glow */
export function flashAt(s: Strike, t: number, gentle: boolean): number {
  const near = 1 / (1 + (s.distance / 1000) ** 2);
  if (gentle) return t < 0 ? 0 : 0.2 * near * Math.min(1, t / 0.4) * Math.exp(-Math.max(0, t - 0.4) / 0.8);
  let k = 0; for (const o of s.strokes) if (t >= o.t) k = Math.max(k, o.k * Math.exp(-(t - o.t) / 0.085));
  return k * near;
}
export const strikeOver = (s: Strike, t: number): boolean => t > s.strokes[s.strokes.length - 1].t + 0.8 && t > 3;

/** what the storm is doing now; `listeners` get each strike the moment it flashes (sound) */
export const storm = {
  strength: 0, strike: null as Strike | null, t: 0, flash: 0, listeners: new Set<(s: Strike) => void>(),
  /** ?storm=1 */ pinned: false,
  wait: 4, count: 0,
  /** for a rig: a strike held at its first instant */
  hold: null as Strike | null, make: makeStrike,
};
/** `thunder`: the hour's own record (world/climate.ts); null: by the date */
export function updateStorm(dt: number, date: string, rain: number, gentle: boolean, thunder: boolean | null = null): void {
  const s = storm, want = (s.pinned || (thunder ?? stormy(date))) && rain > 0.35 ? Math.min(1, (rain - 0.35) / 0.4) : 0;
  s.strength += (want - s.strength) * Math.min(1, dt / 6); if (s.strength < 0.01 && !want) s.strength = 0;
  if (s.hold) { s.strike = s.hold; s.t = 0.01; s.flash = flashAt(s.hold, 0.01, gentle); return; }
  if (s.strike) { s.t += dt; s.flash = flashAt(s.strike, s.t, gentle); if (strikeOver(s.strike, s.t)) { s.strike = null; s.flash = 0; } }
  else if (s.strength > 0.2 && (s.wait -= dt) <= 0) {
    s.count++; const seed = Math.imul(s.count, 2654435761) ^ date.length * 7919 ^ date.charCodeAt(date.length - 1) * 104729;
    s.strike = makeStrike(seed); s.t = 0; s.flash = flashAt(s.strike, 0, gentle); s.wait = nextStrikeIn(rng(seed ^ 0x55aa)(), s.strength); for (const f of s.listeners) f(s.strike);
  }
}
