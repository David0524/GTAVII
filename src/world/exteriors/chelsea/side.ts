/** Chelsea's side streets, W 21st to W 27th and W 23rd west of Ninth: some 390 houses from one table (side_houses.json), which tools/exteriors/chelsea/side.py and side_faces.ts write from building research 2's records and the
 *  city data. Do not edit the table by hand: change the record or the reader. Confidence as in the table (`conf`), and what the records leave open (`guess`) is filled in the way of research 1's TYPICAL_FRONTS.md:
 *  bays by width, a dark cornice on low houses, a parapet on lofts. A house with a front of its own elsewhere in chelsea/ is not in the table. */
import type { BuildingSpec, FaceSpec, FloorSpec } from '../facade';
import type { MatKey } from '../kit';
import ROWS from './side_houses.json';
import { begin, paint, plain, win, type V3 } from './parts';
import { house, onBrick } from './w23south';

interface Row { ave?: number; id: number; address: string; street: number; storeys: number; wall: string; conf: string; bays?: number; raised?: boolean; attic?: boolean; stoop?: boolean; fire?: string; crown: string; trim: string; heads: string; wide?: boolean; shop?: boolean; base?: string; north: boolean; h: number; f: number[][] }
const rand = (n: number, q: number) => { const v = Math.sin(n * 12.9898 + q * 78.233) * 43758.5453; return v - Math.floor(v); };
/** wall by its word in the record: the set and its reflectance */
const WALLS: Record<string, [MatKey, V3]> = {
  red: ['brick', [1.0, 0.76, 0.7]], darkred: ['brick', [0.75, 0.52, 0.5]], orange: ['brick', [1.18, 0.97, 0.84]], redbrown: ['brick', [0.82, 0.7, 0.7]], brown: ['brick', [0.68, 0.74, 0.76]], brick: ['brick', [0.93, 0.8, 0.79]],
  white: ['brick_paint', [0.48, 0.468, 0.425]], cream: ['brick_paint', [0.44, 0.405, 0.32]], pale: ['brick_paint', [0.415, 0.395, 0.34]], gray: ['brick_paint', [0.325, 0.323, 0.305]], graytan: ['brick_paint', [0.34, 0.31, 0.255]], tan: ['brick_paint', [0.335, 0.27, 0.18]], tanbrown: ['brick_paint', [0.255, 0.198, 0.135]],
  buff: ['brick_paint', [0.38, 0.315, 0.2]], dark: ['brick_paint', [0.135, 0.105, 0.085]], nearblack: ['brick_paint', [0.07, 0.064, 0.06]], brownstone: ['brick_paint', [0.215, 0.14, 0.1]], stone: ['limestone_smooth', [0.72, 0.68, 0.6]], iron: ['brick_paint', [0.4, 0.37, 0.3]],
};
const TRIM: Record<string, V3> = { dark: [0.055, 0.05, 0.047], black: [0.04, 0.038, 0.036], green: [0.07, 0.115, 0.085], brown: [0.12, 0.08, 0.055], red: [0.18, 0.045, 0.035], white: [0.46, 0.45, 0.4], pale: [0.42, 0.4, 0.34], cream: [0.44, 0.4, 0.31], gray: [0.24, 0.24, 0.23] };
const DOORS: V3[] = [[0.1, 0.05, 0.03], [0.05, 0.08, 0.055], [0.04, 0.04, 0.045], [0.16, 0.03, 0.025], [0.06, 0.07, 0.12], [0.19, 0.12, 0.06]], SILLS: V3[] = [[1.1, 1.05, 0.95], [0.85, 0.8, 0.75], [0.6, 0.5, 0.45]];

