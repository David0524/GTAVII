/**
 * From which side the camera shows two people talking: far enough round that a man at arm's length stands beside the lead and not behind him,
 * where there is room for the lens, and with nothing between the lens and the one it shows. Pure: main.ts asks it in play, and
 * tools/gameplay/sceneCheck.ts asks it for every scene of the story.
 */
type P = { x: number; y: number; z: number };
/** distance to the first solid thing, or null */
export type Ray = (x: number, y: number, z: number, dx: number, dy: number, dz: number, len: number) => number | null;
export interface Side { /** the camera's yaw, from the direction lead → other */ k: number; /** metres free behind the lead, up to 3 */ arm: number; /** nothing between the lens and him, and he is well inside the picture */ clear: boolean; /** from shoulder to shoulder, not just a strip of him beside a column */ whole: boolean; /** the lead himself down to the waist, not a head behind a table's load */ lead: boolean }
/** the farthest off the middle of the picture he may be (rad): half of a 16:9 frame at 60° is 0.8, with room for his shoulders */
const IN_FRAME = 0.6;

/** what a camera at `to + k` has: room for the arm, and sight of him */
export function look(ray: Ray, p: P, at: P, to: number, k: number): Side {
  const y = to + k, sx = Math.sin(y), sz = Math.cos(y), arm = ray(p.x, p.y + 1.45, p.z, sx, 0.08, sz, 3) ?? 3, r = Math.max(0.4, Math.min(arm, 2.8) - 0.2), lx = p.x + sx * r, lz = p.z + sz * r, vx = at.x - lx, vz = at.z - lz, V = Math.hypot(vx, vz) || 1;
  // a short arm turned far round looks past him (room 1112: Mr. Hollis at arm's length and the picture full of wallpaper)
  const off = Math.atan2(-vx, -vz) - y, sees = (o: number) => { const ax = at.x - vz / V * o - lx, az = at.z + vx / V * o - lz, A = Math.hypot(ax, az) || 1; return ray(lx, p.y + 1.6, lz, ax / A, -0.25 / A, az / A, Math.max(0.1, A - 0.5)) === null; };
  const clear = Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) < IN_FRAME && sees(0), R = Math.hypot(lx - p.x, 0.7, lz - p.z);
  return { k, arm, clear, whole: clear && sees(0.25) && sees(-0.25), lead: ray(lx, p.y + 1.6, lz, (p.x - lx) / R, -0.7 / R, (p.z - lz) / R, Math.max(0.1, R - 0.35)) === null };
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
/** Somebody speaks to the player in his car (`c`, standing): the camera leaves its place behind the car, whose roof hid Navarro, and comes to
 *  within `NEAR_SPEAKER` m of the one who speaks, a little to the side the car does not fill. Null: no clear place (it stays behind the car). */
export function carTalk(ray: Ray, c: P, at: P): P | null {
  const dx = at.x - c.x, dz = at.z - c.z, D = Math.hypot(dx, dz); if (D < 1) return null; const ux = dx / D, uz = dz / D, back = Math.min(NEAR_SPEAKER, D + 1.5);
  // from right beside the car it has to clear the bonnet: 2.6 m from its middle, else a step to the side is enough
  const aside = D - back < 2.6 ? 2.9 : 1.4; let best: P | null = null, top = 0;
  for (const s of [1, -1]) for (const k of [1, 0.7, 1.4, 0.4]) {
    const q = { x: at.x - ux * back - uz * aside * s * k, y: Math.max(c.y, at.y) + 1.75, z: at.z - uz * back + ux * aside * s * k }, vx = at.x - q.x, vz = at.z - q.z, V = Math.hypot(vx, vz), vy = at.y + 1.45 - q.y;
    const L = Math.hypot(V, vy), free = Math.min(...[0, 0.3, -0.3].map((o) => { const sx = at.x + vz / V * o, sz = at.z - vx / V * o, bx = q.x - sx, bz = q.z - sz, B = Math.hypot(bx, vy, bz); return (ray(sx, at.y + 1.45, sz, bx / B, -vy / B, bz / B, B) ?? B) / B * L; })) /* (all of him: a lamp post covered half of Delroy) */, score = free / L - (k === 1 ? 0 : 0.05); if (score > top + 0.02) { top = score; best = q; }
  }
  return top > 0.9 ? best : null;
}
const NEAR_SPEAKER = 4.6;
/** And when the player answers from behind the wheel: his face through the windshield, from over the hood on the side of the one he speaks to (in M3 Teddy's lines ran
 *  over a picture of Navarro). `eye`: his eyes, `fwd`: the way the car points (level). `ray` leaves his own car out. Null: something stands before the car. */
export function driverTalk(ray: Ray, eye: P, fwd: { x: number; z: number }, to: { x: number; z: number }): P | null {
  const side = Math.sign((to.x - eye.x) * -fwd.z + (to.z - eye.z) * fwd.x) || 1;
  for (const [f, s] of [[2.4, 0.7], [2.4, -0.7], [2, 1.3], [2, -1.3]]) {
    const dx = fwd.x * f - fwd.z * s * side, dz = fwd.z * f + fwd.x * s * side, L = Math.hypot(dx, 0.22, dz), room = L + 0.3;
    if ((ray(eye.x, eye.y, eye.z, dx / L, 0.22 / L, dz / L, room) ?? room) >= room) return { x: eye.x + dx, y: eye.y + 0.22, z: eye.z + dz };
  }
  return null;
}
/** Where the camera looks when he has been set down somewhere (out of an elevator: a wall or the car's doors at his back): the way he faces, or as
 *  little off it as gives the lens room to have him in the picture. */
