/**
 * The plywood fence round a building site: 4 by 8 foot sheets on posts, painted one color by the contractor, a sheet replaced here and there and left raw,
 * POST NO BILLS stenciled on it and bills pasted over that, square peepholes at two heights, a double truck gate with a chain, a watchman's shack that looks
 * over the top, and lanterns' brackets at the corners. Pure data in world meters: `siteFence(k, site, ground)` fills a Kit; `fenceWalls(site)` is what stops
 * people and cars. Made for the Fashion Institute's three sites of summer 1974 (docs/research/buildings 776, 777: from records, no photograph of this fence).
 */
import type { Kit } from '../exteriors/kit';
import { frame } from '../exteriors/kit';
import { pasted } from '../exteriors/props';
import { ABC } from './cartonKit';

type P = [number, number]; type V3 = [number, number, number];
export interface Site { id: string; /** the fence as one walks round it with the site on the left hand (so that its letters read from the street) */ line: P[]; paint: V3; seed: number;
  /** meters along the line to the middle of the truck gate */ gate: number; /** meters along the line to the shack behind the fence */ shack?: number; /** stretches where bills are pasted, from and to along the line */ bills?: [number, number][] }
export const SHEET = 1.22, TALL = 2.44, GATE = 4.88;
const rnd = (s: number, i: number) => { const v = Math.sin((s + 1) * 12.9898 + i * 78.233) * 43758.5453; return v - Math.floor(v); };

/** the straight runs of the line, with their distance along it */
export function runs(line: P[]): { a: P; t: P; n: P; from: number; len: number }[] {
  let from = 0; return line.slice(1).map((b, i) => { const a = line[i], len = Math.hypot(b[0] - a[0], b[1] - a[1]), t: P = [(b[0] - a[0]) / len, (b[1] - a[1]) / len], r = { a, t, n: [-t[1], t[0]] as P, from, len }; from += len; return r; });
}
/** what the fence is made of, meter by meter: sheets, and the gate's gap (shut: it stops people as well) */
export function sheets(site: Site): { run: number; s0: number; s1: number; at: number; gate: boolean }[] {
  const out: { run: number; s0: number; s1: number; at: number; gate: boolean }[] = [];
  runs(site.line).forEach((r, run) => {
    const g = site.gate - r.from, has = g - GATE / 2 > 0.5 && g + GATE / 2 < r.len - 0.5, fill = (a: number, b: number) => { const n = Math.max(1, Math.round((b - a) / SHEET)), w = (b - a) / n; for (let i = 0; i < n; i++) out.push({ run, s0: a + i * w, s1: a + (i + 1) * w, at: r.from + a + (i + 0.5) * w, gate: false }); };
    if (has) { fill(0, g - GATE / 2); out.push({ run, s0: g - GATE / 2, s1: g + GATE / 2, at: site.gate, gate: true }); fill(g + GATE / 2, r.len); } else fill(0, r.len);
  });
  return out;
}
export const fenceWalls = (site: Site): { x: number; z: number; ux: number; uz: number; half: number }[] => runs(site.line).map((r) => ({ x: r.a[0] + (r.t[0] * r.len) / 2, z: r.a[1] + (r.t[1] * r.len) / 2, ux: r.t[0], uz: r.t[1], half: r.len / 2 }));

