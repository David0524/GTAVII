/**
 * Pure evaluation of a cutscene at time t (no three.js, no DOM: unit-tested).
 *  - Camera: Catmull-Rom through the shot's keys (position and look-at), per-segment easing, lens
 *    (period zooms) and focus (rack focus) interpolated. `fromGameplay` / `toGameplay` substitute the
 *    live gameplay pose for the first / last key, which is what makes the blend in and out seamless.
 *  - Handheld: two octaves of smooth noise, amplitude scaled by focal length (a long lens shows more
 *    shake, as it does on a real 35 mm shoulder rig).
 *  - Actors: keys collected across all shots in absolute time, so blocking carries over cuts.
 *  - Dialogue: lines without an explicit time are laid out at reading pace (≥ 1.6 s, ~0.32 s a word,
 *    plus a 0.25 s breath), which is also how long the subtitle stays up.
 */
import type { Cutscene, Shot, CamKey, ActorKey, V3, DialogueLine } from './schema';
import { lensToFov, normaliseCutscene } from './schema';
import { Performance, keysOf, type PerfWorld, type ActorFrame } from './performance';

export interface CamPose { pos: V3; look: V3; fov: number; lensMm: number; focusM: number; fStop: number; roll: number }
export interface ScheduledLine { t0: number; t1: number; ref: string; speaker: string; speakerId?: string; text: string; shot: string; emotion?: string; /** its clip starts earlier than its words (a beat inside the clip) */ clip?: number }
export interface TimedEvent { t: number; kind: 'cue' | 'audio' | 'card'; cue: string; data?: unknown; seconds?: number; style?: string; shot: string }

const EASE = {
  linear: (u: number) => u,
  in: (u: number) => u * u,
  out: (u: number) => 1 - (1 - u) * (1 - u),
  inOut: (u: number) => u * u * (3 - 2 * u),
  hold: () => 0,
};

export class Timeline {
  readonly shotStart: number[] = [];
  readonly duration: number;
  readonly lines: ScheduledLine[] = [];
  readonly events: TimedEvent[] = [];
  /** The shots that play: branch shots (showIf) only for the picked option, or all of them in 'all' mode (the tool). */
  readonly shots: Shot[];
  private actorKeys = new Map<string, (ActorKey & { abs: number })[]>();

