/** Movements written down as places (lib/choreo.ts). Numbers: docs/refs/movement-keyed.md. Seat moves are in the frame of the seated body: hips over the origin, the road at y 0, the car's floor 5 to 10 cm up at the feet of the drive clip. */
import type { Choreo, HandKey, PoseKey } from './lib/choreo.ts';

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

/** hands resting at a table: the forearms on it. Upper body only, so it is written on a standing body: a table 0.74 m high is 0.23 m over seated hips, 1.11 m here. */
const TABLE = 1.13, TL: HandKey = { at: [0.12, TABLE, 0.36], elbow: [0.8, -0.5, -0.2], turn: 10 }, TR: HandKey = { at: [-0.13, TABLE, 0.34], elbow: [-0.8, -0.5, -0.2], turn: -10 };
/** an old man's hands on his knees: 5 cm over the seat's height, half a metre ahead of the hips */
const KL: HandKey = { at: [0.17, 0.95, 0.36], elbow: [0.8, -0.4, -0.3] }, KR: HandKey = { at: [-0.17, 0.95, 0.36], elbow: [-0.8, -0.4, -0.3] };
const stroke = (t: number, hand: 'l' | 'r' | 'both') => [{ t, type: 'stroke', data: { hand } }];
/** Gestures for dialogue: rest, start, stroke (the event, to be put about 0.45 s before its word), hold, return. */
const GESTURES: Choreo[] = [
  { name: 'g_open_hand', duration: 2.0, mask: 'upper', events: stroke(0.62, 'r'), note: "a small open hand: here's the thing", keys: [
    { t: 0, chest: [0, 0, 0], head: [0, 0, 0], rh: 'hang' }, { t: 0.3, chest: [1, 1, 0], head: [-2, 0, 0], rh: { at: [-0.2, 1.0, 0.24], elbow: [-0.5, -0.8, -0.5], turn: -20 } }, { t: 0.62, chest: [3, 3, 0], head: [5, 2, 2], rh: { at: [-0.25, 1.03, 0.36], elbow: [-0.4, -0.8, -0.5], turn: -70 } },
    { t: 0.76, chest: [3, 3, 0], head: [3, 2, 2], rh: { at: [-0.25, 1.05, 0.35], elbow: [-0.4, -0.8, -0.5], turn: -66 } }, { t: 1.2, chest: [3, 2, 0], head: [2, 1, 1], rh: { at: [-0.25, 1.045, 0.35], elbow: [-0.4, -0.8, -0.5], turn: -66 } }, { t: 2.0, chest: [0, 0, 0], head: [0, 0, 0], rh: 'hang' }] },
  { name: 'g_arms_wide', duration: 2.4, mask: 'upper', events: stroke(0.7, 'both'), note: 'both arms opened wide, a salesman', keys: [
    { t: 0, chest: [0, 0, 0], head: [0, 0, 0], lh: 'hang', rh: 'hang' }, { t: 0.36, chest: [4, 0, 0], head: [2, 0, 0], lh: { at: [0.12, 1.12, 0.3], elbow: [0.6, -0.8, -0.3], turn: 20 }, rh: { at: [-0.12, 1.1, 0.3], elbow: [-0.6, -0.8, -0.3], turn: -20 } }, { t: 0.7, chest: [-5, 0, 0], head: [-3, 0, 0], lh: { at: [0.56, 1.2, 0.3], elbow: [0.4, -0.9, -0.3], turn: 62 }, rh: { at: [-0.55, 1.16, 0.32], elbow: [-0.4, -0.9, -0.3], turn: -62 } },
    { t: 0.86, chest: [-4, 0, 0], head: [-2, 0, 0], lh: { at: [0.54, 1.17, 0.3], elbow: [0.4, -0.9, -0.3], turn: 58 }, rh: { at: [-0.54, 1.14, 0.31], elbow: [-0.4, -0.9, -0.3], turn: -58 } }, { t: 1.4, chest: [-3, 2, 0], head: [0, 2, 0], lh: { at: [0.53, 1.15, 0.3], elbow: [0.4, -0.9, -0.3], turn: 58 }, rh: { at: [-0.52, 1.13, 0.31], elbow: [-0.4, -0.9, -0.3], turn: -58 } }, { t: 2.4, chest: [0, 0, 0], head: [0, 0, 0], lh: 'hang', rh: 'hang' }] },
  { name: 'g_table_rest', duration: 6, loop: true, mask: 'upper', note: 'forearms on the table', keys: [{ t: 0, chest: [12, 0, 0], head: [-8, 0, 0], lh: TL, rh: TR }, { t: 2.6, chest: [13, 2, 1], head: [-8, 4, 0], lh: TL, rh: TR }, { t: 4.4, chest: [11.5, -1, 0], head: [-9, -3, 1], lh: TL, rh: TR }] },
  { name: 'g_table_lift', duration: 1.9, mask: 'upper', events: stroke(0.55, 'r'), note: 'forearms on the table, one hand lifting from the wrist', keys: [
    { t: 0, chest: [12, 0, 0], head: [-8, 0, 0], lh: TL, rh: TR }, { t: 0.28, chest: [12, 0, 0], head: [-10, 0, 0], lh: TL, rh: { at: [-0.14, TABLE + 0.07, 0.34], elbow: [-0.8, -0.5, -0.2], turn: -24 } }, { t: 0.55, chest: [14, 2, 0], head: [-4, 2, 1], lh: TL, rh: { at: [-0.17, TABLE + 0.045, 0.4], elbow: [-0.8, -0.5, -0.2], turn: -58 } },
    { t: 1.0, chest: [13, 1, 0], head: [-7, 1, 0], lh: TL, rh: { at: [-0.17, TABLE + 0.055, 0.39], elbow: [-0.8, -0.5, -0.2], turn: -54 } }, { t: 1.9, chest: [12, 0, 0], head: [-8, 0, 0], lh: TL, rh: TR }] },
  { name: 'g_knees_rest', duration: 7, loop: true, mask: 'upper', note: "an old man's hands on his knees", keys: [{ t: 0, chest: [20, 0, 0], head: [-14, 0, 0], lh: KL, rh: KR }, { t: 3, chest: [21, 1, 1], head: [-14, 5, 0], lh: KL, rh: KR }, { t: 5.2, chest: [19.5, -1, 0], head: [-16, -4, 0], lh: KL, rh: KR }] },
  { name: 'g_knees_point', duration: 2.6, mask: 'upper', events: stroke(0.85, 'r'), note: 'hands on his knees, one lifting to point', keys: [
    { t: 0, chest: [20, 0, 0], head: [-14, 0, 0], lh: KL, rh: KR }, { t: 0.45, chest: [19, 1, 0], head: [-15, -3, 0], lh: KL, rh: { at: [-0.2, 1.08, 0.36], elbow: [-0.6, -0.8, -0.2], turn: -8 } }, { t: 0.85, chest: [17, 4, 0], head: [-14, -8, 0], lh: KL, rh: { at: [-0.24, 1.22, 0.52], elbow: [-0.5, -0.9, -0.1], turn: -4 } },
    { t: 1.05, chest: [17, 4, 0], head: [-13, -8, 0], lh: KL, rh: { at: [-0.24, 1.19, 0.5], elbow: [-0.5, -0.9, -0.1], turn: -4 } }, { t: 1.5, chest: [18, 3, 0], head: [-14, -4, 0], lh: KL, rh: { at: [-0.24, 1.2, 0.5], elbow: [-0.5, -0.9, -0.1], turn: -4 } }, { t: 2.6, chest: [20, 0, 0], head: [-14, 0, 0], lh: KL, rh: KR }] },
  { name: 'g_turn_look_l', duration: 3, mask: 'upper', events: stroke(0.55, 'both'), note: 'head and shoulders to a third person on the left, and back', keys: [{ t: 0, chest: [0, 0, 0], head: [0, 0, 0] }, { t: 0.18, head: [0, 10, 0] }, { t: 0.55, chest: [2, 14, 0], head: [2, 34, -2] }, { t: 1.7, chest: [2, 15, 0], head: [1, 32, -1] }, { t: 1.95, head: [0, 20, 0] }, { t: 3, chest: [0, 0, 0], head: [0, 0, 0] }] },
];

