/**
 * The tall ones round Times Square and Sixth Avenue: the telephone company's new tower (4173 to 4176, 1974: white marble piers, dark glass in slots),
 * 1500 Broadway (4285, 1972: brown aluminum), and two stepped towers of the 1920s from the mass kit, the Paramount and the Bricken buildings.
 */
import type { BuildingSpec, FaceSpec, FacadeTools, FloorSpec } from '../facade';
import type { Kit, MatKey } from '../kit';
import { begin, paint, rnd } from '../herald/mercys';
import { tower } from '../herald/west';
import { roof, walls } from './shadows';
import type { TowerPart } from '../herald/towerParts';
import { BRICKEN, EAST_5, MADISON_330, PARAMOUNT, SIXTH_39 } from './towerParts';
import { say, type Lod, type P2, type V3 } from './theater';

const LS: MatKey = 'limestone_smooth', R: MatKey = 'roofkit', SHOP = 5.4;
interface Slab { faces: { a: P2; b: P2; from?: number; shops?: [number, number][] }[]; ring: P2[]; top: number }
interface Look { pier: MatKey; col: V3; bay: number; pw: number; out: number; sill: V3; lit: number; storey: number; /** share of panes with a blind part way down */ blinds?: number }
/** a block of offices: piers from the shops to the top, between them glass and dark panels set back; a blank band closes it */
function slab(k: Kit, oy: number, lod: Lod, t: FacadeTools, B: Slab, Q: Look, seed: number) {
  B.faces.forEach((f, fi) => {
    begin(k, lod, t, seed + fi * 13); const { fr, L } = t.frameFor(f.a, f.b, oy); k.f = fr; const from = f.from ?? 0, y0 = from ? from - 0.3 : f.shops ? SHOP : 0, y1 = B.top - (B.top < 40 ? 1.7 : 5.5), n = Math.max(1, Math.round(L / Q.bay)), w = L / n, back = lod === 2 ? -0.02 : -Q.out, seg = lod === 2 ? Math.max(1, Math.round(L / 20)) : Math.max(1, Math.round(L / (Q.bay < 2 ? Q.bay * 2 : 7))); // (narrow bays: an office window to every two)
    if (f.shops) { const m = Math.max(2, Math.round(L / 4.4)), e = Array.from({ length: m + 1 }, (_, i) => 0.42 + (i * (L - 0.84)) / m); t.shopFloor(k, L, e, SHOP, LS, e.slice(1).map((b, i) => { const d = f.shops!.find((q) => q[0] >= e[i] && q[0] < b); return { unit: null, door: d ? { s: Math.min(b - 0.9, Math.max(e[i] + 0.9, d[0])), w: 0.95, h: 2.25 } : null, kindId: d?.[1] ?? [6, 12, 1, 23, 17][(i + fi) % 5] }; }), false, 0.27 + fi * 0.11, fi, null); k.resetState(); paint(Q.col, 0.8); k.wall(Q.pier, 0, 0.16, -1, SHOP); k.wall(Q.pier, L - 0.16, L, -1, SHOP); }
    else if (!from) { paint(Q.col, 0.7); k.wall(Q.pier, 0, L, -2, 0.02); }
    const low = y1 < y0 + 1.5, fl = low ? 0 : Math.max(1, Math.round((y1 - y0) / Q.storey)), h = (y1 - y0) / fl; /* (a low block: shops and a parapet) */ for (let i = 0; i < fl; i++) { const y = y0 + i * h, g = y + h * 0.36, r0 = rnd(), busy = r0 < 0.09 ? 0.85 : r0 < 0.55 ? Q.lit * 0.35 : Q.lit * 1.3 /* (some floors all lit for the cleaners, most nearly dark) */; paint(Q.sill, 0.85 + rnd() * 0.3); k.wall(R, 0, L, i || from ? y : y - 1, g, back); if (lod < 2 && Q.bay < 2) for (let q = 0; q < seg; q++) if (rnd() < 0.3) { paint(Q.sill, 0.7 + rnd() * 1.3); k.wall(R, (q * L) / seg, ((q + 1) * L) / seg, y, g, back + 0.004); } // spandrels replaced over the years
      for (let q = 0; q < seg; q++) { const a = (q * L) / seg, b = ((q + 1) * L) / seg, c = (a + b) / 2; k.rgb = t.glassRGB(rnd() < busy, rnd(), (b - a) / 2, rnd() < (Q.blinds ?? (Q.bay < 2 ? 0.6 : 0.15)) ? 0.35 + rnd() * h * 0.55 : 99, h * 0.64); k.uvMap = (s, v) => [s - c, v - g]; k.wall('glass', a, b, g, y + h, back); k.rgb = null; k.uvMap = null; } }
    if (!low) for (let j = 0; j <= n; j++) { const s = Math.min(L - Q.pw / 2, Math.max(Q.pw / 2, j * w)); paint(Q.col, 0.92 + rnd() * 0.08); if (lod === 2) k.wall(Q.pier, s - Q.pw / 2, s + Q.pw / 2, y0, y1, 0); else { k.box(Q.pier, s - Q.pw / 2, s + Q.pw / 2, y0, y1, back, 0.02, ['back', 'top', ...(y0 > 1 ? [] : ['bottom'])], 1, 0.92);
      if (Q.pw < 1) continue; // broad marble piers: slabs two storeys high with open joints, no two of the same white, rust and soot run from some of the joints
      const a = s - Q.pw / 2, b = s + Q.pw / 2, H2 = Q.storey * 2, m = Math.round((y1 - y0) / H2), ph = (y1 - y0) / m; for (let i = 0; i < m; i++) { const y = y0 + i * ph; if (i) { paint([0.2, 0.19, 0.175], 1); k.wall(R, a, b, y - 0.022, y + 0.022, 0.026); }
        const v = rnd(); if (v < 0.42) { paint(v < 0.14 ? [Q.col[0] * 1.08, Q.col[1] * 1.06, Q.col[2] * 1.02] : [Q.col[0] * 0.98, Q.col[1] * 0.96, Q.col[2] * 0.9], v < 0.14 ? 1 : 0.76 + v * 0.35); k.wall(Q.pier, a + 0.02, b - 0.02, y + 0.03, y + ph - 0.03, 0.023); }
        if (rnd() < 0.2) { const w = 0.25 + rnd() * 0.7, x = a + rnd() * (b - a - w), l = 2 + rnd() * 9; k.rgb = [0.3 + rnd() * 0.45, w, rnd()]; k.uvMap = (q, t2) => [(q - x) / w, (y + ph - t2) / l]; k.wall('streak', x, x + w, Math.max(y0, y + ph - l), y + ph, 0.03); k.rgb = null; k.uvMap = null; } } } }
    paint(Q.col, 0.95); k.box(Q.pier, 0, L, low ? y0 : y1, B.top, back, 0.02, ['back', 'top'], 1, 0.9); if (lod < 2 && !low) { k.rgb = [0.45, L, rnd()]; k.uvMap = (s, y) => [s / L, (B.top - y) / 9]; k.wall('streak', 0, L, B.top - 9, B.top, 0.03); k.rgb = null; k.uvMap = null; }
    k.resetState();
  });
  k.rgb = [0.07, 0.07, 0.068]; const r = B.ring; k.worldPoly(R, [r[0], r[1], r[2], r[3]].map(([x, z]) => [x, oy + B.top, z] as V3), [0, 1, 0]); k.rgb = null; k.resetState();
}
/** a box of four walls, counter-clockwise from the south-west corner seen from above (south = +z): south, east, north, west */
const box = (x0: number, x1: number, zs: number, zn: number, top: number, from: number[], shops: ([number, number][] | undefined)[]): Slab => ({ top, ring: [[x0, zn], [x0, zs], [x1, zs], [x1, zn]], faces: ([[[x0, zs], [x1, zs]], [[x1, zs], [x1, zn]], [[x1, zn], [x0, zn]], [[x0, zn], [x0, zs]]] as [P2, P2][]).map(([a, b], i) => ({ a, b, ...(from[i] ? { from: from[i] } : {}), ...(shops[i] ? { shops: shops[i] } : {}) })) });
const spec = (id: string, name: string, address: string, gameId: number, seat: P2[], blocks: Slab[], q: Look, seed: number, bbox: BuildingSpec['bbox'], cut: 'bbox' | 'faces'): BuildingSpec => { const top = Math.max(...blocks.map((b) => b.top)), all = blocks.flatMap((b) => b.faces);
  return { id, name, address, gameId, bbox, collapse: cut, floors: [{ kind: 'single', h: blocks[0].top }], cornice: { h: 0, proj: 0 }, roofH: top, reveal: q.out, tint: {}, ownSigns: true, seat, faces: (cut === 'faces' ? all : blocks[0].faces).map(({ a, b, from }): FaceSpec => ({ a, b, kind: from ? 'party' : 'street', from })), build: (k, oy, lod, t) => blocks.forEach((b, i) => slab(k, oy, lod, t, b, q, seed + i * 101)), keepFar: true,
    proxy: (k, oy, t) => { for (const b of blocks) { for (const f of b.faces) walls(k, oy, t, [f], f.from ?? -1.5, b.top, 0.1); roof(k, oy, b.ring, b.top - 0.1); } } }; };