/** `reach`: how far behind him the lens will hang (m) */
export function arrivalYaw(ray: Ray, p: P, heading: number, reach = 3): number {
  let best = heading, top = -1;
  for (const k of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.57, -1.57, 2, -2, 2.6, -2.6]) {
    const y = heading + k, arm = Math.min(...[-0.12, 0, 0.12].map((o) => ray(p.x, p.y + 1.45, p.z, Math.sin(y + o), 0.05, Math.cos(y + o), reach) ?? reach)), score = Math.min(3, arm) - Math.abs(k) * 0.35 - (arm > 1.2 ? Math.min(1, beside(ray, p, y, reach)) : 1.2);
    if (score > top + 0.05) { top = score; best = y; }
  }
  return best;
}
/** what stands at the sides of the lens, near enough to fill part of the picture: 0 for nothing, 0.4 for each of six looks that is blocked within 2.4 m
 *  (the opening gave the player a view whose left sixth was the pale column beside the lens) */
function beside(ray: Ray, p: P, y: number, reach: number): number {
  // the lens hangs over his shoulder, not behind his head: that line went past the column which stopped the other one, and ended right beside it
  const sx = p.x + Math.cos(y) * 0.45, sz = p.z - Math.sin(y) * 0.45, r = (ray(sx, p.y + 1.55, sz, Math.sin(y), 0, Math.cos(y), reach) ?? reach) - 0.15, x = sx + Math.sin(y) * r, z = sz + Math.cos(y) * r; let n = 0;
  for (const a of [0.35, 0.6, 0.85, -0.35, -0.6, -0.85]) if (ray(x, p.y + 1.55, z, -Math.sin(y + a), 0, -Math.cos(y + a), 2.4) !== null) n++; return n * 0.4;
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
    if (bad.some((b) => Math.abs(b - k) < 0.2)) continue; const q = look(ray, p, at, to, k), score = q.arm + (q.clear ? 2 : 0) + (q.arm < 1.3 || !q.clear ? 0 : (q.whole ? 0.6 : 0) + (q.lead ? 0.6 : 0));
    if (score > top + 0.4) { top = score; best = q; } if (q.whole && q.lead && q.arm >= 2.4) break;
  }
  return best ?? look(ray, p, at, to, s * want(s));
}

/** A fight: the camera's yaw past the line to `at` from which he is in the picture beside the lead, free of walls, posts and the lead's back. Never farther round
 *  than keeps him well inside the frame. Null: there is none, and the camera had better stay where it is than go looking for one. */
export function fightSide(ray: Ray, p: P, at: P, yaw: number, bad: readonly number[] = [], sh = 0): number | null {
  const dx = at.x - p.x, dz = at.z - p.z, to = Math.atan2(-dx, -dz), L = Math.hypot(dx, dz) || 1, now = Math.atan2(Math.sin(yaw - to), Math.cos(yaw - to)); let best: number | null = null, top = -1;
  for (const a of [0.3, 0.42, 0.54, 0.66, 0.8]) for (const k of [a, -a]) {
    if (bad.some((b) => Math.abs(b - k) < 0.2)) continue; const q = look(ray, p, at, to, k), r = Math.max(0.4, Math.min(q.arm, 2.8) - 0.2); if (!q.clear || q.arm < 0.9) continue;
    const y = to + k, cam = { x: p.x + Math.sin(y) * r + Math.cos(y) * sh, z: p.z + Math.cos(y) * r - Math.sin(y) * sh }; if (hides(cam, p, at) || Math.abs(apartBy(L, k, sh, r)) < 0.12) continue;
    const score = Math.min(2.4, q.arm) + (q.whole ? 0.6 : 0) - Math.abs(k - now) * 0.5; if (score > top) { top = score; best = k; }
  }
  return best;
}

/** a ray (flat, from x, z along ax, az; `hit`: what the walls gave) against thin upright things: metres to the first, else `hit` */
export function firstPole(poles: readonly { x: number; z: number; r: number }[], x: number, z: number, ax: number, az: number, hit: number | null, len: number): number | null {
  const L = Math.hypot(ax, az); if (L < 1e-6) return hit; let best = hit;
  for (const q of poles) {
    const dx = q.x - x, dz = q.z - z, t = (dx * ax + dz * az) / (L * L), off = Math.abs(dx * az - dz * ax) / L; if (t <= 0 || t > (best ?? len) || off > q.r) continue;
    best = t;
  }
  return best;
}

/** the two see each other's faces: some camera seeing him is not enough (M17: Nick talked with Eleni through the wall between their offices) */
export function eyeToEye(ray: Ray, p: P, at: P): boolean {
  const dx = at.x - p.x, dz = at.z - p.z, L = Math.hypot(dx, dz); return L < 0.6 || ray(p.x, p.y + 1.55, p.z, dx / L, 0, dz / L, L - 0.4) === null;
}

/** seen from `cam` the lead stands in front of the other: less than half of each of them apart in the picture */
export function hides(cam: { x: number; z: number }, p: P, at: P): boolean {
  const a = { x: p.x - cam.x, z: p.z - cam.z }, b = { x: at.x - cam.x, z: at.z - cam.z }, A = Math.hypot(a.x, a.z) || 1, B = Math.hypot(b.x, b.z) || 1; if (B < A) return false;
  return Math.abs(Math.atan2(a.x * b.z - a.z * b.x, a.x * b.x + a.z * b.z)) < Math.atan(0.24 / A) + Math.atan(0.12 / B);
}
