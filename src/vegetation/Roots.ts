/**
 * Surface roots (vegetation stream, eye-level pass): the exposed buttress roots of mature park planes, as geometry so
 * they catch light and shadow at eye level (the decal ridges in Ground.ts stay as the far / Low-tier read).
 *   shape    per template 5-6 tapered half-tubes leaving the trunk flare at random angles, arching slightly and sinking
 *            into the soil over 0.9-1.9 m; 2 templates, per-tree random yaw and a scale from the tree's height
 *   material London plane bark (the trunk's own albedo), darkened and soiled toward the buried tips
 *   draws    2 InstancedMeshes, refilled within the tier's radius on a 0.5 s tick. ?novegroots turns them off.
 */
import * as THREE from 'three/webgpu';
import { soak } from './wet';
import { perPass, setCounts, type ViewSet } from './view';
import { texture, uv, vec3, dot, mix, smoothstep, attribute, positionWorld, mx_noise_float } from 'three/tsl';
import { heightAt, CURB_HEIGHT } from '../shared/terrain';
import { applyLampLight } from '../render/lampLight';
import type { QualityName } from '../render/textureTiers';

const RADIUS: Record<QualityName, number> = { ultra: 90, high: 60, medium: 40, low: 22 };
const SEG: Record<QualityName, [number, number]> = { ultra: [7, 8], high: [6, 7], medium: [5, 6], low: [4, 4] }; // [around, along]
const mul = (a: number) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

interface Placed { x: number; y: number; z: number; yaw: number; s: number; v: number }

export class SurfaceRoots {
  readonly root = new THREE.Group();
  private items: Placed[] = [];
  private meshes: THREE.InstancedMesh[] = [];
  private t = 0;
  tris = 0;
  skipped = 0;
  private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private p = new THREE.Vector3(); private sc = new THREE.Vector3();
  constructor(private quality: QualityName) { this.root.name = 'vegetation:roots'; }

  /** trees: [x, z, h, crownR, kind]; park trees only (h >= 13) */
  /** trees: [x, z, h, crownR, kind]; park trees only (h >= 13). onSoil: lawn/bed test, so roots never cross a rail,
   *  walk or curb (edge trees try 16 yaws per template and go without roots when none keeps every root on soil) */
  build(trees: number[][], bark: THREE.Texture, onSoil: (x: number, z: number) => boolean = () => true) {
    const tpl = [0, 1].map((v) => SurfaceRoots.template(v, SEG[this.quality]));
    const up = new THREE.Vector3(0, 1, 0), w = new THREE.Vector3();
    const fits = (x: number, z: number, v: number, yaw: number, s: number) => tpl[v].pts.every((pt) => { w.copy(pt).multiplyScalar(s).applyAxisAngle(up, yaw); return onSoil(x + w.x, z + w.z); });
    for (const [x, z, h] of trees) {
      if (h < 13) continue;
      const hs = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1;
      // trunk base radius ~0.18-0.42 m from height; the template is built for a 0.3 m trunk
      const rt = Math.min(0.42, Math.max(0.18, 0.012 * h + 0.06)), s = rt / 0.3;
      let pick: [number, number] | null = null;
      for (let k = 0; k < 16 && !pick; k++) {
        const yaw = (hs + k / 16) * Math.PI * 2, v = (k + (hs < 0.5 ? 0 : 1)) % 2;
        if (fits(x, z, v, yaw, s)) pick = [yaw, v];
      }
      if (!pick) { this.skipped++; continue; }
      this.items.push({ x, y: heightAt(x, z) + CURB_HEIGHT, z, yaw: pick[0], s, v: pick[1] });
    }
    if (!this.items.length) return;
    bark.wrapS = bark.wrapT = THREE.RepeatWrapping;
    const mat = new THREE.MeshLambertNodeMaterial();
    const tip = attribute('tip', 'float'); // 0 at the trunk .. 1 at the buried end
    // the bark's pattern, not its hue: soiled grey-brown that sits with any species' trunk base
    const b = vec3(0.42, 0.35, 0.28).mul(dot(texture(bark, uv()).rgb, vec3(0.2126, 0.7152, 0.0722)).mul(1.1));
    const soil = vec3(0.075, 0.06, 0.045);
    const grime = smoothstep(0.35, 1.0, tip.add(mx_noise_float(vec3(positionWorld.x.mul(3), 1.7, positionWorld.z.mul(3))).mul(0.25)));
    // underside and lower flanks pick up soil too (the root sits in the dirt)
    const low = smoothstep(0.06, 0.0, attribute('position', 'vec3').y.sub(attribute('gy', 'float')));
    mat.colorNode = mix(b, soil, grime.max(low.mul(0.7)).mul(0.85)).mul(soak(0.55));
    applyLampLight(mat as never);
    for (let v = 0; v < 2; v++) {
      const g = tpl[v].g;
      const im = new THREE.InstancedMesh(g, mat, this.items.length);
      im.count = 0; im.frustumCulled = false; im.receiveShadow = true; im.castShadow = this.quality === 'ultra' || this.quality === 'high';
      im.name = `vegetation:roots:${v}`; this.root.add(im); this.meshes.push(im);
      this.tris += this.items.filter((it) => it.v === v).length * (g.index!.count / 3);
    }
  }

