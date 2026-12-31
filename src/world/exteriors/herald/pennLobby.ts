/**
 * Two Penn Plaza's lobby on Seventh Avenue, seen through dark-framed glass between the piers: a long hall of pale travertine two storeys high, elevator banks with bronze doors, a desk,
 * a directory, benches and planters, a ceiling of lit squares; two revolving doors in the middle. That the hall was two storeys high and in the middle of the ground floor is from the
 * plan in the building's own rental brochure (Columbia, doi 10.7916/D8KD3DQZ, read by building research 1); how it was furnished: GUESS. Light baked at the vertices (stage.ts).
 */
import { LINE, PLAZA_LIVE, UP } from './pennPlaza';
import type { FacadeTools } from '../facade';
import type { Kit } from '../kit';
import { letters } from '../props';
import { Stagecraft, type V3 } from '../stage';

const TRAV: V3 = [0.62, 0.55, 0.44], TRAV2: V3 = [0.55, 0.49, 0.39], BRZ: V3 = [0.17, 0.115, 0.06], DARK: V3 = [0.05, 0.045, 0.04], FLOOR: V3 = [0.33, 0.3, 0.255], LEAF: V3 = [0.05, 0.11, 0.035], LEATHER: V3 = [0.2, 0.085, 0.04];
/** `a`, `b`: the wall's ends (it faces out along (-tz, tx)); `top`: the hall's height over the building's level */
export function pennLobby(k: Kit, oy: number, lod: 0 | 1 | 2, t: FacadeTools, a: [number, number], b: [number, number], top: number) {
  const { fr, L } = t.frameFor(a, b, oy), bays = Math.round(L / 3.1), bay = L / bays, N = Math.round(bays / 5), seg = L / N, B = -6.8, F = -0.12;
  const ground = (s: number) => { k.f = fr; const p = k.w(s, 0, PLAZA_LIVE ? LINE + 1.2 : 0.5), g = t.groundAt(p[0], p[2]); return (g === null ? 0 : g + 0.15 - oy) + (PLAZA_LIVE ? UP : 0); };
  k.f = fr; k.resetState();
  for (let q = 0; q < N; q++) {
    const s0 = q * seg, s1 = s0 + seg, c = (s0 + s1) / 2, g = Math.max(ground(s0 + 1), ground(c), ground(s1 - 1)) + 0.02, door = q === Math.floor(N / 2);
    k.f = fr; k.resetState(); k.col = [0.1, 0.09, 0.08]; k.wall('stone', s0, s1, g - 2.4, g, 0.0); k.col = null;
    k.rgb = t.shopRGB(true, 0.37, seg / 2, 13, top - g); if (lod < 2) k.rgb[0] += 2; k.uvMap = (s, y) => [s - c, y - g]; k.wall(lod === 2 ? 'shopglass' : 'clearglass', s0, s1, g, top, -0.06); k.rgb = null; k.uvMap = null; if (lod === 2) continue;
    const st = new Stagecraft(k, { s0: s0 - 3, s1: s1 + 3, y0: g, y1: top, d0: F, d1: B }), fine = lod === 0; st.fill = 0.5; for (const x of [-0.33, 0, 0.33]) for (const z of [-2, -4.8]) st.spots.push({ p: [c + x * seg, top + 0.5, z], to: [c + x * seg, g, z], e: 6 });
    const wall = (x0: number, x1: number, y0: number, y1: number, col: V3, d = B, gl = 0) => st.face([[x0, y0, d], [x1, y0, d], [x1, y1, d], [x0, y1, d]], [0, 0, 1], col, gl);
    st.sheet([s0, g, F], [seg, 0, 0], [0, 0, B - F], fine ? 10 : 5, fine ? 5 : 3, (u, v) => (Math.floor(u * 10) + Math.floor(v * 5)) % 2 ? FLOOR : [FLOOR[0] * 0.92, FLOOR[1] * 0.92, FLOOR[2] * 0.92]);
    for (let i = 0; i < 10; i++) for (let j = 0; j < 3; j++) { const v = 0.93 + ((i * 7 + j * 13 + q * 5) % 9) / 60, C = (i + j) % 2 ? TRAV : TRAV2; wall(s0 + (i * seg) / 10 + 0.012, s0 + ((i + 1) * seg) / 10 - 0.012, g + (j * (top - g)) / 3 + 0.012, g + ((j + 1) * (top - g)) / 3 - 0.012, [C[0] * v, C[1] * v, C[2] * v]); } wall(s0, s1, g, top, [0.3, 0.26, 0.2], B - 0.02);
    st.fill = 0.9; st.face([[s0, top - 0.01, B], [s1, top - 0.01, B], [s1, top - 0.01, F], [s0, top - 0.01, F]], [0, -1, 0], [0.42, 0.39, 0.33]); for (let i = 0; i < 6; i++) for (const z of [-1.7, -3.6, -5.5]) { const x = s0 + ((i + 0.5) * seg) / 6; st.face([[x - 0.55, top - 0.03, z - 0.55], [x + 0.55, top - 0.03, z - 0.55], [x + 0.55, top - 0.03, z + 0.55], [x - 0.55, top - 0.03, z + 0.55]], [0, -1, 0], [1.5, 1.35, 1.08]); } st.fill = 0.5;
    if (q === 0) st.face([[s0, g, F], [s0, g, B], [s0, top, B], [s0, top, F]], [1, 0, 0.001], TRAV2); if (q === N - 1) st.face([[s1, g, B], [s1, g, F], [s1, top, F], [s1, top, B]], [-1, 0, 0.001], TRAV2);
    if (q % 2) { // an elevator bank: a bronze reveal, two leaves, the floor number over them lit
      for (let i = 0; i < 4; i++) { const x = s0 + ((i + 0.5) * seg) / 4; wall(x - 0.82, x + 0.82, g, g + 2.55, DARK, B + 0.02); for (const e of [0, 1]) wall(x - 0.7 + e * 0.71, x - 0.01 + e * 0.71, g + 0.02, g + 2.42, BRZ, B + 0.04, 0.35); if (fine) for (const e of [-0.35, 0.35]) wall(x + e - 0.2, x + e + 0.2, g + 0.3, g + 2.15, [BRZ[0] * 1.35, BRZ[1] * 1.35, BRZ[2] * 1.35], B + 0.045, 0.4); wall(x - 0.28, x + 0.28, g + 2.66, g + 2.88, i === (q * 3) % 4 ? [1.6, 1.0, 0.35] : [0.3, 0.2, 0.09], B + 0.05); if (i < 3) wall(x + seg / 8 - 0.09, x + seg / 8 + 0.09, g + 1.05, g + 1.4, BRZ, B + 0.05); }
      st.block(c - 0.18, c + 0.18, g, g + 0.72, B + 0.35, B + 0.7, [0.42, 0.4, 0.36], 0.3); // a sand urn
    } else { // the directory, or in the middle the desk; benches and a planter toward the glass
      const w = door ? 1.3 : 1.7; wall(c - w - 0.1, c + w + 0.1, g + 1.15, g + 2.95, BRZ, B + 0.03, 0.3); wall(c - w, c + w, g + 1.25, g + 2.85, DARK, B + 0.05); if (fine) for (let i = 0; i < 3; i++) for (let j = 0; j < 11; j++) wall(c - w + 0.12 + (i * 2 * w) / 3, c - w + 0.12 + (i * 2 * w) / 3 + 0.32 + ((i * 5 + j * 7) % 6) * 0.07, g + 1.35 + j * 0.13, g + 1.39 + j * 0.13, [0.62, 0.6, 0.52], B + 0.055);
      if (door) { st.block(c - 2.1, c + 2.1, g, g + 1.08, B + 1.6, B + 2.2, [0.24, 0.13, 0.065], 0.25); st.block(c - 2.2, c + 2.2, g + 1.08, g + 1.14, B + 1.5, B + 2.32, TRAV, 0.4); st.block(c + 0.9, c + 1.3, g + 1.14, g + 1.38, B + 1.7, B + 2.0, [0.04, 0.04, 0.04]); st.block(c - 1.2, c - 0.7, g + 1.14, g + 1.17, B + 1.75, B + 2.1, [0.6, 0.57, 0.48]); }
      for (const e of [-1, 1]) { const x = c + e * seg * 0.3; st.block(x - 1.1, x + 1.1, g + 0.34, g + 0.48, -3.1, -2.45, LEATHER, 0.25); st.block(x - 0.95, x + 0.95, g, g + 0.34, -2.95, -2.6, DARK); const X = x + e * 1.75; st.block(X - 0.33, X + 0.33, g, g + 0.62, -3.1, -2.45, TRAV, 0.1); // a rubber plant: broad leaves round a stem
        const n = fine ? 26 : 12; for (let i = 0; i < n; i++) { const an = i * 2.4 + q, r = 0.12 + ((i * 0.37) % 0.34), h = g + 0.8 + (i / n) * 1.25, px = X + Math.cos(an) * r, pz = -2.78 + Math.sin(an) * r * 0.8, u = 0.13, v = 0.7 + ((i * 0.29) % 0.6); st.face([[px - u, h, pz], [px + u * 0.2, h - 0.07, pz + 0.05], [px + u, h + 0.05, pz], [px - u * 0.1, h + 0.17, pz - 0.03]], [0, 0.4, 0.9], [LEAF[0] * v, LEAF[1] * v, LEAF[2] * v]); } }
    }
    // the glass line's bronze: a post at every half bay, a rail at 2.5 m; in the middle two revolving doors between swing doors
    k.resetState(); k.col = [0.05, 0.043, 0.034]; for (let i = 0; i <= 10; i++) { const s = s0 + (i * seg) / 10; k.box('roofkit', s - 0.045, s + 0.045, g, top, -0.12, 0.02, ['back', 'top', 'bottom'], 1, 0.8); } for (const y of [g, g + 2.5, top - 0.14]) k.box('roofkit', s0, s1, y, y + 0.12, -0.12, 0.03, ['back', 'left', 'right'], 1, 0.8);
    if (door) { for (const e of [-1, 1]) { const x = c + e * bay * 0.75; k.col = [0.13, 0.09, 0.05]; k.lathe('roofkit', [x, g + 2.35, 0.12], [0, 1, 0], [[0, 0], [1.05, 0], [1.05, 0.28], [0, 0.28]], fine ? 24 : 12, [false, false]); for (let i = 0; i < 9; i++) { const an = (i * Math.PI) / 8; k.bar('roofkit', [x + Math.cos(an) * 1.02, g, 0.12 + Math.sin(an) * 1.02], [x + Math.cos(an) * 1.02, g + 2.35, 0.12 + Math.sin(an) * 1.02], i === 4 ? 0.02 : 0.05); } k.col = [0.42, 0.31, 0.14]; for (const o of [-0.5, 0.5]) k.bar('roofkit', [x + o, g + 1.05, 0.3], [x + o * 0.3, g + 1.05, 0.75], 0.035); }
      k.col = [0.5, 0.38, 0.17]; letters(k, 'roofkit', '2 PENN PLAZA', c, g + 2.78, 0.04, 0.24, 0.03, 2, 0.1); }
    k.resetState(); k.rgb = [1, seg / 2, 0.3]; k.uvMap = (s, _y, d) => [s - c, d]; t.pavePool(k, s0, s1, 0.02, 5); k.rgb = null; k.uvMap = null;
  }
  k.resetState();
}
