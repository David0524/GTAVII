/**
 * The tall ones round Times Square and Sixth Avenue: the telephone company's new tower (4173 to 4176, 1974: white marble piers, dark glass in slots),
 * 1500 Broadway (4285, 1972: brown aluminum), and two stepped towers of the 1920s from the mass kit, the Paramount and the Bricken buildings.
 */
import type { BuildingSpec, FaceSpec, FacadeTools, FloorSpec } from '../facade';
import type { Kit, MatKey } from '../kit';
import { begin, paint, rnd } from '../herald/mercys';
import { tower } from '../herald/west';
import { roof, walls } from './shadows';
import { BRICKEN, PARAMOUNT } from './towerParts';
import { say, type Lod, type P2, type V3 } from './theater';

const LS: MatKey = 'limestone_smooth', R: MatKey = 'roofkit', SHOP = 5.4;
interface Slab { faces: { a: P2; b: P2; from?: number; shops?: [number, number][] }[]; ring: P2[]; top: number }
interface Look { pier: MatKey; col: V3; bay: number; pw: number; out: number; sill: V3; lit: number; storey: number }
/** a block of offices: piers from the shops to the top, between them glass and dark panels set back; a blank band closes it */
function slab(k: Kit, oy: number, lod: Lod, t: FacadeTools, B: Slab, Q: Look, seed: number) {
  B.faces.forEach((f, fi) => {
    begin(k, lod, t, seed + fi * 13); const { fr, L } = t.frameFor(f.a, f.b, oy); k.f = fr; const from = f.from ?? 0, y0 = from ? from - 0.3 : f.shops ? SHOP : 0, y1 = B.top - 5.5, n = Math.max(1, Math.round(L / Q.bay)), w = L / n, back = lod === 2 ? -0.02 : -Q.out, seg = lod === 2 ? Math.max(1, Math.round(L / 20)) : Math.max(1, Math.round(L / 7));
    if (f.shops) { const m = Math.max(2, Math.round(L / 4.4)), e = Array.from({ length: m + 1 }, (_, i) => 0.42 + (i * (L - 0.84)) / m); t.shopFloor(k, L, e, SHOP, LS, e.slice(1).map((b, i) => { const d = f.shops!.find((q) => q[0] >= e[i] && q[0] < b); return { unit: null, door: d ? { s: Math.min(b - 0.9, Math.max(e[i] + 0.9, d[0])), w: 0.95, h: 2.25 } : null, kindId: d?.[1] ?? [6, 12, 1, 23, 17][(i + fi) % 5] }; }), false, 0.27 + fi * 0.11, fi, null); k.resetState(); paint(Q.col, 0.8); k.wall(Q.pier, 0, 0.16, -1, SHOP); k.wall(Q.pier, L - 0.16, L, -1, SHOP); }
    else if (!from) { paint(Q.col, 0.7); k.wall(Q.pier, 0, L, -2, 0.02); }
    const fl = Math.max(1, Math.round((y1 - y0) / Q.storey)), h = (y1 - y0) / fl; for (let i = 0; i < fl; i++) { const y = y0 + i * h, g = y + h * 0.36; paint(Q.sill, 0.85 + rnd() * 0.3); k.wall(R, 0, L, i || from ? y : y - 1, g, back); for (let q = 0; q < seg; q++) { const a = (q * L) / seg, b = ((q + 1) * L) / seg, c = (a + b) / 2; k.rgb = t.glassRGB(rnd() < Q.lit, rnd(), (b - a) / 2, rnd() < 0.15 ? 0.5 + rnd() : 99, h * 0.64); k.uvMap = (s, v) => [s - c, v - g]; k.wall('glass', a, b, g, y + h, back); k.rgb = null; k.uvMap = null; } }
    for (let j = 0; j <= n; j++) { const s = Math.min(L - Q.pw / 2, Math.max(Q.pw / 2, j * w)); paint(Q.col, 0.92 + rnd() * 0.08); if (lod === 2) k.wall(Q.pier, s - Q.pw / 2, s + Q.pw / 2, y0, y1, 0); else k.box(Q.pier, s - Q.pw / 2, s + Q.pw / 2, y0, y1, back, 0.02, ['back', 'top', ...(y0 > 1 ? [] : ['bottom'])], 1, 0.92); }
    paint(Q.col, 0.95); k.box(Q.pier, 0, L, y1, B.top, back, 0.02, ['back', 'top'], 1, 0.9); if (lod < 2) { k.rgb = [0.45, L, rnd()]; k.uvMap = (s, y) => [s / L, (B.top - y) / 9]; k.wall('streak', 0, L, B.top - 9, B.top, 0.03); k.rgb = null; k.uvMap = null; }
    k.resetState();
  });
  k.rgb = [0.07, 0.07, 0.068]; const r = B.ring; k.worldPoly(R, [r[0], r[1], r[2], r[3]].map(([x, z]) => [x, oy + B.top, z] as V3), [0, 1, 0]); k.rgb = null; k.resetState();
}
/** a box of four walls, counter-clockwise from the south-west corner seen from above (south = +z): south, east, north, west */
const box = (x0: number, x1: number, zs: number, zn: number, top: number, from: number[], shops: ([number, number][] | undefined)[]): Slab => ({ top, ring: [[x0, zn], [x0, zs], [x1, zs], [x1, zn]], faces: ([[[x0, zs], [x1, zs]], [[x1, zs], [x1, zn]], [[x1, zn], [x0, zn]], [[x0, zn], [x0, zs]]] as [P2, P2][]).map(([a, b], i) => ({ a, b, ...(from[i] ? { from: from[i] } : {}), ...(shops[i] ? { shops: shops[i] } : {}) })) });
const spec = (id: string, name: string, address: string, gameId: number, seat: P2[], blocks: Slab[], q: Look, seed: number, bbox: BuildingSpec['bbox'], cut: 'bbox' | 'faces'): BuildingSpec => { const top = Math.max(...blocks.map((b) => b.top)), all = blocks.flatMap((b) => b.faces);
  return { id, name, address, gameId, bbox, collapse: cut, floors: [{ kind: 'single', h: blocks[0].top }], cornice: { h: 0, proj: 0 }, roofH: top, reveal: q.out, tint: {}, ownSigns: true, seat, faces: (cut === 'faces' ? all : blocks[0].faces).map(({ a, b, from }): FaceSpec => ({ a, b, kind: from ? 'party' : 'street', from })), build: (k, oy, lod, t) => blocks.forEach((b, i) => slab(k, oy, lod, t, b, q, seed + i * 101)), keepFar: true,
    proxy: (k, oy, t) => { for (const b of blocks) { for (const f of b.faces) walls(k, oy, t, [f], f.from ?? -1.5, b.top, 0.1); roof(k, oy, b.ring, b.top - 0.1); } } }; };
