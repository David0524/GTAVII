/**
 * The rooms' surface maps as the shader reads them, compressed where the card can (desktop: BC7 colour, BC5 normal, BC5 AO and
 * roughness, a third of the memory of the RGBA8 pair), else the RGBA8 pair of surfaceTextures.ts. material.ts asks for
 * roomColour() and roomDetail() and never sees which.
 * On when useCompressedRooms(renderer) ran before the material was built (main.ts and test/testScene.ts, before createInteriors).
 * Off: ?roombc=0
 */
import * as THREE from 'three/webgpu';
import { texture, vec4 } from 'three/tsl';
import { encodeBC5, encodeBC7 } from '../../render/bcEncode';
import type { RoomMap, SlotBlocks } from './surfacePack';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
type Arrays = Record<RoomMap, THREE.CompressedArrayTexture>;

const MAPS: RoomMap[] = ['albedo', 'relief', 'wear'];
let on = false, renderer: { initTexture(t: THREE.Texture): void } | null = null;
const made: { map: RoomMap; node: { value: THREE.Texture } }[] = [];
const stand = {} as Arrays; // 4 x 4 grey layers until the first files are in
let layers = 1;
/** how many slots there are (before the material is built) */
export function setRoomLayers(n: number) { layers = n; }
let shown: Arrays | null = null;

/** Turns compression on if this renderer's card has both formats. Off: ?roombc=0 */
export function useCompressedRooms(r: unknown): boolean {
  const R = r as { hasFeature?(n: string): boolean; initTexture?(t: THREE.Texture): void; backend?: { isWebGPUBackend?: boolean; gl?: WebGL2RenderingContext } };
  if (typeof location !== 'undefined' && /[?&]roombc=0/.test(location.search)) return (on = false);
  const gl = R.backend?.gl; // WebGL lists its two extensions apart; WebGPU has one feature for all BC formats
  on = !!R.initTexture && (gl ? !!gl.getExtension('EXT_texture_compression_bptc') && !!gl.getExtension('EXT_texture_compression_rgtc') : !!R.hasFeature?.('texture-compression-bc'));
  if (on) renderer = R as never;
  return on;
}
export const roomsCompressed = () => on;
/** the arrays on show (tests, memory table) */
export const roomsShown = () => shown;

export function blockArray(size: number, layers: number, map: RoomMap): THREE.CompressedArrayTexture {
  const mips: { data: Uint8Array; width: number; height: number }[] = [];
  for (let s = size; ; s >>= 1) { const b = Math.max(1, s >> 2); mips.push({ data: new Uint8Array(b * b * 16 * layers), width: s, height: s }); if (s <= 1) break; }
  const t = new THREE.CompressedArrayTexture(mips as never, size, size, layers, map === 'albedo' ? THREE.RGBA_BPTC_Format : THREE.RED_GREEN_RGTC2_Format as never, THREE.UnsignedByteType);
  t.colorSpace = map === 'albedo' ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = false; t.anisotropy = 4;
  t.name = `interiors:${map}[${layers}]`; return t;
}
/** layer k of an array: its blocks go in and only it goes to the card; returns the bytes sent */
export function putBlocks(t: THREE.CompressedArrayTexture, k: number, mips: Uint8Array[]): number {
  let n = 0; mips.forEach((b, l) => { (t.mipmaps[l].data as unknown as Uint8Array).set(b, b.length * k); n += b.length; }); t.addLayerUpdate(k); t.needsUpdate = true; return n;
}

/** mid grey in every layer and level: a slot whose map has not come is grey, as in the plain arrays. Empty blocks are black (interiors 2, 25 Dec) */
export function fillGrey(t: THREE.CompressedArrayTexture, map: RoomMap) {
  const g = new Uint8Array(64).fill(128), b = map === 'albedo' ? encodeBC7(g, 4, 4) : encodeBC5(g, 4, 4);
  for (const m of t.mipmaps) { const d = m.data as unknown as Uint8Array; for (let i = 0; i < d.length; i += 16) d.set(b, i); }
}
/** a new set of arrays, filled out of sight and shown once complete; `grey`: it may be shown with slots missing */
export function roomSet(size: number, grey = false) {
  const a = Object.fromEntries(MAPS.map((m) => [m, blockArray(size, layers, m)])) as Arrays; if (grey) for (const m of MAPS) { fillGrey(a[m], m); a[m].needsUpdate = true; renderer!.initTexture(a[m]); } // up whole once: later only the layers that came are sent
  return {
    /** one map of one slot (one upload) */
    put(k: number, map: RoomMap, s: SlotBlocks) { const n = putBlocks(a[map], k, s.blocks[map]); renderer!.initTexture(a[map]); return n; },
    show() {
      const old = shown; shown = a; for (const m of made) m.node.value = a[m.map];
      for (const m of MAPS) { a[m].mipmaps = [] as never; old?.[m].dispose(); } // on the card now: the page's copies go
    },
  };
}
const read = (map: RoomMap, uv: N, layer: N): N => {
  if (!stand[map]) { const g = new Uint8Array(64).fill(128), t = stand[map] = blockArray(4, layers, map); for (let k = 0; k < layers; k++) for (const m of t.mipmaps) (m.data as unknown as Uint8Array).set(map === 'albedo' ? encodeBC7(g, 4, 4) : encodeBC5(g, 4, 4), k * 16); t.needsUpdate = true; }
  const node = texture((shown ?? stand)[map], uv).depth(layer); made.push({ map, node: node as unknown as { value: THREE.Texture } }); return node;
};
/** colour (linear rgb) of a slot; `plain`: the RGBA8 array */
export const roomColour = (plain: THREE.Texture, uv: N, layer: N): N => (on ? read('albedo', uv, layer) : texture(plain, uv).depth(layer)).rgb;
/** r, g: normal x and y; b: AO; a: roughness, all 0..1 */
export const roomDetail = (plain: THREE.Texture, uv: N, layer: N): N => { if (!on) return texture(plain, uv).depth(layer); const r = read('relief', uv, layer), w = read('wear', uv, layer); return vec4(r.r, r.g, w.r, w.g); };
