/**
 * Under a jacket (draped kits). A thigh coming forward went through the front of the jacket and left slivers of its hem outside (Nick, every step: movement's film of
 * 24 Dec): the trousers well under it are not drawn, and the cloth goes all the way with its swinging bones (garmentFit.ts skirtSkin). And the shirt cuff stays in its
 * sleeve. ?oldhang
 */
import { JOINT_INDEX as JI } from '../rig';
import type { GarmentAsset } from './garmentFit';

export const OLD_HANG = typeof location !== 'undefined' && location.search.includes('oldhang');
const st = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** the longest a jacket hangs under the hip joints (m); past it, a coat */
const LONGEST = 0.34, TRUNK = new Set([JI.pelvis, JI.spine_01, JI.spine_02, JI.thigh_l, JI.thigh_r, JI.calf_l, JI.calf_r, JI.root]);

const CELL = 0.05, WIDE = 0.03, HI = 0.036;
/** the jacket's skirt drawn in to the trousers where it stands off them (the corners at the vents stood out like wings); smoothly, so the shell and its turned edge move as one */
export function jacketClose(g: GarmentAsset, Q: Float32Array, J: Float32Array) {
  const { slot, sj, sw, idx } = g; if (OLD_HANG || !slot?.includes(3) || !slot.includes(2)) return;
  const n = slot.length, hip = (J[JI.thigh_l * 3 + 1] + J[JI.thigh_r * 3 + 1]) / 2, mx = J[JI.pelvis * 3], V: number[] = []; let hem = Infinity, legs = Infinity;
  for (let v = 0; v < n; v++) { const y = Q[v * 3 + 1]; if (slot[v] === 2) { if (y < legs) legs = y; } else if (slot[v] === 3 && y < hip + 0.1) { let w = 0; for (let c = 0; c < 4; c++) if (TRUNK.has(sj[v * 4 + c])) w += sw[v * 4 + c]; if (w > 200) { V.push(v); if (y < hem) hem = y; } } }
  if (!V.length || hem < hip - LONGEST || legs > hip - 0.6) return;
  const N = new Float32Array(n * 3); for (let i = 0; i < idx.length; i += 3) { const t = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3]; if (slot[idx[i]] !== 2) continue; const e = [0, 1, 2].map((k) => Q[t[1] + k] - Q[t[0] + k]), f = [0, 1, 2].map((k) => Q[t[2] + k] - Q[t[0] + k]), m = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; for (const a of t) for (let k = 0; k < 3; k++) N[a + k] += m[k]; }
  const put = (G: Map<string, number[]>, k: string, v: number) => { const l = G.get(k); if (l) l.push(v); else G.set(k, [v]); }, at = (v: number, c: number) => [0, 1, 2].map((k) => Math.floor(Q[v * 3 + k] / c)), G = new Map<string, number[]>();
  for (let v = 0; v < n; v++) { if (slot[v] !== 2 || Q[v * 3 + 1] < hem - 0.08 || Q[v * 3 + 1] > hip + 0.2) continue; const l = Math.hypot(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]); if (l < 1e-9) continue; for (let k = 0; k < 3; k++) N[v * 3 + k] /= l; if (N[v * 3] * Math.sign(Q[v * 3] - mx) > -0.35) put(G, at(v, CELL).join(), v); } // (not the inner thighs)
  const D = new Map<number, number[]>(), H = new Map<string, number[]>();
  for (const v of V) {
    const c = at(v, CELL), near: [number, number][] = []; for (let a = -2; a <= 2; a++) for (let b = -1; b <= 1; b++) for (let e = -2; e <= 2; e++) for (const u of G.get([c[0] + a, c[1] + b, c[2] + e].join()) ?? []) near.push([(Q[u * 3] - Q[v * 3]) ** 2 + (Q[u * 3 + 1] - Q[v * 3 + 1]) ** 2 + (Q[u * 3 + 2] - Q[v * 3 + 2]) ** 2, u]);
    if (!near.length) continue; near.sort((p, q) => p[0] - q[0]); let t = 0, s = 0; const m = [0, 0, 0];
    for (const [d2, u] of near.slice(0, 6)) { const w = 1 / (d2 + 1e-4); t += w; for (let k = 0; k < 3; k++) { s += w * (Q[v * 3 + k] - Q[u * 3 + k]) * N[u * 3 + k]; m[k] += w * N[u * 3 + k]; } }
    s /= t; const l = Math.hypot(m[0], m[1], m[2]) || 1, by = s > HI ? (((HI - s) * 0.7) / l) * (1 - st(0.045, 0.08, s) * st(0.3, 0.6, m[2] / l)) : 0; /* (a front that far off the legs hangs from a belly: drawn in, it tucked in under it and folded) */ D.set(v, m.map((x) => x * by)); put(H, at(v, WIDE).join(), v);
  }
  const out: [number, number[]][] = [];
  for (const v of D.keys()) {
    const c = at(v, WIDE), d = [0, 0, 0]; let t = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let e = -1; e <= 1; e++) for (const u of H.get([c[0] + a, c[1] + b, c[2] + e].join()) ?? []) { const r = [0, 1, 2].reduce((x, k) => x + (Q[u * 3 + k] - Q[v * 3 + k]) ** 2, 0) / (WIDE * WIDE); if (r >= 1) continue; const f = (1 - r) ** 2, o = D.get(u)!; t += f; for (let k = 0; k < 3; k++) d[k] += o[k] * f; }
    const k = (1 - st(hip - 0.03, hip + 0.09, Q[v * 3 + 1])) / t; out.push([v, d.map((x) => x * k)]);
  }
  for (const [v, d] of out) for (let k = 0; k < 3; k++) Q[v * 3 + k] += d[k];
}

