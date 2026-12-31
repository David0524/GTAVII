/**
 * Mission agents (oversight / gameplay request 31): live quarries, tails and pursuers for chase, tail and escape
 * objectives, and a debug driver for gameplay's test bot. One person or one car each, on the same sidewalks and lanes
 * as everyone else. The sim moves and measures (distance, street line of sight, cornered, suspicion); gameplay decides
 * the outcome (caught, lost, shaken).
 *
 *  - quarry:  flees `target`. On foot it plans over the walk graph to corners it reaches before the target does, and
 *             tires: a sprint a little faster than the player's, then runs with stops for breath (the player sprints
 *             at 6.0 for about 9 s, then runs at 3.4). `route`: the way he'd like to go. By car it picks each turn that
 *             takes it away, squeezes past queues and runs lights when the junction is clear.
 *  - tail:    walks or drives `route` like anyone, and grows suspicious of a target who comes too close or stares.
 *             Made (notice 1), it runs.
 *  - pursuer: goes for the target while it can see it, then for where it last saw it, looks about, and gives up after
 *             `loseS` unseen. Not police: no siren, no wrong-way runs, no ramming.
 *  - driver:  a mission car on `route`, or after `target` (a rival cab, an ice truck): an ordinary traffic driver.
 *             `ghost` (debug switch only): it ignores the player actor, standing in for the player's own cab, and
 *             after 15 s in a jam the cars in front of it are removed.
 *
 * With no actor for the target (a cutscene) everything measured holds where it was. An agent that can't be placed
 * says so: event missionAgent {id, what: 'failed', reason}.
 *
 * Nothing here runs, and no random number is drawn, until an agent is started: the street without one is unchanged.
 */
import type { CopState, Ped, SimCore, Vehicle } from './state';
import { hyp, projectOnPoly, sampleAt } from './geom';
import { LinkKind, Turn, WalkKind } from './laneFormat';
import type { VehicleClass } from '../shared/traffic';
import { agentRunAt, agentWalk, dashClear, despawnPed, setPedGoal, sidewalkAt, spawnPedNear } from './peds';
import { offLimits } from './simBounds';
import { despawnVehicle, honk, makeVehicle } from './traffic';
import { vehDensity } from './state';
import { chaseCanTurn, chaseFollow, chaseTurn, endChase, startChase, type ChaseLevel } from './chasedrive';
import { fleeConnector, freeLaneSpot, nearestLane, ownLaneConnector, routeConnectorTo } from './police';

/** a pursuer on foot: this long he makes for them without having seen them (s); and how he tires (after s, over s, to this much less) */
const FIND_S = 25, TIRES = { from: 10, over: 10, by: 0.16 } as const;
export type AgentRole = 'quarry' | 'tail' | 'pursuer' | 'driver';
export interface AgentSpec {
  /** the caller's handle; starting the same id again replaces it */
  id: string; role: AgentRole; body: 'foot' | 'car'; x: number; z: number;
  /** external actor id (default 'player') or another agent's handle */
  target?: string;
  /** cast id drawn by the renderer; archetype for the body (default: a plain walker / driver) */
  cast?: string; archetype?: string; vclass?: VehicleClass; variant?: number;
  /** tail, driver: where they go; `loop` starts over at the end. quarry on foot: corners he'd rather head for */
  route?: { x: number; z: number }[]; loop?: boolean;
  /** driver: stands in for the player's own car (needs enableDebugDriver) */
  ghost?: boolean;
  /** by car, in a chase or a race: how good a driver (easy, normal, hard) and how reckless (0..1, 0.6) */
  level?: ChaseLevel; temper?: number;
  /** driver by car on a route: racing the player there. Drives harder when behind, eases off when well ahead */
  race?: boolean;
  /** driver by car on a route: he goes with the player and slows down when that one is farther off than this (m) */
  waits?: number;
  /** tail: never suspects anything */
  oblivious?: boolean;
  /** top speed, m/s */
  speed?: number;
  /** tail: how close is too close (default 9 m on foot, 14 m by car) */
  noticeM?: number;
  /** pursuer: seconds unseen before giving up (default 12 on foot, 25 by car: the one-ways take it round the block) */
  loseS?: number;
}
export type AgentState = 'flee' | 'cornered' | 'walk' | 'wary' | 'made' | 'chase' | 'search' | 'lost' | 'drive' | 'arrived';
export interface MissionAgentView {
  id: string; role: AgentRole; body: 'foot' | 'car'; agentId: number;
  x: number; z: number; yaw: number; speed: number;
  /** to the target (m); whether there's a clear line along the street; seconds since there was */
  distance: number; visible: boolean; unseenS: number;
  /** seconds in a row within CLOSE_M of the target */
  closeS: number;
  cornered: boolean;
  /** tail: suspicion 0..1 */
  notice: number;
  state: AgentState;
}

const TAIL_PACE = 1.55;
const THIN = 0.5; // share of the usual traffic while a car chase is on
const CLOSE_M = 6, SEE_FOOT = 120, SEE_CAR = 170;
/** quarry on foot: the sprint he starts with and how long he has of it; then runs of STINT_S with BREATH_S between, slower
 *  than the player's run (3.4), so a player with no sprint left still gains on him now and then */
const RUN_FRESH = 6.3, RUN_SPENT = 4.4, RUN_BREATH = 2.7, WIND_S = 9, STINT_S = 8, BREATH_S = 4;

interface Agent {
  spec: AgentSpec; v: Vehicle | null; p: Ped | null; view: MissionAgentView;
  tx: number; tz: number; tvx: number; tvz: number; hasT: boolean;
  lastX: number; lastZ: number; seeT: number; planT: number; wind: number; stuckT: number; leg: number;
  /** crossings he's given up on for now: edge -> seconds left */
  /** pursuer on foot: seconds after them; has had them in sight */ after?: number; sighted?: boolean;
  banned: Map<number, number>; /** whoever is after him is in a car */ tcar: boolean; sight: boolean | null; glanceT: number; glance: number; jam: number; run: number; salt: number; held: boolean; /** seconds more of shouldering past whoever's in the way; seconds he's looked straight at them; tackled */ shove: number; jukeT: number; /** where along his block he was last getting on */ atE: number; atS: number; lookT: number; down: boolean; dest: number;
}

export class MissionAgents {
  readonly list: Agent[] = [];
  readonly views: MissionAgentView[] = [];
  debugDriver = false;
  constructor(private S: SimCore) {}

