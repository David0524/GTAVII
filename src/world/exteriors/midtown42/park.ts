/**
 * Beside and behind Grand Central: the Hotel Commodore (1919: brick over a stone base, two wings round a court open to 42nd Street) and the Pan Amity
 * Building (1963: a long eight-sided slab of precast concrete, thin fins between ribbons of glass, two dark machinery floors, its name on the roof line).
 */
import { facesFromRing, type BuildingSpec, type FacadeTools, type FloorSpec } from '../facade';
import type { Kit } from '../kit';
import { letters } from '../props';
import { begin, canopy, paint, rnd } from '../herald/mercys';
import { blade, TUBE, type Lod, type P2, type V3 } from './theater';

const bboxOf = (p: P2[]): BuildingSpec['bbox'] => [Math.min(...p.map((v) => v[0])), Math.max(...p.map((v) => v[0])), Math.min(...p.map((v) => v[1])), Math.max(...p.map((v) => v[1]))];
const outward = (r: P2[]): P2[] => (r.reduce((n, p, i) => { const q = r[(i + 1) % r.length]; return n + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? [...r].reverse() : r);
const LS = 'limestone_smooth' as const, HOTEL: BuildingSpec['tint'] = { limestone_smooth: [0.78, 0.76, 0.71], limestone: [0.78, 0.76, 0.72], brick: [0.45, 0.44, 0.46] /* dark red-brown in the color photograph of the 1950s (1280.json) */, acunit: [0.45, 0.44, 0.41], shopfront: [0.55, 0.6, 0.6] };

// ---------------------------------------------------------------- the hotel
const SEAT: P2[] = [[348.3, -1564.3], [432.6, -1564.5]], BASE_H = 22;
const WINGS: P2[] = [[432.4, -1627.3], [432.6, -1564.5], [417.2, -1564.4], [417.1, -1591.4], [412.3, -1591.4], [412.3, -1583.5], [370.6, -1583.4], [370.6, -1591.5], [365.4, -1591.4], [365.4, -1564.3], [348.3, -1564.3], [348, -1627.2], [365.2, -1627.1], [365.3, -1600.8], [370.6, -1600.8], [370.5, -1616], [412.3, -1616.1], [412.3, -1600.7], [416.9, -1600.7], [416.9, -1627.2]];
const base: BuildingSpec = { id: 'commodore_base', name: 'Hotel Commodore, base', address: '109 East 42nd Street', gameId: 4479, bbox: bboxOf([[348, -1627.3], [432.6, -1564.3]]), collapse: 'faces', seat: SEAT, heads: 'lintel', reveal: 0.32, blades: [], phase: 2, tint: HOTEL, roofH: BASE_H,
  floors: [{ kind: 'shop', h: 5.4, mat: LS, trim: LS, courseAbove: 0.3 }, ...[0, 1].map((i): FloorSpec => ({ kind: 'paired', h: 3.2, mat: LS, trim: LS, w: 1.0, sill: 0.8, head: 2.6, surround: false, ...(i ? { courseAbove: 0.35 } : {}) })), { kind: 'paired', h: 8.6, mat: 'brick', trim: LS, w: 1.2, sill: 1.3, head: 7.4 }], piers: { fromFloor: 3, toFloor: 3, mat: LS, w: 0.62, proj: 0.16 }, cornice: { h: 1.6, proj: 1.0, frieze: LS, corbel: LS, cap: LS },
  faces: [{ a: [348.3, -1564.3], b: [432.6, -1564.5], kind: 'street', bay: 4.2, margin: 0.7, shopBay: 4.2, hipA: true, hipB: true, doors: [{ s: 8, w: 0.95, kindId: 12 }, { s: 16.5, w: 0.95, kindId: 9 }, { s: 42, w: 1.6, kindId: 13 }, { s: 58, w: 0.95, kindId: 17 }, { s: 71, w: 0.95, kindId: 1 }, { s: 79, w: 0.95, kindId: 6 }] },
    { a: [432.6, -1564.5], b: [432.4, -1627.3], kind: 'street', bay: 4.2, margin: 0.7, shopBay: 4.2, hipA: true, hipB: true, doors: [{ s: 6, w: 0.95, kindId: 6 }, { s: 22, w: 0.95, kindId: 2 }, { s: 40, w: 0.95, kindId: 11 }] }, { a: [348, -1627.2], b: [348.3, -1564.3], kind: 'street', bay: 4.2, margin: 0.7, shopBay: 4.2, hipA: true, hipB: true }] };
const n = 20, fh = (90 - BASE_H - 1.6) / n;
const wings: BuildingSpec = { id: 'commodore_wings', name: 'Hotel Commodore, wings', address: '109 East 42nd Street', gameId: 4479, bbox: bboxOf(WINGS), collapse: 'faces', seat: SEAT, lift: BASE_H, heads: 'brick', reveal: 0.22, blades: [], tint: HOTEL, roofH: 90 - BASE_H,
  floors: Array.from({ length: n }, (_, i): FloorSpec => ({ kind: 'single', h: fh, mat: 'brick', trim: LS, w: i >= n - 2 ? 1.7 : 1.25, sill: i >= n - 2 ? 0.45 : 0.8, head: fh - 0.45, surround: i >= n - 2, ...(i === n - 3 ? { courseAbove: 0.5 } : {}) })), cornice: { h: 1.6, proj: 1.0, frieze: LS, corbel: LS, cap: LS },
  faces: facesFromRing(outward(WINGS), { minStreet: 2, bay: 4.9, margin: 1.2 }).map((f) => { const z = (f.a[1] + f.b[1]) / 2, x = (f.a[0] + f.b[0]) / 2, open = z > -1564.8 || (Math.abs(f.b[0] - f.a[0]) < 1 && (x > 432 || x < 349)) || (z > -1592 && z < -1564); return open ? f : { ...f, minLod: 2 as const }; }) };
const signs: BuildingSpec = { id: 'commodore_signs', name: 'Hotel Commodore, signs', address: '', gameId: 4479, bbox: bboxOf(SEAT), collapse: 'faces', floors: [{ kind: 'single', h: 0.12 }], cornice: { h: 0, proj: 0 }, roofH: 20, reveal: 0, seat: SEAT, faces: [],
  build: (k, oy, lod, t) => { begin(k, lod, t, 1919); const { fr, L } = t.frameFor(SEAT[0], SEAT[1], oy); k.f = fr; canopy(L / 2, 12, 4.4, 4.6, 'HOTEL COMMODORE'); blade(k, { s: L - 5.2, y0: 7.4, y1: 20.4, d0: 0.7, d1: 2.4, text: 'COMMODORE', tube: TUBE.red, enamel: [0.05, 0.02, 0.02], trim: [0.38, 0.34, 0.26] }, lod); k.resetState();
    // pale stone up the corners of the wings
    for (const [a, b] of [[[348.3, -1564.3], [365.4, -1564.3]], [[417.2, -1564.4], [432.6, -1564.5]], [[432.6, -1564.5], [432.4, -1627.3]], [[348, -1627.2], [348.3, -1564.3]]] as [P2, P2][]) { const { fr: q, L: w } = t.frameFor(a, b, oy); k.f = q; paint([0.8, 0.77, 0.7], 0.95); for (const s of [0, w - 1.05]) k.wall(LS, s, s + 1.05, BASE_H, 82, 0.05); } k.resetState(); } };

// ---------------------------------------------------------------- the slab
const SLAB: P2[] = [[242, -1699.2], [268.5, -1692.3], [309.2, -1692.4], [333, -1698.5], [332.9, -1727.9], [310.6, -1734.7], [268.6, -1734.6], [242, -1727]], FROM = 30, TOP = 246;
const CONCRETE: V3 = [1.02, 1.0, 0.94], DARK: V3 = [0.05, 0.05, 0.052];
function amity(k: Kit, oy: number, lod: Lod, t: FacadeTools) {
  const ring = outward(SLAB); ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]; begin(k, lod, t, 1963 + i); const { fr, L } = t.frameFor(a, b, oy); k.f = fr; const H = TOP - FROM, cap = 9.5, floors = 54, h = (H - cap) / floors, D = -0.3, long = L > 38;
    for (let f = 0; f < floors; f++) { const y = f * h, machine = f === 16 || f === 17 || f === 38 || f === 39; if (machine) { paint(DARK, 1); k.wall('paint', 0, L, y, y + h, D); continue; }
      paint(CONCRETE, 0.9); k.wall(LS, 0, L, y, y + h * 0.38, D); const seg = lod === 2 ? 1 : Math.max(2, Math.round(L / 7)); for (let q = 0; q < seg; q++) { const p0 = (q * L) / seg, p1 = ((q + 1) * L) / seg, c = (p0 + p1) / 2; k.rgb = t.glassRGB(rnd() < 0.3, rnd(), (p1 - p0) / 2, rnd() < 0.3 ? 0.6 + rnd() : 99, h * 0.62); k.uvMap = (s, v) => [s - c, v - y - h * 0.38]; k.wall('glass', p0, p1, y + h * 0.38, y + h, D); k.rgb = null; k.uvMap = null; } }
    const m = Math.round(L / (lod === 2 ? 5.6 : 1.9)), w = lod === 2 ? 0.7 : 0.34; paint(CONCRETE, 1); for (let q = 0; q <= m; q++) { const s = Math.min(L - w / 2, Math.max(w / 2, (q * L) / m)); k.box(LS, s - w / 2, s + w / 2, 0, H - cap, D, 0.15, ['back', 'top', 'bottom'], 0.97, 0.9); }
    paint(CONCRETE, 0.97); k.box(LS, 0, L, H - cap, H, D, 0.15, ['back', 'top'], 1, 0.9); if (lod < 2) { k.rgb = [0.5, L, rnd()]; k.uvMap = (s, y) => [s / L, (H - y) / 8]; k.wall('streak', 0, L, H - 8, H, 0.156); k.rgb = null; k.uvMap = null; }
    if (long) { // the name, white by night, beside a globe of crossed bands with one swept wing
      paint([1.2, 1.2, 1.15], 1); letters(k, 'globe', 'PAN AMITY', L / 2 + 3.6, H - 7.6, 0.2, 5.2, 0.4, lod, 0.08); const cx = L / 2 - 16.6, cy = H - 5, r = 3.1, N = lod === 2 ? 10 : 22; paint([0.12, 0.36, 0.72], 1); k.poly('globe', Array.from({ length: N }, (_, j) => [cx + r * Math.cos((j / N) * Math.PI * 2), cy + r * Math.sin((j / N) * Math.PI * 2), 0.25] as V3), [0, 0, 1]);
      if (lod < 2) { paint([1.1, 1.1, 1.05], 1); for (const q of [-0.5, 0, 0.5]) for (let j = 0; j < 8; j++) { const at = (e: number): P2 => { const y = -1 + (2 * e) / 8; return [cx + q * r * Math.sqrt(Math.max(0, 1 - y * y)) * 1.2, cy + y * r * 0.97]; }, A = at(j), B = at(j + 1); k.poly('globe', [[A[0] - 0.08, A[1], 0.28], [A[0] + 0.08, A[1], 0.28], [B[0] + 0.08, B[1], 0.28], [B[0] - 0.08, B[1], 0.28]], [0, 0, 1]); } k.poly('globe', [[cx - r * 0.95, cy - 0.5, 0.31], [cx + r * 1.25, cy + 0.9, 0.31], [cx + r * 0.2, cy + 0.75, 0.31], [cx - r * 0.5, cy + 0.25, 0.31]], [0, 0, 1]); } }
    k.resetState(); });
}
const pan: BuildingSpec = { id: 'pan_amity', name: 'Pan Amity Building', address: '200 Park Avenue', gameId: 4166, bbox: bboxOf(SLAB), collapse: 'faces', seat: SLAB, lift: FROM, floors: [{ kind: 'single', h: TOP - FROM }], cornice: { h: 0, proj: 0 }, roofH: TOP - FROM, reveal: 0.3, tint: {}, ownSigns: true, faces: outward(SLAB).map((a, i, r) => ({ a, b: r[(i + 1) % r.length], kind: 'street' as const })), build: amity };
export const PARK: Record<string, BuildingSpec> = { commodore_base: base, commodore_wings: wings, commodore_signs: signs, pan_amity: pan };
export const PARK_GROUPS: Record<string, string[]> = { commodore: ['commodore_base', 'commodore_signs'], commodore_wings: ['commodore_wings'], pan_amity: ['pan_amity'] };
