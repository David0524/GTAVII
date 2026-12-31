/** The people of a scene in the world: when they come, where they stand, when they go. */
import { test } from 'node:test';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { benchNear, underLamp, TIED, createCastStage, holdUpSpot, openSpots, beforeBar, roomSpots, sidewalkNear, type StageBody, type StageSlot } from '../src/engine/CastStage';
import { peopleFor } from '../src/mission/staging';

/** as the real Character has it: his own heading is written over object.rotation at every update (nobody in a scene ever turned to the player for that) */
const turns = (o: THREE.Object3D) => { let yaw = 0, want = 0; return { setLocomotion: (l: { heading: number }) => { want = l.heading; }, teleport: (_x: number, _y: number, _z: number, w?: number) => { if (w !== undefined) yaw = w; }, update: (dt: number) => { yaw += Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw)) * Math.min(1, dt * 12); o.rotation.set(0, yaw, 0); } }; };

/** a street: roadway for |x| < 6, sidewalks 0.15 m up out to 10, buildings 20 m high beyond */
const ground = (x: number) => (Math.abs(x) < 6 ? 0 : Math.abs(x) < 10 ? 0.15 : 20);
function rig(slots: StageSlot[] = []) {
  const player = { x: 0, y: 0, z: 100 }, w = { ready: true, inside: false, built: false }, log: string[] = [], bodies = new Map<string, { o: THREE.Object3D; seat: boolean; acts: string[] }>();
  const s = createCastStage({
    ready: () => w.ready, player: () => player, road: () => 0, ground: (x) => ground(x), slots: (room, cell) => (w.built ? slots.filter((q) => !cell || (q as { cell?: string }).cell === cell || (!(q as { cell?: string }).cell && cell === room)) : []), streetDoors: () => (w.built ? [{ x: 50, y: 1, z: 0 }] : []), inside: () => w.inside, clear: (_a, b) => Math.abs(b.x) < 1.2 || Math.abs(b.x) > 6,
    spawn: async (who) => { log.push(`+${who}`); const b = { o: new THREE.Object3D(), seat: false, acts: [] as string[] }; bodies.set(who, b); return { object: b.o, setDowned: () => {}, ...turns(b.o), dispose: () => { log.push(`-${who}`); bodies.delete(who); }, act: (n: string) => b.acts.push(n), lookAt: () => {}, setSeat: () => { b.seat = true; } } as StageBody; },
    bind: () => ({ down: false, release: () => {} }),
  });
  const tick = async (n = 3) => { for (let i = 0; i < n; i++) { s.update(0.1); await new Promise((r) => setImmediate(r)); } };
  return { s, player, w, log, bodies, tick };
}

test('outdoors: brought within 150 m, on a sidewalk and not in the road, facing the player; gone once he is away', async () => {
  const r = rig(); r.player.z = 400; const go = r.s.stage([{ who: 'char.a' }, { who: 'char.b', pose: 'lean' }], { x: 0, z: 0 }, null);
  await r.tick(); assert.deepEqual(r.log, []); r.player.z = 60; await r.tick(); assert.deepEqual(r.s.present, ['char.a', 'char.b']);
  for (const b of r.bodies.values()) { const p = b.o.position; assert.ok(Math.abs(p.x) >= 6 && Math.abs(p.x) < 10, `x ${p.x}`); assert.equal(p.y, 0.15); const yaw = b.o.rotation.y; assert.ok(Math.sin(yaw) * (r.player.x - p.x) + Math.cos(yaw) * (r.player.z - p.z) > 0, 'faces him'); }
  assert.deepEqual(r.bodies.get('char.b')!.acts, ['lean_wall']);
  r.player.z = 5; go(); await r.tick(); assert.equal(r.s.present.length, 2, 'they do not vanish in front of him'); r.player.z = 80; await r.tick(); assert.deepEqual(r.s.present, []);
});

test('indoors: they wait for the room, take the seat named for them, and leave with it', async () => {
  const r = rig([{ role: 'nick_guest', x: 52, y: 1, z: 3, yaw: 1, pose: 'sit', seat: 0.45 }, { role: 'howard_lisle', x: 9, y: 1, z: 9, yaw: 0 }]);
  Object.assign(r.player, { x: 48, z: 2 });
  const go = r.s.stage([{ who: 'char.howard_lisle', slot: 'nick_guest', pose: 'sit' }, { who: 'char.gus_wilkie' }], { x: 50, z: 0 }, 'interior.iron_gate');
  await r.tick(); assert.deepEqual(r.log, []); r.w.built = true; r.w.inside = true; await r.tick();
  const l = r.bodies.get('char.howard_lisle')!, g = r.bodies.get('char.gus_wilkie')!; assert.deepEqual([l.o.position.x, l.o.position.z, l.seat], [52, 3, true]);
  assert.ok(Math.hypot(g.o.position.x - 52, g.o.position.z - 3) < 2 && !g.seat, 'the other stands by him');
  go(); await r.tick(); assert.equal(r.s.present.length, 2); r.w.inside = false; await r.tick(); assert.deepEqual(r.s.present, []);
});

test('upstairs, in a corridor with no slot and no street door: nobody until he is there, then along it, not in its walls', async () => {
  const r = rig(); Object.assign(r.player, { x: 0, y: 33, z: 0 }); r.s.stage([{ who: 'char.a' }, { who: 'char.b' }], { x: 0, z: 0 }, 'interior.eleven');
  await r.tick(); assert.deepEqual(r.log, [], 'in the lobby below: not yet'); r.w.inside = true; await r.tick(); assert.equal(r.s.present.length, 2);
  for (const b of r.bodies.values()) { const p = b.o.position; assert.ok(Math.abs(p.x) < 1.2, `x ${p.x}`); assert.equal(p.y, 33); assert.ok(Math.hypot(p.x, p.z) > 1.2); }
  assert.equal(r.s.where('char.a')!.y, 33); assert.equal(r.s.where('char.c'), null);
  assert.equal(openSpots({ x: 0, y: 0, z: 0 }, 2, () => false).length, 2, 'no room at all: still there, beside him');
});

test('two scenes in one place: who is in both stays, one body each', async () => {
  const r = rig(); r.player.z = 20; const a = r.s.stage([{ who: 'char.a' }, { who: 'char.b' }], { x: 0, z: 0 }, null); await r.tick();
  a(); r.s.stage([{ who: 'char.b' }, { who: 'char.c' }], { x: 0, z: 0 }, null); await r.tick(); assert.deepEqual(r.log.filter((x) => x.includes('char.b')), ['+char.b']); assert.ok(r.s.present.includes('char.c'));
  r.player.z = 60; await r.tick(); assert.deepEqual(r.s.present.sort(), ['char.b', 'char.c']);
});

test('no sidewalk loaded yet: nobody is put in the road', () => { assert.equal(sidewalkNear({ ground: () => 0, road: () => 0 }, 0, 0), null); assert.equal(sidewalkNear({ ground: () => null, road: () => 0 }, 0, 0), null); });

