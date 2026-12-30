/**
 * Area power (narrative N2; missions M15 and M18): the street lamps, windows, shop fronts, signs, traffic signals and rooms of
 * a zone go dark, and come back. Headlights, fires, flashlights and the moon aren't on this grid.
 *
 * Lamps cost nothing for it: each one lights up at its own moment of dusk (its jitter), and a lamp without power waits for one
 * that never comes. Everything else asks `powerAt()` in its shader, two rectangles compared.
 */
import * as THREE from 'three/webgpu';
import { Fn, float, positionWorld, step } from 'three/tsl';
import { frameUniform } from '../render/frameUniform';

export type PowerState = 'on' | 'dim' | 'off';
/** world metres; streets and avenues run along the axes */
export interface PowerRect { x0: number; z0: number; x1: number; z1: number }
export const POWER_ZONES = {
  /** M15 Brownout: W 28th to W 34th, Fifth to Ninth */
  m15: { x0: -1168, z0: -918, x1: -8, z1: -430 },
  /** M18 Cold Storage: W 26th to W 34th, Sixth to Eighth */
  m18: { x0: -892, z0: -918, x1: -318, z1: -264 },
} satisfies Record<string, PowerRect>;
export type PowerZone = keyof typeof POWER_ZONES | PowerRect;
/** what a save holds: zones that aren't on, and the seconds of play left to them (null: until they're switched on) */
export interface PowerSave { zones: { rect: PowerRect; state: 'dim' | 'off'; left: number | null }[] }

const DIM = 0.45, SLOTS = 2;
const RECT = Array.from({ length: SLOTS }, () => frameUniform(new THREE.Vector4(0, 0, 0, 0)));
const LEVEL = Array.from({ length: SLOTS }, () => frameUniform(1));

/** TSL: the power at a fragment, 1 on, 0 off */
export const powerAt = Fn(() => {
  const P: any = positionWorld; let out: any = float(1); // eslint-disable-line @typescript-eslint/no-explicit-any
  RECT.forEach((r: any, i) => { // eslint-disable-line @typescript-eslint/no-explicit-any
    const inside = step(r.x, P.x).mul(step(P.x, r.z)).mul(step(r.y, P.z)).mul(step(P.z, r.w));
    out = out.mul(float(1).sub(inside.mul(float(1).sub(LEVEL[i]))));
  });
  return out;
}) as unknown as () => any; // eslint-disable-line @typescript-eslint/no-explicit-any

/** Off: two stutters, then dark. On: a cough, then light. `t` seconds since the switch; the level between `from` and `to`. */
export function flicker(from: number, to: number, t: number): number {
  const beats: [number, 0 | 1][] = to < from ? [[0.12, 1], [0.35, 0], [0.45, 1], [0.95, 0]] : [[0.1, 1], [0.25, 0], [0.6, 0]];
  for (const [until, k] of beats) if (t < until) return k ? to : from;
  return to;
}
export const FLICKER_S = 1;

export interface PowerCut { rect: [x0: number, z0: number, x1: number, z1: number]; level: number }
interface Zone { key: string; rect: PowerRect; state: PowerState; from: number; to: number; t: number; left: number | null }
export interface PowerSinks {
  /** a street lamp's jitter: change it, then `lampsChanged` once */
  lamps: readonly { x: number; z: number; jitter: number }[];
  lampsChanged(ids: readonly number[]): void;
  signals(rect: PowerRect, on: boolean): void;
  rooms(rect: PowerRect, state: PowerState): void;
  sound(rect: PowerRect, state: PowerState): void;
}
/** no dusk comes this late: smoothstep(99 · 0.35, …, 0..1) is 0 */
export const NO_POWER = 99;
const keyOf = (r: PowerRect) => [r.x0, r.z0, r.x1, r.z1].join();
const inside = (r: PowerRect, x: number, z: number) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1;

export class PowerGrid {
  private zones: Zone[] = [];
  private jitter: number[];
  private dark: Uint8Array;
  private eye = 0;
  private cutKey = '';
  private cutList: PowerCut[] = [];
  constructor(private s: PowerSinks) { this.jitter = s.lamps.map((l) => l.jitter); this.dark = new Uint8Array(s.lamps.length); }

