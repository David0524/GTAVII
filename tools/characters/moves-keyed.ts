/** Movements written down as places (lib/choreo.ts). Numbers: docs/refs/movement-keyed.md. Seat moves are in the frame of the seated body: hips over the origin, the road at y 0, the car's floor 5 to 10 cm up at the feet of the drive clip. */
import type { Choreo, PoseKey } from './lib/choreo.ts';

/** the seated end pose of the drive clip: hips 0.51 m over the road and 0.28 m behind the root, hands on the wheel */
const SEAT: Omit<PoseKey, 't'> = { hips: [0, -0.375, -0.28], hipTurn: [-8, 0, 0], chest: [4, 0, 0], head: [2, 0, 0], l: { at: [0.19, 0.12], up: 0.02, yaw: 4 }, r: { at: [-0.2, 0.12], up: 0.02, yaw: -4 }, lh: { at: [0.14, 0.84, 0.04], elbow: [0.6, -0.8, -0.3] }, rh: { at: [-0.13, 0.82, 0.05], elbow: [-0.6, -0.8, -0.3] } };
/** as seated on a back seat: nothing to hold, hands on the thighs */
const REAR: Omit<PoseKey, 't'> = { ...SEAT, lh: { at: [0.13, 0.66, 0.0], elbow: [0.7, -0.5, -0.5] }, rh: { at: [-0.13, 0.66, 0.0], elbow: [-0.7, -0.5, -0.5] } };

/**
 * In through a door on the body's left: the near foot swings in over the sill while the weight is on the other, the hips turn and drop back onto
 * the seat, the head ducks under the roof last of all, then the outside foot follows. One hand on the roof edge or door, the other to the wheel.
 */
const enter = (T: number, seat: Omit<PoseKey, 't'>): PoseKey[] => [
  { t: 0, hips: [0.62, 0, 0.02], hipTurn: [0, 0, 0], chest: [0, 0, 0], head: [0, 0, 0], l: { at: [0.74, 0], yaw: 10 }, r: { at: [0.5, 0.02], yaw: -6 }, lh: 'hang', rh: 'hang' },
  { t: 0.14 * T, hips: [0.68, -0.015, 0.02], hipTurn: [2, -8, -4], chest: [4, -8, 4], head: [12, -18, 0], r: { at: [0.5, 0.02], yaw: -6 }, lh: { at: [0.62, 1.18, 0.34], elbow: [0.7, -0.7, -0.2] } },
  { t: 0.42 * T, hips: [0.5, -0.12, -0.08], hipTurn: [14, 6, 6], chest: [24, -6, 12], head: [16, -14, 8], r: { at: [-0.12, 0.2], up: 0.09, yaw: -4 }, rh: { at: [0.02, 0.92, 0.12], elbow: [-0.6, -0.7, -0.4] } },
  { t: 0.62 * T, hips: [0.18, -0.33, -0.24], hipTurn: [4, 14, 6], chest: [26, -8, 8], head: [18, -10, 4], l: { at: [0.74, 0], yaw: 10 }, r: { at: [-0.16, 0.16], up: 0.03, yaw: -4 }, lh: { at: [0.56, 1.1, 0.26], elbow: [0.7, -0.7, -0.2] } },
  { t: 0.78 * T, hips: [0.03, -0.375, -0.28], hipTurn: [-6, 10, 2], chest: [12, -4, 3], head: [8, -4, 0] },
  { ...seat, t: T },
];
const back = (keys: PoseKey[], T: number): PoseKey[] => keys.map((k) => ({ ...k, t: +(T - k.t).toFixed(4) })).reverse();
const mirror = (keys: PoseKey[]): PoseKey[] => keys.map((k) => {
  const f = (x?: PoseKey['l']) => x && { ...x, at: [-x.at[0], x.at[1]] as [number, number], yaw: x.yaw === undefined ? undefined : -x.yaw }, h = (x?: PoseKey['lh']): PoseKey['lh'] => (x === undefined || x === 'hang' ? x : { at: [-x.at[0], x.at[1], x.at[2]], elbow: x.elbow && [-x.elbow[0], x.elbow[1], x.elbow[2]], turn: x.turn && -x.turn }), a = (v?: [number, number, number]) => v && [v[0], -v[1], -v[2]] as [number, number, number];
  const o: PoseKey = { t: k.t, hips: k.hips && [-k.hips[0], k.hips[1], k.hips[2]], hipTurn: a(k.hipTurn), chest: a(k.chest), head: a(k.head), l: f(k.r), r: f(k.l), lh: h(k.rh), rh: h(k.lh) };
  for (const n of Object.keys(o) as (keyof PoseKey)[]) if (o[n] === undefined) delete o[n]; return o;
});

export const KEYED: Choreo[] = [
  { name: 'car_enter_l', duration: 1.2, step: 0.2, keys: enter(1.2, SEAT), note: 'driver, door on the left' },
  { name: 'car_enter_r', duration: 1.2, step: 0.2, keys: mirror(enter(1.2, SEAT)), note: 'front seat, door on the right' },
  { name: 'car_exit_l', duration: 1.2, step: 0.2, keys: back(enter(1.2, SEAT), 1.2), note: 'out again, left' },
  { name: 'car_exit_r', duration: 1.2, step: 0.2, keys: back(mirror(enter(1.2, SEAT)), 1.2), note: 'out again, right' },
  { name: 'cab_enter_l', duration: 1.6, step: 0.2, keys: enter(1.6, REAR), note: 'rear seat, door on the left' },
  { name: 'cab_enter_r', duration: 1.6, step: 0.2, keys: mirror(enter(1.6, REAR)), note: 'rear seat, door on the right' },
  { name: 'cab_exit_l', duration: 1.5, step: 0.2, keys: back(enter(1.5, REAR), 1.5), note: 'rear seat, out to the left' },
  { name: 'cab_exit_r', duration: 1.5, step: 0.2, keys: back(mirror(enter(1.5, REAR)), 1.5), note: 'rear seat, out to the right' },
];