const MARBLE: Look = { pier: LS, col: [1.08, 1.11, 1.16], bay: 3.05, pw: 1.5, out: 0.95, sill: [0.03, 0.03, 0.034], lit: 0.3, storey: 4.0 }, BROWN: Look = { pier: R, col: [0.105, 0.075, 0.05], bay: 1.55, pw: 0.42, out: 0.45, sill: [0.05, 0.038, 0.03], lit: 0.28, storey: 3.9 };
/** the telephone company's tower: about seven slim light strips to its narrow side, wide dark blue-green glass between them (80snyc.bdon.org/photos/1/00994/0033.jpg) */
const STRIPS: Look = { pier: LS, col: [1.08, 1.11, 1.14], bay: 4.7, pw: 0.62, out: 0.5, sill: [0.012, 0.024, 0.026], lit: 0.1, storey: 4.0, blinds: 0.03 };
const phone = spec('telephone', 'Telephone company tower', '1095 Avenue of the Americas', 4174, [[-352.4, -1500]], [
  box(-385.4, -352.4, -1472.7, -1533.75, 181, [0, 0, 0, 12], [[[8.9, 12], [18.1, 13]], [[3.8, 1], [11.5, 11], [16.2, 14], [26.7, 4], [34.4, 7], [42, 11], [49.7, 1], [57.3, 7]], [[7.5, 4], [18.7, 12], [22.9, 2], [27.1, 6]], undefined]),
  { ...box(-397.9, -385.4, -1481.1, -1524.8, 192, [12, 181, 12, 0], []), }, box(-397.9, -385.4, -1524.75, -1533.75, 12, [], [undefined, undefined, [[3.1, 4], [9.2, 16]], undefined]), box(-397.9, -385.4, -1472.7, -1481.15, 12, [], [[[4, 12], [9, 4]], undefined, undefined, undefined])], STRIPS, 1095, [-398.1, -352, -1534, -1472.4], 'bbox');
