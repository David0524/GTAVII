/**
 * Weathered plywood and rough lumber of building sites (sidewalkShed.ts). The vertex color is the wood or its paint times dirt; uv in meters with the grain along
 * u, and a different start for every sheet. Fir plywood shows long soft flames of darker summer wood, a hand to a forearm apart; rain leaves it gray in patches.
 * `light`: what the tubes under the roof give a white sheet there after dark, in the second hundred of v (0 to 0.99, `lit` in sidewalkShed.ts).
 */
import * as THREE from 'three/webgpu';
import { cameraPosition, dot, float, floor, fract, hash, mix, positionWorld, sin, smoothstep, uv, vec2, vec3, vertexColor } from 'three/tsl';
import { applyLampLight, lampUniforms } from '../../render/lampLight';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
export function plywood(): THREE.Material {
  const m = new THREE.MeshStandardNodeMaterial(); m.name = 'streetPlywood';
  const vn = (p: N, k: number): N => { const i: N = floor(p), f: N = fract(p), u: N = f.mul(f).mul(f.mul(-2).add(3)), h = (a: number, b: number): N => hash(i.x.add(a + k + 200000).add(i.y.add(b).mul(57.0))); return mix(mix(h(0, 0), h(1, 0), u.x), mix(h(0, 1), h(1, 1), u.x), u.y); };
  const k: N = floor((uv() as N).y.add(20).div(100)), q: N = vec2((uv() as N).x, (uv() as N).y.sub(k.mul(100))).toVar(), near: N = smoothstep(16, 4, (positionWorld as N).sub(cameraPosition).length());
  const drift: N = vn(q.mul(vec2(0.9, 2.2)), 0), rings: N = sin(q.y.mul(58).add(drift.mul(26))).mul(0.5).add(0.5), flame: N = smoothstep(0.55, 0.95, rings).mul(vn(q.mul(vec2(0.5, 5)), 40).mul(0.7).add(0.3)), fiber: N = vn(q.mul(vec2(7, 210)), 80).sub(0.5).mul(near);
  const gray: N = smoothstep(0.35, 0.8, vn(q.mul(1.7), 120).mul(0.55).add(vn(q.mul(6.1), 160).mul(0.3)).add(vn(q.mul(23), 200).mul(0.15))), vc: N = vec3(vertexColor() as N);
  const wood: N = vc.mul(float(1.06).sub(flame.mul(0.2)).add(fiber.mul(0.16))), col: N = mix(wood, vec3((dot as any)(wood, vec3(0.3, 0.5, 0.2))).mul(vec3(0.8, 0.8, 0.79)), gray.mul(0.4));
  m.colorNode = col; m.roughnessNode = float(0.86); m.metalnessNode = float(0); applyLampLight(m, col);
  const own: N = col.mul(vec3(1, 0.95, 0.82)).mul(k.mul(0.01)).mul(lampUniforms.on); m.emissiveNode = m.emissiveNode ? (m.emissiveNode as N).add(own) : own;
  return m;
}
