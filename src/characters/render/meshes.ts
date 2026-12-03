import * as THREE from 'three/webgpu';
import type { GeoArrays } from '../build/MeshBuilder';
import { characterMaterial, hairMaterial } from './materials';

export function toGeometry(g: GeoArrays): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(g.position, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(g.normal, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(g.uv, 2));
  geo.setAttribute('uv1', new THREE.BufferAttribute(g.uv1, 3));
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(g.skinIndex, 4));
  geo.setAttribute('skinWeight', new THREE.BufferAttribute(g.skinWeight, 4));
  geo.setAttribute('cA', new THREE.BufferAttribute(g.cA, 3));
  geo.setAttribute('cB', new THREE.BufferAttribute(g.cB, 3));
  geo.setAttribute('m0', new THREE.BufferAttribute(g.m0, 4));
  geo.setAttribute('m1', new THREE.BufferAttribute(g.m1, 4));
  geo.setAttribute('slot', new THREE.BufferAttribute(g.slot, 1));
  geo.setIndex(new THREE.BufferAttribute(g.vertexCount < 65536 ? Uint16Array.from(g.index) : g.index, 1));
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Per-vertex strand direction for hair (the `tangent` attribute, skinned with the mesh; hairLighting.ts reads it):
 * dP/dv from each triangle's inverse uv Jacobian (uv.y runs root → tip on cards), area-weighted onto its vertices.
 * Smooth along a card, unlike screen-space derivatives, which are constant per triangle (faceted highlights).
 */
export function strandTangents(pos: ArrayLike<number>, uv: ArrayLike<number>, index: ArrayLike<number>, n: number): Float32Array {
  const T = new Float32Array(n * 4);
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2];
    const e1 = [0, 1, 2].map((k) => pos[b * 3 + k] - pos[a * 3 + k]), e2 = [0, 1, 2].map((k) => pos[c * 3 + k] - pos[a * 3 + k]);
    const du1 = uv[b * 2] - uv[a * 2], dv1 = uv[b * 2 + 1] - uv[a * 2 + 1], du2 = uv[c * 2] - uv[a * 2], dv2 = uv[c * 2 + 1] - uv[a * 2 + 1];
    const det = du1 * dv2 - du2 * dv1;
    if (Math.abs(det) < 1e-12) continue;
    // dP/dv = (du1·e2 − du2·e1) / det; weighting by |det| keeps the area weighting (|dP/dv|·|det| ~ area)
    const s = Math.sign(det);
    for (const v of [a, b, c]) for (let k = 0; k < 3; k++) T[v * 4 + k] += (du1 * e2[k] - du2 * e1[k]) * s;
  }
  for (let v = 0; v < n; v++) { const l = Math.hypot(T[v * 4], T[v * 4 + 1], T[v * 4 + 2]) || 1; T[v * 4] /= l; T[v * 4 + 1] /= l; T[v * 4 + 2] /= l; T[v * 4 + 3] = 1; }
  return T;
}

/**
 * WebGPU allows 8 vertex buffers per pipeline by default (WebGL 16). Our character meshes carry up to 12 attributes
 * (position, normal, uv, uv1, skin index/weight, cA, cB, m0, m1, slot, tangent, ...), each its own buffer, so on
 * WebGPU the body, garment and hair pipelines failed to create and only the heads (8 attributes) drew: the playtest's
 * "floating heads". This interleaves every float attribute into one buffer (integer ones, the skin indices, stay
 * separate), leaving 2-3 vertex buffers whatever the attribute count. Values and names are unchanged; attributes
 * become InterleavedBufferAttributes (getX/setXYZ and needsUpdate work as before; read `.array` before packing).
 */
export function packVertexBuffers(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  if ((geo.userData as { packed?: boolean }).packed) return geo;
  const names = Object.keys(geo.attributes).filter((n) => {
    const a = geo.attributes[n] as THREE.BufferAttribute;
    return !(a as unknown as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute && a.array instanceof Float32Array && !(a as unknown as { isInstancedBufferAttribute?: boolean }).isInstancedBufferAttribute;
  });
  if (names.length < 2) return geo;
  const n = geo.attributes[names[0]].count;
  if (names.some((k) => geo.attributes[k].count !== n)) return geo;
  const stride = names.reduce((t, k) => t + geo.attributes[k].itemSize, 0);
  const data = new Float32Array(n * stride);
  let off = 0;
  const ib = new THREE.InterleavedBuffer(data, stride);
  for (const k of names) {
    const a = geo.attributes[k] as THREE.BufferAttribute, sz = a.itemSize, src = a.array as Float32Array;
    for (let v = 0; v < n; v++) for (let c = 0; c < sz; c++) data[v * stride + off + c] = src[v * sz + c];
    geo.setAttribute(k, new THREE.InterleavedBufferAttribute(ib, sz, off, a.normalized));
    off += sz;
  }
  (geo.userData as { packed?: boolean }).packed = true;
  return geo;
}

/** The ≤ 2 draw calls of a character: main (skin + clothes + accessories) and hair. */
export function createSkinnedMeshes(main: GeoArrays, hair: GeoArrays | null, skeleton: THREE.Skeleton, rootBone: THREE.Bone) {
  const m = new THREE.SkinnedMesh(toGeometry(main), characterMaterial());
  m.add(rootBone);
  m.bind(skeleton);
  m.frustumCulled = false; // bounds follow the animated skeleton; culled by the owner instead
  m.castShadow = true; m.receiveShadow = true;
  const h = hair ? hairSkinnedMesh(hair, skeleton, m.bindMatrix) : null;
  return { main: m, hair: h };
}

/** Our hair as its own draw, bound to the body's skeleton (a second hair LOD shares the skeleton: Character.hairNear). */
export function hairSkinnedMesh(hair: GeoArrays, skeleton: THREE.Skeleton, bindMatrix: THREE.Matrix4) {
  const hg = toGeometry(hair);
  hg.setAttribute('tangent', new THREE.BufferAttribute(strandTangents(hair.position, hair.uv, hair.index, hair.vertexCount), 4));
  const h = new THREE.SkinnedMesh(hg, hairMaterial());
  h.bind(skeleton, bindMatrix);
  h.frustumCulled = false; h.castShadow = true;
  return h;
}
