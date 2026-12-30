/** Movements written down as places (lib/choreo.ts). Numbers: docs/refs/movement-keyed.md. Seat moves are in the frame of the seated body: hips over the origin, the road at y 0, the car's floor 0.31 m up, so that legs reach ahead, not down (seat to heel 0.2 to 0.26 m in these cars). */
import type { Choreo, HandKey, PoseKey } from './lib/choreo.ts';

/** the seated end pose of the drive clip: hips 0.51 m over the road and 0.28 m behind the root, hands on the wheel */
const SEAT: Omit<PoseKey, 't'> = { hips: [0, -0.375, -0.28], hipTurn: [-8, 0, 0], chest: [4, 0, 0], head: [2, 0, 0], l: { at: [0.17, 0.38], up: 0.31, yaw: 6, pitch: -28 }, r: { at: [-0.16, 0.4], up: 0.31, yaw: -6, pitch: -28 }, lh: { at: [0.14, 0.84, 0.04], elbow: [0.6, -0.8, -0.3] }, rh: { at: [-0.13, 0.82, 0.05], elbow: [-0.6, -0.8, -0.3] } };
/** as seated on a back seat: nothing to hold, hands on the thighs */
const REAR: Omit<PoseKey, 't'> = { ...SEAT, l: { at: [0.17, 0.24], up: 0.31, yaw: 6, pitch: -8 }, r: { at: [-0.17, 0.24], up: 0.31, yaw: -6, pitch: -8 }, lh: { at: [0.13, 0.66, 0.0], elbow: [0.7, -0.5, -0.5] }, rh: { at: [-0.13, 0.66, 0.0], elbow: [-0.7, -0.5, -0.5] } };

/**
 * Into the driver's seat from the street, the door opened and shut by hand (engine/CarDoor.ts moves the door at the same times: opens at 0.3 s, shuts from 1.4).
 * He stands behind the handle, clear of the door's swing (hinge 0.27 m ahead of the root and 0.62 out, door 1.05 m long), facing the car.
 */
const DRIVER_IN: PoseKey[] = [
  { t: 0, hips: [1.04, -0.005, -0.7], hipTurn: [0, -88, 0], chest: [2, 0, 0], head: [6, 6, 0], l: { at: [1.12, -0.57], yaw: -78 }, r: { at: [0.92, -0.8], yaw: -96 }, lh: 'hang', rh: 'hang' },
  { t: 0.24, hips: [1.0, -0.025, -0.68], hipTurn: [3, -86, 0], chest: [8, -6, 2], head: [14, 8, 0], lh: { at: [0.73, 0.84, -0.66], elbow: [0.4, -0.9, 0.1] } },
  { t: 0.36, l: { at: [1.12, -0.57], yaw: -78 }, lh: { at: [0.8, 0.85, -0.66], elbow: [0.4, -0.9, 0.1] } },
  { t: 0.52, hips: [1.05, -0.02, -0.62], hipTurn: [2, -74, 0], chest: [4, 8, 0], head: [10, -4, 0], lh: { at: [1.16, 0.92, -0.5], elbow: [0.7, -0.7, -0.1] } },
  { t: 0.62, l: { at: [1.0, -0.34], yaw: -34 }, r: { at: [0.92, -0.8], yaw: -96 }, rh: 'hang' },
  { t: 0.76, hips: [0.93, -0.05, -0.5], hipTurn: [6, -44, 2], chest: [12, -6, 6], head: [14, -10, 4], lh: { at: [1.2, 1.06, -0.16], elbow: [0.7, -0.7, -0.2] } },
  { t: 1.04, hips: [0.56, -0.16, -0.38], hipTurn: [12, -16, 8], chest: [27, -8, 12], head: [18, -10, 8], r: { at: [0.06, 0.12], up: 0.35, yaw: -8 }, rh: { at: [0.06, 0.92, 0.12], elbow: [-0.6, -0.7, -0.4] } },
  { t: 1.18, l: { at: [1.0, -0.34], yaw: -30 }, lh: { at: [1.06, 1.05, -0.08], elbow: [0.7, -0.7, -0.2] } },
  { t: 1.26, hips: [0.22, -0.32, -0.31], hipTurn: [6, 4, 6], chest: [25, -6, 7], head: [16, -8, 4], r: { at: [-0.06, 0.26], up: 0.32, yaw: -6, pitch: -14 } },
  { t: 1.44, hips: [0.03, -0.375, -0.28], hipTurn: [-5, 8, 1], chest: [10, 8, -8], head: [6, 14, -2], r: { at: [-0.16, 0.4], up: 0.31, yaw: -6, pitch: -28 }, lh: { at: [0.72, 0.86, 0.0], elbow: [0.6, -0.8, -0.2] }, rh: { at: [-0.1, 0.84, 0.06], elbow: [-0.6, -0.8, -0.3] } },
  { t: 1.56, l: { at: [0.17, 0.38], up: 0.31, yaw: 6, pitch: -28 } },
  { t: 1.72, hips: [0, -0.375, -0.28], hipTurn: [-8, 2, 0], chest: [6, 5, -4], head: [4, 4, 0], lh: { at: [0.46, 0.82, -0.06], elbow: [0.6, -0.8, -0.3] } },
  { ...SEAT, t: 1.95 },
];
/** Out again: the latch, the door pushed, the near foot down first, up and out over it with the head low, the door sent shut with the hand. Ends where DRIVER_IN begins, turned away from the car. */
const DRIVER_OUT: PoseKey[] = [
  { ...SEAT, t: 0 },
  { t: 0.16, hips: [0, -0.375, -0.28], hipTurn: [-6, 4, 0], chest: [6, 10, -4], head: [8, 22, 0], l: { at: [0.17, 0.38], up: 0.31, yaw: 6, pitch: -28 }, r: { at: [-0.16, 0.4], up: 0.31, yaw: -6, pitch: -28 }, lh: { at: [0.52, 0.8, -0.04], elbow: [0.6, -0.8, -0.3] }, rh: { at: [-0.13, 0.82, 0.05], elbow: [-0.6, -0.8, -0.3] } },
  { t: 0.42, hips: [0.08, -0.37, -0.29], hipTurn: [0, 30, -2], chest: [16, 10, -8], head: [8, 18, 0], lh: { at: [0.86, 0.92, 0.02], elbow: [0.6, -0.8, -0.3] } },
  { t: 0.58, l: { at: [0.86, -0.26], yaw: 48 }, r: { at: [-0.12, 0.34], up: 0.31, yaw: 0, pitch: -16 } },
  { t: 0.74, hips: [0.44, -0.24, -0.33], hipTurn: [12, 40, -6], chest: [30, 6, -8], head: [6, 8, 0], lh: { at: [1.04, 1.02, -0.02], elbow: [0.6, -0.8, -0.3] }, rh: { at: [0.1, 0.76, -0.2], elbow: [-0.6, -0.6, -0.6] } },
  { t: 0.96, hips: [0.8, -0.07, -0.42], hipTurn: [6, 50, 0], chest: [16, 2, -2], head: [2, 4, 0], lh: { at: [1.2, 1.06, -0.1], elbow: [0.6, -0.8, -0.3] } },
  { t: 1.06, l: { at: [0.86, -0.26], yaw: 48 }, r: { at: [0.9, -0.54], yaw: 50 } },
  { t: 1.2, hips: [0.95, -0.02, -0.53], hipTurn: [2, 58, 0], chest: [4, -6, 0], head: [2, -10, 0], lh: { at: [1.3, 1.0, -0.3], elbow: [0.6, -0.8, -0.3] }, rh: 'hang' },
  { t: 1.36, l: { at: [1.09, -0.63], yaw: 62 } },
  { t: 1.45, hips: [1.04, -0.005, -0.7], hipTurn: [0, 60, 0], chest: [0, 0, 0], head: [0, 0, 0], l: { at: [1.09, -0.63], yaw: 66 }, r: { at: [0.96, -0.79], yaw: 52 }, lh: 'hang', rh: 'hang' },
];
const mirror = (keys: PoseKey[]): PoseKey[] => keys.map((k) => {
  const f = (x?: PoseKey['l']) => x && { ...x, at: [-x.at[0], x.at[1]] as [number, number], yaw: x.yaw === undefined ? undefined : -x.yaw }, h = (x?: PoseKey['lh']): PoseKey['lh'] => (x === undefined || x === 'hang' ? x : { at: [-x.at[0], x.at[1], x.at[2]], elbow: x.elbow && [-x.elbow[0], x.elbow[1], x.elbow[2]], turn: x.turn && -x.turn }), a = (v?: [number, number, number]) => v && [v[0], -v[1], -v[2]] as [number, number, number];
  const o: PoseKey = { t: k.t, hips: k.hips && [-k.hips[0], k.hips[1], k.hips[2]], hipTurn: a(k.hipTurn), chest: a(k.chest), head: a(k.head), l: f(k.r), r: f(k.l), lh: h(k.rh), rh: h(k.lh) };
  for (const n of Object.keys(o) as (keyof PoseKey)[]) if (o[n] === undefined) delete o[n]; return o;
});

