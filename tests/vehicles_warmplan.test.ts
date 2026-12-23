// Share tiers: the warm-up must build every material structure (gen/materials shareKey) on the roster before play,
// or the first car of a missed structure builds its node graphs in play (perf Low car-enter: a carjacked van).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MODELS, MODEL_BY_ID } from '../src/vehicles/models';
import { getAsset, variantOf } from '../src/vehicles/assets';
import { shareKey } from '../src/vehicles/gen/materials';
import { wearShape } from '../src/vehicles/wearShape';
import { TRUCK_CAB } from '../src/vehicles/gen/body';

const PASSENGER = ['sedan', 'police', 'coupe', 'compact', 'wagon', 'taxi'];
// the options Vehicle passes that shareKey reads (colours and seeds do not change the structure)
function keyOf(q: 'low' | 'medium' | 'high' | 'ultra', id: string, k: number) {
  const spec = MODEL_BY_ID.get(id)!, v = variantOf(spec, k);
  const cabGlass = PASSENGER.includes(spec.cls) || (TRUCK_CAB.has(spec.cls) && !!spec.trim.doors) || spec.cls === 'bus';
  const sh = wearShape(getAsset(spec, v).lod0, spec);
  return shareKey(q, {
    paint: v.paint, paint2: spec.paint2, roof: spec.roofColor ?? 'paint', metallic: v.metallic, vinyl: v.vinylColor, dirt: v.dirt, seat: 1, interior: 1,
    seeThroughGlass: cabGlass, wear: { age: v.wear.age, rust: v.wear.rust, shape: sh, seed: 0 }, cabin: cabGlass ? { driver: [0, 0, 0], belt: 1, floor: 0, heavy: 0 } : undefined,
  } as never);
}

for (const q of ['low', 'medium', 'high', 'ultra'] as const) test(`the ${q} warm-up plan builds every shared material structure`, async () => {
  const { warmPlan } = await import('../src/vehicles/index');
  const plan = warmPlan(q);
  const warmed = new Set(plan.map(([id, k]) => keyOf(q, id, k)));
  const all = new Map<string, string>();
  for (const m of MODELS) for (let k = 0; k < 48; k++) { const key = keyOf(q, m.id, k); if (!all.has(key)) all.set(key, `${m.id}/${k}`); }
  const missing = [...all].filter(([key]) => !warmed.has(key)).map(([, at]) => at);
  assert.deepEqual(missing, [], `structures the warm-up misses (first seen at): ${missing.join(', ')}`);
  assert.ok(plan.length <= 14, `one car per structure and paint, not per model (${plan.length})`);
  for (const id of ['butterfly', 'bancroft_cab']) assert.ok(plan.some(([m]) => m === id), `hero-warm model ${id} in the plan`);
});

test('the static-car warm-up covers every parked-promotion structure on the share tiers', async () => {
  const { staticWarmPlan } = await import('../src/vehicles/index');
  const { staticSetOptions } = await import('../src/vehicles/staticCar');
  for (const q of ['low', 'medium', 'high', 'ultra'] as const) {
    const key = (id: string, k: number) => { const spec = MODEL_BY_ID.get(id)!, v = variantOf(spec, k); return shareKey(q, staticSetOptions(spec, v, getAsset(spec, v).lod0) as never); };
    const plan = staticWarmPlan(q), warmed = new Set(plan.map(([id, k]) => key(id, k)));
    const missing: string[] = [], seen = new Set<string>();
    for (const m of MODELS) for (let k = 0; k < 48; k++) { const kk = key(m.id, k); if (!warmed.has(kk) && !seen.has(kk)) { seen.add(kk); missing.push(`${m.id}/${k}`); } }
    assert.deepEqual(missing, [], `${q}: static structures the warm-up misses`);
    assert.ok(plan.length <= 16, `one static car per structure and paint (${plan.length})`);
  }
});
