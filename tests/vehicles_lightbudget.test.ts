/** Vehicles: the real-light pool stays inside LIGHT_BUDGET on every quality tier (oversight guard for the
 * headlight perf fix). A 21:40 street with heavy traffic: 24 lit cars, two flashing rigs, open doors and the
 * player's dash spill all asking for lights every frame. The scene's SpotLight / PointLight count must be
 * fixed from the first frame (no lights added or removed, so no shader recompiles), and the lights actually
 * switched on must never exceed the tier's budget. */
import { test } from 'node:test';
import assert from 'node:assert/strict';

test('light pool: live lights at or under LIGHT_BUDGET per tier at night with traffic', async () => {
  const THREE = await import('three/webgpu');
  const { CarLightPool, LIGHT_BUDGET, setGroundLightLevel } = await import('../src/vehicles/lighting.ts');
  type Cand = import('../src/vehicles/lighting.ts').LightCandidate;
  setGroundLightLevel(1); // 21:40: full night
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const frame = (t: number): Cand[] => {
    const out: Cand[] = [];
    for (let i = 0; i < 24; i++) {
      const x = (i % 6) * 7 - 18 + Math.sin(t + i) * 3, z = Math.floor(i / 6) * 12 - 18;
      out.push({
        key: `car${i}`, dist2: x * x + z * z, priority: i === 0 ? 10 : 0,
        head: { pos: V(x, 0.7, z - 2.4), target: V(x + 0.7, -0.3, z - 16) },
        rear: { pos: V(x, 0.8, z + 2.4), brake: (i + Math.floor(t)) % 3 === 0, reverse: i === 5 },
        dome: i % 4 === 1 ? { pos: V(x, 1.2, z) } : null,
        dash: i === 0 ? { pos: V(x - 0.38, 1.0, z - 0.6) } : null,
        beacon: i === 7 || i === 13 || i === 19 ? { pos: V(x, 1.7, z), color: 0xff2010, angle: t * 6 } : null,
      });
    }
    return out;
  };
  for (const tier of ['low', 'medium', 'high', 'ultra'] as const) {
    const scene = new THREE.Scene();
    const pool = new CarLightPool(scene, tier, tier === 'high' || tier === 'ultra');
    const b = LIGHT_BUDGET[tier];
    const all = () => { const s: InstanceType<typeof THREE.SpotLight>[] = [], p: InstanceType<typeof THREE.PointLight>[] = []; scene.traverse((o) => { if ((o as { isSpotLight?: boolean }).isSpotLight) s.push(o as never); else if ((o as { isPointLight?: boolean }).isPointLight) p.push(o as never); }); return { s, p }; };
    const first = all();
    assert.equal(first.s.length, b.spots + b.beacons, `${tier}: spot lights in scene`);
    assert.equal(first.p.length, b.glows + b.domes + b.beacons, `${tier}: point lights in scene`);
    for (let f = 0; f < 120; f++) {
      pool.assign(frame(f / 30));
      const { s, p } = all();
      assert.equal(s.length, first.s.length, `${tier} frame ${f}: spot count changed`);
      assert.equal(p.length, first.p.length, `${tier} frame ${f}: point count changed`);
      const liveS = s.filter((l) => l.intensity > 0).length, liveP = p.filter((l) => l.intensity > 0).length;
      assert.ok(liveS <= b.spots + b.beacons, `${tier} frame ${f}: ${liveS} live spots > ${b.spots + b.beacons}`);
      assert.ok(liveP <= b.glows + b.domes + b.beacons, `${tier} frame ${f}: ${liveP} live points`);
      assert.ok(pool.litHead.size <= b.spots, `${tier}: ${pool.litHead.size} real headlights > ${b.spots}`);
      assert.ok(pool.litHead.has('car0'), `${tier}: the player lost its headlight`);
    }
    // the budget is filled at night with this much traffic (the cap, not a broken pool, is the limit)
    assert.equal(pool.litHead.size, b.spots, `${tier}: headlight slots used`);
    // headlight spots have no range cutoff (a finite distance lit nothing in the node renderer)
    for (const l of first.s) if (l.color.getHex() === 0xfff0d0) assert.equal(l.distance, 0);
    pool.dispose();
    assert.equal(all().s.length + all().p.length, 0, `${tier}: dispose left lights in the scene`);
  }
});
