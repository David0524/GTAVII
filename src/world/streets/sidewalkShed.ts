/**
 * The covered sidewalk round a building under construction, after the photograph of the Fashion Institute's student center going up at Eighth Avenue and W 28th
 * (hue.fitnyc.edu, "In the Beginning", picture 4; for shape only): steel posts at the curb side with a rail and diagonals, a timber deck, a plywood parapet on its
 * edge, a fluorescent tube under every bay, the lot's plywood wall behind full of posters pasted in rows of the same one, stacked lumber on the deck of the side
 * street and one bay raised for trucks. Pure data in world meters. `shedPosts(shed)` is what people walk round.
 */
import { frame, type Kit } from '../exteriors/kit';
import { runs, SHEET } from './siteFence';
import { glowTube } from './standLamp';

/** v of a piece the tubes light by `k` (plywood.ts reads it) */
const lit = (v: number, k: number): number => v + 100 * Math.round(Math.min(0.99, Math.max(0, k)) * 100);

type P = [number, number]; type V3 = [number, number, number];
export interface Shed { id: string; seed: number; /** the lot's wall line, the site on the left hand */ line: P[]; /** how far the roof reaches from it, m, run by run */ depth: number[]; /** the run whose roof turns the corners */ main: number;
  /** meters along the main run to the middle of the raised bay */ gate?: number; /** runs with lumber on the roof and ragged boards instead of a whole parapet */ rough: number[]; paint: V3; parapet: V3 }
export const DECK = 2.75, BAY = 2.6, RAISED = 4.4, GATE = 5.2, PARAPET = 1.22;
const rnd = (s: number, i: number) => { const v = Math.sin((s + 1) * 12.9898 + i * 78.233) * 43758.5453; return v - Math.floor(v); };
const STEEL: V3 = [0.06, 0.055, 0.05], TIMBER: V3 = [0.24, 0.18, 0.11], RAW: V3 = [0.36, 0.28, 0.175];

