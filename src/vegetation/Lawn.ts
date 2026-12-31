/**
 * Park lawns (vegetation stream): a worn, mottled 1974 lawn over the engine's flat park green, and grass tufts
 * near the camera on High and Ultra.
 *
 *  overlay  every lawn area from public/vegetation/lawns.bin (park ground minus the walks, baked by
 *           tools/vegetation/lawns.ts) as a terrain-following grid; the 1 m masks are packed into one R8 texture,
 *           sampled bilinear so the lawn edge is soft-cut at the walks. Colour: CC0 lawn scan (ambientCG Grass006)
 *           mottled with worn turf over dirt (Ground003) by two octaves of noise. One draw, every tier.
 *  grass    (High 9 m, Ultra 12 m) short blades and clover in 0.25 m patches, one draw; color, sun and wear are the ground's
 *           own under each blade, sinking into it at the edge of the radius (no pop), tips sway in the wind.
 */
import * as THREE from 'three/webgpu';
import {
  texture, positionWorld, vec2, vec3, float, mx_noise_float, smoothstep, mix, attribute, atan, cameraPosition, Fn, abs, cos, step, varyingProperty,
  length, sin, cameraViewMatrix, vec4, normalize, normalMap, mx_cell_noise_float, floor, fract, dot, clamp, max,
} from 'three/tsl';
import { whereBaked } from './gi';
import { pools, soak, wetGround } from './wet';
import { natural, relLum, LEAF_OLD } from './foliage';
import { heightAt, CURB_HEIGHT } from '../shared/terrain';
import { VEG_NEW, type ViewSet } from './view';
import type { QualityName } from '../render/textureTiers';
import { applyLampLight } from '../render/lampLight';
import { vegUniforms } from './TreeKit';
import type { Node as TslNode } from 'three/webgpu';

/* eslint-disable @typescript-eslint/no-explicit-any */
interface Area { minX: number; minZ: number; w: number; h: number; mask: Uint8Array; ax: number; ay: number }
const hash1 = (a: number, b: number) => { let h = Math.imul(Math.round(a * 10) ^ Math.imul(Math.round(b * 10), 0x27d4eb2d), 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
/**
 * Sky fill under the canopy: the engine's ambient leaves crown-shadowed turf near black, and dappled shade should
 * still carry the sky (oversight 2026-12-17). A cool fill proportional to albedo and daylight, until Baked GI v1.
 */
const BREAKUP = typeof location !== 'undefined' && new URLSearchParams(location.search).has('noveglawnbreak') ? 0 : 1;
const EDGES = typeof location !== 'undefined' && location.search.includes('novegedges') ? 0 : 1; // ?novegedges: no trampled/bare path edges
const PATCHY = typeof location !== 'undefined' && location.search.includes('novegpatch') ? 0 : 1; // ?novegpatch: no 5-15 m patchiness
/** ?veglawnold: the lawn before the worn-turf pass (2026-12-23), for A/B */
const WORN_OLD = typeof location !== 'undefined' && location.search.includes('veglawnold');
const GRADE = [0.66, 0.64, 0.46] as const;
const TURF = typeof location !== 'undefined' ? Number(new URLSearchParams(location.search).get('vegturf') ?? 0.82) : 0.82; // shaded, trodden city turf: below the lit foliage patch
const FILL = typeof location !== 'undefined' && new URLSearchParams(location.search).has('vegfill') ? Number(new URLSearchParams(location.search).get('vegfill')) : 0.6;
const skyFill = (albedo: TslNode) => {
  // driven by the engine's sky (hemisphere) level, not the sun: overcast and dusk keep their fill (eye-level pass 2026-12-17)
  const sky = vegUniforms.skyColor as unknown as ReturnType<typeof vec3>;
  return (albedo as never as ReturnType<typeof vec3>).mul(WORN_OLD ? sky : mix(vec3(dot(sky, vec3(0.2126, 0.7152, 0.0722))), sky, 0.3)).mul(whereBaked(FILL, 0)); // mostly grey: ground under trees sees leaves and walls more than sky (pavers read blue). The bake brings the real thing
};
export const TUFT_RADIUS: Record<QualityName, number> = { ultra: 12, high: 9, medium: 0, low: 0 };
// weeds in the paver joints get form (tiny tufts) within this radius on High/Ultra; JS = their scatter grid
const JR = 8, JS = 0.3;
/** a patch of grass (m) and the blades in it */
const PATCH = 0.25, BLADES = 48;

/** smooth value noise 0..1 (CPU side) */
const vnoise = (x: number, z: number) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), h = (a: number, b: number) => hash1(a * 3 + 11, b * 7 + 5); return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v; };

const smooth01 = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };

/** where people cut across: [x, z, x, z, ...] walk to walk, trodden to bare soil. Written into the edge mask, so the ground, the
 *  thatch beside it and the tufts all follow, at no cost per pixel */
const TRACKS: number[][] = [
  [34, -160, 52, -150, 70, -136, 85, -128], [6, -140, 17, -148, 28, -158], [55, -84, 66, -89, 76, -92.5], [44, -112, 40, -106, 31, -98], [92, -118, 98, -96, 90, -80], // Madison Square
  [-197, -1466, -222, -1462, -246, -1456, -266, -1455], [-235, -1489, -233, -1466, -236, -1443], [-199, -1486, -212, -1474, -235, -1464], // Bryant Park
];
const trackWear = (x: number, z: number) => {
  let w = 0;
  for (const t of TRACKS) for (let i = 0; i + 3 < t.length; i += 2) {
    const [ax, az, bx, bz] = [t[i], t[i + 1], t[i + 2], t[i + 3]], dx = bx - ax, dz = bz - az;
    if (x < Math.min(ax, bx) - 3 || x > Math.max(ax, bx) + 3 || z < Math.min(az, bz) - 3 || z > Math.max(az, bz) + 3) continue;
    const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    const d = Math.hypot(ax + dx * u - x, az + dz * u - z) + (vnoise(x * 0.4, z * 0.4) - 0.5) * 1.1;
    w = Math.max(w, 1 - smooth01((d - 0.3) / 1.2));
  }
  return w;
};

export class Lawns {
  readonly root = new THREE.Group();
  private areas: Area[] = [];
  private grid = new Map<string, Area[]>();
  private tufts: THREE.Mesh | null = null; private blades: THREE.InstancedInterleavedBuffer | null = null;
  private last = new THREE.Vector3(1e9, 0, 1e9);
  constructor(private quality: QualityName) { this.root.name = 'vegetation:lawns'; }

