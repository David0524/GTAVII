import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { installRecordedDraws } from '../src/render/recordedDraws';

/** The lane's scene walk must fill three's lists exactly as three's own walk does: same objects, order values and depths. */
test('scene walk with kept bounds equals the standard drawing pipeline', () => {
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = (n: number) => Math.floor(rnd() * n);
  type Row = [number, number, number, number, number];
  const list = () => { const rows: Row[] = []; const l = { opaque: [] as object[], transparent: [] as object[], rows, begin() { /* */ }, finish() { /* */ }, pushLight() { /* */ },
    push(o: THREE.Object3D, _g: unknown, m: THREE.Material, order: number, z: number) { rows.push([o.id, m.id, order, o.renderOrder, z]); (m.transparent ? l.transparent : l.opaque).push({}); } }; return l; };
  const scene = new THREE.Scene(), all: THREE.Object3D[] = [], mats = [new THREE.MeshBasicMaterial(), new THREE.MeshBasicMaterial({ transparent: true }), new THREE.MeshBasicMaterial({ visible: false })];
  const R = { backend: { beginRender() { /* */ } }, drawingPipeline: null as unknown, info: { frame: 0 }, sortObjects: true, _currentRenderContext: {} };
  const D = installRecordedDraws(R, { on: true, drawn: null } as never), lane = R.drawingPipeline as InstanceType<typeof THREE.StandardDrawingPipeline>, std = new THREE.StandardDrawingPipeline();
  for (const p of [lane, std]) p.renderer = R as never; void D;
  const geos = [new THREE.BoxGeometry(1, 2, 1), new THREE.SphereGeometry(0.7), new THREE.PlaneGeometry(3, 1).translate(2, 0, 0)];
  const cam = new THREE.PerspectiveCamera(60, 1.7, 0.1, 60); let total = 0, culled = 0;
  for (let step = 0; step < 900; step++) {
    const k = pick(14), o = all[pick(Math.max(1, all.length))];
    if (k < 4 && all.length < 220) {
      const g = geos[pick(3)], m = mats[pick(8) < 6 ? 0 : pick(3)], kind = pick(8);
      const c: THREE.Object3D = kind === 0 ? new THREE.Group() : kind === 1 ? new THREE.InstancedMesh(g, m, 3) : kind === 2 ? new THREE.Mesh(g, [m]) : new THREE.Mesh(g, m);
      if (c instanceof THREE.InstancedMesh) for (let i = 0; i < 3; i++) c.setMatrixAt(i, new THREE.Matrix4().makeTranslation(rnd() * 5, 0, 0));
      if (kind === 0) c.renderOrder = pick(3); if (kind === 5) c.frustumCulled = false;
      c.position.set(rnd() * 80 - 40, rnd() * 10 - 5, rnd() * 80 - 40); c.scale.setScalar(0.3 + rnd() * 2);
      (o && pick(3) === 0 ? o : scene).add(c); all.push(c);
    } else if (o) {
      if (k < 6) o.position.x += rnd() * 4 - 2; else if (k === 6) o.rotation.set(rnd(), rnd(), 0); else if (k === 7) o.visible = !o.visible;
      else if (k === 8) o.renderOrder = pick(3); else if (k === 9 && o instanceof THREE.Mesh) o.geometry = geos[pick(3)]; else if (k === 10) o.layers.set(pick(5) ? 0 : 3);
      else if (k === 11 && o instanceof THREE.InstancedMesh) { o.setMatrixAt(0, new THREE.Matrix4().makeTranslation(rnd() * 20, 0, 0)); o.computeBoundingSphere(); }
      else if (k === 12) { const g = geos[pick(3)]; g.boundingSphere = null; } else if (k === 13) o.frustumCulled = !o.frustumCulled;
    }
    cam.position.set(rnd() * 20 - 10, 2, rnd() * 20 - 10); cam.rotation.y = rnd() * 6; cam.updateMatrixWorld(true);
    scene.updateMatrixWorld(); const out = [lane, std].map((p) => { const l = list(); p.begin(cam, {} as never); p.beginRenderList(l as never); p.project(scene, cam, 0, l as never, null as never); return l.rows; });
    const key = (r: Row) => r.slice(0, 3).join(); // three sorts afterwards, ties by id: the filling order does not matter
    for (const r of out) r.sort((x, y) => (key(x) < key(y) ? -1 : 1));
    assert.deepEqual(out[0], out[1], `step ${step}`); total += out[1].length; culled += all.length - out[1].length;
  }
  assert.ok(total > 5000 && culled > 5000, `both drawn and culled objects were tested (${total}, ${culled})`);
});
