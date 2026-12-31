import type { RoomFloor } from './roomFloor';
import { Emitter } from '../core/events';
import type { Rng } from '../core/rng';
import { inPoly, wrapAngle } from '../core/vec';
import type { WorldQuery } from '../core/world';
import type { PrecinctDef } from '../data/schema';
import { MAX_HEAT, reportSeverity, SEVERITY, type CrimeKind } from './crime';
import { describeText, match, merge, observe, type Appearance, type Description, normalizeDescription } from './description';
import type { FiledReport } from './witnesses';
import { makeStamina, stepStamina, type StaminaState } from '../player/stamina';
import { TUNE } from '../tuning';

/**
 * Police knowledge and response. No wanted meter: the police know what witnesses told them.
 *  - Reports live per precinct (house). Each has a merged description, a last-known location, a heat
 *    (severity) that decays, and the units working it.
 *  - Response escalates with heat: foot post → radio car → converging sector cars → plainclothes and
 *    roadblocks (no helicopters in 1974: radio cars, roadblocks and rams). A precinct on the pad (payoffs) responds slower, escalates
 *    less and forgets faster.
 *  - Units search from the last-known position with sight cones. Seeing someone who fits the
 *    description builds recognition; at full recognition they stop you. Change clothes, ditch the car,
 *    swap plates, get indoors or underground, and the description stops fitting.
 *  - Any cop can be offered a bribe. Honest cops and investigators can't be bought; trying makes it worse.
 */
/** 1974: no helicopter unit exists at all (oversight 2026-12-02), not just none dispatched */
export type UnitKind = 'foot' | 'radio_car' | 'sector_car' | 'plainclothes' | 'roadblock';
/** a room anybody may walk into, as the engine knows it: outside its street door, a step inside, the middle he can walk to straight from there */
export interface PublicRoom { key: string; y: number; door: [number, number]; in: [number, number]; middle: [number, number] }
/** past its street door and not yet out of it again */
export const inRoom = (u: { inside?: { leg: number } }) => !!u.inside && u.inside.leg > 0 && u.inside.leg < 5;
export type UnitState = 'inside' | 'post' | 'enroute' | 'search' | 'suspicious' | 'approach' | 'encounter' | 'pursuit' | 'arrest' | 'leave' | 'roadblock' | 'combat' | 'down' | /** a car on the scene: its two officers are out of it */ 'parked';
/** s a car on a call stands in traffic, and m from the place, before its men go on on foot */
const JAM_S = 8, JAM_M = 180;
/** s a car after a car stands in traffic before another is sent in its place */
const STUCK_S = 45;
/** s both cars stand, and how close (m), before they come to his door; m from the middle of his car at which they are at it */
const DOOR_S = 3, DOOR_M = 28, /** ... with the sector cars out: they run up the line of cars to him */ DOOR_HOT = 45, AT_DOOR = 2.6;
/** m: an officer's reach; the half length of the car a man sits in; how near its door those who chase him must be to go in after him, and s since they last saw him */
const ARM = 1.7, SIDE_M = 1.5, HIS_CAR = 3.2, FOLLOW_M = 30, FOLLOW_S = 2.5;
/** m and m/s: a face behind a windshield is known this near and this slow, in a car nobody connects with him */
const FACE_M = 9, FACE_V = 4;
/** m on along his way, and m to the side of it: where the cars on a case are sent when he is seen or heard of in a car, in this order */
const FAN = [[220, 0], [60, 0], [200, 150], [200, -150], [420, 0], [380, 170], [380, -170]] as const;
/** m/s and s: so fast and so long, and a passer-by reports the car, from this tier on */
const FAST_V = 11, FAST_S = 10, CALLED_TIER = 3;
/** m: how far ahead of a car on the run others are called in; how near a roadblock he has to be, and how slow (m/s), for its two men to go to his doors; how far behind him it is given up for another */
const AHEAD_M = 260, BLOCK_M = 26, BLOCK_V = 2.5, BLOCK_PASSED = 320;
export interface Unit {
  /** s it has stood on its way */ jam?: number; /** s it has stood, far from him */ stuckT?: number; /** s it has stood by his car, which does not move either */ byHim?: number;
  id: string; kind: UnitKind; precinct: string; report: number | null;
  x: number; z: number; yaw: number; state: UnitState; t: number;
  /** 0 = honest; else the share of the time this cop takes money */
  corrupt: number; investigator: boolean;
  recog: number; lastSeen: [number, number] | null; lostFor: number; searchPts: [number, number][]; searchFor: number;
  bribeAttempts: number; ownDesc: Description | null; speed: number; sight: number; fov: number;
  /** ambient beat post (foot post / parked car): where the unit goes back to; null for dispatched units */
  post: [number, number] | null;
  /** a walking beat: the points it walks out and back along (post state); absent: a stroll round `post` */
  beat?: [number, number][]; beatI?: number; beatDir?: 1 | -1;
  /** foot cops tire in a chase (and radio for backup when they do) */
  stamina: StaminaState; calledBackup: boolean;
  /** who last paid this cop, and when (Delphine's Evidence) */
  tookFrom: string | null; tookAt: number; tookReport: number | null;
  indoorCheck?: number;
  /** he has gone into a room to look for somebody (state `inside`), or is dealing with him there; `leg` 0 to the door, 1 in, 2 to the middle, 3 looking about, 4 out */
  inside?: PublicRoom & { leg: number; t: number; /** the way he is on, and to where; when it was found */ way?: [number, number][]; wayTo?: [number, number]; wayAt?: number; /** where he still means to look */ spots?: [number, number][]; /** he saw him go in here */ after?: boolean; /** past the sidewalk's edge: he walks to the door on his own */ hand?: boolean; /** the nearest he has been to the door (m) */ best?: number }; /** the car he has seen his man in */ car?: string; /** when he last had his man before his eyes (police time) */ eyesAt?: number; /** the talking is over: he walks up to him with the cuffs */ cuffs?: boolean; /** when he last looked into one */ lookedIn?: number; /** where his place in the street is while he is in a room (the sim's body) */ streetAt?: [number, number];
  /** where this unit wants to be and how fast (for an external mover) */
  target?: [number, number] | null; pace?: number;
  /** a stakeout: stand off this point (a subway exit) and watch it until `until` (police time) */
  watch?: { at: [number, number]; until: number } | null;
  /** when he set out for the point he searches (s of his search) */
  ptAt?: number;
  /** an officer who has got out of this car (unit id) */
  crewOf?: string;
  /** the last steps up to a man who stands off the sidewalks (a plaza, the roadway): the sim has no path there and leaves him at the curb, so he walks here on his own */
  byHand?: boolean; /** since when he is held up (police time) */ heldT?: number;
  /** a beat cop of the street (ped id) who has been called to duty, and goes back to his beat after */
  ped?: string;
}
export interface Report {
  id: number; precinct: string; kinds: CrimeKind[]; heat: number; description: Description; lastKnown: [number, number]; crimeAt: [number, number];
  age: number; sinceSighting: number; units: string[]; sources: number; perp: string; spawned: Partial<Record<UnitKind, number>>; pending: { kind: UnitKind; at: number }[];
  /** crimes already counted (several witnesses to one gunshot add one shots-fired, not five) */
  crimeIds: Set<number>;
  /** somebody has looked into the room it was reported from */
  looked?: boolean;
  /** whoever was sent has been there */
  reached?: boolean; /** since when (police time) */ reachedAt?: number;
  /** when the others last heard on the radio where he is */
  toldAt?: number;
  /** s he has gone at a run through the streets since somebody last phoned that in */
  fast?: number;
  /** the way he was going when he was last seen (unit vector), and the point it was taken from */
  went?: [number, number]; from?: [number, number];
  /** the car he is known to be in (id): seen in it, or seen getting in. In another one he is a man nobody has seen */ car?: string;
  /** he was in a car when he was last seen: nobody gets out to look for a car on foot */
  byCar?: boolean;
}
export interface SuspectCtx { id: string; pos: [number, number, number]; appearance: Appearance; speed: number; weaponDrawn: boolean; bleeding: boolean; indoors: boolean; subway: boolean; inVehicle: boolean; surrendered: boolean; oddLook?: boolean; /** 0..1 how well a crowd hides them right now (blend × crowd density) */ crowd?: number; /** crouched */ low?: boolean; /** the car he sits in (id), and which way it points */ car?: string; carYaw?: number; /** indoors somewhere the public can walk in (diner, shop, lobby) */ indoorsPublic?: boolean; /** which one, if an officer can really come in */ room?: PublicRoom | null; /** in an Interiors hiding spot */ hiding?: boolean; /** ducked into an alley: in shadow, off the avenue */ alley?: boolean }

export interface PoliceEvents extends Record<string, unknown> {
  reportFiled: { report: Report; via: string; merged: boolean };
  dispatched: { unit: Unit; report: Report };
  /** the officers of a car are out of it */ crewOut: { unit: string; crew: string[] };
  spotted: { unit: string; suspect: string; match: number };
  stop: { unit: string; suspect: string };
  pursuit: { unit: string; suspect: string };
  lost: { unit: string; report: number; at: [number, number] };
  arrested: { suspect: string; unit: string; precinct: string; heat: number; kinds: CrimeKind[] };
  /** a pursuing unit ran him down (tackle on foot / officers out of a radio car): the arrest follows at once */
  runDown: { unit: string; suspect: string; kind: UnitKind };
  radio: { precinct: string; text: string; at: [number, number] };
  bribe: { unit: string; cents: number; result: 'accepted' | 'refused' | 'insulted' };
  roadblock: { unit: string; x: number; z: number; yaw: number; report: number };
  standDown: { unit: string };
  cleared: { report: number; precinct: string; why: 'decay' | 'bribe' | 'arrest' };
  engage: { unit: string; suspect: string };
  investigate: { unit: string; at: [number, number] };
  checkInterior: { unit: string; suspect: string };
  onFile: { perp: string; precinct: string; until: number };
  recognised: { unit: string; suspect: string; precinct: string; report: number };
  fileCleared: { perp: string; precinct: string | null; why: 'outfit' | 'desk' | 'expired' };
}

export const TIER_HEAT = [0.5, 1.8, 2.8, 3.8, 4.8] as const;
/** Payroll: Nick's bribes work as if 1/0.65 ≈ 1.54× bigger (35% cheaper). */
export const PAYROLL_DISCOUNT = 0.65;
export const DECAY = 1 / 60;                         // heat per second, unwatched
/**
 * Hiding (oversight 2026-12-03): how much faster a report cools while the suspect is out of the street. The subway
 * and a bar or lobby are the classic ways out; an alley is a half-measure (shadow, sight x0.5). From radio cars with
 * roadblocks up (tier 4) the precinct canvasses: the bars get walked through, the token booths get asked, so hiding
 * keeps only `canvass` of its edge (0.75 at tier 4, 0.6 at the surge). A change of clothes that no longer fits the
 * description on the air (match < staleMatch: face and build still fit, ~0.4, the clothes do not) cools it x`stale` wherever he is.
 */
/** metres the search is combing around the last known position: 25 m at the moment he's lost, +1.2 m a second, 150 m cap */
export function searchRadius(sinceSighting: number) { return Math.min(150, 25 + sinceSighting * 1.2); }
/** the escalation in 1974 words (no helicopters): what's out looking at each tier */
export const TIER_NAMES = ['nothing on the air', 'the beat cop', 'radio cars', 'sector cars converging', 'roadblocks', 'the precinct surge'] as const;
export interface SearchView {
  phase: 'none' | 'spotted' | 'pursuit' | 'lost' | 'searching' | 'cooling'; heat: number; tier: number; tierName: string;
  ghost: { x: number; z: number; ageS: number } | null; radius: number;
  cones: { unit: string; kind: UnitKind; x: number; z: number; yaw: number; range: number; fov: number; state: UnitState; looking: boolean }[];
  roadblocks: ({ unit: string; x: number; z: number; yaw: number } & RoadblockLayout)[];
  coolingS: number | null;
}
export interface RoadblockLayout { cruisers: { x: number; z: number; yaw: number }[]; sawhorses: { x: number; z: number; yaw: number }[]; gapM: number }
/**
 * A 1974 roadblock across a street (`yaw` = the way traffic is stopped, `width` kerb to kerb): two radio cars angled
 * nose to nose in a shallow V across the middle, wooden sawhorses closing the lanes to each kerb, and a 1.2 m walk gap
 * by the far kerb where the patrolman stands. World positions for the engine's props.
 */
