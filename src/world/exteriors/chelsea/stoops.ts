/** The side streets' stoops as solid boxes for the physics, and as the circles the sim's walkers step around (like fifth/standOut.ts). World meters. */
import type { FixedBox } from '../../../physics/Physics';
import { heroBaseY } from '../../heroBase';
import { HERO_BUILDINGS } from '../buildings';
import { STOOPS } from './side';

/** A landing before the door, a ramp along the noses of the drawn steps (as the subway stairs have it: on single steps of 18 cm the player's controller now and then hung at the first),
 *  and the two cheek walls up to the rail's height. Needs the terrain */
export function stoopBoxes(): FixedBox[] {
  return STOOPS.flatMap((s) => { const spec = HERO_BUILDINGS[s.spec]; if (!spec) return []; const oy = heroBaseY(spec), yaw = Math.atan2(-s.tz, s.tx), run = s.land + (s.steps - 1) * s.tread, foot = -0.6, T = 0.15;
    const at = (c: number, d: number, y: number) => ({ x: s.x + s.tx * c - s.tz * d, y: oy + y, z: s.z + s.tz * c + s.tx * d, yaw }), box = (c: number, half: number, d0: number, d1: number, y0: number, y1: number): FixedBox => ({ ...at(c, (d0 + d1) / 2, (y0 + y1) / 2), hx: half, hy: (y1 - y0) / 2, hz: (d1 - d0) / 2 });
    const k = s.rise / s.steps / s.tread, d1 = run + s.tread + 0.35, y1 = s.rise - k * (d1 - s.land), pitch = Math.atan(k), len = Math.hypot(d1 - s.land, s.rise - y1); // from the landing's edge down into the walk
    const ramp: FixedBox = { ...at(0, (s.land + d1) / 2 - Math.sin(pitch) * T, (s.rise + y1) / 2 - Math.cos(pitch) * T), hx: 0.72, hy: T, hz: len / 2, pitch };
    return [box(0, 0.72, -0.1, s.land, foot, s.rise), ramp, ...[-1, 1].flatMap((e) => [box(e * (s.half - 0.1), 0.1, 0, s.land + 0.1, foot, s.rise + 0.92), box(e * (s.half - 0.1), 0.1, s.land + 0.1, run, foot, s.rise * 0.55 + 0.75)])]; });
}
/** two circles a stoop: they cover it to within 15 cm of its corners */
export const STOOP_CIRCLES: { x: number; z: number; r: number }[] = STOOPS.flatMap((s) => { if (!HERO_BUILDINGS[s.spec]) return []; const run = s.land + (s.steps - 1) * s.tread; return [0.35, run - 0.75].map((d) => ({ x: s.x - s.tz * d, z: s.z + s.tx * d, r: 1.0 })); });
/** for people who climb: the foot of the steps on the walk, the middle of the landing before the door (its height too) and the free width between the cheek walls. Needs the terrain */
export function stoopClimbs(): { id: number; foot: [number, number]; landing: [number, number, number]; width: number }[] {
  return STOOPS.flatMap((s) => { const spec = HERO_BUILDINGS[s.spec]; if (!spec) return []; const at = (d: number): [number, number] => [s.x - s.tz * d, s.z + s.tx * d], [x, z] = at(s.land / 2); return [{ id: spec.gameId, foot: at(s.land + s.steps * s.tread + 0.35), landing: [x, heroBaseY(spec) + s.rise, z], width: 1.44 }]; });
}
