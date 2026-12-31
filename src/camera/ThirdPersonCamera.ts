import * as THREE from 'three/webgpu';
import { overCars, type CarBox } from './overCars';
import RAPIER from '../shared/rapier';
import type { Input } from '../input/Input';
import type { Physics } from '../physics/Physics';
import { heightAt } from '../shared/terrain';
import { G, groups } from '../shared/physicsGroups';

/**
 * On-foot third-person camera to docs/CAMERA_SPEC.md (written by UI & cinematics, owned and reviewed by
 * the engine). A drop-in replacement for OrbitCamera: same public fields, `snap()` and `update(dt, feet)`.
 * The optional third argument to `update` carries the controller state that drives climb, fall and gait framing.
 *
 *  - Collision: a 0.22 m sphere cast along the arm plus two rays alongside it at the camera end, against the
 *    static world and vehicles only (pedestrians and props never pull the camera in). Pull-in is instant;
 *    ease-out is 2.5 m/s and only after 0.25 s clear. Minimum arm 0.6 m; below 1 m the player fades.
 *  - Alley mode: lateral probes from the head; walls on both sides within 1.6 m narrow the shoulder to 0.25 m
 *    and lift the camera 6°.
 *  - Shoulder swap (manual 0.22 s, or automatic when the near shoulder is pinned to a wall), look-behind
 *    (hold, 0.18 s), aim framing, climb, ladder and fall framing, and arm length by gait.
 *
 * Conventions as OrbitCamera: yaw 0 looks up -Z; positive pitch looks up. Wiring (inputs, settings, the
 * player fade) is left to main.ts; see the bottom of CAMERA_SPEC.md.
 */

/** Controller state; `PlayerController.loco()` already supplies the first fields. */
export interface CamLoco {
  velocity: readonly [number, number, number];
  grounded: boolean;
  climbing: boolean;
  /** Hand height while climbing (world y); without it the target sits 0.8 m above the normal head height. */
  handY?: number;
  ladder?: boolean;
  aiming?: boolean;
  /** Which way the body faces (PlayerController.heading, 0 = -Z): the recentre target. LocoState already has it. */
  heading?: number;
  /** Landing roll in progress: keep the fall framing until it ends. */
  rolling?: boolean;
}

/** Settings the host copies in (Settings: onFootFollow, cameraShake, reduceMotion; device: mobile). */
export interface CamTune { follow: number; shake: number; reduceMotion: boolean; mobile: boolean; /** ease back behind the body after ~1.75 s without camera input while moving */ recentre?: boolean; /** tight spots turn the camera towards room (default on) */ swing?: boolean }

const DEG = Math.PI / 180;
const RADIUS = 0.22, SIDE = 0.35, MIN_ARM = 0.6, FADE_ARM = 1.0;
const EASE_OUT = 2.5, CLEAR_HOLD = 0.25;
const ALLEY_W = 1.6, ALLEY_SHOULDER = 0.25, ALLEY_PITCH = 6 * DEG;
const SHOULDER = 0.75, SWAP_T = 0.22, AUTO_WALL = 0.8, AUTO_T = 0.4;
const AIM = { shoulder: 0.45, arm: 1.45, fov: -10, t: 0.18 };
const BEHIND_T = 0.18, BEHIND_T_REDUCED = 0.3;
const CLIMB = { arm: 0.8, pitch: -8 * DEG, tin: 0.25, tout: 0.4 };
const LADDER = { arm: 1.2, pitch: 12 * DEG, follow: 8 };
const FALL = { after: 0.35, arm: 1.0, pitch: -10 * DEG, kv: 4, dipT: 0.12 };
const DROP_HOLD = 0.2;
/** Feet this far under the terrain height count as below grade (a subway well, an areaway): the terrain floor is off. */
const BELOW_GRADE = 0.5;
/** m/s: how fast a side-ray-only obstruction pulls the arm in (see the collision block) */
const SOFT_IN = 6;
/** Close quarters (indoors, a wall behind): with a short arm the default -3° pitch loses the feet (gameplay pass 9).
 *  Tilt down that a point `feet` m below the head sits inside `edge` of the lower frame half, but no more than `max`: at 20° the walls and pillars of a
 *  lobby leaned over (oversight, 24 Dec), and level walls matter more than his shoes. */
