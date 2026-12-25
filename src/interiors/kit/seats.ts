/**
 * What a seated person needs to know about the seat, measured on the finished meshes instead of trusted from the generator's numbers
 * (guests sat far too low at the counters, Dec 2026: some rooms raise the slot's root to a stool, some give the height, some neither).
 */
import type { CellOut, SlotOut } from '../spec';
type Box = readonly number[];
export function measureSeats(slots: SlotOut[], cells: CellOut[], /** boxes of furniture whose mesh is a model */ boxes: Box[]) {
  const sit = slots.filter((s) => s.pose === 'sit'); if (!sit.length) return;
  // columns to look down: the seat a little behind the root and at it; the top in front at arm's length, nearer and farther
  const cols = sit.flatMap((s, i) => { const fx = Math.sin(s.yaw), fz = Math.cos(s.yaw); return [[0, 0], [-0.08, 0], [0.06, 0], [-0.04, 0.07], [0.3, 1], [0.4, 1], [0.5, 1], [0.62, 1]].map(([d, k]) => ({ i, front: k === 1, x: s.x + fx * d + (k === 1 ? 0 : fz * k), z: s.z + fz * d - (k === 1 ? 0 : fx * k), ys: [] as number[] })); });
  for (const c of cells) { const m = c.opaque; if (!m || c.variant) continue; const B = c.box, near = cols.filter((q) => q.x > B[0] - 0.5 && q.x < B[3] + 0.5 && q.z > B[2] - 0.5 && q.z < B[5] + 0.5); if (!near.length) continue; const P = m.position, I = m.index;
    for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, d = I[t + 2] * 3, ax = P[a], az = P[a + 2], bx = P[b], bz = P[b + 2], dx = P[d], dz = P[d + 2], D = (bz - dz) * (ax - dx) + (dx - bx) * (az - dz); if (Math.abs(D) < 1e-7) continue;   // seen from above it has no area
      const x0 = Math.min(ax, bx, dx), x1 = Math.max(ax, bx, dx), z0 = Math.min(az, bz, dz), z1 = Math.max(az, bz, dz);
      for (const q of near) { if (q.x < x0 || q.x > x1 || q.z < z0 || q.z > z1) continue; const u = ((bz - dz) * (q.x - dx) + (dx - bx) * (q.z - dz)) / D, v = ((dz - az) * (q.x - dx) + (ax - dx) * (q.z - dz)) / D; if (u < 0 || v < 0 || u + v > 1) continue; q.ys.push(u * P[a + 1] + v * P[b + 1] + (1 - u - v) * P[d + 1]); } } }
  for (const b of boxes) for (const q of cols) if (q.x > b[0] && q.x < b[3] && q.z > b[2] && q.z < b[5]) q.ys.push(b[4]);
  sit.forEach((s, i) => {
    const cell = cells.find((c) => s.x > c.box[0] - 0.01 && s.x < c.box[3] + 0.01 && s.z > c.box[2] - 0.01 && s.z < c.box[5] + 0.01 && s.y > c.box[1] - 0.3 && s.y < c.box[4]), want = s.y + (s.seat ?? 0.47), mine = cols.filter((q) => q.i === i);
    const seatYs = mine.filter((q) => !q.front).map((q) => Math.max(-Infinity, ...q.ys.filter((y) => y > want - 0.3 && y < want + 0.16))).filter((y) => y > -1e6).sort((a, b) => a - b); if (!seatYs.length) return;
    const top = seatYs[Math.min(seatYs.length - 1, seatYs.length >> 1)];
    // the floor: the highest thing under the sitter's column that is too low to sit on; a raised root stands on nothing
    const low = mine.filter((q) => !q.front).flatMap((q) => q.ys).filter((y) => y < top - 0.3 && y > top - 1.1), base = cell ? cell.box[1] : s.y, flo = low.filter((y) => y < base + 0.06 || y > s.y - 0.03 && y < s.y + 0.03 && s.y > base + 0.06 && !(s.seat !== undefined && top - base < 0.95));
    const floor = flo.length ? Math.max(...flo.map((y) => (Math.abs(y - base) < 0.06 ? base : y))) : base > top - 1.1 ? base : s.y;
    const fr = mine.filter((q) => q.front).map((q) => Math.max(-Infinity, ...q.ys.filter((y) => y > top + 0.12 && y < top + 0.5 && y < floor + 1.25))).filter((y) => y > -1e6).sort((a, b) => a - b);
    const r = (v: number) => Math.round(v * 1000) / 1000; s.sitting = { top: r(top), floor: r(floor), ...(fr.length ? { table: r(fr[fr.length >> 1]) } : {}) };
  });
}
