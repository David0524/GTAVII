/** The line as points: a place and a width each. Every pose has the same number, so any one can turn into any other. */
export type Pt = [x: number, y: number, w: number];
export const N = 240;
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));

/** the same shape with N points at even distances */
export function even(p: Pt[]): Pt[] {
  const d = [0]; for (let i = 1; i < p.length; i++) d.push(d[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const out: Pt[] = [], len = d[d.length - 1]; let j = 0;
  for (let i = 0; i < N; i++) {
    const t = len * i / (N - 1); while (j < d.length - 2 && d[j + 1] < t) j++;
    const k = clamp((t - d[j]) / (d[j + 1] - d[j] || 1)); out.push([mix(p[j][0], p[j + 1][0], k), mix(p[j][1], p[j + 1][1], k), mix(p[j][2], p[j + 1][2], k)]);
  }
  return out;
}
/** degrees, y down */
export function arc(cx: number, cy: number, r: number, a: number, b: number, w: number, n = 48): Pt[] {
  return Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * Math.PI / 180; return [cx + r * Math.cos(t), cy + r * Math.sin(t), w]; });
}
export function bezier(p: number[], q: number[], r: number[], s: number[], w0: number, w1 = w0, n = 60): Pt[] {
  return Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t, at = (k: number) => u * u * u * p[k] + 3 * u * u * t * q[k] + 3 * u * t * t * r[k] + t * t * t * s[k]; return [at(0), at(1), mix(w0, w1, t)]; });
}
/** from `from` to `to`, 0..1, with the change running along the line */
export function between(from: Pt[], to: Pt[], go: number, wave: number, ease: (t: number) => number): Pt[] {
  if (go >= 1) return to;
  return to.map((p, i) => { const k = ease(clamp(go * (1 + wave) - (i / (N - 1)) * wave)), f = from[i]; return [mix(f[0], p[0], k), mix(f[1], p[1], k), Math.max(0, mix(f[2], p[2], k))]; });
}
/** down the left along a page's groups, round the corner, and off to the right along the tabs */
export function elbow(x: number, foot: number, right: number, w: number, r: number): Pt[] {
  return even([[x, -w, w], ...arc(x + r, foot - r, r, 180, 90, w), [right + w, foot, w]]);
}
export const level = (foot: number, right: number, w: number): Pt[] => even([[-w, foot, w], [right + w, foot, w]]);
/** the point of the line nearest to a height (a column) or a place across (a row) */
export function on(p: Pt[], axis: 0 | 1, v: number): [number, number] {
  let b = 1e9, k = 0; for (let i = 0; i < N; i++) { const d = Math.abs(p[i][axis] - v); if (d < b) { b = d; k = i; } }
  return axis ? [p[k][0], v] : [v, p[k][1]];
}
