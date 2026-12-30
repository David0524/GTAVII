/**
 * Whom he fights is in the picture. The hold-up at the Corwin's desk (M1): the gunman stood beside the lens, and in none of the pictures of the first hour
 * was he to be seen. The camera is the player's own; only when he has let it be for a moment and the nearest of them is out of view does it come round.
 */
export interface FightCamIn { yaw: number; /** s since he moved the camera himself */ looked: number; me: { x: number; y: number; z: number }; foes: readonly { x: number; y: number; z: number }[]; /** he aims, is locked on, sits in a car */ busy?: boolean }
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** out of the picture from here on, brought back to there (rad); how fast (rad/s); how long he has let it be (s) */
const OUT = 0.75, BACK = 0.3, RATE = 2.6, LET_BE = 1;
export function createFightCam() {
  let on = false, seen = false;
  return {
    /** the camera's new yaw, or null: leave it */
    update(dt: number, o: FightCamIn): number | null {
      const near = o.foes.map((f) => ({ f, d: Math.hypot(f.x - o.me.x, f.z - o.me.z) })).filter((q) => q.d > 0.4 && q.d < 14 && Math.abs(q.f.y - o.me.y) < 2.5).sort((a, b) => a.d - b.d);
      if (!near.length || o.busy) { on = false; if (!near.length) seen = false; return null; }
      // one of them within arm's reach is the one that counts; else any of them in the picture will do
      const off = (q: { x: number; z: number }) => wrap(Math.atan2(-(q.x - o.me.x), -(q.z - o.me.z)) - o.yaw), list = near[0].d < 3 ? near.slice(0, 1) : near, best = list.map((q) => off(q.f)).sort((a, b) => Math.abs(a) - Math.abs(b))[0];
      if (!seen) { seen = true; on = Math.abs(best) > BACK; } // the first moment of a fight: round to them at once, his hand on the mouse or not
      else if (o.looked < LET_BE) { on = false; return null; }
      if (!on && Math.abs(best) > OUT) on = true; if (!on) return null; if (Math.abs(best) <= BACK) { on = false; return null; }
      const goal = best - Math.sign(best) * BACK * 0.9; return o.yaw + Math.max(-RATE * dt, Math.min(RATE * dt, goal * Math.min(1, dt * 7)));
    },
  };
}
