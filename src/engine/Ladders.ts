/**
 * Ladders in the running game (oversight, 24 Dec: a general skill; mission 8 needs it): walk up, a prompt, step on, climb up and down with the stick,
 * off at the top, over a parapet where there is one, and the last meters of a fire escape's hanging ladder by jumping for it or letting go.
 *
 * The movement itself is LadderClimb (characters/anim/Ladder.ts): hands and feet on the rungs, for any height. This file finds the ladder, says when
 * one can get on, turns the controls into up, down and stop, keeps the player's body in the physics where the drawn one is, and ends it. The marks come
 * from interiors (TraversalMark 'ladder' and 'drop_ladder', world space). Effects are injected, as in Elevators.ts, so tests climb without a scene.
 *
 * Forward on the stick is always up and back is always down, whichever way the camera looks. Sprint hurries, a bad leg or arm slows; jump lets go. Whoever is
 * knocked off, or lets go, falls from where they are. A moved player (a cutscene, another lead, a loaded game) is simply no longer on the ladder.
 */
import { LadderClimb, PACE, type ClimbPose, type LadderSpec } from '../characters/anim/Ladder';

/** a mark as interiors give it, in world space (src/interiors/spec.ts TraversalMark) */
export interface LadderMark {
  kind: string; a: [number, number, number]; b: [number, number, number]; n?: [number, number];
  first?: number; rung?: number; over?: number; land?: number; ground?: number; /** 1 locked */ flags?: number; name?: string;
}
export interface LadderDeps {
  /** the marks near the player */
  marks(): readonly LadderMark[];
  player(): { x: number; y: number; z: number; heading: number };
  /** puts the player's body there (feet; engine heading, 0 = facing -z) */
  place(x: number, y: number, z: number, heading: number): void;
  /** the shoulders over the soles (m) */
  shoulder?(): number;
  /** may the player climb now (gameplay's canMove) */
  may?(kind: 'ladder' | 'dropLadder'): { ok: boolean; reason?: string };
  /** a bad leg or arm: 0 well .. 1 */
  hurt?(): number;
  /** meters climbed up, for the breath it costs, when one is off again */
  climbed?(kind: 'ladder' | 'dropLadder', meters: number): void;
  /** looking clearly up (1) or down (-1), else 0: on a landing, where one flight ends and the next begins, it says which is meant */
  look?(): number;
  /** how far it is free from here that way (m), at most `most`: a rail behind the foot of a stair */
  room?(x: number, y: number, z: number, dx: number, dz: number, most: number): number;
  /** came down through the air from this high (m) */
  landed?(height: number): void;
}
/** how near the place to stand the prompt shows, and how far off its height still counts (m) */
const REACH = 0.95, LEVEL = 0.7;
/** the body goes from where it stood to the ladder in this long (s) */
const SETTLE = 0.4;
/** half a body's width and a little (m) */
const BODY = 0.34;

export function specOf(m: LadderMark): LadderSpec | null {
  if ((m.kind !== 'ladder' && m.kind !== 'drop_ladder' && m.kind !== 'stair' && m.kind !== 'fe_stair') || !m.n || m.b[1] - m.a[1] < 1.2) return null;
  const l = Math.hypot(m.n[0], m.n[1]) || 1, out: [number, number] = [m.n[0] / l, m.n[1] / l], dx = m.b[0] - m.a[0], dz = m.b[2] - m.a[2], ahead = -(dx * out[0] + dz * out[1]), aside = Math.abs(dx * out[1] - dz * out[0]);
  // a steep stair is a ladder that leans: its head is as far in as it is
  if (m.kind === 'stair' || m.kind === 'fe_stair') { const lean = ahead / (m.b[1] - m.a[1]); return lean > 0.05 && lean < 0.85 && aside < 0.3 ? { foot: m.a, top: m.b[1], out, rung: m.rung, first: m.first, over: Math.max(m.over ?? 0, 0.85), land: m.land, lean, past: 0.12 } : null; }
  // straight on over the top is what the climb does by itself; a place to the side of the ladder, or on the climber's own side of it, is stepped to
  const exit = aside > 0.3 || ahead < -0.3 ? ([m.b[0], m.b[2]] as [number, number]) : undefined;
  return { foot: m.a, top: m.b[1], out, rung: m.rung, first: m.first, over: m.over, land: m.land, ground: m.ground, exit };
}

