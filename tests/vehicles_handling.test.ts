/** Vehicles: handling bench regression (headless Rapier + VehiclePhysics). Each class representative stays inside its 1974 targets. */
import { test } from 'node:test';
import assert from 'node:assert/strict';

test('handling bench: class representatives inside their targets', async () => {
  const RAPIER = (await import('@dimforge/rapier3d-compat')).default;
  await RAPIER.init();
  const { benchModel } = await import('../tools/bench/handling.ts');
  const { HANDLING_CLASS, CLASS_TARGETS } = await import('../src/vehicles/handlingClasses.ts');
  const inR = (v: number | null, r: [number, number], what: string) => assert.ok(v !== null && v >= r[0] && v <= r[1], `${what} ${v} not in [${r}]`);
  for (const id of ['bancroft', 'bancroft_cab', 'bancroft_patrol', 'ferris', 'walkin', 'ct40']) {
    const b = benchModel(id);
    const t = CLASS_TARGETS[HANDLING_CLASS[id]];
    inR(b.skidpadG, t.skidpad, `${id} skidpad`);
    inR(b.rollGradient, t.roll, `${id} roll`);
    inR(b.stop60, t.stop60, `${id} stop60`);
    inR(b.diveDeg, t.dive, `${id} dive`);
    if (t.zeroTo60) inR(b.zeroTo60, t.zeroTo60, `${id} 0-60`);
  }
});
