/** The freight viaduct beyond Tenth Avenue (the High Line, finished 1934), seen from the closed end of W 30th St, 130 m and more away: a far shape, not a place to stand. It runs north
 *  beside the avenue, curves west from W 29th on and follows the north side of W 30th; its spur runs back east on that side and widens over Tenth to a platform reaching the postal building on the
 *  south side (course and look: the 2004 environmental report for the No. 7 line, chapter 9, by building research 2). Steel over the streets, a concrete parapet along W 30th. Heights are a guess
 *  from the usually quoted 30 feet. In 1974 it still carried trains: no weeds, no ruin. */
import type { BuildingSpec, FloorSpec } from '../facade';
import type { Kit } from '../kit';

type P2 = [number, number]; type V3 = [number, number, number];
const UNDER = 5.6, DECK = 8.6, TOP = 9.7, HALF = 5.6;
/** steel painted green-black, half of it rust by now */
const STEEL: V3 = [0.062, 0.07, 0.058], RUST: V3 = [0.13, 0.062, 0.035], BED: V3 = [0.12, 0.11, 0.1], STONE: V3 = [0.27, 0.26, 0.24];
/** centre lines, and half the width of the deck */
const turn = Array.from({ length: 9 }, (_, i): P2 => { const a = (i / 8) * (Math.PI / 2); return [-1478 - 62 * (1 - Math.cos(a)), -520 - 84 * Math.sin(a)]; });
interface Run { p: P2[]; half: number; /** concrete parapet instead of a plate girder */ stone?: boolean }
const RUNS: Run[] = [
  { p: [[-1478, -440], [-1478, -480], ...turn], half: HALF }, { p: [[-1540, -604], [-1570, -604], [-1598, -604]], half: HALF, stone: true },
  { p: [[-1540, -604], [-1492, -604], [-1444, -604]], half: HALF, stone: true }, { p: [[-1444, -594], [-1411, -594]], half: 15.6 },
];
/** no column stands in the roadway of Tenth or of W 30th */
const inRoad = (x: number, z: number) => (x > -1439 && x < -1415) || (z < -581 && z > -594.5);

