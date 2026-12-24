/**
 * The rest of Herald Square: Krumpette's (Korvettes in life: the 1902 Saks store, refaced in marble strips and glass in 1967), the Hotel McAlpin
 * and the Marbridge building. Source for content: Library of Congress ppmsca 70777 (the square from above, 1949-67), press accounts of the 1967
 * refacing (vertical marble strips, glass between). Names: content/brands.json and landmarks.json.
 */
import type { BuildingSpec, FaceSpec, FacadeTools, FloorSpec } from '../facade';
import { facesFromRing } from '../facade';
import type { Kit, MatKey } from '../kit';
import { letters } from '../props';
import { begin, inset, paint, rnd, showWindows, spread, type Front } from './mercys';

type P2 = [number, number]; type V3 = [number, number, number]; type Lod = 0 | 1 | 2;
const bboxOf = (p: P2[]): BuildingSpec['bbox'] => [Math.min(...p.map((v) => v[0])), Math.max(...p.map((v) => v[0])), Math.min(...p.map((v) => v[1])), Math.max(...p.map((v) => v[1]))];
/** letters set narrower than the face they come from: the frame is squeezed along the wall */
function narrow(k: Kit, mat: MatKey, text: string, s: number, y: number, d: number, h: number, thick: number, lod: Lod, squeeze: number, track = 0.1) {
  const f = k.f; k.f = { ...f, ox: f.ox + f.tx * s, oz: f.oz + f.tz * s, tx: f.tx * squeeze, tz: f.tz * squeeze }; letters(k, mat, text, 0, y, d, h, thick, lod, track); k.f = f;
}

