import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Physics } from '../src/physics/Physics';
import RAPIER from '../src/shared/rapier';
import { GROUPS } from '../src/shared/physicsGroups';
import { PlayerController } from '../src/player/PlayerController';
import type { Input } from '../src/input/Input';
import { heightAt, setTerrainData } from '../src/shared/terrain';
import { heroBaseY } from '../src/world/heroBase';
import { HERO_BUILDINGS } from '../src/world/exteriors/buildings';
import { STOOPS } from '../src/world/exteriors/chelsea/side';
import { STOOP_CIRCLES, stoopBoxes, stoopClimbs } from '../src/world/exteriors/chelsea/stoops';

// The side streets' stoops stand up to 1.9 m on the walk: solid for people and cars, and the player climbs them to the door and comes down again.
setTerrainData(new Uint8Array(fs.readFileSync('public/data/terrain.bin')).buffer as ArrayBuffer);
const still = { move: { x: 0, y: 0 }, isHeld: () => false, pressed: () => false } as unknown as Input;

test('every stoop has its boxes and circles, and none reaches into the roadway', () => {
  assert.ok(STOOPS.length > 100, `${STOOPS.length} stoops`); const live = STOOPS.filter((s) => HERO_BUILDINGS[s.spec]).length; assert.ok(live > 100, `${live} built`); assert.equal(STOOP_CIRCLES.length, live * 2); assert.equal(stoopBoxes().length, live * 6);
  for (const s of STOOPS) { const out = s.land + (s.steps - 1) * s.tread; assert.ok(out < 2, `${s.spec}: ${out} m`); assert.ok(Math.abs(Math.hypot(s.tx, s.tz) - 1) < 1e-6); }
});

test('the player walks up a stoop to the door and down again; from the side he is stopped', async () => {
  let climbed = 0, worst = '';
  for (const s of STOOPS.filter((_, i) => i % 5 === 0)) {
    const ph = await Physics.create(), oy = heroBaseY(HERO_BUILDINGS[s.spec]), at = (d: number, c = 0): [number, number] => [s.x + s.tx * c - s.tz * d, s.z + s.tz * c + s.tx * d], out = s.land + (s.steps - 1) * s.tread, g = at(out + 1), y0 = heightAt(g[0], g[1]) + 0.15;
    ph.world.createCollider(RAPIER.ColliderDesc.cuboid(12, 0.5, 12).setTranslation(s.x, y0 - 0.5, s.z).setCollisionGroups(GROUPS.world)); ph.addFixedBoxes(stoopBoxes().filter((b) => Math.hypot(b.x - s.x, b.z - s.z) < 3)); ph.sync(s.x, s.z, 200); ph.world.step();
    const p = new PlayerController(ph, g[0], y0 + 0.02, g[1], 0); p.active = true; const run = (pts: [number, number][]) => { p.guideTo(pts.map(([x, z]) => ({ x, z })), 5); for (let k = 0; k < 300 && p.guided; k++) { p.fixedUpdate(1 / 60, still, 0, false); ph.world.step(); } };
    run([at(0.35)]); if (Math.abs(p.pos.y - (oy + s.rise)) < 0.12) climbed++; else worst = `${s.spec}: feet at ${(p.pos.y - oy).toFixed(2)}, landing at ${s.rise}`;
    run([at(out + 1)]); assert.ok(Math.abs(p.pos.y - y0) < 0.12, `${s.spec}: down again, ${(p.pos.y - y0).toFixed(2)} over the walk`);
    const q = at(0.6, 2.4); p.teleport(q[0], y0 + 0.02, q[1]); run([at(0.6, -2.4)]); const c = (p.pos.x - s.x) * s.tx + (p.pos.z - s.z) * s.tz; assert.ok(c > s.half, `${s.spec}: walked into its side, ${c.toFixed(2)} from the middle`);
  }
  const n = STOOPS.filter((_, i) => i % 5 === 0).length; assert.equal(climbed, n, `${climbed} of ${n} climbed; ${worst}`);
});

test('the game itself hands the stoops to the physics, the walkers and the street dressing', () => {
  const main = fs.readFileSync('src/main.ts', 'utf8');
  assert.match(main, /physics\.addFixedBoxes\(stoopBoxes\(\)\)/); assert.match(main, /sim\.setObstacles\(\[[^\n]*\.\.\.STOOP_CIRCLES/); assert.match(main, /world\.dressStreets\([^\n]*\.\.\.STOOP_CIRCLES/);
});

test('the climbing list: foot on the walk, landing on the top box', () => {
  const boxes = stoopBoxes(), climbs = stoopClimbs(); assert.equal(climbs.length * 6, boxes.length);
  climbs.forEach((c, i) => { const top = boxes[i * 6]; assert.ok(Math.abs(top.y + top.hy - c.landing[1]) < 0.01 && Math.hypot(top.x - c.landing[0], top.z - c.landing[2]) < 0.2, `${c.id}`); const run = Math.hypot(c.foot[0] - c.landing[0], c.foot[1] - c.landing[2]); assert.ok(run > 1.3 && run < 2.2, `${c.id}: ${run}`); });
});
