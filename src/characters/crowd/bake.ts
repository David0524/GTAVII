/**
 * Bakes a crowd template's animation set into skinning matrices (3×vec4 per bone per frame)
 * for GPU instancing. Poses come from the full Animator (stride warp, posture, layers), so the
 * crowd moves like the near characters; only the skeleton detail is reduced (fingers → hand,
 * jaw/eyes → head).
 */
import { JOINTS, NUM_JOINTS, crowdJoint } from '../rig';
import { bakeSkirt, CROWD, type SkirtRig } from '../build/skirtRig';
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
  { name: 'idle_heat', kind: 'action', action: 'idle_heat', seconds: 5, fps: 5 },
  { name: 'walk_slow', kind: 'move', speed: 0.8, fps: 24 },
  { name: 'walk', kind: 'move', speed: 1.3, fps: 24 },
  { name: 'walk_brisk', kind: 'move', speed: 1.75, fps: 24 },
  { name: 'run', kind: 'move', speed: 3.6, fps: 18 },
  { name: 'sprint', kind: 'move', speed: 6.0, fps: 18 },
  { name: 'talk', kind: 'action', action: 'talk:neutral', seconds: 3.2, fps: 8 },
  { name: 'argue', kind: 'action', action: 'argue', seconds: 2.4, fps: 10 },
  { name: 'smoke', kind: 'action', action: 'smoke', seconds: 7, fps: 6 },
  { name: 'read', kind: 'action', action: 'read_paper', seconds: 6, fps: 5 },
  { name: 'sit', kind: 'action', action: 'seat', seconds: 8, fps: 3 }, // on a chair or a bench, each their own way (anim/seated.ts)
  { name: 'sit_high', kind: 'action', action: 'seat_7', seconds: 8, fps: 3 }, // at a table or a counter (anim/seated.ts)
  { name: 'stoop', kind: 'action', action: 'sit_stoop', seconds: 6, fps: 4 },
  { name: 'sit_grass', kind: 'action', action: 'sit_grass', seconds: 9, fps: 1 }, // (sim act:sitGrass)
  { name: 'lean', kind: 'action', action: 'lean_wall', seconds: 6, fps: 4 },
  { name: 'hail', kind: 'action', action: 'hail_cab', seconds: 2.6, fps: 10 },
  { name: 'cower', kind: 'action', action: 'cower', seconds: 2, fps: 12 },
  // bystanders' reactions (act:<name>, tools/characters/moves-react.ts)
  { name: 'flinch', kind: 'action', action: 'flinch', seconds: 1.1, fps: 14, once: true },
  { name: 'hands_up', kind: 'action', action: 'hands_up_still', seconds: 5, fps: 4 },
  { name: 'crouch', kind: 'action', action: 'duck', seconds: 6, fps: 5 },
  { name: 'hold_face', kind: 'action', action: 'hold_face', seconds: 4, fps: 4 },
  { name: 'walk_back', kind: 'move', speed: -0.8, fps: 10, overlay: 'back_off' },
  { name: 'dive', kind: 'action', action: 'dive_l', seconds: 1.3, fps: 14, once: true },
  { name: 'point', kind: 'action', action: 'point', seconds: 4, fps: 4 },
  { name: 'kneel', kind: 'action', action: 'kneel_by', seconds: 6, fps: 4 },
  { name: 'gawk', kind: 'action', action: 'gawk', seconds: 7, fps: 3 },
  { name: 'rubberneck', kind: 'action', action: 'rubberneck', seconds: 4, fps: 6 },
  { name: 'push', kind: 'move', speed: 1.3, fps: 24, overlay: 'push_rack' }, // a rolling rack or a cart: upright, the hands out (gameplay)
  { name: 'wave_off', kind: 'action', action: 'wave_off', seconds: 2.4, fps: 10 },
  // customers (any pedestrian): queue at a stall, lean in at the monte game, eat/drink on the go
  { name: 'queue', kind: 'action', action: 'queue', seconds: 7, fps: 4 },
  { name: 'watch', kind: 'action', action: 'watch', seconds: 4, fps: 5 },
  { name: 'walk_eat', kind: 'move', speed: 1.2, fps: 16, overlay: 'eat_walk' },
  { name: 'walk_sip', kind: 'move', speed: 1.2, fps: 16, overlay: 'sip_walk' },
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
  { name: 'get_up', kind: 'action', action: 'get_up', seconds: 2.4, fps: 8, once: true },
  // sim incidents (fender-bender acts) and ambient scenarios (act:<name>), drunk walkers
  { name: 'inspect', kind: 'action', action: 'inspect', seconds: 4, fps: 5 },
  { name: 'shove', kind: 'action', action: 'shove', seconds: 1.8, fps: 12 },
  { name: 'details', kind: 'action', action: 'exchange_details', seconds: 4.5, fps: 5 },
  { name: 'cards', kind: 'action', action: 'play_cards', seconds: 6, fps: 5 },
  { name: 'cooloff', kind: 'action', action: 'cooloff', seconds: 2.4, fps: 10 },
  { name: 'slumped', kind: 'action', action: 'slumped', seconds: 6, fps: 4 },
  { name: 'sweep', kind: 'action', action: 'sweep', seconds: 2.2, fps: 12 },
  { name: 'pick_up', kind: 'action', action: 'pick_up', seconds: 1.6, fps: 8, once: true },
  { name: 'walk_drunk', kind: 'move', speed: 0.9, fps: 16, overlay: 'drunk_sway' },
  { name: 'toss', kind: 'action', action: 'toss_wrapper', seconds: 1.3, fps: 15, once: true },
  { name: 'shine_customer', kind: 'action', action: 'shine_customer', seconds: 6, fps: 4 },
  // street vendors' work (vendor templates only)
  { name: 'shuffle', kind: 'action', action: 'monte_shuffle', seconds: 1.6, fps: 15, only: ['vendor'] },
  { name: 'tend', kind: 'action', action: 'vendor', seconds: 9, fps: 3, only: ['vendor'] }, // standing behind the cart, the hands on it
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
export function bakeTemplate(lib: AnimLibrary, restJoints: Float32Array, p: Personality, kind = 'general', subset?: { index: number; extra: number }, skirt: SkirtRig | null = null, seat = 0, /** which way they lean on a table (seated.ts leanOf) */ lean = 0): Baked {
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
      if (def.action) void an.play(def.action === 'seat' ? `seat_${seat}` : def.action === 'seat_7' ? `seat_${7 + 2 * lean}` : def.action, { loop: true, blendIn: 0.01 }).catch(() => {});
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
    const mixInto = (to: Float32Array, from: Float32Array, k: number) => { for (let i = 0; i < to.length; i++) to[i] = from[i] + (to[i] - from[i]) * k; square(to); };
    // two poses mixed shrink a little: each bone is made to turn only, about its own joint
    const square = (m: Float32Array) => { for (let b = 0; b < NB; b++) { if (skirt && SKIRT_SLOTS.has(b)) continue; const s = b * 12, t = boneTexels(m, s, new Float32Array(8)), j = CROWD_JOINTS[b] * 3, J = [restJoints[j], restJoints[j + 1], restJoints[j + 2]], [x, y, z, w] = t; const r = [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)];
      for (let i = 0; i < 3; i++) { const at = m[s + i * 4] * J[0] + m[s + i * 4 + 1] * J[1] + m[s + i * 4 + 2] * J[2] + m[s + i * 4 + 3]; for (let c = 0; c < 3; c++) m[s + i * 4 + c] = r[i * 3 + c]; m[s + i * 4 + 3] = at - (r[i * 3] * J[0] + r[i * 3 + 1] * J[1] + r[i * 3 + 2] * J[2]); } } };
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

