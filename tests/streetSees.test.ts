import test from 'node:test';
import assert from 'node:assert/strict';
import { rig } from '../src/gameplay/tests/harness';
import { bindStreetSees, type StreetEvent } from '../src/engine/streetSees';

const kinds = (t: StreetEvent[]) => t.map((e) => e.type);
test('the street is told of his gun: when it comes out, four times a second while he aims, and when it goes away', () => {
  const r = rig('char.teddy_arce'), told: StreetEvent[] = [], b = bindStreetSees(r.g as never, (e) => told.push(e)); r.g.equip('weapon.fists'); b.update(0.1, 0); assert.deepEqual(told, []);
  r.g.inv.give('char.teddy_arce', 'item.service', 1); r.g.equip('weapon.service'); for (let i = 0; i < 20; i++) b.update(0.1, 1); assert.deepEqual(told.map((e) => e.type === 'gun' && [e.drawn, e.aiming, e.yaw]), [[true, false, 1]], 'held, not aimed: once');
  r.g.pc.aiming = true; const n = told.length; for (let i = 0; i < 60; i++) b.update(1 / 60, 2); assert.ok(told.length - n >= 4 && told.length - n <= 6, `${told.length - n} in a second`);
  r.g.pc.aiming = false; r.g.equip('weapon.fists'); b.update(0.1, 2); const last = told.at(-1)!; assert.ok(last.type === 'gun' && !last.drawn && !last.aiming);
});
test('shots with their height, blows from where the striker stands, and who goes down and gets up', () => {
  const r = rig('char.teddy_arce'), told: StreetEvent[] = [], b = bindStreetSees(r.g as never, (e) => told.push(e), () => true), me = r.g.suspect()!.id, E = r.g as unknown as { emit(k: string, e: object): void; actors: Map<string, unknown>; melee: { fighters: Map<string, unknown> } };
  E.emit('shot', { shooter: me, origin: [1, 47.5, 2], dir: [0, 0, 1], weapon: 'weapon.service', player: true }); assert.deepEqual(told.at(-1), { type: 'gunfire', x: 1, y: 47.5, z: 2, byPlayer: true, indoors: true });
  E.emit('hit', { target: 'ped:7', shooter: me, from: [3, 0, 4], melee: 'light', blocked: false }); assert.deepEqual(told.at(-1), { type: 'punch', x: 3, z: 4, byPlayer: true, pedId: 7 });
  const n = told.length; E.emit('hit', { target: 'ped:7', shooter: me, from: [3, 0, 4], melee: 'light', blocked: true }); assert.equal(told.length, n, 'a blocked one is nothing');
  const man = { state: 'down' }; E.actors.set('brawl:9', { id: 'brawl:9', pos: () => [5, 0, 6] }); E.melee.fighters.set('brawl:9', man); E.emit('melee', { kind: 'knockdown', id: 'brawl:9' }); b.update(0.1, 0);
  assert.deepEqual([kinds(told).at(-1), (told.at(-1) as { pedId?: number }).pedId], ['personDown', 9]); man.state = 'idle'; b.update(0.1, 0); assert.equal(told.at(-1)!.type, 'personUp'); const m = told.length; b.update(0.1, 0); assert.equal(told.length, m);
  E.emit('hit', { target: 'brawl:9', shooter: me, from: null, killed: true }); b.update(1, 0); const l = told.at(-1)!; assert.ok(l.type === 'personDown' && l.seconds >= 600, 'and one who stays there');
});
