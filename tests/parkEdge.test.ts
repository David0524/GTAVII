import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { inPlayable } from '../src/shared/bounds';

test('no park railing, lamp or bench stands in a roadway inside the playable area', () => {
  const S = JSON.parse(fs.readFileSync('public/data/streets.json', 'utf8')) as { w: number; p: number[]; g?: number }[], P = JSON.parse(fs.readFileSync('public/data/parks.json', 'utf8')) as Record<'rails' | 'lamps' | 'benches', number[][]>;
  const segs = S.filter((s) => !s.g).flatMap((s) => Array.from({ length: s.p.length / 2 - 1 }, (_, i) => [s.p[2 * i], s.p[2 * i + 1], s.p[2 * i + 2] - s.p[2 * i], s.p[2 * i + 3] - s.p[2 * i + 1], s.w / 2]));
  const road = (x: number, z: number) => segs.some(([a, b, u, v, h]) => { const t = Math.min(1, Math.max(0, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1))); return Math.hypot(x - a - u * t, z - b - v * t) < h - 0.05; }), bad: string[] = [];
  for (const k of ['rails', 'lamps', 'benches'] as const) for (const q of P[k]) if (k !== 'rails' || q[0] !== q[2] || q[1] !== q[3]) for (const [x, z] of k === 'rails' ? [[q[0], q[1]], [q[2], q[3]], [(q[0] + q[2]) / 2, (q[1] + q[3]) / 2]] : [[q[0], q[1]]]) if (inPlayable(x, z) && road(x, z)) bad.push(`${k} ${x.toFixed(1)}, ${z.toFixed(1)}`);
  assert.equal(bad.length, 0, `${bad.length}: ${bad.slice(0, 8).join(' | ')}`);
});
