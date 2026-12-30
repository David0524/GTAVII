/**
 * Small wonders on ordinary corners (narrative/WONDERS.md). Written down as places (lib/choreo.ts) from how such things are done, nobody's performance; the trunk's own small
 * movement, where there is any, is a filmed man's standing (`live`, Rocketbox, MIT).
 */
import type { Choreo, HandKey, PoseKey } from './lib/choreo.ts';
const DL: HandKey = { at: [0.31, 0.86, 0.1], elbow: [0.7, -0.3, -0.6], turn: 26 }, DR: HandKey = { at: [-0.31, 0.86, 0.1], elbow: [-0.7, -0.3, -0.6], turn: -26 };
const KL: HandKey = { at: [0.17, 0.95, 0.36], elbow: [0.8, -0.4, -0.3] }, KR: HandKey = { at: [-0.17, 0.95, 0.36], elbow: [-0.8, -0.4, -0.3] };
/** the dress form at arm's length on its casters: a hand at its waist, one at its shoulder, elbows easy. dx, dz: where he stands within the box step */
const hold = (dx: number, dz: number, turn = 0): Pick<PoseKey, 'lh' | 'rh'> => ({ lh: { at: [0.19 + dx, 1.33, 0.4 + dz], elbow: [0.8, -0.6, -0.2], turn: 18 + turn }, rh: { at: [-0.16 + dx, 1.06, 0.41 + dz], elbow: [-0.8, -0.6, -0.2], turn: -18 + turn } });
/** the box of a slow waltz, one step a beat: forward, side, close, back, side, close (about 78 beats a minute) */
const B = 0.77, W = 0.24, box: PoseKey[] = [
  { t: 0, hips: [0, -0.008, 0], hipTurn: [0, 0, 0], chest: [0, 0, 0], head: [6, 4, 2], l: { at: [0.09, 0], yaw: 8 }, r: { at: [-0.09, 0], yaw: -8 }, ...hold(0, 0) },
  { t: B * 0.7, l: { at: [0.09, 0.27], yaw: 6 } }, { t: B, hips: [0.03, -0.035, 0.2], hipTurn: [0, -4, 1], chest: [1, 3, -2], head: [5, 2, -1], ...hold(0.02, 0.2) },
  { t: B * 1.05, r: { at: [-0.09, 0], yaw: -8 } }, { t: B * 1.8, r: { at: [-0.09 - W, 0.27], yaw: -10 } }, { t: B * 2, hips: [-W * 0.75, 0.004, 0.27], hipTurn: [0, 0, -2], chest: [-1, -2, 3], head: [3, -4, -3], ...hold(-W * 0.75, 0.27) },
  { t: B * 2.05, l: { at: [0.09, 0.27], yaw: 6 } }, { t: B * 2.75, l: { at: [0.09 - W, 0.27], yaw: 8 } }, { t: B * 3, hips: [-W, -0.006, 0.27], hipTurn: [0, 0, 0], chest: [0, 0, 0], head: [6, 2, 0], ...hold(-W, 0.27) },
  { t: B * 3.05, r: { at: [-0.09 - W, 0.27], yaw: -10 } }, { t: B * 3.7, r: { at: [-0.09 - W, 0], yaw: -8 } }, { t: B * 4, hips: [-W - 0.03, -0.035, 0.07], hipTurn: [0, 4, -1], chest: [1, -3, 2], head: [5, -2, 1], ...hold(-W - 0.02, 0.07) },
  { t: B * 4.05, l: { at: [0.09 - W, 0.27], yaw: 8 } }, { t: B * 4.8, l: { at: [0.09, 0], yaw: 10 } }, { t: B * 5, hips: [-W * 0.25, 0.004, 0], hipTurn: [0, 0, 2], chest: [-1, 2, -3], head: [3, 5, 3], ...hold(-W * 0.25, 0) },
  { t: B * 5.05, r: { at: [-0.09 - W, 0], yaw: -8 } }, { t: B * 5.75, r: { at: [-0.09, 0], yaw: -8 } }, { t: B * 6, hips: [0, -0.008, 0], hipTurn: [0, 0, 0], chest: [0, 0, 0], head: [6, 4, 2], l: { at: [0.09, 0], yaw: 8 }, r: { at: [-0.09, 0], yaw: -8 }, ...hold(0, 0) },
];
const pin = (y: number, dx = 0): Pick<PoseKey, 'lh' | 'rh'> => ({ lh: { at: [0.1 + dx, y, 0.4], elbow: [0.8, -0.6, -0.2], turn: 30 }, rh: { at: [-0.06 + dx, y + 0.01, 0.41], elbow: [-0.8, -0.6, -0.2], turn: -30 } });
export const WONDERS: Choreo[] = [
  // the cook through the hydrant: over a slow walk, the face lifted into the water, the arms a little out from the body
  { name: 'spray_face_up', duration: 4, loop: true, fps: 15, mask: 'upper', note: 'over a slow walk: the face up into the water, arms a little out', keys: [
    { t: 0, chest: [-9, 0, 0], head: [-40, 0, 0], lh: DL, rh: DR }, { t: 1.3, chest: [-11, 1, 0], head: [-46, 6, 3], lh: { ...DL, at: [0.33, 0.88, 0.12] }, rh: DR }, { t: 2.7, chest: [-9, -1, 0], head: [-42, -7, -3], lh: DL, rh: { ...DR, at: [-0.33, 0.88, 0.12] } }] },
  { name: 'wipe_face', duration: 2.3, mask: 'upper', note: 'the right hand down over the wet face, and shaken off', keys: [
    { t: 0, chest: [0, 0, 0], head: [-6, 0, 0], rh: 'hang' }, { t: 0.5, chest: [2, 2, 0], head: [6, 0, 0], rh: { at: [-0.07, 1.57, 0.2], elbow: [-0.7, -0.8, 0.1], turn: 10 } }, { t: 1.05, chest: [3, 2, 0], head: [12, 0, 0], rh: { at: [-0.05, 1.38, 0.21], elbow: [-0.7, -0.8, 0.1], turn: 10 } },
    { t: 1.4, chest: [1, 0, 0], head: [2, -4, 0], rh: { at: [-0.32, 0.98, 0.24], elbow: [-0.6, -0.7, -0.4], turn: -20 } }, { t: 1.6, rh: { at: [-0.35, 0.86, 0.18], elbow: [-0.6, -0.7, -0.4], turn: -30 } }, { t: 2.3, chest: [0, 0, 0], head: [0, 0, 0], rh: 'hang' }] },
  // on a bench, over a seat: one stroke of the bell, one tap of the right hand on the knee. Play it at each stroke
  { name: 'count_bell', duration: 1.24, mask: 'upper', note: 'seated: the right hand taps the knee once, the head marks it', events: [{ t: 0.42, type: 'stroke', data: { hand: 'r' } }], keys: [
    { t: 0, chest: [10, 0, 0], head: [-8, 5, 3], lh: KL, rh: KR }, { t: 0.24, chest: [10, 0, 0], head: [-10, 6, 3], rh: { ...KR, at: [-0.17, 0.99, 0.36], turn: -8 } }, { t: 0.42, chest: [11, 0, 0], head: [-6, 5, 3], rh: KR }, { t: 1.24, chest: [10, 0, 0], head: [-8, 5, 3], lh: KL, rh: KR }] },
  // an arm that holds something, for whoever carries it, standing and walking (Animator HOLDS lays only that arm over the rest): a jacket over the forearm, a paper cup of coffee
  { name: 'hold_jacket', duration: 2, loop: true, fps: 15, mask: 'upper', note: 'the left forearm level across the belly, a jacket over it', keys: [{ t: 0, lh: { at: [0.1, 1.1, 0.27], elbow: [0.75, -0.7, -0.4], turn: 78 } }, { t: 1, lh: { at: [0.1, 1.105, 0.272], elbow: [0.75, -0.7, -0.4], turn: 78 } }] },
  { name: 'hold_cup', duration: 2, loop: true, fps: 15, mask: 'upper', note: 'the right hand with a paper cup in front of the ribs', keys: [{ t: 0, rh: { at: [-0.2, 1.12, 0.26], elbow: [-0.6, -0.85, -0.3], turn: 66 } }, { t: 1, rh: { at: [-0.2, 1.12, 0.26], elbow: [-0.6, -0.85, -0.3], turn: 66 } }] },
  // the tailor and the dress form
  { name: 'form_waltz', duration: B * 6, loop: true, fps: 20, step: 0.035, note: 'a slow waltz box with the dress form, one hand at its waist, one at its shoulder', keys: box },
  { name: 'form_pin', duration: 7, fps: 15, live: 'm-idle-neutral-01', note: 'stops, looks, bends to the waist of it, sets a pin, steps back with his eyes', keys: [
    { ...box[0], t: 0 }, { t: 0.9, chest: [-3, 0, 0], head: [10, -8, -6], ...hold(0, 0) }, { t: 1.9, hips: [0, -0.02, -0.03], hipTurn: [6, 0, 0], chest: [14, 0, 0], head: [14, -4, -3], ...pin(1.04) }, { t: 2.6, chest: [16, 2, 0], head: [16, 2, 2], ...pin(1.04) },
    { t: 3.0, rh: { at: [-0.02, 1.42, 0.2], elbow: [-0.8, -0.7, 0], turn: 0 }, chest: [10, 0, 0], head: [10, 0, 0] }, { t: 3.6, hips: [0, -0.025, -0.04], hipTurn: [7, 0, 0], chest: [18, 0, 0], head: [17, 0, 0], ...pin(1.03, 0.01) }, { t: 4.7, chest: [18, -2, 0], head: [16, -3, -3], ...pin(1.03, 0.02) },
    { t: 5.6, hips: [0, -0.008, -0.01], hipTurn: [0, 0, 0], chest: [-4, 0, 0], head: [6, -6, -8], ...hold(0, -0.02) }, { ...box[0], t: 7 }] },
];

