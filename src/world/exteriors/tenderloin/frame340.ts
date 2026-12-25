/** 340 Eighth Avenue, the Fashion Institute's new block (map 3054), half built in summer 1974: the concrete frame stands at full height, its upper floors open to the sky; light stone slabs have climbed to
 *  about half, window openings without glass in rows of seven, two wide dark openings at the ground, hanging platforms where the stone stops, and a covered shed over the sidewalk, bills all round.
 *  After a photograph in the college's magazine found by building research 2 (block 777; looked at in words only, never copied); its date is not exact: confidence C. A work light or two at dusk. */
import type { BuildingSpec, FaceSpec, FacadeTools, Hole } from '../facade';
import type { Kit } from '../kit';
import { earclip } from '../mass';
import { bill } from './eyeLevel';

type P2 = [number, number]; type V3 = [number, number, number];
/** the lot, in the order in which each wall looks outward */
const RING: P2[] = [[-859.86, -421.04], [-859.65, -365.55], [-824.22, -365.58], [-824.26, -377.35], [-799.68, -377.37], [-799.63, -365.61], [-757.33, -365.64], [-757.35, -369.62], [-754.15, -369.62], [-754.26, -398.68], [-757.19, -398.67], [-757.21, -402.81], [-799.86, -402.78], [-799.93, -421.07], [-845.85, -421.05]];
const H = 42.3, N = 10, F = H / N, CONC: V3 = [0.27, 0.26, 0.24], RAW: V3 = [0.2, 0.195, 0.185], STONE: V3 = [0.46, 0.44, 0.39], PLY: V3 = [0.2, 0.135, 0.075], IRON: V3 = [0.16, 0.075, 0.04];
/** the walls on a street: Eighth, W 27th's two, W 28th */
const STREET = [0, 1, 5, 13];
const rnd = (a: number, b = 0) => { const v = Math.sin(a * 12.9898 + b * 78.233 + 3.1) * 43758.5453; return v - Math.floor(v); };
const wall = (i: number) => [RING[i], RING[(i + 1) % RING.length]] as const;
function frame(k: Kit, oy: number, lod: 0 | 1 | 2, t: FacadeTools) {
  k.resetState();
  // floor plates: top, underside and edge
  const tri = earclip(RING);
  for (let f = 1; f <= N; f++) { const y = oy + f * F; for (const g of tri) { const p = g.map((i): V3 => [RING[i][0], y, RING[i][1]]), up = (p[1][2] - p[0][2]) * (p[2][0] - p[0][0]) - (p[1][0] - p[0][0]) * (p[2][2] - p[0][2]) > 0, T = up ? p : [p[0], p[2], p[1]]; k.rgb = f === N ? RAW : [0.15, 0.145, 0.135]; k.worldPoly('roofkit', T, [0, 1, 0]); k.rgb = [0.13, 0.125, 0.115]; k.worldPoly('roofkit', [T[0], T[2], T[1]].map((q): V3 => [q[0], y - 0.32, q[2]]), [0, -1, 0]); } }
  k.rgb = null;
  RING.forEach((_, i) => { const [a, b] = wall(i), { fr, L } = t.frameFor(a, b, oy); k.f = fr; k.grime = 0.9;
    for (let f = 1; f <= N; f++) { const v = 0.86 + 0.2 * rnd(i, f); k.col = [CONC[0] * v, CONC[1] * v, CONC[2] * v]; k.wall('roofkit', 0, L, f * F - 0.33, f * F, 0.002); }
    // columns a step back from the edge
    const n = Math.max(1, Math.round(L / 6.8)); for (let c = 0; c <= n; c++) { const s = Math.min(L - 0.9, Math.max(0.9, (L * c) / n)), v = 0.8 + 0.25 * rnd(i, c + 40); k.col = [CONC[0] * v, CONC[1] * v, CONC[2] * v]; k.box('roofkit', s - 0.36, s + 0.36, -0.5, H - 0.1, -1.25, -0.55, ['bottom', 'top', ...(lod === 2 ? ['back'] : [])], 0.95, 0.75); }
    // starter bars and safety rail on the roof
    if (lod < 2) { k.col = IRON; for (let c = 0; c <= n; c++) { const s = Math.min(L - 0.9, Math.max(0.9, (L * c) / n)); for (const e of [-0.22, 0.22]) k.box('paint', s + e - 0.02, s + e + 0.02, H, H + 1.1 + 0.3 * rnd(c, i), -0.92, -0.88, ['bottom']); } k.col = [0.34, 0.24, 0.12]; k.box('paint', 0, L, H + 0.98, H + 1.06, -0.25, -0.2, []); } });
  // inside: columns on a grid, two shafts of rough concrete for the stairs and elevators: they give the open floors their depth
  { k.f = { ox: 0, oy, oz: 0, tx: 1, tz: 0, nx: 0, nz: 1 }; k.grime = 0.8; k.col = RAW; for (const [x0, x1, z0, z1] of [[-838, -826, -400, -388], [-790, -780, -392, -380]]) k.box('roofkit', x0, x1, -0.5, H + 3.4, z0, z1, ['bottom']);
    if (lod < 2) for (let x = -851; x < -760; x += 8.6) for (const z of [-410, -396, -386, -374]) { if (x > -801 && z < -402 || (x > -826 && x < -798 && z > -378)) continue; k.box('roofkit', x - 0.33, x + 0.33, 0, H - 0.3, z - 0.33, z + 0.33, ['top', 'bottom']); } }
  // ---- the stone: slabs up to the fifth floor, in places the sixth; openings in sevens, no glass
  for (const i of STREET) { const [a, b] = wall(i), { fr, L } = t.frameFor(a, b, oy), bay = L / Math.max(1, Math.round(L / 13.8)), m = Math.round(L / bay); k.f = fr;
    for (let q = 0; q < m; q++) { const s0 = q * bay, s1 = s0 + bay, top = 5 + (rnd(i, q) < 0.4 ? 1 : 0) - (rnd(i, q + 9) < 0.18 ? 1 : 0);
      for (let f = 1; f < top; f++) { const y0 = f * F, w = (bay - 1.2) / 7, holes: Hole[] = Array.from({ length: 7 }, (_, j) => ({ s0: s0 + 0.6 + j * w + 0.28, s1: s0 + 0.6 + (j + 1) * w - 0.28, y0: y0 + 0.95, y1: y0 + 3.2, arch: false })), v = 0.93 + 0.12 * rnd(q + i * 7, f); k.grime = 1; k.col = [STONE[0] * v, STONE[1] * v, STONE[2] * v]; t.wallWithHoles(k, 'roofkit', s0, s1, y0, y0 + F, holes, 0.16);
        if (lod < 2) { for (const h of holes) { k.col = [STONE[0] * 0.75, STONE[1] * 0.75, STONE[2] * 0.75]; for (const [x, nx] of [[h.s0, 1], [h.s1, -1]]) k.poly('roofkit', nx > 0 ? [[x, h.y0, 0.16], [x, h.y0, -0.12], [x, h.y1, -0.12], [x, h.y1, 0.16]] : [[x, h.y0, -0.12], [x, h.y0, 0.16], [x, h.y1, 0.16], [x, h.y1, -0.12]], [nx, 0, 0]); k.poly('roofkit', [[h.s0, h.y0, -0.12], [h.s0, h.y0, 0.16], [h.s1, h.y0, 0.16], [h.s1, h.y0, -0.12]], [0, 1, 0]); } k.col = [0.1, 0.095, 0.085]; for (const s of [s0 + 0.012, (s0 + s1) / 2]) k.wall('roofkit', s - 0.012, s + 0.012, y0, y0 + F, 0.163); k.wall('roofkit', s0, s1, y0 - 0.012, y0 + 0.012, 0.163); } }
      // a platform hung on cables where the slabs stop
      if (rnd(i, q + 21) < 0.62) { const y = top * F - 1.1, p0 = s0 + 0.7 + rnd(q, 3) * 2, p1 = p0 + 7.5; if (p1 < L) { k.grime = 0.9; k.col = PLY; k.box('paint', p0, p1, y, y + 0.1, 0.35, 1.25, []); k.col = [0.42, 0.29, 0.05]; for (const h of [0.55, 1.05]) k.box('paint', p0, p1, y + h, y + h + 0.05, 1.2, 1.25, []); for (const s of [p0, (p0 + p1) / 2, p1]) k.box('paint', s - 0.03, s + 0.03, y, y + 1.1, 1.19, 1.25, []); k.col = [0.05, 0.05, 0.05]; if (lod < 2) for (const s of [p0 + 0.3, p1 - 0.3]) k.bar('paint', [s, y + 1, 0.8], [s, H - 0.2, 0.5], 0.03); } } }
    // ---- the ground: plywood on the building line, two wide dark openings for the trucks on Eighth, the shed over the walk
    const gates = i === 0 ? [[14, 20.5], [33, 39.5]] : [], solid: [number, number][] = []; let s = 0; for (const [g0, g1] of gates) { solid.push([s, g0]); s = g1; } solid.push([s, L]);
    for (const [p, q] of solid) for (let x = p; x < q - 0.01; x += 2.44) { const v = 0.75 + 0.45 * rnd(x, i); k.col = [PLY[0] * v, PLY[1] * v, PLY[2] * v]; k.grime = 1; k.wall('roofkit', x, Math.min(q, x + 2.42), -0.6, 2.5, 0.2, [0.7, 0.7, 1, 1]); if (lod < 2 && rnd(x, i + 5) < 0.75) for (let c = 0; c < 3; c++) if (rnd(x + c, i + 8) < 0.8 && x + 0.5 + c * 0.72 < q - 0.4) bill(k, x + 0.5 + c * 0.72, 0.85 + 0.12 * rnd(x, c), 0.58, 0.84, 0.21, rnd(x * 1.7 + c, i), lod, rnd(Math.floor(x / 5), i)); }
    k.col = [0.045, 0.06, 0.05]; k.grime = 0.9; k.box('paint', 0, L, 2.62, 2.86, 0.1, 2.5, []); k.col = [0.06, 0.12, 0.09]; k.box('paint', 0, L, 2.86, 3.75, 2.42, 2.48, ['bottom']);
    const n = Math.max(1, Math.round(L / 3.1)); k.col = [0.1, 0.1, 0.095]; for (let c = 0; c <= n; c++) { const x = Math.min(L - 0.1, Math.max(0.1, (L * c) / n)); k.box('paint', x - 0.05, x + 0.05, -0.8, 2.62, 2.3, 2.4, ['top', 'bottom']); if (lod < 2 && c < n && c % 2 === 0) k.bar('paint', [x, 1.5, 2.35], [x + L / n, 2.6, 2.35], 0.05); }
    // bulbs in cages under the shed
    k.uvMap = null; for (let c = 1; c < n; c += 3) { const x = (L * (c + 0.5)) / n; k.col = [0.9, 0.66, 0.38]; k.box('globe', x - 0.06, x + 0.06, 2.42, 2.56, 1.2, 1.32, []); }
  }
  // two work lights left burning high in the open floors
  { const { fr } = t.frameFor(RING[0], RING[1], oy); k.f = fr; for (const [s, f] of [[17, 8], [46, 6]]) { k.col = [1.5, 1.2, 0.8]; k.box('globe', s - 0.14, s + 0.14, f * F + 2.5, f * F + 2.75, -2.2, -1.9, []); } }
  k.resetState();
}
const xs = RING.map((p) => p[0]), zs = RING.map((p) => p[1]);
export const FRAME340: BuildingSpec = { id: 'tl_frame340', name: '340 Eighth Avenue, under construction', address: '340 8 AVENUE', gameId: 3054, bbox: [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)], floors: [{ kind: 'single', h: 0.1 }], cornice: { h: 0, proj: 0 }, roofH: H, reveal: 0, blades: [], ownSigns: true, ownFar: true, seat: RING,
  cut: { ring: [...RING].reverse().flat(), h: H }, collapse: 'faces', faces: STREET.map((i): FaceSpec => ({ a: wall(i)[0], b: wall(i)[1], kind: 'street' })), build: (k, oy, lod, t, part) => { if (part !== 'flood') frame(k, oy, part ? 2 : lod, t); },
  proxy: (k, oy, t) => { RING.forEach((_, i) => { const { fr, L } = t.frameFor(wall(i)[0], wall(i)[1], oy); k.f = fr; const st = STREET.includes(i); for (let f = 1; f <= N; f++) k.box('shadow', 0, L, f * F - 0.33, f * F, -3, 0, []); if (st) k.wall('shadow', 0, L, F, 5 * F, 0.05); for (let s = 0.9; s < L; s += 6.8) k.box('shadow', s - 0.36, s + 0.36, 0, H, -1.25, -0.55, ['top', 'bottom']); }); },
};
