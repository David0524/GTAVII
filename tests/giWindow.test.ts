import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { groundAt } from '../src/render/gi/format';
import { atlasOf, relight, sampleAtlas } from '../src/render/gi/relight';
import { LightFile } from '../src/render/gi/unpack';
import { BOXES, fillBoxes, latticeOf, placeAt, sampleBox, sampleGround, TEX, type Block, type BoxName } from '../src/render/gi/window';

const open = async (f: string, m: number) => { const b = fs.readFileSync(`public/data/gi/${f}`); return LightFile.open(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, m); };
const block = (f: LightFile): Block => ({ header: f.header, rec: f.rec, ground: f.ground });
const N = 720, L = { sky: [1.1, 1.2, 1.3], fill: [0.4, 0.4, 0.4], ground: [0.2, 0.2, 0.2], sun: [4, 3.8, 3.5], minutes: N, lamps: 0 } as never;
const fine = await open('madison.bin', N), low = await open('madison.low.bin', N), src: Record<BoxName, Block[]> = { near: [block(fine)], far: [block(low)], walls: [block(fine)] }, size = TEX.w * TEX.h * TEX.d * 4;
const pts: number[][] = []; for (let x = -60; x < 90; x += 7.3) for (let z = -120; z < 60; z += 8.7) pts.push([x, z]);

test('the boxes give what the one-block volume gives, wherever they stand', () => {
  const h = fine.header, at = atlasOf(h.grids), one = new Uint8Array(at.width * at.height * at.depth * 4), share = relight(h, fine.rec, at, L, one);
  for (const [cx, cz] of [[0, -40], [40, -10], [-31, -90]]) {
    const t = new Uint8Array(size), s = fillBoxes(src, placeAt(cx, cz), L, t), [bx, bz] = placeAt(cx, cz).near, pin = pts.filter(([x, z]) => x > bx + 2 && x < bx + 254 && z > bz + 2 && z < bz + 254); assert.ok(pin.length > 200); assert.ok(Math.abs(s - share) < 0.1, `sun share ${s} ${share}`);
    for (const [x, z] of pin) for (const n of [[0, 1, 0], [1, 0, 0]]) {
      assert.ok(Math.abs(sampleGround(t, BOXES.near, x, z) - groundAt(h.grids[0], fine.ground, x, z)) < 1e-6);
      for (const [v, B, y] of [[0, BOXES.near, 1.4], [1, BOXES.walls, 21]] as const) { const a = sampleBox(t, B, x, y, z, n)[1], b = sampleAtlas(h, at, one, v, [x, y, z], n)[1]; assert.ok(Math.abs(a - b) < 0.04 * b + 0.004, `${B.name} at ${x},${z}: ${a} ${b}`); } // (dithered differently: a step either way)
    }
  }
});
test('a move leaves every texel that stays inside as it was, the repeated edge included', () => {
  const A = new Uint8Array(size), B = new Uint8Array(size), p = placeAt(0, -40), q = placeAt(32, -72); fillBoxes(src, p, L, A); fillBoxes(src, q, L, B); let changed = 0, kept = 0;
  for (const name of ['near', 'far', 'walls'] as const) { const b = BOXES[name], [nx, ny, nz] = b.dims, m = (v: number, n: number) => ((v % n) + n) % n;
    for (let k = q[name][1]; k < q[name][1] + nz; k++) for (let i = q[name][0]; i < q[name][0] + nx; i++) {
      if (i < p[name][0] || i >= p[name][0] + nx || k < p[name][1] || k >= p[name][1] + nz) continue; kept++;
      const tx = m(i, nx), tz = m(k, nz); for (const [X, Z] of [[tx, tz], [tx || nx, tz], [tx, tz || nz]]) for (let y = 0; y < ny; y += 3) { const o = (((b.base[2] + Z) * TEX.h + b.base[1] + y) * TEX.w + b.base[0] + X) * 4; for (let e = 0; e < 4; e++) if (A[o + e] !== B[o + e]) changed++; }
    } }
  assert.equal(changed, 0); assert.ok(kept > 60000);
});
test('the far box agrees with the near one on the level of a street', () => {
  const t = new Uint8Array(size); fillBoxes(src, placeAt(0, -40), L, t); const d = pts.map(([x, z]) => Math.log2((sampleBox(t, BOXES.far, x, 1.4, z, [0, 1, 0])[1] + 0.01) / (sampleBox(t, BOXES.near, x, 1.4, z, [0, 1, 0])[1] + 0.01))).sort((a, b) => a - b);
  assert.ok(Math.abs(d[d.length >> 1]) < 0.1, `median ${d[d.length >> 1]} stops`);
});
test('boxes do not overlap in the texture', () => {
  const use = new Uint8Array(TEX.w * TEX.h * TEX.d); let clash = 0;
  for (const b of Object.values(BOXES)) for (let c = 0; c < 3; c++) for (let z = 0; z <= b.dims[2]; z++) for (let y = 0; y < b.dims[1]; y++) for (let x = 0; x <= b.dims[0]; x++) { const X = b.base[0] + c * b.step[0] + x, Y = b.base[1] + c * b.step[1] + y, Z = b.base[2] + c * b.step[2] + z; assert.ok(X < TEX.w && Y < TEX.h && Z < TEX.d); const o = (Z * TEX.h + Y) * TEX.w + X; if (use[o]++) clash++; }
  assert.equal(clash, 0); assert.equal(latticeOf(-134, 4), -34);
});
