/**
 * The tall ones round Times Square, stacked from parts that share one seat. No. 220 W 42nd (the Candler building, 1914): 24 storeys of white glazed
 * terracotta on a slim lot, windows on all four sides, a base of tall arches, a crown that steps in twice. Outlines are the game's own footprints.
 */
import { facesFromRing, type BuildingSpec, type FaceSpec, type FloorSpec } from '../facade';
import type { P2 } from './theater';

const bboxOf = (p: P2[]): BuildingSpec['bbox'] => [Math.min(...p.map((v) => v[0])), Math.max(...p.map((v) => v[0])), Math.min(...p.map((v) => v[1])), Math.max(...p.map((v) => v[1]))];
/** a ring turned so that every wall's normal points out */
const outward = (r: P2[]): P2[] => { const a = r.reduce((n, p, i) => { const q = r[(i + 1) % r.length]; return n + p[0] * q[1] - q[0] * p[1]; }, 0); return a > 0 ? [...r].reverse() : r; };
const T = 'terracotta_buff' as const, WHITE: BuildingSpec['tint'] = { terracotta_buff: [0.98, 1.0, 1.06], stone: [1.3, 1.6, 2.0], limestone_smooth: [0.9, 0.9, 0.9], acunit: [0.5, 0.49, 0.46], shopfront: [0.6, 0.6, 0.65] };
const BODY: P2[] = [[-715.45, -1534.48], [-690.71, -1534.69], [-690.47, -1506.53], [-715.23, -1506.58]], CROSS: P2[] = [[-710.4, -1534.5], [-695.3, -1534.7], [-695.3, -1528.1], [-690.6, -1528.1], [-690.5, -1512.4], [-695.3, -1512.4], [-695.3, -1506.5], [-710.4, -1506.5], [-710.4, -1512.4], [-715.3, -1512.4], [-715.4, -1528.2], [-710.4, -1528.1]];
const TOP: P2[] = [[-709.4, -1532.9], [-696.3, -1532.9], [-696.3, -1527.1], [-691.6, -1527.1], [-691.6, -1513.4], [-696.3, -1513.4], [-696.3, -1507.5], [-709.4, -1507.5], [-709.4, -1513.4], [-714.3, -1513.4], [-714.3, -1527.2], [-709.4, -1527.2]];
const part = (id: string, gameId: number, ring: P2[], lift: number, floors: FloorSpec[], cornice: BuildingSpec['cornice'], extra: Partial<BuildingSpec> = {}, face: Partial<FaceSpec> = {}): BuildingSpec => {
  const h = floors.reduce((n, f) => n + f.h, 0) + cornice.h; // the back wall (W 41st side) is drawn in its far version
  return { id, name: 'No. 220 (the white tower)', address: '220 West 42nd Street', gameId, bbox: bboxOf(ring), collapse: 'faces', seat: BODY, ...(lift ? { lift } : {}), floors, cornice, roofH: h, reveal: 0.24, heads: 'lintel', tint: WHITE, blades: [], phase: 2,
    faces: facesFromRing(outward(ring), { minStreet: 2, bay: 3.05, margin: 0.55 }).map((f) => ({ ...f, ...face, ...((f.a[1] + f.b[1]) / 2 > -1507.6 ? { minLod: 2 as const } : {}) })), ...extra };
};
const up = (n: number, h: number, o: Partial<FloorSpec> = {}): FloorSpec[] => Array.from({ length: n }, () => ({ kind: 'single', h, mat: T, trim: T, w: 1.55, sill: 0.8, head: h - 0.65, surround: false, ...o }));
const crown = (h: number, proj: number): BuildingSpec['cornice'] => ({ h, proj, frieze: T, corbel: T, cap: T });
const parts: BuildingSpec[] = [
  { ...part('white_base', 5126, BODY, 0, [{ kind: 'shop', h: 5.4, mat: T, trim: T, courseAbove: 0.3 }, ...up(1, 5.8, { kind: 'arched', w: 2.0, sill: 0.5, head: 5.3, courseAbove: 0.35 }), ...up(2, 4.7, { w: 1.6 })], crown(0.8, 0.45)),
    faces: [{ a: [-690.71, -1534.69], b: [-715.45, -1534.48], kind: 'street', bay: 3.05, margin: 0.55, shopBay: 3.9, doors: [{ s: 12.68, w: 1.6, kindId: 13 }, { s: 4.4, w: 0.95, kindId: 17 }, { s: 20.4, w: 0.95, kindId: 12 }] }], lots: [{ a: [-715.45, -1534.48], b: [-715.23, -1506.58], from: 4.7 }] },
  part('white_shaft', 5126, BODY, 21.4, [...up(1, 3.9, { courseAbove: 0.3 }), ...up(13, 3.9), ...up(1, 3.9, { courseAbove: 0.35 })], crown(2.1, 1.0), { piers: { fromFloor: 1, toFloor: 13, mat: T, w: 0.5, proj: 0.14 } }),
  part('white_crown', 5127, CROSS, 82, up(2, 4.1, { kind: 'arched', w: 1.5, head: 3.6 }), crown(1.8, 0.7)),
  part('white_top', 5125, TOP, 92, [...up(2, 4.6, { w: 1.2 })], crown(2.8, 1.1)),
];
export const TOWERS: Record<string, BuildingSpec> = Object.fromEntries(parts.map((s) => [s.id, s]));
export const TOWER_GROUPS: Record<string, string[]> = { white_base: ['white_base'], white_shaft: ['white_shaft', 'white_crown', 'white_top'] };
