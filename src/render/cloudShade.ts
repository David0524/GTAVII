/** Cloud shadows moving over the streets (weather, 2026-12-23): a slow pattern on the sun light's own colour, so everything the
 *  sun lights gets it (streets, walls, people, cars) with no pass and no texture. No clouds: one compare. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as THREE from 'three/webgpu';
import { Fn, If, cameraPosition, clamp, dot, float, max, min, mix, mx_noise_float, positionWorld, sin, smoothstep, vec2, vec3, vec4 } from 'three/tsl';
import { frameUniform } from './frameUniform';
import { flashLight } from './flash';
import { CLOUD_SHADE, type Clouds } from '../world/air';

/** how far the clouds have drifted (m): a rig may move it */
export const slide = frameUniform(new THREE.Vector2());
const light = frameUniform(new THREE.Color()), depth = frameUniform(0), edge = frameUniform(0), slant = frameUniform(new THREE.Vector2());
/** how wide an edge is in the pattern: a cumulus' passes in about three seconds, thin high cloud has hardly any */
const soft = frameUniform(0.16);
/** the pattern, about -1..1, patches 100 to 500 m across: folded sines, so that the CPU gets the same number as the GPU */
const cover = (px: any, py: any, s: (v: any) => any): any => {
  const cpu = typeof px === 'number', add = (...v: any[]): any => v.reduce((a, b) => (cpu ? a + b : a.add(b))), mul = (a: any, b: any): any => (cpu ? a * b : a.mul(b));
  const x = mul(px, 1 / 130), y = mul(py, 1 / 130);
  let wx: any = add(x, mul(s(add(mul(y, 0.53), 0.7)), 1.6), mul(s(add(mul(y, 1.31), mul(x, -0.45))), 0.7)), wy: any = add(y, mul(s(add(mul(x, 0.47), 2.1)), 1.5), mul(s(add(mul(x, 1.17), mul(y, 0.61), 1)), 0.8));
  if (!cpu) { wx = wx.toVar(); wy = wy.toVar(); }
  return add(mul(mul(s(wx), s(wy)), 0.5), mul(s(add(mul(wx, 0.61), mul(wy, 0.37), 1.9)), 0.28), mul(mul(s(add(mul(wx, 1.9), mul(wy, -0.8))), s(add(mul(wy, 2.3), mul(wx, 0.5), 0.6))), 0.2), mul(mul(s(add(mul(wx, 4.1), mul(wy, 1.3))), s(add(mul(wy, 4.7), mul(wx, -1.1)))), 0.09));
};
/** where the pattern passes `share` of the ground (its quantiles, measured) */
const edgeFor = (share: number) => 0.094 - (share - 0.38) * 0.92 - soft.value / 2;
const sunAt = frameUniform(new THREE.Vector3(0, 1, 0)), DECK = 900;
/** The clouds of this same pattern as they stand in the sky round the sun, seen from the camera along `d`: when the street goes dark, this is
 *  what slid over the sun. x how much of the sky behind they hide, y what light comes through, z how much sun disc is left, w their relief.
 *  They fade into the photographed sky some 25 degrees away from the sun. */
export const cloudAtSun = (d: any): any => Fn(() => {
  const out: any = vec4(0, 1, 1, 0.5).toVar(), near: any = smoothstep(0.9, 0.985, dot(d, sunAt as any)).mul(smoothstep(0.26, 0.42, (sunAt as any).y)).mul(smoothstep(0.06, 0.16, d.y)).toVar();
  If((depth as any).greaterThan(0.001).and(near.greaterThan(0.001)), () => {
    const g: any = cameraPosition.xz.add(d.xz.div(max(d.y, 0.06)).sub(slant as any).mul(DECK)).sub(vec2(slant as any).mul(cameraPosition.y)).add(slide as any).toVar();
    let ragged: any = float(0); ([[95, 0.45], [43, 0.28], [19, 0.16], [8.5, 0.09], [4, 0.05]] as const).forEach(([l, a], k) => { ragged = ragged.add((mx_noise_float as any)(g.div(l).add(k * 7.3)).mul(a)); });
    const f: any = ragged.toVar(), t: any = cover(g.x, g.y, sin).sub(edge as any).div(soft as any).toVar(), thick: any = max(t.add(f.mul(2.2)), 0).mul(min((depth as any).mul(1.15), 1)).mul(1.1).toVar();
    out.assign((vec4 as any)(float(1).sub(thick.mul(-2.2).exp()).mul(near), thick.mul(-1.6).exp(), max(t, 0).mul(-4).exp().mul(near).add(near.oneMinus()), clamp(f.mul(1.3).add(0.5), 0, 1)));
  });
  return out;
})();
/** 0..1 how much of the direct sun the clouds take over the block round the camera, averaged over some seconds: for the baked bounce */
export const blockShade = { value: 0 };
let whole = false;
/** Low has no sun shadows, and at 19:40 every street lay in gold to the curb. This is the height (m, world) up to which the houses keep the sun out of the street
 *  round the camera; far below the ground where they don't. ?streetshade=0 */