export function roadblockLayout(x: number, z: number, yaw: number, width = 16): RoadblockLayout {
  const ax = Math.cos(yaw), az = -Math.sin(yaw); // across the street (perpendicular to the facing -sin, -cos)
  const at = (o: number, back = 0) => ({ x: x + ax * o + Math.sin(yaw) * back, z: z + az * o + Math.cos(yaw) * back });
  const half = width / 2;
  const cruisers = [{ ...at(-2.6, 1), yaw: yaw + Math.PI / 2 - 0.35 }, { ...at(2.6, 1), yaw: yaw - Math.PI / 2 + 0.35 }];
  const sawhorses: { x: number; z: number; yaw: number }[] = [];
  // sawhorses are 2.4 m: lay them from the cars' ends (5.1 m out) to the kerb, the last one butted against it; the
  // right-hand run stops 1.2 m short for the patrolman's walk gap
  const SAW = 2.4, CAR_END = 5.1;
  for (const [side, end] of [[-1, half], [1, half - 1.2]] as const) {
    if (end <= CAR_END) continue;
    const n = Math.ceil((end - CAR_END) / SAW);
    for (let i = 0; i < n; i++) { const c = Math.min(CAR_END + SAW / 2 + i * SAW, end - SAW / 2); sawhorses.push({ ...at(side * c, -1.5 - 0.6 * (i % 2)), yaw: yaw + Math.PI / 2 }); } // overlapping ones stagger
  }
  return { cruisers, sawhorses, gapM: 1.2 };
}
/** catching a man on foot: within `foot` m of a cop on foot / `car` m of a radio car while he's under `sprint` m/s */
export const CATCH = { foot: 1.5, car: 3.5, sprint: 4.2 } as const;
/** cooling by tier: roadblocks up (4) and the precinct surge (5) keep the band busy and the sheet in every car longer */
export const TIER_DECAY = [1.6, 1.6, 0.95, 0.7, 0.6, 0.5] as const;
export const HIDE = { subway: 3, indoors: 2, alley: 1.5, alleySight: 0.5, canvass: [1, 1, 1, 1, 0.75, 0.6], stale: 1.6, staleMatch: 0.5 } as const;
export function hideFactor(s: Pick<SuspectCtx, 'subway' | 'indoors'> & { alley?: boolean }, tier: number) {
  const base = s.subway ? HIDE.subway : s.indoors ? HIDE.indoors : s.alley ? HIDE.alley : 1;
  return 1 + (base - 1) * HIDE.canvass[Math.max(0, Math.min(5, tier))];
}
export const OFFICER_DOWN_DECAY = 0.12;              // a dead cop is remembered ~8x longer
/** Seconds a searching cop spends near a public interior before he looks inside. */
export const INDOOR_CHECK = 8;
/** s before the same one looks into a room again; s he stands in it and looks about */
export const LOOK_AGAIN = 90, LOOK_ABOUT = 5;
export const STOP_MATCH = 0.55, LOSE_TIME = { foot: 12, car: 18 } as const;
/** metres: keeping a car you're chasing in view, and picking out a described car (vs a person's face at u.sight) */
export const VEHICLE_TRACK = 140, VEHICLE_SPOT = 80;
/** After an officer-down report cools off, a witness's description stays on file in that house this long (game
 *  minutes): beat cops there know the face up close (ON_FILE_R metres). A change of outfit or hat, or the desk
 *  sergeant's envelope, clears it. */
export const ON_FILE_MINUTES = 3 * 24 * 60, ON_FILE_R = 10, ON_FILE_FIX = 5000;
export interface OnFile { perp: string; precinct: string; desc: Description; until: number }
export const SPEC: Record<UnitKind, { delay: number; speed: number; fast: number; sight: number; fov: number; search: number }> = {
  foot: { delay: 15, speed: 1.6, fast: 4.6, sight: 35, fov: 140, search: 45 },
  radio_car: { delay: 25, speed: 8, fast: 15, sight: 45, fov: 120, search: 90 },
  sector_car: { delay: 35, speed: 8, fast: 16, sight: 45, fov: 120, search: 90 },
  plainclothes: { delay: 60, speed: 7, fast: 14, sight: 40, fov: 130, search: 150 },
  roadblock: { delay: 45, speed: 14, fast: 16, sight: 55, fov: 160, search: 240 },
};
const THINK = 0.2;
/** what goes on this near (m) he turns round to */
const NOTICE = 5;
/** seconds between two calls of the man who runs behind him */
const RADIO_EVERY = 7;
/** a door this near (m) to where he was last seen is looked into, by level: over a brawl only the one he all but ran in at; who has turned a corner first and slips into a bar unseen is let be. A grave case goes through every room on the block */
const SEEN_IN = [8, 8, 14, 30] as const;
/** and how long he looks about a place before he tries the rooms by it, times INDOOR_CHECK */
const ROOM_PATIENCE = [4, 4, 1.4, 1] as const;
/** seconds the first man there looks about before a small case may go cold */
const LOOK_ROUND = 20;
/** out of breath an officer falls into a jog, and which jog depends on the man (his wind is 70 to 110): the heavy one drops behind a lead who is winded himself (3.2 m/s), the fit one gains on him */
const JOG = [2.8, 3.8] as const;
/** ... and on the man they want: nobody runs his heart out over a bloody nose, everybody does after a shooting (by level) */
const PUSH = [-0.3, -0.3, 0.15, 0.4, 0.6, 0.6] as const;
export function winded(u: Pick<Unit, 'stamina'>, pace: number, tier = 1): number { const f = Math.max(0, Math.min(1, (u.stamina.base - 70) / 40)), jog = JOG[0] + (JOG[1] - JOG[0]) * f + PUSH[tier], k = Math.min(1, u.stamina.value / u.stamina.max / 0.35); return Math.min(pace, jog + (pace - jog) * k); }
/** a beat cop who did not see it comes from within this (m); farther than that they send a car, which leaves after NO_BEAT seconds and drives half a minute or more */
const BEAT_R = 100, NO_BEAT = 45;

export function tierOf(effHeat: number) { let t = 0; for (const h of TIER_HEAT) if (effHeat >= h) t++; return t; }
export function needs(tier: number, officerDown = false): Partial<Record<UnitKind, number>> {
  const n: Partial<Record<UnitKind, number>> = {};
  // no helicopters (oversight 2026-12-02: 1974 street pursuits are radio cars, roadblocks and rams)
  if (officerDown) return { foot: 2, radio_car: 2, sector_car: 4, plainclothes: 2, roadblock: 4 }; // the officer-down surge
  if (tier >= 1) n.foot = 1;
  if (tier >= 2) n.radio_car = 1;
  if (tier >= 3) n.sector_car = 2;
  if (tier >= 4) { n.plainclothes = 1; n.roadblock = 2; }
  if (tier >= 5) { n.sector_car = 4; n.roadblock = 3; } // the top tier: more cars and corners closed, not a helicopter
  return n;
}
/** Cents a corrupt cop expects to look the other way at a given heat. */
export const expectedBribe = (heat: number) => Math.round(1000 * Math.max(1, heat) ** 2);

export class Police extends Emitter<PoliceEvents> {
  readonly reports: Report[] = [];
  readonly units = new Map<string, Unit>();
  readonly payoff = new Map<string, number>();
  private nextReport = 1; private nextUnit = 1; private acc = 0;
  time = 0;
  stats = { thinkMs: 0 };
  /** Where a responding unit appears (out of sight, on the street grid). Scene/engine overrides. */
  spawnAt: (kind: UnitKind, near: [number, number], pct: PrecinctDef) => [number, number] = (_k, near, pct) => {
    const dx = near[0] - pct.station[0], dz = near[1] - pct.station[1], L = Math.hypot(dx, dz) || 1, r = Math.min(L, _k === 'foot' ? 120 : 220); // (a man on foot is one from a few corners on, not from the house)
    return [near[0] - (dx / L) * r, near[1] - (dz / L) * r];
  };
  /** Chokepoints for roadblocks around a point (intersections ~250 m out). */
  chokepoints: (near: [number, number]) => { x: number; z: number; yaw: number }[] = (n) => [{ x: n[0] + 250, z: n[1], yaw: Math.PI / 2 }, { x: n[0] - 250, z: n[1], yaw: -Math.PI / 2 }, { x: n[0], z: n[1] + 250, yaw: 0 }, { x: n[0], z: n[1] - 250, yaw: Math.PI }];
  /** Snap a point the police want to walk/drive to onto somewhere they can go (street/sidewalk). Scene/engine overrides. */
  project: (x: number, z: number) => [number, number] = (x, z) => [x, z];
  /** Arrests on record for this perp in this house (repeat offenders are made faster and start hotter). */
  priorsOf: (perp: string, precinct: string) => number = () => 0;
  /** Seconds between one unit's call-out and the others acting on it (1974 radio). */
  relayDelay = 3;
  /** true when the sim moves units (gameplay only decides where); see integration/simAdapter.ts */
  externalMovement = false;
  private relays: { at: number; r: number; pos: [number, number, number]; who: string }[] = [];
  placeName: (x: number, z: number) => string = (x, z) => `${x.toFixed(0)}, ${z.toFixed(0)}`;
  /** Lead-specific: how good they are at buying people. */
  bribeSkill: (suspect: string) => number = () => 0;
  /** Lead abilities (narrative 11): payroll = Nick, crowd = Delphine's blend 0..1 at the suspect's spot. */
  payroll: (suspect: string) => boolean = () => false;

  constructor(private precincts: readonly PrecinctDef[], private world: WorldQuery, private rng: Rng) { super(); }

  precinctAt(x: number, z: number): PrecinctDef {
    for (const p of this.precincts) if (inPoly(x, z, p.area)) return p;
    let best = this.precincts[0], bd = Infinity;
    for (const p of this.precincts) { const d = Math.hypot(p.station[0] - x, p.station[1] - z); if (d < bd) { bd = d; best = p; } }
    return best;
  }
  /** a house by id; an unknown id (bad content, an old save) falls back to the first house rather than crashing the frame */
  pct(id: string) { return this.precincts.find((p) => p.id === id) ?? this.precincts[0]; }
  payoffOf(pct: string) { return this.payoff.get(pct) ?? 0; }
  /** Story/side activity: set the pad level for a house (0..1). */
  setPayoff(pct: string, level: number) { this.payoff.set(pct, Math.max(0, Math.min(1, level))); }
  /** Pay into a house's pad: $250 = +0.5 (capped at 1). */
  pay(pct: string, cents: number) { this.setPayoff(pct, this.payoffOf(pct) + cents / 50000); }
  effHeat(r: Report) { return this.isCitywide(r) ? r.heat : r.heat * (1 - 0.35 * this.payoffOf(r.precinct)); }
  reportFor(perp: string) { return this.reports.filter((r) => r.perp === perp).sort((a, b) => b.heat - a.heat)[0] ?? null; }
  /** An officer-down report is known to every house (citywide), can't be bribed away and decays at OFFICER_DOWN_DECAY. */
  isCitywide(r: Report) { return r.kinds.includes('officer_down'); }

  /** A witness got through. Merge with a matching open report in the same house, or open a new one. */
  file(f: FiledReport): Report {
    // a report from outside (UI, engine, a hand-built test) may leave out optional parts: one bad report must not
    // throw inside the frame loop (UI WS9: a report with no `clothes` stopped the world drawing until reload)
    f = { ...f, kinds: Array.isArray(f.kinds) ? f.kinds : [], desc: normalizeDescription(f.desc) };
    const pct = this.precinctAt(f.crimeAt[0], f.crimeAt[1]);
    let r = this.reports.find((x) => x.precinct === pct.id && x.perp === f.perp && Math.hypot(x.crimeAt[0] - f.crimeAt[0], x.crimeAt[1] - f.crimeAt[1]) < 500);
    // NOTE: merging keys on the perp id for robustness; descriptions are merged so what police KNOW is still only what was reported.
    const merged = !!r;
    if (r) {
      f.kinds.forEach((k, i) => { const id = f.crimeIds?.[i]; if (id === undefined || !r!.crimeIds.has(id)) { r!.kinds.push(k); if (id !== undefined) r!.crimeIds.add(id); } });
      r.description = merge(r.description, f.desc); r.lastKnown = f.lastKnown; r.sources++; r.sinceSighting = 0;
      r.heat = Math.min(MAX_HEAT, Math.max(r.heat, reportSeverity(r.kinds) + 0.4 * Math.min(3, this.priorsOf(r.perp, r.precinct))));
    } else {
      r = { id: this.nextReport++, precinct: pct.id, kinds: [...f.kinds], heat: Math.min(MAX_HEAT, reportSeverity(f.kinds) + 0.4 * Math.min(3, this.priorsOf(f.perp, pct.id))), description: f.desc, lastKnown: f.lastKnown, crimeAt: f.crimeAt, age: 0, sinceSighting: 0, units: [], sources: 1, perp: f.perp, spawned: {}, pending: [], crimeIds: new Set(f.crimeIds ?? []) };
      this.reports.push(r);
    }
    if (f.desc.vehicle) { r.byCar = true; if (f.via === 'unit') r.car ??= f.desc.vehicle.id; } // (they looked for a car on foot)
    this.emit('reportFiled', { report: r, via: f.via, merged });
    this.emit('radio', { precinct: pct.id, at: f.lastKnown, text: `${pct.name}, ${crimeWords(r.kinds)} at ${this.placeName(f.crimeAt[0], f.crimeAt[1])}. ${capital(describeText(r.description))}` });
    // flagged-down unit takes it immediately
    if (f.unit) { const u = this.units.get(f.unit); if (u && (u.state === 'search' || u.state === 'enroute' || u.state === 'leave')) this.assign(u, r, f.lastKnown); }
    this.plan(r);
    return r;
  }

