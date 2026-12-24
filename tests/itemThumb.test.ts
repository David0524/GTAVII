import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { itemModel } from '../src/render/itemModels';
import { thumbDirection, thumbDistance } from '../src/render/itemThumb';

/** UI's item cards: every item fills the card (≥55% of it) without being cut off, at every turntable angle */
test('item thumbnails frame every item inside the card, long or tiny', () => {
  for (const id of ['weapon.rifle', 'weapon.bat', 'weapon.snub', 'item.crowbar', 'fruit.apple', 'item.postcard']) {
    const item = itemModel(id); item.getObjectByName('contactShadow')?.removeFromParent();
    const box = new THREE.Box3().setFromObject(item), c = box.getCenter(new THREE.Vector3());
    for (const angle of [0, Math.PI / 2, Math.PI, 4]) {
      const dir = thumbDirection(angle), cam = new THREE.PerspectiveCamera(24, 1, 0.001, 100);
      cam.position.copy(c).addScaledVector(dir, thumbDistance(box, c, dir, cam.fov)); cam.lookAt(c); cam.updateMatrixWorld();
      let ext = 0;
      const p = new THREE.Vector3();
      for (let i = 0; i < 8; i++) {
        p.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).project(cam);
        ext = Math.max(ext, Math.abs(p.x), Math.abs(p.y));
      }
      assert.ok(ext <= 0.881, `${id} @${angle}: inside the card (${ext.toFixed(3)})`);
      assert.ok(ext >= 0.55, `${id} @${angle}: fills the card (${ext.toFixed(3)})`);
    }
  }
});
