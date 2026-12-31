/**
 * Rain on walls and trees (weather, 2026-12-23): wraps a finished node material, so its owner's shader stays as it is.
 *   walls   the splash zone up to about 2 m, the tops of sills and ledges, thin runs down the front, a little everywhere;
 *           dry under an awning. Masonry drinks water and darkens, glaze and paint only shine.
 *   bark    darker all over, darkest in the runs   ·   leaves  a little darker
 * Only ever darker and smoother: no tint, no draw, no texture. Dry: one compare.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import type * as THREE from 'three/webgpu';
import { Fn, If, abs, cameraPosition, float, max, mix, mx_noise_float, normalWorldGeometry, output, positionWorld, smoothstep, step, vec3, vec4 } from 'three/tsl';
import { frameUniform } from './frameUniform';
import { canopyAt } from './RainShelter';
import { wetMapAt, wetU } from './wetness';
import { FILM_MASK } from './WetReflections';

/** `drink`: colour multiplier when soaked; `gloss`: how much smoother (roughness taken off) */
export interface Soak { drink: number; gloss: number; /** false: no runs (a shell whose windows share the material) */ runs?: boolean; /** the material's glow is its own albedo lit by lamps, so it darkens too */ glow?: boolean }

/** exteriors' kit materials that take water; the rest (glass, neon, lettering, metal) stay as they are */
export const WALLS: Record<string, Soak> = {
  brick: { drink: 0.46, gloss: 0.22 }, brick_soot: { drink: 0.48, gloss: 0.22 }, brownstone: { drink: 0.45, gloss: 0.2 }, stone: { drink: 0.55, gloss: 0.18 },
  limestone: { drink: 0.55, gloss: 0.15 }, limestone_smooth: { drink: 0.55, gloss: 0.18 }, esbstone: { drink: 0.55, gloss: 0.18 }, marble: { drink: 0.62, gloss: 0.24 }, terracotta: { drink: 0.55, gloss: 0.18 }, terracotta_buff: { drink: 0.93, gloss: 0.3 },
  brick_paint: { drink: 0.8, gloss: 0.2 }, slate: { drink: 0.6, gloss: 0.35 }, shopfront: { drink: 0.9, gloss: 0.25 }, awning: { drink: 0.6, gloss: 0.15 },
};

/** Low: rain darkens walls, trunks and leaves evenly, by one number a material worked out here. Set before any material is made; ?wetlite=0|1 */
export const evenRain = { on: false };
const even: { u: { value: number }; drink: number; share: number }[] = [];
export const evenSoak = (drink: number, share: number): any => { const u = frameUniform(1); even.push({ u: u as never, drink, share }); return u; };
let evenAt = 0;
/** per frame */
export function updateWetSurfaces(wet: number) {
  const t = Math.min(1, Math.max(0, wet / 0.6)), k = t * t * (3 - 2 * t); if (k === evenAt) return; evenAt = k;
  for (const e of even) e.u.value = 1 - (1 - e.drink) * k * e.share;
}
/** how wet a point on a wall is, 0..1 */
const wallWater = (runs: boolean): any => Fn(() => {
  const k: any = float(0).toVar();
  If(wetU.wet.greaterThan(0.001), () => {
    const P: any = positionWorld, n: any = normalWorldGeometry /* not the bumped one: every grain of rough stone would count as a ledge */, d: any = P.xz.sub(cameraPosition.xz).length(), near: any = smoothstep(110, 80, d);
    const ground: any = wetMapAt(P.xz.add(n.xz.mul(1.2))).g.add(wetU.baseY), h: any = P.y.sub(ground), along: any = P.x.mul(abs(n.z)).add(P.z.mul(abs(n.x)));
    const patchy: any = mx_noise_float(vec3(along.mul(0.9), P.y.mul(0.6), 3.1));
    const splash: any = smoothstep(2.6, 0.9, h.add(patchy.mul(1.3))).mul(step(-1, h)), top: any = smoothstep(0.45, 0.8, n.y);
    const damp: any = float(0.1).add(patchy.mul(0.12)).toVar();
    if (runs) damp.assign(max(damp, smoothstep(0.05, 0.3, mx_noise_float(vec3(along.mul(3.4), P.y.mul(0.14), 9.1))).mul(smoothstep(-0.25, 0.15, mx_noise_float(vec3(along.mul(0.5), P.y.mul(0.12), 5.7))))));
    const covered: any = step(P.y.add(0.4), canopyAt(P.xz.add(n.xz.mul(0.5)))).mul(step(n.y, 0.5));
    k.assign(max(max(splash, top), damp).mul(smoothstep(0, 0.6, wetU.wet)).mul(near).mul(float(1).sub(covered.mul(0.85))));
  });
  return k;
})();

