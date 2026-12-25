/**
 * The tall ones round Times Square, stacked from parts that share one seat. No. 220 W 42nd (the Candler building, 1914): 24 storeys of white glazed
 * terracotta on a slim lot, windows on all four sides, a base of tall arches, a crown that steps in twice. Outlines are the game's own footprints.
 */
import { facesFromRing, type BuildingSpec, type FaceSpec, type FacadeTools, type FloorSpec } from '../facade';
import type { Kit } from '../kit';
import { letters } from '../props';
import { strokeWidth } from '../herald/strokes';
import { begin, paint, rnd } from '../herald/mercys';
import { bulbs, glow, say, type Lod, type P2, type V3 } from './theater';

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
    faces: [{ a: [-690.71, -1534.69], b: [-715.45, -1534.48], kind: 'street', bay: 3.05, margin: 0.55, shopBay: 3.9, doors: [{ s: 12.68, w: 1.6, kindId: 13 }, { s: 4.4, w: 0.95, kindId: 17 }, { s: 20.4, w: 0.95, kindId: 12 }] }], lots: [{ a: [-715.45, -1534.48], b: [-715.23, -1506.58], from: 0 }] },
  part('white_shaft', 5126, BODY, 21.4, [...up(1, 3.9, { courseAbove: 0.3 }), ...up(13, 3.9), ...up(1, 3.9, { courseAbove: 0.35 })], crown(2.1, 1.0), { piers: { fromFloor: 1, toFloor: 13, mat: T, w: 0.5, proj: 0.14 } }),
  part('white_crown', 5127, CROSS, 82, up(2, 4.1, { kind: 'arched', w: 1.5, head: 3.6 }), crown(1.8, 0.7)),
  part('white_top', 5125, TOP, 92, [...up(2, 4.6, { w: 1.2 })], crown(2.8, 1.1)),
];
// ---------------------------------------------------------------- the Appalled Chemical Tower (One Times Square as it was refaced in 1966): plain white marble,
// narrow strips of dark glass, shops at the foot, the running news band above them. The headline stands still for now
// (only headlines that narrative's content/times_square.json allows at any point of the story: the rest are tied to missions and give things away)
const NEWS = ['THIS SIGN NOW SHOWS GOOD NEWS ONLY', 'GOOD NEWS - BAD NEWS IS ON PAGE 2', 'GOOD NEWS - NOTHING FELL TODAY'], MARBLE: V3 = [1.12, 1.16, 1.26], BLACK: V3 = [0.022, 0.022, 0.024];
/** (no boards on the tower's walls: those came in the 1990s, docs/research/buildings/TIMES_SQUARE_46_48.md, west branch) */
const chemical = (faces: [P2, P2][], H: number, crownName: boolean) => (k: Kit, oy: number, lod: Lod, t: FacadeTools) => faces.forEach(([a, b], fi) => {
  begin(k, lod, t, 1474 + fi + Math.round(H)); const { fr, L: len } = t.frameFor(a, b, oy), G = 5.2, Z0 = 12.6, Z1 = 14.6, y0 = Z1 + 0.6, y1 = H - 7.5; k.f = fr;
  const n = Math.max(2, Math.round((len - 0.8) / 3.9)), edges = Array.from({ length: n + 1 }, (_, i) => 0.42 + (i * (len - 0.84)) / n), kinds = [12, 20, 6, 17, 7, 1];
  t.shopFloor(k, len, edges, G, 'limestone_smooth', edges.slice(1).map((e, i) => ({ unit: null, door: { s: (edges[i] + e) / 2, w: 0.95, h: 2.25 }, kindId: kinds[(i + fi * 2) % kinds.length] })), false, 0.3 + fi * 0.2, fi, null);
  k.resetState(); paint([MARBLE[0] * 0.8, MARBLE[1] * 0.8, MARBLE[2] * 0.8], 0.85); k.wall('limestone_smooth', 0, 0.16, -0.9, G); k.wall('limestone_smooth', len - 0.16, len, -0.9, G);
  paint(MARBLE, 0.95); k.wall('limestone_smooth', 0, len, G, y0); k.wall('limestone_smooth', 0, len, y1, H);
  // two storeys of tall dark glass between slender piers over the shops, a plain band above (color photograph of 1978, research 2)
  if (!(crownName && fi === faces.length - 1)) { const q = Math.max(3, Math.round(len / 2.6)), qw = len / q, g0 = G + 0.5, g1 = Z0 - 1.7; for (let i = 0; i < q; i++) { const c = (i + 0.5) * qw, s0 = i * qw + 0.32, s1 = (i + 1) * qw - 0.32; k.rgb = t.glassRGB(rnd() < 0.35, rnd(), (s1 - s0) / 2, 99, (g1 - g0) / 2); k.uvMap = (s, y) => [s - c, (y - g0) % ((g1 - g0) / 2)]; k.wall('glass', s0, s1, g0, (g0 + g1) / 2 - 0.12, 0.02); k.wall('glass', s0, s1, (g0 + g1) / 2 + 0.12, g1, 0.02); k.rgb = null; k.uvMap = null; paint(BLACK, 1.5); k.wall('roofkit', s0, s1, (g0 + g1) / 2 - 0.12, (g0 + g1) / 2 + 0.12, 0.03); } if (lod < 2) for (let i = 0; i <= q; i++) { const s = Math.min(len - 0.32, Math.max(0.32, i * qw)); paint(MARBLE, 0.95); k.box('limestone_smooth', s - 0.32, s + 0.32, G, g1 + 0.2, 0, 0.3, ['back', 'bottom'], 1, 0.92); } }
  // strips of glass between marble piers, a dark panel at every floor
  const m = Math.max(3, Math.round(len / 3.1)), w = len / m, gw = 1.15, fl = Math.round((y1 - y0) / 3.95), fh = (y1 - y0) / fl, D = lod === 2 ? 0 : -0.45;
  for (let i = 0; i < m; i++) { const c = (i + 0.5) * w, a0 = c - gw / 2, a1 = c + gw / 2;
    for (let f = 0; f < fl; f++) { const y = y0 + f * fh, g0 = y + fh * 0.36; paint(BLACK, 1 + rnd() * 1.6); k.wall('paint', a0, a1, y, g0, D); k.rgb = t.glassRGB(rnd() < 0.2, rnd(), gw / 2, rnd() < 0.72 ? 0.3 + rnd() * 2 : 99, fh * 0.64); /* (blinds at every height) */ k.uvMap = (q, v) => [q - c, v - g0]; k.wall('glass', a0, a1, g0, y + fh, D); k.rgb = null; k.uvMap = null; }
    if (lod < 2) { paint(MARBLE, 0.6); k.poly('limestone_smooth', [[a0, y0, 0], [a0, y0, D - 0.02], [a0, y1, D - 0.02], [a0, y1, 0]], [1, 0, 0]); k.poly('limestone_smooth', [[a1, y0, D - 0.02], [a1, y0, 0], [a1, y1, 0], [a1, y1, D - 0.02]], [-1, 0, 0]); k.poly('limestone_smooth', [[a0, y0, D - 0.02], [a0, y0, 0], [a1, y0, 0], [a1, y0, D - 0.02]], [0, 1, 0]); k.poly('limestone_smooth', [[a0, y1, 0], [a0, y1, D - 0.02], [a1, y1, D - 0.02], [a1, y1, 0]], [0, -1, 0]); }
    // each pier in slabs, no two the same white
    const p0 = i * w, slabs = lod === 2 ? 1 : 6; for (const [q0, q1] of [[p0, a0], [a1, p0 + w]]) for (let j = 0; j < slabs; j++) { const v = 0.9 + rnd() * 0.12; paint([MARBLE[0] * v, MARBLE[1] * v, MARBLE[2] * v], 0.97); k.wall('limestone_smooth', q0, q1, y0 + ((y1 - y0) * j) / slabs, y0 + ((y1 - y0) * (j + 1)) / slabs); }
  }
  if (lod < 2) { for (const [y, d, g] of [[H, 14, 0.55], [y1, 9, 0.35]]) { k.rgb = [g, len, rnd()]; k.uvMap = (q, v) => [q / len, (y - v) / d]; k.wall('streak', 0, len, y - d, y, 0.006); k.rgb = null; k.uvMap = null; } }
  // the news band
  paint(BLACK, 1); k.box('roofkit', -0.3, len + 0.3, Z0, Z1, 0, 0.45, ['back'], 1, 0.7); paint([0.4, 0.4, 0.4], 0.9); for (const y of [Z0, Z1 - 0.1]) k.box('roofkit', -0.32, len + 0.32, y, y + 0.1, 0, 0.5, ['back']);
  const news = NEWS[(fi + (H > 100 ? 0 : 1)) % NEWS.length];
  paint([1.5, 0.95, 0.28], 1); if (lod === 2) k.wall('globe', 0.5, len - 0.5, Z0 + 0.75, Z0 + 1.2, 0.46); else say(k, 'globe', news, len / 2, Z0 + 0.5, 0.46, 1.0, 0.13, Math.min(1, (len - 1) / strokeWidth(news, 1.0)));
  glow(k, [len / 2, (Z0 + Z1) / 2, 0.46], [len / 2, 0, 0], [0, 0.6, 0], [0, 0, 1], [1.5, 0.95, 0.28], 0.45);
  // the giant sign on the panel over 42nd St: four lines of bulbs on black, a running border (narrative's giantsign.confused_ed)
  if (crownName && fi === faces.length - 1) { const a = 0.7, b = len - 0.7, y0 = G + 0.35, y1 = Z0 - 0.35; paint([0.02, 0.022, 0.028], 1); k.box('roofkit', a, b, y0, y1, 0, 0.35, ['back'], 1, 0.7); paint([0.4, 0.4, 0.4], 0.8); for (const [p, q, v, w] of [[a, b, y0, y0 + 0.12], [a, b, y1 - 0.12, y1], [a, a + 0.12, y0, y1], [b - 0.12, b, y0, y1]]) k.wall('roofkit', p, q, v, w, 0.36);
    for (const y of [y0 + 0.35, y1 - 0.35]) bulbs(k, a + 0.3, b - 0.3, y, 0.37, lod ? 0.42 : 0.32, 0.08, lod); const c = len / 2, room = b - a - 1.4; glow(k, [c, 8.9, 0.4], [room / 2, 0, 0], [0, 2.2, 0], [0, 0, 1], [1.45, 1.1, 0.6], 0.8); for (const [l, y, h, col] of [['CONFUSED EDISON', 9.05, 2.1, [1.5, 1.05, 0.3]], ['USE LESS POWER', 6.45, 1.6, [1.3, 1.25, 1.15]]] as [string, number, number, V3][]) { paint(col, 1); if (lod === 2) k.wall('globe', c - room / 2, c + room / 2, y + h * 0.3, y + h * 0.7, 0.37); else { // the lower line and EDISON share one switch: every forty seconds the sign reads CONFUSED for five (nodes.ts, mark 3000)
        const z = Math.min(1, room / strokeWidth(l, h)), W = strokeWidth(l, h) * z, dark: P2 = [0, 3001]; if (!l.startsWith('CONFUSED ')) say(k, 'globe', l, c, y, 0.37, h, h * 0.13, z, dark);
        else { const a = strokeWidth('CONFUSED', h) * z, b = strokeWidth('EDISON', h) * z; say(k, 'globe', 'CONFUSED', c - W / 2 + a / 2, y, 0.37, h, h * 0.13, z); say(k, 'globe', 'EDISON', c + W / 2 - b / 2, y, 0.37, h, h * 0.13, z, dark); } } } }
  paint(MARBLE, 1); k.box('limestone_smooth', -0.02, len + 0.02, H - 0.3, H, -0.4, 0.1, ['bottom', 'back']);
  if (crownName) { paint([1.15, 1.12, 1.02], 1); const h = Math.min(1.7, len * 0.1); letters(k, 'globe', 'APPALLED', len / 2, H - 4.4, 0.08, h, 0.2, lod, 0.1); }
  k.resetState();
});
/** the tower's north side over the lower block's roof: the same marble and strips, its name again */
const over = (a: P2, b: P2, from: number, H: number) => (k: Kit, oy: number, lod: Lod, t: FacadeTools) => {
  begin(k, lod, t, 1477); const { fr, L } = t.frameFor(a, b, oy), n = Math.round(L / 3.1), w = L / n, y1 = H - 7.5, fl = Math.round((y1 - from) / 3.95), fh = (y1 - from) / fl, D = lod === 2 ? 0 : -0.45; k.f = fr; paint(MARBLE, 0.95); k.wall('limestone_smooth', 0, L, y1, H);
  for (let i = 0; i < n; i++) { const c = (i + 0.5) * w, x0 = c - 0.575, x1 = c + 0.575; for (let f = 0; f < fl; f++) { const y = from + f * fh, g = y + fh * 0.36; paint(BLACK, 1 + rnd() * 1.6); k.wall('paint', x0, x1, y, g, D); k.rgb = t.glassRGB(rnd() < 0.2, rnd(), 0.57, rnd() < 0.72 ? 0.3 + rnd() * 2 : 99, fh * 0.64); k.uvMap = (q, v) => [q - c, v - g]; k.wall('glass', x0, x1, g, y + fh, D); k.rgb = null; k.uvMap = null; }
    for (const [p, q] of [[i * w, x0], [x1, (i + 1) * w]]) { paint(MARBLE, 0.88 + rnd() * 0.1); if (lod === 2) k.wall('limestone_smooth', p, q, from - 0.3, y1); else k.box('limestone_smooth', p, q, from - 0.3, y1, D - 0.02, 0, ['back', 'top', 'bottom'], 1, 0.95); } }
  paint(MARBLE, 1); k.box('limestone_smooth', -0.02, L + 0.02, H - 0.3, H, -0.4, 0.1, ['bottom', 'back']); paint([1.15, 1.12, 1.02], 1); letters(k, 'globe', 'APPALLED', L / 2, H - 4.4, 0.08, Math.min(1.7, L * 0.1), 0.2, lod, 0.1); k.resetState();
};
const tower = (id: string, gameId: number, faces: [P2, P2][], H: number, name: boolean, lots: BuildingSpec['lots'], north?: [P2, P2, number]): BuildingSpec => ({ id, name: 'Appalled Chemical Tower', address: '1475 Broadway', gameId, bbox: bboxOf(faces.flat()), collapse: 'faces', floors: [{ kind: 'single', h: H }], cornice: { h: 0, proj: 0 }, roofH: H, reveal: 0.3, seat: [[-593.73, -1563.25], [-574.65, -1563.07], [-592.65, -1605.91], [-585.98, -1605.85]], ownSigns: true, tint: { limestone_smooth: MARBLE, shopfront: [0.5, 0.5, 0.55] }, faces: [...faces.map(([a, b]) => ({ a, b, kind: 'street' as const })), ...(north ? [{ a: north[0], b: north[1], kind: 'party' as const, from: north[2] }] : [])], lots, build: (k, oy, lod, t) => { chemical(faces, H, name)(k, oy, lod, t); if (north) over(north[0], north[1], north[2], H)(k, oy, lod, t); } });
parts.push(
  tower('chemical_tower', 4152, [[[-574.65, -1563.07], [-580.09, -1583.44]], [[-592.76, -1582.54], [-593.73, -1563.25]], [[-593.73, -1563.25], [-574.65, -1563.07]]], 110.6, true, [], [[-580.09, -1583.44], [-592.76, -1582.54], 80]),
  tower('chemical_north', 4153, [[[-580.09, -1583.44], [-585.98, -1605.85]], [[-585.98, -1605.85], [-592.65, -1605.91]], [[-592.65, -1605.91], [-592.76, -1582.54]]], 80, false, []),
);

