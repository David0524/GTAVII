import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rig } from './harness';
import { CALLBOX_USE_M } from '../index';

/** Teddy fires on an empty street with one witness and one call box (as police.test.ts). */
function shooting() {
  const r = rig();
  r.g.addProp('box1', 'call_box', 40, 0, -10);
  r.sim.add('w1', 8, 0, { yaw: Math.atan2(8, 0), nerve: 0.8 });
  r.g.equip('weapon.service');
  r.g.setAiming(true); r.g.setFiring(true); r.step(0.1);
  r.g.setFiring(false); r.g.setAiming(false); r.g.holster();
  return r;
}

test("witness marks for UI: the man heading for the box, and the box he's heading for", () => {
  const r = shooting();
  assert.ok(r.until(() => r.has('witness', 'heading'), 10) >= 0);
  const m = r.g.witnessMarks();
  assert.equal(m.length, 1);
  assert.equal(m[0].state, 'heading'); assert.deepEqual([m[0].to!.kind, m[0].to!.x, m[0].to!.z], ['callbox', 40, -10 + CALLBOX_USE_M], "the box's door, where he stands to call (exteriors' pedestal faces +z at yaw 0)");
  assert.ok(Number.isFinite(m[0].x) && Number.isFinite(m[0].z));
  r.pos[1] += 30; assert.equal(r.g.witnessMarks().length, 0, 'not on the ninth floor'); r.pos[1] -= 30; assert.equal(r.g.witnessMarks().length, 1);
});

test('closing on a running witness: the context button leans on him; held, it pays him off (M1 o7b)', () => {
  const r = shooting();
  r.until(() => r.has('witness', 'heading'), 10);
  const w = r.g.witnessMarks()[0];
  r.pos[0] = w.x + 1; r.pos[2] = w.z;
  const c = r.g.contextAction()!;
  assert.equal(c.kind, 'leanOnWitness'); assert.equal(c.label, 'Lean on him');
  assert.match((c as any).alt.label, /Pay him off, \$20/);
  r.g.inv.ensure('char.teddy_arce').money = 5000;
  const paid: any[] = []; r.g.on('witness', (e) => { if (e.kind === 'pay') paid.push(e); });
  r.g.doAltContextAction();
  assert.equal(paid.length, 1, 'a bribe offered');
  if (paid[0].result) assert.equal(r.g.inv.ensure('char.teddy_arce').money, 3000, '$20 changed hands');
  else assert.equal(r.g.inv.ensure('char.teddy_arce').money, 5000, 'refused: you keep it');
});

test("a witness's lines go out by narrative's keys: start, run, caught, then intimidate", () => {
  const r = rig();
  const lines: string[] = []; r.g.on('bark', (e) => { if (e.pool === 'witness') lines.push(e.line); });
  r.g.addProp('box1', 'call_box', 40, 0, -10);
  r.sim.add('w1', 8, 0, { yaw: Math.atan2(8, 0), nerve: 0.8 });
  r.g.equip('weapon.service'); r.g.setAiming(true); r.g.setFiring(true); r.step(0.1); r.g.setFiring(false); r.g.setAiming(false); r.g.holster();
  r.until(() => r.has('witness', 'heading'), 10);
  const w = r.g.witnessMarks()[0]; r.pos[0] = w.x + 1; r.pos[2] = w.z; r.step(0.3);
  r.g.doContextAction();
  assert.ok(lines.includes('run'), lines.join()); assert.ok(lines.includes('caught'), lines.join()); assert.ok(lines.includes('intimidate'), lines.join());
});
