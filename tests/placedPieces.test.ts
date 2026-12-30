import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { PlacedPieces } from '../src/world/streets/placedPieces';
import { WONDER_BUILDERS } from '../src/world/streets/wonderKit';

const mat = new THREE.MeshStandardMaterial(), made = () => new PlacedPieces(WONDER_BUILDERS, async () => mat, 1);
test('a scene puts a piece down and takes it away', async () => {
  const p = made();
  for (const name of p.names) {
    const away = p.place(name, 10, -20, 1); await new Promise((r) => setTimeout(r, 0));
    const g = p.root.children[0]; assert.equal(p.root.children.length, 1); assert.ok(g.children.length > 0, name); assert.ok(g.position.x === 10 && g.position.z === -20 && Number.isFinite(g.position.y));
    away(); away(); assert.equal(p.root.children.length, 0);
  }
});
test('taken away before its paint has loaded, it never appears; two of a kind share their model; an unknown name says what there is', async () => {
  const p = made(); p.place('iceblock', 0, 0)(); await new Promise((r) => setTimeout(r, 0)); assert.equal(p.root.children.length, 0);
  p.place('iceblock', 0, 0); const away = p.place('iceblock', 3, 0); await new Promise((r) => setTimeout(r, 0));
  const [a, b] = p.root.children.map((g) => (g.children[0] as THREE.InstancedMesh).geometry); assert.equal(a, b);
  away(); assert.equal(p.root.children.length, 1); assert.throws(() => p.place('piano', 0, 0), /known: .*iceblock/);
});
