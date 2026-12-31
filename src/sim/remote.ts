/**
 * The sim in a Web Worker (or any message port): `serveSimulation` runs a real Simulation behind a port and
 * `RemoteSimulation` is its main-thread stand-in with the same view getters and call surface.
 *
 *  - Per frame the client posts `{dt, focus, view?, actors?}`; the host steps and answers with the views
 *    packed into typed arrays (transferred, not copied) plus a growing string table (classes, states,
 *    archetypes), the frame's events, and the small views (police, vendors) as plain objects.
 *  - Views on the client are the last snapshot received: one frame behind with a real worker, current with a
 *    synchronous in-memory port (Node tests).
 *  - Setters are fire-and-forget (`cmd`); queries return promises (`call`). Functions can't cross a worker:
 *    use `setDensityAreas` instead of `setDensityHook`.
 *  - Deterministic: the host is the same Simulation with the same seed and fixed step.
 */
import type { TrafficVehicleView, VehicleClass } from '../shared/traffic';
import type { WildlifeView } from './wildlife';
import type { OccSlot, OccTier, OccupantView } from './occupancy';
import type { PoliceView } from './police';
import type { AgentSpec, MissionAgentView } from './agents';
import type { VendorView } from './vendors';
import type { RegularView } from './regulars';
import type { ScenarioView } from './scenarios';
import type { PedView, SimOptions } from './index';

export interface Port { postMessage(msg: unknown, transfer?: Transferable[]): void; onmessage: ((ev: { data: any }) => void) | null }

const VI = 6, VF = 5; // vehicles: ints id, vclass, lights, variant, state, rearOpen | floats x, y, z, yaw, speed
const PI_ = 10, PF = 9; // peds: ints id, archetype, state, variant, carry, onRoad, cast, brace, regular, groupId | floats x, y, z, yaw, speed, nerve, turnTo, lookX, lookZ
const WI = 6, WF = 5; // wildlife: ints id, species, state, variant, banded, leashedTo (-1 none) | floats x, y, z, yaw, speed