function girder(k: Kit, a: P2, b: P2, oy: number, plain: boolean, n0: number, half: number, stone = false) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L; k.f = { ox: a[0], oy, oz: a[1], tx, tz, nx: -tz, nz: tx }; k.resetState();
  k.col = BED; k.grime = 0.9; k.box('paint', -0.2, L + 0.2, DECK - 0.35, DECK, -half + 0.3, half - 0.3, ['left', 'right']);
  for (const e of [-1, 1]) {
    const d0 = e < 0 ? -half - 0.25 : half - 0.05, d1 = d0 + 0.3; k.col = stone ? STONE : STEEL; k.box('paint', -0.25, L + 0.25, UNDER, stone ? TOP - 0.35 : DECK + 0.15, d0, d1, [], 1, 0.7);
    // the parapet: a rail on posts, solid plate over the streets
    k.box('paint', -0.25, L + 0.25, TOP - 0.12, TOP, d0 + 0.08, d1 - 0.08, []); if (plain) continue;
    const m = Math.max(1, Math.round(L / 1.9)); for (let i = 0; i <= m; i++) { const s = (i * L) / m, r = ((i * 7 + n0 * 5) % 9) < 2; k.col = stone ? STONE : r ? RUST : STEEL; k.box('paint', s - 0.05, s + 0.05, UNDER, TOP, d0 - 0.1, d1 + 0.1, ['top', 'bottom'], 1, 0.6); }
    k.col = stone ? STONE : STEEL; k.box('paint', -0.25, L + 0.25, UNDER - 0.06, UNDER + 0.05, d0 - 0.12, d1 + 0.12, ['left', 'right'], 0.9, 0.7);
  }
  // bents: two columns and the beam across
  const n = Math.max(1, Math.round(L / 13)); for (let i = 0; i < n; i++) { const s = ((i + 0.5) * L) / n, x = a[0] + tx * s, z = a[1] + tz * s; k.col = STEEL; k.box('paint', s - 0.4, s + 0.4, UNDER - 0.9, UNDER + 0.1, -half, half, [], 0.9, 0.6);
    for (const e of [-1, 1]) { const d = e * (half - 0.9); if (inRoad(x - tz * d, z + tx * d)) continue; k.box('paint', s - 0.36, s + 0.36, -1.5, UNDER - 0.9, d - 0.36, d + 0.36, ['top', 'bottom'], 0.9, 0.55); if (!plain) { k.col = RUST; k.box('paint', s - 0.5, s + 0.5, -0.5, 0.5, d - 0.5, d + 0.5, ['bottom'], 0.9, 0.6); k.col = STEEL; } } }
  if (!plain) for (const e of [-1, 1]) for (const r of [-0.72, 0.72]) { k.col = RUST; k.box('paint', 0, L, DECK, DECK + 0.16, e * 2 + r - 0.04, e * 2 + r + 0.04, ['bottom']); }
  k.resetState();
}
/** the platform's blunt east end over Tenth: a plate girder across it with its stiffeners and the rail, or one looks into the deck from the avenue */
function blunt(k: Kit, a: P2, b: P2, oy: number, plain: boolean, half: number) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L; k.f = { ox: a[0], oy, oz: a[1], tx, tz, nx: -tz, nz: tx }; k.resetState(); k.col = STEEL;
  k.box('paint', L + 0.2, L + 0.5, UNDER, DECK + 0.15, -half - 0.25, half + 0.25, [], 1, 0.7); k.box('paint', L + 0.28, L + 0.42, TOP - 0.12, TOP, -half - 0.25, half + 0.25, []); if (plain) { k.resetState(); return; }
  const m = Math.round((2 * half) / 1.9); for (let i = 0; i <= m; i++) { const d = -half + (i * 2 * half) / m; k.col = (i * 5) % 7 < 2 ? RUST : STEEL; k.box('paint', L + 0.1, L + 0.6, UNDER, TOP, d - 0.05, d + 0.05, ['top', 'bottom'], 1, 0.6); } k.resetState();
}
const run = (k: Kit, oy: number, plain: boolean) => { { const { p, half } = RUNS[3]; blunt(k, p[0], p[1], oy, plain, half); } for (const { p, half, stone } of RUNS) for (let i = 0; i + 1 < p.length; i++) girder(k, p[i], p[i + 1], oy, plain, i, half, stone); };
export const HIGHLINE: BuildingSpec[] = [{
  id: 'tl_highline', name: 'Freight viaduct at Tenth Avenue', address: 'W 30th St west of Tenth', gameId: 990001 /* no building of the map: tests/heroCut.test.ts holds its ground to be empty */, bbox: [-1600, -1396, -612, -440], collapse: 'faces', floors: [{ kind: 'single', h: 0.1 }] as FloorSpec[], cornice: { h: 0, proj: 0 }, roofH: TOP, reveal: 0,
  faces: [{ a: [-1478, -468], b: [-1478, -500], kind: 'street' }] /* under the deck, on empty ground: it cuts nothing, it only makes the loader's map tile name the viaduct */, blades: [], ownSigns: true, ownFar: true, seat: [[-1427, -587.5], [-1478, -587.5]], build: (k, oy, lod, _t, part) => run(k, oy, lod === 2 || !!part),
  proxy: (k, oy) => { for (const { p, half } of RUNS) for (let i = 0; i + 1 < p.length; i++) { const [a, b] = [p[i], p[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L; k.f = { ox: a[0], oy, oz: a[1], tx, tz, nx: -tz, nz: tx }; k.box('shadow', 0, L, UNDER, DECK, -half, half, ['left', 'right']); } },
}];
export const HIGHLINE_GROUPS: Record<string, string[]> = { t_highline: ['tl_highline'] };