  /** unit template for a 0.3 m trunk: half-tubes from the flare outwards, sinking below y=0 */
  private static template(seed: number, [na, nl]: [number, number]) {
    const rnd = mul(seed * 31 + 11);
    const pos: number[] = [], nrm: number[] = [], uvs: number[] = [], tip: number[] = [], gy: number[] = [], idx: number[] = [];
    const pts: THREE.Vector3[] = []; // root centre-line samples (plus a width margin), for the soil test
    const nRoots = 4 + (seed % 2);
    let a0 = rnd() * 6.28;
    for (let r = 0; r < nRoots; r++) {
      a0 += (6.28 / nRoots) * (0.45 + rnd() * 1.1); // uneven spacing: no star
      const len = 0.8 + rnd() * 1.1, w0 = 0.12 + rnd() * 0.1, h0 = 0.16 + rnd() * 0.12, bend = (rnd() - 0.5) * 0.7, ph = rnd() * 6.28;
      const base = pos.length / 3;
      for (let j = 0; j <= nl; j++) {
        const t = j / nl, d = 0.12 + t * len, a = a0 + bend * t + 0.07 * Math.sin(t * 6 + ph);
        const cx = Math.cos(a) * d, cz = Math.sin(a) * d, dirx = -Math.sin(a), dirz = Math.cos(a); // across = tangent
        if (j % 2 === 0 || j === nl) pts.push(new THREE.Vector3(Math.cos(a) * (d + 0.1), 0, Math.sin(a) * (d + 0.1)));
        // buttress at the trunk, flattening and diving under the soil (the tip ends buried, never a point)
        const w = w0 * (1 - 0.5 * t) * (1 + 0.6 * Math.exp(-t * 6)), hh = h0 * Math.pow(1 - t, 1.5) + 0.03;
        const cy = -Math.pow(t, 1.6) * 0.1 + 0.01;
        for (let k = 0; k <= na; k++) {
          const th = (k / na) * Math.PI, ca = Math.cos(th), sa = Math.sin(th);
          const x = cx + dirx * ca * w, z = cz + dirz * ca * w, y = cy + sa * Math.max(0.01, hh);
          pos.push(x, y, z);
          const n = new THREE.Vector3(dirx * ca / w, sa / Math.max(0.02, hh), dirz * ca / w).normalize();
          nrm.push(n.x, n.y, n.z); uvs.push(k / na * 0.5 + r * 0.17, t * len * 0.8); tip.push(t); gy.push(cy);
        }
      }
      for (let j = 0; j < nl; j++) for (let k = 0; k < na; k++) {
        const i0 = base + j * (na + 1) + k, i1 = i0 + na + 1;
        idx.push(i0, i1, i0 + 1, i0 + 1, i1, i1 + 1); // outward-facing (e1 x e2 points up at the crest)
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setAttribute('tip', new THREE.Float32BufferAttribute(tip, 1));
    g.setAttribute('gy', new THREE.Float32BufferAttribute(gy, 1));
    g.setIndex(idx); g.computeBoundingSphere();
    return { g, pts };
  }

  update(dt: number, cam: THREE.Vector3, view: ViewSet, turned = false) {
    if (((this.t -= dt) > 0 && !turned) || !this.meshes.length) return;
    this.t = 0.5;
    const R = RADIUS[this.quality], up = new THREE.Vector3(0, 1, 0), n = [0, 0], seen = [0, 0];
    if (!this.hooked) { this.hooked = true; for (const im of this.meshes) perPass(im, view); }
    // seen first, the rest after (view.ts)
    for (const pass of [true, false]) for (const it of this.items) {
      if (Math.hypot(it.x - cam.x, it.z - cam.z) > R || view.sees(it.x, it.y, it.z, 2.2 * it.s) !== pass) continue;
      if (pass) seen[it.v]++;
      this.m.compose(this.p.set(it.x, it.y, it.z), this.q.setFromAxisAngle(up, it.yaw), this.sc.set(it.s, it.s, it.s));
      this.meshes[it.v].setMatrixAt(n[it.v]++, this.m);
    }
    this.meshes.forEach((im, v) => { setCounts(im, seen[v], n[v], 0); /* 0.2 m high: nothing a far cascade could show */ im.instanceMatrix.needsUpdate = true; });
  }
  private hooked = false;
  get draws() { return this.meshes.reduce((a, im) => a + (im.count ? 1 : 0), 0); }
  get count() { return this.items.length; }
}