  start(spec: AgentSpec): number {
    const S = this.S;
    this.stop(spec.id, 'remove');
    if (spec.ghost && !this.debugDriver) return this.fail(spec, 'ghost needs enableDebugDriver(true)');
    let p: Ped | null = null, v: Vehicle | null = null;
    if (spec.body === 'foot') {
      const arch = S.reg.list.find((a) => a.def.id === (spec.archetype ?? spec.cast)) ?? S.reg.list.find((a) => a.behaviour === 'walker');
      // a pursuer: as far off as he was asked for. The sidewalk nearest to that point can be much nearer to the one he is after (M5 at the Pennsylvania:
      // 19 m instead of 28), so he comes from another side then
      const t0 = spec.role === 'pursuer' ? this.where(spec.target ?? 'player') : null; let at = { x: spec.x, z: spec.z };
      if (t0) { const vx = spec.x - t0.x, vz = spec.z - t0.z, L = hyp(vx, vz); let best = -1;
        for (const k of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, Math.PI]) { const c = Math.cos(k), s = Math.sin(k), x = t0.x + vx * c - vz * s, z = t0.z + vx * s + vz * c, q = sidewalkAt(S, x, z, 60); if (!q) continue; const d = hyp(q[0] - t0.x, q[1] - t0.z); if (d > best) { best = d; at = { x, z }; } if (d >= L * 0.9) break; } }
      p = arch ? spawnPedNear(S, at.x, at.z, arch, 60) : null;
      if (!p) return this.fail(spec, 'no sidewalk within 60 m');
      if (spec.cast) p.castId = spec.cast;
      if (spec.variant !== undefined) p.variant = spec.variant;
      p.scriptId = spec.id;
      // from where the caller put him (a cab door), onto the sidewalk
      const e = S.net.g.walkEdges[p.edge]; sampleAt(e.pts, S.net.walkCum[p.edge], p.s, tmp);
      if (!t0 && hyp(tmp[0] - spec.x, tmp[1] - spec.z) < 12) { p.x = p.px = spec.x; p.z = p.pz = spec.z; }
      agentWalk(S, p, [], p.dir, 1.4);
      if (hyp(tmp[0] - p.x, tmp[1] - p.z) > 1) { p.state = 'free'; p.then = 'attach'; p.toEdge = p.edge; p.toS = p.s; p.tx = tmp[0]; p.tz = tmp[1]; }
    } else {
      const arch = S.reg.list.find((a) => a.def.id === spec.archetype) ?? S.reg.list.find((a) => a.behaviour === 'driver');
      // facing the way it wants to go: a car on the far side of a two-way street, or on a one-way the wrong way, would
      // spend the first half minute going round the block
      const tg = this.where(spec.target ?? 'player'), to = spec.route?.[0] ?? tg, away = spec.role === 'quarry' ? -1 : 1;
      const spot = arch ? freeLaneSpot(S, spec.x, spec.z, to ? (l, s) => {
        sampleAt(S.net.g.links[l].pts, S.net.cum[l], s, tmp); const dx = to.x - tmp[0], dz = to.z - tmp[1], d = hyp(dx, dz);
        return d < 6 ? 0 : 25 * (1 - away * (dx * tmp[2] + dz * tmp[3]) / d);
      } : undefined) : null;
      if (!arch || !spot) return this.fail(spec, 'no free lane within 80 m');
      const cls = spec.vclass ?? 'sedan';
      v = makeVehicle(S, cls === 'taxi' ? 'cab' : 'car', cls, arch, spot.lane, spot.s);
      if (spec.variant !== undefined) v.variant = spec.variant;
      v.fare = false; v.fareT = Infinity; v.v = 0;
      const hot = spec.role === 'quarry' || spec.role === 'pursuer' || (spec.role === 'driver' && !!spec.target);
      v.cop = { id: v.id, kind: 'car', role: 'mission', precinct: '', mode: 'pursue', x: spec.x, z: spec.z, cx: spec.x, cz: spec.z, radius: 0, yaw: 0, target: null, urgent: hot,
        siren: hot, maxSpeed: spec.speed ?? (hot ? 19 : 13), route: [], arrived: false, stuckT: 0, blockIds: 0,
        quiet: true, jamT: 0, flee: spec.role === 'quarry' ? { x: spec.x, z: spec.z, vx: 0, vz: 0 } : null, pace: hot ? 1.2 : 0.95, ghost: spec.ghost ? 'player' : undefined, chaseId: spec.role === 'pursuer' ? spec.target ?? 'player' : undefined } as CopState;
    }
    const id = p ? p.id : v!.id;
    const view: MissionAgentView = { id: spec.id, role: spec.role, body: spec.body, agentId: id, x: spec.x, z: spec.z, yaw: 0, speed: 0, distance: 9999, visible: false, unseenS: 0, closeS: 0, cornered: false, notice: 0,
      state: spec.role === 'quarry' ? 'flee' : spec.role === 'tail' ? 'walk' : spec.role === 'pursuer' ? 'chase' : 'drive' };
    const a: Agent = { spec, p, v, view, tx: spec.x, tz: spec.z, tvx: 0, tvz: 0, hasT: false, lastX: spec.x, lastZ: spec.z, seeT: 0, planT: 0, wind: WIND_S, stuckT: 0, leg: 0,
      banned: new Map(), tcar: false, sight: null, glanceT: 6, glance: 0, jam: 0, run: 0, salt: (id * 2654435761) >>> 0, held: false, shove: 0, jukeT: 0, atE: -1, atS: 0, lookT: 0, down: false, dest: -1 };
    this.list.push(a); this.views.push(view);
    this.measure(a, 0);
    a.lastX = a.tx; a.lastZ = a.tz; // (a pursuer starts out knowing where you are)
    this.write(a);
    return id;
  }

  /** remove: gone; ambient: becomes an ordinary walker or driver; hold: stands there (a dialogue follows) */
  stop(id: string, how: 'remove' | 'ambient' | 'hold' = 'remove'): boolean {
    const i = this.list.findIndex((a) => a.spec.id === id); if (i < 0) return false;
    const a = this.list[i], S = this.S;
    if (how === 'hold') {
      if (a.p) { this.release(a.p); if (!this.grounded(a, a.p)) setPedGoal(S, a.p, { kind: 'act', name: 'idle' }); if (a.spec.role === 'quarry') this.turnToPlayer(a.p); }
      if (a.v) { a.v.cop!.pace = 0; a.v.cop!.flee = null; if (a.v.chase) a.v.chase.pace = 0; }
      a.held = true; return true;
    }
    this.list.splice(i, 1); this.views.splice(i, 1);
    if (a.p?.alive) { this.release(a.p); if (how === 'remove') { despawnPed(S, a.p); S.stats.despawnedP++; } else { a.p.castId = undefined; a.p.scriptId = undefined; setPedGoal(S, a.p, null); } }
    if (a.v?.alive) { if (how === 'remove') despawnVehicle(S, a.v); else { a.v.cop = null; a.v.want = -1; endChase(a.v); } }
    return true;
  }
  /** caught: he turns to who has him (M3: the fare owned up with his back to Teddy) */
  private turnToPlayer(p: Ped) { const pl = this.S.actors.find((q) => q.kind === 'player'); if (pl) p.faceYaw = Math.atan2(-(pl.x - p.x), -(pl.z - p.z)); }
  /** Tackled (setGoal act 'tackled'): down, then up, then he stands where he fell. True while that's his business. */
  private grounded(a: Agent, p: Ped): boolean {
    if (p.state === 'act' && (p.actName === 'tackled' || p.actName === 'getUp')) {
      if (!a.down) { a.down = true; a.glance = 0; a.view.cornered = true; a.view.state = 'cornered'; this.say(a, 'tackled'); }
      return true;
    }
    if (a.down && p.state !== 'act') { setPedGoal(this.S, p, { kind: 'act', name: 'idle' }); this.turnToPlayer(p); }
    return a.down;
  }
  private release(p: Ped) { p.roadLeg = false; p.speed = 1.35; }
  setSight(id: string, visible: boolean | null) { const a = this.list.find((q) => q.spec.id === id); if (a) a.sight = visible; }

  private thinT = 0;
  /** A car chase in full evening traffic is a queue. While one is on, fewer cars about: fewer come, and those the
   *  camera can't see go, the ones nearest the chase first. */
  private thinTraffic(h: number) {
    const S = this.S, a = this.list.find((q) => q.v?.alive && !q.held && (q.v.cop!.urgent || q.spec.role === 'driver') && q.view.state !== 'lost' && q.view.state !== 'arrived');
    S.thin = a ? THIN : 1;
    if (!a || (this.thinT -= h) > 0) return;
    this.thinT = 0.1;
    if (S.vehicles.length <= S.maxVehicles * vehDensity(S.minute) * THIN) return;
    const v = a.v!; let best: Vehicle | null = null, bd = Infinity;
    for (const w of S.vehicles) {
      if (!w.alive || w.state !== 'drive' || w.cop || w.ride || w.dest || w.hail || w.kind === 'bus' || w.kind === 'service' || w.stopLink >= 0) continue;
      const d = hyp(w.x - v.x, w.z - v.z); if (d < bd && !this.seen(w)) { bd = d; best = w; }
    }
    if (best) { despawnVehicle(S, best); S.stats.despawnedV++; }
  }
  step(h: number) {
    this.thinTraffic(h);
    for (let i = this.list.length - 1; i >= 0; i--) {
      const a = this.list[i];
      if (!(a.p ? a.p.alive && a.p.state !== 'dead' && a.p.state !== 'external' : a.v!.alive)) {
        if (a.p?.alive && a.p.state === 'external') continue; // (gameplay has hold of him: releasePed)
        this.list.splice(i, 1); this.views.splice(i, 1);
        this.S.emit('missionAgent', { id: a.spec.id, what: 'gone' }); continue;
      }
      this.measure(a, h);
      if (a.p && this.grounded(a, a.p)) { this.write(a); continue; }
      if (!a.held) { if (a.p) this.stepFoot(a, a.p, h); else this.stepCar(a, a.v!, h); }
      this.write(a);
    }
  }

  // ---------------------------------------------------------------- measuring
  private where(id: string): { x: number; z: number } | null {
    for (const q of this.S.actors) if (q.id === id || (id === 'player' && q.kind === 'player')) return q;
    for (const q of this.list) if (q.spec.id === id) return q.p ?? q.v; return null;
  }
  private measure(a: Agent, h: number) {
    const S = this.S, w = a.view, me = a.p ?? a.v!, id = a.spec.target ?? 'player';
    a.hasT = false;
    for (const q of S.actors) if (q.id === id || (id === 'player' && q.kind === 'player')) { a.tx = q.x; a.tz = q.z; a.tvx = q.vx; a.tvz = q.vz; { const car = q.radius > 1.2; if (a.tcar && !car) { a.wind = WIND_S + 4; a.run = 0; a.planT = 0; a.jukeT = 0; } a.tcar = car; } /* (out of the car and after him on foot: he finds another sprint, as they have) */ a.hasT = true; break; }
    if (!a.hasT) for (const q of this.list) if (q.spec.id === id && q !== a) { const b = q.p ?? q.v!; a.tx = b.x; a.tz = b.z; a.tvx = -Math.sin(b.yaw) * b.v; a.tvz = -Math.cos(b.yaw) * b.v; a.hasT = true; break; }
    if (!a.hasT) return; // (a cutscene: hold)
    const d = hyp(a.tx - me.x, a.tz - me.z);
    w.distance = d; w.closeS = d < CLOSE_M ? w.closeS + h : 0;
    if ((a.seeT -= h) <= 0) { a.seeT = 0.2; w.visible = a.sight ?? (d < (a.p ? SEE_FOOT : SEE_CAR) && streetSight(S, me.x, me.z, a.tx, a.tz)); }
    if (w.visible) w.unseenS = 0; else w.unseenS += h;
    if (w.unseenS < (a.p ? 2 : 6)) { a.lastX = a.tx; a.lastZ = a.tz; } // (saw which way they went round the corner)
  }
  private write(a: Agent) { const b = a.p ?? a.v!, w = a.view; w.x = b.x; w.z = b.z; w.yaw = b.yaw; w.speed = b.v; }
  private fail(spec: AgentSpec, reason: string) { this.S.emit('missionAgent', { id: spec.id, what: 'failed', reason }); return -1; }
  private say(a: Agent, what: string) { this.S.emit('missionAgent', { id: a.spec.id, what }); }

  /** a tail's suspicion: too close (more so in front of him, or when he looks round), or stared at */
  private suspect(a: Agent, h: number) {
    const w = a.view; if (!a.hasT || w.state === 'made' || a.spec.oblivious) return;
    const S = this.S, b = a.p ?? a.v!, R = a.spec.noticeM ?? (a.p ? 9 : 14), d = w.distance;
    let rate = -0.075; if (!w.visible) a.lookT = 0;
    if (w.visible) {
      const ahead = d > 0.1 ? (-Math.sin(b.yaw) * (a.tx - b.x) - Math.cos(b.yaw) * (a.tz - b.z)) / d : 1; // (behind him: he hears steps, or it's in his mirror)
      const looks = a.glance > 0 || ahead > 0.2;
      a.lookT = ahead > 0.85 ? a.lookT + h : 0; // (looking straight at them)
      const far = a.lookT > 3 || (looks && hyp(a.tvx, a.tvz) > 3); // out of his usual notice: only someone running, or right there in front of him for a while
      const idle = d > 4 && hyp(a.tvx, a.tvz) < 0.3; // (someone standing about on the street is nobody in particular)
      if (d < R && idle) rate = -0.03;
      else if (d < R) rate = 0.25 * (1.6 - d / R) * (looks ? 1.5 : 0.6);
      else if (far && d < R * 2.5) rate = 0.05;
      const v = d < R || far ? S.view : null; // stared at: the camera held on him from near enough to feel
      if (v && d < R * 2.5) { const vx = b.x - v.x, vz = b.z - v.z, vd = hyp(vx, vz) || 1; if ((vx * v.dx + vz * v.dz) / vd > 0.985 && looks) rate = idle ? 0.05 : Math.max(rate, 0.02) + 0.1; }
    }
    w.notice = Math.max(0, Math.min(1, w.notice + rate * h));
    if (w.notice >= 1) {
      w.state = 'made'; a.planT = 0; a.wind = WIND_S; a.glance = 0; this.say(a, 'noticed');
      if (a.v) { const c = a.v.cop!; c.flee = { x: a.tx, z: a.tz, vx: a.tvx, vz: a.tvz }; c.siren = true; c.urgent = true; c.maxSpeed = a.spec.speed ?? 19; }
    } else if (w.state !== 'arrived') w.state = w.notice > 0.45 ? 'wary' : a.p ? 'walk' : 'drive';
  }

  // ---------------------------------------------------------------- on foot
  private stepFoot(a: Agent, p: Ped, h: number) {
    const role = a.spec.role, w = a.view;
    if (role === 'tail') this.suspect(a, h);
    if (role === 'quarry' || w.state === 'made') { this.fleeFoot(a, p, h); return; }
    if (role === 'pursuer') { this.chaseFoot(a, p, h); return; }
    // tail: along the route; a look back now and then (more often once wary)
    if (a.glance > 0) { if ((a.glance -= h) <= 0) a.planT = 0; return; }
    if (w.state === 'arrived') return;
    if (a.hasT && role === 'tail' && p.state === 'walk' && !p.onRoad && a.stuckT < 0.8 && (a.glanceT -= h) <= 0) {
      a.salt = (Math.imul(a.salt, 1664525) + 1013904223) >>> 0;
      a.glanceT = (w.state === 'wary' ? 5 : 11) + (a.salt >>> 24) / 40; a.glance = 1.3;
      setPedGoal(this.S, p, { kind: 'act', name: 'look', duration: 1.3 }); return;
    }
    // stuck in a crowd, or behind someone who won't move (the player too): "excuse me", and he shoulders past
    // (not a metre further along: a sidestep isn't progress)
    if (p.edge !== a.atE || Math.abs(p.s - a.atS) > 1 || (p.state !== 'walk' && p.state !== 'act')) { a.atE = p.edge; a.atS = p.s; a.stuckT = 0; } else a.stuckT += h;
    if (a.stuckT > 1.2) a.shove = 1; else if (a.shove > 0) a.shove -= h;
    if (p.goal) { p.goal.speed = Math.min(a.spec.speed ?? 9, w.state === 'wary' ? 1.9 : TAIL_PACE); p.goal.dash = a.shove > 0 || (p.state === 'waitCross' && p.timer > 10); /* (long enough: over in the first gap) */ p.goal.balked = a.stuckT > 3 ? 2 : a.stuckT > 1.8 ? 1 : 0; }
    const wp = a.spec.route?.[a.leg]; if (!wp) return;
    if (hyp(wp.x - p.x, wp.z - p.z) < 14 || (p.state === 'hold' && !p.path.length && a.dest === a.leg) || (a.stuckT > 12 && hyp(wp.x - p.x, wp.z - p.z) < 25)) { // (or as near as he'll get: a crowd between him and it)
      if (a.leg + 1 < a.spec.route!.length) { a.leg++; a.planT = 0; }
      else if (a.spec.loop) { a.leg = 0; a.planT = 0; }
      else { w.state = 'arrived'; setPedGoal(this.S, p, { kind: 'act', name: 'idle' }); this.say(a, 'arrived'); return; }
    }
    if ((a.planT -= h) <= 0 && p.state !== 'free' && !(p.state === 'waitCross' && p.goal && a.dest === a.leg)) { a.planT = 8; // (at a kerb he keeps his place: planning again would start the wait over)
      a.dest = a.leg; const q = a.spec.route![a.leg]; planTo(this.S, p, q.x, q.z, TAIL_PACE); }
  }

  private fleeFoot(a: Agent, p: Ped, h: number) {
    const S = this.S, w = a.view, d = w.distance;
    // wind: hard running tires him, a lead lets him ease off and get some back
    const hot = a.hasT && d < 45;
    a.wind = Math.max(-STINT_S - BREATH_S, Math.min(Math.max(WIND_S, a.wind), a.wind + (hot ? -h : a.wind > 0 ? 0.3 * h : h)));
    if (a.wind <= -STINT_S - BREATH_S) a.wind = 0;
    if (hot) a.run += h;
    const k = (a.spec.speed ?? RUN_FRESH) / RUN_FRESH, worn = 1 - 0.18 * Math.max(0, Math.min(1, (a.run - 35) / 30)); // (half a minute flat out, and it tells)
    const pace = !a.hasT ? 1.5 : d > 80 ? (a.spec.route ? 3.2 : 2.2) : d > 45 ? (a.spec.route ? 3.8 : 3.2) : k * (a.wind > 3 ? RUN_FRESH : a.wind > 0 ? RUN_SPENT + (RUN_FRESH - RUN_SPENT) * a.wind / 3 : (a.wind > -STINT_S ? RUN_SPENT : RUN_BREATH) * worn);
    if (p.goal) p.goal.speed = pace;
    p.speed = pace; // (getting back to the sidewalk, too)
    if (w.cornered) {
      if (d > 12) { w.cornered = false; if (w.state === 'cornered') w.state = 'flee'; a.planT = 0; } else return;
    }
    a.stuckT = p.v < 0.5 && p.state !== 'free' ? a.stuckT + h : 0;
    for (const [e, t] of a.banned) if (t <= h) a.banned.delete(e); else a.banned.set(e, t - h);
    if (p.state === 'waitCross' && a.stuckT > 0.4 && !a.banned.has(p.toEdge)) { a.banned.set(p.toEdge, 4); a.planT = 0; } // (traffic: another way)
    if (p.state === 'walk' && p.path.length && d < 45) { // a few strides short of the kerb he looks: cars coming, and he turns without stopping
      const nx = p.path[0], g = S.net.g, left = p.dir > 0 ? S.net.walkLen[p.edge] - p.s : p.s;
      if (left < 1 + p.v * 0.7 && g.walkEdges[nx].kind === WalkKind.Crosswalk && !a.banned.has(nx) && !dashClear(S, nx)) { a.banned.set(nx, 2.5); a.planT = 0; }
    }
    // on a corner he's made up his mind: no second thoughts till he's round it (a blocked crossing, above, still counts)
    if (p.edge !== a.atE) { a.atE = p.edge; if (a.planT > 0 && d < 25 && !a.tcar) a.planT = Math.max(a.planT, 1.3); }
    else if (!a.tcar && p.path.length && a.planT > 0 && a.planT < 0.3 && (p.dir > 0 ? S.net.walkLen[p.edge] - p.s : p.s) < 6) a.planT = 0.3;
    // a car drawing level: he stops short and doubles back behind it, and it has to stop and turn round
    if (a.jukeT > 0) a.jukeT -= h;
    else if (a.tcar && a.hasT && p.state === 'walk' && !p.onRoad && d < 11 && S.net.g.walkEdges[p.edge].kind === WalkKind.Sidewalk) {
      const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw), along = a.tvx * fx + a.tvz * fz, ahead = (a.tx - p.x) * fx + (a.tz - p.z) * fz;
      const back = p.dir > 0 ? p.s : S.net.walkLen[p.edge] - p.s; // (what's left of the block the other way)
      if (along > 3 && ahead > -along * 0.15 - 0.5 && ahead < 5 && back > 12 && d > 2) {
        a.jukeT = 7 + ((a.salt = (Math.imul(a.salt, 1664525) + 1013904223) >>> 0) >>> 24) / 40; a.planT = 2.6; a.dest = -1; a.wind = Math.max(a.wind, 4);
        agentWalk(S, p, [], -p.dir, pace); p.v = Math.min(p.v, 2.5); this.say(a, 'doubledBack'); return;
      }
    }
    if (((a.planT -= h) > 0 && (p.path.length || a.jukeT > 0 || p.state === 'free')) || p.state === 'free' || !a.hasT || p.state === 'bumped' || p.state === 'down') return;
    a.planT = d < 25 ? 0.6 : 1.2;
    if (!planAway(S, p, a, pace)) {
      if (d < 10 && a.stuckT > 1) { w.cornered = true; w.state = w.state === 'made' ? 'made' : 'cornered'; setPedGoal(S, p, { kind: 'act', name: 'cower' }); this.say(a, 'cornered'); }
    }
  }

  private chaseFoot(a: Agent, p: Ped, h: number) {
    const S = this.S, w = a.view, d = w.distance;
    if (w.state === 'lost') return;
    // he comes because he knows where they are: until he has had them in sight once he does not lose them (standing still round the corner won M11's escape)
    a.after = (a.after ?? 0) + h; if (w.visible) a.sighted = true; else if (!a.sighted && a.after < FIND_S) { a.lastX = a.tx; a.lastZ = a.tz; w.unseenS = 0; }
    // nobody runs flat out for four blocks: past `TIRES.from` seconds it tells, or whoever has wind for nine seconds is had in any long escape (M11)
    const top = (a.spec.speed ?? 5.4) * (1 - TIRES.by * Math.max(0, Math.min(1, (a.after - TIRES.from) / TIRES.over)));
    if (w.unseenS > (a.spec.loseS ?? 12)) { w.state = 'lost'; this.release(p); setPedGoal(S, p, null); this.say(a, 'lost'); return; }
    w.state = w.unseenS < 2.5 ? 'chase' : 'search';
    if (w.visible && d < 16) { // in reach: straight at them, off the sidewalk if need be
      agentRunAt(p, a.tx, a.tz, d < 1.3 ? 0 : top, surfaceAt(S, p.x, p.z) === 2); a.planT = 0; return;
    }
    if (p.state === 'free' && p.then === 'agent') { this.release(p); rejoin(S, p); }
    if (p.goal) p.goal.speed = w.state === 'search' ? 3 : top;
    if ((a.planT -= h) > 0 || p.state === 'free') return;
    a.planT = d < 40 ? 0.8 : 1.5;
    planTo(S, p, a.lastX, a.lastZ, top);
  }

  // ---------------------------------------------------------------- by car
  /** Take away the cars it's stuck behind. `unseen`: only those the player can't see (behind the camera, or no line of
   *  sight along the street, and not close by). */
  private clearAhead(v: Vehicle, unseen: boolean) {
    const S = this.S, out = v.next >= 0 ? S.net.g.links[v.next] : null;
    for (const w of S.vehicles) if (w !== v && w.alive && !w.cop && !w.ride && ((w.link === v.link && w.s > v.s && w.s < v.s + 45) || (out && (S.net.g.links[w.link].kind === LinkKind.Connector ? hyp(w.x - v.x, w.z - v.z) < 40 : w.link === out.next[0] && w.s < 20))) && !(unseen && this.seen(w))) { despawnVehicle(S, w); S.stats.despawnedV++; }
  }
  private seen(w: Vehicle): boolean {
    const q = this.S.view; if (!q) return true;
    const dx = w.x - q.x, dz = w.z - q.z, d = hyp(dx, dz); if (d < 35) return true;
    return (dx * q.dx + dz * q.dz) / d > 0.2 && d < 220 && streetSight(this.S, q.x, q.z, w.x, w.z);
  }
  private stepCar(a: Agent, v: Vehicle, h: number) {
    const S = this.S, w = a.view, c = v.cop!, role = a.spec.role, d = w.distance;
    if (role === 'tail') this.suspect(a, h);
    if (!v.chase && (role === 'quarry' || role === 'pursuer' || a.spec.race) && w.state !== 'lost' && w.state !== 'arrived' && a.hasT && v.state === 'drive' && v.lcT >= 1 && S.net.g.links[v.link].kind === LinkKind.Lane) startChase(S, v, a.spec.level ?? 'normal', a.spec.temper ?? 0.6, a.salt);
    a.stuckT = v.v < 0.5 ? a.stuckT + h : 0;
    if ((c.urgent || role === 'driver') && w.state !== 'lost' && w.state !== 'arrived' && (a.jam = v.v < 3 ? a.jam + h : 0) > 5) { a.jam = 3; this.clearAhead(v, true); }
    if (c.flee) {
      c.flee.x = a.tx; c.flee.z = a.tz; c.flee.vx = a.tvx; c.flee.vz = a.tvz;
      c.pace = !a.hasT ? 0.9 : d < 25 ? 1.35 : d < 60 ? 1.2 : d < 110 ? 1.0 : 0.8; // (a long lead: he eases off and the chase stays a chase)
      if (v.chase) v.chase.pace = a.held ? 0 : Math.min(1.25, c.pace);
      if ((a.planT -= h) <= 0) { a.planT = 0.7; if (!v.chase) steer(S, v, -1); else if (chaseCanTurn(S, v)) chaseTurn(S, v, fleeConnector(S, v)); }
      const cor = a.hasT && a.stuckT > 2.5 && d < 10;
      if (cor && !w.cornered) this.say(a, 'cornered');
      if (cor || v.v > 2) w.cornered = cor;
      if (w.state !== 'made') w.state = w.cornered ? 'cornered' : 'flee';
      if (a.stuckT > 2 && a.stuckT < 2 + h * 1.5 && d < 60) honk(S, v, 'queue', 1);
      return;
    }
    if (role === 'pursuer' || (role === 'driver' && a.spec.target)) {
      if (w.state === 'lost') return;
      const seen = role === 'driver' || w.unseenS < 6;
      if (seen) { c.x = a.tx + a.tvx * 1.5; c.z = a.tz + a.tvz * 1.5; } else { c.x = a.lastX; c.z = a.lastZ; }
      if (role === 'pursuer') {
        w.state = w.unseenS < 2.5 ? 'chase' : 'search';
        if (w.unseenS > (a.spec.loseS ?? 25)) { w.state = 'lost'; c.siren = false; c.urgent = false; c.pace = 0.95; c.mode = 'idle'; c.quiet = true; endChase(v); this.say(a, 'lost'); return; }
      }
      c.pace = d > 60 ? 1.4 : d > 20 ? 1.25 : 1.1;
      if (d < 45 && w.visible) { // close: match their speed and sit on their tail; got in front of them: ease right off and let them come by
        const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), ahead = (a.tx - v.x) * fx + (a.tz - v.z) * fz, tv = Math.max(0, a.tvx * fx + a.tvz * fz), lim = Math.max(1, S.net.g.links[v.link].speed);
        if (Math.abs((a.tx - v.x) * fz - (a.tz - v.z) * fx) < 8 && S.net.g.links[v.link].kind === LinkKind.Lane) c.pace = Math.min(1.4, (ahead < 0 ? Math.min(2, tv * 0.5) : Math.max(0, tv + (ahead - 9) * 0.5)) / lim);
      }
      if (v.chase) { v.chase.pace = d > 60 ? 1.25 : d > 25 ? 1.1 : 1; v.chase.tail = w.visible && d < 70 ? { x: a.tx, z: a.tz, v: hyp(a.tvx, a.tvz) } : null; }
      if (v.chase && seen && d < 45 && w.visible && chaseFollow(S, v, a.tx, a.tz)) a.planT = 0.5; // (they're in the junction: after them)
      else if ((a.planT -= h) <= 0) { // (they're up ahead on this same road: get in behind them, whatever the map says about the next corner)
        a.planT = 0.5;
        const L = S.net.g.links[v.link], tl = seen && L.kind === LinkKind.Lane && d < 120 ? nearestLane(S, a.tx, a.tz) : null, G = tl && tl.lane >= 0 ? S.net.g.links[tl.lane] : null;
        c.hold = false;
        const f = (a.tx - v.x) * -Math.sin(v.yaw) + (a.tz - v.z) * -Math.cos(v.yaw);
        if (G && G.group === L.group && f > 0 && G.next.length && tl!.d < 5) { c.hold = tl!.lane === v.link && d < 60; const cn = G.next.find((n) => S.net.g.links[n].turn === Turn.Straight) ?? G.next[0]; if (v.chase) { if (chaseCanTurn(S, v)) chaseTurn(S, v, cn); } else if (v.lcT >= 1 && S.net.len[v.link] - v.s > 14) { v.want = cn; if (S.srcLane[cn] === v.link) v.next = cn; } }
        else if (v.chase) { if (chaseCanTurn(S, v)) chaseTurn(S, v, routeConnectorTo(S, v, c.x, c.z).conn); }
        else reroute(S, v, c.x, c.z);
      }
      return;
    }
    // tail / driver on a route
    const r = a.spec.route; if (!r?.length || w.state === 'arrived') return;
    const q = r[a.leg]; c.x = q.x; c.z = q.z;
    // a point on the way counts from before its corner: aimed at to the last he turned into the cross street there, and that one led off the map (the ice truck at W 33rd & Ninth, M15)
    if (hyp(q.x - v.x, q.z - v.z) < (a.leg + 1 < r.length ? 70 : 22)) {
      if (a.leg + 1 < r.length) a.leg++; else if (a.spec.loop) a.leg = 0;
      else { w.state = 'arrived'; c.pace = 0; this.say(a, 'arrived'); endChase(v); return; }
      a.planT = 0; c.x = r[a.leg].x; c.z = r[a.leg].z;
    }
    c.pace = w.state === 'wary' ? 1.15 : 0.95;
    // he drives with the player, in a hurry: through a red when nothing is coming, and slower the farther the other falls behind (seven minutes of ordinary traffic for a load of ice, M15)
    if (a.spec.waits && a.hasT) { const d = hyp(a.tx - v.x, a.tz - v.z), W = a.spec.waits, e = r[r.length - 1], led = hyp(a.tx - e.x, a.tz - e.z) < hyp(v.x - e.x, v.z - e.z) - 8; /* the other drives ahead of him ("Lead the ice truck"): after him then, for he slowed down more the farther he was left behind, and was lost */ c.pace = led ? 1.35 : d > W * 1.5 ? 0.15 : d > W ? 0.4 : d > W * 0.6 ? 0.85 : 1.35; c.maxSpeed = 16; c.urgent = c.siren = led || d <= W; }
    if (a.spec.race && a.hasT) { // who's nearer the finish, and by how much (along the streets: both ways summed)
      const e = r[r.length - 1], lead = Math.abs(a.tx - e.x) + Math.abs(a.tz - e.z) - Math.abs(v.x - e.x) - Math.abs(v.z - e.z);
      c.pace = lead > 120 ? 0.4 : lead > 60 ? 0.5 : lead > 25 ? 0.55 : lead > 0 ? 0.65 : lead > -40 ? 1.05 : lead > -120 ? 1.25 : 1.4;
      if (lead > -15 && Math.abs(v.x - e.x) + Math.abs(v.z - e.z) < 160) c.pace = Math.min(c.pace, 0.45); // (the last block's the player's to win)
      c.urgent = c.siren = lead < 20; // (behind: he pushes, through a red too when nothing's coming)
    }
    if (v.chase) { v.chase.pace = c.pace; v.chase.calm = !c.siren; if ((a.planT -= h) <= 0) { a.planT = 0.7; if (chaseCanTurn(S, v)) chaseTurn(S, v, routeConnectorTo(S, v, c.x, c.z).conn); } return; }
    // a left turn that never gets its gap: straight on, and round another way
    if (a.stuckT > 25 && v.want >= 0 && S.net.g.links[v.want].turn === Turn.Left && S.net.g.links[v.link].kind === LinkKind.Lane) a.dest = v.link;
    if (a.spec.ghost && a.stuckT > 15) { a.stuckT = 0; this.clearAhead(v, false); } // (debug only: a test bot can't sit out a jam)
    if (a.dest === v.link) { const cn = S.net.g.links[v.link].next.find((n) => S.net.g.links[n].turn === Turn.Straight) ?? -1; if (cn >= 0) { v.want = v.next = cn; return; } }
    if ((a.planT -= h) <= 0) { a.planT = 1; reroute(S, v, c.x, c.z); }
  }
}

