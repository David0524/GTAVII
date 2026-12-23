/**
 * Corner Pocket: eight-ball on a 1974 bar table, aim-assisted for touch (SIDE_AUDIT: "a pool minigame,
 * aim-assisted, with betting"). Headless and deterministic; UI draws `balls` and the ghost line for the chosen shot.
 *
 * A turn: pick an object ball and a pocket (the UI shows the line and how hard the shot is), then stop the power
 * meter (`timing` 0..1: 1 is the sweet spot). Whether it drops comes from the table: the cut angle, the distances,
 * any ball in the way, the meter, and the shooter's skill. Hard cuts and big power risk a scratch. The opponent
 * (a rating 0–100) takes the easiest shot he sees. Rules, simplified: solids or stripes are set by the first ball
 * potted; clear your group, then call the eight. Potting the eight early, or scratching on it, loses.
 * Table: 2.24 × 1.12 m (an 8-foot bar table's playing surface, 88 × 44 in), 6 pockets; ball 57 mm.
 */
import { Rng } from '../core/rng';

export const TABLE = { w: 2.24, h: 1.12, ball: 0.057, pocketR: 0.06 } as const;
export const POCKETS: readonly [number, number][] = [[0, 0], [TABLE.w / 2, 0], [TABLE.w, 0], [0, TABLE.h], [TABLE.w / 2, TABLE.h], [TABLE.w, TABLE.h]];
export interface Ball { n: number; x: number; y: number; in: boolean }
export type Group = 'solids' | 'stripes';
export interface ShotPlan { ball: number; pocket: number; cutDeg: number; dist: number; blocked: boolean; chance: number }
export interface PoolEvent { type: 'potted' | 'missed' | 'scratch' | 'foul' | 'won' | 'lost'; who: 'player' | 'opponent'; ball?: number }

const groupOf = (n: number): Group | 'eight' | null => (n === 0 ? null : n === 8 ? 'eight' : n < 8 ? 'solids' : 'stripes');

export class Pool {
  balls: Ball[] = [];
  turn: 'player' | 'opponent' = 'player';
  playerGroup: Group | null = null;
  over: null | 'player' | 'opponent' = null;
  events: PoolEvent[] = [];
  constructor(private rng: Rng, public playerSkill = 50, public opponentRating = 50) { this.rack(); }

