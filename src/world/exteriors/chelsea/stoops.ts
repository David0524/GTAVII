/** The side streets' stoops as solid boxes for the physics, and as the circles the sim's walkers step around (like fifth/standOut.ts). World meters. */
import { heroBaseY } from '../../heroBase';
import { HERO_BUILDINGS } from '../buildings';
import { STOOPS } from './side';

export interface SolidBox { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw: number }
/** the steps one on another, as drawn (risers of 18 cm: the player's controller climbs them), and the two cheek walls up to the rail's height. Needs the terrain */
export function stoopBoxes(): SolidBox[] {
  return STOOPS.flatMap((s) => { const spec = HERO_BUILDINGS[s.spec]; if (!spec) return []; const oy = heroBaseY(spec), yaw = Math.atan2(-s.tz, s.tx), run = s.land + (s.steps - 1) * s.tread, foot = -0.6;
    const box = (c: number, half: number, d0: number, d1: number, y0: number, y1: number): SolidBox => { const d = (d0 + d1) / 2; return { x: s.x + s.tx * c - s.tz * d, y: oy + (y0 + y1) / 2, z: s.z + s.tz * c + s.tx * d, hx: half, hy: (y1 - y0) / 2, hz: (d1 - d0) / 2, yaw }; };
    return [...Array.from({ length: s.steps }, (_, i) => box(0, 0.72, -0.1, run - i * s.tread, i ? (s.rise * i) / s.steps : foot, (s.rise * (i + 1)) / s.steps)),
      ...[-1, 1].flatMap((e) => [box(e * (s.half - 0.1), 0.1, 0, s.land + 0.1, foot, s.rise + 0.92), box(e * (s.half - 0.1), 0.1, s.land + 0.1, run, foot, s.rise * 0.55 + 0.75)])]; });
}
/** two circles a stoop: they cover it to within 15 cm of its corners */
export const STOOP_CIRCLES: { x: number; z: number; r: number }[] = STOOPS.flatMap((s) => { const run = s.land + (s.steps - 1) * s.tread; return [0.35, run - 0.75].map((d) => ({ x: s.x - s.tz * d, z: s.z + s.tx * d, r: 1.0 })); });
