/**
 * The shadow under the edge of whatever hangs on a wall. A sign, a frame or a notice stands a few millimeters to a few centimeters off its
 * wall, and without the dark line there it looks printed on the plaster (oversight, 25 Dec). For every picture slot this finds what is
 * really behind it in the built room: the card alone, or the frame or board round it, and how far that stands out. Then it lays one soft
 * rectangle on the wall behind (Pat.Smoke with a negative e, in the glass pass), a little lower than the thing, for the lamps hang above.
 * Nothing behind (a sign on a chain, a card in a window) or no step at the edge: no shadow. Medium and up.
 */
import type { Kit } from './Kit';
import { Pat, type Mat } from './materials';

const REACH = 0.24, STEP = 0.015, DROP = 0.0018;
type Tri = { cell: number; s: number[]; y: number[]; d: number[] };

export function edgeShadows(k: Kit): number {
  if (k.low) return 0;
  // the walls' own axes only: slots face (nx, nz), a unit vector
  const arts = k.art.filter((a) => !a.mover && !(a as { ny?: number }).ny && a.w > 0.08 && a.h > 0.08), near: Tri[][] = arts.map(() => []);
  const byN = new Map<string, number[]>(); arts.forEach((a, i) => { const q = `${a.nx.toFixed(1)},${a.nz.toFixed(1)}`; (byN.get(q) ?? byN.set(q, []).get(q)!).push(i); });
  k.cells.forEach((c, ci) => { if (c.variant) return; const m = c.opaque, P = m.p, N = m.n, I = m.idx;
    for (let t = 0; t < I.length; t += 3) { const v = I[t], n0 = N[v * 3], n2 = N[v * 3 + 2]; if (Math.abs(N[v * 3 + 1]) > 0.1) continue;
      const list = byN.get(`${n0.toFixed(1)},${n2.toFixed(1)}`) ?? byN.get(`${(n0 + 0).toFixed(1)},${(n2 + 0).toFixed(1)}`); if (!list) continue;
      const j = [v * 3, I[t + 1] * 3, I[t + 2] * 3];
      for (const i of list) { const a = arts[i], d0 = (P[j[0]] - a.x) * a.nx + (P[j[0] + 2] - a.z) * a.nz; if (d0 > 0.06 || d0 < -0.14) continue;
        const s = j.map((q) => (P[q] - a.x) * a.nz - (P[q + 2] - a.z) * a.nx), y = j.map((q) => P[q + 1] - a.y), W = a.w / 2 + REACH, H = a.h / 2 + REACH;
        if (Math.min(...s) > W || Math.max(...s) < -W || Math.min(...y) > H || Math.max(...y) < -H) continue;
        near[i].push({ cell: ci, s, y, d: j.map((q) => (P[q] - a.x) * a.nx + (P[q + 2] - a.z) * a.nz) }); } } });
  let made = 0;
  arts.forEach((a, i) => { const T = near[i]; if (!T.length) return;
    /** the surface nearest the room at (s, y) from the card's middle: how far before (+) or behind (-) the card's plane; null: none */
    const at = (s: number, y: number) => { let best: { d: number; cell: number } | null = null;
      for (const t of T) { const [a0, a1, a2] = t.s, [b0, b1, b2] = t.y, D = (a1 - a0) * (b2 - b0) - (a2 - a0) * (b1 - b0); if (Math.abs(D) < 1e-9) continue;
        const u = ((s - a0) * (b2 - b0) - (a2 - a0) * (y - b0)) / D, v = ((a1 - a0) * (y - b0) - (s - a0) * (b1 - b0)) / D; if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue;
        const d = t.d[0] + u * (t.d[1] - t.d[0]) + v * (t.d[2] - t.d[0]); if (!best || d > best.d) best = { d, cell: t.cell }; }
      return best; };
    /** outward from one side of the card, every step back: how far out, from what height, down to which surface */
    const steps = (sx: number, sy: number) => { const hw = a.w / 2, hh = a.h / 2, off = sx ? hh * 0.37 : hw * 0.37, out: { e: number; up: number; wall: number; cell: number }[] = []; let last = 0; // (the card itself)
      for (let e = 0.006; e < REACH; e += STEP) { const p = at(sx ? sx * (hw + e) : off, sx ? off : sy * (hh + e)); if (!p) break; if (p.d < last - DROP) out.push({ e: e > 0.01 ? e - STEP / 2 : 0, up: last, wall: p.d, cell: p.cell }); last = p.d; }
      return out; };
    const S = [steps(-1, 0), steps(1, 0), steps(0, -1), steps(0, 1)];
    // the card's own edge, and the edge of the frame or board it hangs with (the deepest step farther out)
    for (const outer of [false, true]) {
      const [L, R, B, U] = S.map((q) => outer ? q.filter((t) => t.e > 0.004 && t.up - t.wall > 0.006).sort((x, y) => (y.up - y.wall) - (x.up - x.wall))[0] : q[0]?.e === 0 ? q[0] : undefined); if (!L || !R || !B) continue;
      const wall = B.wall; if (Math.abs(L.wall - wall) > 0.012 || Math.abs(R.wall - wall) > 0.012) continue; // a corner, a shelf: not a plain wall round it
      const top = U && Math.abs(U.wall - wall) < 0.012 ? U.e : B.e, thick = Math.max(L.up - L.wall, R.up - R.wall, B.up - B.wall), blur = Math.min(0.05, 0.008 + thick * 1.1), low = Math.min(0.02, thick * 0.45), m = blur * 1.05;
      const s0 = -a.w / 2 - L.e, s1 = a.w / 2 + R.e, y0 = -a.h / 2 - B.e - low, y1 = a.h / 2 + top - low * 0.5, w = s1 - s0, h = y1 - y0, d = wall + Math.min(0.003, thick * 0.4), X = (s: number) => a.x + a.nz * s + a.nx * d, Z = (s: number) => a.z - a.nx * s + a.nz * d;
      const M = { c: [1, 1, 1], pat: Pat.Smoke, p: w / 2, wear: Math.min(1, blur * 10), e: -h / 2 } as Mat; // (absolute heights: past Kit.quad's floor offset)
      k.cells[B.cell].glass.quad([X(s0 - m), a.y + y0 - m, Z(s0 - m)], [a.nz * (w + 2 * m), 0, -a.nx * (w + 2 * m)], [0, h + 2 * m, 0], [a.nx, 0, a.nz], M, 99, [-w / 2 - m, -h / 2 - m]); made++; } });
  return made;
}
