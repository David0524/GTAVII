/**
 * Headless offline render harness (?audio=offline). tools/audio/render.ts drives it through
 * Playwright: window.__T74AUDIO.render(id, opts) renders a scenario into an OfflineAudioContext,
 * stepping the simulation and AudioSystem.update() every 768 samples (16 ms of audio time, a
 * 62.5 fps frame; suspend points must sit on 128-sample render quanta) and returns the PCM plus
 * the checks the test asserts on.
 */
import { AudioSystem, type GunTier, type Material, type ShotReport } from '../index';
import { ENGINE_DEBUG } from '../synth/live';
import { MockSim } from './mockSim';
import { SCENARIOS, type Scenario } from './scenarios';
import { CityMap } from '../world/cityMap';
import type { StreetRec } from '../acoustics/geometry';
import type { QualityName, LoudnessProfile } from '../config';
import { AUDIO_PRESETS } from '../config';
import { GROUPS } from '../assets/bank';
import type { SeenStrike } from '../world/ambience';
import { heightAt } from '../../shared/terrain';
import { hornSource, makeNoise } from '../synth/live';
import { AUDIO_PERF } from '../core/perf';

// ---- connection bookkeeping (independent of the engine's own disposal code)
const live = new Map<AudioNode, number>();
const created = { n: 0 };
const oc = AudioNode.prototype.connect as (...a: unknown[]) => unknown;
const od = AudioNode.prototype.disconnect as (...a: unknown[]) => unknown;
(AudioNode.prototype as unknown as { connect: unknown }).connect = function (this: AudioNode, ...a: unknown[]) { if (!live.has(this)) created.n++; live.set(this, (live.get(this) ?? 0) + 1); return oc.apply(this, a); };
(AudioNode.prototype as unknown as { disconnect: unknown }).disconnect = function (this: AudioNode, ...a: unknown[]) {
  if (a.length === 0) live.delete(this); else { const c = (live.get(this) ?? 1) - 1; if (c <= 0) live.delete(this); else live.set(this, c); }
  return od.apply(this, a);
};

function b64(buf: ArrayBuffer): string {
  const u = new Uint8Array(buf); let s = ''; const CH = 0x8000;
  for (let i = 0; i < u.length; i += CH) s += String.fromCharCode.apply(null, Array.from(u.subarray(i, i + CH)));
  return btoa(s);
}