const CLOSE = { feet: 1.6, edge: 0.85, max: 7 * DEG, rate: 30 * DEG };
/** Extra downward pitch (radians, <= 0) to keep the feet in frame at this arm length; 0 when the user already looks low enough. */
export function closePitchBias(arm: number, userPitch: number, vfovDeg: number) {
  const need = -(Math.atan2(CLOSE.feet, Math.max(0.3, arm)) - CLOSE.edge * (vfovDeg * DEG) / 2);
  return Math.max(-CLOSE.max, Math.min(0, need - userPitch));
}
/** Tight rooms (gameplay gl6, oversight: corridors and 8×10 rooms). When the arm behind is shorter than `below`, try arms
 *  swung round the player (`angles`, radians; each costs `cost` m per radian) and turn the camera (`rate` rad/s) to one
 *  that is `better` m longer. `every`: seconds between searches. */
const SWING = { below: 1.8, angles: [0.4, -0.4, 0.8, -0.8, 1.2, -1.2], better: 0.5, cost: 0.35, rate: 2.2, every: 0.25 };
/** Low ceilings (stair soffits, mezzanines): the pivot drops so the arm's ball never starts inside the ceiling. The ray
 *  starts `from` above the feet (over counters and stoops one walks beside) and a hit at 0 (it began inside) is ignored. */
const CEIL = { from: 1.3, gap: 0.06, minAbove: 1.2 };
/** A handoff (snap: mission start, cutscene end, respawn) must not open on a post or pillar filling a frame edge
 *  (UI board 15: M1 opened with a pillar over the left fifth). For `after` s, probes from the lens towards both frame
 *  edges (`edge` of the half-width on screen: 0.75 catches an occluder over the outer 12% of the frame); if exactly one side is blocked within `near` m, the camera turns away (`turn` rad). */
const LENS = { after: 1.0, edge: 0.75, near: 2.5, turn: 0.35, radius: 0.12, nearest: 2.4 };
/** how much of the arm a conversation takes away */
const TALK_IN = 0.42;
/** ...and on the telephone: about two metres off, the receiver to be seen */
const CALL_IN = 0.62;
/** The arm from the shoulder is shorter than `below`: try it from over the head, then from the other shoulder, and glide there (1/s) when it is
 *  `better` m longer. Beside a counter, with a pillar behind one shoulder, the lens was in his neck and three metres of floor lay open. */
const SLIDE = { below: 1.8, better: 0.4, rate: 4, every: 0.2 };
const GAIT = { walk: 5.2, jog: 5.6, sprint: 6.4, sprintFov: 6, rate: 1.5 };

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2); // ease-in-out
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const approach = (v: number, to: number, step: number) => (v < to ? Math.min(to, v + step) : Math.max(to, v - step));
const k = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);
const fs0 = (t: CamTune) => Math.min(1, Math.max(0.1, t.follow)) / 0.6;

/** the shortest arm the lens is given to be in the room with him (m) */
const INDOOR_ARM = 1.1;
/** cars between lens and him: how often it looks (s), how fast the lens goes there (1/s), the nearest it comes (share of the arm) */
const CARS = { every: 0.12, rate: 5, least: 0.3 };
export class ThirdPersonCamera {
  yaw = 0;
  pitch = -0.05;
  /** User zoom (wheel/pinch). Scales the gait arm lengths; 5.6 = as designed. */
  distance = 5.6;
  /** Current lateral offset in metres (+ = player left of centre). Read-only in practice. */
  shoulder = SHOULDER;
  /** Hold to look behind (pad L3-hold, keyboard B, touch flick down). */
  lookBehind = false;
  /** In a conversation: the arm shortens so the two of them fill the picture. */
  talking = false; private talk = 0;
  /** he is on the telephone: nearer still */
  calling = false;
  /** the street's cars, which have no collider (engine/lensCars.ts): how far the lens gets along `d`, now and where they will be in a moment */
  cars: { reach(o: { x: number; y: number; z: number }, d: { x: number; y: number; z: number }, max: number, r: number): { hard: number; soft: number }; list(): readonly CarBox[] } | null = null;
  /** over a car that hides him (camera/overCars): how far up and how near the lens is now, and where that is going */
  private lift = 0; private near = 1; private carsT = 0; private round = { lift: 0, reach: 1 };
  /** Preferred side: 1 = right shoulder (settings `shoulderDefault`). */
  side: 1 | -1 = 1;
  tune: CamTune = { follow: 0.6, shake: 1, reduceMotion: false, mobile: false };
  /** Called when the player's opacity should change (1 = solid, down to 0.4 when the lens is close). */
  onPlayerFade?: (alpha: number) => void;
  /** Read by tests and the debug HUD. */
  readonly debug = { arm: 0, want: 0, alley: false, sideT: 1, fovOffset: 0, ms: 0, clearT: 0, autoSwaps: 0, swing: 0, swings: 0, pivotDrop: 0, lensTurns: 0, lensPulls: 0, armBy: '' as string, closeBias: 0, pullIn: '' as string };