/** a shirt cuff stays inside the sleeve it comes out of: its upper edge stood through the cloth in points */
export function cuffInSleeve(g: GarmentAsset, Q: Float32Array, J: Float32Array) {
  const { slot, sj, sw } = g; if (OLD_HANG || !slot?.includes(3) || !slot.includes(1)) return;
  for (const [fore, hand] of [[JI.lowerarm_l, JI.hand_l], [JI.lowerarm_r, JI.hand_r]] as const) {
    const o = [J[hand * 3], J[hand * 3 + 1], J[hand * 3 + 2]], d = [0, 1, 2].map((k) => o[k] - J[fore * 3 + k]), L = Math.hypot(d[0], d[1], d[2]); for (let k = 0; k < 3; k++) d[k] /= L;
    const e1 = Math.abs(d[1]) < 0.9 ? [d[2], 0, -d[0]] : [1, 0, 0], l1 = Math.hypot(...e1); for (let k = 0; k < 3; k++) e1[k] /= l1; const e2 = [d[1] * e1[2] - d[2] * e1[1], d[2] * e1[0] - d[0] * e1[2], d[0] * e1[1] - d[1] * e1[0]];
    const S: number[][] = [], C: number[][] = []; const c = [0, 0]; let end = -Infinity;
    for (let v = 0; v < slot.length; v++) {
      if (slot[v] !== 1 && slot[v] !== 3) continue; let w = 0; for (let i = 0; i < 4; i++) if (sj[v * 4 + i] === fore) w += sw[v * 4 + i]; if (w < 128) continue;
      const q = [0, 1, 2].map((k) => Q[v * 3 + k] - o[k]), t = q[0] * d[0] + q[1] * d[1] + q[2] * d[2]; if (t < -0.14) continue; const p = [t, q[0] * e1[0] + q[1] * e1[1] + q[2] * e1[2], q[0] * e2[0] + q[1] * e2[1] + q[2] * e2[2], v]; (slot[v] === 3 ? S : C).push(p); if (slot[v] === 3 && t > end) end = t;
    }
    if (S.length < 24 || !C.length) continue; let k = 0; for (const p of S) if (p[0] > end - 0.05) { c[0] += p[1]; c[1] += p[2]; k++; } c[0] /= k; c[1] /= k;
    // the sleeve's radius by direction near its end: its inner folds, not its outer ones (a cuff stood through a crease in points)
    const B = 16, R = new Float32Array(B), bin = (a: number) => ((Math.floor(((a + Math.PI) / (2 * Math.PI)) * B) % B) + B) % B, all: number[][] = Array.from({ length: B }, () => []); for (const p of S) if (p[0] > end - 0.03) all[bin(Math.atan2(p[2] - c[1], p[1] - c[0]))].push(Math.hypot(p[1] - c[0], p[2] - c[1]));
    all.forEach((l, b) => { if (l.length) { l.sort((x, y) => x - y); const top = l[l.length - 1], shell = l.filter((r) => r > top - 0.009); R[b] = shell[Math.floor(shell.length * 0.3)]; } });
    const seen = [...R].filter((x) => x > 0); if (seen.length < 6) continue; const mean = seen.reduce((a, b) => a + b, 0) / seen.length; for (let b = 0; b < B; b++) if (!R[b]) R[b] = mean;
    for (const p of C) { const x = p[1] - c[0], y = p[2] - c[1], r = Math.hypot(x, y), a = ((Math.atan2(y, x) + Math.PI) / (2 * Math.PI)) * B - 0.5, b = Math.floor(a), f = a - b, most = Math.max(0.02, R[((b % B) + B) % B] * (1 - f) + R[(((b + 1) % B) + B) % B] * f - 0.006); if (r <= most) continue; const s = (most / r - 1) * st(-0.14, -0.11, p[0]); for (let i = 0; i < 3; i++) Q[p[3] * 3 + i] += (e1[i] * x + e2[i] * y) * s; }
  }
}

