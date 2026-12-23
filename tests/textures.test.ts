import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickTier, tierOrder, gpuBytes } from '../src/render/textureTiers';

test('tier pick: largest within the preset budget, else the smallest; fallbacks only go down', () => {
  assert.equal(pickTier([512, 1024, 2048], 'low'), 512);
  assert.equal(pickTier([512, 1024, 2048], 'medium'), 1024);
  assert.equal(pickTier([512, 1024, 2048], 'ultra'), 2048);
  assert.equal(pickTier([1024], 'low'), 1024, 'only a bigger tier exists: take it rather than nothing');
  assert.equal(pickTier([], 'high'), null);
  assert.deepEqual(tierOrder([2048, 512, 1024], 'high'), [2048, 1024, 512]);
  assert.deepEqual(tierOrder([512, 1024, 2048], 'medium'), [1024, 512]);
});

test('GPU budgets: the reason for KTX2 (2K colour ETC1S ~2.7 MiB vs ~21 MiB RGBA8)', () => {
  const mib = (b: number) => b / 1048576;
  assert.ok(Math.abs(mib(gpuBytes(2048, 2048, 'color')) - 2.67) < 0.05);
  assert.ok(Math.abs(mib(gpuBytes(2048, 2048, 'normal')) - 5.33) < 0.05);
  assert.ok(Math.abs(mib(gpuBytes(2048, 2048, 'rgba8')) - 21.33) < 0.05);
});
