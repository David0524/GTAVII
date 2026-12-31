/**
 * The one food material: a photographed color sheet, lit by the room (soft light from above and below plus one clear direction,
 * the same measure the rooms give people), never by the street. Fat and moisture shine; crumb and char stay dull; thin parts let light through.
 * One picture and one small light table per draw; 6 values pass from vertex to fragment.
 */
import * as THREE from 'three/webgpu';
import { attribute, cameraPosition, clamp, cross, dFdx, dFdy, dot, float, fract, int, ivec2, max, mix, normalize, positionLocal, positionWorld, pow, reflect, smoothstep, texture, textureLoad, varying, vec2, vec3, vec4, normalLocal, modelWorldMatrix, uniform } from 'three/tsl';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** rows: dishes; 4 texels each: light on what faces up, on what faces down, the key, the way to the key */
export const LIGHT_ROWS = 64;
export function lightTable() { const t = new THREE.DataTexture(new Float32Array(4 * LIGHT_ROWS * 4), 4, LIGHT_ROWS, THREE.RGBAFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; }
/** ?foodrelief / tests: strength of the fine relief read from the picture */
export const foodUniforms = { relief: uniform(1), /** seconds, for the steam */ steam: uniform(0) };

let shade: THREE.MeshBasicNodeMaterial | null = null;
/**
 * Round shades (uv within -1..1): darkest where the foot touches, nearly as dark under the rim, then soft and gone a little way outside it.
 * Tight ones (uv.x round 10): the contact under the rim, which stays where the dish stands while the soft one leans away from the light.
 * Long ones (uv.y from 3 at the foot to 4 at the end): what a bottle or a glass throws, fading and widening with its length.
 */
export function shadowMaterial() {
  if (shade) return shade; const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true }), r: N = attribute('uv', 'vec2').length()   /* 1 = a quarter of the plate's radius outside its rim */;
  m.colorNode = vec3(0); const q: N = attribute('uv', 'vec2'), t: N = clamp(q.y.sub(3), 0, 1), wide: N = float(1).sub(q.x.abs()).div(mix(float(0.45), float(0.95), t)), long: N = clamp(wide, 0, 1).mul(float(1).sub(t.mul(t))).mul(0.80);
  const round: N = max(smoothstep(0.75, 0.45, r).mul(0.78), smoothstep(1.0, 0.70, r).pow(1.5).mul(0.46)), near: N = smoothstep(0.87, 0.78, vec2(q.x.sub(10), q.y).length()).mul(0.30); m.opacityNode = mix(mix(round, long, smoothstep(1.9, 2.1, q.y)), near, smoothstep(5, 6, q.x)); m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -1; m.name = 'food_shade'; return (shade = m);
}

/**
 * Steam: a veil standing upright, turned to the eye about its foot. Two or three threads rise in it, waver more the higher they are, tear and fade.
 * veil: across (-1..1), up (0..1), half width at the foot and height (m); seed: each its own.
 */
export function steamMaterial(light: { value: THREE.Color }): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true }), v: N = attribute('veil', 'vec4'), s: N = varying(attribute('seed', 'float')), t: N = foodUniforms.steam;
  const foot: N = modelWorldMatrix.mul(vec4(positionLocal, 1)).xyz, to: N = cameraPosition.sub(foot), flat: N = normalize(vec3(to.x, 0, to.z)), right = vec3(flat.z, 0, flat.x.negate());
  const off: N = right.mul(v.x.mul(v.z).mul(v.y.mul(0.9).add(1))).add(vec3(0, v.y.mul(v.w), 0));
  m.positionNode = positionLocal.add(vec4(off, 0).mul(modelWorldMatrix).xyz);   // (the set is only turned, never scaled: its inverse is the matrix read the other way)
  const x: N = varying(v.x), y: N = varying(v.y), u: N = y.mul(6.4).sub(t.mul(0.75)).add(s);
  // a thin sheet: it leaves the cup narrow, bends within a hand's breadth, curls, splits into threads and is gone
  const bend: N = u.sin().mul(0.42).add(u.mul(2.2).add(s.mul(1.7)).sin().mul(0.20)).mul(y.pow(0.8)), d: N = x.sub(bend).div(y.mul(0.34).add(0.10));
  const curl: N = d.mul(3.1).add(u.mul(1.9)).add(d.mul(d).mul(0.9)).add(s.mul(3)).sin(), threads: N = curl.mul(0.5).add(0.5).pow(1.6).mul(0.85).add(0.15), hole: N = y.mul(11).sub(t.mul(1.5)).add(x.mul(2.6)).add(s.mul(2.3)).sin().add(y.mul(19).sub(t.mul(2.1)).sub(x.mul(4.3)).add(s).sin().mul(0.6));
  const torn: N = mix(float(1), smoothstep(-0.7, 0.8, hole), smoothstep(0.05, 0.55, y));
  m.colorNode = uniform(light.value).mul(0.95); m.opacityNode = d.mul(d).negate().exp().mul(threads).mul(torn).mul(smoothstep(0.0, 0.10, y)).mul(float(1).sub(y).pow(1.5)).mul(smoothstep(1.0, 0.75, x.abs())).mul(0.46); m.name = 'food_steam'; return m;
}

