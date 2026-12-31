/** Headlights as real lights on everything lit, every car's within a hundred meters: see beamGrid.ts. In place of three's four spotlights and of the pools painted on the road */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as THREE from 'three/webgpu';
import { attributeArray, cameraPosition, vec3, wgslFn } from 'three/tsl';
import { frameUniform } from '../frameUniform';
import type { LightCandidate } from '../../vehicles/lighting';
import { BEAM_MOST, BEAM_SIZE, carAhead, fillBeams, type Beam } from './beamGrid';
import { BEAMS_LIT } from './beamWgsl';
import { LUX } from './shopLight';

type N = any;
const lit = wgslFn(BEAMS_LIT);
let live: CarBeams | null = null;
export const hasCarBeams = () => live !== null;
export const beamIrradiance = (P: N, n: N): N => (live ? live.at(P, n) : vec3(0));
export class CarBeams {
  private data = new Float32Array(BEAM_SIZE); private buffer: N = (attributeArray as N)(this.data, 'vec4'); private grid: N = frameUniform(new THREE.Vector4(0, 0, 0, 0));
  /** warm, a tungsten sealed beam; takes its measured color together with all other lights (STEP2.md, colors) */ color: N = frameUniform(new THREE.Color(1, 0.8, 0.52));
  /** false: three's spots and the painted pools, for a comparison in one page */ enabled = true;
  readonly stats = { beams: 0, crowded: 0 };
  constructor() { live = this; }
  at(P: N, n: N): N { return (this.color as N).mul((lit as N)({ B: this.buffer.toReadOnly(), P, n, grid: this.grid, eye: cameraPosition })); }
  /** `night`: 0..1, how far car lamps count beside the daylight; `cars`: what stands in a beam's way */
  update(cands: readonly LightCandidate[], cam: THREE.Vector3, night: number, cars: readonly { x: number; z: number; long: number; wide: number }[]) {
    const beams: Beam[] = []; if (this.enabled && night > 0) for (const c of cands) { if (!c.head || beams.length >= BEAM_MOST) continue; const { pos, target } = c.head, x = target.x - pos.x, z = target.z - pos.z, l = Math.hypot(x, z) || 1; beams.push({ x: pos.x, y: pos.y, z: pos.z, dx: x / l, dz: z / l, lean: /* aimed by lowBeam itself; what is left is the car's own pitch */ (target.y - pos.y + 0.45) / l, half: 0.62 }); }
    const r = fillBeams(beams, beams.map((b) => carAhead(b, cars)), cam.x, cam.z, this.data); this.buffer.value.needsUpdate = true; this.stats.beams = r.used; this.stats.crowded = r.crowded; this.grid.value.set(r.ox, r.oz, beams.length ? night / LUX : 0, 0);
  }
}
