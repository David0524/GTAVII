/**
 * Door "Go in" steer (oversight 9.4): when gameplay's use verb opens a door (DoorsBinding.open), the engine walks the
 * lead through the opening instead of leaving them to line up with a 1 m gap by hand. Pure: the path only.
 *
 * Door records (interiors DoorRec / gameplay DoorInfo): x/z at the opening, yaw = the way the outside face points in the
 * engine heading convention (facing (-sin yaw, -cos yaw)).
 */
export interface DoorPose { x: number; z: number; yaw: number; locked?: boolean }

/** Waypoints from `p` through the door to the far side: square up 0.5 m in front of the opening on the lead's side,
 *  then 1.3 m past it. Null when the lead is too far (> 3 m) or off to the side of the opening (> 1.6 m along it). */
export function doorWalk(door: DoorPose, p: { x: number; z: number }): { x: number; z: number }[] | null {
  const ox = -Math.sin(door.yaw), oz = -Math.cos(door.yaw);   // outward
  const rx = p.x - door.x, rz = p.z - door.z;
  const across = rx * ox + rz * oz, along = rx * -oz + rz * ox;
  if (Math.hypot(rx, rz) > 3 || Math.abs(along) > 1.6) return null;
  const side = across >= 0 ? 1 : -1;   // +1 outside going in, -1 inside going out
  const pts: { x: number; z: number }[] = [];
  if (Math.abs(across) > 0.35 || Math.abs(along) > 0.2) pts.push({ x: door.x + ox * 0.5 * side, z: door.z + oz * 0.5 * side });
  pts.push({ x: door.x - ox * 1.3 * side, z: door.z - oz * 1.3 * side });
  return pts;
}

/** The door record `id` names near (x, z): a unit id (its street door) or a full door id. */
export function findDoor<D extends { id: string; x: number; z: number }>(doorsForChunk: (i: number, j: number) => readonly D[], id: string, x: number, z: number, chunk = 200): D | null {
  const unit = id.split(':')[0], ci = Math.floor(x / chunk), cj = Math.floor(z / chunk);
  let best: D | null = null, bd = Infinity;
  for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) for (const d of doorsForChunk(i, j)) {
    if (d.id !== id && d.id !== unit) continue;
    const k = Math.hypot(d.x - x, d.z - z); if (k < bd) { bd = k; best = d; }
  }
  return best;
}
