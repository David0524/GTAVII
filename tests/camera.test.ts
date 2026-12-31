/**
 * ThirdPersonCamera acceptance (docs/CAMERA_SPEC.md "Acceptance"), against real Rapier colliders:
 * a 1970s alley course (2.6 m between walls, fire-escape rails overhead, a stoop well, an L corner,
 * a parked car and a pedestrian). Checks no clipping over a 1,000-step random walk, no pops,
 * the spec timings, the ignore list, alley mode and the per-frame cost.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import RAPIER from '@dimforge/rapier3d-compat';
import { Physics } from '../src/physics/Physics';
import { GROUPS, G, groups } from '../src/shared/physicsGroups';
import { ThirdPersonCamera, type CamLoco } from '../src/camera/ThirdPersonCamera';

const DT = 1 / 60;
const box = (ph: Physics, cx: number, cy: number, cz: number, hx: number, hy: number, hz: number, grp = GROUPS.world) =>
  ph.world.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(cx, cy, cz).setCollisionGroups(grp));

/** Alley along z from 0 to -40 between x = ±1.3, then an L turn east; open square at z > 0. */
async function course() {
  const ph = await Physics.create();
  box(ph, -1.3 - 2, 6, -20, 2, 6, 20);          // west wall
  box(ph, 1.3 + 2, 6, -18, 2, 6, 18);           // east wall (ends at z = -36: the corner)
  box(ph, 3, 6, -42.3 - 2, 6, 6, 2);            // north wall closing the L
  for (let z = -4; z > -36; z -= 6) box(ph, 0, 3.4 + (z % 12 === 0 ? 0 : 1.2), z, 1.3, 0.03, 0.03); // fire-escape rails
  box(ph, 0.95, 0.5, -14, 0.35, 0.5, 1.2);      // stoop (steps beside the well)
  box(ph, 8, 0.7, 6, 1.0, 0.7, 2.4, GROUPS.vehicle);  // parked car in the square
  box(ph, -8, 0.9, 6, 0.3, 0.9, 0.3, groups(G.NPC, G.WORLD | G.PLAYER | G.VEHICLE)); // pedestrian
  ph.world.step();
  return ph;
}

const loco = (o: Partial<CamLoco> = {}): CamLoco => ({ velocity: [0, 0, 0], grounded: true, climbing: false, ...o });
const make = (ph: Physics) => new ThirdPersonCamera(new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 500), null, ph);
const solidAt = (ph: Physics, p: THREE.Vector3, r: number) => {
  let hit = false;
  ph.world.intersectionsWithShape(p, { x: 0, y: 0, z: 0, w: 1 }, new RAPIER.Ball(r), () => { hit = true; return false; }, undefined, groups(G.PLAYER, G.WORLD | G.VEHICLE));
  return hit;
};

test('no clipping: 1,000-step random walk through the alley course', async () => {
  const ph = await course(), cam = make(ph);
  let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const feet = { x: 0, y: 0, z: 4 };
  cam.snap(feet, 0);
  let inside = 0, maxGrow = 0, prevArm = cam.debug.arm || 5.6;
  for (let i = 0; i < 1000; i++) {
    // walk: mostly up the alley, wobbling, then into the L; yaw and pitch drift like a player's thumb
    const goingEast = feet.z < -38;
    feet.x = goingEast ? Math.min(14, feet.x + 0.06) : THREE.MathUtils.clamp(feet.x + (rnd() - 0.5) * 0.3, -1.0, 1.0);
    feet.z = goingEast ? THREE.MathUtils.clamp(feet.z + (rnd() - 0.5) * 0.2, -41.8, -37) : feet.z - 0.06 + (rnd() - 0.5) * 0.05;
    cam.yaw += (rnd() - 0.5) * 0.25;
    cam.pitch = THREE.MathUtils.clamp(cam.pitch + (rnd() - 0.5) * 0.08, -0.9, 0.6);
    if (i % 97 === 0) cam.swapShoulder();
    cam.lookBehind = i % 200 > 180;
    cam.update(DT, feet, loco({ velocity: [0, 0, -3.5], climbing: i % 150 > 140, aiming: i % 300 > 280 }));
    if (solidAt(ph, cam.camera.position, 0.08)) inside++;
    maxGrow = Math.max(maxGrow, cam.debug.arm - prevArm); prevArm = cam.debug.arm;
  }
  assert.equal(inside, 0, `camera inside geometry on ${inside} frames`);
  // no pop: the arm only ever grows at the ease-out rate (pull-ins are allowed to be instant)
  assert.ok(maxGrow <= 2.5 * DT + 1e-6, `arm grew ${maxGrow.toFixed(3)} m in one frame`);
});

