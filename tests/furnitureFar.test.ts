import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Kit, frame } from '../src/world/exteriors/kit';
import { PROP_BUILDERS } from '../src/world/exteriors/props';
import { foldFar } from '../src/world/StreetFurniture';

test('far furniture: one painted mesh a type (an alarm box keeps its globe), as tall as the near one, few triangles', () => {
  for (const type of ['callbox', 'payphone', 'mailbox', 'meter', 'newsstand', 'trash', 'hydrant', 'busstop']) {
    const make = (lod: 0 | 2) => { const k = new Kit(); k.f = frame(0, 0, 0, 1, 0, 0, 1); PROP_BUILDERS[type](k, lod, 0); return k.finish(); }, top = (a: ReturnType<typeof make>) => Math.max(...Object.values(a).flatMap((q) => [...q!.position].filter((_, i) => i % 3 === 1)));
    const f = foldFar(type, make(2)), tris = Object.values(f).reduce((n, q) => n + q!.index.length / 3, 0);
    assert.deepEqual(Object.keys(f).sort(), type === 'callbox' ? ['globe', 'paint'] : ['paint'], type);
    assert.ok(Math.abs(top(f) - top(make(0))) < 0.08, `${type}: ${top(f)} against ${top(make(0))} m`); assert.ok(tris <= 290, `${type}: ${tris}`);
    for (const q of Object.values(f)) { assert.ok(q!.index.every((i) => i < q!.position.length / 3)); assert.ok(q!.color.every(Number.isFinite) && q!.color.length === q!.position.length); }
  }
});
