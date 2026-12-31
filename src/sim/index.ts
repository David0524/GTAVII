/**
 * Ambient simulation for Tenderloin '74: traffic and pedestrians as generic agents.
 * See docs/SIM_PROGRESS.md for design, decisions and numbers.
 *
 * Integration contract (docs/briefs/SIM_BRIEF.md). Extensions are optional fields/methods only.
 */
import { EdgeParking } from './edgeParking';
import { carCircles, StandingFromActors, walkBlocks, type StandingCar } from './standingCars';
import { ArchetypeRegistry, AreaResolver, BUILTIN_ARCHETYPES, type ArchetypeDef } from './archetypes';
import { Rng, sampleAt, projectOnPoly, hyp, empty } from './geom';
import type { TrafficVehicleView } from '../shared/traffic';
import { heightAt, CURB_HEIGHT, loadTerrain, terrainLoaded } from '../shared/terrain';
import { edgeDistance } from '../shared/bounds';
import { buildSignalHeads, SignalWriter, type SignalHead } from './signals';
export { SignalState, type SignalHead } from './signals';
import { WalkKind, JuncFlag, LinkKind, SpotKind, type LaneGraph, readLaneGraph } from './laneFormat';
import { AgentGrid, GQ, Network, Sig } from './network';
import { bumpReactions } from './bump';
import { cullBehindView, feedEdgeLanes } from './traffic';
import { outFromUnderCars, resetStepTimes, walkDirections, evictFromSolids, cullPedsBehindView, recyclePedsAtEdge, separatePeds, despawnPed, inCut, dodgeActors, killPed, setPedGoal, spawnPedAt, spawnPedNear, spawnPeds, stepPeds, threaten } from './peds';
import { newStats, blankFront, SPOT_BLANK, SPOT_FURNITURE, type Actor, type Ped, type PedGoal, type SimCore, type Stats, type Vehicle } from './state';
export type { PedGoal } from './state';
import { Wildlife, type WildlifeView } from './wildlife';
import { boardCab, callCab, cabWatch, dispatchResponders, leaveCab } from './service';
import { Parking, type ParkingRule } from './parking';
import { Subway, type Station, type TrainCall } from './subway';
import { Doors, type DoorRec, type DoorRate } from './doors';
import { activeDeliveries, driverArrived, stepDeliveries, tailgates, type Tailgate } from './deliveries';
import { Vendors, type VendorView } from './vendors';
import { Regulars, type RegularView } from './regulars';
import { Bags } from './bags';
import { Fares } from './fares';
import { Scenes, type Scene } from './scenes';
import { Freight, type HallChair, type Bay, type RackView } from './freight';
import { Marquees, type Marquee } from './marquees';
import { Strip } from './strip';
import { Hotels } from './hotel';
import { Memory, MEM_KINDS, type MemKind, type PlayerLook } from './memory';
import { Incidents } from './incidents';
import { Horses } from './horse';
import { Linger } from './linger';
import { Scenarios, type ScenarioView } from './scenarios';
import { ParkedCars, type ParkedCar } from './parked';
export type { DoorRec, DoorRate } from './doors';
export { VENDOR_KINDS, type VendorView, type VendorKind } from './vendors';
export type { ParkedCar } from './parked';
export { DOOR_RATES } from './doors';
export type { Station, TrainCall } from './subway';
export type { ParkingRule } from './parking';
import { contraStats } from './contraflow';
import { decodeIndex, unitDoor, type WireIndex } from '../interiors/indexFormat';
import { Reactions } from './react';
import { InteriorOccupancy, type OccSlot, type OccTier, type OccupantView } from './occupancy';
export type { OccSlot, OccTier, OccupantView } from './occupancy';
import { March } from './march';
import { crewOut, officerOut, policeLeave, policePedTick, removePolice, setCopGoal, spawnPolice as spawnCop, type PoliceGoal, type PoliceView } from './police';
export type { PoliceGoal, PoliceView } from './police';
import { MissionAgents, type AgentSpec, type MissionAgentView } from './agents';
export type { AgentSpec, MissionAgentView, AgentRole, AgentState } from './agents';
export type { WildlifeView } from './wildlife';
import { ParkLife } from './park';
import { despawnVehicle, honk, rebuildOcc, spawnVehicles, stepVehicles, vehicleContacts } from './traffic';

export type { ArchetypeDef } from './archetypes';
export { BUILTIN_ARCHETYPES, validateArchetype } from './archetypes';

/** @deprecated old name, kept for compatibility. */
export type AgentView = PedView;
/** Pedestrian view (contract). Vehicles use TrafficVehicleView from src/shared/traffic.ts. */
const tmp4 = [0, 0, 0, 0];
export interface PedView {
  /** nerve 0..1: courage (gameplay decides who runs to a call box and who freezes) */
  nerve: number;
  /** in the roadway (vs on the sidewalk, a kerb height up): a change is a kerb step for foot IK */
  onRoad: boolean;
  /** an umbrella up (each person at their own rain level; someone sheltering has none) */
  umbrella: boolean;
  /** their bag lies on the ground and they'll come back for it (bagDropped; false again once it's in their hand, or left) */
  dropped: boolean;
  /** what they're carrying from a vendor ('' none): frank, pretzel, coffee, newspaper... */
  carry: string;
  /** cast character id for a scripted agent (spawnPedAt): draw this hero instead of the archetype ('' for everyone else) */
  cast: string;
  /** a named regular's id (regularViews), '' for the crowd */
  regular: string;
  /** seated on a park bench (state 'bench'): pose 'sit', seat height above y (y stays the ground, as interior occupants) */
  pose?: 'sit'; seat?: number; /** the seat's top, where the feet stand and the counter's top, world heights (crowd's anim/seated.ts) */ sitting?: { top: number; floor: number; table?: number };
  /** in the Flatiron's corner wind: holding a hat on / clutching a coat shut (while a gust blows; '' or absent otherwise) */
  brace?: '' | 'hat' | 'coat';
  id: number; archetype: string;
  x: number; y: number; z: number; yaw: number; speed: number; state: string; variant: number;
  /** where the ped's turn ends (same convention as yaw): yaw while not turning. Characters open the first turn step toward it. */
  turnTo?: number;
  /** what they're looking at (world x, z; NaN: nothing in particular): the player while greeting them, a companion while talking */
  lookX: number; lookZ: number;
  /** just startled (a shot, a car): an upper-body flinch over whatever they're doing, for 0.6 s */
  startled: boolean;
  /** people walking together share one: the leader's ped id (0: alone) */
  groupId: number;
}
export type SimEventType = 'honk' | 'collision' | 'nearMiss' | 'hail';
export interface SimOptions {
  seed: number; maxVehicles: number; maxPeds: number; baseUrl?: string;
  /** Extra archetypes (e.g. content/npc_archetypes/*.json); override built-ins with the same id. */
  archetypes?: ArchetypeDef[];
  /** Custom loader (Node tests): path relative to baseUrl -> bytes. */
  fetchBinary?: (path: string) => Promise<ArrayBuffer>;
  /** terrain.bin URL override (Node tests pass a data: URL). */
  terrainUrl?: string;
  /** sim steps a second (default 30; Low may run 20, perf's 15x lever 4): views interpolate between steps */
  simHz?: number;
  /** Low tier's off-screen walker cut (perf 15x lever c), 0..1: the share of ordinary walkers taken out of the street
   *  where the camera can't see it (out of view, more than 40 m off, and not where the camera is turning). In view and
   *  within 40 m all round nothing changes. 0 (default) = off; setOffscreenCut is the runtime kill switch. */
  offscreenCut?: number;
}

/** One agent that could notice an event (see Simulation.perceive). */
export interface Witness { id: number; distance: number; saw: boolean; heard: boolean; archetype: string }

/** Fixed internal timestep (s). */
export const SIM_DT = 1 / 30;

/** Drop dead agents in place (order kept). */
function buildGrids(S: SimCore) {
  S.pGrid.clear();
  for (let i = 0; i < S.peds.length; i++) { const q = S.peds[i]; GQ[0] = q.x; GQ[1] = q.z; S.pGrid.addQ(i); }
  S.vGrid.clear();
  for (let i = 0; i < S.vehicles.length; i++) { const q = S.vehicles[i]; GQ[0] = q.x; GQ[1] = q.z; S.vGrid.addQ(i); }
}
function keepOnEdge(l: Ped[], k: number) { let n = 0; for (let i = 0; i < l.length; i++) { const q = l[i]; if (q.alive && q.edge === k) l[n++] = q; } l.length = n; }
function compactAlive<T extends { alive: boolean }>(a: T[]) { let n = 0; for (let i = 0; i < a.length; i++) if (a[i].alive) a[n++] = a[i]; a.length = n; }
/** 'act:<name>' strings, made once per name (a template string per acting ped per frame was garbage) */
const ACT_STATE = new Map<string, string>();
function actState(name: string) { let s = ACT_STATE.get(name); if (s === undefined) { s = name === 'tackled' ? 'down' : name === 'getUp' ? 'getUp' : 'act:' + name; ACT_STATE.set(name, s); } return s; }

const STREET_COP: import('./state').CopState = { id: -1, kind: 'foot', precinct: '', mode: 'idle', x: 0, z: 0, cx: 0, cz: 0, radius: 0, yaw: 0, target: null, urgent: false, siren: false, maxSpeed: 4, route: [], arrived: false, stuckT: 0, blockIds: 0, car: -1, done: false };

const NO_CARS: StandingCar[] = [];
export class Simulation {
  readonly vehicles: readonly TrafficVehicleView[] = [];
  readonly peds: readonly PedView[] = [];
  /**
   * People inside the hero interiors that are streamed in (src/sim/occupancy.ts): AgentView-shaped, so the crowd
   * renderer can draw them with the street crowd (crowd.setAgents([...sim.peds, ...sim.occupants])). Their own budget
   * (setInteriorTier), not the street's. pose/tag/booth/order say what the slot asked for.
   */
  get occupants(): readonly OccupantView[] { return this.occ?.views ?? []; }
  private occ: InteriorOccupancy | null = null;
  private calDay = 0; private calWeekday = 5;
  /** Pigeons and rats near the focus (one view per animal; instance them). */
  get wildlife(): readonly WildlifeView[] {
    if (!this.horses?.list.length) return this.wild?.views ?? [];
    const out = (this.wild?.views ?? []).slice(); this.horses.views(out); return out;
  }
  private wild!: Wildlife;
  /** Wall-clock ms spent in the last update() call, and how many fixed steps it ran. */
  lastUpdateMs = 0;
  lastSteps = 0;
  private core!: SimCore;
  /** setKeepClear before init: taken over when the core is made */
  private keepClearEarly?: { x: number; z: number }[];
  /** the sim step (1 / simHz) */
  private get dt() { return 1 / (this.opts.simHz ?? 30); }
  private net!: Network;
  private acc = 0;
  private listeners = new Map<string, ((e: any) => void)[]>();
  private started = false;
  private lastFocus = { x: 0, z: 0 };
  private contactCd = new Map<string, number>();
  private pendingArchetypes: ArchetypeDef[] = [];
  private minute = 18 * 60 + 30;
  private weather: 'clear' | 'overcast' | 'rain' = 'clear';
  private densityHook: SimCore['densityHook'] = null;
  private stopLines: { lane: number; x: number; z: number }[] = [];
  /** Why gridlock-fallback despawns happened (debug). */
  readonly stuckWhy: Record<string, number> = {};
  readonly stuckLog: string[] = [];
  /** Debug: describe the vehicle at the head of v's queue. */
  private queueHead(v: Vehicle): string {
    const S = this.core, g = this.net.g;
    let cur = v, link = v.link;
    for (let k = 0; k < 40; k++) {
      const list = S.occ[link], i = list.indexOf(cur);
      if (i >= 0 && i < list.length - 1) { cur = list[i + 1]; continue; }
      const L = g.links[link];
      const nx = L.kind === LinkKind.Lane ? cur.next : L.next[0];
      if (nx >= 0 && S.occ[nx].length) { link = nx; cur = S.occ[nx][0]; continue; }
      if (nx >= 0 && L.kind === LinkKind.Lane) { const o = g.links[nx].next[0]; if (S.occ[o].length) { link = o; cur = S.occ[o][0]; continue; } }
      break;
    }
    const L = g.links[cur.link];
    return `#${v.id}@${v.x.toFixed(0)},${v.z.toFixed(0)} head #${cur.id} ${cur.kind} ${cur.state}/${cur.blockedBy}/${cur.why} next ${cur.next} link ${cur.link}(${L.kind ? 'conn' : this.net.roadName(L.owner)}) s${cur.s.toFixed(0)}/${this.net.len[cur.link].toFixed(0)} @${cur.x.toFixed(0)},${cur.z.toFixed(0)} stop${cur.stopT.toFixed(0)}`;
  }

  constructor(private opts: SimOptions) { if (opts.archetypes) this.pendingArchetypes.push(...opts.archetypes); }

