import { assignPursuit, type RoleAssignment, type SuspectMotion } from '../police/pursuit';
import type { AgentCommand, AgentPort, PedSnapshot } from '../police/ports';
import { TIER_HEAT, type Police, type Unit } from '../police/police';
import type { Cars } from '../cars/theft';

/**
 * Adapter: gameplay ⇄ the sim stream's real API (claude/nice-sagan-2jh4m2, src/sim/index.ts), typed
 * structurally so gameplay never imports sim internals (brief rule). Three jobs:
 *  1. Pedestrians: AgentCommand → setGoal / kill (sim answer to ENGINE_REQUESTS 8.1–8.3).
 *  2. Police: every gameplay unit gets a sim police agent. Gameplay decides (reports, recognition,
 *     bribes, arrests) and sets each unit's target/pace; the sim walks the sidewalks and drives the lanes
 *     (one-ways, sirens, box-in, roadblocks) and we copy positions back. Cop stamina caps maxSpeed.
 *  3. Car theft: takeVehicle → a gameplay car record; the owner steps out and runs after you (sim),
 *     and reports the plate soon after (gameplay).
 */
export interface SimPedView { id: number; archetype: string; x: number; y: number; z: number; yaw: number; speed: number; state: string; variant: number; nerve: number }
export interface SimPoliceView { id: number; kind: 'foot' | 'car'; x: number; z: number; yaw: number; speed: number; mode: string; siren: boolean; agentId: number }
export type SimPedGoal = { kind: 'goto' | 'follow' | 'escort' | 'flee' | 'flagDownCar' | 'act'; name?: string; duration?: number; until?: number; urgent?: boolean; x?: number; z?: number; speed?: number };
export type SimPoliceGoal =
  | { kind: 'patrol'; around: [number, number]; radius: number; maxSpeed?: number }
  | { kind: 'goto'; x: number; z: number; urgent?: boolean; maxSpeed?: number; /** park across the lanes on arrival, like a roadblock (cutoff cars) */ block?: boolean }
  | { kind: 'search'; x: number; z: number; radius: number; maxSpeed?: number }
  | { kind: 'pursue'; target: string; maxSpeed?: number }
  | { kind: 'boxIn'; target: string; maxSpeed?: number }
  /** 1974 pursuit: drive into the suspect's rear quarter to spin him (sims that set `supportsRam`; otherwise boxIn) */
  | { kind: 'ram'; target: string; maxSpeed?: number }
  | { kind: 'roadblock'; x: number; z: number; yaw?: number; maxSpeed?: number }
  /** on foot: stand and face this point */
  | { kind: 'stand'; x: number; z: number; maxSpeed?: number };
