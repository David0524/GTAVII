// The men of a fight stop the player: run pl17's picture of the stick-up showed the robber's back coming out of Teddy's shirt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '../src/shared/rapier';
import { Physics } from '../src/physics/Physics';
import { PlayerController, BODY_GAP, aroundPeople } from '../src/player/PlayerController';
import { GROUPS } from '../src/shared/physicsGroups';
import { rig } from '../src/gameplay/tests/harness';
import type { Input } from '../src/input/Input';

const stick = (y: number) => ({ move: { x: 0, y }, isHeld: () => false }) as unknown as Input;
const floor = async () => { const ph = await Physics.create(); ph.world.createCollider(RAPIER.ColliderDesc.cuboid(20, 0.5, 20).setTranslation(0, -0.5, 0).setCollisionGroups(GROUPS.world)); ph.world.step(); return ph; };
const near = (p: PlayerController, q: { x: number; z: number }) => Math.hypot(p.pos.x - q.x, p.pos.z - q.z);

test('running straight at a man stops at arm\'s length, from any side', async () => {
  for (const off of [0, 0.1, 0.3]) {
    const ph = await floor(), p = new PlayerController(ph, off, 0.05, 3, 0), man = { x: 0, z: 0 }; p.active = true; p.people = [man]; let least = 9;
    for (let k = 0; k < 180; k++) { p.fixedUpdate(1 / 60, stick(1), 0, false); ph.world.step(); least = Math.min(least, near(p, man)); }
    assert.ok(least > BODY_GAP - 0.03, `${off}: ${least.toFixed(2)} m`);
    if (off === 0.3) assert.ok(p.pos.z < -1, `slides round him: z ${p.pos.z.toFixed(2)}`);
  }
});

test('somebody already inside him is eased apart, never into a wall, and walking away is free', async () => {
  const ph = await floor(), p = new PlayerController(ph, 0.1, 0.05, 0, 0), man = { x: 0, z: 0 }; p.active = true; p.people = [man];
  for (let k = 0; k < 60; k++) { p.fixedUpdate(1 / 60, stick(0), 0, false); ph.world.step(); }
  assert.ok(near(p, man) > BODY_GAP - 0.05, `${near(p, man).toFixed(2)} m`);
  const w = await floor(); w.world.createCollider(RAPIER.ColliderDesc.cuboid(0.2, 2, 5).setTranslation(0.7, 1, 0).setCollisionGroups(GROUPS.world)); w.world.step();
  const q = new PlayerController(w, 0.1, 0.05, 0, 0); q.active = true; q.people = [man]; for (let k = 0; k < 60; k++) { q.fixedUpdate(1 / 60, stick(0), 0, false); w.world.step(); }
  assert.ok(q.pos.x < 0.5, `through the wall: x ${q.pos.x.toFixed(2)}`);
  assert.deepEqual(aroundPeople(0, 0.5, 0, 0.1, [man], 0.025), [0, 0.1]);
});

test('who is in the way: a man on his feet is, one who is down is not', () => {
  const r = rig('char.teddy_arce', { armed: false }); r.g.beginCombatObjective({ id: 'o', mode: 'melee', targets: [{ archetype: 'npc.carrier_muscle', count: 1 }] }, [2, 0, 0]);
  const a = [...r.g.ai.agents.values()][0]; const p = r.g.actors.get(r.g.player!.id)!.pos(); a.pos = [p[0] + 1, p[1], p[2]];
  assert.equal(r.g.inTheWay().length, 1); a.knockedOut = true; assert.equal(r.g.inTheWay().length, 0); a.knockedOut = false; a.pos[1] = p[1] + 4; assert.equal(r.g.inTheWay().length, 0);
});

test('with a man on him there is no telephone and no stranger to talk to, and a booth on the street is none for the floor above', () => {
  const r = rig('char.teddy_arce', { armed: false }), p = r.g.actors.get(r.g.player!.id)!.pos(); r.g.addReportPoint({ id: 'booth', kind: 'payphone', x: p[0] + 1, z: p[2], broken: false });
  assert.equal(r.g.contextAction()?.kind, 'usePhone');
  r.g.beginCombatObjective({ id: 'o', mode: 'melee', targets: [{ archetype: 'npc.carrier_muscle', count: 1 }] }, [2, 0, 0]); r.step(0.5);
  assert.notEqual(r.g.contextAction()?.kind, 'usePhone'); for (const a of r.g.ai.agents.values()) a.knockedOut = true; r.step(0.1); assert.equal(r.g.contextAction()?.kind, 'usePhone', 'when it is over');
});

test('a tackle: up to the man\'s back by the touch, then a few steps and still; the stick has no say, a wall does', async () => {
  const go = async (wall: boolean) => {
    const ph = await floor(); if (wall) { ph.world.createCollider(RAPIER.ColliderDesc.cuboid(3, 2, 0.2).setTranslation(0, 1, -1.5).setCollisionGroups(GROUPS.world)); ph.world.step(); }
    const p = new PlayerController(ph, 0, 0.05, 0, 0); p.active = true; const V = 4, d = 2.2, touch = (d - 0.62) / 4.5; let man = -d, at = 9; p.rushTo(0, V + (d - 0.62) / touch, touch, 0.4 * (V + 4.5));
    for (let k = 0; k < 120; k++) { const t = k / 60; p.fixedUpdate(1 / 60, stick(-1), 0, false); ph.world.step(); if (t < touch) man -= V / 60; if (Math.abs(t - touch) < 1 / 120 + 1e-9) at = p.pos.z - man; if (!p.rushing) break; }
    return { gap: at, end: p.pos.z, man };
  };
  const g = await go(false); assert.ok(Math.abs(g.gap - 0.62) < 0.25, `${g.gap.toFixed(2)} m between them at the touch`); assert.ok(g.end < g.man + 0.7 && g.end > g.man - 1.6, `he ends at ${g.end.toFixed(2)}, the man was touched at ${g.man.toFixed(2)}`);
  assert.ok((await go(true)).end > -1.1, 'not through a wall');
});

test('a tackle on a man who has stopped: the player is at his back at the touch, not two metres past him', async () => {
  const ph = await floor(), p = new PlayerController(ph, 0, 0.05, 0, 0); p.active = true; const man = { x: 0.3, z: -1.9 }; let at = 9; p.rushTo(0, 8.5, 0.28, 0.9, 1.1, () => man);
  for (let k = 0; k < 120 && p.rushing; k++) { p.fixedUpdate(1 / 60, stick(0), 0, false); ph.world.step(); if (k === 17) at = near(p, man); }
  assert.ok(Math.abs(at - 0.62) < 0.15, `${at.toFixed(2)} m at the touch`); assert.ok(near(p, man) < 0.75, `${near(p, man).toFixed(2)} m at the end`);
});
