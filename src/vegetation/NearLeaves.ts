/**
 * Real leaves round the camera (vegetation stream, 2026-12-30; High and Ultra). A crown is drawn as flat 1.1 m cards, each a photographed spray of
 * forty leaves: from a few meters they were hanging sheets, and at a slant all their leaves squashed the same way, like strokes of a brush. Near the
 * eye every card gives way to the same spray in the round: photographed leaves of true size, each at its own angle, folded on the midrib, curled and hanging.
 *
 * Which cards give way is decided by the place of their twig, here and in the card's shader alike (TreeKit: nearLeaves), so none is drawn twice or lost.
 * One instanced draw for each kind of leaf and of two levels in range: plane, elm, pin oak (the honey locust's fine leaflets stay on cards). ?novegnear.
 */
import * as THREE from 'three/webgpu';
import { Fn, attribute, cameraPosition, cameraViewMatrix, cross, dot, float, floor, fract, max, mix, mx_noise_float, normalize, positionWorld, pow, sin, smoothstep, step, texture, varyingProperty, vec2, vec3, vec4 } from 'three/tsl';
import type { QualityName } from '../render/textureTiers';
import type { ViewSet } from './view';
import { SPRAY, TWIG } from './gen/tree';
import { natural } from './foliage';
import { applyLampLight } from '../render/lampLight';
import { whereBaked } from './gi';
import { SKY_THRU, nearLeaves, treeHue, vegUniforms } from './TreeKit';
import { leafShine, soak } from './wet';