/** the wall of a bar glass: nothing seen straight on, a pale edge where it turns away. `light`: a white card in this place */
export function glassMaterial(light: { value: THREE.Color }): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true }), V: N = normalize(cameraPosition.sub(positionWorld)), n: N = normalize(varying(modelWorldMatrix.mul(vec4(normalLocal, 0)).xyz)), f: N = float(1).sub(dot(n, V).abs()), l: N = uniform(light.value);
  const streak: N = smoothstep(0.991, 0.999, dot(normalize(vec3(n.x, 0, n.z)), normalize(vec3(V.x.add(0.5), 0, V.z.add(0.2)))));   // one upright light on the wall, moving with you
  m.colorNode = l.mul(0.95); m.opacityNode = f.mul(f).mul(f).mul(0.62).add(0.018).add(streak.mul(0.30)); m.name = 'food_glass'; return m;
}

export function foodMaterial(sheet: THREE.Texture, table: THREE.DataTexture, o: { low?: boolean } = {}): THREE.MeshBasicNodeMaterial {
  const mat = new THREE.MeshBasicNodeMaterial(); mat.name = 'food';
  const nr: N = attribute('nrm', 'vec4'), row: N = int(nr.w.mul(127).add(0.5)), at = (c: number): N => varying(textureLoad(table, ivec2(int(c), row)).xyz);
  const up = at(0), down = at(1), key = at(2), dir = at(3), a: N = varying(attribute('open', 'vec4')), b: N = varying(attribute('side', 'vec4'));
  const Ng: N = normalize(varying(modelWorldMatrix.mul(vec4(nr.xyz, 0)).xyz)), uvA: N = attribute('uv', 'vec2');
  const alb: N = texture(sheet, uvA).rgb, V: N = normalize(cameraPosition.sub(positionWorld)), wet = a.z, thin = a.w, steel: N = smoothstep(0.985, 0.999, wet);   /* wetness 1 = polished steel */
  let Nn = Ng;
  if (!o.low) {
    // fine relief from the picture itself: pores, grain, wrinkles. Dark is low. Faded out before it can shimmer
    const h: N = pow(dot(alb, vec3(0.3, 0.55, 0.15)), float(0.5)).mul(0.0016).mul(foodUniforms.relief).mul(smoothstep(0.01, 0.05, thin))   /* a plate's printed band is flat */, px = dFdx(positionWorld), py = dFdy(positionWorld), size: N = max(px.length(), py.length());
    const r1 = cross(py, Ng), r2 = cross(Ng, px), det: N = dot(px, r1), g = r1.mul(dFdx(h)).add(r2.mul(dFdy(h))).mul(det.sign()), fade = smoothstep(0.0011, 0.0003, size);
    Nn = normalize(Ng.mul(det.abs().max(1e-12)).sub(g.mul(fade)));
  }
  // how open this point is toward the key: from above, or the side it comes from
  const L: N = normalize(dir), Lo: N = normalize(vec4(L, 0).mul(modelWorldMatrix).xyz)   /* the four side values are in the set's own directions, rooms are turned to the street grid */, sd: N = Lo.xz.div(max(Lo.xz.length(), float(1e-3))), w: N = max(vec4(sd.x, sd.y, sd.x.negate(), sd.y.negate()), 0), side: N = dot(b, w.mul(w)), open: N = smoothstep(0.10, 0.92, mix(side, a.x, smoothstep(0.62, 1.0, L.y).mul(0.75).add(0.15)));
  const NL: N = dot(Nn, L), wrap = thin.mul(0.45), lit = max(NL.add(wrap), 0).div(float(1).add(wrap)).mul(open.mul(open).mul(0.35).add(open.mul(0.65)));
  // light that has gone through: warmer and deeper than the surface, strongest facing away from the lamp
  const through = alb.mul(alb).mul(key).mul(thin).mul(clamp(NL.negate().mul(0.55).add(0.48), 0, 1)).mul(a.y.mul(0.6).add(0.25)).mul(0.95);
  const ao: N = a.y, bounce = vec3(ao).div(vec3(1).sub(alb.mul(0.65).mul(float(1).sub(ao)))), soft: N = mix(down, up, Nn.y.mul(0.5).add(0.5)).mul(bounce).mul(mix(float(0.36), float(0.72), smoothstep(0.0, 0.6, ao)));
  const NV: N = clamp(dot(Nn, V), 0.02, 1), R: N = reflect(V.negate(), Nn), rough: N = mix(mix(float(0.82), float(0.24), wet), float(0.15), steel), al: N = rough.mul(rough), H = normalize(L.add(V)), NH: N = clamp(dot(Nn, H), 0, 1);
  const a2 = al.mul(al), dn: N = NH.mul(NH).mul(a2.sub(1)).add(1), D = a2.div(dn.mul(dn).mul(Math.PI)), F0: N = mix(vec3(0.04), alb, steel), F: N = F0.add(vec3(1).sub(F0).mul(pow(float(1).sub(clamp(dot(H, V), 0, 1)), float(5))));
  const vis: N = float(0.25).div(max(clamp(NL, 0, 1).mul(NV).mul(0.7).add(rough.mul(0.3)), 0.05)), spec = key.mul(F.mul(D.mul(vis).mul(clamp(NL, 0, 1)).mul(open).mul(Math.PI).min(6)));
  // what the wet film mirrors: the lit ceiling and the lamps above, the dim room at eye height, the counter below
  const FE: N = F0.add(max(vec3(float(1).sub(rough)), F0).sub(F0).mul(pow(float(1).sub(NV), float(5)))), room: N = mix(down.mul(0.7), up.mul(1.25), smoothstep(-0.2, 0.75, R.y)).add(key.mul(smoothstep(mix(float(0.2), float(0.8), wet), float(1), dot(R, L)).mul(0.6).mul(open)));
  // bare steel shows the room itself: bright ceiling, a dark line where the walls meet the counter, the lamp as a hard spot
  const plain: N = mix(down.mul(0.45), up.mul(1.75), smoothstep(0.02, 0.42, R.y)).mul(float(1).sub(smoothstep(0.16, 0.02, R.y.sub(0.52).abs()).mul(0.38))).add(key.mul(smoothstep(0.955, 0.995, dot(R, L)).mul(5)).mul(open));
  // the ceiling's lamps, found by following the mirrored ray up 2.6 m: a spot that moves with you on coffee, glaze, yolk and steel
  const up_ = positionWorld.xz.add(R.xz.mul(float(2.6).div(max(R.y, 0.1)))), cell: N = fract(up_.div(2.3).add(vec2(0.31, 0.12))).sub(0.5).mul(2.3), globe: N = o.low ? float(0) : smoothstep(0.17, 0.10, cell.length()).mul(smoothstep(0.34, 0.55, R.y)).mul(smoothstep(0.16, 0.05, max(dFdx(up_).length(), dFdy(up_).length()))).mul(max(max(steel, smoothstep(0.80, 0.93, wet).mul(smoothstep(0.08, 0.25, thin))), smoothstep(0.955, 0.966, wet).mul(smoothstep(0.90, 0.97, Ng.y)).mul(0.7)))   /* not on a plate: its rings break the lamp into strokes */.mul(a.x).mul(mix(float(8), float(2.2), steel));
  // a still liquid mirrors the lit ceiling with its tile joints, and below its edge the darker wall
  const tile = fract(up_.div(0.62)).sub(0.5).abs(), joint: N = smoothstep(0.455, 0.485, max(tile.x, tile.y)), still: N = o.low ? float(0) : smoothstep(0.955, 0.966, wet).mul(float(1).sub(steel)).mul(smoothstep(0.90, 0.97, Ng.y)), sky: N = up.add(key).mul(smoothstep(0.36, 0.40, R.y)).mul(float(1).sub(joint.mul(0.55))).mul(still).mul(0.42), fatty: N = still.mul(smoothstep(0.42, 0.47, thin)).mul(smoothstep(0.62, 0.55, thin));   /* a white broth: its film of fat mirrors more, or nothing would show on it */
  const mirror = mix(room, plain, steel).add(key.mul(globe).mul(fatty.mul(1.5).add(1))).add(sky.mul(fatty.mul(7).add(1))).mul(FE).mul(clamp(ao.mul(ao).add(ao).mul(0.5), 0, 1)).mul(wet.mul(0.8).add(0.35));
  mat.colorNode = alb.mul(soft.add(key.mul(lit).mul(1.48))).mul(steel.mul(-0.92).add(1)).add(through).add(spec).add(mirror);
  void positionLocal; void normalLocal; void vec2;
  return mat;
}
