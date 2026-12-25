/**
 * Bakes a crowd template's animation set into skinning matrices (3×vec4 per bone per frame)
 * for GPU instancing. Poses come from the full Animator (stride warp, posture, layers), so the
 * crowd moves like the near characters; only the skeleton detail is reduced (fingers → hand,
 * jaw/eyes → head).
 */
import { JOINTS, NUM_JOINTS, crowdJoint } from '../rig';
import { bakeSkirt, type SkirtRig } from '../build/skirtRig';
import { Animator, reactsOnce, type Personality } from '../anim/Animator';
import type { AnimLibrary } from '../anim/AnimLibrary';

/** Crowd skeleton: the joints that survive crowdJoint(), in rig order. */
export const CROWD_JOINTS: number[] = [...new Set(JOINTS.map((_, j) => crowdJoint(j)))].sort((a, b) => a - b);
export const CROWD_INDEX: Int16Array = (() => { const m = new Int16Array(NUM_JOINTS).fill(-1); CROWD_JOINTS.forEach((j, i) => (m[j] = i)); return m; })();
export const NB = CROWD_JOINTS.length;

export interface BakeClip { name: string; frames: number; fps: number; loop: boolean; speed: number; cycle: number }
/** The crowd animation set. speed = ground speed the cycle was baked at (m/s); cycle = seconds per loop. */
/** only: bake for these template kinds only (vendor work clips stay out of everyone else's atlas). overlay: an upper-body action layered on a move cycle. */
export const CROWD_SET: { name: string; kind: 'idle' | 'move' | 'action'; speed?: number; action?: string; seconds?: number; fps?: number; only?: string[]; overlay?: string; /** plays from its first frame to its last and stays there */ once?: boolean }[] = [
  { name: 'idle', kind: 'idle', seconds: 12, fps: 5 }, // a filmed stand, weight on one leg, each their own (standOf)
  { name: 'look', kind: 'idle', seconds: 4.5, fps: 6, once: true }, // a look along the street and back: begins and ends as idle begins
  { name: 'idle_heat', kind: 'action', action: 'idle_heat', seconds: 5, fps: 10 },
  { name: 'walk_slow', kind: 'move', speed: 0.8, fps: 24 },
  { name: 'walk', kind: 'move', speed: 1.3, fps: 24 },
  { name: 'walk_brisk', kind: 'move', speed: 1.75, fps: 24 },
  { name: 'run', kind: 'move', speed: 3.6, fps: 24 },
  { name: 'sprint', kind: 'move', speed: 6.0, fps: 24 },
  { name: 'talk', kind: 'action', action: 'talk:neutral', seconds: 3.2, fps: 12 },
  { name: 'argue', kind: 'action', action: 'argue', seconds: 2.4, fps: 15 },
  { name: 'smoke', kind: 'action', action: 'smoke', seconds: 7, fps: 10 },
  { name: 'read', kind: 'action', action: 'read_paper', seconds: 6, fps: 10 },
  { name: 'sit', kind: 'action', action: 'seat', seconds: 8, fps: 4 }, // on a chair or a bench, each their own way (anim/seated.ts)
  { name: 'sit_high', kind: 'action', action: 'seat_6', seconds: 8, fps: 3 }, // on a stool at a counter (anim/seated.ts)
  { name: 'stoop', kind: 'action', action: 'sit_stoop', seconds: 6, fps: 4 },
  { name: 'lean', kind: 'action', action: 'lean_wall', seconds: 6, fps: 8 },
  { name: 'hail', kind: 'action', action: 'hail_cab', seconds: 2.6, fps: 15 },
  { name: 'cower', kind: 'action', action: 'cower', seconds: 2, fps: 12 },
  // bystanders' reactions (act:<name>, tools/characters/moves-react.ts)
  { name: 'flinch', kind: 'action', action: 'flinch', seconds: 1.1, fps: 14, once: true },
  { name: 'hands_up', kind: 'action', action: 'hands_up_still', seconds: 5, fps: 4 },
  { name: 'crouch', kind: 'action', action: 'duck', seconds: 6, fps: 5 },
  { name: 'hold_face', kind: 'action', action: 'hold_face', seconds: 4, fps: 4 },
  { name: 'walk_back', kind: 'move', speed: -0.8, fps: 15, overlay: 'back_off' },
  { name: 'dive', kind: 'action', action: 'dive_l', seconds: 1.3, fps: 14, once: true },
  { name: 'point', kind: 'action', action: 'point', seconds: 4, fps: 6 },
  { name: 'kneel', kind: 'action', action: 'kneel_by', seconds: 6, fps: 4 },
  { name: 'gawk', kind: 'action', action: 'gawk', seconds: 7, fps: 3 },
  { name: 'rubberneck', kind: 'action', action: 'rubberneck', seconds: 4, fps: 10 },
  { name: 'push', kind: 'move', speed: 1.3, fps: 24, overlay: 'push_rack' }, // a rolling rack or a cart: upright, the hands out (gameplay)
  { name: 'wave_off', kind: 'action', action: 'wave_off', seconds: 2.4, fps: 15 },
  // customers (any pedestrian): queue at a stall, lean in at the monte game, eat/drink on the go
  { name: 'queue', kind: 'action', action: 'queue', seconds: 7, fps: 8 },
  { name: 'watch', kind: 'action', action: 'watch', seconds: 4, fps: 10 },
  { name: 'walk_eat', kind: 'move', speed: 1.2, fps: 20, overlay: 'eat_walk' },
  { name: 'walk_sip', kind: 'move', speed: 1.2, fps: 20, overlay: 'sip_walk' },
  // under an open umbrella (umbrella.ts)
  { name: 'walk_umb', kind: 'move', speed: 1.3, fps: 14, overlay: 'umbrella' },
  { name: 'idle_umb', kind: 'action', action: 'umbrella', seconds: 4, fps: 1 },
  // bumps (sim MOVEMENT): stumble, knocked down, lying, getting up, angry
  { name: 'stumble', kind: 'action', action: 'stumble', seconds: 1.1, fps: 15, once: true },
  { name: 'fall', kind: 'action', action: 'fall_down', seconds: 0.9, fps: 15, once: true },
  { name: 'down', kind: 'action', action: 'down', seconds: 3, fps: 3 },
  // brought down on the run (characters' tackle): onto the front, up over hands and knees. The renderer blends between frames, so these are few
  { name: 'fall_run', kind: 'action', action: 'fall_run', seconds: 0.85, fps: 14, once: true },
  { name: 'down_prone', kind: 'action', action: 'down_prone', seconds: 2.6, fps: 3 },
  { name: 'get_up_prone', kind: 'action', action: 'get_up_prone', seconds: 2.3, fps: 8, once: true },
  // in bed (sim occupancy pose 'lie': ER and ward patients)
  { name: 'lie_bed', kind: 'action', action: 'lie_bed', seconds: 4, fps: 3 },
  { name: 'get_up', kind: 'action', action: 'get_up', seconds: 2.4, fps: 9, once: true },
  // sim incidents (fender-bender acts) and ambient scenarios (act:<name>), drunk walkers
  { name: 'inspect', kind: 'action', action: 'inspect', seconds: 4, fps: 8 },
  { name: 'shove', kind: 'action', action: 'shove', seconds: 1.8, fps: 15 },
  { name: 'details', kind: 'action', action: 'exchange_details', seconds: 4.5, fps: 8 },
  { name: 'cards', kind: 'action', action: 'play_cards', seconds: 6, fps: 8 },
  { name: 'cooloff', kind: 'action', action: 'cooloff', seconds: 2.4, fps: 15 },
  { name: 'slumped', kind: 'action', action: 'slumped', seconds: 6, fps: 6 },
  { name: 'sweep', kind: 'action', action: 'sweep', seconds: 2.2, fps: 12 },
  { name: 'pick_up', kind: 'action', action: 'pick_up', seconds: 1.6, fps: 8, once: true },
  { name: 'walk_drunk', kind: 'move', speed: 0.9, fps: 20, overlay: 'drunk_sway' },
  { name: 'toss', kind: 'action', action: 'toss_wrapper', seconds: 1.3, fps: 15, once: true },
  { name: 'shine_customer', kind: 'action', action: 'shine_customer', seconds: 6, fps: 6 },
  // street vendors' work (vendor templates only)
  { name: 'shuffle', kind: 'action', action: 'monte_shuffle', seconds: 1.6, fps: 15, only: ['vendor'] },
  { name: 'serve', kind: 'action', action: 'vendor_serve', seconds: 3, fps: 12, only: ['vendor'] },
  { name: 'call', kind: 'action', action: 'vendor_call', seconds: 2.4, fps: 12, only: ['vendor'] },
  { name: 'shout', kind: 'action', action: 'vendor_shout', seconds: 2, fps: 12, only: ['vendor'] },
  { name: 'duck', kind: 'action', action: 'duck_cart', seconds: 2, fps: 10, only: ['vendor'] },
  { name: 'right_cart', kind: 'action', action: 'right_cart', seconds: 3, fps: 12, only: ['vendor'] },
  { name: 'shine', kind: 'action', action: 'shine_shoes', seconds: 1.2, fps: 15, only: ['vendor'] },
  { name: 'deal', kind: 'action', action: 'deal_cards', seconds: 1.6, fps: 15, only: ['vendor'] },
];

