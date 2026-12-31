/** The shader text of mirrors.ts; the arithmetic is mirrorMap.ts's */
import { MIRROR_ATLAS, MIRROR_BLOCK, MIRROR_COLUMNS, MIRROR_EDGE, MIRROR_LEVELS, MIRROR_POINTS, MIRROR_SIZE } from './mirrorMap';
/** how much of its color what is mirrored keeps */
export const MIRROR_COLOR = 0.45;
export const MIRROR_FOLD = `
fn mirrorFold(d0: vec3f) -> vec2f { let d = d0 / (abs(d0.x) + abs(d0.y) + abs(d0.z)); let s = select(vec2f(1.0), vec2f(-1.0), d.xz < vec2f(0.0)); return select((1.0 - abs(d.zx)) * s, d.xz, d.y >= 0.0) * 0.5 + 0.5; }`;
export const MIRROR_UNFOLD = `
fn mirrorUnfold(at: vec2f) -> vec3f {
  var p = at * 2.0 - 1.0; if (abs(p.x) > 1.0) { p = vec2f(sign(p.x) * (2.0 - abs(p.x)), -p.y); } if (abs(p.y) > 1.0) { p = vec2f(-p.x, sign(p.y) * (2.0 - abs(p.y))); }
  let y = 1.0 - abs(p.x) - abs(p.y); let s = select(vec2f(1.0), vec2f(-1.0), p < vec2f(0.0)); return normalize(select(vec3f((1.0 - abs(p.y)) * s.x, y, (1.0 - abs(p.x)) * s.y), vec3f(p.x, y, p.y), y >= 0.0));
}`;
/** one of the six small pictures into the unfolded square: only where that camera looks. Alpha 0: leave the texel */
export const MIRROR_TAKE = `
fn mirrorTake(t: texture_2d<f32>, s: sampler, px: vec2f, look: mat4x4f, size: f32, most: f32) -> vec4f {
  let d = mirrorUnfold((px - ${MIRROR_EDGE}.0) / (size - ${2 * MIRROR_EDGE}.0)); let c = look * vec4f(d, 0.0); if (c.w <= 0.0) { return vec4f(0.0); }
  let n = c.xy / c.w; if (max(abs(n.x), abs(n.y)) > 1.0) { return vec4f(0.0); }
  let v = max(textureSampleLevel(t, s, vec2f(n.x * 0.5 + 0.5, 0.5 - n.y * 0.5), 0.0).xyz, vec3f(0.0)); let top = max(v.x, max(v.y, v.z)); return vec4f(v * min(1.0, most / max(top, 1e-4)), 1.0);
}`;
/** a softer level from the one before: 16 looks over a cone */
export const MIRROR_SOFT = `
fn mirrorSoft(t: texture_2d<f32>, s: sampler, px: vec2f, size: f32, from0: f32, cone: f32) -> vec4f {
  let d = mirrorUnfold((px - ${MIRROR_EDGE}.0) / (size - ${2 * MIRROR_EDGE}.0)); let a = normalize(cross(d, select(vec3f(0.0, 1.0, 0.0), vec3f(1.0, 0.0, 0.0), abs(d.y) > 0.9))); let b = cross(d, a); var sum = vec3f(0.0);
  for (var i = 0; i < 16; i++) { let w = 2.3999632 * f32(i); let r = sqrt((f32(i) + 0.5) / 16.0) * cone; let q = mirrorFold(d + (a * cos(w) + b * sin(w)) * r); sum += textureSampleLevel(t, s, (q * (from0 - ${2 * MIRROR_EDGE}.0) + ${MIRROR_EDGE}.0) / from0, 0.0).xyz; }
  return vec4f(sum / 16.0, 1.0);
}`;
export const MIRROR_READ = `
fn mirrorRead(t: texture_2d<f32>, s: sampler, k: i32, uv: vec2f, level: i32) -> vec3f {
  var L = array<vec3f, 4>(${MIRROR_LEVELS.map((l) => `vec3f(${l[0]}.0, ${l[1]}.0, ${l[2]}.0)`).join(', ')}); let l = L[level];
  let o = vec2f(f32(k % ${MIRROR_COLUMNS}) * ${MIRROR_BLOCK[0]}.0, f32(k / ${MIRROR_COLUMNS}) * ${MIRROR_BLOCK[1]}.0) + l.xy; return textureSampleLevel(t, s, (o + uv * (l.z - ${2 * MIRROR_EDGE}.0) + ${MIRROR_EDGE}.0) / vec2f(${MIRROR_ATLAS[0]}.0, ${MIRROR_ATLAS[1]}.0), 0.0).xyz;
}`;
/** what is in the street in direction r from P: the two nearest points, bent by the street's box. M: the points x y z, how far faded in; then their boxes x0 z0 x1 z1. The points are taken 5 m over the ground */
export const MIRROR_LOOK = `
fn mirrorLook(t: texture_2d<f32>, s: sampler, P: vec3f, r: vec3f, soft: f32, M: ptr<storage, array<vec4f>, read>) -> vec4f {
  var one = -1; var two = -1; var w1 = 0.0; var w2 = 0.0; var w3 = 0.0;
  for (var k = 0; k < ${MIRROR_POINTS}; k++) { let p = (*M)[k]; if (p.w <= 0.0) { continue; } let q = p.xz - P.xz; let e = (*M)[k + ${MIRROR_POINTS}]; let away = max(e.xy - P.xz, P.xz - e.zw); let o = max(max(away.x, away.y) - 1.5, 0.0); let g = p.w / (1.0 + o * o) / (dot(q, q) + 25.0); if (g > w1) { w3 = w2; w2 = w1; two = one; w1 = g; one = k; } else if (g > w2) { w3 = w2; w2 = g; two = k; } else if (g > w3) { w3 = g; } }
  if (one < 0) { return vec4f(0.0); }
  // a point counts only as far as it beats the third: so none jumps in or out
  let a = w1 - w3; let b = w2 - w3; let share = smoothstep(0.1, 0.5, b / max(a + b, 1e-9)); let low = i32(clamp(floor(soft), 0.0, 3.0)); let rest = clamp(soft - f32(low), 0.0, 1.0); var sum = vec3f(0.0);
  for (var i = 0; i < 2; i++) {
    let k = select(two, one, i == 0); let w = select(share, 1.0 - share, i == 0); if (w <= 0.0) { continue; }
    let m = (*M)[k]; let x = (*M)[k + ${MIRROR_POINTS}]; let tx = select(select(1e4, (x.x - P.x) / r.x, r.x < -1e-4), (x.z - P.x) / r.x, r.x > 1e-4); let tz = select(select(1e4, (x.y - P.z) / r.z, r.z < -1e-4), (x.w - P.z) / r.z, r.z > 1e-4); let ty = select(1e4, (m.y - 5.0 - P.y) / r.y, r.y < -1e-4);
    let d = P + r * min(max(min(tx, tz), 0.5), max(ty, 0.05)) - m.xyz; let uv = mirrorFold(d); var c = mirrorRead(t, s, k, uv, low); if (rest > 0.0 && low < 3) { c = mix(c, mirrorRead(t, s, k, uv, low + 1), rest); } sum += c * w;
  }
  // city glass and paint wear a gray film: the deep blue overhead comes back paler (three of three judges: "like blue panels")
  sum = mix(vec3f(dot(sum, vec3f(0.2126, 0.7152, 0.0722))), sum, ${MIRROR_COLOR.toFixed(2)});
  return vec4f(sum, mix((*M)[one].w, (*M)[max(two, 0)].w, share));
}`;
export const MIRROR_FULL = MIRROR_SIZE;
