/**
 * Player driving (docs/HANDOFF_WIRING.md; gameplay contract §1, vehicles brief).
 *
 *  - Getting in: `use` near a car. Candidates are your own spawned cars, sim traffic (a carjack: the sim hands the
 *    car over with takeVehicle and the owner gives chase), and parked cars (sim.parkedCars). Gameplay decides the
 *    method from its theft rules (keys / unlocked / smash / carjack) and reports the crimes; a hot-wire follows
 *    when needed. The visual car becomes a physics Vehicle with the same model, paint and variant.
 *  - Driving: Input gas/brake/steer (pad triggers, touch pedals, WASD), handbrake on jump; the DriverAssist on touch
 *    and pad. A chase camera writes director.gameplay. The lead sits in the driver's seat (Character.setSeat).
 *  - Each frame: sim sees a vehicle actor; gameplay gets setContext({vehicle, speed, vehicleYaw}) and impacts
 *    through bindVehicles; audio has the engine attached; the hero ring upgrades the car's mesh.
 *  - Getting out: `use` below 3 m/s. The car stays where you left it (engine off, handbrake on).
 */
import * as THREE from 'three/webgpu';
import RAPIER from '../shared/rapier';
import type { Physics } from '../physics/Physics';
import type { Input } from '../input/Input';
import type { PlayerController } from '../player/PlayerController';
import type { Simulation } from '../sim';
import type { Gameplay } from '../gameplay';
import { DriverAssist, TOUCH_DEFAULTS, PAD_DEFAULTS, updateHeroRing, HERO_RING, type Vehicle, type VehicleFactory, type VehicleClass } from '../vehicles';
import { heightAt } from '../shared/terrain';
import { MODEL_BY_ID } from '../vehicles/models';
import { CarDoor, type SeatClip } from './CarDoor';
import type { MissionCar } from '../mission/MissionRuntime';

/** the id main.ts gives a parked car (renderer list, takenParked): from its kerb position */
export const parkedId = (x: number, z: number) => Math.round(x * 10) * 100003 + Math.round(z * 10);

type Quality = 'low' | 'medium' | 'high' | 'ultra';
export interface ParkedRef { id: number; vclass: string; variant: number; x: number; z: number; yaw: number }
interface Owned { v: Vehicle; vclass: string; detachAudio?: () => void; /** left by this lead when the story went over to another: kept where it stands for him */ keptFor?: string; /** where it last stood on the street */ stood?: { x: number; z: number; yaw: number } }

export interface DrivingDeps {
  quality: Quality; physics: Physics; scene: THREE.Object3D; input: Input; player: PlayerController;
  camera: THREE.PerspectiveCamera; factory: VehicleFactory; sim: Simulation | null;
  gameplay: () => Gameplay | null;
  lead: () => string;
  /** parked cars currently drawn (engine list); the one taken is hidden through `takenParked` */
  parked: () => readonly ParkedRef[];
  attachAudio?: (v: Vehicle, vclass: string) => (() => void) | undefined;
  /** seat the lead (Character.setSeat) or stand it up (null); a clip: on the way in or out */
  seat: (m: THREE.Matrix4 | null, passenger?: boolean, clip?: SeatClip | null, floor?: number) => void;
  /** the lead's body on foot while it walks to the door: ground point, facing (0 = +z), velocity. Without it (or with `doors` false) getting in and out is instant. */
  walk?: (x: number, y: number, z: number, yaw: number, vx: number, vz: number) => void;
  /** a hand on the car door's grip, every frame while it is there (Character.setGrip) */
  hand?(which: 'l' | 'r', at: THREE.Vector3 | null, what?: string): void;
  /** where the lead's body is now, and which way it faces (0 = +z) */
  body?: () => { x: number; y: number; z: number; yaw: number };
  /** the walkable surface */
  ground?: (x: number, z: number) => number;
  /** police close by: get in and out faster */
  hurry?: () => boolean;
  doors?: () => boolean;
  /** hands on the wheel (Character.setWheel), world space; null releases */
  wheel?: (w: { center: THREE.Vector3; axis: THREE.Vector3; up: THREE.Vector3; radius: number } | null, steer: number) => void;
}

/** roles of scene cars */
const SCENE = 'scene:';
/** a door of some 35 kg, shut by hand: its edge comes in at about 2 m/s, half its weight behind it (N·s) */
const DOOR_KNOCK = 35;
const ENTER_R = 3.2, GET_OUT_SPEED = 3;
/** not takeable yet: Driving seats the lead in cars only (vehicles' TwoWheeler has its own spawnBike and controls) */
export const TWO_WHEELS = new Set(['motorcycle', 'police_motorcycle', 'bicycle']);
/** prepare range (vehicles request 24): PERF's walk-up stands ~8 m from the car it takes */
const PREP_R = 8;
type Cand = { kind: 'own'; o: Owned } | { kind: 'traffic'; id: number; vclass: string; variant: number; x: number; z: number; yaw: number } | { kind: 'parked'; p: ParkedRef };

const UP = new THREE.Vector3();
/** Can this car still be driven? A cold parked car is ok; dead means no fuel, no battery or no engine left, or on its roof. */
export function carState(v: Vehicle): MissionCar['state'] {
  if (v.stage === 'destroyed') return 'destroyed';
  if (UP.set(0, 1, 0).applyQuaternion(v.object.quaternion).y < 0.2 && Math.abs(v.speed) < 0.5) return 'dead';
  const e = v.engine;
  if (v.components.engine <= 0.02) return 'dead'; // starts, stalls at once, starts again: never drivable
  if (e.running) return 'ok';
  return (e.fuelEnabled && e.fuel <= 0.05) || (e.batteryCharge <= 0.15 && Math.abs(v.speed) < 3) ? 'dead' : 'ok'; // rolling faster, it push-starts
}

