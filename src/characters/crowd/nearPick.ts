/**
 * Who gets one of the near ring's full-detail bodies, and which built bodies are kept for a while without one.
 * Ranked by size on screen (distance), people in view first, those just outside it next, those behind last: by distance alone
 * two of High's ten bodies stood behind the camera while people in front stayed at mid detail (characters, oversight).
 */
export interface NearCand { /** camera distance (m) */ d: number; /** 2 in view, 1 just outside it, 0 behind */ view: 0 | 1 | 2; /** has a full-detail body */ built: boolean; /** its body is being built */ pending?: boolean; /** picked last time */ held: boolean; /** when it last held a slot (ms) */ heldAt: number;
  /** out: holds a slot; out: its built body stays, hidden */ slot?: boolean; keep?: boolean; score?: number }

/** a person just outside the view counts as this much further away; one behind comes after everyone else (metres added): at 3 times
 *  the distance, someone 4 m behind still beat someone 12 m in front */
const EDGE = 1.35, BEHIND = 100;
/** a person holding a slot, or whose body is built, counts as this much nearer: nobody swaps over a few centimetres */
const HELD = 0.75, BUILT = 0.88;

/** a body is asked for once someone has held a slot this long (ms): people swept past by a fast turn build nothing */
export const DWELL_MS = 150;
/** the camera turning faster than this (degrees a second, over the last 80 ms or so): nobody can read a face, so the choice is held
 *  and nothing is asked for until it slows. A full turn ends where it began and builds almost nothing */
export const FAST_TURN = 130;
/** Tells a fast turn from the camera's yaw (radians), call by call. */
export class TurnGate {
  private yaw = NaN; private t = 0; private rate = 0;
  update(yaw: number, now: number): boolean {
    const dt = (now - this.t) / 1000; if (dt <= 0) return this.rate > FAST_TURN;
    const d = Number.isNaN(this.yaw) ? 0 : Math.abs(Math.atan2(Math.sin(yaw - this.yaw), Math.cos(yaw - this.yaw))) * 180 / Math.PI;
    this.rate += (d / dt - this.rate) * Math.min(1, dt / 0.08); this.yaw = yaw; this.t = now;
    return this.rate > FAST_TURN;
  }
}

/** Marks `slot` on at most `slots` candidates and `keep` on built ones without a slot while all bodies, built or on the way, fit in slots + spare (the latest held first). Allocates nothing but the sort. */
export function pickNear(c: NearCand[], slots: number, spare: number): void {
  for (const a of c) { a.score = Math.max(0.5, a.d) * (a.view === 1 ? EDGE : 1) * (a.held ? HELD : a.built ? BUILT : 1) + (a.view === 0 ? BEHIND : 0); a.slot = a.keep = false; }
  c.sort((a, b) => a.score! - b.score!);
  for (let k = 0; k < c.length && k < slots; k++) c[k].slot = true;
  let room = slots + spare; for (const a of c) if (a.slot && (a.built || a.pending)) room--;
  for (; room > 0; room--) { let best: NearCand | null = null; for (let k = slots; k < c.length; k++) { const a = c[k]; if (a.built && !a.keep && (!best || a.heldAt > best.heldAt)) best = a; } if (!best) break; best.keep = true; }
}
