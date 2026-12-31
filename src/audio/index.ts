/**
 * Tenderloin '74 audio: public entry point (integration contract from docs/briefs/AUDIO_BRIEF.md).
 *
 * The engine owns one AudioSystem. Call `unlock()` from the first user gesture (it also arms
 * itself on the first gesture anyway), `load()` once with the world data (or nothing: it fetches
 * the chunks and streets itself), then `update(dt, listener)` every frame.
 *
 * Extensions beyond the brief's contract are additive and optional (see ENGINE_REQUESTS.md):
 * `opts.context` (offline rendering), `setLoudnessProfile`, `footstep`, `dialogue.overhear`,
 * `dialogue.on('subtitleEnd')`, `on('lightning')`, `stats`, `dispose`.
 */
import { MenuSound, type MenuSoundName } from './ui/menu';
import { recordedAs } from './dialogue/voiceKey';
import { AUDIO_PRESETS, type BusId, type LoudnessProfile, type QualityName, type Vec3, type Category } from './config';
import { AudioRuntime } from './core/runtime';
import { Mixer } from './core/mixer';
import { VoiceManager, measureHrtfLatency, type Listener } from './core/voices';
import { AcousticGeometry, type StreetRec } from './acoustics/geometry';
import { CanyonAnalyzer, interiorReverb, lerpReverb, OUTDOOR_KINDS } from './acoustics/canyon';
import { RoomTone } from './world/roomTone';
import { AssetBank, GROUPS, RESIDENT_GROUPS } from './assets/bank';
import { EngineGrains } from './vehicles/engineGrains';
import { ROUTE_DEFAULT_SPEAKER, matchCall, slotEmotion, slotName, speakersFor, splitCall, type CallLine } from './dialogue/routeCalls';
import { makeNoise, noiseBytes, bufferSource, tickDrifts, type Noise } from './synth/live';
import { CityMap, weekday } from './world/cityMap';
import { Wonders } from './world/wonders';
import { ShotStreet } from './world/shotStreet';
import { March, type Chant, type MarchView } from './world/march';
import { CardSound, CARD_S, FADE_IN } from './world/card';
import { Trade, type MarketPlace, type MarqueeSpot } from './world/trade';
import { Ambience, runAudioTimers, clearAudioTimers, setTimeoutAudio, type StormLike } from './world/ambience';
import { VehicleAudio, type AttachedVehicle, type SimLike } from './vehicles/vehicles';
import { Footsteps } from './world/footsteps';
import { Dispatch } from './world/dispatch';
import { Foreshadow } from './world/foreshadow';
import { Gunfire, type GunTier, type Material, type ShotReport } from './world/gunfire';
import { CrowdReactions } from './world/crowdReactions';
import { Vendors, type VendorHandle, type VendorType } from './world/vendors';
import { RadioSystem } from './radio/radio';
import type { StationDef } from './radio/stations';
import { stationsFromNarrative } from './radio/narrative';
import { DialogueSystem, runAudioSleepers, type Script } from './dialogue/dialogue';
import { VoiceLibrary } from './dialogue/voiceLibrary';
import { GrandCentral } from './world/grandCentral';
import { FootChase } from './world/chase';
import { Fights } from './world/fights';
import { Dogs } from './world/dogs';
import { Rng } from './worklets/dsp';
import { readChunk, type ChunkData } from '../shared/chunkFormat';
import { REGION } from '../shared/geo';
import { loadTerrain, heightAt } from '../shared/terrain';
import type { Env, OneShotOpts, Power, Weather } from './env';
import { hyp, hyp3 } from './core/hyp';
import { AUDIO_PERF } from './core/perf';

export type { Vec3, BusId, QualityName };
export type { VendorHandle, VendorType } from "./world/vendors";
export type { GunTier, Material, ShotReport } from "./world/gunfire";

/** barks.combat contexts (gameplay's AI barks name one of these). */
const COMBAT_CONTEXTS = new Set(['spot', 'cover', 'flank', 'reload', 'hurt', 'retreat', 'taunt', 'disarmed', 'down_nonlethal']);
const AMBIENT_CATS = new Set<Category>(['animal', 'emitter', 'subway', 'weather', 'bed']);

/** Vehicles' HorseFootfallEvent (src/vehicles/horse/Horse.ts, 5dd45e7d), structurally. */
export interface HorseFootfall { leg: 'FL' | 'FR' | 'HL' | 'HR'; hind: boolean; surface: string; speed: number; gait: 'walk' | 'trot' | 'canter' | 'gallop'; intensity: number; position: [number, number, number] }
const HOOF_BY_SURFACE: Record<string, string> = { asphalt: 'hoof.hard', concrete: 'hoof.hard', cobbles: 'hoof.cobble', dirt: 'hoof.soft', grass: 'hoof.soft', wood: 'hoof.wood', metal: 'hoof.metal' };

export class AudioSystem {
  readonly quality = AUDIO_PRESETS.high;
  readonly runtime: AudioRuntime;
  private mixer!: Mixer;
  private vm!: VoiceManager;
  private geo = new AcousticGeometry();
  private canyon!: CanyonAnalyzer;
  private bank!: AssetBank;
  private noise!: Noise;
  private env!: Env;
  private ambience: Ambience | null = null;
  private vehicles!: VehicleAudio;
  private engineGrains: EngineGrains | null = null;
  /** CC0 field-recording layer (blended with the synthesis, which stays as the fallback). false = synthesis only (A/B). */
  get recordings() { return this._rec; }
  set recordings(on: boolean) { this._rec = on; if (this.env) this.env.recordings = on; }
  private _rec = true;
  /** The player opened (true) or closed an umbrella: rain on its canopy over the head, from field recordings. */
  setUmbrella(open: boolean) { if (!this.env || this.env.umbrella === open) return; this.env.umbrella = open; const l = this.vm.listener.position; this.umbrella(open, [l[0], l[1] + 0.4, l[2]]); }
  /** Someone in the crowd opens or shuts an umbrella at `at` (head height). */
  umbrella(open: boolean, at: Vec3) { if (this.env) this.oneShot(open ? 'foley.umbrella.open' : 'foley.umbrella.close', { category: 'footstep', at, gain: 0.5, priority: 4 }); }
  /** The open umbrellas within r metres of a point (canopy height): rain patters on the nearest as it passes. After load(). */
  followUmbrellas(near: ((x: number, z: number, r: number) => readonly { x: number; y: number; z: number }[]) | null) { this.ambience?.followUmbrellas(near); }
  /** `n` pigeons take off at `at`: all at once when startled (a shot, a dash through them), else one after another. */
  flock(at: Vec3, n: number, startled = true) { this.ambience?.flock(at, n, startled); }
  /** The game's steam vents (world/steamVents.ts STEAM_VENTS, steamAmount): the hiss and rumble stand where the steam is. */
  setSteamVents(vents: readonly { kind: string; x: number; z: number; strength: number }[], amount?: (minutes: number, wet: number, rain: number) => number) { this.ambience?.setSteamVents(vents, amount); }
  /**
   * The listener is under something outdoors: 0 open sky .. 1 fully under. 'canvas' (an awning: rain drums on it
   * overhead) or 'solid' (a marquee, scaffold planks: only quieter). The rain on the open street drops a little and none
   * falls on the player's coat or umbrella. Eased here, so a yes/no a few times a second is enough; ignored in a car.
   */
  setCover(amount: number, kind: 'canvas' | 'solid' = 'canvas') { this.coverTarget = Math.max(0, Math.min(1, amount || 0)); if (this.env && this.coverTarget > 0) this.env.coverKind = kind; }
  private coverTarget = 0;
  private wonders: Wonders | null = null;
  /** A pay phone at `at` rings eight times (wonder 20): how long that takes, and `answered()` when someone lifts it. */
  payPhone(at: Vec3): { seconds: number; answered(): void } { return this.wonders ? this.wonders.payPhone(at) : { seconds: 0, answered() {} }; }
  private trade: Trade | null = null; private marquees: [readonly MarqueeSpot[], (minutes: number) => boolean] | null = null; private market: MarketPlace | null = null;
  /** The lit theatre fronts one sees (y over the ground), and when they are lit: transformers and the flasher drum behind the chasing bulbs. */
  setMarquees(list: readonly MarqueeSpot[], lit: (minutes: number) => boolean) { this.marquees = [list, lit]; this.trade?.setMarquees(list, lit); }
  /** The flower market's rows and hours (streets' flowerKit): pails, water, shears, paper, buyers' talk where people stand. */
  setMarket(m: MarketPlace | null) { this.market = m; this.trade?.setMarket(m); }
  /** How much Belgian block shows through the road at x, z, 0..1 (streets' `blockShowing`): tyres drum on it, the trim rattles, skids chatter. */
  setRoadBlocks(at: ((x: number, z: number) => number) | null) { this.roadBlocks = at; if (this.vehicles) this.vehicles.blocksAt = at; }
  /** The manhole covers one sees round a point (streets' `coversNear`): one in four is loose and clanks under a wheel. */
  setManholes(near: ((x: number, z: number, r: number) => { x: number; z: number }[]) | null) { this.covers = near; if (this.vehicles) this.vehicles.coversNear = near; }
  private covers: ((x: number, z: number, r: number) => { x: number; z: number }[]) | null = null;
  private roadBlocks: ((x: number, z: number) => number) | null = null;
  /** Player-car engines: recorded CC0 grains blended with the synthesis (true) or synthesis only. */
  set hybridEngines(on: boolean) { if (this.vehicles) this.vehicles.hybrid = on; }
  private footsteps: Footsteps | null = null;
  private vendors!: Vendors;
  private crowd!: CrowdReactions;
  private gunfire: Gunfire | null = null;
  private dispatch!: Dispatch; private march!: March;
  private foreshadow!: Foreshadow;
  private streetList: StreetRec[] = [];
  private sim: SimLike | null = null;
  private power = new Map<string, Power>();
  private canyonT = 0; private preloadT = 0;
  private weatherTarget: Weather = 'clear';
  private listeners: Record<string, ((e: any) => void)[]> = {};
  private baseUrl: string;
  private loaded = false;
  private customStations = false;
  private useContent = true;
  private voiceLib: VoiceLibrary | null = null;
  private grandCentral: GrandCentral | null = null;
  private chase: FootChase | null = null;
  private dogs: Dogs | null = null;
  /** Which rendered speech set plays: Kokoro (oversight, 25 Dec), eSpeak with ?voice=espeak or where a build has no Kokoro files; the owner can still choose. */
  voiceSet: 'espeak' | 'kokoro';
  private ready: Promise<void>;
  radio!: { setStation(id: string | null): void; readonly stations: readonly { id: string; name: string }[]; readonly system: RadioSystem };
  dialogue!: { play(scriptId: string, lineId: string, at?: Vec3, opts?: { filter?: 'phone' | 'radio' }): Promise<void>; on(type: 'subtitle' | 'subtitleEnd', cb: (e: any) => void): void; overhear: DialogueSystem['overhear']; registerScript(s: Script): void; bark: DialogueSystem['bark']; readonly system: DialogueSystem };
  readonly timing = { updateMs: 0, updateMaxMs: 0, frames: 0, sumMs: 0, samples: [] as number[], parts: {} as Record<string, number>, partsMax: {} as Record<string, number> };