  /** Switch a zone. `seconds` of play later it goes back on by itself; left out, it stays until it's switched again. `quiet`: no
   *  flicker and no sound (a loaded save). */
  set(zone: PowerZone, state: PowerState, seconds?: number, quiet = false) {
    const p = typeof zone === 'string' ? POWER_ZONES[zone] : zone;
    if (!p) { console.warn(`power: no zone '${String(zone)}'`); return; }
    const rect = { x0: Math.min(p.x0, p.x1), z0: Math.min(p.z0, p.z1), x1: Math.max(p.x0, p.x1), z1: Math.max(p.z0, p.z1) };
    const key = keyOf(rect), to = state === 'on' ? 1 : state === 'dim' ? DIM : 0;
    let z = this.zones.find((q) => q.key === key);
    if (!z) {
      if (state === 'on') return;
      if (this.zones.length >= SLOTS) { console.warn(`power: only ${SLOTS} zones at once; the oldest goes back on`); this.drop(this.zones[0]); }
      this.zones.push(z = { key, rect, state: 'on', from: 1, to: 1, t: FLICKER_S, left: null });
    }
    z.left = state === 'on' || seconds === undefined ? null : seconds;
    if (z.state === state) return;
    z.from = this.levelOf(z); z.to = to; z.t = quiet ? FLICKER_S : 0; z.state = state;
    this.s.signals(rect, state !== 'off'); this.s.rooms(rect, state); if (!quiet) this.s.sound(rect, state);
    this.apply();
  }
  private drop(z: Zone) { this.zones.splice(this.zones.indexOf(z), 1); this.s.signals(z.rect, true); this.s.rooms(z.rect, 'on'); this.s.sound(z.rect, 'on'); }
  private levelOf(z: Zone) { return z.t >= FLICKER_S ? z.to : flicker(z.from, z.to, z.t); }
  /** 1 with power, 0 without */
  level(x: number, z: number) { let l = 1; for (const q of this.zones) if (inside(q.rect, x, z)) l = Math.min(l, this.levelOf(q)); return l; }
  state(x: number, z: number): PowerState { const s = this.zones.filter((q) => inside(q.rect, x, z)).map((q) => q.state); return s.includes('off') ? 'off' : s.includes('dim') ? 'dim' : 'on'; }
  /** zones not fully on, with the level each one ends at (0 off, 0.45 dim), not the flicker's of the moment: for light worked out ahead
   *  of time (baked light: `gi.powerCuts = () => power.cuts()`). The same array until a zone is switched, so it can be compared. */
  cuts(): readonly PowerCut[] {
    const key = this.zones.filter((q) => q.state !== 'on').map((q) => `${q.key}:${q.to}`).join(';');
    if (key !== this.cutKey) { this.cutKey = key; this.cutList = this.zones.filter((q) => q.state !== 'on').map((q) => ({ rect: [q.rect.x0, q.rect.z0, q.rect.x1, q.rect.z1], level: q.to })); }
    return this.cutList;
  }
  /** how far his eyes are used to the dark, 0..1: slow to open (about 15 s), quick to close */
  get adapted() { return this.eye; }

  /** `dt` of play (0 while paused); x, z: whose eyes */
  update(dt: number, x: number, z: number) {
    const want = this.zones.length ? 1 - this.level(x, z) : 0;
    this.eye += (want - this.eye) * (1 - Math.exp(-dt / (want > this.eye ? 5 : 0.8)));
    if (this.eye < 1e-3 && !want) this.eye = 0;
    if (!this.zones.length) return;
    let moved = false;
    for (const q of [...this.zones]) {
      if (q.left !== null && (q.left -= dt) <= 0) this.set(q.rect, 'on');
      if (q.t < FLICKER_S) { q.t += dt; moved = true; }
      if (q.state === 'on' && q.t >= FLICKER_S) { this.zones.splice(this.zones.indexOf(q), 1); moved = true; }
    }
    if (moved) this.apply();
  }
  private apply() {
    for (let i = 0; i < SLOTS; i++) { const q = this.zones[i]; LEVEL[i].value = q ? this.levelOf(q) : 1; if (q) RECT[i].value.set(q.rect.x0, q.rect.z0, q.rect.x1, q.rect.z1); }
    // (a dimmed lamp still burns: mercury lamps either strike or don't)
    const ids: number[] = [];
    this.s.lamps.forEach((l, i) => { const d = this.zones.length && this.level(l.x, l.z) < 0.3 ? 1 : 0; if (d !== this.dark[i]) { this.dark[i] = d; l.jitter = d ? NO_POWER : this.jitter[i]; ids.push(i); } });
    if (ids.length) this.s.lampsChanged(ids);
  }

  /** tell a listener that came later (the rooms load after the save) */
  tell() { for (const q of this.zones) if (q.state !== 'on') { this.s.signals(q.rect, q.state !== 'off'); this.s.rooms(q.rect, q.state); this.s.sound(q.rect, q.state); } }

  capture(): PowerSave { return { zones: this.zones.filter((q) => q.state !== 'on').map((q) => ({ rect: q.rect, state: q.state as 'dim' | 'off', left: q.left })) }; }
  restore(d?: PowerSave) {
    const keep = new Set((d?.zones ?? []).map((q) => keyOf(q.rect)));
    for (const q of [...this.zones]) if (!keep.has(q.key)) { this.set(q.rect, 'on', undefined, true); this.zones.splice(this.zones.indexOf(q), 1); }
    for (const q of d?.zones ?? []) this.set(q.rect, q.state, q.left ?? undefined, true);
    this.apply(); this.eye = 0;
  }
}
