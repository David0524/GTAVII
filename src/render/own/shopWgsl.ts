/** The shader text of shopLight.ts, apart so that tools/engine/shopCheck.mts can run the very same against areaLight.ts */
import { BLOCK_CELL, BLOCK_CELLS, BLOCK_REACH } from './blockGrid';
import { HEAD, REST_HIGH } from './areaLight';
import { SHOP_W as W } from './shopFile';
export const SHOP_LIT = `
fn shopLit(t: texture_2d<u32>, P: vec3f, n: vec3f, grid: vec4f, more: vec4f, B: ptr<storage, array<vec4f>, read>, near: vec4f) -> vec3f {
  let f = (P.xz - grid.xy) / 4.0; let c = floor(f);
  if (more.x <= 0.0 || c.x < 0.0 || c.y < 0.0 || c.x >= grid.z || c.y >= grid.w) { return vec3f(0.0); }
  let a = shopAt(t, i32(more.y) + i32(c.y * grid.z + c.x)); var E = vec3f(0.0);
  let bc = vec2i(floor((P.xz - near.xy) / ${BLOCK_CELL.toFixed(1)})); let boxes = near.z > 0.0 && all(bc >= vec2i(0)) && all(bc < vec2i(${BLOCK_CELLS})); var first = vec4f(-1.0); var second = vec4f(-1.0);
  if (boxes) { first = (*B)[(bc.y * ${BLOCK_CELLS} + bc.x) * 2]; second = (*B)[(bc.y * ${BLOCK_CELLS} + bc.x) * 2 + 1]; }
  for (var k = 0; k < 6; k++) {
    let id = (a[k >> 1] >> (16u * u32(k & 1))) & 0xffffu; if (id == 0xffffu) { break; }
    let q = i32(id) * 4; let p = bitcast<vec3f>(shopAt(t, q).xyz) - P; let u4 = bitcast<vec4f>(shopAt(t, q + 1)); let u = u4.xyz; let v = bitcast<vec4f>(shopAt(t, q + 2)); let rgb = bitcast<vec3f>(shopAt(t, q + 3).xyz);
    let face = cross(u, v.xyz) * v.w;
    if (dot(p, face) >= 0.0 || dot(p, n) + abs(dot(u, n)) + abs(dot(v.xyz, n)) <= 0.0) { continue; } // behind it, or it is under the surface's horizon
    var q4 = array<vec3f, 4>(p - u - v.xyz, p + u - v.xyz, p + u + v.xyz, p - u + v.xyz);
    var sum = 0.0; var gone = vec3f(0.0); var back = vec3f(0.0); var cut = false;
    for (var i = 0; i < 4; i++) {
      var g = q4[i]; var h = q4[(i + 1) & 3]; let dg = dot(g, n); let dh = dot(h, n);
      if (dg <= 0.0 && dh <= 0.0) { continue; }
      if (dg <= 0.0) { g = mix(g, h, dg / (dg - dh)); back = g; cut = true; } else if (dh <= 0.0) { h = mix(g, h, dg / (dg - dh)); gone = h; cut = true; }
      sum += shopEdge(g, h, n);
    }
    if (cut) { sum += shopEdge(gone, back, n); }
    let e = clamp(-p.y / max(length(p), 1e-3) / 0.35, 0.0, 1.0);
    if (sum == 0.0) { continue; }
    var open = 1.0; // people and cars before this light: blockGrid.ts hiddenShare
    if (first.x >= 0.0) { open = shopOpen(B, first, second, p, u, v.xyz, P); }
    E += open * rgb * abs(sum) * 0.5 * (1.0 - u4.w * e * e * (3.0 - 2.0 * e));
  }
  let block = a.w & 0xffffu;
  if (block != 0xffffu) { // the others: three of six directions, blended between the cell's corners, kept at two heights
    let m = i32(more.z) + i32(block) * 12; let g = f - c; let w = vec4f((1.0 - g.x) * (1.0 - g.y), g.x * (1.0 - g.y), (1.0 - g.x) * g.y, g.x * g.y); let e = n * n;
    let rise = max(0.0, log((max(P.y - (f32(a.w >> 16u) * 0.02 - 100.0), 0.0) + 4.0) / ${(HEAD + 4).toFixed(1)}) / ${Math.log((REST_HIGH + 4) / (HEAD + 4)).toFixed(6)});
    E += e.x * shopTall(shopAt(t, m + select(0, 1, n.x < 0.0)), shopAt(t, m + select(6, 7, n.x < 0.0)), w, rise);
    E += e.y * shopTall(shopAt(t, m + select(2, 3, n.y < 0.0)), shopAt(t, m + select(8, 9, n.y < 0.0)), w, rise);
    E += e.z * shopTall(shopAt(t, m + select(4, 5, n.z < 0.0)), shopAt(t, m + select(10, 11, n.z < 0.0)), w, rise);
  }
  return E * more.x;
}`;
export const SHOP_PARTS = [`
fn shopOpen(B: ptr<storage, array<vec4f>, read>, first: vec4f, second: vec4f, c: vec3f, u: vec3f, v: vec3f, P: vec3f) -> f32 {
  let d = max(length(c.xz), 0.05); let k = c.xz / d; let hx = max(abs(u.z * k.x - u.x * k.y) + abs(v.z * k.x - v.x * k.y), 0.03) / d; let hy = max(abs(u.y) + abs(v.y), 0.03) / d; let my = c.y / d; var hid = 0.0;
  for (var i = 0; i < 8; i++) {
    let id = select(second[i & 3], first[i & 3], i < 4); if (id < 0.0) { break; }
    let at = ${BLOCK_CELLS * BLOCK_CELLS * 2} + i32(id) * 2; let a = (*B)[at]; let s = (*B)[at + 1]; let b = a.xy - P.xz; let w = dot(b, k); if (w < 0.03 || w > d - 0.1) { continue; }
    if (abs(dot(b, s.xy)) < s.z + 0.15 && abs(b.y * s.x - b.x * s.y) < s.w + 0.15 && P.y > a.z + 0.2) { continue; }
    let x = (b.y * k.x - b.x * k.y) / w; let side = abs(s.y * k.x - s.x * k.y); let ahead = abs(dot(s.xy, k)); let face = max(w - ahead * s.z - side * s.w, 0.05); let h = (side * s.z + ahead * s.w) / face; let lo = (a.z - P.y) / face - my; let hi = (a.w - P.y) / face - my;
    let across = clamp((min(hx, x + h) - max(-hx, x - h)) / (2.0 * hx), 0.0, 1.0); let up = clamp((min(hy, hi) - max(-hy, lo)) / (2.0 * hy), 0.0, 1.0);
    hid += across * up * (1.0 - smoothstep(${(BLOCK_REACH * 0.6).toFixed(1)}, ${BLOCK_REACH.toFixed(1)}, max(w - max(s.z, s.w), 0.0)));
  }
  return max(0.0, 1.0 - hid);
}`, `
fn shopEdge(g: vec3f, h: vec3f, n: vec3f) -> f32 { // the angle between two corners as seen from the point, times how its plane leans; the angle by Hill's fit, under a thousandth off
  let a = normalize(g); let b = normalize(h); let x = dot(a, b); let y = abs(x);
  let v = (0.8543985 + (0.4965155 + 0.0145206 * y) * y) / (3.4175940 + (4.1616724 + y) * y);
  let k = select(0.5 * inverseSqrt(max(1.0 - x * x, 1e-7)) - v, v, x > 0.0);
  return dot(cross(a, b), n) * k * 6.2831853;
}`, `
fn shopAt(t: texture_2d<u32>, i: i32) -> vec4u { return textureLoad(t, vec2i(i % ${W}, i / ${W}), 0); }`, `
fn shopRest(q: vec4u, w: vec4f) -> vec3f {
  let s = exp2(vec4f(q >> vec4u(27u)) - 24.0) * w;
  return vec3f(dot(vec4f(q & vec4u(511u)), s), dot(vec4f((q >> vec4u(9u)) & vec4u(511u)), s), dot(vec4f((q >> vec4u(18u)) & vec4u(511u)), s));
}`, `
fn shopTall(low: vec4u, high: vec4u, w: vec4f, rise: f32) -> vec3f {
  let a = shopRest(low, w); let b = shopRest(high, w); if (rise < 1.0) { return mix(a, b, rise); }
  return b * pow(min(vec3f(1.0), b / max(a, vec3f(1e-6))), vec3f(rise - 1.0));
}`];