/** hands resting at a table: the forearms on it. Upper body only, so it is written on a standing body: a table 0.74 m high is 0.23 m over seated hips, 1.11 m here. */
const TABLE = 1.13, TL: HandKey = { at: [0.12, TABLE, 0.36], elbow: [0.8, -0.5, -0.2], turn: 10 }, TR: HandKey = { at: [-0.13, TABLE, 0.34], elbow: [-0.8, -0.5, -0.2], turn: -10 };
/** an old man's hands on his knees: 5 cm over the seat's height, half a metre ahead of the hips */
const KL: HandKey = { at: [0.17, 0.95, 0.36], elbow: [0.8, -0.4, -0.3] }, KR: HandKey = { at: [-0.17, 0.95, 0.36], elbow: [-0.8, -0.4, -0.3] };
/** on the way into the trouser pockets, in them, and the thumb on a medal under the shirt, at the breastbone */
const PL0: HandKey = { at: [0.27, 0.98, 0.05], elbow: [0.8, -0.2, -0.6], turn: 0 }, PR0: HandKey = { at: [-0.27, 0.98, 0.05], elbow: [-0.8, -0.2, -0.6], turn: 0 }, PL: HandKey = { at: [0.225, 0.89, 0.07], elbow: [0.8, -0.2, -0.6], turn: 10 }, PR: HandKey = { at: [-0.225, 0.89, 0.07], elbow: [-0.8, -0.2, -0.6], turn: -10 };
const MEDAL: HandKey = { at: [-0.045, 1.225, 0.2], elbow: [-0.45, -0.95, -0.15], turn: 20 };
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
  { name: 'g_turn_look_r', duration: 3, mask: 'upper', events: stroke(0.55, 'both'), note: 'head and shoulders to a third person on the right, and back', keys: [{ t: 0, chest: [0, 0, 0], head: [0, 0, 0] }, { t: 0.18, head: [0, -10, 0] }, { t: 0.55, chest: [2, -14, 0], head: [2, -34, 2] }, { t: 1.7, chest: [2, -15, 0], head: [1, -32, 1] }, { t: 1.95, head: [0, -20, 0] }, { t: 3, chest: [0, 0, 0], head: [0, 0, 0] }] },
  // folded: the left forearm over, its hand on the right upper arm, the right hand tucked under; a breath and one small nod
  { name: 'g_arms_folded', duration: 5, loop: true, mask: 'upper', note: 'listening with the arms folded', keys: [
    { t: 0, chest: [-3, 0, 0], head: [2, 3, 0], lh: { at: [-0.11, 1.2, 0.27], elbow: [0.75, -0.7, 0.05], turn: 40 }, rh: { at: [0.12, 1.16, 0.2], elbow: [-0.75, -0.7, 0.05], turn: -20 } }, { t: 1.4, chest: [-4, 1, 0], head: [1, 5, 3], lh: { at: [-0.11, 1.206, 0.275], elbow: [0.75, -0.7, 0.05], turn: 40 }, rh: { at: [0.12, 1.166, 0.205], elbow: [-0.75, -0.7, 0.05], turn: -20 } }, { t: 2.3, head: [1, 5, 3] }, { t: 2.55, head: [8, 4, 2] }, { t: 2.85, head: [1, 4, 2] },
    { t: 3.6, chest: [-3, -1, 0], head: [2, 0, -1], lh: { at: [-0.11, 1.2, 0.27], elbow: [0.75, -0.7, 0.05], turn: 40 }, rh: { at: [0.12, 1.16, 0.2], elbow: [-0.75, -0.7, 0.05], turn: -20 } }] },
  /*
   * Teddy at the Flatiron's prow, waiting (the opening's shots 2 to 4, and the corner after it): hands in the pockets, the weight on one hip, a long look down the avenue, the weight over,
   * and the right thumb turning the medal through the shirt. The trunk's own small living movement is a filmed man's, standing (`live`).
   */
  { name: 'wait_corner', duration: 17, fps: 15, live: 'm-idle-neutral-01', note: 'waiting: pockets, weight, a look down the avenue, the medal', keys: [
    { t: 0, hips: [0, -0.004, 0], hipTurn: [0, 0, 0], chest: [0, 0, 0], head: [0, 0, 0], l: { at: [0.1, 0.0], yaw: 9 }, r: { at: [-0.11, 0.0], yaw: -11 }, lh: 'hang', rh: 'hang' },
    { t: 0.5, hips: [0.02, -0.006, 0], hipTurn: [0, 2, -1], chest: [1, 0, 1], head: [5, 0, 0], lh: PL0, rh: PR0 }, { t: 0.95, hips: [0.02, -0.008, 0], chest: [-1, 0, 2], head: [2, 0, 0], lh: PL, rh: PR },
    { t: 1.8, hips: [-0.045, -0.012, 0], hipTurn: [0, -5, 4], chest: [-2, 3, -4], head: [0, 4, 1] }, { t: 4.3, hips: [-0.05, -0.012, 0], hipTurn: [0, -5, 4], chest: [-1, 2, -4], head: [2, -3, 1] },
    { t: 4.75, chest: [-1, 4, -4], head: [1, 16, 0] }, { t: 5.3, hips: [-0.042, -0.01, 0.008], hipTurn: [0, 1, 3], chest: [2, 13, -3], head: [0, 40, -2] }, { t: 6.6, hips: [-0.038, -0.01, 0.014], hipTurn: [0, 2, 3], chest: [4, 15, -3], head: [-3, 44, -3] }, { t: 7.7, chest: [3, 14, -3], head: [-1, 36, -2] },
    { t: 8.5, hips: [-0.04, -0.01, 0.0], hipTurn: [0, -2, 3], chest: [0, 2, -3], head: [5, 4, 0] }, { t: 9.2, hips: [-0.03, -0.01, 0], hipTurn: [0, 0, 2], chest: [1, 0, -2], head: [7, 0, 0] },
    { t: 10.0, hips: [0.045, -0.012, 0], hipTurn: [0, 4, -4], chest: [-1, -3, 4], head: [3, -4, -1], lh: PL, rh: PR }, { t: 10.5, chest: [0, -2, 3], head: [6, -3, -1], rh: { at: [-0.26, 1.02, 0.12], elbow: [-0.8, -0.4, -0.5], turn: 0 } },
    { t: 11.2, chest: [1, 0, 3], head: [12, -2, -1], rh: MEDAL }, { t: 11.6, rh: { ...MEDAL, at: [-0.041, 1.233, 0.2] } }, { t: 12.0, head: [9, -4, -1], rh: { ...MEDAL, at: [-0.049, 1.221, 0.2] } }, { t: 12.45, rh: { ...MEDAL, at: [-0.04, 1.232, 0.2] } }, { t: 12.9, chest: [0, -1, 3], head: [0, -10, 0], rh: { ...MEDAL, at: [-0.048, 1.223, 0.2] } }, { t: 13.7, hips: [0.048, -0.012, 0], hipTurn: [0, 4, -4], head: [-1, -13, 0], rh: MEDAL },
    { t: 14.4, chest: [1, 0, 3], head: [4, -6, 0], rh: { at: [-0.27, 1.0, 0.1], elbow: [-0.8, -0.4, -0.5], turn: 0 } }, { t: 14.9, head: [3, -3, 0], rh: PR }, { t: 17, hips: [0.045, -0.011, 0], hipTurn: [0, 4, -4], chest: [-1, -2, 4], head: [1, 0, 0], l: { at: [0.1, 0.0], yaw: 9 }, r: { at: [-0.11, 0.0], yaw: -11 }, lh: PL, rh: PR }] },
  // hands go into the trouser pockets, then the weight goes over from the left leg to the right, the free knee easing
  { name: 'g_shift_pockets', duration: 3, note: 'hands into the pockets, the weight from one leg to the other', events: [{ t: 1.35, type: 'stroke', data: { hand: 'both' } }], keys: [
    { t: 0, hips: [0, -0.004, 0], hipTurn: [0, 0, 0], chest: [0, 0, 0], head: [0, 0, 0], l: { at: [0.1, 0.0], yaw: 9 }, r: { at: [-0.11, 0.0], yaw: -11 }, lh: 'hang', rh: 'hang' }, { t: 0.4, hips: [0.03, -0.008, 0], hipTurn: [0, 2, -2], chest: [1, 0, 2], head: [4, 0, 0], lh: { at: [0.27, 0.98, 0.05], elbow: [0.8, -0.2, -0.6], turn: 0 }, rh: { at: [-0.27, 0.98, 0.05], elbow: [-0.8, -0.2, -0.6], turn: 0 } },
    { t: 0.75, hips: [0.035, -0.01, 0], hipTurn: [0, 3, -3], chest: [-1, 0, 3], head: [1, 0, -1], lh: { at: [0.225, 0.89, 0.07], elbow: [0.8, -0.2, -0.6], turn: 10 }, rh: { at: [-0.225, 0.89, 0.07], elbow: [-0.8, -0.2, -0.6], turn: -10 } }, { t: 1.35, hips: [-0.045, -0.012, 0.0], hipTurn: [0, -5, 4], chest: [-2, 4, -4], head: [-2, 6, 1], r: { at: [-0.11, 0.0], yaw: -11 }, l: { at: [0.1, 0.0], yaw: 9 } },
    { t: 2.1, hips: [-0.05, -0.012, 0.0], hipTurn: [0, -5, 4], chest: [-2, 4, -4], head: [-1, 4, 1] }, { t: 3, hips: [-0.045, -0.011, 0.0], hipTurn: [0, -4, 4], chest: [-2, 3, -4], head: [0, 0, 1], l: { at: [0.1, 0.0], yaw: 9 }, r: { at: [-0.11, 0.0], yaw: -11 }, lh: { at: [0.225, 0.89, 0.07], elbow: [0.8, -0.2, -0.6], turn: 10 }, rh: { at: [-0.225, 0.89, 0.07], elbow: [-0.8, -0.2, -0.6], turn: -10 } }] },
];

