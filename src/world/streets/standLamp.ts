/** Where the newsstand's lamp hangs, in the stand's own measures (exteriors/props.ts builds it, standLight.ts lights with it). Plain numbers, nothing of three. */
import type { Kit } from '../exteriors/kit';

export const IN_LIGHT = 500, /** the tubes: half their length, height, how far out from the stand's middle */ TUBES = { half: 0.6, y: 2.13, z: 1.17 }, /** the seller's bulb */ BULB = { x: 0.15, y: 1.9, z: 0.93 }, /** the counter's lip keeps the light off what hangs under it */ LIP = { y: 1.05, z: 1.03 };
/** open from 5:00 to 23:00, the sellers' hours (sim) */
export const OPEN = [300, 1380] as const;
/** a glowing tube along s: plain faces that all look at the papers atlas's lamp cell (exteriors/nodes.ts lights that cell itself) */
export function glowTube(k: Kit, s0: number, s1: number, y: number, z: number, r: number, seg: number) {
  k.rgb = [1, 1, 1]; k.uvMap = () => [0.969, 0.531];
  for (let i = 0; i < seg; i++) { const a = (i / seg) * Math.PI * 2, b = ((i + 1) / seg) * Math.PI * 2, m = (a + b) / 2, P = (s: number, t: number): [number, number, number] => [s, y + Math.sin(t) * r, z + Math.cos(t) * r]; k.poly('papers', [P(s0, a), P(s1, a), P(s1, b), P(s0, b)], [0, Math.sin(m), Math.cos(m)]); }
  k.rgb = null; k.uvMap = null;
}