/** Where somebody sits, looking where the car goes: vehicles face -Z, bodies +Z (unturned, everybody sat with his back to the windshield).
 *  8 cm into the cushion: at the seat's own height the crown of a tall man came through a sedan's roof. */
export const seatFacing = (v: { seatPose(s: 'driver' | 'passenger'): THREE.Matrix4 }, seat: 'driver' | 'passenger') => v.seatPose(seat).multiply(new THREE.Matrix4().makeRotationY(Math.PI).setPosition(0, -0.08, 0));

/** the cabin floor's height in the world (the sill's, a little over it): the heels rest on it. Trucks and buses: none, their seats are chairs */
export const seatFloor = (v: Vehicle) => (v.asset.spec.seats.driver[1] > 0.85 ? undefined : new THREE.Vector3(0, v.asset.spec.sillY + 0.06, 0).applyMatrix4(v.object.matrixWorld).y);

export class Driving {
  /** the car being driven, or null on foot */
  car: Owned | null = null;
  readonly cars: Owned[] = [];
  readonly takenParked = new Set<number>();
  private assist: DriverAssist;
  private listeners: Record<string, ((e: unknown) => void)[]> = {};
  private camPos = new THREE.Vector3(); private camLook = new THREE.Vector3(); private camInit = false;
  private tmp = new THREE.Vector3(); private fwd = new THREE.Vector3();
  lastEnter = '';
  /** the picture of getting in and out (CarDoor); the rules never wait for it */
  private door: CarDoor;
  /** what starts once the lead sits: the engine */
  private onSeated: (() => void) | null = null;
  /** the body is on its way in (the car waits) / on its way out (the player waits) */
  get entering() { return this.door.entering; }
  get leaving() { return this.door.leaving; }
  /** in the car, engine not started: `use` retries the hot-wire (time and noise are gameplay's) */
  hotwiring = false;

  /** `use` while in the car: retry a stalled hot-wire, else get out. Returns 'started' | 'exited' | 'stalled' | 'moving'. */
  useInCar(): 'started' | 'exited' | 'stalled' | 'moving' {
    const o = this.car; if (!o) return 'moving';
    // still outside the car: changed his mind. Half in: he sits first
    if (this.door.entering) return this.door.outside && this.callOff() ? 'exited' : 'moving';
    if (this.hotwiring) {
      const h = this.d.gameplay()?.hotwire();
      if (!h || h.ok) { this.hotwiring = false; o.v.hotwire(); o.v.ignition(true); return 'started'; }
      return 'stalled';
    }
    return this.tryExit(false, true) ? 'exited' : 'moving';
  }

  constructor(private d: DrivingDeps) {
    this.assist = new DriverAssist(d.input.isTouch ? TOUCH_DEFAULTS : PAD_DEFAULTS);
    this.door = new CarDoor({ walk: (...a) => d.walk?.(...a), seat: (m, side, c) => d.seat(m, side === 'passenger' && !c, c, this.car ? seatFloor(this.car.v) : undefined), hand: (...a) => d.hand?.(...a) }, seatFacing,
      (v) => { const c = v.body.collider(0) as RAPIER.Collider; return { ray: (ox, oy, oz, dx, dy, dz, max) => d.physics.ray(ox, oy, oz, dx, dy, dz, max, c), ground: (x, z) => d.ground?.(x, z) ?? heightAt(x, z) }; });
  }

  /** gameplay.bindVehicles target: impacts and destructions of every physics car */
  readonly binding = { on: (type: 'impact' | 'destroyed', cb: (e: unknown) => void) => { (this.listeners[type] ??= []).push(cb); } };
  private emit(type: string, e: unknown) { for (const cb of this.listeners[type] ?? []) cb(e); }

  /** in a car, at the wheel or beside whoever has it */
  get driving() { return this.car !== null || this.rides !== null; }
  /** the scene car the player sits in as a passenger (M25: beside Mayhew); he has no controls and cannot leave by himself */
  private rides: Owned | null = null;
  riding(id: string) { return !!this.rides && this.rides === this.roleCars.get(SCENE + id); }

  /** What `use` would do on foot near a car (for the prompt), or null. */
  nearestCar(): { kind: 'own' | 'traffic' | 'parked'; label: string } | null {
    const c = this.candidate(); if (!c) return null;
    return { kind: c.kind, label: c.kind === 'traffic' ? 'Take the car' : 'Get in' };
  }

  /** the car `use` takes: a mission's own car when it is in reach (dr15: a cab beside Delroy's was nearer and got carjacked),
   *  else the nearest */
  private candidate(): Cand | null {
    const all = this.candidates(ENTER_R, Infinity);
    return all.find((c) => c.kind === 'own' && this.roleOf.has(c.o)) ?? all[0] ?? null;
  }
  /** Takeable cars within `r` (edge distance), nearest first, at most `n` (vehicles request 24). */
  private candidates(r: number, n: number): Cand[] {
    const p = this.d.player.pos, out: { c: Cand; d: number }[] = [];
    for (const o of this.cars) { if (this.isScene(o)) continue; const q = o.v.object.position, dd = Math.hypot(q.x - p.x, q.z - p.z) - 1; if (dd < r) out.push({ c: { kind: 'own', o }, d: dd }); }
    for (const v of this.d.sim?.vehicles ?? []) {
      const dd = Math.hypot(v.x - p.x, v.z - p.z) - 1.2;
      if (dd < r && v.speed < 6 && !TWO_WHEELS.has(v.vclass) && v.vclass !== 'police' && v.vclass !== 'bus') out.push({ c: { kind: 'traffic', id: v.id, vclass: v.vclass, variant: v.variant, x: v.x, z: v.z, yaw: v.yaw }, d: dd });
    }
    for (const q of this.d.parked()) {
      if (this.takenParked.has(q.id) || TWO_WHEELS.has(q.vclass)) continue;
      const dd = Math.hypot(q.x - p.x, q.z - p.z) - 1.2; if (dd < r) out.push({ c: { kind: 'parked', p: q }, d: dd });
    }
    return out.sort((a, b) => a.d - b.d).slice(0, n).map((x) => x.c);
  }

