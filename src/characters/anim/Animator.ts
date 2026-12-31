/**
 * Per-character pose computation (no three.js): locomotion blend space driven by the
 * controller's velocity and heading, stride-warped so feet match ground speed, plus layered
 * actions (full body / upper body), posture additives (heat slump, age stoop, breathing) and
 * lean into acceleration and turns. Root motion is never used: position belongs to the engine.
 */
import { SEATS, sitDown } from './seated';
import { JOINTS, JOINT_INDEX as JI, NUM_JOINTS } from '../rig';
import { AnimLibrary, Pose, clearAcc, normalizePose, type Clip } from './AnimLibrary';
import { MASKS, handShape } from './authored';
import { easyPace, pickWalk, trait, ownBeat, heavy } from './walks';
import { softReach, KNEE_SOFT } from './reach';
import { thumbAtRest, touchTips, type Touching } from './fingers';

export type LocoMode = 'walk' | 'run' | 'sprint' | 'crouch';
export interface LocoInput { velocity: [number, number, number]; grounded: boolean; heading: number; mode: LocoMode }
const OLD_TURN = typeof location !== 'undefined' && location.search.includes('oldturn');
export interface AnimEvent { type: 'footstep' | 'contact' | 'hail' | 'stroke' | 'reload'; foot?: 'l' | 'r'; data?: any; speed?: number }
export interface Personality { stride: number; swing: number; bounce: number; slump: number; age: number; heat: number; formal: boolean; /** extra arm abduction (radians) so arms clear wide hips and heavy bodies */ girth?: number; /** body weight, 0..1 (the body model's own scale: half of all people are under 0.45, one in ten over 0.64) */ weight?: number; /** how this person stands: a number of their own; shift: changes legs now and then (not in a baked loop) */ rest?: { seed: number; shift: boolean }; sex?: 'm' | 'f'; /** in a skirt or a dress: shorter, quicker steps */ skirt?: boolean; /** what the hands carry ('bag': in the left hand): no walks with the hands put away */ carry?: '' | 'bag' | 'thing' | 'jacket' | 'cup'; /** their own cruising speed (m/s, the sim's PedView.pace) */ pace?: number }

interface Action { /** a filmed take of talking or listening: how far each arm is in it now, where that goes, and until when */ said?: { l: number; r: number; tl: number; tr: number; rest: number; until: number }; clip: number; t: number; w: number; target: number; loop: boolean; layer: 'full' | 'upper'; resolve?: () => void; done?: boolean; speed: number; name: string; /** stays on under its successor until that has faded in */ hold?: boolean; linger?: boolean; /** 0..1: how far a slow start has come */ soft?: number }

/** Public action names → clips and layers. UAL clip names are accepted directly as well. */
/** spine pitch-back per gait (radians, split over spine_01/02/03), calibrated with tools/characters/posture.ts */
export const UPRIGHT = { walk: 0.25, jog: 0.62, sprint: 0.8 };
/** forward pelvis tilt a walker keeps (rad), and how much of the rest is taken out */
export const PELVIS = { keep: 0.1, ease: 0.85 };
const OLD_PELVIS = typeof location !== 'undefined' && location.search.includes('oldpelvis');
/** pelvis lift (share of rest pelvis height) by gait: the walk's knees nearly straight at contact */
export const WALK_LIFT = { walk: 0.032, jog: 0.012 };

/** the walk's swing leg: thigh pitch and knee flexion eased past these (rad), and by how much */
export const SWING = { thigh: 0.36, knee: 0.9, ease: 0.82, /** the straight leg reaching for the ground */ reach: 0.56 };
const SPINE = new Float32Array(8);
/** gait clips an actor plays while something else moves its root (cutscene marks): Character walks it by its real speed instead */
const OLD_STANCE = typeof location !== 'undefined' && location.search.includes('oldstance');
export const GAIT_CLIP = /^(Walk|Walk_Formal|Walk_Carry|Jog_Fwd|Sprint)_Loop$/;
const OLD_GAIT = typeof location !== 'undefined' && location.search.includes('oldgait');

/** keyed whole-body movements with steps of their own */
/**
 * How a bystander takes it (tools/characters/moves-react.ts). With two clips, `b` is the nervous one's: about half the people under sixty, none of the old. A body without them
 * (no moves.bin) keeps the older action of that name. once: played through, then back to whatever they were doing.
 */
const REACT: Record<string, { a: string; b?: string; layer?: 'upper'; once?: boolean }> = {
  flinch: { a: 'react_flinch_a', b: 'react_flinch_b', once: true }, startle: { a: 'react_flinch_up', layer: 'upper', once: true }, hands_up_still: { a: 'react_hands_up_a', b: 'react_hands_up_b' },
  cower: { a: 'react_cower' }, duck: { a: 'react_duck' }, hold_face: { a: 'react_hold_face' }, back_off: { a: 'react_palm_out', layer: 'upper' }, dive_l: { a: 'react_dive_l', once: true }, dive_r: { a: 'react_dive_r', once: true },
  point: { a: 'react_point' }, shout_at: { a: 'react_shout', once: true }, kneel_by: { a: 'react_kneel' }, gawk: { a: 'react_gawk_a', b: 'react_gawk_b' }, tell: { a: 'react_tell', layer: 'upper', once: true },
};
/** reactions that are over by themselves: a caller that loops its actions must not loop these */
export const reactsOnce = (name: string) => !!REACT[name]?.once;
/** when a movement has a hand in a trouser pocket or at the medal on the chest (from, to: s): Character puts it there on the body there is */
/** a small thing between thumb and first finger: from when to when, each hand (Character.shareHands) */
const SHARE: Record<string, { l?: [number, number]; r: [number, number] }> = { tear_ring: { l: [0, 99], r: [0, 99] }, give_piece: { r: [0, 0.86] }, take_piece: { r: [0.8, 99] }, eat_piece: { r: [0, 99] } };
const PLACES: Record<string, { l?: [number, number][]; r?: [number, number][]; medal?: [number, number]; /** what is held is at the mouth */ mouth?: [number, number] }> = { eat_walk: { mouth: [2.05, 2.6] }, sip_walk: { mouth: [2.4, 3.4] }, eat: { mouth: [1.35, 1.85] }, wait_corner: { l: [[0.95, 99]], r: [[0.95, 10.0], [14.9, 99]], medal: [11.2, 13.9] }, g_shift_pockets: { l: [[0.75, 99]], r: [[0.75, 99]] }, habit_medal: { medal: [1.1, 3.4] }, rest_pockets: { l: [[0.4, 99]], r: [[0.4, 99]] } };
const STEPS = /^(form_waltz|react_(flinch_b|dive|shout)|fight_(punch|kick|shove)|hit_(head_(front|side)|belly|from_behind))/;
/** down on the ground, on the way there or up again: the body's weight is not on planted feet, and one passes into the next without
 *  the standing pose showing through between them */
const GROUND = /^(fall_down|fall_run|down|down_prone|get_up|get_up_prone)$/;
export const ACTIONS: Record<string, { clip: string; layer: 'full' | 'upper'; loop?: boolean; /** goes on into this one, held till then */ then?: string }> = {
  listen: { clip: 'Idle_Loop', layer: 'upper', loop: true }, hail_cab: { clip: 'hail_cab', layer: 'upper' }, toss_wrapper: { clip: 'toss_wrapper', layer: 'upper' }, eat: { clip: 'eat', layer: 'upper' }, shine_customer: { clip: 'shine_customer', layer: 'full', loop: true }, monte_shuffle: { clip: 'monte_shuffle', layer: 'upper', loop: true }, hit_head_upper: { clip: 'Hit_Head', layer: 'upper' }, hit_chest: { clip: 'Hit_Chest', layer: 'upper' }, hit_knockback: { clip: 'Hit_Knockback', layer: 'full' }, hit_back: { clip: 'hit_back', layer: 'upper' }, hit_arm_l: { clip: 'hit_arm_l', layer: 'upper' }, hit_arm_r: { clip: 'hit_arm_r', layer: 'upper' }, knee_drop_l: { clip: 'knee_drop_l', layer: 'full' }, knee_drop_r: { clip: 'knee_drop_r', layer: 'full' }, plead: { clip: 'plead', layer: 'full', loop: true }, crawl: { clip: 'crawl', layer: 'full', loop: true }, punch_light: { clip: 'Punch_Jab', layer: 'upper' }, punch_heavy: { clip: 'Punch_Cross', layer: 'upper' }, inspect: { clip: 'inspect', layer: 'full', loop: true }, shove: { clip: 'shove', layer: 'upper', loop: true }, exchange_details: { clip: 'exchange_details', layer: 'upper', loop: true }, play_cards: { clip: 'play_cards', layer: 'full', loop: true }, cooloff: { clip: 'cooloff', layer: 'full', loop: true }, slumped: { clip: 'slumped', layer: 'full', loop: true }, sweep: { clip: 'sweep', layer: 'full', loop: true }, drunk_sway: { clip: 'drunk_sway', layer: 'upper', loop: true }, check_watch: { clip: 'cs.m01.teddy_check_watch', layer: 'upper' }, wave: { clip: 'cs.m01.mayhew_wave', layer: 'upper' }, reload: { clip: 'Pistol_Reload', layer: 'upper' }, shoot: { clip: 'Pistol_Shoot', layer: 'upper' }, sit_stoop: { clip: 'sit_stoop', layer: 'full', loop: true }, sit_grass: { clip: 'sit_grass', layer: 'full', loop: true }, climb_ledge: { clip: 'ClimbUp_1m', layer: 'full' }, roll: { clip: 'Roll', layer: 'full' },
  vault: { clip: 'vault', layer: 'full' }, vault_turnstile: { clip: 'vault', layer: 'full' }, climb: { clip: 'climb', layer: 'full' }, fence: { clip: 'fence', layer: 'full' },
  ladder: { clip: 'ladder', layer: 'full', loop: true }, ladder_pull: { clip: 'ladder_pull', layer: 'full' }, ladder_hold: { clip: 'ladder_hold', layer: 'full', loop: true }, hang: { clip: 'hang', layer: 'full', loop: true },
  drop_land: { clip: 'drop_land', layer: 'full' }, drop_roll: { clip: 'Roll', layer: 'full' }, roof_jump: { clip: 'roof_jump', layer: 'full' },
  smoke: { clip: 'smoke', layer: 'upper', loop: true }, light_up: { clip: 'light_up', layer: 'upper' }, read_paper: { clip: 'read_paper', layer: 'upper', loop: true },
  lean_wall: { clip: 'lean_wall', layer: 'full', loop: true }, fan: { clip: 'fan_heat', layer: 'upper', loop: true }, argue: { clip: 'argue', layer: 'upper', loop: true },
  vendor: { clip: 'vendor_work', layer: 'upper', loop: true }, flinch: { clip: 'flinch', layer: 'full' }, cower: { clip: 'cower', layer: 'full', loop: true },
  rubberneck: { clip: 'rubberneck', layer: 'full', loop: true }, stumble: { clip: 'stumble', layer: 'full' }, jump: { clip: 'Jump_Start', layer: 'full' },
  land: { clip: 'Jump_Land', layer: 'full' }, hit: { clip: 'Hit_Chest', layer: 'full' }, hit_head: { clip: 'Hit_Head', layer: 'full' }, knockback: { clip: 'Hit_Knockback', layer: 'full' },
  die: { clip: 'Death01', layer: 'full' }, ...Object.fromEntries(SEATS.map((_, k) => [`seat_${k}`, { clip: `seat_${k}`, layer: 'full' as const, loop: true }])), sit: { clip: 'Sitting_Idle_Loop', layer: 'full', loop: true }, sit_talk: { clip: 'Sitting_Talking_Loop', layer: 'full', loop: true },
  interact: { clip: 'Interact', layer: 'upper' }, pickup: { clip: 'PickUp_Table', layer: 'full' }, phone: { clip: 'Idle_TalkingPhone_Loop', layer: 'upper', loop: true },
  nod: { clip: 'Yes', layer: 'upper' }, shake_head: { clip: 'Idle_No_Loop', layer: 'upper' }, fold_arms: { clip: 'Idle_FoldArms_Loop', layer: 'upper', loop: true },
  drink: { clip: 'Consume', layer: 'upper' }, push_cart: { clip: 'Push_Loop', layer: 'full', loop: true }, push_rack: { clip: 'Walk_Carry_Loop', layer: 'upper', loop: true }, carry: { clip: 'Walk_Carry_Loop', layer: 'upper', loop: true },
  drive: { clip: 'Driving_Loop', layer: 'full', loop: true }, kneel_fix: { clip: 'Fixing_Kneeling', layer: 'full', loop: true }, throw: { clip: 'OverhandThrow', layer: 'upper' },
  wave_off: { clip: 'wave_off', layer: 'upper', loop: true }, hands_up: { clip: 'hands_up', layer: 'upper', loop: true }, flag_down: { clip: 'flag_down', layer: 'upper', loop: true }, block_impact: { clip: 'block_impact', layer: 'upper' }, disarm: { clip: 'disarm_body', layer: 'full' }, disarmed: { clip: 'disarmed_body', layer: 'full' }, wave_off_bullhorn: { clip: 'wave_off_bullhorn', layer: 'upper', loop: true },
  // street vendors (sim triggers: docs/SIM_PROGRESS.md "Street vendors")
  vendor_serve: { clip: 'vendor_serve', layer: 'upper' }, vendor_call: { clip: 'vendor_call', layer: 'upper' }, vendor_shout: { clip: 'vendor_shout', layer: 'upper' },
  duck_cart: { clip: 'duck_cart', layer: 'full', loop: true }, right_cart: { clip: 'right_cart', layer: 'full' }, shine_shoes: { clip: 'shine_shoes', layer: 'full', loop: true },
  deal_cards: { clip: 'deal_cards', layer: 'full', loop: true }, queue: { clip: 'queue_wait', layer: 'full', loop: true }, pay: { clip: 'pay', layer: 'upper' },
  watch: { clip: 'watch_lean', layer: 'full', loop: true }, eat_walk: { clip: 'eat_walk', layer: 'upper', loop: true }, sip_walk: { clip: 'sip_walk', layer: 'upper', loop: true }, umbrella: { clip: 'umbrella', layer: 'upper', loop: true }, pick_up: { clip: 'pick_up', layer: 'full' },
  shove_run: { clip: 'shove_run', layer: 'full' }, fall_down: { clip: 'fall_down', layer: 'full' }, fall_run: { clip: 'fall_run', layer: 'full', then: 'down_prone' }, down_prone: { clip: 'down_prone', layer: 'full', loop: true }, get_up_prone: { clip: 'get_up_prone', layer: 'full' }, down: { clip: 'down_lie', layer: 'full', loop: true }, lie_bed: { clip: 'lie_bed', layer: 'full', loop: true }, get_up: { clip: 'get_up', layer: 'full' }, angry: { clip: 'argue', layer: 'upper', loop: true },
  ride: { clip: 'ride_sit', layer: 'full', loop: true },
  car_enter_l: { clip: 'car_enter_l', layer: 'full' }, car_exit_l: { clip: 'car_exit_l', layer: 'full' }, pulled_out: { clip: 'pulled_out', layer: 'full' },
  car_enter_r: { clip: 'car_enter_r', layer: 'full' }, car_exit_r: { clip: 'car_exit_r', layer: 'full' }, pulled_out_r: { clip: 'pulled_out_r', layer: 'full' },
  idle_pockets: { clip: 'idle_pockets', layer: 'full', loop: true }, idle_hands_behind: { clip: 'idle_hands_behind', layer: 'full', loop: true }, idle_heat: { clip: 'idle_heat', layer: 'full', loop: true },
};

