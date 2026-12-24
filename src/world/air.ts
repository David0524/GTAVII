/**
 * The day's clouds and the air's haze (weather, 2026-12-23). Pure (no three): tests/air.test.ts.
 *   clouds   a dry day is clear, has thin high cloud, or broken cumulus, by its date: a save and a reload see the same sky.
 *   haze     1974 June in Midtown: humid and smoggy. Thickest at the rush hours; rain washes it out, so the air after it is
 *            crisp, with only a low mist over the warm wet asphalt for the first minutes.
 */
export type Clouds = 'clear' | 'high' | 'broken';
/** share of the direct sun that cloud shadows take where they fall, and of the sky they cover */
export const CLOUD_SHADE: Record<Clouds, { depth: number; cover: number }> = { clear: { depth: 0, cover: 0 }, high: { depth: 0.25, cover: 0.55 }, broken: { depth: 0.87, cover: 0.38 } };

/** share of the sky the clouds cover, 0..1, for the light: 1 is overcast. Thin high cloud whitens the sky more than it hides it. */
export const cloudCover = (c: Clouds, overcast: number): number => { const own = c === 'broken' ? 0.4 : c === 'high' ? 0.25 : 0; return own + (1 - own) * overcast; };

export function cloudsFor(date: string): Clouds {
  let h = 2166136261; for (let i = 0; i < date.length; i++) h = Math.imul(h ^ date.charCodeAt(i), 16777619);
  h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13;
  const r = (h >>> 0) / 4294967296;
  return r < 0.34 ? 'clear' : r < 0.62 ? 'high' : 'broken';
}

const bump = (x: number, c: number, w: number) => Math.exp(-(((x - c) / w) ** 2));
/** The air's extinction per metre: a wall at distance d keeps exp(-d * haze) of its contrast. A clean noon 2.2e-4; the rush
 *  hours 8.1e-4, a third gone at 500 m; just after rain 1.1e-4; in heavy rain 1.4e-3. */
export function hazeAt(minutes: number, wet: number, rain: number): number {
  const h = minutes / 60, dry = 2.2e-4 + 5.9e-4 * Math.min(1, bump(h, 8.4, 1.4) + bump(h, 17.8, 1.9)) + 2e-4 * bump(h, 5.8, 1.5);
  const washed = Math.min(1, wet / 0.5), air = dry + (1.1e-4 - dry) * washed * washed * (3 - 2 * washed);
  return air + (1.4e-3 - air) * Math.min(1, rain);
}
/** 0..1 the low mist over warm wet asphalt: the first few minutes after the rain stops, most in the day's warmth */
export const mistAt = (wet: number, rain: number, sunEl: number): number => Math.min(1, Math.max(0, (wet - 0.78) / 0.2)) * Math.max(0, 1 - rain * 4) * (0.4 + 0.6 * Math.min(1, Math.max(0, sunEl / 25)));
