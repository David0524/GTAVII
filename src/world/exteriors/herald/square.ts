/**
 * The rest of Herald Square: Krumpette's (Korvettes in life: the 1902 Saks store, refaced in marble strips and glass in 1967), the Hotel McAlpin
 * and the Marbridge building. Source for content: Library of Congress ppmsca 70777 (the square from above, 1949-67), press accounts of the 1967
 * refacing (vertical marble strips, glass between). Names: content/brands.json and landmarks.json.
 */
import type { BuildingSpec, FaceSpec, FacadeTools, FloorSpec } from '../facade';
import { facesFromRing } from '../facade';
import type { Kit, MatKey } from '../kit';
import { letters } from '../props';
import { archRing, band, begin, inset, paint, rnd, showWindows, spread, storey, type Front, type Group } from './mercys';
import { earclip } from '../mass';
import { farFlat } from './farFlat';
import { canopyDress, hotelEntrance } from './lobby';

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
const MC_TINT: BuildingSpec['tint'] = { acunit: [0.42, 0.41, 0.39] /* forty summers of soot */, brick: [0.93, 0.98, 0.84] /* orange brick, forty summers of soot: about 14% */, terracotta_buff: [0.74, 0.76, 0.84], limestone: [1.06, 1.03, 0.96], limestone_smooth: [1.04, 1.01, 0.94], stone: [0.95, 1.05, 1.2], shopfront: [0.7, 0.6, 0.5] };
const mcDoors: Record<number, { s: number; w: number; kindId?: number }[]> = { 0: [{ s: 4.3, w: 0.95, kindId: 9 }, { s: 12.9, w: 0.95, kindId: 11 }, { s: 27.56, w: 1.6, kindId: 6 } /* the story's lunch counter (interiors' room, s 23.6 to 31.6) */, { s: 41.3, w: 0.95, kindId: 4 }, { s: 45.5, w: 0.95, kindId: 6 }, { s: 54.2, w: 0.95, kindId: 11 }], 1: [{ s: 6.9, w: 0.95, kindId: 11 }, { s: 11.8, w: 0.95, kindId: 1 }], 2: [{ s: 3, w: 0.95, kindId: 11 }, { s: 11, w: 0.95, kindId: 1 }, { s: 20.8, w: 0.95, kindId: 6 }] };
/** the shop storey's bays on W 34th St. (4.22 m); two of them are the hotel's own entrance (lobby.ts), clear of the lunch counter's room beside it */
const SHOP_W = (60.89 - 1.814) / 14, ENT0 = 0.907 + 3 * SHOP_W + 0.28, ENT1 = 0.907 + 5 * SHOP_W - 0.28, ENTC = (ENT0 + ENT1) / 2;
const mcCorn = { h: 0.3, proj: 0.16, frieze: 'limestone_smooth', corbel: 'limestone_smooth', cap: 'limestone_smooth' } as BuildingSpec['cornice'];
function mcalpinBase(): BuildingSpec {
  const r = MC_BASE, face = (i: number): FaceSpec => ({ a: r[i], b: r[i + 1], kind: 'street', shopBay: 4.2, margin: 0.907, hipA: true, hipB: true, doors: mcDoors[i] ?? [] });
  const L = Math.hypot(r[1][0] - r[0][0], r[1][1] - r[0][1]), at = (s: number): P2 => [r[0][0] + ((r[1][0] - r[0][0]) * s) / L, r[0][1] + ((r[1][1] - r[0][1]) * s) / L], D = mcDoors[0];
  const east: FaceSpec = { ...face(0), b: at(ENT0), hipB: false, shopEdges: [0, 1, 2, 3].map((i) => 0.907 + i * SHOP_W), doors: D.filter((d) => d.s < ENT0) };
  const west: FaceSpec = { ...face(0), a: at(ENT1), hipA: false, shopEdges: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => 0.28 + i * SHOP_W), doors: D.filter((d) => d.s > ENT1).map((d) => ({ ...d, s: d.s - ENT1 })) };
  return { id: 'mcalpin_base', name: 'Hotel McAlpin, shops', address: '50 West 34th Street', gameId: 5652, bbox: bboxOf(r), collapse: 'faces', seat: MC_BASE, floors: [{ kind: 'shop', h: 4.7, mat: 'limestone_smooth', trim: 'limestone_smooth' }], cornice: mcCorn, roofH: 5, reveal: 0.34, tint: MC_TINT, faces: [east, face(1), face(2), face(3), face(4), west], blades: [2], phase: 2 };
}
function mcalpinMid(): BuildingSpec {
  const r = MC_BASE, faces: FaceSpec[] = r.slice(0, -1).map((a, i) => ({ a, b: r[i + 1], kind: 'street', bay: 4.6, margin: 0.907, hipA: true, hipB: true }));
  return { id: 'mcalpin_mid', name: 'Hotel McAlpin, base', address: '50 West 34th Street', gameId: 5652, bbox: bboxOf(r), collapse: 'faces', seat: MC_BASE, lift: 4.7,
    floors: [{ kind: 'arched', h: 5.7, mat: 'limestone', w: 2.4, sill: 0.4, head: 5.0, trim: 'limestone_smooth', courseAbove: 0.3 }, { kind: 'single', h: 3.2, mat: 'limestone', w: 1.4, sill: 0.8, head: 2.65, trim: 'limestone_smooth', courseAbove: 0.35 }],
    cornice: { h: 0.6, proj: 0.45, frieze: 'limestone_smooth', corbel: 'limestone_smooth', cap: 'limestone_smooth' }, roofH: 9.5, roof: outward(MC_BASE), reveal: 0.34, tint: MC_TINT, faces, blades: [], lit: [0.6, 0.35] };
}
/** the far version's own colors: the mean reflectance of the tinted sets */
const FAR_STONE: V3 = [0.4, 0.37, 0.31], FAR_BRICK: V3 = [0.2, 0.1, 0.055];
const H_SHAFT = 87 - 14.2, FL = 3.6, Y_BRICK = FL, Y_CROWN = FL * 16, Y_ARCH = Y_CROWN + 0.9, Y_CORNICE = 69.9;
const TERRA: MatKey = 'terracotta_buff';
/** the glass shader draws a room from its seed: hotel rooms take the seeds with cream side drapes or nets and, when lit, a bulb of some strength
 *  (nodes.ts: ck, fab, kind, bright), the windows of the 1949 photograph */
