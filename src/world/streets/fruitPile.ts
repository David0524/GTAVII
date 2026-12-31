/**
 * Single fruit, piled: what the stand on Ninth Avenue shows within a few steps (produceKit.ts; from farther off its drawn heaps do). Skins and shapes are unrolled from scans
 * (tools/streets/fruitArt.py). Each piece settles in the lowest place it finds among those already there, turned at random, and is darkened where its neighbors hide the sky.
 */
import * as THREE from 'three/webgpu';
import { float, floor, mix, normalMap, step, texture, uv, vec3, vertexColor } from 'three/tsl';
import { loadTexture, type QualityName } from '../../render/Textures';
import type { Kit, MatKey } from '../exteriors/kit';
import { RINGS, ROUND, SKINS, TALL } from './fruitShape';

export const FRUIT = 'fruitskin' as MatKey, CONTACT = 'contactdark' as MatKey;
type V3 = [number, number, number];
const skins = new Uint16Array(Uint8Array.from(atob(SKINS), (c) => c.charCodeAt(0)).buffer), PER = 2 + RINGS * ROUND;
/** meters from the middle, by cell, ring (0 the stem end .. RINGS + 1) and place round it */
const reach = (cell: number, ring: number, j: number) => skins[cell * PER + (ring === 0 ? 0 : ring > RINGS ? PER - 1 : 1 + (ring - 1) * ROUND + (j % ROUND))] / 10000;
const between = (cell: number, r: number, j: number) => { const a = Math.min(RINGS, Math.floor(r)), b = Math.floor(j), u = r - a, v = j - b, f = (x: number) => reach(cell, x, b) * (1 - v) + reach(cell, x, b + 1) * v; return f(a) * (1 - u) + f(a + 1) * u; };
/** the picture's cells of each kind, in the order of the stand's goods (produceKit.ts GOODS) */
export const CELLS: number[][] = [[0, 1, 2], [3, 4, 5, 6, 29], [7, 8, 9, 10], [28], [19, 20, 21, 22], [23, 24, 25], [30], [14, 15, 16], [17, 18], [26, 27], [31], [11, 12, 13]];
export const girth = (cell: number) => reach(cell, 3, 0) * 0.5 + reach(cell, 4, 6) * 0.5;
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

export interface Piece { cell: number; k: number; at: V3; /** the stem's way */ axis: V3; spin: number; tint: V3 }
/** the balls a piece is made of when it settles: one if round, three in a row if long */
const balls = (p: Piece): { c: V3; r: number }[] => { const t = TALL[p.cell], r = girth(p.cell) * p.k; if (t < 1.3) return [{ c: p.at, r: r * (1 + t) / 2 }]; const o = r * (t - 0.85); return [-1, 0, 1].map((e) => ({ c: add(p.at, p.axis, e * o), r: r * (e ? 0.85 : 1) })); };

