/** The shader text of beams.ts; the same sum as beamGrid.ts beamLux */
import { BEAM_CELL, BEAM_CELLS, BEAM_REACH, LOW_BEAM_CD, ROAD_SHINE } from './beamGrid';
const N = BEAM_CELLS;
export const BEAMS_LIT = `
fn beamsLit(B: ptr<storage, array<vec4f>, read>, P: vec3f, n: vec3f, grid: vec4f, eye: vec3f) -> f32 {
  let c = vec2i(floor((P.xz - grid.xy) / ${BEAM_CELL.toFixed(1)})); if (grid.z <= 0.0 || any(c < vec2i(0)) || any(c >= vec2i(${N}))) { return 0.0; }
  let ids = (*B)[c.y * ${N} + c.x]; var E = 0.0; let to = normalize(eye - P).xz; /* short from above: no shine there */ let flat = ${ROAD_SHINE.toFixed(2)} * smoothstep(0.85, 0.97, n.y); // a road shines toward an eye the beam comes at
  for (var k = 0; k < 4; k++) {
    if (ids[k] < 0.0) { break; }
    let at = ${N * N} + i32(ids[k]) * 3; let a = (*B)[at]; let b = (*B)[at + 1]; let wide = (*B)[at + 2].x;
    for (var i = -1.0; i < 2.0; i += 2.0) {
      let q = P - a.xyz + vec3f(b.y, 0.0, -b.x) * b.w * i; let f = q.x * b.x + q.z * b.y; if (f < 0.05) { continue; }
      let r = (q.z * b.x - q.x * b.y) / f; let d2 = dot(q, q); let d = sqrt(d2); let ndl = -dot(q, n) / d; if (ndl <= 0.0) { continue; }
      var open = 1.0;
      if (a.w > 0.0) { let m = abs(r + i * b.w / max(a.w, 0.1)); let e = wide / a.w; open = 1.0 - smoothstep(a.w + 0.3, a.w + 1.5, f) * (1.0 - smoothstep(e * 0.85, e * 1.15, m)); }
      let up = q.y / f - b.z; let down = up + 0.035; let h = select(0.06, 0.022, down > 0.0);
      let beam = exp(-(r * r) / 0.0289 - (down * down) / (h * h)) + 0.02 * exp(-(r * r) / 0.1225 - (up * up) / 0.0625);
      let s = max(dot(to, b.xy), 0.0);
      E += (1.0 + flat * s * s * s) * beam * ndl / max(d2, 0.5) * open * (1.0 - smoothstep(${(BEAM_REACH * 0.7).toFixed(2)}, ${BEAM_REACH.toFixed(1)}, d));
    }
  }
  return E * ${LOW_BEAM_CD.toFixed(1)} * grid.z;
}`;
