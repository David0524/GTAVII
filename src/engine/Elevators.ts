/**
 * Elevator travel (oversight: the lead homes are on the 7th, 9th and 11th floors; interiors request 5).
 *
 * Stage 1 (this file): a ride without a moving cab. Stand at the doors → "Take the elevator" → pick a floor
 * (if there are more than two stops) → doors (sound) and a fade to black → floor indicator ticking at a
 * realistic 1970s pace (capped) → arrive at the same bank on the chosen floor, facing out → fade in.
 * Stage 2 (vehicles 9, moving platforms) swaps the fade for the cab riding the shaft; the bank data and the
 * prompt stay the same.
 *
 * Banks come from interiors' MoverOut (src/interiors/spec.ts): shaft x,z, stops (y), cab w,d and yaw, mapped
 * to world space. Contract for yaw: the direction the cab doors face (out of the cab), engine heading
 * convention (0 = facing -z). Pure logic with injected effects, so tests drive it without a scene.
 */

export interface ElevatorStop { y: number; label: string }
export interface ElevatorBank { id: string; x: number; z: number; yaw: number; w: number; d: number; stops: ElevatorStop[] }

export interface ElevatorDeps {
  /** is there a floor under him where he stands now (absent: not asked) */
  floor?: () => boolean;
  /** banks of the interior the player is in (world space) */
  banks(): readonly ElevatorBank[];
  player(): { x: number; y: number; z: number };
  teleport(x: number, y: number, z: number, heading: number): void;
  freeze(on: boolean): void;
  /** 0 = clear, 1 = black */
  fade(a: number): void;
  /** floor choice when a bank has more than two stops; null = cancelled */
  choose(prompt: string, choices: { id: string; text: string }[]): Promise<string | null>;
  /** the cab's floor indicator as text (fallback when no dial) */
  indicator(text: string | null): void;
  /** UI's Design A half-moon dial (ui.elevator.set): at = fractional stop index, so the needle sweeps */
  dial?(s: { stops: string[]; at: number; dir: 1 | -1 | 0 } | null): void;
  sound?(e: 'call' | 'doors' | 'ding'): void;
}

const STAND = 0.7; // m in front of the doors
const REACH = 1.1; // m: how close to the stand point the prompt shows
const FLOOR_Y = 1.0; // m: how far off a stop's level still counts as "at that stop"
const T = { doors: 0.9, fadeOut: 0.45, perFloor: 0.4, rideMin: 1.2, rideMax: 4.0, arrive: 0.4, floorMax: 3, fadeIn: 0.5 };

type Phase = { k: 'idle' } | { k: 'choosing'; t: number; n: number } | { k: 'closing'; t: number; bank: ElevatorBank; from: number; to: number }
  | { k: 'riding'; t: number; dur: number; bank: ElevatorBank; from: number; to: number } | { k: 'opening'; t: number };

/** Where to stand for a stop (and where a ride arrives), facing out of the cab. */
export function standPoint(b: ElevatorBank, stop: number) {
  const fx = -Math.sin(b.yaw), fz = -Math.cos(b.yaw), r = b.d / 2 + STAND;
  return { x: b.x + fx * r, y: b.stops[stop].y, z: b.z + fz * r, heading: b.yaw };
}

/** The bank and stop the player is standing at, or null. */
export function nearStop(banks: readonly ElevatorBank[], p: { x: number; y: number; z: number }) {
  let best: { bank: ElevatorBank; stop: number; d: number } | null = null;
  for (const b of banks) for (let s = 0; s < b.stops.length; s++) {
    if (Math.abs(p.y - b.stops[s].y) > FLOOR_Y) continue;
    const q = standPoint(b, s), d = Math.hypot(p.x - q.x, p.z - q.z);
    if (d < REACH && (!best || d < best.d)) best = { bank: b, stop: s, d };
  }
  return best;
}

/**
 * The way to another floor begins at the elevator: where to stand for it, if he is on one of its floors and the goal is on another (more than 2.2 m up or
 * down). `goalY`: the floor he is after. Null: no elevator between the two, or he is there already.
 */
