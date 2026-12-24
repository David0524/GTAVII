/** a flat roof in the far material (kit.farRoof takes one upward-facing triangle at a time) */
import type { Kit } from '../kit';
import { earclip } from '../mass';

export const FAR_ROOF: [number, number, number] = [0.17, 0.16, 0.15];
export function farFlat(k: Kit, ring: [number, number][], y: number) { for (const tr of earclip(ring)) farTri(k, tr.map((i) => [ring[i][0], y, ring[i][1]] as [number, number, number])); }
export function farTri(k: Kit, q: [number, number, number][]) {
  const up = (q[1][2] - q[0][2]) * (q[2][0] - q[0][0]) - (q[1][0] - q[0][0]) * (q[2][2] - q[0][2]) > 0; k.farRoof(up ? q : [q[0], q[2], q[1]], FAR_ROOF);
}
