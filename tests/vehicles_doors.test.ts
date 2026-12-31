import test from 'node:test';
import assert from 'node:assert/strict';
import { MODELS } from '../src/vehicles/models';
import { getAsset } from '../src/vehicles/assets';
import { doorData, onDoor } from '../src/vehicles/doors';
import { PASSENGER } from '../src/vehicles/gen/body';

const of = (m: (typeof MODELS)[number]) => { const g = getAsset(m, { vinyl: 'none', whitewall: false, wheelStyle: m.wheelStyle }).lod0; return { g, d: doorData(m, g) }; };
test('every seat has a way in, with the handle on its own door and the hinge ahead of it', () => {
  for (const m of MODELS) {
    const { g, d } = of(m);
    assert.ok(d.length >= 2, m.id);
    for (const x of d) {
      const s = x.side === 'right' ? 1 : -1, at = `${m.id} ${x.seat}`;
      if (PASSENGER.has(m.cls)) assert.equal(x.kind, 'hinged', at);
      if (x.kind !== 'hinged') continue;
      assert.ok(x.handle[2] > x.opening.z0 && x.handle[2] < x.opening.z1, at + ' handle on the door');
      assert.ok(Math.abs(x.handle[0]) > g.halfW * 0.85 && Math.abs(x.handle[0]) < g.halfW + 0.06, `${at} handle at the skin: ${x.handle[0]} of ${g.halfW}`);
      assert.ok(x.hinge[2] < x.handle[2] - 0.2, at + ' hinge ahead of the handle');
      assert.ok(onDoor(x, x.handle, 1)[0] * s > g.halfW + 0.15, at + ' the open door stands out');
      assert.deepEqual(onDoor(x, x.handle, 0).map((v) => +v.toFixed(6)), x.handle.map((v) => +v.toFixed(6)));
      assert.ok(x.feet[0][1] < x.hip[1] - 0.1, at + ' feet below the hips');
    }
  }
});
