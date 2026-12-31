/**
 * Cars standing along the streets just beyond the traffic map: W 21st and W 20th seen down Fifth, Sixth and Seventh, the
 * next blocks west, east and north. The player sees these streets and can't go there; their curbs were bare (oversight,
 * streets' picture of W 20th). Places from public/data/edgeparking.json (tools/pipeline/edgeParking.ts, measured on the
 * drawn road), filled as the map's own side streets are: 70 of 100 by day, 78 at night, no trucks outside working hours.
 * For the picture only: nothing in the sim asks about them.
 */
import { CLASSES, KERB_FROM_SLOT, bumpersApart, hash, type ParkedCar } from './parked';
import type { VehicleClass } from '../shared/traffic';

interface Place { x: number; z: number; yaw: number; side: 1 | -1; kx: number; kz: number; h: number; vclass: VehicleClass; variant: number; len: number; wid: number; /** the next place back in the row, if the two together are too long for it */ tight: Place | null }
type Variety = (vclass: VehicleClass, variant: number, neighbours: readonly (readonly [VehicleClass, number])[]) => number;
const CELL = 80;

export class EdgeParking {
  private cells = new Map<number, Place[]>(); count = 0;
  constructor(private rows: readonly number[][], private variety: Variety | null = null) { this.fill(); }
  setVariety(v: Variety | null) { this.variety = v; this.fill(); }
  private fill() {
    this.cells.clear(); this.count = 0;
    this.rows.forEach(([x0, z0, x1, z1, n, kx, kz, left], r) => {
      let prev: Place | null = null; const yaw = left ? Math.atan2(kz, -kx) : Math.atan2(-kz, kx); // (the curb on their right: forward = (-sin yaw, -cos yaw), right = (cos yaw, -sin yaw))
      for (let i = 0; i < n; i++) {
        const f = n > 1 ? i / (n - 1) : 0, h = hash(r * 977 + i, 40503); let q = (h % 10000) / 10000, c = 0; for (; c < CLASSES.length - 1; c++) { if (q < CLASSES[c][1]) break; q -= CLASSES[c][1]; }
        const [vclass, , len, wid] = CLASSES[c], raw = hash(h, 31) & 0x3fffffff, variant = this.variety ? this.variety(vclass, raw, prev ? [[prev.vclass, prev.variant]] : []) : raw;
        const p: Place = { x: x0 + (x1 - x0) * f, z: z0 + (z1 - z0) * f, yaw, side: left ? -1 : 1, kx, kz, h, vclass, variant, len, wid, tight: prev && !bumpersApart(prev.len, len, 6.3) ? prev : null }, k = Math.floor(p.x / CELL) * 4096 + Math.floor(p.z / CELL);
        let l = this.cells.get(k); if (!l) this.cells.set(k, l = []); l.push(p); prev = p; this.count++;
      }
    });
  }
  /** onto `out`: the ones within r of (x, z), at this minute of this day */
  near(x: number, z: number, r: number, minute: number, dow: number, out: ParkedCar[]) {
    const here = (p: Place): boolean => hash(p.h, dow + 11) % 100 < (night ? 78 : 70) && !(night && (p.vclass === 'box_truck' || p.vclass === 'step_van')) && !(p.tight && here(p.tight));
    const night = minute < 6 * 60 || minute >= 19 * 60;
    for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) for (const p of this.cells.get(i * 4096 + j) ?? []) {
      if ((p.x - x) ** 2 + (p.z - z) ** 2 > r * r || !here(p)) continue;
      const dIn = Math.max(0, p.wid / 2 - 1); // (a wide one stands farther out, as on the map's own curbs)
      out.push({ x: p.x - p.kx * dIn, z: p.z - p.kz * dIn, yaw: p.yaw, vclass: p.vclass, variant: p.variant, len: p.len, wid: p.wid, lane: -1, s: 0, side: p.side, stand: false, loading: false, kerbX: p.kx, kerbZ: p.kz, kerbOff: KERB_FROM_SLOT + dIn });
    }
  }
}