  /** A cop saw it happen (crime inside a unit's sight): immediate pursuit with a near-perfect description. */
  witnessedByUnit(kind: CrimeKind, s: SuspectCtx, at: [number, number, number]): Unit | null {
    let best: Unit | null = null, bd = Infinity;
    for (const u of this.units.values()) {
      if (u.state === 'down' || u.state === 'leave' || u.state === 'parked') continue;
      const d = Math.hypot(u.x - at[0], u.z - at[2]);
      const range = this.sightFor(u, s);
      if (d <= range && d < bd && this.canSee(u, s.pos, range, s)) { bd = d; best = u; }
    }
    if (!best) return null;
    const r = this.file({ witness: best.id, perp: s.id, kinds: [kind], desc: observe(s.appearance, 0.95, this.rng), lastKnown: [s.pos[0], s.pos[2]], crimeAt: [at[0], at[2]], via: 'unit', unit: best.id, time: this.time });
    this.assign(best, r, [s.pos[0], s.pos[2]]);
    best.ownDesc = observe(s.appearance, 1, this.rng); best.eyesAt = this.time; if (s.inVehicle && s.car) { best.car = s.car; if (r) r.car = s.car; }
    // a violent crime is a gunfight on foot; a suspect driving away is a chase (a cop on the sidewalk can't shoot it out with a car doing 30)
    this.setState(best, SEVERITY[kind] >= 3.5 && !(s.inVehicle && s.speed > 3) ? 'combat' : 'pursuit');
    if (best.state === 'combat') this.emit('engage', { unit: best.id, suspect: s.id }); else this.emit('pursuit', { unit: best.id, suspect: s.id });
    // he radios it in: the house's posts in earshot and units on the report converge (relayDelay later)
    if (best.state === 'pursuit') this.radioConverge(r, s, best.id);
    return best;
  }

  /** Cops within earshot of gunfire (or a scream) go and look, even with no report and nothing seen. */
  heard(at: [number, number, number], radius: number) {
    for (const u of this.units.values()) {
      if (!['post', 'search', 'leave'].includes(u.state) || u.kind === 'roadblock') continue;
      if (Math.hypot(u.x - at[0], u.z - at[2]) > radius) continue;
      u.searchPts = [this.project(at[0], at[2])]; u.searchFor = 0;
      this.setState(u, 'enroute');
      this.emit('investigate', { unit: u.id, at: [at[0], at[2]] });
    }
  }
  /** Spawn a unit directly (test scene: a beat cop on the block, a parked patrol car). */
  addUnit(kind: UnitKind, pct: string, x: number, z: number, o: { corrupt?: number; investigator?: boolean; state?: UnitState; beat?: [number, number][] } = {}): Unit {
    const sp = SPEC[kind];
    const u: Unit = {
      id: `cop${this.nextUnit++}`, kind, precinct: pct, report: null, x, z, yaw: 0, state: o.state ?? 'post', t: 0,
      corrupt: o.corrupt ?? this.rollCorrupt(pct, kind), investigator: o.investigator ?? kind === 'plainclothes',
      recog: 0, lastSeen: null, lostFor: 0, searchPts: [], searchFor: 0, bribeAttempts: 0, ownDesc: null, speed: 0, sight: sp.sight, fov: (sp.fov * Math.PI) / 180,
      post: (o.state ?? 'post') === 'post' ? [x, z] : null,
      stamina: makeStamina(kind === 'foot' || kind === 'plainclothes' ? this.rng.range(70, 110) : 1e6), calledBackup: false, tookFrom: null, tookAt: -1e9, tookReport: null,
    };
    if (u.investigator) u.corrupt = 0;
    if (o.beat && o.beat.length >= 2) { u.beat = o.beat.map((p) => [p[0], p[1]] as [number, number]); u.beatI = 1; }
    this.units.set(u.id, u);
    return u;
  }
  private rollCorrupt(pct: string, kind: UnitKind) {
    if (kind === 'plainclothes') return 0;
    const p = this.pct(pct); const eff = Math.min(0.95, p.corruptibility + this.payoffOf(pct) * 0.3);
    return this.rng.chance(eff) ? this.rng.range(0.45, 1) : 0;
  }

  /** Schedule units the report's tier needs but doesn't have yet. */
  /** who a case needs; after a car one of theirs stands across the next avenue already when the sector cars roll */
  private wants(r: Report) { const t = tierOf(this.effHeat(r)), n = needs(t, this.isCitywide(r)); if (r.byCar && t === 3) n.roadblock = 2; return n; }
  private plan(r: Report) {
    const want = this.wants(r);
    const pct = this.pct(r.precinct);
    const slow = pct.responsiveness * (1 + 0.6 * this.payoffOf(r.precinct));
    for (const [k, n] of Object.entries(want) as [UnitKind, number][]) {
      const have = (r.spawned[k] ?? 0) + r.pending.filter((p) => p.kind === k).length;
      // no beat within a hundred meters: the desk sends whichever car is free, and that takes its time
      for (let i = have; i < n; i++) r.pending.push({ kind: k, at: this.time + (k === 'foot' && !this.beatNear(r) ? NO_BEAT : SPEC[k].delay) * slow * (1 + i * 0.35) });
    }
  }
  private dispatch(r: Report, kind: UnitKind) {
    const pct = this.pct(r.precinct);
    r.spawned[kind] = (r.spawned[kind] ?? 0) + 1;
    if (kind === 'roadblock') {
      const cps = this.ahead(r, this.chokepoints(r.lastKnown));
      const cp = cps[(r.spawned.roadblock! - 1) % cps.length];
      const u = this.addUnit('roadblock', pct.id, cp.x, cp.z, { state: 'roadblock' });
      u.yaw = cp.yaw; u.report = r.id; r.units.push(u.id);
      this.emit('roadblock', { unit: u.id, x: cp.x, z: cp.z, yaw: cp.yaw, report: r.id });
      this.emit('dispatched', { unit: u, report: r });
      return;
    }
    // the beat cop who is two corners away is who they send (one stood 57 m off and walked the other way while a new man set out from the next avenue)
    if (kind === 'foot') { const near = this.beatNear(r); if (near) { this.assign(near, r, r.lastKnown); this.emit('dispatched', { unit: near, report: r }); return; } }
    const by: UnitKind = kind === 'foot' ? 'radio_car' : kind; // (nobody walks here from the house: two men in a car)
    const lead = r.byCar && r.went && r.sinceSighting < 60 ? this.rng.range(-0.5, 0.5) : null; // (after a car the radio calls those who are ahead of it, not another one from behind)
    const [x, z] = this.project(...(lead === null ? this.spawnAt(by, r.lastKnown, pct) : [r.lastKnown[0] + (r.went![0] * Math.cos(lead) - r.went![1] * Math.sin(lead)) * AHEAD_M, r.lastKnown[1] + (r.went![1] * Math.cos(lead) + r.went![0] * Math.sin(lead)) * AHEAD_M] as [number, number]));
    const u = this.addUnit(by, pct.id, x, z, { state: 'enroute' });
    this.assign(u, r, r.lastKnown);
    this.emit('dispatched', { unit: u, report: r });
  }
  /** corners on the way he was going, the likeliest first; none where he could see them come, and none another of them has */
  private ahead<T extends { x: number; z: number }>(r: Report, cps: T[]): T[] {
    if (!r.byCar || !r.went) return cps; const w = r.went, [x, z] = r.lastKnown, taken = [...this.units.values()].filter((u) => u.kind === 'roadblock' && u.report === r.id && u.state !== 'leave');
    const fit = (c: T) => { const d = Math.hypot(c.x - x, c.z - z) || 1; return ((c.x - x) * w[0] + (c.z - z) * w[1]) / d - Math.abs(d - AHEAD_M) / 400; };
    const ok = cps.filter((c) => Math.hypot(c.x - x, c.z - z) > 120 && !taken.some((u) => Math.hypot(u.x - c.x, u.z - c.z) < 60)).sort((a, b) => fit(b) - fit(a)); return ok.length ? ok : cps;
  }
  /** the beat cop who can hear of it on his round: within a hundred meters (one stood 57 m off and walked the other way while a new man set out from the next avenue) */
  private beatNear(r: Report): Unit | null {
    let near: Unit | null = null, bd = BEAT_R; for (const v of this.units.values()) if (v.kind === 'foot' && v.state === 'post' && v.report === null && !v.inside && v.precinct === this.pct(r.precinct).id) { const d = Math.hypot(v.x - r.lastKnown[0], v.z - r.lastKnown[1]); if (d < bd) { bd = d; near = v; } } return near;
  }
  /** A unit already on the suspect's tail (a mission's getaway starts mid-chase): on the report, eyes on him, in pursuit. */
  startPursuit(u: Unit, r: Report, at: [number, number], desc: Description) {
    this.assign(u, r, at); u.ownDesc = desc; u.lastSeen = at; u.lostFor = 0; u.recog = 1;
    this.setState(u, 'pursuit');
    this.emit('pursuit', { unit: u.id, suspect: r.perp });
  }
  /**
   * The car has stopped at the scene, as near as the street lets it (the sim says so; a side street parked solid keeps it on the avenue): both officers get out and go on
   * on foot. Until 25 December nobody ever got out: the car stood 45 m off with a call nobody answered, for as long as one cared to wait (playtest B26).
   */
  crewOut(carId: string, /** he sits before them in a car that is stuck */ door = false): Unit[] {
    const c = this.units.get(carId), r = c && this.report(c); if (!c || !r || c.kind === 'foot' || (c.kind === 'roadblock' && !door) || !['enroute', 'search', 'suspicious', 'approach', 'encounter', 'pursuit', 'roadblock'].includes(c.state)) return [];
    if (r.byCar && !door) { if (c.state === 'enroute') { c.searchPts = []; c.searchFor = 0; c.ptAt = 0; this.setState(c, 'search'); } return []; } // (at the place he drove off from: on, the way he went)
    const was = c.state, side = [Math.cos(c.yaw), -Math.sin(c.yaw)], out = [1, -1].map((k) => {
      const u = this.addUnit('foot', /* (also out of an unmarked car: as 'plainclothes' he counted as a car himself, and two more got out of him, 550 in five minutes: sim) */ c.precinct, c.x + side[0] * 1.6 * k, c.z + side[1] * 1.6 * k, { state: 'enroute', corrupt: c.corrupt, investigator: c.investigator }); u.crewOf = c.id; u.yaw = c.yaw; u.ownDesc = c.ownDesc; u.lastSeen = c.lastSeen; u.recog = c.recog;
      this.assign(u, r, c.lastSeen ?? r.lastKnown); if (was === 'suspicious' || was === 'approach' || was === 'encounter' || was === 'pursuit') this.setState(u, was === 'encounter' ? 'approach' : was); return u; });
    if (c.kind !== 'roadblock') this.setState(c, 'parked'); /* (their car goes on standing across the street) */ c.searchPts = []; this.emit('crewOut', { unit: c.id, crew: out.map((u) => u.id) }); return out;
  }
  private assign(u: Unit, r: Report, at: [number, number]) {
    u.report = r.id; if (!r.units.includes(u.id)) r.units.push(u.id);
    u.searchPts = [at]; this.setState(u, 'enroute');
  }
  private setState(u: Unit, s: UnitState) { u.state = s; u.t = 0; u.cuffs = false; if (s === 'pursuit' || s === 'combat' || s === 'leave' || s === 'post') u.watch = null; }
  /** Send a unit to watch a point (a subway exit the suspect's train will stop at) with the report's description. */
  stakeOut(unitId: string, at: [number, number], report: Report, arrived = false, watchSeconds = 600) {
    const u = this.units.get(unitId); if (!u) return false;
    if (!report.units.includes(u.id)) report.units.push(u.id);
    u.report = report.id; u.ownDesc = u.ownDesc ?? report.description;
    u.watch = { at, until: this.time + watchSeconds };
    if (arrived) { const p = this.project(at[0] + 8, at[1]); u.x = p[0]; u.z = p[1]; u.yaw = Math.atan2(-(at[0] - u.x), -(at[1] - u.z)); u.searchPts = []; u.searchFor = 0; this.setState(u, 'search'); }
    else { u.searchPts = [at]; this.setState(u, 'enroute'); }
    return true;
  }