/** The back seat of a cab, by the same way of getting in and out: nothing to steer by, so the trunk goes in almost level (60 to 80 degrees in the reference) and the hands end on the thighs. */
const rear = (keys: PoseKey[], T: number): PoseKey[] => {
  const T0 = keys[keys.length - 1].t; return keys.map((k) => {
    const deep = k.chest && k.chest[0] > 20 ? 1 : 0, sat = !!k.hips && k.hips[1] < -0.36, o: PoseKey = { ...k, t: +((k.t * T) / T0).toFixed(3) };
    if (deep) { o.chest = [k.chest![0] + 16, k.chest![1], k.chest![2]]; o.hipTurn = [(k.hipTurn?.[0] ?? 0) + 10, k.hipTurn?.[1] ?? 0, k.hipTurn?.[2] ?? 0]; }
    if (sat && k.rh) o.rh = REAR.rh; for (const f of ['l', 'r'] as const) { const q = k[f]; if (q && (q.up ?? 0) > 0.2 && q.at[1] > 0.24) o[f] = { ...q, at: [q.at[0], 0.24], pitch: -8 }; } if (k.t === (sat && k.lh ? k.t : -1) && k.lh !== 'hang' && k.lh && k.lh.at[0] < 0.3) o.lh = REAR.lh; return o;
  });
};
/**
 * Reloading a revolver, on a standing body (docs/refs/movement-keyed.md, section 8: at belt height, head bowed to the hands, elbows in, the head up again before the gun).
 * The gun stays in the right hand, where the game hangs it, and the left does the work. Pieces for loose rounds (open, two rounds at a time as often as needed, close)
 * and one whole with a speedloader, 4 s.
 */