/** A street as the running game had it (tools/audio/street-trace.ts): [t, cars within 400 m] ten times a second, sim events, where the player stood. */
interface Trace { cars: [number, [number, string, number, number, number, number, number, number, number, string][]][]; events: [number, string, unknown][]; me: [number, number, number, number][]; date?: string }
export async function render(id: string, o: { /** A traced street's file (URL): its cars and events instead of the mock's, the listener where the player stood. */ trace?: string; quality?: QualityName; seconds?: number; profile?: LoudnessProfile; sr?: number; solo?: string; only?: string; /** Replace the scenario's events. */ events?: Scenario['events']; /** Listener stands still. */ still?: boolean; /** Load narrative content and rendered voices (dispatch, barks). */ content?: boolean; /** Listener inside this interior kind ('bar', 'diner'...). */ interior?: string; interiorId?: string; /** CC0 field-recording layer (default on; false = synthesis only, the A/B). */ recordings?: boolean; /** The player holds an open umbrella. */ umbrella?: boolean; /** Rendered speech set ('espeak' default, 'kokoro'). */ voiceSet?: 'espeak' | 'kokoro'; /** One recorded rain surface alone at weight 1.5 ('pavement' | 'puddle' | 'metal' | 'canvas'), or 'roof': the recorded car roof alone. */ rainRecSolo?: string; /** Log district weights every ~0.25 s. */ mixLog?: boolean; /** Every voice that sounded: name, plays, loudest gain, nearest distance, seconds. */ audit?: boolean; /** false: no ambient barks (a clean baseline for duck measurements). */ ambientBarks?: boolean; /** false: without the Madison Square slice (corner wind, evening benches, station stops, its steam): the A side. */ slice?: boolean; /** Reverb return muted (early reflections + FDN): the voices' own arrivals only. */ dry?: boolean; /** false: always-on sub-graphs (the CPU culling's A side). */ cull?: boolean; /** Render block size (default: the preset's). */ renderSize?: 128 | 256 | 512; /** false: no horn hold and no street duck under lines (the pre-P0 behaviour, for the ear A/B). */ lineProtect?: boolean;
    /** Weather override: rain intensity keys [t, rain 0..1] (wet follows); one rain surface alone. */ rain?: [number, number][]; rainSolo?: string;
    /** The game's one weather state, as followWeather gets it: [t, rain, wet] keys (linear). */ shared?: [number, number, number][]; /** The gust one sees at the player, as followWind gets it: [t, 0..1.6] keys (linear). */ wind?: [number, number][]; /** The page is blocked from, to (s), for so long at a time. */ block?: [number, number, number]; /** Load the wonders' sounds first. */ wonders?: boolean; /** Racks (sim's `racks()`): [kind, metres ahead at 0 s, metres right, m/s, stands still from s]. */ racks?: [string, number, number, number, number?][]; /** A theatre front [metres ahead, chasing bulbs 1 | 0]. */ marquee?: [number, number]; /** The flower market on this sidewalk, with so many people at it. */ market?: number; /** Open umbrellas going by: [metres ahead at 0 s, metres right, m/s along]. */ passers?: [number, number, number][]; /** Manhole covers, as setManholes gives them: one every so many metres (below 0: none on this street). */ covers?: number; /** Belgian block under every car, as setRoadBlocks gives it: [t, 0..1] steps. */ blocks?: [number, number][]; /** Cover over the listener: [t, 0..1] steps. */ cover?: [number, number][]; coverKind?: 'canvas' | 'solid'; /** People in the room, as the sim's occupants: [role, metres ahead, metres right, speed]. */ occupants?: [string, number, number, number][]; /** The game's steam vents, metres along the listener's way. */ steam?: { kind: string; along: number; strength: number }[];
    /** Game minutes per real second (time-lapse; default 1/60, real time). */ clockRate?: number; /** Start the clock here (minutes after midnight) / on this date instead of the scenario's. */ clockAt?: number; date?: string;
    /** A scripted attached vehicle 6 m from the listener: engine profile and [t, rpm, load] keyframes (linear), skids [t, surface]. */
    /** Scripted player car 6 m off: keys [t, rpm, load, speed m/s?]; `cabin`: the listener sits in it (at its position);
     *  `brake` keys [t, pedal]; `indicator` [from, to] s; `surface` under the tyres. */
    drive?: { profile: string; keys: ([number, number, number] | [number, number, number, number])[]; skids?: [number, string][]; cabin?: boolean; brake?: [number, number][]; indicator?: [number, number]; surface?: string; /** Doors: [t, open 0..1] keys by seat; `coupe`: the rear seat answers for the front door. */ doors?: Record<string, [number, number][]>; coupe?: boolean; /** Vehicle id (brake squeal and horn pick by id). */ id?: string; /** Recorded CC0 grains under the synthesis (default true). */ hybrid?: boolean; /** Tests: hear one hybrid layer. */ layer?: 'both' | 'synth' | 'grains' } } = {}) {
  const base = SCENARIOS.find((s) => s.id === id)!;
  const sc: Scenario = { ...base, events: o.events ?? base.events, walk: o.still ? 0 : base.walk }; const seconds = o.seconds ?? 60, sr = o.sr ?? 48000, quality = o.quality ?? 'high';
  live.clear(); created.n = 0;
  const ctx = new OfflineAudioContext({ numberOfChannels: 2, length: Math.round(seconds * sr), sampleRate: sr, renderSizeHint: o.renderSize ?? (quality in AUDIO_PRESETS ? AUDIO_PRESETS[quality].renderSize : 128) } as OfflineAudioContextOptions);
  AUDIO_PERF.cull = o.cull !== false;
  const sys = new AudioSystem({ quality, context: ctx, content: !!o.content, voiceSet: o.voiceSet }); // hermetic by default: no narrative content fetched
  await sys.whenReady();
  const streets: StreetRec[] = await fetch('/data/streets.json').then((r) => r.json());
  await sys.load({ streets });
  // Deterministic tests: make every sound group resident up front.
  await Promise.all(Object.keys(GROUPS).map((g) => sys.debug.bank.loadGroup(g)));
  sys.recordings = o.recordings ?? true; if (o.umbrella) sys.setUmbrella(true);
  if (o.profile) sys.setLoudnessProfile(o.profile);
  if (o.dry) sys.debug.mixer.setReverbReturn(0);
  if (o.lineProtect === false) { sys.debug.vehicles.lineHold = () => false; sys.debug.mixer.setLineActive = () => {}; }
  if (o.only) { const keep = new RegExp(o.only); sys.debug.vm.mute = { test: (n: string) => !keep.test(n) } as RegExp; }
  if (o.solo) for (const b of ['radio', 'dialogue', 'sfx', 'ambience', 'ui'] as const) if (b !== o.solo) sys.setBusVolume(b, 0);
  if (o.clockAt !== undefined || o.date) sc.clock = { minutes: o.clockAt ?? sc.clock.minutes, date: o.date ?? sc.clock.date };
  sys.setClock(sc.clock.minutes, sc.clock.date); sys.setWeather(sc.weather);
  if (sc.power) sys.setPower('all', sc.power);
  if (o.interior) sys.setInterior(o.interior, { blend: 1, id: o.interiorId });
  if (sc.weather === 'rain') { sys.debug.env.weather.rain = 1; sys.debug.env.weather.wet = 1; }
  if (o.rainSolo) sys.debug.ambience!.rainSolo = o.rainSolo;
  if (o.rainRecSolo === 'roof') sys.debug.vehicles.rainRecSolo = true; else if (o.rainRecSolo) sys.debug.ambience!.rainRecSolo = o.rainRecSolo;
  if (o.events?.some((e) => e.play === 'thunder')) sys.debug.ambience!.autoThunder = false; // a test's own strikes only
  const storm = { listeners: new Set<(s: SeenStrike) => void>() }; if (o.events?.some((e) => e.play.startsWith('strike:'))) sys.followStorm(storm);
  if (o.wind) { const K = o.wind; sys.followWind(() => { const t = ctx.currentTime; let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const a = K[i], b = K[Math.min(i + 1, K.length - 1)]; return a[1] + (b[1] - a[1]) * (b[0] > a[0] ? Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0]))) : 0); }); }
  if (o.covers) { const g = o.covers; sys.setManholes((x, z, r) => { const out: { x: number; z: number }[] = []; if (g > 0) for (let a = Math.ceil((x - r) / g) * g; a <= x + r; a += g) for (let b = Math.ceil((z - r) / g) * g; b <= z + r; b += g) out.push({ x: a, z: b }); return out; }); }
  let start: ReturnType<typeof sc.start>;
  if (o.passers) { const P = o.passers; sys.followUmbrellas(() => P.map(([a0, r, v]) => { const a = a0 + v * ctx.currentTime, st = start; return { x: st.x + st.dx * a - st.dz * r, y: heightAt(st.x, st.z) + 2.0, z: st.z + st.dz * a + st.dx * r }; })); }
  if (o.blocks) { const K = o.blocks; sys.setRoadBlocks(() => { let v = 0; for (const [t, k] of K) if (ctx.currentTime >= t) v = k; return v; }); }
  const map = new CityMap(streets);
  const trace: Trace | null = o.trace ? await fetch(o.trace).then((r) => r.json()) : null;
  const st = sc.start(map); start = st; if (trace) { st.x = trace.me[0][1]; st.z = trace.me[0][2]; sc.walk = 0; }
  const preset = AUDIO_PRESETS[quality];
  const sim = new MockSim(streets, 1974, quality === 'low' ? 40 : 150, quality === 'low' ? 120 : 400);
  sim.density = sc.traffic; sim.pedDensity = sc.peds;
  for (let k = 0; k < 900; k++) sim.update(0.1, { x: st.x, z: st.z }, sc.clock.minutes / 60); // warm up 90 s
  if (trace) { let i = 0, e = 0; const by = new Map<number, any>(); sim.update = () => { const now = ctx.currentTime, C = trace.cars; while (i < C.length - 2 && C[i + 1][0] <= now) i++; const a = C[i], b = C[Math.min(i + 1, C.length - 1)], u = b[0] > a[0] ? Math.max(0, Math.min(1, (now - a[0]) / (b[0] - a[0]))) : 0, to = new Map(b[1].map((v) => [v[0], v]));
    (sim as unknown as { vehicles: unknown[] }).vehicles = a[1].map((v) => { const w = to.get(v[0]) ?? v, q = by.get(v[0]) ?? by.set(v[0], { id: v[0], vclass: v[1], variant: v[2] }).get(v[0]); q.x = v[3] + (w[3] - v[3]) * u; q.y = v[4]; q.z = v[5] + (w[5] - v[5]) * u; q.yaw = v[6]; q.speed = v[7] + (w[7] - v[7]) * u; q.lights = v[8]; q.state = v[9]; return q; });
    while (e < trace.events.length && trace.events[e][0] <= now) { sim.fire(trace.events[e][1], trace.events[e][2]); e++; } }; }
  if (o.occupants) (sim as unknown as { occupants: unknown }).occupants = o.occupants.map(([role, a, r, speed], i) => ({ id: 9000 + i, role, x: st.x + st.dx * a - st.dz * r, z: st.z + st.dz * a + st.dx * r, y: heightAt(st.x, st.z) + 0.2, speed }));
  // Racks and hand trucks rolling by, a lit theatre front, the flower market along the street (as sim, exteriors and streets give them).
  if (o.wonders) { sys.debug.bank.wanted.add('wonders'); await sys.debug.bank.loadGroup('wonders'); (sys as unknown as { wonders: { wantedAt: number } }).wonders.wantedAt = 0; }
  if (o.racks || o.marquee || o.market !== undefined) await Promise.all(['trade', 'movement'].map((g) => { sys.debug.bank.wanted.add(g); return sys.debug.bank.loadGroup(g); })); // offline time outruns a load
  if (o.racks) (sim as unknown as { racks: () => unknown }).racks = () => o.racks!.map(([kind, a0, r, v, stop], i) => { const a = a0 + v * Math.min(ctx.currentTime, stop ?? 1e9); return { id: 700 + i, kind, x: st.x + st.dx * a - st.dz * r, z: st.z + st.dz * a + st.dx * r, yaw: 0, ped: 1 }; });
  if (o.marquee) sys.setMarquees([{ x: st.x + st.dx * o.marquee[0] - st.dz * 4, y: 4, z: st.z + st.dz * o.marquee[0] + st.dx * 4, chase: o.marquee[1] !== 0 }], (m) => m >= 18 * 60 || m < 2 * 60);
  if (o.market !== undefined) { sys.setMarket({ rows: [[st.x - st.dx * 60 - st.dz * 3, st.z - st.dz * 60 + st.dx * 3, st.x + st.dx * 60 - st.dz * 3, st.z + st.dz * 60 + st.dx * 3]], open: (m) => m >= 240 && m < 570 }); }
  sys.bindSim(sim);
  if (o.market !== undefined) { const n = o.market; (sys as unknown as { trade: { bindSim(x: unknown): void } }).trade.bindSim({ peds: Array.from({ length: n }, (_, i) => ({ x: st.x - st.dz * 3 + st.dx * (i - n / 2), z: st.z + st.dx * 3 + st.dz * (i - n / 2) })) }); }
  // Vendors: sim-owned types arrive through the mock sim's events and views (the same path as the real sim,
  // src/sim/vendors.ts); the ice-cream truck, which the sim doesn't own, through the direct handle.
  const truck = new Map<string, ReturnType<typeof sys.vendor>>(); const pushing = new Set<string>();
  for (const v of sc.vendors ?? []) {
    const vx = st.x + v.offset[0], vz = st.z + v.offset[1];
    if (v.type === 'ice_cream_truck') { truck.set(v.id, sys.vendor(v.id, v.type, [vx, heightAt(vx, vz), vz])); continue; }
    sim.vendorViews.push({ id: v.id, kind: v.type, state: 'open', cartX: vx, cartZ: vz, open: true, queue: v.id === 'dogs' ? 4 : v.id === 'nuts' ? 2 : 0 });
    sim.fire('vendorSpawned', { id: v.id, kind: v.type, pedId: -1, x: vx, z: vz - 0.8, cart: { prop: 'cart', x: vx, z: vz, yaw: 0 }, arriving: false });
  }
  const vendorEvent = (e: string, p?: Record<string, number>) => {
    const [, id, act] = e.split(':'); if (truck.has(id)) return;
    if (act === 'sale') sim.fire('vendorServed', { id, kind: '', pedId: -1, good: '' });
    else if (act === 'call') sim.fire('vendorCall', { id, kind: '', pedId: -1, x: 0, z: 0, bark: 'barks.vendor_calls' });
    else if (act === 'knockOver') { sim.fire('vendorAct', { id, pedId: -1, act: 'right_cart' }); const w = sim.vendorViews.find((q) => q.id === id); if (w) { w.open = false; w.state = 'righting'; } void p; }
    else if (act === 'righted') { sim.fire('cartRighted', { id }); const w = sim.vendorViews.find((q) => q.id === id); if (w) { w.open = true; w.state = 'open'; } }
    else if (act === 'move') pushing.add(id); else if (act === 'stop') pushing.delete(id);
  };
  /** Fire a raw sim event at an offset from the listener's start (bumps, litter, monte scatter). Strings in params: none needed. */
  const simEvent = (type: string, off: [number, number] = [0, 0], p: Record<string, number> = {}) => {
    const KINDS = ['brush', 'stumble', 'knockdown'], RESP = ['none', 'annoyed', 'angry', 'frightened'];
    const CTX = ['greet', 'greet_known', 'antagonize', 'fear', 'complain', 'player_running'];
    const ACTS = ['shout', 'gesture', 'forceIn', 'leanOnHorn', 'shove', 'argue', 'exchangeDetails', 'inspect', 'enterCar'];
    sim.fire(type, { id: p.who ?? 2, act: ACTS[p.act ?? 0], length: p.length ?? 3, chainDepth: p.depth ?? 0, reason: p.rage ? 'rage' : 'blocked', x: st.x + off[0], z: st.z + off[1], kind: KINDS[p.kind ?? 0], response: RESP[p.response ?? 0], archetype: 'npc.garment_pushboy', pool: 'barks.garment', context: CTX[p.context ?? 0], dirX: 1, dirZ: 0, by: 'ped', byPlayer: !!p.byPlayer });
  };
  // Combat events: 'gun:<tier>', 'hit:<material>', 'whiz' (a round passing ~1.5 m from the listener), 'gunfoley:<kind>'.
  const shots: (ShotReport & { t: number })[] = []; const mixLog: Record<string, unknown>[] = [];
  const combatEvent = (e: string, at: [number, number, number], t: number) => {
    const [kind, arg] = e.split(':');
    if (kind === 'gun') { const r = sys.gunshot(at, arg as GunTier, e.endsWith(':click') ? { family: 'test.click' } : {}); if (r) shots.push({ ...r, t }); }
    else if (kind === 'hit') sys.bulletImpact(at, arg as Material);
    else if (kind === 'gunfoley') sys.gunFoley(arg as 'pump', at);
    else if (kind === 'whiz') sys.bulletPass(at, [x + 1.5 * st.dz, 1.6, z - 1.5 * st.dx]);
  };
  // Gameplay events for the dispatch scanner, through bindGameplay exactly as gameplay's emitter delivers them.
  const gpH = new Map<string, ((e: unknown) => void)[]>(); sys.bindGameplay({ on: (t, cb) => { gpH.set(t, [...(gpH.get(t) ?? []), cb]); } });
  const gp = (t: string, e: unknown) => { for (const cb of gpH.get(t) ?? []) cb(e); };
  const dispatchLog: { t: number; text: string; speaker: string; duration: number; urgent: boolean }[] = [];
  sys.on('dispatch', (e) => dispatchLog.push({ t: +ctx.currentTime.toFixed(2), ...e }));
  const lineLog: { t: number; speaker: string; text: string }[] = [];
  sys.dialogue.on('subtitle', (e) => lineLog.push({ t: +ctx.currentTime.toFixed(2), speaker: e.speaker, text: e.text }));
  const gpEvent = (name: string, at: [number, number]) => {
    const place = sys.placeName(at[0], at[1]);
    const desc = { sex: { v: 'male', c: 0.8 }, subject: { v: 'male, thirties, medium build', c: 0.6 }, clothes: [{ v: 'tan leisure suit', c: 0.7 }], vehicle: { id: 'car.9', vclass: { v: 'sedan', c: 0.7 }, colour: { v: 'green', c: 0.7 }, plate: { v: '4K', c: 0.6 } } };
    if (name === 'heat4') gp('reportFiled', { id: 1, severity: 4.0, description: desc, lastKnown: at, merged: true });
    else if (name === 'report') { gp('reportFiled', { id: 1, severity: 2.0, description: desc, lastKnown: at, merged: false }); gp('radio', { precinct: 'precinct.midtown_central', at, text: `Midtown Central, shots fired at ${place}. …Male, thirties, medium build, tan leisure suit, green sedan, plate starting 4K, may be armed…` }); }
    else if (name === 'dispatched') gp('police', { kind: 'dispatched', unit: 'unit.7', report: 1 });
    else if (name === 'pursuit') { gp('police', { kind: 'pursuit', unit: 'unit.7', suspect: 'player' }); gp('radio', { precinct: 'precinct.midtown_central', at, text: `All units Midtown Central, in pursuit at ${place}. …Male, tan leisure suit…` }); }
    else if (name === 'lost') gp('police', { kind: 'lost', unit: 'unit.7', report: 1, at });
    else if (name === 'copKilled') gp('copKilled', { id: 'cop.3', by: 'player', at: [at[0], 0, at[1]], precinct: 'precinct.midtown_central' });
    else if (name === 'cleared') gp('police', { kind: 'cleared', report: 1, precinct: 'precinct.midtown_central', why: 'decay' });
  };
  const tinStops = new Map<string, () => void>();
  const carOn: Record<string, ((e: unknown) => void)[]> = {};
  let skidTick: ((now: number) => void) | null = null;
  if (o.drive) {
    const d = o.drive;
    const lerp = (K: number[][], t: number, k: number) => { const g = (r: number[]) => r[k] ?? 0; if (t <= K[0][0]) return g(K[0]); for (let i = 1; i < K.length; i++) if (t <= K[i][0]) { const u = (t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]); return g(K[i - 1]) + u * (g(K[i]) - g(K[i - 1])); } return g(K[K.length - 1]); };
    const at = (t: number, k: 1 | 2 | 3) => lerp(d.keys, t, k);
    const hs: ((e: unknown) => void)[] = [];
    // In the cabin the car is where the listener is (engine 1.6 m ahead of the driver's head), not 6 m off.
    const carPos = (): [number, number, number] => d.cabin ? [st.x + 1.6 * st.dx, heightAt(st.x, st.z) + 0.6, st.z + 1.6 * st.dz] : [st.x + 6 * st.dz, heightAt(st.x, st.z) + 0.5, st.z - 6 * st.dx];
    ENGINE_DEBUG.layer = d.layer ?? 'both';
    sys.hybridEngines = d.hybrid !== false; if (d.hybrid !== false) await sys.prepareVehicle(d.profile);
    const vid = d.id ?? 'test.car';
    sys.attachVehicle({ id: vid, rpm: () => at(ctx.currentTime, 1), load: () => at(ctx.currentTime, 2), position: carPos, speed: () => at(ctx.currentTime, 3), on: (type, cb) => { if (type === 'skid') hs.push(cb); (carOn[type] ??= []).push(cb); },
      brake: d.brake ? () => lerp(d.brake!, ctx.currentTime, 1) : undefined, indicator: d.indicator ? () => (ctx.currentTime >= d.indicator![0] && ctx.currentTime < d.indicator![1] ? 1 : 0) : undefined, surface: d.surface ? () => d.surface! : undefined, doorOpen: d.doors ? (seat) => { const K = d.doors![d.coupe && seat === 'rearLeft' ? 'driver' : seat]; return K ? lerp(K, ctx.currentTime, 1) : null; } : undefined }, d.profile);
    if (d.cabin) sys.setCabin(vid);
    skidTick = (now: number) => { for (const [t, surface] of d.skids ?? []) if (now >= t && now < t + 1.0) for (const cb of hs) cb({ intensity: 1, surface }); }; // a 1 s slide each
  }
  const step = 768 / sr;
  if (o.ambientBarks === false) sys.dialogue!.system.ambientBarks = false;
  if (o.slice === false) { sys.debug.ambience!.slice = false; sys.debug.ambience!.subway.stations = false; }
  // Scripted lines' banks load before the render: an offline render runs faster than real time and doesn't wait for a
  // download, so a line would otherwise start whenever its bank arrived (horn-check's duck read 0.3-15.6 dB run to run).
  await sys.preloadLines((sc.events ?? []).filter((e) => e.play.startsWith('line:') || /^say(at)?:/.test(e.play)).map((e) => { const [speaker, text, emotion] = e.play.slice(e.play.indexOf(':') + 1).split('|'); return { speaker, text, emotion: emotion ?? (e.play.startsWith('line:') ? undefined : 'neutral') }; }));
  // Like the game's loading screen: warm audio at the start position before play starts (the engine calls prewarm too).
  { const ls = { position: [st.x, heightAt(st.x, st.z) + 1.8, st.z] as [number, number, number], forward: [st.dx, 0, st.dz] as [number, number, number], up: [0, 1, 0] as [number, number, number], velocity: [0, 0, 0] as [number, number, number] }; sys.prewarm(ls); } /* the scene's wanted groups resident (re-baked if the all-groups preload evicted them) */ await sys.settle(); sys.timing.samples.length = 0; const frames = Math.floor(seconds / step) - 1;
  let x = st.x, z = st.z, maxReal = 0, maxTotal = 0; const voiceLog: number[] = [];
  const listener = () => ({ position: [x, heightAt(x, z) + 1.8, z] as [number, number, number], forward: [st.dx, 0, st.dz] as [number, number, number], up: [0, 1, 0] as [number, number, number], velocity: [st.dx * sc.walk, 0, st.dz * sc.walk] as [number, number, number] });
  let minutes = sc.clock.minutes; const audit: Record<string, { gain: number; near: number; s: number; at: number[] | null }> = {};
  if (o.steam) sys.setSteamVents(o.steam.map((v) => ({ kind: v.kind, x: st.x + st.dx * v.along, z: st.z + st.dz * v.along, strength: v.strength })));
  const sharedW = { rain: 0, wet: 0 }; if (o.shared) { sharedW.rain = o.shared[0][1]; sharedW.wet = o.shared[0][2]; sys.followWeather(sharedW); }
  const tick = () => {
    x += st.dx * sc.walk * step; z += st.dz * sc.walk * step; minutes += step * (o.clockRate ?? 1 / 60);
    if (o.rain) { const K = o.rain, t = ctx.currentTime; let r = K[K.length - 1][1]; if (t <= K[0][0]) r = K[0][1]; else for (let i = 1; i < K.length; i++) if (t <= K[i][0]) { r = K[i - 1][1] + (t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]) * (K[i][1] - K[i - 1][1]); break; }
      const w = sys.debug.env.weather; w.rain = r; w.wet = Math.max(w.wet, r); sys.setWeather(r > 0.005 ? 'rain' : (w.wet > 0.05 ? 'overcast' : 'clear'), r); }
    if (o.shared) { const K = o.shared, t = ctx.currentTime; let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++;
      const a = K[i], b = K[Math.min(i + 1, K.length - 1)], u = b[0] > a[0] ? Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0]))) : 0; sharedW.rain = a[1] + (b[1] - a[1]) * u; sharedW.wet = a[2] + (b[2] - a[2]) * u; sys.setWeather(sharedW.rain > 0 ? 'rain' : 'overcast'); }
    if (o.cover) { let c = 0; for (const [t, v] of o.cover) if (ctx.currentTime >= t) c = v; sys.setCover(c, o.coverKind); }
    sim.update(step, { x, z }, minutes / 60); skidTick?.(ctx.currentTime);
    for (const w of sim.vendorViews) if (pushing.has(w.id)) w.cartX += 1.1 * step;
    sys.setClock(minutes, sc.clock.date);
    if (!(o.block && ctx.currentTime >= o.block[0] && ctx.currentTime < o.block[1] && (ctx.currentTime - o.block[0]) % (o.block[2] + 0.15) < o.block[2])) sys.update(step, listener()); // a blocked page: one or two frames between freezes
    if (o.audit) for (const q of sys.debug.vm.voices) { const g = (q as any).chain?.lg ?? 0; if (g < 1e-4) continue; const a = (audit[q.o.name] ??= { gain: 0, near: 1e9, s: 0, at: null }); a.s += step; if (g > a.gain) { a.gain = g; const p = q.pos?.() ?? null; a.at = p && [...p].map((c) => +c.toFixed(0)); } if (q.positional) a.near = Math.min(a.near, q.dist); }
    const v = sys.stats.voices; maxReal = Math.max(maxReal, v.real ?? 0); maxTotal = Math.max(maxTotal, v.total ?? 0);
  };
  const holds: Promise<unknown>[] = []; // the render waits for these (a download in flight): offline time outruns the network
  for (let k = 1; k <= frames; k++) {
    const t = k * step;
    void ctx.suspend(t).then(() => { tick(); if (k % 62 === 0) voiceLog.push(sys.stats.voices.real ?? 0); if (o.mixLog && k % 16 === 0) mixLog.push({ beds: sys.debug.ambience!.bedGains(), hour: minutes / 60, t: +t.toFixed(2), x: +x.toFixed(1), z: +z.toFixed(1), ...sys.debug.ambience!.mixState, ...Object.fromEntries(Object.entries(sys.debug.ambience!.mix).map(([a, b]) => [a, +(b as number).toFixed(3)])) }); for (const e of sc.events ?? []) if (Math.floor(e.t / step) === k) /* exactly one frame per event (|e.t - t| < step/2 missed half-step times) */ e.play.startsWith('vendor:') ? vendorEvent(e.play, e.params) : e.play.startsWith('sim:') ? simEvent(e.play.slice(4), e.offset, e.params) : e.play.startsWith('gpshot:') ? (() => { // through gameplay's 'shot' event: origin at the offset, aimed 3 m beside the listener
      const ox = x + (e.offset?.[0] ?? 0), oz = z + (e.offset?.[1] ?? 0), oy = heightAt(ox, oz) + 1.4, tx = x - 3 * st.dz, tz = z + 3 * st.dx, ty = heightAt(x, z) + 1.6;
      const L = Math.hypot(tx - ox, ty - oy, tz - oz) || 1; gp('shot', { weapon: e.play.slice(7), origin: [ox, oy, oz], dir: [(tx - ox) / L, (ty - oy) / L, (tz - oz) / L], player: false, indoors: !!e.params?.indoors });
    })() : e.play.startsWith('hoof:') ? (() => { const [, surface, gait, inten, leg] = e.play.split(':'); const ox = x + (e.offset?.[0] ?? 0), oz = z + (e.offset?.[1] ?? 0); sys.horseFootfall({ leg: (leg ?? 'FL') as 'FL', hind: (leg ?? 'FL').startsWith('H'), surface, speed: 0, gait: gait as 'walk', intensity: +inten, position: [ox, heightAt(ox, oz), oz] }); })() : e.play.startsWith('weapon:') ? (() => { const r = sys.weaponShot([x + (e.offset?.[0] ?? 0), heightAt(x + (e.offset?.[0] ?? 0), z + (e.offset?.[1] ?? 0)) + 1.4, z + (e.offset?.[1] ?? 0)], e.play.slice(7), { indoors: !!e.params?.indoors }); if (r) shots.push({ ...r, t }); })() : e.play.startsWith('step:') ? sys.footstep({ position: [x + (e.offset?.[0] ?? 1), heightAt(x, z) + 0.05, z + (e.offset?.[1] ?? 0)], surface: e.play.slice(5), intensity: e.params?.intensity ?? 0.8, run: !!e.params?.run, who: 'player' }) : e.play.startsWith('foley:') ? sys.foley(e.play.slice(6) as 'vault', [x + (e.offset?.[0] ?? 1), heightAt(x, z) + 0.8, z + (e.offset?.[1] ?? 0)], e.params?.intensity ?? 0.7) : e.play.startsWith('say:') ? (() => { const [spk, text, em] = e.play.slice(4).split('|'); void sys.say(spk, text, [x + 2, heightAt(x, z) + 1.6, z], { emotion: em }); })() : e.play.startsWith('line:') ? (() => { const [spk, text, em] = e.play.slice(5).split('|'); const id = `test.line${e.t}`; sys.dialogue.registerScript({ id, lines: [{ id: 'l1', speaker: spk, text, emotion: em }] } as never); void sys.dialogue.play(id, 'l1'); })() : e.play.startsWith('sayat:') ? (() => { const [spk, text, em] = e.play.slice(6).split('|'), ox = x + (e.offset?.[0] ?? 2), oz = z + (e.offset?.[1] ?? 0); void sys.say(spk, text, [ox, heightAt(x, z) + 1.6, oz], { emotion: em }); })() /* say: at the event's offset */ : e.play.startsWith('strike:') ? (() => { const s = JSON.parse(e.play.slice(7)); for (const f of storm.listeners) f(s); })() : e.play.startsWith('flock:') ? sys.flock([x + (e.offset?.[0] ?? 4), heightAt(x, z), z + (e.offset?.[1] ?? 0)], +e.play.split(':')[1], e.play.split(':')[2] !== 'calm') : e.play.startsWith('card:') ? (e.play === 'card:own' && (sys.cardOwn = true), sys.card(e.play !== 'card:off'), void holds.push(new Promise((r) => setTimeout(r, 1500)))) : e.play.startsWith('door:') ? (() => { const [, act, material, old] = e.play.split(':'); sys.door(act as 'open', [x + (e.offset?.[0] ?? 2), heightAt(x, z) + 1.1, z + (e.offset?.[1] ?? 0)], { material: material as 'wood', ...(old ? { old: true } : {}) }); })() : e.play.startsWith('one:') ? sys.debug.env.oneShot(e.play.slice(4), { category: e.params?.far ? 'siren' : 'footstep', gain: e.params?.gain ?? 1, at: [x + (e.offset?.[0] ?? 0), heightAt(x, z) + 1.2, z + (e.offset?.[1] ?? 0)], priority: 9 }) : e.play.startsWith('emit:') ? (() => { const [, type, json] = /^emit:(\w+):(.*)$/.exec(e.play)!; const d = JSON.parse(json); if (e.offset) d.at = [x + e.offset[0], heightAt(x, z), z + e.offset[1]]; gp(type, d); })() : e.play.startsWith('car:') ? (() => { const [, type, json] = /^car:(\w+):(.*)$/.exec(e.play)!; for (const cb of carOn[type] ?? []) cb(JSON.parse(json)); })() : e.play.startsWith('umbrella:') ? sys.umbrella(e.play.endsWith('open'), [x + (e.offset?.[0] ?? 0), heightAt(x, z) + 1.9, z + (e.offset?.[1] ?? 0)]) : e.play.startsWith('camera:') ? sys.camera(e.play.slice(7) as 'slr', [x + (e.offset?.[0] ?? 1), heightAt(x, z) + 1.4, z + (e.offset?.[1] ?? 0)]) : e.play.startsWith('tackle:') ? gp('tackle', { target: 'npc.test', hit: e.play.endsWith('hit') }) : e.play.startsWith('honk:') ? void sys.debug.vehicles.horn(e.play.split(':')[1], [x + (e.offset?.[0] ?? 40), heightAt(x, z) + 1.0, z + (e.offset?.[1] ?? 0)], e.params?.dur ?? 0.7, e.play.split(':')[2] ?? e.t, { force: !!e.params?.force }) /* a traffic horn through the gate (force: past it) */ : e.play.startsWith('routepre:') ? void holds.push(sys.preloadRoute(e.play.slice(9))) : e.play.startsWith('route:') ? void holds.push(sys.routeCall(e.play.split('|')[0].slice(6), e.play.split('|')[1], e.play.split('|')[2])) : e.play.startsWith('tinbird:') ? (() => { const at: [number, number, number] = [x + (e.offset?.[0] ?? 0), heightAt(x, z) + 1.4, z + (e.offset?.[1] ?? 0)]; if (e.play === 'tinbird:on') tinStops.set('t', sys.tinBird('test.tin', at)); else { tinStops.get('t')?.(); tinStops.delete('t'); } })() : e.play.startsWith('room:') ? void sys.debug.env.oneShot(e.play.slice(5), { category: 'emitter', bus: 'ambience', room: true, gain: e.params?.gain ?? 1, at: [x + (e.offset?.[0] ?? 2), heightAt(x, z) + 1.0, z + (e.offset?.[1] ?? 0)] }) /* a one-shot in the listener's room (room tone's own events are): room tails */ : e.play.startsWith('subway:') ? void sys.debug.ambience!.subway.spawnToward(e.play.split(':')[1], e.params?.z ?? -31) : e.play.startsWith('hydrant:') ? sys.hydrant(x + (e.offset?.[0] ?? 0), z + (e.offset?.[1] ?? 0), e.play === 'hydrant:on') : e.play.startsWith('quest:') ? sys.questState(e.play.split(':')[1], e.play.split(':')[2] as 'after') : e.play.startsWith('gp:') ? gpEvent(e.play.slice(3), [x + (e.offset?.[0] ?? 0), z + (e.offset?.[1] ?? 0)]) : /^(gun|hit|whiz|gunfoley)/.test(e.play) ? combatEvent(e.play, [x + (e.offset?.[0] ?? 0), heightAt(x + (e.offset?.[0] ?? 0), z + (e.offset?.[1] ?? 0)) + 1.4, z + (e.offset?.[1] ?? 0)], t) : sys.play(e.play, e.offset ? [x + e.offset[0], 1, z + e.offset[1]] : undefined, e.params); if (!holds.length) return ctx.resume(); return Promise.race([Promise.all(holds.splice(0)), new Promise((r) => setTimeout(r, 2000))]).then(() => ctx.resume()); });
  }
  sys.update(step, listener());
  const t0 = performance.now();
  const buf = await ctx.startRendering();
  const renderMs = performance.now() - t0;
  const stats = sys.stats;
  const spikes = sys.timing.samples.map((v, i) => [i, +v.toFixed(1)]).filter((q) => q[1] > 2.5);
  const timing = sys.timing.samples.slice().sort((a, b) => a - b);
  const pct = (p: number) => timing[Math.min(timing.length - 1, Math.floor(timing.length * p))];
  // Unload and count what's still wired.
  const connectedBefore = live.size;
  sys.dispose(false);
  const leaked = [...live.keys()].map((n) => n.constructor.name);
  // Output sanity.
  const L = buf.getChannelData(0), R = buf.getChannelData(1);
  let nan = 0, sub = 0, peak = 0;
  for (const ch of [L, R]) for (let i = 0; i < ch.length; i++) { const v = ch[i]; if (!Number.isFinite(v)) nan++; else { const a = Math.abs(v); if (a !== 0 && a < 1.1754944e-38) sub++; if (a > peak) peak = a; } }
  const inter = new Float32Array(L.length * 2); for (let i = 0; i < L.length; i++) { inter[i * 2] = L[i]; inter[i * 2 + 1] = R[i]; }
  return {
    id, title: sc.title, quality, profile: o.profile ?? 'mobile', sr, seconds, renderMs, pcm: b64(inter.buffer),
    checks: { nan, subnormals: sub, samplePeak: peak, maxRealVoices: maxReal, voiceCap: preset.voices, maxTotalVoices: maxTotal, connectedBeforeUnload: connectedBefore, leakedNodes: leaked.length, leakedTypes: leaked.slice(0, 20), nodesCreated: created.n, limiter: stats.mixer },
    timing: { frames: timing.length, p50: pct(0.5), p95: pct(0.95), p99: pct(0.99), max: timing[timing.length - 1], mean: timing.reduce((a, b) => a + b, 0) / Math.max(1, timing.length) },
    wonders: o.wonders ? (sys as unknown as { wonders: { at: unknown } }).wonders.at : null, audit, stats: { ...stats, voices: stats.voices, voiceLog }, inside: { gain: sys.debug.vm.insideGain, lp: sys.debug.vm.insideLp }, thunder: sys.debug.ambience?.lastThunder ?? null, hydrantsOpen: sys.debug.ambience?.hydrantsOpenNow() ?? 0, realism: sys.debug.ambience?.blend.stats ?? null, plays: { ...sys.debug.vm.plays }, canyon: { ...sys.debug.env.canyon.state }, shots, mixLog, spikes, crack: sys.debug.gunfire?.lastCrack ?? null, dispatchLog, lineLog,
  };
}

