/**
 * Vehicle audio.
 *  - Attached vehicles (player and scripted): full procedural engine, road/tyre noise, skids and
 *    impacts from the vehicle's own events when it exposes `on()`.
 *  - Sim traffic: the nearest few get a full engine (rpm/load estimated from speed and
 *    acceleration through a period 3-speed automatic); everyone else folds into four traffic
 *    mass sectors around the listener (granular engine cloud + road and wet-tyre noise).
 *  - Sim events: honk (period horn per class), collision (impact scaled by impulse, glass),
 *    nearMiss (tyre squeal and often a horn), hail (two-finger whistle).
 *  - Sim light bits: Siren -> a siren on that car; Brake at walking pace -> brake squeal sometimes;
 *    bus 'busStop' state -> door hiss. Loose manhole covers clank under passing wheels.
 */
import { setTimeoutAudio } from '../world/ambience';
import type { Env } from '../env';
import type { Voice } from '../core/voices';
import type { Vec3 } from '../config';
import { VehicleLights, type TrafficVehicleView } from '../../shared/traffic';
import { CLASS_ENGINE, ENGINE_PROFILES } from '../worklets/engineProfile';
import type { EngineGrains, GrainSource } from './engineGrains';
import { RAIN_SHARE, recRainGain } from '../world/rainRec';
import { HORN_KINDS, driftSource, brakeSource, cabinSource, engineSource, hornSource, sirenSource, skidSource, workletSource, type BrakeHandle, type CabinHandle, type EngineHandle, type SkidHandle } from '../synth/live';
/** Traffic horns wait for scene lines at any distance; within HORN_NEAR they're capped at one per 20 s; beyond HORN_SOFT they're the soft variant. */
const HORN_NEAR = 40, HORN_SOFT = 60;
import { Rng } from '../worklets/dsp';
import { CURVE, curve } from '../world/cityMap';
import { heightAt as gh } from '../../shared/terrain';
import { hyp } from '../core/hyp';
import { CarEvents } from './carEvents';
import { rainHush } from '../world/rainRec';

export interface AttachedVehicle {
  id: string; rpm: () => number; load: () => number; position: () => Vec3; speed?: () => number; velocity?: () => Vec3; on?: (type: string, cb: (e: any) => void) => void;
  /** Brake pedal 0..1 (else estimated from deceleration with the throttle shut). */
  brake?: () => number;
  /** Turn signal: -1 left, 0 off, 1 right. Clicks in the cabin. */
  indicator?: () => number;
  /** Road surface under the tyres ('asphalt' | 'wet' | 'steel' | 'cobble'): cobbles shake the trim. */
  surface?: () => string;
  /** How far a seat's door stands open, 0..1 (null: none). Audio hears it unlatch and shut, harder the faster it swings. Seats that share a door may both answer. */
  doorOpen?: (seat: 'driver' | 'passenger' | 'rearLeft' | 'rearRight') => number | null;
}
/** How much of the traffic one hears as a mass, against cars one can tell apart (24 Dec: recorded in the game, a steady layer 2 dB over all the rest; the 1970 walk on 39th St swings 8 to 12 dB). Power. */
const MASS = 0.35;
/** Cars one can tell apart. 10 dB more than before 30 December: the same cars by plain physics swing 11 to 14 dB, we played 3; now they carry the street. */
const PASS = 2.4;
/** Traffic horns: 4 dB up with the louder cars, which had left them 14 dB under the street at 30 m. Still few, and held back under every line. */
const HORN = 1.35;
const SEATS = ['driver', 'rearLeft', 'passenger', 'rearRight'] as const;
interface Attached {
  v: AttachedVehicle; voice: Voice; h: () => EngineHandle | null; vel: Vec3; last: Vec3 | null; prof: string;
  skid?: { voice: Voice; level: number; h: () => SkidHandle | null };
  /** each door: how far open, and the fastest it has swung shut since */
  doors?: { a: number; v: number; open: boolean }[];
  /** Belgian block under it now, 0 .. 1 */
  blocks?: number;
  /** tyres gone flat, and the next slap of the casing (turns of the wheel) */
  flats?: number; flapT?: number;
  prevRpm?: number; prevLoad?: number; popT?: number; shiftT?: number; shiftEvents?: boolean;
  /** Brake squeal (worn brakes on light, slow stops) and the estimate's state. */
  squeals: boolean; brake?: { voice: Voice; h: () => BrakeHandle | null; quiet: number }; prevSp?: number; decel: number;
  /** The class's recorded engine (hybrid), once loaded. */
  grain?: GrainSource | null;
}
/** Driveline for the whine: rear-axle ratio and pinion teeth (period sedan), tyre rolling radius (m). */
const AXLE = 3.0, PINION_TEETH = 11, TYRE_R = 0.34, SUN_TEETH = 23;
export interface SimLike { on(type: string, cb: (e: any) => void): void; vehicles: readonly unknown[]; peds: readonly unknown[]; /** people inside the furnished rooms */ occupants?: readonly { id: number; x: number; y: number; z: number; role?: string; speed: number }[] }

const HORN_FOR: Record<string, string> = { sedan: 'car', hardtop: 'car', wagon: 'car', compact: 'compact', taxi: 'taxi', police: 'car', bus: 'bus', box_truck: 'truck', step_van: 'car', garbage: 'truck' };
const GEARS = [2.45, 1.45, 1.0];

interface TrafficEngine { id: number; voice: Voice; h: EngineHandle | null; gear: number; rpm: number; load: number; lastSpeed: number; pos: Vec3; vel: Vec3; vclass: string; siren?: Voice; seen: number }