  /** The model and pose tryEnter spawns a traffic or parked candidate with (shared with prepareNext, so a prepared car
   *  matches exactly and factory.spawn hands it back). */
  private spawnPlan(c: { kind: 'traffic'; vclass: string; variant: number; x: number; z: number; yaw: number } | { kind: 'parked'; p: ParkedRef }) {
    const src = c.kind === 'traffic' ? c : c.p;
    const { modelId } = this.d.factory.resolve(src.vclass as VehicleClass, src.variant);
    const pose = { x: src.x, y: heightAt(src.x, src.z) + 0.25, z: src.z, yaw: src.yaw };
    // parked spots sit tight to the kerb: clear the chassis off the kerb face, or it drags on the static
    // world (vehicles' diagnose(): fixed chassisContacts, rear wheels spinning, ~0.4 m/s²)
    if (c.kind === 'parked') {
      const rx = Math.cos(src.yaw), rz = -Math.sin(src.yaw), y0 = heightAt(src.x, src.z) + 0.06; // car's right
      for (const side of [1, -1]) {
        const hit = this.d.physics.ray(pose.x, y0, pose.z, rx * side, 0, rz * side, 2.0);
        if (hit !== null && hit < 1.35) { const push = 1.35 - hit; pose.x -= rx * side * push; pose.z -= rz * side * push; }
      }
    }
    return { modelId, pose, variant: src.variant };
  }

  /** Vehicles requests 22 and 24: build the cars tryEnter would take before the player presses use (vf.prepare stages
   *  them over a few frames, 400 m below their spots; factory.spawn then returns one). The two nearest takeable cars within
   *  PREP_R, but only a car the player is heading toward or has stopped near (walking past a row of parked cars does not
   *  stage them); one inside ENTER_R always. On foot only, once a frame; each plan (kerb ray) refreshes every 0.25 s. */
  private prepPlans = new Map<string, { t: number; plan: ReturnType<Driving['spawnPlan']> }>();
  private prepLast: { x: number; z: number } | null = null; private prepVel = { x: 0, z: 0 };
  private prepareNext(dt: number) {
    const f = this.d.factory as unknown as { prepare?: (w: unknown, s: unknown, m: string, p: unknown, v?: number) => boolean };
    if (!f.prepare) return;
    const p = this.d.player.pos;
    if (this.prepLast && Math.hypot(p.x - this.prepLast.x, p.z - this.prepLast.z) > 5) { this.prepLast = null; this.prepVel = { x: 0, z: 0 }; } // a teleport or the first step after driving
    if (this.prepLast && dt > 0) { const k = Math.min(1, dt * 4); this.prepVel.x += ((p.x - this.prepLast.x) / dt - this.prepVel.x) * k; this.prepVel.z += ((p.z - this.prepLast.z) / dt - this.prepVel.z) * k; }
    this.prepLast = { x: p.x, z: p.z };
    const sp = Math.hypot(this.prepVel.x, this.prepVel.z);
    const keep = new Set<string>(); let n = 0;
    for (const c of this.candidates(PREP_R, 3)) {
      if (c.kind === 'own') continue;
      if (n >= 2) break;
      const src = c.kind === 'traffic' ? c : c.p, dx = src.x - p.x, dz = src.z - p.z, dist = Math.hypot(dx, dz);
      const near = dist - 1.2 < ENTER_R, toward = sp < 0.5 || (this.prepVel.x * dx + this.prepVel.z * dz) / (sp * Math.max(dist, 1e-3)) > 0.5;
      if (!near && !toward) continue;
      n++;
      const key = c.kind === 'traffic' ? `t${c.id}` : `p${c.p.id}`; keep.add(key);
      let e = this.prepPlans.get(key);
      if (!e || (e.t -= dt) <= 0) this.prepPlans.set(key, e = { t: 0.25, plan: this.spawnPlan(c) });
      const { modelId, pose, variant } = e.plan;
      f.prepare(this.d.physics.world, this.d.scene, modelId, pose, variant);
    }
    for (const k of this.prepPlans.keys()) if (!keep.has(k)) this.prepPlans.delete(k);
  }