test('ease-out waits 0.25 s clear, then 2.5 m/s', async () => {
  const ph = await course(), cam = make(ph);
  const feet = { x: 0, y: 0, z: -10 };
  cam.tune.swing = false; // measured on the straight arm (the tight-spot swing would turn away from the wall)
  cam.snap(feet, 0); cam.yaw = Math.PI / 2; // facing west: the arm points east into the wall
  for (let i = 0; i < 60; i++) cam.update(DT, feet, loco()); // settle, close-quarters tilt included (eases in over ~0.7 s)
  const pinned = cam.debug.arm;
  assert.ok(pinned < 1.4, `pulled in against the wall (${pinned.toFixed(2)})`);
  cam.yaw = 0; // look up the alley: the arm is free behind
  const arms: number[] = [];
  for (let i = 0; i < 60; i++) { cam.update(DT, feet, loco()); arms.push(cam.debug.arm); }
  assert.ok(arms[12] - pinned < 0.01, 'held for 0.25 s');
  const rate = (arms[40] - arms[30]) / (10 * DT);
  assert.ok(Math.abs(rate - 2.5) < 0.05, `eases out at ${rate.toFixed(2)} m/s`);
});

test('ignore list: a pedestrian does not pull the camera in, a parked car does', async () => {
  const ph = await course();
  const at = (x: number) => { const cam = make(ph), feet = { x, y: 0, z: 2.5 }; cam.snap(feet, 0); for (let i = 0; i < 30; i++) cam.update(DT, feet, loco()); return cam.debug.arm; };
  // the person (x = -8) and the car (x = 8) stand 3.5 m behind; the open-square arm is the walk length 5.2
  assert.ok(at(-8 - 0.75) > 5.1, 'pedestrian ignored');
  assert.ok(at(8 - 0.75) < 3.6, 'parked car pulls in');
});

test('alley mode narrows the shoulder and lifts the camera; the open square does not', async () => {
  const ph = await course(), cam = make(ph);
  const alley = { x: 0, y: 0, z: -20 }, open = { x: 0, y: 0, z: 8 };
  cam.snap(alley, 0); for (let i = 0; i < 40; i++) cam.update(DT, alley, loco());
  assert.ok(cam.debug.alley && Math.abs(cam.shoulder) <= 0.25 + 1e-6, `alley shoulder ${cam.shoulder.toFixed(2)}`);
  cam.snap(open, 0); for (let i = 0; i < 40; i++) cam.update(DT, open, loco());
  assert.ok(!cam.debug.alley && Math.abs(cam.shoulder - 0.75) < 1e-3);
});

test('timings: shoulder swap 0.22 s, look-behind 0.18 s, climb framing in 0.25 s', async () => {
  const ph = await course(), cam = make(ph), feet = { x: 0, y: 0, z: 12 };
  cam.snap(feet, 0); cam.update(DT, feet, loco());
  cam.swapShoulder();
  let t = 0; while (cam.debug.sideT > -1 + 1e-6 && t < 1) { cam.update(DT, feet, loco()); t += DT; }
  assert.ok(Math.abs(t - 0.22) <= DT + 1e-9, `swap took ${t.toFixed(3)} s`);
  const fwd = () => { const d = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.camera.quaternion); return Math.atan2(-d.x, -d.z); };
  const y0 = fwd(); cam.lookBehind = true; t = 0;
  while (Math.abs(Math.abs(fwd() - y0) - Math.PI) > 1e-3 && t < 1) { cam.update(DT, feet, loco()); t += DT; }
  assert.ok(Math.abs(t - 0.18) <= DT + 1e-9, `look-behind took ${t.toFixed(3)} s`);
  cam.lookBehind = false; for (let i = 0; i < 30; i++) cam.update(DT, feet, loco());
  for (let i = 0; i < 120; i++) cam.update(DT, feet, loco()); // settle the arm
  const before = cam.debug.want;
  for (let i = 0; i < 15; i++) cam.update(DT, feet, loco({ climbing: true, handY: 2 }));
  assert.ok(Math.abs(cam.debug.want - before - 0.8) < 0.02, `climb adds ${(cam.debug.want - before).toFixed(2)} m`);
});

