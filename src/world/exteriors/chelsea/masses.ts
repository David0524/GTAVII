/** Big buildings the map has in many pieces, or that stand free in grounds: outlines and heights are the map's (mass_rings.json), the walls follow one style a building. Records of building research 2 west:
 *  801 Lefcourt Clothing Center, 275 Seventh (B, landmark report LP-2691); 774/19 233 W 24th (C); 745/2 360 W 22nd, 1965 (C); 723 and 724 Chelsea Houses, Elliott Houses, Chelsea Addition and the school on Ninth (C).
 *  252 Seventh above its lower front (seventh.ts) is a guess (D). Not seen anywhere and guessed here: window widths, the split of the panes, every door, the ground floors. */
import type { BuildingSpec } from '../facade';
import type { MatKey } from '../kit';
import RINGS from './mass_rings.json';
import { paint, rnd, soot, wallWith, win, type P2, type V3, type Win } from './parts';
import { outlined } from './pennlow';
import { onBrick } from './w23south';

interface Piece { id: number; h: number; r: P2[] }
interface Style { name: string; group: string; ids: number[]; /** reflectance of the brick */ wall: V3; trim: V3; /** a floor's height and the windows: middle to middle, width of the whole group, lights in it, sill, head under the next floor */ fl: number; each: number; w: number; n: number; sill: number; top: number;
  /** the street floors: height, how many rows, and kind */ foot?: { h: number; kind: 'loft' | 'plain' | 'red'; stone: V3 }; /** piers between the bays, how far out */ piers?: number; /** a pale line at every floor */ slab?: V3; /** a sleeve or a box under the window, share of windows */ ac?: number; crown?: 'deco' | 'flat'; blank?: boolean }
const ALL: Piece[] = (RINGS as { id: number; h: number; p: number[] }[]).map((q) => ({ id: q.id, h: q.h, r: Array.from({ length: q.p.length / 2 }, (_, i): P2 => [q.p[i * 2], q.p[i * 2 + 1]]) }));
const span = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const STYLES: Style[] = [
  { name: '275 Seventh Avenue', group: 'ch_lefcourt', ids: span(4752, 4758), wall: [0.33, 0.255, 0.165], trim: [0.42, 0.36, 0.26], fl: 3.62, each: 5.0, w: 3.5, n: 3, sill: 0.85, top: 0.65, foot: { h: 18.6, kind: 'loft', stone: [0.385, 0.35, 0.285] }, piers: 0.28, ac: 0.08, crown: 'deco' },
  { name: '233 West 24th Street', group: 'ch_w24school', ids: span(5250, 5265), wall: [0.31, 0.235, 0.16], trim: [0.42, 0.39, 0.31], fl: 4.05, each: 3.3, w: 2.3, n: 2, sill: 1.0, top: 0.6, foot: { h: 5.2, kind: 'plain', stone: [0.42, 0.39, 0.32] }, piers: 0.14, crown: 'deco' },
  { name: '360 West 22nd Street', group: 'ch_360w22', ids: span(4928, 4934), wall: [0.45, 0.435, 0.385], trim: [0.4, 0.39, 0.35], fl: 2.92, each: 3.5, w: 2.1, n: 2, sill: 0.8, top: 0.45, foot: { h: 3.6, kind: 'plain', stone: [0.3, 0.3, 0.28] }, ac: 0.7, crown: 'flat' },
  { name: '252 Seventh Avenue', group: 'ch_252up', ids: [5664, 5668, ...span(5670, 5679)] /* (5665 to 5667 are boxes on its inner roof that no street sees) */, wall: [0.325, 0.262, 0.175], trim: [0.42, 0.395, 0.34], fl: 3.5, each: 4.6, w: 3.0, n: 3, sill: 0.85, top: 0.7, piers: 0.1, crown: 'deco' },
  { name: 'Chelsea Houses', group: 'ch_houses', ids: [1351, 2445], wall: [0.27, 0.19, 0.125], trim: [0.38, 0.355, 0.3], fl: 2.64, each: 3.1, w: 1.5, n: 1, sill: 0.85, top: 0.4, foot: { h: 3.2, kind: 'plain', stone: [0.215, 0.18, 0.15] }, ac: 0.15, crown: 'flat' },
  { name: 'Elliott Houses', group: 'ch_elliott', ids: [1538, 1771, 2727, 4027, 45], wall: [0.155, 0.095, 0.07], trim: [0.33, 0.31, 0.26], fl: 2.9, each: 2.7, w: 1.15, n: 1, sill: 0.95, top: 0.5, ac: 0.12, crown: 'flat' },
  { name: 'Chelsea Addition', group: 'ch_addition', ids: span(5317, 5320), wall: [0.2, 0.105, 0.075], trim: [0.36, 0.33, 0.28], fl: 2.65, each: 2.45, w: 1.3, n: 1, sill: 0.85, top: 0.4, ac: 0.15, crown: 'flat' },
  { name: 'School, 281 Ninth Avenue', group: 'ch_school9', ids: [1295], wall: [0.21, 0.115, 0.08], trim: [0.34, 0.31, 0.26], fl: 3.6, each: 3.2, w: 1.7, n: 2, sill: 1.0, top: 0.7, foot: { h: 2.4, kind: 'red', stone: [0.2, 0.05, 0.04] }, crown: 'flat', blank: true },
  { name: '326-330 West 30th Street', group: 'ch_326w30', ids: [2826], wall: [0.27, 0.2, 0.13], trim: [0.42, 0.39, 0.32], fl: 3.75, each: 3.1, w: 1.25, n: 1, sill: 0.9, top: 0.75, foot: { h: 8.2, kind: 'plain', stone: [0.4, 0.37, 0.3] }, ac: 0.12, crown: 'deco' },
];
const inside = (r: P2[], x: number, z: number) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
/** the lower fronts of 252 Seventh, which are drawn in seventh.ts: what its upper pieces stand on */
const LOWER: Piece[] = [{ id: 5669, h: 64, r: [[-693.94, -184.4], [-693.94, -124.4], [-618, -124.6], [-618.2, -184.5]] }];

