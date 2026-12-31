/**
 * A head's skin moved by the shared face shapes, on the CPU: the few shapes at work are added into the head's own position
 * and normal arrays, which upload when something moved. No morph textures and no new shader variants (a pipeline built when
 * someone starts to talk would hitch), and only faces in close-up pay. ICT heads only (they share one topology).
 */
import * as THREE from 'three/webgpu';
import { readContainer } from '../format';
import type { HeadAsset } from '../heads/rocketbox';
import type { Mix } from './shapes';

export interface Shapes { names: string[]; at: Map<string, number>; start: number[]; scale: number[]; ids: Uint16Array; d: Int16Array; byUV: Map<number, number[]>; base: Float32Array }
let loading: Promise<Shapes> | null = null, loaded: Shapes | null = null;
export const readyShapes = () => loaded;
export function loadFaceShapes(base: string): Promise<Shapes> {
  return (loading ??= (async () => {
    const c = readContainer(await (await fetch(`${base}face_shapes.bin`)).arrayBuffer()), m = c.meta, B = (k: string) => c.blobs.get(k) as any;
    const raw = B('ids') as Uint16Array, ids = new Uint16Array(raw.length);
    for (let s = 0; s < m.names.length; s++) { let v = 0; for (let i = m.start[s]; i < m.start[s + 1]; i++) ids[i] = v += raw[i]; }
    const tk = B('tk') as Uint16Array, tu = B('tu') as Uint16Array, tv = B('tv') as Uint16Array, byUV = new Map<number, number[]>();
    for (let i = 0; i < tk.length; i++) { const k = tu[i] * 65536 + tv[i], e = byUV.get(k); if (e) { if (!e.includes(tk[i])) e.push(tk[i]); } else byUV.set(k, [tk[i]]); }
    return loaded = { names: m.names, at: new Map<string, number>(m.names.map((n: string, i: number) => [n, i])), start: m.start, scale: m.scale, ids, d: B('d'), byUV, base: B('base') };
  })().catch((e) => { loading = null; throw e; }));
}

/** the head's vertices grouped by ICT vertex (kept per head asset: every copy of a person shares it) */
interface Link { first: Int32Array; next: Int32Array; src: Int32Array; found: number }
const links = new WeakMap<HeadAsset, Link>();
export function linkOf(h: HeadAsset, S: Shapes): Link {
  let L = links.get(h); if (L) return L;
  const n = h.pos.length / 3, nv = S.base.length / 3, first = new Int32Array(nv).fill(-1), next = new Int32Array(n).fill(-1), src = new Int32Array(n).fill(-1); let found = 0;
  // two ICT vertices can share a UV (the scalp, mouth and socket cells overlap): the one nearer in the neutral face wins
  const lm = h.meta.landmarks, cy = (lm.LEye[1] + lm.REye[1]) / 2, cz = (lm.LEye[2] + lm.REye[2]) / 2; let by = 0, bz = 0; for (let k = 21451; k < 24591; k++) { by += S.base[k * 3 + 1] / 3140; bz += S.base[k * 3 + 2] / 3140; }
  for (let v = 0; v < n; v++) {
    const c = S.byUV.get(Math.round(h.uv[v * 2] * 65535) * 65536 + Math.round(h.uv[v * 2 + 1] * 65535)); if (!c) continue;
    let k = c[0]; if (c.length > 1) { let bd = Infinity; for (const q of c) { const e = Math.hypot(S.base[q * 3] - h.pos[v * 3], S.base[q * 3 + 1] - by - h.pos[v * 3 + 1] + cy, S.base[q * 3 + 2] - bz - h.pos[v * 3 + 2] + cz); if (e < bd) { bd = e; k = q; } } }
    src[v] = k; next[v] = first[k]; first[k] = v; found++;
  }
  L = { first, next, src, found }; links.set(h, L); return L;
}

/** an attribute as it lies in memory: alone, or interleaved with others (render/meshes.ts packs them) */
interface View { a: Float32Array; st: number; o: number; n: number; touch(): void }
function view(g: THREE.BufferGeometry, name: string): View {
  const t = g.attributes[name] as THREE.BufferAttribute & Partial<THREE.InterleavedBufferAttribute>, d = t.data;
  return d ? { a: d.array as Float32Array, st: d.stride, o: t.offset!, n: t.count, touch: () => { d.needsUpdate = true; } } : { a: t.array as Float32Array, st: t.itemSize, o: 0, n: t.count, touch: () => { t.needsUpdate = true; } };
}
const copyOf = (v: View, k = 3) => { const r = new Float32Array(v.n * k); for (let i = 0; i < v.n; i++) for (let c = 0; c < k; c++) r[i * k + c] = v.a[i * v.st + v.o + c]; return r; };

