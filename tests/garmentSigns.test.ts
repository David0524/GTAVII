import { test } from 'node:test';
import assert from 'node:assert/strict';
import { heroSignSlots, shopEdges } from '../src/world/exteriors/facade';
import { AREA_BUILDINGS } from '../src/world/exteriors/garment';

// The game hangs a planned shop sign on every slot: none over a freight door, none on the papered beauty shop.
test('no sign slot over a freight door or a nameless front', () => {
  let checked = 0;
  for (const s of Object.values(AREA_BUILDINGS)) if (s.floors[0].kind === 'shop') s.faces.forEach((f, fi) => {
    const L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]), e = shopEdges(f, L), shut = [...(f.freight ?? []).map((i) => [e[i], e[i + 1]]), ...(f.quiet ? [f.quiet] : [])];
    for (const q of heroSignSlots(s, 0).filter((v) => v.face === fi)) { const at = Math.hypot(q.x - f.a[0], q.z - f.a[1]); for (const [p, r] of shut) { checked++; assert.ok(at < p + 0.2 || at > r - 0.2, `${s.id}: a sign at ${at.toFixed(1)} m`); } }
  });
  assert.ok(checked > 20);
});
