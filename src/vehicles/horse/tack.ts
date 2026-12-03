/**
 * Tack (ours, generated on the body surface and skinned to the horse's bones):
 *
 *  - every bridled horse: crownpiece, browband, cheekpieces, noseband, throatlatch, a snaffle bit's rings;
 *  - 'police' (the mounted unit, 1974): an English-type saddle on a navy pad with white piping, girth,
 *    breastplate, stirrup leathers and irons, a rolled raincoat strapped behind the cantle, reins;
 *  - 'carriage' (a hansom horse in harness): padded collar with brass hames, harness saddle with terrets
 *    and shaft tugs, bellyband, breeching and hip straps, crupper to the dock, blinkers, a red plume,
 *    traces back to the hitch, driving lines through the terrets;
 *  - 'halter': a plain headcollar for a loose or led horse (the lead rope hangs from the chin ring).
 *
 * Reins, driving lines, traces and the lead are live straps, rebuilt each frame between world points.
 */
import * as THREE from 'three/webgpu';
import { attribute, abs, float, fract, mix, positionView, smoothstep, step, vec3 } from 'three/tsl';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
import { bones, B, BUILDS, headStretch, type HorseBuild, type V3 } from './rig';
import { skinAt, surfaceHit, surfaceExit, surfaceNormal, type HorseLod } from './body';
import type { Quality } from '../gen/materials';
import type { Horse } from './Horse';

export type TackKind = 'none' | 'halter' | 'show' | 'police' | 'carriage';

const norm = (v: V3): V3 => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

class Geo {
  pos: number[] = []; col: number[] = []; si: number[] = []; sw: number[] = []; idx: number[] = [];
  /** per vertex: across the strap (0..1, or -1 where there's no stitching) and metres along it */
  st: number[] = [];
  vert(p: V3, c: [number, number, number], skin: [number[], number[]]) { this.pos.push(...p); this.col.push(...c); this.st.push(-1, 0); this.si.push(...skin[0]); this.sw.push(...skin[1]); return this.pos.length / 3 - 1; }
  get empty() { return this.idx.length === 0; }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4));
    g.setAttribute('stitch', new THREE.Float32BufferAttribute(this.st, 2));
    g.setIndex(this.idx);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  }
}
const lin = (hex: number): [number, number, number] => [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255].map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }) as [number, number, number];

/**
 * A sheet laid on the body: rows u (0..1) x columns v (0..1). `ray(u, v)` gives an origin inside the
 * body and an outward direction; the sheet sits `off(u, v)` out from where that ray leaves the surface.
 */
function sheet(build: HorseBuild, g: Geo, nu: number, nv: number, ray: (u: number, v: number) => { o: V3; d: V3 }, off: (u: number, v: number) => number, colour: (u: number, v: number) => [number, number, number], closed = false, skinBone?: number) {
  const base = g.pos.length / 3;
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const u = i / nu, v = j / nv;
    const { o, d } = ray(u, v);
    const dn = norm(d);
    const hit = surfaceExit(build, o, dn, 1.2) ?? add(o, dn, 0.1);
    const n = surfaceNormal(build, hit);
    const p = add(hit, n, off(u, v));
    const sk: [number[], number[]] = skinBone !== undefined ? [[skinBone, 0, 0, 0], [1, 0, 0, 0]] : skinAt(build, hit[0], hit[1], hit[2]);
    g.vert(p, colour(u, v), sk);
  }
  const cols = nv + 1;
  // a strap (one division across, several along) is stitched along both edges: record across and along
  if ((nu === 1) !== (nv === 1)) {
    const acrossU = nu === 1, nAlong = acrossU ? nv : nu, nAcross = acrossU ? nu : nv;
    const at = (a: number, l: number) => base + (acrossU ? a * cols + l : l * cols + a);
    for (let a = 0; a <= nAcross; a++) {
      let len = 0;
      for (let l = 0; l <= nAlong; l++) {
        const vi = at(a, l);
        if (l > 0) { const pi = at(a, l - 1); len += Math.hypot(g.pos[vi * 3] - g.pos[pi * 3], g.pos[vi * 3 + 1] - g.pos[pi * 3 + 1], g.pos[vi * 3 + 2] - g.pos[pi * 3 + 2]); }
        g.st[vi * 2] = a / nAcross; g.st[vi * 2 + 1] = len;
      }
    }
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const a = base + i * cols + j, b = a + cols;
    g.idx.push(a, b, a + 1, a + 1, b, b + 1);
  }
  void closed;
}