export interface SimLike {
  readonly peds: readonly SimPedView[];
  readonly police?: readonly SimPoliceView[];
  setGoal(pedId: number, goal: SimPedGoal | null): boolean;
  kill?(pedId: number, bodySeconds?: number): boolean;
  /** `respondTo`: the sim starts the car on a free lane about 24 s of siren driving out (x/z ignored). */
  /** `ped`: this beat cop of the street, where he stands (despawnPolice gives him back to his beat); `at`: just here, not on the nearest sidewalk (an officer getting out) */
  spawnPolice?(o: { kind: 'foot' | 'car'; ped?: number; x: number; z: number; precinct?: string; siren?: boolean; respondTo?: { x: number; z: number } }): number;
  /** out cold for so long, then up and away from (x,z) */
  knockOut?(pedId: number, seconds: number, x: number, z: number): boolean;
  setPoliceGoal?(id: number, goal: SimPoliceGoal): boolean;
  setSiren?(id: number, on: boolean): void;
  despawnPolice?(id: number): boolean;
  takeVehicle?(vehicleId: number): { ownerPedId: number; vclass: string; variant: number; x: number; z: number; yaw: number } | null;
  /** Street vendors (sim fb337dc): commands to the vendor's people, and notices the sim animates. */
  vendorCommand?(id: string, c: { type: 'flee' | 'cower'; x?: number; z?: number }): void;
  /** missions (requested from sim 2026-12-02): a race rival's pace multiplier; the brownout's dark signals */
  setVehicleSpeedMul?(vehicleId: number, mul: number): void;
  setSignalsDark?(dark: boolean): void;
  /** loose horses (sim c58fcb72: The Runaway from the Garden) */
  spawnHorse?(x: number, z: number, variant?: number): number;
  horseLure?(id: number, at: { x: number; z: number } | null): boolean;
  horseLead?(id: number, actorId: string | null): boolean;
  readonly horseStates?: readonly { id: number; x: number; z: number; state: string; calm: number }[];
  readonly vehicles?: readonly { id: number; x: number; z: number }[];
  /** sim memory.ts (39af2cb): the street remembers what the player did; the block's standing decays (~15 min half-life). */
  remember?(kind: SimMemKind, x: number, z: number, opts?: { witnessR?: number; pedId?: number }): void;
  reputation?(x: number, z: number): { score: number; last: SimMemKind | null; ago: number };
  vendorNotice?(n: { kind: 'cartOverturned' | 'vendorSale' | 'monteFolded' | 'monteScatter'; vendor: string; good?: string }): void;
  /** Ped hand-off: released peds are gameplay's (moved each frame) until reclaimed (then `pedCalmed`). */
  releasePed?(pedId: number): boolean;
  moveReleasedPed?(pedId: number, x: number, z: number, yaw: number, speed: number): void;
  reclaimPed?(pedId: number): void;
  /** A short act on a ped (e.g. 'shove'); false for dead or released peds. */
  pedAct?(pedId: number, act: string, duration?: number): boolean;
  /** there (sim b2e3cbbe0): the people react by themselves to `punch`, `gun`, `gunfire`, `personDown` (emit), so no flight and no memory of a blow comes from here */
  street?: unknown;
  /** Real lane-graph junctions (2+ named streets), nearest first; armYaw = each approach road's yaw pointing away. */
  nearestIntersections?(x: number, z: number, radius: number, max?: number): { id: string; x: number; z: number; dist: number; signal: boolean; streets: string[]; armYaw: number[] }[];
  /** Parking (sim): the rule at a kerb now, and registering a parked car for enforcement (ticketIssued / towDispatched / vehicleTowed). */
  parkingRule?(x: number, z: number, minute?: number, dow?: number): unknown;
  registerParkedCar?(id: string, x: number, z: number): void;
  /** Responders (sim claude/nice-sagan-2jh4m2): spawn 150–250 m out, run with sirens, work the scene, leave. */
  dispatch?(role: 'ambulance' | 'fire', x: number, z: number): number[];
  /** Player cab: callCab → cabReady {cabId,x,z,kerb}; boardCab drives the legal route (cabTurnAhead, cabRideArrived); leaveCab releases it; cabGaveUp after 90 s. */
  callCab?(x: number, z: number): number;
  boardCab?(cabId: number, dest: { x: number; z: number }): boolean;
  leaveCab?(cabId: number): void;
  on(type: string, cb: (e: any) => void): void;
  emit(e: any): void;
}

export type SimMemKind = 'helped' | 'tipped' | 'insulted' | 'bumped' | 'knockdown' | 'reckless' | 'theft' | 'robbed' | 'assault' | 'gunfire' | 'killed';
export const simPedNumber = (id: string) => { const n = Number(id.startsWith('ped:') ? id.slice(4) : id); return Number.isFinite(n) ? n : undefined; };
const pedId = (id: string) => Number(id.startsWith('ped:') ? id.slice(4) : id);

