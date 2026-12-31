import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { plantBryant, BRYANT_HEDGES } from '../src/vegetation/bryant';
import { plantSquares, PLAZA_1411, SQUARES } from '../src/vegetation/squares';
import { streetPlan } from '../src/vegetation/streetPlan';
import { Lawns } from '../src/vegetation/Lawn';
import { hedgePlan } from '../src/vegetation/Shrubs';

/* eslint-disable @typescript-eslint/no-explicit-any */
const trees = JSON.parse(fs.readFileSync('public/data/parks.json', 'utf8')).trees as number[][];
const b = fs.readFileSync('public/vegetation/lawns.bin'), areas = (Lawns as any).parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) as any[];
const lawnAt = (x: number, z: number) => areas.some((a) => { const i = Math.floor(x - a.minX), j = Math.floor(z - a.minZ); return i >= 0 && j >= 0 && i < a.w && j < a.h && a.mask[j * a.w + i] > 127; });

test('Bryant Park: planes in rows on the lawn sides, the middle open, other trees untouched', () => {
  const out = plantBryant(trees), old = new Set(trees.map((t) => `${t[0]},${t[1]}`)), planted = out.filter((t) => !old.has(`${t[0]},${t[1]}`));
  assert.ok(planted.length >= 28 && planted.length <= 40, `${planted.length} planted`);
  for (const [x, z] of planted) { assert.ok(lawnAt(x, z), `(${x}, ${z}) stands on soil`); assert.ok(z < -1478 || z > -1455, 'the lawn stays open'); }
  assert.ok(trees.length - (out.length - planted.length) < 45);
});
test('Bryant Park: every hedge line grows, clear of the trunks', () => {
  const t = plantBryant(trees);
  for (const h of BRYANT_HEDGES) { const p = hedgePlan([h], lawnAt, t.map((q) => [q[0], q[1]]), true); assert.ok(p.length > Math.hypot(h[2] - h[0], h[3] - h[1]) / 2.4, `${h}: ${p.length} shrubs`); }
});
test('Herald and Greeley Squares: planes in the planting beds, clear of benches and of each other', () => {
  const out = plantSquares(trees), added = out.slice(trees.length, trees.length + SQUARES.length), benches = JSON.parse(fs.readFileSync('public/data/parks.json', 'utf8')).benches as number[][]; assert.equal(added.length, SQUARES.length);
  for (const [x, z] of added) {
    assert.ok(lawnAt(x, z), `(${x}, ${z}) stands on soil`); assert.ok(benches.every((q) => Math.hypot(q[0] - x, q[1] - z) > 1.2), `(${x}, ${z}) clears the benches`);
    assert.ok(out.every((t) => (t[0] === x && t[1] === z) || Math.hypot(t[0] - x, t[1] - z) > 6), `(${x}, ${z}) has room`);
  }
});
test('1411 Broadway: five small trees on the plaza, clear of the flagpoles, none lost to the street plan', () => {
  const t = plantSquares(trees).slice(-PLAZA_1411.length), pits = streetPlan(t); assert.equal(pits.length, 5);
  for (const p of pits) { assert.equal(p.state, 'tired'); assert.ok(p.h > 4 && p.h < 6); for (const [x, z] of [[-518.6, -1356.5], [-518.9, -1364]]) assert.ok(Math.hypot(p.x - x, p.z - z) > 2.5); }
});
test('no plane of the squares stands on a hoop fence', () => {
  const rails = JSON.parse(fs.readFileSync('public/data/parks.json', 'utf8')).rails as number[][];
  for (const [x, z] of SQUARES) { const d = Math.min(...rails.map(([a, b, c, e]) => { const dx = c - a, dz = e - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(a + dx * t - x, b + dz * t - z); })); assert.ok(d > 0.8, `(${x}, ${z}) is ${d.toFixed(2)} m from a fence`); }
});
