/**
 * Seventh Avenue's east side north of W 35th. 463 (the Arsenal Building, Buchman & Kahn, 1925) and 469 after the New York Public Library's photograph
 * of 1926 from the corner of W 35th (709768f-a), the city's tax photographs of the 1980s and color photographs of 463 as it stands (docs/refs/exteriors.md);
 * 481 after the same photograph of 1926 and building research 2's record. Guesses: the shops, and at 463 the exact storey heights.
 */
import type { BuildingSpec, FaceSpec, FacadeTools, FloorSpec } from '../facade';
import type { Kit, MatKey } from '../kit';
import type { SetbackData, SetbackStyle } from '../setback';

type V3 = [number, number, number];
/** 463: shop storey, the terracotta base over it, eleven storeys of brick, the arcaded corbel, two storeys over it: as high as the plain setback parts (6.2 + 16 × 3.92 + 1.1) */
const SHOP = 6.2, BASE = 12.8, STO = 3.62, SHAFT = 11 * STO, CORBEL = 2.35, WIN = 1.42;
const TERRA: V3 = [0.6, 0.445, 0.355], GRAYBROWN: V3 = [0.6, 0.72, 0.78], PLUM: V3 = [0.46, 0.44, 0.52], COPPER: V3 = [0.15, 0.24, 0.2];
export const STYLE_811: Record<number, SetbackStyle> = {
  2017: { wall: 'brick', manner: 4, brick: 3, bay: 3.0, shopH: SHOP, sto: 3.92, baseFloors: 0, tint: { brick: GRAYBROWN } },
  276: { wall: 'brick', manner: 5, bay: 5.9, baseFloors: 2, shopH: 5.6, sto: 3.85, tint: { brick: PLUM, limestone_smooth: [0.8, 0.78, 0.72], paint: COPPER } },
};
const noise = (a: number, b: number, c: number): number => { const v = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return v - Math.floor(v); };

