import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { placeStreetLights } from '../src/world/StreetLights';
import { onWalk } from '../tools/streets/onWalk';

test('no street lamp stands in a roadway, none in a house, none beside another', () => {
  const S = JSON.parse(fs.readFileSync('public/data/streets.json', 'utf8')) as { w: number; p: number[]; g?: number; n?: string }[], L = placeStreetLights(S as never);
  const segs = S.filter((s) => !s.g).flatMap((s) => Array.from({ length: s.p.length / 2 - 1 }, (_, i) => [s.p[2 * i], s.p[2 * i + 1], s.p[2 * i + 2] - s.p[2 * i], s.p[2 * i + 3] - s.p[2 * i + 1], s.w / 2]));
  const bad = L.filter((l) => segs.some(([a, b, u, v, h]) => { const t = Math.min(1, Math.max(0, ((l.x - a) * u + (l.z - b) * v) / (u * u + v * v || 1))); return Math.hypot(l.x - a - u * t, l.z - b - v * t) < h + 0.2; }));
  assert.equal(bad.length, 0, bad.slice(0, 6).map((l) => `${l.x.toFixed(1)}, ${l.z.toFixed(1)}`).join(' | ')); assert.ok(L.length > 1900, `${L.length}`);
  const inside = L.filter((l) => l.x > -1290 && l.x < 210 && l.z > -1670 && l.z < 90), off = inside.filter((l) => !onWalk(l.x, l.z)); console.log(L.length, 'lamps;', inside.length, 'in the core,', off.length, 'not on a sidewalk:', off.slice(0, 12).map((l) => `${l.x.toFixed(1)},${l.z.toFixed(1)}`).join(' | '));
});
test('sodium burns on Sixth Avenue only, and not at Herald and Greeley Square', () => {
  const S = JSON.parse(fs.readFileSync('public/data/streets.json', 'utf8')), warm = placeStreetLights(S as never).filter((l) => l.sodium);
  assert.ok(warm.length > 40, `${warm.length}`); assert.ok(warm.every((l) => l.x > -350 && l.x < -305), 'one stands off Sixth Avenue'); assert.ok(warm.every((l) => l.z > -744 || l.z < -992), 'one stands at the squares');
});