  constructor(readonly scene: Cutscene, dialogue: (ref: string) => DialogueLine | null = () => null, speakerName: (id: string) => string = (s) => s,
    picks: ReadonlyMap<string, number> | 'all' = new Map(), lipsync: (ref: string) => [number, string, number][] | null = () => null,
    flag: (name: string) => unknown = () => undefined, sideComplete: (missionId: string) => boolean = () => false,
    voiceDur: (speakerId: string, text: string, emotion?: string) => number | undefined = () => undefined,
    /** does this dialogue ref play (playedLines)? A line that doesn't is left out, and a shot left with none is cut */
    plays: (ref: string) => boolean = () => true) {
    normaliseCutscene(scene);
    // Unresolved branches are left out, so a scene plays straight to its choice hold; the player rebuilds
    // the timeline with the pick, which leaves every shot before the hold where it was.
    // flag branches (the finale's ending) are known up front; choice branches follow the picks
    this.shots = scene.shots.filter((s) => !s.showIf || picks === 'all' || ('choice' in s.showIf ? picks.get(s.showIf.choice) === s.showIf.option : 'sideComplete' in s.showIf ? sideComplete(s.showIf.sideComplete) === s.showIf.value : flag(s.showIf.flag) === s.showIf.value));
    const refOf = (d: NonNullable<Shot['dialogue']>[number]) => (typeof d === 'string' ? d : d.ref), trimmed = new Set<Shot>();
    this.shots = this.shots.flatMap((s) => {
      if (s.waitFor === 'choice' && s.choices && !plays(s.choices)) return []; // a choice this path never asks
      const all = (s.dialogue ?? []).filter((d) => !(s.waitFor === 'choice' && refOf(d) === s.choices)), kept = all.filter((d) => plays(refOf(d)));
      if (kept.length === all.length) return [{ ...s }]; // a copy: durations stretch to the voices here, and the scene is built again after every choice
      if (!kept.length && s.waitFor !== 'choice') return [];
      // the rest closes up: authored times were laid out round the lines that are gone
      const c: Shot = { ...s, dialogue: kept.map(refOf) }; trimmed.add(c); return [c];
    });
    // shots start where the last one ended; a shot whose voiced lines (audio's rendered speech) run past its end is held
    // until they finish, so the scene is timed to the voices, not to the script's estimate
    let T = 0;
    this.shots.forEach((s) => {
      let st = T; this.shotStart.push(st);
      let cursor = 0.3;
      for (const d of s.dialogue ?? []) {
        const ref = typeof d === 'string' ? d : d.ref;
        // the choice a hold asks is listed with its lines (narrative's scripts), but it's the choice list, not a subtitle
        if (s.waitFor === 'choice' && ref === s.choices) continue;
        const line = dialogue(ref);
        const text = line?.text ?? `[${ref}]`;
        const voiced = line ? voiceDur(line.speaker, text, line.emotion) : undefined;
        const dur = (typeof d === 'object' && d.seconds) || (voiced ? voiced + 0.25 : readingTime(text));
        // a line that runs on (a rewrite made it longer, a carry-over from the last shot) pushes the next one back a beat
        // rather than overlapping it; it still ends where its shot allows
        const prev = this.lines[this.lines.length - 1];
        const ov = typeof d === 'object' ? d.overlap : undefined;
        if (ov !== undefined && prev) {
          // over the previous line, a beat behind it; when it opens this shot the cut moves to land on it
          let at = prev.t0 + ov;
          if (prev.shot !== s.id && s.dialogue![0] === d && at - 0.15 > prev.t0 + 0.2 && at - 0.15 < st) {
            const pi = this.shots.findIndex((q) => q.id === prev.shot), ps = this.shots[pi];
            if (pi === this.shotStart.length - 2) { ps.durationSec = Math.round((at - 0.15 - this.shotStart[pi]) * 100) / 100; T = this.shotStart[pi] + ps.durationSec; this.shotStart[this.shotStart.length - 1] = T; st = T; }
          }
          at = Math.max(at, st);
          this.lines.push({ t0: at, t1: at + dur, ref, speaker: line ? speakerName(line.speaker) : '', speakerId: line?.speaker, text, shot: s.id, emotion: line?.emotion });
          if (voiced && at - st + dur + 0.35 > s.durationSec) s.durationSec = Math.round((at - st + dur + 0.35) * 100) / 100;
          cursor = at - st + dur + 0.25;
          continue;
        }
        const t0 = Math.max(typeof d === 'object' && d.t !== undefined ? d.t : cursor, prev ? prev.t1 + 0.12 - st : -Infinity);
        const beat = typeof d === 'object' ? d.beat ?? 0 : 0, end = t0 + dur + (voiced ? 0 : beat);
        // the shot holds to its last word, voiced or read: a line that ran half a second on stood under the next person's closed mouth (a film on a screen keeps its own length)
        const walksOn = !!s.camera?.toGameplay && Object.values(scene.cast ?? {}).some((q) => q.after === 'companion'); // the last words over his shoulder, into play
        if (!s.screen && !(walksOn && !voiced) && end + (voiced ? 0.35 : 0.1) > s.durationSec) s.durationSec = Math.round((end + (voiced ? 0.35 : 0.1)) * 100) / 100;
        this.lines.push({ t0: st + t0 + beat, t1: st + Math.min(s.durationSec + 0.6, end), ...(voiced && beat ? { clip: st + t0 } : {}), ref, speaker: line ? speakerName(line.speaker) : '', speakerId: line?.speaker, text, shot: s.id, emotion: line?.emotion });
        cursor = end + 0.25;
      }
      const mine = this.lines.filter((l) => l.shot === s.id && l.t0 >= st);
      if (trimmed.has(s) && s.waitFor !== 'choice' && mine.length) s.durationSec = Math.min(s.durationSec, Math.max(1.5, Math.round((mine[mine.length - 1].t1 - st + 0.6) * 100) / 100));
      // the last shot's move back into play waits for the last word (it flew off Mrs. Moretti's face in the middle of her line)
      if (s.camera?.toGameplay && !(s.film as { fadeOut?: number } | undefined)?.fadeOut && mine.length && !Object.values(scene.cast ?? {}).some((q) => q.after === 'companion') /* walking on with him: he says it over his shoulder */) s.durationSec = Math.max(s.durationSec, Math.round((mine[mine.length - 1].t1 - st + 0.6) * 100) / 100);
      const at = (t: number) => st + (trimmed.has(s) ? Math.min(t, s.durationSec - 0.05) : t); // a shortened shot still fires its cues
      for (const a of s.audio ?? []) if (typeof a === 'object') this.events.push({ t: at(a.t), kind: 'audio', cue: a.cue, shot: s.id });
      for (const c of s.cues ?? []) this.events.push({ t: at(c.t), kind: 'cue', cue: c.cue, data: c.data, shot: s.id });
      for (const c of s.cards ?? []) this.events.push({ t: at(c.t), kind: 'card', cue: c.text, seconds: c.seconds ?? 4, style: c.style ?? 'title', shot: s.id, data: c.label || c.sub ? { label: c.label, sub: c.sub } : undefined });
      for (const [id, ks] of Object.entries(s.actors ?? {})) {
        const arr = this.actorKeys.get(id) ?? [];
        for (const k of keysOf(ks)) arr.push({ ...k, abs: st + k.t });
        this.actorKeys.set(id, arr);
      }
      T += s.durationSec;
    });
    this.duration = T;
    // an actor placed with one key in a shot stays on that mark to the cut (keys run in absolute time, so it would
    // otherwise slide toward its next shot's mark for the whole shot); an actor with a move keeps its authored timing
    this.shots.forEach((s, i) => {
      const end = this.shotStart[i] + s.durationSec - 1e-4; // a choice freezes 1 ms before the cut: he was already nine tenths of the way to his next mark
      for (const [id, ks] of Object.entries(s.actors ?? {})) {
        const own = keysOf(ks); if (own.length !== 1) continue;
        const arr = this.actorKeys.get(id)!, last = arr.filter((k) => k.abs <= end && k.abs >= this.shotStart[i]).pop();
        if (last && last.abs < end) arr.push({ ...last, abs: end });
      }
    });
    this.events.sort((a, b) => a.t - b.t);
    for (const a of this.actorKeys.values()) a.sort((p, q) => p.abs - q.abs);
    // a line belongs to an actor when its speaker is the actor's id or the cast member they play
    const cast = scene.cast ?? {};
    this.perf = new Performance(this.shots, this.shotStart, this.lines, (id, l) => !!l.speakerId && (l.speakerId === id || l.speakerId === cast[id]?.cast), lipsync);
  }