export class VehicleAudio {
  /** The covers one sees round a point (streets' coversNear), or null for audio's own guesses. */
  coversNear: ((x: number, z: number, r: number) => { x: number; z: number }[]) | null = null;
  private coversAt: [number, number, number] = [1e9, 1e9, 0];
  /** With the game's covers: keep the loose ones (one in four, always the same ones) within 90 m, looked up again every 2 s or 25 m. */
  private updateCovers(lx: number, lz: number, now: number) {
    const c = this.coversAt; if (!this.coversNear || (hyp(lx - c[0], lz - c[1]) < 25 && now < c[2])) return;
    this.coversAt = [lx, lz, now + 2]; this.manholes.length = 0; this.manholeGrid.clear(); if (this.manholeCool.size > 200) this.manholeCool.clear();
    for (const m of this.coversNear(lx, lz, 90)) { if (hash(`${Math.round(m.x * 4)},${Math.round(m.z * 4)}`) % 4) continue; const i = this.manholes.push([m.x, m.z]) - 1, k = mkey(m.x, m.z), a = this.manholeGrid.get(k); if (a) a.push(i); else this.manholeGrid.set(k, [i]); }
  }
  /** A car at x, z heading along fx, fz: a wheel on a loose cover makes it clank. One between the wheels stays quiet. */
  private overCover(x: number, z: number, fx: number, fz: number, speed: number, now: number) {
    const cell = this.manholeGrid.get(mkey(x, z)); if (!cell) return;
    for (const i of cell) {
      const m = this.manholes[i], dx = m[0] - x, dz = m[1] - z, along = Math.abs(dx * fx + dz * fz), side = Math.abs(dx * -fz + dz * fx);
      if (along > 1.4 || side > 1.25 || (this.coversNear && side < 0.25)) continue;
      const id = Math.round(m[0] * 4) * 100003 + Math.round(m[1] * 4); if ((this.manholeCool.get(id) ?? 0) > now) continue;
      this.manholeCool.set(id, now + 1.2); this.stats.manholes++; this.env.oneShot('manhole.clank', { category: 'impact', gain: 0.25 + Math.min(0.4, speed / 30), at: [m[0], gh(m[0], m[1]), m[1]] });
    }
  }
  /** Belgian block showing through the asphalt at x, z: 0 .. 1 (the ground shader's own answer; streets' blockShowing). */
  blocksAt: ((x: number, z: number) => number) | null = null;
  private blocksUnder(st: Attached, p: Vec3): number { return st.v.surface ? (st.v.surface() === 'cobble' ? 1 : 0) : this.blocksAt?.(p[0], p[2]) ?? 0; }
  private attached = new Map<string, Attached>();
  private sim: SimLike | null = null;
  private engines = new Map<number, TrafficEngine>();
  private sectors: { v: Voice; node: AudioWorkletNode | null; dir: [number, number] }[] = [];
  private rng = new Rng(3131);
  /** Tyre splashes draw from their own generator (the traffic events keep their timeline). */
  private splashRng = new Rng(5153);
  private manholes: [number, number][] = [];
  private manholeGrid = new Map<number, number[]>();
  private manholeCool = new Map<number, number>();
  private busState = new Map<number, string>();
  private brakeCool = new Map<number, number>(); private squealNext = -1e9;
  /** Tests: the recorded car roof alone (share 1), for its level match. */
  rainRecSolo = false;
  stats = { streetSqueals: 0, engineStarts: 0, doors: 0, fullEngines: 0, simVehicles: 0, honks: 0, collisions: 0, nearMiss: 0, hails: 0, manholes: 0, hornChains: 0, roadRage: 0, fenderBenders: 0, pops: 0, shifts: 0, squeals: 0, rattles: 0, flashes: 0, tyreSplashes: 0, roofRain: 0, hornsPlayed: 0, hornsSkipped: 0, hornsDeferred: 0, hornsReleased: 0, hornsDeferDropped: 0, hornsNearCapped: 0, hornsSoft: 0, hornsForcedInLine: 0 };

  constructor(private env: Env) {
    this.events = new CarEvents(env);
    // Loose manhole covers along the avenue lanes (deterministic).
    const r = new Rng(77);
    for (const s of env.geo.streets) {
      if (!/Avenue|Broadway/.test(s.n)) continue;
      for (let k = 0; k + 3 < s.p.length; k += 2) {
        const x1 = s.p[k], z1 = s.p[k + 1], x2 = s.p[k + 2], z2 = s.p[k + 3], L = hyp(x2 - x1, z2 - z1);
        for (let t = r.next() * 40; t < L; t += 40 + r.next() * 40) {
          const off = r.range(-s.w / 3, s.w / 3); const mx = x1 + (x2 - x1) * t / L - (z2 - z1) / L * off, mz = z1 + (z2 - z1) * t / L + (x2 - x1) / L * off;
          const k = mkey(mx, mz); let a = this.manholeGrid.get(k); if (!a) this.manholeGrid.set(k, (a = [])); a.push(this.manholes.length); this.manholes.push([mx, mz]);
        }
      }
    }
  }

  start() {
    const dirs: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (let i = 0; i < 4; i++) {
      const holder = { v: null as unknown as Voice, node: null as AudioWorkletNode | null, dir: dirs[i] };
      holder.v = this.env.vm.play({ name: `traffic.sector${i}`, bus: 'ambience', category: 'bed', priority: 6, loop: true, gain: 0,
        at: () => { const l = this.env.vm.listener.position; return [l[0] + holder.dir[0] * 30, l[1] - 0.6, l[2] + holder.dir[1] * 30]; }, occlude: false,
        build: (ctx) => { const s = workletSource(ctx, 't74-traffic', 1, { seed: 900 + i }); holder.node = s.node; return s.graph; } });
      this.sectors.push(holder);
    }
  }

  /** Load the class's recorded engine ahead of attach (loading screen, or the player walking up to a car). */
  async prepare(profile: string) { const prof = ENGINE_PROFILES[profile] ? profile : CLASS_ENGINE[profile] ?? 'v8_small'; if (this.grains && this.hybrid) await this.grains.get(prof); }
  attach(v: AttachedVehicle, profile: string): () => void {
    const prof = ENGINE_PROFILES[profile] ? profile : CLASS_ENGINE[profile] ?? 'v8_small';
    let h: EngineHandle | null = null;
    const st: Attached = { v, voice: null as unknown as Voice, h: () => h, vel: [0, 0, 0], last: null, prof, squeals: hash(v.id + 'brake') % 3 !== 2, decel: 0 };
    st.voice = this.env.vm.play({ name: `veh.${v.id}`, bus: 'sfx', category: 'vehicle', priority: 8, loop: true, gain: 1, at: () => v.position(), vel: () => (v.velocity ? v.velocity() : st.vel), doppler: true, occlude: true,
      build: (ctx) => { h = engineSource(ctx, this.env.noise, prof, hash(v.id), 1); if (st.grain) h.setGrains(st.grain); return h; } });
    // Hybrid: the class's CC0 recording joins under the synthesis as soon as it has loaded (and on any rebuild).
    if (this.grains && this.hybrid) void this.grains.get(prof).then((d) => { st.grain = d; if (d && this.attached.get(v.id) === st) h?.setGrains(d); });
    v.on?.('skid', (e) => this.onSkid(v.id, e));
    // An explicit gear change from the vehicles stream (ENGINE_REQUESTS 18) replaces the rpm-drop guess from then on.
    v.on?.('shift', () => { st.shiftEvents = true; this.shifted(v.position(), st.prof, st.prof === 'diesel_bus'); });
    v.on?.('impact', (e) => { this.events.impact(v.id, e ?? {}, v.position()); });
    v.on?.('component', (e) => { if (!e) return; this.events.component(v.id, e, v.position()); if (e.kind === 'tyre') st.flats = (st.flats ?? 0) + 1; });
    v.on?.('engine', (e) => { if (e) this.events.engine(e, v.position()); });
    v.on?.('theft', (e) => { if (e) this.events.theft(e, v.position()); });
    this.attached.set(v.id, st);
    return () => { st.voice.stop(0.3); st.skid?.voice.stop(0.1); st.brake?.voice.stop(0.1); if (this.cabin?.id === v.id) this.setCabin(null); this.attached.delete(v.id); };
  }

