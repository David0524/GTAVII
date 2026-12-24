/**
 * From which side the camera shows two people talking: far enough round that a man at arm's length stands beside the lead and not behind him,
 * where there is room for the lens, and with nothing between the lens and the one it shows. Pure: main.ts asks it in play, and
 * tools/gameplay/sceneCheck.ts asks it for every scene of the story.
 */
type P = { x: number; y: number; z: number };
/** distance to the first solid thing, or null */
export type Ray = (x: number, y: number, z: number, dx: number, dy: number, dz: number, len: number) => number | null;
export interface Side { /** the camera's yaw, from the direction lead → other */ k: number; /** metres free behind the lead, up to 3 */ arm: number; /** nothing between the lens and him, and he is well inside the picture */ clear: boolean }
/** the farthest off the middle of the picture he may be (rad): half of a 16:9 frame at 60° is 0.8, with room for his shoulders */
const IN_FRAME = 0.6;

/** what a camera at `to + k` has: room for the arm, and sight of him */
export function look(ray: Ray, p: P, at: P, to: number, k: number): Side {
  const y = to + k, sx = Math.sin(y), sz = Math.cos(y), arm = ray(p.x, p.y + 1.45, p.z, sx, 0.08, sz, 3) ?? 3, r = Math.max(0.4, Math.min(arm, 2.8) - 0.2), lx = p.x + sx * r, lz = p.z + sz * r, vx = at.x - lx, vz = at.z - lz, V = Math.hypot(vx, vz) || 1;
  // a short arm turned far round looks past him (room 1112: Mr. Hollis at arm's length and the picture full of wallpaper)
  const off = Math.atan2(-vx, -vz) - y; return { k, arm, clear: Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) < IN_FRAME && ray(lx, p.y + 1.6, lz, vx / V, -0.25 / V, vz / V, Math.max(0.1, V - 0.5)) === null };
}
/** all of him to be seen at the place `at`, not a shoulder past a pillar: from the lead's own eyes, and from a camera that has room behind the lead */
export function inFull(ray: Ray, p: P, at: P): boolean {
  const dx = at.x - p.x, dz = at.z - p.z, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L, sees = (x: number, z: number) => [-0.3, 0, 0.3].every((o) => { const vx = at.x - uz * o - x, vz = at.z + ux * o - z, V = Math.hypot(vx, vz) || 1; return ray(x, p.y + 1.3, z, vx / V, 0, vz / V, V) === null; });
  if (!sees(p.x, p.z)) return false; const g = frameSide(ray, p, at, Math.atan2(-dx, -dz)); if (g.arm < 1.5) return false;
  const y = Math.atan2(-dx, -dz) + g.k, r = Math.min(g.arm, 2.8) - 0.2; return sees(p.x + Math.sin(y) * r, p.z + Math.cos(y) * r);
}
/** Somebody on a telephone at `at`: the camera stands beside him, on the side of the hand that holds the receiver (his right), with him and the
 *  set in the picture; the other side only when that one has no room. Metres free are up to 2.2. */
export function phoneSide(ray: Ray, p: P, at: P): { k: number; arm: number } {
  const to = Math.atan2(-(at.x - p.x), -(at.z - p.z)); let best = { k: 1.3, arm: 0 }, top = -1;
  for (const k of [1.3, 1, 1.6, 0.75, -1.3, -1, -1.6, -0.75]) {
    const y = to + k, arm = ray(p.x, p.y + 1.45, p.z, Math.sin(y), 0.05, Math.cos(y), 2.2) ?? 2.2, score = arm - (k < 0 ? 0.6 : 0) - Math.abs(Math.abs(k) - 1.3) * 0.3;
    if (score > top + 0.05) { top = score; best = { k, arm }; }
  }
  return best;
}
/** Where the camera looks when he has been set down somewhere (out of an elevator: a wall or the car's doors at his back): the way he faces, or as
 *  little off it as gives the lens room to have him in the picture. */
export function arrivalYaw(ray: Ray, p: P, heading: number): number {
  let best = heading, top = -1;
  for (const k of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.57, -1.57, 2, -2, 2.6, -2.6]) {
    const y = heading + k, arm = Math.min(...[-0.12, 0, 0.12].map((o) => ray(p.x, p.y + 1.45, p.z, Math.sin(y + o), 0.05, Math.cos(y + o), 3) ?? 3)), score = arm - Math.abs(k) * 0.35;
    if (score > top + 0.05) { top = score; best = y; }
  }
  return best;
}
/** how far apart the lead and the other stand in the picture (tangent; to the right is plus), by a lens `r` behind the lead and `sh` over his right
 *  shoulder that looks `k` past the other */
export const apartBy = (L: number, k: number, sh: number, r = 2.8) => (L * Math.sin(k) - sh) / (r + L * Math.cos(k)) + sh / r;
/** apart enough that neither covers the other: half of each of them, and a hand between */
const APART = 0.2;
/** `yaw`: where the camera is now (the nearer side wins a draw); `bad`: sides already tried and jammed; `sh`: the camera's place over his shoulder (m,
 *  right plus). Turned to the shoulder's own side the two part; to the other one the shoulder takes back what the turn gives, and the speaker stood
 *  straight behind the lead for the whole talk (M17: Tina, the rental agent). */
export function frameSide(ray: Ray, p: P, at: P, yaw: number, bad: readonly number[] = [], sh = 0): Side {
  const dx = at.x - p.x, dz = at.z - p.z, to = Math.atan2(-dx, -dz), L = Math.hypot(dx, dz) || 1, near = Math.atan2(Math.sin(to - yaw), Math.cos(to - yaw)) > 0 ? -1 : 1, s = Math.abs(sh) > 0.15 ? Math.sign(sh) : near;
  // no farther round than it takes: a man across the street needs less than one at arm's length
  const least = Math.max(0.25, Math.min(0.8, Math.atan(1.1 / L))), want = (sg: number) => { if (!sh) return least; let k = least; while (k < 1.1 && sg * apartBy(L, sg * k, sh) < APART) k += 0.05; return k; };
  let best: Side | null = null, top = -1;
  for (const k of [s * want(s), -s * want(-s), s * 1.15, -s * 1.15, s * 1.6, -s * 1.6]) {
    if (bad.some((b) => Math.abs(b - k) < 0.2)) continue; const q = look(ray, p, at, to, k), score = q.arm + (q.clear ? 2 : 0);
    if (score > top + 0.4) { top = score; best = q; } if (q.clear && q.arm >= 2.4) break;
  }
  return best ?? look(ray, p, at, to, s * want(s));
}