interface Near { mark: LadderMark; spec: LadderSpec; from: 'foot' | 'top'; d: number }
export class Ladders {
  private climb: LadderClimb | null = null; private kind: 'ladder' | 'dropLadder' = 'ladder';
  private from = { x: 0, y: 0, z: 0, yaw: 0 }; private settle = 0; private last = { x: 0, y: 0, z: 0 }; private high = 0; private low = 0; private fell = 0;
  mark: LadderMark | null = null;
  constructor(private d: LadderDeps) {}

  get climbing() { return this.climb !== null; }
  get state() { return this.climb ? { phase: this.climb.phase, rungs: +this.climb.s.toFixed(2), of: this.climb.s1, name: this.mark?.name } : null; }

  /** where one stands at the foot and at the top of a ladder */
  private ends(spec: LadderSpec) {
    const at = (from: 'foot' | 'top') => { const c = new LadderClimb(spec, from, this.d.shoulder?.()), r = c.at().root; return { x: r.x, y: from === 'foot' ? spec.ground ?? spec.foot[1] : r.y, z: r.z }; };
    return { foot: at('foot'), top: at('top') };
  }
  private endsOf = new WeakMap<LadderMark, { spec: LadderSpec; foot: { x: number; y: number; z: number }; top: { x: number; y: number; z: number } } | null>();
  private near(): Near | null {
    const p = this.d.player(), at: Partial<Record<'foot' | 'top', Near>> = {};
    for (const m of this.d.marks()) {
      if ((m.flags ?? 0) & 1) continue;
      let e = this.endsOf.get(m); if (e === undefined) { const spec = specOf(m); e = spec ? { spec, ...this.ends(spec) } : null; this.endsOf.set(m, e); } if (!e) continue;
      for (const from of ['foot', 'top'] as const) { const q = e[from], d = Math.hypot(q.x - p.x, q.z - p.z); if (d < REACH && Math.abs(q.y - p.y) < LEVEL && (!at[from] || d < at[from]!.d)) at[from] = { mark: m, spec: e.spec, from, d }; }
    }
    const up = at.foot, down = at.top; if (!up || !down || Math.abs(up.d - down.d) > 0.45) return !up || (down && down.d < up.d) ? down ?? null : up;
    // both within reach: where the player looks, else on the way he was going
    const way = Math.sign(this.d.look?.() ?? 0) || this.went; return way < 0 ? down : up;
  }
  /** the way of the last climb: 1 up, -1 down */
  private went = 1;
  /** the use button's label, or null where there is no ladder */
  prompt(): string | null {
    if (this.climb) return null; const n = this.near(); if (!n) return null;
    const hangs = n.spec.foot[1] - (n.spec.ground ?? n.spec.foot[1]) > 0.5, v = this.d.may?.(hangs ? 'dropLadder' : 'ladder'); if (v && !v.ok) return null;
    return n.from === 'top' ? 'Climb down' : hangs ? 'Jump for the ladder' : 'Climb up';
  }
  use(): boolean {
    if (this.climb || !this.prompt()) return false; const n = this.near()!, p = this.d.player();
    this.climb = new LadderClimb(n.spec, n.from, this.d.shoulder?.()); this.mark = n.mark; this.kind = this.climb.hanging ? 'dropLadder' : 'ladder';
    this.from = { x: p.x, y: p.y, z: p.z, yaw: p.heading + Math.PI }; this.settle = 0; this.last = { x: p.x, y: p.y, z: p.z }; this.high = this.low = p.y; this.fell = 0;
    this.down = n.from === 'top' ? 1 : 0; return true;
  }
  /** at the top one has to go down over the edge before the stick says anything: until both feet are on the rungs */
  private down = 0;