/** Limiter torture: impulses, +12 dB square bursts and near-Nyquist sines through the master chain. */
export async function limiterTest(sr = 48000) {
  const sys = new AudioSystem({ quality: 'high', context: new OfflineAudioContext(2, sr * 6, sr) });
  await sys.whenReady();
  const ctx = sys.context; const n = sr * 6; const b = ctx.createBuffer(2, n, sr);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      if (t < 1) d[i] = (i % 4800 === 0) ? 4 : 0;                                    // isolated full-scale x4 impulses
      else if (t < 2) d[i] = Math.sign(Math.sin(2 * Math.PI * 110 * t)) * 4 * (Math.sin(2 * Math.PI * 3 * t) > 0 ? 1 : 0.05); // gated +12 dB square
      else if (t < 4) d[i] = 3 * Math.sin(2 * Math.PI * (sr / 4) * t + Math.PI / 4 + c);   // fs/4 sine: inter-sample peaks
      else d[i] = 2.5 * Math.sin(2 * Math.PI * (11000 + 9000 * (t - 4) / 2) * t);           // rising sweep to 20 kHz
    }
  }
  const s = ctx.createBufferSource(); s.buffer = b; s.connect(sys.debug.mixer.busIn.sfx); s.start(0);
  const out = await (ctx as OfflineAudioContext).startRendering();
  const L = out.getChannelData(0), R = out.getChannelData(1); const inter = new Float32Array(n * 2); for (let i = 0; i < n; i++) { inter[i * 2] = L[i]; inter[i * 2 + 1] = R[i]; }
  const st = sys.stats.mixer; sys.dispose(false);
  return { pcm: b64(inter.buffer), sr, clamps: st.clips };
}

