/** What counts as a fall: off a roof, not down a stair, off a curb, out of a teleport or off a ladder's top (M8, the shaft beside the Arden). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '../src/shared/rapier';
import { Physics } from '../src/physics/Physics';
import { PlayerController } from '../src/player/PlayerController';
import { GROUPS } from '../src/shared/physicsGroups';
import { room } from '../tools/gameplay/walkRoom';
import type { Input } from '../src/input/Input';
import * as THREE from 'three';

const stick = (y: number, sprint = false) => ({ move: { x: 0, y }, isHeld: (a: string) => sprint && a === 'sprint', pressed: () => false } as unknown as Input);
async function stage(boxes: { c: number[]; h: number[]; yaw?: number; pitch?: number }[], at: [number, number, number]) {
  const ph = await Physics.create(); for (const b of boxes) { const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-(b.pitch ?? 0), b.yaw ?? 0, 0, 'YXZ')); ph.world.createCollider(RAPIER.ColliderDesc.cuboid(b.h[0], b.h[1], b.h[2]).setTranslation(b.c[0], b.c[1], b.c[2]).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }).setCollisionGroups(GROUPS.world)); }
  const p = new PlayerController(ph, ...at, 0), falls: number[] = []; p.onFall = (d) => falls.push(+d.toFixed(1)); p.active = true;
  const go = (s: number, i: Input, yaw = 0, jump = false) => { for (let k = 0; k < s * 60; k++) { p.fixedUpdate(1 / 60, i, yaw, jump && k === 0); ph.world.step(); } };
  go(0.4, stick(0)); return { p, falls, go };
}
const GROUND = { c: [0, 99.5, 0], h: [40, 0.5, 40] };

test('off a roof 8 m up it is a fall of 8 m, once; a jump on the spot and a curb are none', async () => {
  const s = await stage([GROUND, { c: [0, 104, 10], h: [5, 4, 10] }], [0, 108.05, 2]); s.go(1.3, stick(0), 0, true); assert.deepEqual(s.falls, []);
  s.go(4, stick(1)); assert.equal(s.falls.length, 1, `${s.falls}, at ${s.p.pos.y}`); assert.ok(Math.abs(s.falls[0] - 8) < 0.3, `${s.falls}`);
  const k = await stage([GROUND, { c: [0, 100.08, 10], h: [5, 0.08, 10] }], [0, 100.2, 2]); k.go(3, stick(1, true)); assert.deepEqual(k.falls, []);
});

test('put somewhere lower, or let go in the air there, he has only fallen from where he was put', async () => {
  const s = await stage([GROUND, { c: [0, 104, 10], h: [5, 4, 10] }], [0, 108.05, 2]); s.p.teleport(0, 100.3, -20); s.go(1, stick(0)); assert.deepEqual(s.falls, []);
});

test('down the story\'s stairs at a run: no fall', async () => {
  for (const id of ['interior.carmen_apartment', 'interior.feld_loft', 'interior.corwin_lobby']) {
    const B = room(id), c = [0, 1].map((f) => B.cells.find((q) => q.name === `fire_stair${f}`)!.box), a = c[0][0] + 0.62, b = c[0][3] - 0.62, y0 = c[0][1], y1 = c[1][1], far = c[0][5] - 0.45, near = c[0][2] + 0.5;
    const s = await stage(B.colliders.map((q) => ({ ...q, c: [q.c[0], q.c[1] + 500, q.c[2]] })), [b, y1 + 500.05, near]);
    for (const [x, z] of [[b, far], [a, far], [a, near]]) for (let k = 0; k < 600 && Math.hypot(s.p.pos.x - x, s.p.pos.z - z) > 0.2; k++) s.go(1 / 60, stick(1, true), Math.atan2(-(x - s.p.pos.x), -(z - s.p.pos.z)));
    assert.ok(Math.abs(s.p.pos.y - 500 - y0) < 0.3, `${id}: down, at ${s.p.pos.y - 500}`); assert.deepEqual(s.falls, [], id);
  }
});
