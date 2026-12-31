import test from 'node:test';
import assert from 'node:assert/strict';
import { outside } from '../tools/ui/lensInRoom';
test('every scene in a room is filmed and played inside it, as the room is built now (Hollis had moved 21 m down the corridor, and his scene had not)', () => {
  // the film within the film plays in the streets; Prentiss comes in from the sidewalk and leaves by the same door
  const known = (o: { scene: string; what: string; m: number }) => (o.scene === 'cut.side_screening' && o.what.startsWith('lens')) || (o.scene === 'cut.m02_crullers' && o.what.startsWith('prentiss') && o.m < 1.3);
  assert.deepEqual(outside.filter((o) => !known(o)).map((o) => `${o.scene} ${o.shot} ${o.what} ${o.m.toFixed(2)} m outside ${o.cell}`), []);
});