  /**
   * A mission's car (MissionRuntime vehicle_role.*, gameplay/narrative dr3): the role's class, parked at a kerb near
   * (x, z), unlocked with the keys in it. Returns its id; the same role returns the same car while it lives.
   * Where (gameplay dr4 / oversight: a mission-critical role is never null; vehicles request 26: long vehicles):
   *  0. a bus: the nearest free bus-stop zone (sim busStopsNear) at least L + 1 m long, 60 / 150 / 300 m.
 *  1. the sim's parked slots round (x, z) (not only the ones drawn near the player), 60 m then 150 m then 300 m.
   *     A car-length model takes the nearest slot. A longer one (L > 6 m) takes a run of consecutive occupied slots on
   *     one lane and kerb whose span covers L + 1 m, centred on the run, yawed along it.
   *  2. no slot: the nearest junction's arms, 18 m out, pushed to the kerb face by a ray (console.warn).
   *  3. nothing at all: (x, z) itself (console.warn). Whatever the spot, the body is pushed off a kerb face to W/2 + 0.25.
   */
  private roleCars = new Map<string, Owned>();
  /** model: an exact model id (narrative's content/vehicle_roles.json), else the class's model for the slot's variant. */
  placeRole(role: string, vclass: string, x: number, z: number, model?: string, yaw?: number): string | null {
    const have = this.roleCars.get(role); if (have && this.cars.includes(have)) return have.v.id;
    const spot = yaw === undefined ? this.roleSpot(vclass, x, z, model) : { x, z, yaw, variant: 0, taken: (this.d.sim?.parkedCars(x, z, 5) ?? []).map((c) => parkedId(c.x, c.z)) };
    const modelId = model ?? this.d.factory.resolve(vclass as VehicleClass, spot.variant).modelId;
    const spec = MODEL_BY_ID.get(modelId), W = spec?.W ?? 1.9;
    const pose = { x: spot.x, y: heightAt(spot.x, spot.z) + 0.25, z: spot.z, yaw: spot.yaw };
    this.clearKerb(pose, Math.max(1.35, W / 2 + 0.25));
    for (const id of spot.taken) this.takenParked.add(id);
    const v = this.d.factory.spawn(this.d.physics.world, this.d.scene, modelId, pose, spot.variant);
    v.setParked(true);
    const owned: Owned = { v, vclass }; this.cars.push(owned); this.wire(v); owned.detachAudio = this.d.attachAudio?.(v, vclass);
    this.roleCars.set(role, owned); this.roleOf.set(owned, role); this.roleSlot.set(owned, spot.taken);
    const g = this.d.gameplay();
    if (role.startsWith(SCENE)) return v.id; // no car of gameplay's: no keys in it, nobody's to steal
    if (g && !g.cars.cars.get(v.id)) g.cars.add({ id: v.id, vclass, colour: `#${((v as unknown as { paint?: number }).paint ?? 0x777777).toString(16).padStart(6, '0')}`, driver: null, x: pose.x, z: pose.z, locked: false });
    // his to drive: the job sends him to it (Delroy lends his cab, Nick's sedan is Nick's). Without an owner getting in was a theft, and M3 went on
    // with the police after him from the first fare (mission play, 24 Dec)
    const rec = g?.cars.cars.get(v.id); if (rec) { rec.owner = this.d.lead(); rec.keysIn = true; }
    return v.id;
  }
  /**
   * A car that belongs to a scene (gameplay, M25 "Get in the car"): parked at the free kerb place nearest (x, z), or exactly there with `yaw`. It is
   * nobody's to take and stays till `sceneCarGone`. Who sits in it: `scenePose`; the player: `ride` and `getOut`.
   */
  sceneCar(id: string, vclass: string, x: number, z: number, o: { model?: string; yaw?: number } = {}): string | null { return this.placeRole(SCENE + id, vclass, x, z, o.model, o.yaw); }
  sceneCarGone(id: string) { if (this.riding(id)) this.getOut(); this.releaseRole(SCENE + id); }
  private isScene(o: Owned) { return !!this.roleOf.get(o)?.startsWith(SCENE); }
  /** a seat of a scene car, in the world (Character.setSeat with the hip point); null: no such car */
  scenePose(id: string, seat: 'driver' | 'passenger'): THREE.Matrix4 | null { const o = this.roleCars.get(SCENE + id); return o && this.cars.includes(o) ? seatFacing(o.v, seat) : null; }
  /** a cutscene with a car of its own: ours is not drawn beside it */
  hideSceneCars(on: boolean) { for (const [r, o] of this.roleCars) if (r.startsWith(SCENE)) o.v.object.visible = !on; }
  /** the player gets in beside the driver */
  ride(id: string): boolean {
    const o = this.roleCars.get(SCENE + id); if (!o || !this.cars.includes(o) || this.car) return false;
    this.rides = o; this.camInit = false; this.d.player.collider.setEnabled(false); this.d.player.active = false; return true;
  }
  /** the player gets out on his side of the car */
  getOut(): THREE.Vector3 | null {
    const o = this.rides; if (!o) return null; this.rides = null;
    const door = o.v.entryPoints().doors.find((e) => e.seat === 'passenger')?.door ?? o.v.object.position.clone();
    this.d.gameplay()?.setContext({ vehicle: null }); this.d.seat(null); this.d.player.collider.setEnabled(true); this.d.player.teleport(door.x, heightAt(door.x, door.z) + 0.2, door.z, o.v.object.rotation.y); return door;
  }
  /** push a pose sideways off a kerb face (rays left and right at wheel height) to `clear` from its centre */
  private clearKerb(pose: { x: number; z: number; yaw: number }, clear: number) {
    const rx = Math.cos(pose.yaw), rz = -Math.sin(pose.yaw), y0 = heightAt(pose.x, pose.z) + 0.06;
    for (const side of [1, -1]) {
      const hit = this.d.physics.ray(pose.x, y0, pose.z, rx * side, 0, rz * side, clear + 0.5);
      if (hit !== null && hit < clear) { const push = clear - hit; pose.x -= rx * side * push; pose.z -= rz * side * push; }
    }
  }
  private roleSpot(vclass: string, x: number, z: number, model?: string): { x: number; z: number; yaw: number; variant: number; taken: number[] } {
    const L = model ? MODEL_BY_ID.get(model)?.L ?? 4.8 : vclass === 'bus' ? 12.2 : 4.8, long = L > 6;
    const sim = this.d.sim;
    // a bus (vehicles request 26, sim b4ed07d3 busStopsNear): the nearest free bus-stop zone long enough, centred in it
    const isBus = (model ? MODEL_BY_ID.get(model)?.cls : vclass) === 'bus';
    if (sim && isBus) for (const R of [60, 150, 300]) {
      const zs = sim.busStopsNear(x, z, R).filter((b) => b.len >= L + 1 && !this.takenParked.has(parkedId(b.x, b.z)));
      if (!zs.length) continue;
      zs.sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
      const b = zs[0];
      return { x: b.x, z: b.z, yaw: b.yaw, variant: 0, taken: [parkedId(b.x, b.z)] };
    }
    if (sim) for (const R of [60, 150, 300]) {
      const all = sim.parkedCars(x, z, R).map((c) => ({ ...c, id: parkedId(c.x, c.z) })).filter((c) => !this.takenParked.has(c.id));
      if (!all.length) continue;
      all.sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
      if (!long) { const c = all[0]; return { x: c.x, z: c.z, yaw: c.yaw, variant: c.variant, taken: [c.id] }; }
      for (const seed of all) {
        const row = all.filter((c) => c.lane === seed.lane && c.side === seed.side).sort((a, b) => a.s - b.s);
        const i0 = row.indexOf(seed);
        // grow a window of consecutive slots (gaps under 8 m) round the seed until its span covers L + 1
        for (let lo = Math.max(0, i0 - 3); lo <= i0; lo++) {
          let span = 0, hi = lo;
          for (; hi < row.length; hi++) {
            if (hi > lo && row[hi].s - row[hi - 1].s > 8) break;
            span = row[hi].s - row[lo].s + (row[lo].len + row[hi].len) / 2;
            if (span >= L + 1) break;
          }
          if (hi >= row.length || span < L + 1 || hi < i0) continue;
          const run = row.slice(lo, hi + 1), a = run[0], b = run[run.length - 1];
          const yaw = Math.hypot(b.x - a.x, b.z - a.z) > 1 ? Math.atan2(-(b.x - a.x), -(b.z - a.z)) : seed.yaw;
          // keep the slots' facing (the heading points with or against s): pick the run yaw closest to the seed's
          const fy = Math.cos(yaw - seed.yaw) >= 0 ? yaw : yaw + Math.PI;
          return { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, yaw: fy, variant: seed.variant, taken: run.map((c) => c.id) };
        }
      }
    }
    // no parked slot: a junction arm, out from the corner, at the kerb
    const js = sim?.nearestIntersections(x, z, 300, 4) ?? [];
    let best: { x: number; z: number; yaw: number } | null = null, bd = Infinity;
    for (const J of js) for (const ay of J.armYaw) {
      const dx = -Math.sin(ay), dz = -Math.cos(ay), px = J.x + dx * (18 + L / 2), pz = J.z + dz * (18 + L / 2);
      const d = Math.hypot(px - x, pz - z); if (d < bd) { bd = d; best = { x: px, z: pz, yaw: ay + Math.PI }; }
    }
    if (best) {
      // slide right toward the kerb face (the car faces back toward the junction, kerb on its right)
      const rx = Math.cos(best.yaw), rz = -Math.sin(best.yaw), hit = this.d.physics.ray(best.x, heightAt(best.x, best.z) + 0.06, best.z, rx, 0, rz, 12);
      if (hit !== null && hit > 1.5) { best.x += rx * (hit - 1.5); best.z += rz * (hit - 1.5); }
      console.warn(`[driving] placeRole ${vclass}: no free parked slot within 300 m of (${x.toFixed(0)}, ${z.toFixed(0)}); kerb by the junction at (${best.x.toFixed(0)}, ${best.z.toFixed(0)})`);
      return { ...best, variant: 0, taken: [] };
    }
    console.warn(`[driving] placeRole ${vclass}: no parked slot or junction near (${x.toFixed(0)}, ${z.toFixed(0)}); placed at the point`);
    return { x, z, yaw: 0, variant: 0, taken: [] };
  }
  private roleOf = new Map<Owned, string>();
  private roleSlot = new Map<Owned, number[]>();
  /** The story goes over to another lead: this one gets out, and his car waits for him (one each). */
  leaveFor(lead: string) {
    if (this.door.leaving) this.interrupt();
    const o = this.car; if (!o) return;
    for (const c of this.cars) if (c.keptFor === lead) c.keptFor = undefined;
    this.tryExit(true); o.keptFor = lead;
  }
  /** This lead is being played again: his car is an ordinary one from here on. */
  backTo(lead: string) { for (const c of this.cars) if (c.keptFor === lead) c.keptFor = undefined; }
  /** The mission ended: its car goes unless the player is driving it (then it stays an ordinary owned car). */
  releaseRole(role: string) {
    const o = this.roleCars.get(role); if (!o) return;
    this.roleCars.delete(role); this.roleOf.delete(o);
    const slot = this.roleSlot.get(o); this.roleSlot.delete(o);
    // a wreck lets the player out beside it (a retry moves them to the checkpoint; the car would drag them back)
    if (this.car === o) { if (carState(o.v) !== 'ok') this.tryExit(true); return; }
    const rec = this.d.gameplay?.()?.cars.cars.get(o.v.id); if (rec && !rec.stolenBy) { rec.owner = 'npc'; rec.keysIn = false; } // the job is over: nobody's car to keep, or to save
    const k = this.cars.indexOf(o);
    // never driven away: the parked car that stood in that spot comes back
    if (k >= 0) { o.detachAudio?.(); o.v.dispose(); this.cars.splice(k, 1); for (const id of slot ?? []) this.takenParked.delete(id); }
  }
  /** A mission car's place and state (MissionRuntime.missionVehicle); null when it no longer exists. */
  roleState(role: string): MissionCar | null {
    const o = this.roleCars.get(role); if (!o || !this.cars.includes(o)) return null;
    const p = o.v.object.position;
    return { x: p.x, z: p.z, state: carState(o.v) };
  }
  /** the id of the car being driven */
  get drivingId(): string | null { return this.car?.v.id ?? null; }