/** 1500 Broadway stands on a slanting lot: its own outline, the core inside it is the shell's */
const BW: P2[] = [[-562.3, -1643.7], [-528, -1643.9], [-536.9, -1705.4], [-576.6, -1705.3]];
const broadway = spec('broadway1500', '1500 Broadway', '1500 Broadway', 4285, [[-569, -1662], [-545, -1642.7], [-545, -1706.3]], [{ top: 125.6, ring: [BW[3], BW[0], BW[1], BW[2]], faces: [{ a: BW[0], b: BW[1], shops: [[0.9, 11], [9.5, 21], [21.4, 2], [30, 13]] }, { a: BW[1], b: BW[2], from: 41 }, { a: BW[2], b: BW[3], shops: [[7.5, 4], [14.8, 13], [22, 3], [28.2, 4]] }, { a: BW[3], b: BW[0], shops: [[3.7, 21], [9.9, 17], [18.2, 1], [24.4, 4], [30.6, 12], [38.6, 12]] }] }], BROWN, 1500, [-576.8, -527.8, -1705.6, -1643.5], 'bbox');

const RING_487 = [29.4, -1533.7, 29.5, -1519.3, 29.5, -1496.9, 29.5, -1496.5, 22.0, -1489.2, 8.6, -1489.2, 7.2, -1490.8, 7.1, -1495.7, 7.7, -1495.7, 19.7, -1495.6, 19.9, -1510.8, -3.7, -1511.1, -3.6, -1496.5, -8.0, -1496.5, -8.0, -1511.7, 1.8, -1511.7, 21.3, -1511.7, 21.3, -1525.3, 21.2, -1533.7]; // (4267's outline in the map)
/** a box without its hidden sides (0 south, 1 east, 2 north, 3 west) */
const open = (b: Slab, ...hide: number[]): Slab => ({ ...b, faces: b.faces.filter((_, i) => !hide.includes(i)) });
const PALE: Look = { pier: LS, col: [0.86, 0.85, 0.82], bay: 1.55, pw: 0.5, out: 0.38, sill: [0.05, 0.055, 0.06], lit: 0.3, storey: 3.75 }, BLACK: Look = { pier: R, col: [0.045, 0.046, 0.05], bay: 1.52, pw: 0.26, out: 0.22, sill: [0.03, 0.032, 0.036], lit: 0.3, storey: 3.9 };
/** the telephone company's low wing on 41st and 42nd Streets (3989). The map has it at the tower's 191 m; the laser survey measures 19 and 6 m */
const wing = spec('telephone_wing', 'Telephone company, west wing', '1095 Avenue of the Americas', 3989, [[-431, -1534.5]], [ /* seated on 42nd Street, where its shops are */
  open(box(-440.7, -421.8, -1509, -1533.7, 19, [6, 0, 0, 0], [undefined, undefined, [[10.2, 21], [14.9, 6]], undefined])), open(box(-440.7, -421.8, -1474.15, -1509.05, 6.3, [], [[[8.3, 13], [15.1, 17]], undefined, undefined, undefined]), 2)], MARBLE, 3989, [-441, -421.5, -1534, -1474], 'bbox');