  private target = new THREE.Vector3();
  private armLen = 5.6;
  private clearT = 0;
  private sideT = 1; // animated -1..1
  private swapFrom = 1; private swapAge = 1;
  private behind = 0; // 0..1
  private aim = 0; private climb = 0; private fall = 0; private ladder = 0;
  private air = 0; private wasGrounded = true; private dropHold = 0; private lastVy = 0;
  private dip = 0; private dipAge = 1;
  private gaitArm = GAIT.jog; private sprint = 0; private closeBias = 0;
  private pinnedT = 0;
  private idleLookT = 0;
  private alleyK = 0;
  /** rotation still to turn (rad), seconds since the last look input */
  /** how much of the shoulder offset is used, -1..1, and where that is going (SLIDE) */
  private slide = 1; private slideTo = 1; private slideT = 0;
  /** is this point (at a man's feet) in a room? */
  indoors: ((x: number, y: number, z: number) => boolean) | null = null;
  /** a talk's own shot (engine/talkShot): the lens stands there and looks at the speaker; null: behind the player as ever */
  shot: { eye: { x: number; y: number; z: number }; at: { x: number; y: number; z: number }; fov: number } | null = null;
  private shotFov: number | null = null;
  private swing = 0; private swingT = 0; private lookedT = 9;
  /** seconds since the player last moved the camera */
  get sinceLooked() { return this.lookedT; }
  /** seconds left of the post-handoff lens check */
  private lensT = 0;
  /** the arm no longer than this while a post would stand in the frame's edge (LENS); let go when he moves or looks */
  private lensCap = Infinity;
  /** the straight arm was short at the last search: recentre waits (it would turn the camera back into the wall) */
  private tight = false;
  private fade = 1;
  private fovApplied = 0; private fovWritten = -1;
  private readonly euler = new THREE.Euler(0, 0, 0, 'YXZ');
  private readonly ball = new RAPIER.Ball(RADIUS);
  private readonly lensBall = new RAPIER.Ball(LENS.radius);
  private readonly rot = { x: 0, y: 0, z: 0, w: 1 };
  /** Static world, shop glass and parked cars only: pedestrians and props never pull the camera in. */
  private readonly filter = groups(G.PLAYER, G.WORLD | G.VEHICLE | G.GLASS);
  private readonly v = { flat: new THREE.Vector3(), head: new THREE.Vector3(), origin: new THREE.Vector3(), back: new THREE.Vector3(), right: new THREE.Vector3(), pos: new THREE.Vector3() };

  constructor(public camera: THREE.PerspectiveCamera, private input: Input | null, private physics: Physics, private exclude?: RAPIER.Collider) {}

  /** Re-run the first-second framing check (a placement made under a cutscene or the title runs it out unseen:
   *  oversight's M1 opening had a building corner over the left fifth). The host calls it when play begins. */
  armLens() { this.lensT = LENS.after; }
  snap(feet: { x: number; y: number; z: number }, yaw: number) {
    this.yaw = yaw; this.target.set(feet.x, feet.y + 1.5, feet.z); this.armLen = this.distance;
    this.behind = this.aim = this.climb = this.fall = this.ladder = this.dip = 0; this.air = 0; this.dropHold = 0; this.wasGrounded = true;
    this.sideT = this.side; this.swapAge = 1; this.slide = this.slideTo = 1; this.slideT = 0; this.clearT = 0; this.idleLookT = 0; this.swing = 0; this.tight = false; this.lensT = LENS.after; this.lensCap = Infinity;
    // a placement starts level, and look that piled up before it (menus, the intro: nothing consumed it) is dropped.
    // Gameplay's bot entered play pitched 43° up (the clamp) on every WebGPU run without sending any vertical look.
    this.pitch = -0.05; this.input?.consumeLook();
  }

  /** Manual swap (R3 / C / two-finger tap). Also sets the preferred side, so an auto swap is undone only by this. */
  swapShoulder() { this.startSwap((this.side = this.side === 1 ? -1 : 1)); }

  private startSwap(to: number) { if (Math.sign(this.sideT) === to && this.swapAge >= 1) return; this.swapFrom = this.sideT; this.swapAge = 0; this.side = to as 1 | -1; }

