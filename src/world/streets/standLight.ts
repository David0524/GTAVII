/**
 * The newsstand's own light: a fixture with two fluorescent tubes under the front of its roof and the seller's bulb, burning from opening to closing, all day
 * as the real ones did. No light in the scene: each of the stand's materials works out what reaches it, by distance and angle in the stand's own measures
 * (every piece of it is built round the stand's middle), and adds it to its glow. Pieces that hang or stand in it say so by the uv (`IN_LIGHT` added to u).
 */
import { attribute, clamp, dot, float, max, mix, positionGeometry, smoothstep, step, vec3 } from 'three/tsl';

import { BULB, IN_LIGHT, LIP, OPEN, TUBES } from './standLamp';
export { IN_LIGHT };

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
/** By day from real output: two 40 W tubes of 2,800 lumens, a seventh lost to age and dirt, 70% of the rest sent down by the enamel: 3,300 lm, 1,060 cd straight below.
 *  The game's noon sun is 6.6 units on level ground for about 90,000 lux, so 13,600 lux a unit; over pi, because this multiplies a color, not an irradiance: 0.025.
 *  A 100 W bulb in its tin shade gives about 0.35 of that. After dark the game's street lamps are drawn far stronger against the sun than real ones, so there is no such sum: NIGHT is set by the picture */
const DAY = 0.025, NIGHT = 0.3, TUBE: [number, number, number] = [1, 0.95, 0.8], WARM: [number, number, number] = [1, 0.72, 0.42];

export const standOpen = (minutes: N): N => step(OPEN[0], minutes).mul(step(minutes, OPEN[1]));
/** what a white sheet there gives back, for `emissiveNode` times the piece's color */
export function standLight(minutes: N, lightsOn: N): N {
  const P: N = positionGeometry, n: N = attribute('normal', 'vec3'), k: N = mix(float(DAY), float(NIGHT), lightsOn);
  const from = (x: number, y: number, z: number, size = 0.04): N => { const d: N = vec3(x, y, z).sub(P), l2: N = max(dot(d, d).add(size - 0.04), 0.04); return clamp(dot(n, d).div(l2.sqrt()).mul(0.8).add(0.2), 0, 1).div(l2); }; // a tube is long and the roof throws light back: soft
  const tube: N = from(-TUBES.half, TUBES.y, TUBES.z).add(from(0, TUBES.y, TUBES.z)).add(from(TUBES.half, TUBES.y, TUBES.z)).div(3), bulb: N = from(BULB.x, BULB.y, BULB.z, 0.3); // the shade is as wide as a hand: a cover beside it is lit, not burned out
  const under: N = smoothstep(LIP.y, LIP.y - 0.12, P.y).mul(smoothstep(LIP.z + 0.02, LIP.z - 0.05, P.z)).mul(0.7); // only what the sidewalk sends back up
  return vec3(...TUBE).mul(tube).add(vec3(...WARM).mul(bulb).mul(0.75)).mul(k).mul(float(1).sub(under)).mul(standOpen(minutes));
}
/** how bright the tubes and the bulb themselves look; `share` below a half: an opal box with a tube inside (the phone stalls' signs), that much of the tube's face, lit all night */
export const lampFace = (minutes: N, lightsOn: N, share: N): N => vec3(1, 0.93, 0.78).mul(mix(float(0.6) /* 8,000 cd/m2, a tube's own face */, float(2.6), lightsOn)).mul(share).mul(mix(float(1), standOpen(minutes), step(0.5, share)));
