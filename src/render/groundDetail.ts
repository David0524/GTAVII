/**
 * The street ground's detail layers (streets, 2026-12-24): ONE texture array for asphalt, concrete, Belgian block, cracks and
 * noise, in place of three arrays (color, normal, ORM) and four procedural noises a pixel. Built by tools/streets/groundTextures.py.
 *   surface layers: r brightness relative to its surroundings (0.5 = same), g/b normal x/y, a height
 *   FEATURES: r crack network, g long cracks, b spots, a the slope of the cracks' walls toward the south-southwest     NOISE: four independent fields, mean 0.5
 * The slow part is taken out of the surfaces, so nothing larger than a stone can repeat on the tile grid.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as THREE from 'three/webgpu';
import { texture, uniform } from 'three/tsl';
import { assembleArray } from './MaterialLibrary';
import { loadTexture, type QualityName } from './Textures';

export const GROUND_LAYERS = ['0_asphalt_open', '1_asphalt_tight', '2_concrete', '3_belgian_block', '4_features', '5_noise', '6_asphalt_polished'];
export const ASPHALT_OPEN = 0, ASPHALT_TIGHT = 1, CONCRETE = 2, BLOCK = 3, FEATURES = 4, NOISE = 5, POLISHED = 6;
/** meters a repeat, by surface layer */
export const LAYER_TILE = [2, 2, 1.25, 2.35, 1, 1, 2.2]; // both asphalts alike: the ground chooses between them within one read

export function groundDetail(lite = false) {
  const data = new Uint8Array(4 * GROUND_LAYERS.length).fill(128); for (const l of [FEATURES]) data.fill(0, l * 4, l * 4 + 4);
  const blank = new THREE.DataArrayTexture(data, 1, 1, GROUND_LAYERS.length); blank.needsUpdate = true; blank.name = 'groundDetail:blank';
  const made: { value: THREE.Texture }[] = [], ready = uniform(0); let have: THREE.Texture = blank;
  return {
    ready,
    sample(uvNode: any, layer: any): any { const t = (texture(have, uvNode) as any).depth(layer); made.push(t); return t; },
    async load(renderer: THREE.Renderer, quality: QualityName) {
      const layers = await Promise.all(GROUND_LAYERS.map((id) => loadTexture(renderer, `textures/streets/${id}`, { quality, upload: false })));
      const a = assembleArray(layers); a.colorSpace = THREE.NoColorSpace; a.name = `groundDetail[${layers.length}]`; a.anisotropy = lite ? 1 : quality === 'low' ? 2 : 8; // each step doubles every read of it
      if (!(typeof location !== 'undefined' && location.search.includes('keepcpu'))) {
        a.onUpdate = () => { (a as THREE.CompressedTexture).mipmaps = [] as never; a.onUpdate = null; };
        for (const t of layers) { (t as THREE.CompressedTexture).mipmaps = [] as never; t.dispose(); }
      }
      have = a; for (const n of made) n.value = a;
      ready.value = 1; return a;
    },
  };
}
