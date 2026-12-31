/**
 * The city's ambience, driven by place, the clock, the weather and the power state.
 *
 *  Beds (non-positional or listener-relative):
 *    roar      the whole city far away (level and brightness follow traffic and hour)
 *    hum       transformers, ballasts and neon (60 Hz family); drops out in a brownout
 *    wind      light summer gusts in the canyons
 *    walla x2  crowd on the left and right sidewalks, placed from the canyon measurement
 *    parkTalk  adult park life by day: chess-table chatter at the nearest park's tables (with piece clacks and clock
 *              presses), and a bench conversation near the listener inside a park. Adult voices only (no-child rule).
 *    rain      modal rain with surfaces from the surroundings; drips continue after rain stops
 *  Point emitters (streamed in and out by distance, capped per kind):
 *    subway gratings, steam, window AC units, neon buzz, window radios
 *  Scheduled events (Poisson, rates from the clock and district):
 *    distant sirens moving through the grid, horns, garment-district carts and dock bangs,
 *    jackhammers, birds and pigeons, ship horns from the Hudson at night, aircraft, garbage
 *    trucks before dawn, thunder, Sunday church bells, Fourth of July fireworks, signal relays.
 */
import type { Env, OneShotOpts } from '../env';
import type { Voice, SourceGraph } from '../core/voices';
import type { Vec3 } from '../config';
import { Subway, type Grating } from './subway';
import { CURVE, curve } from './cityMap';
import { Style } from '../../shared/chunkFormat';
import { PoiKind } from '../../shared/chunkFormat';
import { type WindHandle, downspoutSource, drainSource, hydrantSource, type FlowHandle, driftSource, gratingSource, steamSource, acUnitSource, humSource, roarSource, windSource, workletSource, sirenSource, aircraftSource, type GratingHandle, type RoarHandle } from '../synth/live';
import { Rng } from '../worklets/dsp';
import { RecBlend } from './recBlend';
import { RAIN_SURFACES, RAIN_SHARE, RAIN_P, CLOTH_K, recRainGain, rainHush } from './rainRec';
import { heightAt as gh } from '../../shared/terrain';
import type { RadioSystem } from '../radio/radio';
import { hyp, hyp3 } from '../core/hyp';
/** Hour curves used per frame, built once (PERF: no per-frame array literals). */
const CURVE_1: [number, number][] = [[0, 0], [4.5, 0], [5.5, 0.6], [6.5, 1], [8, 1], [9.5, 0.4], [10.5, 0], [24, 0]];
const CURVE_2: [number, number][] = [[0, 0], [7, 0.1], [11.5, 0.5], [12.5, 1], [14, 0.6], [17, 0.5], [19, 0.7], [21, 0.2], [24, 0]];
const CURVE_3: [number, number][] = [[0, 0], [17.9, 0], [18, 0.8], [20.5, 0.55], [22, 0.15], [23.5, 0], [24, 0]];
const CURVE_4: [number, number][] = [[0, 0], [7.5, 0], [9, 0.7], [12, 1], [14, 0.8], [18.5, 0.8], [20.5, 0], [24, 0]];
/** People talking as they go by. It was 1.1: 11 dB over the cars at 7th Ave and W 30th (street-replay, 30 December), a wall that hid every car and every lull. */
const WALLA = 0.2;
const WALLA_BEDS = ['wallaL', 'wallaR'] as const;
const RAIN_PARAMS = ['puddle', 'pavement', 'metal', 'canvas', 'leaves', 'roof', 'drips'] as const;
const RAIN_BED_KEYS = RAIN_SURFACES.map((s) => `rrain.${s}`), RAIN_REC_FAMS = RAIN_SURFACES.map((s) => `rec.rain.${s}`);

/** The Flatiron Building's north tip (world origin: src/shared/geo.ts). */
const FLATIRON = [0, 0] as const;
const JAY_HOURS: [number, number][] = [[0, 0], [6, 0.4], [9, 1], [12, 0.6], [18, 0.3], [24, 0]];
/** A strike as the game drew it (weather's src/world/storm.ts): metres, radians atan2(z, x), a bolt to the ground or a glow in the cloud. */
export interface SeenStrike { distance: number; bearing: number; ground: boolean; strokes?: readonly { t: number; k: number }[] }
export interface StormLike { listeners: { add(f: (s: SeenStrike) => void): unknown; delete(f: (s: SeenStrike) => void): boolean } }
/** The Flatiron corner wind, one knob: `strength` scales every term (gust depth and speed, the earlier whistle, the wind
 *  bed, buffeting; 0 = off, 1 = as heard in shots/audio/madison_ab.ogg), `radius` is how far from the prow it reaches (m). */
export const FLATIRON_WIND = { strength: 1, radius: 70 };
/** Steam vent level at full leak. */
const STEAM_K = 0.26;
type EmitterKind = 'grating' | 'steam' | 'ac' | 'neon' | 'radio' | 'downspout' | 'drain' | 'hydrant';
interface Emitter { /** steam: a stack, and how much it leaks (0..1) */ stack?: boolean; strength?: number; h?: FlowHandle | null; /** part of the Madison Square slice (off on the A side) */ slice?: boolean; kind: EmitterKind; x: number; y: number; z: number; seed: number; ref?: Grating; voice?: Voice; station?: string; bar?: boolean; nx?: number; nz?: number; dripT?: number }
/** Event kinds that draw from rng2. */
/** Share of the city roar's power given to the recorded distant-traffic wash, and its level match (realism-check). */
const WASH_SHARE = 0.45, WASH_K = 1.87;
/** Rain on an umbrella at full rain (realism-check: about the level of the rain bed around it). */
const UMB_K = 0.45;
/** Rain on someone else's umbrella, 1 m away. */
const UMB_CROWD = 3;
/** Rain on an awning over the head (the recorded canvas loop at full cover), and how far the open street's rain drops there (-3 dB). */
const AWN_K = 0.17, COVER_DUCK = 0.3;
/** Recorded-only species, by hour (see events()). */
const BIRDS3 = new Set(['cardinal', 'catbird', 'jay', 'crow', 'gull', 'mock', 'mockNight', 'grackle']);
const NEW_EVENTS = new Set(['gurgle', 'robin', 'dove', 'train', 'chess', 'flutter']);
const KIND_RADIUS: Record<EmitterKind, number> = { grating: 75, steam: 16, ac: 45, neon: 32, radio: 55, downspout: 30, drain: 40, hydrant: 90 };
const KIND_CAP: Record<EmitterKind, number> = { grating: 6, steam: 3, ac: 8, neon: 4, radio: 2, downspout: 4, drain: 2, hydrant: 1 };

interface Mix { avenue: number; park: number; garment: number; fur: number; eighth: number; deuce: number; herald: number; night: number; dark: number; enclosure: number }

export class Ambience {
  subway: Subway;
  private emitters: Emitter[] = [];
  private grid = new Map<number, Emitter[]>();
  private active = new Set<Emitter>();
  private beds: Record<string, { v: Voice; node?: AudioWorkletNode | null }> = {};
  mix: Mix = { avenue: 0, park: 0, garment: 0, fur: 0, eighth: 0, deuce: 0, herald: 0, night: 0, dark: 0, enclosure: 0 };
  private mixT = 0; private fieldT = 0;
  private timers: Record<string, number> = {};
  private rng: Rng = new Rng(7411);
  /** Gusts and the newer event kinds (see NEW_EVENTS). */
  private rng2 = new Rng(9137);
  /** The recorded-only bird species (their own timeline, so adding them moved nothing else). */
  private rng3 = new Rng(4417);
  private dripLevel = 0; private canvas = 0;
  /** Water running off roofs (0..1): fills over ~15 s of rain, drains over ~90 s after it stops. */
  flow = 0;
  private parkDry = 1; private crowdS = 0;
  private windH: WindHandle | null = null;
  /** CC0 field recordings blended with the synthesis (birds; the traffic wash; rain on an umbrella). */
  blend: RecBlend;
  /** Gust state: an Ornstein-Uhlenbeck process (mean 1, ~4 s memory); deeper between tall, close facades. */
  gust = 1; whistle = 0;
  /** Sim-driven slice events (sim 4cf290e6): a gust at the prow (walkers brace for the same seconds), occupied benches. */
  private simGust = { until: -1, k: 0 }; private simGusts = false; private gustKick = false; private benches = new Map<number, { x: number; z: number }>();
  bindSim(sim: { on(type: string, cb: (e: any) => void): void }) {
    this.sim = sim as typeof this.sim;
    // Sim's pigeons (sim/wildlife.ts): everyone in the flock goes up at once.
    sim.on('flockStartle', (e: { x: number; z: number; count?: number }) => { const l = this.env.vm.listener.position; if (typeof e?.x === 'number' && hyp(e.x - l[0], e.z - l[2]) < 60) this.flock([e.x, gh(e.x, e.z) + 0.1, e.z], e.count ?? 8); else this.flocksSeen = true; });
    sim.on('windGust', (e: { strength?: number; seconds?: number }) => { this.simGusts = true; this.simGust = { until: this.env.ctx.currentTime + Math.max(1, e.seconds ?? 4), k: Math.max(0, Math.min(1, e.strength ?? 0.7)) }; this.gustKick = true; this.stats.events.simGust = (this.stats.events.simGust ?? 0) + 1; });
    sim.on('benchSit', (e: { id: number; x: number; z: number }) => { this.benches.set(e.id, { x: e.x, z: e.z }); });
    sim.on('benchLeave', (e: { id: number }) => { this.benches.delete(e.id); });
    sim.on('trainArriving', (e: { line: string; name: string; dir: 'uptown' | 'downtown'; x?: number; z?: number }) => { this.subway.arrive(e.line, e.name, e.dir, (n) => this.env.map.z(n), e.z); });
  }
  /** Occupied benches near the listener (sim): the nearest, and how many within 30 m. */
  private benchNear(x: number, z: number): { p: { x: number; z: number } | null; n: number } {
    let best: { x: number; z: number } | null = null, bd = Infinity, n = 0;
    for (const b of this.benches.values()) { const d = hyp(b.x - x, b.z - z); if (d < 30) n++; if (d < bd) { bd = d; best = b; } }
    return { p: bd < 35 ? best : null, n };
  }
  /** Madison Square slice (oversight 2026-12-10): the Flatiron corner wind, summer-evening benches. false = the A side of the A/B. */
  slice = true;
  /** Tests: one rain surface alone ('puddle' | 'pavement' | 'metal' | 'canvas' | 'leaves' | 'roof'). */
  rainSolo: string | null = null;
  /** Hydrants opened by the game (audio.hydrant), on top of the summer-afternoon ones. */
  openHydrants = new Set<string>();
  private lastPower: string = 'on';
  private signalPhase: { x: number; z: number; off: number }[] = [];
  private parkCentroids: { x: number; z: number }[] = [];
  stats = { emitters: 0, activeEmitters: 0, subwayStops: 0, events: {} as Record<string, number>, walla: { n: 0, maxF0: 0, maxScale: 0 } };

