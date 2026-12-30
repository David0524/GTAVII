/**
 * How bystanders react: to a shot, a gun, a blow, a car on the sidewalk, somebody lying there. Keyed as places like moves-keyed.ts; the walking, running and talking under
 * them are captured. Where people differ by nerve there are two: `_a` a steady or old person, small; `_b` a nervous one, big.
 *
 * Startle, as filmed and timed by Landis and Hunt (The Startle Pattern, 1939; from memory, not reread): eyes and head first, within a tenth of a second; shoulders up and forward,
 * elbows bent, trunk and knees giving by a fifth; over in half a second to a second and a half. What follows (freeze, crouch, run, look) comes after it, never instead of it.
 */
import type { Choreo, HandKey, PoseKey } from './lib/choreo.ts';
const L = (x: number, y: number, z: number, turn = 0): HandKey => ({ at: [x, y, z], elbow: [0.6, -0.7, -0.2], turn }), R = (x: number, y: number, z: number, turn = 0): HandKey => ({ at: [-x, y, z], elbow: [-0.6, -0.7, -0.2], turn });
const wide = (x: number, y: number, z: number, s: 1 | -1, turn = 0): HandKey => ({ at: [x * s, y, z], elbow: [0.9 * s, -0.5, -0.1], turn });
const flip = (k: PoseKey): PoseKey => { const m = (v?: [number, number, number]) => (v ? [v[0], -v[1], -v[2]] as [number, number, number] : v), h = (v?: HandKey): HandKey | undefined => (!v || v === 'hang' ? v : { ...v, at: [-v.at[0], v.at[1], v.at[2]], ...(v.elbow ? { elbow: [-v.elbow[0], v.elbow[1], v.elbow[2]] as [number, number, number] } : {}), ...(v.turn ? { turn: -v.turn } : {}) }), f = (v?: PoseKey['l']) => (v ? { ...v, at: [-v.at[0], v.at[1]] as [number, number], ...(v.yaw !== undefined ? { yaw: -v.yaw } : {}) } : v);
  const o: PoseKey = { t: k.t }; if (k.hips) o.hips = [-k.hips[0], k.hips[1], k.hips[2]]; if (k.hipTurn) o.hipTurn = m(k.hipTurn); if (k.chest) o.chest = m(k.chest); if (k.head) o.head = m(k.head); if (k.l) o.r = f(k.l); if (k.r) o.l = f(k.r); if (k.lh) o.rh = h(k.lh); if (k.rh) o.lh = h(k.rh); return o; };

