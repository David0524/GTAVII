enable wgpu_ray_query;
struct Lamps { n: u32, p: array<vec4f> }
@group(0) @binding(0) var tl: acceleration_structure;
@group(0) @binding(1) var<storage, read> pos: array<f32>;
@group(0) @binding(2) var<storage, read> col: array<f32>;
@group(0) @binding(3) var<storage, read> lamps: Lamps;
@group(0) @binding(4) var<storage, read_write> img: array<vec4f>;
const S = vec2u(960u, 540u);
fn v(i: u32) -> vec3f { return vec3f(pos[3u * i], pos[3u * i + 1u], pos[3u * i + 2u]); }
fn hit(o: vec3f, d: vec3f, far: f32, flags: u32) -> RayIntersection { var q: ray_query; rayQueryInitialize(&q, tl, RayDesc(flags, 0xffu, 0.002, far, o, d)); while (rayQueryProceed(&q)) {} return rayQueryGetCommittedIntersection(&q); }
@compute @workgroup_size(8, 8) fn main(@builtin(global_invocation_id) id: vec3u) {
  if (any(id.xy >= S)) { return; }
  let eye = vec3f(-14.6, 1.343, -24.6); let f = normalize(vec3f(-0.98876, 0.05413, -0.13938)); let r = normalize(cross(f, vec3f(0., 1., 0.))); let u = cross(r, f);
  let n = (vec2f(id.xy) + 0.5) / vec2f(S) * 2. - 1.; let d = normalize(f + tan(radians(30.)) * (n.x * 16. / 9. * r - n.y * u));
  var c = vec3f(0.05, 0.054, 0.07); var rays = 1.; let h = hit(eye, d, 3000., 0u);
  if (h.kind != RAY_QUERY_INTERSECTION_NONE) {
    let k = h.primitive_index; let a = v(3u * k); var g = normalize(cross(v(3u * k + 1u) - a, v(3u * k + 2u) - a)); if (dot(g, d) > 0.) { g = -g; }
    let p = eye + d * h.t + g * 0.01; let alb = vec3f(col[3u * k], col[3u * k + 1u], col[3u * k + 2u]); var e = vec3f(0.25);
    for (var i = 0u; i < lamps.n; i++) { let q = lamps.p[i].xyz - vec3f(0., 0.25, 0.) - p; let m = length(q); let w = q / m; let nl = dot(g, w); if (m > 45. || nl <= 0. || w.y <= 0.05) { continue; }
      rays += 1.; if (hit(p, w, m, 4u).kind == RAY_QUERY_INTERSECTION_NONE) { e += vec3f(0.66, 0.9, 0.84) * 2000. * nl * (0.05 + 0.95 * w.y * w.y) / (m * m); } }
    c = alb * e / 3.14159; }
  c = c * 0.35; img[id.y * S.x + id.x] = vec4f(c / (1. + c) * 1.1, rays);
}