const tmp = [0, 0, 0, 0];

function reroute(S: SimCore, v: Vehicle, x: number, z: number) {
  const L = S.net.g.links[v.link]; if (L.kind !== LinkKind.Lane || v.lcT < 1) return;
  // (its own lane leads to the same street: no crossing over to another lane for it)
  const same = (c: number) => { if (c < 0 || S.srcLane[c] === v.link) return c; const g = S.net.g.links[S.net.g.links[c].next[0]]?.group; return L.next.find((n) => S.net.g.links[S.net.g.links[n].next[0]]?.group === g) ?? c; };
  if (S.net.len[v.link] - v.s < 14) { const c = same(v.want); if (c !== v.want) v.want = v.next = c; return; }
  let cn = same(routeConnectorTo(S, v, x, z).conn);
  if (cn >= 0 && S.srcLane[cn] !== v.link && S.net.len[v.link] - v.s < 35 && (v.cop!.jamT! > 0 || v.laneWaitT > 6)) cn = ownLaneConnector(S, v, x, z);
  steer(S, v, cn);
}
/** set the turn at the end of this lane (-1: the fleeing car's own pick) */
function steer(S: SimCore, v: Vehicle, cn: number) {
  if (S.net.g.links[v.link].kind !== LinkKind.Lane || v.lcT < 1 || S.net.len[v.link] - v.s < v.len / 2 + 6) return;
  if (cn < 0 && v.cop!.flee) cn = fleeConnector(S, v);
  if (cn >= 0 && cn !== v.want) { v.want = cn; if (S.srcLane[cn] === v.link) v.next = cn; }
}
/** back onto the nearest sidewalk after running straight at someone */
function rejoin(S: SimCore, p: Ped) {
  const [e, s] = nearEdge(S, p.x, p.z, p.edge);
  p.edge = e; p.s = s; sampleAt(S.net.g.walkEdges[e].pts, S.net.walkCum[e], s, tmp);
  p.state = 'free'; p.then = 'attach'; p.toEdge = e; p.toS = s; p.tx = tmp[0]; p.tz = tmp[1];
}
function nearEdge(S: SimCore, x: number, z: number, or: number): [number, number] {
  let be = or, bd = Infinity, bs = 0;
  for (const e of S.net.sidewalksNear(x, z, 40, new Set())) { const pr = projectOnPoly(S.net.g.walkEdges[e].pts, x, z); if (pr.d < bd) { bd = pr.d; be = e; bs = pr.s; } }
  return [be, Math.max(0.1, Math.min(S.net.walkLen[be] - 0.1, bs))];
}

