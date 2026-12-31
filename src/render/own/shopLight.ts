/**
 * Shop windows and signs as real lights (docs/engine/STEP2.md): every lit surface looks up its 4 m cell, works out the six strongest glowing rectangles
 * exactly and takes the others from the cell's four corners. Added in baked light's light node, so houses, street, cars and people all have it.
 * The baked light then leaves out what windows and signs give directly (`shopsDirect = 0`) and keeps what they bounce.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as THREE from 'three/webgpu';
import { float, positionWorld, step, texture, vec3, wgslFn } from 'three/tsl';
import { heightAt } from '../../shared/terrain';
import { Blocks } from './blocks';
import { frameUniform } from '../frameUniform';
import { SHOP_H, SHOP_W, ShopFiller, levelsAt, readShops, type ShopFile } from './shopFile';
import { SHOP_LIT, SHOP_PARTS } from './shopWgsl';

type N = any;
/** lux of one unit of the game's light: its street lamps give 170 / 69 under the head, the light list says 30 lux */
export const LUX = 30 / (170 / 69);
/** One texture of whole numbers for all of it: car paint has 15 textures already, and 16 is what every card can. Fixed size, so that a new area only fills it again:
 *  4 texels a rectangle, then one a cell (six numbers of 16 bits, its block and the ground's height), then 12 a block (a direction each at two heights, its four corners as rgb9e5) */
const W = SHOP_W, H = SHOP_H;
/** areas with a light list: x0, x1, z0, z1 */
const AREAS: Record<string, [number, number, number, number]> = { blocks_south: [-440, 184, -284, 80], blocks_north: [-440, -120, -808, -284], w42nd: [-1004, -560, -1600, -1480], times_square: [-720, -520, -2052, -1600] };

const lit = wgslFn(SHOP_LIT, SHOP_PARTS.map((s) => wgslFn(s)) as any);

/** x0, z0, x1, z1 of the streets whose windows and signs are real lights now; empty without */
const cover: N = frameUniform(new THREE.Vector4(1, 1, 0, 0));
/** 0 where the real lights are, 1 elsewhere: for the pools painted on the sidewalk in their place */
export const unlessShopLit = (P: N = positionWorld): N => float(1).sub(step(cover.x, P.x).mul(step(cover.y, P.z)).mul(step(P.x, cover.z)).mul(step(P.z, cover.w)));

let live: ShopLight | null = null;
export const hasShopLight = () => live !== null;
/** what the windows and signs round P give a surface with normal n, in the game's units */
export const shopIrradiance = (P: N, n: N): N => (live ? live.at(P, n) : vec3(0));

export class ShopLight {
  private data = new Uint32Array(W * H * 4); private next = new Uint32Array(W * H * 4); private t = new THREE.DataTexture(this.data, W, H, THREE.RGBAIntegerFormat, THREE.UnsignedIntType);
  private grid: N = frameUniform(new THREE.Vector4(0, 0, 0, 0)); private more: N = frameUniform(new THREE.Vector4(0, 0, 0, 0));
  private asked = ''; private showing = ''; private file: ShopFile | null = null; private fill: ShopFiller | null = null; private shown: { file: ShopFile; level: Float32Array } | null = null; private clock = 0;
  /** beside the street lamps' 30 lux. 1 is what the light list says; the look critic measured it a stop too bright (December 30), and its 65 cd/m2 for a window is an estimate */ gain = 0.5;
  /** what filling the lists may take of a frame, ms; the first time, before anything is seen, eight times that */ budget = 1;
  /** false: the painted pools and the bake's direct light are back, for a comparison in one page */ enabled = true;
  /** people and cars that stand in the light */ readonly blocks = new Blocks();
  readonly stats = { area: '', lights: 0, burning: 0, fills: 0, frames: 0, fillMs: 0 };
  readonly mb = (W * H * 16) / 1048576;
  constructor(private base: string) { live = this; this.t.minFilter = this.t.magFilter = THREE.NearestFilter; this.t.needsUpdate = true; this.t.name = 'own:shops'; }
  at(P: N, n: N): N { return (lit as N)({ t: texture(this.t), P, n, grid: this.grid, more: this.more, B: this.blocks.buffer, near: this.blocks.grid }); }
  get ready() { return this.shown !== null && this.enabled; }
  /** nothing being filled */
  get settled() { return this.shown !== null && this.fill === null && this.shown.file === this.file; }
  /** `on`: 0..1, how far the street's lights are up; `minutes` of the day: shops close one by one */
  update(x: number, z: number, on: number, minutes: number) {
    let best = '', bd = 120; for (const [name, [x0, x1, z0, z1]] of Object.entries(AREAS)) { const d = Math.max(x0 - x, x - x1, z0 - z, z - z1, 0); if (d < bd) { bd = d; best = name; } }
    if (best && best !== this.asked) { this.asked = best; void fetch(`${this.base}lights/${best}.bin`).then(async (r) => { if (!r.ok) throw new Error(String(r.status)); const f = readShops(await r.arrayBuffer()); if (this.asked === best) { this.file = f; this.fill = null; this.clock = 0; this.stats.area = best; } }).catch((e) => console.warn('[shops] no light list', best, e)); }
    if (this.file && !this.fill && Math.floor(minutes) + 1 !== this.clock) { // once a minute of the game: has a shop closed?
      this.clock = Math.floor(minutes) + 1; const f = this.file, level = levelsAt(f.rects, minutes, new Float32Array(f.rects.length));
      if (this.shown?.file !== f || level.some((v, i) => v !== this.shown!.level[i])) { this.fill = new ShopFiller(f, heightAt, level, this.next); this.stats.frames = this.stats.fillMs = 0; }
    }
    if (this.fill) {
      const F = this.fill, t0 = performance.now(), ms = this.budget * (this.shown ? 1 : 8), done = F.step(() => performance.now() - t0 >= ms); this.stats.frames++; this.stats.fillMs += performance.now() - t0;
      if (done) { [this.data, this.next] = [this.next, this.data]; (this.t.image as { data: Uint32Array }).data = this.data; this.t.needsUpdate = true; const L = F.f.lists; this.grid.value.set(L.ox, L.oz, L.nx, L.nz); this.more.value.y = F.cells; this.more.value.z = F.rest; this.shown = { file: F.f, level: F.level }; this.fill = null; this.showing = this.stats.area; this.stats.fills++; this.stats.lights = F.level.length; this.stats.burning = F.level.filter((v) => v === 1).length; }
    }
    const box = this.shown && this.enabled ? AREAS[this.showing] : null; if (box) cover.value.set(box[0], box[2], box[1], box[3]); else cover.value.set(1, 1, 0, 0);
    this.more.value.x = this.ready ? (on * this.gain) / LUX : 0;
  }
}
