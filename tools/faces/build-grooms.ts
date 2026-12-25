/**
 * 1974 haircuts for the ICT heads, grown on the scalp they all share: every lock is rooted on the scalp, combed along the cut's
 * own direction and held at the cut's height over the head, then stored against the nearest scalp points, so it lands on any
 * identity with its hairline where it was drawn (src/characters/face/groom.ts). Drawn here; no outside asset.
 *   npx tsx tools/faces/build-grooms.ts --src /home/user/ict-vgl/ict-facekit/FaceXModel [--only slick,bob]
 * Writes public/characters/hair/<cut>.bin (about 60-150 KB gzip each). x is the person's left, z forward, metres.
 */
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib';
import { writeContainer } from '../../src/characters/format';
const args = process.argv.slice(2), opt = (k: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : ''; }, only = opt('only') ? opt('only').split(',') : null;
type V = [number, number, number];
const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a: V, b: V): V => add(a, b, -1), dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = (a: V) => Math.hypot(...a), nz = (a: V): V => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// ---- the scalp
const P: V[] = [], uv: number[][] = [], T: number[][] = [], vuv: number[][] = [];
for (const l of fs.readFileSync(path.join(opt('src'), 'generic_neutral_mesh.obj'), 'utf8').split('\n')) {
  const p = l.trim().split(/\s+/); if (p[0] === 'v') P.push([+p[1] / 100, +p[2] / 100, +p[3] / 100]); else if (p[0] === 'vt') uv.push([+p[1], +p[2]]);
  else if (p[0] === 'f') { const c = p.slice(1).map((t) => t.split('/').map((x) => +x - 1)); if (c.some((e) => e[0] >= 11248)) continue; for (const e of c) vuv[e[0]] ??= uv[e[1]]; for (let i = 1; i + 1 < c.length; i++) T.push([c[0][0], c[i][0], c[i + 1][0]]); }
}
const mean = (a: number, b: number): V => { let s: V = [0, 0, 0]; for (let k = a; k < b; k++) s = add(s, P[k], 1 / (b - a)); return s; }, EL = mean(21451, 23021), ER = mean(23021, 24591), eyeY = (EL[1] + ER[1]) / 2, eyeZ = (EL[2] + ER[2]) / 2, C: V = [0, eyeY + 0.025, eyeZ - 0.085], NV = 11248;
const N: V[] = Array.from({ length: NV }, () => [0, 0, 0] as V); for (const t of T) { const c = cross(sub(P[t[1]], P[t[0]]), sub(P[t[2]], P[t[0]])); for (const v of t) N[v] = add(N[v], c); } for (let v = 0; v < NV; v++) N[v] = nz(N[v]);
// how much hair a scalp point carries: the hairline of ict_tex.py, a little softer and with temples
const W = new Float32Array(NV), SCALP = W.slice(); for (let v = 0; v < NV; v++) {
  const q = vuv[v]; if (!q) continue; const [u, w] = q; if (v < 9409 && u < 1) { const a = Math.abs(u - 0.5), h = a < 0.3 ? 0.912 - 0.028 * (a / 0.2) ** 2 : 0.849 - (a - 0.3) * 1.35, ear = ss(0.12, 0.09, Math.min(u, 1 - u)) * ss(0.44, 0.48, w) * ss(0.71, 0.67, w); W[v] = ss(h - 0.002, h + 0.02, w) * (1 - ear); }
  else { const n = eyeY - 0.07 - 0.012 * Math.exp(-((P[v][0] / 0.03) ** 2)); W[v] = ss(n, n + 0.02, P[v][1]); }
}
SCALP.set(W);
// the face's own hair, in the face map's layout (ict_tex.py): brows, upper lip, chin and jaw, sideburns
const band = (a: number, b: number, e: number, x: number) => ss(a - e, a + e, x) * ss(b + e, b - e, x);
const REGION: Record<string, (u: number, v: number) => number> = {
  brow: (u, v) => { const t = ((u < 0.5 ? 0.3475 - u : u - 0.6525)) / 0.0775, c = Math.min(1, Math.max(-1, t)), vb = 0.767 + 0.011 * (1 - c * c) - 0.004 * Math.max(0, -c), th = 0.0095 + 0.005 * Math.max(0, -c) - 0.005 * Math.max(0, c); return ss(-1.12, -0.85, t) * ss(1.1, 0.8, t) * ss(th * 1.15, th * 0.45, Math.abs(v - vb)); },
  lip: (u, v) => { const x = Math.abs(u - 0.5), b = 0.508 - 1.9 * Math.max(0, x - 0.03) ** 1.25; return ss(0.086, 0.074, x) * band(b, b + 0.036, 0.004, v) * (0.35 + 0.65 * ss(0, 0.006, x)); },
  pencil: (u, v) => { const x = Math.abs(u - 0.5), b = 0.512 - 1.9 * Math.max(0, x - 0.03) ** 1.25; return ss(0.076, 0.064, x) * band(b, b + 0.011, 0.002, v) * ss(0.003, 0.008, x); },
  beard: (u, v) => { const x = Math.abs(u - 0.5), top = 0.5 + 0.15 * ss(0.17, 0.33, x), mouth = 1 - ss(1.15, 0.95, Math.hypot(x / 0.1, (v - 0.43) / 0.095)); return ss(top + 0.012, top - 0.02, v) * ss(0.15, 0.21, v) * ss(0.4, 0.35, x) * mouth; },
  burn: (u, v) => { const x = Math.abs(u - 0.5); return band(0.315, 0.36, 0.008, x) * band(0.55, 0.8, 0.015, v); },
};
const G = 0.012, grid = new Map<string, number[]>(), key = (x: number, y: number, z: number) => `${Math.floor(x / G)},${Math.floor(y / G)},${Math.floor(z / G)}`; for (let v = 0; v < NV; v++) { const k = key(...P[v]); (grid.get(k) ?? grid.set(k, []).get(k)!).push(v); }
/** nearest scalp vertex, and the smooth surface about it: height over it and its normal */
function near(p: V): { v: number; h: number; n: V } {
  let b = -1, bd = Infinity; const i = p.map((c) => Math.floor(c / G)); const c: [number, number][] = [];
  for (let r = 1; r <= 12 && (b < 0 || r <= 2); r++) for (let x = -r; x <= r; x++) for (let y = -r; y <= r; y++) for (let z = -r; z <= r; z++) { if (Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) !== r && r > 1) continue; for (const v of grid.get(`${i[0] + x},${i[1] + y},${i[2] + z}`) ?? []) { const d = (P[v][0] - p[0]) ** 2 + (P[v][1] - p[1]) ** 2 + (P[v][2] - p[2]) ** 2; c.push([d, v]); if (d < bd) { bd = d; b = v; } } }
  if (b < 0) return { v: 0, h: 1, n: nz(sub(p, C)) }; let n: V = [0, 0, 0], q: V = [0, 0, 0], s = 0; const k = Math.max(4e-5, bd * 0.5); for (const [d, v] of c) { const w = Math.exp(-(d - bd) / k); if (w < 0.02) continue; n = add(n, N[v], w); q = add(q, P[v], w); s += w; }
  n = nz(n); return { v: b, h: dot(sub(p, [q[0] / s, q[1] / s, q[2] / s]), n), n };
}
let sd = 1; const rnd = () => { sd = (Math.imul(sd ^ (sd >>> 15), 0x2c1b3c6d) + 0x297a2d39) >>> 0; sd ^= sd >>> 12; return (sd >>> 0) / 4294967296; }, gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(6.283 * rnd());
// ---- a cut
let onFace = false;
interface Root { p: V; n: V; w: number; tri: number[]; az: number; top: number; back: number }
interface Pass { count: number; col: number[]; width: number; seg: number; keep?: (r: Root) => number; length: (r: Root) => number; height: (r: Root, t: number) => number; flow: (p: V, r: Root, t: number) => V; stiff?: number; fall?: (r: Root, t: number) => number; lift?: number; curl?: { r: number; turns: number }; jitter?: number; edge?: boolean }
interface Cut { cap: number; region?: string; passes: Pass[]; coils?: { at: V; r: number; axis: V; tube: number; n: number; turns: number; squash: number }[] }
const card: { pts: V[]; nrm: V[]; w: number[]; col: number; root: number; wt: number }[] = [];
let area: number[] = [], cum: number[] = []; const measure = () => { area = T.map((t) => (t.some((v) => W[v] > 0.02) ? len(cross(sub(P[t[1]], P[t[0]]), sub(P[t[2]], P[t[0]]))) : 0)); cum = []; area.reduce((s, a, i) => (cum[i] = s + a), 0); };
function root(): Root {
  const x = rnd() * cum[cum.length - 1]; let lo = 0, hi = cum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < x) lo = m + 1; else hi = m; } const t = T[lo]; let a = rnd(), b = rnd(); if (a + b > 1) { a = 1 - a; b = 1 - b; } const c = 1 - a - b, p = add(add([P[t[0]][0] * c, P[t[0]][1] * c, P[t[0]][2] * c], P[t[1]], a), P[t[2]], b), n = nz(add(add([N[t[0]][0] * c, N[t[0]][1] * c, N[t[0]][2] * c], N[t[1]], a), N[t[2]], b));
  return { p, n, w: W[t[0]] * c + W[t[1]] * a + W[t[2]] * b, tri: t, az: Math.atan2(p[0], p[2] - C[2]), top: ss(0.045, 0.085, p[1] - eyeY), back: ss(-0.02, -0.07, p[2] - C[2]) };
}
/** roots spread evenly: the best of a few tries, farthest from those before */
function roots(n: number, keep: (r: Root) => number): Root[] {
  const out: Root[] = [], g = new Map<string, Root[]>(), c = Math.sqrt((cum[cum.length - 1] / 2) / n) * 1.2, gk = (p: V, o = [0, 0, 0]) => `${Math.floor(p[0] / c) + o[0]},${Math.floor(p[1] / c) + o[1]},${Math.floor(p[2] / c) + o[2]}`;
  for (let i = 0, miss = 0; i < n && miss < n * 40; ) { let b: Root | null = null, bd = -1; for (let k = 0; k < 6; k++) { const r = root(); if (rnd() > keep(r)) { miss++; continue; } let d = c * c; for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) for (const q of g.get(gk(r.p, [x, y, z])) ?? []) d = Math.min(d, (q.p[0] - r.p[0]) ** 2 + (q.p[1] - r.p[1]) ** 2 + (q.p[2] - r.p[2]) ** 2); if (d > bd) { bd = d; b = r; } } if (!b) continue; const k = gk(b.p); (g.get(k) ?? g.set(k, []).get(k)!).push(b); out.push(b); i++; }
  return out;
}
function grow(ps: Pass) {
  const keep = ps.keep ?? (() => 1);
  for (const r of roots(ps.count, (q) => (ps.edge ? ss(0.02, 0.2, q.w) * ss(0.98, 0.6, q.w) : ss(0.15, 0.6, q.w)) * keep(q))) {
    const L = ps.length(r) * (1 + 0.18 * gauss() * (ps.jitter ?? 1)), S = ps.seg, pts: V[] = [], nr: V[] = []; if (L < 0.003) continue; let p = add(r.p, r.n, -0.0015), d = nz(mix(nz(ps.flow(p, r, 0)), r.n, ps.lift ?? 0.45)); const sub_ = 3, st = L / (S * sub_), hj = 1 + 0.22 * gauss() * (ps.jitter ?? 1), sway: V = [gauss() * 0.07, gauss() * 0.04, gauss() * 0.07];
    let nn = near(p); pts.push(p); nr.push(r.n);
    for (let i = 1; i <= S * sub_; i++) {
      const t = i / (S * sub_), fall = ps.fall?.(r, t) ?? 0; let f = ps.flow(p, r, t); f = add(f, sway); if (!onFace && W[nn.v] < 0.3 && t > 0.12 && nn.h < 0.03) { const k = ss(0.3, 0.05, W[nn.v]); f = fall < 0.5 ? add(nz(f), nz([0, 0.75, -0.9]), 1.6 * k) : p[2] > C[2] + 0.025 ? add(nz(f), [Math.sign(p[0] || 1) * 1.1, 0, -0.9], k) : f; } if (fall < 1) f = add(f, nn.n, -dot(f, nn.n) * (1 - fall)); f = nz(f); d = nz(mix(d, f, 1 - (ps.stiff ?? 0.55)));
      p = add(p, d, st); nn = near(p); const H = Math.max(0.0008, ps.height(r, t) * hj), e = H - nn.h; if (nn.h < 0.05) { if (e > 0) p = add(p, nn.n, e * 0.7); else if (fall < 0.5) p = add(p, nn.n, e * 0.45 * (1 - fall)); }
      if (i % sub_ === 0) { pts.push(p); nr.push(nn.h < 0.05 ? nn.n : nz(sub(p, C))); }
    }
    if (ps.curl) { const ph = rnd() * 6.283, hand = rnd() < 0.5 ? -1 : 1; for (let i = 1; i < pts.length; i++) { const t = i / (pts.length - 1), tg = nz(sub(pts[Math.min(i + 1, pts.length - 1)], pts[i - 1])), a = nr[i], b = cross(tg, a), th = ph + hand * 6.283 * ps.curl.turns * t, q = ps.curl.r * ss(0, 0.25, t); pts[i] = add(add(pts[i], a, q * (Math.sin(th) + 0.6)), b, q * Math.cos(th)); } }
    const w0 = ps.width * (0.8 + 0.4 * rnd()) * (ps.edge ? 1 : 0.6 + 0.4 * r.w); card.push({ pts, nrm: nr, w: pts.map((_, i) => w0 * (1 - 0.35 * (i / S) ** 2)), col: ps.col[Math.floor(rnd() * ps.col.length)], root: r.tri[0], wt: r.w });
  }
}
function coil(c: NonNullable<Cut['coils']>[number]) { // a bun: locks wound round and round, seen end on
  const ax = nz(c.axis), a = nz(cross([0, 1, 0], ax)), b = cross(ax, a);
  for (let k = 0; k < c.n; k++) { const ph = rnd() * 6.283, tilt = (rnd() - 0.5) * 2.6, rr = c.r * (0.35 + 0.65 * Math.sqrt(rnd())), pts: V[] = [], nr: V[] = [], S = 9; for (let i = 0; i <= S; i++) { const th = ph + (c.turns * 6.283 * i) / S, q = rr * (1 - 0.06 * i / S), up = c.tube * Math.cos((rr / c.r) * 1.45) * (0.75 + 0.25 * Math.cos(th * 1.3 + tilt)); const p = add(add(add(c.at, a, q * Math.cos(th)), b, q * c.squash * Math.sin(th)), ax, up); pts.push(p); nr.push(nz(add([ax[0] * 0.6, ax[1] * 0.6, ax[2] * 0.6], nz(sub(p, c.at))))); } card.push({ pts, nrm: nr, w: pts.map(() => 0.0075 + 0.002 * rnd()), col: [0, 1, 2][k % 3], root: near(c.at).v, wt: 1 }); }
}
// ---- directions
const back = (up = 0.25, side = 0.2) => (p: V): V => { const u = (p[1] - eyeY) / 0.1; return [Math.sign(p[0]) * side * ss(0.0, 0.05, Math.abs(p[0])), p[2] > C[2] + 0.03 ? up : -0.55 - 0.4 * ss(0.6, -0.4, u), -1 + 0.5 * ss(-0.02, -0.08, p[2] - C[2])]; };
const to = (q: V) => (p: V): V => { const d = sub(q, p); return [d[0], d[1] + 0.35 * Math.max(0, d[2] < 0 ? -d[2] : 0) * ss(-0.02, 0.05, p[2] - C[2]), d[2]]; };
const part = (x0: number, acrossBack = 0.35, side = 1) => (p: V, r: Root): V => { const s = r.p[0] * side > x0 ? side : -side; return r.top > 0.15 ? [s * (1 - 0.35 * ss(0.03, 0.07, Math.abs(p[0]))), -0.9 * ss(0.03, 0.075, Math.abs(p[0])), -acrossBack] : [0, -0.9, -0.55]; };
const sides = (r: Root) => 1 - r.top;
const NAPE: V = [0, eyeY - 0.03, C[2] - 0.098], CROWN: V = [0, eyeY + 0.075, C[2] - 0.1];
const wisps = (count: number, L: number, H: number, flow: Pass['flow'], keep?: Pass['keep']): Pass => ({ count, col: [5, 4], width: 0.008, seg: 5, edge: true, lift: 0.35, length: () => L, height: () => H, flow, keep });
const crownBald = (r: Root) => { const zf = Math.min(1, Math.max(0, (eyeZ - r.p[2]) / 0.12)); return 1 - ss(eyeY + 0.03 + 0.03 * zf, eyeY + 0.045 + 0.03 * zf, r.p[1]); };
const swept = (q: V, H = 0.007, top = 0.012): Pass[] => [{ count: 760, col: [0, 1, 2], width: 0.011, seg: 9, lift: 0.3, stiff: 0.45, length: (r) => len(sub(q, r.p)) * 1.05 + 0.006, height: (r, t) => (H + top * r.top * Math.sin(Math.PI * Math.min(1, t * 1.1 + 0.12))) * ss(1.05, 0.7, t) + 0.002, flow: to(q), jitter: 0.5 }, wisps(260, 0.05, 0.003, to(q))];
const bobP = (L: (r: Root) => number, H: number, flick: number, x0: number, nn = 640): Pass[] => [{ count: nn, col: [0, 1, 2], width: 0.014, seg: 11, lift: 0.35, stiff: 0.6, length: L, height: (_r, t) => H * (0.6 + 0.4 * Math.sin(Math.PI * Math.min(1, t * 1.4))) + 0.004, fall: (_r, t) => ss(0.35, 0.6, t), flow: (p, r, t) => { const s = r.p[0] > x0 ? 1 : -1, hi = ss(0.05, 0.09, p[1] - eyeY), face = r.p[2] > C[2] + 0.03 ? 1 : 0; return [s * (0.9 * hi + 0.12 * (1 - t)) - Math.sign(p[0]) * flick * ss(0.75, 1, t), -1 + 0.6 * hi, -0.75 * face * (1 - ss(0.6, 1, t)) - 0.12 * r.back]; } }, wisps(200, 0.07, 0.004, (_p, r) => [Math.sign(r.p[0] - x0), -0.5, -0.5])];
const CUTS: Record<string, Cut> = {
  slick: { cap: 1, passes: [{ count: 700, col: [0, 1, 2], width: 0.012, seg: 9, lift: 0.35, stiff: 0.55, length: (r) => 0.05 + 0.085 * r.top + 0.02 * ss(0.03, 0.08, r.p[2] - C[2]), height: (r, t) => 0.004 + 0.012 * r.top * Math.sin(Math.PI * Math.min(1, t + 0.18)), flow: back(0.3, 0.12), jitter: 0.6 }, wisps(300, 0.045, 0.004, back(0.3))] },
  sidePart: { cap: 1, passes: [{ count: 620, col: [0, 1, 2], width: 0.012, seg: 8, lift: 0.5, stiff: 0.55, keep: (r) => 0.25 + 0.75 * r.top, length: (r) => 0.035 + 0.06 * r.top, height: (r, t) => 0.004 + 0.014 * r.top * Math.sin(Math.PI * Math.min(1, t + 0.15)), flow: part(0.03, 0.45), jitter: 0.8 }, { count: 520, col: [1, 4, 2], width: 0.01, seg: 5, lift: 0.3, keep: sides, length: () => 0.026, height: () => 0.0035, flow: () => [0, -0.85, -0.6] }, wisps(260, 0.028, 0.004, part(0.03, 0.3))] },
  combOver: { cap: 0.5, passes: [{ count: 260, col: [0, 1, 4], width: 0.012, seg: 9, lift: 0.2, stiff: 0.45, keep: (r) => r.top * ss(0.1, 0.045, r.p[0] < 0.02 ? 0.12 : 0.05) + 0.12 * r.top, length: () => 0.13, height: () => 0.004, flow: (p) => [-1, -0.9 * ss(-0.03, -0.08, p[0]), -0.32], jitter: 0.5 }, { count: 520, col: [1, 4, 2], width: 0.011, seg: 6, lift: 0.3, keep: sides, length: () => 0.034, height: () => 0.005, flow: () => [0, -0.7, -0.75] }, wisps(200, 0.024, 0.003, back(0.2), () => 0.6)] },
  fringe: { cap: 0.4, passes: [{ count: 640, col: [3, 4, 2], width: 0.01, seg: 6, lift: 0.4, keep: crownBald, length: () => 0.03, height: () => 0.007, flow: () => [0, -0.85, -0.6], jitter: 1.3 }, { ...wisps(160, 0.024, 0.005, () => [0, -0.8, -0.6], crownBald) }] },
  chignon: { cap: 1, passes: swept(NAPE, 0.006, 0.014), coils: [{ at: add(NAPE, [0, 0, 0.004]), r: 0.034, axis: [0, -0.1, -1], tube: 0.026, n: 70, turns: 0.8, squash: 0.8 }] },
  bun: { cap: 1, passes: swept(CROWN, 0.006, 0.01), coils: [{ at: add(CROWN, [0, 0.004, 0.002]), r: 0.032, axis: [0, 0.45, -0.9], tube: 0.03, n: 70, turns: 0.8, squash: 0.95 }] },
  bobLong: { cap: 1, passes: bobP((r) => 0.115 + 0.1 * r.top, 0.016, 0.9, 0.012, 900) },
  bobShort: { cap: 1, passes: bobP((r) => 0.065 + 0.09 * r.top, 0.014, 1.0, 0.02, 820) },
  shag: { cap: 1, passes: [...bobP((r) => 0.1 + 0.1 * r.top, 0.013, -0.15, 0.0, 700), { count: 300, col: [3, 4], width: 0.012, seg: 8, lift: 0.6, stiff: 0.6, keep: (r) => r.top, length: () => 0.085, height: (_r, t) => 0.014 + 0.005 * Math.sin(3.14 * t), fall: (_r, t) => ss(0.5, 0.9, t), flow: (p) => [Math.sign(p[0] || 1) * 0.45, -1, p[2] > C[2] + 0.05 ? 0.2 : -0.4], jitter: 0.9 }] },
  setCurls: { cap: 1, passes: [{ count: 900, col: [6, 3], width: 0.0085, seg: 12, lift: 0.7, stiff: 0.4, length: (r) => 0.05 + 0.012 * r.top, height: (_r, t) => 0.008 + 0.012 * t, flow: (p) => { const s = Math.sin(p[0] * 190) * Math.cos(p[1] * 170 + p[2] * 150); return [p[0] * 9 + s * 0.8, -0.7, -0.55 + s * 0.5]; }, curl: { r: 0.0075, turns: 1.5 } }, wisps(260, 0.035, 0.006, back(0.4, 0.4))] },
  perm: { cap: 1, passes: [{ count: 1000, col: [6, 7], width: 0.007, seg: 12, lift: 0.8, stiff: 0.45, length: () => 0.045, height: (_r, t) => 0.008 + 0.016 * t, flow: (p) => { const s = Math.sin(p[0] * 260 + p[2] * 90) * Math.cos(p[1] * 230); return [p[0] * 9 + s, -0.5, -0.3 + s * 0.6]; }, curl: { r: 0.006, turns: 1.9 } }, wisps(220, 0.03, 0.006, back(0.3, 0.4))] },
  afroShort: { cap: 1, passes: [{ count: 3000, col: [7, 6], width: 0.0052, seg: 7, lift: 0.9, stiff: 0.7, length: (r) => 0.013 + 0.006 * r.top, height: (_r, t) => 0.013 * t, fall: () => 1, flow: (_p, r) => add(r.n, [gauss() * 0.9, gauss() * 0.9, gauss() * 0.9]), curl: { r: 0.0026, turns: 1.7 }, jitter: 0.45 }, { count: 700, col: [7, 4], width: 0.0036, seg: 5, edge: true, lift: 0.8, stiff: 0.6, length: () => 0.007, height: (_r, t) => 0.005 * t, fall: () => 1, flow: (_p, r) => add(r.n, [gauss() * 0.9, gauss() * 0.9, gauss() * 0.9]), curl: { r: 0.0016, turns: 1.4 } }] },
  afro: { cap: 1, passes: [{ count: 2300, col: [7, 6, 7], width: 0.0075, seg: 9, lift: 0.95, stiff: 0.8, length: (r) => 0.045 + 0.018 * r.top, height: (_r, t) => 0.05 * t, fall: () => 1, flow: (_p, r) => add(r.n, [gauss() * 0.55, 0.12 + gauss() * 0.55, gauss() * 0.55]), curl: { r: 0.0045, turns: 2 }, jitter: 0.6 }] },
  brow: { cap: 0, region: 'brow', passes: [{ count: 420, col: [5, 4, 5], width: 0.0034, seg: 4, lift: 0.28, stiff: 0.4, length: (r) => 0.0085 + 0.002 * ss(0.03, 0.05, Math.abs(r.p[0])), height: () => 0.0011, flow: (p) => { const x = Math.abs(p[0]), out = ss(0.016, 0.034, x); return [Math.sign(p[0]) * (0.25 + 0.9 * out), 0.95 - 1.15 * out, 0]; }, jitter: 0.9 }] },
  moustache: { cap: 0, region: 'lip', passes: [{ count: 420, col: [4, 2, 3], width: 0.0055, seg: 5, lift: 0.4, stiff: 0.5, length: () => 0.0125, height: (_r, t) => 0.0025 + 0.002 * Math.sin(3.14 * t), flow: (p) => [Math.sign(p[0]) * (0.15 + 14 * Math.abs(p[0])), -1, 0.1] }] },
  pencil: { cap: 0, region: 'pencil', passes: [{ count: 230, col: [4, 5], width: 0.0035, seg: 4, lift: 0.3, length: () => 0.006, height: () => 0.0012, flow: (p) => [Math.sign(p[0]) * 0.9, -0.55, 0] }] },
  beard: { cap: 0, region: 'beard', passes: [{ count: 1300, col: [4, 3, 7], width: 0.006, seg: 5, lift: 0.5, stiff: 0.5, length: (r) => 0.012 + 0.012 * ss(-0.07, -0.1, r.p[1] - eyeY), height: (_r, t) => 0.003 + 0.005 * t, flow: (p) => [Math.sign(p[0]) * 0.25, -1, 0.12] }] },
  sideburns: { cap: 0, region: 'burn', passes: [{ count: 420, col: [2, 4], width: 0.006, seg: 5, lift: 0.35, length: () => 0.016, height: () => 0.003, flow: () => [0, -1, -0.3] }] },
  ponytail: { cap: 1, passes: [...swept(CROWN, 0.005, 0.006), { count: 0, col: [0], width: 0.01, seg: 4, length: () => 0, height: () => 0, flow: () => [0, 0, 0] }], coils: [] },
};
// a tail hung from the crown: grown apart, all its locks from one tie
function tail(at: V, n: number, L: number) { for (let k = 0; k < n; k++) { const a = rnd() * 6.283, q = Math.sqrt(rnd()) * 0.011, S = 11, pts: V[] = [], nr: V[] = []; let p = add(at, [Math.cos(a) * q, Math.sin(a) * q, -0.006]), d: V = nz([Math.cos(a) * 0.25, 0.5 + 0.2 * Math.sin(a), -1]); const l = (L * (0.85 + 0.25 * rnd())) / (S * 2); pts.push(p); nr.push(nz([Math.cos(a), Math.sin(a), -0.5])); for (let i = 1; i <= S * 2; i++) { d = nz(add(d, [gauss() * 0.02, -0.24, 0.03])); p = add(p, d, l); const m = near(p); if (m.h < 0.012) p = add(p, m.n, 0.012 - m.h); if (i % 2 === 0) { pts.push(p); nr.push(nz([Math.cos(a) * 0.8, Math.sin(a) * 0.4, -0.7])); } } card.push({ pts, nrm: nr, w: pts.map((_, i) => 0.012 * (1 - 0.4 * (i / S) ** 2)), col: k % 3, root: near(at).v, wt: 1 }); } }
const outDir = path.resolve(import.meta.dirname, '../../public/characters/hair'); fs.mkdirSync(outDir, { recursive: true });
for (const [name, c] of Object.entries(CUTS)) {
  if (only && !only.includes(name)) continue; sd = [...name].reduce((h, q) => h * 31 + q.charCodeAt(0), 7) >>> 0; card.length = 0; onFace = !!c.region; for (let v = 0; v < NV; v++) W[v] = c.region ? (v < 9409 && vuv[v] && vuv[v][0] < 1 ? REGION[c.region](vuv[v][0], vuv[v][1]) : 0) : SCALP[v]; measure(); for (const p of c.passes) if (p.count) grow(p); for (const k of c.coils ?? []) coil(k); if (name === 'ponytail') tail(CROWN, 90, 0.24);
  // farthest first is no use at a distance: shuffle, so a prefix of the cards is a thinner version of the same cut
  for (let i = card.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [card[i], card[j]] = [card[j], card[i]]; }
  const seg: number[] = [], col: number[] = [], on: number[] = [], o: number[] = [], nn: number[] = [], w: number[] = [], wt: number[] = []; let mx = 0, tri = 0;
  for (const k of card) { seg.push(k.pts.length); col.push(k.col); wt.push(Math.round(k.wt * 255)); tri += (k.pts.length - 1) * 2; k.pts.forEach((p, i) => { const v = near(p).v, d = sub(p, P[v]); on.push(v); o.push(...d); mx = Math.max(mx, Math.abs(d[0]), Math.abs(d[1]), Math.abs(d[2])); nn.push(...k.nrm[i].map((x) => Math.round(x * 127))); w.push(Math.round(k.w[i] * 1e4)); }); }
  const s = mx / 32767, b = writeContainer({ name, cards: card.length, scale: s, cap: c.cap }, { seg: Uint8Array.from(seg), col: Uint8Array.from(col), wt: Uint8Array.from(wt), on: Uint16Array.from(on), o: Int16Array.from(o, (x) => Math.round(x / s)), n: Int8Array.from(nn), w: Uint8Array.from(w) }, { o: { kind: 'delta3', seg: o.length }, n: { kind: 'delta3', seg: nn.length } });
  fs.writeFileSync(path.join(outDir, `${name}.bin`), b); console.log(name.padEnd(10), 'cards', card.length, 'triangles', tri, 'reach', (mx * 100).toFixed(1), 'cm', (b.length / 1024).toFixed(0), 'KB, gzip', (zlib.gzipSync(b).length / 1024).toFixed(0));
}
