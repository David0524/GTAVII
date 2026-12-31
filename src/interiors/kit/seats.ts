/**
 * What a seated person needs to know about the seat, measured on the finished meshes instead of trusted from the generator's numbers
 * (guests sat far too low at the counters, Dec 2026: some rooms raise the slot's root to a stool, some give the height, some neither).
 */
import type { CellOut, SlotOut } from '../spec';
type Box = readonly number[];
export function measureSeats(slots: SlotOut[], cells: CellOut[], /** boxes of furniture whose mesh is a model */ boxes: Box[]) {
  const sit = slots.filter((s) => s.pose === 'sit'); if (!sit.length) return;
  // columns to look down: the seat a little behind the root and at it; the top in front at arm's length, nearer and farther
  const AHEAD = Array.from({ length: 13 }, (_, q) => 0.16 + q * 0.05), SIDE = [-0.36, -0.27, -0.18, -0.09, 0, 0.09, 0.18, 0.27, 0.36];   // the top before the sitter, a column every hand's breadth
  const cols: { i: number; front: boolean; plan?: [number, number]; x: number; z: number; ys: number[] }[] = sit.flatMap((s, i) => { const fx = Math.sin(s.yaw), fz = Math.cos(s.yaw); return [[0, 0], [-0.08, 0], [0.06, 0], [-0.04, 0.07], [0.3, 1], [0.4, 1], [0.5, 1], [0.62, 1]].map(([d, k]) => ({ i, front: k === 1, x: s.x + fx * d + (k === 1 ? 0 : fz * k), z: s.z + fz * d - (k === 1 ? 0 : fx * k), ys: [] as number[] })); });
  sit.forEach((s, i) => { const fx = Math.sin(s.yaw), fz = Math.cos(s.yaw); for (let a = 0; a < AHEAD.length; a++) for (let b = 0; b < SIDE.length; b++) cols.push({ i, front: false, plan: [a, b], x: s.x + fx * AHEAD[a] - fz * SIDE[b], z: s.z + fz * AHEAD[a] + fx * SIDE[b], ys: [] }); });
  const seats = sit.map((s, i) => ({ x: s.x, z: s.z, q: cols.filter((c) => c.i === i) }));
  for (const c of cells) { const m = c.opaque; if (!m || c.variant) continue; const B = c.box, near = seats.filter((q) => q.x > B[0] - 1.2 && q.x < B[3] + 1.2 && q.z > B[2] - 1.2 && q.z < B[5] + 1.2); if (!near.length) continue; const P = m.position, I = m.index;
    for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, d = I[t + 2] * 3, ax = P[a], az = P[a + 2], bx = P[b], bz = P[b + 2], dx = P[d], dz = P[d + 2], D = (bz - dz) * (ax - dx) + (dx - bx) * (az - dz); if (Math.abs(D) < 1e-7) continue;   // seen from above it has no area
      const x0 = Math.min(ax, bx, dx), x1 = Math.max(ax, bx, dx), z0 = Math.min(az, bz, dz), z1 = Math.max(az, bz, dz);
      for (const st of near) if (st.x > x0 - 0.9 && st.x < x1 + 0.9 && st.z > z0 - 0.9 && st.z < z1 + 0.9) for (const q of st.q) { if (q.x < x0 || q.x > x1 || q.z < z0 || q.z > z1) continue; const u = ((bz - dz) * (q.x - dx) + (dx - bx) * (q.z - dz)) / D, v = ((dz - az) * (q.x - dx) + (ax - dx) * (q.z - dz)) / D; if (u < 0 || v < 0 || u + v > 1) continue; q.ys.push(u * P[a + 1] + v * P[b + 1] + (1 - u - v) * P[d + 1]); } } }
  for (const b of boxes) for (const q of cols) if (q.x > b[0] && q.x < b[3] && q.z > b[2] && q.z < b[5]) q.ys.push(b[4]);
  sit.forEach((s, i) => {
    const cell = cells.find((c) => s.x > c.box[0] - 0.01 && s.x < c.box[3] + 0.01 && s.z > c.box[2] - 0.01 && s.z < c.box[5] + 0.01 && s.y > c.box[1] - 0.3 && s.y < c.box[4]), want = s.y + (s.seat ?? 0.47), all = seats[i].q, mine = all.filter((q) => !q.plan);
    const seatYs = mine.filter((q) => !q.front).map((q) => Math.max(-Infinity, ...q.ys.filter((y) => y > want - 0.3 && y < want + 0.16))).filter((y) => y > -1e6).sort((a, b) => a - b); if (!seatYs.length) return;
    const top = seatYs[Math.min(seatYs.length - 1, seatYs.length >> 1)];
    // the floor: the highest thing under the sitter's column that is too low to sit on; a raised root stands on nothing
    const low = mine.filter((q) => !q.front).flatMap((q) => q.ys).filter((y) => y < top - 0.3 && y > top - 1.1), base = cell ? cell.box[1] : s.y, flo = low.filter((y) => y < base + 0.06 || y > s.y - 0.03 && y < s.y + 0.03 && s.y > base + 0.06 && !(s.seat !== undefined && top - base < 0.95));
    const floor = flo.length ? Math.max(...flo.map((y) => (Math.abs(y - base) < 0.06 ? base : y))) : base > top - 1.1 ? base : s.y;
    const fr = mine.filter((q) => q.front).map((q) => Math.max(-Infinity, ...q.ys.filter((y) => y > top + 0.12 && y < top + 0.5 && y < floor + 1.25))).filter((y) => y > -1e6).sort((a, b) => a - b);
    const r = (v: number) => Math.round(v * 1000) / 1000, table = fr.length ? fr[fr.length >> 1] : null, out: NonNullable<SlotOut['sitting']> = { top: r(top), floor: r(floor), ...(table !== null ? { table: r(table) } : {}) };
    if (table !== null) {   // free: the top itself and nothing on it higher than a crumb, a ring or a paper
      const free = AHEAD.map(() => SIDE.map(() => false)); for (const q of all) if (q.plan) { const over = q.ys.filter((y) => y > table - 0.02 && y < table + 0.45); free[q.plan[0]][q.plan[1]] = over.length > 0 && Math.max(...over) < table + 0.012; }
      const fits = (a: number, b: number, rad: number, taken?: [number, number]) => { if (taken && Math.hypot(AHEAD[a] - taken[0], SIDE[b] - taken[1]) < rad + 0.135) return false; let n = 0; for (let p = 0; p < AHEAD.length; p++) for (let q = 0; q < SIDE.length; q++) if (Math.hypot(AHEAD[p] - AHEAD[a], SIDE[q] - SIDE[b]) < rad) { if (!free[p][q]) return false; n++; } return n > 0 && SIDE[b] - rad > SIDE[0] - 0.05 && SIDE[b] + rad < SIDE[SIDE.length - 1] + 0.05; };
      const best = (rad: number, cost: (d: number, w: number) => number, taken?: [number, number]): [number, number] | undefined => { let o: [number, number] | undefined, c = 1e9; for (let a = 0; a < AHEAD.length; a++) for (let b = 0; b < SIDE.length; b++) { const k = cost(AHEAD[a], SIDE[b]); if (k < c && fits(a, b, rad, taken)) { c = k; o = [r(AHEAD[a]), r(SIDE[b])]; } } return o; };
      const edge = AHEAD.findIndex((_, a) => free[a][4]), plate = best(0.12, (d, w) => Math.abs(d - (edge < 0 ? 0.44 : Math.max(0.36, AHEAD[edge] + 0.15))) + Math.abs(w) * 1.4); if (plate) out.plate = plate;
      const cup = best(0.07, (d, w) => Math.hypot(d - (plate ? plate[0] + 0.1 : 0.42), w - ((plate?.[1] ?? -0.05) + 0.24)) + (w < 0 ? 0.12 : 0), plate); if (cup) out.cup = cup;
    }
    s.sitting = out;
  });
}
