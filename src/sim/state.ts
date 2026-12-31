/** Internal agent and world state shared by the traffic and pedestrian modules. */
import type { ArchetypeRegistry, ArchetypeRt, VehicleKind } from './archetypes';
import { hyp, type Rng } from './geom';
import type { AgentGrid, Network } from './network';
import type { BusStop } from './laneFormat';
import type { VehicleClass } from '../shared/traffic';

/** how a called cab comes: the lane he leaves each block by and the turn he takes there, then the curb lane, how far along it, and which curb */
export interface CabWay { lanes: number[]; conns: number[]; lane: number; stop: number; kerb: 1 | -1; pen: number }
export interface Vehicle {
  id: number; kind: VehicleKind; vclass: VehicleClass; lights: number; arch: ArchetypeRt; variant: number; alive: boolean;
  link: number; prevLink: number; s: number; v: number; acc: number; len: number; wid: number;
  /** Chosen connector at the end of the current lane (always one of links[link].next); -1 on a connector. */
  next: number;
  /** Desired connector (may start from a sibling lane: triggers a mandatory lane change). */
  want: number;
  v0f: number; T: number; aMax: number; bComf: number; s0: number;
  state: string; dwell: number;
  lat: number; latTarget: number; passable: boolean;
  lcFrom: number; lcT: number; lcCd: number;
  stopT: number; waitT: number; honkCd: number; greenWait: number; force: boolean; pullT: number; atLine: boolean;
  /** lane group a cab was on when it claimed a hail on the next block */
  hailFrom: number;
  /** time a routed vehicle has held at the line (on green) waiting to merge into its turn lane */
  laneWaitT: number;
  cop: CopState | null; owner: number;
  /** which kerb a curb stop pulls to: +1 right (normal), -1 left (one-way streets) */
  kerb: number;
  /** heading off the lane's own (steering across it), now and the step before: the views' yaw only */ slip: number; pslip: number;
  /** generic destination routing (player cab rides) */
  dest: { x: number; z: number } | null;
  /** player cab ride: pickup -> waiting -> riding -> arrived */
  ride: { phase: 'pickup' | 'waiting' | 'riding' | 'arrived'; t: number; way?: CabWay; /** called by a hotel for its door */ house?: boolean } | null;
  /** service vehicles: next timed stop / chime; special role (street sweeper) */
  svcT: number; svcRole: string;
  x: number; z: number; yaw: number; px: number; pz: number; pyaw: number;
  /** LOD beat: stepped every lodN sim steps, last at sim time lodT (views interpolate over the beat) */
  lodN?: number; lodT?: number;
  /** horn chain this car joined (incidents.ts) */
  _chain?: { c: number; d: number; t: number };
  /** a cab going home: OFF DUTY lit, stops for nobody */
  offDuty: boolean;
  fare: boolean; fareT: number; hail: Hail | null; stopAt: number; stopLink: number; stopKind: string;
  dpDone: boolean; /** made its delivery stop (deliveries.ts) */ dvDone: boolean; busServed: number; blockedBy: string;
  /** last most-constraining obstacle (debug) */
  why: string;
  /** wrong-way run in a siren pursuit (contraflow.ts) */
  contra?: import('./contraflow').Contra;
  /** driving in a chase, off the lane rules (chasedrive.ts) */
  chase?: import('./chasedrive').ChaseDrive;
  /** a chase car is on its bumper, leaning on the horn: until then it'll go on a red if the junction's clear */ scaredT: number;
  /** PIT run under way (contraflow.ts) */
  ram?: { target: string; t: number; side: number; giveUp?: boolean };
  /** race pace (Simulation.setVehicleSpeedMul) */
  speedMul?: number;
  /** startled: over to this side of the lane (-1 left, 1 right) until jinkT */
  jink?: number; jinkT?: number;
  /** cached distance to the playable edge and when to refresh it */
  edgeD?: number; edgeT?: number;
}