// ---------------------------------------------------------------- the old Knickerbocker, 1462 Broadway (1906): a hotel turned offices, red brick over limestone
const LS = 'limestone_smooth' as const, LIMED: BuildingSpec['tint'] = { limestone_smooth: [0.8, 0.79, 0.75], limestone: [0.8, 0.79, 0.76], brick: [0.88, 0.84, 0.84], acunit: [0.5, 0.49, 0.46] };
{ const up2 = (n: number, o: Partial<FloorSpec> = {}): FloorSpec[] => Array.from({ length: n }, () => ({ kind: 'single', h: 3.75, mat: 'brick', trim: LS, w: 1.35, sill: 0.75, head: 3.1, ...o })), faces: [P2, P2, number[][]][] = [[[-478.78, -1533.64], [-535.28, -1533.62], [[3.32, 16], [12.39, 6], [23.29, 0], [32.35, 12], [40.48, 11], [44.61, 4]]], [[-535.28, -1533.62], [-526.28, -1503.87], [[9.32, 16], [15.54, 17], [27.97, 2]]]];
  parts.push({ id: 'knick', name: 'The old Knickerbocker', address: '1462 Broadway', gameId: 459, bbox: bboxOf(faces.flatMap((f) => [f[0], f[1]])), collapse: 'faces', heads: 'brick', reveal: 0.3, blades: [4], phase: 3, tint: LIMED, roofH: 67, cornice: { h: 2.4, proj: 1.5, frieze: LS, corbel: LS, cap: LS },
    floors: [{ kind: 'shop', h: 5.4, mat: LS, trim: LS, courseAbove: 0.3 }, { kind: 'arched', h: 5.6, mat: 'limestone', trim: LS, w: 1.9, sill: 0.5, head: 5.0, courseAbove: 0.35 }, { kind: 'single', h: 4.1, mat: 'limestone', trim: LS, w: 1.35, sill: 0.8, head: 3.4, courseAbove: 0.4 }, ...up2(9), { ...up2(1)[0], courseAbove: 0.4 }, { kind: 'arched', h: 4.1, mat: 'brick', trim: LS, w: 1.6, sill: 0.8, head: 3.6 }],
    faces: faces.map(([a, b, d]) => ({ a, b, kind: 'street', bay: 3.15, margin: 0.8, shopBay: 4.1, hipA: true, hipB: true, doors: d.map(([s, kindId]) => ({ s, w: 0.95, kindId })) })),
    lots: [{ a: [-478.69, -1507.19], b: [-478.78, -1533.64], from: 0 }, { a: [-526.28, -1503.87], b: [-493.81, -1503.83], from: 57.3 }] });
  const K = parts[parts.length - 1], rest = 67 - K.cornice.h - K.floors.reduce((n, f) => n + f.h, 0); K.floors.forEach((f, i) => { if (i > 2) { const e = rest / (K.floors.length - 3); f.h += e; f.head = (f.head ?? 3) + e; } }); }