/** a sash window set back in a hole of the wall: its four reveals, glass, and the bar where the sashes meet */
function sash(k: Kit, t: FacadeTools, m: MatKey, s0: number, s1: number, y0: number, y1: number, q: number, lod: 0 | 1 | 2) {
  const D = lod === 2 ? 0.01 : -0.22, c = (s0 + s1) / 2, H = y1 - y0;
  if (lod < 2) {
    k.grime = 0.6; k.poly(m, [[s0, y0, 0], [s1, y0, 0], [s1, y0, D], [s0, y0, D]], [0, 1, 0]); k.grime = 0.4; k.poly(m, [[s0, y1, D], [s1, y1, D], [s1, y1, 0], [s0, y1, 0]], [0, -1, 0]);
    k.grime = 0.5; k.poly(m, [[s0, y0, 0], [s0, y0, D], [s0, y1, D], [s0, y1, 0]], [1, 0, 0]); k.poly(m, [[s1, y0, D], [s1, y0, 0], [s1, y1, 0], [s1, y1, D]], [-1, 0, 0]);
  }
  k.rgb = t.glassRGB(q > 0.82, (q * 7.31) % 1, (s1 - s0) / 2, q < 0.5 ? H * (0.35 + q) : 99, H); k.uvMap = (s, y) => [s - c, y - y0]; k.wall('glass', s0, s1, y0, y1, D); k.rgb = null; k.uvMap = null;
  if (lod < 2) { k.col = [0.045, 0.045, 0.043]; k.box('paint', s0, s1, y0 + H * 0.5 - 0.035, y0 + H * 0.5 + 0.035, D, D + 0.05); for (const [a, b] of [[s0, s0 + 0.06], [s1 - 0.06, s1]]) k.wall('paint', a, b, y0, y1, D + 0.02); k.col = null; }
}
const T: MatKey = 'limestone_smooth';
/** storeys 2 to 4 of 463: brick piers with ribs and carved capitals, a wide window between two slits, carved panels between the storeys, and over them a terracotta storey between two rich courses */
function arsenalBase(k: Kit, faces: FaceSpec[], oy: number, lod: 0 | 1 | 2, t: FacadeTools) {
  for (const f of faces) {
    const { fr, L } = t.frameFor(f.a, f.b, oy), n = Math.max(1, Math.round(L / 6)), M = 0.95, w = (L - 2 * M) / n, id = Math.round(f.a[0] + f.a[1]); k.f = fr; k.resetState(); const A = f.hipA ? 1 : 0, B = f.hipB ? 1 : 0;
    const at = (i: number) => M + i * w, wins: [number, number, number, number][] = [], low: [number, number][] = [[0.45, 3.55], [4.85, 7.55]];
    for (let i = 0; i < n; i++) { const a = at(i) + 0.82, b = at(i + 1) - 0.82; for (const [y0, y1] of low) wins.push([a, a + 0.72, y0, y1], [a + 0.98, b - 0.98, y0, y1], [b - 0.72, b, y0, y1]); }
    const top: [number, number, number, number][] = []; for (let i = 0; i < 2 * n; i++) { const c = at(0) + (i + 0.5) * w / 2; top.push([c - WIN / 2, c + WIN / 2, 9.15, 11.55]); }
    const holes = (l: [number, number, number, number][]) => (lod === 2 ? [] : l.map(([s0, s1, y0, y1]) => ({ s0, s1, y0, y1, arch: false })));
    k.grime = 0.9; const cut = [0, ...Array.from({ length: n - 1 }, (_, i) => at(i + 1)), L];
    for (const [y0, y1] of [[0, 4.2], [4.2, 8.2]]) for (let i = 0; i < n; i++) { // brick on the piers, terracotta in the bays
      const a = at(i) + 0.78, b = at(i + 1) - 0.78; t.wallWithHoles(k, T, a, b, y0, y1, holes(wins.filter((h) => h[0] >= a && h[1] <= b && h[2] >= y0 && h[3] <= y1)));
      k.wall('brick', cut[i] === 0 ? 0 : cut[i], a, y0, y1); k.wall('brick', b, cut[i + 1], y0, y1);
    }
    t.wallWithHoles(k, T, 0, L, 8.2, BASE, holes(top));
    [...wins, ...top].forEach(([s0, s1, y0, y1], i) => sash(k, t, T, s0, s1, y0, y1, noise(i, id, 3), lod));
    // the piers' own face, ribs and capitals
    for (let i = 0; i <= n; i++) {
      const c = i === 0 ? (at(0) + 0.78) / 2 : i === n ? (at(n) - 0.78 + L) / 2 : at(i), h = i === 0 || i === n ? c === L / 2 ? 0.8 : Math.abs((i ? L - c : c)) : 0.78, x0 = i === 0 ? 0 : c - h, x1 = i === n ? L : c + h, e0 = i === 0 && f.hipA !== false ? 0.16 : 0, e1 = i === n && f.hipB !== false ? 0.16 : 0;
      k.grime = 0.9; k.box('brick', x0 - e0, x1 + e1, 0, 7.2, 0, 0.16, ['back', 'top', 'bottom'], 0.92, 0.8);
      if (lod < 2) for (const r of [-0.42, 0, 0.42]) { k.grime = 0.8; k.box(T, c + r - 0.045, c + r + 0.045, 0, 7.1, 0.16, 0.2, ['back', 'top', 'bottom']); }
      k.grime = 0.85; k.box(T, x0 - e0, x1 + e1, 7.0, 7.25, 0, 0.22, ['back'], 0.9, 0.6);
      const p0 = x0 - e0, p1 = x1 + e1, u = 0.14; k.poly(T, [[p0, 7.25, 0.2], [p1, 7.25, 0.2], [p1 + (i === n ? 0.14 : u), 8.2, 0.42], [p0 - (i === 0 ? 0.14 : u), 8.2, 0.42]], [0, -0.22, 0.975], [0.55, 0.55, 0.95, 0.95]); // the flaring capital
      for (const [s, g, x] of [[p0, p0 - u, -1], [p1, p1 + u, 1]] as const) { const P: V3[] = [[s, 7.25, 0], [s, 7.25, 0.2], [g, 8.2, 0.42], [g, 8.2, 0]]; k.poly(T, x < 0 ? P : [...P].reverse(), [x, 0, 0], 0.65); }
      if (lod === 0) for (let j = 0; j < 4; j++) { const s = x0 + 0.12 + (j + 0.5) * (x1 - x0 - 0.24) / 4; k.box(T, s - 0.12, s + 0.12, 7.45, 7.95, 0.24, 0.4, ['back'], 0.95, 0.5); }
    }
    // carved panels between second and third storey, sills, mullions
    for (let i = 0; i < n; i++) {
      const a = at(i) + 0.82, b = at(i + 1) - 0.82; k.grime = 0.8; k.box(T, a - 0.04, b + 0.04, 0.12, 0.42, 0, 0.17, ['back'], 0.95, 0.4);
      if (lod < 2) { for (const [p, q] of [[a, a + 0.72], [a + 0.98, b - 0.98], [b - 0.72, b]]) { k.box(T, p + 0.04, q - 0.04, 3.68, 4.68, 0, 0.05, ['back'], 0.9, 0.55); if (lod === 0) { const c = (p + q) / 2, r = Math.min(0.3, (q - p) / 2 - 0.12); k.box(T, c - r, c + r, 4.18 - r, 4.18 + r, 0.05, 0.1, ['back'], 1, 0.5); } } for (const s of [a + 0.85, b - 0.85]) k.box(T, s - 0.1, s + 0.1, 0.42, 7.6, 0, 0.1, ['back', 'bottom'], 0.95, 0.8); }
    }
    // the fourth storey: a course on small brackets, paired colonnettes, a deep band of beasts on top
    k.grime = 0.85; k.box(T, -0.2 * A, L + 0.2 * B, 8.2, 8.5, 0, 0.44, ['back'], 0.95, 0.35); k.box(T, -0.12 * A, L + 0.12 * B, 8.5, 8.95, 0, 0.14, ['back', 'bottom'], 0.95, 0.9); k.box(T, -0.16 * A, L + 0.16 * B, 8.95, 9.12, 0, 0.26, ['back'], 1, 0.4);
    if (lod < 2) for (let i = 0; i <= 2 * n; i++) { const c = at(0) + (i * w) / 2, d = w / 4 - WIN / 2; for (const s of [c - d - 0.02, c + d + 0.02]) { if (s < 0.2 || s > L - 0.2) continue; k.box(T, s - 0.15, s + 0.15, 9.12, 11.2, 0, 0.13, ['back', 'top', 'bottom'], 0.95, 0.75); k.box(T, s - 0.2, s + 0.2, 11.2, 11.6, 0, 0.22, ['back'], 0.95, 0.5); } }
    k.box(T, -0.12 * A, L + 0.12 * B, 11.65, 11.8, 0, 0.16, ['back'], 0.95, 0.4); k.grime = 0.62; k.wall(T, 0, L, 11.8, 12.1, 0.03); k.box(T, -0.3 * A, L + 0.3 * B, 12.1, BASE, 0, 0.32, ['back'], 0.95, 0.4);
    if (lod < 2) for (let i = 0, m = Math.round(L / (lod ? 1.2 : 0.62)), v = L / m; i < m; i++) k.box(T, i * v + v * 0.14, (i + 1) * v - v * 0.14, 12.2, BASE - 0.12, 0.32, 0.38, ['back'], 1, 0.55);
  }
  k.resetState();
}
/** the arcade of brick corbels under the top storeys: small round arches on hanging brackets, standing half a metre out */
function arcade(k: Kit, faces: FaceSpec[], oy: number, lod: 0 | 1 | 2, t: FacadeTools) {
  const P = 0.62; for (const f of faces) {
    const { fr, L } = t.frameFor(f.a, f.b, oy); k.f = fr; k.resetState(); const n = Math.max(3, Math.round(L / 1.5)), w = L / n, r = w / 2 - 0.2, y1 = CORBEL, x0 = f.hipA ? -P : 0, x1 = f.hipB ? L + P : L;
    k.grime = 0.2; k.wall('brick', 0, L, -0.02, y1, 0.004); k.grime = 0.88;
    if (lod === 2) { for (let i = 0; i <= n; i++) k.wall('brick', Math.max(x0, i * w - 0.2), Math.min(x1, i * w + 0.2), 0, y1, P); k.box('brick', x0, x1, y1 - 0.45, y1, 0, P, ['back'], 0.9, 0.3); continue; }
    t.wallWithHoles(k, 'brick', x0, x1, 0, y1, Array.from({ length: n }, (_, i) => ({ s0: i * w + 0.2, s1: (i + 1) * w - 0.2, y0: 0, y1: y1 - 0.28 - r, arch: true })), P);
    for (const [s, x] of [[0, -1], [L, 1]] as const) { if (x < 0 ? f.hipA : f.hipB) continue; // (round the corner the other street's arcade closes it)
      const q: V3[] = [[s, 0, 0], [s, 0, P], [s, y1, P], [s, y1, 0]]; k.poly('brick', x < 0 ? q : [...q].reverse(), [x, 0, 0], 0.75); }
    k.poly('brick', [[x0, y1, P], [x1, y1, P], [x1, y1, 0], [x0, y1, 0]], [0, 1, 0], 0.8);
    for (let i = 0; i < n; i++) { const a = i * w + 0.2, b = (i + 1) * w - 0.2, h = y1 - 0.28 - r; k.grime = 0.5; k.poly('brick', [[a, 0, P], [a, 0, 0], [a, h, 0], [a, h, P]], [1, 0, 0]); k.poly('brick', [[b, 0, 0], [b, 0, P], [b, h, P], [b, h, 0]], [-1, 0, 0]); }
    for (let i = 0; i <= n; i++) { const a = Math.max(x0, i * w - 0.2), b = Math.min(x1, i * w + 0.2); k.box('brick', a, b, -0.45, 0, 0, P * 0.72, ['back', 'top'], 0.85, 0.4); k.box('brick', a, b, -0.85, -0.45, 0, P * 0.38, ['back', 'top'], 0.8, 0.35); k.grime = 0.35; k.poly('brick', [[a, 0, 0], [b, 0, 0], [b, 0, P], [a, 0, P]], [0, -1, 0]); }
  }
  k.resetState();
}

