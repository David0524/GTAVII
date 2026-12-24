/** From the Arden's service door to Marcus in the trunk room, for a body as wide as the player's: the back stairs' rail left 8 cm to spare (M23 o2). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { decodeIndex } from '../src/interiors/indexFormat';
import { buildInterior } from '../src/interiors/build';
import { CAPSULE } from '../src/player/PlayerController';
import { ringOf } from '../tools/gameplay/ringOf';

test('a metre-wide way past the back stairs', () => {
  const id = 'interior.arden_lobby', all = decodeIndex(JSON.parse(fs.readFileSync('public/data/interiors/index.json', 'utf8')), () => undefined).buildings, b = all.find((q) => q.units.some((u) => u.id === id))!, u = b.units.find((q) => q.id === id)!;
  const B = buildInterior({ unit: u, building: b, quality: 'low', ring: ringOf(b as never), street: '', noBake: true } as never) as unknown as { colliders: { c: number[]; h: number[]; yaw: number; pitch?: number }[]; cells: { name: string; box: number[] }[]; slots: { role: string; x: number; z: number }[] };
  // a point inside a box, turned and pitched as the game builds it (the same axes as tools/gameplay/fightCheck.ts)
  const solid = (x: number, y: number, z: number, r: number) => B.colliders.some((q) => { const cy = Math.cos(q.yaw), sy = Math.sin(q.yaw), cp = Math.cos(-(q.pitch ?? 0)), sp = Math.sin(-(q.pitch ?? 0)), d = [x - q.c[0], y - q.c[1], z - q.c[2]], on = (a: number[]) => Math.abs(d[0] * a[0] + d[1] * a[1] + d[2] * a[2]); return on([cy, 0, -sy]) < q.h[0] + r && on([sy * sp, cp, cy * sp]) < q.h[1] && on([sy * cp, -sp, cy * cp]) < q.h[2] + r; });
  const svc = B.cells.find((c) => c.name === 'arden_service')!.box, slot = B.slots.find((s) => s.role === 'back_stairs_a')!, R = CAPSULE.radius + 0.08, N = 0.05, from = [svc[0] + 1.15, svc[2] + 0.5], seen = new Set<string>(), q = [[0, 0]]; let there = false;
  const free = (x: number, z: number) => ![0.5, 0.9, 1.3].some((y) => solid(x, y, z, R)); assert.ok(free(from[0], from[1]), 'starts on bare floor');
  while (q.length && !there) { const [i, j] = q.pop()!, k = `${i},${j}`; if (seen.has(k)) continue; seen.add(k); const x = from[0] + i * N, z = from[1] + j * N; if (Math.hypot(x - from[0], z - from[1]) > 8 || !free(x, z)) continue; if (Math.hypot(x - slot.x, z - slot.z) < 1) there = true; q.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]); }
  assert.ok(there, 'he gets to Marcus with 8 cm to spare on each side');
});