test('who comes: a telephone brings nobody, an ending brings only its own people, the lead is never doubled', () => {
  const people = [{ who: 'char.lisle', if: 'flag.kept' }, { who: 'char.nora', if: 'flag.press' }, { who: 'char.teddy' }], s = { mission: 'm', objective: 'o', people };
  assert.deepEqual(peopleFor(s, [], [], new Set(['char.teddy']), { flags: { 'flag.kept': true } }).map((p) => p.who), ['char.lisle']);
  assert.deepEqual(peopleFor({ ...s, mode: 'voice' }, ['char.x'], [], new Set(), { flags: {} }), []);
  assert.deepEqual(peopleFor(null, ['char.a', 'char.b', 'npc.clerk'], ['char.b'], new Set(), { flags: {} }).map((p) => p.who), ['char.a', 'npc.clerk']);
});

test('standing about in a lobby: on the bare floor, not in a chair, clear of the street door and of each other', () => {
  const sofa = (x: number, z: number) => x > 2 && x < 4 && z > -1 && z < 1, door = { x: 0, y: 0, z: 0 }, chair = { x: 0, y: 0, z: 4 };
  const S = roomSpots({ ground: (x, z) => (x < -3 ? null : sofa(x, z) ? 0.45 : 0), clear: (_a, b) => b.x > -3 }, door, door, [chair], 4, false);
  assert.equal(S.length, 4); for (const [i, q] of S.entries()) { assert.ok(!sofa(q.x, q.z), 'in the sofa'); assert.ok(q.x > -3, 'behind the wall'); assert.ok(Math.hypot(q.x, q.z) >= 2.4, 'in the doorway'); assert.ok(Math.hypot(q.x - chair.x, q.z - chair.z) >= 0.8, 'in the chair'); for (const o of S.slice(0, i)) assert.ok(Math.hypot(o.x - q.x, o.z - q.z) >= 1); }
  assert.deepEqual(roomSpots({ ground: () => null, clear: () => true }, door, door, [], 2, false), [], 'not built');
});

test('a hold-up is at the desk: open floor in his sight, a few steps off, as near the clerk as there is', () => {
  const pl = { x: 0, y: 0, z: 0 }, d = { ground: (x: number) => (x > 7 ? 1.1 : 0), clear: () => true }, desk = { role: 'staff_desk_clerk', x: 8, y: 0, z: 0, yaw: 0 };
  const q = holdUpSpot(d, null, pl, { x: -2, y: 0, z: 0 }, [desk])!; assert.ok(Math.hypot(q.x, q.z) >= 3 && Math.hypot(q.x - 8, q.z) < 2.2, JSON.stringify(q)); assert.equal(holdUpSpot(d, null, pl, null, [{ ...desk, role: 'resident_lobby' }]), null, 'no desk: as before');
});
test('a hold-up where there is little room: he comes nearer, or stands by the door, before he gets no place', () => {
  // a lobby 4 m by 4 m with the player in the middle of it and the desk far off across a pillar
  const pl = { x: 0, y: 0, z: 0 }, desk = { role: 'desk_clerk', x: 6, y: 0, z: 0, yaw: 0 }, d = { ground: () => 0, clear: (_a: unknown, b: { x: number; z: number }) => Math.abs(b.x) < 2 && Math.abs(b.z) < 2 };
  for (const door of [{ x: 0, y: 0, z: -2 }, { x: 0.5, y: 0, z: 0 }]) { const q = holdUpSpot(d, null, pl, door, [desk])!; assert.ok(q, 'a place'); const r = Math.hypot(q.x, q.z); assert.ok(r >= 1.8 && r < 3.4, `${r}`); assert.ok(d.clear(pl, q)); }
});
test('a hold-up: a place where he is seen comes before one nearer the desk; with none in sight, the old one', () => {
  const pl = { x: 0, y: 0, z: 0 }, d = { ground: (x: number) => (x > 7 ? 1.1 : 0), clear: () => true }, desk = { role: 'staff_desk_clerk', x: 8, y: 0, z: 0, yaw: 0 }, door = { x: -2, y: 0, z: 0 };
  const near = holdUpSpot(d, null, pl, door, [desk])!, q = holdUpSpot(d, (p) => p.z > 2, pl, door, [desk])!; assert.ok(q.z > 2, JSON.stringify(q)); assert.deepEqual(holdUpSpot(d, () => false, pl, door, [desk]), near);
});
test('who the scene seats takes the place from whoever the room had there', async () => {
  const r = rig([{ role: 'odessa_pruitt', x: 52, y: 1, z: 3, yaw: 0, pose: 'sit', seat: 0.4 }]); Object.assign(r.player, { x: 48, z: 2 }); r.w.built = r.w.inside = true;
  r.s.stage([{ who: 'char.odessa_pruitt' }], { x: 50, z: 0 }, 'interior.lobby'); await r.tick(); assert.equal(r.s.takes(52.3, 1, 3), true); assert.equal(r.s.takes(53.2, 1, 3), false);
});

test('a loft on nine: the others stand with the man who is already up there, or where its places are, never at the street door', async () => {
  const r = rig([{ role: 'sam_feld', x: 51, y: 31, z: 0, yaw: 0 }, { role: 'cutter', x: 55, y: 31, z: 0, yaw: 0 }, { role: 'resident_stoop', x: 50, y: 1, z: 1, yaw: 0 }]); Object.assign(r.player, { x: 48, z: 2 }); r.w.built = r.w.inside = true;
  r.s.stage([{ who: 'char.sam_feld' }], { x: 50, z: 0 }, 'interior.loft'); await r.tick(); r.s.stage([{ who: 'char.dwayne' }, { who: 'char.carmen' }], { x: 50, z: 0 }, 'interior.loft'); await r.tick();
  for (const w of ['char.dwayne', 'char.carmen']) { const q = r.s.where(w)!; assert.equal(q.y, 31); assert.ok(Math.hypot(q.x - 51, q.z) < 4, `${w} with him`); }
  const q = rig([{ role: 'cutter', x: 55, y: 31, z: 0, yaw: 0 }]); Object.assign(q.player, { x: 48, z: 2 }); q.w.built = q.w.inside = true; q.s.stage([{ who: 'char.dwayne' }], { x: 50, z: 0 }, 'interior.loft'); await q.tick(); assert.equal(q.s.where('char.dwayne')!.y, 31);
});