test('falls: lag and pull-back after 0.35 s; the landing dip respects shake and reduce motion', async () => {
  const ph = await course(), feet = { x: 0, y: 12, z: 14 };
  const run = (tune: { shake?: number; reduceMotion?: boolean }) => {
    const cam = make(ph); Object.assign(cam.tune, tune); cam.snap(feet, 0);
    for (let i = 0; i < 60; i++) cam.update(DT, feet, loco());
    const base = cam.debug.want;
    let vy = 0, y = 12, pulled = false; const ys: number[] = [];
    for (let i = 0; i < 90 && y > 0; i++) {
      vy -= 9.81 * DT; y = Math.max(0, y + vy * DT);
      cam.update(DT, { ...feet, y }, loco({ grounded: y <= 0, velocity: [0, vy, 0] }));
      if (cam.debug.want > base + 0.9) pulled = true;
    }
    for (let i = 0; i < 10; i++) { cam.update(DT, { ...feet, y: 0 }, loco()); ys.push(cam.camera.position.y); }
    return { pulled, ys };
  };
  const plain = run({}), still = run({ shake: 0 }), reduced = run({ reduceMotion: true });
  assert.ok(plain.pulled, 'pulled back while falling');
  assert.ok(Math.min(...plain.ys.map((v, i) => v - still.ys[i])) < -0.05, 'landing dip with shake on');
  assert.deepEqual(reduced.ys, still.ys, 'no dip with reduce motion');
});

test('cost: camera update well under the 0.15 ms phone budget on this machine', async () => {
  const ph = await course(), cam = make(ph), feet = { x: 0, y: 0, z: -20 };
  cam.snap(feet, 0);
  for (let i = 0; i < 200; i++) cam.update(DT, feet, loco({ velocity: [0, 0, -3] }));
  const t0 = performance.now(); for (let i = 0; i < 2000; i++) { cam.yaw += 0.01; cam.update(DT, feet, loco({ velocity: [0, 0, -3] })); }
  const ms = (performance.now() - t0) / 2000;
  console.log(`# camera update ${(ms * 1000).toFixed(1)} µs/frame (desktop node; phone Low budget 150 µs)`);
  assert.ok(ms < 0.15, `${ms.toFixed(3)} ms (the phone budget; desktop is normally ~0.02)`);
});

test('automatic swap: pinned to a wall on the near shoulder for 0.4 s while walking; stays swapped', async () => {
  const ph = await course(), cam = make(ph), feet = { x: 1.0, y: 0, z: -8 }; // 0.3 m from the east wall, right shoulder
  cam.snap(feet, 0);
  let t = 0; while (cam.debug.autoSwaps === 0 && t < 2) { feet.z -= 3 * DT; cam.update(DT, feet, loco({ velocity: [0, 0, -3] })); t += DT; }
  assert.equal(cam.debug.autoSwaps, 1); assert.ok(Math.abs(t - 0.4) < 2 * DT, `swapped after ${t.toFixed(2)} s`);
  feet.x = 0; for (let i = 0; i < 60; i++) cam.update(DT, feet, loco({ velocity: [0, 0, -3] }));
  assert.equal(cam.side, -1, 'stays on the left until the player swaps');
  const aimCam = make(ph); aimCam.snap({ x: 1.0, y: 0, z: -8 }, 0);
  for (let i = 0; i < 60; i++) aimCam.update(DT, { x: 1.0, y: 0, z: -8 - i * 0.05 }, loco({ velocity: [0, 0, -3], aiming: true }));
  assert.equal(aimCam.debug.autoSwaps, 0, 'never while aiming');
});

/** A stand-in for Input: queued look deltas, consumed once per frame like the real one. */
function fakeInput() {
  const q = { yaw: 0, pitch: 0 };
  return { add: (y: number) => { q.yaw += y; }, consumeLook: () => { const l = { ...q }; q.yaw = q.pitch = 0; return l; }, consumeWheel: () => 0 };
}
const camWithInput = async () => { const ph = await course(), inp = fakeInput(); const cam = new ThirdPersonCamera(new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 500), inp as never, ph); return { cam, inp }; };
const fwdYaw = (cam: ThirdPersonCamera) => { const d = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.camera.quaternion); return Math.atan2(-d.x, -d.z); };

