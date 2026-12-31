/** London Terrace, W 23rd to W 24th, Ninth to Tenth Avenue, 1930-31: ten buildings of 17 floors and four corner towers of about 19 round a garden. Record 721 of building research 2 west (confidence B): dark red-brown brick
 *  with thin upright ribs, a gray-tan stone foot with a row of big round arches and small paired windows over them, arched windows and corbeled bands near the top, stepped-back roofs; toward W 24th brick to the ground behind
 *  small front gardens, with round-headed porches. Photograph https://80snyc.bdon.org/photos/1/00721/0007.jpg. The outlines are the map's (terrace_rings.json); the shops of 1974 are not known. */
import type { BuildingSpec } from '../facade';
import RINGS from './terrace_rings.json';
import { fit, OUT, paint, ring, rnd, soot, wallWith, win, type P2, type V3, type Win } from './parts';
import { outlined } from './pennlow';

const P = (RINGS as { id: number; h: number; p: number[] }[]).map((q) => ({ ...q, r: Array.from({ length: q.p.length / 2 }, (_, i): P2 => [q.p[i * 2], q.p[i * 2 + 1]]) }));
const FOOT = 9.3, STONE: V3 = [0.7, 0.655, 0.545], TINT = { brick: [0.5, 0.455, 0.47] as V3, limestone_smooth: STONE, stone: [1.5, 1.4, 1.15] as V3 };
const inside = (r: P2[], x: number, z: number) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
/** what a piece stands on: the roof of the highest lower piece under its middle */
const under = (q: (typeof P)[0]) => { const x = q.r.reduce((m, a) => m + a[0], 0) / q.r.length, z = q.r.reduce((m, a) => m + a[1], 0) / q.r.length; return Math.max(0, ...P.filter((o) => o !== q && o.h < q.h - 0.5 && inside(o.r, x, z)).map((o) => o.h)); };
type Side = 'arcade' | 'garden' | 'court' | 'shared';
const sideOf = (q: (typeof P)[0], a: P2, b: P2): { s: Side; h: number } => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L, x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2;
  const o = P.filter((e) => e !== q && e.h > 9 && inside(e.r, x + nx * 0.3, z + nz * 0.3)).sort((c, d) => d.h - c.h)[0]; if (o) return { s: 'shared', h: o.h };
  return { s: (nz > 0.9 && z > -48) || (nx > 0.9 && x > -1168) || (nx < -0.9 && x < -1409) ? 'arcade' : nz < -0.9 && z < -98 ? 'garden' : 'court', h: 0 }; };