const HOTEL_SEEDS = (() => { const fr = (v: number) => v - Math.floor(v), dark: number[] = [], lit: number[] = [];
  for (let i = 1; i < 2000; i++) { const s = i / 2000, ck = fr(s * 7.3) * 0.75 + 0.25, fab = fr(s * 13.7), kind = fr(s * 37.13), drapes = ck > 0.47 && ck < 0.63 && fab > 0.62 && fab < 0.83, net = ck > 0.8 && ck < 0.88;
    if (!drapes && !net) continue; dark.push(s); if ((kind < 0.6 || (kind > 0.9 && i % 5 === 0)) && fr(s * 91.7) > 0.68) lit.push(s); } return { dark, lit }; })();
const hotelSeed = (on: boolean) => { const p = on ? HOTEL_SEEDS.lit : HOTEL_SEEDS.dark; return p[Math.floor(rnd() * p.length)]; };
/** window groups of one wall: single and paired sashes by turns, a single at each corner (Library of Congress ppmsca 70777) */
const mcBays = (len: number) => { let n = Math.max(1, Math.round((len - 1.4) / 4.1)); if (n > 2 && n % 2 === 0) n -= 1; const m = len > 12 ? 0.9 : 0.4, w = (len - 2 * m) / n; return Array.from({ length: n }, (_, i) => ({ c: m + (i + 0.5) * w, n: n > 1 && i % 2 ? 2 : 1, w })); };
const mcFaces = (): FaceSpec[] => facesFromRing(outward(MC_SHAFT), { minStreet: 2, bay: 4.1, margin: 0.7 });
const mcFront = (f: FaceSpec) => { const mx = (f.a[0] + f.b[0]) / 2, mz = (f.a[1] + f.b[1]) / 2; return mz < -892 || mz > -832.5 || (mx < -302 && Math.abs(f.b[1] - f.a[1]) > 8); };
/** the shaft: one storey of smooth stone, fifteen of orange brick with thin sills and a raised brick frame round every opening, then the
 *  terracotta crown, its arches three storeys tall and half a metre deep */