test('places on furniture: who is to sit sits on that chair, who is to stand steps beside it, and nobody shares a seat', async () => {
  const chair = (x: number, z: number) => Math.abs(z) < 0.3 && [52, 54, 56].some((c) => Math.abs(x - c) < 0.3), slots = [52, 54, 56].map((x) => ({ role: x === 56 ? 'marjorie' : 'lobby', x, y: 1, z: 0, yaw: 0, ...(x === 56 ? {} : { pose: 'sit', seat: 0.45 }) }));
  const seat = new Map<string, boolean>(), at = new Map<string, THREE.Object3D>(), make = (people: { who: string; slot?: string; pose?: string }[]) => {
    const s = createCastStage({ ready: () => true, player: () => ({ x: 53, y: 1, z: 4 }), road: () => -99, ground: (x, z) => (chair(x, z) ? 1.5 : 1), slots: () => slots, streetDoors: () => [{ x: 50, y: 1, z: 5 }], inside: () => true, clear: () => true, spawn: async (who) => { const o = new THREE.Object3D(); at.set(who, o); return { object: o, setDowned() {}, ...turns(o), dispose() {}, act() {}, lookAt() {}, setSeat: (m) => { seat.set(who, !!m); } } as StageBody; }, bind: () => ({ down: false, release() {} }) });
    seat.clear(); s.stage(people, { x: 53, z: 0 }, 'interior.lobby'); return s; }, run = async (s: ReturnType<typeof make>) => { for (let i = 0; i < 4; i++) { s.update(0.1); await new Promise((r) => setImmediate(r)); } };
  await run(make([{ who: 'char.odessa', slot: 'lobby', pose: 'sit' }, { who: 'char.inez', slot: 'lobby', pose: 'sit' }])); assert.notEqual(at.get('char.odessa')!.position.x, at.get('char.inez')!.position.x); assert.ok(seat.get('char.odessa') && seat.get('char.inez'));
  await run(make([{ who: 'char.marjorie', pose: 'sit' }])); assert.equal(at.get('char.marjorie')!.position.x, 56); assert.ok(seat.get('char.marjorie'), 'the room does not say it is a chair');
  await run(make([{ who: 'char.marjorie', pose: 'stand' }])); { const p = at.get('char.marjorie')!.position; assert.ok(!chair(p.x, p.z) && Math.hypot(p.x - 56, p.z) < 1.7, `${p.x} ${p.z}`); assert.ok(!seat.get('char.marjorie')); }
  await run(make([{ who: 'char.marjorie', pose: 'sit' }, { who: 'char.wurtz', pose: 'sit' }])); assert.equal(at.get('char.wurtz')!.position.x, 54, 'the free chair next to her'); assert.ok(seat.get('char.wurtz'));
});

test('the next scene is in the corridor outside his room: he comes to his door, he is not left on his bed', async () => {
  const at = new Map<string, THREE.Object3D>(), near: unknown[] = [], cells: Record<string, { x: number; z: number }> = { room_1112: { x: 5, z: 0 }, corridor: { x: 60, z: 4 } };
  const s = createCastStage({ ready: () => true, player: () => ({ x: 20, y: 0, z: 4 }), road: () => -99, ground: () => 0, slots: (_r, cell) => (cell === 'room_1112' ? [{ role: 'hollis_bed', x: 6, y: 0, z: 0, yaw: 0, pose: 'sit', seat: 0.5 }] : []), streetDoors: () => [], inside: () => true, clear: () => true, bind: () => ({ down: false, release() {} }),
    cellSpot: (_r, cell, from) => { near.push(from); const c = cells[cell]; return c ? { x: from && cell === 'corridor' ? from.x : c.x, y: 0, z: c.z } : null; }, spawn: async (who) => { const o = new THREE.Object3D(); at.set(who, o); return { object: o, setDowned() {}, ...turns(o), dispose() {}, act() {}, lookAt() {}, setSeat() {} } as StageBody; } });
  const run = async () => { for (let i = 0; i < 4; i++) { s.update(0.1); await new Promise((r) => setImmediate(r)); } };
  s.stage([{ who: 'char.hollis', slot: 'hollis_bed', pose: 'sit' }], { x: 0, z: 0 }, 'interior.eleven', 'room_1112'); await run(); assert.equal(at.get('char.hollis')!.position.x, 6);
  s.stage([{ who: 'char.hollis', pose: 'lean' }], { x: 0, z: 0 }, 'interior.eleven', 'corridor'); await run(); const p = s.where('char.hollis')!; assert.ok(Math.hypot(p.x - 6, p.z - 4) < 2.5, `${p.x} ${p.z}`);
});

test('the room the step names is not built yet (Retry): nobody is put beside the player meanwhile', async () => {
  let built = false; const at = new Map<string, THREE.Object3D>();
  const s = createCastStage({ ready: () => true, player: () => ({ x: 5, y: 0, z: 0 }), road: () => -99, ground: () => 0, slots: () => [], streetDoors: () => [], inside: () => true, clear: () => true, bind: () => ({ down: false, release() {} }), cellSpot: () => (built ? { x: 60, y: 0, z: 4 } : null),
    spawn: async (who) => { const o = new THREE.Object3D(); at.set(who, o); return { object: o, setDowned() {}, ...turns(o), dispose() {}, act() {}, lookAt() {}, setSeat() {} } as StageBody; } });
  const run = async () => { for (let i = 0; i < 4; i++) { s.update(0.1); await new Promise((r) => setImmediate(r)); } };
  s.stage([{ who: 'char.hollis', pose: 'lean' }], { x: 0, z: 0 }, 'interior.eleven', 'corridor'); await run(); assert.equal(at.size, 0, 'he waits for his corridor');
  built = true; await run(); const p = s.where('char.hollis')!; assert.ok(Math.hypot(p.x - 60, p.z - 4) < 2.5, `${p.x} ${p.z}`);
});

test('after Retry nobody knows where he came from: his own place in the house says it, and he stands at his door, not in the middle of the corridor', async () => {
  const at = new Map<string, THREE.Object3D>(), bed = { role: 'hollis_bed', x: 6, y: 0, z: 0, yaw: 0, pose: 'sit' as const, seat: 0.5 };
  const s = createCastStage({ ready: () => true, player: () => ({ x: 20, y: 0, z: 4 }), road: () => -99, ground: () => 0, slots: (_r, cell) => (!cell || cell === 'room_1112' ? [bed] : []), streetDoors: () => [], inside: () => true, clear: () => true, bind: () => ({ down: false, release() {} }), cellSpot: (_r, _c, from) => ({ x: from ? from.x : 60, y: 0, z: 4 }),
    spawn: async (who) => { const o = new THREE.Object3D(); at.set(who, o); return { object: o, setDowned() {}, ...turns(o), dispose() {}, act() {}, lookAt() {}, setSeat() {} } as StageBody; } });
  s.stage([{ who: 'char.walter_hollis', pose: 'lean' }], { x: 0, z: 0 }, 'interior.eleven', 'corridor'); for (let i = 0; i < 4; i++) { s.update(0.1); await new Promise((r) => setImmediate(r)); }
  const p = s.where('char.walter_hollis')!; assert.ok(Math.hypot(p.x - 6, p.z - 4) < 2.5, `${p.x} ${p.z}`);
});

test('the spot at the desk has room behind it for the camera, where there is any', () => {
  // the desk's front along x = 1; a pillar 1 m in front of it, straight across from the clerk
  const desk = { role: 'staff_desk_clerk', x: 2, y: 0, z: 0, yaw: 0 }, pillar = (x: number, z: number) => x > -2.2 && x < -1 && Math.abs(z) < 0.6;
  const clear = (a: { x: number; z: number }, b: { x: number; z: number }) => { for (let t = 0; t <= 1.15; t += 0.05) if (pillar(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t)) return false; return true; };
  const s = createCastStage({ ready: () => true, player: () => ({ x: -3, y: 0, z: 2 }), road: () => 0, ground: (x, z) => (x > 1 ? 1 : pillar(x, z) ? 3 : 0), slots: () => [desk], streetDoors: () => [{ x: -6, y: 0, z: 3 }], inside: () => true, clear, spawn: async () => { throw new Error('nobody'); }, bind: () => ({ down: false, release() {} }) });
  const q = s.deskSpot('interior.x')!, L = Math.hypot(q.x - 2, q.z), back = { x: q.x + (q.x - 2) / L * 1.9, z: q.z + q.z / L * 1.9 }; assert.ok(q.x < 1 && L < 3, JSON.stringify(q)); assert.ok(clear(q, back), `a pillar at his back: ${JSON.stringify(q)}`); assert.deepEqual(s.deskAt('interior.x'), { x: 2, y: 0, z: 0 });
});

