/**
 * Shop windows and signs as real lights (docs/engine/STEP2.md): every lit surface looks up its 4 m cell, works out the six strongest glowing rectangles
 * exactly and takes the others from the cell's four corners. Added in baked light's light node, so houses, street, cars and people all have it.
 * The baked light then leaves out what windows and signs give directly (`shopsDirect = 0`) and keeps what they bounce.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as THREE from 'three/webgpu';
import { sampler, texture, vec3, wgslFn } from 'three/tsl';
import { frameUniform } from '../frameUniform';
import { readShopFile, type ShopFile } from './shopFile';

type N = any;
/** lux of one unit of the game's light: its street lamps give 170 / 69 under the head, the light list says 30 lux */
export const LUX = 30 / (170 / 69);
/** fixed sizes, so that a new area only fills the textures again: one of whole numbers and rectangles, one of the rest light */
const W = 256, H = 256, RW = 512, RH = 768, PER_ROW = RW / 2;
/** areas with a light list: x0, x1, z0, z1 */
const AREAS: Record<string, [number, number, number, number]> = { fifth_w23: [-300, 60, -130, 40], w42nd: [-1004, -560, -1600, -1480], times_square: [-720, -520, -2052, -1600] };

const lit = wgslFn(`
fn shopLit(t: texture_2d<f32>, r: texture_2d<f32>, s: sampler, P: vec3f, n: vec3f, grid: vec4f, more: vec4f) -> vec3f {
  let f = (P.xz - grid.xy) / 4.0; let c = floor(f);
  if (more.x <= 0.0 || c.x < 0.0 || c.y < 0.0 || c.x >= grid.z || c.y >= grid.w) { return vec3f(0.0); }
  let at = i32(more.y) + 2 * i32(c.y * grid.z + c.x);
  let a = textureLoad(t, vec2i(at % ${W}, at / ${W}), 0); if (a.x < 0.0) { return vec3f(0.0); }
  let b = textureLoad(t, vec2i((at + 1) % ${W}, (at + 1) / ${W}), 0);
  var ids = array<f32, 6>(a.x, a.y, a.z, a.w, b.x, b.y); var E = vec3f(0.0);
  for (var k = 0; k < 6; k++) {
    if (ids[k] < 0.0) { break; }
    let q = i32(ids[k]) * 4; let y = q / ${W}; let x = q % ${W};
    let p = textureLoad(t, vec2i(x, y), 0).xyz - P; let u = textureLoad(t, vec2i(x + 1, y), 0).xyz; let v = textureLoad(t, vec2i(x + 2, y), 0); let rgb = textureLoad(t, vec2i(x + 3, y), 0).xyz;
    let face = cross(u, v.xyz) * v.w;
    if (dot(p, face) >= 0.0 || dot(p, n) + abs(dot(u, n)) + abs(dot(v.xyz, n)) <= 0.0) { continue; } // behind it, or it is under the surface's horizon
    var q4 = array<vec3f, 4>(p - u - v.xyz, p + u - v.xyz, p + u + v.xyz, p - u + v.xyz);
    var sum = 0.0; var gone = vec3f(0.0); var back = vec3f(0.0); var cut = false;
    for (var i = 0; i < 4; i++) {
      var g = q4[i]; var h = q4[(i + 1) & 3]; let dg = dot(g, n); let dh = dot(h, n);
      if (dg <= 0.0 && dh <= 0.0) { continue; }
      if (dg <= 0.0) { g = mix(g, h, dg / (dg - dh)); back = g; cut = true; } else if (dh <= 0.0) { h = mix(g, h, dg / (dg - dh)); gone = h; cut = true; }
      sum += shopEdge(g, h, n);
    }
    if (cut) { sum += shopEdge(gone, back, n); }
    E += rgb * abs(sum) * 0.5;
  }
  if (b.z >= 0.0) { // the others: three of six directions, each a 2 x 2 block the sampler blends
    let m = i32(b.z); let o = vec2f(f32((m % ${PER_ROW}) * 2), f32((m / ${PER_ROW}) * 12)) + 0.5 + (f - c); let e = n * n; let z = 1.0 / vec2f(${RW}.0, ${RH}.0);
    E += e.x * textureSampleLevel(r, s, (o + vec2f(0.0, select(0.0, 2.0, n.x < 0.0))) * z, 0.0).xyz;
    E += e.y * textureSampleLevel(r, s, (o + vec2f(0.0, select(4.0, 6.0, n.y < 0.0))) * z, 0.0).xyz;
    E += e.z * textureSampleLevel(r, s, (o + vec2f(0.0, select(8.0, 10.0, n.z < 0.0))) * z, 0.0).xyz;
  }
  return E * more.x;
}`, [wgslFn(`
fn shopEdge(g: vec3f, h: vec3f, n: vec3f) -> f32 { // the angle between two corners as seen from the point, times how its plane leans; the angle by Hill's fit, under a thousandth off
  let a = normalize(g); let b = normalize(h); let x = dot(a, b); let y = abs(x);
  let v = (0.8543985 + (0.4965155 + 0.0145206 * y) * y) / (3.4175940 + (4.1616724 + y) * y);
  let k = select(0.5 * inverseSqrt(max(1.0 - x * x, 1e-7)) - v, v, x > 0.0);
  return dot(cross(a, b), n) * k * 6.2831853;
}`) as any]);

