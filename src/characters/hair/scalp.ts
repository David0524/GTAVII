/**
 * The head under a groom, measured from its own mesh: how far the skin is from the skull's centre in every direction (a cube
 * map of ray hits), where the ears are, and a hairline drawn relative to that head's eyes, ears and crown. Hair grown on it
 * therefore always starts at this head's hairline and lies on this head's scalp, whichever head it is.
 * Pure data (no three.js): runs in the page, a worker or node.
 */
export type V3 = [number, number, number];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const mad = (a: V3, b: V3, k: number): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export interface HeadSurface {
  /** bind-space positions (metres, y up, the face toward +z) */
  pos: ArrayLike<number>; idx: ArrayLike<number>; /** indices of the skin (cards and lashes come after) */ skinIdx: number;
  /** 0 = skin */ kind: ArrayLike<number>;
  /** baked scalp-hair weight 0..255, where the head has one: gives the front hairline's height */ hairW?: ArrayLike<number>;
  eyeY: number; /** the head joint (nearest things to it are inside the skull) */ centre: V3;
}
/** [degrees round from the front, mm above the eye line], one side, front to nape, for a head of 106 mm from eyes to crown */
export type Hairline = [number, number][];
export const HAIRLINES: Record<'woman' | 'man' | 'receding' | 'natural' | 'round', Hairline> = {
  // forehead, temple, before the ear, round the ear, behind it, the nape
  // (drawn with the ear at 102 degrees: setHairline moves it to this head's ear)
  woman: [[0, 0], [18, -1], [30, -9], [42, -23], [54, -40], [66, -53], [76, -66], [83, -84], [88, -86], [92, -70], [98, -65], [106, -72], [112, -90], [117, -112], [125, -128], [145, -133], [165, -136], [180, -133]],
  man: [[0, 0], [18, 2], [31, 0], [42, -13], [52, -32], [62, -50], [74, -66], [80, -98], [88, -102], [92, -71], [98, -65], [106, -72], [112, -90], [117, -112], [125, -127], [145, -132], [165, -134], [180, -131]],
  receding: [[0, 7], [14, 10], [26, 20], [36, 14], [46, -10], [55, -34], [64, -52], [74, -66], [80, -96], [88, -100], [92, -71], [98, -65], [106, -72], [112, -90], [117, -112], [125, -127], [145, -132], [165, -134], [180, -131]],
  round: [[0, 0], [10, -1], [20, -5], [30, -12], [40, -22], [50, -34], [60, -47], [72, -64], [81, -84], [88, -88], [92, -70], [98, -65], [106, -72], [112, -90], [117, -110], [125, -122], [145, -126], [165, -128], [180, -125]],
  natural: [[0, 0], [20, -2], [34, -9], [45, -22], [54, -39], [64, -52], [74, -66], [81, -84], [88, -88], [92, -70], [98, -65], [106, -72], [112, -90], [117, -110], [125, -122], [145, -126], [165, -128], [180, -125]],
};

const N = 40, FACES = 6;
const AX: [V3, V3, V3][] = [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 1, 0], [0, 0, 1]], [[0, 1, 0], [1, 0, 0], [0, 0, 1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [1, 0, 0], [0, 1, 0]]];

