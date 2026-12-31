/**
 * What the street sees in an office window after dark, looking up through it: rows of fluorescent tubes under the ceiling, running back into the
 * room; a Venetian blind let down any distance, light between its slats, one end lower than the other; and on the sill or against the glass a file cabinet, stacked
 * boxes, a desk lamp, a plant, a coat on its stand. Drawn on the glass before the shader's own room, for storeys whose lit panes read as white plates.
 */
import type { Kit } from '../kit';
import { paint, rnd } from './mercys';

type V3 = [number, number, number]; type Lod = 0 | 1 | 2;
const fr = (v: number) => v - Math.floor(v);
/** seeds whose room burns tubes (nodes.ts: kind 0.66 to 0.84), but weakly: the fixtures below are the bright part, not the whole pane */
const DULL = Array.from({ length: 3999 }, (_, i) => (i + 1) / 4000).filter((s) => { const q = fr(s * 37.13), b = fr(s * 91.7); return q > 0.68 && q < 0.83 && b > 0.18 && b < 0.42; });
/** the seed for an office pane: a dull tube-lit room when lit, anything when dark */
export const officeSeed = (on: boolean) => { const v = rnd(); return on ? DULL[Math.floor(v * DULL.length)] : v; };
const SLATS: V3[] = [[0.5, 0.48, 0.4], [0.42, 0.45, 0.4], [0.55, 0.54, 0.5], [0.36, 0.32, 0.24]], DARK: V3[] = [[0.045, 0.05, 0.045], [0.07, 0.06, 0.045], [0.05, 0.05, 0.055], [0.1, 0.075, 0.05]];

export const office = (k: Kit) => (s0: number, s1: number, y0: number, y1: number, d: number, lit: boolean, _seed: number, l: Lod) => {
  const drop0 = rnd(), what = rnd(), side = rnd(), pick = rnd(), lean = rnd(), far = rnd(); if (!lit) return;
  const W = s1 - s0, H = y1 - y0, a = s0 + 0.07, b = s1 - 0.07, top = y1 - 0.07, foot = y0 + 0.06; if (W < 0.5) return;
  const quad = (m: 'globe' | 'roofkit', P: [number, number][], c: V3, z: number) => { const um = k.uvMap; k.uvMap = m === 'globe' ? () => [0, 2500] : um; paint(c, 1); k.poly(m, P.map(([s, y]): V3 => [s, y, z]), [0, 0, 1]); k.uvMap = um; };
  // the fixtures: three rows of tubes going back, each shorter, thinner and lower in the pane than the one before it
  const drop = drop0 < 0.38 ? 0 : drop0 < 0.86 ? 0.16 + (drop0 - 0.38) * 1.05 : 0.88, under = top - (top - foot) * drop, off = (side - 0.5) * W * 0.5, warm: V3 = far < 0.3 ? [1.5, 1.42, 1.12] : far < 0.8 ? [1.32, 1.5, 1.42] : [1.2, 1.42, 1.55];
  for (let i = 0; i < (l === 2 ? 1 : 3); i++) { const y = top - H * (0.1 + i * 0.11), w = W * (0.62 - i * 0.15) * 0.5, c = (a + b) / 2 + off * (1 - i * 0.35), t = 0.05 - i * 0.012, x0 = Math.max(a, c - w), x1 = Math.min(b, c + w), tilt = off * 0.12; if (x1 - x0 < 0.1 || (i === 1 && pick < 0.2) /* a dead tube */) continue;
    if (y + t < under + 0.3 * H || drop === 0) quad('globe', [[x0, y - t / 2 - tilt], [x1, y - t / 2 + tilt], [x1, y + t / 2 + tilt], [x0, y + t / 2 - tilt]], warm, d); }
  if (drop) { // the blind: its slats dark against the room, hung a little crooked
    const c = SLATS[Math.floor(pick * SLATS.length)], n = l === 2 ? 1 : Math.max(2, Math.round((top - under) / (l ? 0.17 : 0.085))), st = (top - under) / n, open = l === 2 ? 1 : 0.55 + far * 0.35, sag = (lean - 0.5) * (lean > 0.85 ? 0.3 : 0.05);
    for (let i = 0; i < n; i++) { const y = top - i * st, t = (i + 1) / n; quad('roofkit', [[a, y - st * open - sag * t], [b, y - st * open + sag * t], [b, y + sag * t], [a, y - sag * t]], [c[0] * (0.8 + 0.2 * ((i * 7) % 3) / 2), c[1] * (0.8 + 0.2 * ((i * 7) % 3) / 2), c[2] * (0.8 + 0.2 * ((i * 7) % 3) / 2)], d + 0.004); }
  }
  if (l === 2 || drop > 0.8) return;
  const c = DARK[Math.floor(lean * DARK.length)], x = a + (b - a) * (0.12 + side * 0.5), box = (p: number, q: number, h0: number, h1: number, v = 1) => quad('roofkit', [[Math.max(a, p), foot + h0], [Math.min(b, q), foot + h0], [Math.min(b, q), foot + h1], [Math.max(a, p), foot + h1]], [c[0] * v, c[1] * v, c[2] * v], d + 0.008);
  if (what < 0.26) box(x, x + W * 0.4, 0, H * (0.24 + far * 0.1)); // a file cabinet's back
  else if (what < 0.46) { box(x, x + W * 0.36, 0, H * 0.12); box(x + 0.05, x + W * 0.3, H * 0.125, H * 0.22, 1.5); if (far > 0.5) box(x - W * 0.2, x - 0.02, 0, H * 0.09, 1.3); } // boxes, ledgers
  else if (what < 0.6) { const y = H * 0.24; box(x - 0.012, x + 0.012, 0, y); quad('globe', [[x - 0.17, foot + y], [x + 0.17, foot + y], [x + 0.09, foot + y + 0.15], [x - 0.09, foot + y + 0.15]], [0.32, 0.6, 0.3], d + 0.008); } // a green-shaded lamp
  else if (what < 0.76) { box(x - 0.09, x + 0.09, 0, 0.15, 2); for (let i = 0; i < 7; i++) { const g = Math.PI * (0.12 + (0.76 * i) / 6), r = 0.24 + ((i * 0.37) % 0.2), u = x + Math.cos(g) * r, v = foot + 0.14 + Math.sin(g) * r; quad('roofkit', [[x - 0.012, foot + 0.14], [x + 0.012, foot + 0.14], [Math.min(b, Math.max(a, u)) + 0.02, v - 0.03], [Math.min(b, Math.max(a, u)) - 0.02, v]], [0.035, 0.07, 0.03], d + 0.009); } } // a plant that wants water
  else if (what < 0.86) { box(x - 0.012, x + 0.012, 0, H * 0.42); quad('roofkit', [[x - 0.17, foot + H * 0.08], [x + 0.17, foot + H * 0.08], [x + 0.11, foot + H * 0.38], [x - 0.1, foot + H * 0.39]], c, d + 0.009); } // a coat left on its stand
};
