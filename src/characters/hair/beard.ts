/**
 * Beards, moustaches and sideburns grown out of the skin of our generated heads (passers-by), the way hairlines are (styles.ts `edge`):
 * a soft tone on the skin where hair grows, short single hairs over it, close together in the middle of the area and thinning out over its
 * edge, longest on the chin. Before, they were stacked shells cut to an outline: a gray slab standing off the cheek. Pure data (no three.js).
 */
import { faceMasks, type FaceFrame } from '../build/face';
import { PART, type Fields } from '../build/fields';
import type { Groom } from './groom';
import { smooth, norm, mad, cross, sub, dot, lerp, type V3 } from './scalp';

export interface BeardOn { /** the body's own arrays, bind pose */ pos: ArrayLike<number>; nrm: ArrayLike<number>; idx: ArrayLike<number>; /** skin of the head or neck */ skin: (v: number) => boolean; face: FaceFrame; /** where the front of the ear meets the cheek, z (measured by `earFront`); without it, a usual place from the head's middle */ ear?: number; /** a heavy moustache: more and longer hairs */ thick?: boolean; /** half the mouth's width: no hair grows on the lips */ lips?: number; /** the body stands this much higher than its face frame, m */ lift: number }
export const BEARDS = /^(beard|goatee|horseshoe|moustache|moustacheSideburns|sideburns)$/;

/** what grows on a face under a bald head: no sideburns, which with no hair above them stood alone on the cheek as a gray block */
export const underBald = (kind: string): string => (kind === 'sideburns' ? 'none' : kind === 'moustacheSideburns' ? 'moustache' : kind);

