/**
 * Places where crowds wait and leave their mark, for streets/dressing.ts. World meters.
 *   foot     litter blown against a round building's foot, from angle a0 to a1 (radians, 0 = east, up to PI = south, +z)
 *   line     litter caught along a line (police sawhorses, a railing)
 *   damp     where pails and hoses drip the whole morning: water marks and dirt settled in them, `n` along a line, `w` wide
 *   worn     a big paved field in x0..x1, z0..z1: squares poured again in another gray, cracks filled with tar, old gum everywhere, butts, a truck's tracks
 *   stains   spills and trodden gum round a point, thick in the middle, `n` of them within rx by rz
 */
export type Place = /** private ground laid in slabs of its own: a ring x, z, …; slab size, reflectance; dark strips let in, each from x, z to x, z */ { kind: 'slabs'; ring: number[]; step: number; tone: number; strips: [number, number, number, number][] } | { kind: 'worn'; x0: number; z0: number; x1: number; z1: number; /** 1 a plaza; 2 to 3 a block nobody sweeps: more papers and gum, spills all along, no trucks */ filth?: number } | { kind: 'damp'; ax: number; az: number; bx: number; bz: number; w: number; n: number } | { kind: 'foot'; x: number; z: number; r: number } | { kind: 'line'; ax: number; az: number; bx: number; bz: number } | { kind: 'stains'; x: number; z: number; rx: number; rz: number; n: number };
/** x0, x1, z0, z1: the Garden's ticket booths and program stands */
export const KEEP: [number, number, number, number][] = [[-797, -794, -811, -807], [-783.5, -781, -811, -807], [-797, -794, -682, -678], [-783.5, -781, -682, -678], [-792.4, -791, -814.3, -813.8], [-786.6, -785.2, -675, -674.5]];
/** Madison Square Garden (exteriors 2, 24 Dec): the drum, its two marquees and the sawhorses before them */
export const PLACES: Place[] = [
  // 1411 Broadway (1968), W 39th to W 40th: a bare plaza on both avenues, pale as the building, in large fields between thin dark strips square to it; it ends at the lot line without a
  // border. SEEN in an aerial photograph of summer 1970 (docs/refs/streets.md); the avenue side toward Seventh is INFERRED to be the same. Beds, seats and statues are later
  { kind: 'slabs', ring: [-529.6, -1375.8, -524.6, -1375.8, -508.2, -1315.8, -529.9, -1315.8], step: 3.05, tone: 0.44, strips: [...[-1369.5, -1363.2, -1356.9, -1350.6, -1344.3, -1338, -1331.7, -1325.4, -1319.1].map((z): [number, number, number, number] => [-530, z, -508, z]), [-521.8, -1331.7, -521.8, -1315.8]] },
  { kind: 'slabs', ring: [-592.4, -1375.9, -578.9, -1375.9, -578.9, -1315.9, -592.4, -1315.9], step: 3.05, tone: 0.44, strips: [-1369.5, -1363.2, -1356.9, -1350.6, -1344.3, -1338, -1331.7, -1325.4, -1319.1].map((z) => [-592.4, z, -578.9, z]) },
  { kind: 'worn', x0: -866, z0: -818.5, x1: -618, z1: -806 }, { kind: 'worn', x0: -866, z0: -682, x1: -618, z1: -671.5 }, { kind: 'worn', x0: -718, z0: -806, x1: -692, z1: -682 }, { kind: 'worn', x0: -636, z0: -806, x1: -616, z1: -682 },
  { kind: 'foot', x: -788.8, z: -744.4, r: 64.4 },
  { kind: 'stains', x: -788.8, z: -813, rx: 24, rz: 10, n: 150 }, { kind: 'stains', x: -788.8, z: -675.6, rx: 20, rz: 7, n: 110 },
  // the way in, between the two booths and out past the ends of the sawhorses
  { kind: 'stains', x: -788.8, z: -811, rx: 5.5, rz: 4.5, n: 42 }, { kind: 'stains', x: -788.8, z: -677.5, rx: 5.5, rz: 4.5, n: 42 },
  { kind: 'stains', x: -800, z: -819, rx: 4, rz: 5, n: 20 }, { kind: 'stains', x: -777.5, z: -819, rx: 4, rz: 5, n: 20 },
  { kind: 'line', ax: -797.5, az: -815.5, bx: -780, bz: -815.5 }, { kind: 'line', ax: -797.5, az: -673.35, bx: -780, bz: -673.35 },
  // the Deuce, both walks from Seventh to Eighth; Eighth Avenue from 39th to 44th
  { kind: 'worn', x0: -866, z0: -1538.6, x1: -620, z1: -1532.4, filth: 3 }, { kind: 'worn', x0: -866, z0: -1563.4, x1: -620, z1: -1557.4, filth: 3 },
  { kind: 'worn', x0: -873, z0: -1706, x1: -867.6, z1: -1312, filth: 2.2 }, { kind: 'worn', x0: -889.4, z0: -1706, x1: -884, z1: -1312, filth: 2.2 },
  // the Hotel McAlpin's door on W 34th: a hotel's evening traffic, cabs and cigarettes (its carpet and mat are exteriors' and lie on top)
  { kind: 'stains', x: -274, z: -896.2, rx: 8.5, rz: 2.9, n: 46 },
  // W 28th Street's flower market, both walls
  { kind: 'damp', ax: -592, az: -438.2, bx: -345, bz: -438.2, w: 2.2, n: 150 }, { kind: 'damp', ax: -592, az: -421.9, bx: -345, bz: -421.9, w: 2.2, n: 150 },
];
/** litter baskets for the same places: x, z, yaw (tools/streets/shopWork.ts puts them in the list) */
export const BASKETS: [number, number, number][] = [[-809, -817.9, 0.3], [-768.5, -817.9, 1.1], [-811, -674.6, 2.0], [-766.5, -674.6, 0.7]];