/** One generated song straight from the music worklet (no radio speaker), for listening and CPU cost. */
export async function renderMusic(style: number, seed: number, bpm: number, seconds = 20, sr = 48000) {
  const ctx = new OfflineAudioContext(2, sr * seconds, sr);
  const sys = new AudioSystem({ quality: 'high', context: ctx, content: false }); await sys.whenReady();
  const n = new AudioWorkletNode(ctx, 't74-music', { numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2] });
  n.connect(ctx.destination); n.port.postMessage({ cmd: 'track', seed, bpm, style, offset: 0, gain: 1, dur: 180 });
  // Chrome doesn't deliver worklet port messages while an offline render runs flat out: pause at the
  // first quantum so the 'track' message lands (real-time contexts deliver it immediately).
  let pausedMs = 0;
  void ctx.suspend(128 / sr).then(async () => { const t = performance.now(); await new Promise((r) => setTimeout(r, 50)); pausedMs = performance.now() - t; await ctx.resume(); });
  const t0 = performance.now(); const out = await ctx.startRendering(); const ms = performance.now() - t0 - pausedMs;
  n.port.postMessage({ cmd: 'dispose' }); n.disconnect(); sys.dispose(false);
  const L = out.getChannelData(0), R = out.getChannelData(1); const inter = new Float32Array(L.length * 2); let nan = 0;
  for (let i = 0; i < L.length; i++) { inter[i * 2] = L[i]; inter[i * 2 + 1] = R[i]; if (!Number.isFinite(L[i]) || !Number.isFinite(R[i])) nan++; }
  return { pcm: b64(inter.buffer), sr, renderMs: ms, realtimeFactor: (seconds * 1000) / ms, nan };
}