const MARBLE: Look = { pier: LS, col: [1.08, 1.11, 1.16], bay: 3.05, pw: 1.5, out: 0.7, sill: [0.03, 0.03, 0.034], lit: 0.3, storey: 4.0 }, BROWN: Look = { pier: R, col: [0.105, 0.075, 0.05], bay: 1.55, pw: 0.42, out: 0.45, sill: [0.05, 0.038, 0.03], lit: 0.28, storey: 3.9 };
const phone = spec('telephone', 'Telephone company tower', '1095 Avenue of the Americas', 4174, [[-352.4, -1500]], [
  box(-385.4, -352.4, -1472.7, -1533.75, 181, [0, 0, 0, 12], [[[8.9, 12], [18.1, 13]], [[3.8, 1], [11.5, 11], [16.2, 14], [26.7, 4], [34.4, 7], [42, 11], [49.7, 1], [57.3, 7]], [[7.5, 4], [18.7, 12], [22.9, 2], [27.1, 6]], undefined]),
  { ...box(-397.9, -385.4, -1481.1, -1524.8, 192, [12, 181, 12, 0], []), }, box(-397.9, -385.4, -1524.75, -1533.75, 12, [], [undefined, undefined, [[3.1, 4], [9.2, 16]], undefined]), box(-397.9, -385.4, -1472.7, -1481.15, 12, [], [[[4, 12], [9, 4]], undefined, undefined, undefined])], MARBLE, 1095, [-398.1, -352, -1534, -1472.4], 'bbox');