const EB: [number, number, number] = [0.55, -0.8, -0.35], ER: [number, number, number] = [-0.55, -0.8, -0.35];
const READY: HandKey = { at: [-0.13, 1.16, 0.33], elbow: ER, turn: 0 }, OPENED: HandKey = { at: [-0.06, 1.06, 0.29], elbow: ER, turn: -25 }, POCKET: HandKey = { at: [0.22, 0.89, -0.03], elbow: [0.6, -0.2, -0.8] }, FEED: HandKey = { at: [0.03, 1.13, 0.31], elbow: EB, turn: 25 };
const opening: PoseKey[] = [
  { t: 0, chest: [0, 0, 0], head: [0, 0, 0], rh: READY, lh: 'hang' }, { t: 0.35, chest: [5, 4, 0], head: [18, 2, 0], rh: { at: [-0.05, 1.09, 0.3], elbow: ER, turn: 5 }, lh: { at: [0.07, 1.06, 0.31], elbow: EB, turn: 10 } },
  { t: 0.58, rh: { at: [-0.05, 1.1, 0.3], elbow: ER, turn: 10 }, lh: { at: [0.02, 1.09, 0.32], elbow: EB, turn: 30 } }, { t: 0.84, chest: [4, 3, 0], head: [22, 2, 0], rh: { at: [-0.05, 1.15, 0.28], elbow: ER, turn: 45 }, lh: { at: [0.03, 1.24, 0.3], elbow: EB, turn: 40 } },
  { t: 0.95, rh: { at: [-0.05, 1.145, 0.28], elbow: ER, turn: 45 }, lh: { at: [0.0, 1.17, 0.29], elbow: EB, turn: 40 } }, { t: 1.08, rh: { at: [-0.05, 1.14, 0.285], elbow: ER, turn: 40 }, lh: { at: [0.02, 1.19, 0.29], elbow: EB, turn: 35 } },
  { t: 1.45, chest: [6, 5, 3], head: [22, 0, 0], rh: OPENED, lh: POCKET },
];
const shutting = (t: number): PoseKey[] => [
  { t: t + 0.3, chest: [5, 3, 0], head: [20, 2, 0], rh: { at: [-0.05, 1.09, 0.3], elbow: ER, turn: 0 }, lh: { at: [0.05, 1.08, 0.31], elbow: EB, turn: 10 } }, { t: t + 0.42, head: [12, 1, 0], rh: { at: [-0.06, 1.1, 0.3], elbow: ER, turn: 5 }, lh: { at: [0.0, 1.1, 0.31], elbow: EB, turn: 20 } },
  { t: t + 0.95, chest: [0, 0, 0], head: [0, 0, 0], rh: READY, lh: 'hang' }];
const RELOADS: Choreo[] = [
  { name: 'reload_open', duration: 1.45, mask: 'upper', events: [{ t: 0.55, type: 'reload', data: { step: 'open' } }, { t: 0.95, type: 'reload', data: { step: 'eject' } }], note: 'cylinder out, muzzle up, the cases struck out, the hand to the pocket', keys: opening },
  { name: 'reload_rounds', duration: 1.7, loop: true, mask: 'upper', events: [{ t: 0.72, type: 'reload', data: { step: 'round' } }, { t: 1.08, type: 'reload', data: { step: 'round' } }], note: 'two loose rounds from the pocket into the cylinder; again until it is full', keys: [
    { t: 0, chest: [6, 5, 3], head: [22, 0, 0], rh: OPENED, lh: POCKET }, { t: 0.16, lh: { at: [0.22, 0.9, -0.02], elbow: [0.6, -0.2, -0.8] } }, { t: 0.55, chest: [6, 2, 0], head: [25, 3, 0], lh: FEED }, { t: 0.72, lh: { at: [0.0, 1.1, 0.31], elbow: EB, turn: 30 } },
    { t: 0.9, rh: { at: [-0.055, 1.065, 0.29], elbow: ER, turn: -14 }, lh: { at: [0.03, 1.125, 0.31], elbow: EB, turn: 18 } }, { t: 1.08, chest: [6, 2, 0], head: [25, 3, 0], lh: { at: [0.0, 1.1, 0.31], elbow: EB, turn: 32 } }, { t: 1.24, rh: { at: [-0.055, 1.065, 0.29], elbow: ER, turn: -14 }, lh: { at: [0.06, 1.12, 0.3], elbow: EB, turn: 10 } }, { t: 1.7, chest: [6, 5, 3], head: [22, 0, 0], rh: OPENED, lh: POCKET }] },
  { name: 'reload_close', duration: 0.95, mask: 'upper', events: [{ t: 0.4, type: 'reload', data: { step: 'close' } }], note: 'cylinder home, the head up, then the gun', keys: [{ t: 0, chest: [6, 5, 3], head: [22, 0, 0], rh: OPENED, lh: POCKET }, ...shutting(0)] },
  { name: 'reload_loader', duration: 4.0, mask: 'upper', events: [{ t: 0.55, type: 'reload', data: { step: 'open' } }, { t: 0.95, type: 'reload', data: { step: 'eject' } }, { t: 2.45, type: 'reload', data: { step: 'load' } }, { t: 3.45, type: 'reload', data: { step: 'close' } }], note: 'the whole of it with a speedloader', keys: [
    ...opening, { t: 1.7, lh: { at: [0.22, 0.9, -0.02], elbow: [0.6, -0.2, -0.8] } }, { t: 2.12, chest: [6, 2, 0], head: [25, 3, 0], rh: OPENED, lh: { at: [0.03, 1.17, 0.31], elbow: EB, turn: 15 } }, { t: 2.45, lh: { at: [0.0, 1.1, 0.31], elbow: EB, turn: 30 } }, { t: 2.68, lh: { at: [0.0, 1.1, 0.31], elbow: EB, turn: 65 } },
    { t: 2.9, head: [24, 3, 0], rh: OPENED, lh: { at: [0.07, 1.16, 0.33], elbow: EB, turn: 30 } }, ...shutting(3.05)] },
];
/**
 * Fists. A street guard, not a boxer's: left side ahead, hands at the chin, weight on the balls of the feet. Every blow leaves from it and comes back to it, starts in the rear foot,
 * and carries the moment of contact ('contact', seconds). The hits: section 9 of the notes; for a blow to the head the head goes first, for one to the belly the middle goes back and the head comes in.
 */
