/**
 * The Runaway from the Garden (narrative content/side/garden_runaway.json; sim's loose horse, sim c58fcb72).
 * Gameplay owns the rules of the three verbs; the sim owns the animal (walking, spooking, bolting, eating):
 *
 *  - HERD (o4): she walks AWAY from the player. Within `push_m` the player pushes her: gameplay lures her to a point a
 *    few metres ahead, directly away from the player, kept inside the lane box (the avenue between `from` and `to`,
 *    soft walls). Outside `push_m` she idles. At each cross street (every block along the lane) she pauses 3 s:
 *    the moment to step round to her north side. Done when she's within `radius` of `to`. Bolts never fail.
 *  - SOOTHE (o5): stand within `withinM` at a walk with the context button held; `seconds` of it (doubled without
 *    sugar). A sprint, gunfire or a horn within 15 m halves the progress.
 *  - LEAD (o6): she follows the player on the halter at a walk; a sprint drops the lead and she stops (the context
 *    button takes the halter again).
 * Pure: the facade feeds positions in and applies `lure` through sim.horseLure.
 */
export interface HerdSpec { from: [number, number]; to: [number, number]; radius?: number; wary_m?: number; push_m?: number; laneHalfWidth?: number; blockM?: number }
export const HERD = { push: 6, wary: 10, ahead: 5, laneHalf: 11, block: 80, cornerPause: 3, overshoot: 12 } as const;
export interface HerdState {
  spec: Required<HerdSpec>; done: boolean; pauseFor: number; lastBlock: number; started: boolean;
  /** what the herd did this step, for barks and the HUD */
  events: ('start' | 'corner' | 'done')[];
}
export function startHerd(spec: HerdSpec): HerdState {
  return { spec: { radius: 15, wary_m: HERD.wary, push_m: HERD.push, laneHalfWidth: HERD.laneHalf, blockM: HERD.block, ...spec }, done: false, pauseFor: 0, lastBlock: 0, started: false, events: [] };
}
/** progress along the lane (0 at `from`, L at `to`) and the signed distance off its centre line */
function laneCoords(s: HerdState['spec'], x: number, z: number) {
  const dx = s.to[0] - s.from[0], dz = s.to[1] - s.from[1], L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L;
  const px = x - s.from[0], pz = z - s.from[1];
  return { along: px * ux + pz * uz, off: px * -uz + pz * ux, L, ux, uz };
}
/** One step: where to lure her (null: let her be) and what happened. */
export function stepHerd(st: HerdState, horse: { x: number; z: number; bolting: boolean }, player: { x: number; z: number }, dt: number): { lure: { x: number; z: number } | null } {
  st.events = [];
  if (!st.started) { st.started = true; st.events.push('start'); }
  if (st.done) return { lure: null };
  const s = st.spec;
  if (Math.hypot(horse.x - s.to[0], horse.z - s.to[1]) <= s.radius) { st.done = true; st.events.push('done'); return { lure: null }; }
  if (horse.bolting) return { lure: null };
  // cross streets: every block along the lane she stops and looks
  const c = laneCoords(s, horse.x, horse.z), block = Math.floor(Math.max(0, c.along) / s.blockM);
  if (block > st.lastBlock) { st.lastBlock = block; st.pauseFor = HERD.cornerPause; st.events.push('corner'); }
  if (st.pauseFor > 0) { st.pauseFor -= dt; return { lure: null }; }
  const d = Math.hypot(horse.x - player.x, horse.z - player.z);
  if (d > s.push_m) return { lure: null };
  // away from the player, a few metres ahead, kept inside the lane box (soft walls: clamp, she turns at the edge)
  const ax = (horse.x - player.x) / (d || 1), az = (horse.z - player.z) / (d || 1);
  const tx = horse.x + ax * HERD.ahead, tz = horse.z + az * HERD.ahead;
  const t = laneCoords(s, tx, tz);
  const along = Math.max(-HERD.overshoot, Math.min(t.L + HERD.overshoot, t.along)), off = Math.max(-s.laneHalfWidth, Math.min(s.laneHalfWidth, t.off));
  return { lure: { x: s.from[0] + t.ux * along - t.uz * off, z: s.from[1] + t.uz * along + t.ux * off } };
}

export interface SootheState { need: number; got: number; withinM: number; done: boolean; holding: boolean }
export const SOOTHE = { seconds: 12, withoutSugarMul: 2, withinM: 2.5, walk: 1.6, breakR: 15 } as const;
export function startSoothe(o: { seconds?: number; withinM?: number; sugar: boolean }): SootheState {
  const base = o.seconds ?? SOOTHE.seconds;
  return { need: o.sugar ? base : base * SOOTHE.withoutSugarMul, got: 0, withinM: o.withinM ?? SOOTHE.withinM, done: false, holding: false };
}
/** One step: progress while held beside her at a walk; `broke` (sprint, gunfire, a horn close by) halves it. */
export function stepSoothe(st: SootheState, o: { dist: number; speed: number; sprinting: boolean; broke: boolean }, dt: number): 'progress' | 'broken' | 'done' | 'idle' {
  if (st.done) return 'done';
  if (o.broke || (o.sprinting && o.dist < 6)) { st.got /= 2; st.holding = false; return 'broken'; }
  if (!st.holding || o.dist > st.withinM || o.speed > SOOTHE.walk) return 'idle';
  st.got = Math.min(st.need, st.got + dt);
  if (st.got >= st.need) { st.done = true; return 'done'; }
  return 'progress';
}