const FL = { at: [0.1, 0.0] as [number, number], yaw: 8 }, FR = { at: [-0.1, 0.0] as [number, number], yaw: -8 };
/** one foot half a step back to catch the weight */
const BACK = { at: [-0.13, -0.26] as [number, number], yaw: -22 };
const flinchA: PoseKey[] = [
  { t: 0, hips: [0, 0, 0], chest: [0, 0, 0], head: [0, 0, 0], l: FL, r: FR, lh: 'hang', rh: 'hang' },
  { t: 0.09, head: [15, 0, 0] }, { t: 0.17, hips: [0, -0.045, -0.02], chest: [13, 0, 0], head: [13, 0, 3], lh: L(0.19, 1.05, 0.26), rh: R(0.18, 1.1, 0.27) },
  { t: 0.42, hips: [0, -0.05, -0.02], chest: [12, 0, 0], head: [9, 0, 2], lh: L(0.19, 1.04, 0.26), rh: R(0.18, 1.08, 0.27) },
  { t: 1.1, hips: [0, 0, 0], chest: [1, 0, 0], head: [0, 0, 0], lh: 'hang', rh: 'hang' },
];
const flinchB: PoseKey[] = [
  { t: 0, hips: [0, 0, 0], hipTurn: [0, 0, 0], chest: [0, 0, 0], head: [0, 0, 0], l: FL, r: FR, lh: 'hang', rh: 'hang' },
  { t: 0.08, head: [20, 0, 0], r: FR }, { t: 0.2, hips: [0, -0.15, -0.06], hipTurn: [8, 12, 0], chest: [26, 10, 0], head: [16, -10, 5] }, { t: 0.4, lh: L(0.15, 1.24, 0.31), rh: R(0.13, 1.28, 0.29) },
  { t: 0.34, r: BACK }, { t: 0.66, hips: [0, -0.18, -0.09], hipTurn: [8, 14, 0], chest: [25, 8, 0], head: [6, -8, 3], lh: L(0.16, 1.24, 0.3), rh: R(0.14, 1.3, 0.28) },
  { t: 0.95, r: BACK, head: [-4, -4, 0] }, { t: 1.25, r: FR }, { t: 1.55, hips: [0, 0, 0], hipTurn: [0, 0, 0], chest: [2, 0, 0], head: [0, 0, 0], lh: 'hang', rh: 'hang' },
];
const dive: PoseKey[] = [ // to the left; the mover carries the body 1.6 m
  { t: 0, hips: [0, 0, 0], chest: [0, 0, 0], hipTurn: [0, 0, 0], head: [0, 0, 0], l: FL, r: FR, lh: 'hang', rh: 'hang' },
  { t: 0.12, hips: [0.05, -0.2, 0.02], hipTurn: [10, 0, 0], chest: [22, 0, -10], head: [4, -20, 0], l: { ...FL, pitch: 10 }, r: { ...FR, pitch: 14 } },
  { t: 0.34, hips: [0.02, -0.04, 0], hipTurn: [6, 0, -14], chest: [12, 0, -16], head: [0, -26, 6], lh: wide(0.62, 1.32, 0.12, 1), rh: wide(0.4, 1.2, 0.26, -1), l: { at: [0.34, 0.02], up: 0.16, yaw: 20, pitch: 10 }, r: { at: [-0.42, -0.04], up: 0.14, yaw: -10, pitch: 35 } },
  { t: 0.52, hips: [0.06, -0.2, 0], hipTurn: [10, 0, 4], chest: [26, 0, 8], head: [-2, -24, 0], lh: wide(0.5, 0.95, 0.28, 1), rh: wide(0.34, 1.1, 0.3, -1), l: { at: [0.28, 0.02], yaw: 20 } }, { t: 0.6, r: { at: [-0.16, -0.04], yaw: -12 } }, // the left foot lands first
  { t: 0.72, hips: [0.04, -0.17, 0], chest: [22, -8, 0], head: [-4, -34, 0], lh: wide(0.4, 0.95, 0.26, 1), rh: wide(0.32, 1.02, 0.28, -1) },
  { t: 0.8, l: { at: [0.28, 0.02], yaw: 20 } }, { t: 1.0, r: { at: [-0.16, -0.04], yaw: -12 } }, { t: 1.04, l: FL }, { t: 1.26, r: FR }, // and they come in under him one after the other
  { t: 1.3, hips: [0, 0, 0], hipTurn: [0, 0, 0], chest: [3, -6, 0], head: [0, -20, 0], lh: 'hang', rh: 'hang' },
];
const UPA = wide(0.31, 1.52, 0.2, 1, 40), UPB = wide(0.31, 1.52, 0.2, -1, -40), HIA = wide(0.3, 1.72, 0.1, 1, 60), HIB = wide(0.3, 1.72, 0.1, -1, -60);
const down = (z: number, y = -0.44): PoseKey => ({ t: 0, hips: [0, y, z] });

