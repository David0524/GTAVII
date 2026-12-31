import RAPIER from './rapier';
import * as THREE from 'three/webgpu';
import type { ModelSpec, PhysicsSpec } from './gen/spec';
import type { GeneratedModel } from './gen/body';
import { GROUPS, G as CG, groups } from '../shared/physicsGroups';

/** Wheel rays ride on the world, other vehicles and props; never on people (shared contract). */
export const WHEEL_RAY_GROUPS = groups(0xffff, CG.WORLD | CG.VEHICLE | CG.PROP);

export interface DriveInput {
  throttle: number; brake: number; steer: number; handbrake: boolean;
  /** Extra steering angle (rad) that bypasses the speed-sensitive reduction: assist counter-steer. */
  steerExtra?: number;
}

export interface WheelState {
  /** Local mount (hardpoint) and wheel geometry. */
  hp: THREE.Vector3; r: number; front: boolean; side: 1 | -1; dual: boolean;
  restLen: number; k: number; c: number;
  /** Shot-out / blown tyre: runs on the rim. */
  flat: boolean;
  /** Torn off in a crash: no suspension or tyre force; that corner of the chassis drops and drags. */
  missing?: boolean;
  len: number; prevLen: number; contact: boolean;
  load: number; steer: number;
  spin: number; omega: number;
  /** Slip speed (m/s) at the contact patch; > ~2 is an audible skid. */
  slip: number; locked: boolean; spinning: boolean;
  point: THREE.Vector3; normal: THREE.Vector3;
  /** Collider the wheel is resting on (for surface queries). */
  ground: RAPIER.Collider | null;
}

const G = 9.81;
const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _up = new THREE.Vector3(), _fw = new THREE.Vector3(), _rt = new THREE.Vector3();
const _hp = new THREE.Vector3(), _o = new THREE.Vector3(), _f = new THREE.Vector3(), _s = new THREE.Vector3(), _n = new THREE.Vector3(), _cp = new THREE.Vector3(), _imp = new THREE.Vector3(), _bf = new THREE.Vector3();
const vec = (v: THREE.Vector3) => ({ x: v.x, y: v.y, z: v.z });

/**
 * Raycast vehicle on a Rapier rigid body. Soft springs, light damping and a high centre of mass
 * give the 1970s wallow (roll, dive, squat) as emergent behaviour rather than faked animation.
 * Call `step(dt)` once per physics step, before or after world.step() (it applies impulses that
 * the next world.step() integrates).
 */
/** Colliders that push cars without damaging them (kinematic animals and carts; see sampleContacts). */
const SOFT_COLLIDERS = new Set<number>();
export function markSoftCollider(handle: number, soft = true) { if (soft) SOFT_COLLIDERS.add(handle); else SOFT_COLLIDERS.delete(handle); }

export class VehiclePhysics {
  readonly body: RAPIER.RigidBody;
  readonly colliders: RAPIER.Collider[] = [];
  readonly wheels: WheelState[] = [];
  readonly input: DriveInput = { throttle: 0, brake: 0, steer: 0, handbrake: false };
  readonly mass: number;
  /** Signed speed along the vehicle's forward axis (m/s). */
  speed = 0;
  rpm = 800; gear = 1; reverse = false;
  /** 0..1 engine load (effective throttle incl. shift torque cut), for audio. */
  load = 0;
  /** 0..1 engine power multiplier (engine systems + damage). */
  power = 1;
  /** Runtime modifiers set by the vehicle each step (condition, damage, weather). */
  readonly mods = { brake: 1, mu: 1, steerBias: 0, engineOn: true };
  private comZ = 0; private inertia = { x: 1, y: 1, z: 1 };
  private shiftT = 0; private revT = 0; private steerNow = 0;
  /** Brake level (0..1) that, held at a standstill for reverseDelay seconds, selects reverse. */
  reverseBrakeThreshold = 0.6;
  reverseDelay = 0.5;
  /** Idle creep of the automatic in Drive/Reverse (fraction of g), as period torque converters did. */
  creep = 0.035;
  /** Transmission in Park: no creep, wheels held (set when the driver gets out). */
  parked = false;
  private ray: RAPIER.Ray;
  private zF: number; private zR: number;