  constructor(private env: Env, region: { minZ: number; maxZ: number }, private radio: RadioSystem | null) {
    this.blend = new RecBlend(env);
    this.subway = new Subway(env.map, env.geo.streets, region);
    this.place();
  }

  // ------------------------------------------------------------------ placement (load time)
  private place() {
    const { geo, map } = this.env;
    for (const g of this.subway.gratings) this.addEmitter({ kind: 'grating', x: g.x, y: 0.05, z: g.z, seed: g.seed, ref: g });
    // Steam: a few utility steam vents in avenue roadways (deterministic picks of intersections).
    geo.intersections.forEach((it, k) => { if (/Avenue|Broadway/.test(it.a + it.b) && k % 9 === 4) this.addEmitter({ kind: 'steam', x: it.x + 5, y: 0.1, z: it.z + 4, seed: k }); });
    // Con Ed steam at Madison Square: a manhole in 23rd St off the Flatiron's prow, one on Fifth at 25th.
    for (const [x, z, seed] of [[7, -24, 2301], [-14, -186, 2502]] as const) this.addEmitter({ kind: 'steam', x, y: 0.1, z, seed, slice: true });
    // Window AC units on residential and hotel facades that face a street.
    for (let bi = 0; bi < geo.buildings.length; bi++) {
      const b = geo.buildings[bi];
      const residential = b.style === Style.Tenement || (b.use >= 1 && b.use <= 4) || b.style === Style.PrewarOffice;
      if (!residential || b.floors < 3) continue;
      const r = new Rng(bi * 2654435761); const ring = b.ring; const n = ring.length / 2;
      for (let k = 0; k < n; k++) {
        const x1 = ring[k * 2], z1 = ring[k * 2 + 1], x2 = ring[((k + 1) % n) * 2], z2 = ring[((k + 1) % n) * 2 + 1];
        const L = hyp(x2 - x1, z2 - z1); if (L < 7) continue;
        const mx = (x1 + x2) / 2, mz = (z1 + z2) / 2; const ns = geo.nearestStreet(mx, mz, 22); if (!ns) continue;
        let nx = (z2 - z1) / L, nz = -(x2 - x1) / L; if ((mx - b.x) * nx + (mz - b.z) * nz < 0) { nx = -nx; nz = -nz; }
        const count = Math.floor(L / 9);
        for (let c = 0; c < count; c++) {
          if (r.next() > (b.style === Style.Tenement ? 0.4 : 0.22)) continue;
          const t = r.next(); const fl = 1 + Math.floor(r.next() * Math.min(b.floors - 1, 9));
          this.addEmitter({ kind: 'ac', x: x1 + (x2 - x1) * t + nx * 0.4, y: fl * 3.3 + 1.2, z: z1 + (z2 - z1) * t + nz * 0.4, seed: r.u32(), nx, nz });
          if (r.next() < 0.08) this.addEmitter({ kind: 'radio', x: x1 + (x2 - x1) * t + nx * 0.2, y: fl * 3.3 + 1.5, z: z1 + (z2 - z1) * t + nz * 0.2, seed: r.u32() });
        }
      }
      // Neon over storefronts on Eighth Ave and the Deuce.
      const d = map.districts(b.x, b.z);
      if ((d.eighth > 0.5 || d.deuce > 0.5) && b.floors <= 6 && r.next() < 0.6) {
        const ns = geo.nearestStreet(b.x, b.z, 30);
        if (ns) {
          this.addEmitter({ kind: 'neon', x: b.x + (ns.px - b.x) * 0.8, y: 4, z: b.z + (ns.pz - b.z) * 0.8, seed: bi });
          // Bars and grind-house lobbies with the door propped open: jukebox/radio bleed at street level.
          if (r.next() < 0.45) this.addEmitter({ kind: 'radio', bar: true, x: b.x + (ns.px - b.x) * 0.7, y: 1.5, z: b.z + (ns.pz - b.z) * 0.7, seed: bi * 7 + 1 });
        }
      }
    }
    // Rain water: a downspout at the street corner of every walk-up and prewar building (the ring vertex nearest a
    // street), storm-drain catch basins at two corners of each intersection; open hydrants on summer side streets.
    for (let bi = 0; bi < geo.buildings.length; bi++) {
      const b = geo.buildings[bi]; if (b.floors < 3) continue; const ring = b.ring, n = ring.length / 2;
      let best = -1, bd = 1e9, bns: ReturnType<typeof geo.nearestStreet> = null;
      for (let k = 0; k < n; k++) { const ns = geo.nearestStreet(ring[k * 2], ring[k * 2 + 1], 25); if (ns && ns.d < bd) { bd = ns.d; best = k; bns = ns; } }
      if (best < 0 || !bns) continue; const vx = ring[best * 2], vz = ring[best * 2 + 1], dl = hyp(bns.px - vx, bns.pz - vz) || 1;
      this.addEmitter({ kind: 'downspout', x: vx + (bns.px - vx) / dl * 0.15, y: 0.4, z: vz + (bns.pz - vz) / dl * 0.15, seed: bi * 31 + 7 });
    }
    geo.intersections.forEach((it, k) => {
      const o = it.w / 2 + 0.3; this.addEmitter({ kind: 'drain', x: it.x + o, y: 0.05, z: it.z + o, seed: k * 3 + 1 }); this.addEmitter({ kind: 'drain', x: it.x - o, y: 0.05, z: it.z - o, seed: k * 3 + 2 });
      if (!/Avenue|Broadway/.test(it.a + it.b) && k % 23 === 7) this.addEmitter({ kind: 'hydrant', x: it.x + o + 3, y: 0.6, z: it.z - o, seed: k });
    });
    for (const p of geo.pois) if (p.kind === PoiKind.Signal) this.signalPhase.push({ x: p.x, z: p.z, off: ((p.x * 0.013 + p.z * 0.0071) % 1 + 1) % 1 });
    for (const pk of geo.parks) { let x = 0, z = 0; const n = pk.ring.length / 2; for (let k = 0; k < n; k++) { x += pk.ring[k * 2]; z += pk.ring[k * 2 + 1]; } if (n) this.parkCentroids.push({ x: x / n, z: z / n }); }
    this.stats.emitters = this.emitters.length;
  }
  private key(x: number, z: number) { return Math.floor(x / 50) * 100003 + Math.floor(z / 50); }
  /** Emitter y is given above local ground; seat it on the terrain. */
  private addEmitter(e: Emitter) { e.y += gh(e.x, e.z); this.emitters.push(e); const k = this.key(e.x, e.z); let a = this.grid.get(k); if (!a) this.grid.set(k, (a = [])); a.push(e); }
  emitterCounts() { const c: Record<string, number> = {}; for (const e of this.emitters) c[e.kind] = (c[e.kind] ?? 0) + 1; return c; }

  // ------------------------------------------------------------------ beds
  start() {
    const { vm, noise } = this.env;
    let roar: RoarHandle | null = null;
    this.beds.roar = { v: vm.play({ name: 'bed.roar', bus: 'ambience', category: 'bed', priority: 6, loop: true, gain: 1, build: (ctx) => (roar = roarSource(ctx, noise)) }) };
    void roar;
    this.beds.hum = { v: vm.play({ name: 'bed.hum', bus: 'ambience', category: 'bed', priority: 3, loop: true, gain: 0, build: (ctx) => humSource(ctx, noise) }) };
    this.beds.wind = { v: vm.play({ name: 'bed.wind', bus: 'ambience', category: 'bed', priority: 2, loop: true, gain: 0, build: (ctx) => (this.windH = windSource(ctx, noise, 5)) }) };
    const worklet = (name: string, key: string, ch: number, opts: Record<string, unknown>, at?: () => Vec3) => {
      const holder: { v: Voice; node?: AudioWorkletNode | null } = { v: null as unknown as Voice, node: null };
      holder.v = vm.play({ name: `bed.${key}`, bus: 'ambience', category: at ? 'crowd' : 'weather', priority: 4, loop: true, gain: 0, at, occlude: false, wet: 1.2,
        build: (ctx) => { const s = workletSource(ctx, name, ch, opts); holder.node = s.node;
          // Walla reports its talkers' voices: kept for tools/audio/no-child-check.ts (adult f0 and formant scale only).
          if (name === 't74-walla') s.node.port.onmessage = (e) => { for (const t of e.data?.talkers ?? []) { this.stats.walla.n++; this.stats.walla.maxF0 = Math.max(this.stats.walla.maxF0, t.f0); this.stats.walla.maxScale = Math.max(this.stats.walla.maxScale, t.scale); } };
          return s.graph; } });
      this.beds[key] = holder;
    };
    const side = (sgn: number) => (): Vec3 => {
      const l = this.env.vm.listener.position, c = this.env.canyon.state; const d = Math.max(3, Math.min(sgn < 0 ? c.dL : c.dR, 14) - 2.5);
      // Perpendicular to the street axis; listener-relative so the crowd stays on the sidewalks.
      const x = l[0] - c.az * d * sgn, z = l[2] + c.ax * d * sgn; return [x, gh(x, z) + 1.75, z];
    };
    worklet('t74-walla', 'wallaL', 2, { seed: 21, talkers: this.env.q.wallaTalkers }, side(-1));
    worklet('t74-walla', 'wallaR', 2, { seed: 22, talkers: this.env.q.wallaTalkers }, side(1));
    worklet('t74-walla', 'parkTalk', 2, { seed: 23, talkers: 5 }, () => { const p = this.nearestPark(); return [p.x, gh(p.x, p.z) + 1.3, p.z]; });
    // A bench conversation: two people a few metres off, toward the park's middle (only inside a park).
    worklet('t74-walla', 'bench', 2, { seed: 25, talkers: 2 }, () => { const l = this.env.vm.listener.position, sb = this.benches.size ? this.benchNear(l[0], l[2]).p : null; if (sb) return [sb.x, gh(sb.x, sb.z) + 1.1, sb.z]; const p = this.nearestPark(); const dx = p.x - l[0], dz = p.z - l[2], d = hyp(dx, dz) || 1; const x = l[0] + dx / d * 6, z = l[2] + dz / d * 6; return [x, gh(x, z) + 1.1, z]; });
    worklet('t74-rain', 'rain', 2, { seed: 24 });
  }