  /**
   * `use` on foot: try to get into the nearest car. Returns true if the player is now driving. `show`: the lead walks to the door and gets in
   * (the car waits for it); without it he sits at once, as scripts expect.
   */
  tryEnter(show = false): boolean {
    if (this.door.leaving) return false;
    const c = this.candidate(); if (!c) return false;
    let owned: Owned, id: string, vclass: string, driver: string | null = null;
    if (c.kind === 'own') { owned = c.o; id = owned.v.id; vclass = owned.vclass; }
    else {
      const src = c.kind === 'traffic' ? c : c.p;
      vclass = src.vclass;
      if (c.kind === 'traffic') {
        const took = this.d.sim?.takeVehicle(c.id); if (!took) return false;
        driver = took.ownerPedId >= 0 ? `ped:${took.ownerPedId}` : 'npc';
      } else this.takenParked.add(c.p.id);
      const { modelId, pose } = this.spawnPlan(c);
      const v = this.d.factory.spawn(this.d.physics.world, this.d.scene, modelId, pose, src.variant);
      owned = { v, vclass }; this.cars.push(owned); id = v.id; this.wire(v);
      owned.detachAudio = this.d.attachAudio?.(v, vclass);
    }
    // gameplay's theft rules: register the car once, pick the method, report crimes
    const g = this.d.gameplay();
    if (g) {
      const lead = this.d.lead();
      if (!g.cars.cars.get(id)) g.cars.add({ id, vclass, colour: `#${((owned.v as unknown as { paint?: number }).paint ?? 0x777777).toString(16).padStart(6, '0')}`, driver, x: owned.v.object.position.x, z: owned.v.object.position.z, ...(driver ? { locked: false } : {}) });
      // garage work (gameplay request 21): fit what gameplay says is installed, and tell it what the car now looks like
      const gm = g as unknown as { installedMods?(car: string): string[]; setVehicleDescription?(car: string, d: unknown): void };
      const vm = owned.v as unknown as { installMod?(id: string): unknown; description?(): unknown };
      for (const m of gm.installedMods?.(id) ?? []) vm.installMod?.(m);
      if (vm.description) gm.setVehicleDescription?.(id, vm.description());
      // the job's car goes with the job: whoever leads by now has the keys (it was parked for the one who led when the job began)
      { const rec = this.roleOf.has(owned) ? g.cars.cars.get(id) : null; if (rec && !rec.stolenBy) { rec.owner = lead; rec.keysIn = true; } }
      const methods = g.cars.methods(id, lead);
      const method = methods.includes('keys') ? 'keys' : methods.includes('carjack') ? 'carjack' : methods.includes('unlocked') ? 'unlocked' : 'smash';
      const res = g.enterCar(id, method as never);
      this.lastEnter = method;
      if (res && 'ok' in res && !res.ok) return false;
      // hot-wiring can stall (gameplay emits notice 'stalled'): the engine stays off until a retry on `use` succeeds
      if (res && (res as { needsHotwire?: boolean }).needsHotwire) { const h = g.hotwire(); if (h && h.ok) owned.v.hotwire(); else this.hotwiring = true; }
      if (method === 'smash') owned.v.breakWindow('left');
    }
    const start = () => { owned.v.setParked(false); if (!this.hotwiring) owned.v.ignition(true, { key: true }); };
    owned.v.isPlayer = true; (owned.v as unknown as { driverId?: string }).driverId = 'player';
    this.car = owned; this.camInit = false; this.camEase = 0; this.onSeated = null;
    // the way is looked at before the lead's own collider goes: rays start clear of it
    if (show && this.canShow(owned.v) && this.door.begin(owned.v, this.d.body!(), this.d.hurry?.() ?? false)) {
      this.onSeated = start; owned.v.setParked(true); // (a brake held at a standstill is reverse: the car crept away from him)
      this.camPos.copy(this.d.camera.position); this.d.camera.getWorldDirection(this.camLook).multiplyScalar(6).add(this.camPos); this.camInit = true; this.camEase = 1.2; // from the shoulder to the chase view, not a cut
    } else start();
    this.d.player.collider.setEnabled(false); this.d.player.active = false;
    return true;
  }

