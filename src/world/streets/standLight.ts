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
/** how strong the tubes are a meter below: by day set against the shade of a street, after dusk against the street lamps */
const DAY = 0.085, NIGHT = 0.26, TUBE: [number, number, number] = [1, 0.95, 0.8], WARM: [number, number, number] = [1, 0.72, 0.42];

export const standOpen = (minutes: N): N => step(OPEN[0], minutes).mul(step(minutes, OPEN[1]));
/** what a white sheet there gives back, for `emissiveNode` times the piece's color */
export function standLight(minutes: N, lightsOn: N): N {
  const P: N = positionGeometry, n: N = attribute('normal', 'vec3'), k: N = mix(float(DAY), float(NIGHT), lightsOn);
  const from = (x: number, y: number, z: number): N => { const d: N = vec3(x, y, z).sub(P), l2: N = max(dot(d, d), 0.04); return clamp(dot(n, d).div(l2.sqrt()).mul(0.8).add(0.2), 0, 1).div(l2); }; // a tube is long and the roof throws light back: soft
  const tube: N = from(-TUBES.half, TUBES.y, TUBES.z).add(from(0, TUBES.y, TUBES.z)).add(from(TUBES.half, TUBES.y, TUBES.z)).div(3), bulb: N = from(BULB.x, BULB.y, BULB.z);
  const under: N = smoothstep(LIP.y, LIP.y - 0.12, P.y).mul(smoothstep(LIP.z + 0.02, LIP.z - 0.05, P.z)).mul(0.82); // only what the sidewalk sends back up
  return vec3(...TUBE).mul(tube).add(vec3(...WARM).mul(bulb).mul(0.35)).mul(k).mul(float(1).sub(under)).mul(standOpen(minutes));
}
/** how bright the tubes and the bulb themselves look */
export const lampFace = (minutes: N, lightsOn: N): N => vec3(1, 0.93, 0.78).mul(mix(float(1.1), float(2.6), lightsOn)).mul(standOpen(minutes));