/** 1500 Broadway stands on a slanting lot: its own outline, the core inside it is the shell's */
const BW: P2[] = [[-562.3, -1643.7], [-528, -1643.9], [-536.9, -1705.4], [-576.6, -1705.3]];
const broadway = spec('broadway1500', '1500 Broadway', '1500 Broadway', 4285, [[-569, -1662]], [{ top: 125.6, ring: [BW[3], BW[0], BW[1], BW[2]], faces: [{ a: BW[0], b: BW[1], shops: [[0.9, 11], [9.5, 21], [21.4, 2], [30, 13]] }, { a: BW[1], b: BW[2], from: 41 }, { a: BW[2], b: BW[3], shops: [[7.5, 4], [14.8, 13], [22, 3], [28.2, 4]] }, { a: BW[3], b: BW[0], shops: [[3.7, 21], [9.9, 17], [18.2, 1], [24.4, 4], [30.6, 12], [38.6, 12]] }] }], BROWN, 1500, [-576.8, -527.8, -1705.6, -1643.5], 'bbox');

const base = (mat: MatKey, arched: number, h: number, n: number): FloorSpec[] => [{ kind: 'arched', h: arched, mat, trim: LS, w: 2.2, sill: 0.5, head: arched - 0.6, courseAbove: 0.4 }, ...Array.from({ length: n }, (_, i): FloorSpec => ({ kind: 'paired', h, mat, trim: LS, w: 1.05, sill: 0.8, head: h - 0.7, surround: false, ...(i === n - 1 ? { courseAbove: 0.35 } : {}) }))];
const STEPPED = [
  tower({ id: 'paramount', name: 'Paramount Building', address: '1501 Broadway', parts: PARAMOUNT, gameId: 4888, storey: 3.7, bay: 2.85, wall: 'brick', tint: [1.0, 1.25, 1.3], seed: 1501, deep: true, base: base(LS, 6.2, 3.7, 2), fronts: [
    [-686.8, -1644.1, -623.5, -1643.5, [[6, 0.95, 12], [17, 0.95, 1], [28, 1.6, 13], [40, 0.95, 5], [52, 0.95, 6]]], [-623.5, -1643.5, -623.8, -1704.7, [[8, 0.95, 21], [19, 0.95, 6], [30.5, 1.6, 13], [42, 0.95, 5], [54, 0.95, 12]]]] }),
  tower({ id: 'bricken', name: '1441 Broadway', address: '1441 Broadway', parts: BRICKEN, gameId: 5246, storey: 3.65, bay: 2.75, wall: 'brick', tint: [0.86, 0.98, 1.0], seed: 1441, deep: true, base: base(LS, 5.6, 3.65, 2), fronts: [
    [-544.3, -1454.1, -592.4, -1453.8, [[7, 0.95, 5], [24, 1.6, 13], [38, 0.95, 12]]], [-592.4, -1453.8, -592.1, -1418.5, [[9, 0.95, 7], [26, 0.95, 17]]], [-536.8, -1427.5, -544.3, -1454.1, [[8, 0.95, 21], [20, 0.95, 5]]]] }),
];
const list = [phone, broadway, ...STEPPED.flat()];
{ // the name, small and plain, on a marble band over the shops (narrative: brand.knell_telephone)
  const build = phone.build!; phone.build = (k, oy, lod, t) => { build(k, oy, lod, t); for (const f of phone.faces.slice(0, 2)) { const { fr, L } = t.frameFor(f.a, f.b, oy), w = 5.6, y = SHOP + 0.25, s = L / 2; k.f = fr; paint(MARBLE.col, 0.95); k.box(LS, s - w, s + w, y, y + 1.3, -0.7, 0.12, ['back'], 1, 0.85); paint([0.025, 0.07, 0.24], 1); say(k, R, 'KNELL TELEPHONE', s, y + 0.34, 0.135, 0.62, 0.1); k.resetState(); } }; }
export const MODERN: Record<string, BuildingSpec> = Object.fromEntries(list.map((s) => [s.id, s]));
export const MODERN_GROUPS: Record<string, string[]> = { telephone: ['telephone'], broadway1500: ['broadway1500'], ...Object.fromEntries(STEPPED.map((p) => [p[0].id, p.map((s) => s.id)])) };