  constructor(opts: { quality: QualityName; /** Render block size (128 = the browser default, the kill switch for bigger blocks). */ renderSize?: 128 | 256 | 512; baseUrl?: string; context?: BaseAudioContext; stations?: StationDef[]; content?: boolean; /** Radio stations (paused by the user): default false. */ radio?: boolean; /** Speech voice set: 'espeak' (default) or 'kokoro' (Kokoro-82M, preview; also ?voice=kokoro in the URL). */ voiceSet?: 'espeak' | 'kokoro' }) {
    this.voiceSet = opts.voiceSet ?? (() => { try { return new URLSearchParams(globalThis.location?.search ?? '').get('voice') === 'espeak' ? 'espeak' : 'kokoro'; } catch { return 'kokoro'; } })();
    this.quality = AUDIO_PRESETS[opts.quality] ?? AUDIO_PRESETS.high;
    this.baseUrl = opts.baseUrl ?? (import.meta.env?.BASE_URL ?? '/');
    this.runtime = new AudioRuntime({ context: opts.context as AudioContext | OfflineAudioContext | undefined, latencyHint: this.quality.latencyHint, renderSize: opts.renderSize ?? this.quality.renderSize });
    this.customStations = !!opts.stations?.length || opts.content === false;
    this.useContent = opts.content !== false;
    this.ready = this.runtime.ready.then(() => { this.build(opts.stations); this.radio.system.enabled = opts.radio === true; });
  }

  private build(stations?: StationDef[]) {
    const ctx = this.runtime.ctx; const q = this.quality;
    this.mixer = new Mixer(ctx, q);
    this.runtime.gate = (open) => this.mixer.setOpen(open);
    this.vm = new VoiceManager(ctx, this.mixer, this.geo, q);
    this.canyon = new CanyonAnalyzer(this.geo, q.canyonRays);
    this.noise = makeNoise(ctx);
    this.bank = new AssetBank(ctx, q.memoryMB * 1024 * 1024 - noiseBytes(this.noise), this.baseUrl, q.variants, q.name === 'low' ? [32000, 24000] : [44100, 32000]);
    const env: Env = {
      ctx, vm: this.vm, bank: this.bank, noise: this.noise, geo: this.geo, map: null as unknown as CityMap, canyon: this.canyon, q, rng: new Rng(1974),
      clock: { minutes: 17 * 60 + 30, date: '1974-06-21', hour: 17.5, weekday: 5 },
      weather: { kind: 'clear', rain: 0, wet: 0 },
      power: (x, z) => this.powerAt(x, z),
      interior: null,
      traffic: { near: 0, avenue: 0, heavy: 0, speed: 0, fromSim: false },
      peds: { near: 0, fromSim: false },
      emit: (type, e) => { for (const cb of this.listeners[type] ?? []) cb(e); },
      oneShot: (family, o) => this.oneShot(family, o),
      loadGroup: (g) => this.bank.loadGroup(g),
      live: true,
      recordings: this._rec, umbrella: false, cover: 0, coverKind: 'canvas',
    };
    this.env = env;
    this.vehicles = new VehicleAudio(env);
    this.engineGrains = new EngineGrains(ctx, this.baseUrl); this.vehicles.grains = this.engineGrains;
    const radio = new RadioSystem(env, stations);
    const dlg = new DialogueSystem(env, this.baseUrl); dlg.contentEnabled = this.useContent; dlg.worker = (role) => { const l = this.vm.listener.position; let b: Vec3 | null = null, bd = 12; for (const p of (this.sim?.occupants ?? []) as readonly { x: number; y: number; z: number; role?: string }[]) { const d = hyp(p.x - l[0], p.z - l[2]); if (d < bd && Math.abs(p.y - l[1] + 1.6) < 3 && role.test(p.role ?? '')) { bd = d; b = [p.x, p.y, p.z]; } } return b; };
    env.whisperingArch = () => !!this.grandCentral?.whispering;
    this.fights = new Fights(env, (x, z, open) => this.hydrant(x, z, open));
    this.chase = new FootChase(env, () => dlg.sceneHold(0.3)); if (this.gpBound) this.bindChase(this.gpBound);
    this.grandCentral = new GrandCentral(env, (pool, c, at, far) => dlg.barkFrom(pool, c, at, 'pa.grand_central', false, undefined, far ? 'pa_far' : 'pa'),
      (text, at, far) => dlg.bark(text, at, 'pa.grand_central', false, 'flat', null, far ? 'pa_far' : 'pa'), () => { void this.voiceLib?.preloadSpeakers(['pa.grand_central']); });
    this.vehicles.lineHold = () => dlg.sceneHold(0.5);
    this.voiceLib = new VoiceLibrary(ctx, this.baseUrl, undefined, undefined, this.voiceSet === 'kokoro' ? 'audio/voice_kokoro/' : 'audio/voice/'); this.voiceLib.others = [this.voiceSet === 'kokoro' ? 'audio/voice/' : 'audio/voice_kokoro/']; dlg.lib = this.voiceLib; radio.voices = this.voiceLib;
    radio.onSubtitle = (e) => env.emit('radioSubtitle', e);
    // Reaction barks from the narrative's bark pools (content/barks/*.json), positional, subtitled as overheard.
    // `fallback`: another pool/context to try when the first has no such line (yet).
    // `voice: 'b'` picks a pool's second rendered voice (two drivers arguing).
    (this.listeners.bark ??= []).push((e: { pool?: string; context?: string; at?: Vec3; delay?: number; voice?: 'b'; fallback?: { pool: string; context: string } }) => {
      if (!e.pool || !e.context || !e.at) return; const at = e.at;
      setTimeoutAudio(env, e.delay ?? 0, () => { void dlg.barkFrom(e.pool!, e.context!, at, `npc.${e.pool}${e.voice === 'b' ? '.b' : ''}`, true).then((ok) => { if (!ok && e.fallback) void dlg.barkFrom(e.fallback.pool, e.fallback.context, at, `npc.${e.fallback.pool}`, true); }); });
    });
    this.vendors = new Vendors(env, (pool, context, at, emotions) => dlg.barkFrom(pool, context, at, `npc.${pool}`, true, emotions));
    this.crowd = new CrowdReactions(env, () => this.footsteps, (pool, context, at, emotions, who) => dlg.barkFrom(pool, context, at, `npc.${pool}`, true, emotions, undefined, who), this.baseUrl); this.crowd.womanOf = (id) => this.womanOf?.(id) ?? null;
    const street = (this.crowd.street = new ShotStreet(env, (context, at, speaker) => dlg.barkFrom('shot_street', context, at, speaker).then((ok) => (ok ? dlg.lastBarkS : 0)))); street.ground = heightAt; street.womanOf = (id) => (this.womanOf ? this.womanOf(id) : undefined); this.crowd.contentEnabled = this.useContent;
    this.march = new March(env, (speaker, text) => this.voiceLib!.get(speaker, 'shouting', text, 8)); this.march.hush = () => dlg.sceneHold(0.8); dlg.on('subtitle', (e: { id: string }) => { if (e.id.startsWith('dlg.m28_owner')) this.march.end(); });
    this.dispatch = new Dispatch(env, this.voiceLib, (e) => env.emit('dispatch', e), () => this.ambience?.triggerSiren(), (x, z) => this.placeName(x, z), this.baseUrl); this.dispatch.contentEnabled = this.useContent; this.dispatch.nearStation = (x, z) => this.ambience?.subway.nearStation(x, z) ?? false;
    this.foreshadow = new Foreshadow(env, () => this.streetList, () => this.geo.intersections, (t) => this.vendors.positions(t), (context, at) => dlg.barkFrom('foreshadow', context, at, 'npc.foreshadow', true), this.baseUrl);
    this.foreshadow.contentEnabled = this.useContent;
    this.radio = { setStation: (id) => radio.setStation(id), get stations() { return radio.stations.map((s) => ({ id: s.id, name: s.name })); }, system: radio };
    this.dialogue = { play: (s, l, at, o) => dlg.play(s, l, at, o), on: (t, cb) => dlg.on(t, cb), overhear: (o) => dlg.overhear(o), registerScript: (s) => dlg.registerScript(s), bark: (t, at, sp, sub) => dlg.bark(t, at, sp, sub), system: dlg };
  }

