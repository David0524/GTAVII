/** The story's stairs, walked by the game's own player: a landing a few centimeters too tight shuts a mission's way (M7, Ma's fire stairs; M8, the way over the roofs). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { room, walk } from '../tools/gameplay/walkRoom';

test('M8: up the fire escape to the roof, and from the stairhead down to the street door', async (t) => {
  try { room('interior.arden_roofs'); } catch { t.skip('not placed in this set yet: tools/interiors/m8Roofs.ts, with the Garment District fronts'); return; }
  const up = [[10.1, 4.47, -0.4]]; for (const [a, b] of [[4.47, 8.155], [8.155, 11.6], [11.6, 14.8], [14.8, 18.78]]) up.push([5.5, a, -0.4], [5.5, a, -1.19], [9.9, b, -1.19], [9.9, b, -0.4]);
  assert.equal(await walk('interior.arden_roofs', up), null);
  const LR = 17.699, h = LR / 5, down = [[-2.4, LR, 22.7], [-2.4, LR, 23.9]]; for (let s = 4; s >= 0; s--) down.push([-3, s * h + h, 23.9], [-3, s * h + h / 2, 26.75], [-1.8, s * h + h / 2, 26.75], [-1.8, s * h, 23.95]);
  assert.equal(await walk('interior.arden_roofs', [...down, [1, 0, 23.9], [1, 0, 0.6]]), null);
});

test('up the fire stairs, a storey, and out by every open door of theirs', async () => {
  for (const id of ['interior.carmen_apartment', 'interior.corwin_lobby', 'interior.feld_loft', 'interior.lisle_office', 'interior.varelas_office']) {
    const B = room(id), doors = B.doors.filter((d) => /:fire\d+$/.test(d.id) && !d.locked); assert.ok(doors.length > 1, id);
    for (const d of doors) {
      const f = +d.id.match(/fire(\d+)$/)![1], c = B.cells.find((q) => q.name === `fire_stair${f}`)!.box, y = c[1], far = c[5] - 0.45, a = c[0] + 0.62, b = c[3] - 0.62, x = d.hinge[0] + d.w / 2, P: number[][] = [];
      if (f) { const y0 = B.cells.find((q) => q.name === `fire_stair${f - 1}`)!.box[1], m = (y0 + y) / 2; P.push([a, y0, c[2] + 0.5], [a, m, far], [b, m, far], [b, y, c[2] + 0.5]); }
      P.push([b, y, c[2] + 0.5], [x, y, c[2] + 0.5], [x, y, c[2] - 0.75]); const no = await walk(id, P); assert.equal(no, null, `${d.id}\n${no}`);
    }
  }
});
