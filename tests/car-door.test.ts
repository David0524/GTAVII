/** Getting in and out of a car (engine/CarDoor.ts) with the real body and clips on a stand-in car: from every side, no jumps, feet on the road, seated facing ahead in time. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three/webgpu';
import { BodyModel } from '../src/characters/body/BodyModel';
import { AnimLibrary } from '../src/characters/anim/AnimLibrary';
import { registerAuthored } from '../src/characters/anim/authored';
import { Character } from '../src/characters/Character';
import { HEROES } from '../src/characters/heroes';
import { formatReady } from '../src/characters/format';
import { JOINT_INDEX as JI } from '../src/characters/rig';
import { CarDoor } from '../src/engine/CarDoor';
import { Driving, seatFacing } from '../src/engine/Driving';

THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); } as any;
/** a sedan's seats, sides and doors (vehicles/models.ts bancroft), and its door's easing */
const car = (yaw: number) => {
  const object = new THREE.Object3D(); object.position.set(20, 0, -7); object.rotation.y = yaw; object.updateMatrixWorld();
  const x = { driver: -0.38, passenger: 0.38 } as Record<string, number>, doors: Record<string, { a: number; to: number }> = { driver: { a: 0, to: 0 }, passenger: { a: 0, to: 0 } };
  const at = (px: number, py: number, pz: number) => new THREE.Vector3(px, py, pz).applyMatrix4(object.matrixWorld);
  return { object, doors, asset: { lod0: { halfW: 1, minZ: -2.7, maxZ: 2.8 }, spec: { seats: { driver: [-0.38, 0.62, 0.45] }, sillY: 0.3 } }, seatPose: (s: string) => new THREE.Matrix4().makeTranslation(x[s], 0.62, 0.45).premultiply(object.matrixWorld), doorOpen: (s: string) => doors[s].a, setDoor: (s: string, o: number) => { doors[s].to = o; return true; },
    movementAnchors: () => ({ doors: ['driver', 'passenger'].map((seat) => { const f = new THREE.Vector3(-Math.sign(x[seat]), 0, 0).applyQuaternion(object.quaternion); return { seat, stand: at(Math.sign(x[seat]) * 1.45, 0, 0.6), standYaw: Math.atan2(f.x, f.z) }; }) }), step(dt: number) { for (const d of Object.values(doors)) d.a += (d.to - d.a) * Math.min(1, dt * 5); } };
};
test('in from every side and out again: no jumps, seated facing ahead, in time', async () => {
  await formatReady(); const rd = (f: string) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
  const body = new BodyModel(rd('public/characters/body.bin')), lib = new AnimLibrary(); lib.addContainer(rd('public/characters/anims.bin')); lib.addContainer(rd('public/characters/moves.bin')); registerAuthored(lib);
  const dt = 1 / 60, W = new THREE.Vector3(), log: string[] = [];
  for (const [name, lx, lz, yaw] of [['at the door', -2.2, 0.9, 0.4], ['from behind', -0.3, 4.2, 2], ['from the sidewalk', 2.3, 0.2, -1], ['from the front', 0.2, -4, 3], ['round the corner', -2.5, -3, 0]] as const) {
    const v = car(yaw), ch = new Character(body, lib, { seed: 7, hero: 'char.teddy_arce' }, { lod: 3, build: HEROES['char.teddy_arce']() }); ch.setGround(() => ({ y: 0 }));
    const p = new THREE.Vector3(lx, 0, lz).applyMatrix4(v.object.matrixWorld), loco = (vx: number, vz: number, h: number) => ch.setLocomotion({ velocity: [vx, 0, vz], grounded: true, heading: h, mode: 'walk' } as never);
    const door = new CarDoor({ walk: (x, y, z, h, vx, vz) => { ch.object.position.set(x, y, z); loco(vx, vz, h); }, seat: (m, side, c) => ch.setSeat(m, { hip: true, ...(side === 'passenger' ? { clip: 'sit' } : {}), ...c, floor: 0.36 }) }, seatFacing, () => ({ ray: () => null, ground: () => 0 }));
    ch.object.position.copy(p); for (let i = 0; i < 60; i++) { loco(0, 0, 0); ch.update(dt); }
    const bone = (n: string) => ch.object.updateWorldMatrix(true, true) as never ?? (ch as any).bones[(JI as any)[n]].getWorldPosition(new THREE.Vector3()) as THREE.Vector3;
    let last = bone('pelvis'), fast = 0, fastAt = 0, low = 9, seatedAt = -1, prevYaw = 9, spin = 0; const see = (t: number, tag: string) => {
      ch.update(dt); v.step(dt); const q = bone('pelvis'), s = q.distanceTo(last) / dt; last = q; if (s > fast) { fast = s; fastAt = t; }
      const l = bone('thigh_l'), r = bone('thigh_r'), y = Math.atan2(-(r.z - l.z) * -1, 0) * 0 + Math.atan2(l.x - r.x, l.z - r.z); if (prevYaw < 9) spin = Math.max(spin, Math.abs(Math.atan2(Math.sin(y - prevYaw), Math.cos(y - prevYaw))) / dt); prevYaw = y;
      low = Math.min(low, bone('foot_l').y, bone('foot_r').y); void tag; };
    assert.ok(door.begin(v as never, { x: p.x, y: 0, z: p.z, yaw: 0 }, false), `${name}: no way found`);
    let t = 0; for (; t < 5 && seatedAt < 0; t += dt) { if (door.update(dt) === 'seated') { seatedAt = t; ch.setSeat(seatFacing(v as never, 'driver'), { hip: true, floor: 0.36 }); } see(t, 'in'); }
    for (let i = 0; i < 60; i++, t += dt) { door.update(dt); ch.setSeat(seatFacing(v as never, 'driver'), { hip: true, floor: 0.36 }); see(t, 'drive'); }
    const inv = v.object.matrixWorld.clone().invert(), local = (n: string) => W.copy(bone(n)).applyMatrix4(inv).clone(), hips = local('pelvis'), foot = local('foot_l');
    log.push(`${name}: seated ${seatedAt.toFixed(2)} s, hips up to ${fast.toFixed(1)} m/s at ${fastAt.toFixed(2)}, turn ${(spin * 57.3).toFixed(0)}°/s, lowest ankle ${(low * 100).toFixed(1)} cm, hips at ${hips.toArray().map((c) => c.toFixed(2))}, foot z ${foot.z.toFixed(2)}`);
    assert.ok(seatedAt > 0 && seatedAt < 4.2, `${name}: ${seatedAt}`); assert.ok(hips.distanceTo(new THREE.Vector3(-0.38, 0.54, 0.45)) < 0.08, `${name}: sits at ${hips.toArray()}`); assert.ok(foot.z < hips.z - 0.5, `${name}: legs not ahead of him`); assert.ok(foot.y > 0.4 && foot.y < 0.52, `${name}: ankle ${foot.y.toFixed(2)} over a floor at 0.36`);
    assert.ok(v.doors.driver.a < 0.05 && v.doors.passenger.a < 0.05, `${name}: a door left open`); assert.ok(low > 0.04, `${name}: ankle ${low}`);
    fast = 0; spin = 0; low = 9; assert.ok(door.leave(v as never, false)); const spot = door.exitSpot(v as never); let out = false, T2 = 0;
    for (let i = 0; i < 150; i++) { if (!out) { out = door.update(dt) === 'out'; if (out) { ch.setSeat(null); T2 = i * dt; } } if (out) { ch.object.position.set(spot.x, 0, spot.z); loco(0, 0, yaw + Math.PI + Math.PI / 3); } see(i * dt, 'out'); }
    log.push(`   out ${T2.toFixed(2)} s, hips up to ${fast.toFixed(1)} m/s at ${fastAt.toFixed(2)}, turn ${(spin * 57.3).toFixed(0)}°/s, lowest ankle ${(low * 100).toFixed(1)} cm, ends ${(last.clone().sub(spot).setY(0).length() * 100).toFixed(0)} cm from the spot`);
    assert.ok(out && low > 0.04 && fast < 5, log.at(-1));
  }
  console.log(log.join('\n'));
});
test('blocked on both sides, or no doors: says no', () => {
  const v = car(0), d = new CarDoor({ walk() {}, seat() {} }, seatFacing, () => ({ ray: () => 0.3, ground: () => 0 })); assert.equal(d.begin(v as never, { x: 18, y: 0, z: -6, yaw: 0 }, false), false);
  const w = car(0); w.doorOpen = () => null as never; assert.equal(new CarDoor({ walk() {}, seat() {} }, seatFacing, () => ({ ray: () => null, ground: () => 0 })).begin(w as never, { x: 18, y: 0, z: -6, yaw: 0 }, false), false);
});
test('a scene or a trip takes him while he gets out, or the car goes: the door lets go and asks nothing of a car that is gone', () => {
  const make = () => { const v = car(0) as ReturnType<typeof car> & { disposed?: boolean }, asked: string[] = [], set = v.setDoor; v.setDoor = (s: string, o: number) => { asked.push(v.disposed ? 'gone' : 'there'); return set(s, o); }; let seats = 0; const d = new CarDoor({ walk() {}, seat() { seats++; } }, seatFacing, () => ({ ray: () => null, ground: () => 0 })); assert.ok(d.leave(v as never, false)); const at = d.exitSpot(v as never); for (let i = 0; i < 20; i++) { assert.equal(d.elsewhere(at), false); d.update(1 / 60); } return { v, d, at, asked, seats: () => seats }; };
  const a = make(); assert.equal(a.d.elsewhere({ x: a.at.x + 40, z: a.at.z }), true); assert.equal(a.d.leaving, false); const n = a.seats(); for (let i = 0; i < 90; i++) a.d.update(1 / 60); assert.equal(a.seats(), n, 'the body is not placed any more'); assert.equal(a.v.doors.driver.to, 0, 'the door shuts');
  const b = make(); b.d.stop(); b.v.disposed = true; for (let i = 0; i < 90; i++) b.d.update(1 / 60); assert.ok(!b.asked.includes('gone'));
  const c = make(); c.v.disposed = true; assert.equal(c.d.elsewhere(c.at), true); for (let i = 0; i < 90; i++) c.d.update(1 / 60); assert.ok(!c.asked.includes('gone'));
});
test('hit or arrested at any moment of getting in: he is on foot beside the car or at the wheel, never between, and an arrest never leaves him in it', () => {
  const seen = { hit: new Set<string>(), arrest: new Set<string>() };
  for (const what of ['hit', 'arrest'] as const) for (const [lx, side] of [[-2.2, 'driver'], [2.3, 'passenger']] as const) for (let n = 0; n < 260; n += 5) {
    let engine = 0, exits = 0, seat: unknown = null, solid = true; const hands: Record<string, unknown> = {};
    const v = Object.assign(car(0.4), { id: 'veh.1', speed: 0, isPlayer: false, body: { collider: () => null }, setParked() {}, ignition(on: boolean) { engine += on ? 1 : 0; }, setInput() {}, onDoor: () => new THREE.Vector3(), doorData: ['driver', 'passenger'].map((s) => ({ seat: s, handle: [0, 0.9, 0], opening: { z1: 1 } })), entryPoints: () => ({ doors: [] }) });
    const p = new THREE.Vector3(lx, 0, 0.9).applyMatrix4(v.object.matrixWorld), player = { pos: p.clone(), active: true, collider: { setEnabled(on: boolean) { solid = on; } }, teleport(x: number, y: number, z: number) { player.pos.set(x, y, z); } };
    const d = new Driving({ input: { isTouch: false }, player, camera: new THREE.PerspectiveCamera(), physics: { ray: () => null }, sim: null, parked: () => [], lead: () => 'char.teddy_arce', gameplay: () => ({ cars: { cars: new Map([['veh.1', {}]]), methods: () => ['keys'] }, enterCar: () => ({ ok: true }), exitCar() { exits++; } }),
      seat: (m: unknown) => { seat = m; }, walk: () => { seat = null; }, body: () => ({ x: p.x, y: 0, z: p.z, yaw: 0 }), ground: () => 0, hand: (w: string, at: unknown) => { hands[w] = at; } } as never);
    d.cars.push({ v, vclass: 'sedan' } as never); const door = (d as unknown as { door: CarDoor }).door, tag = `${what} at ${n}, ${side}`;
    assert.ok(d.tryEnter(true), tag); assert.ok(d.entering, tag); assert.equal(engine, 0);
    let seated = false; for (let i = 0; i < n && !seated; i++) seated = door.update(1 / 60) === 'seated'; if (seated) break; // in: from here on it is an ordinary hit on a driver
    if (what === 'hit') d.interrupt(); else d.caught();
    assert.ok(!d.entering && !d.leaving, tag); assert.ok(!hands.l && !hands.r, `${tag}: a hand still on the door`);
    if (d.car) { assert.equal(what, 'hit', `${tag}: arrested and still in the car`); assert.equal(engine, 1, `${tag}: at the wheel, engine started once`); assert.equal(exits, 0, tag); }
    else { assert.equal(engine, 0, tag); assert.equal(exits, 1, `${tag}: the rules told once`); assert.equal(seat, null, `${tag}: still posed in the seat`); assert.ok(solid, tag); const q = player.pos.clone().sub(v.object.position).setY(0).length(); assert.ok(q < 4.5, `${tag}: ${q.toFixed(1)} m from the car`); }
    seen[what].add(d.car ? 'wheel' : 'foot');
    for (let i = 0; i < 90; i++) { assert.equal(door.update(1 / 60), null, `${tag}: it goes on by itself`); v.step(1 / 60); } assert.ok(v.doors.driver.to === 0 && v.doors.passenger.to === 0, `${tag}: a door left open`);
  }
  assert.deepEqual([...seen.hit].sort(), ['foot', 'wheel']); assert.deepEqual([...seen.arrest], ['foot']);
});
