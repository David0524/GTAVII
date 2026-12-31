import { along, wayLength, type LadderRun } from '../engine/ladderRuns';
import RAPIER from '../shared/rapier';
import type { Physics } from '../physics/Physics';
import type { Input } from '../input/Input';
import { heightAt } from '../shared/terrain';
import { GROUPS, NOT_GLASS } from '../shared/physicsGroups';

/**
 * Third-person on-foot controller: Rapier kinematic character controller on a capsule.
 *   - walk / run / sprint (analog: partial stick walks, full stick runs; sprint is held)
 *   - autostep onto curbs and stoops (<= 0.4 m), snap to ground on the real terrain slopes
 *   - jump; jumping at a ledge 0.45-1.9 m high climbs it instead (raycast ledge detection)
 * Position is the FEET point. Rendering interpolates between fixed steps.
 */
export const CAPSULE = { radius: 0.32, halfHeight: 0.6 } as const; // total height 1.84 m
const FOOT_TO_CENTER = CAPSULE.halfHeight + CAPSULE.radius;
/** Stairs and steep ramps (characters, 23 Dec): about 1 m/s walking up and 1.1 down, running in proportion; from about 16
 *  degrees, in full at 20, eased in over 0.3 s. `over`: the distance (m) the steepness is measured on */
export const STAIR = { up: 0.65, down: 0.75, from: 0.29, full: 0.364, ease: 0.12, over: 0.6 } as const;
export const SPEED = { walk: 1.5, run: 3.4, sprint: 6.0 } as const;
const JUMP_V = 4.6, GRAVITY = 9.81, COYOTE = 0.12;

export type LocoMode = 'walk' | 'run' | 'sprint' | 'crouch';
export interface LocoState { velocity: [number, number, number]; grounded: boolean; heading: number; mode: LocoMode; climbing: boolean }

/** how near two standing people's middles come: chest to chest, neither inside the other */
export const BODY_GAP = 0.7;
/** A step (dx, dz) from (x, z) that does not go into anybody of `people`: the part of it towards a man at arm's length is taken off, so it slides
 *  round him; somebody already inside him is eased apart by up to `ease` m. */
export function aroundPeople(x: number, z: number, dx: number, dz: number, people: readonly { x: number; z: number }[], ease = 0, gap = BODY_GAP): [number, number] {
  for (const p of people) {
    const ox = x - p.x, oz = z - p.z, d = Math.hypot(ox, oz); if (d > gap + Math.hypot(dx, dz)) continue;
    const nx = d > 1e-3 ? ox / d : 1, nz = d > 1e-3 ? oz / d : 0;
    const after = Math.hypot(ox + dx, oz + dz); if (after >= gap || after > d + ease) continue; // clear of him, or coming away
    const towards = dx * nx + dz * nz, want = d >= gap ? gap - d : Math.min(ease, gap - d); // along the line from him to here
    if (towards < want) { dx += nx * (want - towards); dz += nz * (want - towards); }
  }
  return [dx, dz];
}

export class PlayerController {
  /** who stands in his way (the men of a fight: gameplay `inTheWay`), set by the frame; passers-by step round him themselves */
  people: readonly { x: number; z: number }[] = [];
  readonly body: RAPIER.RigidBody;
  readonly collider: RAPIER.Collider;
  private kcc: RAPIER.KinematicCharacterController;
  /** Feet position: current and previous fixed step (for interpolation). */
  readonly pos = { x: 0, y: 0, z: 0 };
  /** how far the drawn feet sit below pos on a slope (see update); renderPos subtracts it */
  footDrop = 0;
  private prev = { x: 0, y: 0, z: 0 };
  readonly vel = { x: 0, y: 0, z: 0 };
  heading = 0; // yaw: 0 = facing -Z
  /** true until a physics step says otherwise: a player waiting for its ground stood there in the falling pose */
  grounded = true;
  mode: LocoMode = 'run';
  private airTime = 0;
  /** He has come down on something: how far under the highest point since his feet left the ground (m). Not after a teleport, a ladder, a climb, or the net under the world */
  onFall: ((drop: number) => void) | null = null;
  private top = -Infinity;
  private climb: { t: number; dur: number; from: [number, number, number]; to: [number, number, number] } | null = null;
  /** When false the body holds still (e.g. until colliders around the spawn exist). */
  active = false;
  stats = { climbs: 0, jumps: 0, lunges: 0 };
  /** rise and run over about the last half metre walked: a stair is a climb, a kerb is not */
  private rise = 0; private run = 1e-3;
  /** steps in a row that something has stopped him, by axis */
  private held = { x: 0, z: 0 };
  /** how much of the step asked for the collider gives on a climb (it slides the step along the ramp and shortens it) */
  private gives = 1;
  /** share of the usual speed on a stair or a steep ramp (1 on the flat), eased */
  pace = 1;
  /** a melee lock-on step in progress (gameplay notice {kind:'lunge'}): planar velocity and time left */
  private step: { vx: number; vz: number; t: number } | null = null;