  readonly perf: Performance;

  /** The resolved performance frame for an actor at t (null when the actor isn't on set). */
  actorFrame(id: string, t: number, world: Partial<PerfWorld> = {}): ActorFrame | null {
    const a = this.actor(id, t); if (!a) return null;
    const w: PerfWorld = { rootOf: (o, tt) => this.actor(o, tt), ...world };
    return this.perf.frame(id, t, { x: a.x, z: a.z, heading: a.heading, ...(a.y !== undefined ? { y: a.y } : {}) }, w);
  }

  shotIndexAt(t: number) { let i = 0; while (i + 1 < this.shotStart.length && t >= this.shotStart[i + 1]) i++; return i; }
  get actorIds() { return [...this.actorKeys.keys()]; }

  /** Camera pose at absolute time t. `gameplay` is the live gameplay pose for from/toGameplay shots. */
  camera(t: number, gameplay?: { pos: V3; look: V3; fov: number; /** out of the shot's space (another floor, the far side of a wall): cut, don't fly */ apart?: boolean }): CamPose {
    const i = this.shotIndexAt(t), shot = this.shots[i], lt = Math.max(0, Math.min(shot.durationSec, t - this.shotStart[i]));
    const keys = this.keysFor(shot, i, gameplay);
    const pose = shot.camera?.glide && keys.length > 2 && !shot.camera.fromGameplay && !shot.camera.toGameplay ? glideKeys(keys, lt) : evalKeys(keys, lt);
    const hh = shot.camera?.handheld ?? 0;
    if (hh > 0) {
      const amp = hh * Math.max(0.6, pose.lensMm / 50);
      const n = (k: number, f: number) => smoothNoise(t * f + k * 17.3) * 0.65 + smoothNoise(t * f * 2.7 + k * 5.1) * 0.35;
      pose.pos = [pose.pos[0] + n(1, 0.9) * 0.025 * amp, pose.pos[1] + n(2, 1.1) * 0.02 * amp, pose.pos[2] + n(3, 0.8) * 0.025 * amp];
      pose.look = [pose.look[0] + n(4, 0.7) * 0.06 * amp, pose.look[1] + n(5, 0.9) * 0.05 * amp, pose.look[2] + n(6, 0.6) * 0.06 * amp];
      pose.roll += n(7, 0.5) * 0.6 * amp;
    }
    return pose;
  }

