/** The camera stays on his side of shop glass, and nothing but the camera meets it; newsstands are solid (playtest). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three/webgpu';
import RAPIER from '@dimforge/rapier3d-compat';
import { Physics } from '../src/physics/Physics';
import { G, GROUPS, groups } from '../src/shared/physicsGroups';
import { ThirdPersonCamera } from '../src/camera/ThirdPersonCamera';
import { PlayerController } from '../src/player/PlayerController';
import { camPanes, frontPanes } from '../src/interiors/runtime/camGlass';
import { newsstandBoxes } from '../src/world/newsstandBoxes';

/** an upright pane across x at z, from y 0.5 to 2.5, and a low glass counter front at z - 2 */
const quad = (z: number, y0: number, y1: number) => [-4, y0, z, 4, y0, z, 4, y1, z, -4, y1, z];
const mesh = { position: new Float32Array([...quad(0, 0.5, 2.5), ...quad(-2, 0.5, 1.1)]), index: new Uint32Array([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]) };

test('panes: the tall window counts, a counter front and lying glass do not', () => {
  assert.equal(camPanes([mesh, null, undefined]).length, 2 * 9);
  assert.equal(camPanes([{ position: new Float32Array([0, 1, 0, 3, 1, 0, 0, 1, 3]), index: new Uint32Array([0, 1, 2]) }]).length, 0);
});

test('inside a shop the lens stays inside; rays and the walker pass the pane as before', async () => {
  const ph = await Physics.create(), v = camPanes([mesh]);
  ph.world.createCollider(RAPIER.ColliderDesc.cuboid(20, 0.5, 20).setTranslation(0, -0.5, 0).setCollisionGroups(GROUPS.world));
  ph.world.createCollider(RAPIER.ColliderDesc.trimesh(v, Uint32Array.from({ length: v.length / 3 }, (_, k) => k)).setCollisionGroups(GROUPS.glass));
  ph.world.step();
  const cam = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 100), c = new ThirdPersonCamera(cam, null, ph);
  c.tune.swing = false; const feet = { x: 0, y: 0, z: -1.5 };
  c.snap(feet, 0); // he looks into the shop (-z), the street is behind him
  for (let i = 0; i < 120; i++) { c.update(1 / 60, feet); assert.ok(cam.position.z < 0, `frame ${i}: the lens at z ${cam.position.z.toFixed(2)}, past the glass`); }
  assert.equal(ph.ray(0, 1.5, -1.5, 0, 0, 1, 5), null, 'a line of sight goes through');  assert.ok(ph.look(0, 1.5, -1.5, 0, 0, 1, 5) !== null, 'and the lens of a talk does not');
  const p = new PlayerController(ph, 0, 0, 1, 0); p.active = true; const still = { move: { x: 0, y: 1 }, isHeld: () => false, pressed: () => false } as never;
  for (let i = 0; i < 90; i++) { p.fixedUpdate(1 / 60, still, 0, false); ph.world.step(); }
  assert.ok(p.pos.z < -0.5, `he walks through where a door would stand open (z ${p.pos.z.toFixed(2)})`);
});

test('every newsstand is solid at head height, wherever it faces', async () => {
  const d = JSON.parse(fs.readFileSync('public/data/furniture.json', 'utf8')), items = (Array.isArray(d) ? d : d.items) as [string, number, number, number][];
  const ph = await Physics.create(); ph.addStatic(newsstandBoxes(items, () => 0)); ph.world.step();
  const stands = items.filter((i) => i[0] === 'newsstand'); assert.ok(stands.length > 50);
  for (const [, x, z] of stands) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const h = ph.ray(x - dx * 4, 1.5, z - dz * 4, dx, 0, dz, 4); assert.ok(h !== null && h < 3.5, `${x},${z}`); }
});

test('a shop front: closed beside and over the door, open in the doorway', async () => {
  const ph = await Physics.create(), v = frontPanes([0, 0, 0, 3.5, 4.6, 5.9], [[1.2, 2.3, 2.1]]);
  ph.world.createCollider(RAPIER.ColliderDesc.trimesh(v, Uint32Array.from({ length: v.length / 3 }, (_, k) => k)).setCollisionGroups(GROUPS.glass)); ph.world.step();
  const hits = (x: number, y: number) => ph.world.castRay(new RAPIER.Ray({ x, y, z: 2 }, { x: 0, y: 0, z: -1 }), 5, true, undefined, groups(G.PLAYER, G.GLASS)) !== null;
  for (const [x, y, want] of [[0.6, 1.6, true], [3, 1.6, true], [1.75, 1.6, false], [1.75, 2.6, true], [0.6, 4, false]] as const) assert.equal(hits(x, y), want, `${x},${y}`);
});