export function startOffline() {
  (window as unknown as { __T74AUDIO: unknown }).__T74AUDIO = { render, hornKinds, limiterTest, renderMusic, scenarios: SCENARIOS.filter((s) => !s.extra).map((s) => s.id), extras: SCENARIOS.filter((s) => s.extra).map((s) => s.id), ready: true };
  document.getElementById('loading')?.remove();
  document.body.insertAdjacentHTML('beforeend', '<pre id="t74a" style="color:#ccc;padding:20px">audio offline harness ready</pre>');
}

/** Test: every horn kind, 0.7 s each, 1.5 s apart, through a plain offline context (vehicle-check F). */
async function hornKinds(kinds: string[], sr = 48000) {
  const ctx = new OfflineAudioContext(2, Math.round(sr * (kinds.length * 1.5 + 1)), sr); const noise = makeNoise(ctx);
  kinds.forEach((k, i) => { const g = hornSource(ctx, noise, k, 7, 0.7); g.output.connect(ctx.destination); g.start(0.5 + i * 1.5, 0); });
  const out = await ctx.startRendering(); const L = out.getChannelData(0), R = out.getChannelData(1); const inter = new Float32Array(L.length * 2); for (let i = 0; i < L.length; i++) { inter[i * 2] = L[i]; inter[i * 2 + 1] = R[i]; }
  return { pcm: b64(inter.buffer), sr };
}
