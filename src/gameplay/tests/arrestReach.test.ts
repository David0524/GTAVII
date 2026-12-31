import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rig } from './harness';

/**
 * Playtest B42 (booked through a wall) and B41 (sitting in a stolen car, "not located"). A bar 16 m deep behind its street wall: the counter with
 * stools along it, a pool table in the way, and a wall round the washroom at the back.
 */
type R = ReturnType<typeof rig>;
const DOOR = { out: [0, 1.5] as [number, number], in: [0, -0.7] as [number, number] };
function bar(r: R) {
  const B = (id: string, x: number, z: number, hx: number, hz: number, h: number, material: 'brick' | 'wood' = 'brick') => r.g.world.add({ id, c: [x, h / 2, z], h: [hx, h / 2, hz], yaw: 0, material } as never);
  r.g.world.add({ id: 'floor', c: [0, -0.5, 0], h: [40, 0.5, 40], yaw: 0, material: 'concrete' } as never);
  B('front1', -2.4, 0, 1.8, 0.15, 3); B('front2', 2.4, 0, 1.8, 0.15, 3); // a door 1.2 m wide between them
  B('left', -4.2, -8, 0.15, 8, 3); B('right', 4.2, -8, 0.15, 8, 3); B('back', 0, -16, 4.3, 0.15, 3);
  B('counter', 2.4, -6, 0.35, 4, 1.1, 'wood'); for (let k = 0; k < 6; k++) B(`stool${k}`, 1.6, -3 - k * 1.2, 0.18, 0.18, 0.75, 'wood');
  B('pool', -0.4, -6, 0.7, 1.3, 0.85, 'wood'); B('washroom', 0.7, -11.5, 3.4, 0.1, 3); // the way past it is on the left
  r.g.publicRoom = { key: 'bar', y: 0, door: DOOR.out, in: DOOR.in, middle: [0, -3.5] };
}
const go = (r: R, x: number, z: number, inside: boolean) => { r.pos[0] = x; r.pos[1] = 0; r.pos[2] = z; r.g.setContext({ indoors: inside, indoorsPublic: inside }); };
/** on file for an assault, an honest officer 7 m off in the street who has seen him; he is through the door a second later */
function chased(x: number, z: number) {
  const r = rig(undefined, { armed: false }); bar(r); go(r, 0, 2.5, false);
  const u = r.g.registerPolice('foot', 'pct.gramercy', 6, 6, { corrupt: 0 }); u.yaw = Math.atan2(6, 3.5);
  r.g.crime('assault', { victim: 'ped:x', visible: true, noise: 10 } as never); assert.ok(r.until(() => ['approach', 'encounter', 'pursuit'].includes(u.state), 20) >= 0, `he has seen him: ${u.state}`);
  go(r, x, z, true); return { r, u };
}
const arrestOf = (r: R, s: number) => { let at: { d: number; leg: number; x: number; z: number } | null = null; const walls: string[] = [];
  r.g.policeSys.on('arrested', (e) => { const u = r.g.policeSys.units.get(e.unit)!; at = { d: Math.hypot(u.x - r.pos[0], u.z - r.pos[2]), leg: u.inside?.leg ?? 0, x: u.x, z: u.z }; });
  r.until(() => { for (const u of r.g.policeSys.units.values()) if (u.inside && u.inside.leg > 0) for (const b of r.g.world.boxes as { id: string; c: number[]; h: number[] }[]) if (b.id !== 'floor' && Math.abs(u.x - b.c[0]) < b.h[0] - 0.02 && Math.abs(u.z - b.c[2]) < b.h[2] - 0.02) walls.push(b.id); return at !== null; }, s); return { at: at as { d: number; leg: number; x: number; z: number } | null, walls }; };

