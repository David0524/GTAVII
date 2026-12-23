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
