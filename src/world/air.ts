/**
 * The day's clouds and the air's haze (weather, 2026-12-23). Pure (no three): tests/air.test.ts.
 *   clouds   a dry day is clear, has thin high cloud, or broken cumulus, by its date: a save and a reload see the same sky.
 *   haze     1974 June in Midtown: humid and smoggy. Thickest at the rush hours and after rain, thinnest before noon.
 */
export type Clouds = 'clear' | 'high' | 'broken';
/** share of the direct sun that cloud shadows take where they fall, and of the sky they cover */
export const CLOUD_SHADE: Record<Clouds, { depth: number; cover: number }> = { clear: { depth: 0, cover: 0 }, high: { depth: 0.18, cover: 0.55 }, broken: { depth: 0.8, cover: 0.38 } };

/** share of the sky the clouds cover, 0..1, for the light: 1 is overcast. Thin high cloud whitens the sky more than it hides it. */
export const cloudCover = (c: Clouds, overcast: number): number => { const own = c === 'broken' ? 0.4 : c === 'high' ? 0.25 : 0; return own + (1 - own) * overcast; };

export function cloudsFor(date: string): Clouds {
  let h = 2166136261; for (let i = 0; i < date.length; i++) h = Math.imul(h ^ date.charCodeAt(i), 16777619);
  h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13;
  const r = (h >>> 0) / 4294967296;
  return r < 0.34 ? 'clear' : r < 0.62 ? 'high' : 'broken';
}

const bump = (x: number, c: number, w: number) => Math.exp(-(((x - c) / w) ** 2));
/** 0 (a clean summer day) .. 1 (you can't see ten blocks) */
export function hazeAt(minutes: number, wet: number, rain: number): number {
  const h = minutes / 60, rush = 0.22 * bump(h, 8.4, 1.3) + 0.26 * bump(h, 17.8, 1.7), dawn = 0.18 * bump(h, 5.8, 1.8);
  return Math.min(1, Math.max(0, 0.1 + rush + dawn + 0.3 * wet * (1 - rain) + 0.75 * rain));
}
/** the fog's start and end (m); k = 0 is what the game shipped with */
export const fogRange = (k: number): [near: number, far: number] => [250 * (1 - 0.8 * k), 3800 * (1 - 0.72 * k)];