  /** A bird call: recorded (level-matched) or synthesized, see RecBlend. */
  private bird(fam: string, o: Parameters<Env['oneShot']>[1] = {}) { const p = this.blend.pick(fam); return this.env.oneShot(p.fam, { ...o, gain: (o?.gain ?? 1) * p.gain }); }

  /** Memoised per listener position (PERF: called from several per-frame position callbacks, it allocated ~30 MB a
   *  route); no park at all: a scratch point 300 m east, reused. */
  private nearestPark(): { x: number; z: number } {
    const __p2 = this.env.vm.listener.position, x = __p2[0], z = __p2[2]; if (x === this.npX && z === this.npZ && this.npBest) return this.npBest;
    let best: { x: number; z: number } | null = null, bd = Infinity;
    for (const p of this.parkCentroids) { const d = hyp(p.x - x, p.z - z); if (d < bd) { bd = d; best = p; } }
    if (!best) { this.npNone.x = x + 300; this.npNone.z = z; best = this.npNone; }
    this.npX = x; this.npZ = z; this.npBest = best; return best;
  }
  private npX = NaN; private npZ = NaN; private npBest: { x: number; z: number } | null = null; private npNone = { x: 0, z: 0 };

  /**
   * District signature beds (block by block, by the clock), each a looped self-made bake placed in the canyon:
   *  - Garment District at dawn: delivery trucks idling at the docks (weekdays, 5-10 a.m., strongest 6-8);
   *  - the Deuce at night: arcade doorways (pinball bells, relays) on the storefront side, with the marquee buzz (the hum bed);
   *  - the park edge: leaves in the plane trees, swelling with the wind.
   * Weights come from the same soft district rectangles as everything else (40-60 m edges), smoothed at 4 Hz, so
   * crossing a block boundary is a crossfade, never a step (measured: tools/audio/ambience-check.ts).
   */
  private districtBeds(h: number, pw: number) {
    const m = this.mix, wd = this.env.clock.weekday, wk = wd >= 1 && wd <= 5 ? 1 : wd === 6 ? 0.35 : 0.1;
    const dawn = curve(CURVE_1, h);
    const want: Record<string, number> = {
      // Levels set with the ambience check: the idling diesels and the arcade doorways must carry their block over the city bed.
      idle: (m.garment + 0.5 * m.fur) * dawn * wk * 3.2, // stems: was -33 LUFS under -17 traffic; a dawn dock carries (~-23)
      arcade: Math.max(m.deuce, 0.6 * m.eighth) * Math.max(curve(CURVE.night, h), 0.35) * (0.4 + 0.6 * pw) * 2.8,
      leaves: m.park * (0.35 + 0.65 * Math.min(1, this.windNow())),
    };
    const fam: Record<string, string> = { idle: 'bed.idle', arcade: 'bed.arcade', leaves: 'bed.leaves' };
    const at: Record<string, () => Vec3> = {
      idle: () => this.canyonSide(1, 14), arcade: () => this.canyonSide(-1, -6), leaves: () => { const l = this.env.vm.listener.position, p = this.nearestPark(), d = hyp(p.x - l[0], p.z - l[2]) || 1, r = Math.min(d, 14); const x = l[0] + (p.x - l[0]) / d * r, z = l[2] + (p.z - l[2]) / d * r; return [x, gh(x, z) + 6, z]; },
    };
    for (const k of Object.keys(want)) {
      let b = this.beds[k];
      if (!b && want[k] > 0.01) { const buf = this.env.bank.get(fam[k]); if (!buf) continue; b = this.beds[k] = { v: this.env.vm.play({ name: `bed.${k}`, bus: 'ambience', category: 'crowd', /* a dock of trucks, a row of doorways, a line of trees: line sources, the crowd curve */ priority: 3, loop: true, gain: 0, at: at[k], occlude: false, wet: 1.2, build: (ctx) => driftSource(ctx, buf) }) }; }
      b?.v.setGain(want[k]);
    }
    this.mixState.idle = +want.idle.toFixed(3); this.mixState.arcade = +want.arcade.toFixed(3); this.mixState.leaves = +want.leaves.toFixed(3);
  }
  /**
   * Beds from the CC0 field recordings, each started once its buffer is resident:
   *  - the distant-traffic wash (a city heard from a quiet street, recorded) takes WASH_SHARE of the roar's power: the
   *    roar's level scales by the returned factor and the wash plays at the rest, matched by WASH_K (measured: the wash
   *    alone at a given roar level has the roar's loudness; tools/audio/realism-check.ts);
   *  - rain on an open umbrella over the head while the player holds one outdoors (env.umbrella). Without the recording
   *    the rain worklet's canvas surface stands in (the synthesis fallback).
   * Returns the roar's level factor (1 when there's no wash).
   */
  private recBeds(roarLvl: number, inside: number): number {
    const env = this.env, rain = env.weather.rain, umb = env.umbrella && !inside && rain > 0.02 && env.cover < 0.5, awn = !inside && rain > 0.01 && env.coverKind === 'canvas' ? env.cover : 0;
    let washK = 1; this.cityLvl = roarLvl * WASH_K;
    const wash = env.recordings ? this.recBed('wash', 'rec.wash', 'bed', 3) : null;
    if (wash) { washK = Math.sqrt(1 - WASH_SHARE); wash.v.setGain(roarLvl * WASH_K * Math.sqrt(WASH_SHARE)); } else this.beds.wash?.v.setGain(0);
    const ub = umb && env.recordings ? this.recBed('umbrella', 'rec.rain.umbrella', 'weather', 5) : null;
    if (ub) ub.v.setGain(UMB_K * Math.min(1, rain * 1.2)); else this.beds.umbrella?.v.setGain(0);
    const ab = awn > 0 && env.recordings ? this.recBed('awning', 'rec.rain.canvas', 'weather', 5) : null;
    if (ab) ab.v.setGain(AWN_K * awn * Math.pow(rain / 0.7, RAIN_P.canvas)); else this.beds.awning?.v.setGain(0);
    this.umbrellaSynth = Math.max(umb && !ub ? Math.min(1, rain * 1.2) : 0, ab ? 0 : awn);
    this.mixState.wash = +(wash ? roarLvl * WASH_K * Math.sqrt(WASH_SHARE) : 0).toFixed(3); this.mixState.umbrella = ub ? 1 : this.umbrellaSynth ? 0.5 : 0;
    return washK;
  }
  private umbrellaSynth = 0;
  /** Tests: one recorded rain surface alone at weight 1.5 (the level match against rainSolo). */
  rainRecSolo: string | null = null;
  /** Recorded surface loops at their weights; returns the surfaces whose recording is playing. */
  private rainOn = new Set<string>(); // reused each frame (the caller reads it at once)
  private rainW: Record<string, number> = { puddle: 0, pavement: 0, metal: 0, canvas: 0 };
  private rainRec(W: Record<string, number>, rain: number, share = RAIN_SHARE, k = 1): Set<string> {
    const on = this.rainOn; on.clear();
    for (let i = 0; i < RAIN_SURFACES.length; i++) {
      const s = RAIN_SURFACES[i], w = W[s] ?? 0, b = this.env.recordings && rain > 0 && w > 0 ? this.recBed(RAIN_BED_KEYS[i], RAIN_REC_FAMS[i], 'weather', 4) : null;
      if (b) { b.v.setGain(k * recRainGain(s, w, rain, share)); on.add(s); } else this.beds[RAIN_BED_KEYS[i]]?.v.setGain(0);
    }
    return on;
  }
  private cityLvl = 0;
  /** What goes on behind a menu (ui/menu.ts): the recorded city at the level the roar has here and now; null while the recording is not in. */
  cityNow(): { buffer: AudioBuffer; gain: number; inside: boolean } | null {
    const buffer = this.env.bank.get('rec.wash', 0); return buffer && this.cityLvl > 0 ? { buffer, gain: this.cityLvl, inside: !!this.env.interior } : null;
  }
  private recBed(key: string, fam: string, category: 'bed' | 'weather', priority: number) {
    let b = this.beds[key]; if (b) return b;
    const buf = this.env.bank.get(fam, 0); if (!buf) return null;
    // Head-locked and unoccluded: a city-wide wash and a canopy over the listener's head have no single position.
    b = this.beds[key] = { v: this.env.vm.play({ name: `bed.${key}`, bus: 'ambience', category, priority, loop: true, gain: 0, build: (ctx) => driftSource(ctx, buf) }) };
    return b;
  }
  /** Bed weights for the ambience check (what the district beds are doing right now). */
  mixState: Record<string, number> = {};
  private windNow() { return this.env.weather.kind === 'rain' ? 1 : this.env.weather.kind === 'overcast' ? 0.7 : 0.45; }
  /** A point on one side of the canyon (sgn +-1), `along` metres down the street from the listener. */
  private canyonSide(sgn: number, along: number): Vec3 {
    const l = this.env.vm.listener.position, c = this.env.canyon.state, d = Math.max(3, Math.min(sgn < 0 ? c.dL : c.dR, 14) - 1.5);
    const x = l[0] - c.az * d * sgn + c.ax * along, z = l[2] + c.ax * d * sgn + c.az * along; return [x, gh(x, z) + 1.2, z];
  }

