import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BoxWorld, slabs } from '../core/boxworld';
import { Rng } from '../core/rng';

/** perf 679474e: the bounding-sphere reject must never change a hit. Brute force: every box tested alone. */
test('ray with the sphere reject hits exactly what a per-box scan hits (2000 random rays, 300 boxes)', () => {
  const rng = new Rng(7), w = new BoxWorld();
  for (let i = 0; i < 300; i++) w.add({ id: `b${i}`, c: [rng.range(-50, 50), rng.range(0, 4), rng.range(-50, 50)], h: [rng.range(0.1, 3), rng.range(0.1, 2), rng.range(0.1, 6)], yaw: rng.range(0, 6.28), material: 'concrete', hollow: rng.chance(0.2) } as never);
  // the reference: the slab test on every box, no reject (the pre-perf ray, minus ground and fallback)
  const solo = (o: number[], d: number[], max: number) => { let best: { t: number; id: string } | null = null;
    for (const b of w.boxes) { const sp = slabs(o as never, d as never, b); if (!sp) continue; const [tin, tout] = sp; if (tout < 0) continue;
      const t = tin >= 0 ? tin : (b as { hollow?: boolean }).hollow ? tout : 0; if (t > max) continue; if (!best || t < best.t) best = { t, id: b.id }; }
    return best; };
  let hits = 0;
  for (let k = 0; k < 2000; k++) {
    const o = [rng.range(-60, 60), rng.range(0.2, 3), rng.range(-60, 60)], a = rng.range(0, 6.28), e = rng.range(-0.3, 0.3);
    const d = [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)], max = rng.range(1, 90);
    w.groundY = -1e9;
    const got = w.ray(o as never, d as never, max), want = solo(o, d, max);
    if (want) hits++;
    assert.equal(got?.id ?? null, want?.id ?? null, `ray ${k}`);
    if (want) assert.ok(Math.abs(got!.t - want.t) < 1e-9);
  }
  assert.ok(hits > 200, `${hits} hits`);
});