test('he was placed facing the player a street away: as the player comes up from another side, he turns to him', async () => {
  const r = rig(); r.player.z = 60; r.s.stage([{ who: 'char.a', faces: 'player' }], { x: 0, z: 0 }, null); await r.tick(); const o = r.bodies.get('char.a')!.o, p = o.position;
  const off = () => { const w = Math.atan2(r.player.x - p.x, r.player.z - p.z) - o.rotation.y; return Math.abs(Math.atan2(Math.sin(w), Math.cos(w))); };
  Object.assign(r.player, { x: p.x, z: p.z - 20 }); await r.tick(30); assert.ok(off() > 1, 'not from 20 m'); r.player.z = p.z - 4; await r.tick(30); assert.ok(off() < 0.1, `off by ${off()}`);
});

test('a scene at a bench takes the lit one, not the nearest in the dark', () => {
  const benches = [{ x: 10, z: 0 }, { x: 24, z: 0 }, { x: 60, z: 0 }], lamps = [{ x: 27, z: 0 }, { x: 61, z: 0 }];
  assert.equal(benchNear(benches, lamps, { x: 0, z: 0 })?.x, 24); assert.equal(benchNear(benches, [], { x: 0, z: 0 })?.x, 10); assert.equal(benchNear(benches, lamps, { x: 200, z: 0 }), null);
});

test('who joins somebody still standing there from the scene before comes to him, and the two face each other', async () => {
  const r = rig(); Object.assign(r.player, { x: 0, z: 20 }); r.s.stage([{ who: 'char.a', faces: 'player' }], { x: 0, z: 0 }, null); await r.tick(); const a = r.bodies.get('char.a')!.o.position;
  r.s.stage([{ who: 'char.b', faces: 'char.a' }, { who: 'char.a', faces: 'char.b' }], { x: 0, z: 3 }, null); await r.tick(40); const b = r.bodies.get('char.b')!.o.position; assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 4, `${Math.hypot(a.x - b.x, a.z - b.z)} m`);
  const o = r.bodies.get('char.a')!.o, w = Math.atan2(b.x - a.x, b.z - a.z) - o.rotation.y; assert.ok(Math.abs(Math.atan2(Math.sin(w), Math.cos(w))) < 0.6, `a faces b, off by ${w}`);
});

test('somebody given a car seat waits in it, also when he was standing by; out of it he stands on the ground again', async () => {
  const seats = new Map<string, THREE.Matrix4>(), sat: (THREE.Matrix4 | null)[] = [], o = new THREE.Object3D(), player = { x: 8, y: 0, z: 20 };
  const s = createCastStage({ ready: () => true, player: () => player, road: () => 0, ground: (x) => ground(x), slots: () => [], streetDoors: () => [], inside: () => false, clear: () => true, bind: () => ({ down: false, release: () => {} }), seat: (w) => { const at = seats.get(w); return at ? { at, clip: 'drive' } : null; },
    spawn: async () => ({ object: o, setDowned: () => {}, ...turns(o), dispose: () => {}, act: () => {}, lookAt: () => {}, setSeat: (m: THREE.Matrix4 | null) => { sat.push(m); } }) } as never);
  const tick = async () => { for (let i = 0; i < 3; i++) { s.update(0.1); await new Promise((r) => setImmediate(r)); } };
  seats.set('char.m', new THREE.Matrix4().makeRotationY(1).setPosition(4.5, 0.6, 1)); s.stage([{ who: 'char.m', pose: 'sit' }], { x: 7, z: 0 }, null); await tick();
  assert.ok(sat.at(-1), 'in the seat'); assert.ok(Math.abs(s.where('char.m')!.x - 4.5) < 1e-6); seats.set('char.m', new THREE.Matrix4().makeRotationY(1).setPosition(4.5, 0.4, 1)); await tick(); assert.equal(sat.at(-1)!.elements[13], 0.4, 'the car settles on its springs, and he with it');
  seats.clear(); await tick(); assert.equal(sat.at(-1), null); assert.ok(Math.abs(s.where('char.m')!.y - 0.15) < 1e-6 && s.where('char.m')!.x >= 6, 'on the sidewalk');
});

test('the next scene at the same spot: who stays takes his new pose, who is not in it walks away and is gone (M4, Mr. Baek and the driver)', async () => {
  const r = rig(); Object.assign(r.player, { x: 0, z: 14 }); const let1 = r.s.stage([{ who: 'char.a', pose: 'stand', faces: 'char.b' }, { who: 'char.b', faces: 'char.a' }], { x: 0, z: 0 }, null); await r.tick(4); const b = r.bodies.get('char.b')!.o.position, was = b.clone(), a = r.bodies.get('char.a')! as unknown as { acts?: string[] };
  let1(); r.s.stage([{ who: 'char.a', pose: 'crouch', faces: 'player' }], { x: 0, z: 0 }, null); await r.tick(8); assert.ok(b.distanceTo(was) > 0.5, `he went ${b.distanceTo(was).toFixed(1)} m`); if (a.acts) assert.ok(a.acts.includes('cower'));
  await r.tick(260); assert.deepEqual(r.s.present, ['char.a']);
});
test('on a corner: a few steps down the block, on the player\'s side, not in the middle of those who wait for the light', () => {
  const d = { road: () => 0, ground: () => 0.15 }, p = sidewalkNear(d, 0, 0, 22, { x: 0, z: 90 })!; assert.ok(Math.abs(Math.hypot(p.x, p.z) - 22) < 0.01 && p.z > 21); assert.equal(sidewalkNear(d, 0, 0)!.x, 0);
});

test('a stakeout: he watches from down the sidewalk, not from beside them; and who belongs to a scene that is over goes when the picture is black', async () => {
  const r = rig(); const q = r.s.watchSpot(8, 0, 16)!; assert.ok(q && Math.abs(Math.hypot(q.x - 8, q.z) - 16) < 1 && q.x > 6 && q.x < 10, JSON.stringify(q));
  r.player.z = 10; const go = r.s.stage([{ who: 'char.a' }], { x: 0, z: 0 }, null); await r.tick(); r.s.sweep(); assert.deepEqual(r.s.present, ['char.a'], 'his scene is on'); go(); r.s.sweep(); assert.deepEqual(r.s.present, []);
});