  constructor(private physics: Physics, x: number, y: number, z: number, heading: number) {
    const w = physics.world;
    this.body = w.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(x, y + FOOT_TO_CENTER, z));
    this.collider = w.createCollider(RAPIER.ColliderDesc.capsule(CAPSULE.halfHeight, CAPSULE.radius).setCollisionGroups(GROUPS.player), this.body);
    this.kcc = w.createCharacterController(0.03);
    this.kcc.enableAutostep(0.4, 0.15, false);
    this.kcc.enableSnapToGround(0.35);
    this.kcc.setMaxSlopeClimbAngle((50 * Math.PI) / 180);
    this.kcc.setMinSlopeSlideAngle((60 * Math.PI) / 180);
    this.kcc.setSlideEnabled(true);
    Object.assign(this.pos, { x, y, z }); Object.assign(this.prev, this.pos); this.footDrop = 0;
    this.heading = heading;
  }

  /** where he last stood on a floor, twice a second */
  private stood: { x: number; y: number; z: number } | null = null; private stoodN = 0;
  teleport(x: number, y: number, z: number, heading = this.heading) {
    this.stood = null; this.stoodN = 0; this.top = y;
    Object.assign(this.pos, { x, y, z }); Object.assign(this.prev, this.pos); this.footDrop = 0;
    this.vel.x = this.vel.y = this.vel.z = 0; this.heading = heading; this.climb = null; this.rungs = null; this.step = null; this.guide = null; this.rush = null; this.grounded = true; this.airTime = 0; this.rise = 0; this.run = 1e-3; this.pace = this.gives = 1;
    this.body.setTranslation({ x, y: y + FOOT_TO_CENTER, z }, true);
    this.body.setNextKinematicTranslation({ x, y: y + FOOT_TO_CENTER, z });
  }

  /** Step `dist` metres along gameplay's yaw (facing (-sin, -cos), as heading) over `dur` s, through the character
   *  controller so walls and bodies still stop it; turns to face that way. Melee lock-on: gameplay adc969d5. */
  /** `turn` false: a step to the side or back, his face still to the other (the dodge) */
  lunge(yaw: number, dist: number, dur = 0.2, turn = true) {
    if (!(dist > 0) || this.climb) return;
    const v = Math.min(dist, turn ? 1 : 2.2) / dur;
    this.step = { vx: -Math.sin(yaw) * v, vz: -Math.cos(yaw) * v, t: dur };
    if (turn) this.heading = yaw; this.stats.lunges++;
  }

  /** a tackle under way: at `v` to the man's back for `tIn` s, then what is left of it (`out` m/s) runs out over `tOut` s; the stick has no say */
  private rush: { yaw: number; v: number; tIn: number; out: number; tOut: number; t: number; at: (() => { x: number; z: number } | null) | null } | null = null;
  /** `at`: where the man is by now; the run is to his back (`BODY_GAP` short of him), wherever he goes or stops */
  rushTo(yaw: number, v: number, tIn: number, out: number, tOut = 1.1, at: (() => { x: number; z: number } | null) | null = null) { if (this.climb) return; this.guide = null; this.step = null; this.crouched = false; this.rush = { yaw, v, tIn, out, tOut, t: 0, at }; }
  get rushing() { return this.rush !== null; }
  /** a guided walk in progress (door "Go in", oversight 9.4): waypoints left, seconds left, best distance so far */
  private guide: { pts: { x: number; z: number }[]; t: number; best: number; stall: number } | null = null;
  /** Walk the lead through `pts` (feet x/z) at a brisk walk, through the character controller (walls and bodies still
   *  stop it). The player's own stick takes over at once; it gives up after `maxT` s or 0.8 s without progress. */
  guideTo(pts: { x: number; z: number }[], maxT = 3) {
    if (!pts.length || this.climb) return;
    this.guide = { pts: pts.slice(), t: maxT, best: Infinity, stall: 0 };
  }
  cancelGuide() { this.guide = null; }
  get guided() { return this.guide !== null; }

  /** Fixed-step update. camYaw orients stick/keys relative to the camera. */
  /** sneaking (crouch toggle): slow, quiet; sprint stands up */
  crouched = false;

  fixedUpdate(h: number, input: Input, camYaw: number, jumpPressed: boolean) {
    Object.assign(this.prev, this.pos);
    if (!this.active) { this.top = this.pos.y; return; }
    if (this.climb) { this.stepClimb(h); this.top = this.pos.y; return; }
    if (this.rungs) { this.stepLadder(h, input); this.top = this.pos.y; return; }

    // desired planar velocity
    const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw), rx = Math.cos(camYaw), rz = -Math.sin(camYaw);
    let dx = fx * input.move.y + rx * input.move.x, dz = fz * input.move.y + rz * input.move.x;
    let mag = Math.min(1, Math.hypot(dx, dz));
    if (this.guide) {
      const g = this.guide;
      if (mag > 0.3 || (g.t -= h) <= 0) this.guide = null;
      else {
        let p = g.pts[0], d = Math.hypot(p.x - this.pos.x, p.z - this.pos.z);
        if (d < 0.25) { g.pts.shift(); g.best = Infinity; g.stall = 0; if (!g.pts.length) { this.guide = null; } else { p = g.pts[0]; d = Math.hypot(p.x - this.pos.x, p.z - this.pos.z); } }
        if (this.guide) {
          if (d < g.best - 0.02) { g.best = d; g.stall = 0; } else if ((g.stall += h) > 0.8) this.guide = null;
          if (this.guide) { dx = p.x - this.pos.x; dz = p.z - this.pos.z; mag = Math.min(0.55, d * 1.5 + 0.2); jumpPressed = false; }
        }
      }
    }
    if (mag > 1e-3) { const L = Math.hypot(dx, dz); dx /= L; dz /= L; }
    const sprint = !this.guide && input.isHeld('sprint') && mag > 0.3;
    if (sprint) this.crouched = false;
    this.mode = sprint ? 'sprint' : this.crouched ? 'crouch' : mag > 0.6 ? 'run' : 'walk';
    let speed = mag < 1e-3 ? 0 : sprint ? SPEED.sprint : this.crouched ? SPEED.walk * 0.6 * Math.max(0.5, mag) : mag > 0.6 ? SPEED.run : SPEED.walk * Math.max(0.4, mag / 0.6);
    const slope = this.rise / this.run, steep = Math.min(1, Math.max(0, (Math.abs(slope) - STAIR.from) / (STAIR.full - STAIR.from)));
    this.pace += ((this.grounded ? 1 + ((slope > 0 ? STAIR.up : STAIR.down) - 1) * steep : 1) - this.pace) * Math.min(1, h / STAIR.ease);
    speed *= this.pace;
    const accel = this.grounded ? (speed > Math.hypot(this.vel.x, this.vel.z) ? 14 : 18) : 3;
    const tx = dx * speed, tz = dz * speed;
    const k = Math.min(1, accel * h / Math.max(0.001, Math.hypot(tx - this.vel.x, tz - this.vel.z)));
    this.vel.x += (tx - this.vel.x) * k; this.vel.z += (tz - this.vel.z) * k;

    if (this.rush) {
      const r = this.rush, q = r.t < r.tIn ? r.at?.() ?? null : null;
      if (q) { const ax = q.x - this.pos.x, az = q.z - this.pos.z, d = Math.hypot(ax, az); if (d > 0.3) r.yaw = Math.atan2(-ax, -az); r.v = Math.min(9.5, Math.max(0, d - 0.62) / Math.max(h, r.tIn - r.t)); }
      const v = r.t < r.tIn ? r.v : r.out * Math.max(0, 1 - (r.t - r.tIn) / r.tOut); r.t += h; if (r.t >= r.tIn + r.tOut) this.rush = null;
      this.vel.x = -Math.sin(r.yaw) * v; this.vel.z = -Math.cos(r.yaw) * v; this.heading = r.yaw; this.mode = v > 2 ? 'run' : 'walk'; jumpPressed = false;
    }
    // jump / climb
    if (jumpPressed && (this.grounded || this.airTime < COYOTE)) {
      if (!this.tryClimb()) { this.vel.y = JUMP_V; this.grounded = false; this.airTime = COYOTE; this.stats.jumps++; }
      else return;
    }
    this.vel.y = this.grounded && this.vel.y <= 0 ? -0.3 : this.vel.y - GRAVITY * h; // small: snap-to-ground holds the feet; -1.5 projected onto a 36° stair ramp cancelled a walk up it

    // move with collision
    const climb = slope > 0 && this.grounded ? 1 + (1 / this.gives - 1) * steep : 1; // so that the pace above is the one he walks
    const want = { x: this.vel.x * h * climb, y: this.vel.y * h, z: this.vel.z * h * climb };
    let sx = 0, sz = 0;
    if (this.step) { const k = Math.min(h, this.step.t); sx = this.step.vx * k; sz = this.step.vz * k; if ((this.step.t -= h) <= 0) this.step = null; }
    let gx = want.x + sx, gz = want.z + sz;
    if (this.people.length) [gx, gz] = aroundPeople(this.pos.x, this.pos.z, gx, gz, this.people, 1.5 * h);
    this.kcc.computeColliderMovement(this.collider, { x: gx, y: want.y, z: gz }, undefined, NOT_GLASS);
    const m = this.kcc.computedMovement();
    this.grounded = this.kcc.computedGrounded();
    // on a slope the capsule's round bottom touches uphill of its centre, so the point under the centre (pos) rides
    // r (1 / cos a - 1) above the surface: 7.7 cm on the 36 deg subway stair ramp (gameplay's descent run). The drawn feet
    // drop by that much on the ground normal (pos and the physics are untouched)
    // the surface straight under the centre (a ray, so a kerb edge, whose road below is flat, gives no drop)
    let ny = 1;
    if (this.grounded || this.airTime < 0.25) {
      const g = this.physics.rayDownNormal(this.pos.x + m.x, this.pos.y + m.y + 0.05, this.pos.z + m.z, 0.35, this.collider);
      if (g && g.ny > 0.5 && g.d < 0.25) ny = g.ny; // near the surface only (not mid-jump over a slope)
    }
    const drop = Math.min(0.15, CAPSULE.radius * (1 / ny - 1));
    this.footDrop += (drop - this.footDrop) * Math.min(1, h * 15);
    if (this.vel.y > 0 && m.y < want.y * 0.5) this.vel.y = 0; // bumped head
    if (this.grounded) this.airTime = 0; else this.airTime += h;
    // wall stop: kill velocity into obstacles so we don't keep pushing
    // (a wall holds him for more than a step or two; one stray contact on open pavement halved his speed for a blink)
    this.held.x = Math.abs(want.x) > 1e-5 && Math.abs(m.x) < Math.abs(want.x) * 0.3 ? this.held.x + 1 : 0; if (this.held.x > 2) this.vel.x *= 0.5;
    this.held.z = Math.abs(want.z) > 1e-5 && Math.abs(m.z) < Math.abs(want.z) * 0.3 ? this.held.z + 1 : 0; if (this.held.z > 2) this.vel.z *= 0.5;
    this.pos.x += m.x; this.pos.y += m.y; this.pos.z += m.z;
    const asked = Math.hypot(want.x + sx, want.z + sz); if (asked > 0.004) this.gives += (Math.min(1, Math.max(0.5, steep > 0 ? Math.hypot(m.x, m.z) / asked : 1)) - this.gives) * Math.min(1, h * 6);
    if (this.grounded) { const dh = Math.hypot(m.x, m.z), w = Math.exp(-dh / STAIR.over); this.run = Math.max(1e-3, this.run * w + dh); this.rise = this.rise * w + m.y; } else if (this.airTime > 0.2) { this.rise = 0; this.run = 1e-3; }

    // safety: never fall through the world
    const g = heightAt(this.pos.x, this.pos.z);
    // through the ground, with nothing under him: back on top. Somebody on the stairs of a subway station is as deep, and has a floor
    if (this.pos.y < g - 3 && this.physics.ray(this.pos.x, this.pos.y + 1, this.pos.z, 0, -1, 0, 15, this.collider) === null) {
      // off a platform onto a track bed without a floor: back to where he last stood, not up into the building over the station (Herald Square, M23)
      const s = this.stood, near = s && s.y < g - 1.5 && Math.hypot(s.x - this.pos.x, s.z - this.pos.z) < 30; if (!near || this.pos.y < s.y - 1.1) { if (near) Object.assign(this.pos, s); else this.pos.y = g + 0.2; this.top = this.pos.y; this.vel.x = this.vel.y = this.vel.z = 0; }
    } else if (this.grounded && ++this.stoodN > 30) { this.stoodN = 0; this.stood = { x: this.pos.x, y: this.pos.y, z: this.pos.z }; }
    if (this.grounded) { const d = this.top - this.pos.y; this.top = this.pos.y; if (d > 2) this.onFall?.(d); } else this.top = Math.max(this.top, this.pos.y);
    this.body.setNextKinematicTranslation({ x: this.pos.x, y: this.pos.y + FOOT_TO_CENTER, z: this.pos.z });

    // face movement direction
    const sp = Math.hypot(this.vel.x, this.vel.z);
    if (sp > 0.3 && mag > 1e-3 && !this.rush) {
      const target = Math.atan2(-this.vel.x, -this.vel.z);
      let d = target - this.heading; d = Math.atan2(Math.sin(d), Math.cos(d));
      this.heading += d * Math.min(1, h * 12);
    }
  }

  /** Ledge ahead within reach and 0.45-1.9 m above the feet, with room on top -> start a climb. */
  private tryClimb(): boolean {
    const p = this.physics, x = this.pos.x, y = this.pos.y, z = this.pos.z;
    const fx = -Math.sin(this.heading), fz = -Math.cos(this.heading);
    let wall: number | null = null;
    for (const hgt of [0.35, 0.9, 1.4]) {
      const d = p.ray(x, y + hgt, z, fx, 0, fz, 0.9, this.collider);
      if (d !== null && (wall === null || d < wall)) wall = d;
    }
    if (wall === null) return false;
    const reach = wall + 0.4, top0 = y + 2.2;
    const down = p.ray(x + fx * reach, top0, z + fz * reach, 0, -1, 0, 2.2, this.collider);
    if (down === null) return false;
    const topY = top0 - down, rise = topY - y;
    if (rise < 0.45 || rise > 1.9) return false;
    // room to stand on top (no wall right behind the ledge, no low ceiling)
    if (p.ray(x + fx * reach, topY + 0.2, z + fz * reach, 0, 1, 0, 1.75, this.collider) !== null) return false;
    if (p.ray(x, topY + 0.5, z, fx, 0, fz, reach + 0.3, this.collider) !== null) return false;
    this.climb = { t: 0, dur: 0.35 + rise * 0.25, from: [x, y, z], to: [x + fx * reach, topY + 0.02, z + fz * reach] };
    this.vel.x = this.vel.y = this.vel.z = 0;
    this.stats.climbs++;
    return true;
  }

  private stepClimb(h: number) {
    const c = this.climb!; c.t += h;
    const u = Math.min(1, c.t / c.dur);
    // up first, then over: vertical leads, horizontal follows
    const uy = Math.min(1, u * 1.6), ux = Math.max(0, (u - 0.35) / 0.65);
    const ease = (t: number) => t * t * (3 - 2 * t);
    this.pos.x = c.from[0] + (c.to[0] - c.from[0]) * ease(ux);
    this.pos.y = c.from[1] + (c.to[1] - c.from[1]) * ease(uy);
    this.pos.z = c.from[2] + (c.to[2] - c.from[2]) * ease(ux);
    this.body.setNextKinematicTranslation({ x: this.pos.x, y: this.pos.y + FOOT_TO_CENTER, z: this.pos.z });
    if (u >= 1) { this.climb = null; this.grounded = true; }
  }

  /** on a ladder (engine/ladders.ts): forward is up, back is down, let go and he hangs there */
  private rungs: { run: LadderRun; s: number; len: number; still: boolean } | null = null;
  climbLadder(run: LadderRun) { if (this.climb || this.rungs) return; this.guide = null; this.step = null; this.rush = null; this.crouched = false; this.rungs = { run, s: 0, len: wayLength(run.pts), still: false }; this.heading = run.yaw; this.vel.x = this.vel.y = this.vel.z = 0; }
  get onLadder() { return this.rungs !== null; }
  private stepLadder(h: number, input: Input) {
    const r = this.rungs!, k = Math.abs(input.move.y) > 0.2 ? input.move.y : 0; r.still = !k;
    r.s += k * (input.isHeld('sprint') ? 2 : 1.25) * h; const [x, y, z] = along(r.run.pts, Math.max(0, r.s));
    Object.assign(this.pos, { x, y, z }); this.heading = r.run.yaw; this.grounded = true; this.airTime = 0;
    this.body.setNextKinematicTranslation({ x, y: y + FOOT_TO_CENTER, z });
    if (r.s >= r.len || (r.s < 0 && k < 0)) this.rungs = null;
  }

  get climbing() { return this.climb !== null; }

  /** Interpolated feet position for rendering. */
  renderPos(alpha: number) {
    return { x: this.prev.x + (this.pos.x - this.prev.x) * alpha, y: this.prev.y + (this.pos.y - this.prev.y) * alpha - this.footDrop, z: this.prev.z + (this.pos.z - this.prev.z) * alpha };
  }

  loco(): LocoState {
    return { velocity: [this.vel.x, this.vel.y, this.vel.z], grounded: this.grounded, heading: this.heading, mode: this.mode, climbing: this.climbing };
  }
}