/** fills a box, x -w..w, z -d..d, y up from 0, to about `top` at its rim and `dome` more in the middle */
export function pile(kind: number, w: number, d: number, top: number, dome: number, dice: () => number, half = false): Piece[] {
  const out: Piece[] = [], had: { c: V3; r: number }[] = [], cells = CELLS[kind], long = TALL[cells[0]] > 2, head = cells[0] >= 30;
  if (head) { // six heads set side by side, by hand
    for (let i = 0; i < 6; i++) { const k = 0.86 + dice() * 0.16, r = girth(cells[0]) * k, a = dice() * 6.28, t = dice() * 0.9; out.push({ cell: cells[0], k, at: [((i % 3) - 1) * w * 0.645 + (dice() - 0.5) * 0.012, r * 0.86, (i < 3 ? -1 : 1) * d * 0.5 + (dice() - 0.5) * 0.014], axis: unit([Math.cos(a) * t, 1, Math.sin(a) * t]), spin: dice() * 6.28, tint: skin(kind, dice) }); }
    return half ? out.slice(0, 1).concat(out.slice(3, 5)) : out; // the ones at the back are taken first
  }
  const most = half ? Math.round(((w * d * 4) / (3.3 * girth(cells[0]) ** 2 * (long ? TALL[cells[0]] * 1.2 : 1))) * 0.42) : 130; // half sold: not one layer, rolled together at the low side
  for (let n = 0; n < 130 && out.length < most; n++) {
    const cell = cells[Math.floor(dice() * cells.length)], k = 0.9 + dice() * 0.19; let best: Piece | null = null, low = 1e9;
    for (let t = 0; t < (long ? 40 : 70); t++) {
      // long ones lie down, most of them the crate's short way, stems either way; round ones any way
      const a = long ? (dice() < 0.5 ? 1 : -1) * Math.PI / 2 + (dice() - 0.5) * (kind === 3 ? 0.5 : 1.5) : dice() * 6.283, y = long ? (dice() - 0.5) * 0.3 : dice() * 1.5 - 0.75, c = Math.sqrt(1 - y * y), axis: V3 = [Math.cos(a) * c, y, Math.sin(a) * c];
      const p: Piece = { cell, k, at: [0, 0, 0], axis, spin: 0, tint: [1, 1, 1] }, b0 = balls(p), ex = Math.max(...b0.map((b) => Math.abs(b.c[0]) + b.r)), ez = Math.max(...b0.map((b) => Math.abs(b.c[2]) + b.r)); if (ex > w + 0.004 || ez > d + 0.012) continue;
      const x = (dice() * 2 - 1) * (w - Math.min(w, ex) + 0.003), z = (dice() * 2 - 1) * (d - Math.min(d, ez) + 0.004); let h = 0;
      for (const b of b0) { h = Math.max(h, b.r - b.c[1]); for (const o of had) { const dx = x + b.c[0] - o.c[0], dz = z + b.c[2] - o.c[2], q = (b.r + o.r) * 0.95, e = q * q - dx * dx - dz * dz; if (e > 0) h = Math.max(h, o.c[1] + Math.sqrt(e) - b.c[1]); } }
      const roof = top + dome * Math.cos((x / w) * 1.35) * Math.cos((z / d) * 1.35) - h; if (roof < 0) continue; const snug = h + (half ? -0.03 * (z / d) + 0.006 * Math.abs(x / w) : 0.02 * Math.hypot(x / w, z / d)); if (snug < low) { low = snug; p.at = [x, h, z]; best = p; }
    }
    if (!best) { if (n > 80) break; continue; } best.spin = dice() * 6.283; best.tint = skin(kind, dice); out.push(best); had.push(...balls(best));
  }
  return out;
}
/** no two of one color: riper, greener, a bruised one now and then */
export function skin(kind: number, dice: () => number): V3 {
  const v = 0.86 + dice() * 0.24; dice(); const u = dice(), t: V3 = [v * (1 + (dice() - 0.5) * 0.08), v * (1 + (dice() - 0.5) * 0.1), v * (1 + (dice() - 0.5) * 0.1)];
  if (u < 0.035 && kind !== 9 && kind !== 11) return [t[0] * 0.66, t[1] * 0.55, t[2] * 0.6]; // gone soft and brown
  if (u < 0.12 && (kind === 0 || kind === 2 || kind === 7)) return [t[0] * 0.78, t[1] * (kind === 2 ? 2.4 : 1.25), t[2] * 1.1]; // still green on one tree's side
  if (u < 0.05 && kind === 11) return [t[0] * 3.4, t[1] * 0.42, t[2]]; return t; // a pepper turning red
}

/** how much sky is left at a point of a piece, 0 to 1: every neighbor takes what its ball covers */
const sky = (p: V3, n: V3, near: { c: V3; r: number }[]) => { let o = 0; for (const b of near) { const x = b.c[0] - p[0], y = b.c[1] - p[1], z = b.c[2] - p[2], q = x * x + y * y + z * z; if (q > b.r * b.r * 11) continue; const l = Math.sqrt(q) || 1, c = (x * n[0] + y * n[1] + z * n[2]) / l; if (c > -0.17) o += (c * 0.85 + 0.15) * Math.min(1, (b.r * b.r) / Math.max(q, b.r * b.r)); } return Math.exp(-1.6 * o) * (0.68 + 0.32 * Math.max(0, n[1])); };