  // Re-aimed every frame on purpose: skipping repeats of the same target changed Chrome's rendered curve enough to move
  // the calibrated synthesis umbrella 0.3 dB (realism-check E), so the per-frame call stays.
  private setParam(key: string, name: string, v: number) {
    const b = this.beds[key]; if (!b?.v.src || !b.node) return;
    b.node.parameters.get(name)?.setTargetAtTime(v, this.env.ctx.currentTime, 0.3);
  }


  private updateMix() {
    const { geo, map, canyon, clock } = this.env;
    const __p3 = this.env.vm.listener.position, x = __p3[0], z = __p3[2];
    const d = map.districts(x, z); const c = canyon.state;
    const ns = geo.nearestStreet(x, z, 60);
    const avenue = ns && (ns.street.w >= 17 || /Avenue|Broadway/.test(ns.street.n)) ? Math.max(0, 1 - ns.d / 40) : 0;
    const park = Math.max(0, 1 - geo.parkDistance(x, z, 120) / 70);
    const h = clock.hour;
    const target: Mix = { avenue, park, garment: d.garment, fur: d.fur, eighth: d.eighth, deuce: d.deuce, herald: d.herald, night: curve(CURVE.night, h), dark: curve(CURVE.dark, h), enclosure: 1 - c.openness };
    const k = 0.35; for (const key of Object.keys(target) as (keyof Mix)[]) this.mix[key] += (target[key] - this.mix[key]) * k;
    // Awnings and shopfront canvas within 20 m (low commercial frontage).
    let cv = 0; for (const b of geo.buildingsNear(x, z, 22)) if (b.style === Style.LowCommercial || b.use === 5) cv++;
    this.canvas = Math.min(1, cv / 4);
  }

  // ------------------------------------------------------------------ emitters
  private updateField() {
    const __p4 = this.env.vm.listener.position, lx = __p4[0], ly = __p4[1], lz = __p4[2];
    const want = new Map<EmitterKind, { e: Emitter; d: number }[]>();
    const R = 80, k0x = Math.floor((lx - R) / 50), k1x = Math.floor((lx + R) / 50), k0z = Math.floor((lz - R) / 50), k1z = Math.floor((lz + R) / 50);
    for (let i = k0x; i <= k1x; i++) for (let j = k0z; j <= k1z; j++) {
      const a = this.grid.get(i * 100003 + j); if (!a) continue;
      for (const e of a) {
        if (e.slice && !this.slice) continue;
        const d = hyp3(e.x - lx, e.y - ly, e.z - lz); const r = KIND_RADIUS[e.kind] * (this.active.has(e) ? 1.15 : 1);
        if (d > r || !this.enabled(e)) continue;
        let l = want.get(e.kind); if (!l) want.set(e.kind, (l = [])); l.push({ e, d });
      }
    }
    const keep = new Set<Emitter>();
    for (const [kind, l] of want) { l.sort((a, b) => a.d - b.d); for (const { e } of l.slice(0, KIND_CAP[kind])) keep.add(e); }
    for (const e of this.active) if (!keep.has(e)) { e.voice?.stop(0.6); e.voice = undefined; this.active.delete(e); }
    for (const e of keep) if (!this.active.has(e)) { this.spawn(e); this.active.add(e); }
    this.stats.activeEmitters = this.active.size;
  }

  /**
   * The game's own steam vents (weather's STEAM_VENTS), in place of the ones placed here, so every hiss has its plume.
   * `amount(minutes, wet, rain)`: how much steam shows (0..1); without it, the same shape is worked out here.
   */
  setSteamVents(vents: readonly { kind: string; x: number; z: number; strength: number }[], amount?: (minutes: number, wet: number, rain: number) => number) {
    for (const e of [...this.active]) if (e.kind === 'steam') { e.voice?.stop(0.6); e.voice = undefined; this.active.delete(e); }
    this.emitters = this.emitters.filter((e) => e.kind !== 'steam'); for (const [k, a] of this.grid) this.grid.set(k, a.filter((e) => e.kind !== 'steam'));
    vents.forEach((v, i) => this.addEmitter({ kind: 'steam', x: v.x, y: v.kind === 'stack' ? 2.9 : 0.1, z: v.z, seed: 2300 + i * 37, stack: v.kind === 'stack', strength: v.strength }));
    this.steamAmount = amount ?? null; this.fieldT = 0;
  }
  private steamAmount: ((minutes: number, wet: number, rain: number) => number) | null = null;
  /** Level by how much it leaks and how wet the air is; heard to about 8 m, gone by 16. */
  private steamGain(e: Emitter) {
    const w = this.env.weather, l = this.env.vm.listener.position, d = hyp3(e.x - l[0], e.y - l[1], e.z - l[2]), u = Math.max(0, Math.min(1, (d - 6) / 10));
    const am = this.steamAmount ? this.steamAmount(this.env.clock.minutes, w.wet, w.rain) : Math.min(1, 0.5 + 0.25 * w.wet + 0.2 * w.rain);
    return STEAM_K * (e.stack ? 1.4 : 1) * (e.strength ?? 0.75) * am * (1 - u * u * (3 - 2 * u));
  }
  /** The game opens (or shuts) a hydrant at x, z: an emitter there if none is within 3 m. */
  hydrant(x: number, z: number, open: boolean) {
    let e = this.emitters.find((m) => m.kind === 'hydrant' && hyp(m.x - x, m.z - z) < 3);
    if (!e && open) { e = { kind: 'hydrant', x, y: 0.6, z, seed: Math.round(x * 7 + z * 13) >>> 0 }; this.addEmitter(e); }
    if (!e) return; const k = `${Math.round(e.x)},${Math.round(e.z)}`; if (open) this.openHydrants.add(k); else { this.openHydrants.delete(k); this.shut.add(k); }
    this.fieldT = 0;
  }
  /** Hydrants the game has shut (they stay shut even on a summer afternoon). */
  private shut = new Set<string>();
  /** Tests: how many placed hydrants the summer schedule has open right now. */
  hydrantsOpenNow() { return this.emitters.filter((e) => e.kind === 'hydrant' && this.hydrantsOpen(e)).length; }

  /** Summer side-street hydrants, opened on hot afternoons (June to August, noon to 8 p.m., not in rain). */
  private hydrantsOpen(e: Emitter): boolean {
    const k = `${Math.round(e.x)},${Math.round(e.z)}`; if (this.openHydrants.has(k)) return true; if (this.shut.has(k)) return false;
    const mo = +this.env.clock.date.slice(5, 7), h = this.env.clock.hour; return mo >= 6 && mo <= 8 && h > 12 && h < 20 && this.env.weather.kind !== 'rain';
  }

  private enabled(e: Emitter): boolean {
    const p = this.env.power(e.x, e.z), h = this.env.clock.hour;
    if (e.kind === 'downspout' || e.kind === 'drain') return this.flow > 0.02;
    if (e.kind === 'hydrant') return this.hydrantsOpen(e);
    if (e.kind === 'ac') return p !== 'off' && (h > 10 || h < 2 || (e.seed % 3 === 0)); // hot June: most units run afternoon to late night
    if (e.kind === 'neon') return p === 'on' && curve(CURVE.dark, h) > 0.3;
    if (e.kind === 'radio' && !this.radio?.enabled) return false;
    if (e.kind === 'radio' && e.bar) return !!this.radio && p !== 'off' && curve(CURVE.night, h) > 0.3;
    if (e.kind === 'radio') return !!this.radio && (h > 17 || h < 1.5) && (p !== 'off' || e.seed % 4 === 0); // some are battery transistors
    return true;
  }

  private spawn(e: Emitter) {
    const { vm, noise } = this.env; const at: Vec3 = [e.x, e.y, e.z];
    const sag = this.env.power(e.x, e.z) === 'dim' ? 0.93 : 1;
    let build: (ctx: BaseAudioContext) => SourceGraph; let gain = 1; let cat: 'subway' | 'emitter' | 'radio' = 'emitter';
    switch (e.kind) {
      case 'grating': build = (ctx) => gratingSource(ctx, noise, e.seed); cat = 'subway'; gain = 1; break;
      case 'steam': build = (ctx) => steamSource(ctx, noise, e.seed, e.stack); gain = this.steamGain(e); break;
      case 'ac': build = (ctx) => acUnitSource(ctx, noise, e.seed, sag); gain = 0.35; break;
      case 'neon': build = (ctx) => humSource(ctx, noise); gain = 0.3; break;
      case 'downspout': build = (ctx) => (e.h = downspoutSource(ctx, noise, e.seed)); gain = 0.5; break;
      case 'drain': build = (ctx) => (e.h = drainSource(ctx, noise, e.seed)); gain = 0.55; break;
      case 'hydrant': build = (ctx) => (e.h = hydrantSource(ctx, noise, e.seed)); gain = 0.9; break;
      case 'radio': {
        const st = this.radio!.stations[e.seed % this.radio!.stations.length]; e.station = st.id;
        build = (ctx) => this.radio!.worldSpeaker(ctx, st.id, e.bar ? 'bar' : 'window'); gain = e.bar ? 0.7 : 0.45; cat = 'radio'; break;
      }
    }
    e.voice = vm.play({ name: `em.${e.kind}`, bus: 'ambience', category: cat, priority: e.kind === 'grating' ? 5 : 3, loop: true, gain, at, occlude: true, build });
  }

