/**
 * three.js mesh for the shared rock dove (pigeon.ts): one BufferGeometry with vertex colours, the 'stand' pose as the base
 * and 'peck', 'preen' and 'flap' as morph targets (same topology), for sim and gameplay flocks. Drive idles with
 * mesh.morphTargetInfluences = [peck, preen, flap] (0..1), e.g. a peck cycle as sin^2, a preen hold, a flap on take-off.
 * Use an InstancedMesh per flock for crowds; the material is a plain MeshStandardMaterial with vertexColors.
 */
import * as THREE from 'three/webgpu';
import { pigeonGeometry } from './pigeon';

export const PIGEON_MORPHS = ['peck', 'preen', 'flap'] as const;

export function pigeonBufferGeometry(detail: 'high' | 'low' = 'high'): THREE.BufferGeometry {
  const base = pigeonGeometry('stand', detail), geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(base.positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(base.normals, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(base.colors, 3));
  geo.setIndex(base.indices);
  geo.morphAttributes.position = PIGEON_MORPHS.map((p) => new THREE.Float32BufferAttribute(pigeonGeometry(p, detail).positions, 3));
  geo.morphAttributes.normal = PIGEON_MORPHS.map((p) => new THREE.Float32BufferAttribute(pigeonGeometry(p, detail).normals, 3));
  geo.computeBoundingSphere();
  return geo;
}

export function createPigeon(detail: 'high' | 'low' = 'high'): THREE.Mesh {
  const mesh = new THREE.Mesh(pigeonBufferGeometry(detail), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }));
  mesh.morphTargetInfluences = [0, 0, 0];
  mesh.name = 'pigeon';
  return mesh;
}