// ------------------------------------------------------------------ host
/** Serve a Simulation over `port` (call inside the worker with `self`). `make` builds it from the init options. */
export function serveSimulation(port: Port, make: (opts: SimOptions) => Promise<any> | any) {
  let sim: any = null;
  const strings = new Map<string, number>(); let sent = 0; const table: string[] = [];
  const id = (s: string) => { let i = strings.get(s); if (i === undefined) { i = table.length; strings.set(s, i); table.push(s); } return i; };
  let events: unknown[] = [];
  /** orders that came while the lanes were loading: carried out once they are, in turn (rooms built before the sim was ready were lost, or threw) */
  let early: { data: any }[] | null = [];
  const handle = async (ev: { data: any }) => {
    const m = ev.data;
    if (early && (m.t === 'cmd' || m.t === 'call')) { early.push(ev); return; }
    try {
      if (m.t === 'init') {
        sim = await make(m.opts);
        if (sim.load && !sim.ready) await sim.load();
        sim.on('*', (e: unknown) => events.push(e));
        const waiting = early ?? []; early = null; for (const q of waiting) void handle(q);
        port.postMessage({ t: 'ready', signalHeads: sim.signalHeads(), stations: sim.subwayStations?.() ?? [] });
      } else if (m.t === 'frame' && sim) {
        if (m.view) sim.setView(m.view.x, m.view.z, m.view.fx, m.view.fz, m.view.fov, m.view.fade);
        if (m.actors) sim.setExternalActors(m.actors);
        sim.update(m.dt, m.focus);
        const V: TrafficVehicleView[] = sim.vehicles, P: PedView[] = sim.peds, W: WildlifeView[] = sim.wildlife;
        const vi = new Int32Array(V.length * VI), vf = new Float32Array(V.length * VF);
        // (direct indexed writes: an array literal per agent for .set() made ~700 short-lived arrays a frame)
        for (let k = 0; k < V.length; k++) {
          const v = V[k], a = k * VI, b = k * VF;
          vi[a] = v.id; vi[a + 1] = id(v.vclass); vi[a + 2] = v.lights; vi[a + 3] = v.variant; vi[a + 4] = id(v.state); vi[a + 5] = v.rearOpen ? 1 : 0;
          vf[b] = v.x; vf[b + 1] = v.y; vf[b + 2] = v.z; vf[b + 3] = v.yaw; vf[b + 4] = v.speed;
        }
        const pi = new Int32Array(P.length * PI_), pf = new Float32Array(P.length * PF);
        for (let k = 0; k < P.length; k++) {
          const p = P[k], a = k * PI_, b = k * PF;
          pi[a] = p.id; pi[a + 1] = id(p.archetype); pi[a + 2] = id(p.state); pi[a + 3] = p.variant; pi[a + 4] = id(p.carry ?? ''); pi[a + 5] = (p.onRoad ? 1 : 0) | (p.umbrella ? 2 : 0) | (p.dropped ? 4 : 0);
          pi[a + 6] = id(p.cast ?? ''); pi[a + 7] = id(p.brace ?? ''); pi[a + 8] = id(p.regular ?? ''); pi[a + 9] = p.groupId;
          pf[b] = p.x; pf[b + 1] = p.y; pf[b + 2] = p.z; pf[b + 3] = p.yaw; pf[b + 4] = p.speed; pf[b + 5] = p.nerve; pf[b + 6] = p.turnTo ?? p.yaw; pf[b + 7] = p.lookX; pf[b + 8] = p.lookZ;
        }
        const wi = new Int32Array(W.length * WI), wf = new Float32Array(W.length * WF);
        for (let k = 0; k < W.length; k++) {
          const w = W[k], a = k * WI, b = k * WF;
          wi[a] = w.id; wi[a + 1] = id(w.species); wi[a + 2] = id(w.state); wi[a + 3] = w.variant; wi[a + 4] = w.banded ? 1 : 0; wi[a + 5] = w.leashedTo ?? -1;
          wf[b] = w.x; wf[b + 1] = w.y; wf[b + 2] = w.z; wf[b + 3] = w.yaw; wf[b + 4] = w.speed;
        }
        const sig: Uint8Array = sim.signalStates();
        const sigCopy = new Uint8Array(sig);
        const msg = {
          t: 'views', time: sim.time, strings: table.slice(sent), vi, vf, pi, pf, wi, wf, sig: sigCopy,
          police: sim.police, agents: sim.agentStates.length ? sim.agentStates.map((a: MissionAgentView) => ({ ...a })) : undefined, vendors: sim.vendorViews, regulars: sim.regularViews.map((r: RegularView) => ({ ...r })), scenarios: sim.scenarioViews, occupants: sim.occupants.length ? sim.occupants.map((o: OccupantView) => ({ ...o })) : [], events,
        };
        sent = table.length; events = [];
        port.postMessage(msg, [vi.buffer, vf.buffer, pi.buffer, pf.buffer, wi.buffer, wf.buffer, sigCopy.buffer]);
      } else if (m.t === 'cmd' && sim) {
        sim[m.m](...m.a);
      } else if (m.t === 'call' && sim) {
        const v = await sim[m.m](...m.a);
        port.postMessage({ t: 'reply', id: m.id, v });
      }
    } catch (err) {
      if (m.t === 'call') port.postMessage({ t: 'reply', id: m.id, err: String(err) });
      else port.postMessage({ t: 'error', err: String((err as Error)?.stack ?? err) });
    }
  };
  port.onmessage = handle;
}

// ------------------------------------------------------------------ client
export class RemoteSimulation {
  readonly vehicles: TrafficVehicleView[] = [];
  readonly peds: PedView[] = [];
  readonly wildlife: WildlifeView[] = [];
  police: readonly PoliceView[] = [];
  agentStates: readonly MissionAgentView[] = [];
  vendorViews: readonly VendorView[] = [];
  regularViews: readonly RegularView[] = [];
  scenarioViews: readonly ScenarioView[] = [];
  /** hero interior occupants (Simulation.occupants) */
  occupants: readonly OccupantView[] = [];
  /** signal states (SignalState per head), the last snapshot */
  signals = new Uint8Array(0);
  signalHeads: readonly unknown[] = [];
  subwayStations: readonly unknown[] = [];
  time = 0;
  /** true once the host answered init */
  ready = false;
  private table: string[] = [];
  private listeners = new Map<string, ((e: any) => void)[]>();
  private pending = new Map<number, { res: (v: any) => void; rej: (e: Error) => void }>();
  private nextId = 1;
  private view: { x: number; z: number; fx: number; fz: number; fov: number; fade: number } | null = null;
  private actors: unknown[] | null = null;
  private readyP: Promise<void>;
  /** frames posted but not answered yet (with a real worker: skip a post rather than queue them up) */
  private inFlight = 0;