export interface Ped {
  id: number; arch: ArchetypeRt; variant: number; alive: boolean;
  /** a scripted cast character placed by spawnPedAt (the renderer draws this hero, not the archetype); its script id */
  castId?: string; scriptId?: string;
  /** a named slice regular (regulars.ts): kept on the street, never culled as crowd */
  regular?: string;
  /** seconds stalled in a knot of walkers (peds.ts: squeeze past after 6 s) */
  jamT: number;
  /** ground really covered lately, m/s along the way (walk); where the last step began */
  got: number; wx: number; wz: number;
  /** until when they may walk outside the walking strip, along the kerb (squeezing past something that fills it) */
  wideT: number;
  /** set by other modules (park bench, walkDirections, doors, incidents): declared so every ped has one shape */
  bench?: any; directions?: any; door?: any; incidentCar?: any; walkFrom?: any;
  edge: number; s: number; dir: number; lat: number; latGoal: number;
  speed: number; v: number;
  state: string; timer: number; node: number; prevEdge: number;
  x: number; z: number; y: number; yaw: number; px: number; pz: number; pyaw: number;
  /** LOD beat (see Vehicle) */
  lodN?: number; lodT?: number;
  /** Free-movement target (jaywalk, stepping to a spot, boarding). */
  tx: number; tz: number; toEdge: number; toS: number;
  spot: number; goalSpot: number; jayCd: number; hailCd: number; hail: Hail | null;
  /** last time they said one of the lines for the street after a shot */ wordT: number;
  fleeX: number; fleeZ: number; onRoad: boolean; jaywalking: boolean;
  /** What to do when a free move arrives: attach | loiter | vanish | hail | waitBus | flee | vendor */
  then: string; fleeSpeed: number; cop: boolean;
  goal: PedGoal | null; path: number[];
  /** 0..1 courage (gameplay: who runs to a call box, who freezes) */
  nerve: number; actName: string; actPrev: string; doorId: string;
  /** turning back short of a cutscene's lens: the heading to end the pause on (turned to over the last 0.9 s) */
  cutTurn?: number;
  /** an act's facing (a shop window): turned to at the walkers' turn rate from the act's start, not in a frame */
  faceYaw?: number; /** sits on the stool behind a newsstand's counter while he is its vendor */ stool: boolean;
  /** the heading a walker is turning to (placeOnEdge's rate limit): PedView.turnTo */
  yawGoal?: number;
  /** police officer state (src/sim/police.ts) */
  cop2: CopState | null;
  /** bump reactions (bump.ts) */
  bumpCd?: number; bumpPrev?: string; bumpResponse?: string;
  /** street vendors (vendors.ts): the stall this ped works / queues at / watches; what they bought */
  /** rain level at which they put an umbrella up (9: hasn't one) */ umb: number;
  vendor?: string; carry?: string; carryUntil?: number; buyCd?: number;
  /** a delivery driver (deliveries.ts): his truck's id; roadLeg: walking in the road beside it (tailgate, cab); kx, kz: the kerb point he goes back to */
  deliverV?: number; roadLeg?: boolean; kx?: number; kz?: number;
  /** memory of the player (memory.ts): the worst thing they saw the player do and when; greeting cooldown */
  memKind?: string; memT?: number; greetCd?: number;
  /** grudge against the player 0..3 (memory.ts) and when it last changed; forgive = say so next time */
  grudge?: number; grudgeT?: number; forgive?: boolean;
  /** standing on something above the ground they're on (m): the coffee van's floor at the hatch */
  yOff?: number;
  /** where across the sidewalk they like to walk: -1..1 of the band, to their own right (keep-right flow); hug: 1 the
   *  building side (window shoppers, slow walkers), -1 the kerb side; space: personal distance kept from others (m) */
  laneF?: number; hug?: number; space?: number;
  /** latGoal (to their own right) overrides laneF until this time (pushed aside, drunk weave) */
  latGoalT?: number;
  /** in the road with a stopped car across the way: its id, and until when to keep going round it */
  detourV?: number; detourT?: number;
  /** walking to a place by way of others: the points after the next one (x, z, x, z ...) */ legs: number[] | null;
  /** walking together: the leader's id (followers), the side they walk on, and the group's choice at the next corner */
  mate?: number; mateSide?: number; mates?: number; grpNode?: number; grpEdge?: number;
  /** someone within 1.8 m on the last walk step (update LOD stays off) */
  crowded?: boolean;
  /** seconds held up near the kerb (joins the crossing crowd) */
  kerbT?: number;
  /** waiting slot at the kerb (edge s and lat; -1: none, e.g. on a traffic island) */
  slotS?: number; slotLat?: number;
  /** waiting to cross: the kerb lip by the crosswalk's mouth (the impatient step up to it); -1 none */
  leanS?: number; leanL?: number;
  /** walking up from the waiting crowd to this crosswalk (taken at the corner) */
  crossNext?: number;
  /** seconds a waiter let go has held back because stepping off now would land on someone (stepWaitCross) */
  goHold?: number;
  /** the way already chosen from the corner ahead (decided a few metres out: turnNode is that corner) */
  turnTo?: number; turnNode?: number;
  /** looking at the player until this sim time (someone who greets or remarks on them) */ eyesT: number; /** when they last kept out of the player's way (memory.ts) */ shunT: number; /** where this ped is in the views (writePedViews) */ vi: number;
  /** reactions (react.ts): which one ('' none), its beat, who they're gathered round; what they react to; until when they're shaken / won't take
   *  notice of a gun again / have told someone; when they last started; a dive's sideways speed */
  /** what shook them last: shot | punch | gun | car */ why: string;
  rk: string; rp: number; rq: number; srcX: number; srcZ: number; shakenT: number; gunT: number; toldT: number; startT: number; diveV: number; /** the same along the sidewalk (a car that comes across it) */ diveS: number;
  /** knocked down at a run: the speed they went down at (0: not sliding), and for how long so far */ slideV: number; slideT: number;
}

