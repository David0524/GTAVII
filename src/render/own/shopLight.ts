/**
 * Shop windows and signs as real lights (docs/engine/STEP2.md): every lit surface looks up its 4 m cell, works out the six strongest glowing rectangles
 * exactly and takes the others from the cell's four corners. Added in baked light's light node, so houses, street, cars and people all have it.
 * The baked light then leaves out what windows and signs give directly (`shopsDirect = 0`) and keeps what they bounce.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as THREE from 'three/webgpu';
import { texture, vec3, wgslFn } from 'three/tsl';
import { frameUniform } from '../frameUniform';
import { SHOP_H, SHOP_W, fillShops, readShopFile, type ShopFile } from './shopFile';
import { SHOP_LIT, SHOP_PARTS } from './shopWgsl';

type N = any;
/** lux of one unit of the game's light: its street lamps give 170 / 69 under the head, the light list says 30 lux */
export const LUX = 30 / (170 / 69);
/** One texture of whole numbers for all of it: car paint has 15 textures already, and 16 is what every card can. Fixed size, so that a new area only fills it again:
 *  4 texels a rectangle, then one a cell (six numbers of 16 bits, and its block), then 6 a block (a direction each, its four corners as rgb9e5) */
const W = SHOP_W, H = SHOP_H;
/** areas with a light list: x0, x1, z0, z1 */
const AREAS: Record<string, [number, number, number, number]> = { fifth_w23: [-300, 60, -130, 40], w42nd: [-1004, -560, -1600, -1480], times_square: [-720, -520, -2052, -1600] };

const lit = wgslFn(SHOP_LIT, SHOP_PARTS.map((s) => wgslFn(s)) as any);

let live: ShopLight | null = null;
export const hasShopLight = () => live !== null;
/** what the windows and signs round P give a surface with normal n, in the game's units */
export const shopIrradiance = (P: N, n: N): N => (live ? live.at(P, n) : vec3(0));

export class ShopLight {
  private data = new Uint32Array(W * H * 4); private t = new THREE.DataTexture(this.data, W, H, THREE.RGBAIntegerFormat, THREE.UnsignedIntType);
  private grid: N = frameUniform(new THREE.Vector4(0, 0, 0, 0)); private more: N = frameUniform(new THREE.Vector4(0, 0, 0, 0));
  private area = ''; private file: ShopFile | null = null; private asked = '';
  /** 1: as bright as the list says beside the street lamps */ gain = 1;
  readonly mb = (W * H * 16) / 1048576;
  constructor(private base: string) { live = this; this.t.internalFormat = 'RGBA32UI'; this.t.minFilter = this.t.magFilter = THREE.NearestFilter; this.t.needsUpdate = true; this.t.name = 'own:shops'; }
  at(P: N, n: N): N { return (lit as N)({ t: texture(this.t), P, n, grid: this.grid, more: this.more }); }
  get ready() { return this.file !== null; }
  get name() { return this.area; }
  private take(name: string, f: ShopFile) {
    const at = fillShops(f, this.data); if (!at) { console.warn('[shops] too large:', name); return; }
    this.grid.value.set(f.ox, f.oz, f.nx, f.nz); this.more.value.y = at.cells; this.more.value.z = at.rest; this.t.needsUpdate = true; this.file = f; this.area = name;
  }
  /** `on`: 0..1, how far the shops are lit */
  update(x: number, z: number, on: number) {
    let best = '', bd = 120; for (const [name, [x0, x1, z0, z1]] of Object.entries(AREAS)) { const d = Math.max(x0 - x, x - x1, z0 - z, z - z1, 0); if (d < bd) { bd = d; best = name; } }
    if (best && best !== this.asked) { this.asked = best; void fetch(`${this.base}lights/${best}.bin`).then(async (r) => { if (!r.ok) throw new Error(String(r.status)); const f = readShopFile(await r.arrayBuffer()); if (this.asked === best) this.take(best, f); }).catch((e) => console.warn('[shops] no light list', best, e)); }
    this.more.value.x = this.file ? (on * this.gain) / LUX : 0;
  }
}