/** how much a skirt's bone is shortened on its three axes (skirtRig.ts: a long skirt in a lap), as one whole number a half float holds exactly: 4, 4 and 3 bits. 0: not at all */
const SQUEEZE = [[15, 20], [15, 20], [7, 8]] as const;
export const packSqueeze = (x: number, y: number, z: number) => [x, y, z].reduce((n, v, k) => n + Math.min(SQUEEZE[k][0], Math.max(0, Math.round((1 - v) * SQUEEZE[k][1]))) * [1, 16, 256][k], 0);
export const unpackSqueeze = (n: number): [number, number, number] => [1 - (n % 16) / 20, 1 - (Math.floor(n / 16) % 16) / 20, 1 - Math.floor(n / 256) / 8];
/** the bones a skirt takes over in a body that wears one (skirtRig.ts CROWD) */
export const SKIRT_SLOTS = new Set(CROWD.map(([j]) => CROWD_INDEX[j]));
const CLOTH_AT = [0, 0.72, 0];
/** a bone's three matrix rows (at `s` in `data`) as the walk table keeps them: its turn (quaternion), its place, and the squeeze. A third less memory, and the same
 *  pose: bones only turn and move, but for the skirt's in a lap */
export function boneTexels(data: ArrayLike<number>, s: number, out: Float32Array | number[] = [0, 0, 0, 0, 0, 0, 0, 0], /** a skirt's bone. (Elsewhere a short column is only two poses mixed) */ skirt = false) {
  const c = [0, 1, 2].map((k) => [data[s + k], data[s + 4 + k], data[s + 8 + k]]), L = c.map((v) => Math.hypot(v[0], v[1], v[2]) || 1);
  // the columns, squared up: the second against the first, the third from the two
  const x = c[0].map((v) => v / L[0]), d = (x[0] * c[1][0] + x[1] * c[1][1] + x[2] * c[1][2]) / L[1]; let y = c[1].map((v, k) => v / L[1] - x[k] * d); const l = Math.hypot(y[0], y[1], y[2]) || 1; y = y.map((v) => v / l);
  const z = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], t = x[0] + y[1] + z[2]; let q: number[];
  if (t > 0) { const r = Math.sqrt(1 + t) * 2; q = [(y[2] - z[1]) / r, (z[0] - x[2]) / r, (x[1] - y[0]) / r, r / 4]; }
  else if (x[0] > y[1] && x[0] > z[2]) { const r = Math.sqrt(1 + x[0] - y[1] - z[2]) * 2; q = [r / 4, (y[0] + x[1]) / r, (z[0] + x[2]) / r, (y[2] - z[1]) / r]; }
  else if (y[1] > z[2]) { const r = Math.sqrt(1 + y[1] - x[0] - z[2]) * 2; q = [(y[0] + x[1]) / r, r / 4, (z[1] + y[2]) / r, (z[0] - x[2]) / r]; }
  else { const r = Math.sqrt(1 + z[2] - x[0] - y[1]) * 2; q = [(z[0] + x[2]) / r, (z[1] + y[2]) / r, r / 4, (x[1] - y[0]) / r]; }
  // a skirt's bone lies between the two thighs, and no turn alone is that when they part: it is right at the middle of its cloth, not at the ground under it
  const sq = skirt && L.some((v) => v < 0.97) ? packSqueeze(L[0], L[1], L[2]) : 0, A = skirt ? CLOTH_AT : null, e = unpackSqueeze(sq), at = (k: number) => (A ? data[s + k * 4] * A[0] + data[s + k * 4 + 1] * A[1] + data[s + k * 4 + 2] * A[2] - (x[k] * A[0] * e[0] + y[k] * A[1] * e[1] + z[k] * A[2] * e[2]) : 0);
  for (let k = 0; k < 4; k++) out[k] = q[k]; for (let k = 0; k < 3; k++) out[4 + k] = data[s + k * 4 + 3] + at(k); out[7] = sq; return out;
}

