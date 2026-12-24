import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rig } from './harness';
import { reach, TELLS } from '../economy/tells';

// narrative's dlg.act_read_room_arden_1: somebody at the Arden bar is a cop
const ARDEN = [
  { id: 'sailor', name: 'The sailor with the tattoo', at: [2, -2] as [number, number], tells: [{ text: 'Shore-leave haircut', subtle: 0.1 }, { text: 'Laughs at everything', subtle: 0.4 }] },
  { id: 'sneakers', name: 'The man in white sneakers', at: [-2, -3] as [number, number], truth: true, tells: [{ text: 'Nursing one beer', subtle: 0.3 }, { text: 'White sneakers in a bar', subtle: 0.75 }, { text: 'Watches the door, not the girls', subtle: 0.9 }] },
  { id: 'salesman', name: 'The salesman with the samples', at: [4, -6] as [number, number], tells: [{ text: 'Sample case under the stool', subtle: 0.1 }] },
];

test('read the room: Delphine sees the subtle tell at a glance; Nick needs to watch, and close', () => {
  const d = rig('char.delphine_moore'); d.g.beginRoom('arden', ARDEN);
  const dv = d.g.inspect('arden', 'sneakers')!;
  assert.ok(dv.tells.includes('White sneakers in a bar'), JSON.stringify(dv));
  const n = rig('char.nick_varelas'); n.g.beginRoom('arden', ARDEN);
  assert.ok(!n.g.inspect('arden', 'sneakers')!.tells.includes('White sneakers in a bar'), 'Nick misses it at first');
  n.pos[0] = -1.5; n.pos[2] = -2.5; n.step(TELLS.watchFull + 0.5);
  const nv = n.g.inspect('arden', 'sneakers')!;
  assert.ok(nv.tells.includes('White sneakers in a bar') && !nv.tells.includes('Watches the door, not the girls'), JSON.stringify(nv));
  assert.ok(reach(0.9, 12, 0) < reach(0.9, 2, 0), 'distance costs');
});

test('read the room: a guess is checked once; Delphine also reads the monte palm better', () => {
  const d = rig('char.delphine_moore'); d.g.beginRoom('arden', ARDEN);
  assert.deepEqual(d.g.guessRoom('arden', 'sneakers'), { correct: true, truth: 'sneakers', answer: ['sneakers'] });
  assert.equal(d.g.guessRoom('arden', 'sailor'), null, 'one guess');
  // the monte eye: perception widens the tell window
  const windowFor = (lead: string) => { const r = rig(lead); r.g.loadVendorContent({ menus: {} } as any); r.g.registerVendor('m', 'monte', 1, 0); r.g.inv.addMoney(lead, 5000); return r.g.monteDeal('m', 500)!.tellWindow; };
  assert.ok(windowFor('char.delphine_moore') > windowFor('char.nick_varelas'));
});