/** seconds out of sight that still count as contact: a car round a corner is still being chased */
export const CORNER_GRACE = 4;
/** 1. Pedestrian port over setGoal/kill. */
export function simAgentPort(sim: SimLike): AgentPort {
  // perf (12-16, Low, seed 1974): snap() was the biggest allocation on the sim data path (21 MB per ~137 s). Snapshots,
  // the id index and the peds() arrays are now reused in place: one PedSnapshot per sim ped, refreshed on read. Callers
  // read a snapshot at once and don't keep it across frames (ensurePed's fallback reads the same live object).
  const idx = new Map<unknown, SimPedView>(); let idxArr: readonly SimPedView[] | null = null, idxLen = -1, idxAt = -1e9;
  const snaps = new Map<unknown, PedSnapshot>(), seen = new Set<unknown>();
  const byId = () => {
    const arr = sim.peds, t = (sim as { time?: number }).time ?? Date.now() / 1000; // (the sim's own time: by the wall clock a run faster than life looked people up in an index seconds old, and no two runs were alike)
    if (arr !== idxArr || arr.length !== idxLen || Math.abs(t - idxAt) > 0.05) {
      idx.clear(); seen.clear();
      for (let i = 0; i < arr.length; i++) { idx.set(arr[i].id, arr[i]); seen.add(arr[i].id); }
      for (const k of snaps.keys()) if (!seen.has(k)) snaps.delete(k); // peds the sim dropped
      idxArr = arr; idxLen = arr.length; idxAt = t;
    }
    return idx;
  };
  const snap = (p: SimPedView): PedSnapshot => {
    let s = snaps.get(p.id);
    if (!s) { s = { id: `ped:${p.id}`, x: 0, y: 0, z: 0, yaw: 0, alive: true, nerve: 0 }; snaps.set(p.id, s); }
    s.x = p.x; s.y = p.y; s.z = p.z; s.yaw = p.yaw; s.alive = p.state !== 'dead'; s.nerve = p.nerve;
    return s;
  };
  // a small ring of arrays, so a peds() loop that calls peds() again inside doesn't have its array cut from under it
  const ring: PedSnapshot[][] = [[], [], [], []]; let ringAt = 0;
  const pedsNow = () => { const out = ring[ringAt = (ringAt + 1) & 3]; const arr = sim.peds; byId(); out.length = arr.length; for (let i = 0; i < arr.length; i++) out[i] = snap(arr[i]); return out; };
  /** the sim's views are used again for other people: whoever answers must still be the one asked for */
  const find = (n: number) => { const p = byId().get(n); if (!p || p.id === n) return p; idxLen = -1; return byId().get(n); };
  return {
    peds: pedsNow,
    // an id → ped map, rebuilt when the sim's array changes or every 50 ms: actor pos() calls this per ped per frame,
    // and a linear find made aim targets and melee O(actors × peds)
    ped: (id) => { const p = find(pedId(id)); return p ? snap(p) : undefined; },
    // position-only reads (actor pos()/yaw() run per ped per frame): the live view itself, no snapshot or id string
    at: (id) => find(pedId(id)),
    countNear: (x, z, r) => { let n = 0; for (const p of sim.peds) if (p.state !== 'dead' && Math.hypot(p.x - x, p.z - z) < r) n++; return n; },
    command: (id, c: AgentCommand) => {
      const n = pedId(id);
      switch (c.type) {
        case 'goto': sim.setGoal(n, { kind: 'goto', x: c.x, z: c.z, speed: c.pace === 'run' ? 4.6 : 1.5, urgent: c.urgent ?? c.pace === 'run' }); break;
        case 'flee': sim.setGoal(n, { kind: 'flee', x: c.fromX, z: c.fromZ }); break;
        case 'cower': sim.setGoal(n, { kind: 'act', name: 'cower' }); break;
        case 'anim': if (c.name === 'die') { if (sim.kill) sim.kill(n); else sim.setGoal(n, { kind: 'act', name: 'die' }); } else if (c.name === 'flag_down') sim.setGoal(n, { kind: 'flagDownCar' }); else sim.setGoal(n, { kind: 'act', name: c.name }); break;
        case 'knockOut': sim.knockOut?.(n, c.seconds, c.fromX, c.fromZ); break;
        case 'face': break; // the sim turns agents itself
        case 'release': sim.setGoal(n, null); break;
      }
    },
  };
}