export interface Baked { data: Float32Array; clips: BakeClip[]; frames: number }

/**
 * restJoints: the template's rest joint positions (character space, metres, shoe lift included).
 * Writes NB*3 vec4 per frame: rows of (worldMatrix × inverseBind).
 */
/** Baked for every template: idles, locomotion, talk, cower and the knock-down chain. The other actions are spread over
 * templates (bakeTemplate `subset`): baking every clip for every template needed ~1300 atlas frames each, so 60 templates
 * overflowed the 32k-frame atlas (oversight: 12 templates for 247 peds read as clones). */
export const CORE_CLIPS = new Set(['idle', 'look', 'idle_heat', 'walk_slow', 'walk', 'walk_brisk', 'run', 'sprint', 'talk', 'cower', 'flinch', 'hands_up', 'walk_back', 'stumble', 'fall', 'down', 'get_up', 'fall_run', 'down_prone', 'get_up_prone', 'lie_bed', 'sit', 'sit_high', 'stoop', 'walk_umb', 'idle_umb', 'pick_up']); // (sit: templates without it drew seated people standing in their chairs, half the Hotel Corwin's lobby: gameplay)
/** the filmed stands a baked person takes for idle and look; null: none loaded (the keyed idle stays) */
const standOf = (lib: AnimLibrary, sex: string | undefined, look: boolean, n: number): string | null => {
  const l = lib.clips.map((c) => c.info.name).filter((k) => k.startsWith(`stand_${sex ?? 'm'}_${look ? 'look' : 'calm'}`)); return l.length ? l[((Math.imul(n + 1, 0x9e3779b1) >>> 8) & 0xffff) % l.length] : null;
};
/** the last frames of a stretch go over into the first: a standing loop without a jump */
const SEAM = 4;
export function bakeTemplate(lib: AnimLibrary, restJoints: Float32Array, p: Personality, kind = 'general', subset?: { index: number; extra: number }, skirt: SkirtRig | null = null, seat = 0): Baked {
  const optional = CROWD_SET.filter((d) => !d.only && !CORE_CLIPS.has(d.name)).map((d) => d.name);
  const keep = (name: string) => {
    if (!subset || CORE_CLIPS.has(name) || !optional.includes(name)) return true;
    const j = optional.indexOf(name), n = optional.length;
    return ((j - subset.index * subset.extra) % n + n) % n < subset.extra;
  };
  const clips: BakeClip[] = [];
  const frames: Float32Array[] = []; let idle0: Float32Array | null = null;
  const restOff = new Float32Array(NUM_JOINTS * 3);
  for (let j = 0; j < NUM_JOINTS; j++) { const par = JOINTS[j].parent; for (let c = 0; c < 3; c++) restOff[j * 3 + c] = restJoints[j * 3 + c] - (par >= 0 ? restJoints[par * 3 + c] : 0); }
  const restPelvis: [number, number, number] = [restOff[3], restOff[4], restOff[5]];
  for (const def of CROWD_SET) {
    if (def.only && !def.only.includes(kind)) continue;
    if (!keep(def.name)) continue;
    const stand = def.kind === 'idle' ? standOf(lib, p.sex, def.name === 'look', subset?.index ?? 0) : null; if (def.name === 'look' && !stand) continue;
    const an = new Animator(lib, restPelvis, p);
    an.setRestJoints(restJoints);
    const dt = 1 / 60;
    let seconds = def.seconds ?? 2, fps = def.fps ?? 15, speed = 0;
    if (def.kind === 'move') {
      speed = def.speed!;
      if (def.overlay) void an.play(def.overlay, { loop: true, blendIn: 0.01 }).catch(() => {});
      for (let i = 0; i < 120; i++) { an.setLocomotion({ velocity: [0, 0, speed], grounded: true, heading: 0, mode: 'walk' }, dt); an.update(dt); }
      // one locomotion cycle at this speed (cadence model shared with Animator)
      const cps = an.walkName ? an.cadenceNow : cadence(speed, (restPelvis[1] / lib.restPelvisHeight) * p.stride); // (a captured walk has its own step)
      seconds = 1 / cps;
    } else {
      for (let i = 0; i < 30; i++) { an.setLocomotion({ velocity: [0, 0, 0], grounded: true, heading: 0, mode: 'walk' }, dt); an.update(dt); }
      if (stand) void an.play(stand, { loop: true, blendIn: 0.01 }).catch(() => {});
      if (def.action) void an.play(def.action === 'seat' ? `seat_${seat}` : def.action, { loop: true, blendIn: 0.01 }).catch(() => {});
      // (a loop settles first; a fall is wanted from its first frame: started a third of a second in and looped, it ended standing.
      // Played as a loop but never past its end: a single play fades back to standing over its last 0.2 s)
      if (def.once) { for (const q of (an as unknown as { actions: { w: number }[] }).actions) q.w = 1; an.update(1e-3); } else for (let i = 0; i < (def.action && reactsOnce(def.action) ? 1 : 20); i++) an.update(dt); // (a start or a jump is baked from its first moment)
    }
    const n = Math.max(2, Math.round(seconds * fps));
    const step = def.once ? (seconds - 0.06) / (n - 1) : seconds / n, first = frames.length, tail = stand && !def.once ? SEAM : 0;
    for (let f = 0; f < n + tail; f++) {
      const fr = skinFrame(an.pose.q, an.pose.pelvis, restOff, restJoints);
      if (skirt) bakeSkirt(fr, CROWD_INDEX, skirt, restJoints);
      frames.push(fr);
      const sub = Math.max(1, Math.round(step / dt));
      for (let k = 0; k < sub; k++) { an.setLocomotion({ velocity: [0, 0, speed], grounded: true, heading: 0, mode: 'walk' }, step / sub); an.update(step / sub); }
    }
    const mixInto = (to: Float32Array, from: Float32Array, k: number) => { for (let i = 0; i < to.length; i++) to[i] = from[i] + (to[i] - from[i]) * k; };
    if (tail) { for (let f = 0; f < tail; f++) mixInto(frames[first + f], frames[first + n + f], f / tail); frames.length = first + n; idle0 = frames[first]; }
    if (def.name === 'look' && idle0) for (let f = 0; f < SEAM; f++) { mixInto(frames[first + f], idle0, f / SEAM); mixInto(frames[first + n - 1 - f], idle0, f / SEAM); }
    clips.push({ name: def.name, frames: n, fps: n / seconds, loop: !def.once, speed, cycle: seconds });
  }
  const per = NB * 12;
  const data = new Float32Array(frames.length * per);
  frames.forEach((f, i) => data.set(f, i * per));
  return { data, clips, frames: frames.length };
}