const GL: HandKey = { at: [0.13, 1.35, 0.37], elbow: [0.35, -0.9, -0.1], turn: 60 }, GR: HandKey = { at: [-0.09, 1.33, 0.24], elbow: [-0.4, -0.9, -0.1], turn: -60 };
const GUARD: Omit<PoseKey, 't'> = { hips: [0.0, -0.055, -0.03], hipTurn: [4, -26, 0], chest: [8, -6, 0], head: [2, 30, 0], l: { at: [0.1, 0.19], yaw: 0 }, r: { at: [-0.13, -0.25], yaw: -42, pitch: 9 }, lh: GL, rh: GR };
const hitAt = (t: number, hand: 'l' | 'r', what: string) => [{ t, type: 'contact', data: { hand, what } }];
const LOOSE = { lh: { at: [0.17, 1.12, 0.3], elbow: [0.5, -0.8, -0.3] }, rh: { at: [-0.15, 1.1, 0.26], elbow: [-0.5, -0.8, -0.3] } } satisfies Pick<PoseKey, 'lh' | 'rh'>;
const headHit = (side: number): PoseKey[] => [
  { t: 0, hips: [0, -0.03, 0], hipTurn: [1, -8, 0], chest: [3, 0, 0], head: [2, 6, 0], l: { at: [0.11, 0.08], yaw: 6 }, r: { at: [-0.12, -0.08], yaw: -18 }, lh: { at: [0.15, 1.18, 0.28], elbow: [0.5, -0.8, -0.3] }, rh: { at: [-0.13, 1.16, 0.26], elbow: [-0.5, -0.8, -0.3] } },
  { t: 0.06, chest: [1, 0, 0], head: side ? [-8, 42 * side, 10 * side] : [-28, 2, 0] },
  { t: 0.18, hips: [-0.03 * side, -0.035, -0.04], hipTurn: [-3, -8 + 8 * side, 0], chest: side ? [-4, 18 * side, 5 * side] : [-10, 0, 0], head: side ? [-6, 34 * side, 8 * side] : [-18, 0, 0], r: { at: [-0.12, -0.08], yaw: -18 } },
  { t: 0.3, lh: { at: [0.3, 1.14, 0.16], elbow: [0.6, -0.7, -0.3] }, rh: { at: [-0.3, 1.1, 0.12], elbow: [-0.6, -0.7, -0.3] } },
  { t: 0.52, hips: [-0.05 * side, -0.07, -0.15], hipTurn: [-5, -16 + 10 * side, 0], chest: side ? [2, 14 * side, 7 * side] : [-8, 2, 0], head: side ? [4, 12 * side, 6 * side] : [-2, 4, 0], r: { at: [-0.16 - 0.04 * side, -0.36], yaw: -30 }, l: { at: [0.11, 0.08], yaw: 6 } },
  { t: 0.78, l: { at: [0.12 - 0.05 * side, 0.02], yaw: 2 } },
  { t: 0.95, hips: [-0.02 * side, -0.065, -0.13], hipTurn: [3, -20, 0], chest: [9, 2, 0], head: [12, 14, 0], ...LOOSE },
  { t: 1.5, hips: [0, -0.05, -0.12], hipTurn: [3, -22, 0], chest: [6, -4, 0], head: [2, 24, 0], l: { at: [0.12 - 0.05 * side, 0.02], yaw: 2 }, r: { at: [-0.16 - 0.04 * side, -0.36], yaw: -36, pitch: 6 }, lh: { at: [0.14, 1.28, 0.3], elbow: [0.4, -0.9, -0.1], turn: 40 }, rh: { at: [-0.1, 1.26, 0.18], elbow: [-0.4, -0.9, -0.1], turn: -40 } },
];
const FIGHT: Choreo[] = [
  { name: 'fight_guard', duration: 2.4, loop: true, step: 0.02, note: 'fists up, shifting from foot to foot', keys: [
    { ...GUARD, t: 0 }, { t: 0.5, hips: [0.015, -0.075, 0.0], chest: [9, -8, 1], lh: { at: [0.13, 1.33, 0.39], elbow: [0.35, -0.9, -0.1], turn: 60 }, rh: { at: [-0.09, 1.31, 0.23], elbow: [-0.4, -0.9, -0.1], turn: -60 } }, { t: 1.05, hips: [-0.02, -0.05, -0.045], hipTurn: [4, -29, 0], chest: [8, -4, -1], head: [2, 32, 0], lh: GL, rh: { at: [-0.1, 1.34, 0.25], elbow: [-0.4, -0.9, -0.1], turn: -60 } },
    { t: 1.6, hips: [0.02, -0.07, -0.02], hipTurn: [5, -24, 0], chest: [9, -7, 1], lh: { at: [0.12, 1.36, 0.36], elbow: [0.35, -0.9, -0.1], turn: 60 }, rh: { at: [-0.08, 1.32, 0.24], elbow: [-0.4, -0.9, -0.1], turn: -60 } }, { ...GUARD, t: 2.4 }] },
  { name: 'fight_punch_jab', duration: 0.62, step: 0.05, events: hitAt(0.2, 'l', 'punch'), note: 'the lead hand, straight, with a step of the lead foot', keys: [
    { ...GUARD, t: 0 }, { t: 0.04, l: { at: [0.1, 0.19], yaw: 0 } }, { t: 0.07, hips: [0, -0.06, -0.04], hipTurn: [4, -24, 0], chest: [8, -3, 0], lh: { at: [0.12, 1.35, 0.34], elbow: [0.35, -0.9, -0.1], turn: 50 } },
    { t: 0.2, hips: [0.02, -0.07, 0.08], hipTurn: [5, -34, 0], chest: [9, -14, 0], head: [2, 46, 0], l: { at: [0.1, 0.33], yaw: 2 }, r: { at: [-0.13, -0.25], yaw: -44, pitch: 20 }, lh: { at: [0.05, 1.43, 0.74], elbow: [0.6, -0.6, -0.1], turn: 10 }, rh: GR },
    { t: 0.25, lh: { at: [0.05, 1.43, 0.74], elbow: [0.6, -0.6, -0.1], turn: 10 }, l: { at: [0.1, 0.33], yaw: 2 } }, { t: 0.42, hips: [0.01, -0.06, 0.02], hipTurn: [4, -28, 0], chest: [8, -8, 0], head: [2, 34, 0], lh: { at: [0.13, 1.36, 0.42], elbow: [0.35, -0.9, -0.1], turn: 55 } }, { ...GUARD, t: 0.62 }] },
  { name: 'fight_punch_cross', duration: 0.95, step: 0.04, events: hitAt(0.4, 'r', 'punch'), note: 'the rear hand, from the rear foot through the hips', keys: [
    { ...GUARD, t: 0 }, { t: 0.18, hips: [-0.02, -0.075, -0.09], hipTurn: [4, -38, 0], chest: [6, -16, 0], head: [2, 50, 0], rh: { at: [-0.17, 1.3, 0.12], elbow: [-0.5, -0.8, -0.4], turn: -50 }, r: { at: [-0.13, -0.25], yaw: -44, pitch: 4 } },
    { t: 0.4, hips: [0.03, -0.075, 0.11], hipTurn: [9, 16, 0], chest: [13, 20, 0], head: [0, -30, 0], r: { at: [-0.12, -0.2], yaw: -8, pitch: 34 }, rh: { at: [0.02, 1.42, 0.78], elbow: [-0.7, -0.5, -0.1], turn: 0 }, lh: { at: [0.17, 1.34, 0.22], elbow: [0.4, -0.9, -0.1], turn: 60 } },
    { t: 0.48, hips: [0.03, -0.08, 0.12], hipTurn: [10, 22, 0], chest: [14, 24, 0], head: [0, -40, 0], rh: { at: [0.08, 1.38, 0.76], elbow: [-0.7, -0.5, -0.1], turn: 5 } }, { t: 0.72, hips: [0.01, -0.065, 0.02], hipTurn: [5, -12, 0], chest: [9, 2, 0], head: [2, 10, 0], rh: { at: [-0.09, 1.33, 0.36], elbow: [-0.4, -0.9, -0.1], turn: -45 } }, { ...GUARD, t: 0.95 }] },
  { name: 'fight_punch_haymaker', duration: 1.1, step: 0.05, events: hitAt(0.4, 'r', 'punch'), note: 'a swing from far out, off balance after it: how people who cannot box hit', keys: [
    { ...GUARD, t: 0 }, { t: 0.2, hips: [-0.04, -0.06, -0.1], hipTurn: [0, -44, 0], chest: [0, -26, -4], head: [2, 60, 0], rh: { at: [-0.5, 1.32, -0.06], elbow: [-0.6, -0.5, -0.6], turn: -20 }, lh: { at: [0.2, 1.24, 0.36], elbow: [0.5, -0.8, -0.1], turn: 40 } },
    { t: 0.3, rh: { at: [-0.5, 1.44, 0.38], elbow: [-0.9, 0.1, -0.3], turn: -10 } }, { t: 0.4, hips: [0.04, -0.09, 0.12], hipTurn: [10, 18, 4], chest: [14, 26, 8], head: [0, -40, 0], r: { at: [-0.12, -0.2], yaw: -5, pitch: 32 }, rh: { at: [0.0, 1.42, 0.7], elbow: [-0.9, 0.1, 0.0], turn: 0 } },
    { t: 0.52, hips: [0.08, -0.12, 0.14], hipTurn: [12, 32, 6], chest: [20, 30, 10], head: [2, -48, 0], rh: { at: [0.34, 1.2, 0.5], elbow: [-0.8, -0.1, 0.2], turn: 10 } }, { t: 0.62, r: { at: [-0.12, -0.2], yaw: -5, pitch: 32 } }, { t: 0.8, hips: [0.03, -0.08, 0.04], hipTurn: [6, 0, 0], chest: [12, 10, 2], head: [2, -8, 0], r: { at: [-0.14, -0.1], yaw: -20 }, rh: { at: [0.0, 1.22, 0.36], elbow: [-0.5, -0.8, -0.1], turn: -30 } }, { ...GUARD, t: 1.1 }] },
  { name: 'fight_kick', duration: 1.05, step: 0.1, events: [{ t: 0.42, type: 'contact', data: { foot: 'r', what: 'kick' } }], note: 'the rear foot, sole first, at the belt', keys: [
    { ...GUARD, t: 0 }, { t: 0.12, hips: [0.05, -0.07, 0.0], r: { at: [-0.13, -0.25], yaw: -30, pitch: 20 } }, { t: 0.28, hips: [0.09, -0.04, 0.08], hipTurn: [-4, -6, 0], chest: [10, -4, 0], head: [6, 10, 0], r: { at: [-0.06, 0.24], up: 0.42, yaw: -6, pitch: 10 } },
    { t: 0.42, hips: [0.09, -0.05, 0.12], hipTurn: [-20, 8, 0], chest: [8, 0, 0], head: [10, -6, 0], r: { at: [-0.03, 0.88], up: 0.66, yaw: -6, pitch: -62 }, lh: { at: [0.26, 1.24, 0.3], elbow: [0.6, -0.7, -0.2], turn: 40 }, rh: { at: [-0.28, 1.2, 0.1], elbow: [-0.6, -0.7, -0.3], turn: -40 } },
    { t: 0.49, r: { at: [-0.03, 0.88], up: 0.64, yaw: -6, pitch: -58 } }, { t: 0.64, hips: [0.08, -0.05, 0.06], hipTurn: [-4, -6, 0], chest: [8, -4, 0], head: [4, 10, 0], r: { at: [-0.07, 0.22], up: 0.4, yaw: -14, pitch: 8 } }, { t: 0.86, r: { at: [-0.13, -0.25], yaw: -40, pitch: 9 } }, { ...GUARD, t: 1.05 }] },
  { name: 'fight_shove', duration: 0.95, step: 0.06, events: [{ t: 0.28, type: 'contact', data: { hand: 'both', what: 'shove' } }], note: 'both palms to the chest, arms straightening, a step behind it', keys: [
    { ...GUARD, t: 0 }, { t: 0.05, l: { at: [0.1, 0.19], yaw: 0 } }, { t: 0.14, hips: [0, -0.07, -0.01], hipTurn: [6, -12, 0], chest: [10, 0, 0], head: [-4, 12, 0], lh: { at: [0.17, 1.24, 0.24], elbow: [0.5, -0.8, -0.3], turn: 0 }, rh: { at: [-0.16, 1.24, 0.22], elbow: [-0.5, -0.8, -0.3], turn: 0 } },
    { t: 0.28, hips: [0.01, -0.09, 0.1], hipTurn: [12, -6, 0], chest: [12, 2, 0], head: [-10, 4, 0], l: { at: [0.11, 0.38], yaw: 4 }, r: { at: [-0.13, -0.25], yaw: -30, pitch: 22 }, lh: { at: [0.13, 1.3, 0.5], elbow: [0.5, -0.8, -0.1], turn: 0 }, rh: { at: [-0.13, 1.3, 0.5], elbow: [-0.5, -0.8, -0.1], turn: 0 } },
    { t: 0.44, hips: [0.01, -0.09, 0.17], hipTurn: [15, -4, 0], chest: [13, 2, 0], head: [-12, 2, 0], lh: { at: [0.13, 1.33, 0.76], elbow: [0.5, -0.8, 0], turn: 0 }, rh: { at: [-0.13, 1.33, 0.76], elbow: [-0.5, -0.8, 0], turn: 0 } }, { t: 0.55, l: { at: [0.11, 0.38], yaw: 4 } }, { t: 0.7, hips: [0, -0.06, 0.04], hipTurn: [6, -16, 0], chest: [9, -2, 0], head: [0, 18, 0], lh: { at: [0.15, 1.3, 0.44], elbow: [0.4, -0.9, -0.1], turn: 30 }, rh: { at: [-0.12, 1.28, 0.36], elbow: [-0.4, -0.9, -0.1], turn: -30 } }, { ...GUARD, t: 0.95 }] },
  { name: 'hit_head_front', duration: 1.5, step: 0.07, note: 'a straight blow to the face: the head back first, a step back to catch himself', keys: headHit(0) },
  { name: 'hit_head_side_l', duration: 1.5, step: 0.07, note: 'a hook that turns his head to his left', keys: headHit(1) },
  { name: 'hit_head_side_r', duration: 1.5, step: 0.07, note: 'a hook that turns his head to his right', keys: headHit(-1) },
  { name: 'hit_belly', duration: 1.9, step: 0.06, note: 'the middle goes back, shoulders and head come in; bent over a forearm', keys: [
    { ...headHit(0)[0] }, { t: 0.1, hips: [0, -0.05, -0.08], hipTurn: [12, -8, 0], chest: [14, 0, 0], head: [-6, 6, 0] }, { t: 0.32, hips: [0, -0.12, -0.15], hipTurn: [20, -10, 2], chest: [24, 2, 3], head: [8, 6, 0], r: { at: [-0.12, -0.08], yaw: -18 }, lh: { at: [-0.02, 1.02, 0.24], elbow: [0.6, -0.7, -0.2], turn: 30 }, rh: { at: [-0.05, 1.0, 0.28], elbow: [-0.7, -0.6, -0.2], turn: -30 } },
    { t: 0.62, hips: [0, -0.13, -0.17], hipTurn: [20, -12, 2], chest: [26, 2, 4], head: [12, 6, 0], r: { at: [-0.16, -0.3], yaw: -28 } }, { t: 1.15, hips: [0, -0.11, -0.15], hipTurn: [16, -14, 2], chest: [22, 0, 4], head: [2, 10, 0], lh: { at: [-0.02, 1.04, 0.22], elbow: [0.6, -0.7, -0.2], turn: 30 } },
    { t: 1.9, hips: [0, -0.065, -0.1], hipTurn: [7, -20, 0], chest: [12, -4, 2], head: [-2, 22, 0], l: { at: [0.11, 0.08], yaw: 6 }, r: { at: [-0.16, -0.3], yaw: -34, pitch: 5 }, lh: { at: [0.06, 1.1, 0.26], elbow: [0.5, -0.8, -0.2], turn: 40 }, rh: { at: [-0.1, 1.22, 0.24], elbow: [-0.4, -0.9, -0.1], turn: -45 } }] },
  { name: 'hit_from_behind', duration: 1.35, step: 0.08, note: 'struck or shoved from behind: the chin up, then down, two quick steps under the falling body (measured on filmed people being pushed, sped up a little)', keys: [
    { t: 0, hips: [0, -0.02, 0], hipTurn: [0, 0, 0], chest: [2, 0, 0], head: [0, 0, 0], l: { at: [0.1, 0.0], yaw: 8 }, r: { at: [-0.1, 0.0], yaw: -8 }, lh: 'hang', rh: 'hang' }, { t: 0.14, hips: [0, -0.03, 0.06], hipTurn: [4, 0, 0], chest: [-6, 0, 0], head: [-15, 0, 0], l: { at: [0.1, 0.0], yaw: 8 }, r: { at: [-0.1, 0.0], yaw: -8 } },
    { t: 0.42, hips: [0, -0.1, 0.2], hipTurn: [12, 6, 0], chest: [14, 0, 0], head: [10, 0, 0], l: { at: [0.11, 0.42], yaw: 6 }, r: { at: [-0.1, 0.0], yaw: -8, pitch: 30 }, lh: { at: [0.24, 1.08, 0.5], elbow: [0.6, -0.7, -0.3] }, rh: { at: [-0.24, 1.06, 0.46], elbow: [-0.6, -0.7, -0.3] } },
    { t: 0.72, hips: [0, -0.08, 0.2], hipTurn: [9, 0, 0], chest: [14, 0, 0], head: [12, 0, 0], r: { at: [-0.12, 0.36], yaw: -8 }, l: { at: [0.11, 0.42], yaw: 6 } }, { t: 0.98, hips: [0, -0.04, 0.16], hipTurn: [4, 0, 0], chest: [6, 0, 0], head: [2, 0, 0], l: { at: [0.11, 0.08], yaw: 8 }, lh: { at: [0.26, 1.0, 0.2], elbow: [0.6, -0.7, -0.3] }, rh: { at: [-0.26, 1.0, 0.2], elbow: [-0.6, -0.7, -0.3] } },
    { t: 1.35, hips: [0, -0.02, 0.08], hipTurn: [1, 0, 0], chest: [2, 0, 0], head: [0, 0, 0], l: { at: [0.11, 0.08], yaw: 8 }, r: { at: [-0.12, 0.08], yaw: -8 }, lh: 'hang', rh: 'hang' }] },
];
/**
 * The street's work, arms and trunk over whatever walk or stand the legs do. Numbers: docs/refs/movement-keyed.md, sections 3, 6 and 7. Hand places are wrists; the things themselves are the sim's.
 */