const wall = (faces: FaceSpec[], h: number, d: number): BuildingSpec['proxy'] => (k, oy, t) => { for (const f of faces) { const { fr, L } = t.frameFor(f.a, f.b, oy); k.f = fr; k.wall('shadow', 0, L, 0, h, d); } };
/** 463's two top storeys step back by a window each at the far ends of both fronts (photograph of 1926), as far as the penthouse behind them: how deep, m, on the avenue and on W 35th */
const NOTCH = { ave: 3.95, side: 3.1 };
/** the setback kit's roof over the street walls, without the corners where the steps are; its blind wall on the north ends at the penthouse */
export function notched(d: SetbackData): SetbackData {
  if (d.id !== 2017) return d;
  return { ...d, roofs: [[69, -586.95, -1032.05, -586.95, -1026.4, -590.88, -1026.4, -590.68, -1001.94, -536.2, -1002.2, -536.2, -1005.35, -530.33, -1005.35, -530.49, -1026.1, -539.38, -1026.06, -539.43, -1032.3], ...d.roofs.slice(1)],
    walls: d.walls.flatMap((w): SetbackData['walls'] => (w[4] === 65 ? [[w[0], w[1], -586.95, -1032.05, w[4], w[5], w[6]]] : w[4] === 3.8 ? [[w[0], w[1], w[2], w[3], 3.8, 62.5, 2], [-530.32, -1005.35, w[2], w[3], 62.5, w[5], 2]] : [w])) };
}
/** terraces, the ends of the walls beside them and the penthouse's wall behind, over the arcade; y from the arcade's top, the two storeys `h1` and `h2` high */
function steps(k: Kit, faces: FaceSpec[], bw: number[], oy: number, h1: number, h2: number, t: FacadeTools) {
  faces.forEach((f, i) => {
    const { fr, L } = t.frameFor(f.a, f.b, oy), ave = !!f.hipB, D = ave ? NOTCH.ave : NOTCH.side, at = (s: number) => (ave ? s : L - s), w = bw[i]; k.f = fr; k.resetState();
    const flat = (p: number, q: number, y: number) => { const a = Math.min(at(p), at(q)), b = Math.max(at(p), at(q)); k.grime = 0.8; k.poly('roof', [[a, y, 0], [b, y, 0], [b, y, -D], [a, y, -D]], [0, 1, 0]); k.box('brick', a, b, y - 0.05, y + 0.5, -0.3, 0, ['bottom'], 0.9, 0.7); };
    const end = (s: number, y0: number, y1: number) => { const x = at(s), P: V3[] = [[x, y0, 0], [x, y0, -D], [x, y1, -D], [x, y1, 0]]; k.grime = 0.8; k.poly('brick', ave ? P.reverse() : P, [ave ? -1 : 1, 0, 0]); };
    const back = (p: number, q: number, y0: number, y1: number) => { k.grime = 0.7; k.wall('brick', Math.min(at(p), at(q)), Math.max(at(p), at(q)), y0, y1, -D); };
    flat(0, w, 0); flat(w, 2 * w, h1); end(w, 0, h1); end(2 * w, h1, h1 + h2); back(0, w, 0, h1 + h2); back(w, 2 * w, h1, h1 + h2);
  });
  k.resetState();
}
/** before the building is split by street: 469 whole (three sashes a bay flat in plum brick, a plain pale base, the top two storeys over a stone course, a copper cornice),
 *  463's shops one to each bay of its base */
