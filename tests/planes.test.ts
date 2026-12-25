/** Character data in byte planes (tools/load/planes.ts): every shipped container reads back number for number. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { formatReady, fromPlanes, readContainer, readContainerAsync, toPlanes } from '../src/characters/format';
import { repackPlanes } from '../tools/load/planes';

const dir = path.resolve(import.meta.dirname, '../public/characters'), read = (f: string) => new Uint8Array(fs.readFileSync(path.join(dir, f))), own = (b: Uint8Array) => b.slice().buffer as ArrayBuffer;
test('planes and back, any record size, a rest that fits no record included', () => {
  const b = new Uint8Array(1003).map((_, i) => (i * 37 + (i >> 3)) & 255);
  for (const rec of [1, 2, 3, 4, 8, 12, 16]) for (const delta of [false, true]) assert.deepEqual(fromPlanes(toPlanes(b, { rec, delta }), { rec, delta }), b, `${rec} ${delta}`);
});
for (const f of ['anims.bin', 'rbg/mh_women_jacket_skirt.bin', 'rb/lead_teddy.bin', 'rbh/bob01.bin', 'body_low.bin']) test(`${f} reads back exactly, both readers`, async () => {
  await formatReady(); const a = read(f), b = repackPlanes(a); assert.ok(b, 'it pays'); assert.equal(repackPlanes(b), null, 'done once');
  const x = readContainer(own(a)), y = readContainer(own(b)), z = await readContainerAsync(own(b)); assert.deepEqual(y.meta, x.meta); assert.deepEqual([...y.blobs.keys()], [...x.blobs.keys()]);
  for (const [k, v] of x.blobs) for (const o of [y, z]) { const w = o.blobs.get(k)!; assert.equal(w.constructor, v.constructor); assert.ok(Buffer.from(w.buffer, w.byteOffset, w.byteLength).equals(Buffer.from(v.buffer, v.byteOffset, v.byteLength)), k); }
});
test('the bytes handed in stay as they were, a Buffer too', () => { const f = fs.readFileSync(path.join(dir, 'rb/lead_teddy.bin')), was = Buffer.from(f); assert.ok(repackPlanes(f)); assert.ok(f.equals(was)); });
test('other files are left alone', () => { assert.equal(repackPlanes(new Uint8Array(64)), null); assert.equal(repackPlanes(new Uint8Array(3)), null); });