/** the hands together in front, low on the belly, one over the other's wrist: how a heavy man in a good suit waits and listens. (The trunk and head: filmed, `live`) */
const cl = (x: number, y: number, z: number): Pick<PoseKey, 'lh' | 'rh'> => ({ lh: { at: [0.055 + x, 0.985 + y, 0.235 + z], elbow: [0.85, -0.5, -0.25], turn: 62 }, rh: { at: [-0.045 + x, 1.0 + y, 0.265 + z], elbow: [-0.85, -0.5, -0.25], turn: -62 } });
export const CLASPED: Choreo = { name: 'rest_clasped', duration: 18, fps: 15, live: 'm-idle-neutral-02', note: 'hands clasped low on the belly, the weight over from one leg to the other', keys: [
  { t: 0, hips: [-0.03, -0.008, 0], hipTurn: [0, -2, 2], chest: [-2, 1, -2], head: [1, 0, 0], l: { at: [0.115, 0], yaw: 10 }, r: { at: [-0.115, 0], yaw: -12 }, ...cl(0, 0, 0) },
  { t: 3.2, hips: [-0.036, -0.008, 0], chest: [-1, 1, -2], ...cl(0, 0.006, 0.003) }, { t: 5.6, chest: [-2, 0, -2], ...cl(0.004, 0, 0) },
  { t: 7.2, hips: [0.034, -0.009, 0], hipTurn: [0, 3, -3], chest: [-2, -1, 3], ...cl(0.008, 0.004, 0.004) }, { t: 10.5, hips: [0.04, -0.009, 0], chest: [-1, -1, 3], ...cl(0.006, 0.01, 0) }, { t: 11.1, rh: { at: [-0.03, 1.025, 0.27], elbow: [-0.85, -0.5, -0.25], turn: -62 } }, { t: 11.8, ...cl(0.006, 0.004, 0) },
  { t: 14.6, chest: [-2, -1, 2], ...cl(0.004, 0.007, 0.003) }, { t: 18, hips: [0.03, -0.008, 0], hipTurn: [0, 2, -2], chest: [-2, -1, 2], head: [1, 0, 0], l: { at: [0.115, 0], yaw: 10 }, r: { at: [-0.115, 0], yaw: -12 }, ...cl(0, 0, 0) }] };