/** 1133 Avenue of the Americas (1968): pale piers and dark glass to the ground, an arcade of them round a set-back lobby */
const eleven33 = spec('sixth1133', '1133 Avenue of the Americas', '1133 Avenue of the Americas', 4235, [[-380, -1656]], [box(-402.6, -356.95, -1654.6, -1694.2, 168, [], [])], PALE, 1133, [-402.8, -356.8, -1694.45, -1654.4], 'bbox');
/** 487 Fifth Avenue (1971): a thin dark tower behind a low front; heights from the laser survey */
const five487 = spec('fifth487', '487 Fifth Avenue', '487 Fifth Avenue', 4267, [[-6, -1504]], [
  open(box(-3.8, 20.6, -1496.2, -1511.3, 134, [0, 0, 0, 23], []), 1), open(box(-8.05, -3.8, -1496.5, -1511.65, 24, [], [undefined, undefined, undefined, [[0.95, 11], [8.5, 5]]]), 1), open(box(20.6, 29.5, -1496.9, -1533.7, 13, [], [undefined, undefined, [[4.65, 13]], undefined]))], BLACK, 487, [-8.2, 29.7, -1533.9, -1489.1], 'faces');
five487.faces = [...five487.faces.slice(0, 3), { a: [20.6, -1496.2], b: [20.6, -1511.3], kind: 'party', from: 13 }]; // the tower's own; the map's shell goes by its outline
{ const b = five487.build!; five487.build = (k, oy, lod, t) => { b(k, oy, lod, t); slab(k, oy, lod, t, { top: 134, ring: [[0, 0], [0, 0], [0, 0], [0, 0]], faces: [{ a: [20.6, -1496.2], b: [20.6, -1511.3], from: 13 }] }, BLACK, 4870); slab(k, oy, lod, t, box(7.15, 24, -1489.2, -1495.7, 62, [], []), BLACK, 4871); }; five487.cut = { ring: RING_487, h: 134 }; }

