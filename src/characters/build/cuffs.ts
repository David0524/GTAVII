/**
 * Cuffs of the draped kits. Each point of a kit is bound to the nearest body points, and near the wrist those are the thumb and the back of the hand:
 * on another arm, or with a hand turned, the cuff was pulled out into spikes and wings. A cuff goes with the forearm alone, and stays a ring round it.
 */
import { JOINT_INDEX as JI, JOINTS } from '../rig';
import type { GarmentAsset } from './garmentFit';

const HAND = (['l', 'r'] as const).map((s) => { const own = new Set<number>(); JOINTS.forEach((j, i) => { const n = (j as unknown as { name?: string }).name ?? String(j); if (new RegExp(`^(hand|thumb|index|middle|ring|pinky).*_${s}$`).test(n)) own.add(i); }); return own; });
const done = new WeakSet<GarmentAsset>();
/** the hand's share of a sleeve's bone weights goes to the forearm (in the asset, once) */
export function cuffsToForearm(g: GarmentAsset) {
  if (done.has(g)) return; done.add(g); const { sj, sw, slot } = g; if (!slot) return;
  for (let v = 0; v < slot.length; v++) {
    for (const [k, fore] of [[0, JI.lowerarm_l], [1, JI.lowerarm_r]] as const) {
      let w = 0; for (let c = 0; c < 4; c++) if (HAND[k].has(sj[v * 4 + c])) { w += sw[v * 4 + c]; sw[v * 4 + c] = 0; }
      if (!w) continue; let to = -1; for (let c = 0; c < 4; c++) if (sj[v * 4 + c] === fore && sw[v * 4 + c]) to = c;
      if (to < 0) to = [0, 1, 2, 3].find((c) => !sw[v * 4 + c])!; sj[v * 4 + to] = fore; sw[v * 4 + to] += w;
    }
  }
}
const BIN = 0.012, UP = 0.09;
/** the last 9 cm of each sleeve, layer by layer: nothing stands out further from the arm than a little over what is usual at its place (in place) */
export function roundCuffs(g: GarmentAsset, Q: Float32Array, J: Float32Array) {
  const { sj, sw, slot } = g; if (!slot) return;
  for (const [fore, hand] of [[JI.lowerarm_l, JI.hand_l], [JI.lowerarm_r, JI.hand_r]] as const) {
    const o = [J[hand * 3], J[hand * 3 + 1], J[hand * 3 + 2]], d = [0, 1, 2].map((k) => o[k] - J[fore * 3 + k]), L = Math.hypot(d[0], d[1], d[2]); for (let k = 0; k < 3; k++) d[k] /= L;
    for (const layer of [1, 3]) {
      const V: number[] = [], T: number[] = []; let end = -Infinity;
      for (let v = 0; v < slot.length; v++) { if (slot[v] !== layer) continue; let w = 0; for (let c = 0; c < 4; c++) if (sj[v * 4 + c] === fore) w += sw[v * 4 + c]; if (w < 128) continue; const t = (Q[v * 3] - o[0]) * d[0] + (Q[v * 3 + 1] - o[1]) * d[1] + (Q[v * 3 + 2] - o[2]) * d[2]; if (t < -0.16) continue; V.push(v); T.push(t); }
      if (V.length < 12) continue; const far = [...T].sort((a, b) => a - b); end = far[Math.floor(far.length * 0.92)]; if (end < -0.13) continue; // (a short or rolled sleeve: no cuff here)
      const n = Math.ceil((UP + 0.05) / BIN), C = new Float64Array(n * 4), rs: number[][] = Array.from({ length: n }, () => []), at = (t: number) => Math.max(0, Math.min(n - 1, Math.floor((end - t) / BIN)));
      // each ring's own middle (the arm does not lie in it), then its usual radius
      V.forEach((v, i) => { const b = at(T[i]) * 4; for (let k = 0; k < 3; k++) C[b + k] += Q[v * 3 + k] - d[k] * (T[i]) - o[k]; C[b + 3]++; });
      const mid = (b: number) => { const c = [0, 0, 0, 0]; for (const [q, w] of [[b - 1, 1], [b, 2], [b + 1, 1]]) if (q >= 0 && q < n) for (let k = 0; k < 4; k++) c[k] += C[q * 4 + k] * w; return c.slice(0, 3).map((x) => x / (c[3] || 1)); }, M = Array.from({ length: n }, (_, b) => mid(b));
      const rel = (i: number) => { const v = V[i], m = M[at(T[i])], q = [0, 1, 2].map((k) => Q[v * 3 + k] - o[k] - d[k] * T[i] - m[k]); return { q, r: Math.hypot(q[0], q[1], q[2]) }; };
      V.forEach((_, i) => rs[at(T[i])].push(rel(i).r)); const usual = Array.from({ length: n }, (_, b) => { const l = [...(rs[b - 1] ?? []), ...rs[b], ...(rs[b + 1] ?? [])].sort((x, y) => x - y); return l.length ? l[Math.floor(l.length * 0.6)] : Infinity; });
      V.forEach((v, i) => {
        const b = at(T[i]); if (b >= Math.floor(UP / BIN) || !Number.isFinite(usual[b])) return; const { q, r } = rel(i), most = usual[b] * (T[i] > end - 0.03 ? 1.05 : 1.15), past = T[i] - end - 0.006;
        if (r > most) { const f = most / r - 1; for (let k = 0; k < 3; k++) Q[v * 3 + k] += q[k] * f; }
        if (past > 0) for (let k = 0; k < 3; k++) Q[v * 3 + k] -= d[k] * past; // (nor hang below the cuff's edge)
      });
    }
  }
}