  /**
   * The listener sits in this attached vehicle (null: on foot / outside view). Its engine is heard through the
   * firewall and floor, and the cabin layer starts: drivetrain whine, trim rattles, the dash clock, the flasher.
   * Outside sounds are muffled by AudioSystem.setCabin (it owns the inside/outside mix).
   */
  setCabin(id: string | null) {
    if (this.cabin && this.cabin.id !== id) { const old = this.attached.get(this.cabin.id); if (old) { old.voice.o.own = false; old.h()?.setCabin(0); } this.cabin.voice.stop(0.2); this.cabin.rain?.v.stop(0.3); this.cabin.recRain?.stop(0.3); this.cabin = null; }
    const st = id ? this.attached.get(id) : null; if (!st || this.cabin) return;
    let h: CabinHandle | null = null;
    st.voice.o.own = true;
    const voice = this.env.vm.play({ name: `cabin.${st.v.id}`, bus: 'sfx', category: 'vehicle', priority: 8, loop: true, gain: 1, own: true, build: (ctx) => (h = cabinSource(ctx, this.env.noise, hash(st.v.id) + 9)) });
    this.cabin = { id: st.v.id, voice, h: () => h, blend: 0, nextRattle: 0, nextTick: 0, flash: { next: 0, on: false } };
  }
  /** Recorded engine sources (set by AudioSystem); `hybrid` false keeps every engine procedural (A/B tests). */
  grains: EngineGrains | null = null; hybrid = true;
  private cabin: { id: string; voice: Voice; h: () => CabinHandle | null; blend: number; nextRattle: number; nextTick: number; flash: { next: number; on: boolean }; recRain?: Voice; rain?: { v: Voice; holder: { node: AudioWorkletNode | null } } } | null = null;

  /** Cabin layers for the vehicle the listener sits in: whine and whir (live), rattles, clock and flasher (scheduled). */
  private updateCabin(st: Attached, dt: number, rpm: number, load: number, sp: number, now: number) {
    const c = this.cabin!; c.blend = Math.min(1, c.blend + dt / 0.25); st.h()?.setCabin(c.blend);
    const wheelHz = sp / (2 * Math.PI * TYRE_R), ratio = wheelHz > 0.3 ? rpm / 60 / (wheelHz * AXLE) : 9;
    const sf = Math.min(1, sp / 12);
    // Pinion whine: on drive and on the overrun, quiet at a steady part-throttle cruise.
    c.h()?.set({ pinionHz: wheelHz * AXLE * PINION_TEETH, pinion: 0.01 * sf * (0.25 + 1.4 * Math.abs(load - 0.3)),
      planetHz: rpm / 60 * SUN_TEETH, planet: ratio > 1.25 && sp > 0.5 ? 0.005 * (0.3 + load) * Math.min(1, sp / 4) : 0,
      speedoHz: 260 + sp * 22, speedo: 0.003 * Math.min(1, sp / 6) });
    // Rain on the roof and hood, heard from inside (the street's rain is muffled by the body like everything else).
    const rain = this.env.weather.rain;
    if (rain > 0.01 && !c.rain) { const holder: { node: AudioWorkletNode | null } = { node: null }; c.rain = { v: this.env.vm.play({ name: `cabin.rain`, bus: 'sfx', category: 'weather', priority: 5, loop: true, gain: 1, own: true, build: (ctx) => { const w = workletSource(ctx, 't74-rain', 2, { seed: hash(st.v.id) + 3 }); holder.node = w.node; for (const k of ['puddle', 'metal', 'canvas', 'pavement', 'leaves', 'drips']) w.node.parameters.get(k)!.value = 0; w.node.parameters.get('roof')!.value = 1; return w.graph; } }), holder }; this.stats.roofRain++; }
    if (c.rain) { c.rain.holder.node?.parameters.get('intensity')!.setTargetAtTime(rain, this.env.ctx.currentTime, 0.5); if (rain <= 0.01) { c.rain.v.stop(1.5); c.rain = undefined; } }
    // The recorded roof (CC0, rain on a car roof from inside) takes RAIN_SHARE of the roof's power; the synthesis the rest.
    { const buf = this.env.recordings && rain > 0.01 ? this.env.bank.get('rec.rain.carroof', 0) : null;
      if (buf && !c.recRain) c.recRain = this.env.vm.play({ name: 'cabin.rrain', bus: 'sfx', category: 'weather', priority: 5, loop: true, gain: 0, own: true, build: (ctx) => driftSource(ctx, buf) });
      if (c.recRain && (!buf || rain <= 0.01)) { c.recRain.stop(1.5); c.recRain = undefined; }
      const share = this.rainRecSolo ? 1 : RAIN_SHARE;
      c.recRain?.setGain(recRainGain('roof', 1, rain, share));
      c.rain?.holder.node?.parameters.get('roof')!.setTargetAtTime(c.recRain ? Math.sqrt(1 - share) : 1, this.env.ctx.currentTime, 0.3); }
    const own = { category: 'vehicle' as const, own: true, priority: 6 };
    const ahead = 0.12; // schedule what falls due within the next frames, sample-accurately
    // Trim rattles: bumps arrive with speed; cobbles shake everything; a lumpy idle buzzes the dash.
    const rough = 1 + 2.5 * (st.blocks ?? 0), idling = sp < 0.5 && rpm < (ENGINE_PROFILES[st.prof]?.idle ?? 700) * 1.3;
    const rate = sp > 0.5 ? (0.25 + sp * 0.12) * rough : idling ? 0.35 : 0;
    if (rate > 0) {
      if (c.nextRattle < now) c.nextRattle = now + this.rng.range(0, 2 / rate);
      while (c.nextRattle < now + ahead) { this.env.oneShot('cabin.rattle', { ...own, gain: this.rng.range(0.08, 0.3) * (rough > 1 ? 1.4 : 1), rate: this.rng.range(0.92, 1.08), delay: c.nextRattle - now }); this.stats.rattles++; c.nextRattle += -Math.log(1 - this.rng.next() * 0.999) / rate; }
    }
    // The dash clock's balance ticks five times a second; only a quiet idle lets you hear it.
    if (c.nextTick < now) c.nextTick = now;
    while (c.nextTick < now + ahead) { this.env.oneShot('dash.tick', { ...own, gain: 0.05, delay: c.nextTick - now }); c.nextTick += 0.2; }
    // Thermal flasher: ~85 flashes a minute, a tick as the bimetal closes, a tock as it opens.
    const ind = st.v.indicator?.() ?? 0, f = c.flash;
    if (!ind) { f.next = 0; f.on = false; }
    else {
      if (!f.next) { f.next = now + 0.05; f.on = false; }
      while (f.next < now + ahead) { f.on = !f.on; this.env.oneShot(f.on ? 'flasher.on' : 'flasher.off', { ...own, gain: f.on ? 0.5 : 0.35, delay: f.next - now }); this.stats.flashes++; f.next += f.on ? 0.33 : 0.38; }
    }
  }

  /** Wet streets: tyres throw the odd puddle (more of them the wetter it is; never at a crawl). */
  /** (x, y, z, not a Vec3: the array is made only when a splash fires; PERF's per-frame allocation sampling) */
  private tyreSplash(x: number, y: number, z: number, speed: number, dt: number) {
    const wet = this.env.weather.wet; if (wet < 0.3 || speed < 4) return;
    if (this.splashRng.next() < dt * 0.35 * wet * Math.min(1, speed / 12)) { this.stats.tyreSplashes++; this.env.oneShot('splash.tyre', { category: 'tyre', at: [x, y, z], gain: 0.35 + 0.4 * Math.min(1, speed / 15), rate: this.splashRng.range(0.9, 1.1), priority: 4 }); }
  }