  async load(): Promise<void> {
    const base = this.opts.baseUrl ?? '/data/';
    const buf = this.opts.fetchBinary ? await this.opts.fetchBinary('lanes.bin') : await fetch(base + 'lanes.bin').then((r) => { if (!r.ok) throw new Error(`lanes.bin: HTTP ${r.status}`); return r.arrayBuffer(); });
    // ground heights for agent y (engine-owned terrain; the engine normally loads it first)
    if (!terrainLoaded()) await loadTerrain(this.opts.terrainUrl ?? base + 'terrain.bin').catch(() => undefined);
    // hydrants where they're drawn (furniture.json). Optional: without it the sim makes up its own
    try {
      const ab = this.opts.fetchBinary ? await this.opts.fetchBinary('furniture.json') : await fetch(base + 'furniture.json').then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))));
      const items = JSON.parse(new TextDecoder().decode(ab)).items as [string, number, number, number][]; this.setScenes({ places: { payphone: items.filter((i) => i[0] === 'payphone').map((i) => ({ x: i[1], z: i[2], yaw: i[3] + Math.PI })) } }); // (the set faces local +z)
      this.drawnStands = items.filter((i) => i[0] === 'newsstand').map((i) => ({ x: i[1], z: i[2], yaw: i[3] }));
      this.drawnHydrants = items.filter((i) => i[0] === 'hydrant').map((i) => ({ x: i[1], z: i[2] }));
    } catch { /* made up */ }
    this.init(readLaneGraph(buf));
    // park benches (parks.json [x, z, yaw]): park.ts seats people on them. Optional
    try {
      const ab = this.opts.fetchBinary ? await this.opts.fetchBinary('parks.json') : await fetch(base + 'parks.json').then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))));
      this.setBenches(JSON.parse(new TextDecoder().decode(ab)).benches ?? []);
    } catch { /* no parks data: empty benches */ }
    // cars along the streets just past the map's edge (tools/pipeline/edgeParking.ts). Optional
    try {
      const ab = this.opts.fetchBinary ? await this.opts.fetchBinary('edgeparking.json') : await fetch(base + 'edgeparking.json').then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))));
      this.edgeParked = new EdgeParking(JSON.parse(new TextDecoder().decode(ab)), this.edgeVariety);
    } catch { /* bare curbs out there */ }
    // shop bays (interiors' slice_bays.json: id, x, z, unit, door): windowShop events carry the bay and the unit
    // behind it. Optional (setShopBays can also feed them)
    try {
      const ab = this.opts.fetchBinary ? await this.opts.fetchBinary('interiors/slice_bays.json') : await fetch(base + 'interiors/slice_bays.json').then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))));
      const j = JSON.parse(new TextDecoder().decode(ab)); const bays = Array.isArray(j) ? j : j.bays;
      if (Array.isArray(bays) && bays.length) this.setShopBays(bays);
    } catch { /* no bay table */ }
    // hero interiors' street doors (interiors' index): their kerb is kept clear of parked cars. Optional: the sim
    // runs without it (setHeroDoors can also feed them)
    try {
      const ab = this.opts.fetchBinary ? await this.opts.fetchBinary('interiors/index.json') : await fetch(base + 'interiors/index.json').then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))));
      this.setHeroDoors(heroDoorsFromIndex(JSON.parse(new TextDecoder().decode(ab))));
    } catch { /* no interiors index: no hero doors */ }
  }
  /** Hero interiors' street doors (world x, z; yaw = heading facing out of the building; width): no parking at the
   *  kerb within 3 m either side of each. Loaded from interiors/index.json at load(); call to replace. */
  setHeroDoors(doors: { id?: string; x: number; z: number; yaw: number; width?: number }[]): void { // (id: a hotel's lobby door gets a cab rank)
    this.parked.setHeroDoors(doors); }
  /** Things standing in a parking lane (weather's steam stacks): no car parks and nothing pulls in within 4 m of them. */
  /** The movie houses on 42nd (marquees.ts): replace the built-in list (exteriors' content/exteriors/marquees.json). */
  setMarquees(list: Marquee[]): void { this.marquees.set(list); }
  marquees!: Marquees;
  /** Eighth Avenue and Times Square's corner by the hour (strip.ts, content/strip_hours.json) */
  strip!: Strip;
  /** a big hotel's door: doorman, cab, guests with luggage (hotel.ts) */
  hotels!: Hotels;
  fares!: Fares;
  /** Freight entrances of the loft buildings (freight.ts): exteriors' content/exteriors/loading_bays.json `bays`. None: no racks. */
  /** `chairs` (the same file's): the freight operator's seat just inside an open hall; someone sits there through the working day */
  setLoadingBays(list: Bay[], chairs: HallChair[] = []): void { this.bayList = list; this.hallChairs = chairs; if (this.freight) { this.freight.setBays(list); this.freight.chairs = chairs; } this.parked?.setHalls(list.filter((b) => b.open)); }
  private bayList: Bay[] = []; private hallChairs: HallChair[] = [];
  freight!: Freight;
  /** Rolling racks and hand trucks on the sidewalk now: the middle of each, on the ground, end-on along yaw. */
  /** Trucks being unloaded at the freight entrances, for the bales and cartons on their tailgates: x, z the middle of the tailgate on the ground, (-sin yaw, -cos yaw) the way the truck faces. */
  tailgates(): Tailgate[] { return this.core ? tailgates(this.core) : []; }
  racks(): readonly RackView[] { return this.freight ? this.freight.racks() : []; }
  private bags!: Bags;
  /** The renderer: what this ped was carrying has come to rest here (bags.ts). An innocent person goes back for it. */
  bagDropped(pedId: number, x: number, z: number): void { this.bags.drop(pedId, x, z); }
  setKerbBlocks(points: { x: number; z: number }[]): void { this.parked.setKerbBlocks(points); }

  /** Shopfront bays (exteriors / interiors ids, world x, z of the window): each storefront spot takes the nearest bay
   *  within 4 m, and `windowShop` events then carry `bay` (the Madison Square slice's ground-floor shops). */
  setShopBays(bays: { id: string; x: number; z: number; unit?: string | null }[]): void {
    const S = this.core, m = new Map<number, string>(), u = new Map<number, string>();
    S.net.g.spots.forEach((q, i) => { if (q.kind !== 0) return; let best: typeof bays[number] | null = null, bd = 4; for (const b of bays) { const d = Math.hypot(b.x - q.x, b.z - q.z); if (d < bd) { bd = d; best = b; } } if (best) { m.set(i, best.id); if (best.unit) u.set(i, best.unit); } });
    S.shopBay = (i) => m.get(i); S.shopUnit = (i) => u.get(i);
  }
  /** Park benches ([x, z, yaw] each, parks.json): loaded at load(); call to replace. */
  setBenches(list: number[][]): void {
    this.pendingBenches = list; this.park?.setBenches(list);
    this.benchObs = list.flatMap(([x, z, yaw]) => [-0.5, 0.5].map((d) => ({ x: x + Math.cos(yaw) * d, z: z - Math.sin(yaw) * d, r: 0.4 })));
    if (this.core) this.applyObstacles();
  }
  private pendingBenches: number[][] | null = null;
  park!: ParkLife;
  private drawnStands: { x: number; z: number; yaw: number }[] = [];
  private drawnHydrants: { x: number; z: number }[] | null = null;
  /** Initialise from an already-parsed graph (tests, workers). */
  init(g: LaneGraph) {
    const net = (this.net = new Network(g));
    const reg = new ArchetypeRegistry(new AreaResolver(net));
    reg.register(BUILTIN_ARCHETYPES);
    reg.register(this.pendingArchetypes);
    const srcLane = new Int32Array(g.links.length).fill(-1);
    g.links.forEach((l, i) => { if (l.kind === LinkKind.Lane) for (const c of l.next) srcLane[c] = i; });
    const crossConns = new Map<number, number[]>();
    g.links.forEach((l, i) => { for (const c of l.crossings) (crossConns.get(c.walkEdge) ?? crossConns.set(c.walkEdge, []).get(c.walkEdge)!).push(i); });
    const rOutV = Math.max(150, Math.min(300, 120 + this.opts.maxVehicles * 0.95)); // initial; spawnVehicles sizes it from the lane-metres around the focus
    const rOutP = Math.max(80, Math.min(150, 60 + this.opts.maxPeds * 0.2));
    const core: SimCore = {
      net, rng: new Rng(this.opts.seed), reg, t: 0, minute: this.minute, dow: 5, rain: 0, weather: this.weather,
      vehicles: [], peds: [], occ: g.links.map(() => []), occDirty: [],
      pGrid: new AgentGrid(4), vGrid: new AgentGrid(8), obstacles: [], obsGrid: new AgentGrid(4), obsBase: [], obsBig: false, shutWalks: [], standCars: [], sirenWant: new Set(), onWalk: new Map(), srcLane,
      actors: [], blocks: [], threats: [], closedRoads: new Map(), hails: [], spotOwner: new Int32Array(g.spots.length).fill(-1),
      focus: { x: 0, z: 0 }, maxVehicles: this.opts.maxVehicles, maxPeds: this.opts.maxPeds, offCut: Math.max(0, Math.min(0.9, this.opts.offscreenCut ?? 0)), viewPred: null,
      ringV: [rOutV * 0.6, rOutV], view: null, ringP: [rOutP * 0.6, rOutP], thin: 1, densityHook: this.densityHook,
      emit: (type, e) => this.fire(type, e), stats: newStats(), nextId: 1, pedById: new Map(),
      busStopOf: new Map(g.busStops.map((b) => [b.link, b])), crossConns, lcList: [], sirens: [], contraActors: [], preds: g.links.map(() => []),
      footCount: new Float32Array(g.roads.length), footAvg: new Float32Array(g.roads.length),
      spawnPedAt: (x, z, reason) => spawnPedAt(core, x, z, reason),
      onBusStop: (spot, v) => {
        for (const p of core.peds) if (p.alive && p.state === 'waitBus' && p.spot === spot) { despawnPed(core, p); core.stats.boardings++; }
        const n = core.rng.int(3); for (let k = 0; k < n; k++) spawnPedAt(core, v.x, v.z, 'alight');
      },
    };
    g.links.forEach((l, i) => { if (l.kind === LinkKind.Connector) core.preds[l.next[0]].push(i); });
    if (this.keepClearEarly) { core.keepClear = this.keepClearEarly; this.keepClearEarly = undefined; }
    this.core = core; this.agents = new MissionAgents(core);
    this.parking = new Parking(core); this.parking.setHydrants(this.drawnHydrants);
    core.hydrantsNear = (x, z, r) => this.parking.hydrantsNear(x, z, r);
    core.parking = this.parking;
    this.bags = new Bags(core);
    this.memory = new Memory(core, (x, z) => this.blockAt(x, z)); if (this.lookEarly) { this.memory.setLook(...this.lookEarly); this.lookEarly = undefined; }
    this.incidents = new Incidents(core);
    this.horses = new Horses(core);
    this.on('honk', (e: any) => this.horses.onHonk(e.x, e.z));
    this.scenarios = new Scenarios(core, (x, z, r) => this.parking.hydrantsNear(x, z, r));
    this.memory.tempF = () => this.scenarios.tempF;
    this.scenes = new Scenes(core, () => core.peds.filter((p) => p.state === 'bench'), (x, z) => this.park.inRoad(x, z)); this.scenes.day = this.calDay; for (const f of this.scenesLater) f(this.scenes); this.scenesLater.length = 0;
    core.hornHook = (v, reason) => this.incidents.onHonk(v, reason);
    this.on('pedBumped', (e: any) => { if (e.byPlayer) this.memory.remember(e.kind === 'knockdown' ? 'knockdown' : 'bumped', e.x, e.z, { pedId: e.id }); });
    // hydrants are sidewalk obstacles too (the same positions the kerb rules use)
    this.hydrantObs = this.parking.hydrantsNear(-540, -790, 1100).map((h) => ({ x: h.x, z: h.z, r: 0.22 }));
    this.setObstacles([]);
    this.subway = new Subway(core);
    this.doors = new Doors(core);
    this.vendors = new Vendors(core, () => this.parking.dow); this.vendors.setStands(this.drawnStands, (x, z) => this.park.inRoad(x, z));
    this.regulars = new Regulars(core, this.vendors);
    this.parked = new ParkedCars(core, this.parking); this.parked.setHalls(this.bayList.filter((b) => b.open));
    core.parked = this.parked;
    core.onThreat = (x, z, r) => this.vendors.onThreat(x, z, r); core.react = new Reactions(core); if (this.occ) this.wireRooms(this.occ);
    core.doorArrived = (p, id) => this.doors.arrived(p, id);
    core.doorStepIn = (p) => this.doors.stepIn(p);
    core.doorFor = (x, z, r, ok) => this.doors.nearestOpen(x, z, r, ok); core.throughDoor = (p, id, speed) => this.doors.enterDoor(p, id, speed);
    this.wild = new Wildlife(core, g.wild, Math.round(this.opts.maxPeds * 0.5), Math.round(this.opts.maxPeds * 0.15));
    this.park = new ParkLife(core, (id) => this.wild.leash(id));
    core.deliveryArrived = (p) => driverArrived(core, p);
    this.fares = new Fares(core); this.marquees = new Marquees(core); this.strip = new Strip(core); this.hotels = core.hotels = new Hotels(core); this.freight = new Freight(core); this.freight.setBays(this.bayList); this.freight.chairs = this.hallChairs; this.freight.weekday = this.calWeekday;
    this.linger = new Linger(core); this.linger.doorNear = (x, z) => this.doors.near(x, z, 1.6); core.lingerArrived = (p) => this.linger.arrived(p);
    core.benchArrived = (p) => this.park.sit(p, this.park.seat(this.park.benches[(p as any).bench >> 1], (p as any).bench & 1, [0, 0]));
    if (this.pendingBenches) this.park.setBenches(this.pendingBenches);
    g.links.forEach((l, i) => {
      if (l.kind !== LinkKind.Lane || !net.isSignal(l.endJ)) return;
      const o = [0, 0, 0, 0]; sampleAt(l.pts, net.cum[i], net.len[i], o);
      this.stopLines.push({ lane: i, x: o[0], z: o[1] });
    });
  }

  get graph(): LaneGraph { return this.net.g; }
  get network(): Network { return this.net; }
  /** Simulated seconds since load. */
  get time() { return this.core.t; }
  get stats(): Readonly<Stats> { return this.core.stats; }
  get archetypeWarnings(): readonly string[] { return this.core.reg.warnings; }
  get archetypes() { return this.core.reg.list.map((a) => a.def); }

  update(dt: number, focus: { x: number; z: number }): void {
    const t0 = performance.now();
    const S = this.core;
    if (this.cutAnchor) focus = this.cutAnchor; // (a cutscene: the world lives round its anchor, wherever the player is)
    S.focus.x = focus.x; S.focus.z = focus.z;
    const jump = !this.started || hyp(focus.x - this.lastFocus.x, focus.z - this.lastFocus.z) > 150;
    this.lastFocus = { x: focus.x, z: focus.z };
    if (jump) { this.clockAndWeather(); /* (this hour's crowd, not the one from before the jump) */ resetStepTimes(); this.clearFar(); this.started = true; rebuildOcc(S); spawnVehicles(S, 1000, true); spawnPeds(S, 1000, true); evictFromSolids(S); this.spread(8); }
    this.acc += Math.min(dt, 0.25);
    let steps = 0;
    const DT = this.dt;
    this.standing(Math.min(dt, 0.25));
    while (this.acc >= DT && steps < 6) { this.step(DT); this.acc -= DT; steps++; }
    if (jump) this.spread(6); // (and the ones the street's own scenes have set down since)
    if (steps === 6) this.acc = 0;
    this.writeViews(this.acc / DT);
    if (this.occ?.shown().length) { const v = S.view; this.occ.wet = S.weather === 'rain'; this.occ.update(Math.min(dt, 0.25), this.calDay * 1440 + this.minute, this.calWeekday, v ? { x: v.x, y: this.camY, z: v.z, dx: v.dx, dz: v.dz } : { x: focus.x, z: focus.z }); }
    this.lastUpdateMs = performance.now() - t0;
    this.lastSteps = steps;
  }

  /** per-section ms accumulated while profiling (startProfile / takeProfile) */
  private prof: Record<string, number> | null = null;
  startProfile(): void { this.prof = {}; }
  takeProfile(): Record<string, number> { const p = this.prof ?? {}; this.prof = {}; return p; }
  /**
   * Bus-zone kerbs within r of (x, z) (engine: Driving.placeRole puts long vehicles there before trying the parked
   * runs). Each zone runs 25 m along the kerb, back from the stop point where the bus halts (the zone delivery stops
   * and kerb pickups keep out of). The pose is the zone's centre on the parking line, 1.2 m in from the kerb; yaw is
   * the direction of travel; side is +1 for the right kerb, -1 for a one-way's left kerb.
   */
  busStopsNear(x: number, z: number, r: number): { x: number; z: number; yaw: number; len: number; lane: number; s: number; side: 1 | -1 }[] {
    const S = this.core, net = S.net, out: { x: number; z: number; yaw: number; len: number; lane: number; s: number; side: 1 | -1 }[] = [], o = [0, 0, 0, 0];
    for (const b of net.g.busStops) {
      const L = net.g.links[b.link], len = net.len[b.link]; if (!L) continue;
      const zl = Math.min(25, len), sc = Math.max(zl / 2, Math.min(len - zl / 2, b.s - zl / 2 + 2));
      const side: 1 | -1 = L.laneIndex === 0 ? 1 : -1, lat = side * (L.width / 2 + 1.2);
      sampleAt(L.pts, net.cum[b.link], sc, o);
      const px = o[0] - o[3] * lat, pz = o[1] + o[2] * lat;
      if (hyp(px - x, pz - z) > r) continue;
      out.push({ x: px, z: pz, yaw: Math.atan2(-o[2], -o[3]), len: zl, lane: b.link, s: sc, side });
    }
    return out;
  }
  /** Delivery stops in progress (deliveries.ts): truck id, shopfront spot, driver ped id (-1: none), phase */
  deliveries() { return activeDeliveries(this.core); }
  /** Gameplay: active mission markers and role cars. No new delivery stop (or other kerb business that checks it) within 40 m. Replaces the list. */
  setKeepClear(points: { x: number; z: number }[]): void {
    const q = points.map((p) => ({ x: p.x, z: p.z }));
    if (this.core) this.core.keepClear = q; else this.keepClearEarly = q; // the game sends them once, perhaps before the lanes are loaded
  }
  /** One fixed step. Public for tests. */
  step(h: number) {
    const S = this.core;
    const PR = this.prof; let tp = PR ? performance.now() : 0;
    const lap = (k: string) => { if (!PR) return; const n = performance.now(); PR[k] = (PR[k] ?? 0) + n - tp; tp = n; };
    S.t += h;
    this.clockAndWeather(); S.densityHook = this.densityHook;
    // expire events
    if (S.blocks.length) S.blocks = S.blocks.filter((b) => b.until > S.t);
    if (S.closedRoads.size) for (const [r, until] of S.closedRoads) if (until <= S.t) S.closedRoads.delete(r);
    if (this.horses.list.length || S.actors.some((a) => a.id.startsWith('horse'))) S.actors = S.actors.filter((a) => !a.id.startsWith('horse')).concat(this.horses.actors()); // loose horses ride along as actors
    rebuildOcc(S);
    lap('occ');
    buildGrids(S);
    lap('grids');
    stepVehicles(S, h);
    lap('traffic');
    dodgeActors(S); S.react!.step();
    lap('dodge');
    for (let i_p = 0, a_p = S.peds, p = a_p[0]; i_p < a_p.length; p = a_p[++i_p]) if (p.cop2 && p.alive) policePedTick(S, p);
    lap('police');
    if (this.agents.list.length || this.core.thin !== 1) { this.agents.step(h); lap('agents'); }
    if (S.standCars.length) outFromUnderCars(S, h); stepPeds(S, h);
    stepDeliveries(S, h);
    lap('peds');
    bumpReactions(S, h);
    lap('bumps');
    separatePeds(S, this.sepParity ^= 1);
    lap('separate');
    vehicleContacts(S, this.contactCd);
    lap('contacts');
    this.wild.step(h);
    this.park.step(h); this.park.stepWind(h);
    lap('wildlife');
    this.horses.step(h);
    lap('horses');
    this.parking.step(h); this.parked.warm(); this.bags.step();
    lap('parking');
    this.subway.step(h);
    lap('subway');
    this.doors.step(h);
    lap('doors');
    this.vendors.tickDay(); this.vendors.step(h);
    this.regulars.step(h);
    lap('vendors');
    this.memory.step(h);
    lap('memory');
    this.incidents.step(h);
    lap('incidents');
    this.scenarios.step(h); this.scenes.step();
    this.fares.step(); this.marquees.step(); this.strip.step(); this.hotels.step(); this.linger.step(); this.freight.step(h); S.march?.step(h);
    lap('scenarios');
    this.despawnFar();
    if (this.contactCd.size > 500) for (const [k, t] of this.contactCd) if (t < S.t) this.contactCd.delete(k);
    cabWatch(S); cullBehindView(S, h); cullPedsBehindView(S, h); feedEdgeLanes(S, h);
    lap('cull');
    spawnVehicles(S, 2, false);
    lap('spawnV');
    spawnPeds(S, 3, false);
    lap('spawnP');
    // now and then an ambulance runs through with its siren on (ambient; Gameplay dispatches the rest)
    if ((this.ambulanceT -= h) <= 0) {
      this.ambulanceT = S.rng.range(150, 320);
      const a = S.rng.next() * Math.PI * 2, r = S.rng.range(40, S.ringV[0]);
      dispatchResponders(S, 'ambulance', S.focus.x + Math.cos(a) * r, S.focus.z + Math.sin(a) * r);
    }
    // foot traffic: once a sim minute, fold counts into a rolling per-minute average (observed blocks only)
    if (Math.floor(S.t / 60) !== Math.floor((S.t - h) / 60)) {
      this.walkSet.clear(); for (const e of this.net.sidewalksNear(S.focus.x, S.focus.z, S.ringP[0], this.walkSet)) {
        const r = this.net.g.walkEdges[e].owner;
        if (this.footSeen.has(r)) continue; this.footSeen.add(r);
        S.footAvg[r] = S.footAvg[r] * 0.7 + S.footCount[r] * 0.3;
      }
      this.footSeen.clear(); S.footCount.fill(0);
    }
  }
  /** despawn what's out of range, then compact the lists (its own function: a small one optimizes early) */
  private despawnFar() {
    const S = this.core;
    const rV = S.ringV[1], rP = S.ringP[1]; // (not array destructuring: that runs the iterator protocol, an allocation per step)
    for (let i_v = 0, a_v = S.vehicles, v = a_v[0]; i_v < a_v.length; v = a_v[++i_v]) {
      if (!v.alive) continue;
      const fdx = v.x - S.focus.x, fdz = v.z - S.focus.z, d = Math.sqrt(fdx * fdx + fdz * fdz);
      const dwelling = v.state !== 'drive';
      if (v.ride || (v.cop && (!v.cop.role || v.cop.role === 'police' || v.cop.mode !== 'idle'))) continue; // police, working responders and ride cabs stay
      if (d > rV + 30) despawnVehicle(S, v);
      else if (!dwelling && v.blockedBy !== 'red' && ((v.stopT > 60 && d > 70) || v.stopT > 150)) { despawnVehicle(S, v); S.stats.stuckDespawn++; const k = `${v.blockedBy || 'queue'}`; this.stuckWhy[k] = (this.stuckWhy[k] ?? 0) + 1; if (this.stuckLog.length < 60) this.stuckLog.push(this.queueHead(v)); }
    }
    recyclePedsAtEdge(S);
    for (let i_p = 0, a_p = S.peds, p = a_p[0]; i_p < a_p.length; p = a_p[++i_p]) if (p.alive && !p.goal && !p.cop2 && !p.castId && !p.scriptId && p.state !== 'dead' && p.state !== 'external' && !(p.vendor && p.state === 'vendor') && (p.x - S.focus.x) ** 2 + (p.z - S.focus.z) ** 2 > (rP + 20) ** 2) { despawnPed(S, p); S.stats.despawnedP++; }
    // compact
    // (in place, order kept: a filter() per step made new arrays for the crowd and every sidewalk's list)
    const nV = S.vehicles.length; compactAlive(S.vehicles);
    let deadP = false; for (let k = 0; k < S.peds.length; k++) if (!S.peds[k].alive) { deadP = true; break; }
    if (deadP) {
      for (let i_p = 0, a_p = S.peds, p = a_p[0]; i_p < a_p.length; p = a_p[++i_p]) if (!p.alive) { S.pedById.delete(p.id); if (p.spot >= 0 && S.spotOwner[p.spot] === p.id) S.spotOwner[p.spot] = -1; }
      compactAlive(S.peds);
      S.onWalk.forEach(keepOnEdge); // (forEach, not for-of over entries: a [k, l] array per sidewalk)
    }
    if (deadP || S.vehicles.length !== nV) buildGrids(S); // (they hold places in these lists: what's put down next in this step looked up the wrong people, and a bus came down on a man crossing)
  }
  private footSeen = new Set<number>();
  private walkSet = new Set<number>();
  private sepParity = 0;

  private clearFar() {
    const S = this.core;
    for (const v of S.vehicles) if (v.cop?.role !== 'mission' && hyp(v.x - S.focus.x, v.z - S.focus.z) > S.ringV[1]) despawnVehicle(S, v);
    for (const p of S.peds) if (!p.castId && !p.scriptId && !p.regular && hyp(p.x - S.focus.x, p.z - S.focus.z) > S.ringP[1]) despawnPed(S, p);
    S.vehicles = S.vehicles.filter((v) => v.alive);
    S.peds = S.peds.filter((p) => p.alive);
    for (const [k, l] of S.onWalk) S.onWalk.set(k, l.filter((p) => p.alive));
  }

  private writeViews(alpha: number) {
    this.wild.writeViews(alpha);
    this.writePolice();
    this.writeVehicleViews(alpha);
    this.writePedViews(alpha);
  }
  private writeVehicleViews(alpha: number) {
    const S = this.core;
    const vs = this.vehicles as TrafficVehicleView[];
    while (vs.length < S.vehicles.length) vs.push({ id: 0, vclass: 'sedan', variant: 0, x: 0, y: 0, z: 0, yaw: 0, speed: 0, lights: 0, state: '', rearOpen: false });
    vs.length = S.vehicles.length;
    for (let i = 0; i < S.vehicles.length; i++) {
      const v = S.vehicles[i], o = vs[i];
      o.id = v.id; o.vclass = v.vclass; o.variant = v.variant; o.lights = v.lights;
      const va = v.lodN && v.lodN > 1 ? Math.min(1, ((S.t - (v.lodT ?? S.t)) / this.dt + alpha) / v.lodN) : alpha;
      o.x = v.px + (v.x - v.px) * va; o.z = v.pz + (v.z - v.pz) * va; o.y = heightAt(o.x, o.z);
      let dy = v.yaw - v.pyaw; if (dy > Math.PI || dy < -Math.PI) dy -= 2 * Math.PI * Math.round(dy / (2 * Math.PI)); // (shortest-way yaw blend, inline: a call here boxed its doubles)
      o.yaw = v.pyaw + dy * va + v.pslip + (v.slip - v.pslip) * va; o.speed = v.v;
      o.state = v.state === 'drive' ? (v.blockedBy ? (v.blockedBy === 'red' ? 'stopped' : 'yielding') : v.v < 0.3 ? 'queue' : v.lcT < 1 ? 'laneChange' : 'drive')
        : v.state === 'doubleParked' ? 'doublePark' : v.state === 'curb' ? (v.stopKind || 'pickup') : v.state;
      o.rearOpen = v.state === 'doubleParked' && v.stopKind === 'delivery';
    }
  }
  private writePedViews(alpha: number) {
    const S = this.core;
    const ps = this.peds as PedView[];
    while (ps.length < S.peds.length) ps.push({ startled: false, id: 0, archetype: '', nerve: 0.5, onRoad: false, carry: '', cast: '', regular: '', umbrella: false, dropped: false, x: 0.5, y: 0.5, z: 0.5, yaw: 0.5, turnTo: 0.5, speed: 0.5, state: '', variant: 0.5, pose: undefined, seat: undefined, sitting: undefined, brace: undefined, lookX: NaN, lookZ: NaN, groupId: 0 }); // (every field up front: one shape)
    ps.length = S.peds.length; let pl: { x: number; z: number } | null = null; for (let i = 0; i < S.actors.length; i++) if (S.actors[i].kind === 'player') { pl = S.actors[i]; break; }
    for (let i = 0; i < S.peds.length; i++) {
      const p = S.peds[i], o = ps[i];
      o.id = p.id; o.archetype = p.arch.def.id; o.nerve = p.nerve; o.onRoad = p.onRoad; o.carry = p.carry ?? ''; o.umbrella = S.rain > p.umb; o.dropped = this.bags.has(p.id); o.cast = p.castId ?? ''; o.regular = p.regular ?? ''; const pa = p.lodN && p.lodN > 1 ? Math.min(1, ((S.t - (p.lodT ?? S.t)) / this.dt + alpha) / p.lodN) : alpha; o.x = p.px + (p.x - p.px) * pa; o.z = p.pz + (p.z - p.pz) * pa;
      // sidewalk top = road surface + kerb (src/shared/terrain.ts); in the roadway = road surface
      o.y = heightAt(o.x, o.z) + (p.y > 0 ? CURB_HEIGHT : 0) + (p.yOff ?? 0); // (yOff: standing on something, e.g. the coffee van's floor)
      let dy = p.yaw - p.pyaw; if (dy > Math.PI || dy < -Math.PI) dy -= 2 * Math.PI * Math.round(dy / (2 * Math.PI));
      o.yaw = p.pyaw + dy * pa; o.speed = p.state === 'walk' && p.v < 0.7 && p.got < 0.15 && p.v > p.got + 0.2 ? Math.max(0, p.got) : p.v; o.variant = p.variant; o.turnTo = p.faceYaw ?? p.cutTurn ?? p.yawGoal ?? o.yaw;
      if (p.state === 'bench') { o.pose = 'sit'; o.seat = ParkLife.SEAT_H; } else if (p.stool && p.state === 'vendor') { const y = o.y - (p.yOff ?? 0); o.pose = 'sit'; o.seat = undefined; if (!o.sitting) o.sitting = { top: 0.5, floor: 0.5, table: 0.5 }; o.sitting.top = y + 0.77; o.sitting.floor = y + 0.06; o.sitting.table = y + 1.05; }
      else if (o.pose) { o.pose = undefined; o.seat = undefined; }
      if (o.sitting && !(p.stool && p.state === 'vendor')) o.sitting = undefined;
      { const b = S.gust ? this.park.brace(p) : ''; if (b || o.brace) o.brace = b; }
      o.state = p.state === 'act' ? actState(p.actName) : p.state === 'walk' && this.scenarios.isDrunk(p.id) ? 'drunk' : p.state === 'free' ? (p.jaywalking ? 'jaywalking' : p.then === 'flee' ? 'flee' : 'stepping') : p.onRoad ? (p.jaywalking ? 'jaywalking' : 'crossing') : p.state;
      p.vi = i; o.startled = S.t - p.startT < 0.6; o.groupId = 0; if (pl && p.eyesT > S.t) { o.lookX = pl.x; o.lookZ = pl.z; } else { o.lookX = NaN; o.lookZ = NaN; }
    }
    // company: one id for the group, and they turn to each other now and then as they talk (from the clock and the ids: no draws)
    for (let i = 0; i < S.peds.length; i++) {
      const p = S.peds[i]; if (p.mate === undefined) continue;
      const L = S.pedById.get(p.mate); if (!L || !L.alive || S.peds[L.vi] !== L) continue;
      const a = ps[i], b = ps[L.vi]; a.groupId = b.groupId = L.id;
      if ((p.state !== 'walk' && p.state !== 'waitCross') || (L.state !== 'walk' && L.state !== 'waitCross') || Math.abs(a.x - b.x) > 3 || Math.abs(a.z - b.z) > 3) continue;
      const c = (S.t + L.id * 3.7) % 11;
      if (c < 3) { if (a.lookX !== a.lookX) { a.lookX = b.x; a.lookZ = b.z; } } else if (c > 4 && c < 6.5 && b.lookX !== b.lookX) { b.lookX = a.x; b.lookZ = a.z; }
    }
  }

  private writePolice() {
    const out = this.policeViews, S = this.core; let n = 0;
    // (view objects reused in place, every field up front: one shape)
    for (let i = 0; i < S.vehicles.length; i++) {
      const v = S.vehicles[i], c = v.cop;
      if (c && (!c.role || c.role === 'police')) {
        const o = out[n] ?? (out[n] = { id: 0, kind: 'car', x: 0, z: 0, yaw: 0, speed: 0, mode: '', siren: false, agentId: 0, arrived: false, done: false }); n++;
        o.id = c.id; o.kind = 'car'; o.x = v.x; o.z = v.z; o.yaw = v.yaw; o.speed = v.v; o.mode = c.mode; o.siren = c.siren; o.agentId = v.id; o.arrived = c.arrived; o.done = !!c.done;
      }
    }
    for (let i = 0; i < S.peds.length; i++) {
      const p = S.peds[i], c = p.cop2 ?? (p.cop && p.alive ? STREET_COP : null); // (an officer of the street's own: gameplay may take him on by his ped id)
      if (c) {
        const o = out[n] ?? (out[n] = { id: 0, kind: 'car', x: 0, z: 0, yaw: 0, speed: 0, mode: '', siren: false, agentId: 0, arrived: false, done: false }); n++;
        o.id = p.id; o.kind = 'foot'; o.x = p.x; o.z = p.z; o.yaw = p.yaw; o.speed = p.v; o.mode = c.mode; o.siren = false; o.agentId = p.id; o.arrived = c.arrived; o.done = !!c.done;
      }
    }
    while (out.length > n) out.pop();
  }
  private policeViews: PoliceView[] = [];
  /** Police agents (cars also appear in `vehicles` as vclass 'police'; foot cops in `peds`). */
  get police(): readonly PoliceView[] { return this.policeViews; }

  // ---------------------------------------------------------------- mission agents (agents.ts)
  /** Start a live quarry, tail, pursuer or driver. Returns the ped / vehicle id, or -1 (and event missionAgent
   *  {id, what: 'failed', reason}). */
  startAgent(spec: AgentSpec): number { return this.agents.start(spec); }
  /** Every running mission agent: where it is, distance to its target, line of sight, cornered, suspicion. */
  get agentStates(): readonly MissionAgentView[] { return this.agents?.views ?? []; }
  /** Gameplay's raycast for this agent (true / false), instead of the street-level test; null hands it back. */
  setAgentSight(id: string, visible: boolean | null) { this.agents.setSight(id, visible); }
  /** remove (default) | ambient: back into the crowd | hold: stands where they are */
  stopAgent(id: string, how: 'remove' | 'ambient' | 'hold' = 'remove'): boolean { return this.agents.stop(id, how); }
  /** Test bot only: allows `ghost` drivers. */
  enableDebugDriver(on: boolean) { this.agents.debugDriver = on; }
  private agents!: MissionAgents;

  /** A march up a street: `begin({route, abreast, count})`, then `lead(x, z)` every frame (or `walk(speed)`), `gather(x, z, r, yaw)`, `end()`. Event `march` {phase: start | gather | end}. */
  get march(): March { return (this.core.march ??= new March(this.core)); }

  // ---------------------------------------------------------------- police (Gameplay keeps the decisions; the sim moves them)
  /** Spawn a police car on the nearest lane or a foot cop on the nearest sidewalk. Returns the police id (== agent id), or -1. */
  /** `respondTo`: start a car about 25 s of siren driving from that point (a unit already on patrol nearby); x/z are then ignored. */
  /** `ped`: that beat cop of the street, where he is, instead of a new man; despawnPolice then only gives him back to his beat. */
  /** A foot officer asked for right beside a radio car that stands (its door) gets out of that car: event `carDoor`; two at most. despawnPolice then sends him back to it. */
  spawnPolice(opts: { kind: 'foot' | 'car'; ped?: number; x: number; z: number; precinct?: string; siren?: boolean; respondTo?: { x: number; z: number } }): number {
    const r = spawnCop(this.core, opts); return r ? r.cop.id : -1;
  }
  setPoliceGoal(id: number, goal: PoliceGoal): boolean {
    const a = this.copAgent(id); if (!a) return false;
    if (a.cop.kind === 'car' && crewOut(this.core, a.cop)) { a.cop.next = goal; return false; } // (nobody at the wheel: they are out in the street, and it goes once they are back in)
    setCopGoal(this.core, a.cop, a.agent, goal); return true;
  }
  /** Siren on/off for a police car. */
  setSiren(id: number, on: boolean) { const a = this.copAgent(id); if (a) a.cop.siren = on; }
  /** A radio car that has arrived lets its officer out on the side of (x,z): his police id (a foot officer from now on), or -1.
   *  The car waits for him with its lights on; `policeLeave(his id)` sends him back to it. Event `carDoor`. */
  officerOut(id: number, x: number, z: number): number {
    const a = this.copAgent(id); if (!a || a.cop.kind !== 'car') return -1;
    return officerOut(this.core, a.agent as Vehicle, x, z)?.id ?? -1;
  }
  /** Called off: on foot back to the beat or to his car, which drives away; nobody vanishes in plain sight. */
  policeLeave(id: number): boolean { const a = this.copAgent(id); if (!a) return false; policeLeave(this.core, a.agent, a.cop.kind === 'car'); return true; }
  /** Off duty: who came by car walks back and gets in, the car drives off, a man on foot is one of the street's again. They go for good once nobody sees them. */
  despawnPolice(id: number): boolean {
    const a = this.copAgent(id); if (!a) return false;
    removePolice(this.core, a.agent, a.cop.kind === 'car'); return true;
  }
  private copAgent(id: number) {
    for (const v of this.core.vehicles) if (v.cop?.id === id && v.alive) return { cop: v.cop, agent: v as Vehicle | Ped };
    const p = this.core.pedById.get(id);
    if (p?.alive && p.cop) return { cop: p.cop2 ?? (p.cop2 = { ...STREET_COP, id: p.id, route: [] }), agent: p as Vehicle | Ped };
    return null;
  }

  // ---------------------------------------------------------------- emergency, service, cab rides
  /** Send an ambulance (or a fire engine + ladder truck) to a scene, sirens on. Returns vehicle ids.
   *  Events: dispatched, responderArrived {id, role}, responderLeft. */
  dispatch(role: 'ambulance' | 'fire', x: number, z: number): number[] { return dispatchResponders(this.core, role, x, z); }
  /** Player cab: the nearest free cab comes to the kerb by (x,z). Returns cab id or -1. Event `cabReady {cabId}` when waiting. */
  callCab(x: number, z: number): number { return callCab(this.core, x, z); }
  /** Player gets in: the cab drives to `dest` by the legal shortest route. Events: cabTurnAhead {dir, street, distance}, cabRideArrived. */
  boardCab(cabId: number, dest: { x: number; z: number }): boolean { return boardCab(this.core, cabId, dest); }
  /** Player gets out (or cancels): the cab goes back to cruising. */
  leaveCab(cabId: number): boolean { return leaveCab(this.core, cabId); }
  private ambulanceT = 120;

  // ---------------------------------------------------------------- kerbside rules, enforcement, tows, street cleaning
  private parking!: Parking;
  // ---------------------------------------------------------------- ambient scenarios (scenarios.ts)
  private linger!: Linger;
  private scenarios!: Scenarios;
  /** Scenario sets near the focus (stoop, cards, hydrant, drunk, sweep) with their props for the renderer. */
  /** Small moments on ordinary corners (scenes.ts). `wonders`: narrative's content/wonders.json `wonders` (their hours, weather and days between win over
   *  the sim's table); `places`: where a kind of place is, e.g. { payphone: [{x, z, yaw}], steam: [...] }, (-sin yaw, -cos yaw) to where a person stands at it;
   *  `more`: scenes in the sim's own format. May be called before load, and again. Event `scene` {id, phase, cue?, ped?, line?, x, z}. */
  setScenes(o: { wonders?: Parameters<Scenes['merge']>[0]; places?: Record<string, { x: number; z: number; yaw?: number }[]>; more?: Scene[] }): void { this.withScenes((s) => { if (o.more) s.add(o.more); if (o.wonders) s.merge(o.wonders); for (const k in o.places) s.setPlaces(k, o.places[k]); }); }
  /** The thing a scene needs (steam, the silk, the grinder's truck, the bell) is there: it may start. */
  sceneReady(id: string, on = true): void { this.withScenes((s) => s.ready(id, on)); }
  /** Whenever they change: the date ('1974-07-11'), and whether a mission or a chase is on (no scene starts, the one on ends). */
  sceneState(o: { date?: string; quiet?: boolean }): void { this.withScenes((s) => { if (o.date !== undefined) s.date = o.date; if (o.quiet !== undefined) s.quiet = o.quiet; }); }
  scenes!: Scenes; private scenesLater: ((s: Scenes) => void)[] = [];
  private withScenes(f: (s: Scenes) => void) { if (this.scenes) f(this.scenes); else this.scenesLater.push(f); }
  get scenarioViews(): readonly ScenarioView[] { return this.scenarios?.views ?? []; }
  /** Scenarios started so far, by kind. */
  get scenarioStats() { return { ...this.scenarios.started }; }
  /** Air temperature (F) from gameplay/weather: open hydrants on hot afternoons (>= 85 F), more stoop sitting when warm. */
  setTemperature(f: number) { this.scenarios.tempF = f; }
  // ---------------------------------------------------------------- loose horses (horse.ts)
  private horses!: Horses;
  /** A loose horse on the street (side quest "The Runaway from the Garden", a bolted carriage horse). Returns its id. */
  spawnHorse(x: number, z: number, variant = 0): number { return this.horses.spawn(x, z, variant); }
  /** Sugar lure held out at (x, z) (null = put away): a calm horse within 18 m walks over and eats. */
  horseLure(id: number, at: { x: number; z: number } | null): boolean { return this.horses.lure(id, at); }
  /** Caught: it follows that actor (e.g. 'player') at a walk; null lets go. */
  horseLead(id: number, actorId: string | null): boolean { return this.horses.lead(id, actorId); }
  removeHorse(id: number) { this.horses.remove(id); }
  /** Loose horses: position, state and calm (0..1). */
  get horseStates() { return this.horses.list.map((h) => ({ id: h.id, x: h.x, z: h.z, state: h.state, calm: +h.calm.toFixed(2) })); }
  // ---------------------------------------------------------------- traffic incidents (incidents.ts)
  private incidents!: Incidents;
  /** Fender-benders in progress (cars, drivers, where, until). */
  get trafficIncidents() { return this.incidents.active; }
  /** Counts: fenderBenders, roadRage, hornChains, chainHonks. */
  get incidentStats() { return { ...this.incidents.stats }; }
  /** Mean seconds between ambient fender-benders near the focus (default 150; 0 turns them off, e.g. in missions). */
  setIncidentRate(meanSeconds: number) { this.incidents.benderEvery = meanSeconds; }
  /** Stage a fender-bender now near (x, z) if traffic there allows; returns its id or 0. */
  stageFenderBender(x?: number, z?: number): number { return this.incidents.stage(x, z); }
  // ---------------------------------------------------------------- memory of the player (memory.ts)
  private memory!: Memory;
  /**
   * Gameplay: something the player did at (x, z) that the street remembers: helped | tipped | bumped | knockdown |
   * reckless | theft | robbed | assault | gunfire | killed. The block's reputation shifts (decays over ~15 min
   * half-life) and witnesses within the kind's radius remember it personally (~10 min); `pedId` = the person it
   * was done to/for. Player bumps, `kill(..., byPlayer)` and `emit({..., byPlayer})` are recorded automatically.
   */
  remember(kind: MemKind, x: number, z: number, opts: { witnessR?: number; pedId?: number } = {}) { this.memory.remember(kind, x, z, opts); }
  /**
   * How the player looks to the street, for remarks from people close by and facing them (`pedGreets`, context = the look, `look: true`; one
   * at a time, 12 s to 2 min apart). The first that holds of wanted | bad_driving | bruised | sharp, or null. `quiet`: a mission scene or line is
   * playing, and nobody on the street says anything. Call it when either changes, or every second.
   */
  setPlayerLook(look: PlayerLook | null, quiet = false) { if (this.memory) this.memory.setLook(look, quiet); else this.lookEarly = [look, quiet]; }
  /** told before the lanes were loaded */ private lookEarly?: [PlayerLook | null, boolean];
  /** The player's standing on the block at (x, z): `{score, last, ago}` (score < 0 = feared/resented). */
  reputation(x: number, z: number) { return this.memory.reputation(x, z); }
  /** This person's grudge against the player (0..3). */
  grudge(pedId: number): number { const p = this.core.pedById.get(pedId); return p ? this.memory.grudgeOf(p) : 0; }
  /** Greetings emitted so far (`pedGreets` events). */
  get greetings() { return this.memory.greetings; }
  /** Day of week for kerb rules (0 Sun .. 6 Sat; default Friday, 21 June 1974). */
  setDay(dow: number) { this.core.dow = this.parking.dow = ((Math.floor(dow) % 7) + 7) % 7; }
  /** Can a car park at this kerb now (or at `minute`/`dow`)? Reasons, tow-away and fine tier. */
  parkingRule(x: number, z: number, minute?: number, dow?: number): ParkingRule { return this.parking.rule(x, z, minute, dow); }
  /** Hydrant positions on the kerbs near a point (the same ones the rules use; place props here). */
  hydrantsNear(x: number, z: number, r: number) { return this.parking.hydrantsNear(x, z, r); }
  /** A parked car the sim should enforce against (the player's). Events: ticketIssued, towDispatched, vehicleTowed. */
  registerParkedCar(id: string, x: number, z: number) { this.parking.register(id, x, z); }
  unregisterParkedCar(id: string) { this.parking.unregister(id); }

  // ---------------------------------------------------------------- traffic-signal heads (engine props)
  private heads: SignalHead[] | null = null;
  private signalWriter: SignalWriter | null = null;
  /**
   * Static list of signal heads to place (call after load): one vehicle head per signalised approach and a
   * pedestrian WALK/DON'T WALK head at each crosswalk end. Use this, not the OSM POIs: it includes the
   * junctions the sim signalises itself, so every lit head is one the cars obey.
   */
  signalHeads(): readonly SignalHead[] { return (this.heads ??= buildSignalHeads(this.core.net)); }
  /** Per-frame states, one byte per head (SignalState: 0 dark, 1 red, 2 yellow, 3 green, 4 DON'T WALK, 5 flashing, 6 WALK). */
  signalStates(out?: Uint8Array): Uint8Array {
    const h = this.signalHeads(); const o = out && out.length >= h.length ? out : new Uint8Array(h.length);
    if (this.signalWriter?.net !== this.core.net) this.signalWriter = new SignalWriter(this.core.net, h);
    this.signalWriter.write(this.core.t, o); return o;
  }

  // ---------------------------------------------------------------- street graph queries
  /**
   * Real intersections (lane-graph junctions where 2+ named streets meet) within `radius` of a point,
   * nearest first. For chokepoints and roadblocks; `armYaw` are the yaws of the approach roads
   * (direction pointing away from the junction) so a car can be placed across one.
   */
  nearestIntersections(x: number, z: number, radius: number, max = 16) {
    const net = this.core.net, out: { id: number; x: number; z: number; dist: number; signal: boolean; streets: string[]; armYaw: number[] }[] = [];
    net.g.junctions.forEach((J, id) => {
      const d = hyp(J.x - x, J.z - z); if (d > radius || edgeDistance(J.x, J.z) < 0) return;
      const streets = [...new Set(J.arms.map((a) => net.roadName(a.road)).filter((n) => n))];
      if (streets.length < 2) return; // bends and mid-block merges aren't chokepoints
      out.push({ id, x: J.x, z: J.z, dist: d, signal: net.isSignal(id), streets, armYaw: J.arms.map((a) => Math.atan2(-a.dirX, -a.dirZ)) });
    });
    return out.sort((a, b) => a.dist - b.dist).slice(0, max);
  }

  // ---------------------------------------------------------------- subway (logical layer over the street entrances)
  private subway!: Subway;
  /** Stations (clusters of street entrances) with their line, name and entrances. */
  subwayStations(): readonly Station[] { return this.subway.stations; }
  /** Next trains at a station, both directions, soonest first (deterministic timetable). */
  nextTrains(stationId: number, n = 4): TrainCall[] { return this.subway.nextTrains(stationId, n); }
  /** Seconds a train takes from leaving one station to arriving at another on the same line (and which way). */
  trainTravel(fromStation: number, toStation: number) { return this.subway.trainTravel(fromStation, toStation); }
  /** Subway trains on the lines now (positions between stations, dwelling flag, whole-car art). */
  subwayTrains() { return this.subway.trains(); }
  /** RIZO 147: whole-car art on the next train to start a run; returns its id and station times. */
  paintTrain(line: string, dir: 'uptown' | 'downtown', artId: string, car = 3) { return this.subway.paintTrain(line, dir, artId, car); }
  /** Riders waiting on the platforms. */
  platformCrowd(stationId: number) { return this.subway.platformCrowd(stationId); }
  stationNear(x: number, z: number, r = 150): number { return this.subway.stationNear(x, z, r); }
  /** Send a pedestrian down the nearest station's stairs (they leave the street; counted on the platform). */
  boardSubway(pedId: number): boolean {
    const p = this.core.pedById.get(pedId); if (!p || !p.alive) return false;
    const st = this.subway.stationNear(p.x, p.z, 400); if (st < 0) return false;
    const e = this.subway.stations[st].entrances.reduce((b, q) => (hyp(q.x - p.x, q.z - p.z) < hyp(b.x - p.x, b.z - p.z) ? q : b));
    setPedGoal(this.core, p, { kind: 'goto', x: e.x, z: e.z, then: 'subway' }); return true;
  }
  /** Subway counters (tests/debug). */
  /** Wrong-way pursuit decisions so far: considered, taken, and rejections by reason (module-wide counters). */
  debugContraflow(): Record<string, number> { return { ...contraStats }; }
  debugSubway() { return { stations: this.subway.stations.length, arrivals: this.subway.arrivals, boarded: Math.round(this.subway.boarded), alighted: this.subway.alighted }; }

  // ---------------------------------------------------------------- doors (interiors hand-off)
  private doors!: Doors;
  /** Doors near the player (from interiors `doorsForChunk`): pedestrians use them. Re-sending an id updates it. */
  setDoors(doors: DoorRec[]) { this.doors.set(doors); }
  /** Override per-kind door rates (interiors tuning); unspecified fields keep the built-in table (DOOR_RATES). */
  setDoorRates(t: Record<string, Partial<DoorRate>>) { this.doors.setRates(t); }
  clearDoors(ids?: string[]) { this.doors.clear(ids); }
  /** An interior occupant walks out onto the street. Returns the ped id or -1. Event `pedExitedDoor`. */
  exitFromDoor(doorId: string, archetypeId?: string): number { return this.doors.exitFromDoor(doorId, archetypeId); }
  /** A street ped goes in through a door. Event `pedEnteredDoor {doorId, pedId, archetype}` at the threshold. */
  enterDoor(pedId: number, doorId: string): boolean { const p = this.core.pedById.get(pedId); return !!p && p.alive && this.doors.enterDoor(p, doorId); }
  // ---------------------------------------------------------------- street vendors (vendors.ts)
  private vendors!: Vendors;
  /** Vendors near the focus: stall/cart props and their state (engine renders the props, characters the people). */
  get vendorViews(): readonly VendorView[] { return this.vendors?.views ?? []; }
  /** The slice's named regulars (newsstand, shoeshine, the 23rd St patrolman): who, where, and what they're doing. */
  get regularViews(): readonly RegularView[] { return this.regulars?.views ?? []; }
  regulars!: Regulars;
  /** Gameplay: the vendor was robbed etc. (`flee` | `cower`, optionally away from x,z). */
  vendorCommand(vendorId: string, cmd: { type: 'flee' | 'cower'; x?: number; z?: number }): boolean { return this.vendors.command(vendorId, cmd); }
  /** Gameplay notices: `cartOverturned` (right it, close 2 h), `vendorSale` (serve + make change), `monteFolded` (crew walks off). */
  vendorNotice(n: { kind: 'cartOverturned' | 'vendorSale' | 'monteFolded'; vendor: string; good?: string }): boolean { return this.vendors.notice(n); }
  private parked!: ParkedCars;
  /**
   * Parked cars along the kerbs within r of (x, z): static instances for the traffic renderer. Deterministic
   * per place and day; they follow the kerb rules (hydrants, bus stops, corners, avenue rush-hour no-standing,
   * the alternate-side cleaning window), so refresh when the focus moves ~100 m or on the quarter hour.
   * Fields: x, z, yaw (heading = (-sin, -cos)), vclass, variant, len, wid (+ lane, s, side for debugging).
   */
  parkedCars(x: number, z: number, r: number): ParkedCar[] { const out = this.parked.near(x, z, r); this.edgeParked?.near(x, z, r, this.core.minute, this.parking.dow, out); return out; }
  /** the curbs just beyond the traffic map (lane -1) */ private edgeParked: EdgeParking | null = null;
  /** Vehicles' cart physics: a cart came to rest somewhere else after a shove (call once it settles). */
  vendorCartMoved(vendorId: string, x: number, z: number, yaw: number): boolean { return this.vendors.cartMoved(vendorId, x, z, yaw); }
  /** Quest dressing on a vendor's view (vehicles' VendorDressing; foreshadow states). `variant` overrides the brand pick; null clears. */
  /** Narrative events: the stall stays away n game days (ev_cart_fire lost) / the player eats free there n days (saved). */
  vendorClosedDays(vendorId: string, days: number): boolean { return this.vendors.closeDays(vendorId, days); }
  vendorFreeDays(vendorId: string, days: number): boolean { return this.vendors.freeForDays(vendorId, days); }
  /** Neighbourhood goodwill toward the player on the block at (x, z) (narrative's blockGoodwill; + good, - bad). */
  addBlockGoodwill(x: number, z: number, amount: number) { this.memory.goodwill(x, z, amount); }
  setVendorDress(vendorId: string, dress: Record<string, unknown> | null, variant?: number): boolean { return this.vendors.setDress(vendorId, dress, variant); }
  debugVendors() { return { count: this.vendors.count, byKind: this.vendors.byKind(), sales: this.vendors.sales, scatters: this.vendors.scatters, movedOn: this.vendors.movedOn, calls: this.vendors.calls }; }

  // ---------------------------------------------------------------- handing a ped to gameplay (brawls)
  /**
   * Gameplay takes over a pedestrian's movement (a shoved man turned brawler, an angry vendor): the sim
   * stops moving it, never despawns it, and draws it wherever `moveReleasedPed` puts it, until `reclaimPed`
   * (or its death). Returns false for unknown/dead peds.
   */
  /**
   * A short one-off action played in place (gameplay: `shove` on shovedBack, `point`, `shout`...): the ped
   * holds still for `duration` s with PedView.state `act:<name>` and then carries on. Emits `pedAct`.
   */
  pedAct(pedId: number, act: string, duration = 0.9): boolean {
    const p = this.core.pedById.get(pedId); if (!p || !p.alive || p.state === 'dead' || p.state === 'external') return false;
    if (p.vendor && p.state === 'vendor') { this.core.emit('pedAct', { id: p.id, act, vendor: p.vendor }); return true; } // a stall vendor stays put; the animation plays at the cart
    setPedGoal(this.core, p, { kind: 'act', name: act, duration });
    this.core.emit('pedAct', { id: p.id, act }); return true;
  }
  releasePed(pedId: number): boolean {
    const p = this.core.pedById.get(pedId); if (!p || !p.alive || p.state === 'dead') return false;
    if (p.vendor && p.state === 'vendor') this.vendors.setReleased(pedId, true);
    p.goal = null; p.path = []; p.state = 'external'; p.v = 0; return true;
  }
  moveReleasedPed(pedId: number, x: number, z: number, yaw: number, speed = 0): boolean {
    const p = this.core.pedById.get(pedId); if (!p || p.state !== 'external') return false;
    p.px = p.x; p.pz = p.z; p.x = x; p.z = z; p.yaw = yaw; p.v = speed; return true;
  }
  /** The nearest place to stand on a sidewalk (null: none within r, or the lanes are not loaded yet). */
  sidewalkSpot(x: number, z: number, r = 60): { x: number; z: number } | null {
    if (!this.net) return null;
    let bd = r, out: { x: number; z: number } | null = null; const net = this.net, q4 = [0, 0, 0, 0];
    for (const e of net.sidewalksNear(x, z, r, new Set())) {
      const E = net.g.walkEdges[e]; if (E.kind !== WalkKind.Sidewalk) continue; const pr = projectOnPoly(E.pts, x, z); if (pr.d >= bd) continue;
      sampleAt(E.pts, net.walkCum[e], pr.s, q4); if (edgeDistance(q4[0], q4[1]) > 1.5) { bd = pr.d; out = { x: q4[0], z: q4[1] }; continue; }
      // (the sidewalk goes on past where the player may go: its nearest piece inside)
      for (let q = 0; q <= net.walkLen[e]; q += 1) { sampleAt(E.pts, net.walkCum[e], q, q4); const d = hyp(q4[0] - x, q4[1] - z); if (d < bd && edgeDistance(q4[0], q4[1]) > 1.5) { bd = d; out = { x: q4[0], z: q4[1] }; } }
    }
    return out;
  }
  /** Hand it back: it walks to the nearest sidewalk and carries on (a vendor goes back to the stall). */
  reclaimPed(pedId: number): boolean {
    const S = this.core, p = S.pedById.get(pedId); if (!p || p.state !== 'external') return false;
    if (p.vendor) { this.vendors.setReleased(pedId, false); return true; }
    let be = -1, bd = 60, bs = 0;
    for (const e of this.net.sidewalksNear(p.x, p.z, 60, new Set())) { const pr = projectOnPoly(this.net.g.walkEdges[e].pts, p.x, p.z); if (pr.d < bd) { bd = pr.d; be = e; bs = pr.s; } }
    if (be < 0) { despawnPed(S, p); return true; }
    sampleAt(this.net.g.walkEdges[be].pts, this.net.walkCum[be], bs, tmp4);
    p.toEdge = be; p.toS = bs; p.state = 'free'; p.tx = tmp4[0]; p.tz = tmp4[1]; p.then = 'attach';
    S.emit('pedCalmed', { id: p.id }); return true;
  }

  debugDoors() { return { doors: this.doors.count, entered: this.doors.entered, exited: this.doors.exited }; }

  // ---------------------------------------------------------------- violence and theft (gameplay)
  /** Stop simulating a pedestrian and leave the body for `bodySeconds`. */
  kill(pedId: number, bodySeconds = 120, byPlayer = false): boolean {
    const p = this.core.pedById.get(pedId); if (!p || !p.alive) return false;
    if (byPlayer) this.memory.remember('killed', p.x, p.z);
    killPed(this.core, p, bodySeconds); this.core.react!.down(pedId, p.x, p.z, bodySeconds); return true;
  }
  /**
   * The player takes a sim car. The car leaves the sim (the engine spawns its own drivable copy from
   * the returned class/variant/pose); its driver steps out at the kerb and gives chase on foot for a
   * few seconds. Emits `vehicleStolen {vehicleId, ownerPedId, x, z}`.
   */
  takeVehicle(vehicleId: number): { ownerPedId: number; vclass: string; variant: number; x: number; z: number; yaw: number } | null {
    const S = this.core, v = S.vehicles.find((w) => w.id === vehicleId && w.alive);
    if (!v || v.cop) return null;
    const res = { ownerPedId: -1, vclass: v.vclass as string, variant: v.variant, x: v.x, z: v.z, yaw: v.yaw };
    despawnVehicle(S, v);
    const arch = S.reg.list.find((a) => a.def.id === 'npc.commuter') ?? S.reg.list.find((a) => a.behaviour === 'walker');
    const owner = arch ? spawnPedNear(S, res.x, res.z, arch, 30) : null;
    if (owner) {
      res.ownerPedId = owner.id; owner.nerve = Math.max(owner.nerve, 0.6);
      setPedGoal(S, owner, { kind: 'follow', target: 'player', maxSpeed: 4.2, urgent: true, until: S.t + S.rng.range(6, 10) });
    }
    S.emit('vehicleStolen', { vehicleId, ownerPedId: res.ownerPedId, x: res.x, z: res.z });
    return res;
  }

  /** Road (block-face) id of the sidewalk nearest to (x,z), or -1. Use with footTraffic(). */
  blockAt(x: number, z: number): number {
    const g = this.net.g;
    let best = -1, bd = 25;
    for (const e of this.net.sidewalksNear(x, z, 25, new Set())) { const d = projectOnPoly(g.walkEdges[e].pts, x, z).d; if (d < bd) { bd = d; best = g.walkEdges[e].owner; } }
    return best;
  }
  /** Rolling average of pedestrians entering this block's sidewalks per minute (both sides). Only blocks
   *  near the sim focus are observed; elsewhere it holds its last value (Economy can blend with time of day). */
  footTraffic(blockId: number): number { return this.core.footAvg[blockId] ?? 0; }

  setExternalActors(actors: Actor[]): void { if (this.core) this.core.actors = actors.slice(); }

  /** The engine's word for what the street sees (src/engine/streetSees.ts). Plain shots come through `emit` ('gunfire'); here a shot only counts for whom it hit. */
  street(e: { kind: 'shot' | 'blow' | 'gunOut' | 'gunAway'; by?: string; byPlayer?: boolean; x: number; y?: number; z: number; victim?: string; down?: boolean; killed?: boolean }): void {
    if (!this.core?.react) return;
    if (e.kind === 'gunOut' || e.kind === 'gunAway') { this.emit({ type: 'gun', x: e.x, y: e.y, z: e.z, drawn: e.kind === 'gunOut', by: e.byPlayer || !e.by || e.by === 'player' ? undefined : e.by }); return; }
    const id = e.victim?.startsWith('ped:') ? +e.victim.slice(4) : NaN; if (e.killed) return; // (the dead: kill())
    if (!Number.isInteger(id)) { if (e.kind === 'blow') this.emit({ type: 'punch', x: e.x, y: e.y, z: e.z, byPlayer: !!e.byPlayer }); return; }
    if (e.down) { const p = this.core.pedById.get(id); this.emit({ type: 'personDown', pedId: id, x: p?.x ?? e.x, z: p?.z ?? e.z, seconds: 25 }); }
    else if (e.kind === 'blow') this.emit({ type: 'punch', pedId: id, x: e.x, z: e.z, byPlayer: !!e.byPlayer });
  }
  /**
   * What happens in the street (react.ts answers it): `gunfire` {x, z, y?, loudness?, indoors?}, `punch` {pedId, x, z: where the attacker stands,
   * byPlayer} (pedId may be an occupant's id; left out for a mission's own people: those near still stop and stare), `gun` {drawn, aiming?,
   * yaw?} whenever it changes and while aiming (x, z unused); with `by` ('ped:12', an agent's id) it's someone else's gun, at (x, y?, z):
   * send it again as they move, it lapses after a minute, `personDown`
   * {pedId, x, z, seconds?} / `personUp` {pedId} for anyone lying on the ground that the sim doesn't already have as dead.
   */
  emit(event: { type: 'threat' | 'blockLane' | 'closeStreet' | 'gunfire' | 'punch' | 'gun' | 'personDown' | 'personUp'; x: number; z: number; y?: number; radius?: number; until?: number; loudness?: number; byPlayer?: boolean; indoors?: boolean; pedId?: number; seconds?: number; drawn?: boolean; aiming?: boolean; yaw?: number; by?: string }): void {
    const S = this.core, net = this.net, R = S.react!;
    if (event.type === 'gun' && event.by && event.by !== 'player') { R.setOtherGun(event.by, { drawn: !!event.drawn, aiming: event.aiming, yaw: event.yaw, x: event.x, y: event.y, z: event.z }); return; }
    if (event.type === 'gun') { R.setGun({ drawn: !!event.drawn, aiming: event.aiming, yaw: event.yaw }); this.occ?.setGun(!!event.drawn, !!event.aiming, event.yaw); return; }
    if (event.type === 'personUp') { R.up(event.pedId ?? -1); return; }
    if (!Number.isFinite(event.x) || !Number.isFinite(event.z)) return;
    if (event.type === 'personDown') { R.down(event.pedId ?? -1, event.x, event.z, event.seconds); return; }
    if (event.type === 'punch') {
      if (event.pedId === undefined) { R.fight(event.x, event.z); this.occ?.fight(event.x, event.z, event.y); return; }
      if (event.byPlayer !== false && S.pedById.has(event.pedId)) this.memory.remember('assault', event.x, event.z, { pedId: event.pedId });
      if (!R.punch(event.pedId, event.x, event.z, event.byPlayer !== false) && !this.occ?.punch(event.pedId, event.x, event.z)) {
        const v = S.pedById.get(event.pedId); R.fight(event.x, event.z, v ?? null); this.occ?.fight(event.x, event.z, event.y, v?.x, v?.z); // (a mission's person: the bystanders' half)
      }
      return;
    }
    if (event.byPlayer && (event.type === 'gunfire' || event.type === 'threat')) this.memory.remember(event.type === 'gunfire' ? 'gunfire' : 'assault', event.x, event.z, event.type === 'gunfire' ? { witnessR: Math.min(120, (event.loudness ?? event.radius ?? 120) * 0.6) } : {});
    const until = event.until ?? S.t + 60;
    if (event.type === 'gunfire') {
      const inside = event.indoors ?? !!this.occ?.inside(event.x, event.z, event.y), loud = (event.loudness ?? event.radius ?? 120) * (inside ? 0.4 : 1);
      this.occ?.shot(event.x, event.z, event.y, inside); R.shot(event.x, event.z, loud, inside);
      this.wild.alarm(event.x, event.z, loud * 0.8); this.horses.alarm(event.x, event.z, loud * 0.8);
      for (const v of S.vehicles.filter((w) => hyp(w.x - event.x, w.z - event.z) < loud * 0.5).sort((a, b) => hyp(a.x - event.x, a.z - event.z) - hyp(b.x - event.x, b.z - event.z)).slice(0, 3)) honk(S, v, 'gunfire', 1); // the nearest few lean on the horn, not every car in earshot
    } else if (event.type === 'threat') {
      const r = event.radius ?? 25;
      threaten(S, event.x, event.z, r);
      this.wild.alarm(event.x, event.z, r * 2); this.horses.alarm(event.x, event.z, r * 2);
      for (const v of S.vehicles.filter((w) => hyp(w.x - event.x, w.z - event.z) < r * 1.5).sort((a, b) => hyp(a.x - event.x, a.z - event.z) - hyp(b.x - event.x, b.z - event.z)).slice(0, 2)) honk(S, v, 'threat', 1);
    } else if (event.type === 'blockLane') {
      const r = event.radius ?? 6;
      let best = -1, bs = 0, bd = r;
      const o = [0, 0, 0, 0];
      for (const l of net.lanesNear(event.x, event.z, r + 10, new Set())) {
        const len = net.len[l];
        for (let s = 0; s <= len; s += 1) { sampleAt(net.g.links[l].pts, net.cum[l], s, o); const d = hyp(o[0] - event.x, o[1] - event.z); if (d < bd) { bd = d; best = l; bs = s; } }
      }
      if (best >= 0) S.blocks.push({ link: best, s: bs, until });
    } else if (event.type === 'closeStreet') {
      const r = event.radius ?? 30;
      const o = [0, 0, 0, 0];
      for (const l of net.lanesNear(event.x, event.z, r + 10, new Set())) {
        sampleAt(net.g.links[l].pts, net.cum[l], net.len[l] / 2, o);
        if (hyp(o[0] - event.x, o[1] - event.z) < r + net.len[l] / 2) S.closedRoads.set(net.g.links[l].owner, until);
      }
      // physically stop traffic at the closure: block every lane of those roads at the point nearest the event
      for (const r2 of S.closedRoads.keys()) for (const l of net.roadLanes[r2]) {
        let bs = 0, bd = Infinity;
        for (let s = 0; s <= net.len[l]; s += 2) { sampleAt(net.g.links[l].pts, net.cum[l], s, o); const d = hyp(o[0] - event.x, o[1] - event.z); if (d < bd) { bd = d; bs = s; } }
        if (bd < r) S.blocks.push({ link: l, s: bs, until });
      }
    }
  }

  on(type: SimEventType | string, cb: (e: any) => void): void { (this.listeners.get(type) ?? this.listeners.set(type, []).get(type)!).push(cb); }
  private fire(type: string, e: Record<string, unknown>) {
    if (type === 'subwayEnter' && this.subway) this.subway.riderEntered(e.x as number, e.z as number);
    const l = this.listeners.get(type), any = this.listeners.get('*');
    if (l || any) { e.type = type; e.t = this.core.t; if (l) for (const cb of l) cb(e); if (any) for (const cb of any) cb(e); }
  }

  // ---------------------------------------------------------------- gameplay / narrative hooks
  /**
   * Who could notice an event at (x,z)? `loudness` = audible radius (m), `visibility` = visible radius (m).
   * Peds see within a forward cone (not behind them); drivers see all around but hear less (windows up).
   * Building occlusion is not modelled here: callers raycast against city colliders if they need it.
   */
  perceive(ev: { x: number; z: number; loudness?: number; visibility?: number }): { peds: Witness[]; vehicles: Witness[] } {
    const S = this.core, loud = ev.loudness ?? 0, vis = ev.visibility ?? 0, r = Math.max(loud, vis);
    const peds: Witness[] = [], vehicles: Witness[] = [];
    for (const p of S.peds) {
      const dx = ev.x - p.x, dz = ev.z - p.z, d = hyp(dx, dz); if (d > r) continue;
      const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw), facing = d < 1e-3 ? 1 : (dx * fx + dz * fz) / d;
      const saw = d <= vis && (facing > -0.3 || d < 4), heard = d <= loud;
      if (saw || heard) peds.push({ id: p.id, distance: d, saw, heard, archetype: p.arch.def.id });
    }
    for (const v of S.vehicles) {
      const d = hyp(ev.x - v.x, ev.z - v.z); if (d > r) continue;
      const saw = d <= vis, heard = d <= loud * 0.6;
      if (saw || heard) vehicles.push({ id: v.id, distance: d, saw, heard, archetype: v.arch.def.id });
    }
    peds.sort((a, b) => a.distance - b.distance); vehicles.sort((a, b) => a.distance - b.distance);
    return { peds, vehicles };
  }
  /**
   * "Which Way's Up?": the player gives directions and this person walks them exactly (right or wrong), e.g.
   * [{turn:'straight', blocks:2}, {turn:'left', blocks:1}] from where they stand. Returns the route's end point
   * (or null); `directionsDone {id, x, z, steps, walked}` when they get there (walked < steps: a dead end cut it short).
   */
  walkDirections(pedId: number, steps: { turn: 'left' | 'right' | 'straight'; blocks: number }[]) {
    const p = this.core.pedById.get(pedId); if (!p || !p.alive) return null;
    return walkDirections(this.core, p, steps);
  }
  /** Give one pedestrian a scripted goal (goto / follow / escort / flee / flagDownCar); null clears it. Peds with goals don't despawn. */
  setGoal(pedId: number, goal: PedGoal | { act: string; x?: number; z?: number; duration?: number } | null): boolean {
    const p = this.core.pedById.get(pedId); if (!p || !p.alive) return false;
    // shorthand: {act:'look', x, z} = turn head and body toward a point (a noise, a glimpse) for a few seconds
    if (goal && 'act' in goal) goal = { kind: 'act', name: goal.act, x: goal.x, z: goal.z, duration: goal.duration ?? (goal.act === 'look' ? 2.5 : undefined) };
    // gameplay's witnesses cower for a second at any crime: someone already answering it (react.ts) goes on doing that
    if (goal && goal.kind === 'act' && goal.name === 'cower' && p.rk && this.core.t - p.startT < 2.5) return true;
    if (goal || p.rk !== 'gather') p.rk = '';
    setPedGoal(this.core, p, goal as PedGoal | null); return true;
  }
  /** Race pace (M10): this car's desired speed x mul (0.75..1.35; 1 = normal). Returns false for unknown ids. */
  setVehicleSpeedMul(vehicleId: number, mul: number): boolean {
    const v = this.core.vehicles.find((w) => w.id === vehicleId && w.alive); if (!v) return false;
    v.speedMul = Math.max(0.75, Math.min(1.35, mul)); return true;
  }
  /** Citywide brownout (M18, side-quest brownouts): every signal dark (junctions become all-way stops) or all back on. */
  setSignalsDark(dark: boolean) {
    this.net.g.junctions.forEach((j, i) => { if (!(j.flags & JuncFlag.Signal)) return; if (dark) this.net.dark.add(i); else this.net.dark.delete(i); });
  }
  /** Memory kinds remember() accepts (gameplay feature-checks before writing a new kind). */
  readonly memoryKinds: readonly MemKind[] = MEM_KINDS;
  /**
   * Escort / companion locomotion (narrative N4): walk `route` on the sidewalk graph, pacing against the
   * player (or `opts.target`): waits when they fall more than `waitRadius` behind, leads when they get ahead.
   * Emits `escortProgress {id, segment, of}` per waypoint and `escortDone {id}`.
   */
  escort(pedId: number, route: { x: number; z: number }[], opts: { waitRadius?: number; maxSpeed?: number; target?: string | number } = {}): boolean {
    return this.setGoal(pedId, { kind: 'escort', waypoints: route, ...opts });
  }
  /**
   * Cutscene → play hand-off (UI `actor.handoff` cue / ActorHost.handOff): a live pedestrian appears at
   * exactly the cutscene's last pose (position, yaw, and the walking speed it ended on, so there's no pop),
   * steps onto the sidewalk band and then:
   *  - `companion`: follows `follow` (default the player) with escort pacing; give it a route later with
   *    `escort(pedId, ...)` for a walk-and-talk;
   *  - `stay`: holds at the pose (talking, waiting) until given a goal;
   *  - `ambient`: becomes an ordinary walker.
   * `cast` is the archetype/character id (unknown ids fall back to a plain walker with a warning).
   * Returns the pedestrian id (or -1); emits `actorHandedOff {cast, cue, pedId}`. Companions never despawn.
   */
  handOff(cue: { id?: string; cast: string; x: number; z: number; yaw: number; speed?: number; after: 'companion' | 'stay' | 'ambient'; follow?: string | number; waitRadius?: number; maxSpeed?: number }): number {
    const S = this.core;
    let arch = S.reg.list.find((a) => a.def.id === cue.cast);
    if (!arch) { S.reg.warnings.push(`handOff: unknown cast '${cue.cast}', using a walker`); arch = S.reg.pick((a) => a.behaviour === 'walker' || a.behaviour === 'commuter', cue.x, cue.z, S.minute, 0.5) ?? undefined; }
    if (!arch) return -1;
    const p = spawnPedNear(S, cue.x, cue.z, arch, 25);
    if (!p) return -1;
    // exactly the cutscene pose, then step to the walking band
    p.x = p.px = cue.x; p.z = p.pz = cue.z; p.yaw = p.pyaw = cue.yaw; p.v = cue.speed ?? 0;
    const e = S.net.g.walkEdges[p.edge]; sampleAt(e.pts, S.net.walkCum[p.edge], p.s, tmp4);
    p.state = 'free'; p.then = 'attach'; p.toEdge = p.edge; p.toS = p.s; p.tx = tmp4[0]; p.tz = tmp4[1];
    if (cue.after === 'companion') setPedGoal(S, p, { kind: 'follow', target: cue.follow ?? 'player', waitRadius: cue.waitRadius ?? 10, maxSpeed: cue.maxSpeed ?? 2.4 });
    else if (cue.after === 'stay') setPedGoal(S, p, { kind: 'act', name: 'idle' });
    S.emit('actorHandedOff', { cast: cue.cast, cue: cue.id ?? '', pedId: p.id, after: cue.after });
    return p.id;
  }

  /**
   * Engine/narrative: place a specific cast character as a sim agent (M1.7's witness: Lefkowitz's own body, not the
   * nearest passer-by). It appears exactly at (x, z) facing `facing` (radians, the sim's yaw: forward = (-sin, -cos);
   * default 0), steps onto the sidewalk band and then `after`: 'stay' (default: holds there until given a goal),
   * 'ambient' (walks the street like anyone, never culled), or 'companion' (follows the player). PedView.cast carries
   * `castId` so the renderer draws the hero; the body falls back to a plain walker archetype in the sim (cast ids
   * aren't sim archetypes; no warning). `id` is the script's handle: a second call with the same id moves that
   * agent instead of making another. Returns the ped id, or -1. Emits `castSpawned {id, castId, pedId}`.
   */
  spawnPedAt(x: number, z: number, o: { id: string; castId: string; facing?: number; after?: 'stay' | 'ambient' | 'companion' }): number {
    const S = this.core;
    const old = this.scripted.get(o.id); const op = old !== undefined ? S.pedById.get(old) : undefined;
    if (op && op.alive) despawnPed(S, op);
    const arch = S.reg.list.find((a) => a.def.id === o.castId) ?? S.reg.pick((a) => a.behaviour === 'walker', x, z, S.minute, 0.5) ?? S.reg.list.find((a) => a.behaviour === 'walker');
    if (!arch) return -1;
    const p = spawnPedNear(S, x, z, arch, 40);
    if (!p) return -1;
    p.x = p.px = x; p.z = p.pz = z; p.yaw = p.pyaw = o.facing ?? 0; p.v = 0;
    const e = S.net.g.walkEdges[p.edge]; sampleAt(e.pts, S.net.walkCum[p.edge], p.s, tmp4);
    p.state = 'free'; p.then = 'attach'; p.toEdge = p.edge; p.toS = p.s; p.tx = tmp4[0]; p.tz = tmp4[1];
    p.castId = o.castId; p.scriptId = o.id;
    const after = o.after ?? 'stay';
    if (after === 'stay') setPedGoal(S, p, { kind: 'act', name: 'idle' });
    else if (after === 'companion') setPedGoal(S, p, { kind: 'follow', target: 'player', waitRadius: 10, maxSpeed: 2.4 });
    this.scripted.set(o.id, p.id);
    S.emit('castSpawned', { id: o.id, castId: o.castId, pedId: p.id });
    return p.id;
  }
  /** Remove a scripted agent (spawnPedAt's `id`, or a ped id). True if one was removed. */
  despawnPedById(id: string | number): boolean {
    const S = this.core, pid = typeof id === 'string' ? this.scripted.get(id) : id;
    const p = pid !== undefined ? S.pedById.get(pid) : undefined;
    if (typeof id === 'string') this.scripted.delete(id);
    if (!p || !p.alive) return false;
    despawnPed(S, p); S.stats.despawnedP++; return true;
  }
  /**
   * Engine: vehicles' `distinctVariant` (export of src/vehicles), so no two parked neighbours look the same:
   * `sim.setParkedVariety(distinctVariant)`. Parked variants are recomputed. (Not callable on a remote sim: wire it in
   * the worker entry instead, which can import it.)
   */
  setParkedVariety(fn: ((vclass: any, variant: number, neighbours: readonly (readonly [any, number])[]) => number) | null) { this.parked.setVariety(fn); this.edgeParked?.setVariety(fn); this.edgeVariety = fn; }
  private edgeVariety: Parameters<EdgeParking['setVariety']>[0] = null;
  /** Ped id of a scripted agent by its script id (-1 if gone). */
  scriptedPed(id: string): number { const pid = this.scripted.get(id); const p = pid !== undefined ? this.core.pedById.get(pid) : undefined; return p && p.alive ? p.id : -1; }
  private scripted = new Map<string, number>();

  private windowSource: ((x: number, z: number, r: number) => unknown[]) | null = null;
  /** Engine: residential window points near (x, z) (world.windowsNear), as {x,y,z,yaw,buildingId,floor} or [x,y,z,yaw,id,floor]. */
  setWindowSource(fn: ((x: number, z: number, r: number) => unknown[]) | null) { this.windowSource = fn; }
  /**
   * Someone at a window (narrative's window_neighbor: stoop opera, no-radio): `cast` leans on the sill of the window
   * that faces (x, z), nearest first, on floors `floors` (default 2-5) within `radius` (default 25 m). She stands
   * still in `act:leanOut` (PedView.y is the sill's floor height, yaw faces out) until `releaseWindow(id)`
   * ("after the last line"). No window source or no window found: she stands in the nearest doorway (stoop or
   * storefront) in `act:doorway` instead. Returns { pedId, at: 'window' | 'door', x, y, z, yaw, buildingId?, floor? } or null.
   */
  placeAtWindow(o: { cast: string; x: number; z: number; radius?: number; floors?: [number, number] }) {
    const S = this.core, r = o.radius ?? 25, [f0, f1] = o.floors ?? [2, 5];
    const arch = S.reg.list.find((a) => a.def.id === o.cast) ?? S.reg.pick((a) => a.behaviour === 'walker', o.x, o.z, S.minute, 0.5);
    if (!arch) { S.reg.warnings.push(`placeAtWindow: no archetype '${o.cast}'`); return null; }
    type Win = { x: number; y: number; z: number; yaw: number; buildingId?: string | number; floor: number };
    const wins: Win[] = [];
    for (const w of (this.windowSource?.(o.x, o.z, r) ?? []) as any[]) {
      const v: Win = Array.isArray(w) ? { x: +w[0], y: +w[1], z: +w[2], yaw: +w[3], buildingId: w[4], floor: +w[5] } : { x: +w.x, y: +w.y, z: +w.z, yaw: +w.yaw, buildingId: w.buildingId ?? w.id, floor: +(w.floor ?? 0) };
      if (Number.isFinite(v.x) && Number.isFinite(v.z) && Number.isFinite(v.y) && v.floor >= f0 && v.floor <= f1) wins.push(v);
    }
    // facing the event (the window looks toward it), nearest first
    let best: Win | null = null, bd = Infinity;
    for (const w of wins) {
      const fx = -Math.sin(w.yaw), fz = -Math.cos(w.yaw), dx = o.x - w.x, dz = o.z - w.z, d = hyp(dx, dz);
      if (d > 0.5 && (fx * dx + fz * dz) / d < 0.2) continue;
      if (d < bd) { bd = d; best = w; }
    }
    let at: 'window' | 'door', x: number, z: number, yaw: number, yOff = 0;
    if (best) {
      at = 'window'; yaw = best.yaw;
      x = best.x + Math.sin(yaw) * 0.25; z = best.z + Math.cos(yaw) * 0.25; // torso just inside the sill, leaning out
      yOff = best.y - heightAt(x, z);
    } else {
      let sp = -1, sd = r * 2;
      S.net.g.spots.forEach((q, i) => { if ((q.kind === SpotKind.Stoop || q.kind === SpotKind.Storefront) && (S.spotOwner[i] ?? -1) < 0) { const d = hyp(q.x - o.x, q.z - o.z); if (d < sd) { sd = d; sp = i; } } });
      if (sp < 0) return null;
      const q = S.net.g.spots[sp]; at = 'door'; x = q.x; z = q.z; yaw = q.heading;
    }
    const p = spawnPedNear(S, x, z, arch, 40);
    if (!p) return null;
    p.x = p.px = x; p.z = p.pz = z; p.yaw = p.pyaw = yaw; p.v = 0;
    p.state = 'act'; p.actName = at === 'window' ? 'leanOut' : 'doorway'; p.actPrev = 'walk'; p.timer = 1e9;
    if (at === 'window') { p.y = 0; p.yOff = yOff; }
    S.emit('windowNeighbor', { id: p.id, at, x, z, cast: o.cast });
    return { pedId: p.id, at, x, y: heightAt(x, z) + (at === 'window' ? yOff : CURB_HEIGHT), z, yaw, buildingId: best?.buildingId, floor: best?.floor };
  }
  /** The window neighbour's last line is done: she goes back inside (gone). */
  releaseWindow(pedId: number): boolean {
    const p = this.core.pedById.get(pedId); if (!p || !p.alive || p.state !== 'act' || (p.actName !== 'leanOut' && p.actName !== 'doorway')) return false;
    despawnPed(this.core, p); return true;
  }

  /** Brownout (narrative N2): signals inside the circle go dark (all-way stop) or come back. */
  setSignalPower(area: { x: number; z: number; radius: number }, powered: boolean) {
    this.net.g.junctions.forEach((j, i) => { if (hyp(j.x - area.x, j.z - area.z) <= area.radius) { if (powered) this.net.dark.delete(i); else this.net.dark.add(i); } });
  }

  /**
   * Camera for spawn placement (optional, per frame or when it turns): with it, traffic also spawns close
   * by where the camera isn't looking, so the near field is full from the first frame after a turn-around.
   * forward is any horizontal direction; fovDeg the horizontal field of view.
   */
  setView(x: number, z: number, fwdX: number, fwdZ: number, fovDeg = 75, fadeDist = 60) {
    const l = hyp(fwdX, fwdZ) || 1;
    const S = this.core;
    if (S && S.offCut) {
      // where the camera will look in a second at the rate it's turning (the off-screen cut keeps that side full)
      const yaw = Math.atan2(fwdZ, fwdX), t = S.t;
      if (this.vYawT >= 0 && t > this.vYawT) { let dy = yaw - this.vYaw; if (dy > Math.PI || dy < -Math.PI) dy -= 2 * Math.PI * Math.round(dy / (2 * Math.PI)); this.vRate = this.vRate * 0.5 + 0.5 * dy / (t - this.vYawT); }
      if (t !== this.vYawT) { this.vYaw = yaw; this.vYawT = t; }
      const ahead = yaw + Math.max(-Math.PI / 2, Math.min(Math.PI / 2, this.vRate * 1.0));
      const pv = S.viewPred ?? (S.viewPred = { dx: 0, dz: 0 }); pv.dx = Math.cos(ahead); pv.dz = Math.sin(ahead);
    }
    this.core.view = { x, z, dx: fwdX / l, dz: fwdZ / l, cosHalf: Math.cos((fovDeg / 2) * Math.PI / 180), fade: fadeDist };
  }
  private vYaw = 0; private vYawT = -1; private vRate = 0;
  /** Off-screen walker cut (see SimOptions.offscreenCut): 0 turns it off (kill switch); the street refills from out
   *  of sight over the next seconds. */
  setOffscreenCut(f: number) { this.opts.offscreenCut = f; if (this.core) { this.core.offCut = Math.max(0, Math.min(0.9, f || 0)); if (!this.core.offCut) this.core.viewPred = null; } }
  /**
   * Static sidewalk obstacles pedestrians step around (engine street furniture: mailboxes, newsstands,
   * trash baskets, call boxes, phone booths, sign posts...). Replaces the previous list; the sim's own
   * hydrants are always included. r = footprint radius (m).
   */
  setObstacles(list: { x: number; z: number; r: number }[]) { this.extObs = list; this.applyObstacles(); }
  private extObs: { x: number; z: number; r: number }[] = [];
  private cutObs: { x: number; z: number; r: number }[] = [];
  private cutAnchor: { x: number; z: number } | null = null;
  /**
   * A cutscene starts (null: it ends). The sim keeps ticking through it (engine: keep calling update):
   * - anchor: the sim's focus for the cutscene, in place of the focus passed to update (spawning and despawning rings
   *   round it). Within 150 m of the last focus nothing is respawned: the settled crowd, parked cars and interior
   *   occupants stay where they are. Further off, the world round the anchor fills at once, as on any jump.
   * - marks: where cast actors stand (r metres). They become solid furniture for walkers, and ambient people on them
   *   leave at the start (the cut hides it). Cast (castId), goal-driven, police and regular people are never touched.
   * - lens: the camera's corridor, as capsules a..b with half-width (UI's lens corridor: the camera to its subject).
   *   Ambient walkers in it leave at the start, nobody spawns in it, and walkers turn back 3 m short of it.
   */
  setCutscene(c: { anchor?: { x: number; z: number } | null; marks?: { x: number; z: number; r: number }[]; lens?: { ax: number; az: number; bx: number; bz: number; half: number }[] } | null) {
    const S = this.core;
    this.cutAnchor = c?.anchor ? { x: c.anchor.x, z: c.anchor.z } : null;
    this.cutObs = (c?.marks ?? []).map((m) => ({ x: m.x, z: m.z, r: Math.max(0.61, m.r) }));
    if (!S) return;
    S.cut = c && (c.marks?.length || c.lens?.length) ? { marks: (c.marks ?? []).map((m) => ({ ...m })), lens: (c.lens ?? []).map((l) => ({ ...l })) } : null;
    this.applyObstacles();
    if (S.cut) for (const p of S.peds) if (p.alive && !p.castId && !p.goal && !p.cop2 && !p.regular && (!p.vendor || p.state === 'queue' || p.state === 'free') && p.state !== 'dead' && p.state !== 'external' && inCut(S, p.x, p.z, 0.3)) despawnPed(S, p);
  }
  /** Within a shot (dolly, crane): move the cutscene's lens corridor without removing anyone; walkers already inside
   *  walk on out, the others keep turning short of it. No-op when no cutscene is set. */
  setCutsceneLens(lens: { ax: number; az: number; bx: number; bz: number; half: number }[]) {
    const S = this.core; if (!S?.cut) return;
    S.cut.lens = lens.map((l) => ({ ...l }));
  }
  /** park benches as walk obstacles: two r 0.4 circles along each 1.8 x 0.5 m seat (its local x). The sitters and
   *  whoever is walking over to sit are in 'bench' / 'free', which don't step round obstacles. */
  private benchObs: { x: number; z: number; r: number }[] = [];
  private applyObstacles() {
    const S = this.core;
    S.obsBase = [...this.hydrantObs, ...this.benchObs, ...this.extObs, ...this.cutObs, ...S.standCars.flatMap(carCircles)]; S.obstacles = [...S.obsBase];
    S.obsGrid.clear(); S.obstacles.forEach((o, i) => S.obsGrid.add(o.x, o.z, i));
    S.obsBig = S.obsBase.some((o) => o.r > 0.6);
    (this.vendors as unknown as { obsDirty?: boolean } | undefined) && ((this.vendors as unknown as { obsDirty: boolean }).obsDirty = true); // (its carts join again)
    // standing spots (loiterers, vendors, scenes, bus waits) inside furniture are taken by it: nobody stands in a
    // subway well or a mailbox (the slice's pinned newsstand excepted: Sal sets it out beside the BMT stairs).
    const sp = S.net.g.spots;
    for (let i = 0; i < sp.length; i++) {
      if (S.spotOwner[i] === SPOT_FURNITURE) S.spotOwner[i] = -1;
      if (S.spotOwner[i] >= 0 || this.vendors?.pinned(i)) continue;
      if (sp[i].kind <= SpotKind.Stoop && blankFront(sp[i].x, sp[i].z)) { S.spotOwner[i] = SPOT_BLANK; continue; } // (a cart may still stand there: vendors.ts)
      for (const o of S.obsBase) if (o.r >= 0.3 && hyp(sp[i].x - o.x, sp[i].z - o.z) < o.r + 0.5) { S.spotOwner[i] = SPOT_FURNITURE; break; }
    }
  }
  /**
   * The player's cars that stand still (driven or left, wherever they are): people walk round them, by the gutter where one closes the sidewalk, or turn
   * back. Call it when the list changes or every frame (nothing happens while it's the same); null: the sim goes by the vehicle actor alone.
   */
  setStandingCars(list: StandingCar[] | null): void { this.extCars = list ? list.map((c) => ({ x: c.x, z: c.z, yaw: c.yaw, len: c.len, wid: c.wid })) : null; }
  private extCars: StandingCar[] | null = null; private actorCar = new StandingFromActors();
  private standing(dt: number): void {
    const S = this.core, own = this.extCars ? null : this.actorCar.read(S, dt), now = this.extCars ?? (own ? [own] : NO_CARS), was = S.standCars;
    if (now.length === was.length && now.every((c, i) => Math.abs(c.x - was[i].x) < 0.15 && Math.abs(c.z - was[i].z) < 0.15 && Math.abs(c.yaw - was[i].yaw) < 0.05)) return;
    S.standCars = now.map((c) => ({ ...c })); this.applyObstacles(); S.shutWalks = walkBlocks(S, S.standCars);
  }
  /** a street just filled: people are set down by chance, some half inside each other, and drift apart over the next steps. With the clock stopped for a picture they never did: apart at once. */
  private spread(passes: number): void { const S = this.core; for (let k = 0; k < passes; k++) { buildGrids(S); separatePeds(S); } for (const p of S.peds) { p.px = p.x; p.pz = p.z; } }
  private hydrantObs: { x: number; z: number; r: number }[] = [];
  private clockAndWeather(): void { const S = this.core; S.minute = this.minute; S.weather = this.weather; S.rain = this.rainLevel ?? (this.weather === 'rain' ? 0.7 : 0); S.reg.weather = S.rain > 0.15 ? 'rain' : this.weather === 'rain' ? 'overcast' : this.weather; }
  setClock(minutesSinceMidnight: number): void { this.minute = ((minutesSinceMidnight % 1440) + 1440) % 1440; }
  setWeather(w: 'clear' | 'overcast' | 'rain'): void { this.weather = w; }
  /** How hard it's raining, 0..1 (weather eases it over some 15 s; 0.7 is ordinary rain). Without it: from setWeather. */
  setRain(level: number): void { this.rainLevel = Math.max(0, Math.min(1, level || 0)); }
  private rainLevel: number | null = null;
  /** Calendar for the interiors' hours (paydays, weekends): day count since the start and weekday (0 = Sunday). */
  setCalendar(day: number, weekday: number): void { this.calDay = Math.max(0, Math.floor(day)); this.calWeekday = ((Math.floor(weekday) % 7) + 7) % 7; if (this.freight) this.freight.weekday = this.calWeekday; if (this.scenes) this.scenes.day = this.calDay; }
  /**
   * A hero interior's rooms streamed in: its role slots in WORLD space (Interiors.slots(id), with the SlotOut fields
   * pose/line/order/serves/prio/hours/tag/walk/booth passed through; yaw = facing (sin, cos)) and its street doors
   * (just inside each, on the floor) for people to leave by. Occupants appear in `occupants` from the next update.
   */
  interiorShown(interiorId: string, slots: OccSlot[], exits: { x: number; z: number }[] = []): void {
    this.rooms().show(interiorId, slots, exits);
  }
  /** Where a named resident (resident_carmen, resident_nick...) is in that interior now: the slot for the hour (sofa,
   *  bed, kitchen; world space, yaw = facing (sin, cos)), or null when out or the interior isn't shown. The sim never
   *  puts a stand-in body there: narrative / characters place the character. */
  residentSpot(interiorId: string, role: string): OccSlot | null { return this.occ?.residentAt(interiorId, role, this.calDay * 1440 + this.minute) ?? null; }
  /** Its rooms streamed out: its occupants go. */
  interiorHidden(interiorId: string): void { this.occ?.hide(interiorId); }
  private rooms(): InteriorOccupancy {
    if (this.occ) return this.occ;
    const o = this.occ = new InteriorOccupancy(this.opts.seed >>> 0); if (this.core) this.wireRooms(o); return o; // (rooms can be built before the lanes are loaded: kept, and wired up in init)
  }
  private wireRooms(o: InteriorOccupancy) {
    const S = this.core; o.others = S.react!.others;
    o.onReact = (id, act, cause, x, z, archetype) => S.react!.tellAll(id, act, cause, x, z, archetype, true);
    o.onSay = (id, context, who, x, z, archetype) => S.emit('pedGreets', { id, pool: 'barks.indoor_fear', context, who, mood: 'afraid', recall: null, archetype, x, z, react: true, indoors: true });
    o.onFled = (x, z, fx, fz, id) => S.react!.outOf(x, z, fx, fz, S.reg.list.find((a) => a.def.id === id) ?? S.reg.pick((a) => a.behaviour === 'commuter' || a.behaviour === 'walker', x, z, S.minute, 0.4) ?? null);
  }
  /** How many occupants are drawn per hero: low 10 (8-12 asked), medium 20, high 40. */
  setInteriorTier(tier: OccTier): void { this.rooms().tier = tier; }
  /** Camera height (multi-storey heroes: people on the camera's floor count more). Optional. */
  setCameraHeight(y: number): void { this.camY = y; }
  private camY: number | undefined = undefined;
  /** Optional hook: spawn-probability multiplier (0..1) by place, e.g. per district. */
  setDensityHook(fn: ((x: number, z: number, kind: 'vehicle' | 'ped') => number) | null) { this.densityHook = fn; }
  /**
   * The same as setDensityHook as plain data (works across a worker boundary): accept probability by area,
   * the last matching box wins, 1 outside all of them. `vehicle`/`ped` default to `both`.
   */
  setDensityAreas(areas: { minX: number; maxX: number; minZ: number; maxZ: number; both?: number; vehicle?: number; ped?: number }[] | null) {
    if (!areas || !areas.length) { this.densityHook = null; return; }
    const list = areas.slice();
    this.densityHook = (x, z, kind) => {
      for (let i = list.length - 1; i >= 0; i--) { const a = list[i]; if (x >= a.minX && x <= a.maxX && z >= a.minZ && z <= a.maxZ) return (kind === 'vehicle' ? a.vehicle : a.ped) ?? a.both ?? 1; }
      return 1;
    };
  }
  /** Register more archetypes after load (content hot reload). */
  registerArchetypes(defs: ArchetypeDef[]) { if (this.core) this.core.reg.register(defs); else this.pendingArchetypes.push(...defs); }

  /** Stop lines of signalized approaches with their current state (debug view). */
  debugStopLines(out: { x: number; z: number; state: 'green' | 'yellow' | 'red' | 'dark' }[] = []) {
    empty(out);
    for (const s of this.stopLines) {
      const st = this.net.laneSignal(s.lane, this.core.t);
      out.push({ x: s.x, z: s.z, state: st === Sig.Green ? 'green' : st === Sig.Yellow ? 'yellow' : st === Sig.Red ? 'red' : 'dark' });
    }
    return out;
  }

  /** Wildlife counters and raw animals (tests/debug). */
  debugWildlife() { return { startles: this.wild.startles, scatters: this.wild.scatters, feeders: this.wild.feeders, groups: this.wild.groupCount, animals: this.wild.allAnimals() }; }
  /** Raw internal agents, for tests and debug tools only. */
  debugAgents(): { vehicles: readonly Vehicle[]; peds: readonly Ped[]; core: SimCore } { return { vehicles: this.core.vehicles, peds: this.core.peds, core: this.core }; }
}

/** Street doors of the hero interiors in interiors' index (kind 'hero'). */
export function heroDoorsFromIndex(w: WireIndex): { id: string; x: number; z: number; yaw: number; width: number }[] {
  const f = decodeIndex(w, () => undefined), out: { id: string; x: number; z: number; yaw: number; width: number }[] = [];
  for (const b of f.buildings) for (const u of b.units) if (u.kind === 'hero') { const d = unitDoor(u, b); out.push({ id: u.hero ?? u.id, x: d.x, z: d.z, yaw: d.yaw, width: d.width ?? 1.6 }); }
  return out;
}
