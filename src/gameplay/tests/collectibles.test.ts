import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rig } from './harness';

const CARDS = [
  { id: 'postcard.hollis_01', x: 0, z: -3, item: 'item.hollis_postcard', line: "Eighteen and seasick. Mama, I'm a baker now.", speaker: 'char.walter_hollis', label: 'postcard' },
  { id: 'postcard.hollis_02', x: 40, z: 0, item: 'item.hollis_postcard', line: 'Valparaíso, 1921.', speaker: 'char.walter_hollis', label: 'postcard' },
];

test("Hollis's postcards: they glint at 6 m, the context button picks one up within reach, his line goes out, and it stays picked up after a save", () => {
  const r = rig();
  assert.equal(r.g.addCollectibles(CARDS), 2);
  assert.deepEqual(r.g.collectibleGlints().map((g) => g.id), ['postcard.hollis_01'], 'only the near one glints');
  assert.notEqual(r.g.contextAction()?.kind, 'collect', 'not within reach yet');
  r.pos[2] = -2;
  const c = r.g.contextAction()!;
  assert.equal(c.kind, 'collect'); assert.equal(c.label, 'Pick up the postcard');
  const got: any[] = []; r.g.on('notice', (e) => { if (e.kind === 'collected') got.push(e); });
  r.g.doContextAction();
  assert.equal(got.length, 1); assert.match(got[0].line, /baker/); assert.equal(got[0].speaker, 'char.walter_hollis');
  assert.ok(r.g.inv.has('char.teddy_arce', 'item.hollis_postcard'));
  assert.deepEqual(r.g.collectibles.count('postcard.hollis'), { got: 1, of: 2 });
  const save = JSON.parse(JSON.stringify(r.g.serialize()));
  const q = rig(); q.g.addCollectibles(CARDS); q.g.deserialize(save);
  q.pos[2] = -2;
  assert.notEqual(q.g.contextAction()?.kind, 'collect', 'never comes back');
  assert.deepEqual(q.g.collectibles.count('postcard.hollis'), { got: 1, of: 2 });
});
