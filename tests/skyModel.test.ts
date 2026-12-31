import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { clearSkyFill, sunTint, preetham, hemisphereMean, luminance } from '../src/world/skyModel';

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

it('sunTint: noon is near white, a low sun turns gold then orange, never bluer than it was', async () => {
  const { sunTint } = await import('../src/world/skyModel'); let last = 1;
  const noon = sunTint(69).slice(), seven = sunTint(14.6).slice(); assert.ok(noon[2] > 0.84); assert.ok(Math.abs(seven[1] - 0.77) < 0.02 && Math.abs(seven[2] - 0.43) < 0.02); // clear-sky spectra, aerosol 0.2: 0.77, 0.44 at 15 deg
  for (const el of [80, 60, 40, 25, 15, 10, 6, 3, 0, -3]) { const b = sunTint(el)[2]; assert.ok(b <= last + 1e-9 && b > 0.08); last = b; }
});

it('the sky\'s light only falls after a late sun, and turns blue before the lamps have it', () => {
  const E = (el: number) => { const f = clearSkyFill(el); return (f.rgb[0] * 0.2126 + f.rgb[1] * 0.7152 + f.rgb[2] * 0.0722) * f.level; };
  for (let el = 11; el > -20; el -= 0.25) assert.ok(E(el) <= E(el + 0.25) * 1.001, `rises at ${el}: ${E(el + 0.25)} ${E(el)}`);
  assert.ok(Math.abs(E(60) - 1.159) < 0.01); /* 2026-12-30: at sunset the shade stays a cool gray (oversight: the sidewalks lay blue under a gold sky; it was > 1.8 here, after clear-sky spectra; 1.38 is calculated from the daylight colours for ~8,200 K, not a measured spectrum), the blue comes with the sun down */ const c = clearSkyFill(0).rgb, b = clearSkyFill(-5).rgb; assert.ok(c[2] / c[0] < 1.45 && b[2] / b[0] > 1.8); const n = clearSkyFill(45).rgb; assert.ok(n[2] / n[0] < 1.45);
  // midday daylight on open ground, sun and sky together, is close to white (Atmosphere: sun 4.65 x sin el against the sky's level)
  const S = sunTint(70), f = clearSkyFill(70), g = [0, 1, 2].map((i) => S[i] * 4.65 * Math.sin((70 * Math.PI) / 180) + f.rgb[i] * f.level); assert.ok(Math.abs(g[0] / g[2] - 1) < 0.05, `red/blue ${g[0] / g[2]}`);
});
