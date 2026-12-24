/**
 * Madison Square Garden (1968) over Penn Station: a precast concrete drum 129 m across, ribbed, under a plain ring; stair blocks round it; the
 * lower tiers on Eighth. Two Penn Plaza (1968): 29 storeys of concrete piers and dark glass over the Garden's lobby.
 * The drum's size and place: the laser survey (rim 46 m over the sidewalk); the blocks: the game's own footprints (gardenBlocks.ts).
 */
import type { BuildingSpec, FacadeTools } from '../facade';
import type { Kit, MatKey } from '../kit';
import { letters } from '../props';
import { GARDEN_BLOCKS } from './gardenBlocks';
import { begin, paint, rnd } from './mercys';

type P2 = [number, number]; type V3 = [number, number, number];
export const DRUM = { x: -788.8, z: -744.4, r: 64.4, rim: 46, roof: 40.5 };
/** precast panels, tan-grey: 27% clean, less with six years of soot and rust */
const CONC: MatKey = 'roofkit', TAN: V3 = [0.31, 0.275, 0.225], SHADE: V3 = [0.2, 0.175, 0.145], JOINT: V3 = [0.075, 0.066, 0.056], FOOT = -4.2;

/** triangles of a plain polygon that may bend inward (kit's roof polygons are fans: right only for convex ones) */
export function earcut(r: P2[]): [P2, P2, P2][] {
  const p = [...r], out: [P2, P2, P2][] = [], cr = (a: P2, b: P2, c: P2) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), sg = Math.sign(r.reduce((s, a, i) => { const b = r[(i + 1) % r.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0));
  for (let guard = 0; p.length > 3 && guard < 4000; guard++) {
    const i = guard % p.length, a = p[(i + p.length - 1) % p.length], b = p[i], c = p[(i + 1) % p.length], q = cr(a, b, c) * sg; if (q < 1e-9) { if (Math.abs(q) < 1e-9) p.splice(i, 1); continue; }
    if (p.some((v) => v !== a && v !== b && v !== c && cr(a, b, v) * sg >= 0 && cr(b, c, v) * sg >= 0 && cr(c, a, v) * sg >= 0)) continue; out.push([a, b, c]); p.splice(i, 1);
  }
  if (p.length === 3) out.push([p[0], p[1], p[2]]); return out;
}
const inRing = (r: P2[], x: number, z: number) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, zi] = r[i], [xj, zj] = r[j]; if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; };
const inDrum = (x: number, z: number) => Math.hypot(x - DRUM.x, z - DRUM.z) < DRUM.r;
/** the highest neighbouring roof at a point (0: open ground) */
const over = (x: number, z: number, but?: P2[]) => Math.max(inDrum(x, z) ? DRUM.rim : 0, ...GARDEN_BLOCKS.map(([h, r]) => (r !== but && inRing(r, x, z) ? h : 0)));

