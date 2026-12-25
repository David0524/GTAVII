/** Walking on stairs (the characters stream's figures): about 1 m/s up a 36 degree flight, a little faster down, no jerk, and a kerb or a gentle hill costs nothing. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '../src/shared/rapier';
import { Physics } from '../src/physics/Physics';
import { PlayerController } from '../src/player/PlayerController';
import { GROUPS } from '../src/shared/physicsGroups';
import type { Input } from '../src/input/Input';

const stick = (my: number, sprint = false) => ({ move: { x: 0, y: my }, isHeld: (a: string) => sprint && a === 'sprint', pressed: () => false } as unknown as Input);
/** flat, then a ramp of `deg` going up towards -z from z = 0, 8 m along the slope, then flat at the top */
async function flight(deg: number, z0: number, back = false) {
  const ph = await Physics.create(), a = deg * Math.PI / 180, L = 8, q = { x: Math.sin(a / 2), y: 0, z: 0, w: Math.cos(a / 2) }, C = (d: RAPIER.ColliderDesc) => ph.world.createCollider(d.setCollisionGroups(GROUPS.world));
  C(RAPIER.ColliderDesc.cuboid(20, 0.5, 20).setTranslation(0, -0.5, 20));
  C(RAPIER.ColliderDesc.cuboid(3, 0.5, L / 2).setTranslation(0, L / 2 * Math.sin(a) - 0.5 * Math.cos(a), -L / 2 * Math.cos(a) - 0.5 * Math.sin(a)).setRotation(q));
  C(RAPIER.ColliderDesc.cuboid(20, 0.5, 20).setTranslation(0, L * Math.sin(a) - 0.5, -L * Math.cos(a) - 20));
  const top = L * Math.sin(a), p = new PlayerController(ph, 0, (back ? top : 0) + 0.05, back ? -L * Math.cos(a) - z0 : z0, 0); p.active = true;
  for (let k = 0; k < 10; k++) { p.fixedUpdate(1 / 60, stick(0), 0, false); ph.world.step(); }
  return { ph, p, top, foot: -L * Math.cos(a) };
}
/** speed over the ground plan (m/s) while on the middle of the flight, and the greatest change between two steps */
async function walk(deg: number, my: number, back = false, sprint = false) {
  const f = await flight(deg, 2.5, back), v: number[] = []; let jerk = 0, was = 0, t = 0;
  for (; t < 1200; t++) { const z = f.p.pos.z; f.p.fixedUpdate(1 / 60, stick(back ? -my : my, sprint), 0, false); f.ph.world.step(); const s = Math.hypot(f.p.vel.x, f.p.vel.z); if (t > 30) jerk = Math.max(jerk, Math.abs(s - was)); was = s; if (z < f.foot * 0.3 && z > f.foot * 0.7) v.push(Math.abs(f.p.pos.z - z) * 60); if (back ? f.p.pos.z > 1 : f.p.pos.z < f.foot - 1) break; }
  assert.ok(t < 1200, `${deg} deg: never got there`); return { v: v.reduce((a, b) => a + b, 0) / v.length, jerk };
}

test('up a flight at about 1 m/s, down a little faster, running in proportion', async () => {
  const up = await walk(36, 0.6), down = await walk(36, 0.6, true), run = await walk(36, 1), flat = await walk(0.01, 0.6);
  console.log(`walk: flat ${flat.v.toFixed(2)}, up ${up.v.toFixed(2)}, down ${down.v.toFixed(2)}; run up ${run.v.toFixed(2)} m/s`);
  assert.ok(flat.v > 1.4 && flat.v < 1.55, `flat ${flat.v}`); assert.ok(up.v >= 0.85 && up.v <= 1.02, `up ${up.v}`); assert.ok(down.v > 1 && down.v <= 1.2, `down ${down.v}`); assert.ok(run.v > 1.8 && run.v < 2.4, `run ${run.v}`);
  for (const w of [up, down, run]) assert.ok(w.jerk < 0.15, `a jolt of ${w.jerk.toFixed(3)} m/s in one step`);
});

test('a gentle hill is walked at the usual pace', async () => { const h = await walk(10, 0.6); assert.ok(h.v > 1.4, `${h.v}`); });

test('a kerb is stepped up at the usual pace', async () => {
  const ph = await Physics.create(); for (const [z, y] of [[20, -0.5], [-20, -0.35]]) ph.world.createCollider(RAPIER.ColliderDesc.cuboid(20, 0.5, 20).setTranslation(0, y, z).setCollisionGroups(GROUPS.world));
  const p = new PlayerController(ph, 0, 0.05, 2, 0); p.active = true; let slow = 1; for (let k = 0; k < 240; k++) { p.fixedUpdate(1 / 60, stick(0.6), 0, false); ph.world.step(); if (k > 40) slow = Math.min(slow, p.pace); }
  assert.ok(p.pos.z < -1, 'over it'); assert.ok(slow > 0.9, `pace fell to ${slow.toFixed(2)}`);
});

test('off a platform onto a track bed without a floor: back on the platform, not up on top of the ground (Herald Square, M23)', async () => {
  const { heightAt } = await import('../src/shared/terrain'); const ph = await Physics.create(), y = heightAt(0, 0) - 6; ph.world.createCollider(RAPIER.ColliderDesc.cuboid(3, 0.5, 3).setTranslation(0, y - 0.5, 0).setCollisionGroups(GROUPS.world)); ph.world.step(); // (known to rays after a step)
  const p = new PlayerController(ph, 0, y + 0.05, 0, 0); p.active = true; let low = 0, high = -1e9; for (let k = 0; k < 900; k++) { p.fixedUpdate(1 / 60, stick(0.6), 0, false); ph.world.step(); low = Math.min(low, p.pos.y - y); high = Math.max(high, p.pos.y - y); }
  assert.ok(low < -0.5, `he never fell (${low.toFixed(2)})`); assert.ok(high < 1, `put up ${high.toFixed(1)} m above the platform`); assert.ok(p.pos.y > y - 12, 'and does not fall for good');
});
