/**
 * Cutscene camera grammar (docs/CINE_LANGUAGE.md) as code: shot-type lens ranges, the 180° line, pacing, and the
 * gameplay hand-in/out, checked by lint(); and solve(), which places a camera for a shot type the way the doc says
 * (subject on a third with lead room, the listener's shoulder for an OTS, the same side of the line). Pure: runs in the
 * ?cine= tool, the authoring script (tools/ui/cineBlock.ts) and the test.
 */
import type { Cutscene, Shot, V3, CamKey } from './schema';
import { keysOf } from './performance';

export type ShotKind = 'wide' | 'medium' | 'ots' | 'mcu' | 'close' | 'insert' | 'choice';
/** Narrative's script types → the grammar's kinds. */
export function kindOf(type: string | undefined): ShotKind | null {
  const t = (type ?? '').toLowerCase();
  if (/establish|wide/.test(t)) return 'wide';
  if (/over.?the.?shoulder|\bots\b/.test(t)) return 'ots';
  if (/medium.?close/.test(t)) return 'mcu'; // medium close-up: chest up, 50-85 mm
  if (/close/.test(t)) return 'close';
  if (/two.?shot|medium/.test(t)) return 'medium';
  if (/insert/.test(t)) return 'insert';
  if (/choice/.test(t)) return 'choice';
  return null;
}
/** Home lens ranges (mm, 35 mm film). */
export const LENS: Record<ShotKind, [number, number]> = { wide: [24, 35], medium: [35, 50], ots: [50, 65], mcu: [50, 85], close: [75, 100], insert: [85, 135], choice: [50, 85] };
/** Minimum hold (s). */
export const MIN_HOLD: Record<ShotKind, number> = { wide: 4, medium: 2.5, ots: 2.5, mcu: 2.5, close: 2.5, insert: 2, choice: 0 };
/** Vertical field of view (degrees) for a 35 mm-film lens (24 mm gate height); matches Timeline's lens → fov. */
export const lensFov = (mm: number) => (2 * Math.atan(12 / mm) * 180) / Math.PI;

/** Which side of the line a→b (XZ) the point p is on: +1 left, -1 right, 0 on it. */
export function sideOf(a: { x: number; z: number }, b: { x: number; z: number }, p: { x: number; z: number }) {
  const c = (b.x - a.x) * (p.z - a.z) - (b.z - a.z) * (p.x - a.x);
  return Math.abs(c) < 1e-6 ? 0 : Math.sign(c);
}

/** An actor's root at time t within a shot (linear between keys; enough for line and framing checks). */
export function rootAt(shot: Shot, actor: string, t: number): { x: number; z: number; heading: number } | null {
  const ks = keysOf(shot.actors?.[actor]);
  if (!ks.length) return null;
  if (t <= ks[0].t) return ks[0];
  for (let i = 1; i < ks.length; i++) if (t <= ks[i].t) { const a = ks[i - 1], b = ks[i], u = (t - a.t) / Math.max(1e-6, b.t - a.t); return { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u, heading: a.heading + (b.heading - a.heading) * u }; }
  return ks[ks.length - 1];
}

export interface LintIssue { shot: string; level: 'error' | 'warn'; rule: string; text: string }

/** Grammar check over a merged scene (script + layout). Errors break the test; warnings are for the tool's panel. */
export function lint(scene: Cutscene, groundAt: (x: number, z: number) => number = () => 0): LintIssue[] {
  const out: LintIssue[] = [];
  const cast = Object.keys(scene.cast ?? {});
  const laid = scene.shots.filter((s) => s.camera?.keys?.length);
  let lastSide: number | null = null, shortRun = 0;
  scene.shots.forEach((s, i) => {
    const k = kindOf(s.type), all = s.camera?.keys ?? [];
    // the hand-off keys are placeholders for the live gameplay pose: not a camera position to judge
    const keys = all.filter((_, j) => !(j === 0 && s.camera?.fromGameplay && all.length > 1) && !(j === all.length - 1 && s.camera?.toGameplay && all.length > 1));
    if (!keys.length) return;
    const add = (level: LintIssue['level'], rule: string, text: string) => out.push({ shot: s.id, level, rule, text });
    // lens: within the type's home range (a zoom may leave it by up to 1.6x)
    if (k) {
      const [lo, hi] = LENS[k], ls = keys.map((q) => q.lensMm ?? s.lensMm ?? 35);
      const bad = s.camera?.free ? undefined : ls.find((l) => l !== s.lensMm && (l < lo / 1.15 || l > hi * 1.6)); // the lens the script names is the script's call (m25: 28 mm from a back seat)
      if (bad !== undefined) add('error', 'lens', `${k} at ${bad} mm (home ${lo}–${hi} mm)`);
      if (Math.max(...ls) / Math.min(...ls) > 1.6) add('warn', 'zoom', `zoom ratio ${(Math.max(...ls) / Math.min(...ls)).toFixed(2)}× (max 1.6×)`);
      // holds
      if (s.durationSec && s.durationSec < MIN_HOLD[k] && !(i === 0 && s.camera?.fromGameplay) && !s.waitFor) add('warn', 'hold', `${k} held ${s.durationSec}s (min ${MIN_HOLD[k]}s)`);
    }
    if (s.durationSec && s.durationSec > 14 && keys.length < 2) add('warn', 'static', `${s.durationSec}s with no camera move`);
    shortRun = s.durationSec && s.durationSec < 3 ? shortRun + 1 : 0;
    if (shortRun >= 3) add('warn', 'pace', 'three cuts in a row under 3 s');
    // height: people at eye level
    const floors = cast.map((c) => { const y = keysOf(s.actors?.[c])[0]?.y, seat = JSON.stringify(s.actors?.[c] ?? null).includes('"Driving_Loop"'); return y !== undefined && seat ? y - 0.62 : y; /* a car seat's y is the hips */ }).filter((y): y is number => typeof y === 'number');
    if (k && k !== 'wide' && k !== 'insert') for (const q of keys) { const h = q.pos[1] - (floors.length ? Math.min(...floors) : groundAt(q.pos[0], q.pos[2])); if (h < 1.0 || h > 2.3) { add('warn', 'height', `camera ${h.toFixed(2)} m above the ground on a ${k}`); break; } }
    // 180° line between the first two cast members present in the shot, at the shot's midpoint
    const present = cast.filter((c) => keysOf(s.actors?.[c]).length);
    if (present.length >= 2 && k !== 'wide' && k !== 'insert' && !s.screen) { // inserts are neutral (hands, objects); a film on the screen has its own geography
      const mid = (s.durationSec || 2) / 2, a = rootAt(s, present[0], mid)!, b = rootAt(s, present[1], mid)!;
      const cam = keys[Math.floor(keys.length / 2)].pos, side = sideOf(a, b, { x: cam[0], z: cam[2] });
      if (side && lastSide && side !== lastSide && !(s as Shot & { cross?: boolean }).cross) add('error', '180', `camera crosses the ${present[0]}–${present[1]} line (add a neutral shot, or "cross": true)`);
      if (side) lastSide = side;
    }
  });
  // in and out of gameplay
  if (laid.length && laid[0] === scene.shots[0] && !scene.shots[0].camera?.fromGameplay) out.push({ shot: scene.shots[0].id, level: 'warn', rule: 'in', text: 'first shot does not blend from gameplay (needs a place/time card if it cuts)' });
  const last = scene.shots[scene.shots.length - 1];
  if (last.camera?.keys?.length && !last.camera.toGameplay) out.push({ shot: last.id, level: 'error', rule: 'out', text: 'last shot must end toGameplay (no cut back to play)' });
  return out;
}

