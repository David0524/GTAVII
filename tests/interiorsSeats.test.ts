/** Every seat a guest takes at a counter, bar or booth carries its measured height (src/interiors/kit/seats.ts): the crowd puts the hips there. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { decodeIndex, type WireIndex } from '../src/interiors/indexFormat';
import { buildInterior } from '../src/interiors/build';
const idx = decodeIndex(JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, '../public/data/interiors/index.json'), 'utf8')) as WireIndex, () => undefined);
const build = (want: (u: { id: string; kind: string }) => boolean) => { for (const b of idx.buildings) for (const u of b.units) if (want(u)) return buildInterior({ unit: u, building: b, quality: 'low', ring: null, street: '', noBake: true } as unknown as Parameters<typeof buildInterior>[0]); throw new Error('no such room'); };
for (const [name, want, role, seat, table] of [
  ['the Arden bar', (u: { id: string }) => u.id === 'interior.arden_lobby', 'public_bar', [0.72, 0.8], [1.0, 1.1]],
  ["Mercy's counter", (u: { id: string }) => u.id === 'interior.herald_lunch_counter', 'customer_counter', [0.68, 0.78], [0.95, 1.05]],
  ["Mercy's booths", (u: { id: string }) => u.id === 'interior.herald_lunch_counter', 'customer_booth', [0.44, 0.54], [0.7, 0.8]],
  ['a diner', (u: { kind: string }) => u.kind === 'diner', 'customer_counter', [0.68, 0.78], [0.95, 1.05]],
  ['a bar', (u: { kind: string }) => u.kind === 'bar', 'customer_counter', [0.72, 0.82], [1.0, 1.12]],
] as const) test(`${name}: seats and tops as built`, () => {
  const s = build(want as never).slots.filter((q) => q.role === role && q.pose === 'sit'); assert.ok(s.length, `no ${role}`);
  for (const q of s) { assert.ok(q.sitting, `${q.id} not measured`); const h = q.sitting.top - q.sitting.floor, t = (q.sitting.table ?? 0) - q.sitting.floor; assert.ok(h >= seat[0] && h <= seat[1], `${q.id} seat ${h}`); assert.ok(t >= table[0] && t <= table[1], `${q.id} table ${t}`); }
});
test('a plate and a cup find room before every guest at the counter, apart from each other', () => {
  const s = build(((u: { id: string }) => u.id === 'interior.herald_lunch_counter') as never).slots.filter((q) => q.role === 'customer_counter');
  for (const q of s) { const p = q.sitting?.plate, c = q.sitting?.cup; assert.ok(p && c, `${q.id} has no place`); assert.ok(p[0] > 0.3 && p[0] < 0.65 && Math.abs(p[1]) < 0.2, `${q.id} plate ${p}`); assert.ok(Math.hypot(p[0] - c[0], p[1] - c[1]) > 0.19, `${q.id} cup in the plate`); }
});