let live: ShopLight | null = null;
export const hasShopLight = () => live !== null;
/** what the windows and signs round P give a surface with normal n, in the game's units */
export const shopIrradiance = (P: N, n: N): N => (live ? live.at(P, n) : vec3(0));

export class ShopLight {
  private data = new Float32Array(W * H * 4); private rest = new Uint16Array(RW * RH * 4).fill(0);
  private t = new THREE.DataTexture(this.data, W, H, THREE.RGBAFormat, THREE.FloatType); private r = new THREE.DataTexture(this.rest, RW, RH, THREE.RGBAFormat, THREE.HalfFloatType);
  private grid: N = frameUniform(new THREE.Vector4(0, 0, 0, 0)); private more: N = frameUniform(new THREE.Vector4(0, 0, 0, 0));
  private area = ''; private file: ShopFile | null = null; private asked = '';
  /** 1: as bright as the list says beside the street lamps */ gain = 1;
  readonly mb = (W * H * 16 + RW * RH * 8) / 1048576;
  constructor(private base: string) { live = this; this.t.minFilter = this.t.magFilter = THREE.NearestFilter; this.r.minFilter = this.r.magFilter = THREE.LinearFilter; this.t.needsUpdate = this.r.needsUpdate = true; this.t.name = 'own:shops'; this.r.name = 'own:shops rest'; }
  at(P: N, n: N): N { const r: N = texture(this.r); return (lit as N)({ t: texture(this.t), r, s: sampler(r), P, n, grid: this.grid, more: this.more }); }
  get ready() { return this.file !== null; }
  get name() { return this.area; }
  private take(name: string, f: ShopFile) {
    const n = f.ids.length, first = Math.ceil((n * 4) / W) * W, blocks = f.rest.length / 72; if (first + f.nx * f.nz * 2 > W * H || blocks > PER_ROW * (RH / 12)) { console.warn('[shops] too large:', name); return; }
    this.data.fill(0); this.data.set(f.table);
    for (let i = 0; i < n; i++) this.data[i * 16 + 11] = f.facing[i];
    for (let c = 0; c < f.nx * f.nz; c++) for (let k = 0; k < 7; k++) this.data[(first + 2 * c) * 4 + k] = f.cells[c * 7 + k];
    for (let b = 0; b < blocks; b++) for (let k = 0; k < 4; k++) for (let d = 0; d < 6; d++) { const o = ((Math.floor(b / PER_ROW) * 12 + d * 2 + (k >> 1)) * RW + (b % PER_ROW) * 2 + (k & 1)) * 4, q = b * 72 + k * 18 + d * 3; this.rest[o] = f.rest[q]; this.rest[o + 1] = f.rest[q + 1]; this.rest[o + 2] = f.rest[q + 2]; }
    this.grid.value.set(f.ox, f.oz, f.nx, f.nz); this.more.value.y = first; this.t.needsUpdate = this.r.needsUpdate = true; this.file = f; this.area = name;
  }
  /** `on`: 0..1, how far the shops are lit */
  update(x: number, z: number, on: number) {
    let best = '', bd = 120; for (const [name, [x0, x1, z0, z1]] of Object.entries(AREAS)) { const d = Math.max(x0 - x, x - x1, z0 - z, z - z1, 0); if (d < bd) { bd = d; best = name; } }
    if (best && best !== this.asked) { this.asked = best; void fetch(`${this.base}lights/${best}.bin`).then(async (r) => { if (!r.ok) throw new Error(String(r.status)); const f = readShopFile(await r.arrayBuffer()); if (this.asked === best) this.take(best, f); }).catch((e) => console.warn('[shops] no light list', best, e)); }
    this.more.value.x = this.file ? (on * this.gain) / LUX : 0;
  }
}