/** 2. Police mirror. Call `update()` every frame after `Gameplay.update`. */
export class PoliceMirror {
  private agentOf = new Map<string, number>();
  private lastGoal = new Map<string, string>();
  /** called off, already on their way out of the scene on their own */
  private gone = new Set<string>();
  /** where the man is: whoever deals with him turns to him */
  private at: [number, number] | null = null;
  /** Pursuit roles for this frame (unit id → role), recomputed by `update` when a suspect motion is supplied. */
  roles = new Map<string, RoleAssignment>();
  /** the sim drives a `ram` goal (sim 4a6ec45; else rams fall back to boxIn). A sim may opt out with `supportsRam: false`. */
  supportsRam = true;
  /** the gameplay unit a sim police agent is, for the sim's police events (policeRam) */
  /** the sim's car has pulled in at the scene */
  arrived(agent: number) { const u = this.unitOf(agent), c = u ? this.police.units.get(u) : null; if (c && c.kind !== 'foot' && c.kind !== 'roadblock' && (c.state !== 'pursuit' || !this.suspect?.()?.inVehicle)) this.police.crewOut(c.id); }
  unitOf(agent: number) { for (const [u, a] of this.agentOf) if (a === agent) return u; return null; }
  constructor(private sim: SimLike, private police: Police, private player: () => string = () => 'player', private suspect?: () => SuspectMotion | null) { police.externalMovement = !!sim.spawnPolice; if ((sim as { supportsRam?: boolean }).supportsRam === false) this.supportsRam = false; }

