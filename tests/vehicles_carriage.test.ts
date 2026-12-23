import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { Carriage, CARRIAGE_DIMS } from '../src/vehicles/carriage/Carriage';

/** a stand-in for a carriage-harnessed Horse: an Object3D with shaft tugs on its sides */
function mockHorse() {
  const object = new THREE.Group();
  const h = {
    object, traceTo: null as unknown, reinsTo: null as unknown,
    anchors() { object.updateMatrixWorld(true); return { tugL: object.localToWorld(new THREE.Vector3(-0.29, 1.2, -0.32)), tugR: object.localToWorld(new THREE.Vector3(0.29, 1.2, -0.32)) }; },
  };
  return h;
}

test('carriage hitches behind the horse, straight, with traces and reins set', () => {
  const h = mockHorse();
  const c = new Carriage({ seed: 1 });
  c.hitch(h as never);
  // the turntable sits behind the horse (the horse faces -z), and the body points the same way
  assert.ok(c.object.position.z > 1.6, `fifth wheel behind the hind legs: ${c.object.position.z}`);
  assert.ok(Math.abs(c.object.position.x) < 1e-6);
  assert.ok(Math.abs(c.object.rotation.y) < 1e-6);
  assert.ok(Array.isArray(h.traceTo) && (h.traceTo as unknown[]).length === 2);
  assert.ok(h.reinsTo instanceof THREE.Vector3);
});

test('wheels roll by the distance travelled; the rear axle trails at the wheelbase through a turn', () => {
  const h = mockHorse();
  const c = new Carriage({ seed: 1 });
  c.hitch(h as never);
  const wheelR = (c as unknown as { wheelsR: THREE.Object3D[] }).wheelsR[0];
  const start = wheelR.rotation.x;
  // 5 m straight ahead at 1.5 m/s
  for (let i = 0; i < 200; i++) { h.object.position.z -= 5 / 200; c.update(5 / 200 / 1.5); }
  assert.ok(Math.abs(Math.abs(wheelR.rotation.x - start) - 5 / CARRIAGE_DIMS.rr) < 0.02, 'rear wheel turned 5 m / r');
  // a quarter turn to the left, radius ~8 m
  for (let i = 0; i < 400; i++) {
    h.object.rotation.y += (Math.PI / 2) / 400;
    const y = h.object.rotation.y; h.object.position.x -= Math.sin(y) * 0.031; h.object.position.z -= Math.cos(y) * 0.031;
    c.update(0.02);
  }
  const rear = (c as unknown as { rear: THREE.Vector3 }).rear, kp = c.object.position;
  assert.ok(Math.abs(Math.hypot(rear.x - kp.x, rear.z - kp.z) - CARRIAGE_DIMS.wb) < 1e-6, 'wheelbase kept');
  // the body lags the horse through the turn and the front axle is turned toward it
  assert.ok(c.object.rotation.y < h.object.rotation.y && c.object.rotation.y > 0.5, `body yaw ${c.object.rotation.y}`);
  assert.ok(c.front.rotation.y > 0.02, `front axle turned ${c.front.rotation.y}`);
  c.dispose();
  assert.equal(h.traceTo, null);
});