  update(dt: number, feet: { x: number; y: number; z: number }, loco?: CamLoco) {
    const t0 = performance.now();
    dt = Math.min(dt, 0.1);
    const tune = this.tune;
    if (this.input) {
      const look = this.input.consumeLook();
      this.yaw += look.yaw;
      this.idleLookT = look.yaw || look.pitch ? 0 : this.idleLookT + dt;
      this.lookedT = look.yaw || look.pitch ? 0 : this.lookedT + dt;
      this.pitch = THREE.MathUtils.clamp(this.pitch + look.pitch, -1.1, 0.75);
      const w = this.input.consumeWheel();
      if (w) this.distance = THREE.MathUtils.clamp(this.distance * (w > 0 ? 1.12 : 0.89), 1.6, 9);
    }

    // ---- state blends
    const vy = loco?.velocity[1] ?? 0, speed = loco ? Math.hypot(loco.velocity[0], loco.velocity[2]) : 0;
    const grounded = loco?.grounded ?? true, climbing = !!loco?.climbing;
    const aiming = !!loco?.aiming, onLadder = !!loco?.ladder;
    this.aim = approach(this.aim, aiming ? 1 : 0, dt / AIM.t);
    this.climb = approach(this.climb, climbing ? 1 : 0, dt / (climbing ? CLIMB.tin : CLIMB.tout));
    this.ladder = approach(this.ladder, onLadder ? 1 : 0, dt / CLIMB.tin);
    // falls: air time counts only while descending and not climbing
    if (!grounded && !climbing && !onLadder && vy < 0) this.air += dt; else if (grounded) this.air = 0;
    const falling = this.air > FALL.after || (!!loco?.rolling && this.fall > 0);
    this.fall = approach(this.fall, falling ? 1 : 0, dt / (falling ? 0.3 : 0.4));
    // a drop (left the ground without jumping): hold height briefly so you see it before you take it
    if (this.wasGrounded && !grounded && !climbing && vy <= 0.5) this.dropHold = DROP_HOLD;
    this.dropHold = Math.max(0, this.dropHold - dt);
    // landing dip sized by impact speed
    if (!this.wasGrounded && grounded && this.lastVy < -6 && !tune.reduceMotion) { this.dip = Math.min(0.35, (-this.lastVy - 6) * 0.03) * tune.shake; this.dipAge = 0; }
    this.wasGrounded = grounded; this.lastVy = vy;
    this.dipAge = Math.min(1, this.dipAge + dt / FALL.dipT);
    // gait arm
    const gaitWant = speed > 5 ? GAIT.sprint : speed > 2.5 ? GAIT.jog : GAIT.walk;
    this.gaitArm = approach(this.gaitArm, gaitWant, dt * GAIT.rate);
    this.sprint = approach(this.sprint, speed > 5 && grounded ? 1 : 0, dt * 2);
    // look-behind
    this.behind = approach(this.behind, this.lookBehind ? 1 : 0, dt / (tune.reduceMotion ? BEHIND_T_REDUCED : BEHIND_T));

    // ---- follow (onFootFollow 0.6 = designed rates; mobile 15% tighter)
    const fs = THREE.MathUtils.clamp(tune.follow, 0.1, 1) / 0.6 * (tune.mobile ? 1.15 : 1);
    const kh = k((this.ladder > 0.5 ? LADDER.follow : 16) * fs, dt);
    const kv = k(THREE.MathUtils.lerp(10, FALL.kv, this.fall) * fs, dt);
    const headY = Math.max(feet.y + 1.5, climbing ? (loco?.handY ?? feet.y + 2.1) + 0.2 : -Infinity);
    this.target.x += (feet.x - this.target.x) * kh;
    this.target.z += (feet.z - this.target.z) * kh;
    if (this.dropHold <= 0) this.target.y += (headY - this.target.y) * kv;

    // ---- recentre (GTA-style): the camera orbits freely and never turns the body; after ~1.75 s with no camera input
    // while moving away from it, it eases round behind the body. Not while aiming or looking back, and only when the body
    // is within ~100° of camera-forward, so a sideways stick never sends the player running in circles.
    if (tune.recentre !== false && !this.tight && loco?.heading !== undefined && speed > 1 && !aiming && this.behind === 0 && this.idleLookT > 1.75) {
      let d = loco.heading - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
      if (Math.abs(d) < 1.75) this.yaw += d * k(1.1 * fs0(tune), dt);
    }

    // ---- frame
    const yaw0 = this.yaw + Math.PI * (tune.reduceMotion ? ease(this.behind) : easeOut(this.behind));
    // close quarters from last frame's arm (the arm is solved below, after the pitch it depends on)
    this.closeBias = approach(this.closeBias, closePitchBias(this.armLen, this.pitch, this.camera.fov) * (1 - this.aim) * (1 - this.climb) * (1 - this.ladder), CLOSE.rate * dt);
    this.debug.closeBias = this.closeBias;
    const pitchBias = this.climb * CLIMB.pitch + this.ladder * LADDER.pitch + this.fall * FALL.pitch - this.alleyK * ALLEY_PITCH + this.closeBias;
    const pitch = THREE.MathUtils.clamp(this.pitch + pitchBias, -1.2, 0.85);
    const zoom = this.distance / 5.6;
    this.talk = approach(this.talk, this.talking && this.lookedT > 2 ? 1 : 0, dt / 1.2);
    let want = THREE.MathUtils.lerp(this.gaitArm * zoom * (1 - (this.calling ? CALL_IN : TALK_IN) * ease(this.talk)), AIM.arm, this.aim) + this.climb * CLIMB.arm + this.ladder * LADDER.arm + this.fall * FALL.arm;

    const { origin, back, right, pos } = this.v;
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const ph = this.physics;
    // ---- low ceiling: drop the pivot under it (the ball cast from inside a soffit hits at 0 and the lens lands on the head)
    const head = this.v.head.copy(this.target);
    const up = ph.world.castRay(new RAPIER.Ray({ x: head.x, y: feet.y + CEIL.from, z: head.z }, { x: 0, y: 1, z: 0 }), 2, true, undefined, this.filter, this.exclude)?.timeOfImpact;
    const roof = up === undefined || up < 1e-3 ? Infinity : feet.y + CEIL.from + up - RADIUS - CEIL.gap;
    if (head.y > roof) head.y = Math.max(feet.y + CEIL.minAbove, roof);
    this.debug.pivotDrop = this.target.y - head.y;
    // ---- swing: in a tight spot turn the camera round the player towards room (GTA-style; it turns the real yaw, so
    // stick-forward stays screen-forward). Look input cancels it and holds off the next search for a second.
    // Aiming, climbing, ladders and look-behind keep the straight arm.
    const swingable = this.tune.swing !== false && this.aim < 0.05 && this.climb < 0.05 && this.ladder < 0.05 && this.behind === 0;
    if (this.lookedT < 1 || !swingable) this.swing = 0;
    else if (this.swing === 0 && (this.swingT -= dt) <= 0) {
      this.swingT = SWING.every;
      const free = (a: number) => {
        const y = yaw0 + a, d = { x: Math.sin(y) * cp, y: -sp, z: Math.cos(y) * cp };
        return ph.world.castShape(head, this.rot, d, this.ball, 0, SWING.below * 2, true, undefined, this.filter, this.exclude)?.time_of_impact ?? SWING.below * 2;
      };
      const straight = free(0);
      this.tight = straight < SWING.below;
      if (this.tight) {
        let best = 0, bestScore = straight;
        for (const a of SWING.angles) { const sc = free(a) - SWING.cost * Math.abs(a); if (sc > bestScore + SWING.better) { best = a; bestScore = sc; } }
        if (best) { this.swing = best; this.debug.swings++; }
      }
    }
    let yaw = yaw0;
    if (this.swing) { const st = Math.sign(this.swing) * Math.min(Math.abs(this.swing), SWING.rate * dt); this.yaw += st; yaw += st; this.swing -= st; if (Math.abs(this.swing) < 1e-4) this.swing = 0; }
    this.debug.swing = this.swing;
    back.set(Math.sin(yaw) * cp, -sp, Math.cos(yaw) * cp);
    right.set(Math.cos(yaw), 0, -Math.sin(yaw));

    // ---- lateral probes from the head: alley detection, shoulder clamp, automatic swap
    const rHit = ph.world.castRay(new RAPIER.Ray(head, right), ALLEY_W, true, undefined, this.filter, this.exclude)?.timeOfImpact ?? null;
    const lHit = ph.world.castRay(new RAPIER.Ray(head, { x: -right.x, y: 0, z: -right.z }), ALLEY_W, true, undefined, this.filter, this.exclude)?.timeOfImpact ?? null;
    const alley = rHit !== null && lHit !== null;
    this.alleyK = approach(this.alleyK, alley ? 1 : 0, dt / 0.3);
    // swap timing
    this.swapAge = Math.min(1, this.swapAge + dt / SWAP_T);
    this.sideT = THREE.MathUtils.lerp(this.swapFrom, this.side, ease(this.swapAge));
    const nearHit = this.side === 1 ? rHit : lHit, farHit = this.side === 1 ? lHit : rHit;
    if (!aiming && speed > 0.5 && nearHit !== null && nearHit < AUTO_WALL && (farHit === null || farHit > 1.2) && this.behind === 0) {
      this.pinnedT += dt;
      if (this.pinnedT > AUTO_T) { this.pinnedT = 0; this.debug.autoSwaps++; this.startSwap(-this.side); }
    } else this.pinnedT = 0;
    const full = THREE.MathUtils.lerp(THREE.MathUtils.lerp(SHOULDER, ALLEY_SHOULDER, this.alleyK), AIM.shoulder, this.aim) * this.sideT;
    const rooted = (lateral: number) => {
    // never put the arm's root inside a wall: clamp to the near-side hit
    const sideHit = lateral >= 0 ? rHit : lHit;
    if (sideHit !== null) lateral = Math.sign(lateral) * Math.min(Math.abs(lateral), Math.max(0, sideHit - RADIUS - 0.05));
    // ...and sweep the camera's own ball out to the shoulder: one ray from the head misses a pillar's corner, the root
    // then started inside it and the arm cast from there put the lens inside the pillar (P0: black screen with the HUD
    // up when aiming beside the spawn pillar on iPhone; the aim shoulder is the widest)
    if (Math.abs(lateral) > 1e-3) {
      const dir = { x: right.x * Math.sign(lateral), y: 0, z: right.z * Math.sign(lateral) };
      const sh = ph.world.castShape(head, this.rot, dir, this.ball, 0, Math.abs(lateral), true, undefined, this.filter, this.exclude);
      if (sh) lateral = Math.sign(lateral) * Math.max(0, sh.time_of_impact - 0.02);
    }
    return lateral;
    };
    this.slide = approach(this.slide, this.slideTo, SLIDE.rate * dt);
    this.shoulder = rooted(full * this.slide);
    origin.copy(head).addScaledVector(right, this.shoulder);

    // ---- collision: sphere along the arm, two rays alongside it
    const max = want + 0.3;
    const armFree = (dir: { x: number; y: number; z: number }) => {
      const h = ph.world.castShape(origin, this.rot, dir, this.ball, 0, max, true, undefined, this.filter, this.exclude);
      let fb = h ? Math.max(0, h.time_of_impact - 0.02) : want;
      let f = fb, by = h && f < want ? 'ball' : '';
      const car = this.cars?.reach(origin, dir, max, RADIUS);
      if (car && car.hard < fb) { fb = f = car.hard; by = 'car'; }
      if (car && car.soft < f) { f = car.soft; by = 'car-'; }
      for (const s0 of [-SIDE, SIDE]) {
        // the ray starts this side of a wall he stands at: started in it, it was always blocked and the arm fell to its shortest
        const w = ph.world.castRay(new RAPIER.Ray(origin, { x: right.x * Math.sign(s0), y: 0, z: right.z * Math.sign(s0) }), SIDE, true, undefined, this.filter, this.exclude);
        const s = w ? Math.sign(s0) * Math.max(0, w.timeOfImpact - 0.05) : s0, o = { x: origin.x + right.x * s, y: origin.y, z: origin.z + right.z * s };
        const r = ph.world.castRay(new RAPIER.Ray(o, dir), max, true, undefined, this.filter, this.exclude);
        if (r && r.timeOfImpact - 0.2 < f) { f = Math.max(0, r.timeOfImpact - 0.2); by = s < 0 ? 'ray-' : 'ray+'; }
      }
      // in a room the lens is in it too: glass stops nobody's look, and he was in the cigar store while the picture was of its window from the street. Near the
      // door, where there is no room for it yet, it stays outside until he is a step farther in
      if (this.indoors?.(origin.x, origin.y - 1.5, origin.z)) for (let t = 0.6; t < f + 0.3; t += 0.3) if (!this.indoors(origin.x + dir.x * t, origin.y + dir.y * t - 1.5, origin.z + dir.z * t)) { if (t - 0.4 >= INDOOR_ARM && t - 0.4 < f) { f = t - 0.4; by = 'room'; } break; }
      return { f, fb, hit: !!h || by === 'car', by };
    };
    let arm = armFree(back), dirArm: THREE.Vector3 = back;
    if (this.aim > 0.05 || this.behind > 0) this.slideTo = 1;
    else if ((this.slideT -= dt) <= 0) {
      this.slideT = SLIDE.every; const at = (m: number) => { origin.copy(head).addScaledVector(right, rooted(full * m)); return armFree(back).f; };
      const home = Math.min(want, at(1)); let to = 1, best = home;
      if (home < SLIDE.below) for (const m of [0, -1]) { const f = Math.min(want, at(m)) + (m === this.slideTo ? 0.2 : 0); if (f > best + SLIDE.better) { best = f; to = m; } }
      this.slideTo = to; origin.copy(head).addScaledVector(right, this.shoulder);
    }
    // under a low ceiling an arm that rises behind (looking down) hits it at once: run it level instead when that's longer
    if (roof !== Infinity && back.y > 0.02 && arm.f < want) {
      const flat = this.v.flat.set(back.x, 0, back.z).normalize(), lv = armFree(flat);
      if (lv.f > arm.f + 0.3) { arm = lv; dirArm = flat; }
    }
    const hit = arm.hit; let free = arm.f;
    this.debug.armBy = arm.by + (dirArm === back ? '' : ' flat');
    const hard = Math.max(MIN_ARM, Math.min(want, arm.fb));
    if (this.lensCap !== Infinity && (speed > 0.5 || this.lookedT < 0.1 || aiming)) this.lensCap = Infinity;
    want = Math.max(MIN_ARM, Math.min(want, free, this.lensCap));
    // instant pull-in; ease back out at 2.5 m/s once clear for 0.25 s
    // "clear" means the arm could be longer than it is now; pinned at equal length doesn't count
    // A limit only the side rays see (the ball's own path is clear: a railing post or a pole beside the lens's path) pulls in
    // at SOFT_IN m/s rather than at once. Descending the BMT well, the pivot dropped through the railing's height, a side ray
    // clipped a post and the arm went 5.2 -> 0.6 m in one frame; the feet left the frame for ~0.8 s while it eased back out
    // (gameplay ds4). The ball's limit stays instant, so the lens never enters geometry; handoffs (lensT) stay instant too.
    if (want < this.armLen && hard > want && this.lensT <= 0) { this.armLen = Math.min(this.armLen, hard); want = Math.max(want, this.armLen - SOFT_IN * dt); }
    if (want < this.armLen - 0.3) this.debug.pullIn = `${arm.by}${dirArm === back ? '' : ' flat'} ${this.armLen.toFixed(2)}->${want.toFixed(2)} at ${origin.x.toFixed(2)},${origin.y.toFixed(2)},${origin.z.toFixed(2)} dir ${dirArm.x.toFixed(2)},${dirArm.y.toFixed(2)},${dirArm.z.toFixed(2)} roof ${roof === Infinity ? '-' : roof.toFixed(2)}`;
    if (want <= this.armLen + 1e-4) { this.armLen = want; this.clearT = 0; }
    else { this.clearT += dt; if (this.clearT >= CLEAR_HOLD) this.armLen = approach(this.armLen, want, EASE_OUT * dt); }
    // a hard floor: even at minimum arm, never let the lens end up past the hit
    const lens = hit && free < MIN_ARM ? Math.max(0.05, free) : this.armLen;
    pos.copy(origin).addScaledVector(dirArm, Math.min(this.armLen, lens));
    // ---- a car between the lens and him: over its roof, or in front of it (mission play)
    if (!this.cars || this.aim >= 0.05 || this.climb >= 0.05) this.round = { lift: 0, reach: 1 };
    else if ((this.carsT -= dt) <= 0) {
      this.carsT = CARS.every; const h0 = { x: head.x, y: feet.y + 1.55, z: head.z };
      this.round = overCars(h0, pos, this.cars.list(), (q) => { const x = q.x - h0.x, y = q.y - h0.y, z = q.z - h0.z, L = Math.hypot(x, y, z) || 1; return ph.world.castRay(new RAPIER.Ray(h0, { x: x / L, y: y / L, z: z / L }), L + RADIUS, true, undefined, this.filter, this.exclude) === null; }) ?? { lift: 0, reach: CARS.least };
    }
    { const r = this.lensT > 0 ? 1 : k(CARS.rate, dt); this.lift += (this.round.lift - this.lift) * r; this.near += (this.round.reach - this.near) * r; if (Math.abs(this.lift) < 0.005) this.lift = 0; if (this.near > 0.995) this.near = 1; }
    if (this.near < 1) pos.sub(origin).multiplyScalar(this.near).add(origin);
    pos.y += this.lift;
    // landing dip
    if (this.dipAge < 1) pos.y -= this.dip * Math.sin(Math.PI * this.dipAge);
    // terrain floor: only while the lead is at grade. heightAt knows nothing of subway wells or areaway stairs cut through
    // the sidewalk, so below grade it pinned the lens at street level and the feet left the frame (gameplay ds3, BMT well
    // at 40.4,-43.6: lens held at y 0.33 with the lead on the landing at -2.5). Below grade the arm's collider cast keeps
    // the lens out of the slab and walls.
    if (feet.y > heightAt(feet.x, feet.z) - BELOW_GRADE) pos.y = Math.max(pos.y, heightAt(pos.x, pos.z) + 0.35);
    if (this.shot) { this.camera.position.set(this.shot.eye.x, this.shot.eye.y, this.shot.eye.z); this.camera.lookAt(this.shot.at.x, this.shot.at.y, this.shot.at.z); if (this.camera.fov !== this.shot.fov) { this.shotFov ??= this.camera.fov; this.camera.fov = this.shot.fov; this.camera.updateProjectionMatrix(); } return; }
    if (this.shotFov !== null) { this.camera.fov = this.shotFov; this.shotFov = null; this.camera.updateProjectionMatrix(); }
    this.camera.position.copy(pos);
    if (this.lensT > 0) {
      this.lensT -= dt;
      if (this.swing === 0 && !this.tight && this.armLen > 2.5 && this.lookedT >= 1 && this.tune.swing !== false) { // open framing only: tight spots have the swing
        const hf = Math.atan(Math.tan(this.camera.fov * DEG / 2) * this.camera.aspect * LENS.edge), ball = this.lensBall;
        const side = (sgn: number) => { const y = yaw + sgn * hf; return ph.world.castShape(pos, this.rot, { x: -Math.sin(y), y: 0, z: -Math.cos(y) }, ball, 0, LENS.near, true, undefined, this.filter, this.exclude) !== null; };
        const left = side(1), right = side(-1); // yaw + is a turn to the left (forward is -sin/-cos)
        // (not back into the pillar the swing has just taken it away from: the lens leapt 1.7 m in a frame)
        if (left !== right) { const t = left ? -LENS.turn : LENS.turn, y = yaw + t; if (armFree({ x: Math.sin(y) * cp, y: dirArm.y, z: Math.cos(y) * cp }).f > this.armLen - 0.3) { this.swing = t; this.debug.lensTurns++; }
          // no room to turn (M1: the turn led into the Flatiron's shop front): nearer to him, past the post, till he moves or looks
          else for (let a = this.armLen - 0.4; a >= LENS.nearest; a -= 0.4) {
            const at = { x: origin.x + dirArm.x * a, y: origin.y + dirArm.y * a, z: origin.z + dirArm.z * a };
            if (![1, -1].some((sgn) => { const q = yaw + sgn * hf; return ph.world.castShape(at, this.rot, { x: -Math.sin(q), y: 0, z: -Math.cos(q) }, ball, 0, LENS.near, true, undefined, this.filter, this.exclude) !== null; })) { this.lensCap = a; this.debug.lensPulls++; break; }
          } }
      }
    }
    this.euler.set(pitch - Math.atan2(this.lift, Math.max(1.5, this.armLen * this.near)), yaw, 0); // (raised over a car: down at him)
    this.camera.quaternion.setFromEuler(this.euler);

    // ---- player fade when the lens is close
    const fade = this.armLen < FADE_ARM ? THREE.MathUtils.lerp(0.4, 1, (this.armLen - MIN_ARM) / (FADE_ARM - MIN_ARM)) : 1;
    const f = THREE.MathUtils.clamp(fade, 0.4, 1);
    if (Math.abs(f - this.fade) > 0.01) { this.fade = f; this.onPlayerFade?.(f); }

    // ---- FOV offset (aim, sprint kick), layered on whatever the host set
    const fovOff = AIM.fov * this.aim + (tune.reduceMotion ? 0 : GAIT.sprintFov * this.sprint * Math.min(1, tune.shake));
    if (this.camera.fov !== this.fovWritten) this.fovApplied = 0; // host changed the base (resize, settings)
    if (Math.abs(fovOff - this.fovApplied) > 0.01) {
      this.camera.fov += fovOff - this.fovApplied; this.fovApplied = fovOff; this.camera.updateProjectionMatrix();
    }
    this.fovWritten = this.camera.fov;

    const d = this.debug;
    d.arm = this.armLen; d.want = want; d.alley = alley; d.sideT = this.sideT; d.fovOffset = fovOff; d.clearT = this.clearT;
    d.ms = performance.now() - t0;
  }
}