test('orbit 360° standing still: the camera circles the player, the heading is untouched (user report, CAMERA_SPEC)', async () => {
  const { cam, inp } = await camWithInput(), feet = { x: 0, y: 0, z: 12 }, heading = 0.26;
  cam.snap(feet, heading);
  const L = loco({ heading }); const seen: number[] = [];
  for (let i = 0; i < 120; i++) { inp.add((2 * Math.PI) / 120); cam.update(DT, feet, L); seen.push(fwdYaw(cam)); }
  assert.ok(Math.abs(cam.yaw - heading - 2 * Math.PI) < 1e-6, `yaw advanced a full turn (${(cam.yaw - heading).toFixed(3)})`);
  assert.equal(L.heading, heading, 'the camera never writes the heading');
  // the lens really went round: its view direction swept every quadrant, and it orbits at the same distance
  const quads = new Set(seen.map((y) => Math.floor(((y % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) / (Math.PI / 2))));
  assert.equal(quads.size, 4);
  // standing still never recentres, however long you wait
  const y0 = cam.yaw; for (let i = 0; i < 300; i++) cam.update(DT, feet, L);
  assert.equal(cam.yaw, y0);
});

test('recentre: eases behind the body after ~1.75 s without camera input while moving; never while looking or aiming; no circles', async () => {
  const run = async (o: { look?: boolean; aiming?: boolean; heading: number }) => {
    const { cam, inp } = await camWithInput(), feet = { x: 0, y: 0, z: 12 };
    cam.snap(feet, 0);
    for (let i = 0; i < 240; i++) { if (o.look) inp.add(0); if (o.look && i % 10 === 0) inp.add(0.001); cam.update(DT, feet, loco({ velocity: [0, 0, -3], heading: o.heading, aiming: o.aiming })); }
    return cam.yaw;
  };
  const moved = await run({ heading: 0.9 });
  assert.ok(moved > 0.5 && moved < 0.9 + 1e-6, `swung toward the body (${moved.toFixed(2)} of 0.9)`);
  const early = await (async () => { const { cam } = await camWithInput(), f = { x: 0, y: 0, z: 12 }; cam.snap(f, 0); for (let i = 0; i < 90; i++) cam.update(DT, f, loco({ velocity: [0, 0, -3], heading: 0.9 })); return cam.yaw; })();
  assert.equal(early, 0, 'no recentre before 1.75 s');
  assert.ok(Math.abs(await run({ heading: 0.9, look: true }) - 0.024) < 1e-6, 'the player is steering the camera: hands off');
  assert.equal(await run({ heading: 0.9, aiming: true }), 0, 'never while aiming');
  assert.equal(await run({ heading: 2.2 }), 0, 'body running across or toward the camera: no recentre (no circles)');
});

test('close quarters: a short arm tilts down just enough to keep the feet in frame; the street arm is untouched', async () => {
  const { closePitchBias } = await import('../src/camera/ThirdPersonCamera');
  const D = Math.PI / 180;
  assert.equal(closePitchBias(5.6, -0.05, 60), 0);
  const b2 = closePitchBias(2, -0.05, 60), b12 = closePitchBias(1.2, -0.05, 60);
  assert.ok(b2 < -5 * D && b2 > -20 * D, `2 m arm: ${(b2 / D).toFixed(1)}°`);
  assert.ok(b12 >= -20 * D - 1e-9 && b12 <= b2);
  // the feet (1.6 m under the head, ~arm behind) end up inside the lower frame edge at the biased pitch
  const pitch = -0.05 + b2, feetAngle = Math.atan2(1.6, 2);
  assert.ok(feetAngle <= -pitch + 30 * D + 1e-6);
  // a player already looking down gets no extra tilt
  assert.equal(closePitchBias(2, -0.6, 60), 0);
});

/** gameplay gl6: in an 8×10 ft room and a 1.5 m corridor the camera collapsed onto the head. */
async function room(w: number, d: number, ceil = 2.7) {
  const ph = await Physics.create(), t = 0.1;
  box(ph, -w / 2 - t, 1.5, 0, t, 1.5, d / 2 + t); box(ph, w / 2 + t, 1.5, 0, t, 1.5, d / 2 + t);
  box(ph, 0, 1.5, -d / 2 - t, w / 2, 1.5, t); box(ph, 0, 1.5, d / 2 + t, w / 2, 1.5, t);
  box(ph, 0, ceil + t, 0, w / 2, t, d / 2);
  ph.world.step();
  return ph;
}

test('tight room: facing a near wall with the room behind to one side, the camera turns towards the room', async () => {
  // 2.4 × 3 m room (8×10 ft); player 0.5 m from the north-east corner, facing the east wall (arm into the west wall? no:
  // facing east the arm points west across 2.4 m; facing north-east corner the arm points into the room's long axis)
  const ph = await room(2.4, 3), cam = make(ph), feet = { x: 0.7, y: 0, z: 1.0 };
  cam.snap(feet, 0); cam.yaw = Math.PI / 2 + 0.3; // looking at the west wall: the arm points east into the near wall
  for (let i = 0; i < 20; i++) cam.update(DT, feet, loco());
  const before = cam.debug.arm;
  for (let i = 0; i < 120; i++) cam.update(DT, feet, loco());
  assert.ok(cam.debug.swings >= 1, 'swung');
  assert.ok(cam.debug.arm > before + 0.5, `arm ${before.toFixed(2)} → ${cam.debug.arm.toFixed(2)} m`);
});

test('tight room: no swing when the straight arm is fine, none while aiming, and look input cancels it', async () => {
  const ph = await room(2.4, 6), feet = { x: 0, y: 0, z: -2.5 };
  const cam = make(ph); cam.snap(feet, 0); // arm points +z down the 6 m room
  for (let i = 0; i < 90; i++) cam.update(DT, feet, loco());
  assert.equal(cam.debug.swings, 0);
  const aim = make(ph); aim.snap({ x: 0.7, y: 0, z: 2.5 }, 0);
  for (let i = 0; i < 90; i++) aim.update(DT, { x: 0.7, y: 0, z: 2.5 }, loco({ aiming: true }));
  assert.equal(aim.debug.swings, 0);
});

test('1.5 m corridor: the arm stays behind along the corridor and never clips', async () => {
  const ph = await room(1.5, 20), cam = make(ph), feet = { x: 0, y: 0, z: 5 };
  cam.snap(feet, 0);
  let inside = 0;
  for (let i = 0; i < 600; i++) {
    feet.z -= 0.02; cam.yaw = Math.sin(i / 60) * 0.6; // walking 12 m up the 20 m corridor, looking around
    cam.update(DT, feet, loco({ velocity: [0, 0, -1.8] }));
    if (solidAt(ph, cam.camera.position, 0.08)) inside++;
  }
  assert.equal(inside, 0);
  cam.yaw = 0; for (let i = 0; i < 120; i++) cam.update(DT, feet, loco());
  assert.ok(cam.debug.arm > 2.5, `corridor arm ${cam.debug.arm.toFixed(2)} m`);
});

test('low ceiling: the pivot drops under a 1.65 m soffit (eye height is 1.5) so the arm is not lost', async () => {
  const ph = await room(4, 10, 1.65), cam = make(ph), feet = { x: 0, y: 0, z: 0 };
  cam.snap(feet, 0);
  for (let i = 0; i < 120; i++) cam.update(DT, feet, loco());
  assert.ok(cam.debug.pivotDrop > 0.1, `pivot drop ${cam.debug.pivotDrop.toFixed(2)}`);
  assert.ok(cam.debug.arm > 2, `arm ${cam.debug.arm.toFixed(2)} m`);
  assert.ok(!solidAt(ph, cam.camera.position, 0.08));
});

test('handoff: a post filling the left frame edge near the lens turns the camera away (UI board 15, M1 opening)', async () => {
  const ph = await Physics.create();
  box(ph, 0.07, 1.6, 3.9, 0.1, 1.6, 0.1); // a lamp post just in front of the lens, left of the view
  ph.world.step();
  const cam = make(ph), feet = { x: 0, y: 0, z: 0 };
  cam.snap(feet, 0);
  const edgeBlocked = () => {
    const p = cam.camera.position, f = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.camera.quaternion);
    const hf = Math.atan(Math.tan(cam.camera.fov * Math.PI / 360) * cam.camera.aspect) * 0.6, yaw = Math.atan2(-f.x, -f.z);
    const ray = (a: number) => ph.world.castShape(p, { x: 0, y: 0, z: 0, w: 1 }, { x: -Math.sin(yaw + a), y: 0, z: -Math.cos(yaw + a) }, new RAPIER.Ball(0.12), 0, 2.5, true) !== null;
    return { left: ray(hf), right: ray(-hf) };
  };
  cam.update(DT, feet, loco());
  assert.ok(edgeBlocked().left, 'the post starts on the left edge');
  for (let i = 0; i < 90; i++) cam.update(DT, feet, loco());
  assert.ok(cam.debug.lensTurns >= 1, 'turned');
  const e = edgeBlocked();
  assert.ok(!e.left && !e.right, `edges clear after the turn (${JSON.stringify(e)})`);
  // the open street, no post: never turns
  const ph2 = await Physics.create(); ph2.world.step();
  const c2 = make(ph2); c2.snap(feet, 0); for (let i = 0; i < 90; i++) c2.update(DT, feet, loco());
  assert.equal(c2.debug.lensTurns, 0);
});

