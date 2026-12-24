import test from 'node:test';
import assert from 'node:assert/strict';
import { rig } from '../src/gameplay/tests/harness';
import { bindStreetSees, type StreetSight } from '../src/engine/streetSees';

test('the street is told of a gun in his hand, of his shot, of a blow and whom it hit, and of the gun put away', () => {
  const r = rig('char.teddy_arce'), told: StreetSight[] = [], b = bindStreetSees(r.g as never, (e) => told.push(e)), me = r.g.suspect()!.id; r.g.equip('weapon.fists'); b.update(); assert.deepEqual(told, []);
  r.g.inv.give('char.teddy_arce', 'item.service', 1); r.g.equip('weapon.service'); b.update(); b.update(); assert.deepEqual(told.map((e) => e.kind), ['gunOut']); r.g.equip('weapon.fists'); b.update(); assert.equal(told.at(-1)!.kind, 'gunAway');
  const E = r.g as unknown as { emit(k: string, e: object): void }; E.emit('shot', { shooter: me, origin: [1, 1.5, 2], dir: [0, 0, 1], weapon: 'weapon.service', player: true }); assert.ok(told.at(-1)!.byPlayer && told.at(-1)!.z === 2);
  E.emit('hit', { target: 'ped:7', shooter: me, from: [0, 0, 0], melee: 'light', blocked: false, killed: false }); const h = told.at(-1)!; assert.ok(h.kind === 'blow' && h.victim === 'ped:7' && !h.armed); const n = told.length; E.emit('hit', { target: 'ped:7', shooter: me, from: [0, 0, 0], melee: 'light', blocked: true }); assert.equal(told.length, n, 'a blow that was blocked hit nobody');
});