test('B42: he runs into a bar: they come in by the door, round the furniture, and only then is he arrested', () => {
  for (const [x, z] of [[1, -8.8], [-3, -9], [2.5, -14]] as const) { const { r } = chased(x, z), a = arrestOf(r, 60); assert.ok(a.at, `nobody came for him at ${x}, ${z}`); assert.ok(a.at.leg > 0 && a.at.d <= 1.75, `arrested from ${a.at.d.toFixed(1)} m, leg ${a.at.leg}`); assert.deepEqual([...new Set(a.walls)], [], 'they walked through something'); }
});
test('B42: an officer on the other side of a wall never arrests, however near he is', () => {
  const r = rig(undefined, { armed: false }); bar(r); go(r, 3.6, -0.6, true); const P = r.g.policeSys, u = r.g.registerPolice('foot', 'pct.gramercy', 3.6, 0.6, { corrupt: 0 });
  assert.equal(P.inReach(u, r.g.suspect()!), false); u.inside = { ...r.g.publicRoom!, leg: 2, t: 0 }; assert.equal(P.inReach(u, r.g.suspect()!), false, 'a wall between'); u.z = -1.4; assert.equal(P.inReach(u, r.g.suspect()!), true);
  go(r, 3.6, 0.6, false); u.inside = undefined; u.x = 3.6; u.z = -0.6; assert.equal(P.inReach(u, r.g.suspect()!), false);
});
test('B42: he walks out again past them, and they follow by the door, not through the wall', () => {
  const { r, u } = chased(1, -8.8); assert.ok(r.until(() => !!u.inside && u.inside.leg === 2, 30) >= 0); go(r, 3, 14, false); const walls: string[] = [];
  r.until(() => { if (Math.abs(u.z) < 0.14 && Math.abs(u.x) > 0.62) walls.push(`${u.x.toFixed(1)}`); return !u.inside; }, 30); assert.ok(!u.inside, 'he is out'); assert.deepEqual(walls, []);
});
/** a sedan with a hollow body, as the engine gives it: he sits in it and does not move */
test('B41: he sits still in a stolen car: they see him in it, come to its door and have him out', () => {
  const r = rig(undefined, { armed: false }); r.g.world.add({ id: 'floor', c: [0, -0.5, 0], h: [80, 0.5, 80], yaw: 0, material: 'concrete' } as never); r.g.world.add({ id: 'his car', c: [0, 0.75, 0], h: [0.95, 0.65, 2.5], yaw: 0, material: 'brick' } as never);
  r.g.setContext({ vehicle: 'his car' } as never); assert.equal(r.g.suspect()!.inVehicle, true);
  const u = r.g.registerPolice('foot', 'pct.gramercy', 9, 3, { corrupt: 0 }); u.yaw = Math.atan2(9, 3); assert.ok(r.g.policeSys.canSee(u, r.g.suspect()!.pos, u.sight, r.g.suspect()!), 'he can be seen in it');
  r.g.crime('vehicle_theft' as never, { visible: true, noise: 10 } as never); const a = arrestOf(r, 60); assert.ok(a.at, 'never found'); assert.ok(a.at.d <= 2.65, `arrested from ${a.at.d.toFixed(1)} m`); assert.ok(Math.abs(a.at.x) > 1 && Math.abs(a.at.z) < 1.3, `at a door, not in the car: ${a.at.x.toFixed(1)}, ${a.at.z.toFixed(1)}`);
  r.g.world.add({ id: 'house', c: [5, 2, 0], h: [0.2, 2, 20], yaw: 0, material: 'brick' } as never); u.x = 9; u.z = 3; assert.ok(!r.g.policeSys.canSee(u, r.g.suspect()!.pos, u.sight, r.g.suspect()!), 'not through a house');
});
test('B41: from ahead or behind they come round the corner of the car to its door, never through it', () => {
  for (const [x, z] of [[0.2, 9], [-0.3, -9], [-7, 2]] as const) { const r = rig(undefined, { armed: false }); r.g.setContext({ vehicle: 'his car' } as never); const u = r.g.registerPolice('foot', 'pct.gramercy', x, z, { corrupt: 0 }); u.yaw = Math.atan2(x, z);
    r.g.crime('assault' as never, { victim: 'ped:x', visible: true, noise: 10 } as never); let through = 0, at = ''; r.g.policeSys.on('arrested', () => { at = `${u.x.toFixed(1)},${u.z.toFixed(1)}`; }); r.until(() => { if (Math.abs(u.x) < 0.9 && Math.abs(u.z) < 2.5) through++; return at !== ''; }, 40); assert.ok(at, `never arrested from ${x}, ${z}`); assert.equal(through, 0, `through the car from ${x}, ${z}`); }
});
test('a car nobody saw him get into: he is known in it only close by and slow; seen getting in, its color goes out on the radio; another car starts afresh', () => {
  const r = rig(undefined, { armed: false }), P = r.g.policeSys, u = r.g.registerPolice('foot', 'pct.gramercy', 14, 0, { corrupt: 0 }); u.yaw = Math.PI / 2;
  const said: string[] = []; P.on('radio', (e) => said.push(e.text)); const inCar = (id: string | null) => r.g.setContext({ vehicle: id ? { id, vclass: 'sedan', colour: '#2f5d3a' } : null } as never);
  r.g.crime('assault', { victim: 'ped:x', visible: true, noise: 10 } as never); r.until(() => u.state === 'pursuit' || u.state === 'approach', 5); const rep = () => P.reports[0];
  inCar('one'); r.step(0.5); assert.equal(rep().car, 'one', 'he saw him get in'); assert.ok(said.some((t) => /he's in a .*sedan/.test(t)), said.join(' | '));
  // out of sight, and in another car: 14 m from the same officer, and he goes on looking
  r.pos[0] = 300; r.step(20); inCar('two'); u.state = 'search'; u.x = 314; u.z = 0; u.yaw = Math.PI / 2; assert.equal(P.knowsCar(u, rep(), r.g.suspect()!), false); r.step(0.2); assert.equal(rep()?.car, 'one', 'not known in the second car');
  u.x = 306; u.z = 0; u.yaw = Math.PI / 2; r.step(0.5); assert.equal(rep()?.car, 'two', 'but face to face he is');
});
test('at night and in rain they see less far, a car with its lights on farther than a man; a lit room is a lit room', () => {
  const r = rig(), P = r.g.policeSys, u = r.g.registerPolice('foot', 'pct.gramercy', 14, 0, { corrupt: 0 }), at = (min: number, raining: boolean, more = {}) => { r.g.clock.clock.minutes = min; r.g.setContext({ raining }); return P.sightFor(u, { ...r.g.suspect()!, alley: false, ...more }); };
  const day = at(14 * 60, false), night = at(23 * 60, false), wet = at(23 * 60, true); assert.equal(day, 35); assert.ok(night < day * 0.8 && wet < night, `${day} ${night} ${wet}`); assert.ok(at(23 * 60, true, { inVehicle: true }) >= 60); assert.equal(at(23 * 60, true, { indoors: true }), 35);
});
test('a bumper touches him: his own line, at most every 20 s, the driver in between; once when he is worn down; nothing over a talk', () => {
  const r = rig(), said: string[] = []; r.g.on('notice', (e: { kind: string; pool?: string; context?: string; who?: string }) => { if (e.kind === 'bumperWords') said.push(`${e.context}${e.who ? ` ${e.who}` : ''}`); });
  const bump = (speed: number) => { (r.g as unknown as { onVehicleImpact(e: object): void }).onVehicleImpact({ ped: 'player', speed }); r.step(3); };
  bump(2); assert.deepEqual(said, ['nudged teddy']); bump(2); assert.deepEqual(said.at(-1), 'pedestrian'); r.step(20); bump(2); assert.equal(said.at(-1), 'nudged teddy');
  r.g.setStory({ talking: true }); const n = said.length; bump(2); assert.equal(said.length, n); r.g.setStory({ talking: false }); (r.g as unknown as { healthSys: { state(id: string): { hp: number } } }).healthSys.state('player').hp = 50; bump(2); assert.equal(said.at(-1), 'worn teddy'); bump(2); assert.equal(said.at(-1), 'pedestrian');
});
