/**
 * What one sees of the trade from the sidewalk: the windows of the first four floors over the shops. Bolts of cloth stacked with their ends out,
 * dress forms, dresses on a rail, fluorescent tubes under the ceiling, a firm's name in gold leaf, a steam pipe through the sash. Flat shapes a
 * centimetre before the drawn glass (its room is a shader), plain vertex colours in materials the fronts already draw; nothing past the near
 * versions. No lights: at night they stand dark against the lit room.
 */
import type { BuildingSpec, FaceSpec, FacadeTools } from '../facade';
import type { Kit } from '../kit';
import { line } from './signs';

type V3 = [number, number, number];
const CLOTH: V3[] = [[0.3, 0.05, 0.05], [0.42, 0.33, 0.16], [0.06, 0.11, 0.2], [0.36, 0.34, 0.29], [0.12, 0.2, 0.13], [0.4, 0.16, 0.08], [0.2, 0.08, 0.17], [0.05, 0.05, 0.055], [0.34, 0.22, 0.22], [0.16, 0.25, 0.3]];
/** seen through a dirty pane into a room far darker than the street: about half the light, half the color, and the pane's own gray over it */
const behind = (c: V3): V3 => { const g = c[0] * 0.3 + c[1] * 0.5 + c[2] * 0.2; return [0, 1, 2].map((i) => (g * 0.45 + c[i] * 0.55) * 0.5 + 0.028) as V3; };
const GOLD: V3 = [0.52, 0.37, 0.12];
interface Win { s0: number; s1: number; y0: number; y1: number }
/** the windows of one storey, as facade.ts lays them out */
function wins(spec: BuildingSpec, f: FaceSpec, L: number, k: number): Win[] {
  const q = spec.floors[k], y = spec.floors.slice(0, k).reduce((n, v) => n + v.h, 0), m = f.margin ?? 0.8, n = Math.max(1, Math.round((L - 2 * m) / (f.bay ?? 3.7))), bw = (L - 2 * m) / n, y0 = y + (q.sill ?? 0.75), y1 = y + (q.head ?? q.h - 0.7);
  return Array.from({ length: n }, (_, i) => m + (i + 0.5) * bw).flatMap((c): Win[] => { if (q.kind === 'triple') { const w = q.w ?? 0.95; return [-1, 0, 1].map((j) => ({ s0: c + j * (w + 0.12) - w / 2, s1: c + j * (w + 0.12) + w / 2, y0, y1 })); } if (q.kind === 'paired') { const w = q.w ?? 0.92; return [{ s0: c - 0.21 - w, s1: c - 0.21, y0, y1 }, { s0: c + 0.21, s1: c + 0.21 + w, y0, y1 }]; } const w = q.w ?? (q.kind === 'arched' ? 1.45 : 1.1); return [{ s0: c - w / 2, s1: c + w / 2, y0, y1: q.kind === 'arched' ? y1 - w / 2 : y1 }]; });
}
export function tradeWindows(id: string, of: BuildingSpec, firms: string[]): BuildingSpec {
  const faces = of.faces.filter((f) => f.kind === 'street' && (f.minLod ?? 0) < 2);
  return { id, name: 'trade in the windows', address: of.address, gameId: of.gameId, bbox: of.bbox, collapse: 'faces', floors: [{ kind: 'single', h: 0.1 }], cornice: { h: 0, proj: 0 }, roofH: 1, reveal: 0, faces: [], blades: [], seat: of.seat ?? of.faces.flatMap((q) => [q.a, q.b]),
    proxy: () => { /* behind glass: casts nothing */ },
    build: (k: Kit, oy: number, tier: 0 | 1 | 2, t: FacadeTools) => {
      if (tier === 2) return; const D = -of.reveal + 0.016; let named = 0; // (High hangs fewer, wider dresses)
      faces.forEach((f, fi) => {
        const { fr, L } = t.frameFor(f.a, f.b, oy); k.f = fr; const rnd = (i: number, j: number) => { const v = Math.sin((of.gameId + fi * 31) * 0.731 + i * 12.9898 + j * 78.233) * 43758.5453; return v - Math.floor(v); };
        for (let fl = 1; fl <= Math.min(tier ? 2 : 4, of.floors.length - 2); fl++) {
          const lod = tier === 0 && fl <= 2 ? 0 : 1, step = lod ? 0.17 : 0.085, most = tier ? 2 : 4; // (the finest cloth only on the two floors one can look into)
          // a floor is one shop: cutters and their bolts, a showroom with forms and rails, or an office with nothing to see
          const use = rnd(fl, 1), cutters = use < 0.42, show = tier === 0 && !cutters && use < 0.74, tubes = tier === 0 && rnd(fl, 2) < 0.75; // (forms, dresses and tubes at High: the kit's own windows have them since KIT 1.5, windowLife.ts)
          wins(of, f, L, fl).forEach((w, i) => {
            const W = w.s1 - w.s0, H = w.y1 - w.y0, c = (w.s0 + w.s1) / 2, q = rnd(fl * 40 + i, 3); if (W < 0.7) return; k.resetState();
            const quad = (a: number, b: number, y0: number, y1: number, col: V3, d = D) => { k.col = d > D + 0.0035 ? col : behind(col); k.wall('roofkit', Math.max(w.s0 + 0.05, a), Math.min(w.s1 - 0.05, b), y0, y1, d); };
            if (tubes) for (const dy of W > 1.6 && !lod ? [0.2, 0.34] : [0.24]) { const x = rnd(i, fl + 9) * 0.1; quad(w.s0 + 0.12 + x, w.s1 - 0.12, w.y1 - dy - 0.035, w.y1 - dy, [1.25, 1.35, 1.3]); /* (a tube is bright even by day) */ }
            if (q < 0.1 && firms.length && named < most && W > 0.85) { // the firm on the glass, gold leaf edged in black
              const [a, ...rest] = firms[(fl + fi + named) % firms.length].split(/ (?=\S+$)/), y = w.y0 + H * 0.3, h = Math.min(0.2, W * 0.13); if (lod === 0) { k.col = [0.03, 0.028, 0.025]; line(k, a, c + 0.008, y - 0.008, D, h, W - 0.24); } k.col = GOLD; line(k, a, c, y, D + 0.003, h, W - 0.24); if (rest.length) line(k, rest.join(' '), c, y - h * 1.15, D + 0.003, h * 0.62, W - 0.3); named++; return;
            }
            if (cutters && q < 0.6) { // bolts, ends out: hexagons in two or three rows on the sill
              const r = (lod ? 0.115 : 0.085) + rnd(i, 4) * 0.02, n = Math.floor((W - 0.16) / (2 * r)), rows = 1 + Math.floor(rnd(i, 5) * (lod ? 2 : 3));
              for (let y = 0; y < rows; y++) for (let j = 0; j < n - y; j++) { if (rnd(i * 9 + j, fl + y) < 0.12 * (y + 1)) continue; const cx = w.s0 + 0.08 + r + (j + y / 2) * 2 * r, cy = w.y0 + 0.05 + r + y * r * 1.73; { const own = Math.floor(rnd(i, fl + 31) * CLOTH.length), o = rnd(i * 7 + j, fl * 3 + y), c = CLOTH[o < 0.72 ? own : o < 0.88 ? (own + 3) % CLOTH.length : 3], v = 0.75 + rnd(j, i + y * 5) * 0.4; k.col = behind([c[0] * v, c[1] * v, c[2] * v]); } // (a cutter keeps one order's cloth together)
                k.poly('roofkit', Array.from({ length: 6 }, (_, a): V3 => [cx + Math.cos((a * Math.PI) / 3) * r * 0.96, cy + Math.sin((a * Math.PI) / 3) * r * 0.96, D]), [0, 0, 1]); if (lod === 0) quad(cx - 0.018, cx + 0.018, cy - 0.018, cy + 0.018, [0.42, 0.33, 0.2], D + 0.003); }
            } else if (show && q < 0.34) { // a dress form on its stand
              const x = c + (rnd(i, 6) - 0.5) * (W - 0.7), y = w.y0 + 0.02, P: [number, number][] = [[-0.2, 0.5], [0.2, 0.5], [0.12, 0.8], [0.17, 1.02], [0.16, 1.16], [0.05, 1.22], [0.045, 1.3], [-0.045, 1.3], [-0.05, 1.22], [-0.16, 1.16], [-0.17, 1.02], [-0.12, 0.8]]; const S = Math.min(1, (H - 0.45) / 1.3); if (S < 0.6) return;
              const col: V3 = rnd(i, 7) < 0.5 ? [0.42, 0.36, 0.27] : CLOTH[Math.floor(rnd(i, 8) * CLOTH.length)]; quad(x - 0.015, x + 0.015, y, y + 0.52 * S, [0.06, 0.05, 0.045]); k.col = behind(col); for (let a = 0; a < 5; a++) { const A = P[a + 1], B = P[a + 2], C = P[(11 - a) % 12], E = P[(12 - a) % 12]; k.poly('roofkit', [A, B, C, E].map(([u, v]): V3 => [x + u * S, y + v * S, D]), [0, 0, 1]); }
            } else if (show && q < 0.66) { // dresses on a rail
              const y1 = w.y0 + Math.min(H - 0.5, 1.45), n = Math.floor((W - 0.2) / step), one = CLOTH[Math.floor(rnd(fl, i + 11) * CLOTH.length)]; quad(w.s0, w.s1, y1 + 0.05, y1 + 0.075, [0.3, 0.3, 0.29]);
              for (let j = 0; j < n; j++) { const v = 0.75 + rnd(j, i) * 0.4, x = w.s0 + 0.1 + j * step; if (rnd(j, i + 5) < 0.12) continue; quad(x, x + step - 0.011, y1 - 0.75 - rnd(j, i + 3) * 0.3, y1 + 0.03, [one[0] * v, one[1] * v, one[2] * v]); }
            }
            if (cutters && rnd(i, fl + 20) < 0.09) { // the pressers' steam: an iron pipe through a tin pane, up the wall
              const x = w.s1 - 0.22; quad(x - 0.17, x + 0.17, w.y1 - 0.5, w.y1 - 0.12, [0.2, 0.2, 0.19], D + 0.004); k.col = [0.2, 0.19, 0.17]; k.grime = 0.9; const up = w.y1 + 1.2 + of.floors[fl].h * (1 + Math.floor(rnd(i, fl + 21) * 2)); k.box('roofkit', x - 0.05, x + 0.05, w.y1 - 0.36, w.y1 - 0.26, D, 0.2, ['back']); k.box('roofkit', x - 0.055, x + 0.055, w.y1 - 0.4, up, 0.11, 0.21, ['back', 'bottom']); k.box('roofkit', x - 0.09, x + 0.09, up, up + 0.12, 0.08, 0.24, ['back']); for (let y = w.y1 + 0.6; y < up; y += 1.6) k.box('roofkit', x - 0.1, x + 0.1, y, y + 0.05, 0, 0.215, ['back']); }
          });
        }
      });
      k.resetState();
    } };
}