/** The leads' own habits (content/cast/leads.json, mannerisms). Arms only, laid over whatever they stand or listen in; the touching hand is brought to the other on the body there is (Character touchHands) */
const LW: HandKey = { at: [0.1, 1.1, 0.27], elbow: [0.8, -0.6, -0.3], turn: 60 };
export const HABITS: Choreo[] = [
  { name: 'habit_cuff', duration: 3, fps: 20, mask: 'upper', note: 'Nick: a tug at the left cuff, and a second one', keys: [
    { t: 0, lh: 'hang', rh: 'hang' }, { t: 0.7, lh: LW, rh: { at: [0.02, 1.08, 0.3], elbow: [-0.8, -0.6, -0.2], turn: -40 } }, { t: 1.0, lh: { ...LW, at: [0.1, 1.115, 0.28] }, rh: { at: [0.05, 1.11, 0.3], elbow: [-0.8, -0.6, -0.2], turn: -40 } }, { t: 1.25, lh: { ...LW, at: [0.115, 1.1, 0.27] }, rh: { at: [0.03, 1.1, 0.31], elbow: [-0.8, -0.6, -0.2], turn: -44 } },
    { t: 1.6, lh: { ...LW, at: [0.1, 1.115, 0.28] }, rh: { at: [0.05, 1.11, 0.3], elbow: [-0.8, -0.6, -0.2], turn: -40 } }, { t: 1.8, lh: { ...LW, at: [0.118, 1.095, 0.265] }, rh: { at: [0.025, 1.09, 0.31], elbow: [-0.8, -0.6, -0.2], turn: -46 } }, { t: 3, lh: 'hang', rh: 'hang' }] },
  { name: 'habit_ring', duration: 4, fps: 20, mask: 'upper', note: 'Nick: the signet ring turned on the left hand, before he lies', keys: [
    { t: 0, lh: 'hang', rh: 'hang' }, { t: 0.8, lh: { ...LW, at: [0.06, 1.0, 0.25] }, rh: { at: [-0.03, 1.0, 0.28], elbow: [-0.85, -0.5, -0.25], turn: -50 } }, { t: 1.3, rh: { at: [-0.03, 1.005, 0.28], elbow: [-0.85, -0.5, -0.25], turn: -74 } }, { t: 1.8, rh: { at: [-0.03, 1.0, 0.28], elbow: [-0.85, -0.5, -0.25], turn: -46 } }, { t: 2.3, rh: { at: [-0.03, 1.005, 0.28], elbow: [-0.85, -0.5, -0.25], turn: -76 } }, { t: 2.9, lh: { ...LW, at: [0.06, 1.0, 0.25] }, rh: { at: [-0.03, 1.0, 0.28], elbow: [-0.85, -0.5, -0.25], turn: -52 } }, { t: 4, lh: 'hang', rh: 'hang' }] },
  { name: 'habit_bracelet', duration: 3.8, fps: 20, mask: 'upper', note: "Delphine: her mother's gold bracelet turned round the left wrist, when she lies", keys: [
    { t: 0, lh: 'hang', rh: 'hang' }, { t: 0.8, lh: { ...LW, at: [0.09, 1.03, 0.24] }, rh: { at: [0.0, 1.03, 0.28], elbow: [-0.8, -0.6, -0.2], turn: -40 } }, { t: 1.3, rh: { at: [0.0, 1.035, 0.28], elbow: [-0.8, -0.6, -0.2], turn: -66 } }, { t: 1.9, rh: { at: [0.0, 1.03, 0.28], elbow: [-0.8, -0.6, -0.2], turn: -36 } }, { t: 2.6, lh: { ...LW, at: [0.09, 1.03, 0.24] }, rh: { at: [0.0, 1.035, 0.28], elbow: [-0.8, -0.6, -0.2], turn: -64 } }, { t: 3.8, lh: 'hang', rh: 'hang' }] },
  { name: 'habit_medal', duration: 4.4, fps: 20, mask: 'upper', note: 'Teddy: the thumb on the Saint Christopher medal, through the shirt', keys: [
    { t: 0, rh: 'hang' }, { t: 0.5, rh: { at: [-0.26, 1.0, 0.16], elbow: [-0.7, -0.6, -0.5], turn: 0 } }, { t: 1.1, rh: { at: [-0.045, 1.225, 0.2], elbow: [-0.45, -0.95, -0.15], turn: 20 } }, { t: 1.5, rh: { at: [-0.041, 1.233, 0.2], elbow: [-0.45, -0.95, -0.15], turn: 20 } }, { t: 1.9, rh: { at: [-0.049, 1.221, 0.2], elbow: [-0.45, -0.95, -0.15], turn: 20 } }, { t: 2.35, rh: { at: [-0.04, 1.232, 0.2], elbow: [-0.45, -0.95, -0.15], turn: 20 } }, { t: 2.8, rh: { at: [-0.048, 1.223, 0.2], elbow: [-0.45, -0.95, -0.15], turn: 20 } }, { t: 3.4, rh: { at: [-0.045, 1.225, 0.2], elbow: [-0.45, -0.95, -0.15], turn: 20 } }, { t: 3.9, rh: { at: [-0.26, 1.0, 0.16], elbow: [-0.7, -0.6, -0.5], turn: 0 } }, { t: 4.4, rh: 'hang' }] },
];

