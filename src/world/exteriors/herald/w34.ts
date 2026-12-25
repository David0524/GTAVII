/** W 34th St's south side from Sixth to Seventh, and round the corner down Seventh to 33rd: walk-ups and lofts by the shared row kit from the game's
 *  own footprints (w34Fronts.ts), and No. 112, a stepped 1954 office block of pale brick and ribbon windows. */
import type { BuildingSpec, FaceSpec, FloorSpec } from '../facade';
import type { MatKey } from '../kit';
import { ENAMEL, rowSpec, type RowPrev } from '../rowKit';
import { CORNER_CUT, fins112, REAL34, split } from './real34';
import { WALLS34 } from './walls34';
import { W34_FRONTS } from './w34Fronts';

type P2 = [number, number];
/** neighbours in walking order, so that no two alike stand side by side; a group swaps its detail together */
const ROW: Record<string, number[]> = {
  w34_e: [2148, 5341, 3065, 2938, 603, 547], w34_m: [2462, 1323, 610, 2529, 1572, 1958, 1607], w34_w: [2599, 2598], sev_439: [920170, 920169], sev_ne: [1521, 2401, 2000, 3066, 3505],
};
const rows: BuildingSpec[] = []; { let prev: RowPrev | undefined; for (const id of Object.values(ROW).flat()) { const f = W34_FRONTS.find((q) => q.id === id)!, r = rowSpec(f, prev); prev = r; const n = id % ENAMEL.length; rows.push(f.faces.some((q) => Math.hypot(q[2] - q[0], q[3] - q[1]) > 16) ? { ...r.spec, enamels: [...ENAMEL.slice(n), ...ENAMEL.slice(0, n)] } : r.spec); } }

/** No. 112's street-side steps: game id, outline, foot, roof. The setbacks are the footprint data's own */
const PALE: MatKey = 'brick_paint'; export const STEPS: [number, number, number, number, number, number, number][] = [
  [5337, -431.87, -418.35, -892.1, -889.45, 0, 55], [5339, -418.35, -394.4, -892.1, -889.5, 0, 47.6], [5336, -418.3, -394.35, -889.5, -886.8, 47.6, 55],
  [5333, -431.8, -418.3, -889.45, -886.8, 55, 62.3], [5331, -418.3, -394.3, -886.8, -884.15, 55, 62.3], [5328, -431.8, -418.3, -886.8, -884.15, 62.3, 69.6], [5326, -418.3, -394.3, -884.15, -881.5, 62.3, 69.6],
];
/** the bare brick sides of what stands behind each step: without them one saw the sky under the upper steps from Sixth Avenue */
const SIDES: Record<number, NonNullable<BuildingSpec['lots']>> = {
  5337: [{ a: [-431.87, -889.45], b: [-431.8, -881.5], from: 12 }], 5333: [{ a: [-431.8, -886.8], b: [-431.8, -881.5], from: 0 }], 5328: [{ a: [-431.8, -884.15], b: [-431.8, -881.5], from: 0 }],
  5339: [{ a: [-394.35, -881.5], b: [-394.4, -889.5], from: 12 }], 5336: [{ a: [-394.3, -881.5], b: [-394.35, -886.8], from: 0 }], 5331: [{ a: [-394.3, -881.5], b: [-394.3, -884.15], from: 0 }],
};
const slab = STEPS.map(([gameId, x0, x1, z0, z1, from, to]): BuildingSpec => {
  const ground = from < 1, rest = to - from - (ground ? 4.8 : 0) - 0.7, n = Math.max(1, Math.round(rest / 3.6)), h = rest / n, bay = 3.35;
  const floors: FloorSpec[] = [...(ground ? [{ kind: 'shop' as const, h: 4.8, mat: PALE, courseAbove: 0.25, trim: 'limestone_smooth' as MatKey }] : []), ...Array.from({ length: n }, (): FloorSpec => ({ kind: 'single', h, mat: PALE, trim: 'paint', w: bay - 0.26, sill: 1.05, head: h - 0.45, surround: false }))];
  // the street wall, and the sides where a step stands clear of the next
  const F: [P2, P2][] = [[[x1, z0], [x0, z0]]]; const other = STEPS.filter((o) => o[0] !== gameId), clear = (x: number, z: number) => !other.some((o) => x > o[1] && x < o[2] && z > o[3] && z < o[4] && o[6] >= to - 0.1);
  if (clear(x0 - 0.5, (z0 + z1) / 2) && to > 14.4) F.push([[x0, z0], [x0, z1]]); if (clear(x1 + 0.5, (z0 + z1) / 2)) F.push([[x1, z1], [x1, z0]]);
  const faces = F.map(([a, b], i): FaceSpec => ({ a, b, kind: 'street', bay: i ? Math.abs(b[1] - a[1]) : bay, margin: i ? 0.4 : 0.3, shopBay: i ? 3 : 4.4, hipA: true, hipB: true }));
  return { id: `slab112_${gameId}`, name: '112 West 34th Street', address: '112 WEST 34 STREET', gameId, bbox: [x0, x1, z0, z1], collapse: 'faces', ...(ground ? {} : { lift: from }), floors,
    cornice: { h: 0.7, proj: 0.08, frieze: PALE, corbel: PALE, cap: 'paint' }, crown: 'corbel', heads: 'lintel', roofH: to - from, reveal: 0.12, faces, blades: [], phase: gameId % 6, roof: [[x0, z1], [x1, z1], [x1, z0], [x0, z0]],
    // the steps behind stand on this one's height: their west side, bare brick over the low houses next door, runs down to those roofs
    ...(SIDES[gameId] ? { lots: SIDES[gameId].map((w) => ({ ...w, tone: [0.36, 0.33, 0.28] as [number, number, number] })) } : {}),
    seat: [[-431.87, -892.1], [-394.4, -892.1], [-394.35, -881.5], [-431.8, -881.5]], tint: { brick_paint: [4.4, 3.9, 4.7] /* the set averages 0.095 0.105 0.08: this makes 42% pale brick */, paint: [0.34, 0.35, 0.36], shopfront: [2.2, 1.3, 1.4], limestone_smooth: [0.7, 0.7, 0.7] } };
});

/** the fronts with a photograph of their own (real34.ts); the rest as the row kit draws them */
const FRONTS34 = { ...REAL34, ...WALLS34 };
const parts = [...rows.flatMap((r) => (FRONTS34[r.gameId!] ? split(r, FRONTS34[r.gameId!]) : [r])), ...slab.flatMap((r) => split(r, fins112(r.floors[0].kind === 'shop')))];
parts.find((r) => r.id === 'row2598')!.cut = CORNER_CUT;
export const W34: Record<string, BuildingSpec> = Object.fromEntries(parts.map((s) => [s.id, s]));
const both = (ids: string[]) => ids.flatMap((id) => [id, `${id}_up`, `${id}_low`].filter((q) => W34[q]));
export const W34_GROUPS: Record<string, string[]> = { ...Object.fromEntries(Object.entries(ROW).map(([k, ids]) => [k, both(ids.map((id) => `row${id}`))])), slab112: both(slab.map((s) => s.id)) };
