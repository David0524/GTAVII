/**
 * Walks as people do them: a body faces along its path while it moves and turns to its mark's heading once it is there.
 * Marks are keyed with the heading wanted at the mark, so without this a walk between two of them went sideways.
 */
export interface Key { t: number; x: number; z: number; heading: number; y?: number; anim?: string }
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), r2 = (v: number) => Math.round(v * 100) / 100, TURN = 0.5;
export const pathHeading = (a: Key, b: Key) => Math.atan2(-(b.x - a.x), -(b.z - a.z));
export const legs = (keys: Key[]) => keys.slice(1).map((b, i) => { const a = keys[i], d = Math.hypot(b.x - a.x, b.z - a.z), h = pathHeading(a, b); return { a, b, d, v: d / Math.max(1e-3, b.t - a.t), h, off: Math.max(Math.abs(wrap(a.heading - h)), Math.abs(wrap(b.heading - h))) }; }).filter((l) => l.d > 0.35);
/** `end`: the shot's length (the turn at the mark is left out when the shot is over before it). */
export function faceThePath(keys: Key[], end: number): Key[] {
  if (keys.length < 2) return keys;
  const out: Key[] = [{ ...keys[0] }];
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1], b = keys[i], d = Math.hypot(b.x - a.x, b.z - a.z), last = out[out.length - 1];
    if (d <= 0.35) { out.push({ ...b }); continue; }
    const h = r2(pathHeading(a, b)); last.heading = h; // he sets off along the path
    const next = keys[i + 1], on = !!next && Math.hypot(next.x - b.x, next.z - b.z) > 0.35;
    // a corner he walks through: he turns into it over the last step, not all the way there
    if (on && b.t - last.t > 0.5) { const t = b.t - 0.2, u = (t - last.t) / (b.t - last.t), at = (p: number, q: number) => r2(p + (q - p) * u); out.push({ ...b, t: r2(t), x: at(last.x, b.x), z: at(last.z, b.z), ...(b.y !== undefined && last.y !== undefined ? { y: at(last.y, b.y) } : {}), heading: h }); }
    out.push({ ...b, heading: h });
    // at the mark: turn, unless he walks on from it or the shot ends first
    const until = Math.min(next?.t ?? end, end);
    if (!on && Math.abs(wrap(b.heading - h)) > 0.2 && until - b.t > 0.25) out.push({ ...b, t: r2(Math.min(b.t + TURN, until - 0.02)) });
  }
  return out;
}