const BUSH_REAR: P2[] = [[-440.55, -1501.4], [-440.45, -1474.16], [-470.63, -1474.14], [-470.64, -1479.06], [-470.69, -1491.59], [-467.85, -1491.59], [-467.89, -1501.4]];
const base = (mat: MatKey, arched: number, h: number, n: number): FloorSpec[] => [{ kind: 'arched', h: arched, mat, trim: LS, w: 2.2, sill: 0.5, head: arched - 0.6, courseAbove: 0.4 }, ...Array.from({ length: n }, (_, i): FloorSpec => ({ kind: 'paired', h, mat, trim: LS, w: 1.05, sill: 0.8, head: h - 0.7, surround: false, ...(i === n - 1 ? { courseAbove: 0.35 } : {}) }))];
const at = (parts: TowerPart[], h: Record<number, number>): TowerPart[] => parts.map(([id, h0, ring]) => [id, h[id] ?? h0, ring]);
const STEPPED = [
  tower({ id: 'paramount', name: 'Paramount Building', address: '1501 Broadway', parts: PARAMOUNT, gameId: 4888, storey: 3.7, bay: 2.85, wall: 'brick', tint: [1.0, 1.25, 1.3], seed: 1501, deep: true, base: base(LS, 6.2, 3.7, 2), fronts: [
    [-686.8, -1644.1, -623.5, -1643.5, [[6, 0.95, 12], [17, 0.95, 1], [28, 1.6, 13], [40, 0.95, 5], [52, 0.95, 6]]], [-623.5, -1643.5, -623.8, -1704.7, [[8, 0.95, 21], [19, 0.95, 6], [30.5, 1.6, 13], [42, 0.95, 5], [54, 0.95, 12]]]] }),
  tower({ id: 'bricken', name: '1441 Broadway', address: '1441 Broadway', parts: BRICKEN, gameId: 5246, storey: 3.65, bay: 2.75, wall: 'brick', tint: [0.86, 0.98, 1.0], seed: 1441, deep: true, base: base(LS, 5.6, 3.65, 2), fronts: [
    [-544.3, -1454.1, -592.4, -1453.8, [[7, 0.95, 5], [24, 1.6, 13], [38, 0.95, 12]]], [-592.4, -1453.8, -592.1, -1418.5, [[9, 0.95, 7], [26, 0.95, 17]]], [-536.8, -1427.5, -544.3, -1454.1, [[8, 0.95, 21], [20, 0.95, 5]]]] }),
  // 1450 Broadway (1931): the map has one block of 156 m; the laser survey shows steps at 64, 77 and 85 m and a narrower tower
  tower({ id: 'broadway1450', name: '1450 Broadway', address: '1450 Broadway', gameId: 2175, storey: 3.55, bay: 2.7, wall: 'brick_paint', tint: [3.4, 2.6, 2.5], seed: 1450, deep: true, base: base(LS, 5.6, 3.6, 2), parts: [
    [2175, 64, [[-460.1, -1455.3], [-460.1, -1432.8], [-506.5, -1432.8], [-512.9, -1455.3]]], [0, 77, [[-460.6, -1452.4], [-460.6, -1433.3], [-504.6, -1433.3], [-509.3, -1452.4]]], [0, 85.5, [[-461.2, -1449.4], [-461.2, -1433.8], [-502.6, -1433.8], [-506, -1449.4]]], [0, 150.5, [[-475.2, -1446.4], [-475.2, -1434.3], [-499.4, -1434.3], [-499.4, -1446.4]]]], fronts: [
    [-468.8, -1455.3, -512.9, -1455.3, [[12.7, 0.95, 16], [17.4, 0.95, 21], [25.1, 0.95, 6], [32.7, 0.95, 8]]], [-512.9, -1455.3, -506.5, -1432.8, [[8.8, 0.95, 7], [14.6, 0.95, 1], [20.5, 0.95, 12]]], [-460.1, -1455.3, -468.8, -1455.3, [[6.9, 1.6, 13]]]] }),
  // the white-brick block of 1957 on Sixth between 39th and 40th, stepping back at every few floors
  tower({ id: 'sixth1065', name: '1065 Avenue of the Americas', address: '1065 Avenue of the Americas', parts: SIXTH_39, gameId: 4603, storey: 3.6, bay: 3.0, wall: LS, tint: [0.92, 0.92, 0.9], seed: 1065, kind: 'office', fronts: [
    [-348.55, -1411.9, -348.57, -1424.48, [[3.64, 0.95, 15], [9.6, 0.95, 11]]], [-376.53, -1394.64, -348.52, -1394.69, [[2.87, 0.95, 4], [12.04, 1.6, 13]]], [-348.52, -1394.69, -348.55, -1411.9, [[2.98, 0.95, 3], [8.94, 0.95, 0], [14.89, 0.95, 14]]],
    [-409.3, -1394.58, -376.53, -1394.64, [[4.54, 0.95, 4], [11.85, 0.95, 16], [19.12, 0.95, 4], [27.3, 0.95, 17]]], [-387, -1454.61, -409.39, -1454.58, [[4.68, 0.95, 17], [8.39, 0.95, 12], [12.12, 0.95, 4], [19.59, 0.95, 11]]]] }),
  // 130 W 42nd behind its front (towers.ts): the map has the whole lot at 129 m and no east wall, because it had the telephone company's wing as high; the laser survey shows a tower 32 m deep and 44 m of loft building on 41st Street
  tower({ id: 'bush_rear', name: '130 West 42nd Street, sides and rear', address: '129 West 41st Street', gameId: 3705, storey: 4.0, bay: 3.0, wall: 'brick', tint: [1.05, 1.3, 1.3], seed: 130, deep: true, base: base(LS, 5.6, 3.8, 1), parts: [
    [3705, 44, BUSH_REAR], [0, 128.7, [[-440.72, -1533.1], [-440.6, -1501.44], [-455.45, -1501.44], [-455.55, -1533.1]]]], fronts: [
    [-470.63, -1474.14, -440.45, -1474.16, [[6, 0.95, 16], [15, 1.6, 13], [24.5, 0.95, 12]]]] }),
  // 330 Madison Avenue (1965) and 5 East 42nd Street (1968); the map's outlines, the laser survey's heights
  tower({ id: 'madison330', name: '330 Madison Avenue', address: '330 Madison Avenue', parts: at(MADISON_330, { 4272: 74, 4273: 36, 4274: 150, 4275: 62, 4276: 64, 4277: 60, 4278: 53, 4279: 158, 4280: 43 }), gameId: 4278, storey: 3.7, bay: 1.75, wall: LS, tint: [0.8, 0.79, 0.75], seed: 330, kind: 'curtain', /* dark glass in a metal grid on every step (80snyc.bdon.org/photos/1/01277/0014.jpg) */ fronts: [
    [70.36, -1564, 120.32, -1564.42, [[4.37, 0.95, 1], [13.11, 0.95, 7], [23.78, 1.6, 13], [33.4, 0.95, 1], [42.41, 0.95, 7]]], [120.32, -1564.42, 120.03, -1599.1, [[4.33, 0.95, 3], [13, 0.95, 10], [18.26, 0.95, 11], [26.93, 0.95, 7]]], [120.03, -1599.1, 119.81, -1625.74, [[5.74, 0.95, 21], [9.99, 0.95, 1], [16.65, 0.95, 14], [25.4, 0.95, 1]]],
    [119.81, -1625.74, 83.18, -1625.43, [[2.6, 0.95, 2], [10.3, 0.95, 2], [14.65, 0.95, 6], [26.89, 1.6, 13]]], [83.18, -1625.43, 69.85, -1625.32, [[2.34, 0.95, 16], [7.56, 1.6, 13]]]] }),
  tower({ id: 'east5', name: '5 East 42nd Street', address: '5 East 42nd Street', parts: at(EAST_5, { 4281: 114.5, 4282: 58, 4283: 42, 4284: 23 }), gameId: 4284, storey: 3.8, bay: 2.3, wall: LS, tint: [0.55, 0.53, 0.49], seed: 542, kind: 'office', fronts: [
    [45.52, -1563.86, 70.36, -1564, [[3.31, 0.95, 16], [10.53, 1.6, 13], [23.4, 0.95, 6]]], [69.89, -1620.35, 40.69, -1620.18, [[4.12, 0.95, 11], [14.55, 1.6, 13], [25.03, 0.95, 5]]]] }),
];
/** One Astor Plaza (1972): a tower of pale piers with wings on all four sides over a low front on the square; the map's outlines, its fins left out */
const astor = spec('astor1515', '1515 Broadway', '1515 Broadway', 4256, [[-624.6, -1750]], [box(-705.4, -671.9, -1726.7, -1778.1, 205, [0, 26, 0, 0], [[[20.9, 0], [14, 4]], undefined, [[15, 13], [22.3, 7]], undefined]), open(box(-714.1, -705.4, -1741, -1766, 205, [], []), 1), open(box(-671.9, -663.3, -1741, -1766, 205, [26, 26, 26, 0], []), 3),
  open(box(-671.85, -624.3, -1721.9, -1784.3, 26.5, [], [[[21.2, 13], [33, 12]], [[5.5, 17], [11.4, 8], [22.9, 2], [27.8, 1], [35.7, 14], [43.6, 16]], [[8.4, 17], [18.5, 12], [26, 0]], undefined]))], PALE, 1515, [-719.6, -624, -1784.6, -1721], 'bbox');