test("'at his stand' is in the light of the nearest lamp, a step off its post; who is photographed with him there comes to him", async () => {
  const bodies = new Map<string, THREE.Object3D>(), s = createCastStage({ ready: () => true, player: () => ({ x: 8, y: 0, z: 30 }), road: () => 0, ground: (x) => ground(x), slots: () => [], streetDoors: () => [], inside: () => false, clear: () => true, lamps: () => [{ x: 6.5, z: 12 }, { x: 6.5, z: -40 }], bind: () => ({ down: false, release: () => {} }),
    spawn: async (who) => { const o = new THREE.Object3D(); bodies.set(who, o); return { object: o, setDowned() {}, ...turns(o), dispose() {}, act() {}, lookAt() {}, setSeat() {} } as StageBody; } });
  const tick = async () => { for (let i = 0; i < 4; i++) { s.update(0.1); await new Promise((r) => setImmediate(r)); } };
  const go = s.stage([{ who: 'char.e', spot: 'at his stand' }], { x: 8, z: 0 }, null); await tick(); const e = bodies.get('char.e')!.position; assert.ok(Math.hypot(e.x - 6.5, e.z - 12) < 3.6 && Math.hypot(e.x - 6.5, e.z - 12) > 0.5, `${e.x}, ${e.z}`);
  go(); s.stage([{ who: 'char.b', faces: 'away' }], { x: 8, z: 0 }, null); await tick(); const b = bodies.get('char.b')!.position, D = Math.hypot(b.x - e.x, b.z - e.z); assert.ok(D > 0.7 && D < 4.5, `${D} m`);
});

test('somebody of the last scene is still on the corner: the next one is not put inside him (M6, Tina and Brannock)', async () => {
  const r = rig(); Object.assign(r.player, { x: 8, z: 6 }); const go = r.s.stage([{ who: 'char.brannock' }], { x: 8, z: 0 }, null); await r.tick(); go();
  r.s.stage([{ who: 'char.tina' }], { x: 8, z: 0 }, null); for (let i = 0; i < 4 && !r.bodies.has('char.tina'); i++) await r.tick(1);
  const t = r.bodies.get('char.tina')!.o.position; for (const w of ['char.brannock']) { const q = r.bodies.get(w)!.o.position; assert.ok(Math.hypot(t.x - q.x, t.z - q.z) > 0.6, `${w} ${Math.hypot(t.x - q.x, t.z - q.z).toFixed(2)} m`); }
});

test('nobody of a room stands out on the pavement before its open door; who sits there already keeps his chair', async () => {
  const at = new Map<string, THREE.Object3D>(), chairs: StageSlot[] = [{ role: 'resident_lobby', x: 3, y: 0, z: 3, yaw: 0, pose: 'sit', seat: 0.45 }, { role: 'resident_lobby', x: 4, y: 0, z: 3, yaw: 0, pose: 'sit', seat: 0.45 }];
  const s = createCastStage({ ready: () => true, player: () => ({ x: 0, y: 0, z: -4 }), road: () => 0, ground: () => 0, slots: () => chairs, streetDoors: () => [{ x: 0, y: 0, z: 0.6 }], inside: () => true, indoors: (_x, _y, z) => z > 0, clear: () => true, bind: () => ({ down: false, release() {} }),
    spawn: async (who) => { const o = new THREE.Object3D(); at.set(who, o); return { object: o, setDowned() {}, ...turns(o), dispose() {}, act() {}, lookAt() {}, setSeat(m: THREE.Matrix4 | null) { if (m) o.position.setFromMatrixPosition(m); } } as StageBody; } });
  s.stage([{ who: 'char.a' }, { who: 'char.b' }, { who: 'char.c' }], { x: 0, z: 0 }, 'interior.r'); s.stage([{ who: 'char.d', slot: 'resident_lobby', pose: 'sit' }], { x: 0, z: 0 }, 'interior.r'); s.stage([{ who: 'char.e', slot: 'resident_lobby', pose: 'sit' }], { x: 0, z: 0 }, 'interior.r');
  for (let i = 0; i < 4; i++) { s.update(0.1); await new Promise((r) => setImmediate(r)); }
  for (const w of ['char.a', 'char.b', 'char.c']) assert.ok(at.get(w)!.position.z > 0, `${w} at z ${at.get(w)!.position.z}`); assert.notEqual(at.get('char.d')!.position.x, at.get('char.e')!.position.x, 'one chair each');
});

test('a fight breaks out: who stands about gets down, and gets up when it is over', async () => {
  let on = false; const log: string[] = [], o = new THREE.Object3D(), s = createCastStage({ ready: () => true, player: () => ({ x: 8, y: 0, z: 10 }), road: () => 0, ground: (x) => ground(x), slots: () => [], streetDoors: () => [], inside: () => false, clear: () => true, fight: () => on, bind: () => ({ down: false, release() {} }),
    spawn: async () => ({ object: o, setDowned() {}, ...turns(o), dispose() {}, act: (n: string) => { log.push(n); }, stopAct: (n: string) => { log.push(`-${n}`); }, lookAt() {}, setSeat() {} }) as StageBody });
  const tick = async () => { for (let i = 0; i < 3; i++) { s.update(0.1); await new Promise((r) => setImmediate(r)); } };
  s.stage([{ who: 'char.a' }], { x: 8, z: 0 }, null); await tick(); assert.deepEqual(log, []); on = true; await tick(); on = false; await tick(); assert.deepEqual(log, ['cower', '-cower']);
});

test('"at a payphone": at it, turned to it and with the receiver, not in the half circle with the others; no phone about, with them', async () => {
  for (const phone of [{ x: 9, z: 14 }, null]) {
    const at = new Map<string, THREE.Object3D>(), acts: string[] = [], s = createCastStage({ ready: () => true, player: () => ({ x: 8, y: 0, z: 30 }), road: () => 0, ground: (x) => ground(x), slots: () => [], streetDoors: () => [], inside: () => false, clear: () => true, phone: () => phone, bind: () => ({ down: false, release() {} }),
      spawn: async (who) => { const o = new THREE.Object3D(); at.set(who, o); return { object: o, setDowned() {}, ...turns(o), dispose() {}, act: (n: string) => { acts.push(`${who} ${n}`); }, setCarried: (v: boolean) => { acts.push(`${who} bag ${v ? 'out' : 'away'}`); }, attachProp: (q: string | null) => { acts.push(`${who} ${q}`); }, lookAt() {}, setSeat() {} } as StageBody; } });
    s.stage([{ who: 'char.r' }, { who: 'char.t', spot: 'at a payphone 10 m off', faces: 'the phone' }], { x: 8, z: 0 }, null); for (let i = 0; i < 6; i++) { s.update(0.1); await new Promise((r) => setImmediate(r)); }
    const t = at.get('char.t')!, D = Math.hypot(t.position.x - 9, t.position.z - 14); if (!phone) { assert.ok(D > 9); assert.deepEqual(acts, []); continue; }
    assert.ok(D > 0.9 && D < 1.6, `${D} m`); assert.ok(Math.sin(t.rotation.y) * (9 - t.position.x) + Math.cos(t.rotation.y) * (14 - t.position.z) > 0.8 * D, 'faces it'); assert.deepEqual(acts, ['char.t phone', 'char.t bag away', 'char.t phone_handset'], 'the receiver in her hand, and no handbag beside its cord');
  }
});

