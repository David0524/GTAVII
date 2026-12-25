/** The freight viaduct beyond Tenth Avenue (the High Line), seen from the closed end of W 30th St, 130 m and more away: a far shape, not a place to stand. A riveted steel deck on
 *  pairs of columns runs north behind the avenue's houses, crosses W 30th and turns west; a spur leaves it over Tenth to the postal building's side. In 1974 it still carried
 *  trains: no weeds, no walkway. Course and heights are from memory of the place (deck about 9 m over the street, 5.5 m clear), not from a drawing: confidence D. */
import type { BuildingSpec, FloorSpec } from '../facade';
import type { Kit } from '../kit';

type P2 = [number, number]; type V3 = [number, number, number];
const UNDER = 5.6, DECK = 8.6, TOP = 9.7, HALF = 5.6;
/** steel painted green-black, half of it rust by now */
const STEEL: V3 = [0.062, 0.07, 0.058], RUST: V3 = [0.13, 0.062, 0.035], BED: V3 = [0.12, 0.11, 0.1];
/** centre lines: the main line from W 28th, over W 30th, round the corner and west; the spur east over Tenth */
const turn = Array.from({ length: 7 }, (_, i): P2 => { const a = (i / 6) * (Math.PI / 2); return [-1478 - 26 * (1 - Math.cos(a)), -578 - 26 * Math.sin(a)]; });
const MAIN: P2[] = [[-1478, -440], [-1478, -475], [-1478, -510], [-1478, -545], ...turn, [-1540, -604], [-1580, -604], [-1598, -604]], SPUR: P2[] = [[-1472.5, -584], [-1441, -584], [-1414, -584], [-1396, -584]];
/** how far from the middle a column stands along a street crossing: none in the roadway of Tenth (x -1439 to -1415) or W 30th (z -595 to -580) */
const inRoad = (x: number, z: number) => (x > -1439 && x < -1415) || (z < -580 && z > -595 && x < -1445);

function girder(k: Kit, a: P2, b: P2, oy: number, plain: boolean, n0: number) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L; k.f = { ox: a[0], oy, oz: a[1], tx, tz, nx: -tz, nz: tx }; k.resetState();
  k.col = BED; k.grime = 0.9; k.box('paint', -0.2, L + 0.2, DECK - 0.35, DECK, -HALF + 0.3, HALF - 0.3, ['left', 'right']);
  for (const e of [-1, 1]) {
    const d0 = e < 0 ? -HALF - 0.25 : HALF - 0.05, d1 = d0 + 0.3; k.col = STEEL; k.box('paint', -0.25, L + 0.25, UNDER, DECK + 0.15, d0, d1, [], 1, 0.7);
    // the parapet: a rail on posts, solid plate over the streets
    k.box('paint', -0.25, L + 0.25, TOP - 0.12, TOP, d0 + 0.08, d1 - 0.08, []); if (plain) continue;
    const m = Math.max(1, Math.round(L / 1.9)); for (let i = 0; i <= m; i++) { const s = (i * L) / m, r = ((i * 7 + n0 * 5) % 9) < 3; k.col = r ? RUST : STEEL; k.box('paint', s - 0.05, s + 0.05, UNDER, TOP, d0 - 0.1, d1 + 0.1, ['top', 'bottom'], 1, 0.6); }
    k.col = RUST; k.box('paint', -0.25, L + 0.25, UNDER - 0.06, UNDER + 0.05, d0 - 0.12, d1 + 0.12, ['left', 'right'], 0.9, 0.7);
  }
  // bents: two columns and the beam across
  const n = Math.max(1, Math.round(L / 13)); for (let i = 0; i < n; i++) { const s = ((i + 0.5) * L) / n, x = a[0] + tx * s, z = a[1] + tz * s; k.col = STEEL; k.box('paint', s - 0.4, s + 0.4, UNDER - 0.9, UNDER + 0.1, -HALF, HALF, [], 0.9, 0.6);
    for (const e of [-1, 1]) { const d = e * (HALF - 0.9); if (inRoad(x - tz * d, z + tx * d)) continue; k.box('paint', s - 0.36, s + 0.36, -1.5, UNDER - 0.9, d - 0.36, d + 0.36, ['top', 'bottom'], 0.9, 0.55); if (!plain) { k.col = RUST; k.box('paint', s - 0.5, s + 0.5, -0.5, 0.5, d - 0.5, d + 0.5, ['bottom'], 0.9, 0.6); k.col = STEEL; } } }
  if (!plain) for (const e of [-1, 1]) for (const r of [-0.72, 0.72]) { k.col = RUST; k.box('paint', 0, L, DECK, DECK + 0.16, e * 2 + r - 0.04, e * 2 + r + 0.04, ['bottom']); }
  k.resetState();
}
const run = (k: Kit, oy: number, plain: boolean) => { for (const P of [MAIN, SPUR]) for (let i = 0; i + 1 < P.length; i++) girder(k, P[i], P[i + 1], oy, plain, i); };
export const HIGHLINE: BuildingSpec[] = [{
  id: 'tl_highline', name: 'Freight viaduct at Tenth Avenue', address: 'W 30th St west of Tenth', gameId: 940001 /* no building of the map: tests/heroCut.test.ts holds its ground to be empty */, bbox: [-1600, -1396, -612, -440], collapse: 'faces', floors: [{ kind: 'single', h: 0.1 }] as FloorSpec[], cornice: { h: 0, proj: 0 }, roofH: TOP, reveal: 0,
  faces: [{ a: [-1438, -584], b: [-1416, -584], kind: 'street' }] /* open air over Tenth: it cuts nothing, it only tells the loader where to measure from */, blades: [], ownSigns: true, ownFar: true, seat: [[-1427, -587.5], [-1478, -587.5]], build: (k, oy, lod, _t, part) => run(k, oy, lod === 2 || !!part),
  proxy: (k, oy) => { for (const P of [MAIN, SPUR]) for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L; k.f = { ox: a[0], oy, oz: a[1], tx, tz, nx: -tz, nz: tx }; k.box('shadow', 0, L, UNDER, DECK, -HALF, HALF, ['left', 'right']); } },
}];
export const HIGHLINE_GROUPS: Record<string, string[]> = { t_highline: ['tl_highline'] };