  /**
   * How far a unit can make out this suspect. A car is easier to pick out than a face, and one already on its
   * tail keeps it in view down a straight avenue (measured on real streets: at 45 m the tail lost sight within
   * seconds and every chase fell apart; docs/gameplay_pursuit_report.json).
   */
  /** how far one can make somebody out there, 1 by day: less at night away from the lamps, and through rain (the facade wires it) */
  seeing: (x: number, z: number) => number = () => 1;
  sightFor(u: Unit, s: Pick<SuspectCtx, 'inVehicle'> & { alley?: boolean; indoors?: boolean; pos?: [number, number, number] }) { const k = s.pos && !s.indoors ? this.seeing(s.pos[0], s.pos[2]) : 1; return this.clearSight(u, s) * (s.inVehicle ? Math.max(0.75, k) /* (it has lights) */ : k); }
  /** Does this officer know the car he sits in: seen in it, seen getting in, told on the radio, or it is in the report? If not, he has to look him in the face. */
  knowsCar(u: Unit, r: Report | null, s: SuspectCtx): boolean { if (!s.inVehicle || !s.car) return true; const d = r?.description.vehicle; return u.car === s.car || r?.car === s.car || (!!d && d.id === s.car && [d.colour, d.vclass, d.plate].filter((f) => (f?.c ?? 0) >= 0.3).length >= 2); }
  private clearSight(u: Unit, s: Pick<SuspectCtx, 'inVehicle'> & { alley?: boolean }) {
    if (s.alley && !s.inVehicle) return u.sight * HIDE.alleySight; // in the shadow of an alley, off the avenue's light
    if (!s.inVehicle) return u.state === 'suspicious' ? u.sight * 1.3 : u.sight; // (he has noticed him: a step back doesn't lose him)
    return u.state === 'pursuit' || u.state === 'approach' ? Math.max(u.sight, VEHICLE_TRACK) : Math.max(u.sight, VEHICLE_SPOT);
  }
  /** people about on the street there who could pick up a telephone (the facade counts them) */
  eyesOnStreet: (x: number, z: number) => number = () => 1;
  /** he sits in the room the case is about, or right beside it, and nobody has been in to look (they get four minutes) */
  private unlooked(r: Report, s: SuspectCtx) { return !r.looked && !!s.room && s.indoors && !s.hiding && r.units.length > 0 && r.age < 240 && ([[r.crimeAt, 25], [r.lastKnown, SEEN_IN[Math.min(3, tierOf(this.effHeat(r)))]]] as const).some(([q, m]) => Math.hypot(q[0] - s.room!.door[0], q[1] - s.room!.door[1]) < m); }
  /** how far round he looks: whoever deals with a man keeps his eyes on him whichever way his feet or his car point (a car that had spotted him looked down its hood and lost him again,
   *  over and over: playtest B26), and two officers in a car on a call look out of all its windows but the back */
  private fovOf(u: Unit) { return (u.kind as string) === 'roadblock' /* (two men beside their car look up and down the street) */ || u.state === 'suspicious' || u.state === 'approach' || u.state === 'encounter' || u.state === 'arrest' ? Math.PI * 2 : u.kind !== 'foot' && u.kind !== 'roadblock' && u.report !== null ? Math.max(u.fov, (300 * Math.PI) / 180) : u.fov; }
  /** `who`: how he stands or sits. He is looked for at the chest and the head, not at his feet (a stool or a hood in front of them hid him), and the car he sits in does not hide him (playtest B41:
   *  the sight line ended at his own fender, so nobody ever saw a man in a car that stood). */
  canSee(u: Unit, p: [number, number, number], range = u.sight, who?: { inVehicle?: boolean; low?: boolean }) {
    const dx = p[0] - u.x, dz = p[2] - u.z, d = Math.hypot(dx, dz);
    if (d > range) return false;
    const fov = this.fovOf(u); if (d > NOTICE && fov < Math.PI * 2 - 1e-3 && Math.abs(wrapAngle(Math.atan2(-dx, -dz) - u.yaw)) > fov / 2) return false;
    const eyeY = (inRoom(u) ? u.inside!.y : this.world.ground(u.x, u.z)) + (u.kind === 'foot' ? 1.65 : 1.25);
    const o: [number, number, number] = [u.x, eyeY, u.z];
    for (const up of !who ? [0] : who.inVehicle ? [1.15, 1.6] /* (him, or the roof of the car they are after, over the parked ones) */ : who.low ? [0.7, 1] : [1.25, 1.6]) {
      const tx = p[0] - o[0], ty = p[1] + up - o[1], tz = p[2] - o[2], L = Math.hypot(tx, ty, tz) || 1, m = L - (who?.inVehicle ? HIS_CAR : 0.4); if (m <= 0) return true;
      const h = this.world.ray(o, [tx / L, ty / L, tz / L], m); if (!h || h.material === 'glass') return true;
    }
    return false;
  }
  /** where he is from the middle of the car: meters toward its front, meters to its left */
  private byCarAxes(u: Unit, s: SuspectCtx): [number, number] { const y = s.carYaw ?? 0, fx = -Math.sin(y), fz = -Math.cos(y), dx = u.x - s.pos[0], dz = u.z - s.pos[2]; return [dx * fx + dz * fz, dx * fz - dz * fx]; }
  /** On foot to the door on his side of the car, round its corner if he comes from ahead or behind (he stood waist-deep in the roof of the wagon). */
  private toDoor(u: Unit, s: SuspectCtx): [number, number] {
    const y = s.carYaw ?? 0, fx = -Math.sin(y), fz = -Math.cos(y), [a, b] = this.byCarAxes(u, s), side = b < 0 ? -1 : 1, to = Math.abs(b) < 1.2 ? [Math.sign(a || 1) * Math.max(3, Math.abs(a) - 1), side * SIDE_M] : [0.2, side * SIDE_M];
    return [s.pos[0] + fx * to[0] + fz * to[1], s.pos[2] + fz * to[0] - fx * to[1]];
  }
  /** Near enough to lay a hand on him, in the same room or both in the street, and nothing between them, not even glass: only so is anybody arrested (playtest B42: booked through a wall). */
  inReach(u: Unit, s: SuspectCtx): boolean {
    if (u.kind !== 'foot' && u.kind !== 'plainclothes') return false; // (two men in a car: they get out first)
    if (s.subway || Math.hypot(s.pos[0] - u.x, s.pos[2] - u.z) > (s.inVehicle ? AT_DOOR : ARM)) return false;
    const room = inRoom(u) ? u.inside! : null; if (s.indoors ? !room || s.room?.key !== room.key || s.hiding : !!room) return false;
    if (s.inVehicle) { const [a, b] = this.byCarAxes(u, s); return Math.abs(b) > 1 && Math.abs(a) < 1.2; } // (at a door, not at the hood)
    const o: [number, number, number] = [u.x, (room ? room.y : this.world.ground(u.x, u.z)) + 1.45, u.z], d = [s.pos[0] - o[0], s.pos[1] + (s.low ? 0.7 : 1.25) - o[1], s.pos[2] - o[2]], L = Math.hypot(d[0], d[1], d[2]) || 1;
    return L <= 0.4 || !this.world.ray(o, [d[0] / L, d[1] / L, d[2] / L], L - 0.35);
  }

  /**
   * Heat per second a report loses while nobody is chasing: DECAY, slowed for a dead cop, sped by the pad, by hiding
   * (hideFactor), by a description that no longer fits (HIDE.stale), slowed at tiers 4-5 (TIER_DECAY), and x1.5 once
   * a minute has gone by without a sighting. `heat`/`since` let searchView project it forward.
   */
  coolRate(r: Report, s: SuspectCtx | undefined, heat = r.heat, since = r.sinceSighting) {
    const city = this.isCitywide(r), pad = city ? 0 : this.payoffOf(r.precinct); // the pad doesn't cover a dead cop
    const tier = tierOf(city ? heat : heat * (1 - 0.35 * pad));
    const hidden = s ? hideFactor(s, tier) : 1;
    // changed clothes: the description on the radio no longer fits, so every sighting is a maybe and the report goes stale
    const stale = s?.inVehicle && s.car && !(r.car === s.car || r.description.vehicle?.id === s.car) ? HIDE.stale /* (nobody knows this car) */ : s && !s.inVehicle && described(r.description) && match(r.description, s.appearance) < HIDE.staleMatch ? HIDE.stale : 1;
    return (!r.byCar || !r.car ? 1 : r.age > 180 ? 2 : tier >= 3 ? 0.45 : 0.6) * DECAY * (city ? OFFICER_DOWN_DECAY : 1) * (1 + 1.5 * pad) * hidden * stale * TIER_DECAY[tier] * (since > 60 ? 1.5 : 1);
  }
  /**
   * What the UI draws for a chase (oversight 2026-12-03; no stars): the phase, the tier in 1974 words, the "last
   * known position" ghost (where the radio last put him, and how stale), the search circle the cars are combing
   * (searchRadius: it widens the longer he's unseen), each unit's sight cone (position, facing, range, field of view,
   * and whether it's looking for him), the roadblocks with their sawhorses and cruisers, and how long until the
   * report cools off if he stays as he is (seconds, projected; null while someone's on him).
   */
  searchView(perp: string, s?: SuspectCtx): SearchView {
    const r = this.reportFor(perp), phase = this.phase(perp);
    if (!r) return { phase, heat: 0, tier: 0, tierName: TIER_NAMES[0], ghost: null, radius: 0, cones: [], roadblocks: [], coolingS: null };
    const tier = tierOf(this.effHeat(r));
    const cones: SearchView['cones'] = [];
    const roadblocks: SearchView['roadblocks'] = [];
    for (const u of this.units.values()) {
      if (u.state === 'down' || u.state === 'leave' || u.state === 'parked') continue;
      const onIt = u.report === r.id;
      if (!onIt && u.state !== 'post') continue;
      cones.push({ unit: u.id, kind: u.kind, x: u.x, z: u.z, yaw: u.yaw, range: s ? this.sightFor(u, s) : u.sight, fov: u.fov, state: u.state, looking: onIt });
      if (u.kind === 'roadblock' && onIt) roadblocks.push({ unit: u.id, x: u.x, z: u.z, yaw: u.yaw, ...roadblockLayout(u.x, u.z, u.yaw) });
    }
    const chased = phase === 'pursuit' || phase === 'spotted';
    let coolingS: number | null = null;
    if (!chased) { let h = r.heat, t = 0; while (h >= 0.3 && t < 3600) { h -= this.coolRate(r, s, h, r.sinceSighting + t); t += 1; } coolingS = t; }
    return { phase, heat: +r.heat.toFixed(2), tier, tierName: TIER_NAMES[tier], ghost: chased ? null : { x: r.lastKnown[0], z: r.lastKnown[1], ageS: Math.round(r.sinceSighting) }, radius: chased ? 0 : searchRadius(r.sinceSighting), cones, roadblocks, coolingS };
  }