export const REACT: Choreo[] = [
  { name: 'react_flinch_a', duration: 1.1, note: 'a start: the head ducks, shoulders and hands come up, and he is over it', keys: flinchA },
  { name: 'react_flinch_b', duration: 1.55, step: 0.05, note: 'a big start: half down behind the hands, a step back', keys: flinchB },
  { name: 'react_flinch_up', duration: 0.75, mask: 'upper', note: 'the start over whatever the legs do', keys: flinchA.map(({ t, chest, head, lh, rh }) => ({ t: t * 0.68, ...(chest ? { chest } : {}), ...(head ? { head } : {}), ...(lh ? { lh } : {}), ...(rh ? { rh } : {}) })) },
  { name: 'react_hands_up_a', duration: 6, loop: true, fps: 15, note: 'hands at the shoulders, palms out, still', keys: [
    { t: 0, hips: [0.02, -0.01, -0.01], chest: [-1, 0, 0], head: [2, 0, 0], l: FL, r: FR, lh: UPA, rh: UPB }, { t: 2.2, chest: [0, 1, 0], head: [3, 8, 0], lh: wide(0.3, 1.5, 0.21, 1, 40), rh: UPB }, { t: 3.1, head: [3, 7, 0] }, { t: 3.8, hips: [0.01, -0.015, -0.01], chest: [-1, 0, 0], head: [1, -3, 0], lh: UPA, rh: wide(0.32, 1.5, 0.21, -1, -40) }] },
  { name: 'react_hands_up_b', duration: 5, loop: true, fps: 15, note: 'hands high, shoulders up round the ears, trembling, the face turned away', keys: [
    { t: 0, hips: [0, -0.05, -0.03], chest: [5, 0, 0], head: [10, 14, 4], l: FL, r: { at: [-0.12, -0.12], yaw: -16 }, lh: HIA, rh: HIB }, { t: 0.7, chest: [6, 1, 1], lh: wide(0.31, 1.71, 0.11, 1, 60) }, { t: 1.3, chest: [5, 0, 0], head: [6, 4, 0], rh: wide(0.31, 1.705, 0.11, -1, -60) }, { t: 2.2, hips: [0, -0.06, -0.03], head: [5, 2, 0], lh: HIA }, { t: 3, chest: [6, -1, -1], head: [12, 16, 5], rh: HIB }, { t: 4.2, hips: [0, -0.05, -0.03], chest: [5, 1, 0], head: [11, 15, 4], lh: wide(0.3, 1.71, 0.1, 1, 60) }] },
  { name: 'react_cower', duration: 4, loop: true, fps: 15, note: 'down small, both arms over the head', keys: [
    { ...down(-0.1, -0.5), hipTurn: [26, 0, 0], chest: [46, 0, 0], head: [18, 0, 0], l: { at: [0.13, 0.06], yaw: 14 }, r: { at: [-0.12, -0.24], yaw: -14, pitch: 34 }, lh: { at: [0.07, 0.72, 0.5], elbow: [0.9, -0.3, 0.4] }, rh: { at: [-0.07, 0.75, 0.47], elbow: [-0.9, -0.3, 0.4] } }, { t: 0.8, chest: [48, 1, 1], hips: [0, -0.505, -0.1] }, { t: 1.5, chest: [46, -1, 0], head: [20, 3, 0] }, { t: 2.4, chest: [49, 0, -1], hips: [0, -0.51, -0.1] }, { t: 3.2, chest: [47, 1, 0], head: [18, -2, 0], hips: [0, -0.5, -0.1] }] },
  { name: 'react_duck', duration: 6, loop: true, fps: 15, note: 'down behind something, a hand on it, looking over and dropping again', keys: [
    { ...down(-0.08, -0.46), hipTurn: [16, 0, 0], chest: [28, 0, 0], head: [-10, 0, 0], l: { at: [0.13, 0.1], yaw: 12 }, r: { at: [-0.13, -0.26], yaw: -16, pitch: 36 }, lh: L(0.22, 0.62, 0.52), rh: R(0.14, 0.42, 0.3) }, { t: 1.4, hips: [0, -0.46, -0.08], chest: [29, 4, 0], head: [-8, 14, 0], lh: L(0.22, 0.62, 0.52) }, { t: 2.0, hips: [0, -0.34, -0.03], chest: [24, 4, 0], head: [-14, 12, 0], lh: L(0.22, 0.66, 0.52) }, { t: 2.9, hips: [0, -0.34, -0.03], chest: [24, -4, 0], head: [-14, -16, 0], lh: L(0.22, 0.66, 0.52) }, { t: 3.3, hips: [0, -0.48, -0.09], chest: [32, -2, 0], head: [-2, -8, 0], lh: L(0.22, 0.6, 0.5) }, { t: 4.8, hips: [0, -0.47, -0.08], chest: [29, 0, 0], head: [-9, -10, 0] }] },
  { name: 'react_hold_face', duration: 4, loop: true, fps: 15, note: 'a hand to the cheek that was hit, bent over it', keys: [
    { t: 0, hips: [0.01, -0.04, -0.03], chest: [14, -6, 0], head: [20, -10, 6], l: FL, r: { at: [-0.12, -0.1], yaw: -14 }, rh: { at: [-0.075, 1.32, 0.25], elbow: [-0.5, -0.9, 0.2], turn: -30 }, lh: L(0.24, 0.98, 0.24) }, { t: 1.2, chest: [16, -5, 0], head: [22, -12, 7], lh: L(0.24, 0.96, 0.25) }, { t: 2.4, chest: [13, -7, 0], head: [16, -6, 5], lh: L(0.25, 0.98, 0.23) }, { t: 3.1, head: [21, -11, 7] }] },
  { name: 'react_palm_out', duration: 3, loop: true, fps: 15, mask: 'upper', note: 'easy now: one palm out in front, the other half up, over a backward walk', keys: [
    { t: 0, chest: [3, 8, 0], head: [2, -8, 0], rh: { at: [-0.2, 1.24, 0.43], elbow: [-0.7, -0.7, 0], turn: -50 }, lh: { at: [0.24, 1.06, 0.28], elbow: [0.7, -0.6, -0.2], turn: 35 } }, { t: 0.9, rh: { at: [-0.19, 1.2, 0.44], elbow: [-0.7, -0.7, 0], turn: -50 } }, { t: 1.5, chest: [4, 6, 0], head: [3, -6, 0], rh: { at: [-0.2, 1.26, 0.42], elbow: [-0.7, -0.7, 0], turn: -50 }, lh: { at: [0.23, 1.1, 0.3], elbow: [0.7, -0.6, -0.2], turn: 35 } }, { t: 2.3, rh: { at: [-0.21, 1.21, 0.43], elbow: [-0.7, -0.7, 0], turn: -50 } }] },
  { name: 'react_dive_l', duration: 1.3, step: 0.02, note: 'jumps aside to the left and lands on his feet', keys: dive },
  { name: 'react_dive_r', duration: 1.3, step: 0.02, note: 'jumps aside to the right', keys: dive.map(flip) },
  { name: 'react_point', duration: 4, loop: true, fps: 15, note: 'the arm out at it, talking over the shoulder to whoever is beside him', keys: [
    { t: 0, hips: [-0.03, -0.005, 0], hipTurn: [0, -10, 0], chest: [2, -12, 0], head: [0, 4, 0], l: FL, r: FR, rh: { at: [-0.34, 1.36, 0.5], elbow: [-0.7, -0.7, 0], turn: 20 }, lh: 'hang' }, { t: 0.7, rh: { at: [-0.35, 1.33, 0.52], elbow: [-0.7, -0.7, 0], turn: 20 } }, { t: 1.1, head: [0, 2, 0], rh: { at: [-0.34, 1.38, 0.52], elbow: [-0.7, -0.7, 0], turn: 20 } }, { t: 1.7, chest: [2, -4, 0], head: [2, 44, -3], rh: { at: [-0.35, 1.34, 0.5], elbow: [-0.7, -0.7, 0], turn: 20 } }, { t: 2.8, chest: [3, -5, 0], head: [2, 40, -2], rh: { at: [-0.35, 1.31, 0.49], elbow: [-0.7, -0.7, 0], turn: 20 } }, { t: 3.4, chest: [2, -12, 0], head: [0, 6, 0] }] },
  { name: 'react_shout', duration: 2.4, note: 'hey! an arm up, leaning into it', keys: [
    { t: 0, hips: [0, 0, 0], chest: [0, 0, 0], head: [0, 0, 0], l: FL, r: FR, lh: 'hang', rh: 'hang' }, { t: 0.22, hips: [0, -0.02, -0.02], chest: [-5, -8, 0], head: [-6, 6, 0] }, { t: 0.4, l: FL }, { t: 0.55, hips: [0.02, -0.03, 0.08], chest: [9, 12, 0], head: [-9, -10, 0], rh: wide(0.36, 1.74, 0.2, -1, -30), lh: L(0.27, 0.95, 0.12), l: { at: [0.11, 0.2], yaw: 6 } }, { t: 0.85, rh: wide(0.3, 1.62, 0.38, -1, -30) }, { t: 1.1, chest: [8, 12, 0], rh: wide(0.35, 1.73, 0.22, -1, -30) }, { t: 1.4, rh: wide(0.3, 1.6, 0.38, -1, -30), head: [-8, -9, 0], l: { at: [0.11, 0.2], yaw: 6 } }, { t: 1.7, chest: [5, 6, 0] }, { t: 1.95, l: FL }, { t: 2.4, hips: [0, 0, 0], chest: [0, 0, 0], head: [0, 0, 0], lh: 'hang', rh: 'hang' }] },
  { name: 'react_kneel', duration: 6, loop: true, fps: 15, note: 'on one knee beside somebody lying there, a hand on them, looking up for help', keys: [
    { ...down(-0.02, -0.47), hipTurn: [14, 0, 0], chest: [32, 0, 0], head: [14, 0, 0], l: { at: [0.14, 0.34], yaw: 10 }, r: { at: [-0.12, -0.42], up: 0.05, yaw: -6, pitch: 60 }, rh: R(0.1, 0.24, 0.62), lh: L(0.12, 0.3, 0.58) }, { t: 1.5, chest: [36, 2, 0], head: [18, 4, 0], rh: R(0.08, 0.23, 0.63) }, { t: 2.4, chest: [33, 0, 0], head: [16, 0, 0] }, { t: 3.0, chest: [18, 14, 0], head: [-12, 26, 0], lh: L(0.2, 0.55, 0.42) }, { t: 4.2, chest: [18, -8, 0], head: [-12, -26, 0], lh: L(0.2, 0.55, 0.42) }, { t: 5, chest: [34, 0, 0], head: [16, 0, 0], lh: L(0.12, 0.3, 0.58) }] },
  { name: 'react_gawk_a', duration: 7, loop: true, fps: 15, note: 'looking down at somebody lying there, leaning to see', keys: [
    { t: 0, hips: [0.03, -0.005, 0], chest: [10, 0, 0], head: [22, 0, 0], l: FL, r: FR, lh: 'hang', rh: 'hang' }, { t: 1.8, chest: [15, 3, 2], head: [20, 5, 2] }, { t: 3.4, hips: [-0.03, -0.005, 0], chest: [12, -2, 0], head: [24, -4, 0] }, { t: 4.2, head: [4, 34, 0] }, { t: 5.2, head: [4, 32, 0] }, { t: 6, chest: [11, 0, 0], head: [22, 0, 0] }] },
  { name: 'react_gawk_b', duration: 7, loop: true, fps: 15, note: 'looking down at it, a hand over the mouth', keys: [
    { t: 0, hips: [-0.03, -0.01, -0.02], chest: [8, 0, 0], head: [18, 6, 3], l: FL, r: FR, rh: { at: [-0.03, 1.34, 0.24], elbow: [-0.4, -0.9, 0.2], turn: -40 }, lh: { at: [-0.04, 1.02, 0.24], elbow: [0.7, -0.6, 0] } }, { t: 2, chest: [10, 1, 0], head: [20, 2, 2] }, { t: 3.6, head: [12, 24, 6] }, { t: 4.8, head: [12, 22, 6] }, { t: 5.6, chest: [8, -1, 0], head: [19, 4, 3] }] },
  { name: 'react_tell', duration: 4.2, mask: 'upper', note: 'shaken, telling it: a hand on the chest, then back the way he came', keys: [
    { t: 0, chest: [3, 0, 0], head: [0, 0, 0], lh: 'hang', rh: 'hang' }, { t: 0.5, chest: [7, 0, 0], head: [4, 0, 2], rh: { at: [-0.02, 1.24, 0.23], elbow: [-0.7, -0.6, 0.1] }, lh: L(0.2, 1.04, 0.3) }, { t: 1.2, chest: [6, 3, 0], head: [2, 0, -2], lh: L(0.24, 1.1, 0.34) }, { t: 1.6, chest: [5, -26, 0], head: [0, -34, 0], rh: wide(0.5, 1.3, -0.1, -1) }, { t: 2.3, chest: [5, -24, 0], head: [2, 20, 0], rh: wide(0.52, 1.27, -0.12, -1) }, { t: 2.9, chest: [8, 0, 0], head: [4, 4, 0], rh: R(0.2, 1.14, 0.36), lh: L(0.2, 1.14, 0.36) }, { t: 3.4, chest: [7, 0, 0], head: [2, -4, 2], rh: R(0.24, 1.08, 0.34), lh: L(0.24, 1.08, 0.34) }, { t: 4.2, chest: [3, 0, 0], head: [0, 0, 0], lh: 'hang', rh: 'hang' }] },
];