  /** Resolve once worklets are loaded and the mix graph exists (load() awaits this). */
  whenReady() { return this.ready; }

  /**
   * Warm-up after load() and before play (like the engine's shader compileAsync): run the first frame's work at the
   * listener (canyon, mix, beds, emitters, and every voice that wants to play, built at once) and load the HRTF
   * database, so these first-use costs land on the loading screen, not in play.
   * Measured: the first three frames in play were 6-15 ms before; see AUDIO_PROGRESS "CPU".
   */
  prewarm(listener: Listener) {
    if (!this.loaded) return;
    const ctx = this.runtime.ctx;
    // The HRTF database loads lazily on the first HRTF panner: make one now, where HRTF is used at all (Low has none: the
    // database is several MB of decoded responses held for the page's life; audio-memory-check). The worklets warm below.
    if (this.quality.hrtf > 0) try { ctx.createPanner().panningModel = 'HRTF'; } catch { /* */ }
    this.update(0.016, listener); this.vm.prewarm(listener);
  }

  /**
   * New Game's black card is up (true) or its picture is ready (false). While it is up nothing depends on the page's thread: the beds run on, and
   * ninety seconds of a street are already on the audio clock (world/card.ts). May be called before load(): it begins when the sounds are there.
   */
  card(on: boolean) {
    this.cardWanted = on; if (on && this.loaded && !this.cardOwn && this.runtime.running && !this.cardSound) { this.cardSwitch(this.vm.listener); return; }
    // Not loaded (a slow machine, a quick player): the card brings its own street, as soon as there is a mixer to play it through.
    if (!this.loaded || this.cardOwn) void this.ready.then(() => { if (this.cardWanted && !this.cardSound) { this.guardWas = this.mixer.stallGuard; this.mixer.setStallGuard(false); this.cardSound = new CardSound(this.env, this.mixer.busIn.ambience, true); void this.cardSound.start(1974); } else if (!this.cardWanted && this.cardSound && !this.loaded) this.cardEnd(); });
  }
  /** Tests: the card's own street even though everything is loaded. */ cardOwn = false;
  private cardEnd() { this.cardSound!.stop(); this.cardSound = null; this.mixer.setStallGuard(this.guardWas); }
  private cardWanted = false; private cardSound: CardSound | null = null; private guardWas = true;
  private cardSwitch(listener: Listener) {
    const ctx = this.runtime.ctx, m = this.mixer;
    if (this.cardWanted) {
      const at: Listener = { ...listener, position: [6, heightAt(6, -28) + 1.6, -28], forward: [0, 0, -1], up: [0, 1, 0], velocity: [0, 0, 0] }; // 23rd St and Broadway
      this.guardWas = m.stallGuard; this.cardWanted = false; for (let i = 0; i < 12; i++) { this.update(0.1, at); if (!i) this.vm.prewarm(at); } this.cardWanted = true; // a second of the street's own logic there sets the beds
      m.setStallGuard(false); this.vm.stopWhere((n) => !/^(bed\.|traffic\.sector)/.test(n)); this.vm.update(at, 0.016); /* a stopped voice only ends in the manager's own pass, and there is no other one until the picture is ready */ tickDrifts(ctx, CARD_S + 30); m.fadeMaster(0, 1, FADE_IN);
      this.cardSound = new CardSound(this.env, m.busIn.ambience); void this.cardSound.start(1974);
    } else this.cardEnd();
  }

  unlock(): Promise<void> { return this.runtime.unlock(); }

  async load(world: { chunks?: unknown; streets?: unknown } = {}): Promise<void> {
    await this.ready;
    const t0 = performance.now();
    let chunks = Array.isArray(world.chunks) ? (world.chunks as ChunkData[]) : null;
    let streets = Array.isArray(world.streets) ? (world.streets as StreetRec[]) : null;
    const data = this.baseUrl + 'data/';
    if (!streets) streets = await fetch(data + 'streets.json').then((r) => r.json());
    if (!chunks) {
      const man = await fetch(data + 'world.json').then((r) => r.json()) as { chunks: { key: string }[] };
      chunks = await Promise.all(man.chunks.map((c) => fetch(`${data}chunks/${c.key}.bin`).then((r) => r.arrayBuffer()).then(readChunk)));
    }
    // Pre-warm the HRTF database (Chrome loads it on the first HRTF panner: ~15 ms we don't want mid-game).
    if (this.quality.hrtf > 0) { const pn = this.runtime.ctx.createPanner(); pn.panningModel = 'HRTF'; pn.disconnect(); }
    await loadTerrain(data + 'terrain.bin'); // ground heights for emitters and events (no-op when terrain is off)
    this.geo.build(chunks, streets!); this.streetList = streets!;
    this.env.map = new CityMap(streets!);
    await this.voiceLib?.init(this.useContent); if (this.voiceLib) this.voiceSet = this.voiceLib.from.includes('kokoro') ? 'kokoro' : 'espeak'; await this.dispatch.loadContent(); await this.foreshadow.load(); if (this.useContent) try { const r = await fetch(this.baseUrl + 'content/chants.json'); if (r.ok && (r.headers.get('content-type') ?? '').includes('json')) this.march.setChants(((await r.json()) as { chants?: Chant[] }).chants ?? []); } catch { /* no march */ } this.march.ground = heightAt; this.foreshadow.groundAt = heightAt;
    // Narrative radio content if the engine serves content/ (else the PLACEHOLDER stations stay).
    if (!this.customStations) {
      try { const r = await fetch(this.baseUrl + 'content/radio.json'); if (r.ok && (r.headers.get('content-type') ?? '').includes('json')) { const defs = stationsFromNarrative(await r.json()); if (defs.length) this.radio.system.setStations(defs); } } catch { /* no content */ }
    }
    this.vm.hrtfLatency = this.quality.hrtf > 0 ? await measureHrtfLatency(this.runtime.ctx.sampleRate) : 0; this.loadStats.hrtfLatencyMs = +(this.vm.hrtfLatency * 1000).toFixed(2); // (no HRTF on Low: don't load its database to measure it)
    await this.bank.init();
    await Promise.all(RESIDENT_GROUPS.map((g) => this.bank.loadGroup(g)));
    this.ambience = new Ambience(this.env, REGION, this.radio.system);
    this.dogs = new Dogs(this.env, () => this.insideA >= 0.5);
    if (this.holidayBy) this.ambience.holiday = this.holidayBy; this.footsteps = new Footsteps(this.env, this.ambience.subway.gratings); if (this.followedBy) this.footsteps.followed = this.followedBy;
    this.gunfire = new Gunfire(this.env, (db) => this.mixer.hdr(db));
    if (this.gpBound) this.gunfire.bindGameplay(this.gpBound); // bound before load: combat events start now
    this.vendors.groundFn = heightAt; this.crowd.ground = heightAt;
    this.roomTone = new RoomTone(this.env, this.radio.system);
    this.wonders = new Wonders(this.env); this.wonders.busy = () => !!this.dialogue?.system.sceneHold(1) || (this.gunfire?.recent() ?? false) || (this.chase?.stats.exertion ?? 0) > 0.6; this.bindWonders();
    this.trade = new Trade(this.env); if (this.sim) this.trade.bindSim(this.sim as never); if (this.marquees) this.trade.setMarquees(...this.marquees); this.trade.setMarket(this.market);
    this.vehicles.blocksAt = this.roadBlocks; this.vehicles.coversNear = this.covers; this.ambience.start(); this.vehicles.start();
    if (this.sim) { this.vehicles.bindSim(this.sim); this.ambience?.bindSim(this.sim); this.dogs?.bindSim(this.sim as never); this.roomTone?.bindSim(this.sim); }
    this.loaded = true; this.menu.prepare();
    this.loadStats.loadMs = performance.now() - t0;
  }
  readonly loadStats = { loadMs: 0, hrtfLatencyMs: 0 };

