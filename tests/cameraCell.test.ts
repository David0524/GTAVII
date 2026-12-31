/** Which room the camera looks from: the stair and the hall under a roof are drawn while he is in them (M8, the Arden's back stairs: he saw the street through the building). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { cameraCell } from '../src/interiors/runtime/locate';

// the boxes of interior.arden_roofs, in its order: the roof's cell first, over everything
const cells = [{ id: 0, name: 'm8_roofs', box: [-4.9, -0.1, -2.2, 27.9, 25.78, 33.7], outdoor: true }, { id: 1, name: 'm8_stair', box: [-3.55, 0, 23.43, -1.25, 20.34, 27.13] }, { id: 2, name: 'm8_hall', box: [0.15, 0, 0, 1.85, 2.75, 24.43] }];
const at = (x: number, y: number, z: number, c = cells) => cameraCell(c, { x, y, z });

test('the camera in the stair or the hall looks from there, on the roof from the roof, elsewhere from outside', () => {
  assert.equal(at(-2, 1.6, 25), 1, 'the foot of the stair'); assert.equal(at(1, 1.6, 10), 2, 'the hall'); assert.equal(at(10, 21, 12), 0, 'the roof'); assert.equal(at(60, 1.6, 0), -1, 'down the street');
  assert.equal(at(-2, 1.6, 25, [cells[2], cells[1], cells[0]]), 1, 'whatever their order');
});
test('a variant of a room is never where he stands', () => { assert.equal(at(1, 1.6, 10, [{ ...cells[2], id: 3, variant: {} } as never, cells[2]]), 2); });

const placed = fs.readFileSync('public/data/interiors/index.json', 'utf8').includes('"interior.arden_roofs"');
test('from the foot of the stair to the street door there is a room round the camera at every step (M8)', { skip: placed ? false : 'the way over the roofs is not placed on this set' }, async () => {
  const { room } = await import('../tools/gameplay/walkRoom'), real = (room('interior.arden_roofs') as unknown as { cells: typeof cells }).cells.map((c, id) => ({ ...c, id }));
  const way = [[-1.8, 23.9], [1, 23.9], [1, 0.3]]; for (let k = 0; k < 2; k++) for (let t = 0; t <= 1; t += 0.02) { const x = way[k][0] + (way[k + 1][0] - way[k][0]) * t, z = way[k][1] + (way[k + 1][1] - way[k][1]) * t, i = cameraCell(real, { x, y: 1.55, z }); assert.ok(i >= 0 && !real[i].outdoor, `at ${x.toFixed(2)}, ${z.toFixed(2)}: ${real[i]?.name ?? 'nowhere'}`); }
});