/* eslint-disable @typescript-eslint/no-explicit-any */
export interface NearTree { x: number; y: number; z: number; s: number; sw: number; yaw: number; phase: number; tint: number; dead: boolean; variant: number; kind: number; H: number; W: number; m: THREE.Matrix4 }
/** full leaves to the first, light ones to the second (m) */
const REACH: Partial<Record<QualityName, [number, number]>> = { ultra: [6, 14], high: [3.5, 9.5] }, STICKS = 6000, CAP = [500, 2600], F = 28;
type Kind = 0 | 1 | 3;
interface Leafage { n: number; /** photograph's side: blade and stalk (m) */ len: [number, number]; size: number }
/** plane blades 7 to 15 cm, elm 8 to 13, pin oak 9 to 15; the stalk is the photograph's */
export const LEAFAGE: Record<Kind, Leafage> = { 0: { n: 96, size: 1.1, len: [0.1, 0.215] }, 1: { n: 90, size: 1.25, len: [0.095, 0.15] }, 3: { n: 66, size: 0.95, len: [0.1, 0.165] } };
/** rows of the sheet of single leaves (masters.py --single), four of a kind */
const ROW: Record<Kind, number> = { 0: 0, 1: 1, 3: 2 };
/** one blade: folded on the midrib, curled along it, wavy at the rim. rows: 3 near, 1 light */
export function blade(V: (u: number, v: number) => THREE.Vector3, rows: number, put: (p: THREE.Vector3, u: number, v: number) => number, idx: number[]) {
  const at: number[][] = []; for (let r = 0; r <= rows; r++) at.push([-1, 0, 1].map((u) => put(V(u * 0.5, r / rows), u, r / rows)));
  for (let r = 0; r < rows; r++) for (let k = 0; k < 2; k++) idx.push(at[r][k], at[r][k + 1], at[r + 1][k], at[r][k + 1], at[r + 1][k + 1], at[r + 1][k]);
}
const rng = (a: number) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/** a spray a unit long: grows along +y from the origin, faces +z. aLeaf: across the blade (-1..1), along it (0..1), its own chance, wood (1) */
export function sprayGeometry(kind: Kind, near: boolean): THREE.BufferGeometry {
  const L = LEAFAGE[kind], R = rng(7 + kind * 31), pos: number[] = [], nor: number[] = [], leaf: number[] = [], idx: number[] = [], V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const put = (p: THREE.Vector3, n: THREE.Vector3, a: number[]) => { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); leaf.push(...a); return pos.length / 3 - 1; };
  const stick = (a: THREE.Vector3, b: THREE.Vector3, ra: number, rb: number) => { const d = b.clone().sub(a).normalize(), u = V(0, 0, 1).cross(d).normalize(), w = d.clone().cross(u), st = pos.length / 3; for (const [c, r] of [[a, ra], [b, rb]] as const) for (let k = 0; k < 3; k++) { const n = u.clone().multiplyScalar(Math.cos(k * 2.0944)).addScaledVector(w, Math.sin(k * 2.0944)); put(c.clone().addScaledVector(n, r), n, [0, 0, 0.5, 1]); } for (let k = 0; k < 3; k++) { const m = (k + 1) % 3; idx.push(st + k, st + m, st + 3 + k, st + m, st + 3 + m, st + 3 + k); } };
  const stem = (t: number) => V(0.035 * Math.sin(t * 5), t * 0.9, 0.05 * Math.sin(t * 3.1)), sides: { a: THREE.Vector3; b: THREE.Vector3 }[] = [];
  for (let k = 0; k < 4; k++) stick(stem(k / 4), stem((k + 1) / 4), 0.0068 * (1 - k * 0.2), 0.0068 * (0.8 - k * 0.2));
  for (let k = 0; k < 9; k++) { const t = 0.1 + k * 0.1, s = k % 2 ? 1 : -1, l = 0.44 * Math.sin(Math.PI * (0.2 + 0.68 * t)), a = stem(t), b = a.clone().add(V(s * l, l * 0.55, (R() - 0.5) * 0.62)); sides.push({ a, b }); if (near) stick(a, b, 0.0032, 0.0015); }
  sides.push({ a: stem(0.8), b: stem(1.05) });
  for (let i = 0; i < L.n; i++) {
    const S = sides[i % sides.length], f = 0.2 + 0.8 * ((Math.floor(i / sides.length) + R() * 0.8) / Math.ceil(L.n / sides.length)), at = S.a.clone().lerp(S.b, Math.min(1, f)), along = S.b.clone().sub(S.a).normalize(), turn = (i + Math.floor(i / sides.length)) % 2 ? 1 : -1;
    // the blade points out from the twig, to one side and the next; its face looks where it likes, a third of them nearly on edge to the spray
    const d = along.clone().multiplyScalar(0.7).add(V(-along.y, along.x, 0).multiplyScalar(turn * (0.5 + R() * 0.7))).add(V(0, 0, (R() - 0.6) * 1.1)).normalize(), tilt = R() < 0.34 ? 3.6 : 1.7, n0 = V((R() - 0.5) * tilt, (R() - 0.5) * tilt, 0.7), n = n0.addScaledVector(d, -n0.dot(d)).normalize(), x = d.clone().cross(n), len = (L.len[0] + (L.len[1] - L.len[0]) * R()) / L.size, own = R();
    const fold = 0.12 + R() * 0.75, curl = (R() - 0.25) * 1.25, wave = (R() - 0.5) * 0.34, wide = 0.78 + R() * 0.32, C = (u: number, v: number) => at.clone().addScaledVector(x, u * len * wide).addScaledVector(d, v * len).addScaledVector(n, len * (fold * Math.abs(u) - curl * v * v + wave * Math.sin(v * 5 + u * 4)));
    blade(C, near ? 3 : 1, (p, u, v) => { const e = 0.04, a = C(u * 0.5 + (u > 0 ? -e : e), v), t = C(u * 0.5, v + e).sub(p), c = p.clone().sub(a).multiplyScalar(u > 0 ? 1 : -1); const q = c.cross(t).normalize(); if (!u) q.copy(n); return put(p, q.dot(n) < 0 ? q.negate() : q, [u, v, own, 0]); }, idx);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aLeaf', new THREE.Float32BufferAttribute(leaf, 4)); g.setIndex(idx); return g;
}

