import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Lawns } from '../src/vegetation/Lawn';

/* eslint-disable @typescript-eslint/no-explicit-any */
const read = (f: string) => { const b = fs.readFileSync(`public/vegetation/${f}`); return (Lawns as any).parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) as any[]; };

// Overlapping park areas are drawn over each other: where they do, both must carry the same mask and edge distance,
// or a straight tone step shows across the paving at the box side (Madison Square 48, -94).
for (const f of ['walks.bin', 'lawns.bin']) test(`${f}: overlapping areas agree on their masks`, () => {
  const areas = read(f), { tex, AW } = Lawns.pack(areas), d = tex.image.data as Uint8Array, seen = new Map<string, number>();
  let shared = 0, bad = 0;
  for (const a of areas) for (let j = 0; j < a.h; j++) for (let i = 0; i < a.w; i++) {
    const o = ((a.ay + j) * AW + a.ax + i) * 2, v = d[o] * 256 + d[o + 1], k = `${a.minX + i},${a.minZ + j}`, u = seen.get(k);
    if (u === undefined) seen.set(k, v); else { shared++; if (u !== v) bad++; }
  }
  assert.ok(shared > 100, `areas overlap (${shared} cells)`);
  assert.equal(bad, 0, `${bad} of ${shared} shared cells differ`);
});
