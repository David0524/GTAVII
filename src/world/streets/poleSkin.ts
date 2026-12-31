import * as THREE from 'three/webgpu';
import { atan, cameraPosition, dot, float, floor, Fn, fract, hash, max, mix, positionGeometry, positionWorld, smoothstep, step, varying, vec2, vec3, vec4, vertexColor } from 'three/tsl';

let material: THREE.Material | null = null;
/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * The one material of every pole and step (paint is vertex color). What years on the street did is drawn over it, another lot of it for every pole, by where it stands: its own shade, a second coat
 * brushed on as high as a man reaches, paint gone in clouds, rust at the foot and running down from it, what is left of tape and of torn-off bills at chest height.
 */
export function poleMaterial(): THREE.Material {
  if (material) return material; const m = new THREE.MeshStandardNodeMaterial({ vertexColors: false, metalness: 0.2 }); m.name = 'streetPoles';
  type N = any; const noise = (p: N, k: number): N => { const i: N = floor(p), f: N = fract(p), u: N = f.mul(f).mul(f.mul(-2).add(3)), h = (a: number, b: number): N => hash(i.x.add(a + k + 90000).add(i.y.add(b + 400).mul(113))); return mix(mix(h(0, 0), h(1, 0), u.x), mix(h(0, 1), h(1, 1), u.x), u.y); };
  const parts: N = Fn(() => {
    const raw: N = varying(vec3(positionGeometry as N)), W: N = varying(vec3(positionWorld as N)), y: N = raw.y, r: N = raw.xz.length(), away: N = W.sub(cameraPosition).length(), near: N = smoothstep(32, 14, away).toVar();
    // where it stands, the same number over a whole pole (they are 27 m apart): counted in 7 m squares, blurred between them
    const own = (k: number): N => noise(W.xz.div(7.3).add(k * 17), k * 31).sub(0.5).mul(2.2).add(0.5).clamp(0, 1), a: N = own(1).toVar(), b: N = own(2).toVar(), around: N = atan(raw.z, raw.x.add(0.00001)).mul(0.6366).add(a.mul(9)).toVar() /* a hand's breadths round the shaft */;
    const c: N = vec3(vertexColor() as N).toVar(), lum: N = dot(c, vec3(0.2126, 0.7152, 0.0722)).toVar(), paper: N = step(0.3, lum) /* a bill's paper and bare bolts keep their own color */, shaft: N = smoothstep(0.26, 0.2, r).mul(float(1).sub(paper)).toVar();
    const slow: N = noise(vec2(around.mul(0.9), y.mul(0.8)), 0).toVar(), mid: N = noise(vec2(around.mul(3.2), y.mul(4.2)), 60).toVar(), fine: N = noise(vec2(around.mul(17), y.mul(31)), 120).toVar(), runs: N = noise(vec2(around.mul(9), y.mul(0.7)), 180).toVar();
    c.mulAssign(mix(float(1), a.mul(0.5).add(0.76), shaft)); c.mulAssign(mix(vec3(1), mix(vec3(1.04, 1, 0.93), vec3(0.95, 1.02, 0.99), b), shaft)); // its own shade, warmer or greener
    const coat: N = smoothstep(0.03, -0.03, y.sub(b.mul(0.7).add(1.75)).sub(slow.sub(0.5).mul(0.12)).sub(fine.sub(0.5).mul(0.05))).mul(step(0.42, a)).mul(shaft).toVar(); c.mulAssign(mix(vec3(1), mix(vec3(0.74, 0.79, 0.76), vec3(1.2, 1.2, 1.17), step(0.7, b)), coat)); // the second coat
    c.mulAssign(float(1).add(slow.mul(0.6).add(mid.mul(0.4)).sub(0.5).mul(0.34).mul(shaft)));
    const bald: N = smoothstep(0.72, 0.8, mid.mul(0.62).add(fine.mul(0.2)).add(slow.mul(0.18)).add(smoothstep(1.3, 0.2, y).mul(0.05))).mul(shaft).toVar(); c.assign(mix(c, mix(vec3(0.07, 0.066, 0.06), vec3(0.085, 0.05, 0.034), fine), bald.mul(0.85))); // down to primer, its edge brown
    const rust: N = mix(vec3(0.058, 0.034, 0.024), vec3(0.108, 0.06, 0.036), fine), foot: N = smoothstep(0.36, 0.02, y.sub(mid.sub(0.5).mul(0.3)).add(a.sub(0.5).mul(0.16))).toVar(), run: N = smoothstep(0.62, 0.8, runs).mul(smoothstep(2.5, 0.4, y.add(slow.mul(1.2)))).mul(0.45).mul(shaft).toVar();
    const rusty: N = max(foot.mul(smoothstep(0.32, 0.62, fine.mul(0.45).add(mid.mul(0.55)).add(foot.mul(0.25)))).mul(0.85), run).mul(float(1).sub(paper)).toVar(); c.assign(mix(c, rust, rusty));
    // bumpers and hand trucks: scraped to primer and dull steel in level strokes, on the sides that face the traffic
    const hit: N = smoothstep(0.34, 0.44, y).mul(smoothstep(0.78, 0.6, y)).mul(smoothstep(0.52, 0.7, noise(vec2(around.mul(1.1), y.mul(34)), 240).mul(0.55).add(noise(vec2(around.mul(0.55), y.mul(3)), 300).mul(0.45)))).mul(step(0.12, r)).mul(float(1).sub(paper)).toVar(); c.assign(mix(c, mix(vec3(0.075, 0.07, 0.064), vec3(0.2, 0.195, 0.185), fine), hit.mul(0.8)));
    // tape and the corners of bills: small pale pieces with torn edges, between hip and head; seldom two alike
    const bit = (w: number, h: number, k: number, many: number): N => { const q: N = vec2(around.div(w), y.div(h)), i: N = floor(q), f: N = fract(q).sub(0.5).abs(), id: N = hash(i.x.add(i.y.mul(57)).add(floor(a.mul(29)).mul(331).add(floor(b.mul(23)).mul(97))).add(k + 5000)); return step(id, many).mul(smoothstep(0.44, 0.38, max(f.x, f.y).add(fine.sub(0.5).mul(0.16)))); };
    const reach: N = smoothstep(0.95, 1.05, y).mul(smoothstep(2.05, 1.95, y)).mul(shaft).mul(near).toVar(), tape: N = bit(0.55, 0.035, 0, 0.1).mul(0.8).mul(reach).toVar(), rest: N = bit(0.7, 0.16, 700, 0.09).mul(smoothstep(0.35, 0.6, mid)).mul(0.75).mul(reach).toVar();
    c.assign(mix(c, vec3(0.3, 0.27, 0.2).mul(fine.mul(0.4).add(0.7)), tape)); c.assign(mix(c, vec3(0.33, 0.32, 0.29).mul(mid.mul(0.5).add(0.6)), rest));
    return vec4(c, max(max(rusty, bald), max(tape, rest)));
  })();
  const all: N = parts.toVar(); m.colorNode = all.xyz; m.roughnessNode = mix(float(0.58), float(0.92), all.w.clamp(0, 1)); return (material = m);
}