export class Scalp {
  c: V3 = [0, 0, 0]; s = 1; eyeY = 0; topY = 0;
  /** mm above the eyes of the front hairline (before a style's own offset) */ front = 62;
  /** first and last skin hit per cube-map corner: under the ear, and over it */
  private rIn = new Float32Array(FACES * (N + 1) * (N + 1)); private rOut = new Float32Array(FACES * (N + 1) * (N + 1));
  private line: Hairline = HAIRLINES.woman; /** degrees round to the ear's middle */ ear = 102;
  constructor(h?: HeadSurface) { if (h) { const g = this.measure(h); while (!g.next().done); } }
  /** the measuring in slices (slice.ts): `const sc = new Scalp(); yield* sc.measure(head)` */
  *measure(h: HeadSurface): Generator<void, void> {
    let t0 = performance.now(); const rest = () => performance.now() - t0 > 2.5;
    const { pos: P, idx: I, kind } = h; this.eyeY = h.eyeY;
    // the skull's middle: halfway from forehead to the back of the head, a little above the eyes
    let z0 = Infinity, z1 = -Infinity, top = -Infinity, x0 = 0, nx = 0;
    for (let v = 0; v < P.length / 3; v++) { if (kind[v]) continue; const y = P[v * 3 + 1]; if (y > top) top = y; if (y > h.eyeY + 0.045 && y < h.eyeY + 0.075) { z0 = Math.min(z0, P[v * 3 + 2]); z1 = Math.max(z1, P[v * 3 + 2]); x0 += P[v * 3]; nx++; } }
    this.topY = top; this.s = (top - h.eyeY) / 0.106; this.c = [nx ? x0 / nx : h.centre[0], h.eyeY + 0.012 * this.s, (z0 + z1) / 2];
    const c = this.c, S = N + 1;
    this.rIn.fill(Infinity);
    for (let t = 0; t < h.skinIdx; t += 3) {
      if ((t & 511) < 3 && rest()) { yield; t0 = performance.now(); }
      const a = I[t], b = I[t + 1], d = I[t + 2]; if (kind[a]) continue;
      const A: V3 = [P[a * 3] - c[0], P[a * 3 + 1] - c[1], P[a * 3 + 2] - c[2]], B: V3 = [P[b * 3] - c[0], P[b * 3 + 1] - c[1], P[b * 3 + 2] - c[2]], D: V3 = [P[d * 3] - c[0], P[d * 3 + 1] - c[1], P[d * 3 + 2] - c[2]];
      const e1 = sub(B, A), e2 = sub(D, A), n = cross(e1, e2), nA = dot(n, A), nn = dot(n, n); if (nn < 1e-18) continue;
      for (let f = 0; f < FACES; f++) {
        const [m, u, w] = AX[f]; const ma = dot(m, A), mb = dot(m, B), md = dot(m, D); if (ma < 0.012 || mb < 0.012 || md < 0.012) continue;
        const ua = dot(u, A) / ma, ub = dot(u, B) / mb, ud = dot(u, D) / md, wa = dot(w, A) / ma, wb = dot(w, B) / mb, wd = dot(w, D) / md;
        const i0 = Math.max(0, Math.ceil((Math.min(ua, ub, ud) + 1) / 2 * N - 1e-4)), i1 = Math.min(N, Math.floor((Math.max(ua, ub, ud) + 1) / 2 * N + 1e-4)), j0 = Math.max(0, Math.ceil((Math.min(wa, wb, wd) + 1) / 2 * N - 1e-4)), j1 = Math.min(N, Math.floor((Math.max(wa, wb, wd) + 1) / 2 * N + 1e-4));
        for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
          const U = i / N * 2 - 1, W = j / N * 2 - 1, ab = (ub - ua) * (W - wa) - (wb - wa) * (U - ua), bd = (ud - ub) * (W - wb) - (wd - wb) * (U - ub), da = (ua - ud) * (W - wd) - (wa - wd) * (U - ud);
          if (!((ab >= -1e-6 && bd >= -1e-6 && da >= -1e-6) || (ab <= 1e-6 && bd <= 1e-6 && da <= 1e-6))) continue;
          const dir = norm([m[0] + u[0] * U + w[0] * W, m[1] + u[1] * U + w[1] * W, m[2] + u[2] * U + w[2] * W]), dn = dot(n, dir); if (Math.abs(dn) < 1e-12) continue;
          const r = nA / dn; if (r < 0.045 || r > 0.25) continue;
          const k = (f * S + i) * S + j; if (r < this.rIn[k]) this.rIn[k] = r; if (r > this.rOut[k]) this.rOut[k] = r;
        }
      }
    }
    // directions with no skin (the open neck): the nearest known radius, spread out
    for (let f = 0; f < FACES; f++) for (let it = 0; it < 60; it++) {
      if (rest()) { yield; t0 = performance.now(); }
      let open = 0; const add: [number, number][] = [];
      for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) { const k = (f * S + i) * S + j; if (this.rOut[k]) continue; open++; let s = 0, n = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, y = j + b; if (x < 0 || y < 0 || x > N || y > N) continue; const r = this.rOut[(f * S + x) * S + y]; if (r) { s += r; n++; } } if (n) add.push([k, s / n]); }
      for (const [k, r] of add) { this.rOut[k] = r; this.rIn[k] = r; } if (!open || !add.length) break;
    }
    yield;
    // the ear: where the outermost skin stands off the skull beside the head
    let es = 0, en = 0;
    for (let a = 78; a <= 126; a += 2) for (const sd of [-1, 1]) for (let u = -48; u <= 0; u += 4) { const t = a * Math.PI / 180, e = Math.asin(clamp((u * this.s / 1000 - (c[1] - h.eyeY)) / 0.085, -1, 1)), d: V3 = [sd * Math.sin(t) * Math.cos(e), Math.sin(e), Math.cos(t) * Math.cos(e)], k = this.r(d, true) - this.r(d); if (k > 0.003) { es += a * k; en += k; } }
    this.ear = clamp(en > 0.05 ? es / en : 102, 90, 112);
    // the front hairline's height on this head: its baked weight where it has one, else 62% of the way up
    let line = Infinity;
    if (h.hairW) for (let v = 0; v < P.length / 3; v++) if (!kind[v] && h.hairW[v] > 110 && Math.abs(P[v * 3] - c[0]) < 0.014 && P[v * 3 + 2] > c[2] + 0.03) line = Math.min(line, P[v * 3 + 1]);
    this.front = clamp(Number.isFinite(line) ? (line - h.eyeY) / this.s * 1000 : 62, 52, 72);
  }
  setHairline(l: Hairline) { const e = this.ear - 102; this.line = l.map(([a, h]) => [a + e * smooth(60, 88, a) * smooth(178, 122, a), h]); }
  private at(R: Float32Array, d: V3): number {
    const a = [Math.abs(d[0]), Math.abs(d[1]), Math.abs(d[2])], f = a[0] >= a[1] && a[0] >= a[2] ? (d[0] > 0 ? 0 : 1) : a[1] >= a[2] ? (d[1] > 0 ? 2 : 3) : d[2] > 0 ? 4 : 5;
    const [m, u, w] = AX[f], q = dot(m, d) || 1, U = clamp((dot(u, d) / q + 1) / 2) * N, W = clamp((dot(w, d) / q + 1) / 2) * N, i = Math.min(N - 1, Math.floor(U)), j = Math.min(N - 1, Math.floor(W)), x = U - i, y = W - j, S = N + 1, k = (f * S + i) * S + j;
    return (R[k] * (1 - y) + R[k + 1] * y) * (1 - x) + (R[k + S] * (1 - y) + R[k + S + 1] * y) * x;
  }
  /** skin radius in a unit direction (the skull's side; `over`: outside the ear) */
  r(d: V3, over = false) { return this.at(over ? this.rOut : this.rIn, d); }
  dir(p: V3): V3 { return norm(sub(p, this.c)); }
  point(d: V3, h: number, over = false): V3 { return mad(this.c, d, this.r(d, over) + h); }
  /** outward skin normal, smoothed over ~12 mm (the ears and folds must not steer hair) */
  normal(d: V3, over = false): V3 {
    const a = norm(cross(Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], d)), b = cross(d, a), e = 0.07;
    const g = (t: V3) => (this.r(norm(mad(d, t, e)), over) - this.r(norm(mad(d, t, -e)), over)) / (2 * e * this.r(d, over));
    return norm(mad(mad(d, a, -clamp(g(a), -0.8, 0.8)), b, -clamp(g(b), -0.8, 0.8)));
  }
  /** degrees round from the front (0) to the back (180), either side */
  az(d: V3) { return Math.abs(Math.atan2(d[0], d[2])) * 180 / Math.PI; }
  /** mm above the eye line, on a standard head */
  up(d: V3) { return ((this.c[1] + d[1] * this.r(d)) - this.eyeY) / this.s * 1000; }
  /** signed distance (mm, standard head) inside the hairline: > 0 where hair grows */
  inside(d: V3): number {
    const az = this.az(d), y = this.up(d) - this.front, K = 1.45, L = this.line; let best = Infinity, yl = L[L.length - 1][1];
    for (let i = 0; i + 1 < L.length; i++) {
      const [a0, h0] = L[i], [a1, h1] = L[i + 1], ex = (a1 - a0) * K, ey = h1 - h0, px = (az - a0) * K, py = y - h0, t = clamp((px * ex + py * ey) / (ex * ex + ey * ey || 1));
      best = Math.min(best, Math.hypot(px - ex * t, py - ey * t)); if (az >= a0 && az <= a1) yl = h0 + ey * ((az - a0) / (a1 - a0 || 1));
    }
    return y >= yl ? best : -best;
  }
}