const UPH: HandKey = { at: [-0.2, 1.9, 0.2], elbow: [-0.9, -0.2, 0.2], turn: 0 }, UPL: HandKey = { at: [-0.24, 1.86, 0.25], elbow: [-0.9, -0.2, 0.2], turn: 14 };
const BAR = (x: number, y: number, z: number, d = 0): Pick<PoseKey, 'lh' | 'rh'> => ({ lh: { at: [x, y + d, z], elbow: [0.6, -0.8, -0.3], turn: 25 }, rh: { at: [-x, y - d, z - d], elbow: [-0.6, -0.8, -0.3], turn: -25 } });
const WORK: Choreo[] = [
  // the arm up in half a second, hand over the hat, small flicks from the elbow about twice a second while he looks up the street, then straight down
  { name: 'hail_cab', duration: 2.6, mask: 'upper', events: [{ t: 0.6, type: 'hail' }], note: 'arm up, hand over the hat, two flicks, dropped', keys: [
    { t: 0, chest: [0, 0, 0], head: [0, 0, 0], rh: 'hang' }, { t: 0.24, chest: [0, 2, 0], head: [-2, 14, 0], rh: { at: [-0.34, 1.35, 0.34], elbow: [-0.7, -0.7, -0.1], turn: 0 } }, { t: 0.55, chest: [-5, 5, 4], head: [-4, 20, 0], rh: UPH }, { t: 0.8, rh: UPL }, { t: 1.02, rh: UPH }, { t: 1.3, chest: [-5, 5, 4], head: [-3, 22, 0], rh: UPL }, { t: 1.55, rh: UPH }, { t: 1.9, chest: [-4, 4, 3], head: [-3, 20, 0], rh: UPH },
    { t: 2.16, chest: [-1, 2, 1], rh: { at: [-0.36, 1.26, 0.3], elbow: [-0.7, -0.7, -0.1], turn: 0 } }, { t: 2.42, chest: [0, 0, 0], head: [0, 14, 0], rh: 'hang' }, { t: 2.6, chest: [0, 0, 0], head: [0, 8, 0], rh: 'hang' }] },
  { name: 'work_rack', duration: 1.8, loop: true, mask: 'upper', note: 'both hands on the rail of a rolling rack at chest height, the arms giving with it', keys: [{ t: 0, chest: [7, 0, 0], head: [-4, 5, 0], ...BAR(0.2, 1.18, 0.44) }, { t: 0.45, chest: [8, 2, 0], ...BAR(0.2, 1.175, 0.47, 0.01) }, { t: 0.9, chest: [7, 0, 0], head: [-4, -6, 0], ...BAR(0.2, 1.18, 0.44) }, { t: 1.35, chest: [8, -2, 0], ...BAR(0.2, 1.175, 0.47, -0.01) }] },
  { name: 'work_cart', duration: 2.0, loop: true, mask: 'upper', note: "a vendor's cart, heavier: the trunk into it, elbows bent", keys: [{ t: 0, chest: [13, 0, 0], head: [-9, 0, 0], ...BAR(0.24, 1.0, 0.38) }, { t: 0.5, chest: [15, 3, 0], ...BAR(0.24, 0.995, 0.4, 0.012) }, { t: 1.0, chest: [13, 0, 0], ...BAR(0.24, 1.0, 0.38) }, { t: 1.5, chest: [15, -3, 0], ...BAR(0.24, 0.995, 0.4, -0.012) }] },
  { name: 'work_truck_loaded', duration: 1.9, loop: true, mask: 'upper', note: 'a loaded hand truck tipped back on its wheels: hands low at the belt, leaning back a little against it', keys: [{ t: 0, chest: [-3, 0, 0], head: [6, 4, 0], ...BAR(0.21, 0.95, 0.32) }, { t: 0.5, chest: [-4, 1, 0], ...BAR(0.21, 0.96, 0.33, 0.006) }, { t: 0.95, chest: [-3, 0, 0], head: [6, -5, 0], ...BAR(0.21, 0.95, 0.32) }, { t: 1.45, chest: [-4, -1, 0], ...BAR(0.21, 0.96, 0.33, -0.006) }] },
  { name: 'work_truck_empty', duration: 1.9, loop: true, mask: 'upper', note: 'an empty hand truck trailed behind in the right hand; the left arm is free', keys: [{ t: 0, chest: [2, -5, 2], head: [0, 5, 0], rh: { at: [-0.3, 0.86, -0.3], elbow: [-0.5, -0.3, -0.8], turn: 30 } }, { t: 0.95, chest: [2, -4, 1], rh: { at: [-0.3, 0.87, -0.27], elbow: [-0.5, -0.3, -0.8], turn: 30 } }] },
  // elbows 58 and 78 degrees in the filmed man, trunk four degrees further back, the two arms not alike
  { name: 'work_carton', duration: 2.1, loop: true, mask: 'upper', note: 'a carton against the belly, one hand under, one on the far side', keys: [{ t: 0, chest: [-5, 0, 1], head: [6, 0, 0], lh: { at: [0.2, 0.98, 0.33], elbow: [0.6, -0.8, -0.4], turn: 70 }, rh: { at: [-0.19, 1.06, 0.36], elbow: [-0.7, -0.7, -0.3], turn: -45 } }, { t: 1.05, chest: [-6, 0, 0], head: [6, 6, 0], lh: { at: [0.2, 0.985, 0.33], elbow: [0.6, -0.8, -0.4], turn: 70 }, rh: { at: [-0.19, 1.065, 0.36], elbow: [-0.7, -0.7, -0.3], turn: -45 } }] },
  { name: 'work_flowers', duration: 2.3, loop: true, mask: 'upper', note: 'a bunch in the crook of the left arm, the right hand steadying the paper', keys: [{ t: 0, chest: [0, 4, 0], head: [4, 8, 2], lh: { at: [0.02, 1.13, 0.3], elbow: [0.8, -0.7, -0.1], turn: 60 }, rh: { at: [-0.02, 1.2, 0.33], elbow: [-0.7, -0.7, -0.2], turn: -10 } }, { t: 1.15, chest: [0, 3, 0], head: [2, -6, 0], lh: { at: [0.02, 1.135, 0.3], elbow: [0.8, -0.7, -0.1], turn: 60 }, rh: { at: [-0.02, 1.205, 0.33], elbow: [-0.7, -0.7, -0.2], turn: -10 } }] },
];
export const KEYED: Choreo[] = [
  ...GESTURES,
  ...RELOADS,
  ...FIGHT,
  ...WORK,
  { name: 'car_enter_l', duration: 1.95, step: 0.18, keys: DRIVER_IN, note: 'driver, door on the left' },
  { name: 'car_enter_r', duration: 1.95, step: 0.18, keys: mirror(DRIVER_IN), note: 'front seat, door on the right' },
  { name: 'car_exit_l', duration: 1.45, step: 0.18, keys: DRIVER_OUT, note: 'out again, left' },
  { name: 'car_exit_r', duration: 1.45, step: 0.18, keys: mirror(DRIVER_OUT), note: 'out again, right' },
  { name: 'cab_enter_l', duration: 1.6, step: 0.18, keys: rear(DRIVER_IN, 1.6), note: 'rear seat, door on the left' },
  { name: 'cab_enter_r', duration: 1.6, step: 0.18, keys: mirror(rear(DRIVER_IN, 1.6)), note: 'rear seat, door on the right' },
  { name: 'cab_exit_l', duration: 1.5, step: 0.18, keys: rear(DRIVER_OUT, 1.5), note: 'rear seat, out to the left' },
  { name: 'cab_exit_r', duration: 1.5, step: 0.18, keys: mirror(rear(DRIVER_OUT, 1.5)), note: 'rear seat, out to the right' },
];
