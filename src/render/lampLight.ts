/**
 * Street-lamp light on world materials (streetlight pass, 2026-12-03). Each fragment looks up its 8 m cell in the lamp
 * grid (src/world/lampField.ts) and sums the four lamps listed there:
 *
 *   E = I · D(θ) · A(φ) · max(N·L, 0) / d² · W(d)
 *
 *   D(θ)  cobra-head distribution: 0.06 + 0.94·cos³θ from the nadir, fading out at the housing's level (cut-off).
 *         A tight hotspot under the bowl, falling off fast.
 *   A(φ)  more throw out over the roadway than back at the building line (refractor asymmetry).
 *   W(d)  (1 − (d/R)⁴)² window, so a lamp's reach ends smoothly at R = 20 m and cell borders don't show.
 *
 * Added to the material's emissive as albedo · E / π: diffuse only (no specular), unshadowed. Each lamp switches on
 * with the same per-fixture jitter as its lens. Cost: 9 texel fetches per fragment, whatever the lamp count.
 */
import * as THREE from 'three/webgpu';
import { Fn, clamp, dot, float, floor, max, mix, normalWorld, positionWorld, smoothstep, sqrt, step, textureLoad, uniform, vec2, vec3, ivec2, normalize } from 'three/tsl';
import { LAMP_RANGE, LAMP_ROW, LAMP_SLOTS, type LampGrid } from '../world/lampField';

/** colours (linear), the 1974 mix: mercury vapour (blue-green white) on most streets, sodium on converted avenues */
export const MERCURY_RGB = new THREE.Color(0.66, 0.9, 0.84);
export const SODIUM_RGB = new THREE.Color(1.0, 0.56, 0.2);

export const lampUniforms = {
  /** the dusk wave, 0..1 (Atmosphere's lightsOn) */
  on: uniform(0),
  /** intensity scale: E under a head at 8.3 m ≈ intensity / 69 */
  intensity: uniform(520),
};

type N = any; // eslint-disable-line @typescript-eslint/no-explicit-any

let field: { grid: LampGrid; cells: THREE.DataTexture; lamps: THREE.DataTexture } | null = null;

export function setLampGrid(grid: LampGrid) {
  const cells = new THREE.DataTexture(grid.cells, grid.nx, grid.nz, THREE.RGBAFormat, THREE.FloatType);
  const lamps = new THREE.DataTexture(grid.lamps, LAMP_ROW * 2, grid.lampRows, THREE.RGBAFormat, THREE.FloatType);
  for (const t of [cells, lamps]) { t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; }
  field = { grid, cells, lamps };
}

/** the lamps' irradiance (linear RGB) at the fragment; vec3(0) before setLampGrid */
export function lampIrradiance(normal: N = normalWorld): N {
  if (!field) return vec3(0);
  const { grid, cells, lamps } = field;
  return Fn(() => {
    const P: N = positionWorld;
    const c: N = clamp(floor(P.xz.sub(vec2(grid.ox, grid.oz)).div(grid.cell)), vec2(0, 0), vec2(grid.nx - 1, grid.nz - 1));
    const ids: N = textureLoad(cells, ivec2(c));
    let E: N = vec3(0);
    const comps = ['x', 'y', 'z', 'w'].slice(0, LAMP_SLOTS);
    for (const k of comps) {
      const id: N = ids[k];
      const valid: N = step(0, id), i: N = max(id, 0);
      const row: N = floor(i.div(LAMP_ROW)), col: N = i.sub(row.mul(LAMP_ROW));
      const a: N = textureLoad(lamps, ivec2(col.mul(2), row)), b: N = textureLoad(lamps, ivec2(col.mul(2).add(1), row));
      const L: N = a.xyz.sub(P), d2: N = max(dot(L, L), 0.3), d: N = sqrt(d2), l: N = L.div(d);
      const cosT: N = max(l.y, 0);                                  // from the nadir; 0 at and above the head
      const D: N = float(0.06).add(cosT.mul(cosT).mul(cosT).mul(0.94)).mul(smoothstep(-0.08, 0.3, l.y)); // soft cut-off at the housing
      const hd: N = normalize(P.xz.sub(a.xz).add(vec2(1e-4, 0)));  // horizontal, lamp → fragment
      const A: N = float(1).add(dot(hd, b.xy).mul(0.6).mul(float(1).sub(cosT)));
      const r: N = d.div(LAMP_RANGE), r4: N = r.mul(r).mul(r).mul(r), W: N = clamp(float(1).sub(r4), 0, 1);
      const ndl: N = max(dot(normal, l), 0);
      const jit: N = b.z.mul(0.35), on: N = smoothstep(jit, jit.add(0.08), lampUniforms.on);
      const tint: N = mix(vec3(MERCURY_RGB.r, MERCURY_RGB.g, MERCURY_RGB.b), vec3(SODIUM_RGB.r, SODIUM_RGB.g, SODIUM_RGB.b), a.w);
      E = E.add(tint.mul(D.mul(A).mul(ndl).mul(W.mul(W)).mul(on).mul(valid).div(d2)));
    }
    return E.mul(lampUniforms.intensity);
  })();
}

/** add lamp light to a node material: emissive += albedo · E / π (albedo: the material's colorNode, or `albedo`) */
export function applyLampLight(m: THREE.MeshStandardNodeMaterial, albedo?: N) {
  if (!field) return;
  const base: N = albedo ?? m.colorNode ?? vec3(1);
  const add: N = vec3(base).mul(lampIrradiance()).mul(1 / Math.PI);
  m.emissiveNode = m.emissiveNode ? (m.emissiveNode as N).add(add) : add;
  m.needsUpdate = true;
}

