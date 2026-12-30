import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rig } from './harness';

const T = 'char.teddy_arce', D = 'char.delphine_moore';
type G = ReturnType<typeof rig>['g'];
const play = (g: G, lead: string, pos = [0, 0, 0] as [number, number, number]) => g.bindPlayer({ id: 'player', lead, position: () => pos, aim: () => ({ origin: [0, 1.5, 0], dir: [0, 0, -1] }) });
const hp = (g: G) => g.healthSys.state('player')!.hp;
const wanted = (g: G) => g.policeSys.reports.some((r) => r.perp === 'player');
const report = (g: G) => g.policeSys.file({ witness: 'w', perp: 'player', kinds: ['assault'], crimeIds: [1], desc: { clothes: [] }, lastKnown: [0, 0], crimeAt: [0, 0], via: 'phone', time: 0 } as never);
const hurt = (g: G) => (g as unknown as { applyDamage(id: string, d: object): void }).applyDamage('player', { amount: 40, type: 'melee', region: 'torso' });

test('each lead keeps his own injuries and his own trouble with the police', () => {
  const { g } = rig(T); play(g, T); hurt(g); report(g); const was = hp(g);
  assert.ok(was < 100 && wanted(g));
  play(g, D); assert.ok(hp(g) > was, 'Delphine is not hurt'); assert.ok(!wanted(g), 'nor wanted');
  assert.equal(g.policeSys.reports.length, 1, 'the police have not forgotten Teddy');
  play(g, T); assert.equal(hp(g), was); assert.ok(wanted(g));
});

test('through a save: taken as Delphine, both leads come back as they were', () => {
  const a = rig(T).g; play(a, T); hurt(a); report(a); const was = hp(a); play(a, D);
  const save = JSON.parse(JSON.stringify(a.serialize())), b = rig(D).g; play(b, D); b.deserialize(save);
  assert.ok(hp(b) > was && !wanted(b)); play(b, T); assert.equal(hp(b), was); assert.ok(wanted(b));
});

test('a checkpoint saved as Teddy, restored while playing Delphine, does not hand her his state', () => {
  const { g } = rig(T); play(g, T); hurt(g); report(g); const was = hp(g), save = JSON.parse(JSON.stringify(g.serialize()));
  play(g, D); g.deserialize(save); assert.ok(hp(g) > was && !wanted(g)); play(g, T); assert.equal(hp(g), was); assert.ok(wanted(g));
});

test('a save from before leads had their own state still loads', () => {
  const { g } = rig(T); play(g, T); hurt(g); report(g); const was = hp(g), old = JSON.parse(JSON.stringify(g.serialize())); delete old.stateLead;
  const b = rig(T).g; play(b, T); b.deserialize(old); assert.equal(hp(b), was); assert.ok(wanted(b));
});
