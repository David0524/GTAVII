/**
 * Real lamp spots (streetlight round 2, 2026-12-09). The analytic lamp field (lampLight.ts) lights the world's own
 * materials only; actors, cars, dropped items and anything else on stock materials get no lamp light from it. So a
 * small fixed budget of real SpotLights sits on the street lamps nearest the camera (low 0, medium 4, high 6,
 * ultra 8), with no shadows, which keeps the light count and every shader stable.
 *
 * No double lighting: each slot's lamp is crossfaded OUT of the field (lampUniforms.excl*) by exactly the amount
 * its spot fades IN, so the street under it keeps the same brightness while the player and peds start catching it.
 * The spot copies the field's lamp: same head, tint, nadir intensity, 20 m reach and dusk-wave switch-on, with the
 * cone tipped a little out along the arm (the field's roadway throw).
 */
import * as THREE from 'three/webgpu';
import { LAMP_RANGE, SPOT_ANGLE, SPOT_DROP, SPOT_TILT, type Lamp } from '../world/lampField';
import { positionWorld, normalWorld, uniform } from 'three/tsl';
import { MERCURY_RGB, SODIUM_RGB, lampUniforms } from './lampLight';
import { lampSeen, type LampShadows } from './own/lampShadows';

export const LAMP_SPOT_BUDGET = { low: 0, medium: 4, high: 6, ultra: 8 } as const;
export const LAMP_SPOT_MAX = 8;

export interface SpotSlot { id: number; fade: number }

/** the `n` lamps nearest (x, z) within `maxD` metres, nearest first (a plain scan: ~2k lamps, a few times a second) */
export function nearestLamps(lamps: Lamp[], x: number, z: number, n: number, maxD = 45): number[] {
  const best: { i: number; d: number }[] = [];
  const m2 = maxD * maxD;
  for (let i = 0; i < lamps.length; i++) {
    const dx = lamps[i].x - x, dz = lamps[i].z - z, d = dx * dx + dz * dz;
    if (d > m2) continue;
    if (best.length < n) { best.push({ i, d }); best.sort((a, b) => a.d - b.d); }
    else if (d < best[n - 1].d) { best[n - 1] = { i, d }; best.sort((a, b) => a.d - b.d); }
  }
  return best.map((b) => b.i);
}

/**
 * Advance the slots toward `want` (lamp ids). A slot whose lamp is still wanted fades in; any other fades out, and
 * only once it is dark does it take a wanted lamp nobody holds. So no lamp ever pops on an actor or on the street.
 */
export function stepSlots(slots: SpotSlot[], want: number[], dt: number, rate = 3) {
  const held = new Set(slots.filter((s) => s.id >= 0).map((s) => s.id));
  const free = want.filter((id) => !held.has(id));
  for (const s of slots) {
    if (s.id >= 0 && want.includes(s.id)) { s.fade = Math.min(1, s.fade + rate * dt); continue; }
    s.fade = Math.max(0, s.fade - rate * dt);
    if (s.fade === 0) s.id = free.shift() ?? -1;
  }
}

const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export class LampSpots {
  readonly object = new THREE.Group();
  private spots: THREE.SpotLight[] = [];
  private slots: SpotSlot[] = [];
  private pick = 0;

  /** each spot's own share of the lamp maps: its lamp's head and map (own/lampShadows.ts) */
  private heads: { at: { value: THREE.Vector3 }; code: { value: number } }[] = [];

  constructor(scene: THREE.Object3D, private lamps: Lamp[], budget: number, private shadows: LampShadows | null = null) {
    this.object.name = 'lamp-spots';
    for (let i = 0; i < Math.min(budget, LAMP_SPOT_MAX); i++) {
      // angle 1.2 rad, penumbra 1: smoothstep(cos 69°, 1, cosθ), a little wider than the field's 0.05 + 0.95·cos²θ so walls just outside the pool keep light when a spot takes over
      const s = new THREE.SpotLight(0xffffff, 0, LAMP_RANGE, SPOT_ANGLE, 1, 2);
      s.castShadow = !!shadows;
      if (shadows) { // not three's shadow for a spot (a map and a texture each) but the lamp's own map, which the street uses too
        const at = uniform(new THREE.Vector3()), code = uniform(0); this.heads.push({ at, code });
        (s.shadow as unknown as { shadowNode: unknown }).shadowNode = lampSeen(code, positionWorld.sub(at), normalWorld);
      }
      this.object.add(s, s.target);
      this.spots.push(s);
      this.slots.push({ id: -1, fade: 0 });
    }
    scene.add(this.object);
  }

  get budget() { return this.spots.length; }
  /** for the debug handle: which lamps hold a real spot, and how far faded in */
  get state() { return this.slots.map((s) => ({ ...s })); }

  update(dt: number, cam: THREE.Vector3, lightsOn: number) {
    const ids = lampUniforms.exclId, fades = lampUniforms.exclFade;
    if (!this.spots.length) return;
    if ((this.pick -= dt) <= 0 || dt === 0) {
      this.pick = 0.25;
      this.want = lightsOn > 0 ? nearestLamps(this.lamps, cam.x, cam.z, this.spots.length) : [];
    }
    stepSlots(this.slots, this.want, dt);
    this.slots.forEach((slot, k) => {
      const s = this.spots[k], v = k < 4 ? ids[0].value : ids[1].value, f = k < 4 ? fades[0].value : fades[1].value, c = k % 4;
      const l = slot.id >= 0 ? this.lamps[slot.id] : null;
      v.setComponent(c, l ? slot.id : -1);
      f.setComponent(c, l ? slot.fade : 0);
      if (!l) { s.intensity = 0; return; } // never toggle visible: that changes the light count and recompiles
      const on = smooth(l.jitter * 0.35, l.jitter * 0.35 + 0.08, lightsOn);
      s.color.copy(l.kind ? SODIUM_RGB : MERCURY_RGB);
      s.intensity = lampUniforms.intensity.value * on * slot.fade;
      s.position.set(l.x, l.y, l.z);
      if (this.shadows) { this.heads[k].at.value.set(l.x, l.y, l.z); this.heads[k].code.value = this.shadows.codeOf(slot.id); }
      s.target.position.set(l.x + l.ax * SPOT_TILT, l.y - SPOT_DROP, l.z + l.az * SPOT_TILT); // (it was height 0 over the sea: on low ground the cones leaned, below it they pointed up)
      s.target.updateMatrixWorld();
    });
  }
  private want: number[] = [];
}
