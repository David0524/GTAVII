/** A room's arrays go only when their own buffers are on the card: a draw that was put off, or a shadow's, must not empty them (hair, 31 Dec). */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { ASK, releaseOnDraw } from '../src/interiors/runtime/releaseOnDraw';

const room = () => {
  const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'color', 'uv', 'uv2']) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(9).fill(1), 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array([0, 1, 2]), 1));
  const m = new THREE.Mesh(g), owner: { [k: string]: unknown } = { opaque: { position: g.attributes.position.array } }, card = new Map<object, { buffer?: object }>(); let held = false;
  releaseOnDraw(m, owner, 'opaque', () => held);
  const draw = async (...up: string[]) => { for (const k of up) card.set(k === 'index' ? g.index! : g.attributes[k], { buffer: {} }); (m.onAfterRender as (...a: unknown[]) => void).call(m, { backend: { has: (o: object) => card.has(o), get: (o: object) => card.get(o) } }); await Promise.resolve(); };
  return { g, m, owner, card, draw, hold: (v: boolean) => { held = v; }, sizes: () => [...Object.values(g.attributes), g.index!].map((a) => (a as THREE.BufferAttribute).array.length) };
};
const FULL = [9, 9, 9, 9, 9, 3], NONE = [0, 0, 0, 0, 0, 0];
test('a draw that was put off frees nothing', async () => { const r = room(); await r.draw(); await r.draw(); assert.deepEqual(r.sizes(), FULL); });
test('buffers announced but not made yet free nothing', async () => { const r = room(); for (const a of Object.values(r.g.attributes)) r.card.set(a, {}); r.card.set(r.g.index!, {}); await r.draw(); assert.deepEqual(r.sizes(), FULL); });
test('a shadow uploads position and index only: the rest waits for the room', async () => { const r = room(); await r.draw('position', 'index'); assert.deepEqual(r.sizes(), FULL); await r.draw('normal', 'color', 'uv'); assert.deepEqual(r.sizes(), NONE); });
test('after the real draw all goes, the counts and the bounds stay', async () => {
  const r = room(); await r.draw('position', 'normal', 'color', 'uv', 'index'); assert.deepEqual(r.sizes(), NONE); assert.equal(r.g.index!.count, 3); assert.equal(r.g.attributes.position.count, 3);
  assert.ok(Number.isFinite(r.g.boundingSphere!.radius)); assert.equal((r.owner.opaque as { position: Float32Array }).position.length, 0);
});
test('held while the models read the room, then freed', async () => { const r = room(); r.hold(true); await r.draw('position', 'normal', 'color', 'uv', 'index'); assert.deepEqual(r.sizes(), FULL); r.hold(false); await r.draw(); assert.deepEqual(r.sizes(), NONE); });
test('it does not ask for ever', async () => { const r = room(), first = r.m.onAfterRender; for (let i = 0; i <= ASK; i++) await r.draw('position', 'index'); assert.notEqual(r.m.onAfterRender, first); assert.deepEqual(r.sizes(), FULL); });
