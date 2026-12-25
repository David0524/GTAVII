/**
 * The day's clouds and the air's haze (weather, 2026-12-23). Pure (no three): tests/air.test.ts.
 *   clouds   a dry day is clear, has thin high cloud, or broken cumulus, by its date: a save and a reload see the same sky.
 *   haze     clear air on ordinary days, real haze on the few hot humid ones; rain washes it out, so the air after it is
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
/** The air's extinction per metre: a wall at distance d keeps exp(-d * haze) of its contrast. An ordinary
 *  day is clear: 1.05e-4, the rush hours 0.3e-4 more, 6 % gone at 500 m (the owner, 2026-12-24: the air looked dusty); a hot humid day at most 2.5e-4 (oversight); just after rain 1.1e-4; in the usual
 *  rain (0.7) 3.8e-4, in a cloudburst 1.1e-3 (measured: 0.16 R^0.74 per km, so 3 and 13 mm/h). (Halved 2026-12-24: the haze is brighter than a wall in shade, so a wall loses about three times what this says.) */
export function hazeAt(minutes: number, wet: number, rain: number, hot = 0, seen: number | null = null): number {
  const h = minutes / 60, dry = seen ?? Math.min(2.5e-4, 1.05e-4 + 0.3e-4 * Math.min(1, bump(h, 8.4, 1.4) + bump(h, 17.8, 1.9)) + 0.3e-4 * bump(h, 5.8, 1.5) + 1.45e-4 * hot);
  const washed = Math.min(1, wet / 0.5), air = dry + (1.1e-4 - dry) * washed * washed * (3 - 2 * washed);
  return air + (1.1e-3 - air) * Math.pow(Math.min(1, rain), 3.6);
}
/** 0..1 the low mist over warm wet asphalt: the first few minutes after the rain stops, most in the day's warmth */
export const mistAt = (wet: number, rain: number, sunEl: number): number => Math.min(1, Math.max(0, (wet - 0.78) / 0.2)) * Math.max(0, 1 - rain * 4) * (0.4 + 0.6 * Math.min(1, Math.max(0, sunEl / 25)));

const pick = (date: string, salt: number) => { let h = salt; for (let i = 0; i < date.length; i++) h = Math.imul(h ^ date.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; return (h >>> 0) / 4294967296; };
/** 0 or 0.6..1: a day over about 32 degrees C; three in ten in July and August, fewer in June and September */
export const hotDay = (date: string): number => { const m = Number(date.slice(5, 7)), r = pick(date, 0x1974); return r < (m === 7 || m === 8 ? 0.3 : 0.12) ? 0.6 + 0.4 * pick(date, 77) : 0; };
/** 0..1 how the air boils over the road: sun on dry asphalt, most between one and five */
export const heatAt = (hot: number, minutes: number, wet: number, overcast: number): number => hot * bump(minutes / 60, 14.8, 3) * Math.max(0, 1 - wet * 8) * (1 - overcast);
/** 0..1 ground fog over the parks at dawn, on about two mornings in five; the sun has burnt it off by eight */
export const dawnFogAt = (date: string, minutes: number, rain: number): number => { const h = minutes / 60, r = pick(date, 0x5a5a); return r < 0.42 && h > 2 && h < 8.2 ? (0.55 + 0.45 * pick(date, 5)) * (h < 5.6 ? bump(h, 5.6, 1.6) : bump(h, 5.6, 1)) * (1 - Math.min(1, rain * 3)) : 0; };
/** parks big enough to hold it: x0, z0, x1, z1 (from the city data; Madison Square first) */
export const FOG_PARKS: readonly (readonly [number, number, number, number])[] = [[0, -269, 126, -47], [-1400, -421, -1200, -361], [-1138, -497, -894, -451], [-1103, -264, -984, -203], [-276, -1491, -200, -1433]];
