/**
 * WebGPU's default limit: 8 vertex buffers per pipeline (WebGL 16). Character meshes carried up to 12 attributes,
 * each its own buffer, and on WebGPU the bodies, garments and crowds silently didn't draw ("floating heads", user
 * playtest 2026-12-03). packVertexBuffers interleaves the float attributes; every mesh the game builds must fit.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three/webgpu';
import { packVertexBuffers, toGeometry, strandTangents } from '../src/characters/render/meshes';
import { BodyModel } from '../src/characters/body/BodyModel';
import { formatReady } from '../src/characters/format';
import { generateAppearance } from '../src/characters/body/appearance';
import { generateOutfit } from '../src/characters/wardrobe/outfit';
import { assemble } from '../src/characters/build/assemble';

const MAX = 8;
/** vertex buffers a pipeline binds for this geometry: one per distinct buffer (an interleaved buffer counts once) */
function bufferCount(g: THREE.BufferGeometry) {
  const bufs = new Set<unknown>();
  for (const a of Object.values(g.attributes)) bufs.add((a as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute ? (a as THREE.InterleavedBufferAttribute).data : a);
  return bufs.size;
}

test('packing interleaves float attributes and keeps every value', () => {
  const n = 50, g = new THREE.BufferGeometry(), src: Record<string, Float32Array> = {};
  for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2], ['uv1', 3], ['cA', 3], ['cB', 3], ['m0', 4], ['m1', 4], ['slot', 1], ['tangent', 4], ['skinWeight', 4]] as const) {
    src[name] = Float32Array.from({ length: n * size }, (_, i) => i * 0.5 + name.length); g.setAttribute(name, new THREE.BufferAttribute(src[name], size));
  }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(n * 4).fill(3), 4));
  assert.ok(bufferCount(g) > MAX);
  packVertexBuffers(g);
  assert.equal(bufferCount(g), 2); // the floats + the skin indices
  for (const [name, arr] of Object.entries(src)) {
    const a = g.getAttribute(name) as THREE.InterleavedBufferAttribute;
    for (let v = 0; v < n; v++) for (let c = 0; c < a.itemSize; c++) assert.equal(a.getComponent(v, c), arr[v * a.itemSize + c], `${name}[${v}].${c}`);
  }
  assert.equal(g.getAttribute('skinIndex').getX(4), 3);
});

test('built characters fit in 8 vertex buffers on WebGPU (body + garments draw, hair draw)', async () => {
  await formatReady();
  const b = fs.readFileSync('public/characters/body.bin');
  const body = new BodyModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
  for (const seed of [11, 3099973695]) for (const lod of [0, 2]) {
    const app = generateAppearance(seed), outfit = generateOutfit(seed ^ 0x5bd1e995, { sex: app.sex, age: app.age });
    const asm = assemble(body, body.evaluate({ ...app.body, stature: app.stature }), app, outfit, lod);
    const main = toGeometry(asm.main);
    assert.ok(bufferCount(main) > MAX, 'the unpacked body exceeds the limit (the test would prove nothing otherwise)');
    assert.ok(bufferCount(packVertexBuffers(main)) <= 3, `seed ${seed} lod ${lod}: ${bufferCount(main)} buffers`);
    if (asm.hair) {
      const h = toGeometry(asm.hair);
      h.setAttribute('tangent', new THREE.BufferAttribute(strandTangents(asm.hair.position, asm.hair.uv, asm.hair.index, asm.hair.vertexCount), 4));
      assert.ok(bufferCount(packVertexBuffers(h)) <= 3);
    }
  }
});