  private keysFor(shot: Shot, i: number, gameplay?: { pos: V3; look: V3; fov: number; /** out of the shot's space (another floor, the far side of a wall): cut, don't fly */ apart?: boolean }): CamKey[] {
    let keys = shot.camera?.keys?.length ? shot.camera.keys.map((k) => ({ ...k })) : this.placeholder(shot);
    if (gameplay?.apart && keys.length > 1) {
      // its own keys only: the gameplay key is a placeholder in the layout (0,0,0)
      const own = keys.filter((k) => k.pos[0] || k.pos[1] || k.pos[2]); if (own.length) keys = own;
    } else if (gameplay && (shot.camera?.fromGameplay || shot.camera?.toGameplay)) {
      const gk = (t: number): CamKey => ({ t, pos: gameplay.pos, look: gameplay.look, lensMm: fovLens(gameplay.fov), focusM: 6, fStop: 5.6 });
      if (shot.camera?.fromGameplay) keys = [gk(0), ...keys.filter((k) => k.t > 0)];
      if (shot.camera?.toGameplay && !(shot.film as { fadeOut?: number } | undefined)?.fadeOut) { // a shot that fades to black holds its frame: play takes over in the dark
        // its framing holds to its own last key and past it, and the move into play is the last 1.2 s (less after a late line, which is heard on its speaker), not the whole shot
        const said = Math.max(0, ...this.lines.filter((l) => l.shot === shot.id).map((l) => l.t1 - this.shotStart[i])), at = Math.min(shot.durationSec - 0.55, Math.max(shot.durationSec - 1.2, said - 0.15)), own = keys.filter((k) => k.pos[0] || k.pos[1] || k.pos[2]), end = own.find((k) => k.t >= shot.durationSec) ?? own[own.length - 1];
        keys = keys.filter((k) => k.t < shot.durationSec && (k === keys[0] || !!(k.pos[0] || k.pos[1] || k.pos[2]))); // a line that made the shot longer left its placeholder (0,0,0) inside it: the lens flew there
        if (end && at > (keys[keys.length - 1]?.t ?? 0) + 0.1) keys.push({ ...end, t: at });
        keys.push({ ...gk(shot.durationSec), ease: 'inOut' });
      } else if (shot.camera?.toGameplay) keys = keys.filter((k) => k.pos[0] || k.pos[1] || k.pos[2]);
    }
    void i;
    return keys;
  }

