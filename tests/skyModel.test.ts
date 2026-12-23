import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { preetham, hemisphereMean, luminance } from '../src/world/skyModel';

const P = { turbidity: 6, rayleigh: 1.6, mieCoefficient: 0.012, mieDirectionalG: 0.9 };
const mean = (el: number) => {
  const e = (el * Math.PI) / 180, s = [Math.cos(e), Math.sin(e), 0];
  return luminance(hemisphereMean((x, y, z, o) => preetham(x, y, z, s[0], s[1], s[2], P, o)));
};

describe('analytic sky (CPU Preetham, the HDRI level reference)', () => {
  it('is brighter with the sun higher and falls away after sunset', () => {
    const noon = mean(70), low = mean(10), set = mean(0), night = mean(-12);
    assert.ok(noon > low);
    assert.ok(low > set);
    assert.ok(set > night);
    assert.ok(night < 0.05, String(night));
  });
  it('is bluer at the zenith than near the sun at a low sun', () => {
    const o = [0, 0, 0];
    const zen = preetham(0, 1, 0, 1, 0.05, 0, P, [0, 0, 0]);
    preetham(0.99, 0.1, 0, 1, 0.05, 0, P, o);
    assert.ok(zen[2] / zen[0] > o[2] / o[0]);
  });
});

test('sunTint: noon is near white, a low sun turns gold then orange, never bluer than it was', async () => {
  const { sunTint } = await import('../src/world/skyModel'); let last = 1;
  const noon = sunTint(69).slice(), seven = sunTint(14.6).slice(); assert.ok(noon[2] > 0.84); assert.ok(Math.abs(seven[1] - 0.8) < 0.02 && Math.abs(seven[2] - 0.5) < 0.02);
  for (const el of [80, 60, 40, 25, 15, 10, 6, 3, 0, -3]) { const b = sunTint(el)[2]; assert.ok(b <= last + 1e-9 && b > 0.1); last = b; }
});
