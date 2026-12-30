/** The walls and boxes of one unit that stand inside another's rooms (reachRooms.ts checks it, clearHeroes.ts acts on it). */
import type { UnitRec } from '../../src/interiors/indexFormat';
import type { BuiltInterior, ColliderOut } from '../../src/interiors/spec';

/** two units may share a wall's thickness */
export const SHARED = 0.16;
/** `o`'s colliders that reach into the cells of `H`, in H's frame, with the cell they stand in */
export function standIn(H: UnitRec, room: BuiltInterior, o: UnitRec, colliders: ColliderOut[]): { c: ColliderOut; cell: string }[] {
  const cells = room.cells.filter((c) => !c.variant && !c.outdoor), out: { c: ColliderOut; cell: string }[] = [], T = SHARED;
  for (const c of colliders) {
    const wx = o.ox + o.ux * c.c[0] + o.nx * c.c[2] - H.ox, wz = o.oz + o.uz * c.c[0] + o.nz * c.c[2] - H.oz, x = wx * H.ux + wz * H.uz, z = wx * H.nx + wz * H.nz, y = c.c[1] + o.y - H.y;
    const ax = o.ux * Math.cos(c.yaw) - o.nx * Math.sin(c.yaw), az = o.uz * Math.cos(c.yaw) - o.nz * Math.sin(c.yaw), yaw = Math.atan2(-(ax * H.nx + az * H.nz), ax * H.ux + az * H.uz);
    const ex = Math.abs(Math.cos(yaw)) * c.h[0] + Math.abs(Math.sin(yaw)) * c.h[2], ez = Math.abs(Math.sin(yaw)) * c.h[0] + Math.abs(Math.cos(yaw)) * c.h[2];
    const hit = cells.find((q) => x + ex > q.box[0] + T && x - ex < q.box[3] - T && z + ez > q.box[2] + T && z - ez < q.box[5] - T && y + c.h[1] > q.box[1] + 0.3 && y - c.h[1] < q.box[4] - 0.3);
    if (hit) out.push({ c: { ...c, c: [x, y, z], yaw }, cell: hit.name });
  }
  return out;
}