// ---------------------------------------------------------------- Krumpette's
const NAVY: V3 = [0.022, 0.035, 0.11], CREAMY: V3 = [0.66, 0.6, 0.45], VEIN: V3 = [1.08, 1.12, 1.24], SMOKE: V3 = [0.075, 0.07, 0.066];
const KP: P2[] = [[-391.94, -832.09], [-349.58, -832.1], [-346.09, -834.58], [-346.21, -861.96], [-348.17, -872.22], [-354.31, -888.33], [-359.87, -892.57], [-380.21, -892.17]];
const KFRONT: Front = { top: 4.3, band: 4.4, name: null, letter: NAVY, h: 0.5, canopy: "KRUMPETTE'S", store: 'krumpettes' };
const K_TOP = 41.6;
/** grey-white marble slabs, about 42% before the street dirt, on the smooth set (its own brown divided out) */
const WHITE: V3 = [2.2, 2.8, 3.86];
function krumpettes(i: number) {
  return (k: Kit, oy: number, lod: Lod, t: FacadeTools) => {
    const a = KP[i], b = KP[i + 1]; begin(k, lod, t, 4380 + i); const { fr, L: len } = t.frameFor(a, b, oy); k.f = fr;
    const small = len < 5, bays = small ? [] : spread(0.35, len - 0.35, 4.6), M: MatKey = 'limestone_smooth';
    showWindows(fr, len, bays, new Map(i === 2 ? [[3, 'plain' as const]] : i === 4 ? [[1, 'plain' as const]] : i === 6 ? [[2, 'plain' as const]] : []), WHITE, 'sash', KFRONT);
    // the cream sign band that runs round the whole store, its name on the long fronts
    paint(CREAMY, 1); k.box('roofkit', -0.05, len + 0.05, 4.4, 6.7, 0, 0.35, ['back'], 1, 0.8);
    if (len > 9) { paint(NAVY, 1); narrow(k, 'roofkit', "KRUMPETTE'S", len / 2, 5.0, 0.36, 1.35, 0.06, lod ? 2 : 0, 0.55, 0.12); paint(NAVY, 0.9); if (len > 19) for (const q of [0.5 - 8.2 / len, 0.5 + 8.2 / len]) narrow(k, 'roofkit', 'SIX FLOORS OF LESS', len * q, 5.4, 0.36, 0.42, 0.02, 2, 0.6); }
    // the refacing: marble strips the height of the building, smoked glass and dark spandrels set back between them
    const n = Math.max(1, Math.round(len / 3.3)), m = len / n, fw = m * 0.42, floors = 8, h = (K_TOP - 2.6 - 6.7) / floors, D = lod === 2 ? 0 : -0.35;
    for (let q = 0; q < n; q++) {
      const s0 = q * m + fw / 2, s1 = (q + 1) * m - fw / 2;
      if (lod < 2) { paint(SMOKE, 0.7); k.poly('paint', [[s0, 6.7, D], [s0, 6.7, 0], [s1, 6.7, 0], [s1, 6.7, D]], [0, 1, 0]); }
      for (let f = 0; f < floors; f++) {
        const y0 = 6.7 + f * h, g0 = y0 + h * 0.42, w = s1 - s0, panes = lod === 2 ? 1 : 2; paint(SMOKE, 1); k.wall('paint', s0, s1, y0, lod === 2 ? y0 + h : g0, D, [0.75, 0.75, 0.95, 0.95]);
        for (let e = 0; e < panes; e++) { const p0 = s0 + (e * w) / panes, p1 = p0 + w / panes, c = (p0 + p1) / 2; k.rgb = t.glassRGB(rnd() < 0.55, rnd(), (p1 - p0) / 2, rnd() < 0.3 ? 0.9 : 99); k.uvMap = (s, y) => [s - c, y - g0]; k.wall('glass', p0, p1, g0, y0 + h, D + (lod === 2 ? 0.012 : 0)); k.rgb = null; k.uvMap = null; }
      }
      if (lod < 2) { paint(SMOKE, 1); k.box('paint', (s0 + s1) / 2 - 0.05, (s0 + s1) / 2 + 0.05, 6.7, K_TOP - 2.6, D, D + 0.14, ['back', 'top', 'bottom']); paint(SMOKE, 0.5); k.poly('paint', [[s0, K_TOP - 2.6, 0], [s0, K_TOP - 2.6, D], [s1, K_TOP - 2.6, D], [s1, K_TOP - 2.6, 0]], [0, -1, 0]); }
    }
    for (let q = 0; q <= n; q++) { const c = q * m, s0 = Math.max(0, c - fw / 2), s1 = Math.min(len, c + fw / 2), v = 0.9 + rnd() * 0.16; paint([VEIN[0] * v, VEIN[1] * v, VEIN[2] * v], 1); k.box(M, s0, s1, 6.7, K_TOP - 2.6, D, 0.16, ['back', 'top', 'bottom'], 0.95, 0.9);
      if (lod < 2) { k.rgb = [0.35 + rnd() * 0.3, s1 - s0, rnd()]; k.uvMap = (s, y) => [(s - s0) / (s1 - s0), (K_TOP - 2.6 - y) / 12]; k.wall('streak', s0, s1, K_TOP - 14.6, K_TOP - 2.6, 0.166); k.rgb = null; k.uvMap = null; } }
    paint(VEIN, 0.97); k.box(M, 0, len, K_TOP - 2.6, K_TOP, D, 0.22, ['back'], 1, 0.7); k.box(M, -0.05, len + 0.05, K_TOP, K_TOP + 0.35, -0.35, 0.3, ['bottom']);
    if (i === 2 || i === 4) { paint(NAVY, 1); narrow(k, 'globe', "KRUMPETTE'S", len / 2, K_TOP - 2.1, 0.23, 1.6, 0.18, lod, 0.6, 0.12); }
    paint(null, 1);
  };
}

/** shadow stand-ins: the street floor behind its show windows, the sign band as a slab, the shaft behind its glass, the parapet */
function krumpettesShadow(i: number) {
  const low = inset(KP, 1.8), high = inset(KP, 0.5);
  return (k: Kit, oy: number, t: FacadeTools) => {
    const run = (r: P2[], y0: number, y1: number) => { const { fr, L } = t.frameFor(r[i], r[i + 1], oy); k.f = fr; k.wall('shadow', 0, L, y0, y1); };
    run(low, -0.6, 4.5); run(high, 6.6, K_TOP + 0.35);
    const { fr, L } = t.frameFor(KP[i], KP[i + 1], oy); k.f = fr; k.box('shadow', 0, L, 4.4, 6.7, -1.8, 0.35, []); k.box('shadow', 0, L, K_TOP - 0.1, K_TOP + 0.35, -0.5, 0.3, []);
    const door = ({ 2: 3, 4: 1, 6: 2 } as Record<number, number>)[i]; if (door !== undefined) { const [a, b] = spread(0.35, L - 0.35, 4.6)[door], c = (a + b) / 2; k.box('shadow', c - 3.15, c + 3.15, 3.55, 3.95, 0, 3.15, []); }
  };
}

