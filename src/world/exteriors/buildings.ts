/**
 * The slice's hero buildings (docs/plans/exteriors_slice.md §1). World coordinates come from the game's own footprints
 * (public/data/chunks), heights from NYC footprint LiDAR; storey heights and facade grammar from period and
 * public-domain sources listed in the plan. Only board 1's building is specified so far.
 */
import type { BuildingSpec } from './facade';

export const HERO_BUILDINGS: Record<string, BuildingSpec> = {
  /** Western Union Telegraph Building, 186 Fifth Ave (SW corner of 5th Ave and 23rd St), Henry J. Hardenbergh, 1883–84.
   *  Red pressed brick with stone and terracotta trim, 6 floors + slate mansard with gabled dormers (7 storeys).
   *  Footprint 30.5 m on 23rd St × 8.7 m on Fifth (game id 3742, LiDAR roof 31.1 m above the road). */
  wu186: {
    id: 'wu186', name: 'Western Union Building', address: '186 Fifth Avenue', gameId: 3742,
    bbox: [-63.29, -32.72, -16.3, -7.59],
    floors: [
      { kind: 'shop', h: 5.2, courseAbove: 0.32 },
      { kind: 'arched', h: 4.2, sill: 0.8, head: 3.75, w: 1.5, courseAbove: 0.2 },
      { kind: 'paired', h: 4.0, sill: 0.7, head: 3.35, panels: true },
      { kind: 'paired', h: 3.8, sill: 0.7, head: 3.2 },
      { kind: 'paired', h: 3.8, sill: 0.7, head: 3.2, courseAbove: 0.2 },
      { kind: 'arched', h: 3.9, sill: 0.6, head: 3.45, w: 1.3, panels: true },
    ],
    cornice: { h: 1.5, proj: 0.62 },
    mansard: { h: 4.4, inset: 1.8, dormers: true },
    roofH: 30.8,
    reveal: 0.24,
    faces: [
      // 23rd St (north), from the Fifth Ave corner west to the party wall
      { a: [-32.74, -16.3], b: [-63.27, -16.3], kind: 'street', bay: 3.75, margin: 0.85, hipA: true },
      // Fifth Ave (east), from the south party wall north to the corner; fire escape on the south bay
      { a: [-32.73, -7.6], b: [-32.74, -16.3], kind: 'street', bay: 3.6, margin: 0.75, hipB: true, fireEscape: { bays: [0], fromFloor: 1 } },
      // west party wall over No. 669's roof (21 m)
      { a: [-63.27, -16.3], b: [-63.25, -7.59], kind: 'party', from: 20.8 },
    ],
  },
};
/** LiDAR shell height (m above the road) of each replaced building, to find its base from the streamed shell. */
export const SHELL_HEIGHT: Record<string, number> = { wu186: 31.1 };
