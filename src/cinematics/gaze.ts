/**
 * Where people's eyes go while they talk (docs/refs/cinematics.md, section 1). Someone told to look at a person does not
 * stare: a speaker opens a line looking a little away and is back on the listener 0.7 s in, glances off once or twice in
 * a long line, and holds the other's eye on the last words; a listener looks steadily, with a short break every few
 * seconds. Small angles only, the same every time the scene plays. A track with `stare: true` never breaks.
 */
type V3 = [number, number, number];
export interface Turn { t0: number; t1: number }

const rnd = (s: string, n: number) => { let h = 2166136261 ^ n; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ (h >>> 15), 2246822519); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
/** 0..1: away between a and b, quick to leave, a little slower to return. */
const away = (t: number, a: number, b: number) => (t <= a || t >= b ? 0 : Math.min(1, (t - a) / 0.18, (b - t) / 0.3));

/** How far off the other's eyes, in degrees: [to the side, down]. */
export function gazeBreak(id: string, t: number, own: readonly Turn[], others: readonly Turn[]): [number, number] {
  let w = 0, k = 0, size = 0;
  const cur = own.findIndex((l) => t >= l.t0 - 0.25 && t < l.t1);
  if (cur >= 0) {
    const l = own[cur], dur = l.t1 - l.t0;
    if (dur < 1.6) return [0, 0]; // "No." is said to your face
    k = cur * 8 + 1; size = 9;
    if (t < l.t0 + 0.7) w = away(t, l.t0 - 0.25, l.t0 + 0.7);
    else for (let n = 1, at = l.t0 + 2.4 + rnd(id, k) * 1.2; at + 0.65 < l.t1 - 0.9; n++, at += 2.8 + rnd(id, k + n) * 1.6) if (t >= at && t < at + 0.65) { w = away(t, at, at + 0.65); k += n; size = 7; }
  } else {
    const l = others.find((q) => t >= q.t0 && t < q.t1); if (!l) return [0, 0]; // between lines everybody waits on the other
    k = Math.round(l.t0 * 10); size = 6;
    for (let n = 1, at = l.t0 + 1.8 + rnd(id, k) * 1.4; at + 0.5 < l.t1 - 0.8; n++, at += 2.6 + rnd(id, k + n) * 1.8) if (t >= at && t < at + 0.5) { w = away(t, at, at + 0.5); k += n; break; }
  }
  if (!w) return [0, 0];
  const a = rnd(id, k + 101), side = a < 0.5 ? -1 : 1, down = 0.25 + rnd(id, k + 202) * 0.75;
  return [w * size * side * (1.15 - down * 0.5), w * size * down * 0.7];
}

/** The point looked at, moved off the other's eyes by those angles as seen from where the looker's head is. */
export function shiftAim(at: V3, eye: V3, [side, down]: [number, number]): V3 {
  if (!side && !down) return at;
  const dx = at[0] - eye[0], dz = at[2] - eye[2], L = Math.hypot(dx, dz); if (L < 0.2) return at;
  const s = L * Math.tan((side * Math.PI) / 180), d = L * Math.tan((down * Math.PI) / 180);
  return [at[0] - (dz / L) * s, at[1] - d, at[2] + (dx / L) * s];
}
