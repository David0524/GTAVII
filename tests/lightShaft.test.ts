import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { lightShaft, shaftTransform, type LightShaftSpec } from '../src/render/lightShaft';

const world = (s: LightShaftSpec) => {
  const { geo, quat, pos } = shaftTransform(s), m = new THREE.Matrix4().compose(pos, quat, new THREE.Vector3(1, 1, 1));
  const p = geo.getAttribute('position'), uvA = geo.getAttribute('uv'), out: { v: THREE.Vector3; u: number }[] = [];
  for (let i = 0; i < p.count; i++) out.push({ v: new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(m), u: uvA.getY(i) });
  return out;
};
const close = (a: number, b: number, e = 1e-5) => assert.ok(Math.abs(a - b) < e, `${a} vs ${b}`);

test('a round beam starts at `from` (uv.y 1) and ends length along dir (uv.y 0), r0 to r1', () => {
  const s: LightShaftSpec = { from: [2, 10, -3], dir: [1, -1, 0], length: 8, r0: 0.5, r1: 1.2, color: [1, 1, 1], density: 0.1 };
  const d = new THREE.Vector3(1, -1, 0).normalize(), from = new THREE.Vector3(2, 10, -3);
  for (const { v, u } of world(s)) {
    const rel = v.clone().sub(from), t = rel.dot(d), r = rel.addScaledVector(d, -t).length();
    close(t, (1 - u) * 8, 1e-4);
    close(r, 0.5 + (1.2 - 0.5) * (1 - u), 1e-4);
  }
});

test('a box beam has the window section, width along `across`', () => {
  const s: LightShaftSpec = { from: [0, 5, 0], dir: [0, -1, 1], length: 6, box: { w: 3, h: 1, across: [1, 0, 0] }, color: [1, 1, 1], density: 0.1 };
  const top = world(s).filter((q) => q.u === 1).map((q) => q.v);
  const xs = top.map((v) => v.x);
  close(Math.max(...xs) - Math.min(...xs), 3, 1e-4);
  const d = new THREE.Vector3(0, -1, 1).normalize(), side = new THREE.Vector3().crossVectors(d, new THREE.Vector3(1, 0, 0));
  const hs = top.map((v) => v.clone().sub(new THREE.Vector3(0, 5, 0)).dot(side));
  close(Math.max(...hs) - Math.min(...hs), 1, 1e-4);
});

test('sun-gated shafts start hidden and show with the gate', () => {
  const sh = lightShaft({ from: [0, 3, 0], dir: [0, -1, 0], length: 3, r0: 0.4, color: [1, 0.9, 0.7], density: 0.05, sunGated: true });
  assert.equal(sh.mesh.visible, false);
  sh.setGate(0.6); assert.equal(sh.mesh.visible, true);
  sh.setGate(0); assert.equal(sh.mesh.visible, false);
  sh.dispose();
});