  update(dt: number, listener: Listener): void {
    if (!this.loaded) return;
    const t0 = performance.now();
    const env = this.env;
    // Nothing schedules while the context is not running (backgrounded, interrupted, locked).
    env.live = this.runtime.running;
    if (!env.live) return;
    if (this.cardWanted !== !!this.cardSound && !(this.cardOwn && this.cardWanted)) this.cardSwitch(listener); if (this.cardSound) { tickDrifts(env.ctx, CARD_S + 30); this.cardSound.top(); return; } // the audio clock has it all, 95 s ahead or more; a page that gets a turn puts it back up to that
    dt = Math.min(dt, 0.1); this.mixer.heartbeat();
    runAudioTimers(this.runtime.ctx); runAudioSleepers(this.runtime.ctx);
    this.vm.listener = listener;
    // Weather smoothing: rain ramps over ~15 s; roads stay wet ~15 min after.
    const w = env.weather; const target = this.weatherTarget === 'rain' ? this.rainTarget : 0;
    if (this.sharedWeather) { w.rain = this.sharedWeather.rain; w.wet = this.sharedWeather.wet; } // the game's one state (world/weather.ts)
    else { w.rain += (target - w.rain) * Math.min(1, dt / 15); if (w.rain < 1e-3) w.rain = 0; w.wet = Math.max(w.rain, w.wet - dt / 900); }
    w.kind = this.weatherTarget;
    env.cover += ((this.cabinA > 0 ? 0 : this.coverTarget) - env.cover) * Math.min(1, dt / 0.35); if (env.cover < 1e-3) env.cover = 0;
    this.mixer.setLineActive(this.vm.speaking()); // street (horns, sirens, traffic) under any line
    // Canyon acoustics at 10 Hz.
    let tc = performance.now();
    if ((this.canyonT -= dt) <= 0) {
      this.canyonT = 0.1;
      const s = this.canyon.analyze(listener.position[0], listener.position[2]);
      const I = this.interior;
      if (I.kind && I.blend > 0) this.mixer.setReverb(lerpReverb(this.canyon.toReverb(s), interiorReverb(this.roomTone?.reverbKind ?? I.kind, I.volume), I.blend), 0.15);
      else this.mixer.setReverb(this.canyon.toReverb(s), 0.5);
    }
    if ((this.preloadT -= dt) <= 0) { this.preloadT = 2; this.preload(); }
    { const n = performance.now(); this.timing.parts.canyon = (this.timing.parts.canyon ?? 0) + n - tc; this.timing.partsMax.canyon = Math.max(this.timing.partsMax.canyon ?? 0, n - tc); tc = n; }
    const P = this.timing.parts; let tp = performance.now();
    const PM = this.timing.partsMax; const lap = (k: string) => { const n = performance.now(); P[k] = (P[k] ?? 0) + n - tp; PM[k] = Math.max(PM[k] ?? 0, n - tp); tp = n; };
    this.radio.system.update(dt); lap('radio');
    this.ambience?.update(dt); lap('ambience');
    this.vehicles.update(dt); lap('vehicles');
    this.footsteps?.update(dt, this.sim ? this.sim.peds : null, env.interior ? this.sim?.occupants : undefined); this.roomTone?.update(dt); this.grandCentral?.update(dt); this.chase?.update(dt); this.dogs?.update(dt); this.vendors.update(dt); this.trade?.update(dt); this.wonders?.update(dt); this.march.update(); this.dispatch.update(); this.foreshadow.update(dt); lap('footsteps');
    this.vm.update(listener, dt); tickDrifts(env.ctx); lap('voices');
    const ms = performance.now() - t0;
    this.timing.updateMs = ms; this.timing.updateMaxMs = Math.max(this.timing.updateMaxMs, ms); this.timing.frames++; this.timing.sumMs += ms;
    if (this.timing.samples.length < 20000) this.timing.samples.push(ms);
  }

  /** Tests: decide the wanted groups now and wait until they're all resident (re-baking anything evicted). */
  async settle() { this.preload(); await Promise.all([...this.bank.wanted].map((g) => this.bank.loadGroup(g))); }

  /** Area preload: decide which sound groups the listener's surroundings need. */
  private preload() {
    const m = this.ambience?.mix; if (!m) return;
    const want: string[] = [];
    if (m.garment + m.fur > 0.15) want.push('garment');
    if (m.park > 0.1 || this.env.clock.hour < 9) want.push('park');
    if (this.weatherTarget !== 'clear' || this.env.weather.wet > 0.3) want.push('rain');
    if (m.night > 0.2) want.push('night');
    if (this.env.interior || this.wonders?.phoneOn) want.push('interior');
    if (this.env.clock.weekday === 0 || /-07-0[45]$/.test(this.env.clock.date)) want.push('calendar');
    if (this.recordings && this.bank.recFamilies.length) want.push('rec'); // loops from CC0 field recordings (traffic wash, room air)
    // Recorded rain (surfaces, car roof, coat, umbrella): ~5 MB decoded, only while it rains or the streets are wet.
    if (this.recordings && this.bank.recFamilies.length && (this.weatherTarget !== 'clear' || this.env.weather.rain > 0 || this.env.weather.wet > 0.05)) want.push('recrain');
    if (this.horses > 0) want.push('horse');
    if (this.trade?.near) want.push('trade'); if (this.wonders?.near) want.push('wonders'); if ((this.march.view?.()?.phase ?? 'off') !== 'off') want.push('march');
    this.bank.wanted = new Set(want);
    for (const g of want) if (!this.bank.groupsLoaded.has(g)) void this.bank.loadGroup(g);
  }

  setBusVolume(bus: BusId, v: number) { this.mixer?.setBusVolume(bus, v); this.menu.setVolume(bus, v); }
  setLoudnessProfile(p: LoudnessProfile) { this.mixer?.setLoudness(p); this.menu.setLoudness(p); }
  /** The sound of the menus, on its own clock (ui/menu.ts): `audio.menu.play('move')`. Works before the game's sound has loaded and while it is held. */
  readonly menu = new MenuSound();
  /** A menu holds the game: every sound of it stops where it stands and goes on from there; meanwhile the city goes on softly. */
  holdForMenu(on: boolean) { if (on) { this.menu.hold(true, this.loaded ? this.ambience?.cityNow() : null); this.suspend(); } else { this.menu.hold(false); this.resume(); } }
  setIgnoreSilentSwitch(on: boolean) { this.runtime.setIgnoreSilentSwitch(on); }

  setClock(minutesSinceMidnight: number, date?: string) {
    this.dispatch?.clock(minutesSinceMidnight);
    const c = this.env?.clock; if (!c) return;
    c.minutes = ((minutesSinceMidnight % 1440) + 1440) % 1440; c.hour = c.minutes / 60;
    if (date) { c.date = date; c.weekday = weekday(date); }
  }
  /** `rain` 0..1 for 'rain' (0.2 drizzle, 0.5 steady, 1 downpour); the level eases there over ~15 s. */
  setWeather(w: Weather, rain = 1) { this.weatherTarget = w; this.rainTarget = Math.max(0, Math.min(1, rain)); if (this.env && w === 'rain' && this.env.weather.rain === 0) this.env.weather.rain = 0.02; }
  private rainTarget = 1;
  private sharedWeather: { readonly rain: number; readonly wet: number } | null = null;
  /** Follow the game's rain and wetness (0..1, already smoothed) instead of easing its own, so sound and picture agree. */
  followWeather(s: { readonly rain: number; readonly wet: number } | null) { this.sharedWeather = s; }
  /** Thunder for the strikes the game draws (weather's `storm`), each distance / 343 s after its flash and from its direction. After load(). */
  followStorm(storm: StormLike): () => void { return this.ambience?.followStorm(storm) ?? (() => {}); }
  /** The gust at the player as the papers and flags get it (0..1.6), or null for audio's own. After load(). */
  followWind(gust: (() => number) | null) { this.ambience?.followWind(gust); }

