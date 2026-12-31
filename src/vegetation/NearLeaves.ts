/**
 * Real leaves round the camera (vegetation stream, 2026-12-30; High and Ultra). A crown is drawn as flat 1.1 m cards, each a photographed spray of
 * forty leaves: from a few meters they were hanging sheets, and at a slant all their leaves squashed the same way, like strokes of a brush. Near the
 * eye every card gives way to the same spray in the round: leaves of true size, each at its own angle, folded on the midrib, curled and hanging.
 *
 * Which cards give way is decided by the place of their twig, here and in the card's shader alike (TreeKit: nearLeaves), so none is drawn twice or lost.
 * One instanced draw for each kind of leaf and of two levels in range: plane, elm, pin oak (the honey locust's fine leaflets stay on cards). ?novegnear.
 */
import * as THREE from 'three/webgpu';
import { Fn, abs, attribute, cameraPosition, cameraViewMatrix, clamp, cross, dot, float, fract, max, mix, mx_noise_float, normalize, positionWorld, pow, sin, smoothstep, step, varyingProperty, vec3, vec4 } from 'three/tsl';
import type { QualityName } from '../render/textureTiers';
import type { ViewSet } from './view';
import { SPRAY } from './gen/tree';
import { TARGET } from './foliage';
import { applyLampLight } from '../render/lampLight';
import { whereBaked } from './gi';
import { SKY_THRU, nearLeaves, treeHue, vegUniforms } from './TreeKit';
import { leafShine, soak } from './wet';