// ------------------------------------------------------------------ street line of sight
/** per 2 m tile: 0 behind the building line, 1 sidewalk, 2 roadway. Filled as it's asked for. */
const tiles = new WeakMap<object, Map<number, number>>();
function surfaceAt(S: SimCore, x: number, z: number): number {
  let m = tiles.get(S.net); if (!m) { m = new Map(); tiles.set(S.net, m); }
  const i = Math.round(x / 2), j = Math.round(z / 2), k = (i + 32768) * 65536 + (j + 32768);
  let r = m.get(k); if (r !== undefined) return r;
  r = 0; const g = S.net.g, X = i * 2, Z = j * 2, seen = new Set<number>();
  for (const l of S.net.lanesNear(X, Z, 40, new Set())) {
    const L = g.links[l]; if (L.kind !== LinkKind.Lane || seen.has(L.owner)) continue; seen.add(L.owner);
    const R = g.roads[L.owner], d = projectOnPoly(R.pts, X, Z).d;
    if (d <= R.width / 2) { r = 2; break; }
    if (d <= R.width / 2 + R.sidewalk + 1.5) r = 1;
  }
  if (!r) for (const j2 of g.junctions) if ((j2.x - X) ** 2 + (j2.z - Z) ** 2 < 144) { r = 2; break; }
  m.set(k, r); return r;
}
/** Can two points on the street see each other: no building line between them. Street level only: gameplay's own
 *  raycast (setAgentSight) wins where it matters (parks, plazas, cars in the way). */
