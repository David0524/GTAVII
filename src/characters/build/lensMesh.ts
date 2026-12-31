/**
 * Dark glasses one can guess the eyes through. In the body's one opaque material a lens is a dark plate; close up (lod 0) its triangles are
 * drawn by themselves instead: brown glass, darker at the top than at the bottom, over it the mirror picture of sky, street line and ground.
 * One small blended draw for whoever wears tinted glasses, on the body's own vertices and bones. ?platelens: as before
 */
import * as THREE from 'three/webgpu';
import { cameraWorldMatrix, float, mix, normalGeometry, normalView, positionViewDirection, smoothstep, vec3 } from 'three/tsl';
import { KIND } from './MeshBuilder';

let glass: THREE.MeshPhysicalNodeMaterial | null = null;
function lensGlass() {
  if (glass) return glass; const m = new THREE.MeshPhysicalNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.06, metalness: 0 });
  const N = normalView as any, V = positionViewDirection as any, ry = V.negate().reflect(N).transformDirection(cameraWorldMatrix).y, fr = float(1).sub(N.dot(V).abs().clamp(0, 1)).pow(4).mul(0.5).add(0.5);
  // the mirror picture, as a share of the light that falls here: sky, the pale line of the street, the ground
  const mirror = vec3(0.13, 0.15, 0.17).mul(smoothstep(0.02, 0.55, ry)).add(vec3(0.1, 0.095, 0.085).mul(smoothstep(-0.12, 0.0, ry)).mul(smoothstep(0.16, 0.03, ry))).mul(fr.mul(1.4));
  const down = smoothstep(-0.3, 0.3, (normalGeometry as any).y); // (a lens bulges: its normal tells how high on it one is)
  m.colorNode = vec3(0.05, 0.028, 0.014).add(mirror); m.opacityNode = mix(float(0.5), float(0.82), down).add(mirror.y.mul(1.1)).clamp(0, 0.96) as any;
  return (glass = m);
}
/** the lens triangles of a body's mesh as a mesh of their own (null: none); they leave the body's index */
export function lensMesh(body: THREE.SkinnedMesh): THREE.SkinnedMesh | null {
  if (typeof location !== 'undefined' && location.search.includes('platelens')) return null;
  const g = body.geometry, m1 = g.attributes.m1, ix = g.index; if (!m1 || !ix) return null; const own: number[] = [], rest: number[] = [];
  for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i), t = Math.round(m1.getX(a)) === KIND.lens ? own : rest; t.push(a, ix.getX(i + 1), ix.getX(i + 2)); }
  if (!own.length) return null;
  const A = ix.array.constructor as new (x: number[]) => Uint16Array; g.setIndex(new THREE.BufferAttribute(new A(rest), 1));
  const q = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'skinIndex', 'skinWeight']) q.setAttribute(k, g.attributes[k]); q.setIndex(new THREE.BufferAttribute(new A(own), 1)); q.boundingSphere = g.boundingSphere;
  const r = new THREE.SkinnedMesh(q, lensGlass()); r.name = 'lenses'; r.bind(body.skeleton, body.bindMatrix); r.frustumCulled = false; r.renderOrder = 2; return r;
}