const cut = new WeakMap<GarmentAsset, Uint32Array | null>();
/** the triangles to draw without the trousers and the belt well under a jacket (3 cm in from its edges): what is not there cannot come through it. Once per kit */
export function trousersUnderJacket(g: GarmentAsset, Q: Float32Array, J: Float32Array): Uint32Array | null {
  const had = cut.get(g); if (had !== undefined) return had; const { slot, idx } = g; if (OLD_HANG || !slot?.includes(3) || !slot.includes(2)) { cut.set(g, null); return null; }
  const n = slot.length, hip = (J[JI.thigh_l * 3 + 1] + J[JI.thigh_r * 3 + 1]) / 2; let hem = Infinity; for (let v = 0; v < n; v++) if (slot[v] === 3 && Math.abs(Q[v * 3] - J[JI.pelvis * 3]) < 0.26 && Q[v * 3 + 1] < hem) hem = Q[v * 3 + 1];
  if (hem < hip - LONGEST) { cut.set(g, null); return null; }
  const C = 0.06, grid = new Map<string, number[]>(), N = new Float32Array(n * 3);
  for (let i = 0; i < idx.length; i += 3) {
    const t = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3], k = slot[idx[i]]; if (k !== 2 && k !== 3 && k !== 4) continue;
    if (k === 3) { if (Math.min(...t.map((a) => Q[a + 1])) > hip + 0.3) continue; const lo = [0, 1, 2].map((c) => Math.floor(Math.min(...t.map((a) => Q[a + c])) / C)), hi = [0, 1, 2].map((c) => Math.floor(Math.max(...t.map((a) => Q[a + c])) / C)); for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) { const q = `${x},${y},${z}`; (grid.get(q) ?? grid.set(q, []).get(q)!).push(i); } continue; }
    const e = [0, 1, 2].map((c) => Q[t[1] + c] - Q[t[0] + c]), f = [0, 1, 2].map((c) => Q[t[2] + c] - Q[t[0] + c]), m = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; for (const a of t) for (let c = 0; c < 3; c++) N[a + c] += m[c];
  }
  const hit = (o: number[], d: number[]) => { const seen = new Set<number>(); for (const s of [-0.01, 0.03, 0.07, 0.11, 0.15]) for (const i of grid.get([0, 1, 2].map((c) => Math.floor((o[c] + d[c] * s) / C)).join()) ?? []) {
    if (seen.has(i)) continue; seen.add(i); const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3, e = [Q[b] - Q[a], Q[b + 1] - Q[a + 1], Q[b + 2] - Q[a + 2]], f = [Q[c] - Q[a], Q[c + 1] - Q[a + 1], Q[c + 2] - Q[a + 2]], h = [d[1] * f[2] - d[2] * f[1], d[2] * f[0] - d[0] * f[2], d[0] * f[1] - d[1] * f[0]], det = e[0] * h[0] + e[1] * h[1] + e[2] * h[2]; if (Math.abs(det) < 1e-12) continue;
    const q = [o[0] - Q[a], o[1] - Q[a + 1], o[2] - Q[a + 2]], u = (q[0] * h[0] + q[1] * h[1] + q[2] * h[2]) / det; if (u < 0 || u > 1) continue; const g2 = [q[1] * e[2] - q[2] * e[1], q[2] * e[0] - q[0] * e[2], q[0] * e[1] - q[1] * e[0]], w = (d[0] * g2[0] + d[1] * g2[1] + d[2] * g2[2]) / det; if (w < 0 || u + w > 1) continue;
    const s2 = (f[0] * g2[0] + f[1] * g2[1] + f[2] * g2[2]) / det; if (s2 > -0.012 && s2 < 0.16) return true; } return false; };
  const under = new Uint8Array(n);
  for (let v = 0; v < n; v++) {
    if ((slot[v] !== 2 && slot[v] !== 4) || Q[v * 3 + 1] < hem || Q[v * 3 + 1] > hip + 0.25) continue; const l = Math.hypot(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]); if (l < 1e-9) continue; const d = [N[v * 3] / l, N[v * 3 + 1] / l, N[v * 3 + 2] / l], h = Math.hypot(d[0], d[2]) || 1, s = [d[2] / h, 0, -d[0] / h], p = [Q[v * 3], Q[v * 3 + 1], Q[v * 3 + 2]];
    if (!hit(p, d)) continue; under[v] = 1; if (hit([p[0], p[1] - 0.032, p[2]], d) && hit([p[0] + s[0] * 0.032, p[1], p[2] + s[2] * 0.032], d) && hit([p[0] - s[0] * 0.032, p[1], p[2] - s[2] * 0.032], d)) under[v] = 2;
  }
  const o: number[] = []; for (let i = 0; i < idx.length; i += 3) if (!(under[idx[i]] === 2 && under[idx[i + 1]] === 2 && under[idx[i + 2]] === 2)) /* (well under with all three corners: cut right up to the hem, the torn upper edge showed below Delphine's jacket) */ o.push(idx[i], idx[i + 1], idx[i + 2]);
  const out = o.length < idx.length ? Uint32Array.from(o) : null; cut.set(g, out); return out;
}