export function streetSight(S: SimCore, ax: number, az: number, bx: number, bz: number): boolean {
  const d = hyp(bx - ax, bz - az), n = Math.ceil(d / 4); if (d < 5) return true;
  for (let i = 1; i < n; i++) { const t = i / n; if (surfaceAt(S, ax + (bx - ax) * t, az + (bz - az) * t) === 0) return false; }
  return true;
}

// ------------------------------------------------------------------ planning on the walk graph
/** Dijkstra from where a ped stands (heap, scratch arrays reused, only touched nodes reset). */
let cost = new Float64Array(0), via = new Int32Array(0), done = new Uint8Array(0);
const touched: number[] = [], heapN: number[] = [], heapC: number[] = [], order: number[] = [];
function push(n: number, c: number) {
  let i = heapN.length; heapN.push(n); heapC.push(c);
  while (i > 0) { const q = (i - 1) >> 1; if (heapC[q] <= c) break; heapN[i] = heapN[q]; heapC[i] = heapC[q]; i = q; }
  heapN[i] = n; heapC[i] = c;
}
function pop(): number {
  const top = heapN[0], n = heapN.pop()!, c = heapC.pop()!, L = heapN.length;
  if (L) { let i = 0; for (;;) { let k = 2 * i + 1; if (k >= L) break; if (k + 1 < L && heapC[k + 1] < heapC[k]) k++; if (heapC[k] >= c) break; heapN[i] = heapN[k]; heapC[i] = heapC[k]; i = k; } heapN[i] = n; heapC[i] = c; }
  return top;
}
function relax(n: number, c: number, e: number) { if (c < cost[n]) { if (cost[n] === Infinity) touched.push(n); cost[n] = c; via[n] = e; push(n, c); } }
/** fills cost/via/order; `ok(node, cost)` false: can't go through that corner; stop(node) true: found */
function search(S: SimCore, p: Ped, max: number, banned: Map<number, number> | null, ok: ((n: number, c: number) => boolean) | null, stop: ((n: number) => boolean) | null) {
  const net = S.net, g = net.g, N = g.walkNodes.length;
  if (cost.length < N) { cost = new Float64Array(N).fill(Infinity); via = new Int32Array(N).fill(-1); done = new Uint8Array(N); touched.length = 0; }
  for (const n of touched) { cost[n] = Infinity; via[n] = -1; done[n] = 0; }
  touched.length = 0; heapN.length = 0; heapC.length = 0; order.length = 0;
  const E = g.walkEdges[p.edge], len = net.walkLen[p.edge], cross = E.kind === WalkKind.Crosswalk;
  if (!cross || p.dir > 0) relax(E.b, len - p.s, -1);
  if (!cross || p.dir < 0) relax(E.a, p.s, -1);
  while (heapN.length) {
    const u = pop(); if (done[u]) continue; done[u] = 1;
    const c = cost[u]; if (c > max) break;
    if (offLimits(g.walkNodes[u].x, g.walkNodes[u].z)) continue; // (Times Square beyond 43rd: the player can't follow)
    if (ok && !ok(u, c)) continue;
    order.push(u);
    if (stop && stop(u)) break;
    for (const [e, o] of net.walkAdj[u]) if (!banned?.has(e) && e !== p.edge && !done[o]) relax(o, c + net.walkLen[e] + (g.walkEdges[e].kind === WalkKind.Crosswalk ? 6 : 0), e);
  }
}
/** walk p to a node the last search reached; `tail`: then along this edge to s */
function follow(S: SimCore, p: Ped, node: number, speed: number, tail = -1, s = 0) {
  const g = S.net.g, path: number[] = []; let n = node;
  while (via[n] >= 0) { const e = via[n]; path.push(e); const E = g.walkEdges[e]; n = E.a === n ? E.b : E.a; }
  path.reverse(); if (tail >= 0) path.push(tail);
  const E = g.walkEdges[p.edge];
  agentWalk(S, p, path, n === E.b ? 1 : -1, speed, tail >= 0 ? s : undefined);
}
function planTo(S: SimCore, p: Ped, x: number, z: number, speed: number) {
  const [e, s] = nearEdge(S, x, z, p.edge), E = S.net.g.walkEdges[e];
  if (e === p.edge) { agentWalk(S, p, [], s >= p.s ? 1 : -1, speed, s); return; }
  let best = -1, bc = Infinity; // (the shorter way in all: to either end of that block, then along it)
  search(S, p, 3000, null, null, (n) => {
    if (n === E.a || n === E.b) { const c = cost[n] + (n === E.a ? s : S.net.walkLen[e] - s); if (c < bc) { bc = c; best = n; } }
    return cost[n] >= bc;
  });
  if (best >= 0) follow(S, p, best, speed, e, s);
}
/** weight of a metre of that gap, against metres of distance won */
const GAP_W = 12;
/** the least distance to someone on foot running straight at him, along the first 45 m of his way to corner `n` (search's last result) at speed v */
function gapAlong(S: SimCore, n: number, a: Agent, v: number): number {
  const g = S.net.g; let gap = Infinity;
  for (let m = n; via[m] >= 0;) {
    const e = via[m], E = g.walkEdges[e], L = S.net.walkLen[e], from = E.a === m ? E.b : E.a, c0 = cost[m] - L;
    if (c0 < 45) for (let u = Math.min(4, L); u <= L && c0 + u < 49; u += 6) {
      sampleAt(E.pts, S.net.walkCum[e], E.a === from ? u : L - u, tmp); gap = Math.min(gap, hyp(tmp[0] - a.tx, tmp[1] - a.tz) - 6 * (c0 + u) / v);
    }
    m = from;
  }
  return gap === Infinity ? 0 : gap;
}
/** Run: to the corner (40-170 m of running) furthest from the target among those he gets to first. False: none. */
function planAway(S: SimCore, p: Ped, a: Agent, pace: number): boolean { return planRun(S, p, a, pace, false, 320) || planRun(S, p, a, pace, true, 320); } // (320: round the corner and down a crosstown block, 250 m of it)
/** `gamble`: no corner he'd surely win, so any that isn't straight into their arms */
function planRun(S: SimCore, p: Ped, a: Agent, pace: number, gamble: boolean, reach: number): boolean {
  const g = S.net.g, vt = Math.max(5.6, Math.min(12, hyp(a.tvx, a.tvz) + 1)), v = Math.max(4, pace);
  const lx = a.tx + a.tvx, lz = a.tz + a.tvz; // (where they'll be in a second)
  const E = g.walkEdges[p.edge], onEdge = projectOnPoly(E.pts, a.tx, a.tz);
  const d0 = hyp(a.tx - p.x, a.tz - p.z);
  search(S, p, reach, a.banned, (n, c) => {
    const N = g.walkNodes[n];
    // back past them along my own block: no
    if (via[n] < 0 && onEdge.d < 14 && d0 < 40 && (n === E.b) === (onEdge.s > p.s)) return false;
    if (via[n] >= 0 && d0 < 40 && projectOnPoly(g.walkEdges[via[n]].pts, a.tx, a.tz).d < Math.min(4, d0 * 0.6)) return false; // (nor by a way that runs past them)
    if (c < v * 0.35 && d0 > 2) return true; // (he's at it: his)
    const dt = hyp(N.x - lx, N.z - lz);
    if (gamble) return dt > Math.min(5, d0 * 0.6);
    return dt > Math.min(9, d0 * 0.8) && (c / v < dt / vt + 0.3 || dt > d0 + c * 0.4);
  }, null);
  const R = a.spec.role === 'quarry' ? a.spec.route : undefined; let wp = R?.[a.leg];
  if (wp && hyp(wp.x - p.x, wp.z - p.z) < 40) wp = R![++a.leg];
  let best = -1, bs = -Infinity;
  for (const n of order) {
    const N = g.walkNodes[n], c = cost[n]; if (c < 6) continue; // (the corner he's standing on)
    let s = hyp(N.x - lx, N.z - lz) - (c < 40 ? (40 - c) * 0.8 : 0);
    if (wp) s -= 0.7 * Math.max(0.1, Math.min(1, (d0 - 8) / 22)) * hyp(N.x - wp.x, N.z - wp.z); // (someone at his heels: first away, then where he was going)
    if (n === a.dest) s += 14; // (keeps to the way he picked)
    s += (((Math.imul(n ^ a.salt, 2654435761) >>> 0) >>> 20) / 4096) * 16; // (his own mind: two runners don't take the same corners)
    if (!streetSight(S, N.x, N.z, lx, lz)) s += 22; // round a corner, out of sight
    if (d0 < 25) { // close behind him: not the corner they'd cut across to, nor a turn they'd cut off (12 m past the first corner)
      let m = n; while (via[m] >= 0) { const E1 = g.walkEdges[via[m]], q = E1.a === m ? E1.b : E1.a; if (via[q] < 0) break; m = q; }
      let lead = hyp(N.x - lx, N.z - lz) / vt - c / v;
      if (via[m] >= 0) { const e1 = via[m], fromA = g.walkEdges[e1].b === m, L1 = S.net.walkLen[e1], u = Math.min(12, L1); sampleAt(g.walkEdges[e1].pts, S.net.walkCum[e1], fromA ? u : L1 - u, tmp); lead = Math.min(lead, hyp(tmp[0] - a.tx, tmp[1] - a.tz) / vt - (cost[m] - L1 + u) / v); }
      s += 30 * Math.max(-1.5, Math.min(1, lead));
      // and all along the first 45 m of it: how near they'd get, running straight at him (a way that swings back across in front of them loses to any
      // that doesn't; if every way is bad, the widest gap)
      if (!a.tcar) s += GAP_W * Math.min(8, gapAlong(S, n, a, v) - Math.min(4, d0 * 0.6));
    }
    if (s > bs) { bs = s; best = n; }
  }
  if (best < 0) { // no corner he'd win: off along the block, away from them, as long as that isn't into their arms
    if (E.kind !== WalkKind.Sidewalk) return false;
    const away = onEdge.s > p.s ? -1 : 1, end = away > 0 ? S.net.walkLen[p.edge] - p.s : p.s; if (end < 4) return false;
    a.dest = -1; agentWalk(S, p, [], away, pace); return true;
  }
  a.dest = best; follow(S, p, best, pace); return true;
}
