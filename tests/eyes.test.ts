/**
 * Eyes in close-up (oversight, WS9's face_light board: Teddy's sockets were empty in every cutscene). The gaze must turn the eyes
 * toward its target whichever way the person faces, never further than an eye turns, and the head must carry eyeballs that follow.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { lookAt } from '../src/characters/anim/IK.ts';

function rig(yaw: number) {
  const root = new THREE.Bone(), neck = new THREE.Bone(), head = new THREE.Bone(), eyes = [new THREE.Bone(), new THREE.Bone()];
  root.rotation.y = yaw; root.add(neck); neck.position.y = 1.45; neck.add(head); head.position.y = 0.1;
  eyes.forEach((e, i) => { head.add(e); e.position.set(i ? -0.03 : 0.03, 0.08, 0.08); });
  root.updateMatrixWorld(true); return { root, neck, head, eyes };
}
const fwd = (b: THREE.Object3D) => new THREE.Vector3(0, 0, 1).applyQuaternion(b.getWorldQuaternion(new THREE.Quaternion()));

for (const yaw of [0, 0.8, 1.6, 2.4, 3.1, -1.2]) for (const [off, up] of [[0, 0], [0.5, 0], [-0.9, 0.3], [0.2, -0.4]]) {
  test(`gaze: facing ${yaw}, target ${off} to the side and ${up} up: the eyes point at it and stay in their sockets`, () => {
    const { neck, head, eyes } = rig(yaw), a = yaw + off, t = new THREE.Vector3(Math.sin(a) * 2, 1.63 + up, Math.cos(a) * 2);
    lookAt([{ bone: neck, w: 0.5 }, { bone: head, w: 0.5 }], eyes, head, t, 1);
    for (const e of eyes) {
      const f = fwd(e), socket = f.angleTo(fwd(head)), miss = f.angleTo(t.clone().sub(e.getWorldPosition(new THREE.Vector3())));
      assert.ok(socket < 0.47, `eye turned ${(socket * 57.3).toFixed(0)} degrees in its socket`);
      assert.ok(miss < 0.05, `eye misses its target by ${(miss * 57.3).toFixed(0)} degrees`);
    }
  });
}

test('every drawn head (leads, cast, street pool) carries both eyeballs, bound to the eye joints, in their sockets', async () => {
  const { formatReady } = await import('../src/characters/format.ts'), { HeadLibrary } = await import('../src/characters/heads/rocketbox.ts'), { JOINT_INDEX: JI } = await import('../src/characters/rig.ts'), fs = await import('node:fs');
  THREE.TextureLoader.prototype.loadAsync = (async () => new THREE.Texture()) as never;
  const f0 = globalThis.fetch; globalThis.fetch = (async (u: string) => (fs.existsSync(u) ? new Response(fs.readFileSync(u)) : new Response('', { status: 404 }))) as never;
  try {
    await formatReady(); const lib = await new HeadLibrary('public/characters/rb/').init(), all = (lib as unknown as { index: { id: string }[] }).index; assert.ok(all.length > 60);
    for (const h of all) {
      const a = await lib.load(h.id);
      for (const [j, lm] of [[JI.eye_l, 'LEye'], [JI.eye_r, 'REye']] as const) {
        const c = (a.meta.landmarks as unknown as Record<string, number[]>)[lm]; let n = 0, far = 0;
        for (let v = 0; v < a.kind.length; v++) { let w = 0; for (let k = 0; k < 4; k++) if (a.sj[v * 4 + k] === j) w += a.sw[v * 4 + k]; if (w > 0.9) { n++; far = Math.max(far, Math.hypot(a.pos[v * 3] - c[0], a.pos[v * 3 + 1] - c[1], a.pos[v * 3 + 2] - c[2])); } }
        assert.ok(n >= 60, `${h.id}: ${n} vertices follow ${lm}`); assert.ok(far < 0.022, `${h.id}: ${lm} reaches ${(far * 1000).toFixed(0)} mm from its centre`);
      }
    }
  } finally { globalThis.fetch = f0; }
});