  private canShow(v: Vehicle) { return (this.d.doors?.() ?? true) && !!this.d.walk && !!this.d.body && v.speed < 1; }
  /** Not getting in after all (pressed again, hit on the way): the lead stands where his body is, the car stays with its engine off. */
  callOff(): boolean {
    if (!this.car || !this.door.outside) return false;
    const at = this.door.spot; this.stepOut(this.car, new THREE.Vector3(at.x, at.y, at.z), at.yaw - Math.PI); return true;
  }
  /** Something hit the lead on his way in or out: still outside he stays outside, else he is seated (or out) at once. */
  interrupt() {
    if ((!this.door.entering && !this.door.leaving) || this.callOff()) return;
    const inside = this.door.entering; this.door.stop(); if (inside) { this.onSeated?.(); this.onSeated = null; } else this.d.seat(null);
  }

  /** The police have him on his way in or out: half in, they have him out again beside the door, and the engine never starts. */
  caught() { if (!this.door.entering) this.interrupt(); else if (!this.callOff()) this.tryExit(true); }

  /** `use` while driving: get out when slow enough. Returns the door point, or null if still moving. `show`: by the door, as in tryEnter. */
  tryExit(force = false, show = false): THREE.Vector3 | null {
    const o = this.car; if (!o || (!force && o.v.speed > GET_OUT_SPEED)) return null;
    if (show && this.canShow(o.v) && !this.door.entering) {
      // room beside the door for the body and the swing
      const spot = this.door.exitSpot(o.v), q = o.v.object.position, dx = spot.x - q.x, dz = spot.z - q.z, n = Math.hypot(dx, dz) || 1;
      if (this.d.physics.ray(q.x, q.y + 0.7, q.z, dx / n, 0, dz / n, n + 0.35, o.v.body.collider(0) as RAPIER.Collider) === null && this.door.leave(o.v, this.d.hurry?.() ?? false)) {
        // the clip ends turned 60 degrees out from the car
        this.stepOut(o, spot, new THREE.Euler().setFromQuaternion(o.v.object.quaternion, 'YXZ').y + Math.PI / 3, true); return spot;
      }
    }
    const door = o.v.entryPoints().doors.find((e) => e.seat === 'driver')?.door ?? o.v.object.position.clone();
    this.stepOut(o, door, o.v.object.rotation.y);
    return door;
  }
  /** The player is on foot again at `door`. `shown`: the body follows by itself (this.door). */
  private stepOut(o: Owned, door: THREE.Vector3, heading: number, shown = false) {
    this.onSeated = null; if (!shown) this.door.stop();
    o.v.setInput({ throttle: 0, brake: 1, steer: 0, handbrake: true }); o.v.ignition(false); o.v.setParked(true);
    o.v.isPlayer = false;
    this.car = null;
    this.d.wheel?.(null, 0);
    if (!shown) this.d.seat(null);
    // (stepping out he stands on the road already: put down 20 cm over it he fell for a tenth of a second, arms out)
    const road = shown ? this.d.ground?.(door.x, door.z) : undefined, y = road === undefined ? heightAt(door.x, door.z) + 0.2 : road + 0.02;
    this.d.player.collider.setEnabled(true);
    this.d.player.teleport(door.x, y, door.z, heading);
    this.d.gameplay()?.exitCar();
  }

