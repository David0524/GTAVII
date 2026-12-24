/** Fumbels, Sixth Avenue from 32nd to 33rd: a 1910 department store, ten storeys flat over the whole block. Pale stone street floor and mezzanine,
 *  buff brick between plain piers, a stone storey of arches and a deep cornice; bronze canopies at its doors, the name on all three streets. */
import type { BuildingSpec, FaceSpec, FacadeTools, FloorSpec } from '../facade';
import type { Kit, MatKey } from '../kit';
import { GLYPHS_SLAB } from '../glyphsSlab';
import { letters } from '../props';
import { begin, canopy, paint } from './mercys';

type P2 = [number, number]; type V3 = [number, number, number];
const RING: P2[] = [[-468.2, -753.6], [-346.2, -753.7], [-346.5, -814.5], [-468.4, -814.4]], TOP = 51, SHOP = 5.8;
const FACES: [P2, P2][] = [[RING[0], RING[1]], [RING[1], RING[2]], [RING[2], RING[3]]], STONE: MatKey = 'limestone_smooth', BUFF: MatKey = 'terracotta_buff';
/** door centers along each face: two on the side streets, one in the middle of Sixth */
const DOORS: number[][] = [[42, 97], [30.4], [25, 80]];
const base = { name: 'Fumbels', address: '1275 Broadway', gameId: 402, bbox: [-468.4, -346.2, -814.5, -753.6] as BuildingSpec['bbox'], collapse: 'faces' as const, seat: RING, ownSigns: true, blades: [], reveal: 0.3, heads: 'lintel' as const,
  tint: { limestone_smooth: [0.84, 0.82, 0.78], terracotta_buff: [0.72, 0.64, 0.52], shopfront: [0.5, 0.42, 0.5], paint: [0.1, 0.085, 0.07] } as BuildingSpec['tint'] };
const H = (TOP - SHOP - 2.1 - 5.2) / 8, up = (i: number): FloorSpec => ({ kind: 'paired', h: H, mat: i < 1 ? STONE : BUFF, trim: STONE, w: 1.55, sill: 0.75, head: H - 0.7, surround: false, ...(i === 0 || i === 7 ? { courseAbove: 0.5 } : {}) });
const front = (i: number): BuildingSpec => {
  const [a, b] = FACES[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), xs = [a[0], b[0]], zs = [a[1], b[1]];
  const face: FaceSpec = { a, b, kind: 'street', bay: 5.0, margin: 0.9, shopBay: 5.0, quiet: [0, L], trade: 5, hipA: i > 0, hipB: i < 2, doors: DOORS[i].flatMap((s) => [{ s, w: 1.9, kindId: 13 }]) };
  return { ...base, id: `fumbels_${i}`, bbox: [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)], floors: [{ kind: 'shop', h: SHOP, mat: STONE, courseAbove: 0.35, trim: STONE }, ...Array.from({ length: 8 }, (_, q) => up(q)), { kind: 'arched', h: 5.2, mat: STONE, trim: STONE, w: 2.46, sill: 0.8, head: 4.463 }],
    cornice: { h: 2.1, proj: 1.5, frieze: STONE, corbel: STONE, cap: STONE }, roofH: TOP, faces: [face], piers: { fromFloor: 2, toFloor: 8, mat: BUFF, w: 1.05, proj: 0.22 },
    ...(i === 0 ? { lots: [{ a: RING[3], b: RING[0], from: 22 }] } : {}) };
};
const signs = (i: number): BuildingSpec => ({ ...base, id: `fumbels_sign${i}`, floors: [{ kind: 'single', h: 0.12 }], cornice: { h: 0, proj: 0 }, roofH: 8, faces: [],
  build: (k: Kit, oy: number, lod: 0 | 1 | 2, t: FacadeTools) => {
    begin(k, lod, t, 402 + i); const { fr, L } = t.frameFor(...FACES[i], oy); k.f = fr; k.resetState();
    for (const s of DOORS[i]) { const p = k.w(s, 0, 0.5), g = t.groundAt(p[0], p[2]); canopy(s, 7, Math.max(3.7, (g === null ? 0 : g + 0.15 - oy) + 3.5), 3.2, 'FUMBELS'); }
    // blue serif capitals on a pale band that runs along the whole front, where the shops' painted frieze would be
    paint([0.6, 0.57, 0.5] as V3, 1); k.box('roofkit', 0, L, SHOP - 1.02, SHOP - 0.08, 0, 0.19, ['back'], 1, 0.75);
    for (const s of [[0.08, 0.21, 0.5, 0.65, 0.93], [0.15, 0.85], [0.07, 0.34, 0.5, 0.8, 0.93]][i].map((q) => q * L)) /* clear of the canopies */ { paint([0.03, 0.055, 0.2] as V3, 1); letters(k, 'paint', 'FUMBELS', s, SHOP - 0.86, 0.19, 0.6, 0.04, lod ? 2 : 0, 0.16, GLYPHS_SLAB); } paint(null, 1);
  },
  proxy: (k: Kit, oy: number, t: FacadeTools) => { const { fr } = t.frameFor(...FACES[i], oy); k.f = fr; for (const s of DOORS[i]) k.box('shadow', s - 3.4, s + 3.4, 3.8, 4.2, 0, 3.1, []); } });
export const FUMBELS: Record<string, BuildingSpec> = Object.fromEntries([0, 1, 2].flatMap((i) => [front(i), signs(i)]).map((s) => [s.id, s]));
export const FUMBELS_GROUPS: Record<string, string[]> = Object.fromEntries([0, 1, 2].map((i) => [`fumbels_${i}`, [`fumbels_${i}`, `fumbels_sign${i}`]]));