test('shafts and traces clear the horse: barrel, hip, stifle and hind legs stay inside them through walk and trot', async () => {
  const { computeBody, surfaceHit } = await import('../src/vehicles/horse/body');
  const { HorseGait } = await import('../src/vehicles/horse/gait');
  const { bones, B, BUILDS } = await import('../src/vehicles/horse/rig');
  const { shaftCenterline, SHAFT_R } = await import('../src/vehicles/carriage/Carriage');
  const { traceWaypoints } = await import('../src/vehicles/horse/tack');
  const build = 'light' as const, k = BUILDS[build].k, bd = bones(build);
  const body = computeBody(build, 2);
  const way = traceWaypoints(build);
  // the shaft tugs as the harness places them (tack.ts): on the side at 1.18 k, 6 cm out
  const hz = bd[B.spine2].pos[2] - 0.08 * k;
  const st = surfaceHit(build, [0.5, 1.18 * k, hz], [-1, 0, 0], 0.6)!;
  const tx = st[0] + 0.06 + 0.03, ty = st[1], tz = st[2], D = 1.95 - tz, cy = 0.82, cz = -0.3;
  // the shaft in the horse's frame, carriage straight behind: the couplings sit at (0, cy, tz + D + cz)
  const pts: THREE.Vector3[] = [];
  for (const s of [-1, 1]) {
    const c = shaftCenterline(tx, ty, D, s, cy, cz).slice(0, -1);
    for (let i = 0; i < c.length - 1; i++) for (let j = 0; j < 6; j++) {
      const a = c[i], b = c[i + 1], t = j / 6;
      const p = new THREE.Vector3(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + cy, a[2] + (b[2] - a[2]) * t + tz + D + cz);
      if (p.z > tz + 0.15) pts.push(p); // behind the tug (at the tug the shaft is meant to bear on the harness)
    }
  }
  let worst = Infinity, where = '', worstT = Infinity, whereT = '';
  const tracePts: THREE.Vector3[] = [];
  const v = new THREE.Vector3(), acc = new THREE.Vector3(), tmp = new THREE.Vector3();
  for (const [state, speed] of [['walk', 1.5], ['trot', 3.3]] as const) {
    const g = new HorseGait(build, 3);
    for (let f = 0; f < 240; f++) {
      g.update(1 / 60, { speed, state });
      if (f < 60 || f % 6) continue;
      // the traces: carrier -> outside the quarters -> singletree, the waypoints carried by their bones
      tracePts.length = 0;
      for (const [si, s] of [[0, 'L'], [1, 'R']] as const) {
        const sk = way[s].map((q) => new THREE.Vector3(...q.p).sub(g.rest[q.bone]).applyQuaternion(g.q[q.bone]).add(g.p[q.bone]));
        const tree = new THREE.Vector3((si ? 1 : -1) * 0.37, cy + 0.03, tz + D + cz - 0.36);
        const poly = [...sk, tree];
        for (let i = 0; i < poly.length - 1; i++) for (let j = 0; j <= 10; j++) tracePts.push(poly[i].clone().lerp(poly[i + 1], j / 10));
      }
      for (let vi = 0; vi < body.pos.length / 3; vi++) {
        const x = body.pos[vi * 3], y = body.pos[vi * 3 + 1], z = body.pos[vi * 3 + 2];
        if (Math.abs(x) < 0.2 || z < tz) continue;
        acc.set(0, 0, 0);
        for (let w = 0; w < 4; w++) {
          const wt = body.skinW[vi * 4 + w]; if (!wt) continue;
          const b = body.skinI[vi * 4 + w];
          tmp.set(x, y, z).sub(g.rest[b]).applyQuaternion(g.q[b]).add(g.p[b]);
          acc.addScaledVector(tmp, wt);
        }
        v.copy(acc);
        for (const p of pts) { const d = p.distanceTo(v) - SHAFT_R; if (d < worst) { worst = d; where = `${state} f${f} body (${v.x.toFixed(2)}, ${v.y.toFixed(2)}, ${v.z.toFixed(2)})`; } }
        for (const tp of tracePts) { const d = tp.distanceTo(v) - 0.018; if (d < worstT) { worstT = d; whereT = `${state} f${f} body (${v.x.toFixed(2)}, ${v.y.toFixed(2)}, ${v.z.toFixed(2)})`; } }
      }
    }
  }
  console.log(`shaft clearance ${(worst * 100).toFixed(1)} cm (${where})`);
  console.log(`trace clearance ${(worstT * 100).toFixed(1)} cm (${whereT})`);
  assert.ok(worstT > 0.01, `trace clearance ${(worstT * 100).toFixed(1)} cm at ${whereT}`);
  assert.ok(worst > 0.03, `shaft clearance ${(worst * 100).toFixed(1)} cm at ${where}`);
});

test('runaway: the cab shoves a parked car, a wall spooks the horse into a bolt that runs itself out', async () => {
  const RAPIER = (await import('../src/vehicles/rapier')).default;
  await RAPIER.init();
  const { Runaway } = await import('../src/vehicles/carriage/runaway');
  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
  world.createCollider(RAPIER.ColliderDesc.cuboid(50, 0.5, 50).setTranslation(0, -0.5, 0));
  const h = mockHorse();
  const c = new Carriage({ seed: 1 });
  c.hitch(h as never);
  const r = new Runaway(world, c, h as never);
  const step = (dz: number) => { h.object.position.z += dz; c.update(1 / 60); r.sync(); world.step(); return r.impact(1 / 60); };
  // open ground: nothing to hit
  for (let i = 0; i < 30; i++) assert.equal(step(-0.03), false, 'no impact on open ground');
  // a car-sized dynamic box behind the cab; backing into it pushes it and spooks the horse
  const car = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(0, 0.7, 4.4));
  world.createCollider(RAPIER.ColliderDesc.cuboid(0.9, 0.7, 2.2).setMass(1200), car);
  let hit = false;
  for (let i = 0; i < 120 && !hit; i++) hit = step(0.03);
  assert.ok(hit, 'backing into the car is an impact');
  r.spook();
  assert.ok(r.bolting);
  // it stops dead first (head up), then runs, swerving
  const first = r.input({ speed: 0, state: 'stand' }, 1 / 60);
  assert.equal(first.input.state, 'bolt'); assert.equal(first.input.speed, 0);
  for (let t = 0; t < 0.5; t += 1 / 60) r.input({ speed: 0, state: 'stand' }, 1 / 60);
  const run = r.input({ speed: 0, state: 'stand' }, 1 / 60, 4);
  assert.equal(run.input.state, 'bolt'); assert.ok(run.input.speed > 7); assert.ok(Math.abs(run.turn) > 0.05 && Math.abs(run.turn) <= 4 / 4.5);
  // impacts don't retrigger inside the cooldown
  assert.equal(r.impact(1 / 60), false);
  for (let t = 0; t < 10; t += 1 / 60) r.input({ speed: 0, state: 'stand' }, 1 / 60);
  assert.ok(!r.bolting);
  assert.deepEqual(r.input({ speed: 1, state: 'walk' }, 1 / 60).input, { speed: 1, state: 'walk' });
  // the driver's feet sit on the footboard, ahead of and below the seat
  const a = c.anchors(), seat = new THREE.Vector3().setFromMatrixPosition(a.driver);
  for (const f of [a.driverFootL, a.driverFootR]) { assert.ok(seat.y - f.y > 0.4 && seat.y - f.y < 0.6); assert.ok(f.z < seat.z - 0.3); }
  r.dispose(); c.dispose();
});