// ---------------------------------------------------------------- the Bush building, 130 W 42nd (1917): 30 storeys on a 15 m lot, brick piers that run to a Gothic top
{ const H = 128.9, n = 28, h = (H - 5.6 - 6.2 - 3.4) / n, B = 'terracotta_buff' as const;
  parts.push({ id: 'bush', name: '130 West 42nd Street', address: '130 West 42nd Street', gameId: 3705, bbox: bboxOf([[-440.67, -1533.65], [-455.59, -1501.44]]), collapse: 'faces', heads: 'lintel', reveal: 0.34, blades: [], phase: 1, tint: { terracotta_buff: [0.86, 0.8, 0.7], limestone_smooth: [0.85, 0.83, 0.78], limestone: [0.82, 0.8, 0.76], acunit: [0.5, 0.49, 0.46] }, roofH: H, seat: [[-440.67, -1533.65], [-455.59, -1533.65]],
    floors: [{ kind: 'shop', h: 5.6, mat: LS, trim: LS, courseAbove: 0.3 }, { kind: 'arched', h: 6.2, mat: 'limestone', trim: LS, w: 2.3, sill: 0.5, head: 5.6, courseAbove: 0.4 }, ...Array.from({ length: n }, (_, i): FloorSpec => ({ kind: i === n - 1 ? 'arched' : 'paired', h, mat: B, trim: B, w: i === n - 1 ? 1.7 : 0.95, sill: 0.75, head: h - 0.55, surround: false, ...(i === 3 || i === n - 5 ? { courseAbove: 0.35 } : {}) }))],
    cornice: { h: 3.4, proj: 0.5, frieze: B, corbel: B, cap: LS }, piers: { fromFloor: 2, toFloor: n + 1, mat: B, w: 0.6, proj: 0.42 },
    faces: [{ a: [-440.67, -1533.65], b: [-455.59, -1533.65], kind: 'street', bay: 3.6, margin: 0.3, shopBay: 4.7, hipA: true, hipB: true, doors: [{ s: 7.4, w: 1.6, kindId: 13 }, { s: 3, w: 0.95, kindId: 12 }] }], // (its bare sides, its roof and the lower half on 41st Street: 'bush_rear' in modern.ts)
  }); }
export const TOWERS: Record<string, BuildingSpec> = Object.fromEntries(parts.map((s) => [s.id, s]));
export const TOWER_GROUPS: Record<string, string[]> = { white_base: ['white_base'], white_shaft: ['white_shaft', 'white_crown', 'white_top'], chemical: ['chemical_tower', 'chemical_north', 'zephyrtone'], knick: ['knick'], bush: ['bush'] };
