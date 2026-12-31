/**
 * Contact shade: the sky a car or a person hides from the ground right under them. The bake holds only what stands still,
 * so without this movers float under cloud and at night, when nothing casts a hard shadow. One instanced draw of soft
 * dark quads on the ground, nearest movers only; no texture, no extra pass. What is left of the draw goes to small things that stand still (bags, cans,
 * hydrants, post feet): the bake's points are a metre apart and miss them, and they looked pasted on (look critic, 2026-12-31). (Ultra's GTAO finds some of this by itself.)
 */
import { shadeInHaze } from '../additive';
import * as THREE from 'three/webgpu';
import { float, smoothstep, uv, varying, attribute } from 'three/tsl';

type N = any; // eslint-disable-line @typescript-eslint/no-explicit-any
export interface Mover { x: number; y: number; z: number; yaw?: number }
const CAP = 160, FAR = 48;
/** how much of the ground's light is gone under the middle, and the soft edge outside the outline (m) */
// A person: deep under and just around the shoes (they stand some 0.4 m apart), gone at 0.75 m. The wide even patch before was too weak to see:
// people floated under cloud. In the sun the sky is a small part of the light and the hard shadow does the work: a quarter
const CAR = { k: 0.8, edge: 0.35 }, PERSON = { core: 0.6, coreR2: 0.1, wide: 0.14, wideR2: 0.25, half: 0.8, inSun: 0.25 }, RAYS = 4;
/** a thing on the sidewalk: dark up to its foot, gone this far outside it (a share of its size, m at most); drawn within `far`, `most` at a time; asks for the sun every `every` ms */
const THING = { k: 0.75, soft: 0.9, most: 0.4, least: 0.12, far: 30, count: 90, every: 8000 };
/** heights (m): such a thing also hides sky from the ground farther out, weakly, over half its height (look critic, 2026-12-31). Posts and what isn't named: the rim alone */
const TALL: Record<string, number> = { trashcan: 0.9, trash: 1, bags: 0.6, cartons: 0.35, crates: 0.5, bundles: 0.3, stack: 1, mailbox: 1.3, callbox: 1.2, hydrant: 0.75, payphone: 2 }, WIDE = { k: 0.18, reach: 0.45, most: 0.6 };

