/**
 * Places where crowds wait and leave their mark, for streets/dressing.ts. World meters.
 *   foot     litter blown against a round building's foot, from angle a0 to a1 (radians, 0 = east, up to PI = south, +z)
 *   line     litter caught along a line (police sawhorses, a railing)
 *   stains   spills and trodden gum round a point, thick in the middle, `n` of them within r
 */
export type Place = { kind: 'foot'; x: number; z: number; r: number } | { kind: 'line'; ax: number; az: number; bx: number; bz: number } | { kind: 'stains'; x: number; z: number; r: number; n: number };
/** Madison Square Garden (exteriors 2, 24 Dec): the drum, its two marquees and the sawhorses before them */
export const PLACES: Place[] = [
  { kind: 'foot', x: -788.8, z: -744.4, r: 64.4 },
  { kind: 'stains', x: -788.8, z: -813, r: 13, n: 80 }, { kind: 'stains', x: -788.8, z: -675.6, r: 11, n: 60 },
  { kind: 'line', ax: -806, az: -815.5, bx: -771, bz: -815.5 }, { kind: 'line', ax: -806, az: -673.3, bx: -771, bz: -673.3 },
];
/** litter baskets for the same places: x, z, yaw (tools/streets/shopWork.ts puts them in the list) */
export const BASKETS: [number, number, number][] = [[-809, -820.5, 0.3], [-768.5, -820.5, 1.1], [-811, -674.6, 2.0], [-766.5, -674.6, 0.7]];