/** A round tube along a path (rings, bars, irons), skinned rigidly to one bone or by position. */
function tube(build: HorseBuild, g: Geo, path: V3[], r: number, colour: [number, number, number], seg: number, bone?: number, closed = false) {
  const base = g.pos.length / 3;
  const n = path.length;
  for (let i = 0; i < n; i++) {
    const a = path[Math.max(0, i - 1)], b = path[Math.min(n - 1, i + 1)];
    const t = norm(closed && (i === 0 || i === n - 1) ? add(path[1], path[n - 2], -1) : add(b, a, -1));
    let s = cross(t, [0, 1, 0]); if (Math.hypot(...s) < 0.1) s = cross(t, [1, 0, 0]);
    s = norm(s); const u = norm(cross(s, t));
    const sk: [number[], number[]] = bone !== undefined ? [[bone, 0, 0, 0], [1, 0, 0, 0]] : skinAt(build, path[i][0], path[i][1], path[i][2]);
    for (let j = 0; j <= seg; j++) { const ang = (j / seg) * Math.PI * 2; g.vert(add(add(path[i], s, Math.cos(ang) * r), u, Math.sin(ang) * r), colour, sk); }
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = base + i * (seg + 1) + j, b = a + seg + 1; g.idx.push(a, b, a + 1, a + 1, b, b + 1); }
}
const ring = (c: V3, axis: V3, R: number, n = 14): V3[] => {
  const ax = norm(axis); let s = cross(ax, [0, 1, 0]); if (Math.hypot(...s) < 0.1) s = cross(ax, [1, 0, 0]); s = norm(s); const u = cross(ax, s);
  const out: V3[] = []; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2; out.push(add(add(c, s, Math.cos(a) * R), u, Math.sin(a) * R)); } return out;
};

