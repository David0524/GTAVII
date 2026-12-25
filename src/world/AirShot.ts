import * as THREE from 'three/webgpu';
/**
 * A cutscene that looks at the city from the air sees fronts at 100 to 300 m face on, where the street's far versions are flat slabs (the opening's first ten
 * seconds, down from the Met Life tower). For such a shot the fronts in the picture are drawn whole (ExteriorHeroes.fullIn): triangles only, no more draws.
 * It begins when the cutscene's camera stands higher than HIGH over the street and lasts to the next cut, also when a crane comes down to the sidewalk: a
 * change within the shot would show. High and Ultra only.
 */
const HIGH = 15, SPEED = 60; // m; m/s a crane never does, a cut always
export class AirShot {
  on = false; private readonly last = new THREE.Vector3(); private seen = false; private readonly F = new THREE.Frustum(); private readonly M = new THREE.Matrix4();
  /** each frame before the world's update; the view to draw whole, or null. `ground`: the street's height under the camera */
  view(cutscene: boolean, cam: THREE.PerspectiveCamera, ground: number, dt: number): THREE.Frustum | null {
    if (!cutscene) { this.on = this.seen = false; return null; }
    const p = cam.position, cut = !this.seen || p.distanceTo(this.last) > Math.max(4, SPEED * dt); this.last.copy(p); this.seen = true;
    if (cut) this.on = false; if (p.y - ground > HIGH) this.on = true; if (!this.on) return null;
    cam.updateMatrixWorld(); return this.F.setFromProjectionMatrix(this.M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), cam.coordinateSystem, cam.reversedDepth);
  }
}
