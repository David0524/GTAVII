import type { Kit } from '../kit/Kit';
import { Pat, type Mat } from '../kit/materials';
/** a soft grime gradient (Pat.Smoke), heaviest along the far edge of `rise`: skirtings, shelf feet, ceiling edges */
export function grime(k: Kit, at: [number, number, number], along: [number, number, number], rise: [number, number, number], n: [number, number, number]) {
  k.quad(at, along, rise, n, { c: [1, 1, 1], pat: Pat.Smoke, p: Math.hypot(...rise), wear: 0, e: Math.hypot(...along) } as Mat, { glass: true, tess: 99 });
}
