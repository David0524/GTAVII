/**
 * Sitting down to eat (narrative's content/food.json, `sit`): a stool at a counter, the plate comes, the camera settles low over it, and the city goes by.
 * The plate empties by itself; staying has no limit and leaving is any movement. Nothing is asked, pressed, scored or announced. It gives what the meal gives,
 * bite by bite, so whoever leaves early has eaten half. Pure: the engine seats him, sets the plates and films.
 */
export interface Seat { x: number; y: number; z: number; yaw: number; seat: number }
interface V { x: number; y: number; z: number }
export type MealEvent = { kind: 'plate' } | { kind: 'stage'; n: 1 | 2 } | { kind: 'bite'; share: number } | { kind: 'line'; text: string } | { kind: 'left' };
/** seconds: the plate comes, is half gone, is empty; the one line the cook may say comes between */
export const MEAL = { plate: 7, half: 60, end: 125, line: 22, settle: 2.6, hold: 0.5, near: 0.8, reach: 0.62 };
const BITES = 12;

/** the free stool he stands at, facing it or not; null: none within reach */
export function stoolBy<T extends V & { yaw: number; pose?: string; seat?: number }>(slots: readonly T[], p: V, taken: (s: T) => boolean): (T & { seat: number }) | null {
  let best: T | null = null, d = MEAL.near; for (const s of slots) { if (s.pose !== 'sit' || !(s.seat! > 0.6) || Math.abs(s.y - p.y) > 0.6) continue; const e = Math.hypot(s.x - p.x, s.z - p.z); if (e < d && !taken(s)) { d = e; best = s; } }
  return best as (T & { seat: number }) | null;
}
/** where the plate stands: before the stool, on the counter's edge (its height is measured) */
export const plateAt = (s: Seat): { x: number; z: number } => ({ x: s.x + Math.sin(s.yaw) * MEAL.reach, z: s.z + Math.cos(s.yaw) * MEAL.reach });
/** the picture: over his shoulder, down across the plate and out ahead of him (from behind him his back, and then his head, hid the plate). `free` says how much of the way from his head to the lens is open (metres) */
export function mealShot(s: Seat, free: (from: V, dir: V, len: number) => number, side = 1) {
  const f = { x: Math.sin(s.yaw), z: Math.cos(s.yaw) }, r = { x: -f.z * side, z: f.x * side }, head = { x: s.x, y: s.y + s.seat + 0.62, z: s.z }, to = { x: r.x * 0.6 - f.x * 0.16, y: 0.3, z: r.z * 0.6 - f.z * 0.16 }, L = Math.hypot(to.x, to.y, to.z), k = Math.min(1, Math.max(0.35, (free(head, { x: to.x / L, y: to.y / L, z: to.z / L }, L + 0.15) - 0.15) / L));
  return { eye: { x: head.x + to.x * k, y: head.y + to.y * k, z: head.z + to.z * k }, at: { x: s.x + f.x * 1.25, y: s.y + s.seat + 0.38, z: s.z + f.z * 1.25 }, fov: 48, open: k };
}

/** La Perla's stools stand on the sidewalk and face the counter (exteriors built the front so): the picture is taken from the kitchen's side, over the plate, at him and the
 *  avenue going by behind him */
export function mealShotOut(s: Seat, free: (from: V, dir: V, len: number) => number) {
  const f = { x: Math.sin(s.yaw), z: Math.cos(s.yaw) }, r = { x: -f.z, z: f.x }, head = { x: s.x, y: s.y + s.seat + 0.62, z: s.z }, to = { x: f.x * 1.45 + r.x * 0.55, y: 0.12, z: f.z * 1.45 + r.z * 0.55 }, L = Math.hypot(to.x, to.y, to.z), k = Math.min(1, Math.max(0.5, (free(head, { x: to.x / L, y: to.y / L, z: to.z / L }, L + 0.15) - 0.15) / L));
  return { eye: { x: head.x + to.x * k, y: head.y + to.y * k, z: head.z + to.z * k }, at: { x: s.x - f.x * 2.2 - r.x * 0.35, y: s.y + s.seat + 0.32, z: s.z - f.z * 2.2 - r.z * 0.35 }, fov: 50, open: k };
}

export class SitMeal {
  at: Seat | null = null; t = 0; served = false; private bites = 0; private rest = 0; private say: string | null = null; private stage = 0; private pace = 1;
  /** `line`: what the cook says at this sitting, null for nothing. The key that sat him down, or the stick he walked up with, does not stand him up again */
  /** `pace`: a slice of pie in the middle of a mission is gone in half a minute */
  sit(seat: Seat, line: string | null, pace = 1) { this.pace = pace; this.at = seat; this.t = 0; this.served = false; this.bites = this.stage = this.rest = 0; this.say = line; }
  /** the plate is empty */ get done() { return this.served && this.stage === 2; }
  /** `paid`: called once when the plate comes; false: he has no money, and only sits */
  update(dt: number, moving: boolean, paid: () => boolean, rush = false): MealEvent[] {
    if (!this.at) return []; const out: MealEvent[] = [], was = this.t; this.t += dt * (this.t >= MEAL.plate ? this.pace : 1);
    if (rush) { this.at = null; return [{ kind: 'left' }]; }
    this.rest = moving ? this.rest : this.rest + dt; if (moving && this.rest >= MEAL.hold) { this.at = null; return [{ kind: 'left' }]; }
    const past = (s: number) => was < s && this.t >= s;
    if (past(MEAL.plate) && paid()) { this.served = true; out.push({ kind: 'plate' }); }
    if (past(MEAL.line) && this.say) out.push({ kind: 'line', text: this.say });
    if (this.served) {
      const n = Math.min(BITES, Math.floor(((this.t - MEAL.plate) / (MEAL.end - MEAL.plate)) * BITES)); if (n > this.bites) { out.push({ kind: 'bite', share: (n - this.bites) / BITES }); this.bites = n; }
      const g = this.t >= MEAL.end ? 2 : this.t >= MEAL.half ? 1 : 0; if (g > this.stage) { this.stage = g; out.push({ kind: 'stage', n: g as 1 | 2 }); }
    }
    return out;
  }
}
/** at most one line a sitting, often none; what is said of rain is said before rain */
export function cookLine(lines: readonly string[], o: { roll: number; clouds: boolean; rain: boolean }): string | null {
  const wet = lines.find((l) => /\brain/i.test(l)); if (wet && o.clouds && !o.rain && o.roll < 0.5) return wet; const dry = lines.filter((l) => l !== wet); return o.roll < 0.45 && dry.length ? dry[Math.floor((o.roll / 0.45) * dry.length)] : null;
}