  constructor(private port: Port, opts: Omit<SimOptions, 'fetchBinary'>) {
    let ok!: () => void; this.readyP = new Promise((r) => { ok = r; });
    port.onmessage = (ev) => {
      const m = ev.data;
      if (m.t === 'ready') { this.ready = true; this.signalHeads = m.signalHeads; this.subwayStations = m.stations; ok(); }
      else if (m.t === 'views') { this.inFlight = Math.max(0, this.inFlight - 1); this.apply(m); }
      else if (m.t === 'reply') { const p = this.pending.get(m.id); this.pending.delete(m.id); if (p) m.err ? p.rej(new Error(m.err)) : p.res(m.v); }
      else if (m.t === 'error') this.emitLocal('simError', { error: m.err });
    };
    port.postMessage({ t: 'init', opts });
  }
  /** time of the frames not posted (s) */
  private owed = 0;
  /** Resolves when the host has loaded the lane graph and archetypes. */
  load(): Promise<void> { return this.readyP; }

  /** Same as Simulation.update: steps the host (asynchronously with a worker). */
  update(dt: number, focus: { x: number; z: number }) {
    if (!this.ready) return;
    if (this.inFlight > 1) { this.owed = Math.min(0.25, this.owed + dt); return; } // the worker is behind: no post this frame; the next one carries its time
    dt += this.owed; this.owed = 0;
    this.inFlight++;
    this.port.postMessage({ t: 'frame', dt, focus, view: this.view, actors: this.actors });
    this.actors = null;
  }
  setView(x: number, z: number, fwdX: number, fwdZ: number, fovDeg = 75, fadeDist = 60) { this.view = { x, z, fx: fwdX, fz: fwdZ, fov: fovDeg, fade: fadeDist }; }
  setExternalActors(actors: unknown[]) { this.actors = actors.slice(); }
  on(type: string, cb: (e: any) => void) { (this.listeners.get(type) ?? this.listeners.set(type, []).get(type)!).push(cb); }

  /** Fire-and-forget setter on the host Simulation (setClock, setWeather, setDoors, setSiren, ...). */
  cmd(method: string, ...args: unknown[]) { this.port.postMessage({ t: 'cmd', m: method, a: args }); }
  setPlayerLook(look: string | null, quiet = false) { this.cmd('setPlayerLook', look, quiet); }
  /** Same as Simulation's: hero interiors in and out, the occupancy tier, the calendar, the camera height. */
  interiorShown(interiorId: string, slots: OccSlot[], exits: { x: number; z: number }[] = []) { this.cmd('interiorShown', interiorId, slots, exits); }
  interiorHidden(interiorId: string) { this.cmd('interiorHidden', interiorId); }
  setInteriorTier(tier: OccTier) { this.cmd('setInteriorTier', tier); }
  setCalendar(day: number, weekday: number) { this.cmd('setCalendar', day, weekday); }
  setCameraHeight(y: number) { this.cmd('setCameraHeight', y); }
  /** Same as Simulation's: active mission markers and role cars (no new delivery stop within 40 m) */
  setRain(level: number) { this.cmd('setRain', level); }
  bagDropped(pedId: number, x: number, z: number) { this.cmd('bagDropped', pedId, x, z); }
  setKerbBlocks(points: { x: number; z: number }[]) { this.cmd('setKerbBlocks', points); }
  setKeepClear(points: { x: number; z: number }[]) { this.cmd('setKeepClear', points); }
  /** Same as Simulation's: a cutscene's anchor (the focus while it runs), marks and lens corridor; null ends it. */
  setCutscene(c: { anchor?: { x: number; z: number } | null; marks?: { x: number; z: number; r: number }[]; lens?: { ax: number; az: number; bx: number; bz: number; half: number }[] } | null) { this.cmd('setCutscene', c); }
  /** Same as Simulation's: the street a whole film needs. */
  setFilm(g: import('../shared/filmGround').FilmGround | null) { this.cmd('setFilm', g); }
  /** Same as Simulation's: move the lens within a shot, nobody removed. */
  setCutsceneLens(lens: { ax: number; az: number; bx: number; bz: number; half: number }[]) { this.cmd('setCutsceneLens', lens); }
  startAgent(spec: AgentSpec) { this.cmd('startAgent', spec); }
  stopAgent(id: string, how: 'remove' | 'ambient' | 'hold' = 'remove') { this.cmd('stopAgent', id, how); }
  setAgentSight(id: string, visible: boolean | null) { this.cmd('setAgentSight', id, visible); }
  enableDebugDriver(on: boolean) { this.cmd('enableDebugDriver', on); }
  setOffscreenCut(f: number) { this.cmd('setOffscreenCut', f); }
  /** A query on the host Simulation (parkedCars, nearestIntersections, spawnPolice, kill, ...): resolves with its result. */
  call<T = any>(method: string, ...args: unknown[]): Promise<T> {
    const id = this.nextId++;
    return new Promise<T>((res, rej) => { this.pending.set(id, { res, rej }); this.port.postMessage({ t: 'call', id, m: method, a: args }); });
  }

