import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BoxWorld } from '../core/boxworld';
import { BoxWorld as RefWorld } from './fixtures/boxworld_ref';
import { Rng } from '../core/rng';

/**
 * perf 679474e / 28faa4c: the sphere reject and the allocation-free slab scan must never change a hit.
 * The reference is BoxWorld as it was before both (fixtures/boxworld_ref.ts, from 86d00fb9^).
 */
test('ray: same hit, distance, thickness and normal as the pre-perf BoxWorld (3000 random rays, 300 boxes, hollow too)', () => {
  const rng = new Rng(7), boxes: any[] = [];
  for (let i = 0; i < 300; i++) boxes.push({ id: `b${i}`, c: [rng.range(-50, 50), rng.range(0, 4), rng.range(-50, 50)], h: [rng.range(0.1, 3), rng.range(0.1, 2), rng.range(0.1, 6)], yaw: rng.range(0, 6.28), material: 'concrete', hollow: rng.chance(0.2), enabled: !rng.chance(0.05) });
  const w = new BoxWorld(boxes.map((b) => ({ ...b }))), ref = new RefWorld(boxes.map((b) => ({ ...b })));
  w.groundY = ref.groundY = -0.5;
  let hits = 0;
  for (let k = 0; k < 3000; k++) {
    const o: [number, number, number] = [rng.range(-60, 60), rng.range(0.2, 3), rng.range(-60, 60)], a = rng.range(0, 6.28), e = rng.range(-0.3, 0.3);
    const d: [number, number, number] = [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)], max = rng.range(1, 90);
    const ign = rng.chance(0.1) ? `b${rng.int(0, 299)}` : undefined;
    const got = w.ray(o, d, max, ign), want = ref.ray(o, d, max, ign);
    if (want && want.id !== 'ground') hits++;
    assert.equal(got?.id ?? null, want?.id ?? null, `ray ${k} id`);
    if (!want) continue;
    assert.ok(Math.abs(got!.t - want.t) < 1e-9, `ray ${k} t`);
    assert.ok(Math.abs((got!.thickness ?? 0) - (want.thickness ?? 0)) < 1e-9, `ray ${k} thickness`);
    const gn = got!.normal ?? [0, 0, 0], wn = want.normal ?? [0, 0, 0]; for (let j = 0; j < 3; j++) assert.ok(Math.abs(gn[j] - wn[j]) < 1e-9, `ray ${k} normal`);
  }
  assert.ok(hits > 300, `${hits} box hits`);
});
