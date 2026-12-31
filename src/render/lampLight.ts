/**
 * Street-lamp light on world materials (streetlight pass, 2026-12-03). Each fragment looks up its 8 m cell in the lamp
 * grid (src/world/lampField.ts) and sums the four lamps listed there:
 *
 *   E = I · D(θ) · A(φ) · max(N·L, 0) / d² · W(d)
 *
 *   D(θ)  cobra-head distribution: 0.05 + 0.95·cos²θ from the nadir, fading out at the housing's level (cut-off).
 *         A tight hotspot under the bowl, falling off fast.
 *   A(φ)  more throw out over the roadway than back at the building line (refractor asymmetry).
 *   W(d)  (1 − (d/R)⁴)² window, so a lamp's reach ends smoothly at R = 20 m and cell borders don't show.
 *
 * Added to the material's emissive as albedo · E / π: diffuse only (no specular), unshadowed. Each lamp switches on
 * with the same per-fixture jitter as its lens. Cost: 9 texel fetches per fragment, whatever the lamp count.
 */
import * as THREE from 'three/webgpu';
import { Continue, Fn, If, Loop, clamp, dot, float, floor, max, mix, normalWorld, positionWorld, smoothstep, sqrt, step, textureLoad, vec2, vec3, ivec2, normalize } from 'three/tsl';
import { SPOT_ANGLE, SPOT_DROP, SPOT_TILT } from '../world/lampField';
import { INCANDESCENT_GAIN, INCANDESCENT_RANGE, LAMP_RANGE, LAMP_ROW, LAMP_SLOTS, type LampGrid } from '../world/lampField';
import { frameUniform } from './frameUniform';
import { hasLampShadows, lampSeen } from './own/lampShadows';

/** colours (linear), the 1974 mix: mercury vapour (blue-green white) on most streets, sodium on converted avenues */
// Mercury is pre-cooled against the warm night grade and warm pavement: (0.66, 0.9, 0.84) measured B/R 0.76, G/R 0.90 on
// the ground (cream, not mercury). This keeps the same luminance (0.84) and reads blue-green white after the grade.
export const MERCURY_RGB = new THREE.Color(0.49, 0.93, 0.98);
export const mercuryU = frameUniform(MERCURY_RGB); // the same Color object: the HDR look (render/look.ts) changes it in place
export const SODIUM_RGB = new THREE.Color(1.0, 0.56, 0.2);
export const INCANDESCENT_RGB = new THREE.Color(1.0, 0.72, 0.42);

export const lampUniforms = {
  /** the dusk wave, 0..1 (Atmosphere's lightsOn) */
  on: frameUniform(0),
  /** intensity scale: E under a head at 8.3 m ≈ intensity / 69 */
  intensity: frameUniform(170), // (520 lit the road harder than the noon sun does: E 7.5 against 6.6)
  /** 1 on, 0 skips the whole field (a coherent branch, so the texel fetches really go): ?bench=1's ablation */
  enabled: frameUniform(1),
  /** lamps that hold a real SpotLight (lampSpots.ts), -1 empty, and how far each is faded out of the field */
  exclId: [frameUniform(new THREE.Vector4(-1, -1, -1, -1)), frameUniform(new THREE.Vector4(-1, -1, -1, -1))],
  exclFade: [frameUniform(new THREE.Vector4(0, 0, 0, 0)), frameUniform(new THREE.Vector4(0, 0, 0, 0))],
};

type N = any; // eslint-disable-line @typescript-eslint/no-explicit-any

let field: { grid: LampGrid; cells: THREE.DataTexture; lamps: THREE.DataTexture } | null = null;

export function setLampGrid(grid: LampGrid) {
  const cells = new THREE.DataTexture(grid.cells, grid.nx, grid.nz, THREE.RGBAFormat, THREE.FloatType);
  const lamps = new THREE.DataTexture(grid.lamps, LAMP_ROW * 2, grid.lampRows, THREE.RGBAFormat, THREE.FloatType);
  for (const t of [cells, lamps]) { t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; }
  field = { grid, cells, lamps };
}

/** is there a lamp field yet? */
export const hasLampField = () => field !== null;
/** new jitters for these lamps (PowerGrid: a lamp without power never comes on) */
export function setLampJitters(ids: readonly number[], jitter: (id: number) => number) {
  if (!field) return;
  for (const i of ids) field.grid.lamps[i * 8 + 6] = jitter(i); // [x y z kind][ax az jitter -], LAMP_ROW lamps a row
  field.lamps.needsUpdate = true;
}