  private emitLocal(type: string, e: any) { const l = this.listeners.get(type); if (l) for (const cb of l) cb(e); const a = this.listeners.get('*'); if (a) for (const cb of a) cb(e); }

  private apply(m: any) {
    for (const s of m.strings) this.table.push(s);
    const T = this.table;
    this.time = m.time;
    const vn = m.vi.length / VI; const V = this.vehicles as TrafficVehicleView[];
    while (V.length < vn) V.push({ id: 0, vclass: 'sedan', variant: 0, x: 0, y: 0, z: 0, yaw: 0, speed: 0, lights: 0, state: '', rearOpen: false });
    V.length = vn;
    for (let k = 0; k < vn; k++) { const o = V[k], a = k * VI, b = k * VF; o.id = m.vi[a]; o.vclass = T[m.vi[a + 1]] as VehicleClass; o.lights = m.vi[a + 2]; o.variant = m.vi[a + 3]; o.state = T[m.vi[a + 4]]; o.rearOpen = m.vi[a + 5] === 1; o.x = m.vf[b]; o.y = m.vf[b + 1]; o.z = m.vf[b + 2]; o.yaw = m.vf[b + 3]; o.speed = m.vf[b + 4]; }
    const pn = m.pi.length / PI_; const P = this.peds as PedView[];
    while (P.length < pn) P.push({ id: 0, archetype: '', nerve: 0, onRoad: false, carry: '', cast: '', regular: '', umbrella: false, dropped: false, x: 0, y: 0, z: 0, yaw: 0, turnTo: 0, speed: 0, state: '', variant: 0, lookX: NaN, lookZ: NaN, groupId: 0, startled: false });
    P.length = pn;
    for (let k = 0; k < pn; k++) { const o = P[k], a = k * PI_, b = k * PF; o.id = m.pi[a]; o.archetype = T[m.pi[a + 1]]; o.state = T[m.pi[a + 2]]; o.variant = m.pi[a + 3]; o.carry = T[m.pi[a + 4]]; o.onRoad = (m.pi[a + 5] & 1) === 1; o.umbrella = (m.pi[a + 5] & 2) !== 0; o.dropped = (m.pi[a + 5] & 4) !== 0; o.cast = T[m.pi[a + 6]]; o.regular = T[m.pi[a + 8]]; { const br = T[m.pi[a + 7]] as PedView['brace']; if (br || o.brace) o.brace = br; } if (o.state === 'bench') { o.pose = 'sit'; o.seat = 0.45; } else if (o.pose) { o.pose = undefined; o.seat = undefined; } o.x = m.pf[b]; o.y = m.pf[b + 1]; o.z = m.pf[b + 2]; o.yaw = m.pf[b + 3]; o.speed = m.pf[b + 4]; o.nerve = m.pf[b + 5]; o.turnTo = m.pf[b + 6]; o.lookX = m.pf[b + 7]; o.lookZ = m.pf[b + 8]; o.groupId = m.pi[a + 9]; }
    const wn = m.wi.length / WI; const W = this.wildlife as WildlifeView[];
    while (W.length < wn) W.push({ id: 0, species: 'pigeon', x: 0, y: 0, z: 0, yaw: 0, speed: 0, state: '', variant: 0 });
    W.length = wn;
    for (let k = 0; k < wn; k++) { const o = W[k], a = k * WI, b = k * WF; o.id = m.wi[a]; o.species = T[m.wi[a + 1]] as WildlifeView['species']; o.state = T[m.wi[a + 2]]; o.variant = m.wi[a + 3]; o.banded = m.wi[a + 4] === 1 || undefined; o.leashedTo = m.wi[a + 5] >= 0 ? m.wi[a + 5] : undefined; o.x = m.wf[b]; o.y = m.wf[b + 1]; o.z = m.wf[b + 2]; o.yaw = m.wf[b + 3]; o.speed = m.wf[b + 4]; }
    this.signals = m.sig; this.police = m.police; this.agentStates = m.agents ?? []; this.vendorViews = m.vendors; this.regularViews = m.regulars ?? []; this.scenarioViews = m.scenarios ?? []; this.occupants = m.occupants ?? [];
    for (const e of m.events) this.emitLocal((e as any).type, e);
  }
}

/** Two in-memory ports wired back to back (synchronous): run host and client in one thread (tests, no-worker fallback). */
export function portPair(): [Port, Port] {
  const a: Port = { onmessage: null, postMessage: (msg) => b.onmessage?.({ data: msg }) };
  const b: Port = { onmessage: null, postMessage: (msg) => a.onmessage?.({ data: msg }) };
  return [a, b];
}