  /** area: 'all', a district id ('garment','fur','flower','eighth','deuce','herald') or 'x,z,radius'. */
  setPower(area: string, state: Power) {
    const wasOff = [...this.power.values()].includes('off');
    if (state === 'on') this.power.delete(area); else this.power.set(area, state);
    if (state === 'off' && !wasOff && this.loaded) { this.dispatch.brownout(); this.wonders?.powerFailed(); } // the dispatcher calls the dark signals once per outage
  }
  private powerAt(x: number, z: number): Power {
    if (!this.power.size) return 'on';
    let worst: Power = 'on';
    const rank = { on: 0, dim: 1, off: 2 } as const;
    for (const [area, st] of this.power) {
      let inside = false;
      if (area === 'all') inside = true;
      else if (/^-?\d/.test(area)) { const [ax, az, r] = area.split(',').map(Number); inside = hyp(x - ax, z - az) <= r; }
      else { const d = this.env.map.districts(x, z) as Record<string, number>; const k = area.toLowerCase().replace(/ district$/, '').replace(/eighth avenue|8th avenue/, 'eighth'); inside = (d[k] ?? 0) > 0.5; }
      if (inside && rank[st] > rank[worst]) worst = st;
    }
    return worst;
  }

  /**
   * Interior acoustics. `blend` (0..1) lets the engine fade through a doorway: 0 = still the street,
   * 1 = inside (default 1 when kind is set). `roomVolume` (m^3) scales the room's reverb.
   */
  setInterior(kind: string | null, opts: { blend?: number; roomVolume?: number; /** Interior content id (heroes have their own room tone). */ id?: string } = {}) {
    const env = this.env; if (!env) return;
    const blend = kind ? Math.max(0, Math.min(1, opts.blend ?? 1)) : 0;
    this.interior = { kind, blend, volume: opts.roomVolume };
    const outdoor = !!kind && OUTDOOR_KINDS.has(kind);
    env.interior = kind && blend >= 0.5 && !outdoor ? kind : null; env.interiorId = env.interior ? opts.id ?? null : null;
    this.insideA = outdoor ? 0 : blend; this.applyInside();
    this.roomTone?.set(kind, blend, opts.id ?? null); this.grandCentral?.set(kind && blend >= 0.5 ? opts.id ?? null : null); this.applyInside();
    if (kind) void this.bank.loadGroup('interior');
    this.canyonT = 0; // re-blend the reverb now
  }
  private interior: { kind: string | null; blend: number; volume?: number } = { kind: null, blend: 0 };
  private roomTone: RoomTone | null = null;

  /**
   * A route call-out from the UI ('audio:route_call' { voice, text }): narrative's template filled with the turn's
   * name, spoken by the passenger. `passenger` (their cast id) picks the voice within the context when known.
   * Stitched from build-time fragments (dialogue/routeCalls.ts); with a fragment missing, the subtitle alone.
   */
  async routeCall(voice: string, text: string, passenger?: string) {
    if (!this.dialogue || !this.env) return;
    this.routePool ??= fetch(this.baseUrl + 'content/barks/route_calls.json').then((r) => (r.ok ? r.json() : null)).catch(() => null);
    const pool = await this.routePool; const lines: CallLine[] = pool?.lines ?? []; const table: Record<string, string> = pool?.voiceByPassenger ?? {};
    const speaker = passenger && speakersFor(voice, table).includes(passenger) ? passenger : ROUTE_DEFAULT_SPEAKER[voice] ?? 'npc.cab_fare_businessman';
    const m = matchCall(text, voice, lines), lib = this.voiceLib; let buf: AudioBuffer | null = null;
    if (lib && m) {
      // Fixed parts and the slot name interleaved: part0 slot part1 [slot part2 ...]; empty parts skipped.
      const sp = splitCall(m.line.text)!, em = m.line.emotion, se = slotEmotion(voice, lines); const seq: string[][] = [];
      sp.parts.forEach((p, i) => { if (p) seq.push([em ?? 'neutral', p]); if (i < sp.parts.length - 1) seq.push([se, m.value]); });
      const parts = await Promise.all(seq.map(([e, t]) => lib.get(speaker, e, t, 0.8))); const need = seq.map(() => true);
      if (parts.every((b, i) => !need[i] || b)) {
        const bufs = parts.filter((b): b is AudioBuffer => !!b), gap = Math.round(0.06 * this.env.ctx.sampleRate);
        const n = bufs.reduce((a, b) => a + b.length, 0) + gap * (bufs.length - 1); buf = this.env.ctx.createBuffer(1, n, this.env.ctx.sampleRate);
        let o = 0; for (const b of bufs) { buf.copyToChannel(b.getChannelData(0), 0, o); o += b.length + gap; }
      }
    } else if (lib && !/[{}]/.test(text)) buf = await lib.get(speaker, lines.find((l) => l.text === text)?.emotion, text, 0.8);
    if (buf) this.routeStats.stitched++; else this.routeStats.placeholder++;
    const l = this.vm.listener.position; this.dialogue.system.bark(text, () => [l[0], l[1], l[2]] as Vec3, speaker, true, m?.line.emotion ?? 'neutral', buf);
  }
  /**
   * The UI calls this when a fare boards (or the route voice changes): the voice's call fragments start loading then,
   * so the first call is stitched in time (a call waits at most 0.8 s for its fragments, else it is a subtitle alone).
   */
  async preloadRoute(voice: string, passenger?: string) {
    this.routePool ??= fetch(this.baseUrl + 'content/barks/route_calls.json').then((r) => (r.ok ? r.json() : null)).catch(() => null);
    const pool = await this.routePool; const lines: CallLine[] = pool?.lines ?? []; const table: Record<string, string> = pool?.voiceByPassenger ?? {};
    const speaker = passenger && speakersFor(voice, table).includes(passenger) ? passenger : ROUTE_DEFAULT_SPEAKER[voice] ?? 'npc.cab_fare_businessman';
    const want: { speaker: string; emotion?: string; text: string }[] = [];
    for (const l of lines) if (l.context === voice) { const sp = splitCall(l.text); if (sp) { for (const p of sp.parts) if (p) want.push({ speaker, emotion: l.emotion, text: p }); } else want.push({ speaker, emotion: l.emotion, text: l.text }); }
    // The street and avenue names the calls are filled with, in the voice's slot delivery (they sit in their own bank).
    const se = slotEmotion(voice, lines); for (const n of new Set(this.streetList.map((x) => slotName(x.n)))) want.push({ speaker, emotion: se, text: n });
    await this.preloadLines(want);
  }
  private routePool: Promise<{ lines: CallLine[]; voiceByPassenger: Record<string, string> } | null> | null = null;
  routeStats = { stitched: 0, placeholder: 0 };
  /** Narrative's wind-up tin bird in a shop window (the tin_birds stranger's tell): chirps every 3-6 s, audible within
   *  ~6 m, until the returned function is called (the stranger done, the window empty). */
  tinBird(id: string, at: Vec3): () => void { return this.ambience ? this.ambience.tinBird(id, at) : () => {}; }
  /**
   * A door at `at` (the leaf's middle): 'open' as it starts to move, 'close' as it meets the frame, 'locked' when it is
   * tried and won't. `material`: 'wood' (default), 'glass' (a shop's plate-glass door), 'metal' (a fire door, a loft), 'car'.
   * `old`: tired hinges. `bell`: a shop's bell on the door. `hard`: thrown shut.
   */
  door(action: 'open' | 'close' | 'locked', at: Vec3, o: { material?: 'wood' | 'glass' | 'metal' | 'car'; old?: boolean; bell?: boolean; hard?: boolean } = {}) {
    if (!this.env) return; const m = o.material ?? 'wood', r = () => this.env.rng.range(0.95, 1.05), one = (f: string, gain: number, rate = 1, delay = 0) => { this.oneShot(f, { category: 'impact', at, gain, priority: 6, rate: rate * r(), delay: delay || undefined }); };
    if (action === 'locked') { one('door.locked', 0.3, m === 'metal' ? 0.8 : 1); return; }
    if (action === 'open') { one('door.latch', m === 'glass' ? 0.12 : 0.2, m === 'metal' ? 0.75 : m === 'car' ? 0.8 : 1); if (o.old ?? m === 'wood') one('door.creak', o.old ? 0.16 : 0.05, 1, 0.12); if (o.bell) one('vendor.bell', 0.2, 2, 0.1); return; }
    if (m === 'car') one('door.slam', 0.5); else if (m === 'glass') one('door.glass', 0.32); else if (m === 'metal') one('door.metal', o.hard ? 0.6 : 0.34); else one(o.hard ? 'door.slam' : 'door.shut', o.hard ? 0.5 : 0.3);
  }
  /** Open (or shut) a fire hydrant at x, z: a high-pressure jet slapping the street until shut. */
  hydrant(x: number, z: number, open = true) { this.ambience?.hydrant(x, z, open); }
  /** A lightning strike `distance` m away: 'lightning' fires now, the thunder (with canyon echoes) after distance / 343 s. */
  thunder(distance: number) { this.ambience?.thunder(distance); }
  /** Load a vehicle class's recorded engine (hybrid) before it's attached: on the loading screen, or as the player nears a car. */
  prepareVehicle(profile: string): Promise<void> { return this.vehicles ? this.vehicles.prepare(profile) : Promise.resolve(); }
  /**
   * One positional line by speaker and text, with its build-time render when there is one (mission witnesses:
   * the speaker and text from objectives[].witness.lines; shop keepers: speaker `<shop id>.keeper`, the shop's
   * `greeting`). Without it, the subtitle alone. Resolves when it starts.
   */
  /**
   * Seconds a rendered line lasts (cutscene timing; engine c42d0175), or undefined when it isn't rendered (it then
   * shows its subtitle only, timed by reading speed).
   */
  /**
   * Stop every scene line now (skip, preempt, a cutscene ending): each pending dialogue.play() resolves at once and its
   * subtitle ends as cut. Every play() also settles on its own: when the voice ends, or by a wall-clock watchdog (line
   * length + 1.5 s) if the audio clock is frozen (suspended or interrupted context, no frame updates).
   */
  cutDialogue() { this.dialogue?.system.cut(); }
  voiceDuration(speaker: string, text: string, emotion?: string): number | undefined { return this.voiceLib?.duration(speaker, emotion, text); }
  /**
   * Voices ship in banks loaded on demand. Call at a mission or scene start (or a loading screen) with its dialogue ids
   * so the first line doesn't wait for its bank; resolves when they're resident.
   */
  /**
   * Load the voice banks of these bark pools ('deuce', 'garment', 'commuter'...): call during a loading screen with the
   * 2-3 pools of where play starts, so the first barks don't wait on a download.
   */
  /** Load the voice banks holding these lines (tests: an offline render must not race a bank download). */
  async preloadLines(lines: { speaker?: string; emotion?: string; text?: string }[]): Promise<void> { await this.voiceLib?.preload(lines); }
  async preloadBarks(pools: string[]): Promise<void> { await this.voiceLib?.preloadSpeakers(pools.flatMap((p) => { const q = p.replace(/^barks\./, ''); return [`npc.${q}`, `npc.${q}.b`]; })); }
  async preloadDialogue(scriptIds: string[]): Promise<void> { await Promise.all(scriptIds.map((id) => this.dialogue?.system.preload(id))); }

