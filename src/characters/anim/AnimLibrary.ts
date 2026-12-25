/**
 * Clip storage and sampling (no three.js AnimationMixer: one flat pose buffer per character and
 * cheap nlerp blending keep the per-character cost to a few microseconds per joint).
 * A Pose is local joint rotations (x,y,z,w per joint) + the pelvis offset from the root.
 */
import { readContainer, readContainerAsync, formatReady, type Container } from '../format';
import { JOINT_INDEX, NUM_JOINTS } from '../rig';

export interface ClipInfo {
  name: string; duration: number; frames: number; fps: number; loop: boolean;
  /** Ground speed of the source clip (m/s, on the neutral body) and its travel per playthrough. */
  speed: number; travel: number[];
  /** Normalised [start, end] foot-contact intervals, per foot. */
  contacts: { l: [number, number][]; r: [number, number][] };
  /** Timed events (footstep, contact, hail …), seconds. */
  events?: { t: number; type: string; data?: any }[];
  /** Captured walks: strides in the loop (each starts at the left heel's strike), and that the clip stands upright as it is. */
  cycles?: number; natural?: boolean;
  /** 'held': the hands are kept somewhere (pockets, behind the back, folded, on a stick) */
  arms?: string; body?: boolean; /** made for the upper body: played by its own name it lies over the legs' own business */ upper?: boolean;
  /** A first step: the way gone (m, on the neutral body) at each frame. */
  dist?: number[];
}

export class Pose {
  readonly q = new Float32Array(NUM_JOINTS * 4);
  readonly pelvis = new Float32Array(3);
  constructor() { this.identity(); }
  identity() { this.q.fill(0); for (let j = 0; j < NUM_JOINTS; j++) this.q[j * 4 + 3] = 1; this.pelvis.fill(0); return this; }
  copy(p: Pose) { this.q.set(p.q); this.pelvis.set(p.pelvis); return this; }
}

/** A sampled clip, either retargeted (anims.bin) or authored procedurally (authored.ts). */
export interface Clip {
  info: ClipInfo;
  rot: Int16Array | Float32Array; // frames × joints × 4
  pelvis: Float32Array;           // frames × 3
  /** Joints this clip animates (others keep the base pose when layered). null = all. */
  mask: Uint8Array | null;
  /** Authored clips store the pelvis as an offset from the body's rest pelvis (else absolute). */
  pelvisRelative?: boolean;
  /** Captured clips store only the joints that move, in this order (rot is then frames x these x 4). */
  joints?: Uint8Array;
  /** The clip's mean pose, made when first asked for (AnimLibrary.mean). */
  mean?: Pose;
}

function clipOf(c: Container, info: ClipInfo, i: number): Clip {
  const rot = c.blobs.get(`rot_${i}`) as Int16Array, pel = c.blobs.get(`pel_${i}`)!;
  // (a pack may hold both: clips of the whole rig, and body-only ones marked `body`)
  const list = (c.meta.joints ?? (info.body ? c.meta.bodyJoints : null)) as string[] | null;
  if (!list) return { info, rot, pelvis: pel as Float32Array, mask: null };
  const joints = Uint8Array.from(list.map((n) => JOINT_INDEX[n]));
  return { info, rot, pelvis: Float32Array.from(pel as Int16Array, (v) => v * 1e-4), mask: null, joints, pelvisRelative: true };
}

export class AnimLibrary {
  /** fetches the captured talking and listening; called when somebody near first speaks (until it is there, the keyed gestures) */
  wantAmbient: (() => void) | null = null;
  readonly clips: Clip[] = [];
  readonly byName = new Map<string, number>();
  restPelvisHeight = 0.92;
  /** thigh and shin of the body the captured clips were made on */
  legLength = 0;

  static async load(url: string): Promise<AnimLibrary> {
    const r = await fetch(url);
    if (!r.ok) throw new Error(`characters: ${url} ${r.status}`);
    const lib = new AnimLibrary();
    await formatReady();
    // the captured walks travel beside the core clips; without them the stock walk stays
    const moves = fetch(url.replace('anims.bin', 'moves.bin')).then((m) => (m.ok ? m.arrayBuffer() : null)).catch(() => null);
    await lib.addContainerAsync(await r.arrayBuffer());
    const m = await moves; if (m) try { await lib.addContainerAsync(m); } catch (e) { console.warn('characters: moves.bin', e); }
    return lib;
  }

  /** addContainer, decoded in ~8 ms slices across tasks (perf: one 396 ms task at load). */
  async addContainerAsync(buf: ArrayBuffer) {
    const c = await readContainerAsync(buf);
    if (!c.meta.joints) this.restPelvisHeight = c.meta.restPelvisHeight; else this.legLength = c.meta.legLength ?? 0;
    (c.meta.clips as ClipInfo[]).forEach((info, i) => {
      this.add(clipOf(c, info, i));
    });
  }

  /** Callers must have awaited formatReady() (load() does). */
  addContainer(buf: ArrayBuffer) {
    const c = readContainer(buf);
    if (!c.meta.joints) this.restPelvisHeight = c.meta.restPelvisHeight; else this.legLength = c.meta.legLength ?? 0;
    (c.meta.clips as ClipInfo[]).forEach((info, i) => {
      this.add(clipOf(c, info, i));
    });
  }

  add(clip: Clip): number {
    const i = this.clips.length;
    this.clips.push(clip);
    this.byName.set(clip.info.name, i);
    return i;
  }

  get(name: string): number {
    const i = this.byName.get(name);
    if (i === undefined) throw new Error(`characters: no clip ${name}`);
    return i;
  }