test('whoever stands in a scene is in the way of the lead, who sits as well; who is on another floor is not', async () => {
  const r = rig(); r.player.z = 20; r.s.stage([{ who: 'char.a' }], { x: 0, z: 0 }, null); await r.tick(); const p = r.bodies.get('char.a')!.o.position;
  assert.equal(r.s.standing({ x: p.x + 1, y: p.y, z: p.z }, 4).length, 1); assert.equal(r.s.standing({ x: p.x + 1, y: p.y + 4, z: p.z }, 4).length, 0); assert.equal(r.s.standing({ x: p.x + 9, y: p.y, z: p.z }, 4).length, 0);
});

test('his next scene is in another corner of the room: he is seen where he was until his body is there (M4, Sam Feld in his first line)', async () => {
  const at = new Map<number, THREE.Object3D>(); let n = 0, slow: ((v: unknown) => void) | null = null, gone = 0;
  const s = createCastStage({ ready: () => true, player: () => ({ x: 0, y: 0, z: 0 }), road: () => 0, ground: () => 0, slots: () => [], streetDoors: () => [{ x: 0, y: 0, z: 0 }], inside: () => true, clear: () => true, bind: () => ({ down: false, release() {} }),
    spawn: async () => { const o = new THREE.Object3D(); at.set(n++, o); if (n === 2) await new Promise((r) => { slow = r; }); return { object: o, setDowned() {}, ...turns(o), dispose() { gone++; }, act() {}, lookAt() {}, setSeat() {} } as StageBody; } });
  const tick = async (k = 4) => { for (let i = 0; i < k; i++) { s.update(0.1); await new Promise((r) => setImmediate(r)); } };
  const go = s.stage([{ who: 'char.sam' }], { x: 0, z: 0 }, 'interior.r'); await tick(); assert.ok(s.where('char.sam')); s.stage([{ who: 'char.sam' }], { x: 20, z: 0 }, 'interior.r'); go(); await tick(); assert.ok(s.where('char.sam'), 'still there'); assert.equal(gone, 0);
  slow!(null); await tick(); assert.ok(s.where('char.sam')); assert.equal(gone, 1, 'and only one of him in the end');
});

test('the lead has a seat in a scene that names one: near it, on his floor, and nobody of the scene on it', async () => {
  const r = rig([{ role: 'host', x: 52, y: 1, z: 3, yaw: 1, pose: 'sit', seat: 0.45 }, { role: 'guest', x: 53.7, y: 1, z: 3, yaw: -1, pose: 'sit', seat: 0.46 }, { role: 'bar', x: 52, y: 1, z: 5, yaw: 0 }]);
  Object.assign(r.player, { x: 53, y: 1, z: 4 }); r.w.built = true; assert.equal(r.s.leadSeat('interior.r', 'guest'), null, 'not in the room'); r.w.inside = true;
  assert.deepEqual(r.s.leadSeat('interior.r', 'guest'), { x: 53.7, y: 1, z: 3, yaw: -1, seat: 0.46 }); assert.equal(r.s.leadSeat('interior.r', 'bar'), null, 'no seat');
  r.s.stage([{ who: 'char.a', slot: 'host', pose: 'sit' }], { x: 50, z: 0 }, 'interior.r'); await r.tick(); assert.equal(r.s.leadSeat('interior.r', 'host'), null, 'taken'); assert.ok(r.s.leadSeat('interior.r', 'guest'));
  const two = rig([{ role: 'chair', x: 52, y: 1, z: 3, yaw: 1, pose: 'sit', seat: 0.45 }, { role: 'chair', x: 53, y: 1, z: 3, yaw: 1, pose: 'sit', seat: 0.45 }]); Object.assign(two.player, { x: 52, y: 1, z: 4 }); two.w.built = two.w.inside = true;
  two.s.stage([{ who: 'char.a', slot: 'chair', pose: 'sit' }], { x: 50, z: 0 }, 'interior.r'); await two.tick(); assert.equal(two.s.leadSeat('interior.r', 'chair')!.x, 53, 'the chair beside the one that is taken');
  r.player.y = 5; assert.equal(r.s.leadSeat('interior.r', 'guest'), null, 'a floor up'); r.player.y = 1; r.player.x = 60; assert.equal(r.s.leadSeat('interior.r', 'guest'), null, 'across the room');
});

test('spoken to out of a car in the traffic lane, 12 m off: he turns to it while the talk is on, and not before (M3: Navarro and Delroy spoke past the cab)', async () => {
  const r = rig(); r.player.z = 60; r.s.stage([{ who: 'char.a', faces: 'player' }], { x: 0, z: 0 }, null); await r.tick(); const b = r.bodies.get('char.a')!.o, p = b.position;
  Object.assign(r.player, { x: p.x, z: p.z - 12 }); const off = () => { const w = Math.atan2(r.player.x - p.x, r.player.z - p.z) - b.rotation.y; return Math.abs(Math.atan2(Math.sin(w), Math.cos(w))); };
  await r.tick(20); assert.ok(off() > 1.5, 'nobody turns to every car'); r.s.talk({ by: 'char.a', to: 'char.t', lead: 'char.t' }); await r.tick(20); assert.ok(off() < 0.3, `${off().toFixed(2)} off`);
});

test('a talk at night is held under a street lamp: 2 to 4 m from it, the light on his face from the front and one side; not by day, and not who belongs at a door (M9 Earl, M3 Navarro)', async () => {
  const lamp = { x: 7.5, z: 18 }, from = { x: 8, z: 40 }, on = (x: number, z: number) => (Math.abs(x) > 6 && Math.abs(x) < 11 ? { x, z } : null), q = underLamp(lamp, from, on)!; assert.ok(q);
  const off = Math.abs(Math.atan2(from.x - q.x, from.z - q.z) - Math.atan2(lamp.x - q.x, lamp.z - q.z)) * 180 / Math.PI; assert.ok(off >= 29 && off <= 61, `${off.toFixed(0)} degrees`);
  const at = async (dark: boolean, spot: string) => { let o: THREE.Object3D | null = null; const s = createCastStage({ ready: () => true, player: () => ({ ...from, y: 0 }), road: () => 0, ground: (x) => ground(x), slots: () => [], streetDoors: () => [], inside: () => false, clear: () => true, lamps: () => [lamp], dark: () => dark, bind: () => ({ down: false, release: () => {} }),
    spawn: async () => { o = new THREE.Object3D(); return { object: o, setDowned() {}, ...turns(o), dispose() {}, act() {}, lookAt() {}, setSeat() {} } as StageBody; } });
    s.stage([{ who: 'char.a', spot }], { x: 8, z: 0 }, null); for (let i = 0; i < 4; i++) { s.update(0.1); await new Promise((r) => setImmediate(r)); } const p = o!.position; return Math.hypot(p.x - lamp.x, p.z - lamp.z); };
  assert.ok(await at(true, 'at the curb') < 5.8, 'at night'); assert.ok(await at(false, 'at the curb') > 12, 'by day'); assert.ok(await at(true, 'in his shop doorway') > 12, 'at his door');
});

