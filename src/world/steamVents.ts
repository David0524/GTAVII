/**
 * Where Con Edison's steam comes up (weather, 2026-12-23). One list for the picture (render/Steam.ts), the sound and anyone
 * who must keep off. Pure (no three). Manholes leak in the carriageway; a stack is the orange and white chimney a crew sets
 * over a bad leak, in the parking lane so traffic passes it.
 * The first two are audio's own (audio/world/ambience.ts); its other avenue vents have no picture yet.
 */
export interface SteamVent { id: string; kind: 'manhole' | 'stack'; x: number; z: number; /** 0..1 how much it leaks */ strength: number }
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
];
export const STACK_H = 2.9;

/** How much steam shows, 0.35 .. 1: condensation needs cool or wet air, so a June noon is thin and a wet night thick. */
export function steamAmount(minutes: number, wet: number, rain: number): number {
  const h = minutes / 60, night = Math.min(1, Math.max(0, Math.cos(((h - 3.5) / 24) * Math.PI * 2) * 0.5 + 0.5));
  return Math.min(1, 0.35 + 0.35 * night + 0.25 * wet + 0.2 * rain);
}