  /** Brake squeal from the pedal (or deceleration with the throttle shut): light, slow stops on worn brakes. */
  private updateBrake(st: Attached, dt: number, load: number, sp: number) {
    const d = st.prevSp !== undefined && dt > 0 ? (st.prevSp - sp) / dt : 0; st.prevSp = sp; st.decel += (d - st.decel) * Math.min(1, dt / 0.15);
    const pedal = st.v.brake ? st.v.brake() : load < 0.1 && st.decel > 1.2 ? Math.min(1, st.decel / 7) : 0;
    const amt = st.squeals && sp > 0.3 && sp < 7 && pedal > 0.08 && pedal < 0.75 ? (1 - sp / 7) * Math.min(1, pedal / 0.25) : 0;
    if (amt > 0.02 && !st.brake) {
      let h: BrakeHandle | null = null;
      const voice = this.env.vm.play({ name: `brake.${st.v.id}`, bus: 'sfx', category: 'tyre', priority: 6, loop: true, gain: 1, at: () => st.v.position(), occlude: true, own: !!st.voice.o.own, build: (ctx) => (h = brakeSource(ctx, this.env.noise, hash(st.v.id) + 21)) });
      st.brake = { voice, h: () => h, quiet: 0 }; this.stats.squeals++;
    }
    if (st.brake) {
      st.brake.h()?.set(amt); st.brake.quiet = amt > 0.02 ? 0 : st.brake.quiet + dt;
      if (st.brake.quiet > 0.4) { st.brake.voice.stop(0.15); st.brake = undefined; }
    }
  }

  private onSkid(id: string, e: any) {
    const st = this.attached.get(id); if (!st) return;
    // The event lists each sliding wheel and its slip (m/s): a hard slide is several wheels far off the road's speed.
    const ws = e?.wheels as { slip: number; locked?: boolean }[] | undefined; let slip = 0; if (ws) for (const w of ws) slip += Math.min(8, w.slip) * (w.locked ? 1.15 : 1);
    const level = Math.max(0.12, Math.min(1, ws ? 0.12 + slip / 40 : num(e?.intensity, num(e?.slip, 0.6))));
    if (!st.skid) {
      let h: SkidHandle | null = null;
      // Surface: the vehicles stream's skid event may say (asphalt | wet | steel | cobble); otherwise wet roads hiss.
      const surface = (['asphalt', 'wet', 'steel', 'cobble'] as const).find((x) => x === e?.surface) ?? ((st.blocks ?? 0) > 0.5 ? 'cobble' : null) ?? (this.env.weather.wet > 0.3 ? 'wet' : 'asphalt');
      const voice = this.env.vm.play({ name: 'skid', bus: 'sfx', category: 'tyre', priority: 7, loop: true, gain: 1, at: () => st.v.position(), occlude: true, build: (ctx) => { h = skidSource(ctx, this.env.noise, hash(id) + 5); h.setSurface(surface); return h; } });
      st.skid = { voice, level, h: () => h };
    }
    st.skid.level = Math.max(st.skid.level, level);
  }

  bindSim(sim: SimLike) {
    this.sim = sim;
    const pos = (e: any): Vec3 => { const x = num(e?.x, 0), z = num(e?.z, 0); return [x, num(e?.y, gh(x, z) + 1), z]; };
    const vclassOf = (e: any) => { const id = e?.vehicleId ?? e?.id ?? e?.a; const v = (sim.vehicles as TrafficVehicleView[]).find((q) => q.id === id); return v?.vclass ?? e?.vclass ?? 'sedan'; };
    const pool = (vc: string) => (vc === 'taxi' ? 'cab_driver' : vc === 'box_truck' || vc === 'garbage' || vc === 'step_van' ? 'truck_driver' : vc === 'police' ? 'beat_cop' : 'commuter');
    const near = (p: Vec3, r: number) => { const l = this.env.vm.listener.position; return hyp(p[0] - l[0], p[2] - l[2]) < r; };
    sim.on('honk', (e) => {
      this.stats.honks++; const vc = vclassOf(e), p = pos(e);
      // Road rage leans on it; a horn-chain follower gives a short impatient toot or two; otherwise a normal tap.
      const rage = e?.reason === 'rage', depth = num(e?.chainDepth, 0);
      const dur = num(e?.duration, rage ? this.rng.range(1.6, 3) : depth > 0 ? this.rng.range(0.2, 0.6) : this.rng.range(0.25, 1.1));
      if (!this.horn(vc, p, dur, e?.id)) return; // gated (cooldown, one at a time nearby, budget): no toot, no opinion
      if (depth > 0 && this.rng.next() < 0.35) setTimeoutAudio(this.env, dur + this.rng.range(0.12, 0.3), () => this.horn(vc, p, this.rng.range(0.15, 0.4), e?.id, { follow: true })); // the double toot
      // 1974: the horn is often followed by an opinion through the open window (not from every car in a chain).
      if (depth === 0 && !rage && near(p, 30) && this.rng.next() < 0.3) this.env.emit('bark', { pool: pool(vc), context: 'horn', at: [p[0], gh(p[0], p[2]) + 1.3, p[2]], delay: 0.6 });
    });
    // A horn chain of 3+ drivers: the chorus builds behind the cars already honking (sim f9148be).
    sim.on('hornChain', (e) => {
      this.stats.hornChains++; const p = pos(e); if (!near(p, 220)) return;
      const n = Math.min(6, 2 + num(e?.length, 3));
      for (let k = 0; k < n; k++) setTimeoutAudio(this.env, 0.4 + k * this.rng.range(0.25, 0.6), () => {
        const a = this.rng.range(0, Math.PI * 2), d = 8 + k * this.rng.range(5, 9); // further back down the line each time
        this.horn(['sedan', 'taxi', 'hardtop', 'compact', 'box_truck'][this.rng.next() * 5 | 0], [p[0] + Math.cos(a) * d, p[1], p[2] + Math.sin(a) * d], this.rng.range(0.3, 1.4), this.rng.u32()); // each car in the chain its own horn
      });
    });
    // Road rage (shout | gesture | forceIn | leanOnHorn | shove): lines from narrative's road_rage pool when it exists, else the driver's own.
    const rageLine = (p: Vec3, ctx: string, fallbackPool: string, fallbackCtx: string, delay = 0.3, who?: unknown) => {
      if (!near(p, 40)) return; const at: Vec3 = [p[0], gh(p[0], p[2]) + 1.4, p[2]];
      // Two drivers in one incident speak with two voices: odd ped ids take the pool's second voice.
      const voice = typeof who === 'number' && who % 2 ? 'b' : undefined;
      this.env.emit('bark', { pool: 'road_rage', context: ctx, at, delay, voice, fallback: { pool: fallbackPool, context: fallbackCtx } });
    };
    sim.on('roadRage', (e) => {
      this.stats.roadRage++; const p = pos(e), vc = vclassOf(e), act = String(e?.act ?? '');
      if (act === 'forceIn') { this.tyreChirp(p, 0.6); rageLine(p, 'forceIn', pool(vc), 'horn', 0.8); }
      else if (act === 'shout' || act === 'gesture') rageLine(p, act, pool(vc), 'horn');
      else if (act === 'shove') { this.env.oneShot('foley.cloth', { category: 'footstep', at: p, gain: 0.5, priority: 5 }); this.env.oneShot('impact.light', { category: 'impact', at: p, gain: 0.25, rate: 1.4, priority: 5 }); rageLine(p, 'shove', 'street_tough', 'collision', 0.2, e?.id); }
      else if (act === 'leanOnHorn' && this.rng.next() < 0.4) rageLine(p, 'horn', pool(vc), 'horn', 2.2);
    });
    // Fender-benders: the crunch, then the drivers get out and have it out on the kerb.
    sim.on('fenderBender', (e) => {
      this.stats.fenderBenders++; const p = pos(e); if (!near(p, 160)) return;
      this.env.oneShot('impact.fender', { category: 'impact', at: p, gain: 0.7, rate: this.rng.range(0.92, 1.06), priority: 7 });
      if (this.rng.next() < 0.3) this.env.oneShot('glass', { category: 'impact', at: p, gain: 0.25, rate: 1.3, priority: 5 }); // a lamp lens
      setTimeoutAudio(this.env, 1.2, () => this.env.oneShot('door.slam', { category: 'impact', at: p, gain: 0.45, priority: 4 }));
      setTimeoutAudio(this.env, 1.6, () => this.env.oneShot('door.slam', { category: 'impact', at: [p[0] + 4, p[1], p[2]], gain: 0.45, priority: 4 }));
    });
    sim.on('incidentAct', (e) => {
      const p = pos(e), act = String(e?.act ?? '');
      if (act === 'argue' || act === 'exchangeDetails' || act === 'inspect') rageLine(p, act === 'argue' ? 'argue' : act === 'inspect' ? 'inspect' : 'details', 'commuter', act === 'argue' ? 'collision' : 'complain', this.rng.range(0.2, 1.5), e?.id);
      else if (act === 'stagger') this.env.oneShot('foley.cloth', { category: 'footstep', at: p, gain: 0.4, priority: 4 });
      else if (act === 'enterCar') this.env.oneShot('door.slam', { category: 'impact', at: p, gain: 0.45, rate: this.rng.range(0.95, 1.05), priority: 4 });
    });
    sim.on('collision', (e) => {
      this.stats.collisions++; const p = pos(e); this.events.crash(p, num(e?.speedChange, num(e?.speed, num(e?.impulse, 8400) / 1400) * 0.55), true, true); // (two cars of like weight: each loses about half the closing speed)
      if (near(p, 50)) this.env.emit('bark', { pool: pool(vclassOf(e)), context: 'collision', at: [p[0], 1.5, p[2]], delay: 1.2 });
    });
    // Other people's car doors (fares, police, drivers back from a fright): the latch, then the door as they are in or out. Who runs for his life leaves it open.
    const left = new Set<unknown>();
    sim.on('driverReacts', (e) => { const p = pos(e); if (e?.act === 'bail') left.add(e.vehicle); if (near(p, 90) && num(e?.speed, 0) > 3) this.tyreChirp(p, Math.min(1, (num(e.speed, 0) - 3) / 10)); });
    sim.on('carDoor', (e) => {
      const p = pos(e); if (!near(p, 45)) { left.delete(e?.vehicle); return; } this.stats.doors++; const open = left.has(e?.vehicle), out = e?.act === 'exit', D = Math.max(0.5, num(e?.duration, 1.2)), rate = this.rng2d() * 0.96;
      if (out || !open) this.env.oneShot('door.latch', { category: 'impact', at: p, gain: 0.24, rate: 0.8 * rate, priority: 5 });
      if (out && open) return; left.delete(e?.vehicle); this.env.oneShot('door.slam', { category: 'impact', at: p, gain: 0.42, rate, delay: out ? D + 0.35 : D, priority: 5 });
    });
    sim.on('nearMiss', (e) => {
      this.stats.nearMiss++; const p = pos(e);
      this.tyreChirp(p, 0.7);
      if (this.rng.next() < 0.6) this.horn(vclassOf(e), p, this.rng.range(0.4, 1.4));
    });
    sim.on('hail', (e) => { this.stats.hails++; const p = pos(e); p[1] = gh(p[0], p[2]) + 1.85; this.env.oneShot('whistle.hail', { category: 'voice', gain: 0.8 * 0.4 /* -8 dB: keeps its level after 'voice' +8 */, at: p, priority: 5 }); this.env.emit('bark', { pool: 'commuter', context: 'hail', at: p, delay: 0.3 }); });
  }

