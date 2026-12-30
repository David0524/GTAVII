/** The cars in the parking lot on W 37th (places.ts PARKING), for the renderer of parked cars: docs/patches/garment_lot_cars.patch adds them to its list.
 *  Packed four deep, as an attendant packs them. */
import { PARKING, LOT } from './places';
import { LOTS, LOT_ROWS } from './lots';
/** classes of the sim's curb parking (parked.ts), the long wagons at the back */
const KINDS = ['sedan', 'hardtop', 'compact', 'wagon', 'sedan', 'hardtop', 'sedan', 'compact'] as const;
export interface LotCar { x: number; z: number; yaw: number; vclass: string; variant: number }
const mix = (n: number): number => { let h = Math.imul(n + 11, 2246822519) >>> 0; h = Math.imul(h ^ (h >>> 15), 668265263) >>> 0; return (h ^ (h >>> 13)) >>> 0; };
export const LOT_CARS: LotCar[] = [...PARKING, ...LOT_ROWS].map((p, i) => { const h = mix(i), j = ((h >>> 8) % 100) / 100 - 0.5; return { x: +(p.x + j * 0.16).toFixed(2), z: +(p.z + (((h >>> 16) % 100) / 100 - 0.5) * 0.34).toFixed(2), yaw: +((h % 5 === 0 ? Math.PI : 0) + (((h >>> 4) % 100) / 100 - 0.5) * 0.09).toFixed(4), vclass: KINDS[h % KINDS.length], variant: mix(i + 97) & 0x3fffffff }; });
/** the lots as boxes: the first cars of LOT_CARS belong to the first */
const BOXES = [{ x: [LOT.x[0], LOT.x[1]], z: (LOT.z[0] + LOT.z[1]) / 2 }, ...LOTS.map((l) => ({ x: [l.x[1], l.x[0]], z: (l.z + l.back) / 2 }))].map((b) => ({ x: (b.x[0] + b.x[1]) / 2, z: b.z, cars: LOT_CARS.filter((c) => c.x > b.x[0] && c.x < b.x[1] && Math.abs(c.z - b.z) < 16) }));
/** those worth drawing from (x, z), out to r metres */
export function lotCars(x: number, z: number, r: number): LotCar[] { return BOXES.flatMap((b) => (Math.hypot(x - b.x, z - b.z) < r ? b.cars : [])); }
