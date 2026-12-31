/**
 * A crowd template's shared vertices leave main memory once the card has them (perf: 27 MB on the High route); what is written every frame stays.
 * three calls onAfterRender for a mesh whose draw was put off too (its shader still being built): emptied then, before any upload, a body and everybody who wears it
 * would have stayed invisible for the whole game (integration, 31 Dec; hair went bald by it, render/releaseCpu.ts). So the array goes only when its own buffer is
 * on the card, and until then every draw asks again.
 */
import type * as THREE from 'three/webgpu';

type Backend = { has(o: object): boolean; get(o: object): { bufferGPU?: unknown; buffer?: unknown } };
export function freeShared(mesh: THREE.Mesh) {
  const none = mesh.onAfterRender;
  mesh.onAfterRender = (r) => {
    const g = mesh.geometry, B = (r as unknown as { backend?: Backend }).backend, all = [...new Set(Object.values(g.attributes).filter((a) => (a as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute).map((a) => (a as THREE.InterleavedBufferAttribute).data))].filter((d) => d.array.length);
    const up = all.filter((d) => { const e = B?.has(d) ? B.get(d) : null; return !!e && (e.bufferGPU ?? e.buffer) !== undefined; });
    // bounds stored before the positions go (engine: 18 Low crowd meshes had none, and a later raycast, Box3.setFromObject or cull would compute NaN from the empty array).
    // They are the template's rest-pose bounds: the instances are placed in the shader, which is why the mesh is never frustum-culled
    if (up.length) { if (!g.boundingBox) g.computeBoundingBox(); if (!g.boundingSphere) g.computeBoundingSphere(); }
    for (const d of up) (d as { array: ArrayLike<number> }).array = new Float32Array(0);
    if (up.length === all.length) mesh.onAfterRender = none;
  };
}
