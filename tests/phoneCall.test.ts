/** On the telephone: the receiver is at his ear and his mouth, the camera beside him on that side; and out of an elevator the lens has room. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { arrivalYaw, phoneSide } from '../src/engine/sceneFrame';
import { isTelephone, onTheLine } from '../src/engine/onTheLine';

test('the receiver: one end at the ear, the other at the mouth, in his fist', async () => {
  const THREE = await import('three/webgpu'); THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); } as never;
  const { BodyModel } = await import('../src/characters/body/BodyModel'), { AnimLibrary } = await import('../src/characters/anim/AnimLibrary'), { registerAuthored } = await import('../src/characters/anim/authored');
  const { Character } = await import('../src/characters/Character'), { formatReady } = await import('../src/characters/format'); await formatReady();
  const rd = (f: string) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
  const m = /const RECEIVER = \{ at: (\[[^\]]+\]), turn: (\[[^\]]+\])/.exec(fs.readFileSync('src/main.ts', 'utf8'))!, at = JSON.parse(m[1]), turn = JSON.parse(m[2]);
  const lib = new AnimLibrary(); lib.addContainer(rd('public/characters/anims.bin')); registerAuthored(lib); const model = new BodyModel(rd('public/characters/body.bin'));
  for (const seed of [14, 33, 101]) {
    const c = new Character(model, lib, { seed }, { lod: 1 } as never), world = new THREE.Scene(); world.add(c.object); c.setGround((() => ({ y: 0 })) as never); c.act('phone');
    for (let f = 0; f < 120; f++) { c.setLocomotion({ velocity: [0, 0, 0], heading: 0, grounded: true, mode: 'walk' }); c.update(1 / 60); }
    const p = c.attachProp('phone_handset', 'hand_r', at, turn)!; world.updateMatrixWorld(true); const H = c.jointWorld('Head'), V = THREE.Vector3;
    const ear = new V(0, 0.045, 0.1).applyMatrix4(p.matrixWorld).sub(H), mouth = new V(0, 0.045, -0.06).applyMatrix4(p.matrixWorld).sub(H), fist = new V(0, 0.03, 0.02).applyMatrix4(p.matrixWorld).distanceTo(c.jointWorld('hand_r'));
    assert.ok(ear.distanceTo(new V(-0.09, 0.03, 0)) < 0.075, `seed ${seed}: the ear end is ${ear.toArray().map((v) => v.toFixed(2))} from the head`); assert.ok(mouth.distanceTo(new V(-0.05, -0.045, 0.125)) < 0.075, `seed ${seed}: the mouth end ${mouth.toArray().map((v) => v.toFixed(2))}`);
    assert.ok(fist < 0.14, `seed ${seed}: ${fist.toFixed(2)} m from his wrist`); c.dispose();
  }
});

/** walls as boxes in the plan, for a ray */
type B = [number, number, number, number];
const rays = (W: B[]) => (x: number, _y: number, z: number, dx: number, _dy: number, dz: number, len: number) => { for (let t = 0; t <= len; t += 0.02) if (W.some(([a, b, c, d]) => x + dx * t > a && x + dx * t < c && z + dz * t > b && z + dz * t < d)) return t; return null; };
const O = { x: 0, y: 0, z: 0 };

test('the telephone camera: beside him, on the receiver\'s side, else on the other', () => {
  const phone = { x: 0, y: 1.1, z: -0.7 }; // he faces -z: his right is +x
  const open = phoneSide(rays([]), O, phone); assert.ok(open.k > 1 && open.arm >= 2.2, JSON.stringify(open)); assert.ok(Math.sin(open.k) > 0.8, 'on his right');
  const wall = phoneSide(rays([[0.6, -5, 1, 5]]), O, phone); assert.ok(wall.k < 0 && wall.arm >= 2, JSON.stringify(wall));
});