interface Skins { p: V3[]; n: V3[]; uv: number[]; c: number[]; idx: number[] }
/** how finely a fruit is made: segments round the stem, rings between its two ends. Shape only: pores, ribs and leaves are in the normal picture */
export type Grain = readonly [number, number];
export const FINE: Grain = [9, 4], PLAIN: Grain = [6, 2];
const grown = ([s, r]: Grain, cell: number): Grain => (cell >= 30 ? [s + 3, r + 2] : TALL[cell] > 2 ? [s, r + 1] : [s, r]); // heads are big, ears and eggplants long
/** where a buyer's eye can be from a pile: before it, from low and far to right above, left to right (`lean`: the pile leans to the street as the stand's bed does) */
const eyes = (lean: boolean): V3[] => [0.15, 0.7, 1.3].flatMap((h) => [-1.3, -0.6, 0, 0.6, 1.3].map((a): V3 => { const y = Math.sin(h), c = Math.cos(h), z = c * Math.cos(a); return lean ? [c * Math.sin(a), y * 0.883 + z * 0.469, z * 0.883 - y * 0.469] : [c * Math.sin(a), y, z]; }));
/** the pieces' faces, darkened; below the height `rim` the crate's boards take light too. What no buyer can see is left out: buried pieces, backs, undersides */
function model(pieces: Piece[], rim: number, grain: Grain, eye: V3[] | null): Skins {
  const B: Skins = { p: [], n: [], uv: [], c: [], idx: [] }, all = pieces.flatMap((p, i) => balls(p).map((b) => ({ ...b, i }))), up: V3 = [0, 1, 0];
  pieces.forEach((p, own) => {
    const [S, I] = grown(grain, p.cell), E = I + 1, V = (I + 2) * (S + 1), r0 = girth(p.cell) * p.k, t = TALL[p.cell], size = r0 * Math.max(1, t), near = all.filter((b) => b.i !== own && Math.hypot(b.c[0] - p.at[0], b.c[1] - p.at[1], b.c[2] - p.at[2]) < size + b.r * 3.3), big = p.cell >= 30;
    if (eye && !big && Math.max(...[[0, 1, 0], [0, 0.7, 0.7], [0.6, 0.75, 0.25], [-0.6, 0.75, 0.25]].map((d) => sky(add(p.at, d as V3, r0), d as V3, near))) < 0.075) return; // buried
    const side = unit(Math.abs(p.axis[1]) < 0.9 ? cross(p.axis, up) : cross(p.axis, [1, 0, 0])), over = cross(p.axis, side), u0 = (p.cell % 4) / 4, w0 = 1 - Math.floor(p.cell / 4) / 8, lit = new Float32Array(V), pos: V3[] = [], nor: V3[] = [], slot = new Int32Array(V).fill(-1);
    const flat = Math.PI / S, fit = 1 + 0.5 * (1 - Math.cos(flat)); // a coarse ring lies inside the round one: pushed out by half of what it misses
    for (let r = 0, o = 0; r <= E; r++) { const f = (r / E) * Math.PI, cf = Math.cos(f), sf = Math.sin(f), q0 = (r / E) * (RINGS + 1); for (let j = 0; j <= S; j++, o++) {
      const a = (j / S) * 6.28318 + p.spin, R = between(p.cell, q0, (j / S) * ROUND) * p.k * fit, c = Math.cos(a), e = Math.sin(a), q: V3 = [side[0] * c + over[0] * e, side[1] * c + over[1] * e, side[2] * c + over[2] * e], y = cf * R * t, s = sf * R;
      const P: V3 = [p.at[0] + p.axis[0] * y + q[0] * s, p.at[1] + p.axis[1] * y + q[1] * s, p.at[2] + p.axis[2] * y + q[2] * s], n = unit([(p.axis[0] * cf) / t + q[0] * sf, (p.axis[1] * cf) / t + q[1] * sf, (p.axis[2] * cf) / t + q[2] * sf]);
      pos.push(P); nor.push(n); lit[o] = n[1] < -0.5 ? 0.03 : sky(P, n, near) * (P[1] < rim ? 1 - 0.45 * Math.min(1, (rim - P[1]) / 0.06) : 1);
    } }
    const put = (o: number) => { if (slot[o] >= 0) return slot[o]; const r = Math.floor(o / (S + 1)), j = o % (S + 1), g = 0.035 + 0.965 * lit[o]; slot[o] = B.p.length; B.p.push(pos[o]); B.n.push(nor[o]); B.uv.push(u0 + (0.004 + 0.992 * (j / S)) / 4, w0 - (0.006 + 0.988 * (r / E)) / 8); B.c.push(p.tint[0] * g, p.tint[1] * g, p.tint[2] * g); return slot[o]; };
    const face = (a: number, b: number, c: number) => {
      if (eye) { if (Math.max(lit[a], lit[b], lit[c]) < 0.08) return; const A = pos[a], X = pos[b], Y = pos[c], m = unit(cross([X[0] - A[0], X[1] - A[1], X[2] - A[2]], [Y[0] - A[0], Y[1] - A[1], Y[2] - A[2]])); if (!eye.some((e) => e[0] * m[0] + e[1] * m[1] + e[2] * m[2] > 0.02)) return; }
      B.idx.push(put(a), put(b), put(c)); };
    for (let r = 0; r <= I; r++) for (let j = 0; j < S; j++) { const a = r * (S + 1) + j, b = a + 1, c = a + S + 1, d = c + 1; if (r < I) face(a, c, d); else face(a, c, b); if (r > 0 && r < I) face(a, d, b); }
  });
  return B;
}
/** into the kit. `to` carries a point of the pile's box into the kit's frame, `turn` a direction */
function lay(k: Kit, m: Skins, to: (p: V3) => V3, turn: (d: V3) => V3) { const B = k.buf(FRUIT), v0 = B.vc; for (let i = 0; i < m.p.length; i++) { B.p.push(...k.w(...to(m.p[i]))); B.n.push(...k.wd(...turn(m.n[i]))); } for (const v of m.uv) B.uv.push(v); for (const v of m.c) B.c.push(v); for (const v of m.idx) B.idx.push(v0 + v); }
export const loose = (k: Kit, pieces: Piece[], grain: Grain) => lay(k, model(pieces, 0.035, grain, eyes(false)), (p) => p, (d) => d);
const piles = new Map<string, Piece[]>(), done = new Map<string, Skins>();
/** the pieces in one crate: `sold` 0 full, 1 lower, 2 half empty */
export function crate(kind: number, sold: 0 | 1 | 2, w: number, d: number, h: number): Piece[] {
  const key = `${kind}.${sold}`; let m = piles.get(key); if (!m) { let g = Math.imul(kind * 3 + sold + 1, 0x9e3779b1) >>> 0; piles.set(key, (m = pile(kind, w, d, h + (sold ? -0.012 : 0.024), 0.045, () => { g = (g + 0x6d2b79f5) >>> 0; let t = Math.imul(g ^ (g >>> 15), g | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, sold === 2))); } return m;
}
/** all of a crate's pieces very finely, for the picture and the heights its heap has from farther off (tools/streets/heapBake.ts) */
export const forBaking = (kind: number, w: number, d: number, h: number) => model(crate(kind, 0, w, d, h), h, [30, 13], null);
/** a crate's pile into the kit; one of each is made for a kind and `sold`, anything else would be seconds of work at the start */
export function heaped(k: Kit, kind: number, sold: 0 | 1 | 2, grain: Grain, lean: boolean, w: number, d: number, h: number, to: (p: V3) => V3, turn: (d: V3) => V3) {
  const key = `${kind}.${sold}.${grain[0]}.${lean}`; let m = done.get(key); if (!m) done.set(key, (m = model(crate(kind, sold, w, d, h), h, grain, eyes(lean)))); lay(k, m, to, turn);
}
/** one outer leaf of a cabbage or a lettuce on the ground: its own veins, cupped along the middle, its rim curled and waved; `dice` gives it its shape */
export function leaf(k: Kit, x: number, z: number, turn: number, size: number, cos: boolean, tint: V3, dice: () => number, fine = true) {
  const B = k.buf(FRUIT), N = fine ? 7 : 4, M = fine ? 6 : 4, cell = cos ? 30 : 31, [u0, u1, v0, v1] = cos ? [0.25, 0.53, 0.1, 0.97] : [0.4, 0.655, 0.28, 0.97], cup = 0.1 + dice() * 0.3, roll = 0.15 + dice() * 0.5, h0 = dice() * 6, h1 = dice() * 6, c = Math.cos(turn), n0 = Math.sin(turn), P: V3[] = [];
  const at = (i: number, j: number): V3 => { const t = i / N, s = (j / M) * 2 - 1, w = 0.44 * size * Math.sin(Math.PI * (0.1 + 0.84 * t)) ** 0.62 * (1 + 0.05 * Math.sin(t * 17 + h0 + s * 2)), a = (t - 0.5) * size, b = s * w, e = Math.abs(s);
    const y = 0.004 + size * (cup * 0.45 * e * e + roll * 0.42 * Math.max(0, t - 0.45) ** 2 * 1.6 + 0.045 * e * e * Math.sin(t * 9 + h1 + (s > 0 ? 2 : 0)) + 0.02 * Math.sin(t * 5 + h0)) + 0.02 * size; return [x + a * c - b * n0, Math.max(0.003, y), z + a * n0 + b * c]; };
  for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) P.push(at(i, j));
  const id = (i: number, j: number) => i * (M + 1) + j, V = B.vc;
  for (const face of fine ? [1, -1] : [1]) for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) {
    const a = P[id(Math.max(0, i - 1), j)], b = P[id(Math.min(N, i + 1), j)], d = P[id(i, Math.max(0, j - 1))], e = P[id(i, Math.min(M, j + 1))], n = unit(cross([e[0] - d[0], e[1] - d[1], e[2] - d[2]], [b[0] - a[0], b[1] - a[1], b[2] - a[2]])), p = P[id(i, j)], g = face > 0 ? 0.72 + 0.28 * Math.min(1, Math.abs((j / M) * 2 - 1) + 0.3) : 0.4;
    B.p.push(...k.w(...p)); B.n.push(...k.wd(n[0] * face, n[1] * face, n[2] * face)); B.uv.push(((cell % 4) + u0 + (u1 - u0) * (j / M)) / 4, 1 - (Math.floor(cell / 4) + v1 + (v0 - v1) * (i / N)) / 8); B.c.push(tint[0] * g, tint[1] * g, tint[2] * g);
  }
  const L = (N + 1) * (M + 1); for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = V + id(i, j), b = a + 1, d = a + M + 1, e = d + 1; B.idx.push(a, b, e, a, e, d); if (!fine) continue; const o = L; B.idx.push(a + o, e + o, b + o, a + o, d + o, e + o); }
  touch(k, x, 0.003, z, size * 0.62, 0.42); // (they lie in heaps: several of these add up)
}
/** the dark where something touches the sidewalk: soft, from its foot outward. `rim` in order round it, `r` how far it fades */
export function touch(k: Kit, x: number, y: number, z: number, r: number, deep: number, sx = 1) {
  const B = k.buf(CONTACT), o = B.vc, m = 8; const put = (a: number, f: number, v: number) => { B.p.push(...k.w(x + Math.cos(a) * r * f * sx, y, z + Math.sin(a) * r * f)); B.n.push(...k.wd(0, 1, 0)); B.uv.push(0, 0); B.c.push(v, v, v); };
  put(0, 0, deep); for (const [f, v] of [[0.62, deep * 0.85], [1, 0]]) for (let i = 0; i < m; i++) put((i / m) * 6.28318, f, v);
  for (let i = 0; i < m; i++) { const j = (i + 1) % m; B.idx.push(o, o + 1 + j, o + 1 + i, o + 1 + i, o + 1 + j, o + 1 + m + i, o + 1 + j, o + 1 + m + j, o + 1 + m + i); }
}
/** the same along a straight foot from a to b (x, z), fading toward `out` */
export function touchLine(k: Kit, a: [number, number], b: [number, number], out: [number, number], y: number, deep: number) {
  const B = k.buf(CONTACT), o = B.vc; for (const [p, f, v] of [[a, 0, deep], [b, 0, deep], [b, 0.45, deep * 0.62], [a, 0.45, deep * 0.62], [b, 1, 0], [a, 1, 0]] as const) { B.p.push(...k.w(p[0] + out[0] * f, y, p[1] + out[1] * f)); B.n.push(...k.wd(0, 1, 0)); B.uv.push(0, 0); B.c.push(v, v, v); }
  const up = (b[1] - a[1]) * out[0] - (b[0] - a[0]) * out[1] > 0; for (const q of [[0, 1, 2], [0, 2, 3], [3, 2, 4], [3, 4, 5]]) B.idx.push(...(up ? q : [q[0], q[2], q[1]]).map((i) => o + i));
}