/** which shadow map a lamp has (own/lampShadows.ts), in the table's last free number */
export function setLampCode(id: number, code: number) {
  if (!field) return;
  field.grid.lamps[id * 8 + 7] = code; field.lamps.needsUpdate = true;
}

/** the lamps' irradiance (linear RGB) at the fragment; vec3(0) before setLampGrid. `at`: the world position, where positionWorld would cost a varying too many */
export function lampIrradiance(normal: N = normalWorld, at: N = positionWorld): N {
  if (!field) return vec3(0);
  const { grid, cells, lamps } = field;
  return Fn(() => {
    const P: N = at;
    const c: N = clamp(floor(P.xz.sub(vec2(grid.ox, grid.oz)).div(grid.cell)), vec2(0, 0), vec2(grid.nx - 1, grid.nz - 1));
    const E: N = vec3(0).toVar();
    // by day every lamp's own switch is exactly 0 (jitter >= 0): nine reads and four lamps' sums for nothing, in nearly every material
    If(lampUniforms.enabled.greaterThan(0.5).and(lampUniforms.on.greaterThan(0)), () => {
    const ids: N = textureLoad(cells, ivec2(c)).toVar();
    // a loop, not four copies: a third less for the compiler, and a lamp that is not there or shines the other way costs nothing
    (Loop as N)(LAMP_SLOTS, ({ i: slot }: N) => {
      const id: N = ids.element(slot).toVar(); If(id.lessThan(0), () => { Continue(); });
      const valid: N = step(0, id), i: N = max(id, 0);
      const row: N = floor(i.div(LAMP_ROW)), col: N = i.sub(row.mul(LAMP_ROW));
      const a: N = textureLoad(lamps, ivec2(col.mul(2), row)), b: N = textureLoad(lamps, ivec2(col.mul(2).add(1), row));
      const L: N = a.xyz.sub(P), d2: N = max(dot(L, L), 0.3), d: N = sqrt(d2), l: N = L.div(d);
      const cosT: N = max(l.y, 0);                                  // from the nadir; 0 at and above the head
      const inc: N = step(1.5, a.w); // kind 2: incandescent park globe, a dim warm all-round glow (vegetation 3)
      const D: N = mix(float(0.05).add(cosT.mul(cosT).mul(0.95)).mul(smoothstep(-0.08, 0.3, l.y)), float(0.5).add(cosT.mul(cosT).mul(0.5)).mul(INCANDESCENT_GAIN), inc); // soft cut-off at the housing
      const hd: N = normalize(P.xz.sub(a.xz).add(vec2(1e-4, 0)));  // horizontal, lamp → fragment
      const A: N = float(1).add(dot(hd, b.xy).mul(0.6).mul(float(1).sub(cosT)));
      const r: N = d.div(mix(float(LAMP_RANGE), float(INCANDESCENT_RANGE), inc)), r4: N = r.mul(r).mul(r).mul(r), W: N = clamp(float(1).sub(r4), 0, 1);
      const ndl: N = max(dot(normal, l), 0);
      const jit: N = b.z.mul(0.35), on: N = smoothstep(jit, jit.add(0.08), lampUniforms.on);
      const tint: N = mix(mix(vec3(mercuryU as N), vec3(SODIUM_RGB.r, SODIUM_RGB.g, SODIUM_RGB.b), clamp(a.w, 0, 1)), vec3(INCANDESCENT_RGB.r, INCANDESCENT_RGB.g, INCANDESCENT_RGB.b), inc);
      // a lamp that holds a real spot (lampSpots.ts) is faded out of the field by as much as its spot is faded in
      const eq = (e: N): N => float(1).sub((step as N)(0.5, e.sub(id).abs()));
      // ... but a spot is a cone that ends 69 degrees out: what the lamp throws farther stays in the field (without it the road between lamps was black round the camera, 2026-12-30)
      const real: N = dot(lampUniforms.exclFade[0], eq(lampUniforms.exclId[0])).add(dot(lampUniforms.exclFade[1], eq(lampUniforms.exclId[1])));
      const cone: N = smoothstep(Math.cos(SPOT_ANGLE), 1, dot(l, normalize(vec3(b.x.mul(-SPOT_TILT), SPOT_DROP, b.y.mul(-SPOT_TILT)))));
      const much: N = max(D.mul(A).sub(real.mul(cone)), 0).mul(ndl).mul(W.mul(W)).mul(on).mul(valid).div(d2).toVar();
      If(much.greaterThan(1e-6), () => { E.addAssign(tint.mul(much).mul(hasLampShadows() ? lampSeen(b.w.mul(valid), L.negate(), normal) : float(1))); });
    });
    });
    return E.mul(lampUniforms.intensity);
  })();
}

