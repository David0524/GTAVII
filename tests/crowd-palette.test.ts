/**
 * Crowd palette (oversight, Madison Sq at 20:20: dozens of red tops from the old hue rotation). Garment colours come
 * from a 1974 palette by variant hash; no palette colour may take more than ~8% of the garment slots, and the four
 * saturated accents stay under 10% together. Measured over the same hash the renderer uses (top, bottom, coat).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hash2 } from '../src/characters/util/rng';
import { paletteIndex } from '../src/characters/crowd/CrowdRenderer';
import { CROWD_PALETTE, PALETTE_ACCENTS } from '../src/characters/crowd/crowdMaterial';

test('crowd palette shares: no colour above 8%, accents under 10%', () => {
  const n = CROWD_PALETTE.length, cnt = new Array(n).fill(0); let tot = 0;
  for (let i = 0; i < 4000; i++) {
    const v = hash2(0x7e3a, i * 7919 + 17) >>> 0, h = (k: number) => (hash2(v, k) % 10000) / 10000;
    const top = paletteIndex(h(1)), bot = paletteIndex(h(3), top), coat = paletteIndex(h(5), top);
    for (const k of [top, bot, coat]) { assert.ok(k >= 0 && k < n); cnt[k]++; tot++; }
  }
  const share = cnt.map((c) => c / tot), max = Math.max(...share), acc = share.slice(n - PALETTE_ACCENTS).reduce((a, b) => a + b, 0);
  console.log('shares %', share.map((s) => (s * 100).toFixed(1)).join(' '), '| max', (max * 100).toFixed(1), '| accents', (acc * 100).toFixed(1));
  assert.ok(max <= 0.08, `max share ${(max * 100).toFixed(1)}%`);
  assert.ok(acc < 0.1, `accents ${(acc * 100).toFixed(1)}%`);
});
