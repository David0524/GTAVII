/** The cars in the parking lot on W 37th (places.ts PARKING), for the renderer of parked cars: docs/patches/garment_lot_cars.patch adds them to its list.
 *  Packed three deep as an attendant packs them; the front row leaves out the place before the open gate by day and is as full as the rest at noon. */
import { PARKING, LOT } from './places';
/** classes of the sim's curb parking (parked.ts), the long wagons at the back */
const KINDS = ['sedan', 'hardtop', 'compact', 'wagon', 'sedan', 'hardtop', 'sedan', 'compact'] as const;
export interface LotCar { x: number; z: number; yaw: number; vclass: string; variant: number }
const mix = (n: number): number => { let h = Math.imul(n + 11, 2246822519) >>> 0; h = Math.imul(h ^ (h >>> 15), 668265263) >>> 0; return (h ^ (h >>> 13)) >>> 0; };
export const LOT_CARS: LotCar[] = PARKING.map((p, i) => { const h = mix(i), j = ((h >>> 8) % 100) / 100 - 0.5; return { x: +(p.x + j * 0.24).toFixed(2), z: +(p.z + (((h >>> 16) % 100) / 100 - 0.5) * 0.3).toFixed(2), yaw: +((h % 5 === 0 ? Math.PI : 0) + j * 0.035).toFixed(4), vclass: KINDS[h % KINDS.length], variant: mix(i + 97) & 0x3fffffff }; });
/** those worth drawing from (x, z), out to r metres */
export function lotCars(x: number, z: number, r: number): LotCar[] { return Math.hypot(x - (LOT.x[0] + LOT.x[1]) / 2, z - (LOT.z[0] + LOT.z[1]) / 2) < r ? LOT_CARS : []; }