function soakEvenly(m: THREE.MeshStandardNodeMaterial, o: Soak, share: number) {
  const M = m as any, dark = evenSoak(o.drink, share);
  if (M.colorNode) M.colorNode = vec3(M.colorNode.rgb ?? M.colorNode).mul(dark);
  if (o.glow && M.emissiveNode) M.emissiveNode = vec3(M.emissiveNode).mul(dark);
  m.needsUpdate = true; return m;
}
function soak(m: THREE.MeshStandardNodeMaterial, k: any, o: Soak) {
  const M = m as any, dark: any = mix(float(1), float(o.drink), k);
  if (M.colorNode) M.colorNode = vec3(M.colorNode.rgb ?? M.colorNode).mul(dark);
  if (M.roughnessNode) M.roughnessNode = max(float(M.roughnessNode).sub(k.mul(o.gloss)), 0.08);
  if (o.glow && M.emissiveNode) M.emissiveNode = vec3(M.emissiveNode).mul(dark);
  m.needsUpdate = true;
  return m;
}
export const wetWall = <M extends THREE.Material>(m: M, o: Soak): M => evenRain.on ? soakEvenly(m as unknown as THREE.MeshStandardNodeMaterial, o, 0.4) as unknown as M : soak(m as unknown as THREE.MeshStandardNodeMaterial, wallWater(o.runs !== false).toVar(), o) as unknown as M;

/** level ground outside the street's own material (park paths, lawn). `mirror` 0..1: how much of the reflection pass it takes
 *  (render/WetReflections.ts); 0 for grass. Call before a fill that is built from colorNode */
export function wetFloor<M extends THREE.Material>(m: M, o: { drink: number; gloss: number; mirror?: number; /** 0..1: where the film lies thin */ film?: any; /** 0..1: standing water */ pool?: any }): M {
  if (evenRain.on) return soakEvenly(m as unknown as THREE.MeshStandardNodeMaterial, o, 1) as unknown as M;
  const n: any = mx_noise_float(vec3(positionWorld.x.mul(0.9), positionWorld.z.mul(0.9), 2.2)), k: any = smoothstep(0, 0.6, float(wetU.wet).add(n.mul(0.15).mul(step(0.001, wetU.wet)))).toVar();
  if (o.mirror) {
    let mask: any = k.mul(o.mirror * FILM_MASK).mul(n.mul(0.6).add(0.7)); if (o.film) mask = mask.mul(o.film); if (o.pool) mask = max(mask, o.pool);
    (m as any).outputNode = vec4((output as any).rgb, float(1).sub(mask.mul(wetU.ssr)));
  }
  return soak(m as unknown as THREE.MeshStandardNodeMaterial, k, { drink: o.drink, gloss: o.gloss }) as unknown as M;
}
/** trunks and limbs: rain runs down the furrows (call before lamp light is added, or pass glow) */
export function wetBark<M extends THREE.Material>(m: M, glow = false): M {
  if (evenRain.on) return soakEvenly(m as unknown as THREE.MeshStandardNodeMaterial, { drink: 0.5, gloss: 0, glow }, 0.75) as unknown as M;
  const k: any = Fn(() => {
    const w: any = float(0).toVar();
    If(wetU.wet.greaterThan(0.001), () => { const P: any = positionWorld; w.assign(smoothstep(0, 0.6, wetU.wet).mul(smoothstep(-0.5, 0.3, mx_noise_float(vec3(P.x.mul(7), P.y.mul(0.7), P.z.mul(7)))).mul(0.5).add(0.5))); });
    return w;
  })().toVar();
  return soak(m as unknown as THREE.MeshStandardNodeMaterial, k, { drink: 0.5, gloss: 0.3, glow }) as unknown as M;
}
/** leaves shed water: a little darker. (Vegetation's leaves are Lambert, which has no shine to give; a sheen is theirs to add) */
export function wetLeaves<M extends THREE.Material>(m: M): M {
  if (evenRain.on) return soakEvenly(m as unknown as THREE.MeshStandardNodeMaterial, { drink: 0.8, gloss: 0 }, 1) as unknown as M;
  return soak(m as unknown as THREE.MeshStandardNodeMaterial, smoothstep(0, 0.5, wetU.wet), { drink: 0.8, gloss: 0.3 }) as unknown as M;
}