/** letters of the stencil, `h` high, their middle at s, foot at y */
function stencil(k: Kit, text: string, s: number, y: number, h: number, d: number, rgb: V3) {
  k.col = rgb; k.grime = 1; const a = h * 0.8, x0 = s - (text.length * a) / 2;
  [...text].forEach((ch, n) => (ABC[ch] ?? '').split(' ').filter(Boolean).forEach((g) => { const [ax, ay, bx, by] = [...g].map(Number), X = (q: number) => x0 + n * a + (q / 4) * h * 0.58, Y = (q: number) => y + (q / 6) * h, dx = X(bx) - X(ax), dy = Y(by) - Y(ay), l = Math.hypot(dx, dy) || 1, w = h * 0.085, px = (-dy / l) * w, py = (dx / l) * w, ex = (dx / l) * w * 0.35, ey = (dy / l) * w * 0.35;
    k.poly('roofkit', [[X(ax) + ex - px, Y(ay) + ey - py, d], [X(bx) - ex - px, Y(by) - ey - py, d], [X(bx) - ex + px, Y(by) - ey + py, d], [X(ax) + ex + px, Y(ay) + ey + py, d]], [0, 0, 1]); }));
}
const RAW: V3 = [0.3, 0.225, 0.14], STUD: V3 = [0.27, 0.2, 0.125];
/** `near`: with posts, peepholes' frames, stencil and bills; without: the plain skin for the distance */
export function siteFence(k: Kit, site: Site, ground: (x: number, z: number) => number, near = true) {
  const R = runs(site.line), r = (i: number) => rnd(site.seed, i);
  sheets(site).forEach((q, i) => {
    const run = R[q.run], w = q.s1 - q.s0, m = (q.s0 + q.s1) / 2, x = run.a[0] + run.t[0] * m, z = run.a[1] + run.t[1] * m, y = ground(x, z);
    k.f = frame(x, y, z, run.t[0], run.t[1], run.n[0], run.n[1]); k.rgb = null; k.uvMap = null;
    const raw = r(i * 7) < 0.09, fade = 0.82 + r(i * 7 + 1) * 0.3, C = (raw ? RAW : site.paint).map((v) => v * fade) as V3, h = TALL - 0.02 + (r(i * 7 + 2) - 0.5) * 0.05, lift = 0.01 + r(i * 7 + 3) * 0.03, e = w / 2 - 0.004;
    if (q.gate) { // two leaves of plywood on a frame of two by fours, a chain between them
      for (const sd of [-1, 1]) { const s0 = sd < 0 ? -e : 0.03, s1 = sd < 0 ? -0.03 : e; k.col = C; k.grime = 1; k.box('woodpaint', s0, s1, 0.09, h - 0.12, -0.02, 0, [], 1, 0.62);
        if (near) { k.col = STUD.map((v, n) => v * 0.6 + C[n] * 0.4) as V3; for (const yy of [0.16, h / 2 - 0.05, h - 0.29]) k.box('woodpaint', s0, s1, yy, yy + 0.09, 0, 0.04, ['back'], 1, 0.8); k.bar('woodpaint', [sd < 0 ? s0 : s1, 0.25, 0.02], [sd < 0 ? s1 : s0, h / 2 - 0.05, 0.02], 0.045);
          k.col = [0.05, 0.05, 0.05]; for (const yy of [0.3, h - 0.4]) k.box('paint', sd < 0 ? s0 - 0.03 : s1 - 0.35, sd < 0 ? s0 + 0.35 : s1 + 0.03, yy, yy + 0.05, 0.04, 0.05, ['back']); } }
      if (near) { k.col = [0.2, 0.2, 0.2]; k.lathe('paint', [0, 1.12, 0.055], [1, 0, 0], [[0.012, -0.16], [0.02, -0.05], [0.02, 0.05], [0.012, 0.16]], 6); k.col = [0.33, 0.26, 0.1]; k.box('paint', -0.03, 0.03, 1.02, 1.09, 0.045, 0.075, []); stencil(k, 'NO PARKING', -GATE / 4, 1.5, 0.17, 0.004, [0.42, 0.4, 0.36]); stencil(k, 'NO PARKING', GATE / 4, 1.5, 0.17, 0.004, [0.42, 0.4, 0.36]);
        for (const s of [-w / 2 - 0.02, w / 2 + 0.02]) { k.col = STUD; k.box('woodpaint', s - 0.07, s + 0.07, 0, TALL + 0.35, -0.14, 0, [], 1, 0.7); } }
      return;
    }
    // the sheet: a peephole is a real hole, with the sheet built round it
    const hole = near && r(i * 7 + 4) < 0.13, hy = r(i * 7 + 5) < 0.3 ? 1.0 : 1.5, hx = (r(i * 7 + 6) - 0.5) * 0.4, hs = 0.09; k.col = C; k.grime = 1;
    const face = (s0: number, s1: number, y0: number, y1: number) => { const g = (v: number) => 0.58 + 0.42 * Math.min(1, v / 0.45); for (const [d, n] of [[0, 1], [-0.016, -1]] as const) k.poly('woodpaint', n > 0 ? [[s0, y0, d], [s1, y0, d], [s1, y1, d], [s0, y1, d]] : [[s1, y0, d], [s0, y0, d], [s0, y1, d], [s1, y1, d]], [0, 0, n], n > 0 ? [g(y0), g(y0), g(y1), g(y1)] : [0.7, 0.7, 0.9, 0.9]); };
    face(-e, e, lift, 0.45); // the splashed foot
    if (hole) { face(-e, e, 0.45, hy - hs); face(-e, hx - hs, hy - hs, hy + hs); face(hx + hs, e, hy - hs, hy + hs); face(-e, e, hy + hs, h);
      k.col = STUD; for (const [a, b, c, d] of [[-hs - 0.035, hs + 0.035, hs, hs + 0.035], [-hs - 0.035, hs + 0.035, -hs - 0.035, -hs], [-hs - 0.035, -hs, -hs, hs], [hs, hs + 0.035, -hs, hs]]) k.box('woodpaint', hx + a, hx + b, hy + c, hy + d, -0.016, 0.012, ['back']); } else face(-e, e, 0.45, h);
    if (!near) return;
    k.col = STUD; k.poly('woodpaint', [[-e, h, 0], [e, h, 0], [e, h, -0.016], [-e, h, -0.016]], [0, 1, 0]); // the cut edge
    k.box('woodpaint', -w / 2 - 0.045, -w / 2 + 0.045, 0, h - 0.05, -0.106, -0.017, ['front'], 0.9, 0.6); for (const yy of [0.35, h - 0.45]) k.box('woodpaint', -w / 2, w / 2, yy, yy + 0.09, -0.055, -0.017, ['front'], 0.9, 0.9); // posts and rails, seen from inside and through the holes
    if (i % 2) k.bar('woodpaint', [-w / 2, h - 0.5, -0.1], [-w / 2, 0.03, -1.15], 0.045); // a brace to the ground
    const pasteHere = site.bills?.some(([a, b]) => q.at > a && q.at < b);
    if (!raw && !hole && i % 5 === 2) { stencil(k, 'POST NO', 0, 1.72, 0.14, 0.004, [0.44, 0.42, 0.38]); stencil(k, 'BILLS', 0, 1.5, 0.14, 0.004, [0.44, 0.42, 0.38]); }
    if (pasteHere && !hole && r(i * 7 + 8) < 0.8) { const f = k.f; pasted(k, (s, yy, off) => [s, yy, 0.005 + off], [0, 0, 1], w, r(i * 7 + 9) < 0.5 ? 3 : 6, site.seed * 31 + i); k.f = f; }
  });
  if (site.shack !== undefined) { // plywood too, tar paper on the roof, a window over the fence and a bulb
    const run = R.find((q) => site.shack! >= q.from && site.shack! < q.from + q.len)!, s = site.shack - run.from, x = run.a[0] + run.t[0] * s, z = run.a[1] + run.t[1] * s; k.f = frame(x, ground(x, z), z, run.t[0], run.t[1], run.n[0], run.n[1]);
    k.col = RAW; k.grime = 1; const w = 0.95, d0 = -2.35, d1 = -0.45, f = 0.75, h0 = 3.2, h1 = 3.4;
    k.box('woodpaint', -w, w, f, h0, d0, d1, ['top', 'bottom'], 1, 0.8); if (near) { k.col = STUD; for (const a of [-w + 0.05, w - 0.05]) for (const d of [d0 + 0.05, d1 - 0.05]) k.box('woodpaint', a - 0.05, a + 0.05, 0, f, d - 0.05, d + 0.05, ['top']); }
    k.col = [0.045, 0.045, 0.05]; k.poly('roofkit', [[-w - 0.12, h0, d0 - 0.12], [-w - 0.12, h1, d1 + 0.15], [w + 0.12, h1, d1 + 0.15], [w + 0.12, h0, d0 - 0.12]], [0, 0.99, -0.1]); k.poly('roofkit', [[-w - 0.12, h1 - 0.07, d1 + 0.15], [w + 0.12, h1 - 0.07, d1 + 0.15], [w + 0.12, h1, d1 + 0.15], [-w - 0.12, h1, d1 + 0.15]], [0, 0, 1]);
    k.poly('woodpaint', [[-w, h0, d1], [w, h0, d1], [w, h1 - 0.06, d1], [-w, h1 - 0.06, d1]], [0, 0, 1]);
    if (near) { k.col = [0.03, 0.035, 0.04]; k.poly('roofkit', [[-0.45, 2.52, d1 + 0.006], [0.45, 2.52, d1 + 0.006], [0.45, 3.08, d1 + 0.006], [-0.45, 3.08, d1 + 0.006]], [0, 0, 1]); k.col = [0.4, 0.38, 0.33]; for (const [a, b, c, d] of [[-0.5, 0.5, 2.46, 2.52], [-0.5, 0.5, 3.08, 3.14], [-0.5, -0.44, 2.52, 3.08], [0.44, 0.5, 2.52, 3.08], [-0.02, 0.02, 2.52, 3.08]]) k.box('woodpaint', a, b, c, d, d1, d1 + 0.03, ['back']); }
  }
  k.resetState();
}

const green: V3 = [0.062, 0.1, 0.075], blue: V3 = [0.075, 0.11, 0.15], gray: V3 = [0.19, 0.19, 0.18];
/** The Fashion Institute, summer 1974: 340 Eighth Avenue, 282 and 300 Seventh Avenue. Not in the game yet: they come with engine's cut of today's buildings */
export const FIT_SITES: Site[] = [ // 0.2 m out from the lots, so that the sidewalk keeps its width
  { id: 'fit_eighth', seed: 3, paint: green, line: [[-753.8, -421.2], [-860.2, -421.2], [-860.2, -365.8], [-753.8, -365.8]], gate: 46, shack: 40, bills: [[108, 160]] },
  { id: 'fit_seventh_s', seed: 8, paint: blue, line: [[-660, -281.8], [-618.8, -281.8], [-618.8, -352]], gate: 21, shack: 14, bills: [[43, 108]] },
  { id: 'fit_seventh_n', seed: 14, paint: gray, line: [[-698, -351.8], [-618.8, -351.8], [-618.8, -421.2], [-698, -421.2]], gate: 197, shack: 189, bills: [[82, 146]] },
];