function mcalpinShaftBuild(k: Kit, oy: number, lod: Lod, t: FacadeTools, part?: string) {
  mcFaces().forEach((f, i) => {
    const front = mcFront(f), l: Lod = part === 'distant' || !front ? 2 : lod; begin(k, l, t, 5652 + i * 13); const { fr, L: len } = t.frameFor(f.a, f.b, oy); k.f = fr; if (len < 0.05) return;
    const bays = mcBays(len);
    if (part === 'distant') { // the drawn-window material past 260 m: stone, brick, crown
      const nb = bays.length, run = (y0: number, y1: number, n: number, c: V3) => { k.col = c; k.grime = 1; k.uvMap = (s, y) => [64 * (i + 1) + (s / len) * nb, 400 + ((y - y0) / (y1 - y0)) * n]; k.wall('farwall', 0, len, y0, y1); k.uvMap = null; };
      run(-0.3, Y_BRICK, 1, FAR_STONE); run(Y_BRICK, Y_CROWN, 15, FAR_BRICK); run(Y_CROWN, Y_CORNICE, 3, FAR_STONE); k.uvMap = () => [0, -5]; k.col = FAR_STONE; k.box('farwall', 0, len, Y_CORNICE, H_SHAFT, 0, front ? 1.1 : 0.2, ['back'], 1, 0.5); k.uvMap = null; k.col = null; return;
    }
    const soot = (s0: number, s1: number, y: number, h: number, e: number) => { k.rgb = [e, s1 - s0, rnd()]; k.uvMap = (s, v) => [(s - s0) / (s1 - s0), (y - v) / h]; k.wall('streak', s0, s1, y - h, y, 0.026); k.rgb = null; k.uvMap = null; };
    const hole = (y0: number, y1: number, w: number) => bays.map((b): Group => ({ c: b.c, w: b.n > 1 ? w * 2 + 0.2 : w, n: b.n, y0, y1 }));
    const sills = (gs: Group[], m: MatKey, high: boolean) => { if (l < 2) for (const g of gs) { k.grime = 0.95; k.box(m, g.c - g.w / 2 - 0.1, g.c + g.w / 2 + 0.1, g.y0 - 0.14, g.y0, 0, 0.1, high ? ['back', 'top', 'left', 'right'] : ['back'], 0.95, 0.5); } };
    // the attic of the stone base
    paint(null, 0.95); let gs = hole(0.85, FL - 0.65, 1.1); storey('limestone_smooth', len, -0.3, FL, gs, 0.24, { lit: 0.4, blinds: 0.4, seed: hotelSeed }); sills(gs, 'limestone_smooth', false);
    if (front) { paint(null, 1); k.box('limestone_smooth', -0.12, len + 0.12, FL - 0.35, FL, 0, 0.2, ['back'], 1, 0.4); }
    for (let q = 0; q < 15; q++) {
      const y0 = Y_BRICK + q * FL, high = 14.2 + y0 > 25; k.resetState(); gs = hole(y0 + 0.85, y0 + 2.9, 1.08); paint(null, 0.95); storey('brick', len, y0, y0 + FL, gs, 0.2, { lit: 0.62, blinds: 0.42, seed: hotelSeed, mull: 'brick' }); sills(gs, 'stone', high); if (l < 2 && front) for (const g of gs) if (rnd() < (high ? 0.4 : 0.7)) soot(g.c - g.w / 2 - 0.12, g.c + g.w / 2 + 0.12, g.y0 - 0.14, 0.5 + rnd() * 1.1, 0.35 + rnd() * 0.5);
      if (l === 2) continue;
      for (const g of gs) {
        const a = g.c - g.w / 2 - 0.38, b = g.c + g.w / 2 + 0.38, c = g.y0 - 0.3, d = g.y1 + 0.32;
        if (l === 0 || 14.2 + y0 < 40) { // the raised brick frame: a light course that throws a thin line of shade
          paint([1.16, 1.14, 1.12], 0.95); k.wall('brick', a, b, d - 0.12, d, 0.022); k.wall('brick', a, a + 0.12, c, d - 0.12, 0.022); k.wall('brick', b - 0.12, b, c, d - 0.12, 0.022); paint(null, 0.5); k.wall('brick', a, b, d - 0.17, d - 0.12, 0.01);
        }
        const r = rnd(); if (r < 0.07) { const u = 0.3 + rnd() * 0.5; paint([1.1 + rnd() * 0.12, 1.12, 1.14], 0.95); k.wall('brick', a - u, b + u * 0.7, d, d + 0.45 + rnd() * 0.25, 0.008); } // repointed over a head
        if (rnd() < 0.09 && 14.2 + y0 < 55) { const s = g.c + (g.n > 1 ? (rnd() < 0.5 ? -1 : 1) * (g.w + 0.2) / 4 : 0); paint(null, 0.8); k.box('acunit', s - 0.33, s + 0.33, g.y0 + 0.03, g.y0 + 0.45, -0.16, 0.3, ['back', 'top'], 0.9, 0.6); k.grime = 0.35; k.wall('acunit', s - 0.28, s + 0.28, g.y0 + 0.08, g.y0 + 0.4, 0.302); }
      }
    }
    // the crown
    k.resetState(); paint(null, 0.95); const pitch = bays[0].w, aw = Math.min(3.1, pitch * 0.68), D = l === 2 ? -0.015 : 0.55, ya0 = Y_ARCH + 0.5, ya1 = Y_CORNICE - 0.75, r = aw / 2, ys = ya1 - r;
    k.wall(TERRA, 0, len, Y_CROWN, Y_ARCH); t.wallWithHoles(k, TERRA, 0, len, Y_ARCH, Y_CORNICE, l === 2 ? [] : bays.map((b) => ({ s0: b.c - r, s1: b.c + r, y0: ya0, y1: ys, arch: true })), 0);
    if (front) { paint(null, 1); k.box(TERRA, -0.2, len + 0.2, Y_CROWN, Y_CROWN + 0.55, 0, 0.32, ['back'], 1, 0.4); if (l < 2) k.box(TERRA, -0.1, len + 0.1, Y_ARCH + 0.1, Y_ARCH + 0.4, 0, 0.16, ['back'], 1, 0.5); }
    if (l < 2 && front) for (const b of bays) if (rnd() < 0.8) soot(Math.max(0, b.c - pitch / 2), Math.min(len, b.c + pitch / 2), Y_CROWN, 1.2 + rnd() * 2.4, 0.45 + rnd() * 0.45);
    for (const b of bays) {
      const s0 = b.c - r, s1 = b.c + r, N = 10, arc: V3[] = [], rear: V3[] = [], base: V3[] = [];
      for (let q = 0; q <= N; q++) { const a = Math.PI * (1 - q / N), x = b.c + r * Math.cos(a), y = ys + r * Math.sin(a); arc.push([x, y, 0]); rear.push([x, y, -D + 0.005]); base.push([x, ys, -D + 0.005]); }
      if (l < 2) { paint(null, 0.95);
        k.poly(TERRA, [[s0, ya0, 0], [s0, ya0, -D], [s0, ys, -D], [s0, ys, 0]], [1, 0, 0], [0.8, 0.4, 0.4, 0.8]); k.poly(TERRA, [[s1, ya0, -D], [s1, ya0, 0], [s1, ys, 0], [s1, ys, -D]], [-1, 0, 0], [0.4, 0.8, 0.8, 0.4]);
        k.poly(TERRA, [[s0, ya0, -D], [s0, ya0, 0], [s1, ya0, 0], [s1, ya0, -D]], [0, 1, 0], 0.8); k.grime = 0.5; k.strip(TERRA, arc, rear, true); }
      // three storeys of windows behind the arch, molded spandrels between them, a pier up the middle
      const st = (ys + r * 0.15 - ya0) / 3; let on = false;
      for (let q = 0; q < 3; q++) { const y0 = ya0 + q * st + (q ? 0.94 : -0.01), y1 = ya0 + (q + 1) * st - (q === 2 ? r * 0.15 - 0.01 : -0.01);
        for (const e of [0, 1]) { const p0 = s0 + e * r, p1 = p0 + r, c = (p0 + p1) / 2; on = rnd() < 0.6; k.rgb = t.glassRGB(on, hotelSeed(on), r / 2, rnd() < 0.4 ? (y1 - y0) * (0.4 + rnd() * 0.5) : 99, y1 - y0); k.uvMap = (s, y) => [s - c, y - y0]; k.wall('glass', p0 - 0.01, p1 + 0.01, y0, y1, -D + 0.005); k.rgb = null; k.uvMap = null; }
        if (q) { paint(null, 0.8); if (l === 2) k.wall(TERRA, s0, s1, y0 - 0.95, y0, 0.012); else { k.box(TERRA, s0, s1, y0 - 0.95, y0, -D, -D + 0.16, ['back', 'left', 'right'], 0.9, 0.45); paint(null, 0.55); for (const e of [0, 1]) k.wall(TERRA, s0 + e * r + 0.28, s0 + (e + 1) * r - 0.28, y0 - 0.75, y0 - 0.22, -D + 0.166); } } }
      k.rgb = t.glassRGB(on, hotelSeed(on), r, 99, r); k.uvMap = (s, y) => [s - b.c, y - ys]; k.strip('glass', base, l === 2 ? arc.map(([x, y]): V3 => [x, y, 0.02]) : rear); k.rgb = null; k.uvMap = null;
      paint(null, 0.85); if (l < 2) k.box(TERRA, b.c - 0.14, b.c + 0.14, ya0, ya1 + 0.04, -D, -D + 0.24, ['back', 'top', 'bottom']);
      if (l < 2 && front) { paint(null, 1); archRing({ c: b.c, w: aw, n: 1, y0: ya0, y1: ya1, arch: true }, TERRA, 0.34, 0.09); }
    }
    if (l < 2) for (let q = 0; q <= bays.length; q++) { const s = q === 0 ? 0.42 : q === bays.length ? len - 0.42 : bays[q].c - pitch / 2, w = Math.min(0.42, (pitch - aw) / 2 - 0.36); if (w < 0.1) continue; paint(null, 1); k.box(TERRA, s - w, s + w, Y_ARCH + 0.4, ys - 0.1, 0, 0.13, ['back', 'bottom', 'top']); k.box(TERRA, s - w - 0.07, s + w + 0.07, ys - 0.1, ys + 0.3, 0, 0.22, ['back'], 1, 0.5); }
    paint(null, 1); if (front) band(TERRA, len, Y_CORNICE, H_SHAFT, 1.5, { dent: 0.62, a: 0.9, b: 0.9 }); else k.wall(TERRA, 0, len, Y_CORNICE, H_SHAFT);
    paint(null, 1);
  });
  if (part === 'distant') farFlat(k, outward(MC_SHAFT), oy + H_SHAFT);
}
/** the cascades' stand-in: walls 0.6 m behind the glass line of the crown, the cornice as a slab */
const mcalpinShaftShadow: BuildingSpec['proxy'] = (k, oy, t) => { for (const f of mcFaces()) { const { fr, L } = t.frameFor(f.a, f.b, oy); k.f = fr; k.wall('shadow', 0, L, -0.5, H_SHAFT - 0.4, -0.62); if (mcFront(f)) k.box('shadow', 0, L, H_SHAFT - 1.1, H_SHAFT, -0.7, 1.45, ['back']); } };
function mcalpinShaft(): BuildingSpec {
  return { id: 'mcalpin_shaft', name: 'Hotel McAlpin, shaft', address: '50 West 34th Street', gameId: 5652, bbox: bboxOf(MC_SHAFT), collapse: 'faces', seat: MC_BASE, lift: 14.2, floors: [{ kind: 'single', h: H_SHAFT }],
    cornice: { h: 0, proj: 0 }, roofH: H_SHAFT, reveal: 0.22, tint: MC_TINT, faces: mcFaces(), blades: [], ownFar: true, build: mcalpinShaftBuild, proxy: mcalpinShaftShadow };
}
/** what stands on the roof behind the main cornice, from the game's own survey outlines: the top three storeys set back 2.5 m on the same E plan (with
 *  them the hotel has its 25), a lower block on the south wing, three elevator and tank houses. Brick, single windows, a terracotta coping */