  /** A shot with no layout yet: a wide static frame of the anchor so the scene still plays. */
  private placeholder(shot: Shot): CamKey[] {
    const a = this.scene.anchor ?? { x: 0, z: 0 };
    return [{ t: 0, pos: [a.x + 14, 4, a.z + 14], look: [a.x, 1.5, a.z], lensMm: shot.lensMm ?? 35 }];
  }

  actor(id: string, t: number): ActorKey | null {
    const ks = this.actorKeys.get(id); if (!ks?.length) return null;
    if (t <= ks[0].abs) return ks[0];
    for (let k = 1; k < ks.length; k++) {
      if (t < ks[k].abs) {
        const a = ks[k - 1], b = ks[k], u = (t - a.abs) / Math.max(1e-6, b.abs - a.abs);
        let dh = b.heading - a.heading; while (dh > Math.PI) dh -= 2 * Math.PI; while (dh < -Math.PI) dh += 2 * Math.PI;
        const moving = Math.hypot(b.x - a.x, b.z - a.z) > 0.05;
        return { t, x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u, heading: a.heading + dh * u, ...(a.y !== undefined && b.y !== undefined ? { y: a.y + (b.y - a.y) * u } : {}), anim: moving ? (a.anim ?? 'walk') : a.anim };
      }
    }
    return ks[ks.length - 1];
  }

  /** Ground speed (m/s) an actor is moving at when the scene ends: the last key segment, if it runs to the end. */
  endSpeed(id: string): number {
    const ks = this.actorKeys.get(id); if (!ks || ks.length < 2) return 0;
    const b = ks[ks.length - 1], a = ks[ks.length - 2];
    if (this.duration - b.abs > 0.05) return 0; // stopped before the end
    return Math.round(Math.hypot(b.x - a.x, b.z - a.z) / Math.max(1e-3, b.abs - a.abs) * 100) / 100;
  }

  /** The line on at t; when two overlap (a whisper over the film) the later one, which is the one being said now. */
  lineAt(t: number) { let on: ScheduledLine | null = null; for (const l of this.lines) if (t >= l.t0 && t < l.t1 && (!on || l.t0 >= on.t0)) on = l; return on; }
  /** Events with t in (t0, t1]. */
  eventsBetween(t0: number, t1: number) { return this.events.filter((e) => e.t > t0 && e.t <= t1); }
}

export function readingTime(text: string) { const words = text.split(/\s+/).filter(Boolean).length; return Math.max(1.6, words * 0.32 + 0.6); }
function fovLens(fov: number) { return 12 / Math.tan((fov * Math.PI) / 360); }

function evalKeys(keys: CamKey[], t: number): CamPose {
  const last = keys[keys.length - 1];
  const mk = (k: CamKey): CamPose => ({ pos: [...k.pos] as V3, look: [...k.look] as V3, lensMm: k.lensMm ?? 35, fov: lensToFov(k.lensMm ?? 35), focusM: k.focusM ?? 10, fStop: k.fStop ?? 4, roll: k.roll ?? 0 });
  if (keys.length === 1 || t <= keys[0].t) return mk(keys[0]);
  if (t >= last.t) return mk(last);
  let i = 0; while (keys[i + 1].t <= t) i++;
  const a = keys[i], b = keys[i + 1];
  const raw = (t - a.t) / Math.max(1e-6, b.t - a.t);
  const u = EASE[b.ease ?? a.ease ?? 'inOut'](raw);
  // Catmull-Rom through the keys, but a neighbour key only steers the tangent when its segment is comparable in
  // length: a held set-up after a long blend from gameplay (or before a long move) would otherwise bulge tens of
  // metres off the hold. A segment with identical ends doesn't move at all.
  const d = (p: V3, q: V3) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  const tame = (q: (k: CamKey) => V3) => {
    const seg = d(q(a), q(b)), pp = keys[Math.max(0, i - 1)], nn = keys[Math.min(keys.length - 1, i + 2)];
    const p0 = seg < 1e-6 || d(q(pp), q(a)) > 3 * seg ? a : pp, p3 = seg < 1e-6 || d(q(b), q(nn)) > 3 * seg ? b : nn;
    return [0, 1, 2].map((c) => (seg < 1e-6 ? q(a)[c] : catmull(q(p0)[c], q(a)[c], q(b)[c], q(p3)[c], u))) as V3;
  };
  const cr = tame;
  const lens = lerp(a.lensMm ?? 35, b.lensMm ?? a.lensMm ?? 35, u);
  return { pos: cr((k) => k.pos), look: cr((k) => k.look), lensMm: lens, fov: lensToFov(lens), focusM: lerp(a.focusM ?? 10, b.focusM ?? a.focusM ?? 10, u), fStop: lerp(a.fStop ?? 4, b.fStop ?? a.fStop ?? 4, u), roll: lerp(a.roll ?? 0, b.roll ?? 0, u) };
}
/** One curve through every key at its time, at rest at both ends, speed and acceleration without a break: a crane, not a row of eased moves
 *  (the opening's lens jolted where its legs met). Clamped cubic spline; the keys' eases are not used. */
