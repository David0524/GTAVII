/** How far a point is from the nearest raised island in a crossing (streets/roadFields.ts): below 0 on one, in meters. */
import { ISLANDS } from './roadFields';
const BOX = ISLANDS.map((r) => { let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (let i = 0; i < r.length; i += 2) { x0 = Math.min(x0, r[i]); x1 = Math.max(x1, r[i]); z0 = Math.min(z0, r[i + 1]); z1 = Math.max(z1, r[i + 1]); } return [x0, z0, x1, z1]; });
export function islandDistance(x: number, z: number, reach = 9): number {
  let d = 99;
  for (let k = 0; k < ISLANDS.length; k++) {
    const b = BOX[k], r = ISLANDS[k], n = r.length / 2; if (x < b[0] - reach || x > b[2] + reach || z < b[1] - reach || z > b[3] + reach) continue; let e = 1e9, inside = false;
    for (let i = 0, j = n - 1; i < n; j = i++) { const ax = r[2 * j], az = r[2 * j + 1], dx = r[2 * i] - ax, dz = r[2 * i + 1] - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); e = Math.min(e, Math.hypot(x - ax - dx * t, z - az - dz * t)); if (az > z !== az + dz > z && x < (dx * (z - az)) / dz + ax) inside = !inside; }
    d = Math.min(d, inside ? -e : e);
  }
  return d;
}