  private walks: Area[] = [];
  /** weed points along the park rails (x, z, scale, rot), grid-bucketed by 20 m: unmown grass and weeds at the fence feet */
  private railWeeds = new Map<string, number[]>();
  /** park trunks: tufts stay off the bare dirt ring (~0.9 m) and thin out to ~1.4 m */
  private trunks = new Map<string, number[]>(); private girth = new Map<string, number>();
  /** meters from the bark of the nearest trunk */
  private barkDist(x: number, z: number) { let b = 99; const gx = Math.floor(x / 10), gz = Math.floor(z / 10); for (let i = gx - 1; i <= gx + 1; i++) for (let j = gz - 1; j <= gz + 1; j++) { const t = this.trunks.get(`${i},${j}`); if (t) for (let k = 0; k < t.length; k += 2) b = Math.min(b, Math.hypot(t[k] - x, t[k + 1] - z) - (this.girth.get(`${t[k]},${t[k + 1]}`) ?? 0.4)); } return b; }
  setTrees(pts: number[][]) {
    this.patches.clear();
    for (const [x, z, g] of pts) { this.girth.set(`${x},${z}`, g ?? 0.4); const k = `${Math.floor(x / 10)},${Math.floor(z / 10)}`; (this.trunks.get(k) ?? this.trunks.set(k, []).get(k)!).push(x, z); }
  }
  /** weeds in the sidewalk tree pits: most in the empty ones */
  setPits(pits: { x: number; z: number; state: string }[]) {
    for (const { x, z, state } of pits) {
      const n = state === 'empty' ? 14 : state === 'dead' ? 7 : 3, key = `${Math.floor(x / 20)},${Math.floor(z / 20)}`;
      for (let i = 0; i < n; i++) {
        const h = hash1(x + i * 3.1, z - i * 1.7), g = hash1(z + i * 2.3, x + i); if (h < 0.3) continue;
        // along the stone edge, where feet and dogs miss
        const e = 0.3 + 0.18 * hash1(i, x), a = (g - 0.5) * 0.9, q = Math.floor(h * 97) % 4, px = q < 2 ? a : q === 2 ? e : -e, pz = q < 2 ? (q ? e : -e) : a;
        (this.railWeeds.get(key) ?? this.railWeeds.set(key, []).get(key)!).push(x + px, z + pz, 0.4 + h * 0.5, h * 40);
      }
    }
  }
  /** park benches [x, z, yaw]: feet and mowers leave a fringe of grass round their legs */
  private benches = new Map<string, number[]>();
  setBenches(list: number[][]) {
    this.patches.clear();
    for (const [x, z, yaw] of list) for (const s of [-0.85, 0, 0.85]) {
      const lx = x + Math.cos(yaw) * s, lz = z - Math.sin(yaw) * s, k = `${Math.floor(lx / 10)},${Math.floor(lz / 10)}`;
      (this.benches.get(k) ?? this.benches.set(k, []).get(k)!).push(lx, lz);
    }
  }
  private benchNear(x: number, z: number, d: number) {
    const gx = Math.floor(x / 10), gz = Math.floor(z / 10);
    for (let i = gx - 1; i <= gx + 1; i++) for (let j = gz - 1; j <= gz + 1; j++) { const t = this.benches.get(`${i},${j}`); if (t) for (let k = 0; k < t.length; k += 2) if (Math.hypot(t[k] - x, t[k + 1] - z) < d) return true; }
    return false;
  }
  /** the mask's G channel at a point (1 = 3 m or more from the lawn's edge), for the tufts' share of the wear */
  private press: { d: Uint8Array; AW: number } | null = null;
  private edgeAt(x: number, z: number): number {
    for (const a of this.grid.get(`${Math.floor(x / 50)},${Math.floor(z / 50)}`) ?? []) {
      const i = Math.floor(x - a.minX), j = Math.floor(z - a.minZ);
      if (this.press && i >= 0 && j >= 0 && i < a.w && j < a.h) return this.press.d[((a.ay + j) * this.press.AW + a.ax + i) * 2 + 1] / 255;
    }
    return 1;
  }
  trunkDist(x: number, z: number) {
    let best = 99; const gx = Math.floor(x / 10), gz = Math.floor(z / 10);
    for (let i = gx - 1; i <= gx + 1; i++) for (let j = gz - 1; j <= gz + 1; j++) { const t = this.trunks.get(`${i},${j}`); if (t) for (let k = 0; k < t.length; k += 2) best = Math.min(best, Math.hypot(t[k] - x, t[k + 1] - z)); }
    return best;
  }
  setRails(rails: number[][]) {
    if (typeof location !== 'undefined' && location.search.includes('novegrailweeds')) return;
    rails.forEach(([ax, az, bx, bz], k) => {
      const L = Math.hypot(bx - ax, bz - az); if (L < 0.5) return;
      const dx = (bx - ax) / L, dz = (bz - az) / L, nx = -dz, nz = dx;
      for (let s = 0.1, i = 0; s < L; s += 0.16, i++) {
        const h = hash1(k * 7 + i, i * 3 + k);
        // patchy: runs of weeds and bare stretches (1.5 m noise from the hash of the run position)
        const patch = hash1(Math.floor((s + k * 13) / 1.5), k * 5);
        if (h > (patch > 0.3 ? 0.9 : 0.3)) continue;
        const off = (hash1(i, k * 11) - 0.45) * 0.3; // straddles the fence line (grass grows through the hoops)
        const x = ax + dx * s + nx * off, z = az + dz * s + nz * off;
        const key = `${Math.floor(x / 20)},${Math.floor(z / 20)}`;
        (this.railWeeds.get(key) ?? this.railWeeds.set(key, []).get(key)!).push(x, z, 0.55 + h * 0.5, h * 40);
      }
    });
  }
  /** lawn cells (1 m) that touch a park walk inside a box: [x, z, toward-the-walk x, z], for the litter along the edges */
  /** middles of the square meters of grass in a box */
  turf(x0: number, x1: number, z0: number, z1: number): number[][] { const o: number[][] = []; for (let x = x0 + 0.5; x < x1; x++) for (let z = z0 + 0.5; z < z1; z++) if (this.lawnAt(x, z)) o.push([x, z]); return o; }
  walkEdges(x0: number, x1: number, z0: number, z1: number): number[][] {
    const out: number[][] = [];
    for (let x = x0 + 0.5; x < x1; x++) for (let z = z0 + 0.5; z < z1; z++) {
      if (!this.lawnAt(x, z)) continue;
      const nx = +this.walkAt(x + 1, z) - +this.walkAt(x - 1, z), nz = +this.walkAt(x, z + 1) - +this.walkAt(x, z - 1);
      if (nx || nz) { const l = Math.hypot(nx, nz); out.push([x, z, nx / l, nz / l]); }
    }
    return out;
  }
  private wgrid = new Map<string, Area[]>();
  walkAt(x: number, z: number): boolean {
    for (const a of this.wgrid.get(`${Math.floor(x / 50)},${Math.floor(z / 50)}`) ?? []) {
      const i = Math.floor(x - a.minX), j = Math.floor(z - a.minZ);
      if (i >= 0 && j >= 0 && i < a.w && j < a.h && a.mask[j * a.w + i] > 127) return true;
    }
    return false;
  }
  private static parse(b: ArrayBuffer | null): Area[] {
    if (!b) return [];
    const out: Area[] = [], dv = new DataView(b); const n = dv.getUint32(0, true); let o = 4;
    for (let k = 0; k < n; k++) {
      const minX = dv.getFloat32(o, true), minZ = dv.getFloat32(o + 4, true), w = dv.getUint16(o + 8, true), h = dv.getUint16(o + 10, true); o += 12;
      out.push({ minX, minZ, w, h, mask: new Uint8Array(b, o, w * h), ax: 0, ay: 0 }); o += w * h;
    }
    return out;
  }