function garden(k: Kit, oy: number, lod: 0 | 1 | 2, t: FacadeTools) {
  begin(k, lod, t, 4187); const N = lod === 2 ? 36 : 72, at = (i: number, r = DRUM.r): P2 => { const a = (-i / N) * Math.PI * 2; return [DRUM.x + Math.cos(a) * r, DRUM.z + Math.sin(a) * r]; };
  const ribs = lod === 2 ? 1 : 3, TIERS = [6.4, 15.6, 24.8, 34, 42.4];
  for (let i = 0; i < N; i++) {
    const { fr, L } = t.frameFor(at(i), at(i + 1), oy); k.f = fr; const low = Math.min(...[0.3, 0.7].map((q) => { const p = k.w(L * q, 0, 0.6); return over(p[0], p[2]); })), foot = low > 0 ? low - 0.3 : FOOT, v = 0.93 + rnd() * 0.14;
    if (!low) { // the street floor: dark glass between piers, set back under the first ring
      const c = L / 2; paint(SHADE, 0.55); k.wall(CONC, 0, L, FOOT, 0.6, lod === 2 ? 0 : -0.7); k.rgb = t.shopRGB(rnd() < 0.7, rnd(), c, 13, 4.6); k.uvMap = (s, y) => [s - c, y - 0.6]; k.wall('shopglass', 0, L, 0.6, 5.2, lod === 2 ? 0 : -0.7); k.rgb = null; k.uvMap = null;
      if (lod < 2) { paint(SHADE, 0.45); k.poly(CONC, [[0, 5.2, -0.7], [L, 5.2, -0.7], [L, 5.2, 0.02], [0, 5.2, 0.02]].reverse() as V3[], [0, -1, 0]); if (i % 2 === 0) { paint(TAN, 0.7); k.box(CONC, -0.45, 0.45, FOOT, 5.3, -0.75, 0.1, ['back', 'top', 'bottom'], 0.9, 0.5); } }
      paint(SHADE, 0.9); k.box(CONC, 0, L, 5.2, 6.4, 0, 0.35, ['back', 'left', 'right'], 1, 0.6);
    }
    const y0 = Math.max(foot, low ? foot : 6.3); if (y0 < 42.4) {
      paint([TAN[0] * v, TAN[1] * v, TAN[2] * v], 1); k.wall(CONC, 0, L, y0, 42.4, 0, [0.72, 0.72, 0.95, 0.95]);
      for (let q = 0; q < ribs; q++) { const c = ((q + 0.5) * L) / ribs, w = lod === 2 ? 0.7 : 0.24; if (lod === 2) { paint(TAN, 1.12); k.wall(CONC, c - w, c + w, y0, 42.4, 0.05); } else { paint(TAN, 1.1); k.box(CONC, c - w, c + w, y0, 42.4, 0, 0.42, ['back', 'top', 'bottom'], 1, 0.8); } }
      if (lod < 2) { paint(JOINT, 1); for (const y of TIERS) if (y > y0 + 0.5 && y < 42) k.wall(CONC, 0, L, y - 0.035, y + 0.035, 0.006); k.wall(CONC, -0.03, 0.03, y0, 42.4, 0.006); if (i % 3 !== 1) { k.rgb = [0.3 + rnd() * 0.35, L, rnd()]; k.uvMap = (s, y) => [s / L, (42.4 - y) / 14]; k.wall('streak', 0, L, Math.max(y0, 28.4), 42.4, 0.012); k.rgb = null; k.uvMap = null; } }
    }
    // the ring at the top, and the roof hung below it on cables
    paint(TAN, 0.98); k.box(CONC, -0.02, L + 0.02, 42.4, DRUM.rim, -0.6, 0.75, ['back', 'left', 'right'], 1, 0.55);
    const p = at(i, DRUM.r - 0.6), q = at(i + 1, DRUM.r - 0.6), g = t.frameFor(q, p, oy); k.f = g.fr; paint(SHADE, 0.8); k.wall(CONC, 0, g.L, DRUM.roof, DRUM.rim, 0);
    k.grime = 0.32; k.worldPoly(CONC, [[DRUM.x, oy + DRUM.roof - 3, DRUM.z], [p[0], oy + DRUM.roof, p[1]], [q[0], oy + DRUM.roof, q[1]]], [0, 1, 0]);
  }
  // the blocks round it: walls where no higher neighbour hides them, a coping, a roof
  for (const [h, r] of GARDEN_BLOCKS) {
    r.forEach((a, i) => {
      const b = r[(i + 1) % r.length], { fr, L } = t.frameFor(a, b, oy); if (L < 0.05) return; k.f = fr; const p = k.w(L / 2, 0, 0.35), low = over(p[0], p[2], r); if (low >= h - 0.1) return;
      const foot = low > 0 ? low - 0.3 : FOOT, v = 0.92 + rnd() * 0.14; paint([TAN[0] * v, TAN[1] * v, TAN[2] * v], 0.96); k.wall(CONC, 0, L, foot, h, 0, [0.6, 0.6, 0.95, 0.95]);
      if (lod < 2) { const n = Math.floor(L / 1.9); for (let q = 0; q < n; q++) { const c = ((q + 0.5) * L) / n; paint(TAN, 1.06); k.box(CONC, c - 0.2, c + 0.2, Math.max(foot, low ? foot : 4.6), h - 1.6, 0, 0.3, ['back', 'top', 'bottom'], 1, 0.75); } if (L > 1.2) { paint(JOINT, 1); for (let y = 4.6; y < h - 2; y += 9.2) if (y > foot + 0.3) k.wall(CONC, 0, L, y - 0.035, y + 0.035, 0.006); } }
      paint(TAN, 0.98); k.box(CONC, 0, L, h - 1.6, h + 0.5, -0.3, 0.42, ['back', 'left', 'right'], 1, 0.55);
    });
    k.grime = 0.3; for (const tr of earcut(r)) k.worldPoly(CONC, tr.map(([x, z]) => [x, oy + h, z] as V3), [0, 1, 0]);
  }
  // the name, bent round the ring over 33rd and 31st Streets
  const text = 'MADISON SQUARE GARDEN CENTER', step = 1.95 / DRUM.r;
  for (const mid of [-Math.PI / 2, Math.PI / 2]) [...text].forEach((ch, i) => { if (ch === ' ') return; const a = mid - (i - (text.length - 1) / 2) * step, w = step / 2, e = (q: number): P2 => [DRUM.x + Math.cos(q) * (DRUM.r + 0.8), DRUM.z + Math.sin(q) * (DRUM.r + 0.8)], { fr, L } = t.frameFor(e(a + w), e(a - w), oy); k.f = fr; paint([0.72, 0.7, 0.64], 1); letters(k, 'globe', ch, L / 2, 43.1, 0, 2.1, 0.16, lod === 0 ? 1 : 2); });
  paint(null, 1);
}
/** shadow stand-in: a plain drum half a metre inside the lit one, its ring, the blocks as prisms */
function gardenShadow(k: Kit, oy: number, t: FacadeTools) {
  const N = 24, at = (i: number, r: number): P2 => { const a = (-i / N) * Math.PI * 2; return [DRUM.x + Math.cos(a) * r, DRUM.z + Math.sin(a) * r]; };
  for (let i = 0; i < N; i++) { const f = t.frameFor(at(i, DRUM.r - 0.8), at(i + 1, DRUM.r - 0.8), oy); k.f = f.fr; k.wall('shadow', 0, f.L, FOOT, DRUM.rim - 0.1); const p = at(i, DRUM.r - 0.8), q = at(i + 1, DRUM.r - 0.8); k.worldPoly('shadow', [[DRUM.x, oy + DRUM.roof - 3.1, DRUM.z], [p[0], oy + DRUM.roof - 0.1, p[1]], [q[0], oy + DRUM.roof - 0.1, q[1]]], [0, 1, 0]); }
  for (const [h, r] of GARDEN_BLOCKS) { r.forEach((a, i) => { const f = t.frameFor(a, r[(i + 1) % r.length], oy); if (f.L < 0.05) return; k.f = f.fr; const p = k.w(f.L / 2, 0, 0.35); if (over(p[0], p[2], r) >= h - 0.1) return; k.wall('shadow', 0, f.L, FOOT, h + 0.4, -0.12); }); for (const tr of earcut(r)) k.worldPoly('shadow', tr.map(([x, z]) => [x, oy + h - 0.06, z] as V3), [0, 1, 0]); }
}
const all: P2[] = [...GARDEN_BLOCKS.flatMap(([, r]) => r), [DRUM.x - DRUM.r, DRUM.z], [DRUM.x + DRUM.r, DRUM.z], [DRUM.x, DRUM.z - DRUM.r], [DRUM.x, DRUM.z + DRUM.r]];
export const GARDEN: BuildingSpec = {
  id: 'garden', name: 'Madison Square Garden', address: '4 Pennsylvania Plaza', gameId: 4187, bbox: [Math.min(...all.map((p) => p[0])), Math.max(...all.map((p) => p[0])), Math.min(...all.map((p) => p[1])), Math.max(...all.map((p) => p[1]))],
  ownSigns: true, floors: [{ kind: 'single', h: 42 }], cornice: { h: 0, proj: 0 }, roofH: DRUM.rim, reveal: 0, faces: [], seat: all.slice(-4), build: garden, proxy: gardenShadow,
};