  /**
   * Is a traffic horn allowed to sound now? (User playtest: horns were a constant chorus, loud over dialogue.)
   * Per car: one honk per 12 s. Within 30 m of the listener: one horn at a time. Everywhere: a budget of 8 a minute
   * (bursts of 2), so a busy avenue has an occasional horn, not a wall of them. `follow`: the second toot of a double.
   */
  private hornGate(at: Vec3, vehicleId: number | string | undefined, dur: number, follow: boolean): boolean {
    // (+ oversight 2026-12-10, batch 8 capture: 11 of 62 lines under a horn) Within HORN_NEAR of the listener, at most one
    // horn every 20 s outside scenes; during a scene line it waits (horn(): deferred, not dropped).
    const now = this.env.ctx.currentTime, l = this.env.vm.listener.position, d = hyp(at[0] - l[0], at[2] - l[2]);
    this.hornTokens = Math.min(2, this.hornTokens + (now - this.hornT) * 8 / 60); this.hornT = now;
    this.hornsActive = this.hornsActive.filter((h) => h.until > now);
    if (follow) return true;
    if (vehicleId !== undefined && now - (this.hornLast.get(vehicleId) ?? -99) < 12) { this.stats.hornsSkipped++; return false; }
    if (d < 30 && this.hornsActive.some((h) => h.near)) { this.stats.hornsSkipped++; return false; }
    if (d < HORN_NEAR && now - this.hornNearT < 20) { this.stats.hornsSkipped++; this.stats.hornsNearCapped++; return false; }
    if (this.hornTokens < 1) { this.stats.hornsSkipped++; return false; }
    this.hornTokens -= 1; if (d < HORN_NEAR) this.hornNearT = now; if (vehicleId !== undefined) this.hornLast.set(vehicleId, now); this.hornsActive.push({ until: now + dur + 0.3, near: d < 30 });
    if (this.hornLast.size > 400) this.hornLast.clear();
    return true;
  }
  private secD = [0, 0, 0, 0]; private secS = [0, 0, 0, 0]; private secH = [0, 0, 0, 0]; private candV: TrafficVehicleView[] = new Array(16); private candD = new Float64Array(16);
  private hornReleaseAt = -1; private hornNearT = -1e9; private hornQueue: { vclass: string; at: Vec3; dur: number; vehicleId?: number | string; follow: boolean; t: number }[] = [];
  /** Set by AudioSystem: a scene/mission/phone line is playing (plus 0.5 s). */
  lineHold: () => boolean = () => false;
  private hornTokens = 2; private hornT = 0; private hornsActive: { until: number; near: boolean }[] = []; private hornLast = new Map<number | string, number>();

