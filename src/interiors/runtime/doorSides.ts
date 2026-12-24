/** Which rooms a door can be seen from. Builders record one side of many doors only (a stair door knows its stair, not the hall in front of
 *  it), so the rooms standing half a meter to either side of the closed leaf count as well. */
import type { CellOut, DoorOut } from '../spec';

export function doorSides(d: Pick<DoorOut, 'hinge' | 'w' | 'yaw' | 'cellA' | 'cellB'>, cells: Pick<CellOut, 'box' | 'variant'>[]): number[] {
  const s = new Set<number>(), room = (i: number) => cells[i]?.variant?.of ?? i; for (const c of [d.cellA, d.cellB]) if (c >= 0) s.add(room(c));
  const dx = Math.cos(d.yaw), dz = -Math.sin(d.yaw), mx = d.hinge[0] + (dx * d.w) / 2, mz = d.hinge[2] + (dz * d.w) / 2, y = d.hinge[1] + 1, m = 0.1;
  for (const o of [-0.5, 0.5]) { const x = mx - dz * o, z = mz + dx * o;
    cells.forEach((c, i) => { const b = c.box; if (!c.variant && x > b[0] - m && x < b[3] + m && y > b[1] && y < b[4] && z > b[2] - m && z < b[5] + m) s.add(i); }); }
  return [...s];
}
