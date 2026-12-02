/** Vehicles: handling bench regression (headless Rapier + VehiclePhysics). Each class representative stays inside its 1974 targets. */
import { test } from 'node:test';
import assert from 'node:assert/strict';

test('handling bench: class representatives inside their targets', async () => {
  const RAPIER = (await import('@dimforge/rapier3d-compat')).default;
  await RAPIER.init();
  const { benchModel } = await import('../tools/bench/handling.ts');
  const { HANDLING_CLASS, CLASS_TARGETS, setHandlingPreset } = await import('../src/vehicles/handlingClasses.ts');
  setHandlingPreset('authentic');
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

test('handling bench: arcade preset (default) hits the GTA-feel targets', async () => {
  const RAPIER = (await import('@dimforge/rapier3d-compat')).default;
  await RAPIER.init();
  const { benchModel } = await import('../tools/bench/handling.ts');
  const { setHandlingPreset } = await import('../src/vehicles/handlingClasses.ts');
  setHandlingPreset('arcade');
  const want: Record<string, { t: [number, number]; g: [number, number] }> = {
    bancroft: { t: [7.5, 9.5], g: [0.76, 0.86] }, bancroft_cab: { t: [7.2, 8.8], g: [0.78, 0.88] },
    bancroft_patrol: { t: [6.3, 7.6], g: [0.86, 0.97] }, ferris: { t: [8, 10], g: [0.76, 0.88] },
  };
  for (const [id, w] of Object.entries(want)) {
    const b = benchModel(id);
    assert.ok(b.zeroTo60 >= w.t[0] && b.zeroTo60 <= w.t[1], `${id} 0-60 ${b.zeroTo60}`);
    assert.ok(b.skidpadG >= w.g[0] && b.skidpadG <= w.g[1], `${id} skidpad ${b.skidpadG}`);
  }
  const ly = benchModel('bancroft'), pol = benchModel('bancroft_patrol');
  assert.ok(ly.rollGradient > pol.rollGradient * 2, 'land yachts still lean much more than the police package');
});
