/**
 * The covered sidewalk round a building under construction, after the photograph of the Fashion Institute's student center going up at Eighth Avenue and W 28th
 * (hue.fitnyc.edu, "In the Beginning", picture 4; for shape only): steel posts at the curb side with a rail and diagonals, a timber deck, a plywood parapet on its
 * edge, a fluorescent tube under every bay, the lot's plywood wall behind full of posters pasted in rows of the same one, stacked lumber on the deck of the side
 * street and one bay raised for trucks. Pure data in world meters. `shedPosts(shed)` is what people walk round.
 */
import { frame, type Kit } from '../exteriors/kit';
import { print } from '../exteriors/props';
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
      if (near) { k.col = TIMBER; k.box('woodpaint', s - 0.16, s + 0.16, 0, 0.05, D - 0.26, D - 0.02, ['bottom'], 0.8, 0.6); k.col = STEEL; } }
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
      at(ri, s); k.col = C; const Y = high ? 3.9 : 2.7, gr = (y: number) => 0.55 + 0.45 * Math.min(1, y / 0.5);
      // upright sheets: grain up the wall; one value of the tubes' light a face
      for (const [a, b, glow] of [[0.01, 0.5, 0], [0.5, Y, 0.01]] as const) { k.uvMap = (x, y) => [y + i * 2.9, lit(x + 0.7, glow)]; k.poly('woodpaint', [[-e, a, 0.02], [e, a, 0.02], [e, b, 0.02], [-e, b, 0.02]], [0, 0, 1], [gr(a), gr(a), gr(b), gr(b)]); }
      k.uvMap = null; if (!near || high) continue;
      if (left <= 0) { const next = Math.floor(rnd(q.seed + 7, i + ri * 97) * EVENTS); same = next === same ? (next + 1) % EVENTS : next; left = 1 + Math.floor(rnd(q.seed + 8, i + ri * 97) * 4); } left--;
      if (r(2) < 0.1) continue; let o = 0; const px = (c: number): [number, number, number, number] => [c * 144 + 1, 273, c * 144 + 143, 495], stick = (c: number, x: number, y: number, bw: number, tilt: number, tone: number, torn: number) => { const bh = bw * 1.55, cs = Math.cos(tilt), sn = Math.sin(tilt), P = (a: number, b: number): V3 => [Math.max(-e, Math.min(e, x + a * cs - b * sn)), y + a * sn + b * cs, 0.0215 + o * 0.0007]; o++; print(k, [P(-bw / 2, -bh / 2), P(bw / 2, -bh / 2), P(bw / 2, bh / 2), P(-bw / 2, bh / 2)], [0, 0, 1], px(c), tone, torn); };
      // older ones first, half gone, then a row or two of the same fresh one edge to edge
      for (let m = 0; m < 3; m++) if (r(20 + m) < 0.7) { const c = Math.floor(r(30 + m) * 6); stick(c, (r(40 + m) - 0.5) * w * 0.7, 0.75 + r(50 + m) * 1.2, c < EVENTS ? 0.36 : 0.21, (r(60 + m) - 0.5) * 0.12, 0.38 + r(70 + m) * 0.15, 0.25 + r(80 + m) * 0.5); }
      const bw = w / 3, rows = r(3) < 0.62 ? 2 : 1; for (let y = 0; y < rows; y++) for (let c = 0; c < 3; c++) if (r(90 + y * 3 + c) > 0.07) stick(same, (c - 1) * bw, 1.72 - y * bw * 1.56, bw * 0.985, (r(100 + y * 3 + c) - 0.5) * 0.02, 0.66 + r(4) * 0.2, r(110 + y * 3 + c) < 0.25 ? 0.12 + r(120 + c) * 0.3 : 0);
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