  // ------------------------------------------------------------------ scheduled events
  private every(key: string, ratePerSec: number, dt: number): boolean {
    if (ratePerSec <= 0) return false;
    // Event kinds added for weather and time of day draw from their own generator, so the established events keep their
    // timeline (the main suite's scenes stay comparable across changes).
    const r = BIRDS3.has(key) ? this.rng3 : NEW_EVENTS.has(key) ? this.rng2 : this.rng;
    if (this.timers[key] === undefined) this.timers[key] = r.exp(ratePerSec);
    if ((this.timers[key] -= dt) > 0) return false;
    this.timers[key] = r.exp(ratePerSec);
    this.stats.events[key] = (this.stats.events[key] ?? 0) + 1;
    return true;
  }
  private around2(minD: number, maxD: number, y = 1.5): Vec3 { const r = this.rng; this.rng = this.rng2; try { return this.around(minD, maxD, y); } finally { this.rng = r; } }
  private around(minD: number, maxD: number, y = 1.5): Vec3 {
    const __p5 = this.env.vm.listener.position, x = __p5[0], z = __p5[2]; const a = this.rng.next() * Math.PI * 2, d = this.rng.range(minD, maxD);
    const px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; return [px, gh(px, pz) + y, pz];
  }

  /** A recorded-only species call (its own random stream rng3, so adding species doesn't shift the others' timeline). */
  private birdSp(dt: number, key: string, rate: number, fam: string, ref: string, gain: number, d0: number, d1: number, y0: number, y1: number) {
    if (!this.every(key, rate, dt)) return; const p = this.blend.recOnly(fam, ref); if (!p) return;
    const r3 = this.rng3, r = this.rng; this.rng = r3; let at: Vec3; try { at = this.around(d0, d1, r3.range(y0, y1)); } finally { this.rng = r; }
    this.env.oneShot(p.fam, { category: 'animal', gain: gain * p.gain, at, rate: r3.range(0.97, 1.03) });
  }
  private sim: { vehicles?: readonly unknown[]; peds?: readonly unknown[]; deliveries?: () => readonly { v: number; ped: number; phase: number }[] } | null = null;
  private workT = 0; private truckAt: [number, number] | null = null; private garbageAt: [number, number] | null = null; private cartOf: { x: number; y?: number; z: number; speed: number } | null = null;
  /** The nearest delivery truck being unloaded (90 m), hand truck being wheeled (30 m) and standing garbage truck (120 m). */
  private findWork(lx: number, lz: number) {
    this.truckAt = this.garbageAt = null; this.cartOf = null; const S = this.sim; if (!S?.vehicles) return;
    const open = S.deliveries?.().filter((d) => d.phase === 2) ?? []; let dt = 90, dg = 120;
    for (const v of S.vehicles as { id: number; x: number; z: number; speed: number; vclass?: string }[]) {
      const garbage = v.vclass === 'garbage'; if (!garbage && !open.some((d) => d.v === v.id)) continue; const d = hyp(v.x - lx, v.z - lz);
      if (garbage) { if (v.speed < 0.5 && d < dg) { dg = d; this.garbageAt = [v.x, v.z]; } } else if (d < dt) { dt = d; this.truckAt = [v.x, v.z]; }
    }
    if (open.length) for (const q of (S.peds ?? []) as { id: number; x: number; y?: number; z: number; speed: number; carry?: string }[]) if (/hand_truck/.test(q.carry ?? '') && hyp(q.x - lx, q.z - lz) < 30 && open.some((d) => d.ped === q.id)) { this.cartOf = q; break; }
  }
  private events(dt: number) {
    const env = this.env, m = this.mix, h = env.clock.hour, wd = env.clock.weekday;
    const __p6 = env.vm.listener.position, lx = __p6[0], lz = __p6[2];
    // Distant sirens travelling the grid; the corner diffraction does the "bouncing off the canyons".
    if (this.every('siren', curve(CURVE.sirens, h) / 70, dt)) this.siren();
    // Street work, only where the player can see it done (oversight 2026-12-24: no sound without a visible cause): a
    // delivery in progress bangs its tailgate, its hand truck rattles once the driver has one, and the compactor runs on
    // a garbage truck that is standing. (Carts, dock plates, a jackhammer and chess players used to be drawn at random
    // points round the listener, with nothing there.)
    if ((this.workT -= dt) <= 0) { this.workT = 0.5; this.findWork(lx, lz); }
    if (this.truckAt && this.every('dock', 1 / 14, dt)) env.oneShot('dock.bang', { category: 'impact', gain: 1.2, at: [this.truckAt[0], gh(this.truckAt[0], this.truckAt[1]) + 1, this.truckAt[1]] });
    if (this.cartOf && this.cartOf.speed > 0.3 && this.every('cart', 0.7, dt)) { const q = this.cartOf; env.oneShot('cart.rattle', { category: 'emitter', gain: 1.4, at: () => [q.x, (q.y ?? gh(q.x, q.z)) + 0.4, q.z] }); }
    if (this.garbageAt && this.every('garbage', 1 / 25, dt)) env.oneShot('truck.compactor', { category: 'vehicle', gain: 0.75, at: [this.garbageAt[0], gh(this.garbageAt[0], this.garbageAt[1]) + 1.2, this.garbageAt[1]] });
    // Birds: sparrows and starlings in the parks, pigeons on ledges everywhere by day.
    const day = curve(CURVE.birds, h) * (env.weather.kind === 'rain' ? 0.15 : 1);
    if (this.every('sparrow', day * (0.15 + m.park * 1.8), dt)) this.bird(this.rng.next() < 0.75 ? 'bird.sparrow' : 'bird.starling', { category: 'animal', gain: 0.45, at: this.around(8, 40, this.rng.range(3, 9)), rate: this.rng.range(0.92, 1.08) });
    if (this.every('pigeon', (1 - curve(CURVE.dark, h)) * 0.06 * (env.weather.kind === 'rain' ? 0.3 : 1), dt)) this.bird('bird.pigeon', { category: 'animal', gain: 0.35, at: this.around(6, 25, this.rng.range(5, 14)) });
    // Pigeons breaking into flight.
    if (!this.flocksSeen && this.every('flutter', day * (0.01 + m.park * 0.06), dt)) env.oneShot('pigeon.flutter', { category: 'animal', gain: 0.5, at: this.around2(6, 30, this.rng2.range(0.5, 3)) });
    // Dawn chorus (late spring / summer): robins and doves start before first light, strongest in the parks' trees.
    const chorus = curve(CURVE.chorus, h) * (env.weather.kind === 'rain' ? 0.2 : 1);
    if (this.every('robin', chorus * (0.08 + m.park * 1.4), dt)) this.bird('bird.robin', { category: 'animal', gain: 0.4, at: this.around2(10, 55, this.rng2.range(4, 12)), rate: this.rng2.range(0.94, 1.06) });
    if (this.every('dove', (chorus * 0.6 + day * 0.15) * (0.05 + m.park * 0.35), dt)) this.bird('bird.dove', { category: 'animal', gain: 0.35, at: this.around2(12, 50, this.rng2.range(4, 10)) });
    // More species by hour, recorded only (June 1974, Midtown): cardinals and catbirds in the dawn chorus and the park
    // shrubs; grackles and blue jays by day in the trees; crows anywhere by day; herring gulls off the Hudson, more on
    // the West Side; and the mockingbird, which in June sings by day and, an unmated male under the streetlights, at night.
    // (no per-frame closures or array literals here: PERF's allocation sampling; birdSp is a method, ranges are numbers)
    { const x8 = env.map.x('8th Avenue') ?? -880, west = Math.max(0, Math.min(1, (x8 + 300 - env.vm.listener.position[0]) / 900));
      this.birdSp(dt, 'cardinal', (chorus * 0.5 + day * 0.06) * (0.02 + m.park * 0.6), 'bird.cardinal', 'bird.robin', 0.4, 12, 50, 4, 12);
      this.birdSp(dt, 'catbird', (chorus * 0.3 + day * 0.1) * m.park * 0.5, 'bird.catbird', 'bird.robin', 0.35, 6, 30, 1, 4);
      this.birdSp(dt, 'grackle', day * (0.01 + m.park * 0.25), 'bird.grackle', 'bird.starling', 0.4, 10, 45, 5, 14);
      this.birdSp(dt, 'jay', day * curve(JAY_HOURS, h) * m.park * 0.2, 'bird.jay', 'bird.starling', 0.45, 15, 60, 6, 14);
      this.birdSp(dt, 'crow', day * (0.006 + m.park * 0.03), 'bird.crow', 'bird.pigeon', 0.5, 30, 140, 12, 40);
      this.birdSp(dt, 'gull', day * (0.002 + 0.03 * west), 'bird.gull', 'bird.pigeon', 0.5, 40, 160, 25, 60);
      this.birdSp(dt, 'mock', (chorus * 0.3 + day * 0.05) * m.park * 0.4, 'bird.mockingbird', 'bird.robin', 0.4, 10, 45, 4, 12);
      this.birdSp(dt, 'mockNight', m.night * (env.weather.kind === 'rain' ? 0 : 1) * (0.002 + m.park * 0.02), 'bird.mockingbird', 'bird.robin', 0.35, 15, 60, 4, 10); }
    // Distant freight on the West Side line; at night, with the city quiet, it carries across the island.
    if (this.every('train', 0.0008 + 0.0025 * m.night, dt)) this.train();
    // Night: ship horns from the Hudson piers.
    if (this.every('ship', m.night * 0.004, dt)) env.oneShot('ship.horn', { category: 'siren', gain: 3, at: [(env.map.x('8th Avenue') ?? -880) - 1250, 5, lz + this.rng.range(-600, 600)], wet: 2, occlude: false }); // Hudson piers past 12th Ave, over the roofs (was placed beyond the curve's 1.8 km and occluded: silent)
    // Aircraft high overhead (rare, quieter in rain).
    if (this.every('aircraft', (h > 6 && h < 23 ? 0.0035 : 0.0008), dt)) {
      const dur = 38; env.vm.play({ name: 'aircraft', bus: 'ambience', category: 'bed', priority: 2, duration: dur, gain: 0.25, build: (ctx) => aircraftSource(ctx, env.noise, dur) });
    }
    // Thunder (visual flash first: the engine gets 'lightning' with the delay to the thunder).
    if (this.autoThunder && env.weather.kind === 'rain' && this.every('thunder', 0.025 * env.weather.rain, dt)) {
      this.thunder(this.rng.next() < 0.3 ? this.rng.range(400, 1200) : this.rng.range(2500, 7000));
    }
    // Sunday church bells (generic bells; two real parish locations near Penn Station).
    if (wd === 0 && ((h > 8.75 && h < 9) || (h > 10.75 && h < 11))) {
      if (this.every('bell', 0.9, dt)) for (const [x, z] of [[env.map.x('8th Avenue') + 130, env.map.z(30) - 30], [env.map.x('6th Avenue') - 140, env.map.z(31) + 20]] as [number, number][]) env.oneShot('bell', { category: 'siren', gain: 0.5, at: [x, gh(x, z) + 30, z], wet: 1.5 });
    }
    // The Fourth's fireworks, off the West 80s on the Hudson (they moved to the East River in 1976; for 1974 itself: likely, not proven): 4 km up and across from
    // here, never seen from the street, a dull thud late and long off the houses. A mission can hold them back for its moment and start them there (`holiday`).
    { const now = env.ctx.currentTime, say = this.holiday(); if (say === 'go' && this.showUntil < 0) { this.showUntil = now + 150; this.boom(lx, lz, 1); } if (say !== 'go' && say !== 'hold' && now > this.showUntil) this.showUntil = -1;
      const on = say === 'hold' ? false : say === 'go' ? now < this.showUntil : env.clock.date.endsWith('-07-04') && h > 21.2 && h < 21.8; if (on && this.every('firework', 0.8, dt)) this.boom(lx, lz, this.rng.range(0.4, 1)); }
    // And firecrackers in the side streets that evening, 8 to 1: a string of small cracks two or three blocks off, never one hard bang near by (that would be a shot).
    if (((env.clock.date.endsWith('-07-04') && h >= 20) || (env.clock.date.endsWith('-07-05') && h < 1)) && this.every('firecracker', 0.03, dt)) { const a = this.rng2.range(0, Math.PI * 2), d = this.rng2.range(130, 260), x = lx + Math.cos(a) * d, z = lz + Math.sin(a) * d; env.oneShot('firecracker', { category: 'siren', gain: 0.35, at: [x, gh(x, z) + 1, z], wet: 1.8, rate: this.rng2.range(0.9, 1.1), priority: 3 }); }
    // Signal controller relays: each nearby signal steps phase twice per 90 s cycle.
    if (env.power(lx, lz) === 'on') {
      const t = (env.clock.minutes * 60) / 90; // game seconds / 90
      for (const s of this.signalPhase) {
        if (Math.abs(s.x - lx) > 25 || Math.abs(s.z - lz) > 25) continue;
        const ph = (t + s.off) % 1, prev = this.lastSig.get(s) ?? ph; this.lastSig.set(s, ph);
        if ((prev < 0.5 && ph >= 0.5) || prev > ph) env.oneShot('signal.click', { category: 'footstep', gain: 0.35, at: [s.x, gh(s.x, s.z) + 2.5, s.z] });
      }
    }
  }
  private lastSig = new Map<object, number>();

