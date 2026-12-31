/**
 * Cars on the parking lots that stand where a house was taken out (tools/vehicles/lots.ts writes their places). A lot is in use only when the
 * city data no longer holds its house. Full through the business day, half empty in the evening, a few left overnight.
 */
import type { VehicleClass } from '../shared/traffic';
import { houseExists } from '../world/goneFronts';
import LOTS from './lotSpots.json';

export interface LotCar { x: number; z: number; yaw: number; vclass: VehicleClass; variant: number }
/** weekday share of spots taken, by the hour */
const FILL: [number, number][] = [[0, 0.22], [6, 0.2], [7.5, 0.45], [9.5, 0.92], [16, 0.92], [18.5, 0.6], [23, 0.35], [24, 0.22]];
export function lotFill(minutes: number): number {
  const h = (((minutes / 60) % 24) + 24) % 24;
  for (let i = 1; i < FILL.length; i++) if (h <= FILL[i][0]) { const [a, x] = FILL[i - 1], [b, y] = FILL[i]; return x + ((y - x) * (h - a)) / (b - a); }
  return FILL[0][1];
}
const CLASSES: [VehicleClass, number][] = [['sedan', 0.42], ['hardtop', 0.25], ['compact', 0.16], ['wagon', 0.17]];
const hash = (a: number, b: number) => { let h = (Math.imul(a, 2246822519) ^ Math.imul(b, 3266489917)) >>> 0; h = Math.imul(h ^ (h >>> 15), 668265263) >>> 0; return (h ^ (h >>> 13)) >>> 0; };
/** nothing comes or goes while the player is this near (m) */
const HOLD = 70;
const held = new Map<number, boolean>();

/** The lot cars within `r` of (x, z) at `minutes` of the day. `exists` tells whether a house still stands (tests). */
export function lotCars(x: number, z: number, r: number, minutes: number, exists: (id: number) => boolean = houseExists): LotCar[] {
  const out: LotCar[] = [], fill = lotFill(minutes);
  for (const lot of LOTS as { house: number; spots: number[][] }[]) {
    const s0 = lot.spots[0];
    if (!s0 || Math.hypot(s0[0] - x, s0[1] - z) > r + 60 || exists(lot.house)) continue;
    lot.spots.forEach(([sx, sz, deg], i) => {
      const d = Math.hypot(sx - x, sz - z), h = hash(lot.house, i + 1), key = lot.house * 256 + i;
      if (d > r) { held.delete(key); return; }
      const was = held.get(key), taken = d < HOLD && was !== undefined ? was : (h & 1023) / 1024 < fill;
      held.set(key, taken);
      if (!taken) return;
      let t = ((h >>> 10) & 1023) / 1024, k = 0; while (k < CLASSES.length - 1 && t >= CLASSES[k][1]) t -= CLASSES[k++][1];
      // parked by an attendant in a hurry: a little off the line, nose in or out
      const off = (n: number) => (((h >>> n) & 15) / 15 - 0.5), across = deg === 90;
      out.push({ x: sx + off(3) * (across ? 0.5 : 0.12), z: sz + off(7) * (across ? 0.12 : 0.5), yaw: (deg * Math.PI) / 180 + ((h >>> 20) & 1) * Math.PI + off(12) * 0.05, vclass: CLASSES[k][0], variant: h >>> 8 });
    });
  }
  return out;
}