test('handoff: a post at the frame edge and a wall where the turn would go: nearer to him past the post, and out again when he walks (M1 at the Flatiron)', async () => {
  const ph = await Physics.create();
  box(ph, 0.07, 1.6, 3.9, 0.1, 1.6, 0.1);        // the post, left of the view
  box(ph, -2.6, 1.6, 4.6, 1.6, 1.6, 0.6);         // a shop front where the turned arm would end
  ph.world.step();
  const cam = make(ph), feet = { x: 0, y: 0, z: 0 }; cam.snap(feet, 0);
  const left = () => { const p = cam.camera.position, hf = Math.atan(Math.tan(cam.camera.fov * Math.PI / 360) * cam.camera.aspect) * 0.6, y = cam.yaw + hf;
    return ph.world.castShape(p, { x: 0, y: 0, z: 0, w: 1 }, { x: -Math.sin(y), y: 0, z: -Math.cos(y) }, new RAPIER.Ball(0.12), 0, 2.5, true) !== null; };
  cam.update(DT, feet, loco()); assert.ok(left(), 'the post starts on the left edge');
  for (let i = 0; i < 90; i++) cam.update(DT, feet, loco());
  assert.equal(cam.debug.lensTurns, 0, 'no room to turn'); assert.equal(cam.debug.lensPulls, 1); assert.ok(!left(), 'the post is out of the picture'); assert.ok(cam.debug.arm >= 2.4 && cam.debug.arm < 5, `arm ${cam.debug.arm.toFixed(2)}`);
  for (let i = 0; i < 300; i++) { feet.z -= 1.4 * DT; cam.update(DT, feet, { ...loco(), velocity: [0, 0, -1.4] }); }
  assert.ok(cam.debug.arm > 4.8, `out again: ${cam.debug.arm.toFixed(2)}`);
});