/** a groom whose hairs move with the skin they grow from: `on`, the body's vertex under each of its vertices */
export interface SkinGroom extends Groom { on: Uint32Array }
/** z where the ear's front meets the cheek: from the ear's rim (the widest of the head just under the eyes) forward to where the side stops falling in */
export function earFront(pos: ArrayLike<number>, skin: (v: number) => boolean, eyeY: number, noseZ: number): number | undefined {
  const w = new Float32Array(40), n = pos.length / 3; for (let v = 0; v < n; v++) { const y = eyeY - pos[v * 3 + 1], b = Math.floor((noseZ - 0.04 - pos[v * 3 + 2]) / 0.003); if (y > 0.006 && y < 0.024 && b >= 0 && b < 40 && skin(v)) w[b] = Math.max(w[b], Math.abs(pos[v * 3])); }
  let rim = 0; for (let b = 0; b < 40; b++) if (w[b] > w[rim]) rim = b; if (!w[rim]) return undefined;
  let b = rim; while (b > 1 && !(w[b] && w[b] < w[rim] - 0.006 && w[b] - w[b - 1] < 0.0016)) b--; return b > 1 ? noseZ - 0.04 - (b + 0.5) * 0.003 : undefined;
}
/** detail 1: about 1 m; 0.25: 3 m; under 0.1 the tone alone, a little raised */
export function* beardSteps(o: BeardOn, kind: string, coily: boolean, seed: number, detail: number): Generator<void, SkinGroom | null> {
  let sd = (seed ^ 0x2545f491) >>> 0; const rnd = () => { sd = (sd + 0x6d2b79f5) >>> 0; let t = sd; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const ff = o.face, s = ff.eyeDist / 0.064, mm = s / 1000, n = o.pos.length / 3, P = o.pos, N = o.nrm, I = o.idx;
  const yLow = ff.chin[1] - 0.07 * s, yHigh = ff.eyeL[1] + 0.035 * s, one = new Float32Array(3), F = { part: [PART.head] } as unknown as Fields, m = new Array(7).fill(0);
  // how much hair grows at a vertex, 0..1, and how long, mm
  const W = new Float32Array(n), Lm = new Float32Array(n), /** a moustache is the thickest of it */ D = new Float32Array(n); let t0 = performance.now(), any = false;
  // a moustache on a measured mouth: it starts under the nose, follows the lip's edge outward and down, and narrows to nothing past its corner
  const W4 = /moust|beard|goatee|horseshoe/i.test(kind), lipHair = (x: number, y: number, z: number) => {
    const t = Math.abs(x - ff.mouth[0]) / (o.lips! * (o.thick ? 1.2 : 1.08)); if (t > 1.05 || z < ff.headCenter[2] + 0.035 * s) return 0;
    const hi = lerp((ff.noseBase ?? ff.mouth[1] + 0.017 * s) - 0.0015 * s, ff.mouth[1] + 0.0005 * s, t ** 1.9), lo = lerp(ff.mouth[1] + 0.0052 * s, ff.mouth[1] - 0.0035 * s, t ** 1.6), e = 0.0022 * s;
    return smooth(lo - e, lo + e, y) * smooth(hi + e, hi - e, y) * smooth(1.04, 0.72, t) * (1 - 0.35 * smooth(0.12, 0, t));
  };
  for (let v = 0; v < n; v++) {
    if ((v & 255) === 0 && performance.now() - t0 > 2) { yield; t0 = performance.now(); }
    const y = P[v * 3 + 1] - o.lift; if (y < yLow || y > yHigh || !o.skin(v)) continue;
    one[0] = P[v * 3]; one[1] = y; one[2] = P[v * 3 + 2]; faceMasks(0, one, F, ff, m); const ax = Math.abs(one[0]) / s, chin = smooth(0.03, 0.008, ax) * smooth(ff.mouth[1] - 0.012 * s, ff.chin[1] + 0.004 * s, y);
    const stub = kind === 'stubble', mous = kind === 'sideburns' ? 0 : o.lips && !stub && W4 ? lipHair(one[0], y, one[2]) : m[4], hs = ff.headRadius / 0.117, front = o.ear === undefined ? (one[2] - ff.headCenter[2]) / hs : (one[2] - o.ear) / hs - 0.027,
      // the strip before the ear, from the hair down to the jaw (the face's own mask for it misses these narrower heads)
      side = /sideburns/i.test(kind) || kind === 'beard' || stub ? smooth(0.55, 0.8, Math.abs(N[v * 3])) * smooth(-0.03, -0.022, front) * smooth(0.006, -0.006, front) * smooth(ff.mouth[1] - (kind === 'beard' ? 0.03 : -0.004) * hs, ff.mouth[1] + (kind === 'beard' ? -0.01 : 0.016) * hs, y) * smooth(ff.eyeL[1] + 0.034 * hs, ff.eyeL[1] + 0.016 * hs, y) : 0;
    const beard = kind === 'beard' || stub ? m[2] : kind === 'goatee' ? m[2] * smooth(0.034, 0.02, ax) : kind === 'horseshoe' ? m[2] * smooth(0.012, 0.018, ax) * smooth(0.036, 0.028, ax) * smooth(ff.chin[1] - 0.004 * s, ff.chin[1] + 0.008 * s, y) : 0;
    // (shaved skin: nothing above the line from the mouth's corner up to the front of the ear)
    const line = stub ? smooth(0.010, -0.020, (y - lerp(ff.mouth[1] + 0.012 * s, ff.eyeL[1] - 0.012 * s, smooth(0.02, -0.022, front))) / s) * Math.max(smooth(-0.022, -0.014, front), smooth(ff.mouth[1] - 0.002 * s, ff.mouth[1] - 0.014 * s, y)) : 1, w = Math.min(1, Math.max(mous, side * 0.9 * line, beard * line)); if (w < 0.02) continue; W[v] = w; any = true;
    if (o.lips && ((one[0] - ff.mouth[0]) / (o.lips + 0.002 * s)) ** 2 + ((y - ff.mouth[1]) / ((stub ? 0.0095 : 0.0048) * s)) ** 2 < 1) { W[v] = 0; continue; }
    D[v] = w === mous && !stub ? (o.thick ? 5.5 : o.ear !== undefined ? 3.2 : 2.1) : 1; Lm[v] = stub ? 2 : w === mous ? (o.thick ? 11.5 : 8.5) : w === beard ? lerp(8, 17, chin) : 9;
  }
  if (!any) return null;
  const pos: number[] = [], nor: number[] = [], tan: number[] = [], uv: number[] = [], hA: number[] = [], ix: number[] = [], on: number[] = [];
  const comb = (p: V3, nn: V3): V3 => { const out = Math.sign(p[0] || 1) * (0.12 + 0.6 * smooth(0.003, 0.03, Math.abs(p[0]) / s)); const d: V3 = [out * (p[1] - o.lift > ff.mouth[1] ? 1 : 0.35), -1, p[2] < ff.headCenter[2] + 0.05 * s ? -0.25 : 0.12]; return norm(mad(d, nn, -dot(d, nn))); };
  const at = (v: number): V3 => [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]], na = (v: number): V3 => norm([N[v * 3], N[v * 3 + 1], N[v * 3 + 2]]);
  // ---- the tone: the face's own triangles there, just off the skin
  const far = detail < 0.1, off = (far ? 1.6 : detail < 0.5 ? 0.9 : 0.45) * mm, id = new Int32Array(n).fill(-1), tris: number[] = [], area: number[] = []; let total = 0;
  const vert = (v: number) => { if (id[v] < 0) { id[v] = pos.length / 3; const nn = na(v), p = at(v), c = smooth(0.22, 1, W[v]); pos.push(...mad(p, nn, off)); nor.push(...nn); tan.push(...comb(p, nn)); uv.push(1, 0); hA.push(c * (far ? 0.95 : 0.72), 0, 0.5, 1); on.push(v); } return id[v]; };
  for (let i = 0; i < I.length; i += 3) {
    if ((i & 1023) === 0 && performance.now() - t0 > 2) { yield; t0 = performance.now(); }
    const a = I[i], b = I[i + 1], c = I[i + 2], w = Math.max(W[a], W[b], W[c]); if (w < 0.05) continue;
    if (kind !== 'stubble') ix.push(vert(a), vert(b), vert(c)); /* (stubble: the painted shadow is its tone) */ const k = cross(sub(at(b), at(a)), sub(at(c), at(a))), ar = 0.5 * Math.hypot(k[0], k[1], k[2]); tris.push(i); total += ar * (D[a] * W[a] + D[b] * W[b] + D[c] * W[c]) / 3; area.push(total);
  }
  // ---- the hairs: a card holds seven; about nine cards a square centimetre
  const stubble = kind === 'stubble', segs = stubble ? 1 : 2, cards = far ? 0 : Math.min(stubble ? 1500 : 2200, Math.round((total / (s * s)) * 1e4 * (stubble ? 9 : kind === 'sideburns' && o.ear !== undefined ? 70 : kind === 'moustacheSideburns' && o.ear !== undefined ? 26 : 15) * detail)), wide = Math.min(1.7, 1 / Math.sqrt(detail)), under = Math.round(cards * 0.4); let q = 0;
  for (let k = 0; k < cards; k++) {
    if ((k & 63) === 0 && performance.now() - t0 > 2) { yield; t0 = performance.now(); }
    const want = ((k + rnd()) / cards) * total; while (q < area.length - 1 && area[q] < want) q++;
    const i = tris[q], ids = [I[i], I[i + 1], I[i + 2]]; let b1 = rnd(), b2 = rnd(); if (b1 + b2 > 1) { b1 = 1 - b1; b2 = 1 - b2; } const bw = [1 - b1 - b2, b1, b2];
    let w = 0, len = 0; const p: V3 = [0, 0, 0], nn: V3 = [0, 0, 0]; for (let e = 0; e < 3; e++) { const v = ids[e], f = bw[e]; w += W[v] * f; len += Lm[v] * f; for (let c = 0; c < 3; c++) { p[c] += P[v * 3 + c] * f; nn[c] += N[v * 3 + c] * f; } }
    if (w < 0.06) continue; const nu = norm(nn), d0 = comb(p, nu), turn = (rnd() - 0.5) * 2 * (coily ? 1.4 : 0.42), sx = cross(nu, d0), d = norm([d0[0] * Math.cos(turn) + sx[0] * Math.sin(turn), d0[1] * Math.cos(turn) + sx[1] * Math.sin(turn), d0[2] * Math.cos(turn) + sx[2] * Math.sin(turn)]), S = cross(d, nu);
    // (`under`: the deeper, darker hairs; the rest lie over them and stand a little further out)
    const sb = !stubble && o.ear !== undefined && Math.abs(p[0] - ff.mouth[0]) > 0.045 * s, dark = k % 5 < 2, dep = (dark ? 0.35 + 0.25 * rnd() : 0.7 + 0.3 * rnd()) * (sb ? 0.55 : 1) + (sb ? 0.42 : 0), cr = rnd(), hw = (stubble ? lerp(3, 3.8, rnd()) : sb ? lerp(1.9, 3, rnd()) : lerp(3, 4.6, rnd())) * wide * mm, rise = (stubble ? 0.35 : dark ? 0.5 : lerp(0.8, 2.6, rnd())) * smooth(0.1, 0.7, w) * mm; void under;
    len = stubble ? lerp(6, 7.5, rnd()) : len * (sb ? 1.35 : 1) * lerp(0.65, 1.1, rnd()) * (lerp(0.55, 1, smooth(0.1, 0.7, w))); const seam = ff.mouth[1] + o.lift; let L = len * mm; if (p[1] > seam && d[1] < -0.2) L = Math.min(L, (p[1] - seam + 0.0005 * s) / -d[1]); if (L < (stubble ? 0.7 : 1.5) * mm) continue;
    // single hairs, weaker toward the edge (material.ts: 0.2 strong .. 0.4 faint)
    const mark = stubble ? 0.47 : 0.4 - 0.2 * (0.3 + 0.7 * smooth(0.1, 0.7, w)), tile = stubble ? 14 : coily ? 15 : 5, col = tile % 8, row = tile >> 3, span = stubble ? L / (hw * 2) / 4 : coily ? Math.min(1, L / (hw * 2) / 4) : 1, v0 = stubble ? (1 - span) * rnd() : (1 - span) * rnd(), flip = rnd() < 0.5 ? 1 : -1, base = pos.length / 3, root = ids[bw[0] >= bw[1] && bw[0] >= bw[2] ? 0 : bw[1] >= bw[2] ? 1 : 2];
    for (let j = 0; j <= segs; j++) { const t = j / segs, c = mad(mad(p, d, L * t), nu, off * (stubble ? 0.4 : 1) + 0.25 * mm + rise * Math.sin(t * 2.2)), h = hw * (1 - 0.35 * t); for (const e of [-1, 1]) { pos.push(...mad(c, S, h * e)); nor.push(...norm(mad(nu, S, 0.25 * e))); tan.push(...d); uv.push((col + flip * e * 0.47 + 0.5) / 8, 1 - (row + Math.min(0.992, Math.max(0.004, v0 + span * t))) / 2); hA.push(t, stubble ? Math.min(1, w * 1.5) : dep, cr, mark); on.push(root); } if (j) { const b = base + j * 2; ix.push(b - 2, b - 1, b, b - 1, b + 1, b); } }
  }
  if (!pos.length) return null;
  return { position: Float32Array.from(pos), normal: Float32Array.from(nor), tangent: Float32Array.from(tan), uv: Float32Array.from(uv), hA: Float32Array.from(hA), index: Uint32Array.from(ix), vertexCount: pos.length / 3, on: Uint32Array.from(on) };
}
