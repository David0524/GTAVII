import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { CarInstances, shareCorners } from '../src/vehicles/carInstances';

const make = () => new CarInstances(new THREE.BoxGeometry(2, 1, 5), new THREE.MeshBasicNodeMaterial(), 400, [['instPaint', 4], ['instFade', 1]]);
const data = (m: CarInstances) => (m.value('instAt') as unknown as { data: THREE.InstancedInterleavedBuffer }).data;

test('a car copy keeps its place, last place and values in one buffer', () => {
  const m = make();
  m.place(2, 10, 0.1, -4, 1.5, [9, 0.1, -4, 1.4]); m.value('instPaint').setXYZ(2, 0.5, 0.25, 1); m.value('instFade').setX(2, -1);
  const at = m.value('instAt'), was = m.value('instWas');
  assert.deepEqual([at.getX(2), at.getZ(2), at.getW(2), was.getX(2), +was.getW(2).toFixed(3)], [10, -4, 1.5, 9, 1.4]);
  assert.equal(m.value('instFade').getX(2), -1); assert.equal(m.value('instPaint').getY(2), 0.25);
  m.place(1, 3, 0, 3, 0); assert.equal(m.value('instWas').getX(1), 3, 'a still car was where it is');
});
test('only the cars in use are uploaded, and only when shown again', () => {
  const m = make(); assert.equal(m.visible, false);
  m.show(3);
  assert.equal((m.geometry as THREE.InstancedBufferGeometry).instanceCount, 3); assert.equal(m.count, 1);
  assert.deepEqual(data(m).updateRanges, [{ start: 0, count: 3 * 13 }]);
  assert.notEqual(data(m).usage, THREE.DynamicDrawUsage, 'three uploads a dynamic buffer at every draw');
  const v = data(m).version; m.show(0); assert.equal(m.visible, false); assert.equal(data(m).version, v);
});
test('shared corners draw the same triangles', () => {
  const g = new THREE.BoxGeometry(2, 1, 5, 3, 2, 4).toNonIndexed(), n = g.getAttribute('position').count;
  const s = shareCorners(g), ix = s.index!;
  assert.equal(ix.count, n); assert.ok(s.getAttribute('position').count < n / 2);
  for (const k of ['position', 'normal', 'uv']) {
    const a = g.getAttribute(k), b = s.getAttribute(k);
    for (let i = 0; i < n; i++) for (let c = 0; c < a.itemSize; c++) assert.equal(b.getComponent(ix.getX(i), c), a.getComponent(i, c) + 0);
  }
});
test('without a worker a truck side is painted on the page', async () => {
  const { sideReady, takeSide } = await import('../src/vehicles/sidePaint');
  assert.equal(sideReady('boxSide', 3, false), true, 'no worker here: painted on the spot'); assert.equal(takeSide('boxSide', 3, false), null);
});
test('the headlight pool has no line down the middle', async () => {
  const { headPoolTexture } = await import('../src/vehicles/lighting');
  const im = headPoolTexture().image as { data: Uint8Array; width: number; height: number };
  let worst = 0; for (let j = 0; j < im.height; j++) for (let i = 1; i < im.width; i++) worst = Math.max(worst, Math.abs(im.data[(j * im.width + i) * 4] - im.data[(j * im.width + i - 1) * 4]));
  assert.ok(worst < 26, `a step of ${worst} of 255 between neighbors`);
});
test('a ducking driver rides on the heading in whole turns', async () => {
  const { headingWith } = await import('../src/vehicles/carInstances');
  for (const yaw of [-3, 0, 2.5, 9, -20]) for (const k of [0, 0.25, 1]) {
    const w = Math.fround(headingWith(yaw, k));
    assert.ok(Math.abs(Math.sin(w) - Math.sin(yaw)) < 1e-4 && Math.abs(Math.cos(w) - Math.cos(yaw)) < 1e-4);
    if (k) assert.equal(Math.floor(w / (Math.PI * 2) + 0.5), Math.round(k * 16));
  }
});