  update() {
    const sim = this.sim; if (!sim.spawnPolice || !sim.setPoliceGoal || !sim.police) return;
    const views = new Map(sim.police.map((v) => [v.id, v]));
    this.roles.clear();
    const s = this.suspect?.(); this.at = s ? [s.x, s.z] : null;
    if (s) {
      // chasers: units in pursuit, plus cars already rolling to this chase on the radio call (they get corners ahead
      // instead of driving to where he was a minute ago). Contact survives a corner: CORNER_GRACE seconds unseen.
      const live = this.police.units; const pursuing = [...live.values()].filter((u) => u.state === 'pursuit');
      const reports = new Set(pursuing.map((u) => u.report).filter((r): r is number => r !== null));
      const chasers = [...live.values()].filter((u) => u.kind !== 'roadblock' && (s.inVehicle || u.kind === 'foot') /* (no car cuts off a man on foot: it drove round four one-way blocks to get ahead of him, 500 m off) */ && (u.state === 'pursuit' || (u.state === 'enroute' && u.kind.endsWith('car') && u.report !== null && reports.has(u.report))));
      // a violent case (sector-car heat and up) and a fast suspect: the second car rams
      const violent = [...reports].some((id) => (this.police.reports.find((r) => r.id === id)?.heat ?? 0) >= TIER_HEAT[2]);
      for (const a of assignPursuit(chasers.map((u) => ({ id: u.id, car: u.kind.endsWith('car'), x: u.x, z: u.z, seesSuspect: u.state === 'pursuit' && u.lostFor < CORNER_GRACE })), s, this.police.chokepoints, { ram: violent })) this.roles.set(a.id, a);
    }
    for (const u of this.police.units.values()) {
      if (u.state === 'combat' || u.state === 'down') { this.drop(u.id); continue; }
      if (u.state === 'parked') { const v = views.get(this.agentOf.get(u.id) ?? -1); if (v) { u.x = v.x; u.z = v.z; } continue; } // (it stands where it stopped)
      let id = this.agentOf.get(u.id);
      if (u.state === 'leave') { if (id !== undefined && !this.gone.has(u.id)) { this.hand(u, id, views); sim.despawnPolice?.(id); this.gone.add(u.id); } continue; } // (the sim walks him back to his car or his beat: nobody vanishes in sight)
      if (id === undefined) {
        const car = u.kind.endsWith('car') || u.kind === 'roadblock' || u.kind === 'plainclothes';
        // a dispatched car comes in from out of sight with the siren on; gameplay already spent the dispatch delay
        const scene = u.target ?? this.police.reports.find((r) => r.id === u.report)?.lastKnown ?? null;
        const responding = car && u.state === 'enroute' && u.kind !== 'plainclothes' && scene;
        id = sim.spawnPolice({ kind: car ? 'car' : 'foot', x: u.x, z: u.z, precinct: u.precinct, siren: u.state === 'enroute' || u.state === 'pursuit', ...(u.ped ? { ped: pedId(u.ped) } : {}), ...(responding ? { respondTo: { x: scene![0], z: scene![1] } } : {}) });
        if (id < 0) continue; // no room in the sim: gameplay keeps the unit abstract this frame
        this.agentOf.set(u.id, id);
      }
      if (u.kind !== 'roadblock' && !u.kind.endsWith('car')) { // the last steps: he stands at the curb and his man is out on the plaza
        const me = views.get(id), d = s ? Math.hypot(s.x - u.x, s.z - u.z) : Infinity, busy = u.state === 'approach' || u.state === 'pursuit' || u.state === 'encounter';
        // held up (seconds): 0.3 s when his man stands before him, three when he is across the street: then he raises a hand and steps out into the traffic
        if (!(busy && !u.inside && me && me.speed < 0.3 && d < 32)) u.heldT = undefined; else u.heldT ??= this.police.time; const held = u.heldT === undefined ? 0 : this.police.time - u.heldT, stopped = held > (d < 16 ? 0.3 : 3);
        const on = busy && !u.inside && u.lostFor < 0.6 && d < (u.byHand || stopped || s?.inVehicle ? 46 : 16) && (u.byHand || stopped || (u.state === 'pursuit' && (d < 5 || !!s?.inVehicle /* straight between the cars to his door, not round by the crosswalk */)) /* (who follows a man in the sim stays 2.5 m behind him: nobody who jogged was ever caught) */) && !(s?.inVehicle && Math.hypot(s.vx, s.vz) > (u.byHand ? 4 : 2.5)); // (to the door of a car that stands; a moving one is for the cars)
        if (on !== !!u.byHand && sim.releasePed && sim.reclaimPed) { const ped = me?.agentId ?? id; if (on) { if (sim.releasePed(ped)) u.byHand = true; } else { sim.reclaimPed(ped); u.byHand = false; this.lastGoal.delete(u.id); } }
        if (u.byHand) { sim.moveReleasedPed?.(me?.agentId ?? id, u.x, u.z, u.yaw, u.speed); continue; }
      }
      const v0 = u.inside ? views.get(id) : undefined;
      const goal: SimPoliceGoal = u.inside ? { kind: 'goto', x: u.kind === 'foot' ? u.inside.door[0] : v0?.x ?? u.x, z: u.kind === 'foot' ? u.inside.door[1] : v0?.z ?? u.z, maxSpeed: u.kind === 'foot' ? 2.4 : 0.5, urgent: u.kind === 'foot' /* (he does not wait for the light with the door across the street) */ } : this.goalFor(u); // (he is in a room: what the sim has of him waits by the door)
      const key = JSON.stringify(goal);
      if (this.lastGoal.get(u.id) !== key && sim.setPoliceGoal(id, goal) !== false) { this.lastGoal.set(u.id, key); sim.setSiren?.(id, ['enroute', 'pursuit', 'approach'].includes(u.state) && u.kind !== 'foot'); }
      const v = views.get(id); if (v && u.inside) u.streetAt = [v.x, v.z];
      if (v && (!u.inside || (u.inside.leg === 0 && u.kind === 'foot' && !u.inside.hand))) { u.x = v.x; u.z = v.z; u.yaw = v.yaw; u.speed = v.speed; }
    }
    for (const [uid] of this.agentOf) if (!this.police.units.has(uid)) this.drop(uid);
  }
  private goalFor(u: Unit): SimPoliceGoal {
    const max = u.kind === 'foot' || u.kind === 'plainclothes' ? Math.round((u.pace ?? 4.6) * 4) / 4 : undefined; // (his breath is in his pace already: counted here again, he strolled after a man who jogged. In quarter meters: a new order at every breath he lost made him start from standing each time, and he crawled up Broadway at 0.5 m/s)
    const t = u.target ?? [u.x, u.z];
    // a car after a man on foot: up to where he was last seen, it pulls in there or as near as the street lets it, and both get out
    if (this.at && !this.suspect?.()?.inVehicle && u.kind !== 'foot' && u.kind !== 'roadblock' && !u.crewOf && ['enroute', 'pursuit', 'approach', 'suspicious'].includes(u.state)) { const q = u.state === 'enroute' ? t : u.lastSeen ?? t; return { kind: 'goto', x: Math.round(q[0] / 24) * 24, z: Math.round(q[1] / 24) * 24, urgent: true, maxSpeed: max }; }
    switch (u.state) {
      // a walking beat: walk to its current point (gameplay advances the point as he arrives); a fixed post: patrol round it
      case 'post': { const b = u.beat?.[u.beatI ?? 0]; return b ? { kind: 'goto', x: b[0], z: b[1], maxSpeed: 1.4 } : { kind: 'patrol', around: u.post ?? [u.x, u.z], radius: 12, maxSpeed: 1.4 }; }
      case 'search': if (u.target && (u.kind === 'foot' || u.crewOf)) return { kind: 'goto', x: Math.round(t[0]), z: Math.round(t[1]), urgent: (u.pace ?? 0) > 2, maxSpeed: max }; /* (to the points he picks, on the way the man ran: the sim's own search strolled round one corner) */ return { kind: 'search', x: t[0], z: t[1], radius: 40, maxSpeed: max };
      case 'enroute': { const r = this.roles.get(u.id); if (r?.role === 'cutoff' && r.to) return { kind: 'goto', x: r.to[0], z: r.to[1], urgent: true, block: true }; if (r?.role === 'tail' || r?.role === 'box') return { kind: 'pursue', target: this.player(), maxSpeed: max }; return { kind: 'goto', x: t[0], z: t[1], urgent: true, maxSpeed: max }; }
      case 'pursuit': {
        const r = this.roles.get(u.id);
        if (r?.role === 'box') return { kind: 'boxIn', target: this.player(), maxSpeed: max };
        if (r?.role === 'ram') return this.supportsRam ? { kind: 'ram', target: this.player(), maxSpeed: max } : { kind: 'boxIn', target: this.player(), maxSpeed: max };
        if (r?.role === 'cutoff' && r.to) return { kind: 'goto', x: r.to[0], z: r.to[1], urgent: true, block: true };
        if (r?.role === 'search' && r.to) return { kind: 'search', x: r.to[0], z: r.to[1], radius: 60, maxSpeed: max };
        return { kind: 'pursue', target: this.player(), maxSpeed: max };
      }
      case 'approach': return { kind: 'pursue', target: this.player(), maxSpeed: u.kind === 'foot' ? 2.2 : 6 };
      case 'roadblock': return { kind: 'roadblock', x: u.x, z: u.z, yaw: u.yaw };
      case 'suspicious': case 'encounter': case 'arrest': if (this.at && (u.kind === 'foot' || u.crewOf)) return { kind: 'stand', x: Math.round(this.at[0] * 2) / 2, z: Math.round(this.at[1] * 2) / 2 }; return { kind: 'goto', x: u.x, z: u.z, maxSpeed: 0.5 };
      default: return { kind: 'goto', x: t[0], z: t[1], urgent: false, maxSpeed: max };
    }
  }
  /** he walked by gameplay's hand: the sim has him again */
  private hand(u: Unit, id: number, views: Map<number, SimPoliceView>) { if (u.byHand) { this.sim.reclaimPed?.(views.get(id)?.agentId ?? id); u.byHand = false; } }
  private drop(uid: string) { const id = this.agentOf.get(uid); if (id !== undefined) { const u = this.police.units.get(uid); if (u) this.hand(u, id, new Map((this.sim.police ?? []).map((v) => [v.id, v]))); if (!this.gone.delete(uid)) this.sim.despawnPolice?.(id); this.agentOf.delete(uid); this.lastGoal.delete(uid); } }
}

/** 3. Steal a sim car: it leaves the sim, gameplay keeps the record; the owner reports it shortly. */
export function stealSimCar(sim: SimLike, cars: Cars, vehicleId: number, colours: readonly string[], lead: string) {
  const t = sim.takeVehicle?.(vehicleId); if (!t) return null;
  const id = `sim:${vehicleId}`;
  const c = cars.add({ id, vclass: t.vclass, colour: colours[t.variant % colours.length], x: t.x, z: t.z, locked: false, keysIn: true, driver: null });
  c.stolenBy = lead; c.stolenAt = cars.time; c.discoverAt = cars.time + 20; // the owner is right there
  return { car: id, owner: `ped:${t.ownerPedId}`, ...t };
}
