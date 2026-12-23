/**
 * Where Con Edison's steam comes up (weather, 2026-12-23). One list for the picture (render/Steam.ts), the sound and anyone
 * who must keep off. Pure (no three). Manholes leak in the carriageway; a stack is the orange and white chimney a crew sets
 * over a bad leak, in the parking lane so traffic passes it.
 * The first two are audio's own (audio/world/ambience.ts); its other avenue vents have no picture yet.
 */
export interface SteamVent { id: string; kind: 'manhole' | 'stack'; x: number; z: number; /** 0..1 how much it leaks */ strength: number }
const m = (x: number, z: number, strength: number): SteamVent => ({ id: `m${x}_${z}`, kind: 'manhole', x, z, strength });
export const STEAM_VENTS: readonly SteamVent[] = [
  { id: 'prow', kind: 'manhole', x: 7, z: -24, strength: 0.7 },          // 23rd St off the Flatiron's prow
  { id: 'fifth25', kind: 'manhole', x: -14, z: -186, strength: 0.8 },    // Fifth at 25th
  { id: 'w23', kind: 'manhole', x: -44, z: -33.5, strength: 0.75 },      // W 23rd, between Fifth and Sixth
  { id: 'w23stack', kind: 'stack', x: -58, z: -24.2, strength: 1 },
  { id: 'madison25', kind: 'manhole', x: 134, z: -118, strength: 0.6 },
  { id: 'herald34', kind: 'manhole', x: -326, z: -928, strength: 0.8 },  // Sixth Avenue below Herald Square
  { id: 'heraldstack', kind: 'stack', x: -338.6, z: -948, strength: 1 },
  { id: 'heraldbway', kind: 'manhole', x: -384, z: -1006, strength: 0.7 },
  { id: 'w34', kind: 'manhole', x: -352, z: -906, strength: 0.6 },
  // singles over the rest of the map, at least 330 m apart, in the carriageway between crossings
  m(-333, -2156, 0.55), m(593, -2051, 0.85), m(-1472, -1954, 0.75),
  m(168, -1951, 0.85), m(-488, -1792, 0.75), m(-886, -1662, 0.65),
  m(-1342, -1545, 0.75), m(566, -1467, 0.65), m(-25, -1344, 0.55),
  m(-903, -1069, 0.65), m(297, -956, 0.55), m(-1431, -953, 0.85),
  m(-581, -668, 0.55), m(-47, -667, 0.85), m(-1160, -636, 0.75),
  m(-1588, -586, 0.85), m(299, -473, 0.75), m(-333, -373, 0.65),
  m(-569, -117, 0.75), m(-1151, 18, 0.65), m(-872, 258, 0.55),
  m(452, 327, 0.65), m(-285, 354, 0.55), m(-18, 552, 0.85),
];
export const STACK_H = 2.9;

/** How much steam shows, 0.3 .. 1: condensation needs cool or wet air, so a June noon is thin and see-through, a wet night thick. */
export function steamAmount(minutes: number, wet: number, rain: number): number {
  const h = minutes / 60, night = Math.min(1, Math.max(0, Math.cos(((h - 3.5) / 24) * Math.PI * 2) * 0.5 + 0.5)), late = Math.min(1, Math.max(0, (Math.abs(h - 13) - 6.8) / 1.6));
  return Math.min(1, (0.35 + 0.35 * night + 0.25 * wet + 0.2 * rain) * (0.82 + 0.18 * late)); // (it is squared: a third less by day)
}
