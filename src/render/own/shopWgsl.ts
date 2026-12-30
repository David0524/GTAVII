/** The shader text of shopLight.ts, apart so that tools/engine/shopCheck.mts can run the very same against areaLight.ts */
import { SHOP_W as W } from './shopFile';
export const SHOP_LIT = `
fn shopLit(t: texture_2d<u32>, P: vec3f, n: vec3f, grid: vec4f, more: vec4f) -> vec3f {
  let f = (P.xz - grid.xy) / 4.0; let c = floor(f);
  if (more.x <= 0.0 || c.x < 0.0 || c.y < 0.0 || c.x >= grid.z || c.y >= grid.w) { return vec3f(0.0); }
  let a = shopAt(t, i32(more.y) + i32(c.y * grid.z + c.x)); var E = vec3f(0.0);
  for (var k = 0; k < 6; k++) {
    let id = (a[k >> 1] >> (16u * u32(k & 1))) & 0xffffu; if (id == 0xffffu) { break; }
    let q = i32(id) * 4; let p = bitcast<vec3f>(shopAt(t, q).xyz) - P; let u = bitcast<vec3f>(shopAt(t, q + 1).xyz); let v = bitcast<vec4f>(shopAt(t, q + 2)); let rgb = bitcast<vec3f>(shopAt(t, q + 3).xyz);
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
    E += rgb * abs(sum) * 0.5;
  }
  if (a.w != 0xffffffffu) { // the others: three of six directions, blended between the cell's corners
    let m = i32(more.z) + i32(a.w) * 6; let g = f - c; let w = vec4f((1.0 - g.x) * (1.0 - g.y), g.x * (1.0 - g.y), (1.0 - g.x) * g.y, g.x * g.y); let e = n * n;
    E += e.x * shopRest(shopAt(t, m + select(0, 1, n.x < 0.0)), w) + e.y * shopRest(shopAt(t, m + select(2, 3, n.y < 0.0)), w) + e.z * shopRest(shopAt(t, m + select(4, 5, n.z < 0.0)), w);
  }
  return E * more.x;
}`;
export const SHOP_PARTS = [`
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
}`];