/** Eye height of a standing adult (m above the actor root). */
export const EYE = 1.62;
const COVER: Record<ShotKind, number> = { wide: 7, medium: 1.25, ots: 0.9, mcu: 0.7, close: 0.5, insert: 0.32, choice: 0.62 };

/**
 * Place a camera for a shot kind. `subject` is who the shot is about (eye point), `other` the person they're
 * talking to (eye point), `side` which side of the subject→other line the camera keeps (+1 / -1; keep it per scene).
 * Returns a key with the subject on a third, looking across the frame toward `other`.
 */
export function solve(kind: ShotKind, subject: V3, other: V3 | null, side: 1 | -1, lensMm?: number, opts: { height?: number; coverM?: number } = {}): CamKey {
  const lens = lensMm ?? Math.round((LENS[kind][0] + LENS[kind][1]) / 2);
  const vfov = (lensFov(lens) * Math.PI) / 180, cover = opts.coverM ?? COVER[kind];
  const dist = cover / 2 / Math.tan(vfov / 2);
  // axis subject→other (or the subject's own forward when alone)
  let ax = other ? other[0] - subject[0] : 0, az = other ? other[2] - subject[2] : -1;
  const L = Math.hypot(ax, az) || 1; ax /= L; az /= L;
  // the camera sits off the axis on `side`: near the axis for close/OTS (eye-line close to lens), wider for mediums
  const off: Record<ShotKind, number> = { wide: 70, medium: 80, ots: 22, mcu: 26, close: 28, insert: 60, choice: 26 };
  const th = (off[kind] * Math.PI) / 180 * side;
  // direction from subject toward the camera: rotate the axis (subject→other) by th (stay in front of the subject)
  const dx = ax * Math.cos(th) - az * Math.sin(th), dz = ax * Math.sin(th) + az * Math.cos(th);
  let cx = subject[0] + dx * dist, cz = subject[2] + dz * dist;
  if (kind === 'ots' && other) { // behind the listener's shoulder: pull the camera back past the other actor
    const back = Math.max(dist, L + 0.9); cx = subject[0] + dx * back; cz = subject[2] + dz * back;
  }
  const cy = opts.height ?? (kind === 'wide' ? subject[1] + 0.2 : kind === 'insert' ? subject[1] + 0.35 : subject[1] - 0.04);
  // look: the subject, pushed toward `other` by a sixth of the frame width so they sit on a third with lead room
  const hfov = 2 * Math.atan(Math.tan(vfov / 2) * 2.39), lead = Math.tan(hfov / 2) * dist / 3;
  const lx = subject[0] + (kind === 'insert' ? 0 : ax * lead * 0.9), lz = subject[2] + (kind === 'insert' ? 0 : az * lead * 0.9);
  const ly = kind === 'insert' ? subject[1] : kind === 'wide' ? subject[1] - 0.2 : subject[1] - 0.06;
  return { t: 0, pos: [round(cx), round(cy), round(cz)], look: [round(lx), round(ly), round(lz)], lensMm: lens, focusM: round(Math.hypot(cx - subject[0], cz - subject[2])), fStop: kind === 'wide' ? 5.6 : 2.8 };
}
const round = (v: number) => Math.round(v * 100) / 100;