/** A strap along a path of surface points (projected from outside along `out`), `w` wide. */
function strap(build: HorseBuild, g: Geo, pts: V3[], outs: V3[], w: number, off: number, colour: [number, number, number]) {
  const base = g.pos.length / 3;
  const hits = pts.map((p, i) => surfaceHit(build, add(p, outs[i], 0.6), [-outs[i][0], -outs[i][1], -outs[i][2]], 0.8) ?? p);
  for (let i = 0; i < hits.length; i++) {
    const h = hits[i], n = surfaceNormal(build, h);
    const t = norm(add(hits[Math.min(hits.length - 1, i + 1)], hits[Math.max(0, i - 1)], -1));
    const s = norm(cross(t, n));
    const sk = skinAt(build, h[0], h[1], h[2]);
    g.vert(add(add(h, n, off), s, -w / 2), colour, sk);
    g.vert(add(add(h, n, off), s, w / 2), colour, sk);
  }
  for (let i = 0; i < hits.length - 1; i++) { const a = base + i * 2; g.idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
}

/** Live strap: a flat ribbon between world points with a sag, rebuilt each frame (reins, lines, lead, traces). */
class LiveStrap {
  readonly mesh: THREE.Mesh;
  private pos: Float32Array;
  /** splay the last few centimetres (a snapped, frayed rope end) */
  fray = false;
  constructor(mat: THREE.Material, readonly n = 16, readonly w = 0.02) {
    this.pos = new Float32Array((n + 1) * 2 * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.pos.length).fill(0).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    const idx: number[] = []; for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, mat);
    this.mesh.frustumCulled = false; this.mesh.castShadow = true;
  }
  /** Through the points (in the parent's frame), each span sagging by `sag` x its length. */
  set(pts: THREE.Vector3[], sag = 0.06) {
    const spans = pts.length - 1, per = this.n / spans;
    const tmp = new THREE.Vector3(), side = new THREE.Vector3(), dir = new THREE.Vector3();
    for (let i = 0; i <= this.n; i++) {
      const f = Math.min(spans - 1e-6, i / per), k = Math.floor(f), t = f - k;
      const a = pts[k], b = pts[k + 1];
      tmp.lerpVectors(a, b, t); tmp.y -= sag * a.distanceTo(b) * 4 * t * (1 - t);
      dir.subVectors(b, a).normalize(); const u = i / this.n; const hw = (this.w / 2) * (this.fray && u > 0.93 ? 1 + (u - 0.93) * 30 : 1);
      side.crossVectors(dir, THREE.Object3D.DEFAULT_UP);
      if (side.lengthSq() < 1e-6) side.set(hw, 0, 0); else side.normalize().multiplyScalar(hw);
      this.pos.set([tmp.x - side.x, tmp.y - side.y, tmp.z - side.z, tmp.x + side.x, tmp.y + side.y, tmp.z + side.z], i * 6);
    }
    (this.mesh.geometry.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
  }
}

/**
 * Where the carriage traces run along the horse's side (rest pose, horse frame) so they don't cut through the
 * barrel or the thigh: a carrier just behind the shaft tug, then a point outside the widest part of the
 * quarters (with room for the stifle's swing), before going back to the singletree.
 */
export function traceWaypoints(build: HorseBuild): Record<'L' | 'R', { p: V3; bone: number }[]> {
  const bd = bones(build), k = BUILDS[build].k;
  const out = (z: number, ys: number[], margin: number) => { let x = 0, yAt = ys[0]; for (const y of ys) { const h = surfaceHit(build, [0.6, y, z], [-1, 0, 0], 0.7); if (h && h[0] > x) { x = h[0]; yAt = y; } } return { x: x + margin, y: yAt }; };
  const gz = bd[B.spine2].pos[2] - 0.08 * k + 0.06 * k, g = out(gz, [1.0 * k, 1.05 * k], 0.05);
  const hz = bd[B.pelvis].pos[2] + 0.1 * k, hp = out(hz, [0.92 * k, 1.0 * k, 1.08 * k, 1.16 * k, 1.24 * k], 0.08);
  const side = (s: number) => [{ p: [s * g.x, 1.02 * k, gz] as V3, bone: B.spine2 }, { p: [s * hp.x, 1.0 * k, hz] as V3, bone: B.pelvis }];
  return { L: side(-1), R: side(1) };
}

export interface TackSet {
  meshes(l: HorseLod): [THREE.BufferGeometry, THREE.Material][];
  update(h: Horse, dt: number): void;
  anchors(h: Horse, w: (bone: number, p: V3) => THREE.Vector3): Record<string, THREE.Vector3 | THREE.Matrix4 | null>;
  dispose(): void;
}

export function buildTack(kind: TackKind, build: HorseBuild, q: Quality, seed: number): TackSet {
  const bd = bones(build);
  const k = BUILDS[build].k;
  const leather = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.48, metalness: 0, side: THREE.DoubleSide });
  {
    // stitching: two rows of waxed thread 4 mm in from each edge of every strap, 5 mm stitches, faded out past ~6 m
    // (the material multiplies colorNode by the vertex colour, so the thread colour is divided by it here)
    const st = attribute('stitch', 'vec2') as N, a = st.x, sAlong = st.y;
    const row = (smoothstep(float(0.07), float(0.03), abs(a.sub(0.14))) as N).max(smoothstep(float(0.07), float(0.03), abs(a.sub(0.86))) as N);
    const dash = smoothstep(float(0.25), float(0.35), (fract(sAlong.div(0.005)) as N).sub(0.5).abs().oneMinus().sub(0.5)) as N;
    const fade = smoothstep(float(6), float(2.5), (positionView as N).z.negate()) as N;
    const m = row.mul(dash).mul(fade).mul(step(float(0), a));
    const vc = (attribute('color', 'vec3') as N).max(vec3(0.004));
    leather.colorNode = mix(vec3(1), vec3(0.32, 0.27, 0.19).div(vc), m) as N;
    leather.roughnessNode = mix(float(0.48), float(0.7), m) as N;
  }
  const metal = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.28, metalness: 1 });
  const cloth = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, side: THREE.DoubleSide });
  const liveMat = new THREE.MeshStandardNodeMaterial({ color: kind === 'carriage' ? 0x15110e : 0x3a2416, roughness: 0.5, side: THREE.DoubleSide });
  const ropeMat = new THREE.MeshStandardNodeMaterial({ color: kind === 'show' ? 0x7a1612 : 0xb8a888, roughness: 0.85, side: THREE.DoubleSide });
  const L = new Geo(), M = new Geo(), C = new Geo();
  const halterish = kind === 'halter' || kind === 'show';
  const leatherC = lin(kind === 'carriage' ? 0x17130f : kind === 'show' ? 0x8e1a16 : kind === 'halter' ? 0x6a4a2a : 0x3c2616);
  const steel = lin(0xb8b8b4), brass = lin(0xc8a050);
  const poll = bd[B.head].pos;
  const H = (d: V3): V3 => { const [dy, dz] = headStretch(d[1], d[2]); return [poll[0] + d[0] * k, poll[1] + dy * k, poll[2] + dz * k]; };
  /** a rest poll offset (unscaled) through the face stretch, scaled: [y, z] */
  const HP = (dy: number, dz: number) => { const [a, b] = headStretch(dy, dz); return [poll[1] + a * k, poll[2] + b * k] as const; };
  const hAxis = norm([0, -0.47, -0.31]);
  const side = (s: number, y: number, z: number): V3 => { const h = surfaceHit(build, [s * 0.5, y, z], [-s, 0, 0], 0.6); return h ?? [s * 0.08, y, z]; };
  // ------------------------------------------------ bridle / headcollar
  const [bitY, bitZ] = HP(-0.41, -0.255);
  const bit: Record<'L' | 'R', V3> = { L: side(-1, bitY, bitZ), R: side(1, bitY, bitZ) };
  bit.L = add(bit.L, [-0.012, 0, 0]); bit.R = add(bit.R, [0.012, 0, 0]);
  if (kind !== 'none') {
    const crown = (s: number): V3 => add(side(s, poll[1] - 0.01 * k, poll[2] + 0.035 * k), [0, 0, 0]);
    // crownpiece over the poll, behind the ears
    const cp: V3[] = [], co: V3[] = [];
    for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + (i / 8) * Math.PI; cp.push([Math.sin(a) * 0.07 * k, poll[1] + Math.cos(a) * 0.03, poll[2] + 0.035 * k]); co.push(norm([Math.sin(a), Math.cos(a) * 1.2, 0.1])); }
    strap(build, L, cp, co, 0.022 * k, 0.006, leatherC);
    for (const s of [-1, 1]) {
      // cheekpiece: crown to the bit (or to the noseband for a halter)
      const end = halterish ? side(s, ...HP(-0.28, -0.17)) : (s < 0 ? bit.L : bit.R);
      const st = crown(s);
      const pts: V3[] = [], outs: V3[] = [];
      for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push([st[0] + (end[0] - st[0]) * t, st[1] + (end[1] - st[1]) * t, st[2] + (end[2] - st[2]) * t - 0.03 * Math.sin(Math.PI * t) * k]); outs.push([s, 0, 0]); }
      strap(build, L, pts, outs, 0.02 * k, 0.006, leatherC);
    }
    // browband
    if (!halterish) {
      const bp: V3[] = [], bo: V3[] = [];
      for (let i = 0; i <= 8; i++) { const a = -1.15 + (i / 8) * 2.3; bp.push([Math.sin(a) * 0.08 * k, poll[1] - 0.025 * k, poll[2] - 0.03 * k - Math.cos(a) * 0.05 * k]); bo.push(norm([Math.sin(a), 0.2, -Math.cos(a)])); }
      strap(build, L, bp, bo, 0.016 * k, 0.007, kind === 'police' ? lin(0xe8e4dc) : leatherC);
    }
    // noseband and throatlatch: loops around the head
    const loop = (c: V3, axis: V3, w: number, n = 20) => {
      const ax = norm(axis); let s = norm(cross(ax, [1, 0, 0])); const u = norm(cross(ax, s));
      sheet(build, L, 1, n, (uu, v) => { const a = v * Math.PI * 2; return { o: add(c, ax, (uu - 0.5) * w), d: add(add([0, 0, 0], s, Math.cos(a)), u, Math.sin(a)) }; }, () => 0.006, () => leatherC);
      void s;
    };
    loop(H([0, -0.31, -0.2]), hAxis, 0.024 * k);
    loop(H([0, -0.08, 0.02]), norm([0, 0.35, -1]), 0.018 * k);
    // bit rings (or the halter's chin ring)
    if (!halterish) for (const s of ['L', 'R'] as const) tube(build, M, ring(bit[s], [1, 0, 0], 0.028 * k), 0.0045, steel, 6, B.head, true);
    else tube(build, M, ring(H([0, -0.36, -0.12]), [1, 0, 0], 0.025 * k), 0.005, kind === 'show' ? brass : steel, 6, B.jaw, true);
    if (kind === 'show') {
      // brass nameplate on the near (left) cheekpiece: a small curved plate, blank
      const c = add(side(-1, poll[1] - 0.15 * k, poll[2] - 0.075 * k), [-0.009, 0, 0]);
      const base = M.pos.length / 3;
      for (let i = 0; i <= 3; i++) for (let j = 0; j <= 1; j++) M.vert([c[0] - 0.002 * Math.sin((i / 3) * Math.PI), c[1] + (j - 0.5) * 0.022 * k, c[2] + (i / 3 - 0.5) * 0.065 * k], brass, [[B.head, 0, 0, 0], [1, 0, 0, 0]]);
      for (let i = 0; i < 3; i++) { const a2 = base + i * 2; M.idx.push(a2, a2 + 2, a2 + 1, a2 + 1, a2 + 2, a2 + 3); }
    }
    if (kind === 'carriage') {
      // blinkers: cupped leather squares beside the eyes
      for (const s of [-1, 1]) {
        const e = side(s, poll[1] - 0.1 * k, poll[2] - 0.11 * k);
        const c = add(e, [s * 0.045, 0.005, 0.01]);
        const g0 = M.pos.length; void g0;
        const base = L.pos.length / 3;
        for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) {
          const u = i / 4 - 0.5, v = j / 4 - 0.5;
          const p: V3 = [c[0] + s * (0.012 * (1 - 4 * u * u)), c[1] + v * 0.075 * k, c[2] + u * 0.085 * k];
          L.vert(p, leatherC, [[B.head, 0, 0, 0], [1, 0, 0, 0]]);
        }
        for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const a = base + i * 5 + j, b = a + 5; L.idx.push(a, b, a + 1, a + 1, b, b + 1); }
        tube(build, M, ring(add(c, [s * 0.016, 0, 0]), [1, 0, 0], 0.014), 0.003, brass, 5, B.head, true);
      }
      // plume on the crown
      const r = (() => { let s = seed * 77 + 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); })();
      for (let i = 0; i < 14; i++) {
        const a = r() * Math.PI * 2, tilt = 0.25 + r() * 0.35;
        const base: V3 = [0, poll[1] + 0.05 * k, poll[2] + 0.04 * k];
        const tip = add(base, norm([Math.cos(a) * tilt, 1, Math.sin(a) * tilt + 0.25]), 0.2 * k);
        tube(build, C, [base, add(base, add(tip, base, -1), 0.5), tip], 0.012 * (1 - i / 28), lin(0xa8161a), 4, B.head);
      }
    }
  }
  // ------------------------------------------------ police saddle
  const navy = lin(0x1c2538), white = lin(0xe6e2da);
  const sp2 = bd[B.spine2].pos;
  const saddleZ0 = sp2[2] - 0.2 * k, saddleZ1 = sp2[2] + 0.3 * k;
  if (kind === 'police') {
    const cY = 1.12 * k;
    // pad: navy, white piping on its edges
    sheet(build, C, 14, 18, (u, v) => ({ o: [0, cY, saddleZ0 - 0.07 * k + u * (saddleZ1 - saddleZ0 + 0.16 * k)], d: [Math.sin((v - 0.5) * 2.5), Math.cos((v - 0.5) * 2.5), 0] }), () => 0.007,
      (u, v) => (u < 0.06 || u > 0.94 || v < 0.04 || v > 0.96 ? white : navy));
    // saddle seat with pommel and cantle
    sheet(build, L, 14, 14, (u, v) => ({ o: [0, cY, saddleZ0 + u * (saddleZ1 - saddleZ0)], d: [Math.sin((v - 0.5) * 1.5), Math.cos((v - 0.5) * 1.5), 0] }),
      (u, v) => { const across = Math.abs(v - 0.5) * 2; const pommel = Math.exp(-(((u - 0.03) / 0.08) ** 2)) * 0.07 * (1 - across * 0.6); const cantle = Math.exp(-(((u - 0.95) / 0.07) ** 2)) * 0.08 * (1 - across * 0.5); return 0.025 + pommel + cantle - 0.012 * Math.sin(Math.PI * u) * (1 - across); }, () => leatherC);
    // flaps
    sheet(build, L, 8, 6, (u, v) => ({ o: [0, cY, saddleZ0 + 0.04 * k + u * 0.36 * k], d: [Math.sin(0.75 + v * 0.55) * (u < 0 ? 1 : 1), Math.cos(0.75 + v * 0.55), 0] }), () => 0.016, () => leatherC);
    sheet(build, L, 8, 6, (u, v) => ({ o: [0, cY, saddleZ0 + 0.04 * k + u * 0.36 * k], d: [-Math.sin(0.75 + v * 0.55), Math.cos(0.75 + v * 0.55), 0] }), () => 0.016, () => leatherC);
    // girth around the barrel
    const gz = saddleZ0 + 0.08 * k;
    sheet(build, L, 1, 28, (u, v) => ({ o: [0, cY, gz + (u - 0.5) * 0.06 * k], d: [Math.sin(v * Math.PI * 2), Math.cos(v * Math.PI * 2), 0] }), () => 0.02, () => leatherC);
    // breastplate: across the chest, up to the girth at each side
    sheet(build, L, 1, 22, (u, v) => { const a = -1.9 + v * 3.8; return { o: [0, 1.1 * k + (u - 0.5) * 0.035 * k, -0.4 * k], d: [Math.sin(a), 0, -Math.cos(a)] }; }, () => 0.008, () => leatherC);
    // stirrup leathers and irons
    for (const s of [-1, 1]) {
      const top = side(s, 1.32 * k, saddleZ0 + 0.2 * k);
      const x = top[0] + s * 0.03;
      const bot: V3 = [x + s * 0.02, 0.86 * k, top[2]];
      tube(build, L, [[x, top[1], top[2]], bot], 0.008, leatherC, 4, B.spine2);
      const iron: V3[] = [];
      for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI * 2; iron.push([bot[0], bot[1] - 0.065 + Math.cos(a) * 0.065 * (Math.cos(a) < 0 ? 0.6 : 1), bot[2] + Math.sin(a) * 0.06]); }
      tube(build, M, iron, 0.006, steel, 5, B.spine2, true);
    }
    // rolled raincoat strapped behind the cantle
    const rollC: V3 = [0, (surfaceHit(build, [0, 2.2, saddleZ1 + 0.04 * k], [0, -1, 0])?.[1] ?? 1.45) + 0.07, saddleZ1 + 0.05 * k];
    tube(build, C, [add(rollC, [-0.2, -0.04, 0]), add(rollC, [-0.12, 0, 0]), add(rollC, [0.12, 0, 0]), add(rollC, [0.2, -0.04, 0])], 0.045, lin(0x23283a), 10, B.spine1);
  }
  // ------------------------------------------------ carriage harness
  const hameTug: Record<'L' | 'R', V3> = { L: [0, 0, 0], R: [0, 0, 0] };
  const terret: Record<'L' | 'R', V3> = { L: [0, 0, 0], R: [0, 0, 0] };
  const shaftTug: Record<'L' | 'R', V3> = { L: [0, 0, 0], R: [0, 0, 0] };
  if (kind === 'carriage') {
    // collar: a padded ring around the base of the neck, leaning back over the shoulders
    const n1 = bd[B.neck1].pos;
    const cc: V3 = [0, n1[1] + 0.1 * k, n1[2] - 0.02 * k];
    const ax = norm([0, 0.55, -0.85]);
    let s = norm(cross(ax, [1, 0, 0])); const u = norm(cross(ax, s));
    const loopPts: V3[] = [];
    for (let i = 0; i <= 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      const d = add(add([0, 0, 0], s, Math.cos(a)), u, Math.sin(a));
      const h = surfaceExit(build, cc, norm(d), 0.8) ?? add(cc, d, 0.2);
      loopPts.push(add(h, d, 0.045));
    }
    tube(build, L, loopPts, 0.05 * k, leatherC, 10, undefined, true);
    // hames along the front of the collar (brass), with knobs at the top and the trace tugs
    const hamePts = (sg: number) => loopPts.filter((_, i) => { const a = (i / 28) * Math.PI * 2; const d = add(add([0, 0, 0], s, Math.cos(a)), u, Math.sin(a)); return d[0] * sg > 0.25; }).map((p) => add(p, norm([p[0], 0.1, -0.6]), 0.035));
    for (const [sg, key] of [[-1, 'L'], [1, 'R']] as const) {
      const hp = hamePts(sg).sort((a, b) => b[1] - a[1]);
      if (hp.length > 2) {
        tube(build, M, hp, 0.011, brass, 6);
        tube(build, M, [hp[0], add(hp[0], [0, 0.06, 0.01])], 0.012, brass, 6);
        tube(build, M, ring(add(hp[0], [0, 0.075, 0.01]), [1, 0, 0], 0.012, 8), 0.008, brass, 5, undefined, true);
        const mid = hp[Math.floor(hp.length * 0.6)];
        hameTug[key] = mid;
      }
    }
    void s; s = [0, 0, 0];
    const pz0 = bd[B.pelvis].pos[2];
    // harness saddle with terrets on top and shaft tugs at the sides
    const hz = bd[B.spine2].pos[2] - 0.08 * k;
    sheet(build, L, 3, 14, (uu, v) => ({ o: [0, 1.15 * k, hz + (uu - 0.5) * 0.18 * k], d: [Math.sin((v - 0.5) * 2.6), Math.cos((v - 0.5) * 2.6), 0] }), (uu, v) => 0.012 + 0.035 * Math.sin(Math.PI * uu) * (1 - Math.abs(v - 0.5) * 1.6), () => leatherC);
    const topY = (surfaceHit(build, [0, 2.2, hz], [0, -1, 0])?.[1] ?? 1.45);
    for (const [sg, key] of [[-1, 'L'], [1, 'R']] as const) {
      const t: V3 = [sg * 0.065, topY + 0.07, hz];
      tube(build, M, ring(t, [0, 0, 1], 0.03, 10), 0.006, brass, 5, B.spine2, true);
      terret[key] = t;
      const st = side(sg, 1.18 * k, hz);
      const tug = add(st, [sg * 0.06, 0, 0]);
      tube(build, L, ring(tug, [0, 0, 1], 0.045, 10), 0.012, leatherC, 5, B.spine2, true);
      shaftTug[key] = tug;
    }
    // buckles (brass, a frame and a tongue) where the straps join: bellyband to the tugs, breeching to the hip
    // straps, the crupper's back strap, the trace tugs at the hames. Each sits proud of the leather, along it.
    const buckle = (c: V3, n: V3, t: V3, wdt = 0.03, len = 0.04, bone?: number) => {
      n = norm(n); t = norm(add(t, n, -(t[0] * n[0] + t[1] * n[1] + t[2] * n[2]))); const b = cross(n, t);
      const o = add(c, n, 0.026), P = (a: number, bb: number): V3 => add(add(o, t, a * len / 2), b, bb * wdt / 2);
      tube(build, M, [P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), P(-1, -1)], 0.0035, brass, 4, bone, true);
      tube(build, M, [P(0, -1), P(0, 1)], 0.003, brass, 4, bone);
      tube(build, M, [P(0, 0), P(0.85, 0)], 0.0025, brass, 4, bone);
    };
    for (const sg of [-1, 1]) {
      const bb = side(sg, 0.98 * k, hz); buckle(bb, [sg, 0, 0], [0, 1, 0], 0.028, 0.036, B.spine2);
      const br = side(sg, 1.06 * k, pz0); buckle(br, [sg, 0, 0.3], [0, 0, 1], 0.026, 0.034, B.pelvis);
      const hs = side(sg, 1.12 * k, pz0); buckle(hs, [sg, 0.5, 0], [0, 1, 0], 0.022, 0.03, B.pelvis);
      const ht = hameTug[sg < 0 ? 'L' : 'R']; if (ht[2] !== 0) buckle(add(ht, [sg * 0.01, -0.06, 0.04]), [sg, 0, -0.3], [0, -0.3, 1], 0.03, 0.04);
    }
    { const cz = hz + 0.3 * k, top = surfaceHit(build, [0, 2.2, cz], [0, -1, 0]); if (top) buckle(top, [0, 1, 0], [0, 0, 1], 0.022, 0.03, B.spine2); }
    // bellyband
    sheet(build, L, 1, 28, (uu, v) => ({ o: [0, 1.12 * k, hz + (uu - 0.5) * 0.07 * k], d: [Math.sin(v * Math.PI * 2), Math.cos(v * Math.PI * 2), 0] }), () => 0.018, () => leatherC);
    // breeching round the quarters, hip straps over the croup, crupper to the dock
    const pz = bd[B.pelvis].pos[2];
    sheet(build, L, 1, 24, (uu, v) => { const a = -1.75 + v * 3.5; return { o: [0, 1.06 * k + (uu - 0.5) * 0.06 * k, pz], d: [Math.sin(a), 0, Math.cos(a)] }; }, () => 0.01, () => leatherC);
    sheet(build, L, 1, 16, (uu, v) => ({ o: [0, 1.15 * k, pz + 0.02 * k + (uu - 0.5) * 0.04 * k], d: [Math.sin((v - 0.5) * 2.7), Math.cos((v - 0.5) * 2.7), 0] }), () => 0.009, () => leatherC);
    sheet(build, L, 18, 1, (uu, v) => ({ o: [(v - 0.5) * 0.03, 1.2 * k, hz + 0.06 * k + uu * (bd[B.tail1].pos[2] - hz - 0.06 * k)], d: [0, 1, 0] }), () => 0.009, () => leatherC);
  }
  const geos: [THREE.BufferGeometry, THREE.Material][] = [];
  if (!L.empty) geos.push([L.build(), leather]);
  if (!M.empty) geos.push([M.build(), metal]);
  if (!C.empty) geos.push([C.build(), cloth]);
  // ------------------------------------------------ live straps
  const reins: LiveStrap[] = kind === 'police' || kind === 'carriage' ? [new LiveStrap(liveMat), new LiveStrap(liveMat)] : [];
  const traces: LiveStrap[] = kind === 'carriage' ? [new LiveStrap(liveMat, 24, 0.035), new LiveStrap(liveMat, 24, 0.035)] : [];
  const traceWay = traceWaypoints(build);
  const lead = new LiveStrap(ropeMat, 14, 0.014);
  lead.mesh.visible = false;
  lead.fray = kind === 'show';
  let attached: THREE.Object3D | null = null;
  let swing = 0;
  const bp = (b: number) => bd[b].pos;
  const local = (h: Horse, b: number, p: V3) => new THREE.Vector3(p[0] - bp(b)[0], p[1] - bp(b)[1], p[2] - bp(b)[2]).applyMatrix4(h.bones[b].matrixWorld).applyMatrix4(h.object.matrixWorld.clone().invert());
  const toLocal = (h: Horse, w: THREE.Vector3) => h.object.worldToLocal(w.clone());
  void q;
  return {
    meshes(l) { void l; return geos; },
    update(h, dt) {
      if (attached !== h.object) { for (const s of [...reins, ...traces, lead]) h.object.add(s.mesh); attached = h.object; }
      if (reins.length) {
        for (const [i, s] of (['L', 'R'] as const).entries()) {
          const b = local(h, B.head, bit[s]);
          if (kind === 'police') {
            if (h.reinsTo) reins[i].set([b, toLocal(h, h.reinsTo)], 0.04);
            else {
              // draped over the neck to the pommel
              const crest = local(h, B.neck2, [0, bp(B.neck2)[1] + 0.2 * k, bp(B.neck2)[2] - 0.02]);
              const pommel = local(h, B.spine2, [0, 1.55 * k, saddleZ0 + 0.02]);
              reins[i].set([b, crest, pommel], 0.03);
            }
          } else {
            const t = local(h, B.spine2, terret[s]);
            const end = h.reinsTo ? toLocal(h, h.reinsTo) : t.clone().add(new THREE.Vector3(0, -0.1, 1.6));
            reins[i].set([b, t, end], 0.05);
          }
        }
        for (const [i, s] of (['L', 'R'] as const).entries()) if (traces.length) {
          const a = local(h, B.neck1, hameTug[s]);
          const end = h.traceTo ? toLocal(h, h.traceTo[i]) : new THREE.Vector3(hameTug[s][0] * 1.1, 0.98 * k, bp(B.pelvis)[2] + 0.95 * k);
          // along the side: through the carrier behind the tug and outside the quarters, then back to the singletree
          const wp = traceWay[s].map((q) => local(h, q.bone, q.p));
          traces[i].set([a, ...wp, end], 0.004);
        }
      }
      if (h.leadTo) {
        lead.mesh.visible = true;
        const chin = halterish ? local(h, B.jaw, [0, ...HP(-0.38, -0.12)]) : local(h, B.head, bit.L);
        lead.set([chin, toLocal(h, h.leadTo)], 0.12);
      } else if (kind === 'show') {
        // the snapped lead rope (about 1 m, frayed end) hangs from the chin ring and swings with the gait
        lead.mesh.visible = true;
        const chin = local(h, B.jaw, [0, ...HP(-0.38, -0.12)]);
        swing += (h.gait.v * 0.08 + Math.sin(h.gait.t * 1.3) * 0.02 - swing) * Math.min(1, dt * 3);
        const mid = chin.clone().add(new THREE.Vector3(0, -0.45, swing * 0.5 + 0.03));
        const end = chin.clone().add(new THREE.Vector3(Math.sin(h.gait.t * 0.9) * 0.03, -Math.max(0.2, Math.min(0.92, chin.y - 0.04)), swing + 0.05));
        lead.set([chin, mid, end], 0.0);
      } else lead.mesh.visible = false;
    },
    anchors(h, w) {
      const seat = new THREE.Matrix4().makeTranslation(0, (surfaceHit(build, [0, 2.2, (saddleZ0 + saddleZ1) / 2], [0, -1, 0])?.[1] ?? 1.5) + 0.05 - bp(B.spine2)[1], (saddleZ0 + saddleZ1) / 2 - bp(B.spine2)[2]).premultiply(h.bones[B.spine2].matrixWorld);
      const st = (s: number) => w(B.spine2, [s * 0.3 * k, 0.8 * k, saddleZ0 + 0.2 * k]);
      return {
        bitL: kind !== 'none' && !halterish ? w(B.head, bit.L) : null, bitR: kind !== 'none' && !halterish ? w(B.head, bit.R) : null,
        chin: kind !== 'none' ? w(B.jaw, [0, ...HP(-0.38, -0.12)]) : null,
        saddle: kind === 'police' ? seat : null, stirrupL: kind === 'police' ? st(-1) : null, stirrupR: kind === 'police' ? st(1) : null,
        tugL: kind === 'carriage' ? w(B.spine2, shaftTug.L) : null, tugR: kind === 'carriage' ? w(B.spine2, shaftTug.R) : null,
        traceL: kind === 'carriage' ? h.object.localToWorld(new THREE.Vector3(hameTug.L[0] * 1.1, 0.98 * k, bp(B.pelvis)[2] + 0.95 * k)) : null,
        traceR: kind === 'carriage' ? h.object.localToWorld(new THREE.Vector3(hameTug.R[0] * 1.1, 0.98 * k, bp(B.pelvis)[2] + 0.95 * k)) : null,
        terretL: kind === 'carriage' ? w(B.spine2, terret.L) : null, terretR: kind === 'carriage' ? w(B.spine2, terret.R) : null,
      };
    },
    dispose() {
      for (const [g] of geos) g.dispose();
      for (const s of [...reins, ...traces, lead]) { s.mesh.removeFromParent(); s.mesh.geometry.dispose(); }
      for (const m of [leather, metal, cloth, liveMat, ropeMat]) m.dispose();
    },
  };
}
