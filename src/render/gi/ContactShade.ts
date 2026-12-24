/**
 * Contact shade: the sky a car or a person hides from the ground right under them. The bake holds only what stands still,
 * so without this movers float under cloud and at night, when nothing casts a hard shadow. One instanced draw of soft
 * dark quads on the ground, nearest movers only; no texture, no extra pass. (Ultra's GTAO finds some of this by itself.)
 */
import { shadeInHaze } from '../additive';
import * as THREE from 'three/webgpu';
import { float, smoothstep, uv, varying, attribute } from 'three/tsl';

type N = any; // eslint-disable-line @typescript-eslint/no-explicit-any
export interface Mover { x: number; y: number; z: number; yaw?: number }
const CAP = 160, FAR = 48;
/** how much of the ground's light is gone under the middle, and the soft edge outside the outline (m) */
// (a standing pose keeps the feet some 10 cm off the root: a person's shade is wide and soft enough not to show it)
const CAR = { k: 0.8, edge: 0.35 }, PERSON = { k: 0.42, half: 0.2, edge: 0.45 };

export class ContactShade {
  readonly mesh: THREE.InstancedMesh;
  /** set by picture boards for cars and people they place themselves */
  staged: (Mover & { vclass?: string })[] = [];
  private shape = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 3), 3).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute;
  private n = 0; private cam = new THREE.Vector3(); private m = new THREE.Matrix4();
  constructor() {
    const g = new THREE.PlaneGeometry(2, 2); g.rotateX(-Math.PI / 2); g.setAttribute('shape', this.shape);
    const mat = shadeInHaze(new THREE.MeshBasicNodeMaterial({ color: 0x000000, transparent: true, depthWrite: false, fog: false }));
    mat.polygonOffset = true; mat.polygonOffsetFactor = -2; mat.polygonOffsetUnits = -2;
    // shape: where the soft edge starts across and along (0..1 of the half size), and the strength
    const s: N = varying(attribute('shape', 'vec3') as N), p: N = (uv() as N).mul(2).sub(1).abs(), side = (v: N, from: N): N => (float(1) as N).sub((smoothstep as N)(from, 1, v));
    mat.opacityNode = side(p.x, s.x).mul(side(p.y, s.y)).mul(s.z);
    this.mesh = new THREE.InstancedMesh(g, mat, CAP); this.mesh.name = 'contact-shade'; this.mesh.frustumCulled = false; this.mesh.count = 0; this.mesh.renderOrder = 1;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  }
  begin(camera: THREE.Camera) { this.n = 0; this.cam.setFromMatrixPosition(camera.matrixWorld); }
  /** `len` runs along the car's own z */
  car(c: Mover, len: number, wid: number) { this.add(c, wid / 2 + CAR.edge, len / 2 + CAR.edge, (wid / 2 - CAR.edge) / (wid / 2 + CAR.edge), (len / 2 - CAR.edge) / (len / 2 + CAR.edge), CAR.k); }
  person(c: Mover) { const h = PERSON.half + PERSON.edge; this.add(c, h, h, 0, 0, PERSON.k); }
  private add(c: Mover, hx: number, hz: number, ex: number, ez: number, k: number) {
    const d = Math.hypot(c.x - this.cam.x, c.y - this.cam.y, c.z - this.cam.z); if (d > FAR || this.n >= CAP) return;
    const s = Math.sin(c.yaw ?? 0), q = Math.cos(c.yaw ?? 0), i = this.n++;
    this.m.set(q * hx, 0, s * hz, c.x, 0, 1, 0, c.y + 0.012, -s * hx, 0, q * hz, c.z, 0, 0, 0, 1); this.mesh.setMatrixAt(i, this.m);
    this.shape.setXYZ(i, ex, ez, k * Math.min(1, (FAR - d) / 12)); // fades out with distance: no pop
  }
  end() { this.mesh.count = this.n; this.mesh.visible = this.n > 0; if (this.n) { this.mesh.instanceMatrix.needsUpdate = true; this.shape.needsUpdate = true; } }
}
