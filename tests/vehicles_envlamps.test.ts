import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lampLayerForTest, setVehicleEnvironmentLamps, updateVehicleEnvironmentCenter } from '../src/vehicles/gen/reflectEnv';

// three's equirect lookup (TSL equirectUV): u = atan2(d.z, d.x) / 2pi + 0.5, v = asin(d.y) / pi + 0.5 (v = 0 at the bottom row)
const uv = (d: [number, number, number]) => { const n = Math.hypot(...d); return [Math.atan2(d[2], d[0]) / (2 * Math.PI) + 0.5, Math.asin(d[1] / n) / Math.PI + 0.5]; };

test('world lamp heads land where the env lookup reads them', () => {
  const W = 512, H = 256;
  for (const [lx, ly, lz] of [[40, 9, 5], [-3, 9, 60], [-50, 9, -50], [10, 9, -80]] as const) {
    setVehicleEnvironmentLamps([{ x: lx, y: ly, z: lz, kind: 1 }]);
    updateVehicleEnvironmentCenter(0, 0, 0); // centre at body height (y + 1)
    const f = lampLayerForTest(W, H);
    let best = -1, bi = 0;
    for (let i = 0; i < W * H; i++) if (f[i * 4] > best) { best = f[i * 4]; bi = i; }
    const row = Math.floor(bi / W), col = bi % W;
    const [u, v] = uv([lx, ly - 1, lz]);
    const du = Math.min(Math.abs(col / W - u), 1 - Math.abs(col / W - u));
    assert.ok(du < 3 / W, `u ${col / W} vs ${u}`);
    assert.ok(Math.abs(row / H - v) < 3 / H, `v ${row / H} vs ${v}`);
    assert.ok(f[bi * 4] > f[bi * 4 + 2], 'sodium is warm');
  }
  setVehicleEnvironmentLamps(null);
});
