import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { buildLampPole, buildPedSignal, buildSignPole, buildVehicleSignal, HEAD_OUT, HEAD_Y, LENS_R, LENS_Y, LENS_Z, PANEL_W, PANEL_H, PANEL_Y, PANEL_Z, type PoleStep, type PoleSteps } from '../src/world/streets/poleKit';
import { PoleSet, POLE_HOLD, POLE_MID, POLE_NEAR, poleMatrices } from '../src/world/streets/poleSet';
import { pedWordMask } from '../src/world/streets/pedWords';
import { buildStreetLights, lampsOf, updateStreetLightShadows } from '../src/world/StreetLights';
import { SignalHeads } from '../src/world/SignalHeads';
import { poleObstacles } from '../src/world/streets/poleObstacles';
import type { SignalHead } from '../src/sim';

const MODELS: Record<string, { geo: PoleSteps; near: number; top: number }> = {
  lamp: { geo: buildLampPole(), near: 2500, top: 8.7 }, signal: { geo: buildVehicleSignal(), near: 1200, top: 4.45 },
  ped: { geo: buildPedSignal(), near: 600, top: 2.955 }, sign: { geo: buildSignPole(), near: 600, top: 3.36 },
};
const STEPS: PoleStep[] = ['near', 'mid', 'far'];
const tris = (g: THREE.BufferGeometry) => g.index!.count / 3;
const vec = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, i: number) => new THREE.Vector3().fromBufferAttribute(a, i);

for (const [name, m] of Object.entries(MODELS)) {
  test(`${name}: triangle budgets, one material's attributes`, () => {
    const limit = { near: m.near, mid: 300, far: 40 };
    for (const s of STEPS) {
      assert.ok(tris(m.geo[s]) <= limit[s], `${s}: ${tris(m.geo[s])} > ${limit[s]}`);
      assert.deepEqual(Object.keys(m.geo[s].attributes).sort(), ['color', 'normal', 'position']);
    }
    console.log(`${name}: ${STEPS.map((s) => tris(m.geo[s])).join(' / ')} triangles`);
  });
  test(`${name}: stands on y = 0, the steps share one outline`, () => {
    const near = m.geo.near.boundingBox!;
    for (const s of STEPS) {
      const b = m.geo[s].boundingBox!;
      assert.ok(Math.abs(b.min.y) < 1e-6, `${s} foot at ${b.min.y}`);
      assert.ok(Math.abs(b.max.y - m.top) < (name === 'sign' ? 0.22 : 0.1), `${s} top at ${b.max.y}`);
      assert.ok(Math.abs(b.min.z - near.min.z) < (name === 'sign' ? 0.5 : 0.08), `${s} reach ${b.min.z} against ${near.min.z}`);
    }
  });
  test(`${name}: no NaN, no empty or inverted triangles`, () => {
    for (const s of STEPS) {
      const g = m.geo[s], p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color, I = g.index!;
      for (const a of [p, n, c]) for (const v of a.array) assert.ok(Number.isFinite(v));
      for (const v of c.array) assert.ok(v >= 0 && v <= 1);
      for (let i = 0; i < n.count; i++) assert.ok(Math.abs(vec(n, i).length() - 1) < 1e-4, `${s} normal ${i}`);
      for (let t = 0; t < I.count; t += 3) {
        const [a, b, d] = [I.getX(t), I.getX(t + 1), I.getX(t + 2)], A = vec(p, a), k = vec(p, b).sub(A).cross(vec(p, d).sub(A));
        assert.ok(k.length() > 1e-9, `${s} triangle ${t / 3} is empty`);
        assert.ok(k.normalize().dot(vec(n, a).add(vec(n, b)).add(vec(n, d))) > 0, `${s} triangle ${t / 3} is inverted`);
      }
    }
  });
}