test('who leans in a doorway has his back to the door, though the front leaves no room for his elbows; who leans elsewhere keeps clear of it (M11 Bauer, M18 Brannock)', async () => {
  const at = async (spot: string) => { let o: THREE.Object3D | null = null; const s = createCastStage({ ready: () => true, player: () => ({ x: 8, y: 0, z: 12 }), road: () => 0, ground: () => 0.15, slots: () => [], streetDoors: () => [], inside: () => false, clear: (_p, q) => q.z > -0.1, street: { taken: () => false, wall: () => ({ x: 8, y: 0.15, z: 0.3, yaw: 0 }), open: () => null }, bind: () => ({ down: false, release: () => {} }),
    spawn: async () => { o = new THREE.Object3D(); return { object: o, setDowned() {}, ...turns(o), dispose() {}, act() {}, lookAt() {}, setSeat() {} } as StageBody; } } as never);
    s.stage([{ who: 'char.a', spot, pose: 'lean' }], { x: 8, z: 2 }, null); for (let i = 0; i < 4; i++) { s.update(0.1); await new Promise((r) => setImmediate(r)); } return o!.position.z; };
  assert.ok(Math.abs(await at('in the arcade doorway') - 0.3) < 0.01, 'his back to the door'); assert.ok(await at('on the loading dock') > 0.34, 'room for his arms');
});

test('in his shop doorway: in the opening of that room\'s own street door, facing out; without a room, or behind somebody in a doorway, as before (M11 Bauer, M10 Mr. Baek)', async () => {
  const at = async (spot: string, door: boolean) => { let o: THREE.Object3D | null = null; const s = createCastStage({ ready: () => true, player: () => ({ x: 8, y: 0, z: 12 }), road: () => 0, ground: () => 0.15, slots: () => [], streetDoors: () => [], inside: () => false, clear: () => true, storyDoor: () => (door ? { x: 5, y: 0.15, z: -0.5, yaw: 0 } : null), bind: () => ({ down: false, release: () => {} }),
    spawn: async () => { o = new THREE.Object3D(); return { object: o, setDowned() {}, ...turns(o), dispose() {}, act() {}, lookAt() {}, setSeat() {} } as StageBody; } } as never);
    s.stage([{ who: 'char.a', spot, pose: 'stand' }], { x: 5, z: 2 }, null); for (let i = 0; i < 4; i++) { s.update(0.1); await new Promise((r) => setImmediate(r)); } return o!.position.toArray().map((v) => +v.toFixed(2)); };
  assert.deepEqual(await at('in his shop doorway', true), [5, 0.15, -0.5]); assert.notDeepEqual(await at('in his shop doorway', false), [5, 0.15, -0.5]); assert.notDeepEqual(await at('in a doorway behind teddy_arce', true), [5, 0.15, -0.5]);
});

test('who is drawn to a lamp at night, over the whole story: only people who are not tied to a car, a door, a telephone or the player', () => {
  const S = (JSON.parse(fs.readFileSync('content/scene_staging.json', 'utf8')) as { scenes: { number?: number; objective: string; place?: string; mode?: string; cutscene?: string; car?: unknown; people?: { spot?: string }[] }[] }).scenes;
  const free = S.filter((e) => e.number && !e.place?.startsWith('interior.') && e.people?.length && e.mode !== 'voice' && !e.cutscene && e.people.every((p) => !!p.spot && !TIED.test(p.spot))).map((e) => `M${e.number} ${e.objective}`);
  assert.deepEqual(free, ['M3 o5', 'M3 o8', 'M4 o7', 'M9 o2', 'M13 o2']);
});

test('a place made for just this scene comes before the chair with his name on it (M6: Marcus at the service door, not in the back room)', async () => {
  const slots = [{ role: 'marcus', x: 9, y: 0, z: 9, yaw: 0, pose: 'sit', seat: 0.46 }, { role: 'marcus_service_door', x: 2, y: 0, z: 3, yaw: Math.PI }] as never;
  const at = async (spot?: string) => { const s = createCastStage({ ready: () => true, player: () => ({ x: 0, y: 0, z: 0 }), road: () => -99, ground: () => 0, slots: () => slots, streetDoors: () => [], inside: () => true, clear: () => true, spawn: async (who) => { const o = new THREE.Object3D(); o.name = who; return { object: o, dispose() {}, setLocomotion() {}, teleport() {}, update() {}, lookAt() {}, act() {}, setSeat() {} } as never; }, bind: () => ({ release() {}, down: false }) as never });
    s.stage([{ who: 'char.marcus_teague', spot, pose: 'stand' }], { x: 0, z: 0 }, 'interior.arden_lobby'); for (let i = 0; i < 4; i++) { s.update(0.1); await new Promise((r) => setImmediate(r)); } const q = s.where('char.marcus_teague')!; return [Math.round(q.x), Math.round(q.z)]; };
  assert.deepEqual(await at('at the gray service door'), [2, 3]); assert.notDeepEqual(await at('by the trunks'), [2, 3]);
});

test('whoever sits in a booth is known to, for the sight check', async () => {
  const r = rig([{ role: 'token_clerk', x: 52, y: 1, z: 3, yaw: 1, booth: true }]); Object.assign(r.player, { x: 52, y: 1, z: 1 }); r.w.built = r.w.inside = true; r.s.stage([{ who: 'npc.token_clerk', slot: 'token_clerk', pose: 'sit' }, { who: 'char.a' }], { x: 50, z: 0 }, 'interior.r'); await r.tick();
  const at = (w: string) => r.s.where(w)!; assert.equal(r.s.inBooth(at('npc.token_clerk')), true); assert.equal(r.s.inBooth(at('char.a')), false);
});

test('nobody of a street scene stands in a house whose floor is as high as the sidewalk (M18: Brannock and Yiannis in the loading bay)', async () => {
  const at = new Map<string, THREE.Object3D>(), front = 8.6, side = (x: number) => x > front, s = createCastStage({ ready: () => true, player: () => ({ x: 8.4, y: 0.15, z: 10 }), road: () => 0, ground: (x) => (Math.abs(x) < 6 ? 0 : 0.15), slots: () => [], streetDoors: () => [], inside: () => false,
    clear: (a, b) => side(a.x) === side(b.x), bind: () => ({ down: false, release() {} }), spawn: async (who) => { const o = new THREE.Object3D(); at.set(who, o); return { object: o, setDowned() {}, ...turns(o), dispose() {}, act() {}, lookAt() {}, setSeat() {} } as StageBody; } });
  s.stage(['char.a', 'char.b', 'char.c'].map((who) => ({ who, spot: 'at the dock' })), { x: 8.4, z: 0 }, null); for (let i = 0; i < 6; i++) { s.update(0.1); await new Promise((r) => setImmediate(r)); }
  assert.equal(at.size, 3); for (const [who, o] of at) assert.ok(o.position.x < front, `${who} at x ${o.position.x.toFixed(1)}`);
});