/** Measured stance-foot travel per warped cycle vs. the clip's root travel (tools/characters/scratch/slide.ts). */
export let STRIDE_CAL = 0.87;
export function setStrideCal(v: number) { STRIDE_CAL = v; }
const MIRROR = JOINTS.map((j) => { const n = j.name; const m = n.endsWith('_l') ? n.slice(0, -2) + '_r' : n.endsWith('_r') ? n.slice(0, -2) + '_l' : n; return JI[m]; });
const FINGER_MASK = (() => { const m = new Uint8Array(NUM_JOINTS); JOINTS.forEach((j, i) => { if (/^(thumb|index|middle|ring|pinky)_/.test(j.name)) m[i] = 255; }); return m; })();
const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export class Animator {
  readonly pose = new Pose();
  private tmp = new Pose(); private tmp2 = new Pose(); private neutral = new Pose();
  private lib: AnimLibrary;
  private c: Record<string, number> = {};
  private upperMask = new Uint8Array(NUM_JOINTS);
  /** weapon state, driven by Character: ready (drawn), aim, pitch (-1 down .. 1 up), long gun */
  readonly gun = { ready: false, aim: false, pitch: 0, long: false, readyW: 0, aimW: 0 };
  private gunBuf = new Pose();
  /** the pistol clips' upper body without the lower spine (their spine leans the torso far back) */
  private gunMask = new Uint8Array(NUM_JOINTS);
  /** Rest pelvis offset from the root (character metres). */
  private restPelvis: [number, number, number];
  private pelvisScale: number;
  private p: Personality;
  // locomotion state
  private speed = 0; private vx = 0; private vz = 0; private phase = 0; private strafePhase = 0; private turnPhase = 0;
  private heading = 0; private turnRate = 0; private accel = 0; private lateralAcc = 0; private grounded = true; private mode: LocoMode = 'walk';
  /** the captured walk this person has (-1: the stock walk), the stride of its loop they are on, and how much of it shows */
  private walk = -1; private run = -1; private lap = 0; private natural = 0; private armSwing = 1; private tempo = 1;
  /** the first step out of a stand (start_a, start_b): which clip, mirrored or not, the way gone and the time in it */
  /** the leg that carries the weight (Character's foot IK sets it) */
  standsOn: 'l' | 'r' = 'l';
  private rawFwd = 0; private rawSpeed = 0; private first: { clip: number; flip: boolean; d: number; t: number } | null = null; private stood = 1; private lead = 0; private starts: number[] = [];
  /** what was left over of the last pose when a captured clip handed on to the next: it fades out over HAND_ON seconds */
  private carry = new Pose(); private carryT = 9; private carryFoot = new Float32Array(6); private lastWalk = new Pose();
  private idleClip: number; private time = 0; private airTime = 0;
  private actions: Action[] = [];
  private events: AnimEvent[] = [];
  private lastPhase = 0; private lastLoop = -1; private firstX = 0;
  private cadenceBoost = 1;
  /** Hand shapes held over every clip (props gripped, otherwise relaxed); see setHands(). */
  private hands: Record<'l' | 'r', 'relaxed' | 'grip' | 'pinch'> = { l: 'relaxed', r: 'relaxed' };
  private handPose = new Pose();
  setHands(l: 'relaxed' | 'grip' | 'pinch', r: 'relaxed' | 'grip' | 'pinch') { this.hands = { l, r }; this.buildHandPose(); }
  /** Rest joint positions (character space) for anatomically correct finger curl axes. */
  restJoints: Float32Array | null = null;
  /** a hand closed round something, both sides (joint-local) */
  readonly fistPose = new Pose();
  /** seated: how far the table or counter stands above the seat (m); undefined: as most do (seated.ts TABLE_UP) */ tableUp?: number;
  /** the axis each wrist bends about, toward the palm */
  private wrist = { l: [0, 0, 0], r: [0, 0, 0] };
  private buildHandPose() { this.shapeHands(this.handPose, this.hands); this.shapeHands(this.fistPose, { l: 'grip', r: 'grip' }); }
  private shapeHands(p: Pose, hands: Record<'l' | 'r', 'relaxed' | 'grip' | 'pinch'>) {
    p.identity();
    const RJ = this.restJoints;
    const D = Math.PI / 180;
    const put = (j: number, ax: number[], deg: number) => {
      const a = (deg * D) / 2, s2 = Math.sin(a);
      p.q.set([ax[0] * s2, ax[1] * s2, ax[2] * s2, Math.cos(a)], j * 4);
    };
    for (const side of ['l', 'r'] as const) {
      const shape = handShape(side, hands[side]);
      if (!RJ) continue;
      const jp = (n: string) => { const j = JI[n]; return [RJ[j * 3], RJ[j * 3 + 1], RJ[j * 3 + 2]]; };
      const sub = (a: number[], b: number[]) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
      const nrm = (a: number[]) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
      const cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
      const knuckles = nrm(sub(jp(`index_01_${side}`), jp(`pinky_01_${side}`)));
      const along = nrm(sub(jp(`middle_01_${side}`), jp(`hand_${side}`)));
      // palm faces the thigh at rest (medial): pick the knuckle-axis sign that curls the tips that way
      let palm = nrm(cross(along, knuckles));
      const medial = side === 'l' ? -1 : 1;
      if (palm[0] * medial < 0) palm = palm.map((x) => -x);
      // rotating `along` about +knuckles by +θ moves it along cross(knuckles, along)
      const dirOfPositive = cross(knuckles, along);
      const sign = dirOfPositive[0] * palm[0] + dirOfPositive[1] * palm[1] + dirOfPositive[2] * palm[2] > 0 ? 1 : -1;
      for (const f of ['index', 'middle', 'ring', 'pinky']) for (const k of [1, 2, 3]) {
        const n = `${f}_0${k}_${side}`; const e = shape[n]; if (!e) continue;
        put(JI[n], knuckles, sign * Math.abs(e[2]));
        // the body was sculpted with its fingers spread; at rest they lie beside the middle one
        if (k === 1 && f !== 'middle') {
          const flat = (q: string) => { const d = nrm(sub(jp(`${q}_02_${side}`), jp(`${q}_01_${side}`))), o = d[0] * palm[0] + d[1] * palm[1] + d[2] * palm[2]; return nrm([d[0] - palm[0] * o, d[1] - palm[1] * o, d[2] - palm[2] * o]); }, a = flat(f), b = flat('middle'), c = cross(a, b);
          rotLocalAfter(p, JI[n], palm, Math.asin(Math.max(-1, Math.min(1, c[0] * palm[0] + c[1] * palm[1] + c[2] * palm[2]))) * TOGETHER);
        }
      }
      if (hands[side] === 'relaxed') { this.wrist[side][0] = knuckles[0] * sign; this.wrist[side][1] = knuckles[1] * sign; this.wrist[side][2] = knuckles[2] * sign; }
      // thumb: curls across the palm about the finger direction axis
      for (const k of [1, 2, 3]) { const n = `thumb_0${k}_${side}`; const e = shape[n]; if (!e) continue; put(JI[n], along, (side === 'l' ? 1 : -1) * (Math.abs(e[1]) + Math.abs(e[2]))); }
      if (hands[side] === 'relaxed' && !OLD_THUMB) for (const [j, q] of thumbAtRest(RJ, side)) p.q.set(q, j * 4);
    }
  }
  /** Lean (radians) applied by the procedural layer, exposed for IK/debug. */
  lean = { pitch: 0, roll: 0 };
  /** gait weights for the upright-locomotion correction (set each update), and its strength (1 = calibrated; 0 = the raw clips) */
  private uprightW = { walk: 0, jog: 0, sprint: 0 };
  locoUpright = 1;
  /** 0..1: drunk (Character.setDrunk): a slow lateral roll and stagger on top of the lean */
  drunk = 0;
  /** Character.setLimp: injured leg and severity 0..1 */
  limp: { side: 'l' | 'r'; amount: number } | null = null;
  private limpW = 0;
  /** Stair gait (-1 down .. +1 up, set by the character from step cadence): higher knee lift on the swing leg, a forward lean going up. */
  stair = 0;
  /** Contact state per foot (true = planted) for foot locking. */
  readonly planted = { l: true, r: true };

  constructor(lib: AnimLibrary, restPelvis: [number, number, number], p: Personality) {
    this.lib = lib; this.p = p; this.restPelvis = restPelvis;
    this.pelvisScale = restPelvis[1] / lib.restPelvisHeight;

    for (const n of ['Walk_Loop', 'Walk_Formal_Loop', 'Jog_Fwd_Loop', 'Sprint_Loop', 'Crouch_Fwd_Loop', 'Crouch_Idle_Loop', 'Jump_Loop', 'idle_relaxed', 'idle_heat', 'idle_pockets', 'idle_hands_behind', 'strafe_l', 'turn_step']) this.c[n] = lib.get(n);
    for (const n of ['Pistol_Idle_Loop', 'Pistol_Aim_Neutral', 'Pistol_Aim_Up', 'Pistol_Aim_Down']) this.c[n] = lib.byName.get(n) ?? -1;
    for (const n of MASKS.upper) this.upperMask[JI[n]] = 255;
    for (const n of MASKS.upper) if (n !== 'spine_01' && n !== 'spine_02') this.gunMask[JI[n]] = 255;
    this.idleClip = p.heat > 0.7 && p.age > 30 ? this.c.idle_heat : this.c.idle_relaxed;
    clearAcc(this.neutral); this.lib.accumulate(this.c.idle_relaxed, 0, 1, this.neutral); normalizePose(this.neutral);
    this.walk = pickWalk(lib, p); this.lap = Math.floor(trait(p, 1) * 16); this.armSwing = 0.8 + 0.4 * trait(p, 2); this.tempo = ownBeat(p, this.walkName);
    { const r = [`run_${p.sex ?? 'm'}1`, `run_${p.sex ?? 'm'}2`].map((n) => lib.byName.get(n) ?? -1).filter((i) => i >= 0); this.run = this.walk < 0 || !r.length ? -1 : r[Math.floor(trait(p, 5) * r.length)]; }
    // (the first steps were filmed at a normal stride: short-stepping walkers go straight into their own)
    this.starts = this.walk < 0 || lib.clips[this.walk].info.speed < 0.7 || p.skirt ? [] : ['start_a', 'start_b'].map((n) => lib.byName.get(n) ?? -1).filter((i) => i >= 0);
    if (this.walk >= 0 && p.rest?.shift) {
      const S = p.sex ?? 'm', L = (re: RegExp) => lib.clips.map((c, i) => (re.test(c.info.name) ? i : -1)).filter((i) => i >= 0); this.calm = L(new RegExp(`^stand_${S}_calm`)); this.acts = L(new RegExp(p.carry ? `^stand_${S}_look` : `^stand_${S}_(?!calm)`)); // (with a briefcase or a bag nobody scratches a cheek: it came up to the chest and hung there, look critic, 31 Dec)
      if (this.calm.length) { this.st.rnd = Math.floor(trait(p, 4) * 1e9) | 1; this.st.cur = this.calm[Math.floor(this.roll() * this.calm.length)]; this.st.t = this.roll() * 0.8 * lib.clips[this.st.cur].info.duration; this.st.act = this.roll() * 60; }
    }
    this.time = Math.random() * 10;
    this.buildHandPose();
  }
  setRestJoints(j: Float32Array) {
    this.restJoints = j; this.buildHandPose();
    const d = (a: number, b: number) => Math.hypot(j[a * 3] - j[b * 3], j[a * 3 + 1] - j[b * 3 + 1], j[a * 3 + 2] - j[b * 3 + 2]), L = this.lib.legLength;
    this.legScale = L ? (d(JI.thigh_l, JI.calf_l) + d(JI.calf_l, JI.foot_l)) / L : this.pelvisScale;
  }
  /** this body's legs against those the captured clips were made on: how far its feet go in the same pose */
  private legScale = 1;

  idleName = '';
  /**
   * Standing with nothing to do: calm takes one after another, and about once a minute a small act (a look round, dust off a sleeve, a
   * hand to the face). People are stiller than game idles: a shift of weight every few minutes, a fidget a minute (docs/refs/movement-footage.md).
   */
  private calm: number[] = []; private acts: number[] = []; private st = { cur: 0, t: 0, prev: -1, pt: 0, act: 0, rnd: 1, pace: 1, fade: 0 }; private standN = 0;
  private roll() { const s = this.st; s.rnd = Math.imul(s.rnd ^ (s.rnd >>> 15), 0x2c1b3c6d) + 0x9e3779b9 | 0; const h = Math.imul(s.rnd ^ (s.rnd >>> 13), 0x297a2d39); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  private get stands() { return this.calm.length > 0 && !this.idleName; }
  /** standing with the hands somewhere (filmed, 15 to 19 s each; they come with the ambient pack): a man's own few. Not with something in the hands */
  private rests: number[] | null = null; /** 0..1: the hands are in the pockets, behind the back or folded */ private restHeld = 0;
  /** a lead's own stands, by name (walks.ts LEAD_RESTS); empty: chosen by who it is */
  restNames: string[] = [];
  private findRests() {
    if (this.rests || !this.lib.byName.has('rest_plain')) return; if (this.restNames.length) { this.setRests(this.restNames); return; } this.rests = []; if (this.p.sex === 'f' || this.p.carry || this.p.age > 74) return;
    const likes: [string, number][] = [['rest_plain', 1], ['rest_pockets', this.p.formal ? 0 : 0.9], ['rest_behind', this.p.age > 48 ? 0.6 : 0.15], ['rest_folded', 0.35], ['rest_clasped', this.p.age > 45 ? 0.7 : 0.2]];
    this.rests = likes.filter(([, w], i) => trait(this.p, 20 + i) < w).map(([n]) => this.lib.byName.get(n)!); this.calm = [...this.calm, ...this.rests];
  }
  private clasped = 0;
  /** 0..1 for each hand: folded with the other in front of the belly (Character brings them together on the body there is) */
  /** 0..1: a hand is in its trouser pocket, and the right one at the medal */
  readonly placed = { l: 0, r: 0, medal: 0, mouth: 0, behind: 0 };
  /** tearing, giving, taking or biting a small piece now: which, how far into it, how much of it is on; and the pinch of each hand. `hold`: the hand keeps something between its fingers (set from outside) */
  readonly share = { name: '', t: 0, w: 0, l: 0, r: 0 }; readonly hold = { l: 0, r: 0 };
  /** 0..1: how much of the picture this action has now */
  playedW(name: string) { let w = 0; for (const a of this.actions) if (a.name === name) w = Math.max(w, Math.min(1, a.w)); return w; }
  private sharing() {
    const H = this.share; H.name = ''; H.w = H.t = 0; let l = this.hold.l, r = this.hold.r;
    for (const a of this.actions) { const S = SHARE[a.name]; if (!S) continue; const w = Math.min(1, a.w), on = (k?: [number, number]) => (k ? sm(k[0] - 0.12, k[0] + 0.02, a.t + (k[0] ? 0 : 1)) * (1 - sm(k[1], k[1] + 0.16, a.t)) : 0); if (w > H.w) { H.name = a.name; H.t = a.t; H.w = w; } r += (on(S.r) - r) * w; if (S.l) l += (on(S.l) - l) * w; }
    H.l = l; H.r = r;
  }
  private places(moveW: number, dt: number) {
    this.sharing();
    const P = this.placed; P.medal = P.mouth = 0; const walk = this.walk >= 0 && this.lib.clips[this.walk].info.name === 'walk_pockets' ? this.natural * moveW : 0, on = (k: [number, number], t: number, d: number) => sm(k[0] - 0.4, k[0], t) * (1 - sm(k[1], k[1] + 0.35, t)) * (k[1] > d ? 1 - sm(d - 0.3, d, t) : 1);
    for (const s of ['l', 'r'] as const) {
      let w = this.pocketed * this.standN * (1 - moveW) + walk;
      for (const a of this.actions) { const c = this.lib.clips[a.clip].info, k = Math.min(1, a.w), p = PLACES[c.name]; let v = 0; if (p?.[s]) for (const q of p[s]!) v = Math.max(v, on(q, a.t, a.loop ? 98 : c.duration)); if (p?.mouth && s === 'r' && c.natural) P.mouth = Math.max(P.mouth, k * on(p.mouth, a.loop ? a.t % c.duration : a.t, 98)); if (p?.medal && s === 'r') P.medal = Math.max(P.medal, k * on(p.medal, a.t, 98)); w += (v - w) * k * (p?.mouth ? (s === 'r' ? 1 : 0) : p ? 1 : a.said ? (a.name === 'listen' ? 0 : a.said[s]) : 1); }
      P[s] = w * (1 - Math.max(this.gun.readyW, this.gun.aimW)) * (this.grounded ? 1 : 0);
    }
    { let w = this.atBack * this.standN * (1 - moveW) + (this.walk >= 0 && this.lib.clips[this.walk].info.name === 'walk_handsback' ? this.natural * moveW : 0); for (const a of this.actions) { const mine = this.lib.clips[a.clip].info.name === 'rest_behind' ? 1 : 0; w += (mine - w) * Math.min(1, a.w) * (a.said ? (a.name === 'listen' ? 0 : Math.max(a.said.l, a.said.r)) : 1); } const to = Math.min(1, Math.max(0, w)) * (this.grounded ? 1 : 0) * (this.tic ? 1 - this.tic.w : 1), free = 1 - Math.max(this.gun.readyW, this.gun.aimW); this.behindW += Math.max(-dt * 2.2, Math.min(dt * 1.3, to - this.behindW)); P.behind = sm(0, 1, this.behindW) * free; }
    const T = this.tic, m = T && PLACES[T.name]?.medal; if (T && m) { const k = T.w * on(m, T.t, 98); P.medal = Math.max(P.medal, k); P.r *= 1 - T.w * sm(0, 0.45, T.t) * (1 - sm(this.lib.clips[T.clip].info.duration - 0.55, this.lib.clips[T.clip].info.duration, T.t)); }
  }
  private pocketed = 0; private atBack = 0; private behindW = 0;
  clasp(s: 'l' | 'r') { let w = this.clasped * this.standN; for (const a of this.actions) w *= 1 - Math.min(1, a.w) * (a.said ? (a.name === 'listen' ? 0 : a.said[s]) : 1); return w; }
  /** goes over to one of these stands now (names of rest_ or stand_ clips; those not there are left out) and keeps to them */
  setRests(names: string[]) { const L = names.map((n) => this.lib.byName.get(n)).filter((i): i is number => i !== undefined); if (!L.length) return false; this.rests = L; this.calm = L; this.acts = []; const s = this.st; s.prev = s.cur; s.pt = s.t; s.fade = 0; s.cur = L[Math.floor(this.roll() * L.length)]; s.t = this.roll() * 3; return true; }
  /** into the next stand, from wherever this one is */
  private nextStand(act: boolean) {
    const s = this.st;
      const from0 = act ? this.acts : this.calm, from = this.talking ? from0.filter((i) => !NOT_TALKING.test(this.lib.clips[i].info.name)) : from0; if (!from.length) from.push(this.calm[0]); let n = from[Math.floor(this.roll() * from.length)]; if (n === s.cur) n = from[(from.indexOf(n) + 1) % from.length];
      if (act) s.act = 35 + this.roll() * 50; s.prev = s.cur; s.pt = s.t; s.fade = 0; s.cur = n; s.t = act ? 0 : this.roll() * 0.55 * this.lib.clips[n].info.duration; s.pace = act ? 1 : 0.84 + 0.32 * this.roll(); // (never the same few seconds twice at the same pace)
    
  }
  private standPose(dt: number): Pose {
    this.findRests();
    const s = this.st, c = this.lib.clips[s.cur].info; s.t += dt * s.pace; s.act -= dt;
    this.clasped += ((c.name === 'rest_clasped' ? 1 : 0) - this.clasped) * Math.min(1, dt * 3);
    this.pocketed += ((c.name === 'rest_pockets' ? 1 : 0) - this.pocketed) * Math.min(1, dt * 3); this.atBack += ((c.name === 'rest_behind' ? 1 : 0) - this.atBack) * Math.min(1, dt * 3);
    { const held = (c as { arms?: string }).arms === 'held' ? 1 : 0; this.restHeld += (held - this.restHeld) * Math.min(1, dt * 3); }
    if (s.t > c.duration - STAND_FADE) this.nextStand(s.act <= 0 && this.acts.length > 0);
    // nobody talks with the arms folded or behind the back for long: they come out
    if (s.prev < 0 && this.talking && NOT_TALKING.test(c.name) && s.t < c.duration - STAND_FADE) this.nextStand(false);
    const p = this.sampleAbs(s.cur, s.t); if (s.prev < 0) return p;
    s.pt = Math.min(this.lib.clips[s.prev].info.duration - 1e-3, s.pt + dt * 0.8); s.fade += dt; const k = s.fade / STAND_FADE; if (k >= 1) { s.prev = -1; return p; }
    this.standBuf.copy(p); const q = this.sampleAbs(s.prev, s.pt); blendInto(q, this.standBuf, k * k * (3 - 2 * k)); return q;
  }
  private get talking() { return this.actions.some((a) => a.said && a.target > 0 && a.name !== 'listen'); }
  private standBuf = new Pose();
  setIdle(name: string) { const i = this.lib.byName.get(name); if (i !== undefined) { this.idleClip = i; this.idleName = name; } }

  /** standing on its feet with the legs free (no locomotion, no full-body action): Character's turn stepper places the feet */
  get standing() { return this.speed < 0.06 && this.grounded && !this.actions.some((a) => a.layer === 'full' && a.w > 0.05 && a.name !== 'fight_guard' && !(this.marks && GAIT_CLIP.test(a.name))); } // (into a guard he steps, as on a turn)
  /** the root is walked along marks (Character sets it): gait clips give way to the locomotion layer, a carry keeps its arms */
  marks = false; private marksW = 0;
  /** smoothed heading rate (rad/s, + = toward +yaw) */
  get headingRate() { return this.turnRate; }
  setLocomotion(s: LocoInput, dt: number) {
    const ch = Math.cos(s.heading), sh = Math.sin(s.heading);
    // world → character (character faces +Z rotated by heading about +Y)
    const lx = s.velocity[0] * ch - s.velocity[2] * sh, lz = s.velocity[0] * sh + s.velocity[2] * ch;
    this.rawFwd = lz; this.rawSpeed = Math.sqrt(lx * lx + lz * lz);
    const k = 1 - Math.exp(-dt * 10);
    const prevSpeed = this.speed, prevVx = this.vx;
    this.vx += (lx - this.vx) * k; this.vz += (lz - this.vz) * k;
    this.speed = Math.sqrt(this.vx * this.vx + this.vz * this.vz);
    let dh = s.heading - this.heading; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
    this.turnRate += ((dt > 0 ? dh / dt : 0) - this.turnRate) * k;
    this.heading = s.heading;
    this.accel += ((dt > 0 ? (this.speed - prevSpeed) / dt : 0) - this.accel) * k;
    this.lateralAcc += ((this.turnRate * this.speed) + (dt > 0 ? (this.vx - prevVx) / dt : 0) * 0.3 - this.lateralAcc) * k;
    this.grounded = s.grounded; this.mode = s.mode;
  }

  /** Captured talking and listening (the ambient pack) for this person: 'talk:<mood>', 'listen', 'argue'. 0: not loaded, or a baked body, whose loops are short. */
  private spoken(name: string): number {
    if (this.walk < 0 || !this.p.rest?.shift || !/^(talk:|listen$|argue$)/.test(name)) return 0;
    if (this.lib.wantAmbient && !this.lib.byName.has('talk_m_neutral_1')) { const w = this.lib.wantAmbient; this.lib.wantAmbient = null; w(); return 0; }
    const S = this.p.sex ?? 'm', mood = name === 'argue' ? 'angry' : MOOD[name.slice(5)] ?? name.slice(5), L = (m: string) => [1, 2, 3].map((k) => this.lib.byName.get(name === 'listen' ? `listen_${S}_${k}` : `talk_${S}_${m}_${k}`) ?? 0).filter((i) => i > 0), have = L(mood), use = have.length ? have : L('neutral');
    return use.length ? use[Math.floor(this.roll() * use.length)] : 0;
  }
  /** hold: stays on its last frame until replaced or stopped. over: the action before stays until this one covers it (seat to seat, with no standing body between). */
  play(name: string, opts: { loop?: boolean; blendIn?: number; speed?: number; hold?: boolean; over?: boolean; /** start this far into the clip (s) */ at?: number; /** another layer than the clip's own: a stance that needs the whole body, on the arms alone while walking */ layer?: 'full' | 'upper' } = {}): Promise<void> {
    const said = this.spoken(name); if (said) { for (const a of this.actions) if (a.layer === 'upper') { a.target = 0; a.done = true; a.resolve?.(); a.resolve = undefined; } return new Promise<void>((resolve) => { this.say(name, said, opts.loop ?? true, opts.speed ?? 1, opts.blendIn ?? 0.45, resolve); }); }
    const emo = name.startsWith('talk:') ? (this.lib.byName.has(name) ? name : 'talk:neutral') : null;
    const re = REACT[name], rc = re && (re.b && this.p.age < 60 && trait(this.p, 9) < 0.5 && this.lib.byName.has(re.b) ? re.b : re.a);
    // listening before the captured takes are there: as this person stands anyway (the stock idle's trunk on captured hips leaned back 15 degrees)
    const own = name === 'listen' && this.calm.length ? this.lib.clips[this.calm[0]].info.name : null;
    const def = own ? { clip: own, layer: 'upper' as const, loop: true } : rc && this.lib.byName.has(rc) ? { clip: rc, layer: re.layer ?? 'full' as const, loop: !re.once } : emo ? { clip: emo, layer: 'upper' as const, loop: true } : ACTIONS[name] ?? (this.lib.byName.has(name) ? { clip: name, layer: this.lib.clips[this.lib.get(name)].mask || this.lib.clips[this.lib.get(name)].info.upper ? 'upper' as const : 'full' as const, loop: /_Loop$/.test(name) || (!!this.lib.clips[this.lib.get(name)].info.upper && this.lib.clips[this.lib.get(name)].info.loop) } : null); // (a clip masked to the upper body plays over the walk or idle: Mayhew's wave replaced his walk)
    if (!def) return Promise.reject(new Error(`characters: unknown action ${name}`));
    const layer = opts.layer ?? def.layer;
    // replace any action on the same layer
    // (from one reaction into the next the first stays on under it: between the start and the raised hands people stood at ease for a moment)
    for (const a of this.actions) if (a.layer === layer) { if ((layer === 'full' || opts.over) && a.target > 0 && (opts.over || (rc && !!REACT[a.name]) || (GROUND.test(a.name) && GROUND.test(name)))) a.linger = true; a.target = 0; a.done = true; a.resolve?.(); a.resolve = undefined; }
    return new Promise<void>((resolve) => {
      const a: Action = { name, clip: name === 'get_up_prone' ? this.rise(def.clip) : this.lib.get(def.clip), t: opts.at ?? 0, w: 0, target: 1, loop: opts.loop ?? def.loop ?? false, layer, resolve, speed: opts.speed ?? 1 };
      // (the missions and the sim give a man 2.3 s to get up; filmed people took 2.4 to 3.3)
      if (name === 'get_up_prone') a.speed *= Math.max(1, Math.min(1.35, this.lib.clips[a.clip].info.duration / 2.45));
      (a as any).blendIn = opts.blendIn ?? 0.25; a.hold = opts.hold;
      if (PLACES[this.lib.clips[a.clip].info.name]?.mouth && this.lib.clips[a.clip].info.natural && (opts.blendIn ?? 1) > 0.02) { a.soft = 0; (a as { blendIn?: number }).blendIn = 0.62; } // (the hand comes up, it does not appear; the crowd's bake wants it at once)
      if (/^(pole|rally)_/.test(name) && (opts.blendIn ?? 1) > 0.02) { a.soft = 0; (a as { blendIn?: number }).blendIn = Math.max(0.75, opts.blendIn ?? 0); }
      if (opts.over && name.startsWith('seat_')) a.soft = 0;
      if (rc && !re.once) { a.soft = 0; (a as { blendIn?: number }).blendIn = Math.max(0.82, opts.blendIn ?? 0); }
      this.actions.push(a);
      if (a.loop) { /* looping actions resolve when replaced or stopped */ }
    });
  }
  /** one take of talking or listening. Talking, one hand or both take part, and the other stays where it rests (a trouser pocket); a take is left for another after 6 to 13 seconds, so none comes round again */
  private say(name: string, clip: number, loop: boolean, speed: number, blendIn: number, resolve?: () => void) {
    const listen = name === 'listen', x = this.roll(), both = x < 0.45, right = both || x < 0.86, d = this.lib.clips[clip].info.duration;
    const a: Action = { name, clip, t: this.roll() * d, w: 0, target: 1, loop, layer: 'upper', resolve, speed, said: { l: 0, r: 0, tl: listen ? 0 : both || !right ? 1 : 0, tr: listen ? 0 : right ? 1 : 0, rest: 2.5 + 4 * this.roll(), until: 6 + 7 * this.roll() } };
    if (!listen && !this.talking) { this.inhale = 0; a.said!.rest = -0.2; } (a as { blendIn?: number }).blendIn = blendIn; this.actions.push(a);
  }
  private sayMore(a: Action, dt: number) {
    const S = a.said!, listen = a.name === 'listen'; S.rest -= dt; S.until -= dt;
    // a rest between runs of gesture: the hands go back to where they stay (hands move about half of the time somebody talks)
    const resting = S.rest < 0; if (S.rest < -(0.9 + 1.4 * trait(this.p, 11 + (Math.floor(a.t) & 7)))) S.rest = 2.5 + 4.5 * this.roll();
    const k = 1 - Math.exp(-dt / 0.2); S.l += ((resting ? 0 : S.tl) - S.l) * k; S.r += ((resting ? 0 : S.tr) - S.r) * k;
    if (S.until < 0 && a.loop && a.target > 0) { let n = this.spoken(a.name); for (let i = 0; i < 4 && n === a.clip; i++) n = this.spoken(a.name); if (!n) return; const res = a.resolve; a.resolve = undefined; a.target = 0; a.done = true; (a as { blendIn?: number }).blendIn = 1.3; this.say(a.name, n, true, a.speed, 1.3, res); const b = this.actions[this.actions.length - 1].said!; b.l = S.l; b.r = S.r; if (listen && this.roll() < 0.5) this.nod = 0.4; }
  }
  /** a listener's nod or thought (filmed), over everything else on the head: seconds until the next, and the one going on */
  private nod = 3; private nodding: { clip: number; t: number } | null = null; private lastNod = 0;
  private nods(out: Pose, dt: number) {
    let w = 0; for (const a of this.actions) if (a.name === 'listen' && a.said) w = Math.max(w, Math.min(1, a.w)); if (w < 0.05) { this.nodding = null; return; }
    if (!this.nodding) { this.nod -= dt; if (this.nod > 0) return; const n = 1 + Math.floor(this.roll() * 3), i = this.lib.byName.get(`nod_${n === this.lastNod ? 1 + (n % 3) : n}`); this.lastNod = n; this.nod = 4 + 7 * this.roll(); if (i === undefined) return; this.nodding = { clip: i, t: 0 }; }
    const N = this.nodding, d = this.lib.clips[N.clip].info.duration; N.t += dt; if (N.t >= d) { this.nodding = null; return; }
    // only its movement about its own mean goes on top
    const p = this.sampleAbs(N.clip, N.t), m = this.lib.mean(N.clip), k = w * sm(0, 0.3, N.t) * (1 - sm(d - 0.4, d, N.t));
    for (const j of [JI.neck_01, JI.Head]) { const o = j * 4; QI[0] = -m.q[o]; QI[1] = -m.q[o + 1]; QI[2] = -m.q[o + 2]; QI[3] = m.q[o + 3]; mulQ(QC, QI, 0, p.q, o); const s = QC[3] < 0 ? -1 : 1; let l = 0; for (let c = 0; c < 4; c++) { QR[c] = c < 3 ? QC[c] * s * k : 1 - k + QC[c] * s * k; l += QR[c] * QR[c]; } l = Math.sqrt(l) || 1; for (let c = 0; c < 4; c++) QR[c] /= l; mulQ(QC, out.q, o, QR, 0); for (let c = 0; c < 4; c++) out.q[o + c] = QC[c]; }
  }
  /** the habit that comes by itself now and then (walks.ts LEAD_HABITS), and the one going on */
  ownHabit = ''; private tic: { clip: number; t: number; name: string; w: number } | null = null; private ticIn = 9;
  /** a small habit of the arms, over standing, listening or talking (habit_cuff, habit_ring, habit_bracelet, habit_medal) */
  habit(name: string) { if (name === 'habit_count') { if (this.p.carry && this.p.carry !== 'bag') return false; this.tic = { clip: -1, t: 0, name, w: 0 }; return true; } const i = this.lib.byName.get(name); if (i === undefined || this.p.carry) return false; this.tic = { clip: i, t: 0, name, w: 0 }; return true; }
  /** 0..1: the right hand is at the left wrist (cuff, bracelet) or at its fingers (ring); Character brings it there on the body there is */
  touch(): { w: number; along: number } { const T = this.tic, at = T && TOUCH[T.name]; return at ? { w: T.w * sm(at[0] - 0.35, at[0], T.t) * (1 - sm(at[1], at[1] + 0.4, T.t)), along: at[2] } : { w: 0, along: 0 }; }
  private tics(out: Pose, dt: number, moveW: number) {
    let busy = moveW > 0.05 || !this.grounded || this.gun.readyW > 0.05 || this.gun.aimW > 0.05; for (const a of this.actions) if (a.w > 0.05 && a.target > 0 && !(a.said && a.said.l < 0.1 && a.said.r < 0.1)) busy = true;
    if (!this.tic) { if (this.ownHabit && !busy && (this.ticIn -= dt) < 0) { this.ticIn = 28 + 45 * this.roll(); this.habit(this.ownHabit); } return; }
    const T = this.tic, d = T.clip < 0 ? COUNT[0] + 4 * COUNT[1] + 0.3 : this.lib.clips[T.clip].info.duration; T.t += dt; T.w += ((busy ? 0 : 1) - T.w) * Math.min(1, dt * 6); if (T.t >= d || (busy && T.w < 0.02 && T.t > 0.5)) { this.tic = null; return; }
    if (T.clip < 0) return; // (fingers only: counting)
    const p = this.sampleAbs(T.clip, T.t), k = T.w * sm(0, 0.45, T.t) * (1 - sm(d - 0.55, d, T.t)); if (T.name !== 'habit_medal') blendInto(out, p, k, ARM_MASK.l); blendInto(out, p, k, ARM_MASK.r); // (eyes and head go on with the other person: a habit is not looked at)
  }
  /** Delphine counts: the thumb goes to one fingertip of the right hand after the other, low at her side, her eyes elsewhere */
  private tips: Touching[] | null = null; /** 0..1: thumb and first finger of the right hand hold something small (Character.eat); `curl`: how far the other three are closed */ pinch = 0; curl = 1;
  private tipsL: Touching[] | null = null;
  private counting(out: Pose) {
    if (this.restJoints && (this.share.l > 0.01 || this.share.r > 0.01)) for (const s of ['l', 'r'] as const) { const w = this.share[s]; if (w < 0.01) continue; const T = s === 'l' ? (this.tipsL ??= touchTips(this.restJoints, 'l')) : (this.tips ??= touchTips(this.restJoints, 'r')), p = new Map<number, [number, number, number, number]>([...T[3].finger, ...T[2].finger, ...T[1].finger, ...T[0].finger, ...T[0].thumb]); for (const [j, q] of p) { const o = j * 4, a = out.q, d = a[o] * q[0] + a[o + 1] * q[1] + a[o + 2] * q[2] + a[o + 3] * q[3] < 0 ? -1 : 1, k = /index|thumb/.test(JOINTS[j].name) ? w : w * 0.72; let n = 0; for (let c = 0; c < 4; c++) { a[o + c] += (d * q[c] - a[o + c]) * k; n += a[o + c] ** 2; } n = 1 / Math.sqrt(n || 1); for (let c = 0; c < 4; c++) a[o + c] *= n; } }
    const T = this.tic, count = T?.name === 'habit_count' && T.w > 0.01; if ((!count && this.pinch < 0.01) || !this.restJoints) return; this.tips ??= touchTips(this.restJoints, 'r');
    const to = (e: [number, [number, number, number, number]][], w: number) => { for (const [j, q] of e) { const o = j * 4, a = out.q, s = a[o] * q[0] + a[o + 1] * q[1] + a[o + 2] * q[2] + a[o + 3] * q[3] < 0 ? -1 : 1; let l = 0; for (let k = 0; k < 4; k++) { a[o + k] += (s * q[k] - a[o + k]) * w; l += a[o + k] ** 2; } l = 1 / Math.sqrt(l || 1); for (let k = 0; k < 4; k++) a[o + k] *= l; } };
    if (this.pinch > 0.01) { const [a, b, c, d] = this.tips; const k = this.pinch * this.curl; to(d.finger, k); to(c.finger, k); to(b.finger, k * 0.9); to(a.finger, this.pinch); to(a.thumb, this.pinch); }
    if (!count) return;
    const d = COUNT[0] + 4 * COUNT[1]; rotLocal(out, JI.lowerarm_r, -0.3 * T.w * sm(0, 0.4, T.t) * (1 - sm(d - 0.15, d + 0.3, T.t)), 0, 0); // (the hand a little forward, clear of the hip)
    this.tips.forEach((p, i) => { const t = T.t - COUNT[0] - i * COUNT[1], w = T.w * sm(-0.3, -0.04, t); to(p.finger, w * (1 - sm(0.1, 0.36, t))); if (t > -0.3) to(p.thumb, w * (1 - (i === 3 ? sm(0.12, 0.45, t) : 0))); });
  }
  /** drawing breath: before somebody begins to speak the chest and the shoulders rise, and the hands wait */
  private inhale = 9;
  /** up off the ground the way people were filmed doing it: over a knee with a hand on the thigh when heavy or old, the hands walked back, or straight up over all fours */
  private rise(old: string) { const p = this.p, n = p.age > 50 || (p.girth ?? 0) > 0.06 ? 'b' : p.sex === 'f' ? 'c' : 'a'; return this.lib.byName.get(`rise_prone_${n}`) ?? this.lib.get(old); }
  stop(layer?: 'full' | 'upper') { for (const a of this.actions) if (!layer || a.layer === layer) { a.target = 0; a.done = true; a.resolve?.(); a.resolve = undefined; } }
  /** stands plainly, hands at the sides, from now on for a while */
  plain() { const s = this.st, i = this.calm.find((c) => !/^rest_(?!plain)/.test(this.lib.clips[c].info.name)); if (i !== undefined && this.lib.clips[s.cur].info.name !== this.lib.clips[i].info.name) { s.cur = i; s.t = 0; s.prev = -1; } this.clasped = this.pocketed = this.atBack = this.behindW = this.restHeld = 0; }
  /** an action gone at once, without fading (what it held is now held by something else) */
  cut(name: string) { this.actions = this.actions.filter((a) => a.name !== name); }
  /** the action currently playing (fading in or held) on a layer, or null */
  playing(layer: 'full' | 'upper') { for (let i = this.actions.length - 1; i >= 0; i--) { const a = this.actions[i]; if (a.layer === layer && a.target > 0) return a.name; } return null; }
  /** the standing body as it is before any action, kept while somebody sits down or gets up (Character.sitDown) */
  readonly upright = new Pose(); keepStand = false;
  /** the hips of the standing or walking body, before any action */
  readonly ownPelvis = [0, 0, 0];
  /** glances while walking (off for whoever is told where to look) */
  glances = true;
  private glance = { t: -1.5, len: 1, yaw: 0, nod: 0, side: 1 };
  /** how far a reload has the arms (0..1) */
  get reloadW() { let w = 0; for (const a of this.actions) if (a.layer === 'upper' && a.name.startsWith('reload')) w = Math.max(w, Math.min(1, a.w)); return w; }
  /** how far the full-body actions cover the standing or walking body (0..1) */
  get fullWeight() { let r = 1; for (const a of this.actions) if (a.layer === 'full') r *= 1 - Math.min(1, a.w); return 1 - r; }
  /** falling, lying or getting up (GROUND) */
  grounding = false;
  /** 0..1: at ease on a captured stand */
  get calmStand() { return this.standN; }
  /** on a captured walk, wholly */
  get walksCaptured() { return this.natural > 0.9; }
  get busy() { return this.actions.some((a) => a.target > 0 && a.layer === 'full'); }

  drainEvents(): AnimEvent[] { const e = this.events; this.events = []; return e; }

  /** Strides a second at a ground speed, before cadenceBoost. A captured walker keeps the step they were filmed with: length and cadence
   *  grow together (the walk ratio), so the cadence goes with the square root of the speed; halfway between their own ratio and people's
   *  usual one (many styles were filmed at 0.6 m/s in a small studio, and at street pace their own steps came out hurried). */
  cadence(v: number, crouch = false) {
    const wRun = sm(2.0, 2.7, v), legs = Math.sqrt(this.pelvisScale), wi = this.walk >= 0 && !crouch ? this.lib.clips[this.walk].info : null;
    const cWalk = wi ? Math.sqrt(((wi.cycles ?? 1) / wi.duration) * Math.sqrt(Math.max(0.2, v) / (wi.speed * this.legScale)) * Math.sqrt(Math.max(0.2, v) / (WALK_RATIO * this.legScale)) / 120) / Math.sqrt(this.p.stride) : (0.55 + 0.27 * v) / this.p.stride / legs;
    // (runners keep nearly the same step rate and lengthen the stride)
    const ri = this.run >= 0 && !crouch ? this.lib.clips[this.run].info : null, cRun = ri ? (1 / ri.duration) * Math.pow(Math.max(1.5, v) / (ri.speed * this.legScale), 0.25) / Math.sqrt(this.p.stride) : (1.25 + 0.04 * v) / this.p.stride / legs;
    return Math.max(0.35, ((1 - wRun) * cWalk * this.tempo + wRun * cRun) * (crouch ? 0.8 : 1));
  }
  /** strides a second as played now (a walk past its longest step quickens instead) */
  get cadenceNow() { return this.cadence(Math.abs(this.vz), this.mode === 'crouch') * this.cadenceBoost; }
  /** the captured walk this person has ('' = the stock walk), and whether it keeps the hands somewhere */
  get walkName() { return this.walk < 0 ? '' : this.lib.clips[this.walk].info.name; }
  /** the fastest this person walks at ease (m/s): past about 1.6 times the pace their walk was filmed at, it strains. The sim should keep them under it. */
  get easyPace() { return this.walk < 0 ? 1.6 : easyPace(this.lib, this.walk) * this.legScale; }
  get handsHeld() { return this.walk >= 0 && !!this.lib.clips[this.walk].info.arms; }
  setWalk(name: string) { this.beat = 0; const i = this.lib.byName.get(name); if (i !== undefined && this.lib.clips[i].info.natural) { this.walk = i; this.tempo = ownBeat(this.p, name); } }

  update(dt: number) {
    this.time += dt;
    const lib = this.lib, out = this.pose;
    const v = this.speed;
    const fwd = this.vz, side = this.vx;
    const fwdAbs = Math.abs(fwd);
    // --- gait weights ---------------------------------------------------------------------------
    const crouch = this.mode === 'crouch';
    // (a player is at full speed within a tenth of a second: the body takes a little longer than that to leave its stand, or come to it)
    // (the smoothed speed runs on for a tenth of a second after a dead stop: the body's own counts)
    { const to = sm(0.06, 0.35, this.walk >= 0 ? Math.min(v, this.rawSpeed + 0.12) : v), k = this.walk >= 0 ? dt * 5.5 : 1; this.halting = this.walk >= 0 && to < 1 && to < this.moveW - 1e-4; this.moveW += Math.max(-k, Math.min(k, to - this.moveW)); }
    const moveW = this.moveW;
    this.standN = this.stands && !crouch ? 1 - moveW : 0;
    const wRun = sm(2.0, 2.7, fwdAbs), wSprint = sm(5.0, 6.0, fwdAbs);
    const wWalk = 1 - wRun;
    const wJog = wRun * (1 - wSprint);
    // (the corrections belong to the stock gaits, and to the keyed full-body actions done on the move, which were keyed with them on)
    let keyed = 0; for (const a of this.actions) if (a.layer === 'full' && !lib.clips[a.clip].info.natural) keyed = Math.max(keyed, a.w);
    const uw = this.uprightW, cw = crouch ? 0 : this.walk >= 0 ? keyed : 1, cr = crouch ? 0 : this.run >= 0 ? keyed : 1; uw.walk = moveW * wWalk * cw; uw.jog = moveW * wJog * cr; uw.sprint = moveW * wSprint * cr;
    // cadence (cycles/s) from human gait data: walking ≈ 0.55 + 0.27 v, running ≈ 1.25 + 0.04 v
    const wi = this.walk >= 0 && !crouch ? lib.clips[this.walk].info : null, wc = wi?.cycles ?? 1;
    const ri = this.run >= 0 && wi ? lib.clips[this.run].info : null;
    this.natural = wi ? moveW * (ri ? 1 : wWalk) : 0;
    // slowing down, people keep the beat and put the last step down short; the beat fell with the speed, and the leading foot hung in the air in slow motion
    const beat = this.cadence(fwdAbs, crouch), cps = wi && wRun < 0.5 && this.rawSpeed > 0.1 ? Math.max(beat, this.beat - (this.rawSpeed < v - 0.01 ? BEAT_FALL : 2.5) * dt) : beat; this.beat = cps;
    // --- the first step: out of a stand, forward, at a walk; played by the way gone, not by time
    if (this.first) {
      const F = this.first, c = lib.clips[F.clip].info, D = c.dist!, was = F.t; F.d += Math.max(0, this.rawFwd) * dt / this.legScale;
      let i = Math.floor(F.t * c.fps); while (i < D.length - 1 && D[i + 1] < F.d) i++;
      const u = i < D.length - 1 && D[i + 1] > D[i] ? Math.max(0, Math.min(1, (F.d - D[i]) / (D[i + 1] - D[i]))) : 0;
      F.t = Math.max(was, (i + u) / c.fps);
      if (v < 0.12 || !this.grounded || crouch || wRun > 0.5 || Math.abs(side) > Math.abs(fwd) || fwd < 0) { this.first = null; if (v >= 0.12) this.keepCarry(); }
      else if (F.d >= D[D.length - 1]) { this.phase = F.flip ? 0.5 : 0; this.lap++; this.first = null; this.keepCarry(); }
    } else if (this.starts.length && this.stood > 0.25 && v > 0.12 && fwd > 0 && this.grounded && !crouch && wRun < 0.5 && Math.abs(side) < 0.5 * fwd) {
      this.first = { clip: this.starts[Math.floor(trait(this.p, 3) * this.starts.length)], flip: ((this.lap + (this.p.rest?.seed ?? 0)) & 1) === 1, d: (this.lead + Math.max(0, this.rawFwd) * dt) / this.legScale, t: 0 };
    }
    // set off again too soon for a first step: the walk begins on the leg that stands, the other about to swing
    else if (wi && moveW < 0.05 && this.rawSpeed > 0.05 && !this.halting && v < 0.5) this.phase = this.standsOn === 'l' ? 0.04 : 0.54;
    this.lead = v < 0.12 ? this.lead + Math.max(0, this.rawFwd) * dt : 0; if (this.rawFwd < 0.01) this.lead = 0;
    this.stood = v < 0.08 ? this.stood + dt : 0;
    const dir = fwd >= -0.05 ? 1 : -1, np = this.phase + dt * cps * this.cadenceBoost * dir;
    if (np >= 1) this.lap = (this.lap + 1) % 5040; else if (np < 0) this.lap = (this.lap + 5039) % 5040;
    this.phase = (np + 10) % 1;
    // stride warp: amplitude so that stride (m per cycle) = v / cps, on this body's legs
    const formal = this.p.formal;
    const walkClip = formal ? this.c.Walk_Formal_Loop : this.c.Walk_Loop;
    const stock = wi ? wRun : 1, clipStride = (crouch ? strideOf(lib, this.c.Crouch_Fwd_Loop) : (wi ? 0 : wWalk) * strideOf(lib, walkClip) + wJog * strideOf(lib, this.c.Jog_Fwd_Loop) + wSprint * strideOf(lib, this.c.Sprint_Loop)) / Math.max(1e-3, stock) * this.pelvisScale * STRIDE_CAL;
    const own = wi ? (wi.speed * wi.duration / wc) * this.legScale : 1;
    let kStride = (fwdAbs / cps) / Math.max(0.2, clipStride);
    // past the comfortable amplitude, people take faster steps rather than longer ones
    const most = this.p.skirt ? Math.min(1.45, 1.36 * this.legScale / own) : 1.45; // (a skirt lets a step of about 68 cm)
    const kRun = ri ? fwdAbs / cps / (ri.speed * ri.duration * this.legScale) : 0;
    const reach = wi ? (wRun > 0.5 ? (ri ? kRun / 1.28 : kStride / 1.3) : fwdAbs / cps / own / most) : kStride / 1.3;
    if (reach > 1) { this.cadenceBoost = reach; kStride = Math.min(kStride, 1.3); } else this.cadenceBoost = 1;
    kStride = Math.max(0.25, kStride);
    const kWalk = Math.max(0.25, Math.min(most, fwdAbs / cps / this.cadenceBoost / own));

    // --- base: idle ⊕ moving --------------------------------------------------------------------
    clearAcc(out);
    const idleW = 1 - moveW;
    if (idleW > 0) {
      // standing turns: the feet step in Character's turn stepper (footIK); ?oldturn: the generic turn_step loop (its lifts were
      // pinned by the foot locks: the feet pivoted on the spot and stayed behind)
      const turning = OLD_TURN && Math.abs(this.turnRate) > 0.6 && v < 0.3;
      if (turning) {
        const prev = this.turnPhase % 1;
        this.turnPhase += dt * Math.min(2.2, Math.abs(this.turnRate) * 0.9);
        addWeighted(out, this.sampleAbs(this.c.turn_step, (this.turnPhase % 1) * lib.clips[this.c.turn_step].info.duration), idleW);
        this.stepEvents(this.c.turn_step, prev, this.turnPhase % 1, 0.2);
      } else addWeighted(out, !crouch && this.stands ? this.standPose(dt) : this.sampleAbs(crouch ? this.c.Crouch_Idle_Loop : this.idleClip, this.time), idleW);
    }
    if (moveW > 0) {
      clearAcc(this.tmp);
      const fw = Math.abs(fwd) / Math.max(1e-3, Math.abs(fwd) + Math.abs(side));
      if (crouch) lib.accumulate(this.c.Crouch_Fwd_Loop, this.phase * lib.clips[this.c.Crouch_Fwd_Loop].info.duration, 1, this.tmp);
      else {
        if (wWalk > 0 && !wi) lib.accumulate(walkClip, this.phase * lib.clips[walkClip].info.duration, wWalk, this.tmp);
        if (wJog > 0 && !ri) lib.accumulate(this.c.Jog_Fwd_Loop, this.phase * lib.clips[this.c.Jog_Fwd_Loop].info.duration, wJog, this.tmp);
        if (wSprint > 0 && !ri) lib.accumulate(this.c.Sprint_Loop, this.phase * lib.clips[this.c.Sprint_Loop].info.duration, wSprint, this.tmp);
      }
      if (ri && wRun > 0) {
        lib.accumulate(this.run, this.phase * ri.duration, 1, this.tmp); normalizePose(this.tmp);
        this.absPelvis(this.tmp, this.run); this.stepOut(this.tmp, Math.max(0.3, Math.min(1.28, kRun / this.cadenceBoost)), this.run);
      } else if (crouch || !wi || wRun > 0) {
        normalizePose(this.tmp, wi ? wRun : 1);
        this.absPelvis(this.tmp, crouch ? this.c.Crouch_Fwd_Loop : this.c.Jog_Fwd_Loop);
        this.warp(this.tmp, kStride);
      }
      if (wi && wWalk > 0) {
        const w = this.tmp2; clearAcc(w);
        if (this.first) this.playFirst(w); else {
          lib.accumulate(this.walk, ((this.lap % wc) + this.phase) / wc * wi.duration, 1, w); normalizePose(w);
          this.absPelvis(w, this.walk); if (!OLD_HIPS) this.weigh(w, this.walk, v); this.stepOut(w, kWalk, this.walk);
          this.handOn(w, dt);
        }
        this.lastWalk.copy(w);
        if (wRun > 0) blendInto(this.tmp, w, wWalk); else this.tmp.copy(w);
      }
      // strafe component
      if (fw < 0.98) {
        clearAcc(this.tmp2);
        this.strafePhase = (this.strafePhase + dt * Math.max(0.6, Math.abs(side) / 0.9) + 10) % 1;
        lib.accumulate(this.c.strafe_l, this.strafePhase, 1, this.tmp2);
        normalizePose(this.tmp2);
        for (let k = 0; k < 3; k++) this.tmp2.pelvis[k] += this.restPelvis[k];
        if (side < 0) mirror(this.tmp2);
        blendInto(this.tmp, this.tmp2, 1 - fw);
      }
      addWeighted(out, this.tmp, moveW);
    }
    normalizePose(out);
    // footsteps from the locomotion phase
    if (moveW > 0.3 && this.grounded) {
      const ci = crouch ? this.c.Crouch_Fwd_Loop : wWalk >= 0.5 ? walkClip : ri ? this.run : wSprint > 0.5 ? this.c.Sprint_Loop : this.c.Jog_Fwd_Loop;
      if (wi && wWalk >= 0.5) {
        if (this.first) {
          const F = this.first, c = lib.clips[F.clip].info, x = F.t / c.duration, L = F.flip ? c.contacts.r : c.contacts.l, R = F.flip ? c.contacts.l : c.contacts.r;
          this.planted.l = inContact(L, x); this.planted.r = inContact(R, x);
          for (const [foot, iv] of [['l', L], ['r', R]] as const) for (const k of iv) if (k[0] > 0.02 && k[0] > this.firstX && k[0] <= x) this.events.push({ type: 'footstep', foot, speed: v });
          this.firstX = x; this.lastLoop = -1;
        } else {
        this.firstX = 0;
        const ph = ((this.lap % wc) + this.phase) / wc;
        this.stepEvents(this.walk, this.lastLoop < 0 ? ph : this.lastLoop, ph, v); this.lastLoop = ph;
        this.planted.l = inContact(wi.contacts.l, ph); this.planted.r = inContact(wi.contacts.r, ph);
        }
      } else {
        this.lastLoop = -1; this.stepEvents(ci, this.lastPhase, this.phase, v);
        const cc = lib.clips[ci].info.contacts;
        this.planted.l = inContact(cc.l, this.phase); this.planted.r = inContact(cc.r, this.phase);
      }
      // mostly sideways (jostled in a crowd): the sidestep's own contacts. By the walk's, a foot was held to the ground while the
      // sidestep swung it, and the legs crossed through each other. ?oldstance
      if (!OLD_STANCE && !crouch && Math.abs(side) > Math.abs(fwd)) { const sc = lib.clips[this.c.strafe_l].info.contacts, m = side < 0; this.planted.l = inContact(m ? sc.r : sc.l, this.strafePhase); this.planted.r = inContact(m ? sc.l : sc.r, this.strafePhase); }
      // coming to a halt: both feet hold where they are while the walk fades into the stand (with neither held, the fade dragged them
      // 25 to 38 cm); the stepper then brings them under the hips
      if (this.halting && Math.min(v, this.rawSpeed) < 0.35) this.planted.l = this.planted.r = true;
    } else { this.lastLoop = -1; this.planted.l = this.planted.r = true; }
    this.lastPhase = this.phase;
    // airborne
    if (!this.grounded) { this.airTime += dt; blendInto(out, this.sampleAbs(this.c.Jump_Loop, this.airTime), sm(0, 0.15, this.airTime)); this.planted.l = this.planted.r = false; }
    else this.airTime = 0;

    // a bag steadies the arm it hangs from: it hardly swings (it flew up to the chest in front and behind)
    if (this.p.carry === 'bag' && this.walk >= 0 && moveW > 0.01) { const m = this.lib.mean(this.walk); for (const j of [JI.upperarm_l, JI.lowerarm_l]) slerpJoint(out, m, j, 0.7 * moveW); }
    // walkers look about: every few seconds a glance to a window, the traffic or somebody passing, the head going 15 to 45 degrees and coming back, the chest a little with it
    if (this.p.rest?.shift && this.glances) {
      const g = this.glance; g.t += dt; const F = this.scared; if (g.t > g.len) { g.t = F ? -(0.7 + 1.8 * this.roll()) : -(2.5 + 6 * this.roll()); g.len = F ? 0.7 + 0.35 * this.roll() : 0.95 + 1.1 * this.roll(); const side = this.roll() < 0.62 ? g.side : -g.side; g.side = side; g.yaw = side * (F ? 1.25 + 0.3 * this.roll() : 0.26 + 0.52 * this.roll() ** 1.5); g.nod = F ? 0.05 : -0.05 + 0.16 * this.roll(); }
      let free = 1 - Math.max(this.gun.readyW, this.gun.aimW); for (const a of this.actions) free *= 1 - Math.min(1, a.w); const k = g.t > 0 ? sm(0, F ? 0.24 : 0.38, g.t) * (1 - sm(g.len - (F ? 0.3 : 0.45), g.len, g.t)) * free * moveW * (F ? 1 : 1 - sm(2.6, 3.6, Math.abs(this.vz))) : 0, c = F ? 0.3 : 0.12;
      if (k > 0.002) { rotLocal(out, JI.spine_03, 0, g.yaw * c * k, 0); rotLocal(out, JI.neck_01, 0, g.yaw * (0.88 - c) * 0.45 * k, 0); rotLocal(out, JI.Head, g.nod * k, g.yaw * (0.88 - c) * 0.55 * k, 0); }
    }
    // the head carried back over the shoulders, the face kept level: the base body was sculpted with it 3 cm ahead of them
    const back = NECK_BACK * (1 - 0.25 * sm(52, 66, this.p.age)); // (with the years the head comes forward again)
    rotLocal(out, JI.neck_01, -back, 0, 0); rotLocal(out, JI.Head, back, 0, 0);

    // --- actions --------------------------------------------------------------------------------
    if (this.keepStand) this.upright.copy(out);
    this.marksW += ((this.marks ? 1 : 0) - this.marksW) * Math.min(1, dt * 10);
    for (let k = 0; k < 3; k++) this.ownPelvis[k] = out.pelvis[k];
    let follow: { from: Action; name: string } | null = null;
    for (const a of this.actions) {
      const clip = lib.clips[a.clip];
      if (a.linger) { const n = this.actions[this.actions.length - 1]; if (n !== a && n.w < 0.97) a.target = 1; else { a.target = 0; a.w = Math.min(a.w, 0.02); a.linger = false; } }
      const blendIn = (a as any).blendIn ?? 0.25;
      // a pose taken up from standing starts and ends at rest (the plain blend jumps off: raised hands left at 9 m/s)
      if (a.soft !== undefined && a.target > 0 && a.soft < 1) { a.soft = Math.min(1, a.soft + dt / Math.max(0.2, blendIn)); a.w = Math.max(a.w, sm(0, 1, a.soft)); }
      else a.w += (a.target - a.w) * Math.min(1, dt / Math.max(0.05, blendIn) * 2.5);
      const prevT = a.t;
      a.t += dt * a.speed;
      if (!a.loop && !a.linger && !a.hold && a.t >= clip.info.duration - (SHARE[a.name] ? 0.6 : 0.2) && a.target > 0) { const next = ACTIONS[a.name]?.then; if (next) { a.linger = true; follow = { from: a, name: next }; } else { a.target = 0; if (SHARE[a.name]) { a.soft = undefined; (a as { blendIn?: number }).blendIn = 0.9; } /* (over to whatever his arms do at rest, folded hands too) */ } }
      if (!a.loop && a.t >= clip.info.duration && !a.done) { a.done = true; a.resolve?.(); a.resolve = undefined; }
      for (const e of clip.info.events ?? NO_EVENTS) {
        const tt = a.loop ? a.t % clip.info.duration : a.t, pt = a.loop ? prevT % clip.info.duration : prevT;
        if (pt <= e.t && tt > e.t) this.events.push({ type: e.type as AnimEvent['type'], data: e.data, foot: e.data?.foot });
      }
      // a movement written down foot by foot says itself which foot stands (both counted as planted, and a kick never left the ground)
      if (a.layer === 'full' && a.w > 0.5 && a.target > 0 && clip.info.natural && this.grounded && (STEPS.test(a.name) || STEPS.test(clip.info.name))) { const x = a.loop ? (a.t / clip.info.duration) % 1 : Math.min(1, a.t / clip.info.duration), c = clip.info.contacts; this.planted.l = inContact(c.l, x); this.planted.r = inContact(c.r, x); }
      const p = this.sampleAbs(a.clip, a.t);
      if (this.marksW > 0.001 && a.layer === 'full' && GAIT_CLIP.test(a.name)) {
        if (this.marksW < 0.999) blendInto(out, p, a.w * (1 - this.marksW), null);
        if (a.name === 'Walk_Carry_Loop') blendInto(out, p, a.w * this.marksW, this.gunMask);
        continue;
      }
      if (clip.info.natural) { rotLocal(p, JI.neck_01, -back, 0, 0); rotLocal(p, JI.Head, back, 0, 0); } // (as under the actions: whoever talked or was startled pushed the head 8 degrees forward)
      // over a gait the lower spine stays the walk's: it is what holds a walker upright on a pelvis tipped forward (a wave drawn on
      // a standing body bent Mayhew over 25 degrees as he walked)
      const keep = a.layer === 'upper' && moveW > 0.01; if (keep) for (let k = 0; k < 8; k++) SPINE[k] = out.q[(k < 4 ? JI.spine_01 : JI.spine_02) * 4 + (k & 3)];
      // a stock clip's trunk stands on its own tilted hips; on captured ones, which are level, it takes that tilt along (the telephone and listening leaned people back 15 to 23 degrees)
      if (a.layer === 'upper' && this.walk >= 0 && !clip.info.natural && !clip.pelvisRelative) { const P = JI.pelvis * 4, S1 = JI.spine_01 * 4, h = Math.atan2(p.q[P], p.q[P + 3]); QI[0] = Math.sin(h); QI[1] = QI[2] = 0; QI[3] = Math.cos(h); mulQ(QC, QI, 0, p.q, S1); for (let k = 0; k < 4; k++) p.q[S1 + k] = QC[k]; }
      if (a.said) {
        // the trunk and the head go along, less so while listening; an arm only as far as it takes part. Without somewhere to rest, both arms are the take's
        // gestures a third larger than filmed: the actors had talked to nobody, at half voice
        if (a.name !== 'listen') { const m = lib.mean(a.clip); for (const j of SAID_ARMS) extrapolate(m.q, p.q, j, 1.3); }
        const S = a.said, held = this.restHeld, arm = (x: number) => a.name === 'listen' ? 0 : a.w * (1 - held + held * x); // (a listener's hands stay where they rest)
        blendInto(out, p, a.w * (a.name === 'listen' ? 0.7 : 0.85), TRUNK_MASK); blendInto(out, p, arm(S.l), ARM_MASK.l); blendInto(out, p, arm(S.r), ARM_MASK.r);
      } else if (clip.info.natural && PLACES[clip.info.name]?.mouth) { blendInto(out, p, a.w, ARM_MASK.r); for (const j of [JI.neck_01, JI.Head]) { HEAD1.fill(0); HEAD1[j] = 255; blendInto(out, p, a.w * 0.6, HEAD1); } } // (one arm and the head: the trunk and the other arm go on walking)
      else blendInto(out, p, a.w, a.layer === 'upper' ? (clip.mask ?? this.upperMask) : null);
      if (keep) for (let j = 0; j < 2; j++) { const o = (j ? JI.spine_02 : JI.spine_01) * 4, d = Math.sign(out.q[o] * SPINE[j * 4] + out.q[o + 1] * SPINE[j * 4 + 1] + out.q[o + 2] * SPINE[j * 4 + 2] + out.q[o + 3] * SPINE[j * 4 + 3]) || 1; let L = 0; for (let k = 0; k < 4; k++) { const q = (out.q[o + k] = out.q[o + k] * (1 - moveW) + d * SPINE[j * 4 + k] * moveW); L += q * q; } L = Math.sqrt(L) || 1; for (let k = 0; k < 4; k++) out.q[o + k] /= L; }
    }
    for (const a of this.actions.slice()) if (a.said) this.sayMore(a, dt);
    this.nods(out, dt); this.tics(out, dt, moveW);
    if (follow) { const f = follow as { from: Action; name: string }, d = ACTIONS[f.name]; this.actions.push({ name: f.name, clip: this.lib.get(d.clip), t: 0, w: 0, target: 1, loop: !!d.loop, layer: d.layer, speed: 1 } as Action); }
    this.grounding = this.actions.some((a) => a.layer === 'full' && a.w > 0.3 && GROUND.test(a.name)); if (this.grounding) this.planted.l = this.planted.r = false;
    { const A = this.actions; let k = 0; for (let i = 0; i < A.length; i++) if (!(A[i].done && A[i].w < 0.01)) A[k++] = A[i]; A.length = k; }

    // --- weapon (Character.setWeapon / setAim): handguns hold the pistol idle as low-ready and the
    // three pistol aim clips blended by pitch when aiming; long guns are posed by Character (IK), so
    // only the arms' base comes from here. Upper body only; legs keep walking.
    const gn = this.gun;
    gn.readyW += ((gn.ready ? 1 : 0) - gn.readyW) * Math.min(1, dt * 10);
    gn.aimW += ((gn.aim ? 1 : 0) - gn.aimW) * Math.min(1, dt * 14);
    // (a reload has the hands to itself: the ready pose lay over it whole, and no reload was ever seen)
    const hands = 1 - this.reloadW;
    if (this.c.Pistol_Idle_Loop >= 0 && gn.readyW > 0.01 && !gn.long) {
      blendInto(out, this.sampleAbs(this.c.Pistol_Idle_Loop, this.time), gn.readyW * (1 - gn.aimW) * hands, this.gunMask);
    }
    if (this.c.Pistol_Aim_Neutral >= 0 && gn.aimW > 0.01) {
      const p = this.gunBuf, pt = Math.max(-1, Math.min(1, gn.pitch));
      clearAcc(p);
      const other = pt < 0 ? this.c.Pistol_Aim_Down : this.c.Pistol_Aim_Up, wo = Math.abs(pt);
      lib.accumulate(this.c.Pistol_Aim_Neutral, 0.2, 1 - wo, p);
      if (wo > 0.001) lib.accumulate(other, 0.2, wo, p);
      normalizePose(p);
      blendInto(out, p, gn.aimW * hands, this.gunMask);
    }

    // --- hands: the stock clips clench fists; hold relaxed or gripping hands instead, except
    // where an action shapes the hand itself (hailing, waving off, arguing, talking)
    const handFree = this.actions.some((a) => a.w > 0.05 && /hail|wave|argue|talk|throw|punch/i.test(a.name));
    // (filmed talkers wore no gloves for the fingers: theirs are flat and spread; ours stay half closed)
    let hw = handFree ? 0 : 0.9; for (const a of this.actions) if (a.said) hw = Math.max(hw, 0.74 * Math.min(1, a.w));
    if (hw > 0) blendInto(out, this.handPose, hw, FINGER_MASK);
    this.counting(out);
    // a free hand hangs a little toward its palm while walking (captured hands are flat gloves: ours stood back 5 to 12 degrees)
    { let free = moveW * (1 - Math.max(this.gun.readyW, this.gun.aimW)); for (const a of this.actions) free *= 1 - Math.min(1, a.w); const h = free * WRIST_IN / 2; if (h > 0.002 && this.walk >= 0) for (const s of ['l', 'r'] as const) if (this.hands[s] === 'relaxed') { const a = this.wrist[s], j = s === 'l' ? JI.hand_l : JI.hand_r, n = Math.sin(h); QI[0] = a[0] * n; QI[1] = a[1] * n; QI[2] = a[2] * n; QI[3] = Math.cos(h); mulQ(QC, out.q, j * 4, QI, 0); for (let c = 0; c < 4; c++) out.q[j * 4 + c] = QC[c]; } }
    this.liveFingers(out, dt, moveW, hw);
    // fists while he fights (not for a shove), and round a bar
    // the shoulder goes behind a jab (the clip throws it with the arm alone)
    for (const a of this.actions) if (a.name === 'punch_light') { const w = Math.min(1, a.w) * sm(0.04, 0.18, a.t) * (1 - sm(0.26, 0.5, a.t)); if (w > 0.002) rotLocal(out, JI.spine_03, 0, -0.13 * w, 0); }
    let fist = 0; for (const a of this.actions) if (/^(fight_(guard|punch|kick)|work_(rack|cart|truck)|ladder_hold)/.test(a.name)) fist = Math.max(fist, Math.min(1, a.w)); if (fist > 0.01) blendInto(out, this.fistPose, fist, FINGER_MASK);

    // --- posture additives ----------------------------------------------------------------------
    this.inhale += dt; const u = (this.time * 0.23 + 0.05 * Math.sin(this.time * 0.31)) % 1, air = u < 0.4 ? sm(0, 0.4, u) : 1 - sm(0.42, 0.92, u), first = sm(0, 0.45, this.inhale) * (1 - sm(0.55, 1.7, this.inhale));
    const breathe = this.walk >= 0 && !moveW ? -(air * 0.016 + first * 0.034) + 0.008 : Math.sin(this.time * 1.7) * 0.012; // (14 breaths a minute, in quicker than out; the chest comes up with it)
    const slump = this.p.slump * 0.12 + this.p.heat * 0.05;
    // lean: forward into acceleration and speed, sideways into turns
    const targetPitch = Math.max(-0.15, Math.min(0.2, this.accel * 0.035 + Math.min(fwdAbs, 7) * 0.006 * dir));
    const targetRoll = Math.max(-0.25, Math.min(0.25, -this.lateralAcc * 0.03));
    this.lean.pitch += (targetPitch - this.lean.pitch) * Math.min(1, dt * 6);
    this.lean.roll += (targetRoll - this.lean.roll) * Math.min(1, dt * 6);
    const dr = this.drunk ? this.drunk * (Math.sin(this.time * 2.1) * 0.14 + Math.sin(this.time * 0.73) * 0.08) : 0;
    // upright locomotion: retargeted onto our proportions (a relatively longer pelvis segment carries the
    // clips' pelvis tilt further), the Quaternius walk/jog/sprint stooped the trunk 11-15 degrees past the
    // source's own lean (tools/characters/posture.ts). Pitch the spine back by gait, toward an upright
    // GTA/RDR2-style walk (~6 deg trunk lean), jog (~12) and sprint (~18).
    // the clips tip the pelvis forward (the walk ~20 degrees), and pitching the spine back over it hollowed the back and pushed the
    // belly out (oversight on board 168): the pelvis comes back toward level, legs and trunk keep their own pitch. ?oldpelvis
    if (!OLD_PELVIS) {
      const q = out.q, o = JI.pelvis * 4, tip = 2 * Math.atan2(q[o], q[o + 3]), a = Math.max(0, tip - PELVIS.keep) * PELVIS.ease * this.locoUpright * (this.uprightW.walk + this.uprightW.jog);
      if (a > 1e-3) { rotLocal(out, JI.pelvis, -a, 0, 0); rotLocal(out, JI.thigh_l, a, 0, 0); rotLocal(out, JI.thigh_r, a, 0, 0); rotLocal(out, JI.spine_01, a, 0, 0); }
    }
    const up = this.locoUpright * (this.uprightW.walk * UPRIGHT.walk + this.uprightW.jog * UPRIGHT.jog + this.uprightW.sprint * UPRIGHT.sprint);
    rotLocal(out, JI.spine_01, this.lean.pitch * 0.5 + slump * 0.3 + this.drunk * 0.06 - up * 0.4, 0, this.lean.roll * 0.5 + dr);
    rotLocal(out, JI.spine_02, this.lean.pitch * 0.3 + slump * 0.3 - up * 0.35, 0, this.lean.roll * 0.3);
    rotLocal(out, JI.spine_03, breathe + slump * 0.3 - up * 0.25, 0, 0);
    rotLocal(out, JI.neck_01, slump * 0.4 - this.lean.pitch * 0.4, 0, -this.lean.roll * 0.3);
    // a heavy man carries his belly: the chest up and back over it, the face level (until age bends him)
    if (this.walk >= 0) { let own = 1; for (const a of this.actions) if (a.layer === 'full') own *= 1 - Math.min(1, a.w); const g = own * heavy(this.p) * (1 - sm(62, 74, this.p.age)) * (this.p.sex === 'f' ? 0.4 : 1) * BELLY; if (g > 0.001) { rotLocal(out, JI.spine_02, -g * 0.5, 0, 0); rotLocal(out, JI.spine_03, -g * 0.5, 0, 0); rotLocal(out, JI.neck_01, g * 0.75, 0, 0); } }
    // the shoulders come up a little with the breath; past fifty, and on heavy people, they have dropped
    const drop = (this.walk >= 0 ? 0.075 * sm(48, 62, this.p.age) + 0.03 * heavy(this.p) : 0) - (this.walk >= 0 && !moveW ? air * 0.012 + first * 0.03 : 0);
    rotLocal(out, JI.clavicle_l, breathe * 0.5, 0, -slump * 0.1 - drop); rotLocal(out, JI.clavicle_r, breathe * 0.5, 0, slump * 0.1 + drop);
    // taller walk: retargeted onto our longer legs the walk sat 4% low (hip at 0.92 of leg length vs the source's 0.95,
    // stance knee never straighter than 12-16 degrees: a sneak, not a stroll; tools/characters/knees.ts). Lift the pelvis
    // by gait and unbend each knee exactly enough that its foot keeps its place (hip-ankle distance d = 2L·cos(k/2) for
    // thigh ≈ calf = L; the thigh pitches back by half the knee change so the ankle stays on the hip-ankle line), so it
    // needs no foot IK and the baked crowd gets it too.
    const lift = this.restPelvis[1] * (WALK_LIFT.walk * this.uprightW.walk + WALK_LIFT.jog * this.uprightW.jog) * this.locoUpright;
    if (lift > 1e-4) {
      out.pelvis[1] += lift;
      const L = Math.max(0.3, (this.restPelvis[1] - 0.07) / 2);
      for (const [th, ca] of [[JI.thigh_l, JI.calf_l], [JI.thigh_r, JI.calf_r]] as const) {
        const qx = out.q[ca * 4], qw = out.q[ca * 4 + 3], k = 2 * Math.atan2(qx, qw); // knee flexion (+x)
        if (k <= 0.03) continue;
        const d = 2 * L * Math.cos(k / 2), k2 = 2 * Math.acos(Math.min(Math.cos(0.025), (d + lift) / (2 * L)));
        const dk = k - Math.max(0.03, k2); if (dk <= 0) continue;
        rotLocal(out, ca, -dk, 0, 0); rotLocal(out, th, dk / 2, 0, 0);
      }
    }
    // a person's swing leg: the CC0 walk is stylised (mid-swing thigh 49 deg forward, knee 87) and the stride warp pushed it to
    // 58-68: every ped marched, and knees went through skirts (tools/characters/gait-angles.ts; people: ~25-30 and ~60). Past
    // SWING's limits both are eased in while the knee is bent; the straightening leg before heel strike keeps its reach, and
    // the foot its own pitch. Baked into the crowd too. ?oldgait
    const wk = this.uprightW.walk;
    if (wk > 0.01 && !OLD_GAIT) {
      const pel = 2 * Math.atan2(out.q[JI.pelvis * 4], out.q[JI.pelvis * 4 + 3]);
      for (let i = 0; i < 2; i++) {
        const th = i ? JI.thigh_r : JI.thigh_l, ca = i ? JI.calf_r : JI.calf_l, ft = i ? JI.foot_r : JI.foot_l;
        const fwdP = -(2 * Math.atan2(out.q[th * 4], out.q[th * 4 + 3]) + pel), knee = 2 * Math.atan2(out.q[ca * 4], out.q[ca * 4 + 3]);
        const bent = sm(0.2, 0.75, knee) * wk;
        const dT = Math.max(Math.max(0, fwdP - SWING.thigh) * SWING.ease * bent, Math.max(0, fwdP - SWING.reach) * SWING.ease * wk), dK = Math.max(0, knee - SWING.knee) * SWING.ease * bent;
        if (dT < 1e-4 && dK < 1e-4) continue;
        rotLocal(out, th, dT, 0, 0); rotLocal(out, ca, -dK, 0, 0); rotLocal(out, ft, dK - dT, 0, 0);
      }
    }
    // stair gait: the swing leg lifts higher (more going up), the torso leans into the climb
    if (this.stair !== 0 && this.grounded && moveW > 0.3) {
      const up = Math.max(0, this.stair), down = Math.max(0, -this.stair);
      for (const side of ['l', 'r'] as const) {
        if (this.planted[side]) continue;
        rotLocal(out, side === 'l' ? JI.thigh_l : JI.thigh_r, -(0.38 * up + 0.14 * down), 0, 0);
        rotLocal(out, side === 'l' ? JI.calf_l : JI.calf_r, 0.55 * up + 0.22 * down, 0, 0);
      }
      rotLocal(out, JI.spine_01, 0.07 * up - 0.03 * down, 0, 0);
    }
    // limp (Character.setLimp): on the injured leg's stance the hip drops and the torso leans over it
    if (this.limp && this.grounded && moveW > 0.2) {
      const sd = this.limp.side, w = (this.planted[sd] ? 1 : 0), k = this.limp.amount * moveW;
      this.limpW += (w - this.limpW) * Math.min(1, dt * 12);
      out.pelvis[1] -= 0.028 * k * this.limpW;
      rotLocal(out, JI.spine_01, 0.04 * k * this.limpW, 0, (sd === 'l' ? 1 : -1) * 0.1 * k * this.limpW);
      rotLocal(out, JI.neck_01, 0, 0, (sd === 'l' ? -1 : 1) * 0.05 * k * this.limpW);
    }
    const g = this.p.girth ?? 0;
    if (g) { rotLocal(out, JI.upperarm_l, 0, 0, g); rotLocal(out, JI.upperarm_r, 0, 0, -g); }
    // a standing person's feet are under the hips: the body's rest pose spreads the legs, which left the ankles 33-36 cm apart. ?oldstance
    if (STANCE && this.grounded && !crouch) {
      let r = 1 - moveW; for (const a of this.actions) if (a.layer === 'full') r *= 1 - Math.min(1, a.w); this.restW += (r - this.restW) * 0.25; this.turnW += (Math.min(1, Math.abs(this.turnRate) / 1.5) - this.turnW) * 0.25; const turn = this.turnW, w = r * (1 - Math.min(1, Math.abs(this.turnRate) / 1.5)); /* (turning on the spot he steps wider) */ this.stanceW += (w - this.stanceW) * 0.25;
      // (a captured stand is as wide as people stand; turning on the spot they step wider)
      if (this.stanceW > 0.01 || this.standN * turn > 0.01) for (const s of [1, -1]) { const a = s * (this.standN * turn * r * TURN_WIDE - STANCE * this.stanceW * (1 - this.standN)); rotLocal(out, s > 0 ? JI.thigh_l : JI.thigh_r, 0, 0, a); rotLocal(out, s > 0 ? JI.foot_l : JI.foot_r, 0, 0, -a); }
      if (this.restW > 0.01 && this.restJoints) this.restOnLeg(out, this.restW * (1 - Math.max(this.gun.readyW, this.gun.aimW) * 0.7));
    }
    this.places(moveW, dt);
    if (!OLD_ARMS && this.restJoints) this.hangArms(out, moveW, crouch, g);
    // a jacket over the arm, a cup of coffee: that arm holds it, walking or standing, and gives a little with the step
    { const h = HOLDS[this.p.carry ?? ''], i = h ? lib.byName.get(h.clip) : undefined; if (h && i !== undefined && !crouch && this.grounded) { let f = 1; for (const a of this.actions) if (!a.said) f *= 1 - Math.min(1, a.w); blendInto(out, this.sampleAbs(i, this.time % 2), 0.93 * f * (1 - sm(2.4, 3.4, Math.abs(this.vz))), ARM_MASK[h.s]); } }
    if (!OLD_FLOOR && this.restJoints) this.keepOnFloor(out);
    if (this.restJoints) for (const a of this.actions) if (a.w > 0.01 && a.name.startsWith('seat_')) sitDown(out.q, out.pelvis, this.restJoints, +a.name.slice(5), Math.min(1, a.w), this.tableUp);
    // on the ground the hips rest on it, tall or short (the clips' drop is one person's)
    for (const a of this.actions) if (a.w > 0.01 && (a.name === 'sit_grass' || a.name === 'lie_bed')) out.pelvis[1] += ((a.name === 'sit_grass' ? 0.125 : 0.095) - out.pelvis[1]) * Math.min(1, a.w);
  }
  private stanceW = 1; private restW = 1; private turnW = 0;

  /** joint places and rotations of a pose in the body's frame, into FP and FQ: the hips and legs */
  private fkLegs(out: Pose) {
    const R = this.restJoints!;
    for (const j of LEG_CHAIN) {
      const p = JOINTS[j].parent, o = j * 4;
      if (p < 0) { FP[0] = FP[1] = FP[2] = 0; FQ[0] = FQ[1] = FQ[2] = 0; FQ[3] = 1; continue; }
      rotV(VD, FQ.subarray(p * 4, p * 4 + 4), j === JI.pelvis ? 0 : R[j * 3] - R[p * 3], j === JI.pelvis ? 0 : R[j * 3 + 1] - R[p * 3 + 1], j === JI.pelvis ? 0 : R[j * 3 + 2] - R[p * 3 + 2]);
      for (let c = 0; c < 3; c++) FP[j * 3 + c] = (j === JI.pelvis ? out.pelvis[c] : FP[p * 3 + c] + VD[c]);
      mulQ(QC, FQ, p * 4, out.q, o); for (let c = 0; c < 4; c++) FQ[o + c] = QC[c];
    }
  }

  /**
   * Nobody stands on both legs alike (oversight on board 187: mannequins). The weight is on one leg: the hips go over it, that hip
   * rises, the trunk leans back against it, the other knee gives; one foot stands a little ahead and turned out. The feet stay where
   * they are when the weight changes legs, every 11 to 20 seconds. ?oldrest
   */
  private footOff = new Float32Array(6); private footMid = 0;
  /** false while nobody draws a step for a foot that finds itself another place (on a ladder): it stays where it is then */
  steps = true; private stepsW = 1; private offKept = new Float32Array(6);
  /** how far a standing take has the hips off the middle of its feet, on average (m, this body) */
  private leans = new Map<number, number>();
  private leanOf(ci: number) { let v = this.leans.get(ci); if (v === undefined) { const p = new Pose(); p.copy(this.lib.mean(ci)); this.absPelvis(p, ci); this.fkLegs(p); v = p.pelvis[0] - (FP[JI.foot_l * 3] + FP[JI.foot_r * 3]) / 2; this.leans.set(ci, v); } return v; }
  private restOnLeg(out: Pose, w: number) {
    if (OLD_REST) return;
    const r = this.p.rest, seed = r?.seed ?? 3, side = seed & 1 ? 1 : -1, lead = seed & 2 ? 1 : -1, amt = (0.75 + 0.25 * ((seed >> 2) & 3) / 3) * w;
    let W = side; const off = this.footOff; off.fill(0); this.stepsW += ((this.steps ? 1 : 0) - this.stepsW) * 0.12;
    if (r?.shift) { const T = 11 + ((seed >> 4) % 10), u = this.time / T + ((seed >> 8) % 7) / 7, k = Math.floor(u), f = (u - k) * T, now = (k & 1 ? -1 : 1) * side; W = -now + 2 * now * sm(0, 1.5, f);
      // once the weight is off a leg its foot finds itself another place now and then: the last time that leg was let go says where (a few centimeters, a few degrees; Character's stepper lifts it there)
      if (this.stands) for (const s of [1, -1]) { let q = f > 1.7 ? k : k - 1; if (((q & 1 ? -1 : 1) * side) === s) q--; const a = trait(this.p, 700 + q * 5), b = trait(this.p, 701 + q * 5), o = s > 0 ? 0 : 3; if (trait(this.p, 702 + q * 5) < 0.5) { off[o] = (s === lead ? -1 : 1) * (0.088 + 0.02 * a) * w; /* (far enough for a real step, to the other side of its fellow) */ off[o + 1] = (b - 0.35) * 0.04 * w; off[o + 2] = (trait(this.p, 703 + q * 5) - 0.4) * 0.3 * w; } } }
    if (this.steps) { for (let i = 0; i < 6; i++) off[i] *= this.stepsW > 0.999 ? 1 : this.stepsW; this.offKept.set(off); } else for (let i = 0; i < 6; i++) off[i] = this.offKept[i] * this.stepsW;
    const st = this.st, f1 = this.stands && st.prev >= 0 ? sm(0, STAND_FADE, st.fade) : 1, lean = this.stands ? this.leanOf(st.cur) * f1 + (f1 < 1 ? this.leanOf(st.prev) * (1 - f1) : 0) : this.leanOf(this.idleClip);
    this.fkLegs(out); const sp = this.restPelvis[1] / 0.93, foot: number[][] = [];
    for (const s of [1, -1]) { const f = s > 0 ? JI.foot_l : JI.foot_r; foot.push([FP[f * 3] + s * (0.017 * this.standN * w + off[s > 0 ? 1 : 4]), FP[f * 3 + 1], FP[f * 3 + 2] + (s === lead ? 0.055 : -0.05) * amt * sp + off[s > 0 ? 0 : 3], FQ[f * 4], FQ[f * 4 + 1], FQ[f * 4 + 2], FQ[f * 4 + 3], s * ((s === lead ? 0.12 : 0.04) * amt + off[s > 0 ? 2 : 5])]); }
    // (the performer stood with his hips off to one side himself, about 3 cm: counted from there everyone's right leg got 1.4 cm of weight and the left one 7.7. What the take has on average goes, his sway stays)
    const roll = 0.1 * W * amt; out.pelvis[0] += 0.064 * W * amt * sp - lean * Math.min(1, w * 1.2); this.footMid += ((off[0] + off[3]) * 0.5 - this.footMid) * 0.14; out.pelvis[2] += this.footMid; /* (over where the feet are now) */ out.pelvis[1] -= 0.013 * amt * sp;
    rotLocal(out, JI.pelvis, 0, 0.05 * lead * -amt, roll); rotLocal(out, JI.spine_01, 0, 0, -roll * 0.6); rotLocal(out, JI.spine_02, 0, 0.03 * lead * amt, -roll * 0.45); rotLocal(out, JI.spine_03, 0, 0.02 * lead * amt, -roll * 0.3); rotLocal(out, JI.neck_01, 0, 0, roll * 0.3);
    rotLocal(out, JI.upperarm_l, 0.05 * lead * amt, 0, 0); rotLocal(out, JI.upperarm_r, -0.05 * lead * amt, 0, 0); // (the arms not in one line either)
    for (const [i, s] of [1, -1].entries()) {
      const th = s > 0 ? JI.thigh_l : JI.thigh_r, ca = s > 0 ? JI.calf_l : JI.calf_r, fo = s > 0 ? JI.foot_l : JI.foot_r, T = foot[i]; this.fkLegs(out);
      const at = (a: number, b: number) => Math.hypot(FP[a * 3] - FP[b * 3], FP[a * 3 + 1] - FP[b * 3 + 1], FP[a * 3 + 2] - FP[b * 3 + 2]), A = at(th, ca), B = at(ca, fo), tx = T[0] - FP[th * 3], ty = T[1] - FP[th * 3 + 1], tz = T[2] - FP[th * 3 + 2], want = Math.min((A + B) * 0.9985, Math.hypot(tx, ty, tz));
      const bend = (L: number) => Math.PI - Math.acos(Math.max(-1, Math.min(1, (A * A + B * B - L * L) / (2 * A * B))));
      rotLocal(out, ca, bend(want) - bend(at(th, fo)), 0, 0); this.fkLegs(out);
      // the thigh turned so that the ankle comes to its place
      const ox = FP[fo * 3] - FP[th * 3], oy = FP[fo * 3 + 1] - FP[th * 3 + 1], oz = FP[fo * 3 + 2] - FP[th * 3 + 2], l0 = Math.hypot(ox, oy, oz), l1 = Math.hypot(tx, ty, tz), cx = oy * tz - oz * ty, cy = oz * tx - ox * tz, cz = ox * ty - oy * tx, cw = l0 * l1 + ox * tx + oy * ty + oz * tz, n = Math.hypot(cx, cy, cz, cw) || 1, P = JOINTS[th].parent * 4;
      rotV(VD, [-FQ[P], -FQ[P + 1], -FQ[P + 2], FQ[P + 3]], cx / n, cy / n, cz / n); QR[0] = VD[0]; QR[1] = VD[1]; QR[2] = VD[2]; QR[3] = cw / n; mulQ(QC, QR, 0, out.q, th * 4); for (let c = 0; c < 4; c++) out.q[th * 4 + c] = QC[c];
      this.fkLegs(out);
      // the foot flat as it was, turned out a little
      const h = T[7] / 2; QR[0] = 0; QR[1] = Math.sin(h); QR[2] = 0; QR[3] = Math.cos(h); mulQ(QT, QR, 0, T, 3); QR[0] = -FQ[ca * 4]; QR[1] = -FQ[ca * 4 + 1]; QR[2] = -FQ[ca * 4 + 2]; QR[3] = FQ[ca * 4 + 3]; mulQ(QC, QR, 0, QT, 0); for (let c = 0; c < 4; c++) out.q[fo * 4 + c] = QC[c];
    }
  }

  /**
   * Falling, lying and getting up: nothing goes through the ground. The clips are keyed on one body; on others a hand, a shin or a foot
   * sank 7 to 44 cm (crowd's tools/crowd/ground-depth.ts, sim's film of the M4 tackle). The trunk is raised until chest, hips and head
   * clear the ground by their own thickness; then each limb, from the root out, is turned just enough that its next joint does too.
   * Lying face down (down_prone, the end of fall_run, the start of get_up_prone) limbs also come to rest on it. ?oldfloor
   */
  private keepOnFloor(out: Pose) {
    let on = 0, rest = 0;
    for (const a of this.actions) if (a.layer === 'full' && a.w > 0.02 && GROUND.test(a.name)) {
      on = Math.max(on, a.w); const d = this.lib.clips[a.clip].info.duration;
      rest = Math.max(rest, a.w * (a.name === 'down_prone' ? 1 : a.name === 'fall_run' ? sm(d - 0.22, d - 0.02, a.t) : a.name === 'get_up_prone' ? 1 - sm(0, 0.3, a.t) : 0));
    }
    if (!on) return;
    const R = this.restJoints!, s = this.restPelvis[1] / 0.93;
    const fk = (from = 0) => {
      for (let j = from; j < NUM_JOINTS; j++) {
        const p = JOINTS[j].parent, o = j * 4;
        if (p < 0) { FP[0] = FP[1] = FP[2] = 0; FQ[0] = FQ[1] = FQ[2] = 0; FQ[3] = 1; continue; }
        rotV(VD, FQ.subarray(p * 4, p * 4 + 4), j === JI.pelvis ? 0 : R[j * 3] - R[p * 3], j === JI.pelvis ? 0 : R[j * 3 + 1] - R[p * 3 + 1], j === JI.pelvis ? 0 : R[j * 3 + 2] - R[p * 3 + 2]);
        for (let c = 0; c < 3; c++) FP[j * 3 + c] = (j === JI.pelvis ? out.pelvis[c] : FP[p * 3 + c] + VD[c]);
        mulQ(QC, FQ, p * 4, out.q, o); for (let c = 0; c < 4; c++) FQ[o + c] = QC[c];
      }
    };
    fk();
    const thick = (j: number, r: number) => Math.min(r * s, Math.max(0.005, R[j * 3 + 1])); // (never more than the joint has standing up)
    let up = -Infinity; for (const [j, r] of TRUNK) up = Math.max(up, thick(j, r + (j === JI.spine_02 || j === JI.pelvis || j === JI.spine_01 ? (this.p.girth ?? 0) * 0.35 : 0)) - FP[j * 3 + 1]);
    up = up > 0 ? up : up * rest; if (up) { out.pelvis[1] += up; for (let j = 0; j < NUM_JOINTS; j++) FP[j * 3 + 1] += up; }
    for (const limb of LIMBS) for (const [j, child, r] of limb) {
      // (the toes reach 8 cm past the ball: a pointed foot keeps their tip up too)
      let toe = 0; if (child === JI.ball_l || child === JI.ball_r) { rotV(VD, FQ.subarray(child * 4, child * 4 + 4), 0, 0, 1); toe = Math.max(0, -VD[1]) * 0.08 * s; }
      const dy = FP[child * 3 + 1] - FP[j * 3 + 1], want = thick(child, r) + toe - FP[j * 3 + 1], need = dy < want ? want : dy + (want - dy) * (FINGERTIP.has(child) ? 0 : rest);
      if (Math.abs(need - dy) < 1e-4) continue;
      const dx = FP[child * 3] - FP[j * 3], dz = FP[child * 3 + 2] - FP[j * 3 + 2], L = Math.hypot(dx, dy, dz), h = Math.hypot(dx, dz), y = Math.max(-L * 0.999, Math.min(L * 0.999, need)), k = Math.sqrt(L * L - y * y) / (h || 1e-6);
      // the shortest turn from the bone's direction to the lifted one, in the parent's frame
      const ax = dx / L, ay = dy / L, az = dz / L, bx = h > 1e-4 ? (dx * k) / L : k * h, by = y / L, bz = h > 1e-4 ? (dz * k) / L : Math.sqrt(1 - (y / L) ** 2), dot = ax * bx + ay * by + az * bz;
      const cx = ay * bz - az * by, cy = az * bx - ax * bz, cz = ax * by - ay * bx, w = 1 + dot, n = Math.hypot(cx, cy, cz, w) || 1, p = JOINTS[j].parent * 4;
      const inv = [-FQ[p], -FQ[p + 1], -FQ[p + 2], FQ[p + 3]]; rotV(VD, inv, cx / n, cy / n, cz / n); QR[0] = VD[0]; QR[1] = VD[1]; QR[2] = VD[2]; QR[3] = w / n;
      const keep = !FINGERS.has(child); if (keep) for (let c = 0; c < 4; c++) QT[c] = FQ[child * 4 + c];
      mulQ(QC, QR, 0, out.q, j * 4); for (let c = 0; c < 4; c++) out.q[j * 4 + c] = QC[c];
      fk(j);
      // the next bone keeps its own direction (a knee lifted off the ground must not kick the shin into the air), then has its own turn
      if (keep) { const b = j * 4; QR[0] = -FQ[b]; QR[1] = -FQ[b + 1]; QR[2] = -FQ[b + 2]; QR[3] = FQ[b + 3]; mulQ(QC, QR, 0, QT, 0); for (let c = 0; c < 4; c++) out.q[child * 4 + c] = QC[c]; fk(child); }
    }
  }

  /**
   * Free arms hang: the upper arm a little off the ribs, the forearm straight down from the elbow. The idle and the walk held the upper
   * arms dead vertical (or 15 degrees out, walking) and splayed the forearms 11-18 degrees outward, wrists 50-59 cm apart: gorilla arms,
   * which pushed the shoulders out under every shirt and jacket (tools/characters/arm-hang.ts). Sideways angle only: the swing stays.
   * Not over an action, a weapon, a jog, a crouch or a posed idle (hands behind, in the pockets). ?oldarms
   */
  /** the side of this person's hips as dressed, from the middle (m); 0: not measured yet (Character) */
  hipSide = 0;
  private hangArms(out: Pose, moveW: number, crouch: boolean, girth: number) {
    const J = this.restJoints!, gait = this.uprightW, still = this.idleName === 'idle_relaxed' || this.idleClip === this.c.idle_relaxed || this.idleClip === this.c.idle_heat;
    let w = this.grounded && !crouch ? (1 - moveW) * (still && !this.stands ? 1 : 0) + Math.max(0, moveW - gait.jog - gait.sprint - this.natural) : 0;
    // (the shoulders' lift goes with every way of standing or walking, posed hands or not)
    let l = this.grounded && !crouch ? 1 - moveW * Math.min(1, gait.sprint) : 0, free = 1 - Math.max(this.gun.readyW, this.gun.aimW); for (const a of this.actions) free *= 1 - Math.min(1, a.w);
    w *= free; l *= free; this.hangW += (w - this.hangW) * 0.25; this.liftW += (l - this.liftW) * 0.25; w = this.hangW;
    // a bag in the left hand is carried clear of a skirt (it hung through the cloth on the captured walks and stands)
    const clear = this.p.skirt && this.p.carry === 'bag' && this.grounded ? free : 0;
    // and no free arm hangs into the hips: with narrow shoulders the filmed one ended in the thigh, hand and all. From the shoulder to a hand's breadth outside the hip, at least this far out
    const held = this.walk >= 0 && (this.lib.clips[this.walk].info as { arms?: string }).arms === 'held' ? 1 - moveW : 1 - this.restHeld * (1 - moveW), out0 = this.walk >= 0 && this.grounded && !crouch ? free * held : 0;
    // (the upper arm gives the room, as elbows do; the forearm goes on hanging within 6 degrees of straight down)
    const bone = (a: number, b: number) => Math.hypot(J[a * 3] - J[b * 3], J[a * 3 + 1] - J[b * 3 + 1], J[a * 3 + 2] - J[b * 3 + 2]), room = (this.hipSide > 0 ? this.hipSide + HAND_ROOM : J[JI.thigh_l * 3] + HIP_FLESH + girth * 0.1) - 0.006 * (1 - moveW) + 0.008 * moveW - J[JI.upperarm_l * 3];
    const leastFore = Math.min(0.088, Math.max(0.02, room)), leastUp = Math.min(0.229 + Math.max(0, girth - 0.05) * 1.2, Math.max(0.05, (room - bone(JI.lowerarm_l, JI.hand_l) * leastFore) / bone(JI.upperarm_l, JI.lowerarm_l)));
    if (w < 0.01 && this.liftW < 0.01 && clear < 0.01 && out0 < 0.01) return;
    for (let i = 0; i < 4; i++) QT[i] = out.q[JI.pelvis * 4 + i];
    // (where the hips and the shoulders are this moment against each other: a walk that swings its hips out under the arm needs the room just then)
    rotV(VD, QT, J[JI.thigh_l * 3] - J[JI.pelvis * 3], J[JI.thigh_l * 3 + 1] - J[JI.pelvis * 3 + 1], J[JI.thigh_l * 3 + 2] - J[JI.pelvis * 3 + 2]); const hipL = VD[0]; rotV(VD, QT, J[JI.thigh_r * 3] - J[JI.pelvis * 3], J[JI.thigh_r * 3 + 1] - J[JI.pelvis * 3 + 1], J[JI.thigh_r * 3 + 2] - J[JI.pelvis * 3 + 2]); const hipR = VD[0];
    let chest = 0, from: number = JI.pelvis; const along = (to: number) => { rotV(VD, QT, J[to * 3] - J[from * 3], J[to * 3 + 1] - J[from * 3 + 1], J[to * 3 + 2] - J[from * 3 + 2]); from = to; return VD[0]; };
    for (const j of [JI.spine_01, JI.spine_02, JI.spine_03]) { chest += along(j); mulQ(QT, QT, 0, out.q, j * 4); }
    const shL = chest + along(JI.upperarm_l), swayL = hipL - shL - (J[JI.thigh_l * 3] - J[JI.upperarm_l * 3]); from = JI.spine_03; const shR = chest + along(JI.upperarm_r), swayR = shR - hipR - (J[JI.upperarm_r * 3] - J[JI.thigh_r * 3]);
    const armLength = bone(JI.upperarm_l, JI.lowerarm_l), sway = (s: number) => Math.min(0.09, Math.max(0, s > 0 ? swayL : swayR) / armLength);
    for (const s of [1, -1]) {
      const cl = s > 0 ? JI.clavicle_l : JI.clavicle_r, up = s > 0 ? JI.upperarm_l : JI.upperarm_r, lo = s > 0 ? JI.lowerarm_l : JI.lowerarm_r, ha = s > 0 ? JI.hand_l : JI.hand_r;
      // (the collarbones let down a little: raised, they put the shoulders level with the chin; oversight on board 184)
      rotLocal(out, cl, 0, 0, s * ARM_HANG.lift * this.liftW); const bag = s > 0 ? clear : 0; if (w < 0.01 && bag < 0.01 && out0 < 0.01) continue; mulQ(QP, QT, 0, out.q, cl * 4); let gave = 0; // (how far the upper arm was moved out: the forearm does not go with it)
      // walking, the hand needs its room only while it goes past the thigh: ahead of it and behind it the arm is the filmed one, and the forward hand comes in toward the middle
      let past = 1; if (moveW > 0.01) { mulQ(QC, QP, 0, out.q, up * 4); rotV(VD, QC, J[lo * 3] - J[up * 3], J[lo * 3 + 1] - J[up * 3 + 1], J[lo * 3 + 2] - J[up * 3 + 2]); let dz = VD[2]; mulQ(QC, QC, 0, out.q, lo * 4); rotV(VD, QC, J[ha * 3] - J[lo * 3], J[ha * 3 + 1] - J[lo * 3 + 1], J[ha * 3 + 2] - J[lo * 3 + 2]); dz += VD[2]; past = 1 - moveW * sm(0.13, 0.25, Math.abs(dz)); }
      for (const [j, child, want, off, least0] of [[up, lo, ARM_HANG.upper + girth * 0.6, 0.27, leastUp], [lo, ha, ARM_HANG.fore + girth * 0.3, 0.16, leastFore]] as const) {
        mulQ(QC, QP, 0, out.q, j * 4); rotV(VD, QC, J[child * 3] - J[j * 3], J[child * 3 + 1] - J[j * 3 + 1], J[child * 3 + 2] - J[j * 3 + 2]);
        const least = j === up ? least0 + sway(s) : least0, side = Math.atan2(VD[0] * s, Math.max(0.02, -VD[1])), /* (walkers hold the upper arm 6.4 degrees out, 0.6 to 12.8 in 36 people (PMC6935151); a performer in a suit with markers up to 21: what is past 8 comes in by four fifths) */ tight = j === up ? 0.8 * Math.max(0, side - 0.14 - girth * 0.5) * moveW : 0, own = (want - side) * w, clearBag = Math.max(0, off + girth * 0.4 - side - own) * bag, loose = side - least - 0.03, /* (standing, an arm that hung farther out than it must comes in to the body: performers stood like gunslingers) */ rule = (j === up ? (loose > 0 && moveW < 0.5 ? -0.85 * loose * (1 - moveW * 2) : Math.max(0, least - side - own + tight) * past - tight) : Math.max(least * past - 0.12 * (1 - past), Math.min(side - gave, moveW > 0.5 ? 9 : least + 0.03)) - side - own) * out0, add = bag > 0.01 ? Math.max(clearBag, rule) : rule, d = (own + add) * s; if (j === up) gave = add - Math.min(add, clearBag); // (+ = away from the body)
        // turned about the body's forward axis: local' = parent^-1 . Rz(d) . parent . local
        const c = Math.cos(d / 2), n = Math.sin(d / 2); rotV(VD, [-QP[0], -QP[1], -QP[2], QP[3]], 0, 0, 1);
        QR[0] = VD[0] * n; QR[1] = VD[1] * n; QR[2] = VD[2] * n; QR[3] = c;
        for (let i = 0; i < 4; i++) QC[i] = out.q[j * 4 + i]; mulQ(QC, QR, 0, QC, 0); for (let i = 0; i < 4; i++) out.q[j * 4 + i] = QC[i];
        mulQ(QP, QP, 0, out.q, j * 4);
      }
    }
  }
  private hangW = 1; private liftW = 1;

  /** UAL clips: pelvis absolute (scaled to this body); authored: relative to rest. */
  private sampleAbs(ci: number, t: number): Pose {
    const p = this.tmp2;
    clearAcc(p); this.lib.accumulate(ci, t, 1, p); normalizePose(p);
    this.absPelvis(p, ci);
    return p;
  }
  /**
   * A hand at rest is never a cast: each finger wanders a few degrees by itself, they give with every step, the outer ones more and a little later, and now and then
   * the hand gathers, the little finger first. Only hands that hold nothing. (The amounts are judged by eye.) ?stillfingers
   */
  private gather = { l: { at: 3, t: -1, much: 0 }, r: { at: 5, t: -1, much: 0 } };
  private liveFingers(out: Pose, dt: number, moveW: number, free: number) {
    if (STILL_FINGERS || free < 0.05 || !this.restJoints || this.pinch > 0.01 || this.share.l > 0.01 || this.share.r > 0.01 || this.hold.l || this.hold.r) return; const seed = trait(this.p, 13) * 40;
    for (const s of ['l', 'r'] as const) {
      if (this.hands[s] !== 'relaxed') continue; const G = this.gather[s], x = this.wrist[s], o = seed + (s === 'l' ? 0 : 17.3); G.at -= dt; if (G.at <= 0 && G.t < 0) { G.t = 0; G.much = 0.16 + 0.22 * this.roll(); G.at = 5 + 11 * this.roll(); } if (G.t >= 0 && (G.t += dt) > 1.7) G.t = -1;
      LIVE.forEach((f, i) => {
        const w = this.time, wander = 0.05 * Math.sin(w * (0.53 + 0.07 * i) + o + i * 1.9) + 0.03 * Math.sin(w * (1.31 + 0.11 * i) + o * 2 + i * 0.8), step = moveW * (0.03 + 0.014 * i) * Math.sin(4 * Math.PI * (this.phase - 0.03 * i) + (s === 'l' ? 0 : 0.4)), late = (3 - i) * 0.09, close = G.t < 0 ? 0 : G.much * sm(late, late + 0.35, G.t) * (1 - sm(late + 0.6, late + 1.3, G.t));
        const a = (wander + step + close) * free; for (const [j, k] of [[JI[`${f}_01_${s}`], 0.55], [JI[`${f}_02_${s}`], 1], [JI[`${f}_03_${s}`], 0.6]] as const) { const h = (a * k) / 2, n = Math.sin(h); QI[0] = x[0] * n; QI[1] = x[1] * n; QI[2] = x[2] * n; QI[3] = Math.cos(h); mulQ(QC, QI, 0, out.q, j * 4); for (let c = 0; c < 4; c++) out.q[j * 4 + c] = QC[c]; }
      });
    }
  }
  /**
   * The weight in the walk. In people the hips tip 7.7 degrees over a stride (the side whose foot swings hangs lower) and turn about 10, and the trunk turns 14 against
   * them, 7 over the ground (20 adults, PMC2843703; docs/refs/movement-keyed.md, section 11). Most of the captured walks tip 2 to 4 and turn the shoulders along with
   * the hips: a person on rails. What a walk lacks of the first swing of each is added in its own time; the legs, the feet and the head stay as filmed.
   */
  private lacks = new Map<number, { roll: number[]; yaw: number[]; chest: number[] }>();
  private lackOf(ci: number) {
    const had = this.lacks.get(ci); if (had) return had; const J = this.restJoints!, c = this.lib.clips[ci].info, wc = Math.max(1, Math.round(c.cycles ?? 1)), N = 24 * wc, p = new Pose(), sum = { roll: [0, 0], yaw: [0, 0], chest: [0, 0] }, D = Math.PI / 180, left = (((c.contacts.l[0]?.[0] ?? 0) * wc) % 1 + 1) % 1;
    const add = (o: number[], x: number, a: number) => { o[0] += (2 / N) * x * Math.cos(a); o[1] -= (2 / N) * x * Math.sin(a); };
    for (let i = 0; i < N; i++) {
      clearAcc(p); this.lib.accumulate(ci, (i / N) * c.duration, 1, p); normalizePose(p); const a = 2 * Math.PI * (((i / 24) % 1) - left), q = [0, 0, 0, 1], v = [0, 0, 0], at = (x: number, y: number) => rotV(v, q, J[x * 3] - J[y * 3], J[x * 3 + 1] - J[y * 3 + 1], J[x * 3 + 2] - J[y * 3 + 2]);
      for (let k = 0; k < 4; k++) q[k] = p.q[JI.pelvis * 4 + k]; at(JI.thigh_l, JI.thigh_r); add(sum.roll, Math.asin(Math.max(-1, Math.min(1, v[1] / (Math.hypot(v[0], v[1], v[2]) || 1)))), a); add(sum.yaw, Math.atan2(-v[2], v[0]), a);
      for (const j of [JI.spine_01, JI.spine_02, JI.spine_03]) mulQ(q, q, 0, p.q, j * 4); at(JI.upperarm_l, JI.upperarm_r); add(sum.chest, Math.atan2(-v[2], v[0]), a);
    }
    // wanted: [degrees either way, when (of a stride, after the left foot comes down)]
    const old = sm(58, 74, this.p.age), own = 0.86 + 0.28 * trait(this.p, 11), goal = (deg: number, when: number) => [deg * D * Math.cos(2 * Math.PI * when), -deg * D * Math.sin(2 * Math.PI * when)], len = (x: number[]) => Math.hypot(x[0], x[1]);
    const tip = goal((this.p.sex === 'f' ? 3.5 : 2.9) * own * (1 - old), 0.14), turn = goal(3.6 * own * (1 - 0.5 * old), 0.06), y = len(sum.yaw), most = 5.8 * D;
    const L = { roll: len(sum.roll) >= len(tip) ? [0, 0] : [tip[0] - sum.roll[0], tip[1] - sum.roll[1]], yaw: y > most ? [sum.yaw[0] * (most / y - 1), sum.yaw[1] * (most / y - 1)] : [0, 0], chest: [(turn[0] - sum.chest[0]) * (1 - old), (turn[1] - sum.chest[1]) * (1 - old)], left };
    this.lacks.set(ci, L); return L;
  }
  private weigh(p: Pose, ci: number, v: number) {
    if (!this.restJoints) return; const L = this.lackOf(ci) as ReturnType<Animator['lackOf']> & { left: number }, k = sm(0.35, 1.1, v), a = 2 * Math.PI * (this.phase - L.left), at = (c: number[]) => k * (c[0] * Math.cos(a) - c[1] * Math.sin(a)), roll = at(L.roll), yaw = at(L.yaw), chest = at(L.chest);
    const about = (y: number, r: number) => { const cy = Math.cos(y / 2), sy = Math.sin(y / 2), cr = Math.cos(r / 2), sr = Math.sin(r / 2); return [sy * sr, sy * cr, cy * sr, cy * cr]; }, inv = (q: ArrayLike<number>) => [-q[0], -q[1], -q[2], q[3]], P = p.q;
    // every bone's turn in the world is what it was, times what its part of the body adds
    const step = (j: number, w0: number[], e0: number[], e1: number[]) => { const o = j * 4, l = [P[o], P[o + 1], P[o + 2], P[o + 3]], t = [0, 0, 0, 1], w = [0, 0, 0, 1]; mulQ(w, w0, 0, l, 0); mulQ(t, e0, 0, w0, 0); const back = inv(t); mulQ(t, back, 0, e1, 0); mulQ(t, t, 0, w, 0); for (let i = 0; i < 4; i++) P[o + i] = t[i]; return w; };
    const o = JI.pelvis * 4, w0 = [P[o], P[o + 1], P[o + 2], P[o + 3]], hip = about(yaw, roll), none = [0, 0, 0, 1], q = [0, 0, 0, 1]; mulQ(q, hip, 0, w0, 0); for (let i = 0; i < 4; i++) P[o + i] = q[i];
    step(JI.thigh_l, w0, hip, none); step(JI.thigh_r, w0, hip, none);
    const e1 = about(yaw + (chest - yaw) * 0.34, roll * 0.5), e2 = about(yaw + (chest - yaw) * 0.7, roll * 0.15), e3 = about(chest, 0), e4 = about(chest * 0.45, 0);
    let w = step(JI.spine_01, w0, hip, e1); w = step(JI.spine_02, w, e1, e2); w = step(JI.spine_03, w, e2, e3); w = step(JI.neck_01, w, e3, e4); step(JI.Head, w, e4, about(chest * 0.2, 0));
  }
  private absPelvis(p: Pose, ci: number) {
    const c: Clip = this.lib.clips[ci];
    if (c.info.natural) for (let k = 0; k < 3; k++) p.pelvis[k] = p.pelvis[k] * this.legScale + this.restPelvis[k];
    else if (c.pelvisRelative) for (let k = 0; k < 3; k++) p.pelvis[k] += this.restPelvis[k];
    else { p.pelvis[0] *= this.pelvisScale; p.pelvis[1] *= this.pelvisScale; p.pelvis[2] = p.pelvis[2] * this.pelvisScale + this.restPelvis[2]; }
  }
  /** running from something: looks back over the shoulder every second or two */
  scared = false;
  private moveW = 0; private halting = false; /** strides a second just now */ private beat = 0;
  private playFirst(w: Pose) {
    const F = this.first!, c = this.lib.clips[F.clip]; this.lib.accumulate(F.clip, F.t, 1, w); normalizePose(w);
    if (F.flip) mirror(w); this.absPelvis(w, F.clip); void c;
  }
  /** the pose last drawn is carried over into what follows */
  private keepCarry() { this.carryT = 0; }
  /** fades out the difference between the clip that ended and this one, so the change shows in no single frame */
  private handOn(w: Pose, dt: number) {
    if (this.carryT > HAND_ON) return;
    // the feet go over as places on the ground, not as joint angles (blended by angle a leg was drawn through dead straight, and its knee snapped)
    const feet = !!this.restJoints; if (feet) { this.fkLegs(w); for (let i = 0; i < 2; i++) for (let c = 0; c < 3; c++) FT[i][c] = FP[(i ? JI.foot_r : JI.foot_l) * 3 + c]; }
    if (feet && this.carryT === 0) { this.fkLegs(this.lastWalk); for (let i = 0; i < 2; i++) for (let c = 0; c < 3; c++) this.carryFoot[i * 3 + c] = FP[(i ? JI.foot_r : JI.foot_l) * 3 + c] - FT[i][c]; }
    if (this.carryT === 0) { // the difference, joint by joint: carry = w^-1 . last
      for (let j = 0; j < NUM_JOINTS; j++) { qMul(w.q, j * 4, this.lastWalk.q, j * 4, _wn, true); const k = _wn[3] < 0 ? -1 : 1; for (let c = 0; c < 4; c++) this.carry.q[j * 4 + c] = _wn[c] * k; }
      for (let k = 0; k < 3; k++) this.carry.pelvis[k] = this.lastWalk.pelvis[k] - w.pelvis[k];
    }
    const x = this.carryT / HAND_ON, k = 1 - x * x * (3 - 2 * x); this.carryT += Math.max(1e-4, dt);
    for (let j = 0; j < NUM_JOINTS; j++) {
      const o = j * 4, C = this.carry.q; _wp[0] = C[o] * k; _wp[1] = C[o + 1] * k; _wp[2] = C[o + 2] * k; _wp[3] = 1 - k + C[o + 3] * k;
      const l = Math.sqrt(_wp[0] * _wp[0] + _wp[1] * _wp[1] + _wp[2] * _wp[2] + _wp[3] * _wp[3]) || 1; for (let c = 0; c < 4; c++) _wp[c] /= l;
      qMul(w.q, o, _wp, 0, _wn, false); for (let c = 0; c < 4; c++) w.q[o + c] = _wn[c];
    }
    for (let i = 0; i < 3; i++) w.pelvis[i] += this.carry.pelvis[i] * k;
    if (!feet) return;
    this.fkLegs(w); for (let i = 0; i < 2; i++) { const f = (i ? JI.foot_r : JI.foot_l) * 4; for (let c = 0; c < 4; c++) FT[i][3 + c] = FQ[f + c]; for (let c = 0; c < 3; c++) FT[i][c] += this.carryFoot[i * 3 + c] * k; }
    for (let i = 0; i < 2; i++) this.placeFoot(w, i ? 'r' : 'l', FT[i]);
  }
  /**
   * A captured walk at another pace: the ankles go k times as far fore and aft and the legs are solved to them, so the planted foot still
   * moves at exactly the ground's speed and the knees keep their own bend. The hips come down where a longer step needs it.
   */
  private stepOut(p: Pose, k: number, ci: number) {
    const lift = ci === this.run ? Math.min(1, Math.pow(k, 1.6)) : Math.sqrt(k), m = this.lib.mean(ci), ka = Math.min(1.35, Math.max(0.5, k)) * this.armSwing * (ci !== this.run && this.lib.clips[ci].info.name === 'walk_reserved' ? 2 : 1) /* (its performer all but held them still: 5 to 15 degrees; 36 measured walkers 24.5, never under 10.8 (PMC6935151)) */ * (1 + 0.1 * Math.sin(this.time * 0.61 + this.p.age) + 0.07 * Math.sin(this.time * 0.23 + this.p.stride * 40)); // (nobody swings two strides alike)
    for (let i = 0; i < WARP_ARMS.length; i++) extrapolate(m.q, p.q, WARP_ARMS[i], ka);
    if (!this.restJoints || Math.abs(k - 1) < 0.01) return;
    this.fkLegs(p); const z0 = this.restPelvis[2]; let drop = 0, rise = 1;
    for (let i = 0; i < 2; i++) {
      const th = i ? JI.thigh_r : JI.thigh_l, ca = i ? JI.calf_r : JI.calf_l, fo = i ? JI.foot_r : JI.foot_l, T = FT[i], rest = this.restJoints[fo * 3 + 1];
      T[0] = FP[fo * 3]; T[1] = FP[fo * 3 + 1]; T[2] = z0 + (FP[fo * 3 + 2] - z0) * k; if (T[1] > rest) T[1] = rest + (T[1] - rest) * lift;
      for (let c = 0; c < 4; c++) T[3 + c] = FQ[fo * 4 + c];
      const len = legLen(th, ca, fo) - KNEE_SOFT * 0.6, dx = T[0] - FP[th * 3], dz = T[2] - FP[th * 3 + 2], h2 = len * len - dx * dx - dz * dz;
      let need = FP[th * 3 + 1] - T[1] - Math.sqrt(Math.max(0.01, h2));
      // the foot behind comes up on its toes before the hips go down for it
      if (need > 0 && dz < 0) { const up = 0.07 * this.legScale * (1 - Math.exp(-need / (0.07 * this.legScale))); T[1] += up; need -= up; }
      drop = Math.max(drop, need);
      // on a shorter step the hips dip less: as high as either leg, bent as filmed, now carries them (kept at the long step's dip, the knee was bent 25 degrees on landing)
      const hy = FP[th * 3 + 1] - FP[fo * 3 + 1], ez = FP[fo * 3 + 2] - FP[th * 3 + 2]; rise = Math.min(rise, T[1] + Math.sqrt(Math.max(0.01, hy * hy + ez * ez - dz * dz)) - FP[th * 3 + 1]);
    }
    p.pelvis[1] += k < 1 && ci !== this.run && drop <= 0 ? Math.max(0, rise) : -drop;
    for (let i = 0; i < 2; i++) this.placeFoot(p, i ? 'r' : 'l', FT[i]);
  }
  /** Solves a leg so that its ankle is at T[0..2] with the foot turned as T[3..6] (body frame); the knee bends in its own plane. */
  private placeFoot(p: Pose, s: 'l' | 'r', T: number[]) {
    const th = s === 'l' ? JI.thigh_l : JI.thigh_r, ca = s === 'l' ? JI.calf_l : JI.calf_r, fo = s === 'l' ? JI.foot_l : JI.foot_r;
    this.fkLegs(p); const A = dist3(th, ca), B = dist3(ca, fo), tx = T[0] - FP[th * 3], ty = T[1] - FP[th * 3 + 1], tz = T[2] - FP[th * 3 + 2], l1 = Math.sqrt(tx * tx + ty * ty + tz * tz), want = softReach(l1, A + B, KNEE_SOFT);
    rotLocal(p, ca, kneeOf(A, B, want) - kneeOf(A, B, dist3(th, fo)), 0, 0); this.fkLegs(p);
    const ox = FP[fo * 3] - FP[th * 3], oy = FP[fo * 3 + 1] - FP[th * 3 + 1], oz = FP[fo * 3 + 2] - FP[th * 3 + 2], l0 = Math.sqrt(ox * ox + oy * oy + oz * oz);
    const cx = oy * tz - oz * ty, cy = oz * tx - ox * tz, cz = ox * ty - oy * tx, cw = l0 * l1 + ox * tx + oy * ty + oz * tz, n = Math.sqrt(cx * cx + cy * cy + cz * cz + cw * cw) || 1, P = JOINTS[th].parent * 4;
    QI[0] = -FQ[P]; QI[1] = -FQ[P + 1]; QI[2] = -FQ[P + 2]; QI[3] = FQ[P + 3]; rotV(VD, QI, cx / n, cy / n, cz / n); QR[0] = VD[0]; QR[1] = VD[1]; QR[2] = VD[2]; QR[3] = cw / n;
    mulQ(QC, QR, 0, p.q, th * 4); for (let c = 0; c < 4; c++) p.q[th * 4 + c] = QC[c]; this.fkLegs(p);
    QI[0] = -FQ[ca * 4]; QI[1] = -FQ[ca * 4 + 1]; QI[2] = -FQ[ca * 4 + 2]; QI[3] = FQ[ca * 4 + 3]; mulQ(QC, QI, 0, T, 3); for (let c = 0; c < 4; c++) p.q[fo * 4 + c] = QC[c];
  }
  /** Scale the leg/arm swing (and pelvis bob) about the neutral stance by k (stride warp). */
  private warp(p: Pose, k: number) {
    const n = this.neutral;
    // the thighs scale as they swing in the body's frame, not the pelvis's: scaled about the pelvis, a share of its forward tilt
    // went with them (a jog slowed to 3 m/s trailed both legs, -47..9 deg; a lengthened walk kicked forward). ?oldgait
    for (let i = 0; i < WARP_LEGS.length; i++) if (OLD_GAIT || i > 1) extrapolate(n.q, p.q, WARP_LEGS[i], k); else {
      const o = WARP_LEGS[i] * 4, P = JI.pelvis * 4;
      qMul(n.q, P, n.q, o, _wn, false); qMul(p.q, P, p.q, o, _wp, false); extrapolate(_wn, _wp, 0, k); qMul(p.q, P, _wp, 0, _wn, true);
      p.q[o] = _wn[0]; p.q[o + 1] = _wn[1]; p.q[o + 2] = _wn[2]; p.q[o + 3] = _wn[3];
    }
    const ks = Math.min(1.3, 0.4 + 0.6 * k) * this.p.swing;
    for (let i = 0; i < WARP_ARMS.length; i++) extrapolate(n.q, p.q, WARP_ARMS[i], ks);
    // pelvis bob: smaller strides bob less
    const restY = this.restPelvis[1];
    p.pelvis[1] = restY + (p.pelvis[1] - restY) * Math.min(1.2, k) * this.p.bounce;
  }
  private stepEvents(ci: number, from: number, to: number, speed: number) {
    const cc = this.lib.clips[ci].info.contacts;
    for (const foot of SIDES) for (let i = 0; i < cc[foot].length; i++) {
      const a = cc[foot][i][0], crossed = from <= to ? from < a && to >= a : from < a || to >= a;
      if (crossed && a > 0.001) this.events.push({ type: 'footstep', foot, speed });
    }
  }
}

// ---- pose helpers ------------------------------------------------------------------------------
// (lever 3a: the per-frame path allocates nothing — module constants and scratch instead of per-call arrays and closures)
const WARP_LEGS = [JI.thigh_l, JI.thigh_r, JI.calf_l, JI.calf_r, JI.foot_l, JI.foot_r, JI.ball_l, JI.ball_r];
const WARP_ARMS = [JI.upperarm_l, JI.upperarm_r, JI.lowerarm_l, JI.lowerarm_r];
const SIDES = ['l', 'r'] as const, NO_EVENTS: never[] = [];
/** seconds a change of captured clip takes to fade */
const HAND_ON = 0.35;
/** step length over steps a minute, by 60: 0.0065 m is usual, which makes 110 steps a minute at 1.3 m/s (docs/refs/movement-footage.md) */
const WALK_RATIO = 0.0065 / 60;
/** how much wider each leg stands while turning on the spot (rad) */
const TURN_WIDE = 0.17;
/** moods without a take of their own */
const MOOD: Record<string, string> = { sad: 'warm', afraid: 'nervous' };
/** and one standing take into the next */
const STAND_FADE = 1.1, NOT_TALKING = /folded|clasped|behind/;
const _wn = new Float32Array(4), _wp = new Float32Array(4);
/** out = a * b (or a^-1 * b) */
function qMul(A: Float32Array, i: number, B: Float32Array, j: number, out: Float32Array, inv: boolean) {
  const s = inv ? -1 : 1, ax = A[i] * s, ay = A[i + 1] * s, az = A[i + 2] * s, aw = A[i + 3], bx = B[j], by = B[j + 1], bz = B[j + 2], bw = B[j + 3];
  out[0] = aw * bx + ax * bw + ay * bz - az * by; out[1] = aw * by - ax * bz + ay * bw + az * bx; out[2] = aw * bz + ax * by - ay * bx + az * bw; out[3] = aw * bw - ax * bx - ay * by - az * bz;
}
const _mirrorQ = new Float32Array(NUM_JOINTS * 4);
function strideOf(lib: AnimLibrary, ci: number) { return lib.clips[ci].info.speed * lib.clips[ci].info.duration; }
function inContact(iv: [number, number][], ph: number) { for (let i = 0; i < iv.length; i++) if ((ph >= iv[i][0] && ph <= iv[i][1]) || ph + 1 <= iv[i][1]) return true; return false; }
/** degrees the neck is drawn back in every pose (tools/characters/posture.ts). ?oldneck */
const NECK_BACK = typeof location !== 'undefined' && location.search.includes('oldneck') ? 0 : 0.14;
function slerpJoint(out: Pose, p: Pose, j: number, w: number) {
  const o = j * 4, d = out.q[o] * p.q[o] + out.q[o + 1] * p.q[o + 1] + out.q[o + 2] * p.q[o + 2] + out.q[o + 3] * p.q[o + 3] < 0 ? -w : w; let L = 0; for (let k = 0; k < 4; k++) { const q = (out.q[o + k] = out.q[o + k] * (1 - w) + p.q[o + k] * d); L += q * q; } L = Math.sqrt(L) || 1; for (let k = 0; k < 4; k++) out.q[o + k] /= L;
}
function addWeighted(acc: Pose, p: Pose, w: number) {
  for (let j = 0; j < NUM_JOINTS; j++) {
    const o = j * 4;
    let x = p.q[o], y = p.q[o + 1], z = p.q[o + 2], ww = p.q[o + 3];
    if (acc.q[o] * x + acc.q[o + 1] * y + acc.q[o + 2] * z + acc.q[o + 3] * ww < 0) { x = -x; y = -y; z = -z; ww = -ww; }
    acc.q[o] += x * w; acc.q[o + 1] += y * w; acc.q[o + 2] += z * w; acc.q[o + 3] += ww * w;
  }
  for (let k = 0; k < 3; k++) acc.pelvis[k] += p.pelvis[k] * w;
}
/** out = nlerp(out, p, w) per joint (mask optional, 0..255). */
function blendInto(out: Pose, p: Pose, w: number, mask: Uint8Array | null = null) {
  if (w <= 0) return;
  for (let j = 0; j < NUM_JOINTS; j++) {
    const ww = mask ? w * (mask[j] / 255) : w;
    if (ww <= 0) continue;
    const o = j * 4;
    let x = p.q[o], y = p.q[o + 1], z = p.q[o + 2], qw = p.q[o + 3];
    if (out.q[o] * x + out.q[o + 1] * y + out.q[o + 2] * z + out.q[o + 3] * qw < 0) { x = -x; y = -y; z = -z; qw = -qw; }
    const a = out.q[o] + (x - out.q[o]) * ww, b = out.q[o + 1] + (y - out.q[o + 1]) * ww, c = out.q[o + 2] + (z - out.q[o + 2]) * ww, d = out.q[o + 3] + (qw - out.q[o + 3]) * ww;
    const l = Math.sqrt(a * a + b * b + c * c + d * d) || 1;
    out.q[o] = a / l; out.q[o + 1] = b / l; out.q[o + 2] = c / l; out.q[o + 3] = d / l;
  }
  if (!mask) for (let k = 0; k < 3; k++) out.pelvis[k] += (p.pelvis[k] - out.pelvis[k]) * w;
}
function extrapolate(n: Float32Array, q: Float32Array, j: number, k: number) {
  const o = j * 4;
  let ax = n[o], ay = n[o + 1], az = n[o + 2], aw = n[o + 3];
  if (ax * q[o] + ay * q[o + 1] + az * q[o + 2] + aw * q[o + 3] < 0) { ax = -ax; ay = -ay; az = -az; aw = -aw; }
  const x = ax + (q[o] - ax) * k, y = ay + (q[o + 1] - ay) * k, z = az + (q[o + 2] - az) * k, w = aw + (q[o + 3] - aw) * k;
  const l = Math.sqrt(x * x + y * y + z * z + w * w) || 1;
  q[o] = x / l; q[o + 1] = y / l; q[o + 2] = z / l; q[o + 3] = w / l;
}
/** Mirror a pose left↔right (swap sides, reflect across the YZ plane). */
export function mirror(p: Pose) {
  const q = _mirrorQ; q.set(p.q);
  for (let j = 0; j < NUM_JOINTS; j++) {
    const m = MIRROR[j];
    p.q[j * 4] = q[m * 4]; p.q[j * 4 + 1] = -q[m * 4 + 1]; p.q[j * 4 + 2] = -q[m * 4 + 2]; p.q[j * 4 + 3] = q[m * 4 + 3];
  }
  p.pelvis[0] = -p.pelvis[0];
}
/** Pre-multiply a small parent-frame rotation (radians, XYZ) onto a joint. */
/** out = a . b (out may be a or b) */
function mulQ(out: number[], a: ArrayLike<number>, ao: number, b: ArrayLike<number>, bo: number) {
  const ax = a[ao], ay = a[ao + 1], az = a[ao + 2], aw = a[ao + 3], bx = b[bo], by = b[bo + 1], bz = b[bo + 2], bw = b[bo + 3];
  out[0] = aw * bx + ax * bw + ay * bz - az * by; out[1] = aw * by - ax * bz + ay * bw + az * bx; out[2] = aw * bz + ax * by - ay * bx + az * bw; out[3] = aw * bw - ax * bx - ay * by - az * bz;
}
/** out = q . v . q^-1 */
function rotV(out: number[], q: ArrayLike<number>, x: number, y: number, z: number) {
  const tx = 2 * (q[1] * z - q[2] * y), ty = 2 * (q[2] * x - q[0] * z), tz = 2 * (q[0] * y - q[1] * x);
  out[0] = x + q[3] * tx + q[1] * tz - q[2] * ty; out[1] = y + q[3] * ty + q[2] * tx - q[0] * tz; out[2] = z + q[3] * tz + q[0] * ty - q[1] * tx;
}
const FP = new Float32Array(NUM_JOINTS * 3), FQ = new Float32Array(NUM_JOINTS * 4);
/** scratch of the captured walk's leg solve: each foot's place and turn */
const FT = [[0, 0, 0, 0, 0, 0, 1], [0, 0, 0, 0, 0, 0, 1]], QI = [0, 0, 0, 1];
const dist3 = (a: number, b: number) => { const x = FP[a * 3] - FP[b * 3], y = FP[a * 3 + 1] - FP[b * 3 + 1], z = FP[a * 3 + 2] - FP[b * 3 + 2]; return Math.sqrt(x * x + y * y + z * z); };
const legLen = (th: number, ca: number, fo: number) => dist3(th, ca) + dist3(ca, fo);
/** how far the fingers close up beside the middle one, and how far a free wrist hangs toward the palm (rad) */
/** things that take an arm (tools/characters/moves-wonders.ts) */
const HOLDS: Record<string, { clip: string; s: 'l' | 'r' }> = { jacket: { clip: 'hold_jacket', s: 'l' }, cup: { clip: 'hold_cup', s: 'r' } };
/** counting on the fingertips: the first touch comes after, then one every (s) */
const COUNT = [0.4, 0.44];
const TOUCH: Record<string, [number, number, number]> = { habit_cuff: [0.8, 1.9, 0.025], habit_ring: [0.8, 3, -0.085], habit_bracelet: [0.8, 2.8, 0.01] };
const SAID_ARMS = [JI.upperarm_l, JI.lowerarm_l, JI.upperarm_r, JI.lowerarm_r];
const ARMS = (s: 'l' | 'r') => { const m = new Uint8Array(NUM_JOINTS); JOINTS.forEach((_, i) => { let k: number = i; while (k > 0 && k !== JI[`clavicle_${s}`]) k = JOINTS[k].parent; if (k === JI[`clavicle_${s}`]) m[i] = 255; }); return m; };
const HEAD1 = new Uint8Array(NUM_JOINTS);
const ARM_MASK = { l: ARMS('l'), r: ARMS('r') }, TRUNK_MASK = (() => { const m = new Uint8Array(NUM_JOINTS); for (const n of MASKS.upper) if (!ARM_MASK.l[JI[n]] && !ARM_MASK.r[JI[n]]) m[JI[n]] = 255; return m; })();
const LIVE = ['index', 'middle', 'ring', 'pinky'] as const, STILL_FINGERS = typeof location !== 'undefined' && location.search.includes('stillfingers');
/** ?oldhips: the captured walks' hips and shoulders as they come */
const OLD_HIPS = typeof location !== 'undefined' && location.search.includes('oldhips');
const /** how fast the beat of the steps slows, at most (strides a second, each second) */ BEAT_FALL = 0.3, TOGETHER = 0.85, WRIST_IN = 0.24, /** how far a heavy man leans his chest back (rad) */ BELLY = 0.12, /** from the hip joint out past the thigh's flesh to the middle of a hand (m) */ HIP_FLESH = 0.168, /** from the cloth over the hip to the middle of the hand beside it (m) */ HAND_ROOM = 0.02;
/** p.q[j] = p.q[j] * rotation by a about the unit axis ax */
const rotLocalAfter = (p: Pose, j: number, ax: number[], a: number) => { const n = Math.sin(a / 2); QI[0] = ax[0] * n; QI[1] = ax[1] * n; QI[2] = ax[2] * n; QI[3] = Math.cos(a / 2); mulQ(QC, p.q, j * 4, QI, 0); for (let c = 0; c < 4; c++) p.q[j * 4 + c] = QC[c]; };
/** knee flexion for a hip-to-ankle distance L, thigh A and shin B */
const kneeOf = (A: number, B: number, L: number) => Math.PI - Math.acos(Math.max(-1, Math.min(1, (A * A + B * B - L * L) / (2 * A * B))));
const OLD_FLOOR = typeof location !== 'undefined' && location.search.includes('oldfloor');
/** joints of the trunk and how far their middle keeps off the ground (m, for a man of 1.76) */
const TRUNK: [number, number][] = [[JI.pelvis, 0.105], [JI.spine_01, 0.105], [JI.spine_02, 0.115], [JI.spine_03, 0.12], [JI.neck_01, 0.08], [JI.Head, 0.085], [JI.thigh_l, 0.085], [JI.thigh_r, 0.085], [JI.upperarm_l, 0.055], [JI.upperarm_r, 0.055]];
const FINGERS = new Set(JOINTS.map((_, i) => i).filter((i) => /^(thumb|index|middle|ring|pinky)_/.test(JOINTS[i].name)));
const FINGERTIP = new Set(['ring_03_l', 'middle_03_l', 'index_03_l', 'ring_03_r', 'middle_03_r', 'index_03_r'].map((n) => JI[n]));
/** each limb from its root: the bone that turns, the joint it must keep up, that joint's thickness (m) */
const LIMBS: [number, number, number][][] = (['l', 'r'] as const).flatMap((s) => [
  [[JI[`thigh_${s}`], JI[`calf_${s}`], 0.07], [JI[`calf_${s}`], JI[`foot_${s}`], 0.065], [JI[`foot_${s}`], JI[`ball_${s}`], 0.03]],
  [[JI[`upperarm_${s}`], JI[`lowerarm_${s}`], 0.05], [JI[`lowerarm_${s}`], JI[`hand_${s}`], 0.03], [JI[`hand_${s}`], JI[`middle_01_${s}`], 0.02], [JI[`hand_${s}`], JI[`ring_03_${s}`], 0.022], [JI[`hand_${s}`], JI[`middle_03_${s}`], 0.022], [JI[`hand_${s}`], JI[`index_03_${s}`], 0.022]],
] as [number, number, number][][]);
const QT = [0, 0, 0, 1], QP = [0, 0, 0, 1], QC = [0, 0, 0, 1], QR = [0, 0, 0, 1], VD = [0, 0, 0];
/** sideways angles of free arms (radians, + away from the body) */
const LEG_CHAIN = [JI.root, JI.pelvis, JI.thigh_l, JI.calf_l, JI.foot_l, JI.thigh_r, JI.calf_r, JI.foot_r];
const OLD_REST = typeof location !== 'undefined' && location.search.includes('oldrest');
const STANCE = typeof location !== 'undefined' && location.search.includes('oldstance') ? 0 : 0.062;
const ARM_HANG = { upper: 0.115, fore: 0.03, lift: typeof location !== 'undefined' && location.search.includes('lift=') ? +new URLSearchParams(location.search).get('lift')! : -0.06 };
const OLD_ARMS = typeof location !== 'undefined' && location.search.includes('oldarms');
const OLD_THUMB = typeof location !== 'undefined' && location.search.includes('oldthumb');
export function rotLocal(p: Pose, j: number, x: number, y: number, z: number) {
  if (!x && !y && !z) return;
  const c1 = Math.cos(x / 2), s1 = Math.sin(x / 2), c2 = Math.cos(y / 2), s2 = Math.sin(y / 2), c3 = Math.cos(z / 2), s3 = Math.sin(z / 2);
  const rx = s1 * c2 * c3 + c1 * s2 * s3, ry = c1 * s2 * c3 - s1 * c2 * s3, rz = c1 * c2 * s3 + s1 * s2 * c3, rw = c1 * c2 * c3 - s1 * s2 * s3;
  const o = j * 4, qx = p.q[o], qy = p.q[o + 1], qz = p.q[o + 2], qw = p.q[o + 3];
  p.q[o] = rw * qx + rx * qw + ry * qz - rz * qy;
  p.q[o + 1] = rw * qy - rx * qz + ry * qw + rz * qx;
  p.q[o + 2] = rw * qz + rx * qy - ry * qx + rz * qw;
  p.q[o + 3] = rw * qw - rx * qx - ry * qy - rz * qz;
}
