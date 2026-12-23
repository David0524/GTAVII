/**
 * WebGPU allows only `maxVertexBuffers` (8 on effectively every adapter) vertex buffers per pipeline, and three binds
 * every non-interleaved BufferAttribute as its own buffer. A mesh over the limit fails pipeline validation and simply
 * isn't drawn. WebGL2 has no such limit, so it renders fine there (and in our WebGL2 smoke shots).
 *
 * That was the playtest's "floating heads" (2026-12-03): character bodies (11 attributes), crowd LODs (11 + 4 instanced)
 * and the richer garments (up to 10) vanished on desktop WebGPU while the heads (7) drew.
 *
 * Fix, engine-wide: just before a geometry's first draw, if it uses more buffers than the device allows, interleave its
 * plain Float32 per-vertex attributes into one buffer (integer attributes such as skinIndex, and instanced and already
 * interleaved ones, are left as they are, so code that updates them keeps working). Values and names are unchanged, so
 * the shaders don't change. Done once per geometry, before any pipeline is built for it.
 */
import * as THREE from 'three/webgpu';

const PACKED = '__vbPacked';

/** Number of vertex buffers `geo` binds (interleaved attributes share theirs). */
export function vertexBufferCount(geo: THREE.BufferGeometry): number {
  const seen = new Set<unknown>();
  for (const a of Object.values(geo.attributes)) seen.add((a as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute ? (a as THREE.InterleavedBufferAttribute).data : a);
  return seen.size;
}

const tight = (done: unknown, max: number) => typeof done === 'number' && done <= max;

/** Buffers an object binds beyond its geometry's: an InstancedMesh its matrices, its colours and, where a pass writes
 *  velocity (Ultra), last frame's matrices. (23 Dec: 9 buffers on Ultra, pipeline refused.) */
export function objectVertexBuffers(o: THREE.Object3D, velocity: boolean): number {
  const im = o as THREE.InstancedMesh;
  return im.isInstancedMesh ? 1 + (im.instanceColor ? 1 : 0) + (velocity ? 1 : 0) : 0;
}

/** Interleave the plain Float32 per-vertex attributes of `geo` when it binds more than `max` buffers. Returns true if changed. */
export function packVertexBuffers(geo: THREE.BufferGeometry, max = 8): boolean {
  const ud = geo.userData as Record<string, unknown>;
  if (tight(ud[PACKED], max)) return false; // already checked against a limit at least this tight
  ud[PACKED] = max;
  if (vertexBufferCount(geo) <= max) return false;
  const names: string[] = [];
  let stride = 0, count = -1;
  for (const [name, a] of Object.entries(geo.attributes)) {
    const ba = a as THREE.BufferAttribute;
    if ((a as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute || (a as THREE.InstancedBufferAttribute).isInstancedBufferAttribute) continue;
    if (!(ba.array instanceof Float32Array) || ba.normalized) continue;
    if (ba.usage !== THREE.StaticDrawUsage) continue; // something rewrites it: keep its own buffer
    if (count >= 0 && ba.count !== count) continue;
    count = ba.count; names.push(name); stride += ba.itemSize;
  }
  if (names.length < 2) return false;
  const data = new Float32Array(stride * count);
  const ib = new THREE.InterleavedBuffer(data, stride);
  let off = 0;
  for (const name of names) {
    const ba = geo.attributes[name] as THREE.BufferAttribute, n = ba.itemSize, src = ba.array as Float32Array;
    for (let i = 0; i < count; i++) for (let k = 0; k < n; k++) data[i * stride + off + k] = src[i * n + k];
    geo.setAttribute(name, new THREE.InterleavedBufferAttribute(ib, n, off, false));
    off += n;
  }
  return true;
}

/** Install the guard on the renderer (both backends). Returns a stats object. */
export function installVertexBufferGuard(renderer: THREE.WebGPURenderer, velocity = false) {
  const stats = { packed: 0, max: 8 };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const backend = renderer.backend as any;
  // WebGL2 has no such limit, but packing there too keeps both backends drawing the same geometry, so the WebGL2
  // smoke shots exercise what WebGPU gets
  stats.max = Math.min(8, backend.device?.limits?.maxVertexBuffers ?? 8);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const r = renderer as any;
  // Wrap renderObject itself, not setRenderObjectFunction: the post pipeline resets that hook to null while it draws
  // the scene pass, and the shadow pass installs its own; both end in renderer.renderObject.
  const orig = r.renderObject.bind(r);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  r.renderObject = (object: THREE.Object3D, scene: THREE.Scene, camera: THREE.Camera, geometry: THREE.BufferGeometry, ...rest: any[]) => {
    const max = stats.max - objectVertexBuffers(object, velocity);
    if (geometry && !tight((geometry.userData as Record<string, unknown>)[PACKED], max) && packVertexBuffers(geometry, max)) {
      stats.packed++;
      if (stats.packed <= 3) console.info(`[render] interleaved a ${object.name || object.type} geometry to fit ${max} vertex buffers`);
    }
    return orig(object, scene, camera, geometry, ...rest);
  };
  return stats;
}