  /**
   * A horse (vehicles' Horse: hansom cabs, mounted police): one hoof sound per touchdown, by ground, gait and how hard
   * it lands. Returns the unbind function. The 'horse' sound group stays resident while any horse is bound.
   */
  bindHorse(horse: { on(type: 'footfall', cb: (e: HorseFootfall) => void): () => void }): () => void {
    this.horses++; void this.bank?.loadGroup('horse'); const off = horse.on('footfall', (e) => this.horseFootfall(e));
    let bound = true; return () => { if (!bound) return; bound = false; off(); this.horses--; };
  }
  private horses = 0; private hoofCount = 0;
  /** One hoof touchdown (also the entry point for tests and for horses not driven by the Horse class). */
  horseFootfall(e: HorseFootfall) {
    if (!this.env?.live) return; const __p1 = this.vm.listener.position, lx = __p1[0], ly = __p1[1], lz = __p1[2], d = hyp3(e.position[0] - lx, e.position[1] - ly, e.position[2] - lz); if (d > 80) return;
    const fam = HOOF_BY_SURFACE[e.surface] ?? 'hoof.hard', k = Math.max(0, Math.min(1, e.intensity));
    // Hind hooves are a little smaller and land a touch lighter; a gallop's strike is brighter.
    const rate = (e.hind ? 1.04 : 1) * (e.gait === 'gallop' ? 1.05 : 1) * this.env.rng.range(0.95, 1.05);
    this.oneShot(fam, { category: 'footstep', at: e.position, gain: (0.3 + 0.7 * k) * (e.hind ? 0.9 : 1), rate, priority: 6 }); this.hoofCount++;
  }

  async say(speaker: string, text: string, at: Vec3 | (() => Vec3), o: { emotion?: string; subtitle?: boolean } = {}) {
    if (!this.dialogue) return; const lib = this.voiceLib; if (lib) speaker = recordedAs(speaker).find((s) => lib.duration(s, o.emotion, text) !== undefined) ?? speaker;
    const buf = lib ? await lib.get(speaker, o.emotion, text, 0.8) : null;
    this.dialogue.system.bark(text, at, speaker, o.subtitle ?? true, o.emotion ?? 'neutral', buf);
  }
  attachVehicle(v: AttachedVehicle, profile: string): () => void { return this.vehicles.attach(v, profile); }

  /**
   * The listener is in the driver's seat of this attached vehicle (null when they get out or the camera leaves the
   * car). Its own engine is heard through the firewall and floor; the street is muffled by the body and glass
   * (`windows` 0 = shut, 1 = down); the cabin layer plays (whine, rattles, clock, the turn-signal flasher).
   */
  setCabin(vehicleId: string | null, opts: { windows?: number } = {}) {
    if (!this.env) return; this.vehicles.setCabin(vehicleId);
    const w = Math.max(0, Math.min(1, opts.windows ?? 0));
    this.cabinA = vehicleId ? 0.85 * (1 - 0.75 * w) : 0; this.applyInside();
  }
  private insideA = 0; private cabinA = 0;
  /** Outside sounds through walls (setInterior) or a car body (setCabin): whichever encloses the listener more. */
  private applyInside() {
    const a = Math.max(this.insideA, this.cabinA);
    const deep = this.grandCentral?.room ? 1 : 0; // deep inside the block: the street barely reaches the concourse
    this.mixer.setExterior(a, deep);
    this.vm.insideGain = (1 - 0.7 * a) * (deep ? 0.2 : 1); this.vm.insideLp = 20000 * Math.pow(700 / 20000, a) * (deep ? 0.5 : 1);
  }

  /** Sim feed: traffic/peds for vehicles and footsteps, and street-vendor events (sim src/sim/vendors.ts). */
  /** Whoever answers the pay phone: a man's or a woman's voice, as the crowd drew them. */
  private bindWonders() { if (this.sim && this.wonders) this.wonders.bindSim(this.sim as never, (text, at, ped) => { void this.say(this.womanOf?.(ped) ? 'npc.phone_woman' : 'npc.phone_man', text, at, { emotion: 'flat' }); }); }
  bindSim(sim: SimLike) { this.sim = sim; { const M = (sim as unknown as { march?: { view(): MarchView } }).march; this.march.view = M ? () => M.view() : null; } this.bindWonders(); this.crowd.street?.bindSim(sim); this.vendors.bindSim(sim); this.crowd.bindSim(sim); this.trade?.bindSim(sim as never); if (this.loaded) { this.vehicles.bindSim(sim); this.ambience?.bindSim(sim); this.dogs?.bindSim(sim as never); this.roomTone?.bindSim(sim); } }

  /**
   * Street vendor (docs/briefs/STREET_VENDORS.md): type from content/vendors.json ('hot_dog', 'nut_roaster',
   * 'italian_ice', 'shoeshine'...) or 'ice_cream_truck'. Returns a handle for sale / knockOver / move / react / remove.
   */
  vendor(id: string, type: VendorType, at: Vec3): VendorHandle { return this.vendors.add(id, type, at); }