  /** behind a black picture (a jump): the car stands, whatever the player is holding */
  held = false;
  /** the car he is in stands or rolls on its wheels */
  get upright() { const o = this.car ?? this.rides; return !!o && UP.set(0, 1, 0).applyQuaternion(o.v.object.quaternion).y > 0.6; }
  /** The car he is in, put down somewhere else as it is: upright, standing, its engine as it was (engine/cityEdge.ts). */
  putBack(s: { x: number; z: number; yaw: number }) {
    const o = this.car ?? this.rides; if (!o) return;
    o.v.setPose({ x: s.x, y: heightAt(s.x, s.z) + 0.3, z: s.z, yaw: s.yaw }); this.camInit = false;
    this.d.player.teleport(s.x, heightAt(s.x, s.z) + 0.3, s.z, s.yaw);
  }
  /** Cars nobody sits in that fell through the street: a job's or a kept one goes back to where it stood, any other is gone. */
  private catchFallen() {
    for (let k = this.cars.length - 1; k >= 0; k--) {
      const o = this.cars[k]; if (o === this.car || o === this.rides) continue;
      const p = o.v.object.position, g = heightAt(p.x, p.z);
      if (p.y > g - 5) { if (Math.abs(p.y - g) < 1.5) (o.stood ??= { x: 0, z: 0, yaw: 0 }, o.stood.x = p.x, o.stood.z = p.z, o.stood.yaw = o.v.object.rotation.y); continue; }
      if (o.stood && (this.roleOf.has(o) || o.keptFor)) { o.v.setPose({ ...o.stood, y: heightAt(o.stood.x, o.stood.z) + 0.3 }); continue; }
      console.warn(`[driving] ${o.v.id} fell through the street at ${p.x.toFixed(0)}, ${p.z.toFixed(0)}`); o.detachAudio?.(); o.v.dispose(); this.cars.splice(k, 1);
    }
  }

  /** Every fixed physics step (before world.step). */
  fixed(h: number) {
    const i = this.d.input;
    for (const o of this.cars) {
      if (o === this.car && this.door.entering) o.v.setInput({ throttle: 0, brake: 0, steer: 0, handbrake: true });
      else if (o === this.car && !this.held) {
        const raw = { throttle: i.gas, brake: i.brake, steer: i.move.x, handbrake: i.isHeld('jump') };
        o.v.setInput(i.activeDevice === 'kbm' ? raw : this.assist.apply(raw, o.v, h));
      } else o.v.setInput({ throttle: 0, brake: 1, steer: 0, handbrake: true });
      o.v.update(h);
    }
  }

  /** The car feels him: the springs give under his weight on his side, and the door rocks it as it shuts. */
  private borne: { v: Vehicle; open: Partial<Record<'driver' | 'passenger', number>> } | null = null;
  private weigh() {
    const v = this.door.car ?? this.car?.v ?? null, B = this.borne; if (B && v && B.v !== v) B.v.physics?.riders.delete('lead');
    if (v && B?.v !== v) this.borne = { v, open: {} }; const b = this.borne; if (!b?.v.physics) return;
    if ((b.v as unknown as { disposed?: boolean }).disposed) { this.borne = null; return; }
    const w = this.door.car === b.v ? this.door.weight : this.car?.v === b.v ? 1 : 0; if (w > 0) { const s = this.tmp.setFromMatrixPosition(b.v.seatPose('driver')).applyMatrix4(this.toCar.copy(b.v.object.matrixWorld).invert()); b.v.physics.riders.set('lead', { x: s.x, y: s.y, z: s.z, kg: 78 * w }); } else b.v.physics.riders.delete('lead');
    for (const side of ['driver', 'passenger'] as const) { const a = b.v.doorOpen(side) ?? 0, d = b.v.doorData?.find((x) => x.seat === side); if (d && a < 0.02 && (b.open[side] ?? 0) >= 0.02) b.v.physics.knock(d.handle[0], d.handle[1], d.handle[2], DOOR_KNOCK); b.open[side] = a; }
  }
  private toCar = new THREE.Matrix4();