export interface Hail { ped: number; road: number; side: number; x: number; z: number; claimedBy: number; t: number; /** nudged off the kerb, stepping back to it */ back: boolean }
export interface Actor { id: string; x: number; z: number; vx: number; vz: number; radius: number; kind: 'player' | 'vehicle'; /** a vehicle's heading, where known */ yaw?: number; /** emergency siren on: civilians pull over */ siren?: boolean }
/** Police locomotion state for a foot cop or a police car (decisions stay with Gameplay). */
export interface CopState {
  /** arrival radius (m): widened when the scene is on a side street parked solid and the unit stops on a corridor */
  arriveR?: number;
  /** closest it has come to the goal so far (drive-by detection) */
  minD?: number;
  /** goto {block}: park across the lanes on arrival */
  block?: boolean;
  /** a beat cop of the street on a call: he goes back to his beat after */
  beat?: boolean;
  /** siren goto: the lane group chosen to stop on for this scene (police.ts goalGroupFrom) */
  goalGroup?: number;
  id: number; kind: 'foot' | 'car'; role?: 'police' | 'ambulance' | 'fire' | 'tow' | 'mission'; precinct: string; mode: 'patrol' | 'goto' | 'search' | 'pursue' | 'boxIn' | 'ram' | 'roadblock' | 'idle' | 'stand';
  /** ram: earliest next attempt */
  ramCd?: number;
  x: number; z: number; cx: number; cz: number; radius: number; yaw: number; target: string | null; urgent: boolean; siren: boolean; maxSpeed: number;
  route: number[]; arrived: boolean; stuckT: number; blockIds: number;
  /** mission cars (agents.ts), role 'mission': quiet = the siren's junction manners without the siren (no lights, nobody
   *  pulls over, no wrong-way runs); flee = who to get away from; pace = x the limit; ghost = the actor it stands in for */
  quiet?: boolean;
  /** mission pursuer close behind its target on the same road: keeps to its lane */
  hold?: boolean; flee?: { x: number; z: number; vx: number; vz: number } | null; pace?: number; ghost?: string; /** the actor this one is after (chasedrive.ts) */ chaseId?: string;
  /** seconds left of squeezing past a standing queue (down the gutter side, as a siren would) */
  jamT?: number;
  /** the officer who got out of this car / the car this officer got out of (-1: none); done: called off, on their way back */
  crew?: number[]; car?: number; done?: boolean; /** orders for a car whose men are still out: carried out once they are back in */ next?: import('./police').PoliceGoal; /** round the hood to the curb */ way?: number[];
  /** past the turn for the scene: the lane this was judged on, and whether the way round is a long one; seconds spent near the scene */
  farL?: number; far?: boolean; nearT?: number;
  /** the next turn on its way, this junction's or the one after's (Turn) */
  soon?: number;
  /** passed the scene at speed with no room on that block: pull in on the next one */
  pullInNext?: boolean;
}