// ---------------------------------------------------------------- Hotel McAlpin
const MC_BASE: P2[] = [[-255.63, -893.1], [-316.52, -893.01], [-315.55, -870.86], [-307.1, -848.66], [-300.9, -832.98], [-255.35, -833.04]];
/** the shaft's outline with its two light courts open to Broadway, reversed so that its walls face out */
const MC_SHAFT: P2[] = ([[-255.11, -889.76], [-255.05, -877.64], [-263.16, -877.56], [-263.01, -861.8], [-254.97, -861.88], [-254.95, -851.8], [-264.85, -852.39], [-264.71, -847.08], [-254.89, -847.14], [-254.83, -832.3], [-300.34, -832.23], [-306.29, -847.66], [-278.06, -847.43], [-278.27, -854.37], [-308.74, -853.98], [-314.9, -869.94], [-278.36, -870.08], [-278.49, -876.37], [-315.91, -876.25], [-315.97, -892.27], [-255.12, -892.42]] as P2[]);
const outward = (r: P2[]): P2[] => { let a = 0; r.forEach((p, i) => { const q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; }); return a > 0 ? [...r].reverse() : r; };
const MC_TINT: BuildingSpec['tint'] = { acunit: [0.42, 0.41, 0.39] /* forty summers of soot */, brick: [0.62, 0.52, 0.52], limestone: [0.84, 0.82, 0.78], limestone_smooth: [0.82, 0.8, 0.76], stone: [0.95, 1.05, 1.2], shopfront: [0.7, 0.6, 0.5] };
const mcDoors: Record<number, { s: number; w: number; kindId?: number }[]> = { 0: [{ s: 4.3, w: 0.95, kindId: 9 }, { s: 12.9, w: 0.95, kindId: 11 }, { s: 27.56, w: 1.6, kindId: 13 }, { s: 41.3, w: 0.95, kindId: 4 }, { s: 45.5, w: 0.95, kindId: 6 }, { s: 54.2, w: 0.95, kindId: 11 }], 1: [{ s: 6.9, w: 0.95, kindId: 11 }, { s: 11.8, w: 0.95, kindId: 1 }], 2: [{ s: 3, w: 0.95, kindId: 11 }, { s: 11, w: 0.95, kindId: 1 }, { s: 20.8, w: 0.95, kindId: 6 }] };
function mcalpinBase(): BuildingSpec {
  const r = MC_BASE, faces: FaceSpec[] = r.slice(0, -1).map((a, i) => ({ a, b: r[i + 1], kind: 'street', bay: 4.6, margin: 0.907, shopBay: 4.2, hipA: true, hipB: true, doors: mcDoors[i] ?? [] }));
  return { id: 'mcalpin_base', name: 'Hotel McAlpin, base', address: '50 West 34th Street', gameId: 5652, bbox: bboxOf(r), collapse: 'faces', seat: MC_BASE,
    floors: [{ kind: 'shop', h: 4.7, mat: 'limestone_smooth', courseAbove: 0.3, trim: 'limestone_smooth' }, { kind: 'arched', h: 5.7, mat: 'limestone', w: 2.4, sill: 0.4, head: 5.0, trim: 'limestone_smooth', courseAbove: 0.3 }, { kind: 'single', h: 3.2, mat: 'limestone', w: 1.4, sill: 0.8, head: 2.65, trim: 'limestone_smooth', courseAbove: 0.35 }],
    cornice: { h: 0.6, proj: 0.45, frieze: 'limestone_smooth', corbel: 'limestone_smooth', cap: 'limestone_smooth' }, roofH: 14.2, roof: outward(MC_BASE), reveal: 0.34, tint: MC_TINT, faces, blades: [2], phase: 2 };
}
function mcalpinShaft(): BuildingSpec {
  const faces = facesFromRing(outward(MC_SHAFT), { minStreet: 2, bay: 4.1, margin: 0.7 }), H = 87 - 14.2 - 1.9, n = 19, h = H / n;
  // the light courts and the back are far-version walls; the street's own fronts are the ones on the outline of the base
  for (const f of faces) { const mx = (f.a[0] + f.b[0]) / 2, mz = (f.a[1] + f.b[1]) / 2, front = mz < -892 || mz > -832.5 || (mx < -302 && Math.abs(f.b[1] - f.a[1]) > 8); if (!front) f.minLod = 2; }
  const floors: FloorSpec[] = Array.from({ length: n }, (_, i) => { const stone = i === 0 || i >= n - 3; return { kind: i >= n - 2 ? 'arched' : 'paired', h, mat: stone ? 'limestone_smooth' : 'brick', trim: 'stone', w: i >= n - 2 ? 1.5 : 0.95, sill: 0.85, head: h - 0.6, surround: !stone, ...(i === 0 || i === n - 4 ? { courseAbove: 0.35, trim: 'limestone_smooth' } : {}) } as FloorSpec; });
  return { id: 'mcalpin_shaft', name: 'Hotel McAlpin, shaft', address: '50 West 34th Street', gameId: 5652, bbox: bboxOf(MC_SHAFT), collapse: 'faces', seat: MC_BASE, lift: 14.2, floors, heads: 'brick',
    cornice: { h: 1.9, proj: 1.2, frieze: 'limestone_smooth', corbel: 'limestone_smooth', cap: 'limestone_smooth' }, roofH: 87 - 14.2, reveal: 0.22, tint: MC_TINT, faces, blades: [] };
}
/** the vertical sign at the Broadway corner and the bronze canopy */
function mcalpinSigns(k: Kit, oy: number, lod: Lod, t: FacadeTools) {
  begin(k, lod, t, 34); const { fr } = t.frameFor(MC_BASE[1], MC_BASE[2], oy), out = 2.7, s = 3.2, y0 = 16.5, y1 = 44; 
  for (const sd of [1, -1]) { // the blade's two sides: a frame turned to run out from the wall
    const o: P2 = [fr.ox + fr.tx * (s + sd * 0.28) + fr.nx * (sd > 0 ? out : 0.5), fr.oz + fr.tz * (s + sd * 0.28) + fr.nz * (sd > 0 ? out : 0.5)];
    k.f = { ox: o[0], oy: fr.oy, oz: o[1], tx: -sd * fr.nx, tz: -sd * fr.nz, nx: sd * fr.tx, nz: sd * fr.tz };
    const w = out - 0.5; paint([0.07, 0.035, 0.03], 1); k.wall('roofkit', 0, w, y0, y1, 0); paint([0.35, 0.3, 0.22], 0.9); for (const [a, b, c, d] of [[0, w, y1 - 0.12, y1], [0, w, y0, y0 + 0.12], [0, 0.12, y0, y1], [w - 0.12, w, y0, y1]]) k.wall('roofkit', a, b, c, d, 0.01);
    paint([0.55, 0.16, 0.06], 1); [...'HOTEL'].forEach((c, i) => letters(k, 'globe', c, w / 2, y1 - 1.5 - i * 1.25, 0.02, 0.85, 0.05, lod ? 2 : 0));
    let y = y1 - 8.6; [...'MCALPIN'].forEach((c, i) => { const h = i === 1 ? 1.25 : 1.9; paint([0.72, 0.2, 0.08], i === 4 ? 0.35 : 1); letters(k, 'globe', c, w / 2, y - h + 1.2, 0.02, h, 0.06, lod ? 2 : 0); y -= h + 0.85; }); // (one letter dim)
  }
  k.f = fr; paint([0.07, 0.035, 0.03], 0.8); k.box('roofkit', s - 0.28, s + 0.28, y0, y1, 0.5, out, ['left', 'right'], 1, 0.7);
  if (lod < 2) { paint(null, 0.8); for (let y = y0 + 1.5; y < y1; y += 5) { k.bar('iron', [s, y, 0], [s, y, 0.5], 0.1); k.bar('iron', [s - 1.4, y + 1.2, 0], [s, y, out * 0.7], 0.035); k.bar('iron', [s + 1.4, y + 1.2, 0], [s, y, out * 0.7], 0.035); } }
  const f2 = t.frameFor(MC_BASE[0], MC_BASE[1], oy); k.f = f2.fr; k.resetState(); paint([0.09, 0.066, 0.04], 1); const c = 27.6; k.box('roofkit', c - 3.6, c + 3.6, 3.75, 4.35, 0, 3.4, ['back'], 1, 0.6); paint([0.42, 0.31, 0.13], 1); letters(k, 'roofkit', 'HOTEL MCALPIN', c, 3.88, 3.405, 0.34, 0.03, lod ? 2 : 0, 0.12); paint(null, 1);
}