  /** A horn; traffic horns pass hornGate (scripted ones, `force`, always sound). Returns whether it sounded. */
  horn(vclass: string, at: Vec3, dur: number, vehicleId?: number | string, o: { force?: boolean; follow?: boolean; /** a held horn going out after a line (stats, tests) */ released?: boolean } = {}): boolean {
    const l = this.env.vm.listener.position, dist = hyp(at[0] - l[0], at[2] - l[2]), hold = this.lineHold();
    if (hold && o.force) this.stats.hornsForcedInLine++; // scripted horns are the mission's own timing: never held
    if (hold && !o.force) {
      // Under a line, at any distance (oversight's target is 0 horn onsets during a line; a far horn held a few seconds is
      // inaudible as a change): queue it (newest 3; released 0.5-2.5 s after the line, if asked for in the 3 s before). The gate runs when it's released.
      this.stats.hornsDeferred++; if (o.follow) return false; // the second toot of a double belongs to the first
      this.hornQueue.push({ vclass, at: [at[0], at[1], at[2]], dur, vehicleId, follow: false, t: this.env.ctx.currentTime });
      if (this.hornQueue.length > 3) { this.hornQueue.shift(); this.stats.hornsDeferDropped++; }
      return false;
    }
    if (!o.force && !this.hornGate(at, vehicleId, dur, !!o.follow)) return false; this.stats.hornsPlayed++;
    // Far off (> 60 m), traffic horns are the soft variant: a shorter tap, 5 dB down (a distant horn is a tap, not a lean).
    const soft = !o.force && dist > HORN_SOFT; if (soft) { this.stats.hornsSoft++; dur = Math.min(dur, 0.35 + this.rng.next() * 0.2); }
    // Each vehicle keeps one horn from its class's list (period variety: dual-tones, single notes, worn reeds).
    const kinds = HORN_KINDS[vclass]; const kind = kinds && vehicleId !== undefined ? kinds[hash(String(vehicleId)) % kinds.length] : HORN_FOR[vclass] ?? 'car'; const seed = this.rng.u32(); const d = Math.max(0.15, Math.min(dur, 3));
    this.env.vm.play({ name: `horn.${kind}`, bus: 'sfx', category: 'horn', priority: 6, duration: d + 0.1, gain: HORN * (soft ? 0.56 : 1), at, occlude: true, build: (ctx) => hornSource(ctx, this.env.noise, kind, seed, d) });
    return true;
  }

  impact(at: Vec3, impulse: number) { this.events.crash(at, impulse / 1500, false, true); }
  /** Crashes, glass, tyres, parts and the starter, from the vehicles stream's events. */
  readonly events: CarEvents;

  /** The doors of a car as they swing: the handle and latch as one opens, sheet metal and glass as it shuts. */
  private updateDoors(st: Attached, p: Vec3, dt: number) {
    const D = (st.doors ??= SEATS.map(() => ({ a: 0, v: 0, open: false }))), old = hash(st.v.id + 'door') % 3 === 0;
    for (let i = 0; i < 4; i++) {
      const d = D[i], a = st.v.doorOpen!(SEATS[i]) ?? 0, was = d.a; d.a = a; if (a === was) continue;
      if (i % 2 && Math.abs(a - D[i - 1].a) < 1e-6) continue; // a coupe's rear seat uses the front door: one door, one sound
      const at: Vec3 = [p[0], p[1] + 0.3, p[2]], r = (x: number) => x * this.rng2d(), rear = i % 2 ? 0.94 : 1;
      if (!d.open && a > 0.05) { d.open = true; this.stats.doors++; d.v = 0; this.env.oneShot('door.latch', { category: 'impact', at, gain: 0.24, rate: r(0.8 * rear), priority: 6 }); if (old) this.env.oneShot('door.creak', { category: 'impact', at, gain: 0.07, rate: r(1.15), delay: 0.12, priority: 5 }); }
      if (a < was) d.v = Math.max(d.v, (was - a) / dt);
      if (d.open && a <= 0.03) { d.open = false; /* the game's doors ease shut: 2 degrees is home */ const k = Math.max(0.35, Math.min(1, d.v / 3.2)); this.stats.doors++; this.env.oneShot('door.slam', { category: 'impact', at, gain: 0.55 * k, rate: r((0.86 + 0.14 * k) * rear), priority: 7 }); if (k > 0.6) this.env.oneShot('cabin.rattle', { category: 'impact', at, gain: 0.1 * k, rate: r(1.1), delay: 0.03, priority: 4 }); }
    }
  }
  private doorRng = new Rng(4177);
  private rng2d() { return this.doorRng.range(0.96, 1.04); }
  /** Short tyre squeal at a point (near misses, hard stops). */
  tyreChirp(at: Vec3, level: number) {
    const seed = this.rng.u32(); let h: SkidHandle | null = null; const dur = 0.5 + level * 0.6;
    this.env.vm.play({ name: 'chirp', bus: 'sfx', category: 'tyre', priority: 6, duration: dur, gain: 1, at, occlude: true,
      build: (ctx) => { h = skidSource(ctx, this.env.noise, seed); const s = h.start.bind(h); h.start = (w, o) => { const g = h!.output as GainNode; h!.setIntensity(level, 12); g.gain.setValueAtTime(1, w); g.gain.linearRampToValueAtTime(0, w + dur); s(w, o); }; return h; } });
  }

  /** Estimated rpm/load for an AI car from speed and acceleration (3-speed automatic). */
  private drivetrain(e: TrafficEngine, speed: number, dt: number) {
    const prof = ENGINE_PROFILES[CLASS_ENGINE[e.vclass] ?? 'v8_small'];
    const heavy = e.vclass === 'bus' || e.vclass === 'garbage' || e.vclass === 'box_truck';
    const accel = (speed - e.lastSpeed) / Math.max(dt, 1e-3); e.lastSpeed = speed;
    const wheelRpm = (speed / (2 * Math.PI * 0.36)) * 60 * (heavy ? 4.6 : 3.0);
    const up = prof.redline * (0.45 + 0.3 * Math.min(1, Math.max(0, accel / 2)));
    if (wheelRpm * GEARS[e.gear] > up && e.gear < 2) { e.gear++; this.shifted(e.pos, CLASS_ENGINE[e.vclass] ?? 'v8_small', e.vclass === 'bus'); }
    if (e.gear > 0 && wheelRpm * GEARS[e.gear - 1] < prof.redline * 0.38) e.gear--;
    const target = Math.max(prof.idle * (speed < 0.5 ? 1 : 1.1), wheelRpm * GEARS[e.gear] * 1.08); // torque-converter slip
    e.rpm += (target - e.rpm) * Math.min(1, dt * 6);
    const load = speed < 0.3 ? 0.12 : Math.max(0.04, Math.min(1, 0.25 + accel / 2.2 + speed / 60));
    const was = e.load; e.load += (load - e.load) * Math.min(1, dt * 5);
    if (was > 0.5 && e.load < 0.15 && e.rpm > prof.idle * 2.6 && /^v8/.test(prof.id) && this.rng.next() < 0.25) this.pops(e.pos, 2 + (this.rng.next() * 3 | 0));
  }

  /** Overrun pops at the tailpipe (V8 lift-off): 2-5 bangs over ~0.6 s, within 60 m. */
  pops(at: Vec3, n: number) {
    const l = this.env.vm.listener.position; if (hyp(at[0] - l[0], at[2] - l[2]) > 60) return; this.stats.pops += n;
    let t = this.rng.range(0.05, 0.15); for (let k = 0; k < n; k++) { const p: Vec3 = [at[0], at[1] - 0.2, at[2]]; this.env.oneShot('exhaust.pop', { category: 'vehicle', at: p, gain: this.rng.range(0.25, 0.6), rate: this.rng.range(0.9, 1.15), priority: 6, delay: t }); t += this.rng.range(0.06, 0.18); }
  }
  /** A gear change heard from outside: diesels (trucks, buses) clunk; buses also hiss the air shift. Automatic cars: nothing. */
  private shifted(at: Vec3, profile: string, bus: boolean) {
    if (!/diesel|truck/.test(profile)) return; const l = this.env.vm.listener.position; if (hyp(at[0] - l[0], at[2] - l[2]) > 40) return; this.stats.shifts++;
    this.env.oneShot('gear.clunk', { category: 'vehicle', at, gain: 0.35, rate: this.rng.range(0.9, 1.1), priority: 5 });
    if (bus) this.env.oneShot('air.hiss', { category: 'vehicle', at, gain: 0.3, priority: 4, delay: 0.1 });
  }