  /**
   * Gunfire (combat): a shot at the muzzle with travel time, canyon echoes from the real facades and the HDR
   * window. Tiers: 'cheap' (pocket .22/.25), 'service' (.38 revolver), 'magnum', 'shotgun', 'auto' (each
   * round of a burst). Returns what was scheduled (distance, delay, echoes) for debugging and tests.
   */
  gunshot(at: Vec3, tier: GunTier = 'service', opts: { indoors?: boolean; family?: string } = {}): ShotReport | null { return this.loaded && this.gunfire ? this.gunfire.shot(at, tier, opts) : null; }
  /** A shot by gameplay's weapon id (what bindGameplay does on `shot`). */
  weaponShot(at: Vec3, weapon: string, opts: { indoors?: boolean } = {}): ShotReport | null { return this.loaded && this.gunfire ? this.gunfire.weaponShot(at, weapon, opts) : null; }
  /** A round's flight (muzzle -> hit point): a whiz if it passes near the listener. */
  bulletPass(from: Vec3, to: Vec3, speed?: number) { if (this.loaded) this.gunfire?.bulletPass(from, to, speed); }
  /** Bullet hit by material ('brick', 'metal', 'car', 'wood', 'glass', 'dirt', 'concrete'). */
  bulletImpact(at: Vec3, material: Material = 'brick') { if (this.loaded) this.gunfire?.impact(at, material); }
  /** Weapon handling: 'pump' | 'dry' (empty / jam) | 'reload'. */
  gunFoley(kind: 'pump' | 'dry' | 'reload', at: Vec3) { if (this.loaded) this.gunfire?.foley(kind, at); }

  /**
   * Police dispatch (world/dispatch.ts): bind gameplay's emitter (`radio`, `police`, `copKilled`, `reportFiled`)
   * and the scanner runs itself. `dispatchSay` queues a line directly. Subtitles arrive as on('dispatch').
   */
  bindGameplay(gp: { on(type: string, cb: (e: any) => void): void; bindAudioQuests?(fn: (id: string, state: 'discovered' | 'after') => void): void }) {
    this.dispatch.bindGameplay(gp); this.dialogue.system.hush.bindGameplay(gp); this.crowd.street?.bindGameplay(gp); this.gpBound = gp; this.bindChase(gp); if (this.gunfire) this.gunfire.bindGameplay(gp);
    // Side-quest states for foreshadowing; gameplay replays the current states on bind, so a loaded save is right at once.
    this.replaying = true; gp.bindAudioQuests?.((id, state) => this.questState(id, state)); this.replaying = false;
    // Gameplay's barks that carry a position: combat AI (barks.combat by context), vendors (their pool), anything with a pool.
    gp.on('bark', (e: { bark?: string; context?: string; pool?: string; at?: Vec3 }) => {
      if (!e?.at || !e.bark) return;
      const pool = (e.pool ?? (e.context ? e.bark : COMBAT_CONTEXTS.has(e.bark) ? 'combat' : null))?.replace(/^barks\./, '');
      const context = e.context ?? e.bark; if (!pool) return;
      this.env.emit('bark', { pool, context, at: [e.at[0], (e.at[1] || heightAt(e.at[0], e.at[2])) + 1.6, e.at[2]] });
    });
  }
  private gpBound: { on(type: string, cb: (e: any) => void): void } | null = null;
  dispatchSay(text: string, o: { voice?: 'central' | 'car'; urgent?: boolean; car?: number } = {}) { this.dispatch.say(text, o); }
  officerDown(at: [number, number]) { this.dispatch.officerDown(at); }
  /** Who is a woman and who a man (the crowd: `(id) => crowd.isWoman(id)`; null: not drawn). Without it nobody screams: a wrong voice is worse than none. */
  womanOf: ((id: number) => boolean | null) | null = null;
  /** Side-quest state for environmental foreshadowing (content/foreshadow.json): 'before' (default), 'discovered', 'after'. */
  questState(id: string, state: 'before' | 'discovered' | 'after') { this.foreshadow.questState(id, state); if (state === 'after' && !this.replaying) this.dispatch.questDone(id); /* not for what an old save did long ago */ }
  private replaying = false;
  /** A runtime anchor for a foreshadow context (collections_marked: Calloway's parked car once gameplay/vehicles spawn it). */
  foreshadowAnchor(context: string, at: (() => Vec3 | null) | null) { this.foreshadow.setAnchor(context, at); }
  /** Heat tier 0-5 (gameplay's tierOf) if gameplay sends it explicitly; otherwise read from reportFiled. */
  setHeat(tier: number) { this.dispatch.setHeat(tier); }
  /**
   * Spoken place name at x,z: the nearest intersection as dispatch says it ("West 31st and 8th"). Gameplay's
   * `policeSys.placeName` can use this so its radio text stays inside the rendered vocabulary.
   */
  placeName(x: number, z: number): string {
    let best: { a: string; b: string } | null = null, bd = 160;
    for (const it of this.geo.intersections) { const d = hyp(it.x - x, it.z - z); if (d < bd) { bd = d; best = it; } }
    if (!best) return 'the area';
    const short = (n: string) => n.replace(/ Street$| Drive$/, '').replace(/^(\d+\w+) Avenue$/, '$1');
    const isAve = (n: string) => /Avenue|Broadway|Place/.test(n);
    const [st, av] = isAve(best.a) && !isAve(best.b) ? [best.b, best.a] : [best.a, best.b];
    return `${short(st)} and ${short(av)}`;
  }

  /** Footstep from the characters' animation events (player or NPC). */
  /** What a mission wants of the Fourth's fireworks (ambience.ts `holiday`): M9 holds them until the ambush. */
  setHoliday(f: () => 'hold' | 'go' | null) { this.holidayBy = f; if (this.ambience) this.ambience.holiday = f; }
  private holidayBy: (() => 'hold' | 'go' | null) | null = null;
  /** The person the player is following on foot (null: nobody): his steps are heard from far off (footsteps.ts). */
  followSteps(who: Footsteps['followed']) { this.followedBy = who; if (this.footsteps) this.footsteps.followed = who; }
  private followedBy: Footsteps['followed'] | null = null;
  footstep(e: Parameters<Footsteps['footstep']>[0]) { this.footsteps?.footstep(e); if (e.who === 'player') this.chase?.step(!!e.run); }
  private chaseBound = false; private fights: Fights | null = null;
  private bindChase(gp: { on(type: string, cb: (e: any) => void): void }) {
    if (!this.chase || this.chaseBound) return; this.chaseBound = true; this.chase.bindGameplay(gp); this.fights?.bindGameplay(gp);
    // Delphine's instant camera on a cop (gameplay's notice): the click and the print coming out.
    gp.on('notice', (e: { kind?: string }) => { if (e?.kind === 'evidencePhoto' || e?.kind === 'photoNothing') this.camera('instant'); });
  }
  /**
   * A camera taking a picture: 'slr' (Rita's 35 mm: mirror and shutter, then the film wound on unless `wind` is false)
   * or 'instant' (the print motors out). `at`: whoever holds it; without it, the player.
   */
  camera(kind: 'slr' | 'instant' = 'slr', at?: Vec3, opts: { wind?: boolean } = {}) {
    if (!this.env) return; const l = this.vm.listener, p: Vec3 = at ?? [l.position[0] + l.forward[0] * 0.8, l.position[1] - 0.1, l.position[2] + l.forward[2] * 0.8];
    if (kind === 'instant') { this.oneShot('camera.instant', { category: 'emitter', at: p, gain: 0.32, priority: 7 }); return; }
    this.oneShot('camera.shutter', { category: 'emitter', at: p, gain: 0.38, priority: 7 }); if (opts.wind !== false) this.oneShot('camera.wind', { category: 'emitter', at: p, gain: 0.24, priority: 6, delay: 0.45 });
  }

  /**
   * Traversal foley (docs/briefs/MOVEMENT.md): 'vault' | 'climb' | 'land' | 'roll' | 'ragdoll' | 'cloth' | 'fence'.
   * `intensity` 0..1 (e.g. landing speed, impact impulse) scales level and slightly lowers pitch for heavy hits.
   */
  foley(action: 'vault' | 'climb' | 'land' | 'roll' | 'ragdoll' | 'cloth' | 'fence', at: Vec3, intensity = 0.7) {
    const fam = action === 'fence' ? 'fence.rattle' : `foley.${action}`; const k = Math.max(0, Math.min(1, intensity));
    // The fence rattle is the whole panel shaking: louder than a step, but measured to sit ~7 dB over the loudest surface (footstep-check).
    const trim = action === 'fence' ? 0.126 : action === 'climb' ? 0.35 : 1; // x0.7 (-3.1 dB): it had drifted to 11.1 dB over (limit 10)
    this.oneShot(fam, { category: action === 'ragdoll' ? 'impact' : 'footstep', at, gain: (0.35 + 0.65 * k) * trim, rate: 1.06 - 0.12 * k, priority: 7 });
  }

  /** Engine events out: 'lightning' {distance, delay, near} (flash the sky), 'radioSubtitle', 'bark'. */
  on(type: 'lightning' | 'radioSubtitle' | 'bark' | 'dispatch', cb: (e: any) => void) { (this.listeners[type] ??= []).push(cb); }