test('whoever comes to somebody behind a bar stands on the guests\' side of it, clear of the stools (M8: Brannock among the bottles)', () => {
  const keep = { x: 0, y: 0, z: 0, yaw: Math.PI / 2 }, stools = [-1, 0, 1].map((z) => ({ x: 1.2, y: 0.3, z })), q = beforeBar({ ground: (x) => (x > 0.5 && x < 1 ? 1.1 : 0), clear: () => true }, keep, stools, 2);
  assert.equal(q.length, 2); for (const p of q) assert.ok(p.x > 1.6 && stools.every((s) => Math.hypot(s.x - p.x, s.z - p.z) >= 0.8), JSON.stringify(p));
});

test('she watches from under the open sky, not from a loading bay whose floor is as high as the sidewalk (M18: Delphine in the dark)', () => {
  const s = createCastStage({ ready: () => true, player: () => ({ x: 8, y: 0.15, z: 0 }), road: () => 0, ground: (x) => (Math.abs(x) < 6 ? 0 : 0.15), slots: () => [], streetDoors: () => [], inside: () => false, clear: () => true, sky: (q) => q.x < 10, spawn: async () => ({}) as StageBody, bind: () => ({ down: false, release() {} }) });
  const q = s.watchSpot(8, 0, 10)!; assert.ok(q && q.x < 10, JSON.stringify(q));
});

test('his back to a wall, and spoken to from beside it: off the wall and round to who speaks (M27, Brannock at the loft door)', async () => {
  const run = async (px: number, pz: number) => {
    const player = { x: 8, y: 0.15, z: 60 }, o = new THREE.Object3D(), stopped: string[] = [];
    const s = createCastStage({ ready: () => true, player: () => player, road: () => 0, ground: (x) => ground(x), slots: () => [], streetDoors: () => [], inside: () => false, clear: () => true,
      street: { spot: () => ({ x: 9.7, y: 0.15, z: 0 }), wall: () => ({ x: 9.7, z: 0, yaw: -Math.PI / 2 }) } as never,
      spawn: async () => ({ object: o, setDowned: () => {}, ...turns(o), dispose: () => {}, act: () => {}, stopAct: (n: string) => stopped.push(n), lookAt: () => {}, setSeat: () => {} }) as unknown as StageBody, bind: () => ({ down: false, release: () => {} }) });
    s.stage([{ who: 'char.b', pose: 'lean' }], { x: 9, z: 0 }, null); const tick = async (n: number) => { for (let i = 0; i < n; i++) { s.update(0.1); await new Promise((r) => setImmediate(r)); } };
    await tick(5); const p = o.position, y0 = o.rotation.y; Object.assign(player, { x: p.x + px, z: p.z + pz }); s.talk({ by: 'char.b', to: 'char.n', lead: 'char.n' }); await tick(30);
    return { stopped, y0, off: Math.abs(Math.atan2(Math.sin(o.rotation.y - Math.atan2(px, pz)), Math.cos(o.rotation.y - Math.atan2(px, pz)))) };
  };
  const beside = await run(0.2, 1.8); assert.ok(Math.abs(beside.y0 + Math.PI / 2) < 0.1, `leans: ${beside.y0}`); assert.deepEqual(beside.stopped, ['lean_wall']); assert.ok(beside.off < 0.2, `turned to him, ${beside.off}`);
  const front = await run(-1.8, 0.3); assert.deepEqual(front.stopped, [], 'from the front he stays as he is');
});

test('he who was talking fights now: his standing copy is gone as soon as the fighter is there, the other one stays (M8, two Lonnies)', async () => {
  const here = new Set<string>(); let fights = false; const s = createCastStage({ ready: () => true, player: () => ({ x: 0, y: 0, z: 4 }), road: () => 0, ground: (x) => ground(x), slots: () => [], streetDoors: () => [], inside: () => false, clear: () => true, bind: () => ({ down: false, release: () => {} }), fights: (w) => fights && w === 'char.lonnie_gage',
    spawn: async (who) => { const o = new THREE.Object3D(); here.add(who); return { object: o, setDowned() {}, ...turns(o), dispose() { here.delete(who); }, act() {}, lookAt() {}, setSeat() {} } as StageBody; } });
  const tick = async () => { for (let i = 0; i < 4; i++) { s.update(0.1); await new Promise((r) => setImmediate(r)); } };
  const go = s.stage([{ who: 'char.lonnie_gage' }, { who: 'char.jimmy_brannock' }], { x: 0, z: 0 }, null); await tick(); assert.equal(here.size, 2);
  fights = true; go(); await tick(); assert.deepEqual([...here], ['char.jimmy_brannock']); fights = false; await tick(); assert.equal(here.has('char.lonnie_gage'), false, 'nor does he come back beside the one on the ground');
});

test('switched to in a big room: not at the newsstand\'s booth, nor where there is no floor, but at the next place (M32, Delphine in Penn Station)', async () => {
  const r = rig([{ role: 'counterman', x: 8, y: 0.15, z: 0, yaw: 0, booth: true }, { role: 'browser', x: 30, y: 0.15, z: 0, yaw: 0 }, { role: 'commuter', x: 8, y: 0.15, z: 20, yaw: 1 }]);
  assert.equal(r.s.leadSpot('interior.penn', 'char.delphine_moore'), null, 'not built yet'); r.w.built = r.w.inside = true;
  const q = r.s.leadSpot('interior.penn', 'char.delphine_moore')!; assert.ok(q, 'she has a place'); assert.ok(Math.hypot(q.x - 8, q.z - 20) < 3); assert.equal(q.yaw, 1);
  const two = rig([{ role: 'commuter', x: 8, y: 0.15, z: 40, yaw: 1, cell: 'interior.penn_ind_platform' } as never, { role: 'commuter', x: 8, y: 0.15, z: 20, yaw: 1 }]); two.w.built = two.w.inside = true; assert.ok(Math.abs(two.s.leadSpot('interior.penn', 'char.delphine_moore')!.z - 20) < 3, 'in the concourse, not on the subway platform under it');
  const own = rig([{ role: 'commuter', x: 8, y: 0.15, z: 20, yaw: 1 }, { role: 'nick_desk', x: 8, y: 0.15, z: 0, yaw: 2 }]); own.w.built = own.w.inside = true; assert.ok(Math.abs(own.s.leadSpot('interior.x', 'char.nick_varelas')!.z) < 3, 'his own first');
});

test('who joins the player is in no scene any more: one Mrs. Pruitt, and she is where she walks (M28 o2)', async () => {
  const r = rig([{ role: 'chair', x: 52, y: 1, z: 3, yaw: 1 }]); Object.assign(r.player, { x: 52, y: 1, z: 1 }); r.w.built = r.w.inside = true;
  r.s.stage([{ who: 'char.odessa_pruitt' }, { who: 'char.carmen_arce' }], { x: 50, z: 0 }, 'interior.r'); await r.tick(); assert.ok(r.s.where('char.odessa_pruitt')); r.s.joins('char.odessa_pruitt'); assert.equal(r.s.where('char.odessa_pruitt'), null); assert.ok(r.s.where('char.carmen_arce'));
  await r.tick(); assert.equal(r.s.where('char.odessa_pruitt'), null, 'as long as she walks with him'); r.s.parts('char.odessa_pruitt'); await r.tick(); await r.tick(); assert.ok(r.s.where('char.odessa_pruitt'), 'and then she has her place in the scene again (M12: Calloway spoke from nowhere)');
});