  private siren() {
    const env = this.env; const g = env.geo; const __p7 = env.vm.listener.position, lx = __p7[0], lz = __p7[2];
    const cands = g.intersections.filter((i) => { const d = hyp(i.x - lx, i.z - lz); return d > 250 && d < 900; });
    if (!cands.length) return;
    const it = cands[(this.rng.next() * cands.length) | 0]; const ns = g.nearestStreet(it.x, it.z, 20);
    const dx = ns ? ns.dx : 1, dz = ns ? ns.dz : 0, sp = this.rng.range(11, 17) * (this.rng.next() < 0.5 ? 1 : -1), dur = 35;
    const t0 = env.ctx.currentTime; const mode = (['wail', 'wail', 'yelp', 'hilo'] as const)[(this.rng.next() * 4) | 0];
    const pos = (): Vec3 => { const t = env.ctx.currentTime - t0; const x = it.x + dx * sp * t, z = it.z + dz * sp * t; return [x, gh(x, z) + 2, z]; };
    const seed = this.rng.u32();
    const v = env.vm.play({ name: 'siren', bus: 'sfx', category: 'siren', priority: 5, duration: dur, gain: 1.6 * 0.3, at: pos, vel: () => [dx * sp, 0, dz * sp], doppler: true, occlude: false, wet: 1.6, // 250-900 m off: heard over the roofs (~-10 dB diffraction), not through the blocks
      build: (ctx) => { const s = sirenSource(ctx, mode, seed); const o = s.start.bind(s); s.start = (w, off) => { s.output.gain.setValueAtTime(0, w); s.output.gain.linearRampToValueAtTime(1, w + 2); s.output.gain.setValueAtTime(1, w + dur - 4); s.output.gain.linearRampToValueAtTime(0, w + dur - 0.5); o(w, off); }; return s; } });
    void v;
  }

  /**
   * A lightning strike `dist` metres away: 'lightning' goes to the engine now (flash the sky), the thunder lands after
   * dist / 343 s. Near strikes crack, far ones only rumble (darker, quieter: air absorbs the highs). In a street
   * canyon the roll comes back off the facades: a copy after the facade-to-facade round trip and one off the
   * street-end facades, darker and quieter, from the same take.
   *
   * `seen`: a strike the game drew (followStorm). It comes from the strike's direction; a flash inside the cloud
   * rolls without the crack; a close bolt cracks once for each of its strokes. No 'lightning' goes back: it has flashed.
   */
  thunder(dist: number, seen?: SeenStrike) {
    const env = this.env, bolt = seen?.ground !== false, near = dist < 1500, delay = dist / 343;
    if (!seen) env.emit('lightning', { distance: dist, delay, near });
    this.stats.events.thunder = (this.stats.events.thunder ?? 0) + 1;
    void env.loadGroup('rain'); // streamed takes: resident long before the sound arrives (>= 1.2 s)
    const fam = near ? 'thunder.near' : 'thunder.far', take = this.rng2.u32() % 8;
    // Level: spreading from a long channel (~ 1/sqrt(d)); the far takes are baked ~6 dB hotter, hence their trim.
    // Air absorption: several dB per km above 1 kHz, so by 4-5 km little above ~600 Hz is left.
    const gain = (near ? 0.42 * Math.sqrt(800 / dist) : 0.28 * 0.45 * Math.sqrt(4000 / dist)), lp = Math.min(bolt ? 9000 : 1100, Math.max(500, 9000 * Math.exp(-dist / 1500)));
    const b = seen?.bearing, at = b === undefined ? undefined : (): Vec3 => { const p = env.vm.listener.position; return [p[0] + 60 * Math.cos(b), p[1] + 25, p[2] + 60 * Math.sin(b)]; };
    const c = env.canyon.state; const echoes: [number, number, number][] = [];
    if (c.kind !== 'open' && c.kind !== 'park') {
      echoes.push([2 * Math.max(8, c.width) / 343, 0.45 * Math.max(0.3, c.flutter || 0.5), lp * 0.6]);
      const end = Math.min(c.dF, c.dB); if (end < 200) echoes.push([2 * end / 343, 0.3, lp * 0.45]);
    }
    this.lastThunder = { at: env.ctx.currentTime, delay, echoes: echoes.map((e) => e[0]) };
    setTimeoutAudio(env, Math.max(0, delay - 0.05), () => {
      // A strike with a direction leans that way (about 6 dB): a channel kilometres long is never in one ear only.
      const roll = (o: OneShotOpts & { gain: number }) => { if (!at) env.oneShot(fam, o); else { env.oneShot(fam, { ...o, gain: o.gain * 0.55 }); env.oneShot(fam, { ...o, gain: o.gain * 0.6, at, occlude: false }); } };
      roll({ category: 'weather', gain: Math.min(0.42, gain), priority: 6, variant: take, lp, delay: 0.05 }); // 0.42: the level a near strike always had (main-suite loudness)
      if (near && bolt) for (const o of (seen?.strokes ?? []).slice(1)) roll({ category: 'weather', gain: Math.min(0.42, gain) * 0.8 * Math.min(1, o.k), priority: 5, variant: (take + 3) % 8, lp, delay: 0.05 + o.t });
      for (const [d, g, f] of echoes) env.oneShot(fam, { category: 'weather', gain: Math.min(0.42, gain) * g, priority: 4, variant: take, lp: f, delay: 0.05 + d });
    });
  }
  /** A freight on the West Side line (12th Ave, the Hudson yards): far west of the listener, kilometres off. */
  train() { const __p8 = this.env.vm.listener.position, lz = __p8[2]; const x = (this.env.map.x('8th Avenue') ?? -880) - 840; /* ~11th Ave */ this.env.oneShot('train.distant', { category: 'siren', gain: 6, at: [x, 6, lz + this.rng2.range(-400, 400)], wet: 2, occlude: false }); /* over the roofs, not through a kilometre of buildings */ this.stats.events.trainHeard = (this.stats.events.trainHeard ?? 0) + 1; }
  /** Tests: every bed's gain right now (transition smoothness across the day). */
  bedGains(): Record<string, number> { return Object.fromEntries(Object.entries(this.beds).map(([k, b]) => [k, b.v?.gain ?? 0])); }
  /** Small chirping props (narrative's tin bird in a shop window): each chirps every 3-6 s, irregularly, quietly. */
  private props = new Map<string, { at: Vec3; next: number }>();
  tinBird(id: string, at: Vec3): () => void { this.props.set(id, { at, next: this.env.ctx.currentTime + this.rng2.range(0.5, 2) }); return () => { this.props.delete(id); }; }
  private updateProps() {
    const env = this.env, now = env.ctx.currentTime, LP = env.vm.listener.position, lx = LP[0], lz = LP[2];
    for (const p of this.props.values()) {
      if (now < p.next) continue; p.next = now + this.rng2.range(3, 6);
      if (hyp(p.at[0] - lx, p.at[2] - lz) > 25) continue; // nobody hears it from across the street
      // Tiny source: the level puts it under the street beyond ~6 m (tools/audio/props-check.ts measures it).
      env.oneShot('tin.bird', { category: 'footstep', gain: 0.1, at: p.at, rate: this.rng2.range(0.97, 1.03), priority: 4 }); this.stats.events.tinBird = (this.stats.events.tinBird ?? 0) + 1;
    }
  }
  /**
   * The game's storm (weather's src/world/storm.ts): every strike it draws is heard, and audio stops making up its own.
   * Returns a function that lets go again.
   */
  followStorm(storm: StormLike): () => void {
    const f = (s: SeenStrike) => this.thunder(s.distance, s); storm.listeners.add(f); this.autoThunder = false;
    return () => { storm.listeners.delete(f); this.autoThunder = true; };
  }
  /** The wind one sees (weather's gustAt at the player, 0..1.6): the wind bed rises and falls with the papers and flags. */
  followWind(gust: (() => number) | null) { this.seenGust = gust; }
  private seenGust: (() => number) | null = null;
  /**
   * `n` pigeons one sees take off at `at`: wing claps from each of the first few, spread over the flock and rising away, all
   * within a third of a second when startled, trickling off otherwise. Once the game reports them, audio makes up none.
   */
  flock(at: Vec3, n: number, startled = true) {
    this.flocksSeen = true; const r = this.rng2, k = Math.min(7, Math.max(1, Math.round(Math.sqrt(n) * 1.6))), t0 = this.env.ctx.currentTime, size = Math.sqrt(n) / k / 0.61; // seven voices stand for a big flock: each is several birds
    for (let i = 0; i < k; i++) {
      const dx = r.range(-1, 1) * Math.min(4, 0.5 + n * 0.1), dz = r.range(-1, 1) * Math.min(4, 0.5 + n * 0.1), vx = r.range(-3, 3), vz = r.range(-3, 3), late = startled ? r.range(0, 0.32) : i * r.range(0.25, 0.7);
      this.env.oneShot('pigeon.flutter', { category: 'animal', gain: 0.55 * size * (i ? r.range(0.5, 0.95) : 1), rate: r.range(0.88, 1.16), delay: late, priority: 5, at: () => { const u = Math.max(0, this.env.ctx.currentTime - t0 - late); return [at[0] + dx + vx * u, at[1] + 0.3 + 2.6 * u, at[2] + dz + vz * u]; } });
    }
    this.stats.events.flock = (this.stats.events.flock ?? 0) + 1;
  }
  private flocksSeen = false;
  /** Open umbrellas in the crowd (head height); the nearest within 7 m patters in the rain as it passes. */
  followUmbrellas(near: ((x: number, z: number, r: number) => readonly { x: number; y: number; z: number }[]) | null) { this.umbrellas = near; }
  private umbrellas: ((x: number, z: number, r: number) => readonly { x: number; y: number; z: number }[]) | null = null;
  private umbAt: { x: number; y: number; z: number } | null = null; private umbV: Voice | null = null; private umbT = 0;
  private updateUmbrellas(dt: number) {
    if (!this.umbrellas && !this.umbV) return; if ((this.umbT -= dt) > 0) return; this.umbT = 0.15;
    const env = this.env, L = env.vm.listener.position, rain = env.weather.rain, D = (u: { x: number; z: number }) => hyp(u.x - L[0], u.z - L[2]); let best: { x: number; y: number; z: number } | null = null, bd = 7;
    if (this.umbrellas && rain > 0.05 && !env.interior) for (const u of this.umbrellas(L[0], L[2], 7)) { const d = D(u) - (this.umbAt && hyp(u.x - this.umbAt.x, u.z - this.umbAt.z) < 0.6 ? 1.2 : 0); if (d < bd) { bd = d; best = u; } } // stay with one until another is clearly nearer
    if (!best) { if (this.umbV) { this.umbV.stop(0.5); this.umbV = null; this.umbAt = null; } return; }
    if (!this.umbAt || hyp(best.x - this.umbAt.x, best.z - this.umbAt.z) > 0.6) { this.umbV?.stop(0.35); this.umbV = null; }
    this.umbAt = { x: best.x, y: best.y, z: best.z };
    if (!this.umbV) { const buf = env.bank.get('rec.rain.umbrella', 0); if (!buf) return; this.umbV = env.vm.play({ name: 'rain.umbrella', bus: 'ambience', category: 'footstep', priority: 4, loop: true, gain: 0, occlude: true, at: () => [this.umbAt!.x, this.umbAt!.y, this.umbAt!.z], build: (ctx) => driftSource(ctx, buf) }); this.stats.events.umbrella = (this.stats.events.umbrella ?? 0) + 1; }
    this.umbV.setGain(UMB_CROWD * Math.min(1, rain * 1.2));
  }
  /** Tests turn the scheduled storm off so only their own strikes play. */
  /** What the story wants of the Fourth's fireworks: 'hold' (not yet), 'go' (now, two and a half minutes), null (by the clock, 9:12 to 9:48). */
  holiday: () => 'hold' | 'go' | null = () => null; private showUntil = -1;
  private boom(lx: number, lz: number, k: number) { const dx = -1900 - lx, dz = -5100 - lz, d = hyp(dx, dz) || 1, spread = this.rng.range(-0.05, 0.05); this.env.oneShot('firework.far', { category: 'siren', gain: 0.9 * k, at: [lx + (dx / d + spread) * 200, 60, lz + (dz / d) * 200], wet: 2.6, rate: this.rng.range(0.85, 1.1), occlude: false, priority: 4 }); }
  autoThunder = true;
  /** Last strike (tests): when, the delay to the thunder, the canyon echo delays. */
  lastThunder: { at: number; delay: number; echoes: number[] } | null = null;