function glideKeys(keys: CamKey[], t: number): CamPose {
  const n = keys.length, T = keys.map((k) => k.t), h = T.slice(1).map((v, i) => Math.max(1e-6, v - T[i])), at = Math.max(T[0], Math.min(T[n - 1], t)); let i = 0; while (i < n - 2 && T[i + 1] <= at) i++;
  const curve = (v: number[]) => {
    const a = [0], b = [2 * h[0]], c = [h[0]], d = [(6 * (v[1] - v[0])) / h[0]]; // curvatures m, end speeds 0
    for (let k = 1; k < n - 1; k++) { a.push(h[k - 1]); b.push(2 * (h[k - 1] + h[k])); c.push(h[k]); d.push(6 * ((v[k + 1] - v[k]) / h[k] - (v[k] - v[k - 1]) / h[k - 1])); }
    a.push(h[n - 2]); b.push(2 * h[n - 2]); c.push(0); d.push((-6 * (v[n - 1] - v[n - 2])) / h[n - 2]);
    for (let k = 1; k < n; k++) { const w = a[k] / b[k - 1]; b[k] -= w * c[k - 1]; d[k] -= w * d[k - 1]; } const m = new Array<number>(n); m[n - 1] = d[n - 1] / b[n - 1]; for (let k = n - 2; k >= 0; k--) m[k] = (d[k] - c[k] * m[k + 1]) / b[k];
    const H = h[i], p = T[i + 1] - at, q = at - T[i]; return (m[i] * p ** 3 + m[i + 1] * q ** 3) / (6 * H) + (v[i] / H - (m[i] * H) / 6) * p + (v[i + 1] / H - (m[i + 1] * H) / 6) * q;
  };
  const lens = curve(keys.map((k) => k.lensMm ?? 35)), v3 = (f: (k: CamKey) => V3) => [0, 1, 2].map((c) => curve(keys.map((k) => f(k)[c]))) as V3, focus = Math.max(0.5, curve(keys.map((k) => k.focusM ?? 10)));
  return { pos: v3((k) => k.pos), look: v3((k) => k.look), lensMm: lens, fov: lensToFov(lens), focusM: focus, fStop: keys[i].fStop ?? 4, roll: curve(keys.map((k) => k.roll ?? 0)) };
}
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
function catmull(p0: number, p1: number, p2: number, p3: number, u: number) {
  const u2 = u * u, u3 = u2 * u;
  return 0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 + (-p0 + 3 * p1 - 3 * p2 + p3) * u3);
}
/** Smooth 1D value noise in [-1, 1]. */
function smoothNoise(x: number) {
  const i = Math.floor(x), f = x - i, h = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; };
  const u = f * f * (3 - 2 * f);
  return h(i) * (1 - u) + h(i + 1) * u;
}