  update(dt: number, suspects: SuspectCtx[]) {
    this.time += dt; this.acc += dt;
    // movement every frame
    for (const u of this.units.values()) this.move(u, dt, suspects);
    // reports: decay, scheduled dispatches
    for (const r of [...this.reports]) {
      r.age += dt; r.sinceSighting += dt;
      const s = suspects.find((x) => x.id === r.perp);
      const chasing = r.units.some((id) => { const u = this.units.get(id); return u && (u.state === 'pursuit' || u.state === 'combat' || u.state === 'encounter' || ((u.state === 'approach' || u.state === 'suspicious') && u.lostFor < 5)); }); // (nor while somebody who sees him is on the way over: two men stood across Broadway from him until the case was closed)
      // no case goes cold before anybody has looked into the very place it was reported from (45 minutes of radio about the Corwin, and nobody came in: playtest)
      // nor while the first man they sent is still on his way: he gets there and looks about (three minutes at most)
      r.reached ||= r.units.some((id) => { const u = this.units.get(id); return !!u && u.state !== 'enroute' && u.state !== 'post' && u.state !== 'leave' && u.state !== 'parked'; }); if (r.reached) r.reachedAt ??= this.time; // (a car that has pulled in is not yet a man on the spot)
      const coming = (!r.reached || this.time - r.reachedAt! < LOOK_ROUND) && r.age < 180 && this.payoffOf(r.precinct) < 0.5 && /* (a house on the pad has other things to do) */ (r.pending.length > 0 || r.units.some((id) => this.units.get(id)?.state === 'enroute'));
      if (!chasing && !(s && this.unlooked(r, s))) { const cooler = r.heat - this.coolRate(r, s, r.heat, r.sinceSighting) * dt; r.heat = coming ? Math.max(cooler, Math.min(r.heat, TIER_HEAT[0])) : cooler; }
      // two cars and more on a case: whoever has him in sight says every few seconds where he runs, and the rest come there, not to where it began
      if (s && tierOf(this.effHeat(r)) >= 2 && r.sinceSighting < 1 && this.time - (r.toldAt ?? -1e9) > RADIO_EVERY && r.units.some((id) => this.units.get(id)?.state === 'pursuit')) { r.toldAt = this.time; this.relays.push({ at: this.time + this.relayDelay, r: r.id, pos: [...s.pos] as [number, number, number], who: '' }); }
      // the car on the radio goes by at twice the pace of the street, and somebody at a booth or a cab driver says so: who wants to be lost drives like everybody else
      if (s?.inVehicle && s.car && r.car === s.car && !chasing && tierOf(this.effHeat(r)) >= CALLED_TIER && s.speed > FAST_V && this.eyesOnStreet(s.pos[0], s.pos[2]) > 0) { r.fast = (r.fast ?? 0) + dt; if (r.fast > FAST_S) { r.fast = 0; r.sinceSighting = 0; r.byCar = true;
        const f = r.lastKnown, dx = s.pos[0] - f[0], dz = s.pos[2] - f[1], L = Math.hypot(dx, dz); if (L > 20) r.went = [dx / L, dz / L]; r.lastKnown = [s.pos[0], s.pos[2]]; r.from = [s.pos[0], s.pos[2]]; this.relays.push({ at: this.time + this.relayDelay, r: r.id, pos: [...s.pos] as [number, number, number], who: '' });
        const v = s.appearance.vehicle; this.emit('radio', { precinct: r.precinct, at: [s.pos[0], s.pos[2]], text: `${this.pct(r.precinct).name}, a caller has ${v ? `a ${v.colour} ${v.vclass}` : 'that car'} going fast at ${this.placeName(s.pos[0], s.pos[2])}.` }); } }
      for (const p of [...r.pending]) if (this.time >= p.at) { r.pending.splice(r.pending.indexOf(p), 1); const t = tierOf(this.effHeat(r)); if (t > 0 && (this.wants(r)[p.kind] ?? 0) > (r.spawned[p.kind] ?? 0)) this.dispatch(r, p.kind); } // re-checked when it comes due: a radio car queued at tier 2 stays in the garage if it's cooled to the beat cop
      if (r.heat < 0.3) this.clear(r, 'decay');
    }
    for (const q of [...this.relays]) if (this.time >= q.at) { this.relays.splice(this.relays.indexOf(q), 1); const r = this.reports.find((x) => x.id === q.r); if (r) this.applyRelay(r, q.pos); }
    if (this.acc < THINK) return;
    const step = this.acc; this.acc = 0;
    const t0 = now();
    for (const u of [...this.units.values()]) this.think(u, step, suspects);
    for (const r of this.reports) this.plan(r);
    this.stats.thinkMs = now() - t0;
  }

  /** descriptions on file after an officer-down report cooled off (see ON_FILE_MINUTES) */
  readonly onFile: OnFile[] = [];
  /** game-clock minutes (the facade wires the clock; standalone, the police's own time) */
  gameMinutes: () => number = () => this.time / 60;
  clear(r: Report, why: 'decay' | 'bribe' | 'arrest') {
    const i = this.reports.indexOf(r); if (i < 0) return;
    if (why === 'decay' && this.isCitywide(r) && described(r.description)) {
      const until = this.gameMinutes() + ON_FILE_MINUTES;
      const had = this.onFile.find((f) => f.perp === r.perp && f.precinct === r.precinct);
      if (had) { had.desc = r.description; had.until = until; } else this.onFile.push({ perp: r.perp, precinct: r.precinct, desc: r.description, until });
      this.emit('onFile', { perp: r.perp, precinct: r.precinct, until });
    }
    this.reports.splice(i, 1);
    for (const id of r.units) { const u = this.units.get(id); if (u && u.state !== 'down') { u.report = null; this.setState(u, 'leave'); this.emit('standDown', { unit: id }); } }
    this.emit('cleared', { report: r.id, precinct: r.precinct, why });
  }

  private report(u: Unit) { return u.report === null ? null : this.reports.find((r) => r.id === u.report) ?? null; }