  /** up: the stick, forward 1 .. back -1. Returns the pose for Character.setClimb, or null when off the ladder. */
  update(dt: number, up: number, hurry = false, letGo = false): ClimbPose | null {
    const c = this.climb; if (!c) return null; const p = this.d.player();
    if (Math.hypot(p.x - this.last.x, p.y - this.last.y, p.z - this.last.z) > 0.6) { this.off(); return null; } // somebody put the player elsewhere
    const hurt = Math.min(1, Math.max(0, this.d.hurt?.() ?? 0)), pace = hurt > 0.15 ? PACE.calm + (PACE.hurt - PACE.calm) * hurt : hurry ? PACE.hurry : PACE.calm;
    if (letGo && this.settle >= 1 && c.phase === 'on') this.release();
    this.settle = Math.min(1, this.settle + dt / SETTLE); let way = Math.abs(up) > 0.25 ? Math.sign(up) : 0;
    if (this.down) { way = -1; if (c.phase !== 'off') this.down = 0; }
    // still walking up to it: the hands are already reaching, nobody climbs yet
    if (this.settle >= 0.6 || this.down || c.phase === 'jump') c.update(dt, way, pace);
    const P = c.at(), r = P.root, k = 1 - (1 - this.settle) ** 2;
    if (this.settle < 1) { r.set(this.from.x + (r.x - this.from.x) * k, this.from.y + (r.y - this.from.y) * k, this.from.z + (r.z - this.from.z) * k); const w = Math.atan2(Math.sin(P.yaw - this.from.yaw), Math.cos(P.yaw - this.from.yaw)); P.yaw = this.from.yaw + w * k; for (const q of ['l', 'r'] as const) { P.hands[q].w *= Math.max(0, this.settle * 2 - 1) ** 2; P.feet[q].w *= k; } }
    // off at the foot, a platform's rail close behind: he stands nearer the stair than on open ground, not in the rail
    if ((c.phase === 'away' || (c.phase === 'done' && c.ended === 'foot')) && this.d.room && !c.hanging) {
      const F = c.spec.foot, o = c.out, d = (r.x - F[0]) * o.x + (r.z - F[2]) * o.z; this.free ??= this.d.room(F[0], F[1] + 0.6, F[2], o.x, o.z, 1.2); const over = Math.max(0, d - Math.max(0, this.free - BODY));
      const e = c.phase === 'done' ? 1 : Math.min(1, c.t / 0.45); r.x -= o.x * over * e; r.z -= o.z * over * e;
    }
    this.low = Math.min(this.low, r.y); this.high = Math.max(this.high, r.y); this.last = { x: r.x, y: r.y, z: r.z };
    const heading = Math.atan2(Math.sin(P.yaw + Math.PI), Math.cos(P.yaw + Math.PI)); this.d.place(r.x, r.y, r.z, heading);
    if (c.phase === 'done') { if (this.fell > 0) this.d.landed?.(Math.max(0, this.fell - r.y)); this.off(); return null; }
    return P;
  }
  private free: number | null = null;
  private release() { const c = this.climb!; this.fell = this.last.y; c.letGo(); }
  /** hit, shot or grabbed: the hands come off and the climber falls */
  knockOff() { if (this.climb && this.climb.phase !== 'drop' && this.climb.phase !== 'done') { this.down = 0; this.release(); } }
  /** off it, wherever that is (a cutscene, a loaded game) */
  off() { if (!this.climb) return; if (this.high - this.low > 0.3 && this.climb.ended === 'top') this.d.climbed?.(this.kind, this.high - this.low); if (this.climb.ended) this.went = this.climb.ended === 'top' ? 1 : -1; this.free = null; this.climb = null; this.mark = null; this.fell = 0; }
}