const F32 = new Float32Array(1), U32 = new Uint32Array(F32.buffer);
/** a half float, as three's DataUtils.toHalfFloat makes it (tests/crowd-atlas.test.ts), without three in the build worker */
export function half(v: number): number {
  F32[0] = Math.min(65504, Math.max(-65504, v)); const f = U32[0], s = (f >>> 16) & 0x8000, e = ((f >>> 23) & 255) - 127, m = f & 0x7fffff;
  return e < -27 ? s : e < -14 ? s + (0x400 >> (-e - 14)) + (m >> (-e - 1)) : s + ((e + 15) << 10) + (m >> 13);
}
/** all of a template's frames as the walk table wants them: frames rows of NB bones, BONE_TEXELS RGBA texels each. In the build worker: it was 13 ms a frame of the
 *  main thread while people loaded, and most of its garbage (perf, 31 Dec) */
export function packFrames(data: Float32Array, frames: number, skirt: boolean): Uint16Array<ArrayBuffer> {
  const o = new Uint16Array(frames * NB * 8), e = new Float32Array(8);
  for (let f = 0; f < frames; f++) for (let b = 0; b < NB; b++) { const k = (f * NB + b) * 8; boneTexels(data, (f * NB + b) * 12, e, skirt && SKIRT_SLOTS.has(b)); for (let c = 0; c < 8; c++) o[k + c] = half(e[c]); }
  return o;
}
