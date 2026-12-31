/** A skeleton-only GLB (the Rocketbox clips on the 3ds Max Biped) read as if it were a BVH, so it goes through the same retargeter. */
import * as THREE from 'three';
import { readGlb, accessor } from './io.ts';
import type { Bvh } from './bvh.ts';

export function glbTake(buf: Buffer, fps = 30, from = 0, to = Infinity): Bvh {
  const g = readGlb(buf), nodes = g.json.nodes as { name: string; children?: number[]; translation?: number[]; rotation?: number[]; scale?: number[] }[], parent = nodes.map(() => -1); nodes.forEach((n, i) => (n.children ?? []).forEach((c) => (parent[c] = i)));
  const order: number[] = [], add = (i: number) => { order.push(i); (nodes[i].children ?? []).forEach(add); }; nodes.forEach((_, i) => { if (parent[i] < 0) add(i); });
  const at = new Map(order.map((n, i) => [n, i])), a = g.json.animations[0]; let dur = 0;
  const tr = new Map<string, { t: ArrayLike<number>; v: ArrayLike<number>; size: number }>();
  for (const c of a.channels) { const s = a.samplers[c.sampler], t = accessor(g, s.input).data, v = accessor(g, s.output).data; dur = Math.max(dur, t[t.length - 1]); tr.set(`${c.target.node}:${c.target.path}`, { t, v, size: c.target.path === 'rotation' ? 4 : 3 }); }
  const pick = (n: number, p: string, t: number, rest: number[]) => {
    const k = tr.get(`${n}:${p}`); if (!k) return rest; let i = 0, hi = k.t.length - 1; if (t >= k.t[hi]) i = hi; else { while (hi - i > 1) { const m = (hi + i) >> 1; if (k.t[m] <= t) i = m; else hi = m; } }
    const j = Math.min(i + 1, k.t.length - 1), u = j > i ? Math.max(0, Math.min(1, (t - k.t[i]) / (k.t[j] - k.t[i]))) : 0, A = Array.from({ length: k.size }, (_, c) => k.v[i * k.size + c]), B = Array.from({ length: k.size }, (_, c) => k.v[j * k.size + c]);
    return k.size === 4 ? new THREE.Quaternion().fromArray(A).slerp(new THREE.Quaternion().fromArray(B), u).toArray() : A.map((x, c) => x + (B[c] - x) * u);
  };
  const joints = order.map((n) => ({ name: nodes[n].name, parent: parent[n] < 0 ? -1 : at.get(parent[n])!, offset: [0, 0, 0] as [number, number, number], channels: [], ch0: 0 })), frames = Math.floor(Math.min(dur, to) * fps) - Math.floor(from * fps) + 1;
  const M = order.map(() => new THREE.Matrix4()), l = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
  const world = (f: number, Q: Float64Array, P: Float64Array) => {
    const t = from + Math.max(0, f) / fps;
    order.forEach((n, i) => {
      const N = nodes[n]; p.fromArray(pick(n, 'translation', t, N.translation ?? [0, 0, 0])); q.fromArray(pick(n, 'rotation', t, N.rotation ?? [0, 0, 0, 1])).normalize(); s.fromArray(N.scale ?? [1, 1, 1]);
      l.compose(p, q, s); M[i].copy(joints[i].parent < 0 ? l : l.premultiply(M[joints[i].parent])); M[i].decompose(p, q, s); q.toArray(Q as never, i * 4); p.toArray(P as never, i * 3);
    });
  };
  return { joints, index: new Map(joints.map((j, i) => [j.name, i])), frames, dt: 1 / fps, data: new Float32Array(0), stride: 0, world };
}
