/**
 * Ladders indoors: interiors' traversal marks (spec.ts TraversalMark) made into one way up. Marks of kind 'ladder' on the same wall that
 * follow on each other are one ladder; a 'hatch' beside its top is where he gets off. First use: M19, the Corwin's dead elevator shaft.
 */
export type P3 = [number, number, number];
export interface LadderMark { kind: string; a: P3; b: P3; n?: [number, number] }
export interface LadderRun { pts: P3[]; yaw: number }

/** a fire escape's ladder hangs this far over the sidewalk at most: a jump, and the hands have the lowest rung */
const HANGS = 3.2;
/** m from the wall's rungs to the middle of who hangs on them */
const OFF = 0.36;
const flat = (p: P3, q: P3) => Math.hypot(p[0] - q[0], p[2] - q[2]);

/** `ground`: the sidewalk's height, for a ladder that hangs over it (M8, the Arden's rear wing) */
export function ladderRuns(marks: readonly LadderMark[], ground?: (x: number, z: number) => number): LadderRun[] {
  const L = marks.filter((m) => m.kind === 'ladder').sort((p, q) => p.a[1] - q.a[1]), used = new Set<LadderMark>(), out: LadderRun[] = [];
  for (const m of L) {
    if (used.has(m)) continue; used.add(m); let top = m.b[1];
    for (const q of L) if (!used.has(q) && flat(q.a, m.a) < 0.3 && q.a[1] <= top + 0.4) { used.add(q); top = Math.max(top, q.b[1]); }
    const n = m.n ?? [0, 1], x = m.a[0] + n[0] * OFF, z = m.a[2] + n[1] * OFF, pts: P3[] = [[x, m.a[1], z], [x, top, z]];
    const h = marks.find((q) => q.kind === 'hatch' && Math.abs(q.a[1] - top) < 0.6 && flat(q.a, m.a) < 1.2);
    if (h) pts.push([h.a[0], h.a[1], h.a[2]], [h.b[0], h.a[1], h.b[2]], [h.b[0], h.b[1], h.b[2]]); else pts.push([m.a[0] - n[0] * 0.4, top, m.a[2] - n[1] * 0.4]);
    out.push({ pts, yaw: Math.atan2(n[0], n[1]) }); // he faces the wall: forward is (-sin, -cos)
  }
  for (const m of marks) {
    if (m.kind !== 'drop_ladder' || !ground) continue; const n = m.n ?? [0, 1], x = m.a[0] + n[0] * OFF, z = m.a[2] + n[1] * OFF, g = ground(x, z); if (m.a[1] - g > HANGS || m.a[1] - g < 0) continue;
    out.push({ pts: [[x, g, z], [x, m.b[1], z], [m.b[0], m.b[1], m.b[2]]], yaw: Math.atan2(n[0], n[1]) });
  }
  return out;
}
/** the ladder whose foot is within reach of him */
export const ladderAt = (runs: readonly LadderRun[], p: { x: number; y: number; z: number }, r = 1.25) =>
  runs.find((q) => Math.abs(q.pts[0][1] - p.y) < 0.7 && Math.hypot(q.pts[0][0] - p.x, q.pts[0][2] - p.z) < r) ?? null;

/** the point `s` meters along the way */
export function along(pts: readonly P3[], s: number): P3 {
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    if (s <= d || i === pts.length - 1) { const k = d ? Math.min(1, Math.max(0, s / d)) : 1; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
    s -= d;
  }
  return pts[0];
}
export const wayLength = (pts: readonly P3[]) => pts.reduce((t, b, i) => (i ? t + Math.hypot(b[0] - pts[i - 1][0], b[1] - pts[i - 1][1], b[2] - pts[i - 1][2]) : 0), 0);