/** the four listed lamps' highlight on wet ground (GroundMaterial): GGX for water over normal `n`, eye direction `V` (point -> eye).
 *  Low on the street it stretches towards the viewer by itself; `n` carries the grit that breaks it up. Every tier, no pass */
export function lampGlint(n: N, V: N, rough: N): N {
  if (!field) return vec3(0);
  const { grid, cells, lamps } = field, P: N = positionWorld;
  const c: N = clamp(floor(P.xz.sub(vec2(grid.ox, grid.oz)).div(grid.cell)), vec2(0, 0), vec2(grid.nx - 1, grid.nz - 1));
  const sum: N = vec3(0).toVar(), ids: N = textureLoad(cells, ivec2(c)).toVar(), a2: N = rough.mul(rough).mul(rough).mul(rough), nv: N = max(dot(n, V), 0.08);
  (Loop as N)(LAMP_SLOTS, ({ i: slot }: N) => {
    const id: N = ids.element(slot).toVar(); If(id.lessThan(0), () => { Continue(); }); const i: N = max(id, 0), row: N = floor(i.div(LAMP_ROW)), col: N = i.sub(row.mul(LAMP_ROW));
    const a: N = textureLoad(lamps, ivec2(col.mul(2), row)), b: N = textureLoad(lamps, ivec2(col.mul(2).add(1), row));
    const L: N = a.xyz.sub(P), d2: N = max(dot(L, L), 1), d: N = sqrt(d2), l: N = L.div(d), inc: N = step(1.5, a.w);
    const H: N = normalize(l.add(V)), nh: N = max(dot(n, H), 0), q: N = nh.mul(nh).mul(a2.sub(1)).add(1), D: N = a2.div(q.mul(q).mul(Math.PI));
    const f: N = float(1).sub(max(dot(V, H), 0)), F: N = float(0.02).add(f.mul(f).mul(f).mul(f).mul(f).mul(0.98));
    const down: N = max(l.y, 0), I: N = mix(float(0.05).add(down.mul(down).mul(0.95)), float(0.6 * INCANDESCENT_GAIN), inc);
    const r: N = d.div(mix(float(LAMP_RANGE), float(INCANDESCENT_RANGE), inc)), W: N = clamp(float(1).sub(r.mul(r).mul(r).mul(r)), 0, 1);
    const jit: N = b.z.mul(0.35), on: N = smoothstep(jit, jit.add(0.08), lampUniforms.on);
    const tint: N = mix(mix(vec3(mercuryU as N), vec3(SODIUM_RGB.r, SODIUM_RGB.g, SODIUM_RGB.b), clamp(a.w, 0, 1)), vec3(INCANDESCENT_RGB.r, INCANDESCENT_RGB.g, INCANDESCENT_RGB.b), inc);
    sum.addAssign(tint.mul(I.mul(D).mul(F).mul(down).mul(W.mul(W)).mul(on).mul(step(0, id)).div(d2.mul(4).mul(nv))).mul(hasLampShadows() ? lampSeen(b.w.mul(step(0, id)), L.negate(), vec3(0, 1, 0)) : float(1)));
  });
  return sum.mul(lampUniforms.intensity);
}

/**
 * The long upright streaks lamps draw in a wet street, for the tiers without a reflection pass: the lamps of two cells further along the
 * mirrored ray. `v`: point -> eye, `flat`: the length of its level part. A rough film smears a light far up and down and hardly sideways.
 */