/** nearest hit distance of a ray on the front faces */
function hit(g: THREE.BufferGeometry, from: THREE.Vector3, dir: THREE.Vector3) {
  const r = new THREE.Raycaster(from, dir.normalize()), h = r.intersectObject(new THREE.Mesh(g, new THREE.MeshBasicMaterial()));
  return h.length ? h[0].distance : Infinity;
}
test('lamp: the bowl hangs where the light is, nothing covers it from below', () => {
  assert.equal(HEAD_Y, 8.38); assert.equal(HEAD_OUT, 2.45);
  const [l] = lampsOf([{ x: 10, y: 2, z: 20, yaw: 0, sodium: false }]);
  assert.deepEqual([l.x, +l.y.toFixed(4), +l.z.toFixed(4)], [10, 10.38, 17.55]);
  for (const s of STEPS) {
    const g = MODELS.lamp.geo[s], up = new THREE.Vector3(0, 1, 0);
    // the bowl is a half ellipsoid with its rim at HEAD_Y + 0.1 and its lowest point at HEAD_Y - 0.01
    for (const [x, z] of [[0, 0], [0.1, 0], [-0.1, 0.1], [0, 0.25], [0, -0.25]]) {
      const y = hit(g, new THREE.Vector3(x, 7, -HEAD_OUT + z), up.clone()) + 7;
      const bowl = HEAD_Y + 0.1 - 0.11 * Math.sqrt(Math.max(0, 1 - (x / 0.165) ** 2 - (z / 0.36) ** 2));
      assert.ok(y > bowl + 0.001, `${s} housing at ${y} under the bowl ${bowl} (${x}, ${z})`);
      assert.ok(y < HEAD_Y + 0.2, `${s} housing sits on the bowl, found ${y}`);
    }
  }
});
test('signals: every lens and panel is in view from the front', () => {
  const fwd = new THREE.Vector3(0, 0, 1);
  for (const s of STEPS) {
    for (const y of LENS_Y) for (const [u, v] of [[0, 0], [0.7, 0], [-0.7, 0], [0, 0.8], [0, -0.8]]) {
      const d = hit(MODELS.signal.geo[s], new THREE.Vector3(u * LENS_R, y + v * LENS_R, -5), fwd.clone()) - 5;
      assert.ok(d > LENS_Z, `${s} lens ${y} covered at ${d}`);
    }
    for (const y of PANEL_Y) for (const [u, v] of [[0.03, 0.03], [0.4, 0.4], [-0.4, -0.4]]) {
      const d = hit(MODELS.ped.geo[s], new THREE.Vector3(u * PANEL_W, y + v * PANEL_H, -5), fwd.clone()) - 5;
      assert.ok(d > PANEL_Z, `${s} panel ${y} covered at ${d}`);
    }
  }
});
test('the pedestrian words: ink in both halves, a clear border', () => {
  const { data, width: W, height: H } = pedWordMask();
  const ink = (y0: number, y1: number) => { let n = 0; for (let i = y0 * W; i < y1 * W; i++) n += data[i] / 255; return n / ((y1 - y0) * W); };
  assert.ok(ink(0, H / 2) > 0.15 && ink(H / 2, H) > 0.25);
  for (let y = 0; y < H; y++) assert.ok(!data[y * W] && !data[y * W + W - 1]);
});