test('the cab never swings into the horse: fifth-wheel lock, and horse-to-dash clearance through a jackknife and a bolt', async () => {
  const { computeBody } = await import('../src/vehicles/horse/body');
  const { FIFTH_WHEEL_LOCK } = await import('../src/vehicles/carriage/Carriage');
  const RAPIER = (await import('../src/vehicles/rapier')).default;
  await RAPIER.init();
  const { Runaway } = await import('../src/vehicles/carriage/runaway');
  const body = computeBody('light', 2);
  // the horse's hind half (rest pose), where the dash could reach it
  const rump: THREE.Vector3[] = [];
  for (let i = 0; i < body.pos.length; i += 3) if (body.pos[i + 2] > 0.2) rump.push(new THREE.Vector3(body.pos[i], body.pos[i + 1], body.pos[i + 2]));
  // the driver's box, dash and footboard (body frame): x ±0.55, y 0.95–1.75, z -0.66..0.05
  const lo = new THREE.Vector3(-0.55, 0.95, -0.66), hi = new THREE.Vector3(0.55, 1.75, 0.05);
  const run = (drive: (h: ReturnType<typeof mockHorse>, i: number) => void, n: number) => {
    const h = mockHorse(), c = new Carriage({ seed: 1 });
    c.hitch(h as never);
    let worst = Infinity, maxRel = 0;
    const v = new THREE.Vector3(), inv = new THREE.Matrix4();
    for (let i = 0; i < n; i++) {
      drive(h, i); c.update(1 / 60);
      let rel = h.object.rotation.y - c.object.rotation.y; while (rel > Math.PI) rel -= 2 * Math.PI; while (rel < -Math.PI) rel += 2 * Math.PI;
      maxRel = Math.max(maxRel, Math.abs(rel));
      h.object.updateMatrixWorld(true); inv.copy(c.body.matrixWorld).invert();
      for (const p of rump) {
        v.copy(p).applyMatrix4(h.object.matrixWorld).applyMatrix4(inv);
        const dx = Math.max(lo.x - v.x, 0, v.x - hi.x), dy = Math.max(lo.y - v.y, 0, v.y - hi.y), dz = Math.max(lo.z - v.z, 0, v.z - hi.z);
        worst = Math.min(worst, Math.hypot(dx, dy, dz));
      }
    }
    c.dispose();
    return { worst, maxRel };
  };
  // a jackknife: the horse spun round at 1.4 rad/s while barely moving (nothing a horse in shafts could do)
  const jk = run((h) => { h.object.rotation.y += 1.4 / 60; const y = h.object.rotation.y; h.object.position.x -= Math.sin(y) * 0.3 / 60; h.object.position.z -= Math.cos(y) * 0.3 / 60; }, 240);
  console.log(`jackknife: max fifth-wheel angle ${(jk.maxRel * 180 / Math.PI).toFixed(1)} deg, horse-to-dash ${(jk.worst * 100).toFixed(1)} cm`);
  assert.ok(jk.maxRel <= FIFTH_WHEEL_LOCK + 1e-6);
  assert.ok(jk.worst > 0.05, `jackknife: horse-to-dash ${(jk.worst * 100).toFixed(1)} cm`);
  // a bolt from a walk, hit on the right: stop, swerve away, run, run out, with the speed ramping like the gait's
  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
  for (const side of [-1, 1]) {
    let r: InstanceType<typeof Runaway> | null = null, sp = 1.5;
    const res = run((h, i) => {
      if (i === 0) { r = new Runaway(world, { body: new THREE.Object3D() } as never, h as never); r.spook(new THREE.Vector2(side * 2, -1)); }
      const o = r!.input({ speed: 1.5, state: 'walk' }, 1 / 60, sp);
      sp += Math.max(-9.8 / 60, Math.min(7 / 60, o.input.speed - sp));
      h.object.rotation.y += o.turn / 60;
      const y = h.object.rotation.y; h.object.position.x -= Math.sin(y) * sp / 60; h.object.position.z -= Math.cos(y) * sp / 60;
    }, 600);
    console.log(`bolt (hit on the ${side > 0 ? 'right' : 'left'}): max fifth-wheel angle ${(res.maxRel * 180 / Math.PI).toFixed(1)} deg, horse-to-dash ${(res.worst * 100).toFixed(1)} cm`);
    assert.ok(res.worst > 0.05, `bolt: horse-to-dash ${(res.worst * 100).toFixed(1)} cm`);
  }
});