/** Scripted goal for one pedestrian (gameplay / narrative hooks). */
export interface PedGoal {
  kind: 'goto' | 'follow' | 'escort' | 'flee' | 'flagDownCar' | 'act';
  /** act: what the crowd renderer plays while the ped holds still (use_callbox, use_payphone, cower, hands_up, die, ...) */
  name?: string; duration?: number;
  /** sim time (s) when the goal lapses on its own */
  until?: number;
  /** urgent: cross against the light when traffic allows (police, panicked owners) */
  urgent?: boolean;
  /** a chase (agents.ts): across through the traffic whenever no car is inside its stopping distance, light or no light */
  dash?: boolean; /** held up by someone in the way: 1 tries the other side, 2 squeezes past */ balked?: number;
  /** goto: a few steps straight up to somebody, over the kerb if need be (waiting for cars), and stand there; where a house is in between, the ordinary way */
  direct?: boolean;
  /** goto: what to do on arrival ('subway' = go down the stairs and leave the street) */
  then?: 'subway' | 'door'; doorId?: string;
  x?: number; z?: number; speed?: number;
  /** follow/escort: external actor id (default 'player') or numeric agent id to pace against */
  target?: string | number;
  waypoints?: { x: number; z: number }[]; segment?: number;
  /** goto: the sidewalk edge and arc position nearest the target (walk to the exact spot, not just the corner) */
  edge?: number; s?: number;
  waitRadius?: number; maxSpeed?: number; replanT?: number;
  /** follow, target on my own block: where they stand along my edge (s), and that edge; I stop once abreast */ abreastS?: number; abreastE?: number;
}
export interface Block { link: number; s: number; until: number; owner?: number }
export interface Threat { x: number; z: number; r: number; until: number }

export interface Stats {
  redLight: number; wrongWay: number; vehCollisions: number; pedHits: number;
  spawnedV: number; despawnedV: number; spawnedP: number; despawnedP: number;
  bumps?: number;
  stuckDespawn: number; honks: number; hails: number; boardings: number; dropoffs: number; busStops: number;
  doubleParks: number; jaywalks: number; crossings: number; laneChanges: number;
}

export interface SimCore {
  net: Network; rng: Rng; reg: ArchetypeRegistry;
  t: number; minute: number; /** 0 = Sunday (Simulation.setDay) */ dow: number; weather: 'clear' | 'overcast' | 'rain'; /** how hard it's raining, 0..1 (0.7: ordinary rain) */ rain: number;
  vehicles: Vehicle[]; peds: Ped[];
  occ: Vehicle[][]; occDirty: number[];
  pGrid: AgentGrid; vGrid: AgentGrid;
  /** kerb rules (parking.ts): reservations for vendor vans */
  parking?: import('./parking').Parking;
  /** parked cars in the kerb parking lanes (parked.ts): kerb uses only where there's a gap */
  parked?: { gapAt(lane: number, s0: number, s1: number, side: 1 | -1): boolean; occupied(lane: number, s0: number, s1: number, side?: 1 | -1, parkedOnly?: boolean): boolean; nextAhead(lane: number, s: number, side: 1 | -1): number; near(x: number, z: number, r: number): { x: number; z: number; yaw: number; len: number; wid: number; kerbX: number; kerbZ: number; kerbOff: number }[] };
  /** threats reach the vendor layer too (vendors.ts) */
  onThreat?: (x: number, z: number, r: number) => void;
  /** a march up a street (march.ts), while there is one */ march?: import('./march').March;
  /** hotel doors (hotel.ts) */ hotels?: import('./hotel').Hotels;
  /** people's reactions (react.ts) */ react?: import('./react').Reactions;
  /** a wind gust round a corner (park.ts: the Flatiron prow): walkers within r slow into it (dx, dz: the way it blows), k 0..1 */
  gust?: { x: number; z: number; r: number; dx: number; dz: number; k: number } | null;
  /** storefront spot -> shop bay id (setShopBays) */
  shopBay?: (spot: number) => string | undefined;
  /** storefront spot -> the interiors unit behind its bay (null bays: none) */
  shopUnit?: (spot: number) => string | undefined;
  /** a cutscene running (Simulation.setCutscene): ambient walkers keep off its marks (also obstacles) and turn back
   *  before its lens corridor (capsules a..b, half-width half), so nobody walks through the shot */
  cut?: { marks: { x: number; z: number; r: number }[]; lens: { ax: number; az: number; bx: number; bz: number; half: number }[] } | null;
  /** places gameplay keeps traffic business away from (active mission markers, role cars): Simulation.setKeepClear */
  keepClear?: { x: number; z: number }[];
  /** share of the usual traffic on the streets: 1, less while a car chase is on (agents.ts) */
  thin: number;
  /** the kerb hydrants near a point (Parking's, the same ones the kerb rules use): delivery stops keep clear of them */
  hydrantsNear?: (x: number, z: number, r: number) => { x: number; z: number }[];
  /** deliveries.ts: a delivery driver reached a way point */
  deliveryArrived?: (p: Ped) => void;
  /** park.ts: someone walking in to a bench got there */
  benchArrived?: (p: Ped) => void;
  lingerArrived?: (p: Ped) => void;
  /** ids of the people held under the 42nd St marquees (marquees.ts) */
  standing?: Set<number>;
  /** racks and hand trucks on the sidewalk, as shapes to walk round, and who pushes them (freight.ts) */
  racks?: Actor[]; pushers?: Set<number>;
  /** connectors siren units are about to enter: cross traffic holds at the line */
  sirenWant: Set<number>;
  /** static sidewalk obstacles peds step around (engine street furniture via setObstacles, plus hydrants) */
  obstacles: { x: number; z: number; r: number }[]; obsGrid: AgentGrid; obsBase: { x: number; z: number; r: number }[];
  /** any obstacle bigger than r 0.6 (wells, newsstands): free walkers steer round those */

