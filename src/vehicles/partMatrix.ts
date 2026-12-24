import * as THREE from 'three/webgpu';

const _m = new THREE.Matrix4();
/**
 * Where `o` sits on the car `root`, written to `out` at `at`; all zeros (nothing drawn) while it or a holder is hidden.
 * LOD levels hide and show with distance and do not count.
 */
export function partMatrix(o: THREE.Object3D, root: THREE.Object3D, out: Float32Array, at: number) {
  _m.identity();
  for (let p: THREE.Object3D | null = o; p && p !== root; p = p.parent) {
    if (!p.visible && !(p.parent as THREE.LOD | null)?.isLOD) { out.fill(0, at, at + 16); return; }
    if (p.matrixAutoUpdate) p.updateMatrix();
    _m.premultiply(p.matrix);
  }
  _m.toArray(out, at);
}