  /**
   * One-shots by name: any baked/streamed family ('door.slam', 'ui.select', 'glass'...), or
   * 'horn' {kind}, 'impact' {impulse}, 'skid' {intensity}, 'siren', 'thunder' {near}, 'footstep'.
   */
  play(event: string, at?: Vec3, params: Record<string, number> = {}): void {
    if (event.startsWith('ui.menu.')) { this.menu.play(event.slice(8) as MenuSoundName); return; }
    if (!this.loaded) return;
    switch (event) {
      case 'horn': this.vehicles.horn(['sedan', 'taxi', 'bus', 'box_truck', 'compact'][params.kind ?? 0] ?? 'sedan', at ?? this.vm.listener.position, params.duration ?? 0.6, undefined, { force: true }); return; // scripted: always sounds
      case 'impact': this.vehicles.impact(at ?? this.vm.listener.position, params.impulse ?? 5000); return;
      case 'skid': this.vehicles.tyreChirp(at ?? this.vm.listener.position, params.intensity ?? 0.8); return;
      case 'siren': this.ambience?.triggerSiren(); return;
      case 'train': this.ambience?.train(); return;
      case 'thunder': { const near = (params.near ?? 0) > 0.5; this.ambience?.thunder(params.distance ?? (near ? 800 : 4000)); return; }
      case 'footstep': this.footstep({ position: at ?? this.vm.listener.position, intensity: params.intensity }); return;
      // Elevators (engine Elevators.ts): 'elevator.doors' with { gate: 1 } is the Corwin's brass scissor gate.
      case 'elevator.doors': {
        // The engine's ride (Elevators.ts): doors close for 0.9 s, the screen fades, the player is moved, then 'ding'.
        // Audio starts the hoist hum as the doors meet and stops it on the ding (the engine needs no extra call).
        if (params.gate) this.oneShot('elevator.gate', { at, category: 'emitter', priority: 6 }); else if (!this.oneShot('elevator.doors', { at, category: 'emitter', priority: 6 })) void this.bank.loadGroup('interior');
        this.elevRide?.stop(); const ride = this.elevRide = { stop: () => {} };
        setTimeoutAudio(this.env, 0.8, () => { if (this.elevRide === ride) this.elevRide = this.loop('elevator.ride', undefined, 0.7, 'bed'); });
        return;
      }
      case 'elevator.ding': this.elevRide?.stop(); this.elevRide = null; break;
    }
    if (!this.oneShot(event, { at, gain: params.gain, rate: params.rate })) {
      const g = Object.entries(GROUPS).find(([, f]) => f.includes(event))?.[0];
      if (g) void this.bank.loadGroup(g).then(() => this.oneShot(event, { at, gain: params.gain, rate: params.rate }));
      else if (!this.warned.has(event)) { this.warned.add(event); console.warn(`[audio] unknown event ${event}`); }
    }
  }
  private warned = new Set<string>();
  /** The elevator ride hum while the car moves (non-positional: the player is moved during the ride). */
  private elevRide: { stop(): void } | null = null;

  private oneShot(family: string, o: OneShotOpts = {}) {
    const buf = this.bank.get(family, o.variant);
    if (!buf) { const g = Object.entries(GROUPS).find(([, f]) => f.includes(family))?.[0]; if (g) void this.bank.loadGroup(g); return null; }
    const rate = o.rate ?? 1; const cat = o.category ?? (family.startsWith('ui.') ? 'ui' : 'impact');
    const bus = o.bus ?? (cat === 'ui' ? 'ui' : AMBIENT_CATS.has(cat) ? 'ambience' : 'sfx');
    return this.vm.play({ name: family, bus, category: cat, priority: o.priority ?? (cat === 'ui' ? 10 : 5), gain: (o.gain ?? 1) * this.bank.gainOf(family), at: o.at, vel: o.vel, doppler: o.doppler, occlude: o.occlude ?? !!o.at, wet: o.wet, delay: o.delay, room: o.room, own: o.own,
      duration: buf.duration / rate, resumable: true, pinned: cat === 'ui', build: (ctx) => bufferSource(ctx, buf, { rate, lp: o.lp }) });
  }

  /**
   * A looping sound you start and stop (e.g. 'elevator.ride' for the 1-4 s of travel). Returns a handle; stop() fades it.
   * The family's group loads on first use, so the first call may start a beat late.
   */
  loop(family: string, at?: Vec3, gain = 1, category: Category = at ? 'emitter' : 'bed'): { stop(): void } {
    let v: ReturnType<VoiceManager['play']> | null = null, stopped = false;
    const start = () => {
      if (stopped) return; const buf = this.bank.get(family); if (!buf) return;
      v = this.vm.play({ name: family, bus: 'sfx', category, priority: 6, gain: gain * this.bank.gainOf(family), at, occlude: !!at, loop: true, build: (ctx) => bufferSource(ctx, buf, { loop: true }) });
    };
    if (this.bank.has(family)) start(); else { const g = Object.entries(GROUPS).find(([, f]) => f.includes(family))?.[0]; if (g) void this.bank.loadGroup(g).then(start); }
    return { stop: () => { stopped = true; v?.stop(0.25); } };
  }

  /** Schedule a callback in audio time (pauses with the context). */
  after(seconds: number, fn: () => void) { setTimeoutAudio(this.env, seconds, fn); }

  /** Fade to silence when the game stops updating for over 1 s (a freeze), and back when it returns (default on). */
  setStallGuard(on: boolean) { this.mixer.setStallGuard(on); }
  /** Unhook sub-chains that sit at level 0 (default on). false: the always-on graph, for an A/B or if a culling fault shows. */
  setCulling(on: boolean) { AUDIO_PERF.cull = on; }
  suspend(): void { this.runtime.suspend(); }
  resume(): void { this.runtime.resume(); }

  get stats() {
    return {
      state: this.runtime.state, voices: { ...this.vm?.stats }, mixer: { ...this.mixer?.stats }, bank: { ...this.bank?.stats, budget: this.bank?.budgetBytes, noiseBytes: this.noise ? noiseBytes(this.noise) : 0 }, engineGrains: this.engineGrains ? { ...this.engineGrains.stats } : null,
      canyon: this.canyon?.state, hooves: this.hoofCount, mix: this.ambience?.mix, ambience: this.ambience?.stats, ambienceProf: this.ambience ? { ...this.ambience.prof } : null, district: this.ambience ? { ...this.ambience.mixState } : null, vehicles: this.vehicles?.stats, route: { ...this.routeStats }, footsteps: this.footsteps?.stats, vendors: { ...this.vendors?.stats }, dispatch: this.dispatch ? { ...this.dispatch.stats } : null, foreshadow: this.foreshadow ? { ...this.foreshadow.stats } : null, crowd: { ...this.crowd?.stats, street: { ...this.crowd?.street?.stats } }, gunfire: this.gunfire ? { ...this.gunfire.stats } : null,
      dialogue: this.dialogue?.system.stats, speech: this.voiceLib?.stats, grandCentral: this.grandCentral ? { room: this.grandCentral.room, ...this.grandCentral.stats } : null, dogs: this.dogs ? { ...this.dogs.stats } : null, chase: this.chase ? { ...this.chase.stats } : null, wonders: this.wonders ? { ...this.wonders.stats } : null, trade: this.trade ? { ...this.trade.stats } : null, fights: this.fights ? { ...this.fights.stats } : null, roomTone: this.roomTone ? { ...this.roomTone.stats } : null, radioFeeds: this.radio?.system.activeFeeds, geo: this.geo.stats, timing: { ...this.timing, samples: undefined }, load: this.loadStats,
      emitters: this.ambience?.emitterCounts(), outputLatency: (this.runtime.ctx as AudioContext).outputLatency ?? 0, baseLatency: (this.runtime.ctx as AudioContext).baseLatency ?? 0,
    };
  }
  get meters() { return this.mixer.enableMeters(); }
  get context() { return this.runtime.ctx; }
  get listenerState() { return this.vm.listener; }
  get canyonRays() { return this.canyon.lastRays; }
  get debug() { return { geo: this.geo, vehicles: this.vehicles, ambience: this.ambience, vm: this.vm, mixer: this.mixer, env: this.env, bank: this.bank, gunfire: this.gunfire }; }

  /** Release every node and listener. After this the instance is dead. */
  dispose(closeContext = true) {
    this.loaded = false;
    this.ambience?.dispose(); this.roomTone?.dispose(); this.grandCentral?.dispose(); this.vendors?.dispose(); this.vehicles?.dispose(); this.radio?.system.dispose(); this.dialogue?.system.dispose();
    this.vm?.disposeAll(); this.mixer?.dispose(); this.bank?.dispose(); this.menu.dispose();
    clearAudioTimers(this.runtime.ctx);
    if (closeContext) this.runtime.dispose();
  }
}
