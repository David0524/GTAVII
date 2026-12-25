/**
 * Pieces a scene puts on the sidewalk and takes away again (dominoes, a block of ice, an opened hydrant, a cracked flowerpot, a bundle of papers, or
 * any piece of street furniture): `place(name, x, z, yaw)` answers with the function that removes it. A model is built once and kept.
 * The first piece of a kind may still have to compile its material: put it down while the camera looks elsewhere, or a second before it is needed.
 */
import * as THREE from 'three/webgpu';
import { heightAt, CURB_HEIGHT } from '../../shared/terrain';
import { Kit, frame, type MatKey } from '../exteriors/kit';

type KitArrays = ReturnType<Kit['finish']>;
type Build = (k: Kit, lod: 0 | 1 | 2, seed?: number) => void;
export class PlacedPieces {
  readonly root = new THREE.Group();
  private readonly models = new Map<string, [MatKey, THREE.BufferGeometry][]>();
  constructor(private readonly builders: Record<string, Build>, private readonly material: (key: MatKey) => Promise<THREE.Material>, private readonly lod: 0 | 1 | 2) { this.root.name = 'placedPieces'; }
  /** the names `place` knows */
  get names(): string[] { return Object.keys(this.builders); }
  place(name: string, x: number, z: number, yaw = 0, seed = 0): () => void {
    const model = this.model(name, seed), group = new THREE.Group(); let gone = false;
    group.name = `placed.${name}`; group.position.set(x, heightAt(x, z) + CURB_HEIGHT, z); group.rotation.y = yaw; this.root.add(group);
    for (const [key, geometry] of model) void this.material(key).then((mat) => {
      if (gone) return; const m = new THREE.InstancedMesh(geometry, mat, 1); m.setMatrixAt(0, new THREE.Matrix4()); m.receiveShadow = true;
      m.castShadow = !mat.transparent && !['glass', 'clearglass', 'globe', 'papers', 'propsigns', 'shadow'].includes(key); m.name = `placed.${name}.${key}`; group.add(m);
    }).catch((e) => console.warn(`[placed] ${name}: material ${key}`, e));
    return () => { if (gone) return; gone = true; group.removeFromParent(); for (const m of group.children) (m as THREE.InstancedMesh).dispose(); group.clear(); };
  }
  private model(name: string, seed: number): [MatKey, THREE.BufferGeometry][] {
    const id = `${name}.${seed}`, had = this.models.get(id); if (had) return had;
    const build = this.builders[name]; if (!build) throw new Error(`no street piece called ${name}; known: ${this.names.join(', ')}`);
    const k = new Kit(); k.f = frame(0, 0, 0, 1, 0, 0, 1); build(k, this.lod, seed);
    const parts = (Object.entries(k.finish()) as [MatKey, NonNullable<KitArrays[MatKey]>][]).map(([key, a]): [MatKey, THREE.BufferGeometry] => {
      const g = new THREE.BufferGeometry(); for (const [n, d, size] of [['position', a.position, 3], ['normal', a.normal, 3], ['uv', a.uv, 2], ['color', a.color, 3]] as const) g.setAttribute(n, new THREE.BufferAttribute(d, size));
      g.setIndex(new THREE.BufferAttribute(a.index, 1)); g.computeBoundingSphere(); return [key, g]; });
    this.models.set(id, parts); return parts;
  }
}