const roofShade = frameUniform(-1e3), STREET = typeof location === 'undefined' || !/[?&]streetshade=0/.test(location.search);
const heights = [1.5, 8, 16, 26, 40], spots = new Float64Array(8).fill(-1); let spot = 0, shadeT = 0, primed = 0;
/** Low, per frame: looks at one of eight places in the street ahead at a time. `blocked`: does a house stand between this point and the sun? */
export function updateStreetShade(cam: THREE.Camera, dir: THREE.Vector3, sun: number, groundAt: (x: number, z: number) => number, blocked: (x: number, y: number, z: number) => boolean, dt: number): void {
  if (!whole || !STREET) return;
  if (sun <= 0.02 || dir.y > 0.75) { spots.fill(-1); primed = 0; roofShade.value = -1e3; return; }
  shadeT -= dt; if (shadeT <= 0 || primed < 16) {
    shadeT = 0.1; const e = cam.matrixWorld.elements, l = Math.hypot(e[8], e[10]) || 1, fx = -e[8] / l, fz = -e[10] / l, i = spot = (spot + 1) % 8, along = [3, 12, 24, 40][i >> 1], side = i & 1 ? 5 : -5;
    const x = cam.position.x + fx * along - fz * side, z = cam.position.z + fz * along + fx * side, g = groundAt(x, z); let h = 60; for (const y of heights) if (!blocked(x, g + y, z)) { h = y === 1.5 ? -1 : y; break; }
    spots[i] = h; primed++;
  }
  // most of the street must lie in shade before all of it does: a street half in the sun stays as it was
  const shaded = [...spots].filter((h) => h > 0), share = Math.min(1, Math.max(0, (shaded.length / 8 - 0.5) / 0.35)), ground = groundAt(cam.position.x, cam.position.z);
  const want = share <= 0 ? -30 : -30 + (30 + shaded.reduce((a, b) => a + b, 0) / shaded.length) * share, now = roofShade.value as number;
  roofShade.value = now < -500 || primed < 16 ? ground + want : now + (ground + want - now) * Math.min(1, dt / 0.8);
}
/** call once, before anything is compiled. `perBlock` (Low): the whole street darkens as a cloud passes over it, all worked out here on the
 *  CPU, and the materials read one uniform as they did before there were clouds */
export function attachCloudShade(sun: THREE.DirectionalLight, perBlock = false): void {
  if (whole = perBlock) { (sun as any).colorNode = STREET ? vec3(light as any).mul(smoothstep((roofShade as any).sub(6), (roofShade as any).add(6), positionWorld.y)) : vec3(light as any); return; }
  (sun as any).colorNode = Fn(() => {
    const c: any = vec3(light as any).toVar();
    If(depth.greaterThan(0.001), () => {
      const P: any = positionWorld, q: any = P.xz.sub(vec2(slant as any).mul(P.y)).add(slide as any); // along the sun's rays, so a wall and its street agree
      const n: any = cover(q.x, q.y, sin);
      c.mulAssign(mix(float(1), float(1).sub(depth), smoothstep(edge as any, (edge as any).add(soft as any), n)));
    });
    return c.add(flashLight as any); // lightning borrows this light and its shadows
  })();
}
const nine = new Float64Array(9); let turn = 0;
let shown = 0, overEye = 0, over: Clouds = 'clear';
/** per frame, after Atmosphere.update(): `k` 0..1 how much of this sky is out (0 under overcast) */
export function updateCloudShade(sun: THREE.DirectionalLight, dir: THREE.Vector3, clouds: Clouds, k: number, dt: number, wind: THREE.Vector2, eye: THREE.Vector3): number {
  (light.value as THREE.Color).copy(sun.color).multiplyScalar(sun.intensity);
  if (clouds !== over) { if (shown > 0) k = 0; else over = clouds; } clouds = over; // one pattern goes before the next comes
  const s = CLOUD_SHADE[clouds]; shown += (s.depth * k - shown) * Math.min(1, dt / 4); if (shown < 1e-3) shown = 0;
  depth.value = dir.y > 0.05 ? shown : 0; soft.value = clouds === 'high' ? 0.7 : 0.16; edge.value = edgeFor(s.cover); sunAt.value.copy(dir);
  (slide.value as THREE.Vector2).x -= wind.x * dt * 9; (slide.value as THREE.Vector2).y -= wind.y * dt * 9; // aloft it blows ~9 m/s
  (slant.value as THREE.Vector2).set(dir.x, dir.z).divideScalar(Math.max(0.12, dir.y));
  // nine points round the eye for the block's mean: the middle one each frame, the others in turn
  const at = (i: number) => { const n = cover(eye.x + ((i % 3) - 1) * 45 + (slide.value as THREE.Vector2).x, eye.z + (Math.floor(i / 3) - 1) * 45 + (slide.value as THREE.Vector2).y, Math.sin), t = Math.min(1, Math.max(0, (n - edge.value) / soft.value)); return t * t * (3 - 2 * t); };
  let here = 0, sum = 0;
  if (depth.value > 0) { here = depth.value * (nine[4] = at(4)); turn = (turn + 1) % 9; if (turn !== 4) nine[turn] = at(turn); for (const v of nine) sum += (depth.value * v) / 9; }
  if (whole) { overEye += (here - overEye) * Math.min(1, dt / 1.5); const c = light.value as THREE.Color, l = flashLight.value as THREE.Color; c.multiplyScalar(1 - overEye); c.r += l.r; c.g += l.g; c.b += l.b; }
  blockShade.value += (sum - blockShade.value) * Math.min(1, dt / 8);
  return shown;
}
