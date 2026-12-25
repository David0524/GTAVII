import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GroundKind, readChunk, type ChunkData } from '../src/shared/chunkFormat';
import { apply, PATCHES } from '../tools/streets/plan1974';

const inRing = (x: number, z: number, r: ArrayLike<number>) => { let s = false; for (let i = 0, n = r.length / 2, j = n - 1; i < n; j = i++) { const a = r[2 * i + 1], b = r[2 * j + 1]; if (a > z !== b > z && x < ((r[2 * j] - r[2 * i]) * (z - a)) / (b - a) + r[2 * i]) s = !s; } return s; };
const kindsAt = (d: ChunkData, x: number, z: number) => d.ground.filter((g) => inRing(x, z, g.rings[0]) && !g.rings.slice(1).some((r) => inRing(x, z, r))).map((g) => g.kind);

test('W 33rd laid back: one roadway from avenue to avenue, every spot has one ground, buildings and doors untouched', () => {
  const S = JSON.parse(fs.readFileSync('public/data/world.json', 'utf8')).chunkSize as number, r = apply(PATCHES.w33), read = (k: string) => readChunk(r.chunks.has(k) ? r.chunks.get(k)!.slice().buffer as ArrayBuffer : new Uint8Array(fs.readFileSync(`public/data/chunks/${k}.bin`)).buffer);
  for (let x = -878; x < -606; x += 1.7) for (const [z, road] of [[-824, true], [-819.4, true], [-828.6, true], [-817.9, false], [-830.1, false]] as [number, boolean][]) {
    if (!road && (x < -868 || x > -616)) continue; // the avenues' own roadway
    const i = Math.floor(x / S), j = Math.floor(z / S), k = kindsAt(read(`${i}_${j}`), x - (i + 0.5) * S, z - (j + 0.5) * S); assert.equal(k.length, 1, `${x.toFixed(1)}, ${z}: ${k}`); assert.equal(k[0] === GroundKind.Road, road, `${x.toFixed(1)}, ${z}: ${k}`);
  }
  for (const [k, b] of r.chunks) { const old = readChunk(new Uint8Array(fs.readFileSync(`public/data/chunks/${k}.bin`)).buffer), now = readChunk(b.slice().buffer as ArrayBuffer); assert.deepEqual(now.buildings, old.buildings); assert.deepEqual(now.doors, old.doors); assert.deepEqual(now.pois, old.pois); }
});