export function lampStreaks(v: N, flat: N): N {
  if (!field) return vec3(0);
  const { grid, cells, lamps } = field, P: N = positionWorld, D: N = v.xz.div(flat).negate().toVar(), up: N = v.y.div(flat).toVar(), sum: N = vec3(0).toVar();
  for (const [reach, from, to] of [[13, 3, 26], [42, 26, 62]] as const) {
    const c: N = clamp(floor(P.xz.add(D.mul(reach)).sub(vec2(grid.ox, grid.oz)).div(grid.cell)), vec2(0, 0), vec2(grid.nx - 1, grid.nz - 1)), ids: N = textureLoad(cells, ivec2(c)).toVar();
    for (const k of ['x', 'y', 'z', 'w'].slice(0, LAMP_SLOTS)) {
      const id: N = ids[k], i: N = max(id, 0), row: N = floor(i.div(LAMP_ROW)), a: N = textureLoad(lamps, ivec2(i.sub(row.mul(LAMP_ROW)).mul(2), row)), L: N = a.xyz.sub(P);
      const along: N = max(dot(L.xz, D), 0.5), across: N = L.x.mul(D.y).sub(L.z.mul(D.x)), wide: N = along.mul(0.016).add(0.14), q: N = across.div(wide), h: N = up.mul(along).div(max(L.y, 0.5)); // 1: right at the mirror image
      const tint: N = mix(vec3(mercuryU as N), vec3(SODIUM_RGB.r, SODIUM_RGB.g, SODIUM_RGB.b), clamp(a.w, 0, 1));
      sum.addAssign(tint.mul(q.mul(q).negate().exp()).mul(h.div(h.mul(h).mul(h).add(1)).mul(1.6)).mul(smoothstep(from - 3, from + 3, along)).mul(smoothstep(to + 3, to - (to - from) * 0.4, along)).mul(step(0, id)).mul(step(a.w, 1.5)).div(wide));
    }
  }
  return sum.mul(lampUniforms.on);
}

/** lamp light a falling raindrop or its splash sends to the eye (Rain.ts, vertex stage): the four lamps listed for its cell,
 *  no surface normal, stronger when the lamp is behind it (a drop throws most light forward). `view`: eye -> point */
export function lampScatter(P: N, view: N): N {
  if (!field) return vec3(0);
  const { grid, cells, lamps } = field;
  const c: N = clamp(floor(P.xz.sub(vec2(grid.ox, grid.oz)).div(grid.cell)), vec2(0, 0), vec2(grid.nx - 1, grid.nz - 1));
  const E: N = vec3(0).toVar(), ids: N = textureLoad(cells, ivec2(c)).toVar();
  for (const k of ['x', 'y', 'z', 'w'].slice(0, LAMP_SLOTS)) {
    const id: N = ids[k], i: N = max(id, 0), row: N = floor(i.div(LAMP_ROW)), col: N = i.sub(row.mul(LAMP_ROW));
    const a: N = textureLoad(lamps, ivec2(col.mul(2), row)), b: N = textureLoad(lamps, ivec2(col.mul(2).add(1), row));
    const L: N = a.xyz.sub(P), d2: N = max(dot(L, L), 1), d: N = sqrt(d2), l: N = L.div(d), inc: N = step(1.5, a.w);
    const down: N = max(l.y, 0), D: N = mix(float(0.05).add(down.mul(down).mul(0.95)).mul(smoothstep(-0.08, 0.3, l.y)), float(0.6 * INCANDESCENT_GAIN), inc);
    const r: N = d.div(mix(float(LAMP_RANGE), float(INCANDESCENT_RANGE), inc)), W: N = clamp(float(1).sub(r.mul(r).mul(r).mul(r)), 0, 1);
    const g: N = max(dot(view, l), 0), phase: N = float(0.12).add(g.mul(g).mul(g).mul(0.9));
    const jit: N = b.z.mul(0.35), on: N = smoothstep(jit, jit.add(0.08), lampUniforms.on);
    const tint: N = mix(mix(vec3(mercuryU as N), vec3(SODIUM_RGB.r, SODIUM_RGB.g, SODIUM_RGB.b), clamp(a.w, 0, 1)), vec3(INCANDESCENT_RGB.r, INCANDESCENT_RGB.g, INCANDESCENT_RGB.b), inc);
    E.addAssign(tint.mul(D.mul(W.mul(W)).mul(phase).mul(on).mul(step(0, id)).div(d2)));
  }
  return E.mul(lampUniforms.intensity);
}

/** add lamp light to a node material: emissive += albedo · E / π (albedo: the material's colorNode, or `albedo`) */
export function applyLampLight(m: THREE.MeshStandardNodeMaterial, albedo?: N) {
  if (!field) return;
  const base: N = albedo ?? m.colorNode ?? vec3(1);
  const add: N = vec3(base).mul(lampIrradiance()).mul(1 / Math.PI);
  m.emissiveNode = m.emissiveNode ? (m.emissiveNode as N).add(add) : add;
  m.needsUpdate = true;
}

