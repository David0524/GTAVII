import test from 'node:test';
import assert from 'node:assert/strict';
import { MODELS } from '../src/vehicles/models';
import { busRoute } from '../src/vehicles/gen/decals';
import { getAsset, variantOf } from '../src/vehicles/assets';
import { FLEET_LIVERIES, fleetLiveryIndex, fleetVariant } from '../src/vehicles/brands';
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

test('a coach opens its front door: two leaves that turn inward together, one doorway for driver and riders', () => {
  const s = MODELS.find((m) => m.cls === 'bus')!, { g, d: data } = of(s);
  assert.equal(g.doors.length, 2);
  assert.ok(data.every((d) => d.kind === 'folding' && d.side === 'right'));
  const o = data[0].opening;
  assert.ok(o.z1 - o.z0 > 1 && o.top - o.sill > 1.7, 'wide and tall enough to climb in');
  // both leaves stand inside the skin when open
  for (const d of g.doors) {
    const p = d.geo.getAttribute('position'), c = Math.cos(d.turn!), n = Math.sin(d.turn!);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) - d.hinge[0], z = p.getZ(i) - d.hinge[2]; assert.ok(d.hinge[0] + x * c + z * n < d.hinge[0] + 0.06); }
  }
});

test("a mission's Moretti van: the lettering by name, on the firm's dark green", () => {
  const v = fleetVariant('moretti'), s = MODELS.find((m) => m.id === 'bandbox')!;
  assert.equal(FLEET_LIVERIES[fleetLiveryIndex(v)], 'brand.moretti_sons_wholesale_florists');
  assert.equal(variantOf(s, v).paint, 0x1f3d2b);
});

test('a bus runs one line: its signs are chosen by the bus alone, and every line turns up', () => {
  const seen = new Set<string>();
  for (let s = 1; s < 200; s++) { const [n, , sign] = busRoute(s); assert.equal(busRoute(s)[0], n); assert.ok(sign.startsWith(`${n}  `)); seen.add(n); }
  assert.equal(seen.size, 5);
});