/** each run's roof: from, to along the run (corners belong to the main one), cut into bays */
export function bays(q: Shed): { run: number; s0: number; s1: number; high: boolean }[] {
  const out: { run: number; s0: number; s1: number; high: boolean }[] = [];
  runs(q.line).forEach((r, run) => {
    const a = run === q.main && run > 0 ? -q.depth[run - 1] : 0, b = r.len + (run === q.main && run < q.depth.length - 1 ? q.depth[run + 1] : 0), cut = (u: number, v: number) => { const n = Math.max(1, Math.round((v - u) / BAY)); for (let i = 0; i < n; i++) out.push({ run, s0: u + ((v - u) * i) / n, s1: u + ((v - u) * (i + 1)) / n, high: false }); };
    if (run === q.main && q.gate !== undefined) { cut(a, q.gate - GATE / 2); out.push({ run, s0: q.gate - GATE / 2, s1: q.gate + GATE / 2, high: true }); cut(q.gate + GATE / 2, b); } else cut(a, b);
  });
  return out;
}
export function shedPosts(q: Shed): { x: number; z: number; r: number }[] {
  const R = runs(q.line), out: { x: number; z: number; r: number }[] = [], put = (run: number, s: number, d: number) => { const r = R[run], x = r.a[0] + r.t[0] * s + r.n[0] * d, z = r.a[1] + r.t[1] * s + r.n[1] * d; if (!out.some((o) => Math.hypot(o.x - x, o.z - z) < 0.3)) out.push({ x, z, r: 0.09 }); };
  for (const b of bays(q)) for (const s of [b.s0 + 0.06, b.s1 - 0.06]) put(b.run, s, q.depth[b.run] - 0.12);
  return out;
}
/** what lights the walk under the roof after dark: every third bay's tubes as one lamp, `up` over the sidewalk */
export function shedLamps(q: Shed): { x: number; z: number; up: number }[] {
  const R = runs(q.line); return bays(q).filter((b, i) => i % 3 === 1 || b.high).map((b) => { const r = R[b.run], s = (b.s0 + b.s1) / 2, d = q.depth[b.run] - 0.5; return { x: r.a[0] + r.t[0] * s + r.n[0] * d, z: r.a[1] + r.t[1] * s + r.n[1] * d, up: (b.high ? RAISED : DECK) - 0.15 }; });
}
/** the atlas's bills that a sticker pastes by the row; the one after them is a neighbor's note for a lost cat: one small sheet at a time */
const EVENTS = 5;
/** `near`: with braces, joists, posters and tubes; without: posts, roof, parapet and wall */
export function sidewalkShed(k: Kit, q: Shed, ground: (x: number, z: number) => number, near = true) {
  const R = runs(q.line);
  const at = (run: number, s: number) => { const r = R[run], d = q.depth[run], x = r.a[0] + r.t[0] * s + r.n[0] * d * 0.5, z = r.a[1] + r.t[1] * s + r.n[1] * d * 0.5; k.f = frame(r.a[0] + r.t[0] * s, ground(x, z), r.a[1] + r.t[1] * s, r.t[0], r.t[1], r.n[0], r.n[1]); };
  bays(q).forEach((b, i) => {
    const m = (b.s0 + b.s1) / 2, w = b.s1 - b.s0, h = w / 2, D = q.depth[b.run], top = b.high ? RAISED : DECK, rough = q.rough.includes(b.run), r = (n: number) => rnd(q.seed, i * 13 + n), past = b.s0 < -0.1 || b.s1 > R[b.run].len + 0.1; at(b.run, m);
    // posts: the curb row, and one by the wall; each on a plank
    k.grime = 1; k.col = STEEL; for (const s of i === 0 || b.run !== bays(q)[i - 1]?.run || b.high ? [-h + 0.06, h - 0.06] : [h - 0.06]) { k.box('paint', s - 0.05, s + 0.05, 0.05, top, D - 0.17, D - 0.07, ['top', 'bottom'], 1, 0.75); if (!past) k.box('paint', s - 0.05, s + 0.05, 0.05, top, 0.12, 0.22, ['top', 'bottom'], 1, 0.75);
      if (near) { /* the foot: rust and splashed mud, the paint gone in scabs */ for (const [y, g] of [[0.05, 0.02], [0.17, 0.008]] as const) { k.col = y < 0.1 ? [0.085, 0.052, 0.034] : [0.07, 0.056, 0.045]; k.box('paint', s - 0.051 - g * 0.1, s + 0.051 + g * 0.1, y, y + 0.12 + r(Math.round(s) + 21) * 0.16, D - 0.171 - g * 0.1, D - 0.069 + g * 0.1, ['top', 'bottom'], 0.8, 1); } k.col = TIMBER; k.box('woodpaint', s - 0.16, s + 0.16, 0, 0.05, D - 0.26, D - 0.02, ['bottom'], 0.8, 0.6); k.col = STEEL; } }
    // the roof: beams along both rows, joists, planks black with rain
    k.col = STEEL; k.box('paint', -h, h, top, top + 0.2, D - 0.19, D - 0.05, [], 1, 0.8); if (!past) k.box('paint', -h, h, top, top + 0.2, 0.1, 0.24, [], 1, 0.8);
    k.uvMap = (s, y, d) => [d + i * 3.7, lit(y + s, 0.02)]; k.col = TIMBER; if (near) for (let s = -h + 0.3; s < h; s += 0.62) k.box('woodpaint', s - 0.04, s + 0.04, top + 0.04, top + 0.2, 0.02, D - 0.05, ['top'], 0.6, 0.45); k.grime = 0.5; k.box('woodpaint', -h, h, top + 0.2, top + 0.25, 0.02, D + 0.04, [], 0.6, 0.35);
    k.grime = 1; k.uvMap = (s, y, d) => [s + i * 3.7, y + d]; // lying sheets and boards: along the run
    if (b.high) { // the raised bay: a fan of boards on lattice towers
      k.col = STEEL; for (const s of [-h + 0.06, h - 0.06]) for (const d of [D - 0.12, D - 0.75]) { k.box('paint', s - 0.045, s + 0.045, 0.05, top, d - 0.045, d + 0.045, ['top', 'bottom'], 1, 0.8); }
      if (near) for (const s of [-h + 0.06, h - 0.06]) for (let y = 0.4; y < top - 0.6; y += 0.8) { k.bar('paint', [s, y, D - 0.75], [s, y + 0.8, D - 0.12], 0.03); k.bar('paint', [s, y, D - 0.75], [s, y, D - 0.12], 0.03); }
    } else if (rough) { // odd boards, gaps, lumber waiting for the hoist
      for (let s = -h; s < h - 0.2; ) { const l = Math.min(h - s, 0.6 + r(Math.round(s * 7)) * 0.7), g = r(Math.round(s * 11) + 5); if (g > 0.3) { const t = 0.7 + r(Math.round(s * 5) + 9) * 0.62; k.col = RAW.map((v) => v * (0.62 + g * 0.45)) as V3; k.box('woodpaint', s + 0.01, s + l - 0.01, top + 0.25, top + 0.25 + t, D - 0.02, D, [], 1, 0.8); } s += l; }
      if (near && r(1) < 0.55) { const l = w * 0.95; for (let n = 0; n < 5; n++) { k.col = RAW.map((v) => v * (0.75 + rnd(i, n) * 0.4)) as V3; k.box('woodpaint', -l / 2 + rnd(i, n + 9) * 0.3, l / 2 - rnd(i, n + 19) * 0.3, top + 0.25 + n * 0.055, top + 0.3 + n * 0.055, D * 0.35, D * 0.35 + 0.9 - n * 0.05, ['bottom'], 1, 0.9); } }
    } else { // a whole parapet: eight-foot sheets lying down
      const v = 0.86 + r(2) * 0.26; k.col = (r(3) < 0.12 ? RAW : q.parapet).map((c) => c * v) as V3; k.box('woodpaint', -h + 0.004, h - 0.004, top + 0.02, top + 0.25 + PARAPET, D + 0.04, D + 0.06, [], 1, 0.82);
      if (near) { k.col = TIMBER; for (const s of [-h + 0.1, 0, h - 0.1]) k.box('woodpaint', s - 0.045, s + 0.045, top + 0.25, top + 0.2 + PARAPET, D - 0.05, D + 0.04, ['front'], 0.9, 0.8); }
    }
    k.uvMap = null;
    if (near && !b.high) { // rail and diagonals; every fourth bay stays open to the street. A tube under the edge
      k.col = STEEL; const open = i % 4 === 1; if (!open) { k.bar('paint', [-h, 1.05, D - 0.12], [h, 1.05, D - 0.12], 0.022); const u = i % 2 ? 1 : -1; k.bar('paint', [-h * u, 0.12, D - 0.12], [h * u, i % 3 ? 1.05 : top - 0.05, D - 0.12], 0.025); }
      k.bar('paint', [-h + 0.06, top - 0.55, D - 0.12], [-h + 0.06, top, D - 0.7], 0.025);
      const dead = r(4) < 0.12; k.col = [0.42, 0.42, 0.39]; k.box('roofkit', -0.66, 0.66, top - 0.055, top, D - 0.42, D - 0.32, []); if (!dead) { glowTube(k, -0.6, 0.6, top - 0.08, D - 0.37, 0.02, 6); }
    }
  });
  // the lot's wall: sheets on end, and what the bill stickers made of them
  R.forEach((run, ri) => {
    const n = Math.round(run.len / SHEET), w = run.len / n; let same = 0, left = 0;
    for (let i = 0; i < n; i++) {
      const s = (i + 0.5) * w, r = (m: number) => rnd(q.seed + 50 + ri, i * 11 + m), fade = 0.8 + r(0) * 0.35, C = (r(1) < 0.08 ? RAW : q.paint).map((v) => v * fade) as V3, e = w / 2 - 0.003, high = ri === q.main && q.gate !== undefined && Math.abs(s - q.gate) < GATE / 2;
      at(ri, s); k.col = C; const Y = high ? 3.9 : 2.7;
      // upright sheets: grain up the wall, splashed dark at the foot; one value of the tubes' light a face
      for (const [a, b, glow] of [[0.01, 0.16, 0], [0.16, 0.5, 0], [0.5, 1.1, 0.01], [1.1, Y, 0.01]] as const) { const v = (y: number) => (y < 0.1 ? 0.34 : y < 0.3 ? 0.6 + r(5) * 0.1 : y < 0.8 ? 0.84 : y < 1.5 ? 1 : 0.94), wet = (n: number) => (a < 0.4 ? (r(n) - 0.5) * 0.16 : 0); k.uvMap = (x, y) => [y + i * 2.9, lit(x + 0.7, glow)]; k.poly('woodpaint', [[-e, a, 0.02], [e, a, 0.02], [e, b, 0.02], [-e, b, 0.02]], [0, 0, 1], [v(a), v(a), v(b) + wet(6), v(b) + wet(7)]); }
      // two sheets seldom meet: daylight from the lot in the slit, wider at one end
      if (near && r(8) < 0.38) { const g0 = 0.001 + r(9) * 0.002, g1 = 0.001 + r(10) * 0.0045, y0 = 0.3 + r(11) * 0.5, y1 = Math.min(Y - 0.05, y0 + 0.9 + r(12) * 1.4); k.uvMap = () => [0, lit(0, 0.99)]; k.col = [0.3, 0.32, 0.34]; k.poly('woodpaint', [[e - g0, y0, 0.0206], [e + g0, y0, 0.0206], [e + g1, y1, 0.0206], [e - g1, y1, 0.0206]], [0, 0, 1], 1); }
      k.uvMap = null; if (!near || high) continue;
      if (left <= 0) { const next = Math.floor(rnd(q.seed + 7, i + ri * 97) * EVENTS); same = next === same ? (next + 1) % EVENTS : next; left = 1 + Math.floor(rnd(q.seed + 8, i + ri * 97) * 4); } left--;
      let o = 0; const wall = (x: number, y: number, h = 0): V3 => [Math.max(-e, Math.min(e, x)), y, 0.0215 + o * 0.0007 + h];
      if (r(2) >= 0.1) {
        // what years of scraping left: bare backs of old bills, white and yellowed, in rags
        for (let m = 0; m < 4; m++) if (r(130 + m) < 0.75) { const x = (r(134 + m) - 0.5) * w, y = 0.8 + r(138 + m) * 1.35, W2 = 0.05 + r(142 + m) * 0.16, H2 = 0.04 + r(146 + m) * 0.17, n2 = 7; k.col = r(150 + m) < 0.6 ? [0.42, 0.4, 0.34] : [0.36, 0.3, 0.2]; k.grime = 0.7 + r(154 + m) * 0.3; const P = Array.from({ length: n2 }, (_, c) => { const a = (c / n2) * 6.283, l = 0.55 + rnd(q.seed + m, i * 31 + c) * 0.5; return wall(x + Math.cos(a) * W2 * l, y + Math.sin(a) * H2 * l); }); for (let c = 0; c < n2; c++) k.poly('roofkit', [wall(x, y), P[c], P[(c + 1) % n2]], [0, 0, 1], 1); o++; }
        /** one bill: pasted in a hurry, so a little off level, its paper cockled; `gone`: how much of it somebody pulled off, with the white of the torn paper at the edge */
        const bill = (c: number, x: number, y: number, bw: number, tilt: number, tone: number, gone: number, n: number) => {
          const bh = bw * 1.55, cs = Math.cos(tilt), sn = Math.sin(tilt), px = [c * 144 + 1, 273, c * 144 + 143, 495], R1 = (v: number) => rnd(q.seed + n * 7, i * 53 + v), at2 = (a: number, b: number, h = 0): V3 => wall(x + (a - 0.5) * bw * cs - (b - 0.5) * bh * sn, y + (a - 0.5) * bw * sn + (b - 0.5) * bh * cs, h), UV = (a: number, b: number): [number, number] => [(px[0] + (px[2] - px[0]) * a) / 1024, 1 - (px[3] + (px[1] - px[3]) * b) / 1024];
          const cut = (from: number, a: number) => 1 - gone * (0.45 + 0.55 * Math.abs(Math.sin(a * 5 + R1(1) * 6))) * from, N1 = gone ? 5 : 2, M = 2, side = R1(2) < 0.5, top = (a: number) => (gone ? Math.max(0.08, cut(1 - Math.min(1, (side ? a : 1 - a) * (0.5 + R1(3))) * 0.8, a) - rnd(n + q.seed, Math.round(a * N1) + i * 9) * 0.07) : 1);
          if (gone) { k.col = [0.5, 0.48, 0.42]; k.grime = Math.min(1, tone * 1.5); for (let m = 0; m < N1; m++) { const a0 = m / N1, a1 = (m + 1) / N1, t0 = top(a0), t1 = top(a1), u = 0.012 + R1(m + 10) * 0.03, v2 = 0.012 + R1(m + 11) * 0.03; k.poly('roofkit', [at2(a0, t0 - 0.03), at2(a1, t1 - 0.03), at2(a1, Math.min(1, t1 + v2)), at2(a0, Math.min(1, t0 + u))], [0, 0, 1], 1); } o++; }
          for (let m = 0; m < N1; m++) for (let b = 0; b < M; b++) { const a0 = m / N1, a1 = (m + 1) / N1, b0 = b / M, b1 = (b + 1) / M, t0 = top(a0), t1 = top(a1), v = tone * (0.87 + rnd(q.seed + n, i * 17 + m * 5 + b) * 0.22), uv = [UV(a0, b0 * t0), UV(a1, b0 * t1), UV(a1, b1 * t1), UV(a0, b1 * t0)]; let g = 0; k.rgb = [v, v, v * 0.96]; k.uvMap = () => uv[g++ % 4]; k.poly('papers', [at2(a0, b0 * t0), at2(a1, b0 * t1), at2(a1, b1 * t1), at2(a0, b1 * t0)], [(rnd(n, m + b) - 0.5) * 0.16, (rnd(n, m * 3 + b + 40) - 0.5) * 0.16, 1], 1); k.rgb = null; k.uvMap = null; }
          o++;
          // paste run out from under it
          for (let m = 0; m < 2; m++) if (R1(20 + m) < 0.4) { const a = 0.1 + R1(22 + m) * 0.8, l = 0.05 + R1(24 + m) * 0.3, t = 0.004 + R1(26 + m) * 0.007, p = at2(a, 0); k.col = C.map((v) => 0.06 + v * 1.25) as V3; k.grime = 1; k.poly('roofkit', [[p[0] - t * 0.3, p[1] - l, p[2]], [p[0] + t * 0.3, p[1] - l, p[2]], [p[0] + t, p[1] + 0.01, p[2]], [p[0] - t, p[1] + 0.01, p[2]]], [0, 0, 1], 1); }
        };
        // older ones first, half gone, then a row or two of the same fresh one, each over its neighbor's edge
        for (let m = 0; m < 3; m++) if (r(20 + m) < 0.75) { const c = Math.floor(r(30 + m) * 6); bill(c, (r(40 + m) - 0.5) * w * 0.7, 0.75 + r(50 + m) * 1.2, c < EVENTS ? 0.36 : 0.21, (r(60 + m) - 0.5) * 0.2, 0.36 + r(70 + m) * 0.16, 0.35 + r(80 + m) * 0.6, m); }
        const bw = w / 3, rows = r(3) < 0.62 ? 2 : 1, base = 1.72 + (r(13) - 0.5) * 0.14, lean = (r(14) - 0.5) * 0.05; for (let y = 0; y < rows; y++) for (let c = 0; c < 3; c++) if (r(90 + y * 3 + c) > 0.09) { const u = y * 3 + c, x = (c - 1) * bw; bill(same, x + (r(160 + u) - 0.5) * 0.03, base + x * lean - y * bw * 1.5 + (r(166 + u) - 0.5) * 0.05, bw * 1.02, lean + (r(100 + u) - 0.5) * 0.075, 0.6 + r(4) * 0.2, r(110 + u) < 0.4 ? 0.15 + r(120 + u) * 0.7 : 0, 10 + u); }
      }
      // felt pen and spray can: a hurried loop of a name nobody reads, an arrow, a heart, over wood and paper alike
      if (r(170) < 0.3) { o += 2; const kind = Math.floor(r(171) * 4), x0 = (r(172) - 0.5) * w * 0.5, y0 = 1.0 + r(173) * 0.95, z = 0.1 + r(174) * 0.13, t = kind === 0 && r(175) < 0.4 ? 0.014 : 0.0055, tint: V3[] = [[0.02, 0.02, 0.025], [0.03, 0.05, 0.2], [0.24, 0.025, 0.03]]; k.col = tint[Math.floor(r(176) * 3)]; k.grime = 1;
        const line = kind === 3 ? [[[0, -1], [-0.9, 0.1], [-0.75, 0.75], [-0.3, 0.8], [0, 0.35], [0.35, 0.85], [0.85, 0.7], [0.85, 0.05], [0.05, -1.05]]] : kind === 2 ? [[[-1.2, 0], [1.2, 0.1]], [[0.75, 0.45], [1.25, 0.1], [0.7, -0.3]]] : [Array.from({ length: 26 }, (_, m) => { const a = m * 0.75 + r(177) * 6; return [-1.6 + m * 0.125 + Math.sin(a) * 0.28, Math.cos(a * (kind ? 1 : 0.8)) * (0.35 + rnd(q.seed + 3, i * 7 + (m >> 2)) * 0.5) * (m > 22 ? 0.3 : 1)]; })];
        for (const L of line) for (let m = 1; m < L.length; m++) { const [a, b] = [L[m - 1], L[m]], A = [x0 + a[0] * z, y0 + a[1] * z], B = [x0 + b[0] * z, y0 + b[1] * z], l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, u = ((B[0] - A[0]) / l) * t, v = ((B[1] - A[1]) / l) * t; k.poly('roofkit', [wall(A[0] - u * 0.6 + v, A[1] - v * 0.6 - u), wall(B[0] + u * 0.6 + v, B[1] + v * 0.6 - u), wall(B[0] + u * 0.6 - v, B[1] + v * 0.6 + u), wall(A[0] - u * 0.6 - v, A[1] - v * 0.6 + u)], [0, 0, 1], 1); } }
    }
  });
  k.resetState();
}
const brown: V3 = [0.12, 0.095, 0.07], green: V3 = [0.042, 0.066, 0.052], blue: V3 = [0.05, 0.068, 0.09], pale: V3 = [0.34, 0.33, 0.29];
/** 340 Eighth Avenue on its three streets (SEEN: Eighth and W 28th; W 27th GUESSED the same). The other two are GUESSED after it */
export const SHEDS: Shed[] = [
  { id: 'fit_eighth', seed: 5, line: [[-800, -421.1], [-860.1, -421.1], [-860.1, -365.5], [-756.5, -365.5]], depth: [2.3, 5, 3.2], main: 1, gate: 36, rough: [0], paint: brown, parapet: pale },
  { id: 'fit_seventh_s', seed: 23, line: [[-659.5, -282.4], [-618.6, -282.4], [-618.6, -344.8]], depth: [1.9, 3.8], main: 1, gate: 40, rough: [0], paint: green, parapet: pale },
  { id: 'fit_seventh_n', seed: 31, line: [[-618.6, -359], [-618.6, -421.4], [-698, -421.4]], depth: [3.8, 2], main: 0, gate: 26, rough: [1], paint: blue, parapet: [0.3, 0.33, 0.36] },
];
