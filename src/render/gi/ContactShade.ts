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
const CAP = 640, FAR = 48;
/** wheels: how far they are told apart, half their footprint and how dark it is right under them */
const WHEEL = { far: 26, wide: 0.17, long: 0.3, k: 0.75 };
/** how much of the ground's light is gone under the middle, and the soft edge outside the outline (m) */
// A person: deep under and just around the shoes (they stand some 0.4 m apart), gone at 0.75 m. The wide even patch before was too weak to see:
// people floated under cloud. In the sun the sky is a small part of the light and the hard shadow does the work: a quarter
const CAR = { k: 0.8, edge: 0.35 }, PERSON = { core: 0.6, coreR2: 0.1, wide: 0.14, wideR2: 0.25, half: 0.8, inSun: 0.25 }, RAYS = 4;

export class ContactShade {
  readonly mesh: THREE.InstancedMesh;
  /** set by picture boards for cars and people they place themselves */
  staged: (Mover & { vclass?: string })[] = [];
  private shape = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 3), 3).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute;
  /** engine: is this spot in direct sun (asked for at most RAYS people a frame, each again every second) */
  sunAt: ((x: number, y: number, z: number) => boolean) | null = null;
  private suns = new Map<number, { sun: number; want: number; at: number; seen: number }>(); private rays = 0; private now = 0;
  private n = 0; private cam = new THREE.Vector3(); private m = new THREE.Matrix4();
  constructor() {
    const g = new THREE.PlaneGeometry(2, 2); g.rotateX(-Math.PI / 2); g.setAttribute('shape', this.shape);
    const mat = shadeInHaze(new THREE.MeshBasicNodeMaterial({ color: 0x000000, transparent: true, depthWrite: false, fog: false }));
    mat.polygonOffset = true; mat.polygonOffsetFactor = -2; mat.polygonOffsetUnits = -2;
    // shape: where the soft edge starts across and along (0..1 of the half size), and the strength
    const s: N = varying(attribute('shape', 'vec3') as N), p: N = (uv() as N).mul(2).sub(1).abs(), side = (v: N, from: N): N => (float(1) as N).sub((smoothstep as N)(from, 1, v));
    // a person's shape starts at -1: round, two soft lobes
    const d2: N = p.dot(p).mul(PERSON.half * PERSON.half), man: N = d2.div(-PERSON.coreR2).exp().mul(PERSON.core).add(d2.div(-PERSON.wideR2).exp().mul(PERSON.wide)).mul(side(p.length(), 0.7));
    mat.opacityNode = s.x.lessThan(-0.5).select(man, side(p.x, s.x).mul(side(p.y, s.y))).mul(s.z);
    this.mesh = new THREE.InstancedMesh(g, mat, CAP); this.mesh.name = 'contact-shade'; this.mesh.frustumCulled = false; this.mesh.count = 0; this.mesh.renderOrder = 1;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  }
  begin(camera: THREE.Camera) { this.n = this.rays = 0; this.now = performance.now(); if (this.suns.size > 400) for (const [k, v] of this.suns) if (this.now - v.seen > 5000) this.suns.delete(k); this.cam.setFromMatrixPosition(camera.matrixWorld); this.blocks?.begin(this.cam.x, this.cam.z); }
  /** `len` runs along the car's own z */
  /** the own renderer's shop light takes the same people and cars (render/own/blocks.ts) */ blocks: { begin(x: number, z: number): void; add(c: Mover, long: number, wide: number, high: number, low?: number): void; end(): void } | null = null;
  car(c: Mover, len: number, wid: number) { this.blocks?.add(c, len, wid, len > 6.5 ? 2.6 : 1.35, 0.2); this.add(c, wid / 2 + CAR.edge, len / 2 + CAR.edge, (wid / 2 - CAR.edge) / (wid / 2 + CAR.edge), (len / 2 - CAR.edge) / (len / 2 + CAR.edge), CAR.k);
    if (Math.hypot(c.x - this.cam.x, c.z - this.cam.z) > WHEEL.far) return; const s = Math.sin(c.yaw ?? 0), q = Math.cos(c.yaw ?? 0), x = wid / 2 - 0.16, z = len * 0.31; // where the tire stands on the road
    for (const a of [-x, x]) for (const b of [-z, z]) this.add({ x: c.x + q * a + s * b, y: c.y + 0.003, z: c.z - s * a + q * b, yaw: c.yaw }, WHEEL.wide, WHEEL.long, 0.25, 0.35, WHEEL.k); }
  /** a thing on the sidewalk: half its width and length on the ground */
  thing(c: Mover, wide: number, long: number) { const e = 0.12 + 0.35 * Math.min(wide, long); this.add(c, wide + e, long + e, (wide - e * 0.5) / (wide + e), (long - e * 0.5) / (long + e), 0.62); }
  person(c: Mover, id = 0) { this.blocks?.add(c, 0.42, 0.42, 1.72); const h = PERSON.half; this.add(c, h, h, -1, 0, 1 - (1 - PERSON.inSun) * this.sun(c, id)); }
  /** 0 in the shade … 1 in the sun, eased as they walk over the edge */
  private sun(c: Mover, id: number): number {
    if (!this.sunAt || Math.hypot(c.x - this.cam.x, c.z - this.cam.z) > FAR) return 0;
    let v = this.suns.get(id); if (!v) this.suns.set(id, v = { sun: -1, want: 0, at: 0, seen: this.now });
    if (this.rays < RAYS && this.now - v.at > 1000) { this.rays++; v.at = this.now; v.want = this.sunAt(c.x, c.y + 2.2 /* over the head: not their own collider */, c.z) ? 1 : 0; }
    v.sun = v.sun < 0 ? v.want : v.sun + (v.want - v.sun) * Math.min(1, (this.now - v.seen) / 300); v.seen = this.now;
    return v.sun;
  }
  private add(c: Mover, hx: number, hz: number, ex: number, ez: number, k: number) {
    const d = Math.hypot(c.x - this.cam.x, c.y - this.cam.y, c.z - this.cam.z); if (d > FAR || this.n >= CAP) return;
    const s = Math.sin(c.yaw ?? 0), q = Math.cos(c.yaw ?? 0), i = this.n++;
    this.m.set(q * hx, 0, s * hz, c.x, 0, 1, 0, c.y + 0.012, -s * hx, 0, q * hz, c.z, 0, 0, 0, 1); this.mesh.setMatrixAt(i, this.m);
    this.shape.setXYZ(i, ex, ez, k * Math.min(1, (FAR - d) / 12)); // fades out with distance: no pop
  }
  end() { this.blocks?.end(); this.mesh.count = this.n; this.mesh.visible = this.n > 0; if (this.n) { this.mesh.instanceMatrix.needsUpdate = true; this.shape.needsUpdate = true; } }
}
