/**
 * One wind for everything that shows it (weather, 2026-12-24): rain and steam already lean with `Rain.wind`; papers and flags take the gusts.
 * Pure (no three): tests/gusts.test.ts. Between buildings the wind runs along the street, so a paper never blows into a wall.
 */
/** 0..1.6: a slow swell with gusts on it, travelling downwind. `strength` 0..1: a still day .. a storm */
export function gustAt(t: number, x: number, z: number, strength: number): number {
  const s = (x * 0.93 + z * 0.36) / 9, a = Math.sin(t * 0.23 - s * 0.21) * 0.5 + 0.5, b = Math.max(0, Math.sin(t * 0.61 - s * 0.47 + Math.sin(t * 0.17) * 2));
  return (0.12 + 0.88 * strength) * (0.25 + 0.55 * a + 0.8 * b * b * b);
}
/** how windy a day is, 0.15..0.7 by its date, and more as rain or a storm comes */
export function windiness(date: string, rain: number, stormStrength: number): number {
  let h = 99; for (let i = 0; i < date.length; i++) h = Math.imul(h ^ date.charCodeAt(i), 16777619); h ^= h >>> 14; h = Math.imul(h, 0x7feb352d); h ^= h >>> 13;
  return Math.min(1, 0.15 + 0.55 * ((h >>> 0) / 4294967296) ** 1.5 + 0.25 * rain + 0.4 * stormStrength);
}
export interface Paper { x: number; y: number; z: number; dx: number; dz: number; v: number; vy: number; side: number; roll: number; yaw: number; seed: number }
/** one step: it lies until a gust is strong enough, tumbles along its street, settles. Wet paper sticks. Returns false when it left `reach` */
export function stepPaper(p: Paper, dt: number, gust: number, wet: number, ground: number, wind: { x: number; z: number }): void {
  const along = wind.x * p.dx + wind.z * p.dz >= 0 ? 1 : -1, grip = 0.42 + 0.35 * p.seed + wet * 3, lift = gust - grip, high = p.y - ground;
  if (lift > 0 || high > 0.04) {
    const want = along * Math.max(0, gust) * (2.6 + 2.2 * p.seed); p.v += (want - p.v) * Math.min(1, dt * 1.6);
    p.vy += (Math.max(0, lift) * (7 + 5 * p.seed) - 3.4 - p.vy * 1.8) * dt; if (high <= 0.02 && lift > 0.05 && p.vy < 0.4) p.vy = 0.5 + lift * 1.6;
    p.roll += p.v * dt * 3.2; p.yaw += Math.sin(p.roll * 0.7 + p.seed * 9) * dt * 1.8;
  } else { p.v *= Math.exp(-dt * 5); p.vy = 0; const flat = Math.round(p.roll / Math.PI) * Math.PI; p.roll += (flat - p.roll) * Math.min(1, dt * 6); }
  p.x += p.dx * p.v * dt; p.z += p.dz * p.v * dt; p.y = Math.min(ground + 5, Math.max(ground, p.y + p.vy * dt));
  if (p.y <= ground && p.vy < 0) p.vy = 0;
}