  private think(u: Unit, dt: number, suspects: SuspectCtx[]) {
    if (u.state === 'down' || u.state === 'combat') return;
    const r = this.report(u);
    if (u.state === 'leave') { if (u.t > 25 || u.ped) this.units.delete(u.id); return; }
    if (u.state === 'parked') { // it waits for its men, and goes after him when he drives off
      const men = [...this.units.values()].filter((q) => q.crewOf === u.id && q.state !== 'leave' && q.state !== 'down'), s = suspects[0];
      if (r && s?.inVehicle && s.speed > 3 && men.some((q) => q.state === 'pursuit' || q.state === 'approach' || q.state === 'encounter') && this.canSee(u, s.pos, this.sightFor(u, s), s)) { for (const q of men) if (Math.hypot(q.x - u.x, q.z - u.z) < 40) this.units.delete(q.id); else this.setState(q, 'leave'); /* (left behind: else the same car let out two more at every light, 40 in one chase) */ u.lastSeen = [s.pos[0], s.pos[2]]; u.ownDesc ??= r.description; this.setState(u, 'pursuit'); this.emit('pursuit', { unit: u.id, suspect: s.id }); }
      else if (!r || !men.length) { this.setState(u, 'leave'); this.emit('standDown', { unit: u.id }); }
      return;
    }
    // it stands in traffic within a walk of the place (two minutes on Times Square, with a man reported a block on): they get out and go on foot
    if (u.state === 'enroute' && r && u.kind !== 'foot' && u.kind !== 'roadblock' && !u.crewOf) { u.jam = u.speed < 0.6 ? (u.jam ?? 0) + dt : 0; if (u.jam > JAM_S && Math.hypot(r.lastKnown[0] - u.x, r.lastKnown[1] - u.z) < JAM_M && !suspects[0]?.inVehicle) { u.jam = 0; this.crewOut(u.id); return; } }
    // after a car, and stuck in traffic itself, far from him: it gives up its place, and another comes from another side (they stood 'on the way' in one jam for five minutes)
    if (r?.byCar && u.kind !== 'foot' && u.kind !== 'roadblock' && !u.crewOf && (u.state === 'enroute' || u.state === 'pursuit' || u.state === 'search')) {
      u.stuckT = u.speed < 0.6 && !(suspects[0] && Math.hypot(suspects[0].pos[0] - u.x, suspects[0].pos[2] - u.z) < 40) ? (u.stuckT ?? 0) + dt : 0;
      if (u.stuckT > STUCK_S && r.units.length > 1) { u.stuckT = 0; r.spawned[u.kind] = Math.max(0, (r.spawned[u.kind] ?? 1) - 1); r.units.splice(r.units.indexOf(u.id), 1); u.report = null; this.setState(u, 'leave'); this.emit('standDown', { unit: u.id }); return; }
    }
    // at a roadblock: he comes up to it and has to slow down, and its men go to his doors. Once he is well past, it is broken up and another is set up ahead of him
    if (u.kind === 'roadblock' && r?.byCar) { const s = suspects[0], d = s ? Math.hypot(s.pos[0] - u.x, s.pos[2] - u.z) : Infinity;
      if (s?.inVehicle && d < BLOCK_M && s.speed < BLOCK_V + 1.5 && this.knowsCar(u, r, s) && this.canSee(u, s.pos, BLOCK_M, s) && ![...this.units.values()].some((q) => q.crewOf === u.id && q.state !== 'leave' && q.state !== 'down')) { u.lastSeen = [s.pos[0], s.pos[2]]; for (const q of this.crewOut(u.id, true)) { q.eyesAt = this.time; q.car = s.car; this.setState(q, 'pursuit'); this.emit('pursuit', { unit: q.id, suspect: s.id }); } return; }
      if (Math.hypot(r.lastKnown[0] - u.x, r.lastKnown[1] - u.z) > BLOCK_PASSED && u.t > 20 && ![...this.units.values()].some((q) => q.crewOf === u.id && q.state !== 'leave')) { r.spawned.roadblock = Math.max(0, (r.spawned.roadblock ?? 1) - 1); r.units.splice(r.units.indexOf(u.id), 1); u.report = null; this.setState(u, 'leave'); this.emit('standDown', { unit: u.id }); return; } }
    // his car is stuck and theirs stands by it: they get out and come to his door (it stayed a chase at eight meters for as long as the traffic did)
    if (u.kind !== 'foot' && u.kind !== 'roadblock' && !u.crewOf && r && ['pursuit', 'approach', 'encounter', 'suspicious'].includes(u.state)) {
      const s = suspects[0], hot = tierOf(this.effHeat(r)) >= 3, stuck = !!s?.inVehicle && s.speed < 2 && u.speed < 2 && u.lostFor < 1 && Math.hypot(s.pos[0] - u.x, s.pos[2] - u.z) < (hot ? DOOR_HOT : DOOR_M); u.byHim = stuck ? (u.byHim ?? 0) + dt : Math.max(0, (u.byHim ?? 0) - dt); // (their car rolls up half a meter, his too)
      if (u.byHim > DOOR_S && ![...this.units.values()].some((q) => q.crewOf === u.id && q.state !== 'leave' && q.state !== 'down')) { u.byHim = 0; for (const q of this.crewOut(u.id, true)) this.setState(q, 'pursuit'); return; }
    }
    // a man on foot is not arrested through a car window
    if ((u.state === 'approach' || u.state === 'encounter') && u.kind !== 'foot' && u.kind !== 'roadblock' && !u.crewOf && r && suspects[0] && !suspects[0].inVehicle && suspects[0].speed < 3) { const d = Math.hypot(suspects[0].pos[0] - u.x, suspects[0].pos[2] - u.z); if (d < 30 || (d < 60 && u.speed < 3)) { this.crewOut(u.id); return; } }
    // a drawn gun in plain sight needs no description
    for (const s of suspects) {
      if (!s.weaponDrawn || s.indoors || s.subway || ['pursuit', 'approach', 'encounter', 'arrest', 'leave', 'roadblock'].includes(u.state)) continue;
      if (Math.hypot(s.pos[0] - u.x, s.pos[2] - u.z) < 28 && this.canSee(u, s.pos, this.sightFor(u, s), s)) {
        // already on his report: that's a sighting, he moves in (re-filing every think tick froze the report: heat
        // floored, last sighting reset, a chase that could never cool; found by the escape bench at L5)
        const mine = r && r.perp === s.id ? r : null;
        if (mine) { mine.lastKnown = [s.pos[0], s.pos[2]]; mine.sinceSighting = 0; u.lastSeen = [s.pos[0], s.pos[2]]; u.recog = 1; this.setState(u, 'approach'); this.emit('stop', { unit: u.id, suspect: s.id }); return; }
        this.witnessedByUnit('menacing', s, s.pos); return;
      }
    }
    if (u.report === null && (u.state === 'post' || u.state === 'search') && this.onFile.length && this.recogniseOnFile(u, suspects)) return;
    // look for anyone fitting a description this unit knows
    let seen = false;
    // he went in by that door before their eyes: in after him
    { const s = suspects[0]; if (s?.indoors && s.room && !u.inside && (u.kind === 'foot' || u.kind === 'plainclothes') && (u.state === 'pursuit' || u.state === 'approach' || u.state === 'encounter') && u.lostFor < FOLLOW_S && Math.hypot(s.room.door[0] - u.x, s.room.door[1] - u.z) < FOLLOW_M) {
      u.inside = { ...s.room, leg: 0, t: 0, after: true }; u.lookedIn = this.time; if (u.state !== 'pursuit') { this.setState(u, 'pursuit'); this.emit('pursuit', { unit: u.id, suspect: s.id }); } } }
    for (const s of suspects) {
      // public interiors get checked: a searching cop within 20 m works his way inside after a while
      if (s.indoors && s.indoorsPublic && !s.hiding && (u.state === 'search' || u.state === 'enroute') && u.report !== null && Math.hypot(s.pos[0] - u.x, s.pos[2] - u.z) < 20) {
        u.indoorCheck = (u.indoorCheck ?? 0) + dt;
        if (s.room && u.indoorCheck > (r && this.unlooked(r, s) ? 1.5 : INDOOR_CHECK * (r ? ROOM_PATIENCE[Math.min(3, tierOf(this.effHeat(r)))] : 1))) { if (this.time - (u.lookedIn ?? -1e9) < LOOK_AGAIN) continue; u.indoorCheck = 0; u.lookedIn = this.time; u.inside = { ...s.room, leg: 0, t: 0 }; this.setState(u, 'inside'); this.emit('checkInterior', { unit: u.id, suspect: s.id }); continue; }
        if (!s.room && u.indoorCheck > INDOOR_CHECK) { u.indoorCheck = 0; this.emit('checkInterior', { unit: u.id, suspect: s.id }); const r2 = this.report(u); if (r2 && match(r2.description, s.appearance) >= STOP_MATCH) { u.lastSeen = [s.pos[0], s.pos[2]]; this.setState(u, 'approach'); this.emit('stop', { unit: u.id, suspect: s.id }); } }
        continue;
      }
      if (s.subway || (s.indoors && !(inRoom(u) && s.room?.key === u.inside!.key && !s.hiding))) continue; // (from the street nobody sees him; who has come in does)
      const desc = u.ownDesc ?? r?.description ?? null;
      const rep = r ?? this.reportFor(s.id);
      const d = desc ?? rep?.description;
      if (!d || !rep || (rep.precinct !== u.precinct && !r && !this.isCitywide(rep))) continue;
      if (s.inVehicle && s.car && u.car !== s.car && u.lostFor < 1.5 && this.time - (u.eyesAt ?? -9) < 1.5) u.car = s.car; // (he got in before his eyes)
      const known = this.knowsCar(u, rep, s); if (!known && (s.speed > FACE_V || Math.hypot(s.pos[0] - u.x, s.pos[2] - u.z) > FACE_M)) continue; // (one car among many)
      if (!this.canSee(u, s.pos, this.sightFor(u, s), s)) continue;
      seen = true;
      let m = match(d, s.appearance);
      if (u.ownDesc && (u.state === 'pursuit' || u.state === 'approach' || u.state === 'encounter')) m = 1; // still has eyes on them
      const odd = (s.weaponDrawn ? 0.3 : 0) + (s.speed > 5 ? 0.08 : 0) + (s.bleeding ? 0.12 : 0) + (s.oddLook ? 0.08 : 0);
      const fit = Math.min(1, m + odd * (m > 0.25 ? 1 : 0.3));
      if (fit >= 0.3) { rep.lastKnown = [s.pos[0], s.pos[2]]; rep.sinceSighting = 0; rep.byCar = s.inVehicle;
        if (s.inVehicle && s.car) { u.car = s.car; if (rep.car !== s.car) { rep.car = s.car; const v = s.appearance.vehicle; if (v) { rep.description.vehicle = { id: s.car, colour: { v: v.colour, c: 0.9 }, vclass: { v: v.vclass, c: 0.8 } };
          this.emit('radio', { precinct: rep.precinct, at: [s.pos[0], s.pos[2]], text: `${this.pct(rep.precinct).name}, he's in a ${v.colour} ${v.vclass} at ${this.placeName(s.pos[0], s.pos[2])}.` }); } } }
        const f = (rep.from ??= [s.pos[0], s.pos[2]]), dx = s.pos[0] - f[0], dz = s.pos[2] - f[1], L = Math.hypot(dx, dz); if (L > 5) { rep.went = [dx / L, dz / L]; rep.from = [s.pos[0], s.pos[2]]; } }
      const dist = Math.hypot(s.pos[0] - u.x, s.pos[2] - u.z);
      if (u.state === 'pursuit' || u.state === 'approach' || u.state === 'encounter') u.lastSeen = [s.pos[0], s.pos[2]];
      if (fit >= TUNE.stopMatch && (u.state === 'post' || u.state === 'search' || u.state === 'enroute' || u.state === 'suspicious' || u.state === 'roadblock' || u.state === 'inside')) {
        const rate = (1.6 - dist / this.sightFor(u, s)) * fit * (1 + 0.25 * Math.min(3, this.priorsOf(s.id, u.precinct))) * TUNE.copRecog * (s.inVehicle && s.car && r?.car === s.car ? 2.5 : 1); // (the car on the radio: color, make and plate, one look)
        u.recog = Math.min(1, u.recog + rate * dt);
        if (u.state !== 'suspicious' && u.state !== 'roadblock') { this.setState(u, 'suspicious'); this.emit('spotted', { unit: u.id, suspect: s.id, match: fit }); }
        if (u.recog >= 1) {
          u.lastSeen = [s.pos[0], s.pos[2]]; u.ownDesc = observe(s.appearance, 0.9, this.rng);
          if (u.report === null) { u.report = rep.id; rep.units.push(u.id); }
          if (u.kind === 'roadblock') { this.emit('pursuit', { unit: u.id, suspect: s.id }); this.radioConverge(rep, s); }
          else { this.setState(u, 'approach'); this.emit('stop', { unit: u.id, suspect: s.id }); }
        }
      } else if (u.state === 'suspicious' && fit < 0.3) { u.recog = Math.max(0, u.recog - dt * 0.5); if (u.recog === 0) this.setState(u, u.report === null && u.post ? 'post' : 'search'); }
    }
    // lose track
    if (seen) { u.lostFor = 0; u.eyesAt = this.time; }
    // a suspicious look that loses its man cools off too (not only while he's in view and doesn't fit)
    else if (u.state === 'suspicious') { u.recog = Math.max(0, u.recog - dt * 0.5); if (u.recog === 0) this.setState(u, u.report === null && u.post ? 'post' : 'search'); }
    if (u.state === 'pursuit' || u.state === 'approach' || u.state === 'encounter') {
      if (!seen && !(u.inside?.after && u.inside.leg < 3)) u.lostFor += dt; // (on his way in after him he has not lost him yet)
      const crowd = suspects[0]?.crowd ?? 0;
      const lim = (u.kind === 'foot' ? LOSE_TIME.foot : LOSE_TIME.car) * (1 - 0.6 * crowd); // Disappear: crowds swallow her
      if (u.lostFor > lim && r) {
        this.emit('lost', { unit: u.id, report: r.id, at: u.lastSeen ?? r.lastKnown });
        this.emit('radio', { precinct: r.precinct, at: u.lastSeen ?? r.lastKnown, text: `${this.pct(r.precinct).name}, lost him around ${this.placeName(...(u.lastSeen ?? r.lastKnown))}. ${capital(describeText(u.ownDesc ?? r.description))}` });
        u.searchPts = [u.lastSeen ?? r.lastKnown]; u.searchFor = 0; u.recog = 0;
        this.setState(u, 'search');
      }
    }
    // encounter resolution
    const s = suspects[0];
    if (u.state === 'approach' && s && seen && Math.hypot(s.pos[0] - u.x, s.pos[2] - u.z) < (u.inside ? 3 : u.kind === 'foot' || u.kind === 'plainclothes' ? 5.5 : 6)) this.setState(u, 'encounter'); // (whoever follows a man in the street stops about 4.5 m short of him)
    // made out, and he runs for it: after him
    if (u.state === 'approach' && s && seen && u.t > 0.5 && (s.inVehicle ? s.speed > 2 || (u.kind === 'foot' && r?.car === s.car && !!r && tierOf(this.effHeat(r)) >= 3 && Math.hypot(s.pos[0] - u.x, s.pos[2] - u.z) > 6) /* (they rolled after him at a walk, 6 m/s, and he drove off each time they found him) */ : s.speed > 4.2)) { this.setState(u, 'pursuit'); this.emit('pursuit', { unit: u.id, suspect: s.id }); if (r) this.radioConverge(r, s, u.id); }
    if (u.state === 'encounter' && s) {
      const d = Math.hypot(s.pos[0] - u.x, s.pos[2] - u.z);
      if (d > 9 || s.speed > 4.2) {
        this.setState(u, 'pursuit'); this.emit('pursuit', { unit: u.id, suspect: s.id });
        if (r) { if (!r.kinds.includes('resisting')) { r.kinds.push('resisting'); r.heat = Math.min(MAX_HEAT, r.heat + 0.8); } this.radioConverge(r, s); } // resisting is one charge, not one per stop he bolts from
      } else if (u.t > (s.inVehicle && r && (r.kinds.includes('resisting') || tierOf(this.effHeat(r)) >= 3) ? 2 : 7) || s.surrendered) { if (this.inReach(u, s)) this.arrest(u, s); else u.cuffs = true; } // (who has already driven off from them is pulled out at once, before the next gap)
    }
    // he stands there and has not run from anybody: stopped first, hands up or a bill in the license, and only then the cuffs (an officer four meters off had him in one second)
    if (u.state === 'pursuit' && s && seen && !s.inVehicle && !s.surrendered && !s.weaponDrawn && s.speed < 1.2 && r && !r.kinds.includes('resisting') && Math.hypot(s.pos[0] - u.x, s.pos[2] - u.z) < 5) { this.setState(u, 'encounter'); this.emit('stop', { unit: u.id, suspect: s.id }); }
    // at the door of his car: out with him, unless he finds a gap and drives (then they are after him again, as from any stop)
    if (u.kind === 'foot' && u.state === 'pursuit' && s?.inVehicle && seen && s.speed < 1.2 && Math.hypot(s.pos[0] - u.x, s.pos[2] - u.z) < AT_DOOR) { this.setState(u, 'encounter'); this.emit('stop', { unit: u.id, suspect: s.id }); }
    if (u.state === 'pursuit' && s && seen && (s.speed < 1.2 || s.surrendered) && this.inReach(u, s)) this.arrest(u, s);
    // run down: a cop on foot who reaches him while he's only jogging (out of wind) tackles him; a radio car that pulls
    // alongside a man on foot, two officers out and on him. A full sprint still slips them (CATCH.sprint m/s).
    else if (u.state === 'pursuit' && s && seen && !s.inVehicle && s.speed < CATCH.sprint && Math.hypot(s.pos[0] - u.x, s.pos[2] - u.z) < (u.kind === 'foot' || u.kind === 'plainclothes' ? CATCH.foot : CATCH.car)) {
      if (this.inReach(u, s)) { this.emit('runDown', { unit: u.id, suspect: s.id, kind: u.kind }); this.arrest(u, s); }
      else if (u.kind !== 'foot' && u.kind !== 'plainclothes' && u.kind !== 'roadblock') { for (const q of this.crewOut(u.id, true)) this.setState(q, 'pursuit'); return; } // (the car is beside him: both out, and after him)
    }
    // searching: done after a while
    if (u.state === 'search') {
      u.searchFor += dt;
      const spec = SPEC[u.kind];
      if (u.searchFor > spec.search * (r && r.byCar && u.kind !== 'foot' && tierOf(this.effHeat(r)) >= 2 ? 8 /* (they go on driving the streets he can be in for as long as the case is warm) */ : r && r.heat >= TIER_HEAT[1] ? 2.5 : 1) && (!r || r.sinceSighting > 30) && !(u.watch && this.time < u.watch.until)) {
        if (u.post && !u.ped) { u.report = null; u.searchPts = []; this.setState(u, 'post'); } // back to the beat
        else { this.setState(u, 'leave'); this.emit('standDown', { unit: u.id }); }
      }
    }
  }

  /** A call-out reaches the other units after relayDelay seconds (radio, not telepathy). */
  private radioConverge(r: Report, s: SuspectCtx, who = '') {
    this.relays.push({ at: this.time + this.relayDelay, r: r.id, pos: [...s.pos] as [number, number, number], who });
    this.emit('radio', { precinct: r.precinct, at: [s.pos[0], s.pos[2]], text: `All units ${this.pct(r.precinct).name}, in pursuit at ${this.placeName(s.pos[0], s.pos[2])}. ${capital(describeText(r.description))}` });
  }
  private applyRelay(r: Report, pos: [number, number, number]) {
    // after a car the dispatcher spreads them: the nearest goes there, the others to the next corners on his way and to either side of it (all five drove to where he had been)
    const at = new Map<string, [number, number]>(), w = r.went;
    if (r.byCar && w) { const cars = r.units.map((id) => this.units.get(id)).filter((v): v is Unit => !!v && v.kind !== 'foot' && v.kind !== 'roadblock' && !v.crewOf && (v.state === 'search' || v.state === 'enroute'));
      const left = FAN.map(([a, b]) => [pos[0] + w[0] * a - w[1] * b, pos[2] + w[1] * a + w[0] * b] as [number, number]);
      for (const p of left) { let best: Unit | null = null, bd = Infinity; for (const v of cars) if (!at.has(v.id)) { const d = Math.hypot(v.x - p[0], v.z - p[1]); if (d < bd) { bd = d; best = v; } } if (best) at.set(best.id, p); } }
    for (const id of r.units) {
      const v = this.units.get(id);
      if (v && (v.state === 'search' || v.state === 'enroute' || v.state === 'suspicious' || v.state === 'post')) { v.searchPts = [this.project(...(at.get(v.id) ?? [pos[0], pos[2]] as [number, number]))]; v.ownDesc = v.ownDesc ?? r.description; this.setState(v, 'enroute'); }
    }
    // the house's posts in earshot of the radio join too
    for (const v of this.units.values()) if (v.state === 'post' && v.precinct === r.precinct && Math.hypot(v.x - pos[0], v.z - pos[2]) < 300) { v.report = r.id; r.units.push(v.id); v.searchPts = [this.project(pos[0], pos[2])]; this.setState(v, 'enroute'); }
  }