const street = (n: number) => Array.from({ length: n }, (_, i) => ({ x: 0, y: 0, z: i * 10, yaw: 0 }));
test('pole set: every pole drawn exactly once, in the step for its distance, at any camera path', () => {
  const poles = street(300), M = poleMatrices(poles), set = new PoleSet('test', MODELS.lamp.geo, M), cam = new THREE.Vector3(0, 4, 0);
  for (const z of [0, 3, 12, 500, 517, 480, 2990, 100000, 40]) {
    cam.z = z; set.update(cam, 1, 200);
    const seen = new Set<number>();
    for (const [k, s] of STEPS.entries()) {
      const mesh = set.root.children[k] as THREE.InstancedMesh, m = new THREE.Matrix4(); assert.equal(mesh.name, `test:${s}`);
      if (!mesh.visible) continue;
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, m); const pz = m.elements[14], d = Math.abs(pz - z); assert.ok(!seen.has(pz)); seen.add(pz);
        if (d < POLE_NEAR) assert.equal(s, 'near'); else if (d > POLE_NEAR + POLE_HOLD && d < POLE_MID) assert.equal(s, 'mid'); else if (d > POLE_MID + POLE_HOLD) assert.equal(s, 'far');
      }
    }
    assert.equal(seen.size, 300);
    const c = set.counts(); assert.equal(c.casting, c.near + c.mid); assert.equal(set.caster.geometry.index!.count, MODELS.lamp.geo.mid.index!.count);
  }
  set.update(cam, 1, 0); assert.equal(set.counts().casting, 0); assert.equal(set.caster.visible, false);
});
test('pole set: a standing camera uploads nothing; a crowd of poles overflows into the next step', () => {
  const set = new PoleSet('test', MODELS.sign.geo, poleMatrices(street(50))), cam = new THREE.Vector3(0, 4, 0);
  set.update(cam, 1); const v = (set.root.children as THREE.InstancedMesh[]).map((m) => m.instanceMatrix.version);
  for (let i = 0; i < 100; i++) set.update(cam, 0.1);
  cam.z = -0.6; set.update(cam, 1); // a step back, no pole past an edge
  assert.deepEqual((set.root.children as THREE.InstancedMesh[]).map((m) => m.instanceMatrix.version), v);
  const many = new PoleSet('many', MODELS.sign.geo, poleMatrices(Array.from({ length: 900 }, () => ({ x: 0, y: 0, z: 1, yaw: 0 }))));
  many.update(cam, 1); const c = many.counts(); assert.equal(c.near + c.mid + c.far, 900); assert.equal(c.near, 96); assert.equal(c.mid, 768);
});
test('street lights and signal heads: draws and shared material', () => {
  const g = buildStreetLights([{ n: 'Test Avenue', w: 20, p: [0, 0, 0, 400] }] as never);
  updateStreetLightShadows(g, new THREE.Vector3(0, 2, 0));
  const meshes = (o: THREE.Object3D) => { const a: THREE.InstancedMesh[] = []; o.traverse((c) => { if ((c as THREE.InstancedMesh).isInstancedMesh) a.push(c as THREE.InstancedMesh); }); return a; };
  assert.equal(meshes(g).length, 7); // three steps, the caster, plain bowls, the few round ones near the camera, glare
  assert.equal(g.userData.lamps.length, g.userData.count); assert.equal(g.userData.poleCells.length, 1);
  const heads = [{ index: 0, kind: 'vehicle', x: 0, z: 0, altX: 9, altZ: 0, faceYaw: 0 }, { index: 1, kind: 'ped', x: 2, z: 0, faceYaw: 0 }] as unknown as SignalHead[];
  const s = new SignalHeads(heads); s.update(0.016, Uint8Array.from([3, 6]), new THREE.Vector3());
  const all = meshes(s.root); assert.equal(all.length, 10);
  assert.deepEqual([...(all.find((m) => m.name === 'signalLens')!.geometry.attributes.sigState.array)], [3, 3]);
  assert.deepEqual([...(all.find((m) => m.name === 'pedPanel')!.geometry.attributes.sigState.array)], [6]);
  assert.equal(new Set([...meshes(g), ...all].filter((m) => /:(near|mid|far)$/.test(m.name)).map((m) => m.material)).size, 1);
});
test('lamp and sign poles are obstacles for the sim, 0.15 m each', () => {
  assert.deepEqual(poleObstacles([{ x: 1, z: 2 }], [{ x: 3, z: 4 }]), [{ x: 1, z: 2, r: 0.15 }, { x: 3, z: 4, r: 0.15 }]);
});

test('poles past the end distance are not drawn, come back when the camera does, and none is drawn twice', () => {
  const poles = street(300), M = poleMatrices(poles), set = new PoleSet('end', MODELS.lamp.geo, M, 200), cam = new THREE.Vector3();
  for (const x of [0, 150, 900, 5000, 150, 0]) {
    cam.set(x, 4, 0); set.update(cam, 1); const c = set.counts(), near = poles.filter((p) => Math.hypot(p.x - x, p.y, p.z) < 200).length;
    assert.ok(Math.abs(c.near + c.mid + c.far - near) <= 2, `${x} m: ${JSON.stringify(c)} against ${near}`);
  }
  set.dispose();
});

test('the long signal arm: its head hangs at the end, high enough for a truck, on the chosen side', async () => {
  const { ARM_OUT, ARM_UP, buildSignalArm, darkHeads, LENS_Y } = await import('../src/world/streets/poleKit');
  for (const side of [1, -1] as const) for (const g of Object.values(buildSignalArm(side))) {
    const p = g.attributes.position; let out = 0, low = 9, top = 0; for (let i = 0; i < p.count; i++) { assert.ok(Number.isFinite(p.getX(i) + p.getY(i) + p.getZ(i))); out = Math.max(out, p.getX(i) * side); top = Math.max(top, p.getY(i)); if (p.getX(i) * side > ARM_OUT - 1) low = Math.min(low, p.getY(i)); }
    assert.ok(out > ARM_OUT && out < ARM_OUT + 0.4, `${out}`); assert.ok(low > 4.4, `${low} m over the road`); assert.ok(top > 6.7 && top < 6.9); assert.ok(g.index!.count / 3 < 2600, `${g.index!.count / 3}`);
  }
  assert.ok(LENS_Y[0] + ARM_UP < 5.6); assert.ok(darkHeads(-31, -19) && !darkHeads(-330, -900));
});