  /** A broken rack: the break itself isn't played, the balls lie where the break left them. */
  rack() {
    const r = this.rng;
    this.balls = [{ n: 0, x: TABLE.w * 0.25, y: TABLE.h / 2, in: false }];
    for (let n = 1; n <= 15; n++) {
      let x = 0, y = 0;
      for (let k = 0; k < 40; k++) { x = r.range(0.15, TABLE.w - 0.15); y = r.range(0.12, TABLE.h - 0.12); if (this.balls.every((b) => Math.hypot(b.x - x, b.y - y) > TABLE.ball * 2.4)) break; }
      this.balls.push({ n, x, y, in: false });
    }
  }
  private cue() { return this.balls[0]; }
  private mine(who: 'player' | 'opponent'): Group | null { return this.playerGroup === null ? null : who === 'player' ? this.playerGroup : this.playerGroup === 'solids' ? 'stripes' : 'solids'; }
  /** balls this shooter may play right now */
  legal(who: 'player' | 'opponent') {
    const g = this.mine(who);
    const left = this.balls.filter((b) => !b.in && b.n !== 0 && b.n !== 8 && (g === null || groupOf(b.n) === g));
    if (g !== null && left.length === 0) return this.balls.filter((b) => b.n === 8 && !b.in);
    return left;
  }
  /** Geometry of a shot: cut angle, path length, whether a ball blocks either leg, and the make chance at perfect timing. */
  plan(ball: number, pocket: number, skill = this.playerSkill): ShotPlan {
    const c = this.cue(), b = this.balls[ball], [px, py] = POCKETS[pocket];
    const toPocket = [px - b.x, py - b.y], dp = Math.hypot(toPocket[0], toPocket[1]);
    // the ghost ball: where the cue must be at contact
    const gx = b.x - (toPocket[0] / dp) * TABLE.ball, gy = b.y - (toPocket[1] / dp) * TABLE.ball;
    const toGhost = [gx - c.x, gy - c.y], dg = Math.hypot(toGhost[0], toGhost[1]);
    const cos = (toGhost[0] * toPocket[0] + toGhost[1] * toPocket[1]) / (dg * dp || 1);
    const cutDeg = Math.acos(Math.max(-1, Math.min(1, cos))) * 180 / Math.PI;
    const blocked = this.balls.some((o) => !o.in && o.n !== 0 && o.n !== ball && (segDist(c.x, c.y, gx, gy, o.x, o.y) < TABLE.ball || segDist(b.x, b.y, px, py, o.x, o.y) < TABLE.ball));
    let chance = 0;
    if (cutDeg < 80 && !blocked) {
      const s = 0.55 + 0.4 * (skill / 100);
      chance = s * Math.pow(Math.cos(cutDeg * Math.PI / 180), 1.4) * Math.exp(-(dg + dp) / 5);
    }
    return { ball, pocket, cutDeg: Math.round(cutDeg), dist: +(dg + dp).toFixed(2), blocked, chance: +Math.min(0.98, chance).toFixed(3) };
  }
  /** Every legal shot for a shooter, easiest first (the UI's suggestions; the opponent's choice). */
  options(who: 'player' | 'opponent' = this.turn) {
    const skill = who === 'player' ? this.playerSkill : this.opponentRating;
    const out: ShotPlan[] = [];
    for (const b of this.legal(who)) for (let p = 0; p < POCKETS.length; p++) out.push(this.plan(b.n, p, skill));
    return out.sort((a, b) => b.chance - a.chance);
  }
  /** The player's shot: a ball, a pocket and the meter (1 = sweet spot). */
  shoot(ball: number, pocket: number, timing: number) {
    if (this.over || this.turn !== 'player' || !this.legal('player').some((b) => b.n === ball)) return null;
    return this.take('player', this.plan(ball, pocket), Math.max(0, Math.min(1, timing)));
  }
  /** The opponent plays the easiest shot he sees, with his own meter. Returns his result, or null if it's your turn. */
  opponentTurn() {
    if (this.over || this.turn !== 'opponent') return null;
    const best = this.options('opponent')[0] ?? null;
    const timing = Math.min(1, 0.6 + 0.4 * (this.opponentRating / 100) + this.rng.range(-0.1, 0.1));
    return best ? this.take('opponent', best, timing) : this.take('opponent', null, timing);
  }
  private take(who: 'player' | 'opponent', p: ShotPlan | null, timing: number) {
    const other = who === 'player' ? 'opponent' : 'player';
    const made = !!p && this.rng.chance(p.chance * (0.35 + 0.65 * timing));
    const scratch = !!p && this.rng.chance(0.02 + 0.08 * (p.cutDeg / 80) + (made ? 0.03 : 0) + 0.06 * (1 - timing));
    const ball = p?.ball;
    if (made && ball !== undefined) {
      this.balls[ball].in = true;
      if (ball === 8) { this.over = scratch || this.legal(who).length > 0 && this.legal(who)[0].n !== 8 ? other : who; this.event(this.over === who ? 'won' : 'lost', who, ball); return { made, scratch, over: this.over }; }
      if (this.playerGroup === null) this.playerGroup = who === 'player' ? groupOf(ball) as Group : groupOf(ball) === 'solids' ? 'stripes' : 'solids';
      this.event('potted', who, ball);
    } else this.event('missed', who, ball);
    if (scratch) {
      this.event('scratch', who);
      const c = this.cue(); c.x = TABLE.w * 0.25; c.y = TABLE.h / 2; // ball in hand, behind the line
      this.turn = other; return { made, scratch, over: this.over };
    }
    // the cue ends somewhere near the object ball's line (no english modelled)
    if (p) { const b = this.balls[p.ball], c = this.cue(); c.x = clamp(b.x + this.rng.range(-0.4, 0.4), 0.1, TABLE.w - 0.1); c.y = clamp(b.y + this.rng.range(-0.3, 0.3), 0.1, TABLE.h - 0.1); }
    if (!made) this.turn = other;
    return { made, scratch, over: this.over };
  }
  private event(type: PoolEvent['type'], who: 'player' | 'opponent', ball?: number) { this.events.push({ type, who, ...(ball !== undefined ? { ball } : {}) }); }
  /** Play the whole game out with a fixed meter for the player (bots and tests). */
  playOut(timing = 0.8, maxShots = 400) {
    for (let i = 0; i < maxShots && !this.over; i++) {
      if (this.turn === 'player') { const o = this.options('player')[0]; if (o) this.shoot(o.ball, o.pocket, timing); else { this.turn = 'opponent'; } }
      else this.opponentTurn();
    }
    return this.over;
  }
}
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
function segDist(ax: number, ay: number, bx: number, by: number, px: number, py: number) {
  const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L));
  return Math.hypot(ax + t * dx - px, ay + t * dy - py);
}
