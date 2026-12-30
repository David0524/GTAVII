/**
 * Weathered plywood and rough lumber of building sites (sidewalkShed.ts). The vertex color is the wood or its paint times dirt; uv in meters with the grain along
 * u, and a different start for every sheet. Fir plywood shows long soft flames of darker summer wood, a hand to a forearm apart; rain leaves it gray in patches.
 * `light`: what the tubes under the roof give a white sheet there after dark, in the second hundred of v (0 to 0.99, `lit` in sidewalkShed.ts).
 */
import * as THREE from 'three/webgpu';
import { abs, cameraPosition, dot, float, floor, fract, hash, length, max, mix, positionWorld, sin, smoothstep, step, uv, vec2, vec3, vertexColor } from 'three/tsl';
import { applyLampLight, lampUniforms } from '../../render/lampLight';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
export function plywood(): THREE.Material {
  const m = new THREE.MeshStandardNodeMaterial(); m.name = 'streetPlywood';
  const vn = (p: N, k: number): N => { const i: N = floor(p), f: N = fract(p), u: N = f.mul(f).mul(f.mul(-2).add(3)), h = (a: number, b: number): N => hash(i.x.add(a + k + 200000).add(i.y.add(b).mul(57.0))); return mix(mix(h(0, 0), h(1, 0), u.x), mix(h(0, 1), h(1, 1), u.x), u.y); };
  const k: N = floor((uv() as N).y.add(20).div(100)), q: N = vec2((uv() as N).x, (uv() as N).y.sub(k.mul(100))).toVar(), near: N = smoothstep(16, 4, (positionWorld as N).sub(cameraPosition).length());
  // rotary-cut fir: lines one to three centimeters apart, drawn out along the sheet into long flames that close on each other; from ten meters they run together
  const fine: N = smoothstep(11, 3, (positionWorld as N).sub(cameraPosition).length()), drift: N = vn(q.mul(vec2(0.42, 2.6)), 0).mul(30).add(vn(q.mul(vec2(1.5, 7)), 20).mul(9)), rings: N = sin(q.y.mul(150).add(drift)).mul(0.5).add(0.5), broad: N = vn(q.mul(vec2(0.35, 6)), 40), flame: N = mix(float(0.3), smoothstep(0.5, 0.98, rings), fine).mul(broad.mul(0.8).add(0.2)), fiber: N = vn(q.mul(vec2(6, 260)), 80).sub(0.5).mul(near);
  // where a knot fell out the mill let in a boat-shaped plug, its grain its own; a small knot here and there
  const cell: N = q.div(vec2(0.62, 0.41)), ci: N = floor(cell), cf: N = fract(cell).sub(0.5).mul(vec2(0.62, 0.41)), who: N = hash(ci.x.mul(7).add(ci.y.mul(131)).add(300000)), at: N = cf.sub(vec2(hash(ci.x.add(ci.y.mul(17)).add(310000)).sub(0.5).mul(0.4), hash(ci.x.mul(3).add(ci.y).add(320000)).sub(0.5).mul(0.3)));
  const boat: N = smoothstep(0.004, -0.001, abs(at.y).sub(max(float(0), float(0.018).sub(at.x.mul(at.x).mul(8)))).max(abs(at.x).sub(0.045))).mul(step(who, 0.16)), knot: N = smoothstep(0.011, 0.005, length(at.mul(vec2(0.7, 1)))).mul(step(0.86, who));
  const gray: N = smoothstep(0.35, 0.8, vn(q.mul(1.7), 120).mul(0.55).add(vn(q.mul(6.1), 160).mul(0.3)).add(vn(q.mul(23), 200).mul(0.15))), run: N = smoothstep(0.52, 0.85, vn(q.mul(vec2(0.55, 13)), 240)).mul(vn(q.mul(vec2(1.3, 3)), 260)), vc: N = vec3(vertexColor() as N);
  const wood: N = vc.mul(float(1.05).sub(flame.mul(0.24)).add(fiber.mul(0.17)).sub(run.mul(0.3)).add(boat.mul(0.12)).sub(knot.mul(0.55))), col: N = mix(wood, vec3((dot as any)(wood, vec3(0.3, 0.5, 0.2))).mul(vec3(0.8, 0.8, 0.79)), gray.mul(0.4));
  m.colorNode = col; m.roughnessNode = float(0.86); m.metalnessNode = float(0); applyLampLight(m, col);
  // a hundred and more in v: not wood but the slit between two sheets, with the open lot's daylight behind it
  const slit: N = step(97.5, k), own: N = mix(col.mul(vec3(1, 0.95, 0.82)).mul(k.mul(0.01)).mul(lampUniforms.on), vc.mul(float(1).sub(lampUniforms.on)), slit); m.emissiveNode = m.emissiveNode ? (m.emissiveNode as N).add(own) : own;
  return m;
}