  private arrest(u: Unit, s: SuspectCtx) {
    const r = this.report(u) ?? this.reportFor(s.id);
    this.setState(u, 'arrest');
    this.emit('arrested', { suspect: s.id, unit: u.id, precinct: u.precinct, heat: r?.heat ?? 0, kinds: r ? [...r.kinds] : [] });
    if (r) this.clear(r, 'arrest');
  }

  private move(u: Unit, dt: number, suspects: SuspectCtx[]) {
    u.t += dt;
    const spec = SPEC[u.kind];
    let target: [number, number] | null = null, pace = spec.speed;
    const s = suspects[0];
    switch (u.state) {
      case 'enroute': target = u.searchPts[0] ?? null; pace = spec.fast; if (target && Math.hypot(target[0] - u.x, target[1] - u.z) < 4) { this.setState(u, 'search'); u.searchFor = 0; u.ptAt = 0; u.searchPts = []; } break;
      case 'post': {
        // a walking beat: out and back along its points at a stroll, a pause at each end
        if (u.beat && u.beat.length >= 2) {
          const b = u.beat, i = u.beatI ?? 1; target = b[i]; pace = 1.3;
          if (Math.hypot(target[0] - u.x, target[1] - u.z) < 2.5) {
            const end = i === 0 || i === b.length - 1;
            if (!end || u.t > 8) { u.beatI = (i + ((u.beatDir ?? 1)) + b.length) % b.length; if (u.beatI === 0 || u.beatI === b.length - 1) u.beatDir = u.beatI === 0 ? 1 : -1; u.t = 0; }
            else target = null;
          }
          break;
        }
        // a fixed post: stroll ±12 m around it, looking about
        const home = u.post ?? [u.x, u.z];
        if (!u.searchPts.length) u.searchPts.push(this.project(home[0] + this.rng.range(-12, 12), home[1] + this.rng.range(-2, 2)));
        target = u.searchPts[0]; pace = u.kind === 'foot' ? 1.2 : 0;
        if (Math.hypot(target[0] - u.x, target[1] - u.z) < 1 || pace === 0) { if (u.t > 6) { u.searchPts.shift(); u.t = 0; } target = null; }
        break;
      }
      case 'search': {
        if (u.watch && this.time < u.watch.until) {
          // parked across from the exit, watching the stairs
          target = null; u.yaw = Math.atan2(-(u.watch.at[0] - u.x), -(u.watch.at[1] - u.z));
          break;
        }
        if (!u.searchPts.length) {
          const r = this.report(u); const c = r?.lastKnown ?? [u.x, u.z];
          const rad = searchRadius(r?.sinceSighting ?? 30);
          // two of three go on the way he ran, fanned out, and as far as he can have got by now; the third looks round the corner he was lost at
          const on = !!r?.went && r.sinceSighting < 120 && this.rng.chance(0.67), a = on ? Math.atan2(r!.went![1], r!.went![0]) + this.rng.range(-1, 1) : this.rng.next() * Math.PI * 2, d = on ? Math.min(170, 15 + r!.sinceSighting * this.rng.range(1.1, 1.9)) : this.rng.range(0.3, 1) * rad;
          // after a car, in a car: as far as traffic can have let him go, and less to the sides
          const wheels = !!r?.byCar && u.kind !== 'foot', a2 = wheels && on ? Math.atan2(r!.went![1], r!.went![0]) + this.rng.range(-0.6, 0.6) : a, d2 = wheels ? Math.min(600, 40 + (r!.sinceSighting + 12) * this.rng.range(3, 8)) : d;
          u.searchPts.push(this.project(c[0] + Math.cos(a2) * d2, c[1] + Math.sin(a2) * d2));
        }
        target = u.searchPts[0]; if (u.kind === 'foot' && (this.report(u)?.sinceSighting ?? 99) < 40) pace = 2.6; // (at a trot while the trail is warm)
        if (Math.hypot(target[0] - u.x, target[1] - u.z) < 3 || u.searchFor - (u.ptAt ?? 0) > 25) { u.searchPts.shift(); u.ptAt = u.searchFor; }
        break;
      }
      case 'suspicious': if (s) { target = null; u.yaw = Math.atan2(-(s.pos[0] - u.x), -(s.pos[2] - u.z)); } break;
      case 'approach': if (s) { target = [s.pos[0], s.pos[2]]; pace = u.kind === 'foot' ? 2.2 : spec.speed * 0.6; } break;
      case 'encounter': if (s) { u.yaw = Math.atan2(-(s.pos[0] - u.x), -(s.pos[2] - u.z)); if (s.inVehicle ? u.kind === 'foot' && !this.inReach(u, s) : u.cuffs && !this.inReach(u, s)) { target = s.inVehicle ? this.toDoor(u, s) : [s.pos[0], s.pos[2]]; pace = 2.2; } } break;
      case 'pursuit': {
        target = u.lastSeen; pace = spec.fast;
        if (u.kind === 'foot' || u.kind === 'plainclothes') {
          stepStamina(u.stamina, dt, 'sprint');
          { const q = this.report(u); pace = winded(u, pace, q ? tierOf(this.effHeat(q)) : 1); }
          if (u.stamina.exhausted && !u.calledBackup) {
            u.calledBackup = true;
            const r = this.report(u);
            if (r) { this.emit('radio', { precinct: u.precinct, at: [u.x, u.z], text: `${this.pct(u.precinct).name}, need assistance, foot pursuit at ${this.placeName(u.x, u.z)}.` }); if (s) this.radioConverge(r, s, u.id); }
          }
        }
        break;
      }
      case 'leave': { const p = this.pct(u.precinct); target = p.station; pace = spec.speed; break; }
    }
    if (u.state !== 'pursuit' && (u.kind === 'foot' || u.kind === 'plainclothes')) stepStamina(u.stamina, dt, u.speed > 2 ? 'walk' : 'idle');
    u.target = target; u.pace = pace;
    if (u.inside) { this.moveInside(u, dt, s, target, pace); return; }
    if (s?.inVehicle && target && u.kind === 'foot' && s.speed < 1.5 && u.lostFor < 1 && (u.state === 'pursuit' || u.state === 'approach') && Math.hypot(s.pos[0] - u.x, s.pos[2] - u.z) < 12) target = this.toDoor(u, s);
    if (u.byHand && s && !s.inVehicle && Math.hypot(s.pos[0] - u.x, s.pos[2] - u.z) < 1.4) target = null;
    if (this.externalMovement && !u.byHand) return; // the sim drives and walks them (integration/simAdapter.ts reads target/pace, writes x/z/yaw/speed)
    if (!target) { u.speed = 0; return; }
    const dx = target[0] - u.x, dz = target[1] - u.z, d = Math.hypot(dx, dz);
    if (d < 0.05) { u.speed = 0; return; }
    const step = Math.min(d, pace * dt);
    u.x += (dx / d) * step; u.z += (dz / d) * step; u.speed = step / dt;
    u.yaw = Math.atan2(-dx, -dz);
  }

  /** In a room the sim has no floor for: his way in, about and out again, on his own feet here. His car, or his place in the street, waits outside. */
  /** the sidewalks take him no nearer to the door: he stands there, or they lead him away again (round the Flatiron's plaza, 70 m past it) */
  private pastTheDoor(I: NonNullable<Unit['inside']>, u: Unit): boolean { const d = Math.hypot(I.door[0] - u.x, I.door[1] - u.z); I.best = Math.min(I.best ?? d, d); return d < 18 && u.t > 1 && (u.speed < 0.3 || d > I.best + 1.5); }
  /** the floor of a public room (the facade finds it, a little at a time): with none, straight lines to the door and the middle */
  floorOf: (room: PublicRoom) => RoomFloor | null = () => null;
  private moveInside(u: Unit, dt: number, s: SuspectCtx | undefined, target: [number, number] | null, pace: number) {
    const I = u.inside!, F = this.floorOf(I), here = !!s?.indoors && s.room?.key === I.key; let to: [number, number] | null = null, v = u.state === 'pursuit' ? pace : I.leg === 0 ? 2.4 : 1.5;
    const at = (p: [number, number], r = 0.3) => Math.hypot(p[0] - u.x, p[1] - u.z) < r, done = () => { u.inside = undefined; u.streetAt = undefined; if (u.state === 'inside') { u.searchPts = []; this.setState(u, 'search'); } };
    // over the floor, round whatever stands on it
    const by = (p: [number, number]): [number, number] | null => { if (!F) return p;
      if (!I.way || !I.wayTo || Math.hypot(I.wayTo[0] - p[0], I.wayTo[1] - p[1]) > 0.7 || (!I.way.length && !at(p, 0.6) && this.time - (I.wayAt ?? 0) > 0.6)) { I.way = F.path([u.x, u.z], p) ?? []; I.wayTo = [p[0], p[1]]; I.wayAt = this.time; }
      while (I.way.length && at(I.way[0], 0.25)) I.way.shift(); return I.way[0] ?? null; };
    if (I.leg > 0 && I.leg < 4 && (u.state === 'inside' ? false : !here || !['pursuit', 'approach', 'encounter', 'arrest', 'suspicious'].includes(u.state))) I.leg = 4; // he has left, or is wanted in the street again
    if (I.leg === 0) { // up to the door the sim walks a man on foot; the driver gets out and goes over
      if (u.state === 'pursuit' && !here) { done(); return; } // (he is out again already)
      to = I.door; if (at(I.door) || (u.kind === 'foot' && at(I.door, 1.5))) I.leg = 1; else if (this.externalMovement && u.kind === 'foot' && !(I.hand ||= this.pastTheDoor(I, u))) { if (u.t > 40) { u.inside = undefined; this.setState(u, 'search'); } return; }
    }
    if (I.leg === 1) { to = I.in; if (at(I.in)) { I.leg = 2; I.spots = F?.spots() ?? [I.middle]; if (!I.spots.length) I.spots = [I.middle]; } }
    if (I.leg === 2 || I.leg === 3) {
      const sees = here && u.state !== 'inside' && this.time - (u.eyesAt ?? -9) < 0.6;
      if (sees) { to = u.state === 'suspicious' || !target || Math.hypot(s!.pos[0] - u.x, s!.pos[2] - u.z) < 1.3 ? null : by(target); if (u.state === 'suspicious' || !to) u.yaw = Math.atan2(-(s!.pos[0] - u.x), -(s!.pos[2] - u.z)); }
      else if (I.leg === 2) { const p = I.spots?.[0] ?? I.middle; to = by(p); if (at(p, 0.5) || (F && !to)) { I.leg = 3; I.t = 0; } }
      else { I.t += dt; u.yaw += ((Math.PI * 2) / (LOOK_ABOUT * 0.6)) * dt; /* once right round: the corner behind him too */ if (I.t > LOOK_ABOUT * 0.6) { I.spots?.shift(); if (I.spots?.length) I.leg = 2; else { I.leg = 4; const q = this.report(u); if (q) q.looked = true; if (u.state !== 'inside' && !sees) { this.emit('lost', { unit: u.id, report: q?.id ?? -1, at: u.lastSeen ?? [u.x, u.z] }); this.setState(u, 'inside'); } } } }
      if (to && [...this.units.values()].some((q) => q !== u && q.inside?.key === I.key && q.inside.leg > 0 && Math.hypot(q.x - u.x, q.z - u.z) < 0.7 && Math.hypot(q.x - to![0], q.z - to![1]) < Math.hypot(u.x - to![0], u.z - to![1]))) to = null; // (behind his partner)
    }
    if (I.leg === 4) { // out by the door he came in, and to his place in the street
      to = at(I.in, 0.35) || Math.hypot(I.door[0] - u.x, I.door[1] - u.z) < Math.hypot(I.door[0] - I.in[0], I.door[1] - I.in[1]) ? I.door : by(I.in) ?? I.in;
      if (at(I.door)) I.leg = 5;
    }
    if (I.leg === 5) { const w = u.streetAt; if (!w || Math.hypot(w[0] - I.door[0], w[1] - I.door[1]) > 40 || at(w, 0.6)) { done(); return; } to = w; }
    if (!to) { u.speed = 0; return; } const dx = to[0] - u.x, dz = to[1] - u.z, d = Math.hypot(dx, dz); if (d < 0.05) { u.speed = 0; return; }
    const step = Math.min(d, v * dt); u.x += (dx / d) * step; u.z += (dz / d) * step; u.speed = step / dt; u.yaw = Math.atan2(-dx, -dz); if (F && I.leg > 1 && I.leg < 4) I.y = F.y(u.x, u.z) ?? I.y;
  }