  update(dt: number) {
    // Held horns go out one per frame once the scene is quiet (through the gate again: the 20 s near cap makes it at most one).
    // The release waits a random 0.5-2.5 s after the hold lifts (gameplay fh6: 7 of 39 lines got a honk exactly at the
    // line's end + 0.5 s, a pattern), and anything asked for more than 3 s before then is dropped: a stale honk is no honk.
    const tNow = this.env.ctx.currentTime, held = this.lineHold();
    if (held) this.hornReleaseAt = -1;
    else if (this.hornQueue.length) {
      if (this.hornReleaseAt < 0) this.hornReleaseAt = tNow + this.rng.range(0.5, 2.5);
      if (tNow >= this.hornReleaseAt) {
        while (this.hornQueue.length && tNow - this.hornQueue[0].t > 3) { this.hornQueue.shift(); this.stats.hornsDeferDropped++; }
        const q = this.hornQueue.shift(); if (q) { this.stats.hornsReleased++; this.horn(q.vclass, q.at, q.dur, q.vehicleId, { released: true }); }
        this.hornReleaseAt = this.hornQueue.length ? tNow + this.rng.range(0.5, 2.5) : -1;
      }
    }
    const env = this.env, LP = env.vm.listener.position, lx = LP[0], ly = LP[1], lz = LP[2], now = env.ctx.currentTime;
    this.updateCovers(lx, lz, now);
    // Attached vehicles.
    for (const st of this.attached.values()) {
      const p = st.v.position();
      if (st.last && dt > 0) { st.vel[0] = (p[0] - st.last[0]) / dt; st.vel[1] = (p[1] - st.last[1]) / dt; st.vel[2] = (p[2] - st.last[2]) / dt; }
      if (st.last) { st.last[0] = p[0]; st.last[1] = p[1]; st.last[2] = p[2]; } else st.last = [p[0], p[1], p[2]];
      const sp = st.v.speed ? st.v.speed() : hyp(st.vel[0], st.vel[2]);
      const rpm = st.v.rpm(), load = st.v.load(); st.h()?.set(rpm, load, sp, env.weather.wet); st.blocks = sp > 0.3 ? this.blocksUnder(st, p) : 0; st.h()?.setBlocks(st.blocks);
      // The player's car: lift-off pops (V8s), and a shift when the revs drop sharply under load (manual boxes clunk).
      const pr = ENGINE_PROFILES[st.prof];
      // Decaying recent peaks (full load is still "recent" after 0.3 s, at any frame rate): a real lift or shift takes 100-300 ms, never one frame.
      st.prevLoad = Math.max(load, (st.prevLoad ?? load) - dt / 0.9); st.prevRpm = Math.max(rpm, (st.prevRpm ?? rpm) - 1500 * dt); // falls 1,500 rpm/s: a shift drops faster than that
      if (st.prevLoad > 0.6 && load < 0.12 && rpm > (pr?.idle ?? 700) * 3.4 && /^v8/.test(st.prof) && now - (st.popT ?? -9) > 1.2) { st.popT = now; st.prevLoad = load; this.pops(p, 2 + (this.rng.next() * 4 | 0)); }
      if (!st.shiftEvents && rpm < st.prevRpm * 0.8 && load > 0.3 && now - (st.shiftT ?? -9) > 0.6) { st.shiftT = now; st.prevRpm = rpm; this.shifted(p, st.prof, st.prof === 'diesel_bus'); }
      this.updateBrake(st, dt, load, sp);
      this.tyreSplash(p[0], p[1], p[2], sp, dt);
      if (sp > 2) { const n = hyp(st.vel[0], st.vel[2]); if (n > 0.5) this.overCover(p[0], p[2], st.vel[0] / n, st.vel[2] / n, sp, now); }
      if (st.v.doorOpen && dt > 0) this.updateDoors(st, p, dt);
      if (this.cabin?.id === st.v.id) this.updateCabin(st, dt, rpm, load, sp, now);
      if (st.flats && sp > 0.8 && (st.flapT = (st.flapT ?? 0) - sp * dt / 2.07) <= 0) { st.flapT = 1; env.oneShot('tyre.flap', { category: 'tyre', at: p, gain: Math.min(0.8, 0.25 + sp / 22), priority: 5, rate: this.rng.range(0.92, 1.08) }); }
      if (st.skid) {
        st.skid.level *= Math.exp(-dt / 0.15); st.skid.h()?.setIntensity(st.skid.level, sp);
        if (st.skid.level < 0.03) { st.skid.voice.stop(0.1); st.skid = undefined; }
      }
    }
    // Sim traffic: nearest few get full engines, the rest feed the sector beds.
    const sectorD = this.secD.fill(0), sectorS = this.secS.fill(0), sectorH = this.secH.fill(0);
    const K = Math.max(0, env.q.engines - this.attached.size);
    let near = 0, nearSpeed = 0, nearHeavy = 0;
    if (this.sim) {
      const list = this.sim.vehicles as TrafficVehicleView[];
      this.stats.simVehicles = list.length;
      const c = env.canyon.state;
      // The K nearest within 70 m by insertion into scratch arrays (no per-frame objects).
      const cV = this.candV, cD = this.candD; let nc = 0;
      for (const v of list) {
        const dx = v.x - lx, dz = v.z - lz, d = hyp(dx, dz);
        // A car that has its engine keeps it until another is clearly nearer: two at the same distance used to trade it back and forth.
        const q = this.engines.has(v.id) ? d * 0.7 : d;
        if (d < 70 && K > 0 && (nc < K || q < cD[K - 1])) { if (nc < K) nc++; let i = nc - 1; while (i > 0 && cD[i - 1] > q) { cD[i] = cD[i - 1]; cV[i] = cV[i - 1]; i--; } cD[i] = q; cV[i] = v; }
        if (d > 400) continue;
        // Same canyon (along the listener's street axis) is heard in full; other blocks through/around buildings.
        const perp = Math.abs(dx * -c.az + dz * c.ax);
        const w = (perp < Math.max(12, c.width * 0.6) ? 1 : 0.3) / (1 + (d / 35) ** 2);
        const s = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 0 : 1) : (dz > 0 ? 2 : 3);
        // A car with its own engine is out of the mass (it was in both, and the mass drowned the cars going by).
        const own = this.engines.has(v.id) ? 0 : MASS; sectorD[s] += w * own; sectorS[s] += w * own * Math.abs(v.speed); if (v.vclass === 'bus' || v.vclass === 'box_truck' || v.vclass === 'garbage') sectorH[s] += w * own;
        if (d < 60) { near += 1 / (1 + d / 20); nearSpeed += Math.abs(v.speed); if (v.vclass === 'bus' || v.vclass === 'box_truck') nearHeavy++; }
        this.vehicleEvents(v, now, dt);
        if (d < 35) this.tyreSplash(v.x, gh(v.x, v.z) + 0.2, v.z, Math.abs(v.speed), dt);
      }
      for (const e of this.engines.values()) { let kept = false; for (let i = 0; i < nc && !kept; i++) kept = cV[i].id === e.id; if (!kept) { e.voice.stop(0.4); e.siren?.stop(0.4); this.engines.delete(e.id); } }
      for (let ci = 0; ci < nc; ci++) { const v = cV[ci];
        let e = this.engines.get(v.id);
        if (!e) {
          const te: TrafficEngine = { id: v.id, voice: null as unknown as Voice, h: null, gear: 0, rpm: 700, load: 0.2, lastSpeed: v.speed, pos: [v.x, v.y + 0.5, v.z], vel: [0, 0, 0], vclass: v.vclass, seen: now };
          te.voice = env.vm.play({ name: `traffic.${v.id}`, bus: 'sfx', category: 'vehicle', priority: 5, loop: true, gain: PASS * (v.vclass === 'bus' || v.vclass === 'garbage' ? 1.3 : 1), at: () => te.pos, vel: () => te.vel, doppler: true, occlude: true,
            build: (ctx) => (te.h = engineSource(ctx, env.noise, CLASS_ENGINE[v.vclass] ?? 'v8_small', v.variant ^ v.id, 1)) });
          this.engines.set(v.id, (e = te)); this.stats.engineStarts++;
        }
        if (dt > 0 && e.seen < now) { e.vel[0] = (v.x - e.pos[0]) / dt; e.vel[1] = 0; e.vel[2] = (v.z - e.pos[2]) / dt; }
        e.seen = now; e.pos[0] = v.x; e.pos[1] = v.y + 0.5; e.pos[2] = v.z;
        const moving = Math.abs(v.speed); /* backing up: negative */ this.drivetrain(e, moving, dt);
        if (e.voice.src) { e.h?.set(e.rpm, e.load, moving, env.weather.wet); if (this.blocksAt) e.h?.setBlocks(moving > 0.3 ? this.blocksAt(v.x, v.z) : 0); }
        const siren = (v.lights & VehicleLights.Siren) !== 0;
        if (siren && !e.siren) { const seed = this.rng.u32(); const te = e; e.siren = env.vm.play({ name: 'siren.car', bus: 'sfx', category: 'siren', priority: 7, loop: true, gain: 0.9, at: () => te.pos, vel: () => te.vel, doppler: true, occlude: true, build: (ctx) => sirenSource(ctx, 'wail', seed) }); }
        if (!siren && e.siren) { e.siren.stop(0.3); e.siren = undefined; }
      }
    } else {
      // No sim bound: synthesise the traffic mass from the clock and the street we are on.
      const tr = curve(CURVE.traffic, env.clock.hour);
      const c = env.canyon.state; const av = /Avenue|Broadway/.test(c.street) ? 1 : 0.35;
      for (let s = 0; s < 4; s++) { const along = (s < 2 ? Math.abs(c.ax) : Math.abs(c.az)) > 0.7; sectorD[s] = tr * av * (along ? 1.6 : 0.5); sectorS[s] = sectorD[s] * (8 + 4 * av); sectorH[s] = sectorD[s] * 0.12; }
      near = tr * av; nearSpeed = 9; nearHeavy = 0.1;
    }
    this.stats.fullEngines = this.engines.size + this.attached.size;
    env.traffic.near = Math.min(1, near / 3); env.traffic.speed = near > 0 ? nearSpeed / Math.max(1, near * 3) : 0; env.traffic.heavy = nearHeavy; env.traffic.fromSim = !!this.sim;
    for (let s = 0; s < 4; s++) {
      const h = this.sectors[s]; if (!h) continue;
      const D = sectorD[s], S = D > 0 ? sectorS[s] / D : 0, Hh = D > 0 ? sectorH[s] / D : 0;
      // Inside a park the traffic is across lawns and trees: open, further, lower.
      const parkK = 1 - 0.45 * (env.parkWeight ?? 0);
      h.v.setGain(D > 0.005 ? Math.min(1.3, 0.2 + 0.6 * Math.sqrt(D)) * parkK * rainHush(env.weather.rain) : 0);
      if (h.v.src && h.node) {
        const t = env.ctx.currentTime, P = h.node.parameters;
        P.get('density')!.setTargetAtTime(Math.min(6, D * 2.2), t, 0.4); P.get('speed')!.setTargetAtTime(S, t, 0.5); P.get('heavy')!.setTargetAtTime(Hh, t, 0.5);
        P.get('wet')!.setTargetAtTime(env.weather.wet, t, 1); P.get('gain')!.setTargetAtTime(1, t, 0.2);
      }
    }
    void ly;
  }

  private vehicleEvents(v: TrafficVehicleView, now: number, dt: number) {
    const env = this.env; const __p1 = env.vm.listener.position, lx = __p1[0], lz = __p1[2]; const d = hyp(v.x - lx, v.z - lz);
    if (d > 80) return;
    // Bus stop: door hiss when the bus enters 'busStop'.
    const prev = this.busState.get(v.id); if (prev !== v.state) { this.busState.set(v.id, v.state); if (v.vclass === 'bus' && v.state === 'busStop') env.oneShot('bus.door', { category: 'vehicle', gain: 0.8, at: [v.x, v.y + 1.5, v.z] }); }
    // Brake squeal at walking pace: a car in three has the brakes for it, each at most every 25 s, and the street one in 4 to 9 s. (The chance
    // is per second: it was per frame, so a fast machine heard more, and a queue of real cabs squealed 24 times a minute.)
    if ((v.lights & VehicleLights.Brake) && v.speed > 0.4 && v.speed < 3 && now > this.squealNext && (v.vclass === 'bus' || (v.variant ^ v.id) % 3 === 0) && (this.brakeCool.get(v.id) ?? 0) < now && this.rng.next() < 0.25 * dt) {
      this.squealNext = now + this.rng2d() * 6.5 + (v.id % 5 - 2) * 0.9; this.stats.streetSqueals++; this.brakeCool.set(v.id, now + 25); env.oneShot('brake.squeal', { category: 'tyre', gain: v.vclass === 'bus' ? 0.6 : 0.35, at: [v.x, v.y + 0.4, v.z] });
    }
    // Manhole covers.
    if (v.speed > 4 && d < 60) this.overCover(v.x, v.z, -Math.sin(v.yaw), -Math.cos(v.yaw), v.speed, now);
  }

  dispose() {
    for (const st of this.attached.values()) { st.voice.stop(0.05); st.skid?.voice.stop(0.05); }
    for (const e of this.engines.values()) { e.voice.stop(0.05); e.siren?.stop(0.05); }
    for (const s of this.sectors) s.v.stop(0.05);
    this.cabin?.rain?.v.stop(0.05); this.cabin?.recRain?.stop(0.05);
    this.attached.clear(); this.engines.clear(); this.sectors = [];
  }
}

const mkey = (x: number, z: number) => Math.floor(x / 4) * 100003 + Math.floor(z / 4);
function num(v: unknown, d: number): number { return typeof v === 'number' && isFinite(v) ? v : d; }
export function hash(s: string): number { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
