/**
 * One shadow-only caster for a group of meshes that differ only by material (PERF 9.4 High: a hero facade cast 12+
 * meshes into every cascade, a street prop up to 6). A solid material's shadow depends on its positions and side only,
 * so all the solid parts go into one position-only mesh per side on SHADOW_ONLY_LAYER, which only the shadow cameras
 * see. Cut-out materials (alphaTest: chain link, torn awnings) and ones that move their vertices keep casting for themselves.
 */
import * as THREE from 'three/webgpu';
import { SHADOW_ONLY_LAYER } from './warmup';

type M = THREE.Material & { positionNode?: unknown; castShadowPositionNode?: unknown; castShadowNode?: unknown; alphaTestNode?: unknown; maskNode?: unknown; alphaMap?: unknown; displacementMap?: unknown };
/** the shadow is the plain geometry's: solid, nothing cut out, nothing displaced */
export function solidCaster(mat: THREE.Material): boolean {
  const m = mat as M;
  return !m.transparent && !(m.alphaTest > 0) && !m.alphaTestNode && !m.alphaMap && !m.maskNode && !m.positionNode && !m.castShadowPositionNode && !m.castShadowNode && !m.displacementMap;
}

const mats = new Map<THREE.Side, THREE.Material>();
export function casterMaterial(side: THREE.Side): THREE.Material {
  let m = mats.get(side);
  if (!m) { m = new THREE.MeshBasicNodeMaterial({ side }); m.name = `shadow-caster-${side}`; mats.set(side, m); }
  return m;
}

/** the parts' positions in one indexed geometry */
export function mergePositions(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  let nv = 0, ni = 0;
  for (const g of parts) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(nv * 3), idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  let v = 0, k = 0;
  for (const g of parts) {
    const p = g.attributes.position; pos.set(p.array as Float32Array, v * 3);
    if (g.index) { const a = g.index.array; for (let i = 0; i < a.length; i++) idx[k++] = a[i] + v; } else for (let i = 0; i < p.count; i++) idx[k++] = i + v;
    v += p.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setIndex(new THREE.BufferAttribute(idx, 1));
  out.computeBoundingSphere(); out.computeBoundingBox();
  return out;
}

/** Turns off casting on the solid meshes among `meshes` and returns their merged casters, one per material side
 *  (`make` builds the mesh, e.g. an InstancedMesh). The caller adds them beside the originals.
 *  `both`: one caster, seen from both sides. For buildings: their walls are single sheets, and with only the far side of
 *  each drawn into the map, thin sun patches in the shape of the windows were left on the shaded street. */
export function mergeCasters<T extends THREE.Mesh>(meshes: THREE.Mesh[], make: (g: THREE.BufferGeometry, m: THREE.Material) => T, both = false): T[] {
  const bySide = new Map<THREE.Side, THREE.Mesh[]>();
  for (const m of meshes) {
    const mat = m.material as THREE.Material;
    if (!m.castShadow || !solidCaster(mat)) continue;
    const side = both ? THREE.DoubleSide : mat.shadowSide ?? mat.side; let a = bySide.get(side); if (!a) bySide.set(side, a = []); a.push(m);
  }
  const out: T[] = [];
  for (const [side, ms] of bySide) {
    const c = make(mergePositions(ms.map((m) => m.geometry)), casterMaterial(side));
    for (const m of ms) m.castShadow = false;
    c.castShadow = true; c.receiveShadow = false; c.layers.set(SHADOW_ONLY_LAYER);
    out.push(c);
  }
  return out;
}