  async load(base: string) {
    const get = (f: string) => fetch(`${base}vegetation/${f}`).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null);
    const [lb, wb] = await Promise.all([get('lawns.bin'), get('walks.bin')]);
    this.areas = Lawns.parse(lb); this.walks = Lawns.parse(wb).filter((a) => a.mask.some((v) => v > 0));
    for (const [list, grid] of [[this.areas, this.grid], [this.walks, this.wgrid]] as const) for (const a of list) for (let gx = Math.floor(a.minX / 50); gx <= Math.floor((a.minX + a.w) / 50); gx++) for (let gz = Math.floor(a.minZ / 50); gz <= Math.floor((a.minZ + a.h) / 50); gz++) {
      const key = `${gx},${gz}`; (grid.get(key) ?? grid.set(key, []).get(key)!).push(a);
    }
  }

  lawnAt(x: number, z: number): boolean {
    for (const a of this.grid.get(`${Math.floor(x / 50)},${Math.floor(z / 50)}`) ?? []) {
      const i = Math.floor(x - a.minX), j = Math.floor(z - a.minZ);
      if (i >= 0 && j >= 0 && i < a.w && j < a.h && a.mask[j * a.w + i] > 127) return true;
    }
    return false;
  }

  /**
   * Every area's coverage inside one area's box grown by `pad` cells. Area boxes overlap and neighbours continue each
   * other, so a mask blurred on its own saw an edge at every box side: straight tone steps across the paving (2026-12-23).
   */
  static union(areas: Area[], a: Area, pad: number): Uint8Array {
    const W = a.w + pad * 2, H = a.h + pad * 2, X = a.minX - pad, Z = a.minZ - pad, out = new Uint8Array(W * H);
    for (const b of areas) {
      const x0 = Math.max(X, b.minX), x1 = Math.min(X + W, b.minX + b.w), z0 = Math.max(Z, b.minZ), z1 = Math.min(Z + H, b.minZ + b.h);
      for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) {
        const v = b.mask[(z - b.minZ) * b.w + (x - b.minX)], o = (z - Z) * W + (x - X); if (v > out[o]) out[o] = v;
      }
    }
    return out;
  }
  /**
   * Pack area masks into one RG8 texture (shelf packing, a 1 px border of real neighbouring cells). R = the mask,
   * G = the mask box-blurred over ~3 m: G < 1 near an edge, which drives worn edges (lawn) and grime (walks).
   */
  static pack(areas: Area[], extra?: ((a: Area, pad: number) => Uint8Array) | null, wear?: (x: number, z: number) => number) {
    const C = extra ? 4 : 2;
    const AW = 1024; let x = 0, y = 0, row = 0;
    for (const a of [...areas].sort((p, q) => q.h - p.h)) {
      if (x + a.w + 2 > AW) { x = 0; y += row + 2; row = 0; }
      a.ax = x + 1; a.ay = y + 1; x += a.w + 2; row = Math.max(row, a.h);
    }
    const AH = THREE.MathUtils.ceilPowerOfTwo(y + row + 2);
    const data = new Uint8Array(AW * AH * C);
    for (const a of areas) {
      const P = 5, PW = a.w + P * 2, m = Lawns.union(areas, a, P), blur = Lawns.boxBlur(m, PW, a.h + P * 2, 2, 2), b = extra?.(a, P); // P: the blur's reach (4) + the border
      for (let j = -1; j <= a.h; j++) for (let i = -1; i <= a.w; i++) {
        const o = ((a.ay + j) * AW + a.ax + i) * C, k = (j + P) * PW + i + P;
        data[o] = m[k]; data[o + 1] = wear ? Math.min(blur[k], 255 * (1 - 0.45 * wear(a.minX + i + 0.5, a.minZ + j + 0.5))) : blur[k];
        if (b) { data[o + 2] = b[k]; data[o + 3] = 255; }
      }
    }
    const tex = new THREE.DataTexture(data, AW, AH, extra ? THREE.RGBAFormat : THREE.RGFormat, THREE.UnsignedByteType);
    tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
    return { tex, AW, AH };
  }
  private static boxBlur(src: Uint8Array, w: number, h: number, r: number, passes: number) {
    let a = Float32Array.from(src), b = new Float32Array(a.length);
    for (let p = 0; p < passes; p++) {
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let s = 0, n = 0; for (let k = -r; k <= r; k++) { const x = i + k; if (x >= 0 && x < w) { s += a[j * w + x]; n++; } } b[j * w + i] = s / n; }
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let s = 0, n = 0; for (let k = -r; k <= r; k++) { const y = j + k; if (y >= 0 && y < h) { s += b[y * w + i]; n++; } } a[j * w + i] = s / n; }
    }
    return Uint8Array.from(a, (v) => Math.round(v));
  }
  /** terrain-following grid per area (2 m), uv into the mask atlas */
  private static grid(areas: Area[], AW: number, AH: number, dy: number) {
    const pos: number[] = [], muv: number[] = [], idx: number[] = [], STEP = 2;
    for (const a of areas) {
      const nx = Math.ceil(a.w / STEP) + 1, nz = Math.ceil(a.h / STEP) + 1, base = pos.length / 3;
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
        const lx = Math.min(a.w, i * STEP), lz = Math.min(a.h, j * STEP), wx = a.minX + lx, wz = a.minZ + lz;
        pos.push(wx, heightAt(wx, wz) + CURB_HEIGHT + dy, wz);
        muv.push((a.ax + lx) / AW, (a.ay + lz) / AH);
      }
      // only quads whose mask footprint (plus a cell of border for the bilinear edge) has any coverage: area boxes
      // overlap heavily, and empty quads still rasterise and discard (overdraw 3.9 -> ~1 on the lawn, profile 2026-12-17)
      const any = (i: number, j: number) => {
        for (let y = j * STEP - 1; y <= (j + 1) * STEP; y++) for (let x = i * STEP - 1; x <= (i + 1) * STEP; x++) {
          if (x >= 0 && y >= 0 && x < a.w && y < a.h && a.mask[y * a.w + x] > 0) return true;
        }
        return false;
      };
      for (let j = 0; j + 1 < nz; j++) for (let i = 0; i + 1 < nx; i++) { if (!any(i, j)) continue; const k = base + j * nx + i; idx.push(k, k + nx, k + 1, k + 1, k + nx, k + nx + 1); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    g.setAttribute('maskUv', new THREE.Float32BufferAttribute(muv, 2));
    // world-scale uv (normalMap's derivative tangent frame reads the uv attribute)
    g.setAttribute('uv', new THREE.Float32BufferAttribute(pos.flatMap((v, i) => (i % 3 === 1 ? [] : [v / 1.6])), 2));
    g.setIndex(idx); g.computeBoundingSphere();
    return g;
  }

  build(tex: { lawn: THREE.Texture; wear: THREE.Texture; tuft?: THREE.Texture; paver?: THREE.Texture; paverN?: THREE.Texture }, wind?: { time: TslNode; wind: TslNode }) {
    if (!this.areas.length) return;
    const L = Lawns.pack(this.areas, null, (x, z) => (WORN_OLD ? 0 : trackWear(x, z))), g = Lawns.grid(this.areas, L.AW, L.AH, 0.03);
    const maskTex = L.tex;
    /** how worn the turf is, 0 whole .. 1 bare earth: one function of place for the ground and the blades on it. press: 1 at a walk .. 0 about 3 m in. About half is bare (Washington Square, 1974) */
    const wearAt = (p: any, press: ReturnType<typeof float>, vertex: boolean) => {
      const g1 = (q: TslNode) => { const t = texture(tex.lawn, q as never); return (vertex ? t.level(float(3) as never) : t).g; };
      const big = mx_noise_float(vec3(p.x.mul(0.33), 21.3, p.y.mul(0.33))), mid = mx_noise_float(vec3(p.x.mul(1.35), 4.7, p.y.mul(1.35)));
      const worn = smoothstep(0.02, 0.84, press.max(0).mul(1.05).add(big.mul(0.8)).add(mid.mul(0.42))), holds = g1(p.div(0.85).add(0.21)).sub(0.35).mul(0.9).add(g1(p.div(0.31).add(0.63)).sub(0.35).mul(1.1)).add(0.5);
      return smoothstep(-0.2, 0.2, worn.sub(holds)).max(smoothstep(0.34, 0.62, press.add(mid.mul(0.16))).mul(0.97));
    };
    if (TUFT_RADIUS[this.quality] > 0) this.press = { d: L.tex.image.data as Uint8Array, AW: L.AW };
    for (const t of [tex.lawn, tex.wear]) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    const mat = new THREE.MeshLambertNodeMaterial({ alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    const w = positionWorld.xz;
    const WORN = !WORN_OLD;
    /** trodden city soil, and how high the ground lies (for pools): the same function of place for lawn and walk */
    const soilAt = (p: typeof w) => vec3(0.2, 0.166, 0.126).mul(clamp(dot(texture(tex.wear, p.div(1.7)).rgb, vec3(0.2126, 0.7152, 0.0722)).div(0.22), 0.6, 1.4));
    const lie = (p: typeof w) => mx_noise_float(vec3(p.x.mul(0.27), 51.3, p.y.mul(0.27))).mul(0.55).add(mx_noise_float(vec3(p.x.mul(1.05), 53.9, p.y.mul(1.05))).mul(0.3)).sub(0.03);
    // two scales of the lawn scan break up its tiling; worn patches where the noise dips (summer 1974: scruffy turf)
    const l1 = texture(tex.lawn, w.div(2.7)).rgb, l2 = texture(tex.lawn, w.div(11.3).add(0.37)).rgb;
    // (the old product of the two samples squared the scan's green: blue/green ~0.01 and half the luminance of real turf)
    // GRADE is undone here: it was fitted to the soil too, and the turf target is the final albedo
    const lawn = LEAF_OLD ? l1.mul(l2).mul(1.25) : natural(l1, 'lawn').mul(relLum(l2, 'lawn')).div(vec3(...GRADE)).mul(TURF);
    const worn = texture(tex.wear, w.div(3.2)).rgb.mul(vec3(1.05, 0.95, 0.8)); // dry, trodden city soil (narrow beds are mostly this)
    const n = mx_noise_float(vec3(w.x.mul(0.06), 0.5, w.y.mul(0.06))).add(mx_noise_float(vec3(w.x.mul(0.21), 3.1, w.y.mul(0.21))).mul(0.5));
    // the scan is a lush sunlit lawn: pull it down to a dusty city park in July (the engine's park green is ~0.16/0.24/0.10)
    const m = texture(maskTex, attribute('maskUv', 'vec2'));
    // worn edges: bare, trodden dirt where the lawn meets the walks (desire lines and corner-cutting), fading in ~3 m
    const edge = smoothstep(0.95, 0.55, m.g).mul(smoothstep(-0.3, 0.4, mx_noise_float(vec3(w.x.mul(0.35), 7.7, w.y.mul(0.35)))));
    // mown stripes: the Parks Department mower's passes, ~2.4 m wide, a few percent of brightness
    const stripe = sin(w.x.mul(0.9).add(w.y.mul(1.1))).mul(0.5).add(0.5).mul(0.08).add(0.96);
    // yellowed, sun-baked patches in open lawn
    // distance calm-down: from above (rooftops, 230 m board) the lawn variation read as yellow paint blotches; past ~30 m
    // the patches lose contrast and saturation toward the mean turf (oversight 2026-12-17)
    const far = smoothstep(25, 140, length(positionWorld.sub(cameraPosition)));
    // dry turf: finer and irregular (two octaves, ~4 m and ~1.5 m), a mild straw shift, not big round spots
    const dryN = mx_noise_float(vec3(w.x.mul(0.27), 13.3, w.y.mul(0.27))).add(mx_noise_float(vec3(w.x.mul(0.7), 2.9, w.y.mul(0.7))).mul(0.45));
    const dry = smoothstep(0.35, 0.8, dryN).mul(float(1).sub(far.mul(0.7)));
    // mid-distance blade breakup: grass clumps (0.3-1 m) lighter/darker and greener/yellower, read where the tufts end
    // (> ~8 m) and calmed again far away; two extra fetches of the lawn scan, no procedural noise (Low cost)
    const camD = length(positionWorld.sub(cameraPosition));
    const clumpA = texture(tex.lawn, w.div(0.85).add(0.21)).g, clumpB = texture(tex.lawn, w.div(0.31).add(0.63)).g;
    const clump = clumpA.mul(0.6).add(clumpB.mul(0.4)).sub(0.35).mul(2.2).clamp(-1, 1);
    const clumpAmt = smoothstep(4, 10, camD).mul(float(1).sub(smoothstep(40, 90, camD))).mul(BREAKUP);
    const turf0 = mix(lawn, lawn.mul(vec3(1.12, 1.05, 0.78)), dry.mul(0.45)).mul(stripe);
    // low-frequency patchiness, 5-15 m: lusher darker swales and drier lighter rises (lawn scan at a large scale, subtle)
    const lf = texture(tex.lawn, w.div(23).add(0.71)).g.add(texture(tex.lawn, w.div(9.5).add(0.33)).g.mul(0.5)).sub(0.42).mul(2.4).clamp(-1, 1).mul(PATCHY);
    const turf1 = turf0.mul(float(1).add(clump.mul(0.22).mul(clumpAmt))).mul(mix(vec3(1), vec3(1.06, 1.0, 0.82), clump.max(0).mul(clumpAmt).mul(0.6)));
    const turf = turf1.mul(mix(vec3(0.84, 0.9, 0.86), vec3(1.12, 1.06, 0.86), lf.mul(0.5).add(0.5)));
    // a bare soil lip right at the edge (~0.3 m, where the alpha-tested mask fades): turf trodden off the kerb line
    // damp soil ~sRGB (70, 58, 45) after the lawn grade below (which multiplies by 0.6/0.58/0.42); the scan's ochre dropped
    const damp = vec3(0.10, 0.072, 0.062).mul(clamp(dot(worn, vec3(0.2126, 0.7152, 0.0722)).div(0.22), 0.6, 1.4));
    const lipL = smoothstep(0.82, 0.58, m.r).mul(smoothstep(-0.5, 0.2, mx_noise_float(vec3(w.x.mul(1.3), 5.5, w.y.mul(1.3)))));
    // worn turf: finer breakup, and mostly along the walks (edge) rather than in mid-lawn spots; calmer far away
    const wornAmt = smoothstep(0.45, 0.9, n.add(mx_noise_float(vec3(w.x.mul(0.5), 6.1, w.y.mul(0.5))).mul(0.35))).mul(mix(float(0.45), float(1), smoothstep(0.98, 0.7, m.g))).mul(float(1).sub(far.mul(0.6)));
    // path edges: trampled thin turf with bare packed soil showing in patches (0.1-0.4 m) and small clumps, not a tint
    const edgeZone = smoothstep(0.97, 0.62, m.g).mul(EDGES);
    const bareN = dot(texture(tex.wear, w.div(0.55).add(0.17)).rgb, vec3(0.2126, 0.7152, 0.0722)).div(0.22).add(mx_noise_float(vec3(w.x.mul(1.9), 2.2, w.y.mul(1.9))).mul(0.35));
    const bare = edgeZone.mul(smoothstep(1.02, 1.3, bareN.add(edgeZone.mul(0.25))));
    const trampled = mix(turf, turf.mul(vec3(1.08, 1.0, 0.78)).mul(0.92), edgeZone.mul(0.6));
    const base = mix(mix(mix(mix(trampled, worn, wornAmt), mix(worn.mul(0.9), damp.mul(1.6), 0.45), edge.mul(0.45)), damp.mul(1.1), bare.mul(0.9)), damp, lipL.mul(0.85)).mul(vec3(...GRADE)); // lawn grade (was 0.6/0.58/0.42: read too dark under overcast and at dusk)
    // worn city turf: packed bare ground spreading 2-4 m in from the paths in tongues, bald spots in open lawn where people sit
    // and play ball, straw-coloured thatch round both; blades hold on in clumps inside them (the lawn scan decides where)
    // (Low reuses noise and fetches it already has: no extra cost per lawn pixel there beyond arithmetic)
    const LOW = this.quality === 'low';
    const scale1 = LOW ? dryN : mx_noise_float(vec3(w.x.mul(0.33), 21.3, w.y.mul(0.33))), scale2 = LOW ? clumpB.sub(0.35).mul(1.6) : mx_noise_float(vec3(w.x.mul(1.35), 4.7, w.y.mul(1.35)));
    const press = float(1).sub(smoothstep(0.55, 1.0, m.g)); // 1 at the path, 0 about 3 m in
    const wearN = press.mul(0.92).add(scale1.mul(0.7)).add(scale2.mul(0.28));
    // grass gives way blade clump by blade clump: the more worn, the fewer clumps still stand, over 1-2 m, never at a line. About a
    // third of the lawn is bare in all (?vegdbg=bald shows it; oversight 2026-12-24: it was two thirds, with a hard edge)
    const stand = clumpA.sub(0.35).mul(0.9).add(clumpB.sub(0.35).mul(1.1)).add(0.5), worn01 = smoothstep(0.36, 1.18, wearN);
    const bald = LOW ? smoothstep(-0.2, 0.2, worn01.sub(stand)) : wearAt(w as never, press as never, false), thatch = smoothstep(0.1, 0.75, wearN).max(smoothstep(0.08, 0.5, dryN).mul(0.85)); // straw round the bare ground and in sun-dried patches
    const grain = clamp(dot(worn, vec3(0.2126, 0.7152, 0.0722)).div(0.22), 0.55, 1.5);
    const earth = mix(vec3(0.212, 0.176, 0.133), vec3(0.158, 0.127, 0.094), scale2.mul(0.5).add(0.5)).mul(grain);
    const straw = vec3(0.15, 0.132, 0.075).mul(relLum(l1, 'lawn').mul(0.7).add(0.3));
    // the last half metre or so is the same trodden soil that lies on the walk's blocks (rim, below): both surfaces show one ground there,
    // so the line between them cannot be seen, and the soil thins out over the paving instead of being cut
    const rim = WORN ? smoothstep(0.72, 0.58, m.g.add(scale2.mul(0.09))).max(smoothstep(0.86, 0.6, m.r)) : float(0);
    mat.colorNode = WORN ? mix(mix(mix(base, straw, thatch.mul(0.55)), earth, bald.mul(0.93)), soilAt(w), rim) : base;
    if (typeof location !== 'undefined' && location.search.includes('vegdbg=bald')) mat.colorNode = mix(vec3(0, 1, 0), vec3(1, 0, 0), bald);
    // laps 0.2 m over the paving, so the engine's plain ground never shows between the two
    mat.opacityNode = WORN ? m.r.add(smoothstep(0.02, 0.3, m.r).mul(0.2)) : m.r;
    // rain: bare earth turns to mud, darker than turf, with small pools in the hollows beside the walks (High, Ultra: a pool is its reflection)
    const POOLS = this.quality === 'high' || this.quality === 'ultra';
    // under the blades near the eye the ground lies in their shade: they stand out from it
    if (VEG_NEW && TUFT_RADIUS[this.quality] > 0) mat.colorNode = vec3(mat.colorNode as never).mul(mix(float(1), mix(float(0.6), float(1), bald.max(rim)), smoothstep(TUFT_RADIUS[this.quality], TUFT_RADIUS[this.quality] * 0.6, camD)));
    mat.colorNode = vec3(mat.colorNode as never).mul(soak(0.78, bald.max(rim)));
    const muddy = bald.max(rim), mudPool = POOLS && WORN ? pools(() => lie(w).add(clumpB.sub(0.35).mul(0.2).mul(float(1).sub(rim)))).mul(smoothstep(0.75, 0.98, muddy)) : null;
    wetGround(mat, mudPool ? { drink: 0.68, gloss: 0, mirror: 0.85, film: muddy.mul(0.12), pool: mudPool } : { drink: 0.68, gloss: 0 });
    mat.emissiveNode = skyFill(mat.colorNode as TslNode) as never;
    applyLampLight(mat as never); // the overlay covers the engine ground: carry the lamp-field pools (night)
    const overlay = new THREE.Mesh(g, mat);
    overlay.receiveShadow = true; overlay.name = 'vegetation:lawn'; overlay.renderOrder = -2;
    this.root.add(overlay);

    // ---- park walks: hexagonal asphalt pavers (the Parks Department's hex block), grime toward the edges
    if (this.walks.length && tex.paver) {
      // B: the lawn mask itself over the walk's box. Sampled bilinear it ramps 0.5 -> 0 over the first ~0.5 m of
      // walk beside a lawn, and stays 0 where a walk meets sidewalk (no lip at path mouths)
      const nearLawn = (a: Area, pad: number) => Lawns.union(this.areas, a, pad);
      // blurred ~1.5 m, so dirt can fade across the paving instead of stopping at a fixed band
      const nearSoft = (a: Area, pad: number) => (WORN_OLD ? nearLawn(a, pad) : Lawns.boxBlur(nearLawn(a, pad), a.w + pad * 2, a.h + pad * 2, 1, 2));
      const W = Lawns.pack(this.walks, nearSoft), wg = Lawns.grid(this.walks, W.AW, W.AH, 0.02);
      tex.paver.wrapS = tex.paver.wrapT = THREE.RepeatWrapping;
      if (tex.paverN) tex.paverN.wrapS = tex.paverN.wrapT = THREE.RepeatWrapping;
      const pm = new THREE.MeshStandardNodeMaterial({ alphaTest: 0.5, roughness: 0.85, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
      const puv = positionWorld.xz.div(1.6); // ~0.2 m hex side
      const wm = texture(W.tex, attribute('maskUv', 'vec2'));
      const grime = smoothstep(0.98, 0.6, wm.g).mul(0.45).add(mx_noise_float(vec3(positionWorld.x.mul(0.3), 2.2, positionWorld.z.mul(0.3))).mul(0.12));
      const pw = positionWorld.xz, pn = tex.paverN ? texture(tex.paverN, puv) : null;
      // joints: the normal map's z drops in the gaps between blocks (median 0.92 there, 0.98 on the tops)
      const joint = pn ? smoothstep(0.975, 0.9, pn.b) : float(0);
      // soil lip: soil kicked out of the lawn onto the first ~1 m of pavers, packed into the joints first
      // the walk mask's own bilinear ramp gives a ~0.5 m band at the edge; B says that edge is a lawn (not a sidewalk)
      // patchy: two noise octaves break the band into clods and gaps (0.2-0.5 m deep where it lands)
      const patch = smoothstep(-0.1, 0.35, mx_noise_float(vec3(pw.x.mul(0.9), 4.4, pw.y.mul(0.9))).add(mx_noise_float(vec3(pw.x.mul(3.1), 8.8, pw.y.mul(3.1))).mul(0.6)));
      const lip = WORN_OLD ? smoothstep(0.06, 0.4, wm.b).mul(patch)
        : smoothstep(0.05, 0.38, wm.b.add(this.quality === 'low' ? patch.sub(0.5).mul(0.2) : mx_noise_float(vec3(pw.x.mul(1.6), 14.4, pw.y.mul(1.6))).mul(0.22))).mul(patch.mul(0.5).add(0.5)).mul(smoothstep(0.004, 0.05, wm.b)).max(smoothstep(0.24, 0.4, wm.b)); // whole at the lawn's rim
      const soilAmt = WORN_OLD ? clamp(lip.mul(joint.mul(0.4).add(0.7)), 0, 0.92) : lip.add(lip.mul(float(1).sub(lip)).mul(joint.mul(1.6).sub(0.3))).clamp(0, 1); // joints fill first, then the blocks go under
      // damp, compacted soil ~sRGB (70, 58, 45): keep only the wear scan's light/dark variation, not its ochre
      const wl = dot(texture(tex.wear, pw.div(1.7)).rgb, vec3(0.2126, 0.7152, 0.0722)).div(0.22);
      const soil = WORN_OLD ? vec3(0.061, 0.042, 0.026).mul(clamp(wl, 0.6, 1.4)) : soilAt(pw);
      // weeds in the joints: patchy, mostly near the edges where feet don't grind them out (June: fresh green)
      const weedPatch = smoothstep(0.15, 0.55, mx_noise_float(vec3(pw.x.mul(1.7), 9.1, pw.y.mul(1.7))));
      const weed = joint.mul(float(1).sub(soilAmt)).mul(weedPatch).mul(smoothstep(0.98, 0.7, wm.g).mul(0.7).add(0.3)).mul(0.8);
      // moss and seedlings in the gaps: dark green to olive, low value (tufts give them form near the camera)
      const weedCol = mix(vec3(0.022, 0.034, 0.010), vec3(0.045, 0.052, 0.016), mx_noise_float(vec3(pw.x.mul(6.0), 1.3, pw.y.mul(6.0))).mul(0.5).add(0.5));
      // fallen leaves: a few per square metre, drifted toward the edges; one ellipse per 0.2 m cell, faded with distance
      const LC = 0.2, cell = floor(pw.div(LC)), cid = vec3(cell.x, cell.y, 0);
      const r0 = mx_cell_noise_float(cid), r1 = mx_cell_noise_float(cid.add(vec3(0, 0, 17))), r2 = mx_cell_noise_float(cid.add(vec3(0, 0, 31)));
      const leafP = this.quality === 'high' || this.quality === 'ultra' ? float(0) /* real ones lie there: Fallen.ts */ : smoothstep(0.98, 0.6, wm.g).mul(WORN_OLD ? 0.05 : 0.09).add(0.006).add(lip.mul(0.04));
      const lc = fract(pw.div(LC)).sub(vec2(r1.mul(0.4).add(0.3), r2.mul(0.4).add(0.3)));
      const ang = r1.mul(6.283), ca = sin(ang.add(1.5708)), sa = sin(ang);
      // a curled leaf, not a coin: narrow ellipse, one side pinched
      const le0 = vec2(dot(lc, vec2(ca, sa)), dot(lc, vec2(sa.negate(), ca))), le = le0.mul(vec2(float(5.5).add(le0.y.mul(9)), 8.5));
      const camD = length(positionWorld.sub(cameraPosition));
      const leaf = r0.lessThan(leafP).select(smoothstep(1.0, 0.8, length(le).mul(sin(atan(le.y, le.x).mul(5)).mul(0.3).add(1.18))), float(0)).mul(smoothstep(30, 14, camD));
      const leafCol = mix(vec3(0.15, 0.095, 0.045), vec3(0.1, 0.095, 0.042), r2).mul(r1.mul(0.4).add(0.8)); // dry plane / locust litter, dull
      // asphalt block: neutral gray, each stretch laid and patched at another time (the scan leaned green, and all blocks matched)
      const pt = texture(tex.paver, puv).rgb, pl = dot(pt, vec3(0.2126, 0.7152, 0.0722)), age = mx_noise_float(vec3(pw.x.mul(0.55), 6.6, pw.y.mul(0.55))), blk = mx_noise_float(vec3(pw.x.mul(2.7), 3.8, pw.y.mul(2.7)));
      const paverCol = mix(vec3(pl), pt, 0.25).mul(vec3(1.035, 1.0, 0.95)).mul(float(1.13).sub(grime).add(age.mul(0.22)).add(blk.mul(0.24)));
      pm.colorNode = mix(mix(mix(paverCol, soil, soilAmt), weedCol, weed), leafCol, leaf.mul(0.9));
      if (typeof location !== 'undefined' && location.search.includes('vegdbg=lip')) pm.colorNode = vec3(wm.b, soilAmt, weed);
      pm.roughnessNode = max(float(0.85), soilAmt.add(weed).mul(0.95));
      // rain lies where the blocks have settled: hollows 2 to 5 m long, single sunk blocks, the joints, and against the soil at the edge
      const dry1 = float(1).sub(soilAmt), pool = POOLS ? pools(() => lie(pw).add(blk.mul(0.12).sub(joint.mul(0.05)).mul(dry1))) : null;
      if (tex.paverN) pm.normalNode = normalMap(pn as never, vec2(0.8, 0.8).mul(float(1).sub(soilAmt).sub(leaf.mul(0.8)).max(0).mul(pool ? float(1).sub(pool) : float(1))));
      pm.opacityNode = wm.r;
      // the film is thin on the block tops and gone on the kicked-out soil, so the shine fades out before the lawn does
      const film = mix(float(1), float(0.12), soilAmt).mul(blk.mul(0.9).add(0.62).add(joint.mul(0.3)).clamp(0.2, 1));
      wetGround(pm, { drink: 0.55, gloss: 0.42, mirror: 0.85, film, ...(pool ? { pool } : {}) });
      pm.emissiveNode = skyFill(pm.colorNode as TslNode) as never;
      applyLampLight(pm as never);
      const walk = new THREE.Mesh(wg, pm); walk.receiveShadow = true; walk.name = 'vegetation:walks'; walk.renderOrder = -2;
      this.root.add(walk);
    }

    // ---- grass (High/Ultra): short blades round the camera, one draw. Each stands on, and is colored, lit and worn by, the ground at its foot
    // (the tufts before were 40 cm cards a meter apart: single dark cut-outs on a painted green; look critic, 2026-12-30)
    const R = VEG_NEW ? TUFT_RADIUS[this.quality] : 0;
    if (R > 0) {
      const g2 = new THREE.InstancedBufferGeometry(), at: number[] = [], in3: number[] = [], rb = (k: number, s: number) => hash1(k * 1.37 + s * 11.3, k * 0.71 - s * 5.9);
      // aBlade: foot in the patch (-0.5..0.5), chance, corner (-1, 1 the foot, 0 the tip) · aTrio: what three blades share when they are a clover leaf: its place, and the blade's third of the turn
      for (let k = 0; k < BLADES; k++) { const t = Math.floor(k / 3), x = rb(k, 1) - 0.5, z = rb(k, 2) - 0.5; for (const c of [-1, 1, 0]) { at.push(x, z, rb(k, 3), c); in3.push(rb(t, 4) - 0.5, rb(t, 5) - 0.5, (k % 3) * 2.0944 + rb(t, 6) * 6); } }
      g2.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(BLADES * 9), 3)); g2.setAttribute('aBlade', new THREE.Float32BufferAttribute(at, 4)); g2.setAttribute('aTrio', new THREE.Float32BufferAttribute(in3, 3));
      const cap = Math.ceil(Math.PI * (R + 1) * (R + 1) / (PATCH * PATCH)) + 3200, ib = new THREE.InstancedInterleavedBuffer(new Float32Array(cap * 8), 8);
      // iPatch: x, z, closeness to the lawn's edge (press above; -9 off the lawn), kind (0 grass, 1 clover, 2 a weed in a joint, 3 rank grass at a fence) · iPatch2: ground, height, turn, size
      g2.setAttribute('iPatch', new THREE.InterleavedBufferAttribute(ib, 4, 0)); g2.setAttribute('iPatch2', new THREE.InterleavedBufferAttribute(ib, 4, 4)); g2.instanceCount = 0;
      const tm = new THREE.MeshLambertNodeMaterial({ side: THREE.DoubleSide }), vT = varyingProperty('vec4', 'vBladeT') as any, vF = varyingProperty('vec2', 'vBladeF') as any;
      tm.positionNode = Fn(() => {
        const B = attribute('aBlade', 'vec4') as any, T3 = attribute('aTrio', 'vec3') as any, A = attribute('iPatch', 'vec4') as any, C = attribute('iPatch2', 'vec4') as any;
        const clover = step(abs(A.w.sub(1)), 0.5), tip = float(1).sub(abs(B.w)), ca = cos(C.z), sa = sin(C.z), l = mix(B.xy, T3.xy, clover).mul(C.w), foot = vec2(A.x.add(l.x.mul(ca)).add(l.y.mul(sa)), A.y.add(l.y.mul(ca)).sub(l.x.mul(sa))).toVar();
        const d = length(foot.sub(cameraPosition.xz)), rnd = B.z, r2 = fract(rnd.mul(91.7)), r3 = fract(rnd.mul(47.3));
        // worn as the ground below is worn (wearAt, above): a blade in ten holds on in the bare places, short and dry
        const bareHere = wearAt(foot, A.z, true), lives = step(bareHere, r2.mul(0.95).add(0.06)), rank = step(1.5, A.w);
        const far1 = smoothstep(float(R), float(R * 0.66), d), h = C.y.mul(r3.mul(0.6).add(0.55)).mul(mix(float(1), float(0.6), bareHere)).mul(smoothstep(0.05, 0.3, bareHere).mul(smoothstep(0.7, 0.4, bareHere)).mul(0.75).add(1)) /* it stands taller along the edge of the bare earth, where nobody treads it and no other grass shades it */.mul(far1).mul(lives.max(rank));
        const ang = rnd.mul(43.9), side = vec2(cos(ang), sin(ang)), lean = vec2(sin(ang.mul(1.7)), cos(ang.mul(1.7))), wide = mix(float(0.0021), float(0.0062), smoothstep(1.5, float(R), d)).mul(r2.mul(0.5).add(0.75)).mul(rank.mul(0.6).add(1));
        const air: any = wind ? sin((wind.time as never as ReturnType<typeof float>).mul(2.6).add(foot.x.mul(1.1)).add(foot.y.mul(0.7))).mul(0.12).mul(wind.wind as never as ReturnType<typeof float>).add(0.1) : float(0.1);
        const blade: any = (vec3 as any)((foot.x as any).add(side.x.mul(B.w).mul(wide)).add(lean.x.mul(tip).mul(h).mul(r2.mul(0.75).add(air))), C.x.add(h.mul(tip)), foot.y.add(side.y.mul(B.w).mul(wide)).add(lean.y.mul(tip).mul(h).mul(r2.mul(0.75).add(air))));
        // a clover leaf: three wedges, points together, lying in the grass
        const out: any = T3.z, rim2: any = vec2(cos(out.add(B.w.mul(0.5))), sin(out.add(B.w.mul(0.5)))).mul(tip.oneMinus()).mul(0.0125).mul(far1).mul(lives), leaf: any = (vec3 as any)((foot.x as any).add(rim2.x), C.x.add(C.y.mul(0.62).mul(far1).mul(fract(T3.x.mul(77)).mul(0.5).add(0.6))).add(tip.oneMinus().mul(0.003)), foot.y.add(rim2.y));
        vT.assign(vec4(foot.x, foot.y, mix(tip, float(0.75), clover), rnd)); vF.assign(vec2(clover, bareHere.max(rank.mul(0.25))) as any);
        return mix(blade, leaf, clover);
      })();
      const foot = vT.xy, own = fract(vT.w.mul(17.3)), c0 = natural(texture(tex.lawn, foot.div(2.7)).rgb, 'lawn').mul(relLum(texture(tex.lawn, foot.div(11.3).add(0.37)).rgb, 'lawn')).mul(TURF).mul(sin(foot.x.mul(0.9).add(foot.y.mul(1.1))).mul(0.5).add(0.5).mul(0.08).add(0.96));
      // dark at the foot where blades shade each other, pale at the tip; one in six is dry
      const green = mix(c0.mul(1.12), vec3(0.052, 0.098, 0.038), vF.x.mul(0.75)).mul(mix(float(0.4), float(1.8), vT.z)).mul(own.mul(0.5).add(0.78)), dryB = step(fract(vT.w.mul(71.9)), vF.y.mul(0.5).add(0.13)).mul(vF.x.oneMinus());
      tm.colorNode = mix(green, vec3(0.2, 0.172, 0.1).mul(mix(float(0.65), float(1.25), vT.z)), dryB).mul(soak(0.8));
      tm.emissiveNode = skyFill(tm.colorNode as TslNode) as never; applyLampLight(tm as never);
      tm.normalNode = normalize(cameraViewMatrix.mul(vec4(0, 1, 0, 0)).xyz); // lit like the lawn they stand in
      const mesh = new THREE.Mesh(g2, tm); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.name = 'vegetation:tufts'; mesh.visible = false; this.tufts = mesh; this.blades = ib; this.root.add(mesh);
    }
  }

  /** what grows on a patch, reckoned once: turning the head lays the grass out anew, and that took 5.6 ms */
  private joints: number[] = [];
  private patches = new Map<number, { y: number; press: number; kind: number; tall: number } | null>();
  private patchAt(i: number, j: number, x: number, z: number) {
    const key = i * 1048576 + j, had = this.patches.get(key); if (had !== undefined) return had; if (this.patches.size > 24000) this.patches.clear();
    let c: { y: number; press: number; kind: number; tall: number } | null = null;
    if (this.lawnAt(x, z)) { const td = this.trunks.size ? this.barkDist(x, z) : 99, h = hash1(i, j); // bare round a trunk, where dogs and roots leave nothing, but for what no mower reaches: long grass against the bark
      if (td > -0.05 && td < 0.24 && vnoise(x * 1.7, z * 1.7 + 12) > 0.4) c = { y: heightAt(x, z) + CURB_HEIGHT, press: 0, kind: 3, tall: 0.11 + 0.07 * h };
      else if (td < 0.24 ? false : !(td < 1.3 && h > (td - 0.24) * 0.85)) { const v = vnoise(x * 0.7 + 31, z * 0.7), leg = this.benchNear(x, z, 0.5); c = { y: heightAt(x, z) + CURB_HEIGHT, press: leg ? 0 : 1 - smooth01((this.edgeAt(x, z) - 0.55) / 0.45), kind: vnoise(x * 0.45 + 7, z * 0.45 + 63) > 0.66 && h < 0.55 ? 1 : 0, tall: (0.036 + 0.036 * v) * (leg ? 1.6 : h > 0.93 ? 2 : 1) }; } }
    this.patches.set(key, c); return c;
  }
  /** lay the grass out again round the camera when it has moved a meter */
  update(cam: THREE.Vector3, view?: ViewSet, turned = false) {
    const t = this.tufts, ib = this.blades; if (!t || !ib) return;
    const moved = Math.hypot(cam.x - this.last.x, cam.z - this.last.z) >= 1; if (!turned && !moved) return;
    if (moved) this.last.copy(cam); const R = TUFT_RADIUS[this.quality], S = PATCH, A = ib.array as Float32Array, cap = A.length / 8; let n = 0;
    const put = (x: number, z: number, press: number, kind: number, tall: number, size: number, dy: number, y = heightAt(x, z) + CURB_HEIGHT) => { if (n >= cap || (view && kind > 1 && !view.sees(x, y, z, -1.7))) return; const o = n++ * 8; A[o] = x; A[o + 1] = z; A[o + 2] = press; A[o + 3] = kind; A[o + 4] = y + dy; A[o + 5] = tall; A[o + 6] = hash1(x * 7, z) * 40; A[o + 7] = size; };
    const near = (x: number, z: number) => 1 - smooth01((this.edgeAt(x, z) - 0.55) / 0.45);
    for (let i = Math.floor((cam.x - R) / S); i <= (cam.x + R) / S; i++) for (let j = Math.floor((cam.z - R) / S); j <= (cam.z + R) / S; j++) {
      const x = (i + 0.5) * S, z = (j + 0.5) * S, far = Math.hypot(x - cam.x, z - cam.z); if (far > R + S || (far > 6.5 && (i + j) & 1)) continue; // past 6.5 m every other patch, its blades wider apart
      const c = this.patchAt(i, j, x, z); if (!c || (view && !view.sees(x, c.y, z, -1.7))) continue; put(x, z, c.press, c.kind, c.tall, S * (far > 6.5 ? 1.9 : 1.25), 0.028, c.y); if (far < 4.5) put(x + S * 0.4, z + S * 0.3, c.press, 0, c.tall * 0.85, S * 1.25, 0.028, c.y); // twice as thick at one's feet
    }
    // weeds in the joints of the walks near their edges, in patches (feet grind out the middle)
    if (moved) { this.joints.length = 0; for (let i = Math.floor((cam.x - JR) / JS); i <= (cam.x + JR) / JS; i++) for (let j = Math.floor((cam.z - JR) / JS); j <= (cam.z + JR) / JS; j++) {
      const x = (i + hash1(j + 5, i)) * JS, z = (j + hash1(i + 9, j * 3)) * JS; if (Math.hypot(x - cam.x, z - cam.z) > JR || !this.walkAt(x, z)) continue;
      const patch = hash1(Math.floor(x / 1.5), Math.floor(z / 1.5) + 77), edge = !this.walkAt(x + 0.8, z) || !this.walkAt(x - 0.8, z) || !this.walkAt(x, z + 0.8) || !this.walkAt(x, z - 0.8);
      if (hash1(i * 5, j * 11) > (edge ? 0.3 : 0.035) * (patch > 0.45 ? 1 : 0.15)) continue; this.joints.push(x, z, 0.03 + hash1(z, i) * 0.025);
    } }
    for (let k = 0; k < this.joints.length; k += 3) put(this.joints[k], this.joints[k + 1], -9, 2, this.joints[k + 2], 0.05, 0.015);
    // what the mower misses at the feet of the hoop fences
    for (let gx = Math.floor((cam.x - R) / 20); gx <= Math.floor((cam.x + R) / 20); gx++) for (let gz = Math.floor((cam.z - R) / 20); gz <= Math.floor((cam.z + R) / 20); gz++) {
      const pts = this.railWeeds.get(`${gx},${gz}`); if (pts) for (let i = 0; i < pts.length; i += 4) if (Math.hypot(pts[i] - cam.x, pts[i + 1] - cam.z) < R) put(pts[i], pts[i + 1], near(pts[i], pts[i + 1]), 3, 0.09 + pts[i + 2] * 0.12, 0.16, 0.01);
    }
    (t.geometry as THREE.InstancedBufferGeometry).instanceCount = n; t.visible = n > 0; ib.clearUpdateRanges(); ib.addUpdateRange(0, n * 8); ib.needsUpdate = true;
  }

  get draws() { return this.root.children.filter((c) => c.visible && (!(c as THREE.InstancedMesh).isInstancedMesh || (c as THREE.InstancedMesh).count > 0)).length; }
  get tuftCount() { return (this.tufts?.geometry as THREE.InstancedBufferGeometry | undefined)?.instanceCount ?? 0; }
}