export const KEYED: Choreo[] = [
  ...GESTURES,
  { name: 'car_enter_l', duration: 1.2, step: 0.2, keys: enter(1.2, SEAT), note: 'driver, door on the left' },
  { name: 'car_enter_r', duration: 1.2, step: 0.2, keys: mirror(enter(1.2, SEAT)), note: 'front seat, door on the right' },
  { name: 'car_exit_l', duration: 1.2, step: 0.2, keys: back(enter(1.2, SEAT), 1.2), note: 'out again, left' },
  { name: 'car_exit_r', duration: 1.2, step: 0.2, keys: back(mirror(enter(1.2, SEAT)), 1.2), note: 'out again, right' },
  { name: 'cab_enter_l', duration: 1.6, step: 0.2, keys: enter(1.6, REAR), note: 'rear seat, door on the left' },
  { name: 'cab_enter_r', duration: 1.6, step: 0.2, keys: mirror(enter(1.6, REAR)), note: 'rear seat, door on the right' },
  { name: 'cab_exit_l', duration: 1.5, step: 0.2, keys: back(enter(1.5, REAR), 1.5), note: 'rear seat, out to the left' },
  { name: 'cab_exit_r', duration: 1.5, step: 0.2, keys: back(mirror(enter(1.5, REAR)), 1.5), note: 'rear seat, out to the right' },
];
