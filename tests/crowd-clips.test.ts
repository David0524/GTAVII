/** What every crowd body must be able to do, and that a tier's bodies still fit their animation atlas (930 frames a template: atlasCols). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CROWD_SET, CORE_CLIPS, cadence } from '../src/characters/crowd/bake';

test('every body can sit, lie in bed, fall and get up', () => { for (const c of ['sit', 'lie_bed', 'fall', 'down', 'get_up', 'idle', 'walk']) assert.ok(CORE_CLIPS.has(c), c); });
test('the core clips and a share of the others fit 930 frames a template', () => {
  // the longest-legged, slowest cycle is the worst case for a walk
  const frames = (d: (typeof CROWD_SET)[number]) => Math.max(2, Math.round((d.kind === 'move' ? 1 / cadence(d.speed!, 1.12) : d.seconds ?? 2) * (d.fps ?? 15)));
  const core = CROWD_SET.filter((d) => !d.only && CORE_CLIPS.has(d.name)).reduce((t, d) => t + frames(d), 0), rest = CROWD_SET.filter((d) => !d.only && !CORE_CLIPS.has(d.name)).map(frames);
  const mean = core + (8 * rest.reduce((a, b) => a + b, 0)) / rest.length; // 8 others a template, spread evenly over the pool
  assert.ok(mean < 930, `mean ${mean.toFixed(0)} frames`);
});
