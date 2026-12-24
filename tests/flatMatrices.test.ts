import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { installRecordedDraws } from '../src/render/recordedDraws';

/** The lane's flat matrix pass must give three's own world matrices, bit for bit, whatever the tree does. */
test('flat matrix updates equal updateMatrixWorld', () => {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = (n: number) => Math.floor(rnd() * n);
  const make = () => { const root = new THREE.Group(), all: THREE.Object3D[] = [root]; return { root, all }; };
  const a = make(), b = make(), sa = new THREE.Scene(), sb = new THREE.Scene(); sa.add(a.root); sb.add(b.root);
  const fake = { backend: { beginRender() { /* */ } }, drawingPipeline: null, info: { frame: 0 } };
  const D = installRecordedDraws(fake, { on: true, drawn: null } as never); D.add(a.root);
  const both = (f: (t: typeof a) => void) => { const s = seed; f(a); seed = s; f(b); };
  const kinds = [() => new THREE.Group(), () => new THREE.Mesh(), () => new THREE.Object3D(), () => new THREE.PointLight(), () => new THREE.PerspectiveCamera(), () => new THREE.SkinnedMesh()];
  for (let step = 0; step < 1500; step++) {
    both((t) => {
      const k = pick(12), o = t.all[pick(t.all.length)];
      if (k < 3 && t.all.length < 160) { const c = kinds[pick(kinds.length)](); c.position.set(rnd(), rnd(), rnd()); o.add(c); t.all.push(c); }
      else if (k < 6) o.position.x += rnd();
      else if (k === 6) o.rotation.y = rnd();
      else if (k === 7) o.scale.setScalar(0.5 + rnd());
      else if (k === 8) { o.matrixAutoUpdate = !o.matrixAutoUpdate; o.matrix.makeTranslation(rnd(), 0, 0); o.matrixWorldNeedsUpdate = true; }
      else if (k === 9) { const x = o.position.x; o.position.x += 3; o.updateMatrixWorld(true); o.position.x = x; } // moved and put back
      else if (k === 10) { const p = t.all[pick(t.all.length)]; let up: THREE.Object3D | null = p; while (up && up !== o) up = up.parent; if (!up && o !== t.root) p.add(o); } // reparent
      else o.updateWorldMatrix(true, false);
    });
    sa.updateMatrixWorld(); sb.updateMatrixWorld();
    for (let i = 0; i < a.all.length; i++) assert.deepEqual(a.all[i].matrixWorld.elements, b.all[i].matrixWorld.elements, `step ${step}, object ${i} ${a.all[i].type}`);
  }
});