test('out of the elevator into a corridor: the lens looks along it, not from inside the doors', () => {
  const doors = rays([[-9, 0.6, 9, 1], [-9, -1.2, 9, -0.9]]), y = arrivalYaw(doors, O, 0); // he faces -z, the doors 0.6 m behind him, the far wall 0.9 m before him
  const arm = doors(0, 0, 0, Math.sin(y), 0, Math.cos(y), 3) ?? 3; assert.ok(arm > 1.7, `arm ${arm} at ${y.toFixed(2)}`); assert.ok(Math.abs(y) < 2.1);
  assert.equal(arrivalYaw(rays([]), O, 0.7), 0.7, 'in the open: the way he faces');
  const post = rays([[-1.3, 1.6, -0.5, 2.4]]), q = arrivalYaw(post, O, 0); assert.ok(Math.abs(q) > 0.1 && Math.abs(q) < 1.3, `a column beside the lens: turned ${q}`);
  const far = rays([[-1.7, 3.2, -0.9, 4.2]]); assert.equal(arrivalYaw(far, O, 0), 0); assert.ok(Math.abs(arrivalYaw(far, O, 0, 5)) > 0.1, 'and one beside a lens five metres back (the Flatiron, the first picture of the game)');
});

test('somebody speaks to him in his car: the camera has the speaker in clear sight, near enough to know him, and the car is not in between', async () => {
  const { carTalk } = await import('../src/engine/sceneFrame');
  const car: B = [-1, -2.6, 1, 2.6], c = { x: 0, y: 0.5, z: 0 }; // pointing along z
  for (const [name, at] of [['ahead, as Navarro', { x: 0.4, y: 0.15, z: -10.3 }], ['on the sidewalk beside it', { x: 4, y: 0.15, z: 0.5 }], ['behind it, as Delroy', { x: -3, y: 0.15, z: 7.7 }]] as const) {
    const q = carTalk(rays([car]), c, at)!; assert.ok(q, name); const d = Math.hypot(q.x - at.x, q.z - at.z); assert.ok(d > 2 && d < 6.5, `${name}: ${d.toFixed(1)} m`);
    const inCar = q.x > -1.2 && q.x < 1.2 && q.z > -2.8 && q.z < 2.8; assert.ok(!inCar, `${name}: the lens is in the car`);
  }
  assert.equal(carTalk(rays([[-20, -6, 20, -5.8], [-20, -20, 20, -11], [-20, -20, -1, 20], [1.6, -20, 20, 20]]), c, { x: 0, y: 0, z: -10 }), null, 'boxed in: it stays behind the car');
});

test('he answers from behind the wheel: his face through the windshield from the side of whom he speaks to; with a truck on that side from the other, with a wall before the car not at all', async () => {
  const { driverTalk } = await import('../src/engine/sceneFrame');
  const eye = { x: -0.4, y: 1.2, z: 0 }, fwd = { x: 0, z: -1 };
  const r = driverTalk(rays([]), eye, fwd, { x: 5, z: -4 })!, l = driverTalk(rays([]), eye, fwd, { x: -5, z: -4 })!;
  assert.ok(r.z < -1.8 && r.x > eye.x, 'before him, to the right'); assert.ok(l.z < -1.8 && l.x < eye.x, 'before him, to the left');
  const other = driverTalk(rays([[0, -3, 3, -1]]), eye, fwd, { x: 5, z: -4 })!; assert.ok(other.x < eye.x, 'the free side');
  assert.equal(driverTalk(rays([[-9, -3, 9, -1]]), eye, fwd, { x: 5, z: -4 }), null);
});

test('a telephone on a desk is one too, and who calls from across the city is on the line though his body stands there (Lisle to Nick, M22)', () => {
  assert.ok(isTelephone({ type: 'payphone' })); assert.ok(isTelephone({ type: 'prop', name: "Nick's desk (the ledger, the phone)" })); assert.ok(!isTelephone({ type: 'prop', name: 'the ledger' })); assert.ok(!isTelephone({ type: 'prop', name: 'message slips in the pigeonholes (UI phone slips)' })); assert.ok(!isTelephone({ type: 'bed' }));
  const me = { x: 0, y: 71, z: 0 }; assert.ok(onTheLine(null, me)); assert.ok(onTheLine({ x: 400, y: 43, z: 300 }, me)); assert.ok(onTheLine({ x: 1, y: 0, z: 1 }, me)); assert.ok(!onTheLine({ x: 2, y: 71, z: 1 }, me));
});