const MC_ROOF: { id: number; h: number; from: number; ring: P2[] }[] = [
  { id: 5657, h: 99.2, from: 86.6, ring: [[-277.8, -845.9], [-278, -856.7], [-306.2, -856.7], [-310.5, -867.7], [-278.1, -867.5], [-278.2, -877.7], [-314.2, -877.4], [-314.3, -889.8], [-263.9, -889.8], [-263.8, -880.1], [-270.3, -880.1], [-270.4, -867.3], [-270.4, -861.8], [-270.4, -847], [-270.4, -846]] },
  { id: 5661, h: 92.0, from: 86.6, ring: [[-270.2, -833.5], [-299.1, -833.5], [-303.7, -845.7], [-277.8, -845.9], [-270.4, -846]] },
  { id: 5658, h: 105.0, from: 86.6, ring: [[-263, -861.8], [-270.4, -861.8], [-270.4, -867.3], [-263.1, -867.4]] },
  { id: 5659, h: 105.0, from: 86.6, ring: [[-255, -860.2], [-255, -851.8], [-261.8, -851.7], [-261.9, -852.4], [-262.1, -858.9], [-259.4, -859], [-259.4, -861.8], [-255, -861.9]] },
  { id: 5660, h: 105.0, from: 86.6, ring: [[-254.8, -833.6], [-270.2, -833.5], [-270.4, -846], [-270.4, -847], [-264.7, -847.1], [-254.9, -847.1]] },
];
function mcalpinRoof(o: (typeof MC_ROOF)[number]): BuildingSpec {
  const ring = outward(o.ring), H = o.h - o.from, house = o.h > 100, faces = facesFromRing(ring, { minStreet: 1.2, bay: 4.1, margin: 0.7 });
  const build: BuildingSpec['build'] = (k, oy, lod, t, part) => {
    for (const [i, f] of faces.entries()) {
      begin(k, lod ? 2 : 0, t, o.id + i * 7); const { fr, L: len } = t.frameFor(f.a, f.b, oy); k.f = fr; if (len < 0.05) continue; const n = house ? 0 : Math.max(0, Math.round((len - 1.2) / 3.4)), rows = Math.max(1, Math.round((H - 0.9) / 3.7)), fh = (H - 0.9) / rows;
      if (part === 'distant') { k.col = FAR_BRICK; k.uvMap = n ? (s, y) => [64 * (i + 3) + (s / len) * n, 400 + (y / H) * rows] : () => [0, -5]; k.wall('farwall', 0, len, 0, H); k.uvMap = null; k.col = null; continue; }
      for (let q = 0; q < rows; q++) { const y0 = q * fh, gs: Group[] = Array.from({ length: n }, (_, e) => ({ c: 0.6 + ((e + 0.5) * (len - 1.2)) / n, w: 1.1, n: 1, y0: y0 + 0.95, y1: y0 + Math.min(fh - 0.5, 3.0) })); paint(null, 0.92); storey('brick', len, y0, y0 + fh, gs, 0.2, { lit: 0.5, blinds: 0.42, seed: hotelSeed }); for (const g of gs) { k.grime = 0.95; k.box('stone', g.c - 0.65, g.c + 0.65, g.y0 - 0.13, g.y0, 0, 0.09, ['back', 'top', 'left', 'right'], 0.95, 0.5); } }
      paint(null, 0.95); k.wall('brick', 0, len, H - 0.9, H - 0.35); k.box(TERRA, -0.12, len + 0.12, H - 0.35, H, -0.4, 0.14, [], 1, 0.6); if (!house) k.box(TERRA, -0.06, len + 0.06, H - 1.15, H - 0.9, 0, 0.09, ['back'], 1, 0.5);
    }
    k.resetState(); if (part === 'distant') farFlat(k, ring, oy + H); else for (const tr of earclip(ring)) k.worldPoly('roof', tr.map((i): V3 => [ring[i][0], oy + H - 0.2, ring[i][1]]), [0, 1, 0]);
  };
  return { id: `mcalpin_roof_${o.id}`, name: 'Hotel McAlpin, roof', address: '50 West 34th Street', gameId: o.id, bbox: bboxOf(ring), collapse: 'faces', seat: MC_BASE, lift: o.from, floors: [{ kind: 'single', h: H }], cornice: { h: 0, proj: 0 }, roofH: H, reveal: 0.2, tint: MC_TINT, faces, blades: [], ownFar: true,
    cut: { ring: o.ring.flat(), h: o.h }, build, proxy: (k, oy, t) => { for (const f of faces) { const { fr, L } = t.frameFor(f.a, f.b, oy); k.f = fr; k.wall('shadow', 0, L, -0.5, H - 0.1, -0.35); } } };
}
/** the vertical sign at the Broadway corner and the bronze canopy */
function mcalpinSigns(k: Kit, oy: number, lod: Lod, t: FacadeTools) {
  begin(k, lod, t, 34); const { fr } = t.frameFor(MC_BASE[1], MC_BASE[2], oy), out = 3.7, s = 3.2, y0 = 16.5, y1 = 43.6; 
  for (const sd of [1, -1]) { // the blade's two sides: a frame turned to run out from the wall
    const o: P2 = [fr.ox + fr.tx * (s + sd * 0.28) + fr.nx * (sd > 0 ? out : 0.5), fr.oz + fr.tz * (s + sd * 0.28) + fr.nz * (sd > 0 ? out : 0.5)];
    k.f = { ox: o[0], oy: fr.oy, oz: o[1], tx: -sd * fr.nx, tz: -sd * fr.nz, nx: sd * fr.tx, nz: sd * fr.tz };
    const w = out - 0.5, RED: V3 = [0.4, 0.028, 0.02]; paint([0.56, 0.46, 0.29], 1); k.wall('globe', 0.12, w - 0.12, y0 + 0.12, y1 - 0.12, 0); // cream, lit from inside, dark letters: the pale sign of LOC ppmsca 70777
    paint(RED, 1); for (const [a, b, c, d] of [[0, w, y1 - 0.22, y1], [0, w, y0, y0 + 0.22], [0, 0.16, y0, y1], [w - 0.16, w, y0, y1], [0.4, w - 0.4, y1 - 2.02, y1 - 1.9]]) k.wall('roofkit', a, b, c, d, 0.02);
    narrow(k, 'roofkit', 'HOTEL', w / 2, y1 - 1.6, 0.02, 1.15, 0.05, 2, 0.6, 0.12);
    let y = y1 - 2.5; [...'MCALPIN'].forEach((c, i) => { const h = i === 1 ? 2.0 : 2.95; paint(RED, 1); letters(k, 'roofkit', c, w / 2, y - h, 0.02, h, 0.06, 2); y -= h + 0.5; });
  }
  k.f = fr; paint([0.07, 0.035, 0.03], 0.8); k.box('roofkit', s - 0.28, s + 0.28, y0, y1, 0.5, out, ['left', 'right'], 1, 0.7);
  if (lod < 2) { paint(null, 0.8); for (let y = y0 + 1.5; y < y1; y += 5) { k.bar('iron', [s, y, 0], [s, y, 0.5], 0.1); k.bar('iron', [s - 1.4, y + 1.2, 0], [s, y, out * 0.7], 0.035); k.bar('iron', [s + 1.4, y + 1.2, 0], [s, y, out * 0.7], 0.035); } }
  // the balustraded balconies under the third-storey windows
  if (lod < 2) for (let q = 0; q < MC_BASE.length - 2; q++) {
    const fq = t.frameFor(MC_BASE[q], MC_BASE[q + 1], oy), n = Math.max(1, Math.round((fq.L - 1.814) / 4.6)), bw = (fq.L - 1.814) / n, M: MatKey = 'limestone_smooth'; k.f = fq.fr; k.resetState();
    for (let e = 0; e < n; e++) { const c = 0.907 + (e + 0.5) * bw, a = c - 1.15, z = c + 1.15; k.grime = 0.95; k.box(M, a - 0.06, z + 0.06, 10.72, 10.9, 0, 0.62, ['back'], 1, 0.4); k.box(M, a, z, 11.5, 11.64, 0.3, 0.6, [], 1, 0.6);
      for (const s0 of [a, z - 0.24]) { k.box(M, s0, s0 + 0.24, 10.9, 11.5, 0.33, 0.57, ['top', 'bottom', 'back'], 0.95, 0.8); k.box(M, s0 + 0.02, s0 + 0.22, 10.3, 10.72, 0, 0.42, ['back', 'top'], 0.9, 0.6); }
      for (let g = 0; g < 7; g++) { const x = a + 0.42 + g * 0.243; k.box(M, x - 0.055, x + 0.055, 10.9, 11.5, 0.38, 0.5, ['top', 'bottom', 'back'], 0.85, 0.7); } }
  }
  const f2 = t.frameFor(MC_BASE[0], MC_BASE[1], oy); k.f = f2.fr; k.resetState(); paint([0.09, 0.066, 0.04], 1); const c = ENTC; hotelEntrance(k, ENT0, ENT1, 4.7, lod, t); paint([0.09, 0.066, 0.04], 1); k.box('roofkit', c - 3.9, c + 3.9, 3.85, 4.45, 0, 3.4, ['back', 'bottom'], 1, 0.6); paint([0.5, 0.42, 0.3], 0.9); k.poly('roofkit', [[c - 3.9, 3.85, 0], [c + 3.9, 3.85, 0], [c + 3.9, 3.85, 3.4], [c - 3.9, 3.85, 3.4]], [0, -1, 0]);
  if (lod < 2) canopyDress(k, c, lod);
  k.resetState(); k.rgb = [1.35, 3.9, 0]; k.uvMap = (q, _y, d) => [Math.abs(q - c), 0.8 + Math.abs(d - 2.2) * 0.55]; /* no mullion, brightest under the lamps */ t.pavePool(k, c - 6, c + 6, 0.02, 5.2); k.rgb = null; k.uvMap = null; // the canopy's lamps on the sidewalk
 
  paint([0.62, 0.44, 0.16], 1); letters(k, 'globe', 'HOTEL MCALPIN', c, 3.98, 3.405, 0.34, 0.03, lod ? 2 : 0, 0.12); paint(null, 1);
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
  proxy: (k, oy, t) => { k.f = t.frameFor(MC_BASE[1], MC_BASE[2], oy).fr; k.box('shadow', 2.95, 3.45, 16.55, 43.55, 0.55, 3.65, []); k.f = t.frameFor(MC_BASE[0], MC_BASE[1], oy).fr; k.box('shadow', ENTC - 3.85, ENTC + 3.85, 3.9, 4.4, 0, 3.35, []); } };
export const SQUARE: Record<string, BuildingSpec> = Object.fromEntries([...kr, mcalpinBase(), mcalpinMid(), mcalpinShaft(), ...MC_ROOF.map(mcalpinRoof), mcSigns, marbridge()].map((s) => [s.id, s]));
export const SQUARE_GROUPS: Record<string, string[]> = { krumpettes_s: ['krumpettes_0', 'krumpettes_1'], krumpettes_e: ['krumpettes_2', 'krumpettes_3'], krumpettes_n: ['krumpettes_4', 'krumpettes_5', 'krumpettes_6'], mcalpin: ['mcalpin_base', 'mcalpin_mid', 'mcalpin_signs'], mcalpin_shaft: ['mcalpin_shaft', ...MC_ROOF.map((o) => `mcalpin_roof_${o.id}`)], marbridge: ['marbridge'] };