/** Eating and drinking on the move: the right arm before the chest, a bite every few steps (the stock angles, on filmed walks, had put the hand behind the back and through the body).
 *  Near people bring what they hold to their own mouth (Character biteHand); the crowd's baked walks have it from here. */
const HELD: HandKey = { at: [-0.13, 1.14, 0.29], elbow: [-0.55, -0.8, -0.25], turn: 70 }, BITE: HandKey = { at: [-0.1, 1.44, 0.24], elbow: [-0.6, -0.75, 0.1], turn: 20 }, CUPPED: HandKey = { at: [-0.15, 1.12, 0.29], elbow: [-0.5, -0.85, -0.2], turn: 0 }, SIPPED: HandKey = { at: [-0.13, 1.42, 0.23], elbow: [-0.7, -0.7, 0.1], turn: 0 };
export const STREET_FOOD: Choreo[] = [
  { name: 'eat_walk', duration: 7, loop: true, fps: 15, mask: 'upper', note: 'a hot dog on the way: held before the chest, up, a bite, down, chewing', events: [{ t: 2.35, type: 'contact', data: { hand: 'r', what: 'mouth' } }], keys: [
    { t: 0, head: [0, 0, 0], rh: HELD }, { t: 1.2, head: [4, 0, 0], rh: HELD }, { t: 2.1, head: [13, 0, 0], rh: BITE }, { t: 2.55, head: [12, 0, 0], rh: BITE }, { t: 3.4, head: [2, 0, 0], rh: HELD }, { t: 5, rh: { ...HELD, at: [-0.14, 1.12, 0.28] } }] },
  { name: 'sip_walk', duration: 8, loop: true, fps: 15, mask: 'upper', note: 'coffee on the way: level before the chest, up, a sip, down', events: [{ t: 2.7, type: 'contact', data: { hand: 'r', what: 'mouth' } }], keys: [
    { t: 0, head: [0, 0, 0], rh: CUPPED }, { t: 1.4, head: [3, 0, 0], rh: CUPPED }, { t: 2.4, head: [2, 0, 0], rh: SIPPED }, { t: 3.4, head: [-4, 0, 0], rh: SIPPED }, { t: 4.4, head: [1, 0, 0], rh: CUPPED }, { t: 6, rh: { ...CUPPED, at: [-0.16, 1.1, 0.28] } }] },
  { name: 'eat', duration: 4.6, fps: 15, mask: 'upper', note: 'one bite, standing', events: [{ t: 1.5, type: 'contact', data: { hand: 'r', what: 'mouth' } }], keys: [
    { t: 0, rh: 'hang', head: [0, 0, 0] }, { t: 0.7, rh: HELD, head: [6, 0, 0] }, { t: 1.35, rh: BITE, head: [13, 0, 0] }, { t: 1.8, rh: BITE, head: [12, 0, 0] }, { t: 2.5, rh: HELD, head: [2, 0, 0] }, { t: 3.7, rh: HELD }, { t: 4.6, rh: 'hang', head: [0, 0, 0] }] },
  // one pretzel among three (M32): arms here roughly, exactly on this body, the ring and the other person's hand in Character.shareHands
  { name: 'tear_ring', duration: 2.5, mask: 'upper', note: 'a ring of bread before the chest: a twist, a pull, a piece comes off in the right hand', events: [{ t: 1.35, type: 'contact', data: { hand: 'r', what: 'tear' } }], keys: [
    { t: 0, chest: [0, 0, 0], head: [0, 0, 0], lh: 'hang', rh: 'hang' }, { t: 0.55, chest: [3, 0, 0], head: [15, 0, 0], lh: { at: [0.1, 1.12, 0.3], elbow: [0.6, -0.8, -0.2] }, rh: { at: [-0.1, 1.12, 0.3], elbow: [-0.6, -0.8, -0.2] } }, { t: 1.2, chest: [5, 2, 0], head: [18, 0, 2] }, { t: 1.42, chest: [2, -5, 0], head: [15, -3, 0], lh: { at: [0.1, 1.12, 0.3], elbow: [0.6, -0.8, -0.2] }, rh: { at: [-0.2, 1.13, 0.28], elbow: [-0.6, -0.8, -0.2] } }, { t: 1.85, chest: [1, -2, 0], head: [9, -4, 0] }, { t: 2.5, chest: [0, 0, 0], head: [0, 0, 0], lh: 'hang', rh: 'hang' }] },
  { name: 'give_piece', duration: 1.6, mask: 'upper', note: 'the right hand gives something small to somebody a meter away', events: [{ t: 0.86, type: 'contact', data: { hand: 'r', what: 'give' } }], keys: [
    { t: 0, chest: [0, 0, 0], head: [0, 0, 0], rh: 'hang' }, { t: 0.4, chest: [2, -6, 0], head: [10, -8, 0], rh: { at: [-0.24, 1.0, 0.24], elbow: [-0.6, -0.8, -0.3] } }, { t: 0.76, chest: [5, -12, 0], head: [9, -10, 0], rh: { at: [-0.33, 1.08, 0.42], elbow: [-0.6, -0.8, -0.2] } }, { t: 0.95, chest: [5, -12, 0], head: [4, -12, 0], rh: { at: [-0.33, 1.08, 0.42], elbow: [-0.6, -0.8, -0.2] } }, { t: 1.6, chest: [0, 0, 0], head: [0, -6, 0], rh: 'hang' }] },
  { name: 'take_piece', duration: 1.6, mask: 'upper', note: 'takes it, between thumb and finger, at the same moment', events: [{ t: 0.8, type: 'contact', data: { hand: 'r', what: 'take' } }], keys: [
    { t: 0, chest: [0, 0, 0], head: [0, 0, 0], rh: 'hang' }, { t: 0.45, chest: [2, 4, 0], head: [8, 2, 0], rh: { at: [-0.2, 1.0, 0.26], elbow: [-0.6, -0.8, -0.3] } }, { t: 0.78, chest: [4, 8, 0], head: [10, 2, 0], rh: { at: [-0.12, 1.08, 0.46], elbow: [-0.6, -0.8, -0.2] } }, { t: 0.95, chest: [4, 8, 0], head: [9, 2, 0], rh: { at: [-0.12, 1.08, 0.46], elbow: [-0.6, -0.8, -0.2] } }, { t: 1.6, chest: [0, 0, 0], head: [0, 0, 0], rh: 'hang' }] },
  { name: 'eat_piece', duration: 4.6, fps: 15, mask: 'upper', note: 'a bite from a small piece, chewing, the piece held low', events: [{ t: 1.2, type: 'contact', data: { hand: 'r', what: 'mouth' } }], keys: [
    { t: 0, rh: 'hang', head: [0, 0, 0] }, { t: 0.55, rh: { at: [-0.16, 1.18, 0.28], elbow: [-0.6, -0.8, -0.2] }, head: [6, 0, 0] }, { t: 1.05, rh: BITE, head: [11, 0, 0] }, { t: 1.45, rh: BITE, head: [10, 0, 2] }, { t: 2.2, rh: { at: [-0.18, 1.02, 0.25], elbow: [-0.6, -0.8, -0.3] }, head: [1, 4, 0] }, { t: 3.7, rh: { at: [-0.18, 1.0, 0.24], elbow: [-0.6, -0.8, -0.3] }, head: [0, -5, 0] }, { t: 4.6, rh: 'hang', head: [0, 0, 0] }] },
];
