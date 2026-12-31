/**
 * Whom he fights is in the picture. The hold-up at the Corwin's desk (M1): the gunman stood beside the lens, and in none of the pictures of the first hour
 * was he to be seen; then the desk's column stood before him, and then Teddy himself did. The camera is the player's own; only when he has let it be for
 * a moment and none of them is to be seen does it come round, to a side from which both are free.
 */
type P = { x: number; y: number; z: number };
export interface FightCamIn { yaw: number; /** s since he moved the camera himself */ looked: number; me: P; foes: readonly P[]; /** he aims, is locked on, sits in a car */ busy?: boolean;
  /** the camera's yaw past the line to him that shows them both (sceneFrame.fightSide), without the sides tried already; null: none does */ side?(foe: P, bad: readonly number[]): number | null;
  /** from where the lens is now nothing stands before him, the lead least of all */ shown?(foe: P): boolean }
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** out of the picture from here on (rad); beside the line to him when nobody says which side; how fast, and how fast in the first moment (rad/s); how long
 *  he has let it be (s); how long hidden before it goes round (s); how long the lens gets to come after (s); how many sides it tries, then rests (s) */
const OUT = 0.75, ASIDE = 0.27, RATE = 2.6, FIRST = 5, LET_BE = 1, HID = 0.8, SETTLE = 0.4, TRIES = 2, REST = 4;
export function createFightCam() {
  let on = false, seen = false, first = false, k = 0, hid = 0, there = 0, rest = 0, foe: P | null = null; const bad: number[] = [];
  const stop = () => { on = false; first = false; hid = 0; there = 0; bad.length = 0; };
  return {
    /** the camera's new yaw, or null: leave it */
    update(dt: number, o: FightCamIn): number | null {
      const near = o.foes.map((f) => ({ f, d: Math.hypot(f.x - o.me.x, f.z - o.me.z) })).filter((q) => q.d > 0.4 && q.d < 14 && Math.abs(q.f.y - o.me.y) < 2.5).sort((a, b) => a.d - b.d);
      if (!near.length || o.busy) { stop(); if (!near.length) { seen = false; rest = 0; } return null; }
      // one of them within arm's reach is the one that counts; else any of them in the picture will do
      const off = (q: P) => wrap(Math.atan2(-(q.x - o.me.x), -(q.z - o.me.z)) - o.yaw), list = (near[0].d < 3 ? near.slice(0, 1) : near).map((q) => q.f), shown = (f: P) => o.shown?.(f) ?? true;
      const inside = list.filter((f) => Math.abs(off(f)) <= OUT), ok = inside.some(shown), 
        // no side shows him: round to him only if he is out of the picture, never away from him in search of one (it swung to the desk for three seconds)
        pick = (f: P) => { const s = o.side ? o.side(f, bad) : undefined; if (s === null && Math.abs(off(f)) <= OUT) { stop(); rest = REST; return; } foe = f; k = s ?? -Math.sign(off(f)) * ASIDE; there = 0; on = true; };
      rest = Math.max(0, rest - dt);
      if (!seen) { seen = true; if (!ok) { first = true; pick(list[0]); } } // the first moment of a fight: round to them at once, his hand on the mouse or not
      else if (!first && o.looked < LET_BE) { stop(); return null; }
      if (!on) { hid = ok ? 0 : hid + dt; if (ok || rest > 0 || (inside.length && hid < HID)) return null; pick(inside[0] ?? list.reduce((a, b) => (Math.abs(off(b)) < Math.abs(off(a)) ? b : a))); }
      if (!on) return null;
      // the one it goes round to: the same one while he lives (the list is made new every frame)
      const at = near.reduce((a, b) => (Math.hypot(b.f.x - foe!.x, b.f.z - foe!.z) < Math.hypot(a.f.x - foe!.x, a.f.z - foe!.z) ? b : a)).f; foe = at;
      const goal = wrap(off(at) + k), rate = first ? FIRST : RATE;
      if (Math.abs(goal) < 0.06) {
        if ((there += dt) < SETTLE) return null; if (shown(at)) { stop(); return null; }
        bad.push(k); if (!o.side || bad.length >= TRIES) { stop(); rest = REST; return null; } pick(at); return null;
      }
      return o.yaw + Math.max(-rate * dt, Math.min(rate * dt, goal * Math.min(1, dt * 9)));
    },
  };
}