const CELL = 34, cellOf = (x: number, z: number) => Math.floor(x / CELL) * 65536 + Math.floor(z / CELL);
const THING_ID = -1e6; // (people have ids above it)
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
    // ... and with a second number above 0 a disc, dark that far out
    //     (below -1: a rim that ends at that share of the quad, and a weak wide part beyond it)
    const r1: N = p.length(), end: N = s.x.negate().sub(1), rim: N = (float(1) as N).sub((smoothstep as N)(s.y, end.max(s.y.add(0.01)), r1)), far: N = (float(1) as N).sub((smoothstep as N)(s.y, 1, r1)).mul(WIDE.k / THING.k), disc: N = end.greaterThan(0.01).select(rim.add(rim.oneMinus().mul(far)), side(r1, s.y));
    mat.opacityNode = s.x.lessThan(-0.5).select(s.y.greaterThan(0.001).select(disc, man), side(p.x, s.x).mul(side(p.y, s.y))).mul(s.z);
    this.mesh = new THREE.InstancedMesh(g, mat, CAP); this.mesh.name = 'contact-shade'; this.mesh.frustumCulled = false; this.mesh.count = 0; this.mesh.renderOrder = 1;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  }
  private cells = new Map<number, number[]>(); // (thousands of things: only the nine cells round the camera are looked through)
  private things: { x: number; y: number; z: number; r: number; w: number; /** how far out the sidewalk goes on, found when first near */ room?: number }[] = []; private close: number[] = []; private askedAt = new THREE.Vector2(1e9, 1e9);
  /** what stands on the sidewalk: middle, foot radius, ground height. Call again when things are put out or taken in */
  setThings(list: readonly { x: number; z: number; r: number; kind?: string }[], ground: (x: number, z: number) => number) { this.things = list.filter((t) => t.kind !== 'newsstand' /* big enough for the bake */).map((t) => ({ x: t.x, y: ground(t.x, t.z), z: t.z, r: t.r, w: Math.min(WIDE.most, (TALL[t.kind ?? ''] ?? 0) * WIDE.reach) })); this.askedAt.set(1e9, 1e9); this.cells.clear(); this.things.forEach((t, i) => { const k = cellOf(t.x, t.z); const l = this.cells.get(k); if (l) l.push(i); else this.cells.set(k, [i]); }); for (const k of this.suns.keys()) if (k <= THING_ID) this.suns.delete(k); }
  /** after all movers: they come first when the draw is full */
  still() {
    if (Math.hypot(this.cam.x - this.askedAt.x, this.cam.z - this.askedAt.y) > 3) { // (nearest first, asked again every three metres)
      this.askedAt.set(this.cam.x, this.cam.z); const d = (i: number) => Math.hypot(this.things[i].x - this.cam.x, this.things[i].z - this.cam.z), l: number[] = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const i of this.cells.get(cellOf(this.cam.x + a * CELL, this.cam.z + b * CELL)) ?? []) if (d(i) < THING.far + 3) l.push(i);
      this.close = l.sort((a, b) => d(a) - d(b)).slice(0, THING.count);
    }
    for (const i of this.close) { const t = this.things[i], room = (t.room ??= this.roomAt(t)), e = Math.min(THING.most, room, Math.max(THING.least, t.r * THING.soft)), h = t.r + Math.max(e, Math.min(t.w, room)); this.add(t, h, h, t.w > e ? -1 - (t.r + e) / h : -1, Math.max(0.01, (t.r * 0.8) / h), THING.k * (1 - (1 - PERSON.inSun) * this.sun(t, THING_ID - i, THING.every)), THING.far); }
  }
  /** the drawn surface, for the curb: a flat shade that ran over its edge would hang above the road (main.ts surfaceAt) */
  surface: ((x: number, z: number) => number) | null = null;
  private roomAt(t: { x: number; y: number; z: number; r: number; w: number }): number {
    const f = this.surface; if (!f) return 1; const y = t.y; /* (asked in the middle it answers with the can's own top) */ let room = 1;
    for (let a = 0; a < 8; a++) for (let d = 0.05; d < Math.min(room, 0.65); d += 0.1) { const s = f(t.x + Math.cos(a * 0.7854) * (t.r + d), t.z + Math.sin(a * 0.7854) * (t.r + d)); if (Number.isFinite(s) && y - s > 0.07) { room = Math.max(0.05, d - 0.05); break; } }
    return room;
  }
  begin(camera: THREE.Camera) { this.n = this.rays = 0; this.now = performance.now(); if (this.suns.size > 400) for (const [k, v] of this.suns) if (this.now - v.seen > 5000) this.suns.delete(k); this.cam.setFromMatrixPosition(camera.matrixWorld); }
  /** `len` runs along the car's own z */
  car(c: Mover, len: number, wid: number) { this.add(c, wid / 2 + CAR.edge, len / 2 + CAR.edge, (wid / 2 - CAR.edge) / (wid / 2 + CAR.edge), (len / 2 - CAR.edge) / (len / 2 + CAR.edge), CAR.k); }
  person(c: Mover, id = 0) { const h = PERSON.half; this.add(c, h, h, -1, 0, 1 - (1 - PERSON.inSun) * this.sun(c, id)); }
  /** 0 in the shade … 1 in the sun, eased as they walk over the edge */
  private sun(c: Mover, id: number, every = 1000): number {
    if (!this.sunAt || Math.hypot(c.x - this.cam.x, c.z - this.cam.z) > FAR) return 0;
    let v = this.suns.get(id); if (!v) this.suns.set(id, v = { sun: -1, want: 0, at: 0, seen: this.now });
    if (this.rays < RAYS && this.now - v.at > every) { this.rays++; v.at = this.now; v.want = this.sunAt(c.x, c.y + 2.2 /* over the head: not their own collider */, c.z) ? 1 : 0; }
    v.sun = v.sun < 0 ? v.want : v.sun + (v.want - v.sun) * Math.min(1, (this.now - v.seen) / 300); v.seen = this.now;
    return v.sun;
  }
  private add(c: Mover, hx: number, hz: number, ex: number, ez: number, k: number, far = FAR) {
    const d = Math.hypot(c.x - this.cam.x, c.y - this.cam.y, c.z - this.cam.z); if (d > far || this.n >= CAP) return;
    const s = Math.sin(c.yaw ?? 0), q = Math.cos(c.yaw ?? 0), i = this.n++;
    this.m.set(q * hx, 0, s * hz, c.x, 0, 1, 0, c.y + 0.012, -s * hx, 0, q * hz, c.z, 0, 0, 0, 1); this.mesh.setMatrixAt(i, this.m);
    this.shape.setXYZ(i, ex, ez, k * Math.min(1, (far - d) / 12)); // fades out with distance: no pop
  }
  end() { this.mesh.count = this.n; this.mesh.visible = this.n > 0; if (this.n) { this.mesh.instanceMatrix.needsUpdate = true; this.shape.needsUpdate = true; } }
}