  obsBig: boolean;
  /** stretches of sidewalk a standing car closes from wall to curb, and the way round (standingCars.ts) */ shutWalks: import('./standingCars').WalkBlock[]; standCars: import('./standingCars').StandingCar[];
  /** peds currently on each crosswalk edge */
  onWalk: Map<number, Ped[]>;
  srcLane: Int32Array;
  actors: Actor[]; blocks: Block[]; threats: Threat[]; closedRoads: Map<number, number>;
  hails: Hail[]; spotOwner: Int32Array;
  focus: { x: number; z: number };
  maxVehicles: number; maxPeds: number;
  /** off-screen walker cut 0..1 (SimOptions.offscreenCut) and where the camera is turning to (setView) */
  offCut: number; viewPred: { dx: number; dz: number } | null;
  ringV: [number, number]; ringP: [number, number];
  /** Camera (engine `setView`): position, unit forward on the ground and cos of half the horizontal FOV. */
  view: { x: number; z: number; dx: number; dz: number; cosHalf: number; fade: number } | null;
  densityHook: ((x: number, z: number, kind: 'vehicle' | 'ped') => number) | null;
  emit(type: string, e: Record<string, unknown>): void;
  /** horn chains (incidents.ts): every honk reports here and gets its chain id/depth */
  hornHook?: (v: Vehicle, reason: string) => { chain: number; depth: number };
  stats: Stats; nextId: number;
  pedById: Map<number, Ped>;
  busStopOf: Map<number, BusStop>;
  /** vehicles with a lane change blend in progress */
  lcList: Vehicle[];
  /** police vehicles with sirens on this step (civilians pull over) */
  sirens: { id: number; x: number; z: number; vx: number; vz: number }[];
  /** police cars on a wrong-way run (contraflow.ts): everyone else treats them as obstacles */
  contraActors: Actor[];
  /** shared budget for impatience honks near the player (traffic.ts honk) */
  honkTokens?: number;
  /** wrong-way runs allowed in siren pursuits (default on) */
  allowContraflow?: boolean;
  /** lane -> connectors that feed it */
  preds: number[][];
  /** walk edge -> connectors that cross it */
  crossConns: Map<number, number[]>;
  /** peds entering each road's sidewalks since the last foot-traffic sample, and the rolling per-minute average */
  footCount: Float32Array; footAvg: Float32Array;
  /** people on each walk edge this step (route choice steers round a packed block) */
  edgeOcc?: Uint16Array;
  /** people waiting to cross, per crosswalk (rebuilt each step) */
  cwWait?: Uint16Array;
  /** people within 6 m of each corner (rebuilt each step) */
  nodeOcc?: Uint16Array;
  spawnPedAt(x: number, z: number, reason: string): void;
  /** door hand-off hooks (src/sim/doors.ts) */
  doorArrived?(p: Ped, doorId: string): void; doorStepIn?(p: Ped): void;
  /** the nearest open door within r that `ok`s; send someone in through it */
  doorFor?(x: number, z: number, r: number, ok: (x: number, z: number) => boolean): string | null; throughDoor?(p: Ped, doorId: string, speed: number): boolean;
  onBusStop(spot: number, v: Vehicle): void;
}

export function newStats(): Stats {
  return { redLight: 0, wrongWay: 0, vehCollisions: 0, pedHits: 0, spawnedV: 0, despawnedV: 0, spawnedP: 0, despawnedP: 0, stuckDespawn: 0, honks: 0, hails: 0, boardings: 0, dropoffs: 0, busStops: 0, doubleParks: 0, jaywalks: 0, crossings: 0, laneChanges: 0 };
}

