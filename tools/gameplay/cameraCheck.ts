/**
 * How often the lens is jammed against the player's back in the rooms of the story: the real camera (camera/ThirdPersonCamera) among each room's
 * own colliders, headless. It stands him 1.3 m from the room's places, where one stands to talk to somebody, looks six ways round and lets the
 * camera settle for three seconds. 'Jammed' is an arm under 1.3 m: he fills the picture or is faded out of it. 'For nothing': there are 2.2 clear
 * metres straight behind his head.
 *   run from a tree with the rooms and the content:  node --import tsx tools/gameplay/cameraCheck.ts [the most per cent it may be]
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ringOf } from './ringOf';
import * as THREE from 'three/webgpu';

const W = process.cwd(), imp = (f: string) => import(pathToFileURL(path.join(W, f)).href), read = (f: string) => fs.readFileSync(path.join(W, f), 'utf8');
const { Physics } = await imp('src/physics/Physics.ts'), { ThirdPersonCamera } = await imp('src/camera/ThirdPersonCamera.ts'), { GROUPS } = await imp('src/shared/physicsGroups.ts'), RAPIER = (await import('@dimforge/rapier3d-compat')).default;
const { decodeIndex } = await imp('src/interiors/indexFormat.ts'), { buildInterior } = await imp('src/interiors/build.ts'), { HERO_CHILDREN } = await imp('src/interiors/heroChildren.ts');
interface Box { c: number[]; h: number[]; yaw: number; pitch?: number }
const units = new Map<string, { b: unknown; u: { id: string } }>(); for (const b of decodeIndex(JSON.parse(read('public/data/interiors/index.json')), () => undefined).buildings) for (const u of b.units) units.set(u.id, { b, u });
const said = ['missions', 'side'].flatMap((d) => fs.readdirSync(path.join(W, 'content', d)).filter((f) => f.endsWith('.json')).map((f) => read(`content/${d}/${f}`))).join(' ');
const ids = [...new Set((said.match(/interior\.[a-z0-9_]+/g) ?? []).map((q) => (HERO_CHILDREN as Record<string, string>)[q] ?? q))].filter((q) => units.has(q)).sort();
/** the rooms are put 100 m up: the camera keeps above the street's own height */
const UP = 100; let views = 0, jammed = 0, idle = 0, sum = 0;
for (const id of ids) {
  const e = units.get(id)!, B = buildInterior({ unit: e.u, building: e.b, quality: 'low', ring: ringOf(e.b), street: '', noBake: true }) as { colliders: Box[]; slots: { x: number; y: number; z: number }[] }, ph = await Physics.create();
  for (const c of B.colliders) ph.world.createCollider(RAPIER.ColliderDesc.cuboid(c.h[0], c.h[1], c.h[2]).setTranslation(c.c[0], c.c[1] + UP, c.c[2]).setRotation(new THREE.Quaternion().setFromEuler(new THREE.Euler(-(c.pitch ?? 0), c.yaw, 0, 'YXZ'))).setCollisionGroups(GROUPS.world));
  ph.world.step(); const cam = new ThirdPersonCamera(new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 500), null, ph); let n = 0, j = 0, p = 0;
  const flat = (x: number, y: number, z: number) => [[0, 0], [0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]].every(([u, v]) => { const t = ph.ray(x + u, y + UP + 1.7, z + v, 0, -1, 0, 2.4); return t !== null && Math.abs(1.7 - t) < 0.2; });
  for (const q of B.slots.filter((_, i) => i % Math.max(1, Math.ceil(B.slots.length / 12)) === 0)) for (const a of [0.4, 2.5, 4.6]) {
    const x = q.x + Math.sin(a) * 1.3, z = q.z + Math.cos(a) * 1.3; if (!flat(x, q.y, z)) continue;
    for (let k = 0; k < 6; k++) { const f = { x, y: q.y + UP, z }; cam.snap(f, k * Math.PI / 3); for (let t = 0; t < 90; t++) cam.update(1 / 30, f, { velocity: [0, 0, 0], grounded: true, climbing: false });
      const arm = cam.debug.arm; n++; sum += arm; if (arm < 1.3) { j++; if (ph.ray(f.x, f.y + 1.5, f.z, Math.sin(cam.yaw), 0.05, Math.cos(cam.yaw), 2.2) === null) p++; } }
  }
  views += n; jammed += j; idle += p; if (n) console.log(`${id.padEnd(36)} ${n} views, ${j} jammed, ${p} of them for nothing`); ph.world.free();
}
const share = 100 * jammed / views; console.log(`\n${views} views: ${jammed} jammed (${share.toFixed(1)}%), ${idle} of them for nothing; the arm is ${(sum / views).toFixed(2)} m on average`);
process.exit(process.argv[2] && share > Number(process.argv[2]) ? 1 : 0);