export class NearLeaves {
  readonly root = new THREE.Group(); readonly places: THREE.DataTexture;
  static on(q: QualityName) { return !!REACH[q] && !(typeof location !== 'undefined' && location.search.includes('novegnear')); }
  private sets: { kind: number; lv: number; mesh: THREE.Mesh<THREE.InstancedBufferGeometry>; ib: THREE.InstancedInterleavedBuffer; n: number }[] = []; private sprays = new Map<number, Float32Array>(); private last = new THREE.Vector3(1e9, 0, 0); private reach: [number, number];
  constructor(quality: QualityName, private trees: NearTree[], load: (variant: number) => { sprays: number[]; twigs: number[] }, sheet: THREE.Texture) {
    this.root.name = 'vegetation:nearleaves'; this.reach = REACH[quality]!;
    const d = new Float32Array(trees.length * 4); trees.forEach((t, i) => d.set([t.m.elements[12], t.m.elements[13], t.m.elements[14], 0], i * 4)); this.places = new THREE.DataTexture(d, trees.length, 1, THREE.RGBAFormat, THREE.FloatType); this.places.name = 'vegetation:places'; this.places.needsUpdate = true;
    const kinds = new Set<number>(); for (const t of trees) if (t.kind !== 2) { kinds.add(t.kind); if (!this.sprays.has(t.variant)) { const g = load(t.variant); this.sprays.set(t.variant, Float32Array.from(g.sprays)); this.wood.set(t.variant, Float32Array.from(g.twigs)); } }
    this.makeSticks(quality === 'ultra' ? 30 : 22);
    for (const kind of kinds) { const mat = material(kind as Kind, sheet); for (const lv of [0, 1]) {
      const g = new THREE.InstancedBufferGeometry().copy(sprayGeometry(kind as Kind, !lv) as never) as THREE.InstancedBufferGeometry, ib = new THREE.InstancedInterleavedBuffer(new Float32Array(CAP[lv] * F), F); for (let k = 0; k < F / 4; k++) g.setAttribute(`iN${k}`, new THREE.InterleavedBufferAttribute(ib, 4, k * 4)); g.instanceCount = 0;
      const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.visible = false; mesh.receiveShadow = true; mesh.name = `vegetation:nearleaves:${kind}:${lv}`; this.root.add(mesh); this.sets.push({ kind, lv, mesh, ib, n: 0 });
    } }
  }
  private wood = new Map<number, Float32Array>(); private sticks: { mesh: THREE.Mesh<THREE.InstancedBufferGeometry>; ib: THREE.InstancedInterleavedBuffer; R: number; n: number } | null = null;
  /** the wood between limb and leaf: every stretch the bark mesh leaves out (under 5 cm across), as a thin tapering stick. Without it leaves hung on nothing (look critic, 2026-12-31). One draw, 6 triangles each */
  private makeSticks(R: number) {
    const g = new THREE.InstancedBufferGeometry(), at: number[] = [], ib = new THREE.InstancedInterleavedBuffer(new Float32Array(STICKS * 16), 16); for (const e of [0, 1]) for (let k = 0; k < 3; k++) at.push(Math.cos(k * 2.0944), e, Math.sin(k * 2.0944));
    g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex([0, 3, 1, 1, 3, 4, 1, 4, 2, 2, 4, 5, 2, 5, 0, 0, 5, 3]); for (let k = 0; k < 4; k++) g.setAttribute(`iK${k}`, new THREE.InterleavedBufferAttribute(ib, 4, k * 4)); g.instanceCount = 0;
    const m = new THREE.MeshLambertNodeMaterial({ side: THREE.DoubleSide }), U = vegUniforms as any, vK = varyingProperty('vec4', 'vStickN') as any;
    m.positionNode = Fn(() => {
      const [A, B, P, W] = [0, 1, 2, 3].map((k) => attribute(`iK${k}`, 'vec4') as any), p = attribute('position', 'vec3') as any, t = p.y, c = blend(A.xyz, B.xyz, t), d = unit(B.xyz.sub(A.xyz)), s = unit(cross(d, (vec3 as any)(0.31, 0.2, 0.93))), u = cross(d, s), n = s.mul(p.x).add(u.mul(p.z));
      // the limb's own sway (TreeKit: windOffset), at each end
      const front = A.x.mul(0.8).add(A.z.mul(0.6)).mul(0.09), gust = sin(U.time.mul(0.63).sub(front).add(P.x.mul(0.15))).mul(0.5).add(0.5).mul(sin(U.time.mul(0.13).add(P.x.mul(0.7))).mul(0.3).add(0.7)), time = U.time.mul(blend(float(1.8), float(1), smoothstep(7, 18, P.z)));
      const bend = U.wind.mul(gust.mul(0.007).add(0.002)).mul(sin(time.mul(1.5).add(P.x)).mul(0.4).add(1)).mul(P.y.mul(P.y)).mul(P.z), limb = sin(time.mul(1.45).add(W.x).add(P.x)).mul(U.wind).mul(gust.add(0.4)).mul(blend(W.y, W.z, t)), o = (vec3 as any)(bend.add(limb.mul(0.8)), limb.mul(0.25), bend.mul(0.35).add(limb.mul(0.6))), co = sin(P.w.add(1.5708)), si = sin(P.w);
      vK.assign(v4(n, W.w)); return c.add(n.mul(blend(A.w, B.w, t))).add((vec3 as any)(o.x.mul(co).add(o.z.mul(si)), o.y, o.z.mul(co).sub(o.x.mul(si))));
    })();
    m.colorNode = v3(0.092, 0.074, 0.054).mul(mx_noise_float(positionWorld.mul(23)).mul(0.35).add(1)).mul(vK.w).mul(soak(0.6) as any); m.normalNode = unit((cameraViewMatrix as any).mul(v4(unit(vK.xyz), 0)).xyz); applyLampLight(m as never);
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.visible = false; mesh.receiveShadow = true; mesh.name = 'vegetation:neartwigs'; this.root.add(mesh); this.sticks = { mesh, ib, R, n: 0 };
  }
  private laySticks(cam: THREE.Vector3) {
    const K = this.sticks!, a = K.ib.array as Float32Array, v = new THREE.Vector3(), w = new THREE.Vector3(); let n = 0;
    for (const t of this.trees) {
      if (t.dead || t.kind === 2 || Math.hypot(t.x - cam.x, t.z - cam.z) > K.R + t.W * t.sw * 1.4) continue; const S = this.wood.get(t.variant)!, e = t.m.elements;
      for (let i = 0; i < S.length && n < STICKS; i += TWIG) {
        const x = S[i], y = S[i + 1], z = S[i + 2], wx = e[0] * x + e[4] * y + e[8] * z + e[12], wy = e[1] * x + e[5] * y + e[9] * z + e[13], wz = e[2] * x + e[6] * y + e[10] * z + e[14], dx = wx - cam.x, dy = wy - cam.y, dz = wz - cam.z, d2 = dx * dx + dy * dy + dz * dz;
        // further off only the thicker ones: a twig thinner than a third of a pixel is noise
        if (d2 > K.R * K.R || S[i + 3] * t.sw < Math.sqrt(d2) * 0.00035 || (this.view && !this.view.sees(wx, wy, wz, -1.6))) continue; w.set(S[i + 4], S[i + 5], S[i + 6]).applyMatrix4(t.m); v.set(wx, wy, wz); const o = n++ * 16, ph = 0.0022 * t.sw;
        a[o] = v.x; a[o + 1] = v.y; a[o + 2] = v.z; a[o + 3] = Math.max(0.0035, S[i + 3] * t.sw); a[o + 4] = w.x; a[o + 5] = w.y; a[o + 6] = w.z; a[o + 7] = Math.max(0.0025, S[i + 7] * t.sw); a[o + 8] = t.phase; a[o + 9] = Math.min(1, y / t.H); a[o + 10] = t.H * t.s; a[o + 11] = t.yaw; a[o + 12] = S[i + 8]; a[o + 13] = ph * Math.min(60, S[i + 9] ** 2); a[o + 14] = ph * Math.min(60, S[i + 10] ** 2); a[o + 15] = 0.75 + 0.5 * t.tint;
      }
    }
    K.n = n; K.mesh.geometry.instanceCount = n; K.mesh.visible = n > 0; if (n) { K.ib.clearUpdateRanges(); K.ib.addUpdateRange(0, n * 16); K.ib.needsUpdate = true; }
  }
  get count() { return this.sets.reduce((n, s) => n + s.n, 0); }
  get tris() { return this.sets.reduce((n, s) => n + (s.n * s.mesh.geometry.index!.count) / 3, 0) + (this.sticks?.n ?? 0) * 6; }
  /** view: only sprays it may see are laid out (they cast nothing: the cards do, in every shadow pass); turned: it has just been aimed anew */
  update(cam: THREE.Vector3, view?: ViewSet, turned = false) {
    if (!turned && this.last.distanceToSquared(cam) < 0.36) return; this.last.copy(cam); this.view = view;
    let R = this.reach[1]; for (let k = 0; k < 8 && !this.lay(cam, R); k++) R *= 0.88; // too many for the buffers: a smaller circle, never holes
    this.laySticks(cam); (nearLeaves as any).value.set(cam.x, cam.y, cam.z, R);
    for (const s of this.sets) { s.mesh.geometry.instanceCount = s.n; s.mesh.visible = s.n > 0; if (s.n) { s.ib.clearUpdateRanges(); s.ib.addUpdateRange(0, s.n * F); s.ib.needsUpdate = true; } }
  }
  private view: ViewSet | undefined;
  private twigs = new Map<NearTree, Float32Array>();
  /** a near tree's twigs in the world, exactly as the card's shader has them (no lean), so both agree on which are near */
  private twigsOf(t: NearTree, S: Float32Array, c: number, sn: number) {
    let W = this.twigs.get(t); if (W) return W; if (this.twigs.size > 20) this.twigs.clear(); W = new Float32Array((S.length / SPRAY) * 3); const e = t.m.elements;
    for (let i = 0, q = 0; i < S.length; i += SPRAY, q += 3) { const x = S[i + 12] * t.sw, z = S[i + 14] * t.sw; W[q] = e[12] + x * c + z * sn; W[q + 1] = e[13] + S[i + 13] * t.s; W[q + 2] = e[14] - x * sn + z * c; } this.twigs.set(t, W); return W;
  }
  private lay(cam: THREE.Vector3, R: number): boolean {
    const near = Math.min(this.reach[0], R * 0.5), v = new THREE.Vector3(), w = new THREE.Vector3(); for (const s of this.sets) s.n = 0;
    for (const t of this.trees) {
      if (t.kind === 2 || t.dead) continue; if (Math.hypot(t.x - cam.x, t.z - cam.z) > R + t.W * t.sw * 1.6 + 1.5) continue;
      const S = this.sprays.get(t.variant)!, c = Math.cos(t.yaw), sn = Math.sin(t.yaw), W = this.twigsOf(t, S, c, sn), R2 = R * R;
      for (let i = 0; i < S.length; i += SPRAY) {
        const q = (i / SPRAY) * 3, dx = W[q] - cam.x, dy = W[q + 1] - cam.y, dz = W[q + 2] - cam.z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > R2 || (this.view && !this.view.sees(W[q], W[q + 1], W[q + 2], -1.4))) continue; const d = Math.sqrt(d2);
        let set = this.sets.find((q) => q.kind === t.kind && q.lv === (d < near ? 0 : 1))!; if (set.lv === 0 && set.n >= CAP[0]) set = this.sets.find((q) => q.kind === t.kind && q.lv === 1)!; if (set.n >= CAP[set.lv]) return false;
        const a = set.ib.array as Float32Array, o = set.n++ * F, fx = S[i], fy = S[i + 1], fz = S[i + 2], size = S[i + 3], k = t.sw;
        v.set(fx, fy, fz).applyMatrix4(t.m); a[o] = v.x; a[o + 1] = v.y; a[o + 2] = v.z; a[o + 3] = size * k;
        w.set(S[i + 4], S[i + 5], S[i + 6]).transformDirection(t.m); a[o + 4] = w.x; a[o + 5] = w.y; a[o + 6] = w.z; a[o + 7] = Math.abs(Math.sin(i * 12.9898 + t.phase) * 43758.5) % 1;
        w.set(S[i + 8], S[i + 9], S[i + 10]).transformDirection(t.m); a[o + 8] = w.x; a[o + 9] = w.y; a[o + 10] = w.z;
        // depth in the crown, as TreeKit reckons it per fragment: at the middle of the spray
        const mx = fx + S[i + 4] * size * 0.5, my = fy + S[i + 5] * size * 0.5, mz = fz + S[i + 6] * size * 0.5, ry = (my - t.H * 0.62) / (t.H * 0.4), sm = (p: number, q: number, x: number) => { const u = Math.min(1, Math.max(0, (x - p) / (q - p))); return u * u * (3 - 2 * u); }, outer = sm(0.15, 1.05, Math.hypot(Math.hypot(mx, mz) / t.W, ry)); a[o + 11] = (0.42 + 0.58 * outer) * (0.8 + 0.2 * sm(-1, 0.6, ry));
        w.set(mx, my - t.H * 0.62, mz).normalize().transformDirection(t.m); a[o + 12] = w.x; a[o + 13] = w.y; a[o + 14] = w.z; a[o + 15] = outer;
        a[o + 16] = t.phase; a[o + 17] = t.tint; a[o + 18] = Math.min(1, Math.max(0, fy / t.H)); a[o + 19] = t.yaw; a[o + 20] = S[i + 7]; a[o + 21] = 0.0022 * Math.min(60, S[i + 16] ** 2) * k; a[o + 22] = S[i + 11]; a[o + 23] = S[i + 15];
        a[o + 24] = t.H * t.s; a[o + 25] = k; a[o + 26] = 0; a[o + 27] = 0;
      }
    }
    return true;
  }
}