// ---------------------------------------------------------------- the Marbridge building
const MB: P2[] = [[-270.4, -983.87], [-294.61, -983.79], [-317.3, -983.72], [-316.94, -925.69], [-314.41, -923.19], [-270.86, -923.33]];
function marbridge(): BuildingSpec {
  const D: Record<number, [number, number][]> = { 0: [[4, 12], [12.1, 17], [23.3, 4]], 1: [[4.2, 5], [8.8, 10]], 2: [[6.9, 2], [18.6, 12], [25.8, 8], [33, 5], [40.1, 12], [47.3, 7], [54.5, 8]], 4: [[7.9, 17], [12.1, 7], [22.93, 13], [34.9, 12]] };
  const U: MatKey = 'limestone_smooth', h = (53.8 - 5.2 - 1.9) / 10, up = (i: number): FloorSpec => ({ kind: 'paired', h, mat: U, trim: U, w: 1.15, sill: 0.8, head: h - 0.75, surround: false, ...(i === 1 || i === 7 ? { courseAbove: 0.45 } : {}) });
  return { id: 'marbridge', name: 'Marbridge building', address: '1328 Broadway', gameId: 457, bbox: bboxOf(MB), collapse: 'faces', floors: [{ kind: 'shop', h: 5.2, mat: 'brick_paint', courseAbove: 0.3, trim: U }, ...Array.from({ length: 10 }, (_, i) => up(i))],
    cornice: { h: 1.9, proj: 1.15, frieze: U, corbel: U, cap: U }, roofH: 53.8, reveal: 0.28, tint: { limestone_smooth: [0.95, 0.94, 0.9], brick_paint: [1.9, 1.6, 1.7], shopfront: [0.8, 0.9, 1.1] }, piers: { fromFloor: 8, toFloor: 10, mat: U, w: 0.7, proj: 0.28 },
    faces: MB.slice(0, -1).map((a, i) => ({ a, b: MB[i + 1], kind: 'street' as const, bay: 3.9, margin: i === 3 ? 0.3 : 0.6, shopBay: i === 4 ? 4.2 : 3.8, hipA: true, hipB: true, doors: (D[i] ?? []).map(([s, kindId]) => ({ s, w: kindId === 13 ? 1.6 : 0.95, kindId })) })),
    lots: [{ a: [-270.87, -923.6], b: [-271.03, -949.11], from: 49.6 }, { a: [-270.18, -949.11], b: [-270.4, -983.87], from: 49.6 }], blades: [5], phase: 1 };
}