export async function fruitMaterial(renderer: THREE.Renderer, quality: QualityName): Promise<THREE.Material> {
  const [map, relief] = await Promise.all([loadTexture(renderer, 'textures/streets/fruit_color', { quality }), loadTexture(renderer, 'textures/streets/fruit_normal', { quality, kind: 'normal' })]);
  const m = new THREE.MeshStandardNodeMaterial({ map, vertexColors: true }); m.name = 'fruitskin'; map.anisotropy = relief.anisotropy = 4;
  m.normalNode = normalMap(texture(relief));
  // apples, tomatoes and peppers have a sheen, eggplants more, citrus and onions little, potatoes and peaches none
  const cell = floor(uv().x.mul(4)).add(floor(uv().y.oneMinus().mul(8)).mul(4)), among = (a: number, b: number) => step(a - 0.5, cell).mul(step(cell, b + 0.5));
  m.roughnessNode = mix(mix(mix(float(0.86), float(0.66), among(0, 2).add(among(14, 18)).min(1)), float(0.5), among(3, 13).add(among(29, 29)).min(1)), float(0.38), among(26, 27)); m.metalness = 0; return m;
}
/** black, as see-through as the vertex color says */
export function contactMaterial(): THREE.Material { const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, vertexColors: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); m.colorNode = vec3(0); m.opacityNode = vertexColor().x; m.name = 'contactdark'; return m; }
