/**
 * Handling bench (headless, deterministic): the vehicle physics alone (Rapier + VehiclePhysics) on
 * a flat pad, no rendering. Per model it measures what period road tests and GTA-style handling
 * classes talk about:
 *
 *   0-60 mph (s), quarter mile (s @ mph), 60-0 mph braking (m) and brake dive (deg),
 *   steady-state skidpad on a 45 m radius (max lateral g) and the roll gradient (deg/g),
 *   step steer at 50 km/h: yaw-rate 90% rise time (s) and overshoot.
 *
 *   npx tsx tools/bench/handling.ts [--models bancroft,b60] [--json out.json]
 *
 * Results print as a table; with --json they are written for the docs / shots board.
 */
import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import fs from 'node:fs';

await RAPIER.init();
const { generate } = await import('../../src/vehicles/gen/body.ts');
const { MODELS, MODEL_BY_ID } = await import('../../src/vehicles/models.ts');
const { VehiclePhysics } = await import('../../src/vehicles/physics.ts');
const { effectivePhysics, TRIM } = await import('../../src/vehicles/state.ts');
const HC = await import('../../src/vehicles/handlingClasses.ts');

const args = process.argv.slice(2);
const arg = (k: string, d: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const DT = 1 / 120;
const MPH = 0.44704;

type Phys = InstanceType<typeof VehiclePhysics>;
function rig(id: string, upgrades: string[] = []) {
  const spec = MODEL_BY_ID.get(id)!;
  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
  world.timestep = DT;
  world.createCollider(RAPIER.ColliderDesc.cuboid(2000, 0.5, 2000).setTranslation(0, -0.5, 0).setFriction(1));
  const g = generate(spec, { lod: 1, vinyl: 'none', whitewall: false, wheelStyle: spec.wheelStyle } as never);
  const healthy = { mileage: 20000, shocks: 0, tyres: 0, alignment: 0, brakes: 0, engine: 0, radiator: 0, battery: 0, tyreType: 'bias' as const };
  const p = effectivePhysics(spec.physics, 'standard' as keyof typeof TRIM, healthy, upgrades as never, HC.handlingScale(id));
  const ph = new VehiclePhysics(world, spec, g, { x: 0, y: 0.5, z: 0, yaw: 0 }, p);
  const step = (n = 1) => { for (let i = 0; i < n; i++) { ph.step(DT); world.step(); } };
  // settle on the handbrake (a firm held brake at a standstill would select reverse)
  const settle = () => { ph.input.throttle = 0; ph.input.brake = 0.4; ph.input.handbrake = true; ph.input.steer = 0; step(240); ph.input.brake = 0; ph.input.handbrake = false; };
  return { spec, world, ph, step, settle };
}
const speedOf = (ph: Phys) => { const v = ph.body.linvel(); return Math.hypot(v.x, v.z); };
const euler = (ph: Phys) => { const r = ph.body.rotation(); return new THREE.Euler().setFromQuaternion(new THREE.Quaternion(r.x, r.y, r.z, r.w), 'YXZ'); };
const deg = (r: number) => (r * 180) / Math.PI;

function straight(id: string, upgrades: string[]) {
  const { ph, step, settle } = rig(id, upgrades);
  settle();
  ph.input.throttle = 1;
  let t = 0, t60 = NaN, tq = NaN, vq = NaN, squat = 0;
  const z0 = ph.body.translation().z, pitchS = euler(ph).x;
  while (t < 60) {
    step(); t += DT;
    if (t < 2.5) squat = Math.max(squat, deg(euler(ph).x - pitchS));
    const v = speedOf(ph);
    if (isNaN(t60) && v >= 60 * MPH) t60 = t;
    if (isNaN(tq) && z0 - ph.body.translation().z >= 402.3) { tq = t; vq = v / MPH; }
    if (!isNaN(tq) && (!isNaN(t60) || t > 40)) break;
  }
  // brake from 60 mph (re-run up to 60, then full brake)
  const b = rig(id, upgrades); b.settle();
  b.ph.input.throttle = 1;
  let tt = 0; while (speedOf(b.ph) < 60 * MPH && tt < 60) { b.step(); tt += DT; }
  b.ph.input.throttle = 0; b.ph.input.brake = 1;
  const p0 = b.ph.body.translation(); let dive = 0; let s = 0;
  const pitch0 = euler(b.ph).x;
  while (speedOf(b.ph) > 0.3 && s < 20) { b.step(); s += DT; dive = Math.max(dive, deg(pitch0 - euler(b.ph).x)); }
  const p1 = b.ph.body.translation();
  return { zeroTo60: +t60.toFixed(1), quarter: +tq.toFixed(1), quarterMph: +vq.toFixed(0), stop60: +Math.hypot(p1.x - p0.x, p1.z - p0.z).toFixed(1), diveDeg: +Math.abs(dive).toFixed(1), squatDeg: +squat.toFixed(1) };
}

/** Steady-state circle: a speed controller and a path follower on R = 45 m; ramp the speed until it can't hold the line. */
function skidpad(id: string, upgrades: string[]) {
  const { ph, step, settle, spec } = rig(id, upgrades);
  settle();
  const R = 45, cx = R, cz = 0; // circle to the right of the start, car heading -z, turning right
  let vT = 6, best = 0, rollAt05 = NaN, slope: { g: number; roll: number }[] = [];
  let t = 0, held = 0;
  while (t < 200 && vT < 40) {
    step(); t += DT;
    const p = ph.body.translation();
    const dx = p.x - cx, dz = p.z - cz, rr = Math.hypot(dx, dz);
    // pure pursuit on the circle: aim at a point ahead along the clockwise tangent
    const ang = Math.atan2(dz, dx) + 0.35;
    const ax = cx + Math.cos(ang) * R, az = cz + Math.sin(ang) * R;
    const e = euler(ph);
    const head = e.y;
    const want = Math.atan2(-(ax - p.x), -(az - p.z));
    let err = want - head; while (err > Math.PI) err -= 2 * Math.PI; while (err < -Math.PI) err += 2 * Math.PI;
    // the steering gain falls with wheelbase (a bus's long, slow-steering chassis oscillates on a car's gain)
    const kS = 2.2 * Math.min(1, 3.1 / spec.wheelbase);
    ph.input.steer = THREE.MathUtils.clamp(-err * kS * (1 + speedOf(ph) / 22), -1, 1);
    const v = speedOf(ph);
    ph.input.throttle = THREE.MathUtils.clamp((vT - v) * 0.6 + 0.12, 0, 1); ph.input.brake = v > vT + 1 ? 0.2 : 0;
    // ramp target speed slowly while the car holds the circle within 3 m
    const onLine = Math.abs(rr - R) < 3;
    if (t > 6) vT += onLine ? 0.25 * DT : 0; // 0.25 m/s per second
    const lat = (v * v) / R / 9.81;
    if (onLine && Math.abs(v - vT) < 2.5) {
      held += DT;
      if (held > 1.5) { best = Math.max(best, lat); slope.push({ g: lat, roll: Math.abs(deg(e.z)) }); }
    } else held = 0;
    if (process.env.TRACE && Math.round(t / DT) % 120 === 0) console.log('  t', t.toFixed(0), 'off', (rr - R).toFixed(1), 'v', v.toFixed(1), 'vT', vT.toFixed(1), 'steer', ph.input.steer.toFixed(2));
    if (!onLine && t > 20 && Math.abs(rr - R) > 8) break;
  }
  // roll gradient: least squares through the origin over 0.2-0.6 g
  const pts = slope.filter((s) => s.g > 0.2 && s.g < 0.62);
  const grad = pts.length ? pts.reduce((a, s) => a + s.g * s.roll, 0) / pts.reduce((a, s) => a + s.g * s.g, 0) : NaN;
  rollAt05 = grad * 0.5;
  return { skidpadG: +best.toFixed(2), rollGradient: +grad.toFixed(1), rollAt05g: +rollAt05.toFixed(1) };
}

/** Step steer at 50 km/h: 60% lock in 0.2 s; yaw rate rise time to 90% and overshoot. */
function stepSteer(id: string, upgrades: string[]) {
  const { ph, step, settle } = rig(id, upgrades);
  settle();
  let t = 0;
  while (speedOf(ph) < 50 / 3.6 && t < 30) { ph.input.throttle = 0.8; step(); t += DT; }
  ph.input.throttle = 0.25;
  const yaw: number[] = [];
  for (let i = 0; i < 4 / DT; i++) {
    ph.input.steer = Math.min(0.6, (i * DT) / 0.2 * 0.6);
    step();
    yaw.push(Math.abs(ph.body.angvel().y));
  }
  const fin = yaw.slice(-60).reduce((a, b) => a + b, 0) / 60;
  const peak = Math.max(...yaw);
  const i90 = yaw.findIndex((y) => y >= fin * 0.9);
  return { yawRise90: +(i90 * DT).toFixed(2), yawOvershootPct: +(((peak - fin) / Math.max(fin, 1e-6)) * 100).toFixed(0) };
}

/** One model's bench numbers (also used by tests/vehicles_handling.test.ts). */
export function benchModel(id: string, upgrades: string[] = []) { return { ...straight(id, upgrades), ...skidpad(id, upgrades), ...stepSteer(id, upgrades) }; }
if (process.argv[1]?.endsWith('handling.ts')) {
HC.setHandlingPreset(arg('preset', 'arcade') as never);
const ids = arg('models', MODELS.map((m) => m.id).join(',')).split(',');
const up = arg('upgrades', '').split(',').filter(Boolean);
const out: Record<string, unknown> = {};
for (const id of ids) {
  const r = { ...straight(id, up), ...skidpad(id, up), ...stepSteer(id, up) };
  out[id] = r;
  console.log(id.padEnd(16), JSON.stringify(r));
}
const j = arg('json', '');
if (j) fs.writeFileSync(j, JSON.stringify(out, null, 2));
}
