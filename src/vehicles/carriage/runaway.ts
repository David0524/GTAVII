/**
 * Runaway: the carriage and its horse in the physics world, and what happens when they hit something.
 *
 * Two kinematic bodies follow the animation each step (the horse's barrel and the carriage body above the wheels),
 * so they shove parked cars and loose props aside and other vehicles collide with them. After each world step
 * `impact()` reports anything else overlapping either body (a wall, a post, a car that ran into the cab); the
 * caller spooks the horse into a bolt. The bolt itself is the horse's own state; this only times it:
 *
 *   const r = new Runaway(world, carriage, horse);
 *   r.sync();                  // after carriage.update(), before world.step()
 *   if (r.impact()) r.spook(); // after world.step(); then drive the horse with r.input(base) while r.bolting
 */
import * as THREE from 'three/webgpu';
import RAPIER from '../rapier';
import type { Carriage } from './Carriage';
import type { Horse } from '../horse/Horse';
import type { GaitInput } from '../horse/gait';

const HORSE_HALF = { x: 0.32, y: 0.5, z: 1.05 }, HORSE_C = new THREE.Vector3(0, 1.2, 0);
const CAB_HALF = { x: 0.62, y: 0.62, z: 0.95 }, CAB_C = new THREE.Vector3(0, 1.25, 1.3);

export class Runaway {
  readonly bodies: RAPIER.RigidBody[];
  private readonly shapes: { body: RAPIER.RigidBody; shape: RAPIER.Cuboid; c: THREE.Vector3; of: () => THREE.Object3D }[];
  private readonly own = new Set<number>();
  /** seconds of bolting left; the turn the horse veers to while it runs */
  boltT = 0; veer = 0; private boltLen = 0;
  /** where the last impact was (world x, z) */
  readonly hitAt = new THREE.Vector2();
  /** seconds since the last impact (impacts within `cooldown` don't re-trigger) */
  private since = 99; cooldown = 1.5;
  private rng: () => number;

  constructor(private world: RAPIER.World, carriage: Carriage, private horse: Horse, seed = 7) {
    let s = (seed * 2654435761) >>> 0 || 1;
    this.rng = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    const mk = (half: { x: number; y: number; z: number }, c: THREE.Vector3, of: () => THREE.Object3D) => {
      const body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased());
      const col = world.createCollider(RAPIER.ColliderDesc.cuboid(half.x, half.y, half.z).setTranslation(c.x, c.y, c.z).setFriction(0.6), body);
      this.own.add(col.handle);
      // the query box is a little bigger than the collider: the solver pushes a dynamic body just clear of a
      // kinematic one every step, so after the step the two only touch
      const m = 0.06;
      return { body, shape: new RAPIER.Cuboid(half.x + m, half.y + m, half.z + m), c, of };
    };
    this.shapes = [mk(HORSE_HALF, HORSE_C, () => horse.object), mk(CAB_HALF, CAB_C, () => carriage.body)];
    this.bodies = this.shapes.map((s) => s.body);
    this.sync(true);
  }

  private q = new THREE.Quaternion(); private p = new THREE.Vector3(); private sc = new THREE.Vector3();
  /** Move the bodies to where the horse and the carriage body are now (teleport on the first call). */
  sync(teleport = false) {
    for (const s of this.shapes) {
      const o = s.of(); o.updateWorldMatrix(true, false); o.matrixWorld.decompose(this.p, this.q, this.sc);
      const t = { x: this.p.x, y: this.p.y, z: this.p.z }, r = { x: this.q.x, y: this.q.y, z: this.q.z, w: this.q.w };
      if (teleport) { s.body.setTranslation(t, true); s.body.setRotation(r, true); } else { s.body.setNextKinematicTranslation(t); s.body.setNextKinematicRotation(r); }
    }
  }

  /** After a world step: true when something other than the ground and our own bodies overlaps the horse or the cab. */
  impact(dt = 1 / 60): boolean {
    this.since += dt;
    if (this.since < this.cooldown) return false;
    let hit = false;
    const c = new THREE.Vector3();
    for (const s of this.shapes) {
      const o = s.of(); o.updateWorldMatrix(true, false); o.matrixWorld.decompose(this.p, this.q, this.sc);
      c.copy(s.c).applyQuaternion(this.q).add(this.p);
      this.world.intersectionsWithShape({ x: c.x, y: c.y, z: c.z }, { x: this.q.x, y: this.q.y, z: this.q.z, w: this.q.w }, s.shape, (col) => {
        if (this.own.has(col.handle)) return true;
        // the ground and kerbs: anything whose top is below the axles
        const bb = col.shape.type === RAPIER.ShapeType.Cuboid ? (col.shape as RAPIER.Cuboid).halfExtents : null;
        if (bb && col.translation().y + bb.y < 0.35) return true;
        if (col.shape.type === RAPIER.ShapeType.TriMesh) return true;
        const t = col.translation(); this.hitAt.set(t.x, t.z);
        hit = true; return false;
      });
      if (hit) break;
    }
    if (hit) this.since = 0;
    return hit;
  }

  /** Spook the horse: bolt for 5–8 s, swerving hard away from what it hit (`from`, world x/z; else the last
   *  impact, else a random side), then running on with a slight drift. */
  spook(from: THREE.Vector2 | null = this.hitAt) {
    this.boltT = this.boltLen = 5 + this.rng() * 3;
    const o = this.horse.object, y = o.rotation.y;
    // the horse faces -z at yaw 0; its right is (cos y, -sin y). Turning left raises yaw.
    const side = from ? (from.x - o.position.x) * Math.cos(y) - (from.y - o.position.z) * Math.sin(y) : 0;
    const s = Math.abs(side) > 0.05 ? Math.sign(side) : this.rng() < 0.5 ? -1 : 1;
    this.veer = s * (0.12 + this.rng() * 0.15);
  }
  get bolting() { return this.boltT > 0; }

  /** The gait input while bolting (falls back to `base` once the horse has run itself out), and the turn rate. */
  input(base: GaitInput, dt: number): { input: GaitInput; turn: number } {
    if (this.boltT <= 0) return { input: base, turn: 0 };
    this.boltT -= dt;
    const tail = Math.min(1, this.boltT / 1.5), t = this.boltLen - this.boltT;
    // the first second and a half is the swerve away (up to ~0.8 rad/s), then a drift
    const swerve = 1 + 4.5 * Math.max(0, 1 - t / 1.5);
    return { input: { speed: 3 + 6 * tail, state: tail > 0.3 ? 'bolt' : 'trot' }, turn: this.veer * swerve * tail };
  }

  dispose() { for (const b of this.bodies) this.world.removeRigidBody(b); this.own.clear(); }
}