export function wayByElevator(banks: readonly ElevatorBank[], p: { x: number; y: number; z: number }, goalY: number): { x: number; z: number; label: string } | null {
  if (Math.abs(goalY - p.y) <= 2.2) return null; let best: { x: number; z: number; label: string } | null = null, bd = Infinity;
  for (const b of banks) { const from = b.stops.findIndex((s) => Math.abs(s.y - p.y) < FLOOR_Y + 0.5), to = b.stops.findIndex((s) => Math.abs(s.y - goalY) < 1.6); if (from < 0 || to < 0 || from === to) continue; const q = standPoint(b, from), d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bd) { bd = d; best = { x: q.x, z: q.z, label: b.stops[to].label === 'L' ? 'Elevator to the lobby' : `Elevator to ${b.stops[to].label}` }; } }
  return best;
}

export class Elevators {
  private phase: Phase = { k: 'idle' };
  constructor(private d: ElevatorDeps) {}

  get busy() { return this.phase.k !== 'idle'; }
  /** debug (__T74.elevators.state): the phase name, and the last choice the floor menu returned */
  get state() { return { phase: this.phase.k, lastChoice: this.lastChoice }; }
  private lastChoice: string | null = null;
  private asks = 0;
  /** a floor menu that never answers (closed or replaced without a pick) releases the doors after this long */
  static CHOOSE_TIMEOUT = 60;
  /** back to the doors, whatever was happening (a choice that never came, an error mid-ride) */
  private reset(why: string) {
    console.warn(`[elevators] ${why}: back to idle from '${this.phase.k}'`);
    this.phase = { k: 'idle' };
    this.d.indicator(null); this.d.dial?.(null); this.d.fade(0); this.d.freeze(false);
  }

  /** context-button label, or null when not at elevator doors */
  prompt(): string | null {
    if (this.busy) return null;
    const n = nearStop(this.d.banks(), this.d.player());
    if (!n) return null;
    const others = n.bank.stops.length - 1;
    return others === 1 ? `Elevator to ${n.bank.stops[n.stop === 0 ? 1 : 0].label}` : 'Take the elevator';
  }

  use() {
    if (this.busy) return;
    const n = nearStop(this.d.banks(), this.d.player());
    if (!n) return;
    const { bank, stop } = n;
    const go = (to: number) => { this.d.freeze(true); this.d.sound?.('call'); this.phase = { k: 'closing', t: 0, bank, from: stop, to }; };
    if (bank.stops.length === 2) { go(stop === 0 ? 1 : 0); return; }
    const ask = ++this.asks;
    this.phase = { k: 'choosing', t: 0, n: ask };
    const choices = bank.stops.map((s, i) => ({ id: String(i), text: s.label })).filter((c) => +c.id !== stop);
    const settle = (id: string | null) => {
      if (this.phase.k !== 'choosing' || this.phase.n !== ask) return; // timed out, or a newer ask owns the doors
      this.lastChoice = id;
      // the stop index the menu offered; a label ("11") is taken too, but anything else is a cancel, never a ride to nowhere
      const c = id === null ? undefined : choices.find((x) => x.id === id) ?? choices.find((x) => x.text === id);
      if (!c) { if (id !== null) console.warn(`[elevators] floor choice '${id}' is not a stop of this bank`); this.phase = { k: 'idle' }; return; }
      go(+c.id);
    };
    this.d.choose('Which floor?', choices).then(settle, (e) => { console.warn('[elevators] floor menu failed', e); settle(null); });
  }