export function prepare811(id: number, parts: BuildingSpec[]): void {
  const p = parts.find((q) => q.floors[0]?.kind === 'shop' && q.faces.length); if (!p) return;
  if (id === 2017) { p.faces = p.faces.map((f) => ({ ...f, shopBay: 5.7 })); p.floors[0] = { ...p.floors[0], mat: 'brick' }; return; }
  if (id !== 276) return; const n = p.floors.length; p.piers = undefined; p.tint = { ...p.tint, terracotta: p.tint?.limestone_smooth };
  p.floors = p.floors.map((f, i): FloorSpec => (i === 0 ? f : { kind: 'triple', h: f.h, mat: i < 3 ? T : 'brick', trim: T, surround: false, w: i < 3 ? 1.35 : 1.12, sill: 0.8, head: f.h - (i < 3 ? 0.5 : 0.95), courseAbove: i === 2 || i === n - 3 ? 0.4 : undefined }));
  p.crown = 'bracket'; p.cornice = { h: p.cornice.h, proj: 1.05 };
}
/** 463's street walls, side by side after the split: everything over the shops; the parts to add, each with the part it stands with */
export function rebuild463(parts: BuildingSpec[]): [string, BuildingSpec][] {
  return parts.filter((q) => q.floors[0]?.kind === 'shop' && q.faces.length && q.floors.length > 5).flatMap((p) => storeys463(p).map((q): [string, BuildingSpec] => [p.id, q]));
}
function storeys463(p: BuildingSpec): BuildingSpec[] {
  const faces = p.faces.map((f) => { const ave = Math.abs(f.a[0] - f.b[0]) < 1; return { ...f, hipA: !ave, hipB: ave }; }), seat = p.seat ?? faces.flatMap((f) => [f.a, f.b]), total = p.roofH, tint = { ...p.tint, limestone_smooth: TERRA, terracotta: TERRA };
  const plain = { ...p, tint, seat, piers: undefined, cut: undefined, blades: [] as number[], lots: [] }, flat = faces.map((f) => ({ kind: f.kind, a: f.a, b: f.b, hipA: f.hipA, hipB: f.hipB, bay: 2.95, margin: 0.95 }));
  const none = { floors: [{ kind: 'single' as const, h: 0.1 }], cornice: { h: 0, proj: 0 }, reveal: 0, faces: flat }, one: FloorSpec = { kind: 'single', h: STO, mat: 'brick', trim: T, surround: false, w: WIN, sill: 0.85, head: STO - 0.65 };
  const y1 = SHOP + BASE, y2 = y1 + SHAFT, y3 = y2 + CORBEL, up = total - y3, up1 = up / 2 - 0.65, up2 = up - up1 - 1.6, late = (n: number) => Array.from({ length: n }, (_, i) => (noise(i, 811, n) < 0.3 ? 0.85 : 0.13));
  // the top storeys end one and two windows before the far end of each front
  const bw = faces.map((f) => { const L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]) - 1.9; return L / Math.round(L / 2.95); }), shorter = (m: number) => flat.map((f, i) => { const L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]), u = [(f.b[0] - f.a[0]) / L, (f.b[1] - f.a[1]) / L], d = m * bw[i]; return f.hipB ? { ...f, a: [f.a[0] + u[0] * d, f.a[1] + u[1] * d] as [number, number] } : { ...f, b: [f.b[0] - u[0] * d, f.b[1] - u[1] * d] as [number, number] }; });
  Object.assign(p, { tint, seat, piers: undefined, roofH: SHOP, cornice: { h: 0, proj: 0 }, floors: [{ ...p.floors[0], h: SHOP, mat: 'brick', trim: T, courseAbove: 0.3 }], faces: faces.map((f) => ({ ...f, bay: 5.7, margin: 0.95 })), lit: undefined });
  return [
    { ...plain, ...none, id: `${p.id}_base`, lift: SHOP, roofH: BASE, lit: undefined, build: (k, oy, lod, t) => arsenalBase(k, faces, oy, lod, t), proxy: wall(faces, BASE, 0) },
    { ...plain, id: `${p.id}_shaft`, lift: y1, faces: flat, floors: Array.from({ length: 11 }, () => ({ ...one })), lit: late(11), cornice: { h: 0, proj: 0 }, roofH: SHAFT, reveal: 0.22 },
    { ...plain, ...none, id: `${p.id}_corbel`, lift: y2, roofH: CORBEL, lit: undefined, build: (k, oy, lod, t) => arcade(k, faces, oy, lod, t), proxy: wall(faces, CORBEL, 0.3) },
    { ...plain, id: `${p.id}_top1`, lift: y3, faces: shorter(1), floors: [{ ...one, h: up1, head: up1 - 0.5 }], lit: [0.13], cornice: { h: 0.7, proj: 0.3, frieze: 'brick', corbel: 'brick', cap: 'brick' }, crown: 'corbel', roofH: up1 + 0.7, reveal: 0.22 },
    { ...plain, id: `${p.id}_top2`, lift: y3 + up1 + 0.7, faces: shorter(2), floors: [{ ...one, h: up2, head: up2 - 0.55 }], lit: [0.85], cornice: { h: 0.9, proj: 0.24, frieze: 'brick', corbel: 'brick', cap: T }, crown: 'corbel', roofH: up2 + 0.9, reveal: 0.22 },
    { ...plain, ...none, id: `${p.id}_steps`, lift: y3, roofH: 1, faces: [], lit: undefined, build: (k, oy, _lod, t) => steps(k, faces, bw, oy, up1 + 0.7, up2 + 0.9, t), proxy: () => { /* behind the front's own shadow */ } },
  ];
}
/** 481, 1906: a stone base, tan brick, the top four storeys in pale terracotta over a course, a deep copper cornice */
export function redraw481(spec: BuildingSpec): void {
  // from the 1926 photograph, bottom to top (record 812): a banded stone base of two levels, a row in banded stone, eight brick rows, a belt, one brick row, a belt, three in pale terracotta, a row of short windows under the cornice
  const top = spec.roofH, SH = 7.6, CR = 1.6, n = 14, h = (top - SH - CR) / (n - 0.3), f0 = spec.floors.find((f) => f.kind === 'shop') ?? spec.floors[0];
  spec.floors = [{ ...f0, h: SH, mat: T, trim: T, courseAbove: 0.3 }, ...Array.from({ length: n }, (_, i): FloorSpec => { const q = i === n - 1 ? h * 0.7 : h; return { kind: 'single', h: q, mat: i === 0 || i > 9 ? T : 'brick_paint', trim: T, surround: false, w: 1.15, sill: i === n - 1 ? 0.55 : 0.75, head: q - 0.55, courseAbove: i === 0 || i === 8 || i === 9 ? 0.4 : undefined }; })];
  spec.tint = { ...spec.tint, brick_paint: [2.65, 1.8, 1.6], limestone_smooth: [0.86, 0.82, 0.74], paint: COPPER }; spec.piers = undefined; spec.lit = undefined; spec.crown = 'bracket'; spec.cornice = { h: CR, proj: 1.25 }; spec.heads = 'lintel';
  spec.faces = spec.faces.map((f) => ({ ...f, bay: 2.35, margin: 0.8, fireEscape: undefined }));
}