  /** Emit a siren on demand (test scene button, scripted events). */
  triggerSiren() { this.siren(); }

  // ------------------------------------------------------------------ per frame
  /** Max ms per sub-step of update() (profiling the frame spikes; cheap: a few performance.now() calls). */
  prof: Record<string, number> = {};
  private lap(k: string, t0: number) { const d = performance.now() - t0; if (d > (this.prof[k] ?? 0)) this.prof[k] = +d.toFixed(2); return performance.now(); }
  update(dt: number) {
    const env = this.env; let tp = performance.now();
    if ((this.mixT -= dt) <= 0) { this.mixT = 0.25; this.updateMix(); }
    tp = this.lap('mix', tp);
    const __p9 = env.vm.listener.position, lx = __p9[0], lz = __p9[2];
    const power = env.power(lx, lz);
    if (power !== this.lastPower) {
      if (power === 'off' || (power === 'dim' && this.lastPower === 'on')) env.oneShot('power.down', { category: 'bed', gain: power === 'off' ? 0.7 : 0.35, priority: 7 });
      else if (power === 'on') env.oneShot('power.up', { category: 'bed', gain: 0.4, priority: 7 });
      this.lastPower = power;
      for (const e of [...this.active]) { e.voice?.stop(0.3); e.voice = undefined; this.active.delete(e); } // respawn with new power state
    }
    this.subway.update(dt, env.clock.hour, power !== 'off'); this.stats.subwayStops = this.subway.stats.stops;
    tp = this.lap('power+subway', tp);
    if ((this.fieldT -= dt) <= 0) { this.fieldT = 0.5; this.updateField(); }
    tp = this.lap('field', tp);
    for (const e of this.active) {
      if (e.kind === 'grating' && e.voice?.src) { const g = this.subway.gratingState(e.ref!); (e.voice.src as GratingHandle).set(g[0], g[1], g[2]); }
      else if (e.kind === 'steam') e.voice?.setGain(this.steamGain(e));
      // Condensate dripping off AC units onto the sidewalk below.
      else if (e.kind === 'ac' && env.live && (e.dripT = (e.dripT ?? this.rng.range(1, 6)) - dt) <= 0) {
        e.dripT = this.rng.range(2.5, 9);
        const L = env.vm.listener.position; if (hyp(e.x - L[0], e.z - L[2]) < 16) env.oneShot('drip', { category: 'emitter', gain: 0.5, at: [e.x + (e.nx ?? 0) * 0.3, gh(e.x, e.z) + 0.16, e.z + (e.nz ?? 0) * 0.3], rate: this.rng.range(0.9, 1.1) }); // nobody hears a drop across the street
      }
    }
    tp = this.lap('emitters', tp);
    const m = this.mix, h = env.clock.hour; env.parkWeight = m.park;
    const t = env.traffic, inside = env.interior ? 1 : 0;
    const pw = power === 'on' ? 1 : power === 'dim' ? 0.45 : 0;
    // Roar: whole-city bed. Brighter and louder by day, sags in a brownout (the city's hum drops out).
    const roarLvl = (0.06 + (0.06 + 0.1 * m.avenue) * curve(CURVE.traffic, h) + 0.04 * m.avenue * t.near) * (0.75 + 0.25 * pw) * rainHush(env.weather.rain);
    const roarV = this.beds.roar.v; roarV.setGain(1); const washK = this.recBeds(roarLvl, inside);
    if (roarV.src) (roarV.src as RoarHandle).set(roarLvl * washK, 0.35 + 0.4 * m.avenue + 0.25 * (1 - m.enclosure));
    this.beds.hum.v.setGain(pw * (0.12 + 0.35 * m.dark + 0.4 * (m.eighth + m.deuce) * m.night));
    // The Flatiron's prow (world origin): Fifth and Broadway open into Madison Square and the wind comes down the
    // building's face and wraps its 6.5 m-wide nose: faster, deeper gusts, buffeting, and a whistle at lower speeds.
    const corner = this.slice ? FLATIRON_WIND.strength * Math.max(0, 1 - hyp(lx - FLATIRON[0], lz - FLATIRON[1]) / FLATIRON_WIND.radius) : 0;
    this.beds.wind.v.setGain((0.12 + 0.3 * m.park + 0.15 * (1 - m.enclosure) + 0.25 * corner) * (env.weather.kind === 'rain' ? 1.6 : env.weather.kind === 'overcast' ? 1.2 : 1));
    // Gusts: wind channelled between towers comes in deeper surges (height-to-width ratio of the canyon), and in the
    // strongest ones the building corners whistle.
    // With the sim sending gusts, they lead (and the walkers brace with them): the corner's own surges step back, and a
    // sim gust lifts the mean for its seconds with a quick rise.
    const simOn = this.simGust.until > env.ctx.currentTime, sg = simOn ? this.simGust.k : 0, own = this.simGusts ? 0.3 : 1;
    { const c = env.canyon.state, hw = c.width > 0 ? Math.min(3, c.height / c.width) : 0, sigma = (0.25 + 0.3 * hw + 0.55 * corner * own) * (simOn ? 0.4 : 1) /* a sustained gust front fluctuates less */, tau = simOn ? 1.2 : Math.max(1, 4 - 1.5 * corner), mean = 1 + (0.6 * own + 1.2 * sg) * corner;
      // A sim gust's front arrives at once (the walkers brace at once): the level jumps, then the model holds it up.
      if (this.gustKick) { this.gustKick = false; if (corner > 0) this.gust = Math.max(this.gust, 1 + 1.1 * sg * corner); }
      this.gust += (mean - this.gust) * dt / tau + sigma * Math.sqrt(2 * dt / tau) * this.rng2.bi() * 1.73;
      // The gust one sees leads; the canyon and the corner only shape it, and a little of the model's own flutter stays on top.
      if (this.seenGust) { const g = Math.max(0, Math.min(1.6, this.seenGust() || 0)), want = (0.3 + 1.5 * g) * (1 + 0.12 * hw) + (mean - 1); this.gust += (want - this.gust) * Math.min(1, dt / 0.25); }
      this.gust = Math.max(0.15, Math.min(2.6 + corner, this.gust));
      const wt = 1.6 - 0.4 * corner, wantWhistle = (hw > 1 || corner > 0.3) && this.gust > wt ? Math.min(1, (this.gust - wt) / 0.6) : 0; if (wantWhistle > 0 && this.whistle === 0) this.stats.events.whistle = (this.stats.events.whistle ?? 0) + 1; this.whistle = wantWhistle;
      this.windH?.set(this.gust, this.whistle, corner); this.mixState.corner = Math.round(corner * 100) / 100; }
    // Crowds: sim pedestrian count near the listener, else the clock curve by district.
    const peds = env.peds.fromSim ? env.peds.near : curve(CURVE.peds, h) * (0.35 + 0.5 * m.avenue + 0.6 * m.herald + 0.3 * m.garment * curve(CURVE.garment, h) + 0.7 * (m.eighth + m.deuce) * m.night);
    const rainK = 1 - 0.75 * env.weather.rain;
    // Parks fill at lunch and on summer evenings regardless of the street pedestrian count.
    const parkLife = m.park * Math.max(curve(CURVE_2, h), 0);
    // Eased (~1.5 s): the sim's nearby-pedestrian count steps as people walk in and out of range (3.9 dB steps, weather-check H).
    this.crowdS += (Math.min(1, Math.max(peds * (1 - m.park * 0.5), parkLife)) * rainK - this.crowdS) * Math.min(1, dt / 1.5); const crowd = this.crowdS;
    for (const k of WALLA_BEDS) { this.beds[k].v.setGain(Math.min(1, 0.25 + crowd) * crowd * WALLA * (1 + 0.4 * m.avenue)); this.setParam(k, 'density', Math.min(1, crowd * 1.2)); this.setParam(k, 'excite', Math.min(1, 0.2 + 0.6 * (m.eighth + m.deuce) * m.night + 0.2 * m.herald)); this.setParam(k, 'gain', 1); }
    // Adult park life by day: chess players and lunch crowds at the tables, someone talking on a bench; they drift in
    // through the morning and out in the evening (by the clock) and go under cover when it rains (eased over ~20 s).
    this.parkDry += ((env.weather.kind === 'rain' ? 0 : 1) - this.parkDry) * Math.min(1, dt / 20);
    // Summer evenings: benches stay taken after the chess players go, thinning as it gets dark (Madison Square at 8:30 p.m.
    // in June is people on benches, not an empty park); a winter evening is already dark, so the tail goes with it.
    const parkEve = this.slice ? curve(CURVE_3, h) * (1 - 0.6 * m.night) : 0;
    const parkDay = Math.max(curve(CURVE_4, h), parkEve) * this.parkDry;
    // With the game's sim there, only people who are sitting there talk.
    const sitters = this.sim?.deliveries ? Math.min(1, this.benchNear(lx, lz).n / 4) : 1;
    this.beds.parkTalk.v.setGain(parkDay * 0.55 * sitters); this.setParam('parkTalk', 'density', 0.5); this.setParam('parkTalk', 'excite', 0.35); this.setParam('parkTalk', 'gain', 1);
    // The sim's occupied benches, when it sends them (sitters near you, talk at the nearest); else the clock's guess.
    const bn = this.sim?.deliveries || this.benches.size || this.simGusts ? this.benchNear(lx, lz).n : -1;
    this.beds.bench.v.setGain(bn >= 0 ? Math.min(1, bn / 3) * 0.4 * this.parkDry : parkDay * Math.max(0, m.park - 0.4) / 0.6 * 0.4); this.setParam('bench', 'density', 0.8); this.setParam('bench', 'excite', 0.15); this.setParam('bench', 'gain', 1);
    // Rain and its surfaces; after the rain, drips off fire escapes and AC units for minutes.
    const rain = env.weather.rain;
    // Drips off awnings and fire escapes: up within seconds of rain, then with the street's wetness (the same edge the
    // picture's awning drips use): full on a soaked street, gone once wet is down to 0.75.
    { const to = rain > 0.05 ? 1 : Math.max(0, Math.min(1, (env.weather.wet - 0.75) / 0.2));
      this.dripLevel += Math.max(-dt / 20, Math.min(dt * 0.2, to - this.dripLevel)); }
    const open = 1 - COVER_DUCK * (inside ? 0 : env.cover);
    this.flow += (rain - this.flow) * Math.min(1, dt / (rain > this.flow ? 15 : 90));
    for (const e of this.active) if (e.h && (e.kind === 'downspout' || e.kind === 'drain')) e.h.set(this.flow); else if (e.h && e.kind === 'hydrant') e.h.set(1);
    this.beds.rain.v.setGain(rain > 0.01 || this.dripLevel > 0.02 ? 0.32 * open : 0); // 0.6 before the drop pool stopped saturating (+2.6 dB on a side street, +2.9 on an avenue at full rain): same downpour level as before
    tp = this.lap('beds', tp);
    this.districtBeds(h, pw);
    tp = this.lap('district', tp);
    this.setParam('rain', 'intensity', rain * (inside ? 0.6 : 1));
    const rainEff = rain * (inside ? 0.6 : 1);
    if (this.rainRecSolo) { for (const k of RAIN_PARAMS) this.setParam('rain', k, 0); this.rainRec({ [this.rainRecSolo]: 1.5 }, rainEff, 1); }
    else if (this.rainSolo) { for (const k of RAIN_PARAMS) this.setParam('rain', k, k === this.rainSolo ? 1.5 : 0); this.setParam('rain', 'gain', 1); this.rainRec({}, 0); }
    else {
    // Surface weights (the synthesis's); a surface whose recording plays keeps sqrt(1 - share) of its power in synthesis.
    const W = this.rainW; W.puddle = 1; W.pavement = 1.2; W.metal = 0.3 + 1.2 * m.avenue * t.near; W.canvas = this.canvas * 1.5;
    const recOn = this.rainRec(W, rain > 0.01 ? rainEff : 0, RAIN_SHARE, open);
    for (const k of RAIN_SURFACES) this.setParam('rain', k, W[k] * (recOn.has(k) ? Math.sqrt(1 - RAIN_SHARE) : 1));
    this.setParam('rain', 'canvas', Math.max(W.canvas * (recOn.has('canvas') ? Math.sqrt(1 - RAIN_SHARE) : 1), this.umbrellaSynth * 8)); /* the synthesis umbrella: canvas overhead (x8: with the drips audible x6.5 gave +0.9 dB; realism-check E wants >= 1) */
    this.setParam('rain', 'leaves', m.park * 2); this.setParam('rain', 'drips', this.dripLevel * (0.4 + 0.6 * m.enclosure)); this.setParam('rain', 'gain', 1);
    // Rain on the player's own coat (outdoors, no umbrella): a recording of big drops on fabric, close and head-locked.
    const cloth = env.recordings && !inside && !env.umbrella && rain > 0.02 ? this.recBed('cloth', 'rec.rain.cloth', 'weather', 4) : null;
    if (cloth) cloth.v.setGain(CLOTH_K * rain * (1 - env.cover)); else this.beds.cloth?.v.setGain(0);
    }
    // The drain gurgles as the last of the water goes down: after the rain, not in it.
    if (env.live && rain < 0.1 && this.flow > 0.04 && !inside) { let near: Emitter | null = null, nd = 30; for (const e of this.active) if (e.kind === 'drain') { const d = hyp(e.x - lx, e.z - lz); if (d < nd) { nd = d; near = e; } }
      if (near && this.every('gurgle', 0.22, dt)) env.oneShot('drain.gurgle', { category: 'emitter', gain: 0.45 * Math.min(1, 0.5 + this.flow), at: [near.x, near.y, near.z], rate: this.rng2.range(0.88, 1.12) }); }
    this.updateProps(); this.updateUmbrellas(dt);
    if (env.live) this.events(dt);
    this.lap("events", tp);
  }

  dispose() { for (const b of Object.values(this.beds)) b.v.stop(0.05); for (const e of this.active) e.voice?.stop(0.05); this.active.clear(); }
}

/** Delay in *audio* time (works under OfflineAudioContext, pauses while suspended). */
export function setTimeoutAudio(env: Env, delay: number, fn: () => void) { pendingAudio.push({ at: env.ctx.currentTime + delay, fn, ctx: env.ctx }); }
const pendingAudio: { at: number; fn: () => void; ctx: BaseAudioContext }[] = [];
export function runAudioTimers(ctx: BaseAudioContext) {
  for (let i = pendingAudio.length - 1; i >= 0; i--) if (pendingAudio[i].ctx === ctx && ctx.currentTime >= pendingAudio[i].at) { const p = pendingAudio[i]; pendingAudio.splice(i, 1); p.fn(); }
}
export function clearAudioTimers(ctx: BaseAudioContext) { for (let i = pendingAudio.length - 1; i >= 0; i--) if (pendingAudio[i].ctx === ctx) pendingAudio.splice(i, 1); }