export function cadence(v: number, legScale: number) {
  const wRun = smooth(2.0, 2.7, v);
  return Math.max(0.35, ((1 - wRun) * (0.55 + 0.27 * v) + wRun * (1.25 + 0.04 * v)) / Math.sqrt(legScale));
}
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Forward kinematics → per crowd joint 3×4 skin matrix rows (world × inverse bind). */
function skinFrame(q: Float32Array, pelvis: Float32Array, restOff: Float32Array, restJoints: Float32Array): Float32Array {
  // world rotation (quat) and position per joint
  const wq = new Float32Array(NUM_JOINTS * 4), wp = new Float32Array(NUM_JOINTS * 3);
  for (let j = 0; j < NUM_JOINTS; j++) {
    const par = JOINTS[j].parent;
    const lx = j === 1 ? pelvis[0] : restOff[j * 3], ly = j === 1 ? pelvis[1] : restOff[j * 3 + 1], lz = j === 1 ? pelvis[2] : restOff[j * 3 + 2];
    const qx = q[j * 4], qy = q[j * 4 + 1], qz = q[j * 4 + 2], qw = q[j * 4 + 3];
    if (par < 0) { wq.set([qx, qy, qz, qw], j * 4); wp.set([lx, ly, lz], j * 3); continue; }
    const px = wq[par * 4], py = wq[par * 4 + 1], pz = wq[par * 4 + 2], pw = wq[par * 4 + 3];
    // rotate the local offset by the parent's world rotation: v' = v + w·t + q×t, t = 2 q×v
    const tx = 2 * (py * lz - pz * ly), ty = 2 * (pz * lx - px * lz), tz = 2 * (px * ly - py * lx);
    wp[j * 3] = wp[par * 3] + lx + pw * tx + (py * tz - pz * ty);
    wp[j * 3 + 1] = wp[par * 3 + 1] + ly + pw * ty + (pz * tx - px * tz);
    wp[j * 3 + 2] = wp[par * 3 + 2] + lz + pw * tz + (px * ty - py * tx);
    wq[j * 4] = pw * qx + px * qw + py * qz - pz * qy;
    wq[j * 4 + 1] = pw * qy - px * qz + py * qw + pz * qx;
    wq[j * 4 + 2] = pw * qz + px * qy - py * qx + pz * qw;
    wq[j * 4 + 3] = pw * qw - px * qx - py * qy - pz * qz;
  }
  const out = new Float32Array(NB * 12);
  CROWD_JOINTS.forEach((j, i) => {
    const x = wq[j * 4], y = wq[j * 4 + 1], z = wq[j * 4 + 2], w = wq[j * 4 + 3];
    // rotation matrix rows
    const r = [
      [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
      [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
      [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)],
    ];
    // skin = [R | p] × [I | -rest]  →  translation = p - R·rest
    const rx = restJoints[j * 3], ry = restJoints[j * 3 + 1], rz = restJoints[j * 3 + 2];
    for (let k = 0; k < 3; k++) {
      const o = i * 12 + k * 4;
      out[o] = r[k][0]; out[o + 1] = r[k][1]; out[o + 2] = r[k][2];
      out[o + 3] = wp[j * 3 + k] - (r[k][0] * rx + r[k][1] * ry + r[k][2] * rz);
    }
  });
  return out;
}
