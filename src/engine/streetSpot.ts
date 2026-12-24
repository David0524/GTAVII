/**
 * What stands on the sidewalk where a scene's people are to stand: the street furniture (drawn, but no collider), the posts and the walls.
 * Pure: main.ts asks it in play, tools/gameplay/outdoorCheck.ts asks it for every scene of the story.
 */
import type { Ray } from './sceneFrame';
type P = { x: number; y: number; z: number };
export interface StreetSpots { /** somebody standing there would stand in a thing, a post or a wall */ taken(q: P): boolean; /** the nearest wall to lean on: where he stands and which way he faces, his back to it */ wall(q: P): (P & { yaw: number }) | null; /** the nearest open place to set somebody down: a meter clear all round, level with where he was to be, in the open (`out`); null when he has it already, or none within 5 m */ open(q: P, out: (q: P) => boolean): P | null }
/** half a body's width, and how far off the wall he stands who leans on it (m) */
const BODY = 0.28, BACK = 0.3;

export function streetSpots(ray: Ray, things: () => readonly { x: number; z: number; r: number }[]): StreetSpots {
  const inThing = (q: P) => things().some((t) => Math.hypot(t.x - q.x, t.z - q.z) < t.r + BODY);
  const hit = (q: P, a: number, len: number) => ray(q.x, q.y + 1.1, q.z, Math.sin(a), 0, Math.cos(a), len);
  return {
    taken: (q) => { for (let k = 0; k < 8; k++) if (hit(q, k * Math.PI / 4, BODY) !== null) return true; return inThing(q); },
    wall(c) {
      for (const [ox, oz] of [[0, 0], [2.5, 0], [-2.5, 0], [0, 2.5], [0, -2.5], [5, 0], [-5, 0], [0, 5], [0, -5]]) {
      const q = { x: c.x + ox, y: c.y, z: c.z + oz }; if ((ox || oz) && ray(c.x, c.y + 1.1, c.z, Math.sign(ox), 0, Math.sign(oz), Math.hypot(ox, oz)) !== null) continue;
      const near = Array.from({ length: 16 }, (_, k) => k * Math.PI / 8).map((a) => ({ a, d: hit(q, a, 6) })).filter((h): h is { a: number; d: number } => h.d !== null).sort((u, v) => u.d - v.d);
      for (const { a, d } of near) {
        const p = { x: q.x + Math.sin(a) * (d - BACK), y: q.y, z: q.z + Math.cos(a) * (d - BACK) };
        // a wall and not a post or a sign: there at the hips and the shoulders, and 25 cm to either side; the front of him clear
        const back = (side: number, h: number) => { const t = ray(p.x + Math.cos(a) * side, p.y + h, p.z - Math.sin(a) * side, Math.sin(a), 0, Math.cos(a), BACK + 0.15); return t !== null && t > 0.1; };
        if (![-0.25, 0, 0.25].every((s) => back(s, 0.95) && back(s, 1.4)) || inThing(p)) continue;
        if ([-1, -0.5, 0, 0.5, 1].some((k) => hit(p, a + Math.PI + k * Math.PI / 2 * 0.9, BODY) !== null)) continue;
        return { ...p, yaw: a + Math.PI };
      }
      }
      return null;
    },
    open(c, out) {
      const free = (q: P) => out(q) && !inThing(q) && Array.from({ length: 8 }, (_, k) => k * Math.PI / 4).every((a) => hit(q, a, 1) === null);
      if (free(c)) return null;
      for (let r = 0.5; r <= 5; r += 0.5) for (let k = 0; k < 16; k++) {
        const x = c.x + Math.sin(k * Math.PI / 8) * r, z = c.z + Math.cos(k * Math.PI / 8) * r, d = ray(x, c.y + 1.5, z, 0, -1, 0, 2.5); if (d === null) continue;
        const q = { x, y: c.y + 1.5 - d, z }; if (Math.abs(q.y - c.y) <= 0.4 && free(q)) return q;
      }
      return null;
    },
  };
}
