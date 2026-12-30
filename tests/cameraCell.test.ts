/** Which room the camera looks from: the stair and the hall under a roof are drawn while he is in them (M8, the Arden's back stairs: he saw the street through the building). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cameraCell } from '../src/interiors/runtime/locate';

// the boxes of interior.arden_roofs, in its order: the roof's cell first, over everything
const cells = [{ id: 0, name: 'm8_roofs', box: [-4.9, -0.1, -2.2, 27.9, 25.78, 33.7], outdoor: true }, { id: 1, name: 'm8_stair', box: [-3.55, 0, 23.43, -1.25, 20.34, 27.13] }, { id: 2, name: 'm8_hall', box: [0.15, 0, 0, 1.85, 2.75, 24.43] }];
const at = (x: number, y: number, z: number, c = cells) => cameraCell(c, { x, y, z });

test('the camera in the stair or the hall looks from there, on the roof from the roof, elsewhere from outside', () => {
  assert.equal(at(-2, 1.6, 25), 1, 'the foot of the stair'); assert.equal(at(1, 1.6, 10), 2, 'the hall'); assert.equal(at(10, 21, 12), 0, 'the roof'); assert.equal(at(60, 1.6, 0), -1, 'down the street');
  assert.equal(at(-2, 1.6, 25, [cells[2], cells[1], cells[0]]), 1, 'whatever their order');
});
test('a variant of a room is never where he stands', () => { assert.equal(at(1, 1.6, 10, [{ ...cells[2], id: 3, variant: {} } as never, cells[2]]), 2); });
