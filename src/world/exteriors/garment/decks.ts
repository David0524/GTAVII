/**
 * 9 to 19 W 35th, through to W 36th: an open concrete parking deck of 1963 (building research 1, record 837, city tax photograph of about 1982 to 1987): long open slots, dark
 * inside with strip lights, plain gray bands between them, thin posts, an upright sign PARKING; no glass, no shops, a way in for cars. Slots counted: four; the cars'
 * way in, the clearance bar and the booth are mine.
 */
import type { BuildingSpec, FaceSpec, FacadeTools } from '../facade';
import type { Kit } from '../kit';
import { line } from './signs';

type V3 = [number, number, number];
export const DECKS = 1664;
/** 57 to 63 W 35th (2742): the dark garage of seven levels beside the old bank's tower, the same kind of deck; not standing yet: engine's map has an invented loft 6 m back from the sidewalk */
export const DARK_DECK = { id: 2742, levels: 7, h: 21.3, a: [-285.9, -1002.4] as [number, number], b: [-263.5, -1002.5] as [number, number], tone: 0.42 };
export function parkingDeck(s: BuildingSpec, slots = 3, tone = 1): BuildingSpec {
  const H = s.roofH, GROUND = 2.95, N = slots, RAIL = 0.95, step = (H - GROUND) / N, IN = 5.5, streets = s.faces.filter((f) => f.kind === 'street'), ring = s.bbox;
  const conc = (k: Kit, v: number) => { k.col = [0.235 * v * tone, 0.23 * v * tone, 0.215 * v * tone]; }, len = (f: FaceSpec) => Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]);
  return { ...s, blades: [], floors: [{ kind: 'single', h: H }], cornice: { h: 0.1, proj: 0 }, crown: undefined, piers: undefined, build: (k: Kit, oy: number, lod: 0 | 1 | 2, t: FacadeTools) => {
      for (const f of streets) {
        const L = len(f), fr = t.frameFor(f.a, f.b, oy).fr, main = L > 25, foot = -0.6, gate: [number, number] = main ? [L / 2 - 4, L / 2 + 4] : [L / 2 - 2.6, L / 2 + 2.6], posts = Math.max(2, Math.round(L / 5.6)); k.f = fr; k.resetState();
        // the dark inside: a back wall, floors and ceilings that catch a little light at the edge
        k.grime = 0.55; k.col = [0.03, 0.03, 0.029]; k.wall('roofkit', 0, L, foot, H - 0.4, -IN); for (let i = 0; i <= N; i++) { const y = i ? GROUND + (i - 1) * step : 0.02; k.col = [0.085, 0.083, 0.078]; k.poly('roofkit', [[0, y + (i ? 0.02 : 0), 0], [L, y + (i ? 0.02 : 0), 0], [L, y + (i ? 0.02 : 0), -IN], [0, y + (i ? 0.02 : 0), -IN]], [0, 1, 0], [0.9, 0.9, 0.3, 0.3]); if (i) { k.col = [0.06, 0.058, 0.055]; k.poly('roofkit', [[0, y - 0.28, -IN], [L, y - 0.28, -IN], [L, y - 0.28, 0], [0, y - 0.28, 0]], [0, -1, 0], [0.25, 0.25, 0.9, 0.9]); } }
        k.col = [0.06, 0.058, 0.055]; k.poly('roofkit', [[0, H - 0.42, -IN], [L, H - 0.42, -IN], [L, H - 0.42, 0], [0, H - 0.42, 0]], [0, -1, 0], [0.25, 0.25, 0.9, 0.9]);
        for (const x of [0, L]) { k.col = [0.05, 0.049, 0.046]; k.poly('roofkit', x ? [[L, foot, 0], [L, foot, -IN], [L, H - 0.4, -IN], [L, H - 0.4, 0]] : [[0, foot, -IN], [0, foot, 0], [0, H - 0.4, 0], [0, H - 0.4, -IN]], [x ? -1 : 1, 0, 0]); }
        // the bands: floor edge and rail wall in one pour, form boards and rust runs still showing
        for (let i = 0; i < N; i++) { const y0 = GROUND + i * step - 0.32, y1 = GROUND + i * step + RAIL; k.grime = 0.8; conc(k, 0.96 + (i % 2) * 0.05); k.box('roofkit', 0, L, y0, y1, -0.22, 0.05, []); if (lod < 2) { k.col = [0.15, 0.147, 0.138]; k.grime = 0.8; k.wall('roofkit', 0, L, y0 + 0.62, y0 + 0.64, 0.053); for (let j = 1; j * 3.7 < L; j++) k.wall('roofkit', j * 3.7 - 0.012, j * 3.7 + 0.012, y0, y1, 0.053);
            for (let j = 0; j * 4.9 + 1 < L; j++) { const w = 0.5 + ((j * 7 + i * 3) % 5) * 0.14, s0 = 0.5 + j * 4.9 + ((i * 5 + j) % 4) * 0.6; if (s0 + w > L) continue; k.rgb = [0.75, w, ((i * 3 + j) * 0.37) % 1 + (j % 3 ? 0 : 8)]; k.uvMap = (x, y) => [(x - s0) / w, (y1 - y) / (y1 - y0)]; k.wall('streak', s0, s0 + w, y0, y1, 0.056); k.rgb = null; k.uvMap = null; } } }
        k.grime = 0.8; for (let i = 0; i <= posts; i++) { const x = 0.2 + ((L - 0.4) * i) / posts; if (x > gate[0] + 0.2 && x < gate[1] - 0.2) { conc(k, 0.9); k.box('roofkit', x - 0.15, x + 0.15, GROUND + RAIL, H - 0.45, -0.55, -0.24, []); continue; } conc(k, 0.9); k.box('roofkit', x - 0.17, x + 0.17, foot, H - 0.45, -0.55, -0.24, []); }
        // at the sidewalk: a waist-high wall on both sides of the way in, a bar that says how high
        conc(k, 0.9); for (const [a, b] of [[0, gate[0]], [gate[1], L]]) k.box('roofkit', a, b, foot, 1.05, -0.22, 0.05, []);
        for (const x of gate) { k.col = [0.4, 0.29, 0.03]; k.cyl('paint', x + (x < L / 2 ? 0.25 : -0.25), 0.2, -0.2, 1, 0.09, 0.09, lod === 2 ? 5 : 8); }
        if (lod < 2) { k.col = [0.4, 0.29, 0.03]; k.box('paint', gate[0] + 0.4, gate[1] - 0.4, 2.12, 2.28, 0.12, 0.2, []); k.col = [0.03, 0.03, 0.03]; line(k, main ? 'CLEARANCE 6 FT 6 · IF IT SCRAPES, STOP' : 'CLEARANCE 6 FT 6', (gate[0] + gate[1]) / 2, 2.145, 0.206, 0.11, gate[1] - gate[0] - 1.4); k.col = [0.1, 0.1, 0.1]; for (const x of [gate[0] + 0.7, gate[1] - 0.7]) k.bar('paint', [x, 2.28, 0.16], [x, 2.63, 0.04], 0.02); }
        // strip lights under every ceiling, on day and night, and the noses of cars behind the rails
        if (lod < 2) for (let i = 0; i <= N - 1; i++) { const y = GROUND + i * step - 0.36; for (let j = 0; j * 6 + 2 < L; j++) { k.col = [0.85, 0.95, 1]; const x = 2 + j * 6; if ((i * 3 + j) % 7 === 5) continue; k.box('globe', x, x + 1.3, y, y + 0.06, -2.3, -2.2, []); } }
        if (lod < 2) for (let i = 0; i < N; i++) for (let j = 0; j * 2.6 + 1.2 < L - 1; j++) { const q = (i * 11 + j * 7 + Math.round(L)) % 9; if (q > 5) continue; const x = 1.2 + j * 2.6, y = GROUND + i * step, C: V3[] = [[0.2, 0.05, 0.04], [0.3, 0.27, 0.2], [0.05, 0.08, 0.14], [0.36, 0.35, 0.32], [0.16, 0.18, 0.07], [0.22, 0.12, 0.05]]; k.col = C[q]; k.grime = 0.9; k.box('roofkit', x - 0.88, x + 0.88, y + 0.35, y + 0.98, -3.6, -0.75, ['bottom'], 0.9, 0.6); k.col = [0.05, 0.055, 0.06]; k.box('roofkit', x - 0.68, x + 0.68, y + 0.98, y + 1.38, -3.4, -2, ['bottom']); }
        // the roof deck's rail, and the sign that hangs out over the sidewalk
        conc(k, 1.02); k.box('roofkit', 0, L, H - 0.45, H + 0.55, -0.22, 0.05, []);
        { const x = main ? gate[1] + 1.6 : 1.4, h = 5.9, y0 = GROUND + 0.6, T = 'PARKING'; k.col = [0.5, 0.48, 0.41]; k.grime = 0.85; k.box('roofkit', x - 0.12, x + 0.12, y0, y0 + h, 0.3, 1.35, [], 0.95, 0.8); if (lod < 2) { k.col = [0.27, 0.035, 0.028]; [...T].forEach((c, i) => { for (const side of [1, -1]) { const from: V3 = [x + side * 0.125, 0, 0.825]; k.f = side > 0 ? { ...fr, ...turn(t, f, x + 0.125, 1.35, true, oy) } : { ...fr, ...turn(t, f, x - 0.125, 0.3, false, oy) }; void from; line(k, c, 0.525, y0 + h - 0.2 - (i + 1) * 0.79, 0, 0.66, 0.85); } }); k.f = fr; k.col = [0.1, 0.1, 0.1]; for (const y of [y0 + 0.5, y0 + h - 0.5]) k.bar('iron', [x, y, 0], [x, y, 0.35], 0.07); } }
        k.resetState();
      }
      // the roof deck, and the sides where they stand free
      const [x0, x1, z0, z1] = ring; k.grime = 0.75; k.col = [0.15, 0.147, 0.14]; const e = 0.3, y = oy + H - 0.4, xm = Math.min(...streets.flatMap((f) => f.a.length ? [f.a[0], f.b[0]] : [])); void xm; k.worldPoly('roofkit', [[x0 + e, y, z1 - e], [x1 - e, y, z1 - e], [x1 - e, y, (z0 + z1) / 2], [x0 + e, y, (z0 + z1) / 2]], [0, 1, 0]);
      const back = streets.find((f) => len(f) < 25); if (back) { const a = Math.min(back.a[0], back.b[0]), b = Math.max(back.a[0], back.b[0]); k.worldPoly('roofkit', [[a + e, y, (z0 + z1) / 2], [b - e, y, (z0 + z1) / 2], [b - e, y, z0 + e], [a + e, y, z0 + e]], [0, 1, 0]); }
      k.col = null; for (const w of s.lots ?? []) { const L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]); if (L < 1) continue; k.f = t.frameFor(w.a, w.b, oy).fr; k.grime = 0.8; conc(k, 0.85); k.wall('roofkit', 0, L, w.from ? w.from - 0.5 : -0.6, H + 0.55, 0); } k.resetState();
    } };
}
/** the frame of a sign's side: s runs away from the wall or back to it, d out of the sign's face */
function turn(t: FacadeTools, f: FaceSpec, s: number, out: number, plus: boolean, oy: number) {
  const L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]), T = [(f.b[0] - f.a[0]) / L, (f.b[1] - f.a[1]) / L], N = [-T[1], T[0]], p: [number, number] = [f.a[0] + T[0] * s + N[0] * out, f.a[1] + T[1] * s + N[1] * out], q: [number, number] = plus ? [p[0] - N[0], p[1] - N[1]] : [p[0] + N[0], p[1] + N[1]];
  return t.frameFor(p, q, oy).fr;
}