  /** Every frame after physics: seat, player position, actors, gameplay context, camera, hero ring, despawn. */
  update(dt: number, night: number, cam: THREE.PerspectiveCamera) {
    if (this.door.elsewhere(this.d.player.pos)) this.d.seat(null);
    const o = this.car, r = this.rides, step = this.door.update(dt); this.weigh();
    if (step === 'seated') { this.onSeated?.(); this.onSeated = null; } else if (step === 'out') this.d.seat(null);
    if (r) {
      const p = r.v.object.position; this.d.seat(seatFacing(r.v, 'passenger'), true, null, seatFloor(r.v)); this.d.player.teleport(p.x, p.y, p.z, r.v.object.rotation.y);
      this.d.gameplay()?.setContext({ vehicle: { id: r.v.id, vclass: r.vclass, seat: 'passenger' } as never, speed: 0, vehicleYaw: r.v.object.rotation.y }); this.chase(dt, cam, r.v);
    } else if (o) {
      const p = o.v.object.position;
      const inside = !this.door.entering;
      if (inside) this.d.seat(seatFacing(o.v, 'driver'), false, null, seatFloor(o.v));
      // hands on the real rim (vehicles steeringWheelPose: centre/axis/up/radius in world space; the rim turns with steer)
      if (this.d.wheel && inside) {
        const w = o.v.steeringWheelPose();
        this.d.wheel({ center: w.centre, axis: w.axis, up: w.up, radius: w.radius }, Math.max(-1, Math.min(1, this.d.input.move.x)));
      }
      // the player stays with the car (streaming, physics colliders, the UI and sim focus read player.pos)
      this.d.player.teleport(p.x, p.y, p.z, o.v.object.rotation.y);
      o.v.setLights({ head: night > 0.25 });
      const g = this.d.gameplay();
      g?.setContext({ vehicle: { id: o.v.id, vclass: o.vclass, colour: `#${((o.v as unknown as { paint?: number }).paint ?? 0x777777).toString(16).padStart(6, '0')}` }, speed: o.v.speed, vehicleYaw: o.v.object.rotation.y });
      this.chase(dt, cam);
    } else if (this.d.player.active) this.prepareNext(dt);
    updateHeroRing(this.cars.map((c) => c.v), cam.position, HERO_RING[this.d.quality]);
    this.catchFallen();
    // cars left far behind go back to the pool
    for (let k = this.cars.length - 1; k >= 0; k--) {
      const c = this.cars[k]; if (c === this.car) continue;
      if (!this.roleOf.has(c) && !c.keptFor && c.v.object.position.distanceTo(this.d.player.pos as unknown as THREE.Vector3) > 260) { c.detachAudio?.(); c.v.dispose(); this.cars.splice(k, 1); }
    }
  }

  /** Sim actor for the car being driven (replaces the on-foot player actor). */
  actor() {
    const o = this.car; if (!o) return null;
    const lv = o.v.body.linvel(), p = o.v.object.position;
    return { id: 'player', kind: 'vehicle' as const, x: p.x, z: p.z, vx: lv.x, vz: lv.z, radius: 2.6 };
  }

  /** Bridge one vehicle's events to gameplay (called for every spawned car). */
  wire(v: Vehicle) {
    v.on('impact', (e) => {
      const ev = e as { closingSpeed: number; speedChange: number; otherVehicleId: string | null };
      const mine = this.car?.v === v;
      this.emit('impact', { vehicleId: v.id, speed: ev.closingSpeed, dv: ev.speedChange, occupant: mine ? 'player' : undefined, driver: mine ? 'player' : undefined });
    });
    v.on('destroyed', () => this.emit('destroyed', { vehicleId: v.id }));
  }

  /** who speaks to the player in his car, and from where the camera shows him (engine/sceneFrame carTalk); null: behind the car as ever */
  talk: { from: { x: number; y: number; z: number }; to: { x: number; y: number; z: number } } | null = null;
  /** seconds left of the slower swing from the shoulder to the chase view */
  private camEase = 0;
  private chase(dt: number, cam: THREE.PerspectiveCamera, v = this.car!.v) {
    const p = v.object.position;
    this.fwd.set(0, 0, -1).applyQuaternion(v.object.quaternion); this.fwd.y = 0; this.fwd.normalize();
    const speed = v.speed, back = 6.2 + Math.min(2.5, speed * 0.06), up = 2.3 + Math.min(0.8, speed * 0.02);
    const want = this.tmp.copy(p).addScaledVector(this.fwd, -back); want.y = p.y + up;
    // keep walls out of the frame: pull in along the ray from the roof
    const roofY = p.y + 1.6, dx = want.x - p.x, dy = want.y - roofY, dz = want.z - p.z, L = Math.hypot(dx, dy, dz);
    const hit = this.d.physics.ray(p.x, roofY, p.z, dx / L, dy / L, dz / L, L, v.body.collider(0) as RAPIER.Collider);
    if (hit !== null) want.set(p.x + (dx / L) * Math.max(1.2, hit - 0.3), roofY + (dy / L) * Math.max(1.2, hit - 0.3), p.z + (dz / L) * Math.max(1.2, hit - 0.3));
    const look = new THREE.Vector3().copy(p).addScaledVector(this.fwd, 4 + speed * 0.15); look.y = p.y + 1.1;
    if (this.talk && speed < 1) { want.set(this.talk.from.x, this.talk.from.y, this.talk.from.z); look.set(this.talk.to.x, this.talk.to.y + 1.35, this.talk.to.z); }
    const slow = this.camEase > 0 ? 0.4 : 1; this.camEase -= dt;
    const k = this.camInit ? 1 - Math.exp(-dt * (this.talk ? 3 : 6) * slow) : 1;
    this.camPos.lerp(want, k); this.camLook.lerp(look, this.camInit ? 1 - Math.exp(-dt * 9 * slow) : 1); this.camInit = true;
    cam.position.copy(this.camPos); cam.lookAt(this.camLook);
  }
}
