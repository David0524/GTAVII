import { test } from 'node:test';
import assert from 'node:assert/strict';
import { heroSignSlots, shopEdges } from '../src/world/exteriors/facade';
import { NEIGHBORS } from '../src/world/exteriors/garment/neighbors';
import { HUNG, AREA_BUILDINGS, FIRMS, NAMES, SHOPS, TENANTS, WALLS } from '../src/world/exteriors/garment';
import { GLYPHS } from '../src/world/exteriors/garment/signs';

// The game hangs a planned shop sign on every slot: none over a freight door, none on the papered beauty shop.
test('no sign slot over a freight door or a nameless front', () => {
  let checked = 0;
  for (const s of Object.values(AREA_BUILDINGS)) if (s.floors[0].kind === 'shop') s.faces.forEach((f, fi) => {
    const L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]), e = shopEdges(f, L), shut = [...(f.freight ?? []).map((i) => [e[i], e[i + 1]]), ...(f.quiet ? [f.quiet] : [])];
    for (const q of heroSignSlots(s, 0).filter((v) => v.face === fi)) { const at = Math.hypot(q.x - f.a[0], q.z - f.a[1]); for (const [p, r] of shut) { checked++; assert.ok(at < p + 0.2 || at > r - 0.2, `${s.id}: a sign at ${at.toFixed(1)} m`); } }
  });
  assert.ok(checked > 20);
});

test('every character of a painted sign is in the alphabet', () => {
  const said = [...WALLS.flatMap((w) => w.lines), ...SHOPS.map((q) => q[2]), ...Object.values(TENANTS).flat(), ...FIRMS, ...Object.values(NAMES).flatMap((n) => [n.text, n.blade?.text ?? '', n.upper?.text ?? ''])].join('').toUpperCase();
  assert.deepEqual([...new Set(said)].filter((c) => !' ,'.includes(c) && !GLYPHS[c]?.[2].length), []);
});

test("narrative's plain shops: twins three blocks apart, never on one avenue", () => {
  assert.ok(HUNG.reduce((n, h) => n + h.at.length, 0) > 80);
  for (const h of HUNG) h.at.forEach((p, i) => h.at.slice(i + 1).forEach((q) => { assert.ok(Math.hypot(p.x - q.x, p.z - q.z) > 240, h.name); assert.ok(p.on.startsWith('side') || p.on !== q.on, `${h.name} twice on ${p.on}`); }));
  assert.deepEqual([...new Set(NEIGHBORS.map((q) => q[1]).join(''))].filter((c) => !' ,'.includes(c) && !GLYPHS[c]?.[2].length), []);
});