const kr = KP.slice(0, -1).map((a, i): BuildingSpec => ({ id: `krumpettes_${i}`, name: "Krumpette's", address: '1311 Broadway', gameId: 4380, bbox: bboxOf([a, KP[i + 1]]), collapse: 'faces', floors: [{ kind: 'single', h: 41 }], cornice: { h: 0, proj: 0 }, roofH: 42, reveal: 0.3, tint: { limestone_smooth: [0.9, 0.92, 0.96] }, seat: KP, ownSigns: true, faces: [{ a, b: KP[i + 1], kind: 'street' }], build: krumpettes(i), proxy: krumpettesShadow(i) }));
const mcSigns: BuildingSpec = { id: 'mcalpin_signs', name: 'Hotel McAlpin, signs', address: '', gameId: 5652, bbox: bboxOf([MC_BASE[1], MC_BASE[2]]), collapse: 'faces', floors: [{ kind: 'single', h: 0.12 }], cornice: { h: 0, proj: 0 }, roofH: 17, reveal: 0, seat: MC_BASE, faces: [], build: mcalpinSigns,
  proxy: (k, oy, t) => { k.f = t.frameFor(MC_BASE[1], MC_BASE[2], oy).fr; k.box('shadow', 2.95, 3.45, 16.55, 43.95, 0.55, 2.65, []); k.f = t.frameFor(MC_BASE[0], MC_BASE[1], oy).fr; k.box('shadow', 24.05, 31.15, 3.8, 4.3, 0, 3.35, []); } };
export const SQUARE: Record<string, BuildingSpec> = Object.fromEntries([...kr, mcalpinBase(), mcalpinShaft(), mcSigns, marbridge()].map((s) => [s.id, s]));
export const SQUARE_GROUPS: Record<string, string[]> = { krumpettes_s: ['krumpettes_0', 'krumpettes_1'], krumpettes_e: ['krumpettes_2', 'krumpettes_3'], krumpettes_n: ['krumpettes_4', 'krumpettes_5', 'krumpettes_6'], mcalpin: ['mcalpin_base', 'mcalpin_signs'], mcalpin_shaft: ['mcalpin_shaft'], marbridge: ['marbridge'] };