/** Time-of-day density multipliers (minute of day -> 0..1). */
/** spotOwner value for a standing spot taken by street furniture (a subway well, a mailbox): never a ped id */
export const SPOT_FURNITURE = 0x7ffffff0;
/** the same for a shopfront or stoop that isn't one any more (a fenced lot) */
export const SPOT_BLANK = SPOT_FURNITURE + 1;
/** street frontage with no doors or shops, [x0, x1, z0, z1] with its sidewalk: the 1966 fire site on E 23rd at Broadway (game id 2814,
 *  a fenced vacant lot): nobody steps out of a doorway, looks in a window or unloads a truck there */
const BLANK_FRONTS: readonly (readonly [number, number, number, number])[] = [[47, 95.3, -21, 15.5]];
export function blankFront(x: number, z: number): boolean { for (const b of BLANK_FRONTS) if (x > b[0] && x < b[1] && z > b[2] && z < b[3]) return true; return false; }
export function pedDensity(minute: number) {
  const h = minute / 60;
  if (h < 5) return 0.15; if (h < 6.5) return 0.3; if (h < 9.5) return 1.0; if (h < 16.5) return 0.85; if (h < 19.5) return 1.0; if (h < 22) return 0.65; return 0.35;
}
/**
 * Where the camera is looking (budget-neutral bias): the fill target of a spot is scaled by this, so more of
 * the pool sits in the view cone and less behind the camera. 1 everywhere without a view.
 */
export function viewWeight(S: { view: SimCore['view'] }, x: number, z: number): number {
  const v = S.view; if (!v) return 1;
  const dx = x - v.x, dz = z - v.z, d = hyp(dx, dz) || 1, c = (dx * v.dx + dz * v.dz) / d;
  return c >= v.cosHalf ? 1.4 : c >= -0.2 ? 0.95 : 0.45;
}
/** May something appear here without being seen popping in? (out of the cone, or in it beyond the fade) */
/** edgeDistance on a 10 m grid (memoised): for density ramps, where a few metres don't matter. */
const edgeGrid = new Map<number, number>();
export function edgeDistanceCoarse(x: number, z: number, exact: (x: number, z: number) => number): number {
  const i = Math.round(x / 10), j = Math.round(z / 10), k = (i + 4096) * 8192 + (j + 4096);
  let d = edgeGrid.get(k); if (d === undefined) { d = exact(i * 10, j * 10); edgeGrid.set(k, d); }
  return d;
}
/** In the off-screen cut zone (SimOptions.offscreenCut): out of view (with the hiddenSpawn margin), more than 40 m
 *  from the camera, and not in the cone it's turning toward. Always false with the cut off. */
export function inOffCut(S: { view: SimCore['view']; offCut: number; viewPred: SimCore['viewPred'] }, x: number, z: number): boolean {
  const v = S.view; if (!S.offCut || !v) return false;
  const dx = x - v.x, dz = z - v.z, d2 = dx * dx + dz * dz;
  if (d2 <= 1600) return false;
  const d = Math.sqrt(d2), lim = v.cosHalf - 0.15;
  if ((dx * v.dx + dz * v.dz) / d >= lim) return false;
  const pv = S.viewPred; if (pv && (dx * pv.dx + dz * pv.dz) / d >= lim) return false;
  return true;
}
export function hiddenSpawn(S: { view: SimCore['view'] }, x: number, z: number, minOut: number): boolean {
  const v = S.view; if (!v) return false;
  const dx = x - v.x, dz = z - v.z, d = hyp(dx, dz);
  if (d < minOut) return false;
  return (dx * v.dx + dz * v.dz) / d < v.cosHalf - 0.15 || d >= v.fade;
}

/** The subway stairs the street really shows (exteriors' SLICE_SUBWAYS in src/world/exteriors/props.ts); every other entrance on the map is bare sidewalk. */
export const STAIRS: { x: number; z: number }[] = [{ x: 40.4, z: -43.6 }, { x: 47.4, z: -17.4 }];
export const stairDrawn = (x: number, z: number) => STAIRS.some((s) => hyp(s.x - x, s.z - z) < 3);
/** may someone come up or go down here: a drawn stair, or a place nobody's looking at */
export const stairUsable = (S: { view: SimCore['view'] }, x: number, z: number) => !S.view || stairDrawn(x, z) || hiddenSpawn(S, x, z, 20);

export function vehDensity(minute: number) {
  const h = minute / 60;
  if (h < 5) return 0.4; if (h < 6.5) return 0.55; if (h < 10) return 1.0; if (h < 16) return 0.85; if (h < 19.5) return 1.0; if (h < 23) return 0.7; return 0.45;
}
