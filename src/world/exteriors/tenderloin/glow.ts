/** What of this area's signs lights the street after dusk, for baked lighting: the fields of its GlowRect (tools/gi/scene.mts on claude/baked-light-74),
 *  strength on its scale (a lit shop window = 1). Shop windows and the Corwin's canopy are not here: their 'pavespill' quads already say it. */
import { SIGN } from './corwin';
export interface SignGlow { x: number; y: number; z: number; u: [number, number, number]; v: [number, number, number]; n: [number, number, number]; rgb: [number, number, number] }
/** the Corwin's blade, both faces, its two lit stretches (HOT and CO WIN). About a fifth of the face is tube or lit paint, and the circuit is dark a third of the time.
 *  `oy` is the front's base, heroBaseY of tl_corwin */
export function signGlows(oy: number): SignGlow[] {
  const x = -297.26 + SIGN.s, z = -675.09 + (SIGN.in + SIGN.out) / 2, hw = (SIGN.out - SIGN.in) / 2, H = SIGN.y1 - SIGN.y0, k = 0.2 * 0.7, rgb: SignGlow['rgb'] = [0.95 * k, 0.12 * k, 0.065 * k];
  return [[0.76, 0.98], [0.02, 0.5]].flatMap(([a, b]) => [1, -1].map((e): SignGlow => ({ x: x + e * 0.18, y: oy + SIGN.y0 + (H * (a + b)) / 2, z, u: [0, 0, hw], v: [0, (H * (b - a)) / 2, 0], n: [e, 0, 0], rgb })));
}