function make(r: Row): BuildingSpec[] {
  const [mat, c0] = WALLS[r.wall] ?? WALLS.brick, v = 0.93 + rand(r.id, 1) * 0.14, c = c0.map((q, i) => q * v * (1 + (rand(r.id, 2 + i) - 0.5) * 0.05)) as V3, loft = !!r.wide && r.storeys >= 5, L = Math.max(...r.f.filter((q) => !q[4]).map((q) => Math.hypot(q[2] - q[0], q[3] - q[1])));
  const ch = r.crown === 'bracket' ? Math.min(1.25, r.h * 0.075) : r.crown === 'plain' ? 0.75 : 0.85, attic = r.attic && L > 4.5 ? Math.min(3.0, r.h * 0.2) : 0, body = r.h - ch - attic;
  const shop = !!r.shop || (loft && r.storeys >= 6), foot = shop ? Math.min(4.6, Math.max(3.5, body / r.storeys * 1.15)) : r.raised ? Math.min(2.5, body / (r.storeys + 0.6) * 0.75) : body / r.storeys, up = Math.max(1, r.raised && !shop ? r.storeys : r.storeys - 1), p = (body - foot) / up;
  const base: MatKey = r.base === 'stone' ? 'limestone' : r.base ? 'brick_paint' : mat, two = (r.base === 'brownstone' || r.base === 'painted') && mat !== 'brick_paint';
  const meet = (a: number[], b: number[]) => Math.hypot(a[2] - b[0], a[3] - b[1]) < 0.05;
  const faces = r.f.map((q): FaceSpec => { const l = Math.hypot(q[2] - q[0], q[3] - q[1]), m = l < 3 ? 0.2 : 0.4, share = l / L, n = q[4] ? Math.max(1, Math.round(l / (loft ? 4.5 : 3.1))) : Math.max(1, Math.round((r.bays ?? Math.max(loft ? 1 : 2, Math.round(L / (loft ? 4.5 : L > 11 ? 2.7 : 2.15)))) * share)); return { a: [q[0], q[1]], b: [q[2], q[3]], kind: 'street', margin: m, bay: (l - 2 * m) / n, shopBay: l < 9 ? (l - 2 * m) / Math.max(1, Math.round(l / 3.6)) : 4.3, ...(r.f.some((o) => o !== q && meet(o, q) && o[4] !== q[4]) ? { hipA: true } : {}), ...(r.f.some((o) => o !== q && meet(q, o) && o[4] !== q[4]) ? { hipB: true } : {}), ...(r.fire && l === L ? { fireEscape: { bays: r.fire === 'wide' ? Array.from({ length: n }, (_, j) => j) : n > 6 ? [1, n - 2] : [Math.floor(n / 2)], fromFloor: 1 } } : {}) }; });
  const bay = Math.min(...faces.filter((_, i) => !r.f[i][4]).map((q) => q.bay!)), w = loft ? Math.max(0.7, bay * 0.27) : Math.min(bay - 0.75, 0.92 + rand(r.id, 6) * 0.2), kind = loft ? (rand(r.id, 7) < 0.45 && bay > 2.6 ? 'paired' : 'triple') : r.heads === 'arched' ? 'arched' : 'single';
  const floor = (i: number): FloorSpec => ({ kind, h: p, mat, w: kind === 'paired' ? Math.min(1.25, bay * 0.3) : Math.max(0.6, w), sill: !loft && i === 0 && r.raised ? 0.4 : Math.min(0.8, p * 0.24), head: Math.max(p * 0.72, p - (i === up - 1 && !loft ? 0.75 : 0.55)) - (kind === 'arched' ? 0.35 : 0), ...(loft ? { surround: false } : {}), ...(loft && (i === 0 || i === up - 2) ? { courseAbove: 0.3 } : {}) }) as FloorSpec;
  const floors: FloorSpec[] = [shop ? { kind: 'shop', h: foot, mat: base === 'limestone' ? 'limestone' : mat, courseAbove: 0.2 } : { kind: 'single', h: foot, mat: base, w: Math.max(0.6, Math.min(w, 1.0)), sill: r.raised ? foot * 0.42 : 0.95, head: foot - (r.raised ? 0.4 : 0.6), courseAbove: 0.18, surround: false } as FloorSpec, ...Array.from({ length: up }, (_, i) => floor(i))];
  const paintT = mat === 'brick_paint' ? onBrick(c) : two ? onBrick(r.base === 'brownstone' ? [0.215, 0.14, 0.1] : [0.3, 0.29, 0.26]) : onBrick([0.2, 0.17, 0.14]), stone = r.wall === 'white' || r.wall === 'pale' || r.wall === 'gray' ? SILLS[0] : SILLS[Math.floor(rand(r.id, 8) * 3)];
  const spec = house({ id: r.id, name: r.address, h: r.h, faces, floors, heads: loft ? 'brick' : r.heads === 'hood' ? 'hood' : 'lintel',
    cornice: r.crown === 'bracket' ? { h: ch, proj: 0.6, frieze: 'paint', corbel: 'paint', cap: 'paint' } : r.crown === 'plain' ? { h: ch, proj: 0.38, frieze: 'paint', corbel: 'paint', cap: 'paint' } : { h: ch, proj: 0.07, frieze: mat, corbel: mat, cap: 'stone' }, crown: r.crown === 'parapet' ? 'parapet' : 'bracket',
    tint: { ...(mat === 'brick' ? { brick: c } : {}), ...(mat === 'limestone_smooth' ? { limestone_smooth: c } : {}), brick_paint: paintT, limestone: [0.62, 0.58, 0.5], paint: TRIM[r.trim] ?? TRIM.dark, stone, slate: [0.8, 0.85, 0.85], shopfront: ([[0.6, 0.55, 0.5], [1.2, 0.45, 0.4], [0.5, 0.6, 0.75], [0.4, 0.4, 0.4]] as V3[])[Math.floor(rand(r.id, 9) * 4)] },
    ...(attic ? { more: { mansard: { h: attic, inset: 0.9, dormers: true } } } : {}) });
  spec.id = `cs${r.id}`; if (shop) return [spec];
  // the house door: at one end of the front, up a stoop or two steps; frame, hood, a glazed transom
  const main = faces.reduce((q, e) => (Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]) > Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]) ? e : q)), n = Math.max(1, Math.round((L - 2 * main.margin!) / main.bay!)), at = main.margin! + main.bay! * (L > 12 ? Math.floor(n / 2) + 0.5 : rand(r.id, 10) < 0.5 ? 0.5 : n - 0.5), rise = r.stoop ? 1.1 : 0.32, leaf = DOORS[Math.floor(rand(r.id, 11) * DOORS.length)], frame: V3 = r.wall === 'white' || rand(r.id, 12) < 0.4 ? [0.42, 0.4, 0.35] : [0.2, 0.14, 0.105];
  const door: BuildingSpec = { id: `${spec.id}_door`, name: `${r.address}, door`, address: '', gameId: r.id, bbox: spec.bbox, collapse: 'faces', floors: [{ kind: 'single', h: 0.1 }], cornice: { h: 0, proj: 0 }, roofH: 1, reveal: 0, faces: [], ownFar: true, seat: spec.faces.flatMap((q) => [q.a, q.b]),
    build: (k, oy, l, t, part) => {
      if (part === 'distant') return; begin(k, l, t, r.id); k.f = t.frameFor(main.a, main.b, oy).fr; const P = plain(), y0 = rise, y1 = Math.min(rise + 2.15, r.h - 1), top = y1 + 0.42, D = 0.13; paint(frame, 1);
      for (const e of [-1, 1]) k.box(P, at + e * 0.68 - 0.14, at + e * 0.68 + 0.14, y0 - 0.3, top + 0.1, 0, D + 0.05, ['back'], 1, 0.7); k.box(P, at - 0.98, at + 0.98, top + 0.1, top + 0.32, 0, 0.34, ['back'], 1, 0.4); paint(frame, 0.8); k.wall(P, at - 0.56, at + 0.56, y0, top + 0.1, D - 0.08);
      paint(leaf, 1); k.wall(P, at - 0.5, at + 0.5, y0, y1, D - 0.06); if (l < 2) { paint(leaf, 1.7); for (const [a, b] of [[0.18, 0.85], [1.0, 1.95]]) for (const s of [-0.43, 0.05]) k.wall(P, at + s, at + s + 0.38, y0 + a, y0 + b, D - 0.053); paint([0.4, 0.3, 0.1], 1); k.box(P, at + 0.4, at + 0.45, y0 + 0.98, y0 + 1.03, D - 0.06, D, ['back']); }
      win({ c: at, w: 0.96, y0: y1 + 0.06, y1: top }, P, D - 0.05, 0, 0.6);
      const N = r.stoop ? 6 : 2, tread = r.stoop ? 0.24 : 0.28, land = r.stoop ? 0.5 : 0.2, out = land + (N - 1) * tread; for (let i = 0; i < N; i++) { paint([0.24, 0.19, 0.155], 0.98 - (i % 2) * 0.06); k.box(P, at - 0.72, at + 0.72, i ? (rise * i) / N : -0.6, (rise * (i + 1)) / N, 0, out - i * tread, ['back', 'bottom']); }
      if (r.stoop) for (const e of [-1, 1]) { const s = at + e * 0.82; paint([0.22, 0.17, 0.14], 0.9); k.box(P, s - 0.1, s + 0.1, -0.6, rise * 0.55, 0, out + 0.05, ['back', 'bottom']); k.box(P, s - 0.1, s + 0.1, rise * 0.55, rise + 0.05, 0, land + tread, ['back', 'bottom']); if (l < 2) { k.col = null; k.grime = 0.8; k.bar('iron', [s, rise + 0.92, 0.05], [s, rise + 0.92, land + 0.1], 0.035); k.bar('iron', [s, rise + 0.92, land + 0.1], [s, 1.0, out], 0.035); for (let i = 0; i < (l ? 5 : 10); i++) { const u = i / (l ? 4 : 9), d = 0.06 + u * (out - 0.06), y = d < land + 0.1 ? rise + 0.92 : rise + 0.92 - ((d - land - 0.1) / (out - land - 0.1)) * (rise - 0.08); k.bar('iron', [s, y - 0.9, d], [s, y, d], 0.018); } } }
      k.resetState();
    }, proxy: () => {} };
  return [spec, door];
}
const GROUPS: Record<string, string[]> = {}, ALL: BuildingSpec[] = [];
for (const r of ROWS as unknown as Row[]) { const s = make(r); ALL.push(...s); const x = r.f[0][0]; (GROUPS[r.ave ? `cs_a${r.ave}${r.f[0][0] < ({ 6: -398, 7: -602, 8: -877, 9: -1150 } as Record<number, number>)[r.ave] ? 'w' : 'e'}_${Math.floor(r.f[0][1] / 45)}` : `cs_${r.street}${r.north ? 'n' : 's'}_${Math.floor(-x / 45)}`] ??= []).push(...s.map((q) => q.id)); }
export const SIDE: BuildingSpec[] = ALL, SIDE_GROUPS: Record<string, string[]> = GROUPS;