function mass(q: Piece, S: Style): BuildingSpec {
  const all = ALL.filter((o) => S.ids.includes(o.id)), own = S.group === 'ch_252up' ? [...all, ...LOWER] : all, cx = q.r.reduce((m, a) => m + a[0], 0) / q.r.length, cz = q.r.reduce((m, a) => m + a[1], 0) / q.r.length;
  const y00 = Math.max(0, ...own.filter((o) => o !== q && o.h < q.h - 0.5 && inside(o.r, cx, cz)).map((o) => o.h)), H = q.h, m = 'brick_paint' as MatKey, st = 'limestone_smooth' as MatKey;
  const from = q.r.map((a, i) => { const b = q.r[(i + 1) % q.r.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L; return Math.max(y00, ...own.filter((o) => o !== q && inside(o.r, (a[0] + b[0]) / 2 + nx * 0.3, (a[1] + b[1]) / 2 + nz * 0.3)).map((o) => o.h)); });
  const spec = outlined(q.id, S.name, H, q.r, { brick_paint: onBrick(S.wall), limestone_smooth: S.foot?.stone.map((v) => v * 1.75) as V3 ?? [0.7, 0.66, 0.57], stone: [1.2, 1.12, 0.98] }, (k, l, t, L, i) => {
    const y = from[i]; if (y > H - 0.6) return; const top = H - 0.1, ground = y < 0.5, lo = ground ? -1.2 : y - 0.3, foot = ground && S.foot ? Math.min(S.foot.h, H - 1) : 0;
    const cap = () => { paint(S.trim, 1); if (S.crown === 'deco' && H - y > 6) { k.box('paint', 0, L, H - 0.55, H + 0.05, -0.3, 0.12, ['bottom'], 1, 0.5); if (l < 2) { const z = Math.max(1, Math.round(L / S.each)); for (let j = 0; j <= z; j++) { const c = Math.min(L - 0.3, Math.max(0.3, (j * L) / z)); k.box('paint', c - 0.22, c + 0.22, H - 2.1, H + 0.35, 0, 0.2, ['back'], 1, 0.6); } } } else k.box('paint', 0, L, H - 0.28, H + 0.05, -0.3, 0.08, ['bottom'], 1, 0.55); if (L > 1) soot(0.1, L - 0.1, H - 0.6, 4, 0.45, 0, 2.6); };
    const nb = L < S.w + 0.7 ? 0 : Math.max(1, Math.round(L / S.each)), cs = Array.from({ length: nb }, (_, j) => ((j + 0.5) * L) / nb), wide = nb ? Math.min(S.w, L / nb - 0.7) : 0;
    /** one group of sashes: `n` lights side by side */
    const group = (c: number, y0: number, y1: number, n = S.n, w = wide): Win[] => Array.from({ length: n }, (_, j) => ({ c: c - w / 2 + ((j + 0.5) * w) / n, w: w / n - (n > 1 ? 0.07 : 0), y0, y1 }));
    if (foot) { const f = S.foot!; 
      if (f.kind === 'loft' && nb) { const rows = Math.max(1, Math.round((foot - 5) / 4.2)), h = (foot - 5) / rows, holes = cs.map((c): Win => ({ c, w: L / nb - 1.3, y0: 0.4, y1: 3.7 })); paint(null, 0.95); wallWith(st, 0, L, -1.2, 5, holes);
        for (const [j, o] of holes.entries()) { const d = l === 2 ? 0.01 : -0.4; paint(null, 0.85); win(o, st, 0, 0.4, 0.8); k.col = null; k.grime = 1; k.rgb = t.shopRGB(j % 3 !== 1, (0.37 * j + 0.11 * i) % 1, o.w / 2, [7, 5, 23, 21][(j + i) % 4], 3.2); k.uvMap = (s, v) => [s - o.c, v - o.y0]; k.wall('shopglass', o.c - o.w / 2, o.c + o.w / 2, o.y0, o.y1, d + 0.01); k.rgb = null; k.uvMap = null; if (l < 2) { paint([0.07, 0.065, 0.055], 1); for (const s of [-0.5, -0.17, 0.17, 0.5]) k.box('paint', o.c + s * (o.w - 0.1) - 0.04, o.c + s * (o.w - 0.1) + 0.04, o.y0, o.y1, d, d + 0.09, ['back']); } }
        for (let r = 0; r < rows; r++) { const w = cs.flatMap((c) => group(c, 5 + r * h + 0.75, 5 + (r + 1) * h - 0.6, 4, L / nb - 1.4)); paint(null, 0.95); wallWith(st, 0, L, 5 + r * h, 5 + (r + 1) * h, w); for (const o of w) { paint(null, 0.9); win(o, st, 0, 0.3, 0.3); } }
        paint(S.trim, 1); k.box('paint', -0.02, L + 0.02, foot - 0.4, foot, 0, 0.35, ['back'], 1, 0.4); k.box('paint', 0, L, 4.6, 4.85, 0, 0.12, ['back'], 1, 0.6); }
      else if (f.kind === 'plain' && nb) { const w = cs.flatMap((c) => group(c, 1.0, foot - 0.7)); paint(null, 0.92); wallWith(st, 0, L, -1.2, foot, w); for (const o of w) { paint(null, 0.9); win(o, st, 0, 0.2, 0.35); } paint(S.trim, 0.9); k.box('paint', 0, L, foot - 0.18, foot, 0, 0.09, ['back'], 1, 0.6); if (L > 16) { const c = cs[Math.floor(nb / 2)] - L / nb / 2; paint([0.3, 0.29, 0.26], 1); k.box('paint', c - 1.5, c + 1.5, 2.6, 2.85, 0, 1.3, ['back'], 1, 0.4); paint([0.05, 0.05, 0.045], 1); k.box('paint', c - 0.95, c + 0.95, 0.02, 2.4, 0, 0.07, ['back']); } }
      else { paint(f.kind === 'red' ? f.stone : null, 0.92); k.wall(f.kind === 'red' ? 'paint' : st, 0, L, -1.2, foot, 0); } }
    else if (ground) { paint(null, 0.8); k.wall(m, 0, L, -1.2, 0, 0); }
    const y0 = foot || Math.max(lo, ground ? 0 : lo), n = Math.max(1, Math.round((H - 0.6 - Math.max(y, foot)) / S.fl)), h = (H - 0.6 - Math.max(y, foot)) / n, b0 = Math.max(y, foot);
    if (S.blank || !nb || H - b0 < 2.4) { paint(null, 0.93); k.wall(m, 0, L, y0, top, 0); if (S.blank && nb > 3 && l < 2) { paint(null, 1.06); for (let j = 1; j < nb; j += 2) k.box(m, (j * L) / nb - 0.2, (j * L) / nb + 0.2, y0, H - 0.5, 0, 0.16, ['back', 'bottom']); if (L > 20) { const c = cs[nb >> 1]; for (let r = 0; r < 5; r++) for (const o of group(c, y0 + 0.6 + r * 2.6, y0 + 2.9 + r * 2.6, 2, 1.8)) if (o.y1 < H - 1) win(o, m, 0.012, 0, 0.4); } } cap(); return; }
    if (y0 < b0) { paint(null, 0.9); k.wall(m, 0, L, y0, b0, 0); }
    const near = ground ? (l === 0 ? Math.min(n, 12) : l === 1 ? 4 : 0) : 0, row = (r: number) => cs.flatMap((c) => group(c, b0 + r * h + S.sill, b0 + (r + 1) * h - S.top));
    for (let r = 0; r < near && r < n; r++) { const w = row(r); paint(null, 0.92 + 0.04 * (r % 2)); wallWith(m, 0, L, b0 + r * h, b0 + (r + 1) * h, w); for (const o of w) { paint(null, 0.9); win(o, m, 0, 0.17, 0.3); } }
    const q0 = Math.min(near, n); paint(null, 0.94); k.wall(m, 0, L, b0 + q0 * h, top, 0); for (let r = q0; r < n; r++) for (const o of row(r)) win(o, m, l === 2 ? 0 : 0.012, 0, 0.3);
    if (l < 2 && S.piers && H - b0 > 5) { paint(null, 1.05); for (let j = 0; j <= nb; j++) { const c = Math.min(L - 0.3, Math.max(0.3, (j * L) / nb)); k.box(m, c - 0.3, c + 0.3, b0, H - 0.6, 0, S.piers, ['back', 'bottom']); } }
    if (l < 2 && S.ac) for (let r = 0; r < n; r++) for (const c of cs) if (rnd() < S.ac) { paint([0.33, 0.325, 0.3], 0.9); const v = b0 + r * h + S.sill; if (S.ac > 0.5) k.box('paint', c - 0.34, c + 0.34, v - 0.46, v - 0.08, 0, 0.05, ['back']); else k.box('paint', c - wide / S.n / 2 + 0.05, c + wide / S.n / 2 - 0.05, v, v + 0.4, 0, 0.3, ['back']); }
    cap();
  });
  const keep = q.r.map((a, i): [P2, P2, number] => [a, q.r[(i + 1) % q.r.length], i]).filter(([a, b, i]) => from[i] <= H - 0.6 && Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.02);
  return { ...spec, solid: keep.map(([, , i]): [number, number] => [from[i], H - 0.1]), faces: keep.map(([a, b]) => ({ a, b, kind: 'street' as const })) };
}
export const MASSES: BuildingSpec[] = [], MASS_GROUPS: Record<string, string[]> = {};
for (const S of STYLES) for (const id of S.ids) { const q = ALL.find((o) => o.id === id); if (!q) continue; const b = mass(q, S); MASSES.push(b); (MASS_GROUPS[S.group === 'ch_elliott' || S.group === 'ch_houses' ? `${S.group}_${id}` : S.group] ??= []).push(b.id); }