export class FaceRig {
  private P: View; private N: View; private wp: Float32Array; private wn: Float32Array;
  private pos: Float32Array; private nrm: Float32Array; private L: Link; private keep: Float32Array;
  private nd: (Int8Array | undefined)[] = []; private base: Float32Array | null = null;
  private last: Mix = {}; private riders: { view: View; pos: Float32Array; v: Int32Array; on: Int32Array }[] = [];
  readonly stats = { found: 0, ms: 0, shapes: 0 };
  constructor(private S: Shapes, private mesh: THREE.SkinnedMesh, h: HeadAsset, private scale: number) {
    const g = mesh.geometry; this.L = linkOf(h, S); this.stats.found = this.L.found;
    this.P = view(g, 'position'); this.N = view(g, 'normal'); this.pos = copyOf(this.P); this.nrm = copyOf(this.N); this.wp = new Float32Array(this.pos.length); this.wn = new Float32Array(this.pos.length);
    // the neck band lies on the body's neck and must stay there
    const f = g.attributes.hfade ? copyOf(view(g, 'hfade'), 1) : null; this.keep = new Float32Array(this.pos.length / 3).fill(1); if (f) for (let v = 0; v < this.keep.length; v++) this.keep[v] = 1 - Math.min(1, f[v] * 1.6);
  }
  /** brow, beard and moustache strands ride on the nearest skin (within 2 cm of it) */
  ride(m: THREE.Mesh, /** the head's vertex under each of its vertices, when it was grown from them: a whole hair then moves with its root (a tip near the lips' seam found the other lip) */ from?: ArrayLike<number>) {
    if (!m.geometry.attributes.position || m === (this.mesh as THREE.Mesh)) return 0; const pv = view(m.geometry, 'position'), p = copyOf(pv);
    if (from) { const vs: number[] = [], on: number[] = []; for (let i = 0; i < p.length / 3; i++) if (this.L.src[from[i]] >= 0) { vs.push(i); on.push(from[i]); } this.riders.push({ view: pv, pos: p, v: Int32Array.from(vs), on: Int32Array.from(on) }); return vs.length; }
    const C = 0.006, grid = new Map<number, number[]>(), key = (x: number, y: number, z: number) => (Math.floor(x / C) + 512) * 1048576 + (Math.floor(y / C) & 1023) * 1024 + ((Math.floor(z / C) + 512) & 1023);
    for (let v = 0; v < this.L.src.length; v++) { if (this.L.src[v] < 0 || this.L.src[v] >= 9409) continue; const k = key(this.pos[v * 3], this.pos[v * 3 + 1], this.pos[v * 3 + 2]), e = grid.get(k); if (e) e.push(v); else grid.set(k, [v]); }
    const vs: number[] = [], on: number[] = [];
    for (let i = 0; i < p.length / 3; i++) {
      const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2]; let bd = 4e-4, b = -1;
      for (let r = 1; r <= 3 && b < 0; r++) for (let a = -r; a <= r; a++) for (let c = -r; c <= r; c++) for (let e = -r; e <= r; e++) for (const v of grid.get(key(x + a * C, y + c * C, z + e * C)) ?? []) { const q = (this.pos[v * 3] - x) ** 2 + (this.pos[v * 3 + 1] - y) ** 2 + (this.pos[v * 3 + 2] - z) ** 2; if (q < bd) { bd = q; b = v; } }
      if (b >= 0) { vs.push(i); on.push(b); }
    }
    if (vs.length) { this.riders.push({ view: pv, pos: p, v: Int32Array.from(vs), on: Int32Array.from(on) }); }
    return vs.length;
  }
  /** how a shape turns the skin's normals: measured once, when it is first used (about 2 ms) */
  private normals(s: number): Int8Array {
    const have = this.nd[s]; if (have) return have;
    const { S, L } = this, idx = this.mesh.geometry.index!.array, nv = S.base.length / 3;
    const flat = (p: Float32Array) => { const a = new Float32Array(nv * 3); for (let t = 0; t < idx.length; t += 3) { const i = idx[t] * 3, j = idx[t + 1] * 3, k = idx[t + 2] * 3, ax = p[j] - p[i], ay = p[j + 1] - p[i + 1], az = p[j + 2] - p[i + 2], bx = p[k] - p[i], by = p[k + 1] - p[i + 1], bz = p[k + 2] - p[i + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; for (let e = 0; e < 3; e++) { const q = L.src[idx[t + e]]; if (q >= 0) { a[q * 3] += x; a[q * 3 + 1] += y; a[q * 3 + 2] += z; } } } for (let q = 0; q < nv; q++) { const l = Math.hypot(a[q * 3], a[q * 3 + 1], a[q * 3 + 2]) || 1; a[q * 3] /= l; a[q * 3 + 1] /= l; a[q * 3 + 2] /= l; } return a; };
    this.base ??= flat(this.pos);
    const p = Float32Array.from(this.pos); this.add(p, s, 1); const q = flat(p), a = S.start[s], b = S.start[s + 1], out = new Int8Array((b - a) * 3);
    for (let i = a; i < b; i++) for (let c = 0; c < 3; c++) out[(i - a) * 3 + c] = Math.max(-127, Math.min(127, Math.round((q[S.ids[i] * 3 + c] - this.base[S.ids[i] * 3 + c]) * 63)));
    return (this.nd[s] = out);
  }
  private add(p: Float32Array, s: number, w: number) {
    const { S, L } = this, k = S.scale[s] * this.scale * w;
    for (let i = S.start[s]; i < S.start[s + 1]; i++) { const x = S.d[i * 3] * k, y = S.d[i * 3 + 1] * k, z = S.d[i * 3 + 2] * k; for (let v = L.first[S.ids[i]]; v >= 0; v = L.next[v]) { const q = this.keep[v]; p[v * 3] += x * q; p[v * 3 + 1] += y * q; p[v * 3 + 2] += z * q; } }
  }
  get weights(): Readonly<Mix> { return this.last; }
  /** the face at these shape weights; true if anything moved */
  set(w: Mix): boolean {
    let moved = false; for (const k in w) if (Math.abs((w[k] ?? 0) - (this.last[k] ?? 0)) > 0.002) { moved = true; break; } if (!moved) for (const k in this.last) if (!(k in w) && this.last[k] > 0.002) { moved = true; break; }
    if (!moved) return false; const t0 = performance.now(); this.last = { ...w };
    const P = this.wp, N = this.wn, { S, L } = this; P.set(this.pos); N.set(this.nrm); let n = 0;
    for (const k in w) {
      const s = S.at.get(k), x = Math.max(0, Math.min(1.1, w[k])); if (s === undefined || x < 0.003) continue; n++;
      this.add(P, s, x); const nd = this.normals(s), a = S.start[s], q = x / 63;
      for (let i = a; i < S.start[s + 1]; i++) { const o = (i - a) * 3; if (!nd[o] && !nd[o + 1] && !nd[o + 2]) continue; for (let v = L.first[S.ids[i]]; v >= 0; v = L.next[v]) { const e = q * this.keep[v]; N[v * 3] += nd[o] * e; N[v * 3 + 1] += nd[o + 1] * e; N[v * 3 + 2] += nd[o + 2] * e; } }
    }
    const pv = this.P, nv = this.N; for (let v = 0, a = pv.o, b = nv.o; v < pv.n; v++, a += pv.st, b += nv.st) { pv.a[a] = P[v * 3]; pv.a[a + 1] = P[v * 3 + 1]; pv.a[a + 2] = P[v * 3 + 2]; nv.a[b] = N[v * 3]; nv.a[b + 1] = N[v * 3 + 1]; nv.a[b + 2] = N[v * 3 + 2]; }
    pv.touch(); nv.touch();
    for (const r of this.riders) { const q = r.view; for (let i = 0; i < r.v.length; i++) { const a = r.v[i], b = r.on[i] * 3, o = a * q.st + q.o; for (let c = 0; c < 3; c++) q.a[o + c] = r.pos[a * 3 + c] + P[b + c] - this.pos[b + c]; } q.touch(); }
    this.stats.ms = performance.now() - t0; this.stats.shapes = n; return true;
  }
}