const block = (q: (typeof P)[0]): BuildingSpec => { const E = q.r.map((a, i) => sideOf(q, a, q.r[(i + 1) % q.r.length])), y00 = under(q), stacked = y00 > 5;
  const spec = outlined(q.id, 'London Terrace', q.h, q.r, TINT, (k, l, t, L, i) => {
    const e = E[i], m = 'brick' as const, H = q.h, top = H - 0.1, cs = (each: number) => { const n = Math.max(L > 1.7 ? 1 : 0, Math.round((L - 0.8) / each)); return Array.from({ length: n }, (_, j) => ((j + 0.5) * L) / n); };
    if (e.s === 'shared' && e.h > H - 0.6) return;
    const lo = stacked ? y00 - 0.3 : e.s === 'shared' ? e.h - 0.3 : -1.2;
    if (stacked || e.s === 'shared' || (H < 12 && e.s !== 'arcade')) { // the stepped tops, the low halls in the garden
      paint(null, 0.92); k.wall(m, 0, L, lo, top, 0); const h = top - Math.max(lo, 0), a = Math.max(lo, 0); if (h > 2.6 && L > 1.7) for (const c of cs(H > 62 ? 2.4 : 2.9)) { const w: Win = { c, w: 1.0, y0: a + h * 0.3, y1: Math.min(a + h * 0.3 + 1.5, top - 0.9), rise: 0.5 }; paint(null, 0.9); win(w, m, 0.012, 0, 0.3); if (l < 2 && H > 50) { paint(STONE.map((v) => v * 0.6) as V3, 1); ring(c, 0.5, w.y1, 0.5, 0.16, 'paint', 0, 0.05); } }
      paint([0.4, 0.365, 0.29], 1); k.box('paint', 0, L, H - 0.3, H + 0.05, -0.3, 0.12, ['bottom'], 1, 0.5); return; }
    const street = e.s !== 'court', arc = e.s === 'arcade'; let y0 = arc ? FOOT : 0; const [pa, pb] = [q.r[i], q.r[(i + 1) % q.r.length]], mx = (pa[0] + pb[0]) / 2, mz = (pa[1] + pb[1]) / 2, near = e.s === 'court' && (mz > -52.5 || mx > -1172 || mx < -1405); if (near) y0 = FOOT; /* a recess of the street side keeps the stone foot */ const n = y0 ? 13 : 16, h = (H - 2.0 - y0) / n, col = cs(2.6), wide = (j: number) => (j % 3 === 2 ? 0.6 : Math.min(1.62, L / Math.max(1, col.length) - 0.55)); /* pairs of sashes with a narrow bathroom window after every second pair: assumed */
    if (arc) { const m2 = 'limestone_smooth' as const, a = cs(4.3), w = a.map((c): Win => ({ c, w: Math.min(2.9, L / Math.max(1, a.length) - 0.9), y0: 0.35, y1: 3.3, rise: 1.4 })), two = a.flatMap((c) => [-0.62, 0.62].map((s): Win => ({ c: c + s, w: 0.72, y0: 6.5, y1: 8.0 })));
      paint(null, 0.92); wallWith(m2, 0, L, -1.2, 5.6, w); wallWith(m2, 0, L, 5.6, FOOT, two); for (const o of two) { paint(null, 0.9); win(o, m2, 0, 0.2, 0.3); }
      for (const [j, o] of w.entries()) { const d = l === 2 ? 0.012 : -0.75; paint(null, 0.85); win(o, m2, 0, 0.75, 0.8); k.col = null; k.grime = 1; k.rgb = t.shopRGB(j % 4 !== 1, (0.31 * j + 0.13 * i) % 1, o.w / 2, [7, 23, 5, 10, 21, 0][(j + i * 2) % 6], 2.9); k.uvMap = (s, y) => [s - o.c, y - o.y0]; k.wall('shopglass', o.c - o.w / 2, o.c + o.w / 2, o.y0, o.y1, d + 0.01); k.rgb = null; k.uvMap = null;
        const kindOf = (j * 7 + i * 3) % 5, metal: V3 = kindOf === 2 ? [0.09, 0.055, 0.03] : [0.05, 0.06, 0.05];
        if (l < 2) { paint(metal, 1); for (const s of kindOf === 1 ? [-0.5, -0.2, 0.2, 0.5] : [-0.5, -1 / 6, 1 / 6, 0.5]) { const x = o.c + s * (o.w - 0.08); k.box('paint', x - 0.04, x + 0.04, o.y0, o.y1, d, d + 0.08, ['back']); } k.box('paint', o.c - o.w / 2, o.c + o.w / 2, o.y1 - 0.12, o.y1 + 0.06, d, d + 0.12, ['back']); // the shop's frame, a fan of bars in the arch over it
          for (const u of [0.25, 0.5, 0.75]) { const a = Math.PI * u, x = Math.cos(a) * o.w * 0.48, y = Math.sin(a) * 1.34, z = Math.hypot(x, y), e = 0.025; k.poly('paint', [[o.c - (y / z) * e, o.y1 + (x / z) * e, d + 0.03], [o.c + (y / z) * e, o.y1 - (x / z) * e, d + 0.03], [o.c + x + (y / z) * e, o.y1 + y - (x / z) * e, d + 0.03], [o.c + x - (y / z) * e, o.y1 + y + (x / z) * e, d + 0.03]], OUT); }
          if (kindOf === 2) { paint([0.1, 0.03, 0.028], 1); k.box('paint', o.c - o.w / 2 - 0.05, o.c + o.w / 2 + 0.05, 3.0, 3.32, 0, 1.15, ['back'], 1, 0.4); } else if (kindOf === 4) { paint([0.02, 0.045, 0.035], 1); k.poly('paint', [[o.c - o.w / 2, 3.35, 0.02], [o.c - o.w / 2, 2.75, 1.0], [o.c + o.w / 2, 2.75, 1.0], [o.c + o.w / 2, 3.35, 0.02]], [0, 0.85, 0.5]); k.wall('paint', o.c - o.w / 2, o.c + o.w / 2, 2.55, 2.75, 1.0); } }
        // two stepped moldings and a keystone, half columns with leafy capitals between the arches
        paint(null, 1.05); ring(o.c, o.w / 2 + 0.02, o.y1, 1.42, 0.16, m2, 0, 0.07); paint(null, 0.86); if (l < 2) { ring(o.c, o.w / 2 + 0.18, o.y1, 1.58, 0.13, m2, 0, 0.15); paint(null, 1.08); k.box(m2, o.c - 0.1, o.c + 0.1, o.y1 + 1.4, o.y1 + 1.76, 0, 0.19, ['back']); } }
      if (l < 2) for (let q = 0; q <= a.length; q++) { const s = q === 0 ? Math.max(0.24, a[0] - 2.15) : q === a.length ? Math.min(L - 0.24, a[q - 1] + 2.15) : (a[q - 1] + a[q]) / 2, R = 0.17, seg = l ? 4 : 6, A = (rr: number, y: number): V3[] => Array.from({ length: seg + 1 }, (_, n) => { const e = Math.PI * (1 - n / seg); return [s + rr * Math.cos(e), y, rr * Math.sin(e) + 0.02]; });
        paint(null, 0.84); k.box(m2, s - 0.25, s + 0.25, -0.6, 0.55, 0, 0.3, ['back'], 1, 0.7); paint(null, 1.02); k.strip(m2, A(R, 0.55), A(R * 0.92, 3.1)); paint(null, 0.8); k.strip(m2, A(R * 0.95, 3.1), A(0.29, 3.5)); paint(null, 1.05); k.box(m2, s - 0.31, s + 0.31, 3.5, 3.72, 0, 0.34, ['back'], 1, 0.5); if (l === 0) { paint(null, 0.62); for (const z of [-0.14, 0, 0.14]) k.wall(m2, s + z - 0.025, s + z + 0.025, 3.16, 3.46, 0.3 - Math.abs(z) * 0.5); } }
      paint(null, 1); k.box(m2, -0.04, L + 0.04, FOOT - 0.35, FOOT, 0, 0.28, ['back'], 1, 0.4); k.box(m2, 0, L, 5.75, 5.95, 0, 0.1, ['back'], 1, 0.6); soot(0.2, L - 0.2, FOOT - 0.4, 1.6, 0.4, 0, 2.6); }
    else { paint(null, near ? 0.9 : 0.8); k.wall(near ? 'limestone_smooth' : m, 0, L, -1.2, near ? FOOT : 0, 0); if (near) { paint(null, 1); k.box('limestone_smooth', 0, L, FOOT - 0.35, FOOT, 0, 0.12, ['back'], 1, 0.4); } }
    if (H < 12) { paint(null, 0.92); k.wall(m, 0, L, FOOT, top, 0); paint([0.42, 0.38, 0.3], 1); k.box('paint', 0, L, H - 0.3, H + 0.05, -0.3, 0.14, ['bottom'], 1, 0.5); return; }
    // floors: true reveals low down on the street, flat panes higher up and toward the garden
    const rows = l === 0 ? n : l === 1 && street ? 5 : 0, yf = (r: number) => y0 + r * h;
    for (let r = 0; r < rows; r++) { const w = col.map((c, j): Win => ({ c, w: wide(j), y0: yf(r) + 0.8, y1: yf(r) + h - 0.45 })); paint(null, 0.9 + 0.06 * (r % 2)); wallWith(m, 0, L, yf(r), yf(r + 1), w); for (const o of w) { paint(null, 0.9); win(o, m, 0, 0.16, 0.3); } }
    if (rows < n) { paint(null, 0.93); k.wall(m, 0, L, yf(rows), yf(n), 0); for (let r = rows; r < n; r++) for (const [j, c] of col.entries()) win({ c, w: wide(j), y0: yf(r) + 0.8, y1: yf(r) + h - 0.45 }, m, l === 2 ? 0 : 0.012, 0, 0.3); }
    if (l < 2) for (const [j, c] of col.entries()) { const w = wide(j), a = c - w / 2, b = c + w / 2; // the wall between one storey's window and the next is darker brick, so the windows stand in tall dark strips; a post parts each pair
      if (w > 1) { paint(null, 0.62); for (let r = 0; r < n; r++) k.wall(m, a, b, yf(r) - (r ? 0.45 : -0.02), yf(r) + 0.8, 0.006); paint([0.2, 0.19, 0.17], 1); if (rows < n) k.wall('paint', c - 0.05, c + 0.05, yf(rows) + 0.8, H - 2.45, 0.02); for (let r = 0; r < rows; r++) k.box('paint', c - 0.05, c + 0.05, yf(r) + 0.8, yf(r) + h - 0.45, -0.16, -0.06, ['back']); } }
    if (l < 2 && street) { // thin ribs of brick between the windows, an air conditioner in many of them
      for (let j = 0; j + 1 < col.length; j++) if (j % 3 !== 1) { const s = (col[j] + col[j + 1]) / 2; paint(null, 1.05); k.box(m, s - 0.2, s + 0.2, y0, H - 2.3, 0, 0.2, ['back', 'bottom']); }
      for (let r = 1; r < n; r++) for (const c of col) if (rnd() < 0.16) { paint([0.4, 0.39, 0.35], 0.9); k.box('paint', c - 0.32, c + 0.32, yf(r) + 0.8, yf(r) + 1.2, 0, 0.3, ['back']); } }
    if (l < 2 && street) for (const r of [2, n - 3]) if (r > 0) { paint(null, 0.7); k.box(m, 0, L, yf(r) - 0.12, yf(r) + 0.1, 0, 0.07, ['back'], 1, 0.6); }
    // under the roof: a corbeled band, small round arches in brick and stone
    paint(null, 0.95); k.wall(m, 0, L, H - 2.0, top, 0); if (l < 2) { const z = Math.max(1, Math.round(L / 1.1)), u = L / z; paint([0.42, 0.38, 0.3], 0.95); for (let j = 0; j < z; j++) k.box('paint', (j + 0.5) * u - 0.12, (j + 0.5) * u + 0.12, H - 1.5, H - 0.95, 0, 0.22, ['back', 'top'], 1, 0.5); } paint([0.42, 0.38, 0.3], 1); k.box('paint', -0.02, L + 0.02, H - 0.95, H - 0.7, 0, 0.3, ['back'], 1, 0.4); k.box('paint', 0, L, H - 0.3, H + 0.05, -0.3, 0.14, ['bottom'], 1, 0.5); soot(0.2, L - 0.2, H - 1.0, 5, 0.45, 0, 2.8);
    // W 24th: a round-headed porch in the middle of a long wall
    if (e.s === 'garden' && L > 9) { const c = L / 2, S = [0.44, 0.41, 0.33] as V3; paint(S, 1); k.box('paint', c - 1.7, c + 1.7, -0.6, 3.6, 0, 0.7, ['back'], 1, 0.8); const o: Win = { c, w: 1.7, y0: 0.1, y1: 2.1, rise: 0.85 }; paint([0.05, 0.04, 0.035], 1); win(o, 'paint', 0.712, 0, 0.9); paint([0.09, 0.055, 0.035], 1); k.wall('paint', c - 0.8, c + 0.8, 0.1, 2.05, 0.72); paint(S, 1.1); ring(c, 0.87, 2.1, 0.87, 0.3, 'paint', 0.7, 0.07); k.poly('paint', [[c - 1.85, 3.6, 0.74], [c + 1.85, 3.6, 0.74], [c, 4.7, 0.74]], OUT); }
    if (arc && L > 30 && l < 2) { paint([0.5, 0.46, 0.34], 1); fit(k, 'roofkit', 'LONDON TERRACE', L / 2, 5.98, 0.104, 0.34, 6, l, 0.4); }
  });
  // walls that two pieces share are drawn by neither
  const keep = q.r.map((a, i): [P2, P2, number] => [a, q.r[(i + 1) % q.r.length], i]).filter(([, , i]) => !(E[i].s === 'shared' && E[i].h > q.h - 0.6)); return { ...spec, solid: keep.map(([, , i]): [number, number] => [stacked ? y00 : E[i].s === 'shared' ? E[i].h : 0, q.h - 0.1]), faces: keep.map(([a, b]) => ({ a, b, kind: 'street' as const })) }; };
export const TERRACE: BuildingSpec[] = P.map(block);
const quarter = (q: (typeof P)[0]) => { const x = q.r[0][0], z = q.r.reduce((m, a) => m + a[1], 0) / q.r.length; return `ch_lt${z > -73 ? 's' : 'n'}${Math.min(4, Math.floor((-x - 1166) / 49))}`; };
export const TERRACE_GROUPS: Record<string, string[]> = {}; P.forEach((q, i) => (TERRACE_GROUPS[quarter(q)] ??= []).push(TERRACE[i].id));
