/**
 * Painted and galvanized metal of the street furniture (streets' own; exteriors' `paint` stays with the buildings). Same input: paint
 * color times grime in the vertex color, meters in the uv. What it does with age:
 *   paint       worn thin and dull in clouds, small chips to dark primer, each with a brown stain that bleeds round and below it, more of
 *               them near the ground where shoes, dogs and road salt get at it
 *   bare metal  (pale and gray: galvanized pails and cans, aluminum booths and meters) does not rust like that: it spangles, dulls and
 *               streaks, with a little brown only at the very foot
 * No flat flakes with a hard edge: rust is darker than it is orange, about 7% reflectance.
 */
import * as THREE from 'three/webgpu';
import { Fn, abs, cameraPosition, clamp, dot, float, floor, fract, hash, max, min, mix, positionGeometry, positionWorld, smoothstep, step, uv, varying, vec2, vec3, vec4, vertexColor } from 'three/tsl';
import { applyLampLight, lampUniforms } from '../../render/lampLight';
import { facadeUniforms } from '../../render/FacadeMaterial';
import { IN_LIGHT, standLight } from './standLight';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
export function ironPaint(): THREE.Material {
  const m = new THREE.MeshStandardNodeMaterial({ vertexColors: false }); m.name = 'streetPaint';
  const vn = (p: N, k: number): N => { const i: N = floor(p), f: N = fract(p), u: N = f.mul(f).mul(f.mul(-2).add(3)), h = (a: number, b: number): N => hash(i.x.add(a + k + 200000).add(i.y.add(b).mul(57.0))) /* hash() wants no negative seed */; return mix(mix(h(0, 0), h(1, 0), u.x), mix(h(0, 1), h(1, 1), u.x), u.y); };
  const lit: N = step(IN_LIGHT / 2, (uv() as N).x); // a piece of the newsstand, in reach of its lamp
  const parts: N = Fn(() => {
    const vc: N = vec3(vertexColor() as N).toVar(), tall: N = varying((positionGeometry as N).y) /* the raw height: positionLocal of an instance is already in the world */, at: N = varying(vec2((positionWorld as N).x.mul(0.37).add((positionWorld as N).z.mul(0.53)), 0));
    // the piece's own place shifts the pattern, so no two cans wear alike
    const q: N = (uv() as N).sub(vec2(lit.mul(IN_LIGHT), 0)).add(vec2(floor((at as N).x.mul(0.6)).mul(7.3), 0)).toVar(), near: N = smoothstep(14, 4, (positionWorld as N).sub(cameraPosition).length()).toVar();
    const lum: N = dot(vc, vec3(0.2126, 0.7152, 0.0722)).toVar(), hue: N = max(max(abs(vc.r.sub(vc.g)), abs(vc.g.sub(vc.b))), abs(vc.r.sub(vc.b))).div(max(lum, 0.02));
    const bare: N = smoothstep(0.14, 0.24, lum).mul(smoothstep(0.3, 0.14, hue)).toVar(), low: N = smoothstep(0.32, 0.0, tall).toVar(), foot: N = smoothstep(0.09, 0.0, tall);
    const cloud: N = vn(q.mul(3.1), 0).mul(0.6).add(vn(q.mul(11), 40).mul(0.4)).toVar(), fine: N = vn(q.mul(46), 80).toVar(), grit: N = vn(q.mul(150), 120);
    // chips: rare and small, their edge broken by the fine noise; the stain reaches further and lower
    const seat: N = vn(q.mul(13), 160).mul(0.7).add(fine.mul(0.3)).toVar(), below: N = vn(q.add(vec2(0, 0.035)).mul(13), 160).mul(0.7).add(fine.mul(0.3)), lim: N = float(0.89).sub(low.mul(0.16)).toVar();
    const chip: N = smoothstep(lim, lim.add(0.05), seat).mul(near).mul(float(1).sub(bare)).toVar(), stain: N = smoothstep(lim.sub(0.2), lim.add(0.04), max(seat, below)).mul(float(1).sub(bare)).mul(0.5).toVar();
    const rust: N = mix(vec3(0.062, 0.036, 0.026), vec3(0.105, 0.056, 0.034), fine).mul(grit.mul(0.5).add(0.75)), primer: N = vec3(0.05, 0.046, 0.043);
    const paint: N = vc.mul(cloud.mul(0.34).add(0.8)).toVar();
    paint.assign(mix(paint, paint.mul(vec3(0.72, 0.56, 0.44)), stain)); paint.assign(mix(paint, mix(primer, rust, smoothstep(0.35, 0.65, fine)), chip));
    // zinc: gray spangle a centimeter across, water streaks down the side
    const streak: N = vn(vec2(q.x.mul(38), q.y.mul(1.6)), 200), zinc: N = vc.mul(floor(vn(q.mul(85), 240).mul(4)).mul(0.045).add(0.86)).mul(streak.mul(0.22).add(0.82)).mul(mix(float(1), float(0.72), low.mul(cloud)));
    const col: N = mix(paint, zinc, bare).toVar(), edge: N = foot.mul(smoothstep(0.35, 0.7, cloud.mul(0.6).add(fine.mul(0.4)))).mul(0.75); // where it stands in the wet
    col.assign(mix(col, rust, edge));
    return vec4(col, clamp(max(chip, edge), 0, 1));
  })();
  const col: N = parts.xyz, worn: N = parts.w;
  m.colorNode = col; m.roughnessNode = mix(float(0.52), float(0.9), min(worn, 1)); m.metalnessNode = float(0.08);
  applyLampLight(m, col); { const own: N = col.mul(standLight(facadeUniforms.minutes, lampUniforms.on)).mul(lit); m.emissiveNode = m.emissiveNode ? (m.emissiveNode as N).add(own) : own; }
  return m;
}
