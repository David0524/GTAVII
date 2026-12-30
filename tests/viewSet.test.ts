import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { ViewSet, perPass, setCounts } from '../src/vegetation/view';

const cam = (yaw: number, x = 0, pitch = 0) => { const c = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 2000); c.position.set(x, 1.65, 0); c.rotation.set(pitch, yaw, 0, 'YXZ'); c.updateMatrixWorld(true); return c; };
const DEG = Math.PI / 180;

test('nothing a covered camera can see is left out', () => {
  let seen = 0, total = 0;
  for (let k = 0; k < 60; k++) {
    const yaw = k * 0.7, pitch = ((k % 9) - 4) * 0.15, view = new ViewSet(); view.aim(cam(yaw, 0, pitch));
    for (const [dy, dp, dx] of [[0, 0, 0], [9, 8, 1.5], [-9, 8, -2], [12, 0, 2.4], [0, -12, 0]]) {
      const c = cam(yaw + dy * DEG, dx, pitch + dp * DEG); if (!view.covers(c)) continue;
      const f = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse.copy(c.matrixWorld).invert()));
      for (let i = 0; i < 200; i++) {
        const a = i * 2.399, d = 1 + (i % 50) * 3, p = new THREE.Vector3(Math.cos(a) * d, (i % 7) * 2, Math.sin(a) * d), r = 0.5 + (i % 5);
        total++; if (!view.sees(p.x, p.y, p.z, r)) continue; seen++;
      }
      for (let i = 0; i < 200; i++) {
        const a = i * 2.399, d = 1 + (i % 50) * 3, p = new THREE.Vector3(Math.cos(a) * d, (i % 7) * 2, Math.sin(a) * d), r = 0.5 + (i % 5);
        if (f.intersectsSphere(new THREE.Sphere(p, r))) assert.ok(view.sees(p.x, p.y, p.z, r), `yaw ${yaw} + ${dy}, pitch + ${dp}: (${p.toArray()}) r ${r}`);
      }
    }
  }
  assert.ok(seen < total * 0.7, `it does cull (${seen} of ${total} kept)`);
});

test('a turned, moved or flat camera is not covered, and then everything is drawn', () => {
  const view = new ViewSet(), im = new THREE.InstancedMesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial(), 10);
  view.aim(cam(0)); perPass(im, view); setCounts(im, 3, 8, 2);
  const main = (c: THREE.Camera) => { (im.onBeforeRender as any)(null, null, c); return im.count; };
  assert.equal(main(cam(0)), 3); assert.equal(main(cam(1)), 8); assert.equal(main(cam(0, 5)), 8); assert.equal(main(new THREE.OrthographicCamera()), 8);
  const shadow = (w: number) => { const s = new THREE.OrthographicCamera(-w, w, w, -w); (im.onBeforeShadow as any)(null, null, null, s); const n = im.count; (im.onBeforeRender as any)(null, null, cam(0)); assert.equal(im.count, n, 'the main pass hook leaves a shadow pass alone'); (im.onAfterShadow as any)(); return n; };
  assert.equal(shadow(100), 8); assert.equal(shadow(265), 2); assert.equal(shadow(100), 8); assert.equal(main(cam(0)), 3);
});