  update(dt: number) {
    try { this.step(dt); } catch (e) { console.warn('[elevators]', e); this.reset('error'); }
  }
  private step(dt: number) {
    const p = this.phase;
    if (p.k === 'choosing') {
      if ((p.t += dt) > Elevators.CHOOSE_TIMEOUT) this.reset(`no floor chosen in ${Elevators.CHOOSE_TIMEOUT} s`);
    } else if (p.k === 'closing') {
      if (p.t === 0) this.d.sound?.('doors');
      p.t += dt;
      // doors close, then the screen goes dark
      this.d.fade(Math.min(1, Math.max(0, (p.t - T.doors + T.fadeOut) / T.fadeOut)));
      if (p.t >= T.doors) {
        const floors = Math.abs(p.to - p.from) || 1, span = Math.abs(p.bank.stops[p.to].y - p.bank.stops[p.from].y) / 3.2;
        const dur = Math.min(T.rideMax, Math.max(T.rideMin, Math.max(floors, span) * T.perFloor));
        this.phase = { k: 'riding', t: 0, dur, bank: p.bank, from: p.from, to: p.to };
      }
    } else if (p.k === 'riding') {
      const was = p.t; p.t += dt;
      // upstairs only as the ride ends, still dark: whoever waits there (M2's two movers) had the whole ride to beat a
      // frozen man nobody could see (playtest: 60 health to 17 before the picture came back)
      const arrive = Math.max(0, p.dur - T.arrive);
      if (p.t >= arrive && (was < arrive || was === 0)) { const a = standPoint(p.bank, p.to); this.d.teleport(a.x, a.y, a.z, a.heading); }
      // the dial sweeps through the floors between the two stops (labels for stops, numbers between)
      const f = Math.min(1, p.t / p.dur), y = p.bank.stops[p.from].y + (p.bank.stops[p.to].y - p.bank.stops[p.from].y) * f;
      if (this.d.dial) this.d.dial({ stops: p.bank.stops.map((st) => st.label), at: p.from + (p.to - p.from) * f, dir: p.to > p.from ? 1 : -1 });
      else {
        const dir = p.to > p.from ? '▲' : '▼';
        const at = f >= 1 ? p.bank.stops[p.to].label : String(Math.max(1, Math.round(y / 3.2) + 1));
        this.d.indicator(`${dir} ${at}`);
      }
      // (a cold floor may still be loading: stay dark until there is something to stand on)
      if (p.t >= p.dur && (p.t >= p.dur + T.floorMax || this.d.floor?.() !== false)) { this.d.sound?.('ding'); this.phase = { k: 'opening', t: 0 }; }
    } else if (p.k === 'opening') {
      p.t += dt;
      this.d.fade(Math.max(0, 1 - p.t / T.fadeIn));
      if (p.t >= T.fadeIn) { this.d.indicator(null); this.d.dial?.(null); this.d.fade(0); this.d.freeze(false); this.phase = { k: 'idle' }; }
    }
  }
}

/** World-space mover as the Interiors runtime reports it (interiors request: `Interiors.movers(interiorId)`). */
export interface MoverWorld {
  id: string; x: number; z: number; yaw: number; w: number; d: number; stops: number[]; labels?: string[];
  /** out of service while every `all` flag is set and no `none` flag is (Corwin, M19); the car is stalled at deadStop */
  deadWhen?: { all: string[]; none?: string[] }; deadStop?: number;
}

/** Whether a mover is out of service under the given story flags. */
export function moverDead(m: Pick<MoverWorld, 'deadWhen'>, flag: (id: string) => boolean) {
  const w = m.deadWhen;
  return !!w && w.all.every(flag) && !(w.none ?? []).some(flag);
}

/**
 * Banks for one interior from the runtime's movers (absent until interiors ships `movers()`: no banks, no
 * prompt, so the props stay props). Labels default to the dial a 1970s cab shows: L, then floor numbers.
 */
export function elevatorBanks(src: object, interiorId: string, flag: (id: string) => boolean = () => false, floorH = 3.2): ElevatorBank[] {
  const movers = (src as { movers?(id: string): readonly MoverWorld[] }).movers?.(interiorId) ?? [];
  return movers.filter((m) => m.stops.length >= 2 && !moverDead(m, flag)).map((m) => {
    const y0 = Math.min(...m.stops);
    return {
      id: m.id, x: m.x, z: m.z, yaw: m.yaw, w: m.w, d: m.d,
      stops: m.stops.map((y, i) => ({ y, label: m.labels?.[i] ?? (Math.abs(y - y0) < 0.5 ? 'L' : String(Math.round((y - y0) / floorH) + 1)) })),
    };
  });
}