STEPPED.flat().filter((q) => q.id === 'bush_rear').forEach((q) => { q.cut = { ring: [[-440.67, -1533.65], ...BUSH_REAR.slice(1), [-455.48, -1501.44], [-455.59, -1533.65]].flat(), h: 129 }; });
const list = [phone, astor, wing, eleven33, five487, broadway, ...STEPPED.flat()];
{ // the name, small and plain, on a marble band over the shops (narrative: brand.knell_telephone)
  const build = phone.build!; phone.build = (k, oy, lod, t) => { build(k, oy, lod, t); for (const f of phone.faces.slice(1, 3)) { const { fr, L } = t.frameFor(f.a, f.b, oy), w = 5.6, y = SHOP + 0.25, s = L / 2; k.f = fr; paint(MARBLE.col, 0.95); k.box(LS, s - w, s + w, y, y + 1.3, -0.7, 0.12, ['back'], 1, 0.85); paint([0.025, 0.07, 0.24], 1); say(k, R, 'KNELL TELEPHONE', s, y + 0.34, 0.135, 0.62, 0.1); k.resetState(); } }; }
export const MODERN: Record<string, BuildingSpec> = Object.fromEntries(list.map((s) => [s.id, s]));
export const MODERN_GROUPS: Record<string, string[]> = { telephone: ['telephone'], astor1515: ['astor1515'], telephone_wing: ['telephone_wing'], sixth1133: ['sixth1133'], fifth487: ['fifth487'], broadway1500: ['broadway1500'], ...Object.fromEntries(STEPPED.map((p) => [p[0].id, p.map((s) => s.id)])) };