  /** The mean pose of a clip (arms are swung more or less about it). */
  mean(ci: number): Pose {
    const c = this.clips[ci]; if (c.mean) return c.mean;
    const p = new Pose(), n = c.info.frames; clearAcc(p);
    for (let f = 0; f < n; f++) this.accumulate(ci, f / c.info.fps, 1 / n, p);
    normalizePose(p); return (c.mean = p);
  }

  /**
   * Accumulates clip `ci` at time t (seconds, wrapped if looping) into `acc` with weight w.
   * Call normalize() on the accumulator after all contributions.
   */
  accumulate(ci: number, t: number, w: number, acc: Pose, mask: Uint8Array | null = null) {
    if (w <= 0) return;
    const c = this.clips[ci];
    const { frames, fps, duration, loop } = c.info;
    let tt = loop ? ((t % duration) + duration) % duration : Math.min(Math.max(t, 0), duration);
    // (a captured loop doesn't repeat its first frame at the end: the last one runs on into the first)
    const fpos = loop && c.joints ? (tt * fps) % frames : Math.min(tt * fps, frames - 1);
    const f0 = Math.floor(fpos), f1 = loop ? (f0 + 1) % frames : Math.min(f0 + 1, frames - 1);
    const u = fpos - f0;
    const scale = c.rot instanceof Int16Array ? 1 / 32767 : 1;
    const r = c.rot, q = acc.q;
    const m = mask ?? c.mask;
    const js = c.joints, nj = js ? js.length : NUM_JOINTS;
    for (let i = 0; i < nj; i++) {
      const j = js ? js[i] : i;
      if (m && !m[j]) continue;
      const a = (f0 * nj + i) * 4, b = (f1 * nj + i) * 4;
      let ax = r[a] * scale, ay = r[a + 1] * scale, az = r[a + 2] * scale, aw = r[a + 3] * scale;
      let bx = r[b] * scale, by = r[b + 1] * scale, bz = r[b + 2] * scale, bw = r[b + 3] * scale;
      if (ax * bx + ay * by + az * bz + aw * bw < 0) { bx = -bx; by = -by; bz = -bz; bw = -bw; }
      let x = ax + (bx - ax) * u, y = ay + (by - ay) * u, z = az + (bz - az) * u, ww = aw + (bw - aw) * u;
      const o = j * 4;
      // hemisphere-align with what's already accumulated
      if (q[o] * x + q[o + 1] * y + q[o + 2] * z + q[o + 3] * ww < 0) { x = -x; y = -y; z = -z; ww = -ww; }
      q[o] += x * w; q[o + 1] += y * w; q[o + 2] += z * w; q[o + 3] += ww * w;
    }
    const p = c.pelvis;
    for (let k = 0; k < 3; k++) acc.pelvis[k] += (p[f0 * 3 + k] + (p[f1 * 3 + k] - p[f0 * 3 + k]) * u) * w;
  }
}

/** Zero an accumulator (all-zero quaternions, so contributions add up). */
export function clearAcc(p: Pose) { p.q.fill(0); p.pelvis.fill(0); }

/** Normalise accumulated quaternions; joints with no contribution get the identity. */
export function normalizePose(p: Pose, totalWeight = 1) {
  const q = p.q;
  for (let j = 0; j < NUM_JOINTS; j++) {
    const o = j * 4;
    const l = Math.sqrt(q[o] * q[o] + q[o + 1] * q[o + 1] + q[o + 2] * q[o + 2] + q[o + 3] * q[o + 3]);
    if (l < 1e-8) { q[o] = q[o + 1] = q[o + 2] = 0; q[o + 3] = 1; }
    else { q[o] /= l; q[o + 1] /= l; q[o + 2] /= l; q[o + 3] /= l; }
  }
  if (totalWeight > 0 && totalWeight !== 1) for (let k = 0; k < 3; k++) p.pelvis[k] /= totalWeight;
}

/** out = lerp(a, b, t) per joint (nlerp), optionally masked. */
export function blendPose(a: Pose, b: Pose, t: number, out: Pose, mask: Uint8Array | null = null) {
  for (let j = 0; j < NUM_JOINTS; j++) {
    const o = j * 4;
    if (mask && !mask[j]) { if (out !== a) { out.q[o] = a.q[o]; out.q[o + 1] = a.q[o + 1]; out.q[o + 2] = a.q[o + 2]; out.q[o + 3] = a.q[o + 3]; } continue; }
    const tt = mask ? t * (mask[j] / 255) : t;
    let bx = b.q[o], by = b.q[o + 1], bz = b.q[o + 2], bw = b.q[o + 3];
    if (a.q[o] * bx + a.q[o + 1] * by + a.q[o + 2] * bz + a.q[o + 3] * bw < 0) { bx = -bx; by = -by; bz = -bz; bw = -bw; }
    const x = a.q[o] + (bx - a.q[o]) * tt, y = a.q[o + 1] + (by - a.q[o + 1]) * tt, z = a.q[o + 2] + (bz - a.q[o + 2]) * tt, w = a.q[o + 3] + (bw - a.q[o + 3]) * tt;
    const l = Math.sqrt(x * x + y * y + z * z + w * w) || 1;
    out.q[o] = x / l; out.q[o + 1] = y / l; out.q[o + 2] = z / l; out.q[o + 3] = w / l;
  }
  for (let k = 0; k < 3; k++) out.pelvis[k] = a.pelvis[k] + (b.pelvis[k] - a.pelvis[k]) * t;
}