/* eslint-disable @typescript-eslint/no-explicit-any */
export interface NearTree { x: number; y: number; z: number; s: number; sw: number; yaw: number; phase: number; tint: number; dead: boolean; variant: number; kind: number; H: number; W: number; m: THREE.Matrix4 }
/** full leaves to the first, light ones to the second (m) */
const REACH: Partial<Record<QualityName, [number, number]>> = { ultra: [6, 14], high: [3.5, 9.5] }, CAP = [500, 2600], F = 28;
type Kind = 0 | 1 | 3;
interface Leafage { n: number; len: [number, number]; outline: [number, number][]; far: [number, number][]; size: number }
/** half outlines, stalk to tip: across and along, in leaf lengths */
export const LEAFAGE: Record<Kind, Leafage> = {
  0: { n: 58, size: 1.1, len: [0.1, 0.17], outline: [[0.17, -0.05], [0.47, 0.05], [0.33, 0.19], [0.44, 0.3], [0.6, 0.55], [0.4, 0.51], [0.24, 0.55], [0.26, 0.76]], far: [[0.47, 0.03], [0.33, 0.21], [0.6, 0.55], [0.23, 0.57]] },
  1: { n: 74, size: 1.25, len: [0.085, 0.13], outline: [[0.17, 0.08], [0.27, 0.3], [0.27, 0.52], [0.17, 0.78]], far: [[0.27, 0.36]] },
  3: { n: 50, size: 0.95, len: [0.1, 0.15], outline: [[0.06, 0.12], [0.27, 0.16], [0.08, 0.27], [0.42, 0.44], [0.1, 0.52], [0.34, 0.76], [0.09, 0.8]], far: [[0.27, 0.16], [0.09, 0.28], [0.42, 0.46], [0.1, 0.55]] },
};
const rng = (a: number) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/** a spray a unit long: grows along +y from the origin, faces +z. aLeaf: across the blade (-1..1), along it (0..1), its own chance, wood (1) */
export function sprayGeometry(kind: Kind, near: boolean): THREE.BufferGeometry {
  const L = LEAFAGE[kind], R = rng(7 + kind * 31), pos: number[] = [], nor: number[] = [], leaf: number[] = [], idx: number[] = [], V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const put = (p: THREE.Vector3, n: THREE.Vector3, a: number[]) => { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); leaf.push(...a); return pos.length / 3 - 1; };
  const stick = (a: THREE.Vector3, b: THREE.Vector3, ra: number, rb: number) => { const d = b.clone().sub(a).normalize(), u = V(0, 0, 1).cross(d).normalize(), w = d.clone().cross(u), st = pos.length / 3; for (const [c, r] of [[a, ra], [b, rb]] as const) for (let k = 0; k < 3; k++) { const n = u.clone().multiplyScalar(Math.cos(k * 2.0944)).addScaledVector(w, Math.sin(k * 2.0944)); put(c.clone().addScaledVector(n, r), n, [0, 0, 0.5, 1]); } for (let k = 0; k < 3; k++) { const m = (k + 1) % 3; idx.push(st + k, st + m, st + 3 + k, st + m, st + 3 + m, st + 3 + k); } };
  const stem = (t: number) => V(0.035 * Math.sin(t * 5), t * 0.9, 0.05 * Math.sin(t * 3.1)), sides: { a: THREE.Vector3; b: THREE.Vector3 }[] = [];
  for (let k = 0; k < 4; k++) stick(stem(k / 4), stem((k + 1) / 4), 0.0055 * (1 - k * 0.2), 0.0055 * (0.8 - k * 0.2));
  for (let k = 0; k < 9; k++) { const t = 0.1 + k * 0.1, s = k % 2 ? 1 : -1, l = 0.44 * Math.sin(Math.PI * (0.2 + 0.68 * t)), a = stem(t), b = a.clone().add(V(s * l, l * 0.55, (R() - 0.5) * 0.3)); sides.push({ a, b }); if (near) stick(a, b, 0.0032, 0.0015); }
  sides.push({ a: stem(0.8), b: stem(1.05) });
  const half = near ? L.outline : L.far;
  for (let i = 0; i < L.n; i++) {
    const S = sides[i % sides.length], f = 0.22 + 0.78 * ((Math.floor(i / sides.length) + R() * 0.8) / Math.ceil(L.n / sides.length)), at = S.a.clone().lerp(S.b, Math.min(1, f)), along = S.b.clone().sub(S.a).normalize(), turn = (i + Math.floor(i / sides.length)) % 2 ? 1 : -1;
    // the blade points out from the twig, to one side and the next; its face looks where it likes, mostly up out of the spray
    const d = along.clone().multiplyScalar(0.7).add(V(-along.y, along.x, 0).multiplyScalar(turn * (0.5 + R() * 0.6))).add(V(0, 0, (R() - 0.6) * 0.8)).normalize(), n0 = V((R() - 0.5) * 2.2, (R() - 0.5) * 2.2, 0.75), n = n0.addScaledVector(d, -n0.dot(d)).normalize(), x = d.clone().cross(n), len = (L.len[0] + (L.len[1] - L.len[0]) * R()) / L.size, own = R();
    const foot = at.clone().addScaledVector(d, len * 0.22), fold = 0.12 + R() * 0.3, curl = (R() - 0.2) * 0.75, C = (u: number, v: number) => foot.clone().addScaledVector(x, u * len).addScaledVector(d, v * len).addScaledVector(n, len * (fold * Math.abs(u) - curl * v * v));
    if (near) { const w = 0.006; idx.push(put(at.clone().addScaledVector(x, w * 0.5), n, [0, 0, own, 0.7]), put(at.clone().addScaledVector(x, -w * 0.5), n, [0, 0, own, 0.7]), put(foot, n, [0, 0, own, 0.7])); }
    const nn = (u: number) => n.clone().addScaledVector(x, -Math.sign(u) * fold).normalize();
    // two halves, each a fan from the middle of the midrib, so that the fold keeps its edge
    for (const s of [1, -1]) { const c = put(C(0, 0.34), nn(s), [0, 0.34, own, 0]); let last = put(C(0, 0), nn(s), [0, 0, own, 0]); for (const [u, v] of [...half, [0, 1] as [number, number]]) { const q = put(C(u * s, v), nn(s), [s * u * 1.7, v, own, 0]); if (s > 0) idx.push(c, last, q); else idx.push(c, q, last); last = q; } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aLeaf', new THREE.Float32BufferAttribute(leaf, 4)); g.setIndex(idx); return g;
}

export class NearLeaves {
  readonly root = new THREE.Group(); readonly places: THREE.DataTexture;
  static on(q: QualityName) { return !!REACH[q] && !(typeof location !== 'undefined' && location.search.includes('novegnear')); }
  private sets: { kind: number; lv: number; mesh: THREE.Mesh<THREE.InstancedBufferGeometry>; ib: THREE.InstancedInterleavedBuffer; n: number }[] = []; private sprays = new Map<number, Float32Array>(); private last = new THREE.Vector3(1e9, 0, 0); private reach: [number, number];
  constructor(quality: QualityName, private trees: NearTree[], load: (variant: number) => number[]) {
    this.root.name = 'vegetation:nearleaves'; this.reach = REACH[quality]!;
    const d = new Float32Array(trees.length * 4); trees.forEach((t, i) => d.set([t.m.elements[12], t.m.elements[13], t.m.elements[14], 0], i * 4)); this.places = new THREE.DataTexture(d, trees.length, 1, THREE.RGBAFormat, THREE.FloatType); this.places.name = 'vegetation:places'; this.places.needsUpdate = true;
    const kinds = new Set<number>(); for (const t of trees) if (t.kind !== 2) { kinds.add(t.kind); if (!this.sprays.has(t.variant)) this.sprays.set(t.variant, Float32Array.from(load(t.variant))); }
    for (const kind of kinds) { const mat = material(kind as Kind); for (const lv of [0, 1]) {
      const g = new THREE.InstancedBufferGeometry().copy(sprayGeometry(kind as Kind, !lv) as never) as THREE.InstancedBufferGeometry, ib = new THREE.InstancedInterleavedBuffer(new Float32Array(CAP[lv] * F), F); for (let k = 0; k < F / 4; k++) g.setAttribute(`iN${k}`, new THREE.InterleavedBufferAttribute(ib, 4, k * 4)); g.instanceCount = 0;
      const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.visible = false; mesh.receiveShadow = true; mesh.name = `vegetation:nearleaves:${kind}:${lv}`; this.root.add(mesh); this.sets.push({ kind, lv, mesh, ib, n: 0 });
    } }
  }
  get count() { return this.sets.reduce((n, s) => n + s.n, 0); }
  get tris() { return this.sets.reduce((n, s) => n + (s.n * s.mesh.geometry.index!.count) / 3, 0); }
  /** view: only sprays it may see are laid out (they cast nothing: the cards do, in every shadow pass); turned: it has just been aimed anew */
  update(cam: THREE.Vector3, view?: ViewSet, turned = false) {
    if (!turned && this.last.distanceToSquared(cam) < 0.36) return; this.last.copy(cam); this.view = view;
    let R = this.reach[1]; for (let k = 0; k < 8 && !this.lay(cam, R); k++) R *= 0.88; // too many for the buffers: a smaller circle, never holes
    (nearLeaves as any).value.set(cam.x, cam.y, cam.z, R);
    for (const s of this.sets) { s.mesh.geometry.instanceCount = s.n; s.mesh.visible = s.n > 0; if (s.n) { s.ib.clearUpdateRanges(); s.ib.addUpdateRange(0, s.n * F); s.ib.needsUpdate = true; } }
  }
  private view: ViewSet | undefined;
  private lay(cam: THREE.Vector3, R: number): boolean {
    const near = Math.min(this.reach[0], R * 0.5), v = new THREE.Vector3(), w = new THREE.Vector3(); for (const s of this.sets) s.n = 0;
    for (const t of this.trees) {
      if (t.kind === 2 || t.dead) continue; const e = t.m.elements; if (Math.hypot(t.x - cam.x, t.z - cam.z) > R + t.W * t.sw * 1.6 + 1.5) continue;
      const S = this.sprays.get(t.variant)!, c = Math.cos(t.yaw), sn = Math.sin(t.yaw);
      for (let i = 0; i < S.length; i += SPRAY) {
        // the twig's place exactly as the card's shader has it (no lean), so both agree
        const tx = S[i + 12] * t.sw, ty = S[i + 13] * t.s, tz = S[i + 14] * t.sw, d = Math.hypot(e[12] + tx * c + tz * sn - cam.x, e[13] + ty - cam.y, e[14] - tx * sn + tz * c - cam.z); if (d > R || (this.view && !this.view.sees(e[12] + tx * c + tz * sn, e[13] + ty, e[14] - tx * sn + tz * c, -1.4))) continue;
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
function material(kind: Kind) {
  const m = new THREE.MeshLambertNodeMaterial({ side: THREE.DoubleSide }), U = vegUniforms as any, vL = varyingProperty('vec4', 'vNearL') as any, vN = varyingProperty('vec4', 'vNearN') as any, vB = varyingProperty('vec4', 'vNearB') as any, vI = varyingProperty('vec3', 'vNearI') as any, t0 = TARGET[(['plane', 'elm', 'locust', 'pinoak'] as const)[kind]];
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
  const u: any = abs(vL.x), v = vL.y, own = vL.z, wood = vL.w, ao = vN.w, outer = vB.w, own2: any = fract(own.mul(37.7));
  // the blade: pale midrib and side veins, darker between, a few spots, each leaf its own green; one in fifteen has begun to yellow in the city's air
  const rib: any = smoothstep(0.05, 0.012, u), side = smoothstep(0.2, 0.0, abs(fract(v.mul(5).sub(u.mul(2.2))).sub(0.5))).mul(smoothstep(0.02, 0.2, u)).mul(0.16), spot = smoothstep(0.42, 0.6, mx_noise_float(v3(vL.x.mul(4), v.mul(7), own.mul(91))));
  const base: any = v3(...t0).mul(own.mul(0.75).add(0.62)).mul(blend(v3(0.92, 1, 1), v3(1.22, 1.06, 0.72), smoothstep(0.82, 1, own2)));
  const leafC = base.mul(float(0.93).add(side)).mul(blend(v3(1), v3(1.5, 1.35, 1.4), rib)).mul(blend(v3(1), v3(0.75, 0.5, 0.45), spot.mul(0.6))), hue = treeHue(vI.x) as any;
  const albedo = blend(leafC.mul(hue).mul(U.leafTint), v3(0.075, 0.062, 0.045), step(0.9, vI.z)).mul(ao).mul(soak(0.78) as any).toVar(); m.colorNode = albedo.mul(1.1);
  // a leaf shows its own face, turned a little toward the way the crown faces; whichever side is seen, light falls on the one that looks out
  const nW = unit(vN.xyz), bent = unit(vB.xyz), facing = nW.mul(step(0, dot(nW, bent)).mul(2).sub(1)), nLit = unit(blend(facing, bent, 0.35)); m.normalNode = unit((cameraViewMatrix as any).mul(v4(nLit, 0)).xyz);
  const V = unit(positionWorld.sub(cameraPosition)), L = unit(U.sunDir), seen = nW.mul(step(dot(nW, V), 0).mul(2).sub(1)), thru = max(dot(seen, L).negate(), 0), back = thru.add(pow(max(dot(V, L), 0), 3).mul(0.26)).add(0.03), leafy = wood.oneMinus();
  const glow = albedo.mul(blend(v3(0.72, 1, 0.44), v3(1, 1.08, 0.34), outer)).mul(U.sunColor).mul(back).mul(outer.mul(outer).mul(outer)).mul(blend(float(1), float(0.55), rib));
  m.emissiveNode = glow.mul(clamp(dot(facing, bent).mul(0.6).add(0.55), 0.55, 1.15)).add(albedo.mul(v3(1.05, 1.12, 0.6)).mul(U.skyColor).mul(whereBaked(SKY_THRU, SKY_THRU * 0.4) as any)).add((leafShine(unit((cameraViewMatrix as any).mul(v4(seen, 0)).xyz) as any, 0.6) as any).mul(outer)).mul(leafy);
  applyLampLight(m as never);
  return m;
}