  /** Offer a bribe to a cop. `canPay(cents)` lets the caller check and take the money only on acceptance. */
  bribe(copId: string, cents: number, suspect: SuspectCtx | null, pay: (cents: number) => boolean, witnessesNear = 0): 'accepted' | 'refused' | 'insulted' {
    const u = this.units.get(copId);
    const res = (x: 'accepted' | 'refused' | 'insulted') => { this.emit('bribe', { unit: copId, cents, result: x }); return x; };
    if (!u || u.state === 'down' || u.state === 'leave') return res('refused');
    const r = this.report(u) ?? (suspect ? this.reportFor(suspect.id) : null);
    const heat = r?.heat ?? 0.8;
    if (u.corrupt <= 0 || u.investigator || heat >= 5.5 || (r && this.isCitywide(r)) || u.bribeAttempts >= 2) {
      if (r) { r.kinds.push('bribery_attempt'); r.heat = Math.min(MAX_HEAT, r.heat + SEVERITY.bribery_attempt); }
      if (suspect) { u.lastSeen = [suspect.pos[0], suspect.pos[2]]; u.lostFor = 0; }
      if (u.state !== 'combat') this.setState(u, 'pursuit');
      return res('insulted');
    }
    u.bribeAttempts++;
    const exp = expectedBribe(heat);
    // Payroll (Nick): his money goes further, and a bent cop never turns him down at low heat
    const payroll = !!suspect && this.payroll(suspect.id);
    const worth = payroll ? cents / PAYROLL_DISCOUNT : cents;
    if (worth < exp * 0.4) return res('refused');
    const p = payroll && heat < 2 ? 1 : Math.max(0, Math.min(0.97, u.corrupt * Math.min(1.4, worth / exp) + (suspect ? this.bribeSkill(suspect.id) : 0) + this.payoffOf(u.precinct) * 0.25 - witnessesNear * 0.08));
    if (!this.rng.chance(p)) return res('refused');
    u.tookFrom = suspect?.id ?? null; u.tookAt = this.time; u.tookReport = r?.id ?? null;
    if (!pay(cents)) return res('refused');
    if (r) { if (r.heat <= 4) this.clear(r, 'bribe'); else { r.heat -= 3; u.report = null; r.units = r.units.filter((x) => x !== u.id); } }
    this.setState(u, 'leave'); u.recog = 0; u.ownDesc = null;
    this.emit('standDown', { unit: u.id });
    return res('accepted');
  }

  /** Hours pass off-screen (sleep, custody, hospital): reports cool as if unwatched; everyone out searching has gone back. */
  /** Reports age and cool while the suspect is out of sight for `seconds` (a ride underground); units carry on. */
  ageReports(seconds: number, hidden = 1) {
    for (const r of [...this.reports]) {
      const pad = this.isCitywide(r) ? 0 : this.payoffOf(r.precinct);
      r.heat -= DECAY * (this.isCitywide(r) ? OFFICER_DOWN_DECAY : 1) * (1 + 1.5 * pad) * hidden * 1.5 * seconds;
      r.age += seconds; r.sinceSighting += seconds;
      if (r.heat < 0.3) this.clear(r, 'decay');
    }
  }
  elapse(seconds: number, hidden = 2) {
    this.ageReports(seconds, hidden);
    for (const r of this.reports) r.pending = [];
    for (const u of [...this.units.values()]) {
      if (u.post) { u.x = u.post[0]; u.z = u.post[1]; u.report = null; u.recog = 0; u.ownDesc = null; u.stamina.value = u.stamina.max; u.stamina.exhausted = false; this.setState(u, 'post'); }
      else this.units.delete(u.id);
    }
    for (const r of this.reports) { r.units = []; r.spawned = {}; }
    this.relays.length = 0;
  }

  /** Evidence (Delphine): a photo of a cop who took money in the last minute cancels his reports on
   *  her and cools the whole house by 1. Never touches officer-down. */
  evidence(unitId: string, perp: string): boolean {
    const u = this.units.get(unitId);
    if (!u || u.tookFrom !== perp || this.time - u.tookAt > 60) return false;
    for (const r of [...this.reports]) {
      if (r.precinct !== u.precinct || this.isCitywide(r)) continue;
      if (r.perp === perp && (r.units.includes(unitId) || u.report === r.id || u.tookReport === r.id)) this.clear(r, 'bribe');
      else r.heat = Math.max(0.5, r.heat - 1);
    }
    this.emit('radio', { precinct: u.precinct, at: [u.x, u.z], text: `${this.pct(u.precinct).name}, disregard that last, nothing further.` });
    return true;
  }
  /** Old Beat (Teddy): a word at the desk downgrades one report in that house by 2 heat (never below
   *  tier 1, never officer-down). The caller enforces once-a-day and the desk-sergeant relationship. */
  oldBeat(precinct: string, perp: string): boolean {
    const r = this.reports.filter((x) => x.precinct === precinct && x.perp === perp && !this.isCitywide(x)).sort((a, b) => b.heat - a.heat)[0];
    if (!r) return false;
    r.heat = Math.max(TIER_HEAT[0], r.heat - 2);
    return true;
  }

  /** the case is grave enough to stop a man with the revolver out (a brawl is not) */
  gunsOut(u: { report: number | null }) { const r = u.report === null ? undefined : this.reports.find((q) => q.id === u.report); return !!r && tierOf(this.effHeat(r)) >= 3; }
  /** Between two jobs of the story a small case is laid aside, unless one of them has him before his eyes: M1's clerk telephones about a man struck, the next job
   *  begins in the same lobby, and an officer who went through the rooms arrested him in the middle of it */
  settle(perp: string): number {
    let n = 0; for (const r of [...this.reports]) if (r.perp === perp && !this.isCitywide(r) && tierOf(this.effHeat(r)) <= 1 && !r.units.some((id) => { const u = this.units.get(id); return !!u && (u.state === 'encounter' || u.state === 'arrest' || ((u.state === 'pursuit' || u.state === 'approach') && u.lostFor < 1)); })) { this.clear(r, 'decay'); n++; }
    return n;
  }
  /** Where a chase stands, for HUD cues, audio and missions (CORE_SYSTEMS §1): read from the world, not a meter. */
  phase(perp: string): 'none' | 'spotted' | 'pursuit' | 'lost' | 'searching' | 'cooling' {
    const r = this.reportFor(perp);
    let spotted = false, pursuit = false, searching = false;
    for (const u of this.units.values()) {
      if (u.state === 'pursuit' || u.state === 'combat') pursuit = true;
      else if (u.state === 'approach' || u.state === 'encounter' || u.state === 'suspicious') spotted = true;
      else if (r && u.report === r.id && (u.state === 'search' || u.state === 'enroute')) searching = true;
    }
    if (pursuit) return 'pursuit';
    if (spotted) return 'spotted';
    if (!r) return 'none';
    if (searching) return r.sinceSighting < 30 ? 'lost' : 'searching';
    return 'cooling';
  }

  /** Contract view (Gameplay.police.reports). */
  view() {
    return this.reports.map((r) => ({ precinct: r.precinct, severity: +r.heat.toFixed(2), description: r.description as unknown as Record<string, unknown>, lastKnown: r.lastKnown, age: r.age, id: r.id, tier: tierOf(this.effHeat(r)), text: describeText(r.description) }));
  }

  /** A beat cop of the house knows the face from the file: close up, in sight, a good match. Reopens the case. */
  private recogniseOnFile(u: Unit, suspects: SuspectCtx[]) {
    const now = this.gameMinutes();
    for (let i = this.onFile.length - 1; i >= 0; i--) if (this.onFile[i].until <= now) { const f = this.onFile.splice(i, 1)[0]; this.emit('fileCleared', { perp: f.perp, precinct: f.precinct, why: 'expired' }); }
    for (const s of suspects) {
      if (s.indoors || s.subway || s.inVehicle) continue;
      const f = this.onFile.find((x) => x.perp === s.id && x.precinct === u.precinct); if (!f) continue;
      if (Math.hypot(s.pos[0] - u.x, s.pos[2] - u.z) > ON_FILE_R || !this.canSee(u, s.pos, ON_FILE_R, s)) continue;
      if (match(f.desc, s.appearance) < TUNE.stopMatch) continue;
      this.onFile.splice(this.onFile.indexOf(f), 1);
      const at: [number, number] = [s.pos[0], s.pos[2]];
      const r = this.file({ witness: `unit:${u.id}`, perp: s.id, kinds: ['officer_down'], desc: f.desc, lastKnown: at, crimeAt: at, via: 'unit', time: this.time } as FiledReport);
      if (u.report === null) this.assign(u, r, at);
      u.ownDesc = f.desc; u.recog = 0.5;
      this.emit('recognised', { unit: u.id, suspect: s.id, precinct: u.precinct, report: r.id });
      return true;
    }
    return false;
  }
  /** The suspect changed clothes or hat: the file no longer fits anyone on the street. */
  clearOnFile(perp: string, precinct: string | null = null, why: 'outfit' | 'desk' = 'outfit') {
    let n = 0;
    for (let i = this.onFile.length - 1; i >= 0; i--) if (this.onFile[i].perp === perp && (precinct === null || this.onFile[i].precinct === precinct)) { this.onFile.splice(i, 1); n++; }
    if (n) this.emit('fileCleared', { perp, precinct, why });
    return n;
  }
  /** An envelope for the desk sergeant to lose the file. Odds rise with the house's corruption and the pad; refused, you keep the money. */
  fixFile(precinct: string, perp: string, cents: number, pay: (cents: number) => boolean): 'cleared' | 'refused' | 'nothing' {
    if (!this.onFile.some((f) => f.perp === perp && f.precinct === precinct)) return 'nothing';
    const p = Math.min(0.95, (this.pct(precinct).corruptibility + this.payoffOf(precinct) * 0.5) * Math.min(1.3, cents / ON_FILE_FIX));
    if (!this.rng.chance(p) || !pay(cents)) return 'refused';
    this.clearOnFile(perp, precinct, 'desk');
    return 'cleared';
  }

  serialize() {
    return { onFile: this.onFile.map((f) => ({ ...f })), payoff: Object.fromEntries(this.payoff), reports: this.reports.map((r) => ({ id: r.id, precinct: r.precinct, kinds: r.kinds, heat: r.heat, description: r.description, lastKnown: r.lastKnown, crimeAt: r.crimeAt, age: r.age, perp: r.perp })), nextReport: this.nextReport };
  }
  deserialize(d: ReturnType<Police['serialize']>) {
    this.reports.length = 0; this.units.clear(); this.payoff.clear();
    this.onFile.length = 0; for (const f of (d as any)?.onFile ?? []) this.onFile.push({ ...f });
    for (const [k, v] of Object.entries(d?.payoff ?? {})) this.payoff.set(k, v);
    for (const r of d?.reports ?? []) this.reports.push({ ...r, sinceSighting: 120, units: [], sources: 1, spawned: {}, pending: [], crimeIds: new Set() });
    this.nextReport = d?.nextReport ?? 1;
  }
}

function crimeWords(k: CrimeKind[]) {
  const top = [...k].sort((a, b) => SEVERITY[b] - SEVERITY[a])[0];
  const W: Record<CrimeKind, string> = { fare_evasion: 'a fare beater', arson: 'a fire set', weapon_seen: 'someone with a gun', vandalism: 'malicious mischief', reckless: 'a reckless driver', menacing: 'someone menacing people', resisting: 'someone resisting', bribery_attempt: 'a bribery attempt', assault: 'an assault', theft: 'a robbery', assault_weapon: 'an assault with a weapon', carjack: 'a car stolen at gunpoint', hit_and_run: 'a hit-and-run', shots_fired: 'shots fired', shooting: 'a shooting', assault_officer: 'an officer assaulted', homicide: 'a homicide', officer_down: 'officer down', body_seen: 'someone moving a body' };
  return W[top];
}
const capital = (s: string) => s.replace(/^…?(\w)/, (m, c) => m.replace(c, c.toUpperCase()));
const now = () => (globalThis.performance ? globalThis.performance.now() : Date.now());
/** a witness gave something to go on (not just 'a man ran') */
function described(d: Description) { return d.clothes.length > 0 || !!d.hat || !!d.subject; }