const v3 = vec3 as any, v4 = vec4 as any, unit = normalize as any, blend = mix as any; // (the shader below mixes numbers and nodes more freely than the types allow)
function material(kind: Kind, sheet: THREE.Texture) {
  const m = new THREE.MeshLambertNodeMaterial({ side: THREE.DoubleSide, alphaTest: 0.5 }), U = vegUniforms as any, vL = varyingProperty('vec4', 'vNearL') as any, vN = varyingProperty('vec4', 'vNearN') as any, vB = varyingProperty('vec4', 'vNearB') as any, vI = varyingProperty('vec3', 'vNearI') as any;
  m.positionNode = Fn(() => {
    const [A, T, C, O, P, W, Z] = [0, 1, 2, 3, 4, 5, 6].map((k) => attribute(`iN${k}`, 'vec4') as any), p = attribute('position', 'vec3') as any, n = attribute('normal', 'vec3') as any, L = attribute('aLeaf', 'vec4') as any;
    const y = T.xyz, zr = C.xyz.sub(y.mul(dot(C.xyz, y))), z = unit(zr), x = cross(y, z), flip = step(0.5, T.w).mul(2).sub(1), world = (q: any) => x.mul(q.x.mul(flip)).add(y.mul(q.y)).add(z.mul(q.z));
    const wood: any = step(0.6, L.w), own: any = fract(L.z.add(T.w.mul(7.31))), off = world(p).mul(A.w).toVar();
    // its weight bends a spray down toward the tip, and lets each leaf hang
    off.y.subAssign(p.y.mul(p.y).mul(0.07).mul(A.w)); off.y.subAssign(L.y.mul(L.y).mul(wood.oneMinus()).mul(own.mul(0.045)));
    // the twig's own sway (TreeKit: windOffset, at the spray's foot), and the leaves' flutter
    const front: any = A.x.mul(0.8).add(A.z.mul(0.6)).mul(0.09), gust = sin(U.time.mul(0.63).sub(front).add(P.x.mul(0.15))).mul(0.5).add(0.5).mul(sin(U.time.mul(0.13).add(P.x.mul(0.7))).mul(0.3).add(0.7)), time = U.time.mul(blend(float(1.8), float(1), smoothstep(7, 18, Z.x)));
    const bend: any = U.wind.mul(gust.mul(0.007).add(0.002)).mul(sin(time.mul(1.5).add(P.x)).mul(0.4).add(1)).mul(P.z.mul(P.z)).mul(Z.x), limb = sin(time.mul(1.45).add(W.x).add(P.x)).mul(U.wind).mul(gust.add(0.4)).mul(W.y), twig = sin(time.mul(2.9).add(W.z.mul(1.7)).add(P.x)).mul(U.wind).mul(gust.add(0.3)).mul(0.03).mul(W.w.add(p.y.mul(A.w)).min(3)).mul(Z.y);
    const o = v3(bend.add(limb.mul(0.8)).add(twig), limb.mul(0.25).add(twig.mul(0.4)), bend.mul(0.35).add(limb.mul(0.6)).sub(twig.mul(0.5))), c = sin(P.w.add(1.5708)), s = sin(P.w), nw = unit(world(n)).toVar();
    off.addAssign(v3(o.x.mul(c).add(o.z.mul(s)), o.y, o.z.mul(c).sub(o.x.mul(s)))); off.addAssign(nw.mul(sin(U.time.mul(17).add(own.mul(40)).add(L.x.mul(1.5))).mul(U.wind).mul(gust.add(0.2)).mul(0.012).mul(L.y).mul(wood.oneMinus())));
    vL.assign(v4(L.x, L.y, own, wood)); vN.assign(v4(nw, C.w)); vB.assign(O); vI.assign(v3(P.y, T.w, L.w)); return A.xyz.add(off);
  })();
  const own = vL.z, wood = step(0.5, vL.w), ao = vN.w, outer = vB.w, own2: any = fract(own.mul(37.7)), own3: any = fract(own.mul(71.3)), leafy = wood.oneMinus();
  const tile = floor(own.mul(3.999)), tx: any = texture(sheet, vec2(tile.add(vL.x.mul(own2.greaterThan(0.5).select(0.5, -0.5)).add(0.5)).div(4), float(3 - ROW[kind]).add(vL.y).div(4)) as any);
  // each leaf its own green and tone; one in fifteen has begun to yellow in the city's air
  const key = (['plane', 'elm', 'locust', 'pinoak'] as const)[kind], leafC = (natural(tx.rgb, key) as any).mul(own.mul(0.8).add(0.6)).mul(blend(v3(0.9, 1, 1), v3(1.3, 1.08, 0.7), smoothstep(0.8, 1, own2)));
  const nW = unit(vN.xyz), bent = unit(vB.xyz), facing = nW.mul(step(0, dot(nW, bent)).mul(2).sub(1)), V = unit(positionWorld.sub(cameraPosition)), L = unit(U.sunDir);
  // from below one sees undersides: paler, grayer, duller than the upper face
  const under = step(0, dot(facing, V)).mul(leafy), leafU = blend(leafC, v3(1.05, 1.08, 1.05).mul(dot(leafC, v3(0.2126, 0.7152, 0.0722))), under.mul(0.45)), hue = treeHue(vI.x) as any;
  const albedo = blend(leafU.mul(hue).mul(U.leafTint), v3(0.075, 0.062, 0.045), wood).mul(ao).mul(soak(0.78) as any).toVar(); m.colorNode = albedo.mul(1.1); m.opacityNode = tx.a.mul(1.15).max(wood);
  const nLit = unit(blend(facing, bent, 0.25)); m.normalNode = unit((cameraViewMatrix as any).mul(v4(nLit, 0)).xyz);
  // light through the blade: from the far side, by its own angle to the sun. A leaf stands in the sun or in its neighbors' shade, often part and part: so one glows beside one that is nearly black
  const seen = nW.mul(step(dot(nW, V), 0).mul(2).sub(1)), thru = max(dot(seen, L).negate(), 0), back = thru.add(pow(max(dot(V, L), 0), 3).mul(0.26)).add(0.03), sunny = smoothstep(0.42, 0.62, own3.mul(0.8).add(mx_noise_float(positionWorld.mul(11)).mul(0.3)).add(outer.mul(0.28))).mul(0.9).add(0.12);
  const glow = albedo.mul(blend(v3(0.72, 1, 0.44), v3(0.9, 1.02, 0.34), outer)).mul(U.sunColor).mul(back).mul(outer.mul(outer)).mul(sunny);
  m.emissiveNode = glow.add(albedo.mul(v3(1.05, 1.12, 0.6)).mul(U.skyColor).mul(whereBaked(SKY_THRU, SKY_THRU * 0.4) as any)).add((leafShine(unit((cameraViewMatrix as any).mul(v4(seen, 0)).xyz) as any, 0.6) as any).mul(outer).mul(under.oneMinus())).mul(leafy);
  applyLampLight(m as never);
  return m;
}