  constructor(readonly world: RAPIER.World, readonly spec: ModelSpec, gen: GeneratedModel, pose: { x: number; y: number; z: number; yaw: number }, public p: PhysicsSpec = spec.physics) {
    this.mass = p.mass;
    _q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), pose.yaw);
    const bd = RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(pose.x, pose.y, pose.z)
      .setRotation({ x: _q.x, y: _q.y, z: _q.z, w: _q.w })
      .setLinearDamping(0.01).setAngularDamping(0.35)
      .setCcdEnabled(true).setCanSleep(true);
    this.body = world.createRigidBody(bd);
    const fronts = gen.wheels.filter((w) => w.front), rears = gen.wheels.filter((w) => !w.front);
    this.zF = fronts[0].z; this.zR = rears[0].z;
    const comZ = this.comZ = this.zR + p.frontWeight * (this.zF - this.zR);
    const L = gen.maxZ - gen.minZ, W = gen.halfW * 2, H = gen.height * 0.8;
    const inertia = this.inertia = { x: (p.mass / 12) * (H * H + L * L) * 0.8, y: (p.mass / 12) * (W * W + L * L) * 0.8, z: (p.mass / 12) * (W * W + H * H) * 0.75 };
    gen.colliders.forEach((c, i) => {
      const cd = RAPIER.ColliderDesc.cuboid(c.hx, c.hy, c.hz).setTranslation(c.cx, c.cy, c.cz)
        .setFriction(0.3).setRestitution(0.05)
        .setActiveEvents(RAPIER.ActiveEvents.CONTACT_FORCE_EVENTS)
        .setCollisionGroups(GROUPS.vehicle);
      // NB: collider mass properties are expressed in the collider's own frame
      if (i === 0) cd.setMassProperties(p.mass, { x: -c.cx, y: p.comY - c.cy, z: comZ - c.cz }, inertia, { x: 0, y: 0, z: 0, w: 1 });
      else cd.setMass(0);
      this.colliders.push(world.createCollider(cd, this.body));
    });

    for (const w of gen.wheels) {
      const share = (w.front ? p.frontWeight : 1 - p.frontWeight) / 2;
      const mw = p.mass * share;
      const f = w.front ? p.freqF : p.freqR;
      const k = mw * (2 * Math.PI * f) ** 2;
      const staticComp = (mw * G) / k;
      const c = 2 * p.zeta * Math.sqrt(k * mw);
      const hpY = w.r + p.travel;
      this.wheels.push({
        hp: new THREE.Vector3(w.x, hpY, w.z), r: w.r, front: w.front, side: w.side, dual: w.dual, flat: false,
        restLen: p.travel + staticComp, k, c, len: p.travel, prevLen: p.travel, contact: false,
        load: 0, steer: 0, spin: 0, omega: 0, slip: 0, locked: false, spinning: false,
        point: new THREE.Vector3(), normal: new THREE.Vector3(0, 1, 0), ground: null,
      });
    }
    this.ray = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 });
  }

  /** Re-apply physics parameters (garage upgrades, trim change): springs, dampers, mass. */
  retune(p: PhysicsSpec) {
    this.p = p;
    (this as { mass: number }).mass = p.mass;
    const c0 = this.colliders[0];
    const t = c0.translationWrtParent?.() ?? { x: 0, y: 0, z: 0 };
    const s = p.mass / this.spec.physics.mass;
    c0.setMassProperties(p.mass, { x: -t.x, y: p.comY - t.y, z: this.comZ - t.z }, { x: this.inertia.x * s, y: this.inertia.y * s, z: this.inertia.z * s }, { x: 0, y: 0, z: 0, w: 1 });
    for (const w of this.wheels) {
      const mw = p.mass * (w.front ? p.frontWeight : 1 - p.frontWeight) / 2;
      w.k = mw * (2 * Math.PI * (w.front ? p.freqF : p.freqR)) ** 2;
      w.c = 2 * p.zeta * Math.sqrt(w.k * mw);
      w.restLen = p.travel + (mw * G) / w.k;
    }
  }

  /** Engine torque curve (fraction of peak) for a lazy big-displacement engine. */
  private torqueAt(rpm: number) {
    const p = this.p;
    const x = rpm / p.peakRpm;
    if (rpm > p.redline) return 0;
    return x < 1 ? 0.62 + 0.38 * x : Math.max(0.2, 1 - 0.55 * (x - 1) * (x - 1) * 1.6);
  }

  step(dt: number) {
    const p = this.p;
    const mods = this.mods;
    const body = this.body;
    const t = body.translation(), r = body.rotation();
    _q.set(r.x, r.y, r.z, r.w);
    _up.set(0, 1, 0).applyQuaternion(_q);
    _fw.set(0, 0, -1).applyQuaternion(_q);
    _rt.set(1, 0, 0).applyQuaternion(_q);
    const lv = body.linvel();
    _v.set(lv.x, lv.y, lv.z);
    this.speed = _v.dot(_fw);
    const speedAbs = Math.abs(this.speed);

    // ---------------------------------------------------------- input & direction logic
    let thr = THREE.MathUtils.clamp(this.input.throttle, -1, 1), brk = THREE.MathUtils.clamp(this.input.brake, 0, 1);
    if (thr < 0) { brk = Math.max(brk, 0); if (this.speed < 1) { this.reverse = true; } }
    if (!this.reverse) {
      // Reverse needs a FIRM brake held at a standstill: a light analog hold at a red light just holds.
      if (speedAbs < 0.4 && brk > this.reverseBrakeThreshold && thr <= 0.05) { this.revT += dt; if (this.revT > this.reverseDelay) this.reverse = true; } else this.revT = 0;
    } else {
      if (thr > 0.02 && this.speed > -0.6) { this.reverse = false; this.revT = 0; }
    }
    let drive = 0, brake = brk;
    if (this.parked) { thr = 0; brk = 1; brake = 1; this.reverse = false; this.revT = 0; }
    if (this.reverse) { drive = Math.max(brk, -thr); brake = Math.max(0, thr); }
    else drive = Math.max(0, thr);
    if (drive > 0 || brake > 0 || Math.abs(this.input.steer) > 0.01) body.wakeUp();

    // ---------------------------------------------------------- steering (slow, speed-sensitive)
    // alignment / bent-front pull grows with speed
    const target = THREE.MathUtils.clamp(this.input.steer * p.maxSteer / (1 + speedAbs / 22) + (this.input.steerExtra ?? 0), -p.maxSteer, p.maxSteer) + mods.steerBias * Math.min(1, speedAbs / 8);
    const rate = p.steerRate * (Math.abs(target) < Math.abs(this.steerNow) ? 1.6 : 1);
    this.steerNow += THREE.MathUtils.clamp(target - this.steerNow, -rate * dt, rate * dt);
    const wb = Math.abs(this.zR - this.zF);
    const tr = Math.abs(this.wheels[0].hp.x * 2);
    const tanD = Math.tan(this.steerNow);

    // ---------------------------------------------------------- engine / automatic transmission
    const drivenV = this.speed;
    const R = this.wheels[this.wheels.length - 1].r;
    const ratio = (this.reverse ? p.reverseRatio : p.gears[this.gear - 1]) * p.finalDrive;
    const coupled = (Math.abs(drivenV) / R) * ratio * 60 / (2 * Math.PI);
    const stall = Math.min(p.redline * 0.5, p.peakRpm * 0.85);
    const free = 700 + drive * (stall - 700);
    this.rpm = THREE.MathUtils.lerp(this.rpm, mods.engineOn ? Math.max(coupled, free * THREE.MathUtils.clamp(1 - coupled / stall, 0, 1) + coupled * 0.6, 650) : 0, Math.min(1, dt * (mods.engineOn ? 8 : 3)));
    const tr2 = 1 + 0.9 * THREE.MathUtils.clamp(1 - coupled / stall, 0, 1); // converter multiplication
    this.shiftT = Math.max(0, this.shiftT - dt);
    if (!this.reverse && this.shiftT === 0) {
      // shift before the torque curve falls off a cliff (matters when the redline is raised by tuning)
      const upAt = Math.min(p.redline * (0.55 + 0.38 * drive), p.peakRpm * 1.7);
      if (coupled > upAt && this.gear < p.gears.length) { this.gear++; this.shiftT = 0.45; }
      else if (this.gear > 1) {
        const lower = coupled * p.gears[this.gear - 2] / p.gears[this.gear - 1];
        if (coupled < p.peakRpm * 0.45 || (drive > 0.9 && lower < p.redline * 0.8)) { this.gear--; this.shiftT = 0.45; }
      }
    }
    if (this.reverse) this.gear = 1;
    const torque = p.torque * this.torqueAt(Math.max(coupled, 900)) * this.power;
    let driveForce = mods.engineOn ? drive * torque * tr2 * ratio * 0.85 / R * (this.shiftT > 0.2 ? 0.45 : 1) : 0;
    this.load = mods.engineOn ? drive * (this.shiftT > 0.2 ? 0.45 : 1) * this.power : 0;
    if (this.reverse) driveForce = -driveForce;
    // engine braking when off the throttle
    // torque-converter creep: with no pedals the car rolls at walking pace; any brake holds it
    if (mods.engineOn && brake < 0.02 && speedAbs < 2.2) driveForce += (this.reverse ? -1 : 1) * this.creep * p.mass * G * (1 - speedAbs / 2.2);
    const engBrake = mods.engineOn && drive < 0.05 && speedAbs > 1 ? Math.sign(this.speed) * Math.min(0.035 * p.mass * G, 6 * speedAbs * ratio) : 0;

    // ---------------------------------------------------------- per-wheel suspension + tyres
    const nDriven = this.wheels.filter((w) => !w.front).length;
    const comps: number[] = [];
    for (const w of this.wheels) {
      // wheel steer (Ackermann)
      // steer > 0 turns right; the inner wheel turns more (Ackermann)
      w.steer = w.front && Math.abs(tanD) > 1e-4 ? Math.atan(wb / (wb / tanD - w.side * tr / 2)) : 0;
      if (w.missing) { w.prevLen = w.len; w.contact = false; w.len = w.restLen; w.ground = null; comps.push(0); continue; }
      // hardpoint world
      _hp.copy(w.hp).applyQuaternion(_q).add(_o.set(t.x, t.y, t.z));
      // steered forward in world
      _f.set(-Math.sin(-w.steer), 0, -Math.cos(-w.steer)).applyQuaternion(_q);
      // three rays along the patch; keep the one that puts the wheel highest
      let best = Infinity; w.ground = null;
      const rr = w.flat ? w.r - 0.075 : w.r; // on the rim
      const maxT = w.restLen + rr + 0.1;
      for (const d of [-0.55, 0, 0.55]) {
        const off = d * rr;
        this.ray.origin = { x: _hp.x + _f.x * off, y: _hp.y + _f.y * off, z: _hp.z + _f.z * off };
        this.ray.dir = { x: -_up.x, y: -_up.y, z: -_up.z };
        const hit = this.world.castRayAndGetNormal(this.ray, maxT, false, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, WHEEL_RAY_GROUPS, undefined, body);
        if (!hit) continue;
        const centerDist = hit.timeOfImpact - Math.sqrt(Math.max(0, rr * rr - off * off));
        if (centerDist < best) { best = centerDist; _n.set(hit.normal.x, hit.normal.y, hit.normal.z); w.ground = hit.collider; }
      }
      w.prevLen = w.len;
      if (best <= w.restLen) {
        w.contact = true; w.len = Math.max(0, best); w.normal.copy(_n);
      } else { w.contact = false; w.len = w.restLen; w.ground = null; }
      comps.push(w.restLen - w.len);
    }
    // anti-roll per axle
    const ar = (i: number, j: number) => (comps[i] - comps[j]) * p.antiRoll * this.wheels[i].k;
    const arF = [ar(0, 1), -ar(0, 1)], arR = this.wheels.length > 3 ? [ar(2, 3), -ar(2, 3)] : [0, 0];

    const mEff = p.mass / this.wheels.length;
    // standing on its brakes a car stays on its spot. A brake alone only slows it: the springs push along the car's own
    // tilted up, and against that steady push it crept about a meter a minute.
    const held = (drive < 0.02 || !mods.engineOn) && (this.input.handbrake || brake >= 0.02) && Math.hypot(_v.x, _v.z) < (this.stood ? 0.6 : 0.12);
    if (!held) this.stood = null;
    else if (!this.stood || Math.hypot(t.x - this.stood.x, t.z - this.stood.z) > 0.08) this.stood = { x: t.x, z: t.z }; // (shoved off it: the new spot)
    const back = this.stood ? _o.set(t.x - this.stood.x, 0, t.z - this.stood.z).multiplyScalar(6).clone() : null; // the speed that takes it back, reversed
    this.wheels.forEach((w, i) => {
      w.slip = 0; w.locked = false; w.spinning = false;
      if (!w.contact) { w.load = 0; w.omega *= 0.995; if (this.input.handbrake && !w.front) w.omega = 0; w.spin += w.omega * dt; return; }
      const compVel = (w.prevLen - w.len) / dt;
      let fs = w.k * (w.restLen - w.len) + (compVel > 0 ? w.c : w.c * 1.5) * compVel;
      if (w.len < 0.02) fs += w.k * 6 * (0.02 - w.len) + w.c * 2 * Math.max(0, compVel);
      fs += (w.front ? arF : arR)[i % 2];
      if (w.flat) fs += w.k * 0.012 * Math.sin(w.spin * 2); // thumping on the rim
      fs = Math.max(0, fs);
      w.load = fs * Math.max(0.2, _up.dot(w.normal));
      _hp.copy(w.hp).applyQuaternion(_q).add(_o.set(t.x, t.y, t.z));
      _imp.copy(_up).multiplyScalar(fs * dt);
      body.applyImpulseAtPoint(vec(_imp), vec(_hp), true);

      // contact frame
      _f.set(-Math.sin(-w.steer), 0, -Math.cos(-w.steer)).applyQuaternion(_q);
      _f.addScaledVector(w.normal, -_f.dot(w.normal)).normalize();
      _s.crossVectors(_f, w.normal).normalize();
      _cp.copy(_hp).addScaledVector(_up, -(w.len + (w.flat ? w.r - 0.075 : w.r)));
      w.point.copy(_cp);
      const pv = body.velocityAtPoint(vec(_cp));
      _bf.set(pv.x, pv.y, pv.z);
      const vLong = _bf.dot(_f), vLat = _bf.dot(_s), oLong = back ? back.dot(_f) : 0, oLat = back ? back.dot(_s) : 0;
      const Fz = w.load;
      const grip = mods.mu * (w.flat ? 0.5 : 1);
      const limit = p.muPeak * grip * Fz, slide = p.muSlide * grip * Fz;

      // longitudinal demand
      const driven = !w.front;
      const fDrive = driven ? (driveForce - engBrake) / nDriven : 0;
      const bShare = w.front ? p.brakeBias : 1 - p.brakeBias;
      const fBrakeMax = brake * p.brakeForce * mods.brake * p.mass * G * bShare / 2;
      const hand = this.input.handbrake && !w.front;
      let Fx: number, Fy: number;
      const lockBrake = fBrakeMax > limit * 0.98 && Math.abs(vLong) > 1.2;
      const planar = Math.hypot(vLong, vLat);
      if ((hand && planar > 0.4) || lockBrake) {
        // locked wheel: friction opposes the whole slip velocity (no steering while locked)
        w.locked = true;
        const sc = planar > 1e-3 ? slide / planar : 0;
        Fx = -vLong * sc; Fy = -vLat * sc;
        if (planar < 2) { Fx = THREE.MathUtils.clamp(-vLong * mEff / dt, -slide, slide); Fy = THREE.MathUtils.clamp(-vLat * mEff / dt, -slide, slide); }
        w.slip = planar; w.omega = 0;
      } else {
        // brakes: below ~1 m/s act as a hold that cannot reverse the car
        let fBrake = 0;
        if (fBrakeMax > 0 || hand) {
          const hold = THREE.MathUtils.clamp(-(vLong + oLong) * mEff / dt, -(fBrakeMax || slide), fBrakeMax || slide);
          fBrake = Math.abs(vLong) < 1 ? hold : -Math.sign(vLong) * fBrakeMax;
        }
        const roll = -Math.sign(vLong) * Math.min(Math.abs(vLong) * 40, (w.flat ? 0.035 : 0.013) * Fz);
        Fx = fDrive + fBrake + roll;
        // lateral: simplified Pacejka on slip angle, never more than what stops the slide this step
        const alpha = Math.atan2(vLat, Math.max(Math.abs(vLong), 0.6));
        let fy = p.muPeak * grip * Fz * Math.sin(p.tyreC * Math.atan(p.tyreB * Math.abs(alpha)));
        fy = Math.min(fy, Math.abs(vLat) * mEff / dt);
        Fy = back ? THREE.MathUtils.clamp(-(vLat + oLat) * mEff / dt, -slide, slide) : -Math.sign(vLat) * fy;
        const tot = Math.hypot(Fx, Fy);
        if (tot > limit) {
          const sc = slide / tot;
          if (Math.abs(Fx) > limit * 0.9 && driven && fDrive * Math.sign(Fx) > 0) w.spinning = true;
          Fx *= sc; Fy *= sc;
          w.slip = Math.max(Math.abs(vLat), w.spinning ? 4 + (Math.abs(fDrive) - limit) / Math.max(1, limit) * 8 : 0);
        } else w.slip = Math.abs(alpha) > 0.18 && planar > 3 ? Math.abs(vLat) * 0.7 : 0;
        const roll2 = vLong / w.r;
        w.omega = w.spinning ? roll2 + Math.sign(fDrive) * w.slip / w.r : roll2;
      }
      w.spin += w.omega * dt;
      // longitudinal force at the contact patch (full dive/squat, no anti-dive geometry in 1974);
      // lateral force slightly above it, standing in for a low roll centre
      _imp.copy(_f).multiplyScalar(Fx * dt);
      body.applyImpulseAtPoint(vec(_imp), vec(_cp), true);
      _imp.copy(_s).multiplyScalar(Fy * dt);
      _cp.addScaledVector(_up, 0.1);
      body.applyImpulseAtPoint(vec(_imp), vec(_cp), true);
    });

    // aero drag
    const sp = _v.length();
    if (sp > 0.5) {
      const fd = 0.5 * 1.2 * p.cdA * sp * sp;
      _imp.copy(_v).multiplyScalar(-fd * dt / sp);
      body.applyImpulse(vec(_imp), true);
    }
    // velocity as this step hands it to the solver (see sampleContacts' trimesh fallback)
    const ve = body.linvel(); this.vEnd.set(ve.x, ve.y, ve.z); this.vEndOk = true;
  }
  /** Where a car standing on its brakes stands; null while it rolls. */
  private stood: { x: number; z: number } | null = null;
  private vEnd = new THREE.Vector3(); private vEndOk = false;

  /** Total contact impulse on the chassis from the last world.step(), with its strongest point. Contacts with
   *  soft colliders (`markSoftCollider`: a horse, a carriage) are left out: they are kinematic, so the solver
   *  pushes with unbounded force and the impulse says nothing about how hard the car was hit. */
  sampleContacts(out: { impulse: number; point: THREE.Vector3; normal: THREE.Vector3; other: RAPIER.Collider | null; veh?: { impulse: number; other: RAPIER.Collider | null; point: THREE.Vector3; normal: THREE.Vector3 } }) {
    out.impulse = 0; out.other = null;
    if (out.veh) { out.veh.impulse = 0; out.veh.other = null; }
    let best = 0, bestV = 0;
    // touching contacts the solver reported no impulse for (Rapier compat 0.21 reads zero impulses
    // back on trimesh pairs, and the city's collision is one big trimesh): the strongest by depth
    let touch: { other: RAPIER.Collider; n: THREE.Vector3; p: THREE.Vector3; d: number } | null = null;
    for (const c of this.colliders) {
      this.world.contactPairsWith(c, (other) => {
        if (other.parent()?.handle === this.body.handle || SOFT_COLLIDERS.has(other.handle)) return;
        this.world.contactPair(c, other, (m, flipped) => {
          let j = 0;
          const n = m.numContacts();
          for (let i = 0; i < n; i++) j += m.contactImpulse(i);
          if (j <= 0) {
            if (n > 0 && other.shapeType() === RAPIER.ShapeType.TriMesh) {
              let d = Infinity, k = 0;
              for (let i = 0; i < n; i++) { const di = m.contactDist(i); if (di < d) { d = di; k = i; } }
              const nn0 = m.normal();
              if (d < 0.02 && Math.abs(nn0.y) < 0.7 && (!touch || d < touch.d)) { // walls and kerb faces, not the road under it
                const nn = nn0, lp = flipped ? m.localContactPoint2(k) : m.localContactPoint1(k), ct = c.translation(), cr = c.rotation();
                const pw = lp ? new THREE.Vector3(lp.x, lp.y, lp.z).applyQuaternion(new THREE.Quaternion(cr.x, cr.y, cr.z, cr.w)).add(new THREE.Vector3(ct.x, ct.y, ct.z)) : new THREE.Vector3(ct.x, ct.y, ct.z);
                touch = { other, d, n: new THREE.Vector3(nn.x, nn.y, nn.z).multiplyScalar(flipped ? -1 : 1), p: pw };
              }
            }
            return;
          }
          out.impulse += j;
          // the strongest contact with another vehicle, tracked apart from walls and the ground
          if (out.veh && ((other.collisionGroups() >>> 16) & CG.VEHICLE) && j > bestV) {
            bestV = j; out.veh.impulse = j; out.veh.other = other;
            const nn = m.normal(); out.veh.normal.set(nn.x, nn.y, nn.z).multiplyScalar(flipped ? -1 : 1);
            const sp = m.numSolverContacts() > 0 ? m.solverContactPoint(0) : null;
            if (sp) out.veh.point.set(sp.x, sp.y, sp.z);
          }
          if (j > best) {
            best = j; out.other = other;
            const nn = m.normal(); out.normal.set(nn.x, nn.y, nn.z).multiplyScalar(flipped ? -1 : 1);
            const sp = m.numSolverContacts() > 0 ? m.solverContactPoint(0) : null;
            if (sp) out.point.set(sp.x, sp.y, sp.z);
            else { const tt = this.body.translation(); out.point.set(tt.x, tt.y, tt.z); }
          }
        });
      });
    }
    // trimesh fallback: the solver's push shows as the velocity lost across the step against the contact
    // normal (beyond what the tyres and drag already took off in step()), turned back into an impulse
    if (out.impulse === 0 && touch && this.vEndOk) {
      const v = this.body.linvel();
      const t = touch as { other: RAPIER.Collider; n: THREE.Vector3; p: THREE.Vector3 };
      const lost = _v.set(this.vEnd.x - v.x, 0, this.vEnd.z - v.z);
      const into = Math.abs(lost.dot(_imp.set(t.n.x, 0, t.n.z).normalize()));
      if (into > 0.05) {
        out.impulse = into * this.mass; out.other = t.other;
        out.normal.copy(t.n); out.point.copy(t.p);
      }
    }
    return out;
  }

  dispose() { this.world.removeRigidBody(this.body); }
}
