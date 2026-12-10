import { test } from 'node:test';
import assert from 'node:assert/strict';
import { benchVerdict, median, pickTier, to1080, ultraGates, type AdapterFacts } from '../src/engine/tier';
import { AutoQuality, ladder, ULTRA_RUNGS } from '../src/engine/AutoQuality';

const big: AdapterFacts = { webgpu: true, coarse: false, maxTextureDimension2D: 16384, maxStorageBufferBindingSize: 2 ** 31, maxColorAttachments: 8, timestamp: true, deviceMemory: 8, info: 'test gpu' };

test('ultra gates: a capable desktop passes; each gate names itself', () => {
  assert.deepEqual(ultraGates(big), []);
  assert.match(ultraGates({ ...big, webgpu: false }).join(), /no WebGPU/);
  assert.match(ultraGates({ ...big, coarse: true }).join(), /touch/);
  assert.match(ultraGates({ ...big, timestamp: false }).join(), /timestamp/);
  assert.match(ultraGates({ ...big, software: true }).join(), /software adapter/);
  assert.deepEqual(ultraGates({ ...big, webgpu: false }), ['no WebGPU'], 'no WebGPU: the WebGPU limits are not listed');
  assert.match(ultraGates({ ...big, maxColorAttachments: 2 }).join(), /maxColorAttachments/);
  assert.match(ultraGates({ ...big, maxStorageBufferBindingSize: 128 * 2 ** 20 }).join(), /128 MB < 256 MB/);
  assert.match(ultraGates({ ...big, deviceMemory: 4 }).join(), /deviceMemory 4/);
  assert.deepEqual(ultraGates({ ...big, deviceMemory: undefined }), [], 'unreported deviceMemory does not gate');
});

test('pickTier: url, then Settings, then auto', () => {
  const base = { url: null, preset: 'auto', coarse: false, gatesFail: [] as string[], cached: null };
  assert.equal(pickTier({ ...base, url: 'low' }).name, 'low');
  assert.equal(pickTier({ ...base, url: 'bogus', preset: 'medium' }).name, 'medium');
  assert.equal(pickTier({ ...base, coarse: true }).name, 'low');
  assert.equal(pickTier({ ...base, gatesFail: null }).name, 'high');
  assert.equal(pickTier({ ...base, gatesFail: ['no WebGPU'] }).name, 'high');
  const fresh = pickTier(base);
  assert.equal(fresh.name, 'ultra'); assert.equal(fresh.bench, true);
  assert.deepEqual([pickTier({ ...base, cached: 'high' }).name, pickTier({ ...base, cached: 'high' }).bench], ['high', false]);
  const scaled = pickTier({ ...base, cached: 'ultra-scaled' });
  assert.deepEqual([scaled.name, scaled.bench, scaled.verdict], ['ultra', false, 'ultra-scaled']);
});

test('benchmark verdict bands and 1080p normalisation', () => {
  assert.equal(benchVerdict(9), 'ultra');
  assert.equal(benchVerdict(11), 'ultra');
  assert.equal(benchVerdict(12.5), 'ultra-scaled');
  assert.equal(benchVerdict(14.1), 'high');
  assert.equal(to1080(10, 3840 * 2160), 2.5);
  assert.equal(median([5, 1, 3]), 3);
  assert.equal(median([4, 1, 3, 2]), 2.5);
});

test('Ultra ladder: its rungs come first, then the shared ladder; High passes turn GTAO and TRAA off', () => {
  const L = ladder(true, true), names = L.map((l) => l.name);
  assert.deepEqual(names.slice(1, 4), [ULTRA_RUNGS.aoLite, ULTRA_RUNGS.maps, ULTRA_RUNGS.high]);
  assert.equal(names.length, ladder(true).length + 3);
  const hi = L[3];
  assert.deepEqual([hi.ao, hi.traa, hi.shadowMap], ['off', false, 0.5]);
  assert.ok(ladder(true).every((l) => l.ao === 'full' && l.traa && l.shadowMap === 1), 'non-Ultra ladders never touch the Ultra passes');
});

test('AutoQuality: atLeast jumps down to a named rung, never up; resBase scales the resolution rungs', () => {
  const calls: { ultra: unknown[]; res: number[] } = { ultra: [], res: [] };
  const aq = new AutoQuality({ cadence() {}, shadowDistance() {}, glow() {}, resolution: (r) => calls.res.push(r), ultra: (u) => calls.ultra.push(u) }, { touch: false, key: 'test', pinned: 0, ultra: true });
  aq.atLeast(ULTRA_RUNGS.high, 'bench');
  assert.equal(aq.levels[aq.level].name, ULTRA_RUNGS.high);
  assert.deepEqual(calls.ultra.at(-1), { ao: 'off', traa: false, shadowMap: 0.5 });
  aq.atLeast(ULTRA_RUNGS.aoLite, 'no-op');
  assert.equal(aq.levels[aq.level].name, ULTRA_RUNGS.high, 'atLeast never climbs');
  aq.setResBase(0.77);
  assert.equal(calls.res.at(-1), 0.77);
});

test('AutoQuality: a step taken in play never changes the render resolution (9.3); reload and the Graphics page do', () => {
  const res: number[] = [];
  const hooks = { cadence() {}, shadowDistance() {}, glow() {}, resolution: (r: number) => res.push(r) };
  const aq = new AutoQuality(hooks, { touch: false, key: 'test-live', pinned: null });
  const resRung = aq.levels.findIndex((l) => l.res < 1);
  assert.deepEqual(res, [1], 'start applies the preset scale');
  // slow frames for long enough to walk the ladder past the first resolution rung
  for (let s = 0; s < 4000 && aq.level <= resRung; s++) aq.update(40, 1 / 25);
  assert.ok(aq.level > resRung, `stepped into the resolution rungs (level ${aq.level})`);
  assert.deepEqual(res, [1], 'no resolution change while playing');
  assert.equal(aq.appliedRes, 1);
  assert.match(aq.describe(), /render scale 100%/);
  aq.setResBase(1);
  assert.equal(res.at(-1), aq.levels[aq.level].res, 'the Graphics page applies the rung reached');
  const reload = new AutoQuality(hooks, { touch: false, key: 'test-live', pinned: null });
  assert.equal(res.at(-1), reload.levels[reload.level].res, 'a reload starts at the remembered rung, scale included');
});