test('at a counter with a pillar behind one shoulder: the arm finds the open floor behind him, and goes back to the shoulder in the open', async () => {
  // the Corwin's desk, in small: the wall of the cage 0.5 m to his right, a pillar 1.2 m behind his right shoulder, four metres of floor behind him
  const ph = await Physics.create(); box(ph, 1.0, 1.5, 0, 0.5, 1.5, 3); box(ph, 0.45, 1.5, 1.6, 0.3, 1.5, 0.3); ph.world.step();
  const cam = make(ph), at = { x: 0, y: 0, z: 0 }; cam.snap(at, 0); let last = cam.camera.position.clone(), jump = 0;
  for (let i = 0; i < 240; i++) { cam.update(DT, at, loco()); if (i > 60) jump = Math.max(jump, cam.camera.position.distanceTo(last)); last = cam.camera.position.clone(); assert.ok(!solidAt(ph, cam.camera.position, 0.1), `the lens in something at step ${i}`); }
  assert.ok(cam.debug.arm > 2.5, `arm ${cam.debug.arm.toFixed(2)} (${cam.debug.armBy})`); assert.ok(jump < 0.12, `a jump of ${jump.toFixed(2)} m`);
  const open = { x: -9, y: 0, z: -9 }; for (let i = 0; i < 240; i++) cam.update(DT, open, loco()); assert.ok(cam.shoulder > 0.7, `shoulder ${cam.shoulder.toFixed(2)}`);
});

test('on a ladder the lens comes round to his side of the wall, wherever it was, and he may still look about', async () => {
  const ph = await Physics.create(); // facing -z: the ladder and a shop window (nothing for the ball to hit) before him
  for (const from of [Math.PI, 2, -2.4, 0.5]) {
    const cam = make(ph), feet = { x: 0, y: 1, z: 0 }; cam.snap(feet, 0); cam.yaw = from; let t = 0, last = cam.yaw, fast = 0; const on = loco({ ladder: true, heading: 0 } as Partial<CamLoco>);
    for (let i = 0; i < 90; i++) { cam.update(DT, feet, on); fast = Math.max(fast, Math.abs(cam.yaw - last) / DT); last = cam.yaw; if (cam.camera.position.z < 0.3) t = i * DT; }
    assert.ok(t < 0.75, `from ${from}: behind the wall for ${t.toFixed(2)} s`); assert.ok(fast < 16, `${fast.toFixed(0)} rad/s`); if (Math.abs(from) < 1) assert.equal(cam.yaw, from, 'a look aside is his own'); 
  }
});
