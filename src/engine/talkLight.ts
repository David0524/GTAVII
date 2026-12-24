/**
 * Light on the face of who speaks in a talk of play. The films light faces with the engine's idle flash lights (cinematics/faceLight.ts); a talk in play had
 * what the street gave it, and at night that was nothing: Earl Poole at 42nd & Seventh and Lonnie on Eighth were a dark shape with a subtitle (M9).
 * The same pair, softer: it is still that corner, at that hour. Moving a light that is already there costs nothing; there is never a new one.
 */
import type * as THREE from 'three/webgpu';
import { faceLights, keyAngle, REACH, skinOf, strongestSource, type Face, type Source } from '../cinematics/faceLight';
import type { Shot } from './talkShot';

type Joints = { jointWorld?(n: string, out?: THREE.Vector3): THREE.Vector3; appearance?: { skin?: { tone?: string } } };
/** stops under a film's face light */
export const TALK_EV = -0.7;
/** where his eyes are and which way they look, level; null: a body without eyes */
export function faceOf(ch: Joints): Face | null {
  if (!ch.jointWorld) return null; const at = (n: string) => { const v = ch.jointWorld!(n); return [v.x, v.y, v.z] as [number, number, number]; };
  const h = at('Head'), l = at('eye_l'), r = at('eye_r'), eye: [number, number, number] = [(l[0] + r[0]) / 2, (l[1] + r[1]) / 2, (l[2] + r[2]) / 2], x = -(r[2] - l[2]), z = r[0] - l[0], L = Math.hypot(x, z); if (!(L > 1e-3)) return null;
  const s = x * (eye[0] - h[0]) + z * (eye[2] - h[2]) < 0 ? -1 : 1; return { eye, fwd: [(s * x) / L, (s * z) / L], skin: skinOf(ch.appearance?.skin?.tone) };
}
export function createTalkLight() {
  let shot: Shot | null = null, src: Source | null = null, az: { az: number; el: number } | null = null, t = 0;
  return {
    /** each frame, after the lights' owner has set them. `now`: the shot of the talk, null when there is none */
    update(dt: number, now: Shot | null, who: Joints | null, lights: readonly THREE.PointLight[], scene: THREE.Object3D, exposure: number): boolean {
      if (!now || !who || lights.length === 0) { shot = null; t = 0; return false; }
      const f = faceOf(who); if (!f) return false; const lens: [number, number, number] = [now.eye.x, now.eye.y, now.eye.z];
      if (shot !== now || !az) { shot = now; src = strongestSource(scene, f.eye, lights); az = keyAngle(f, lens, src?.at ?? null); } // chosen once a shot: a lamp doesn't walk with him
      t = Math.min(1, t + dt / 0.35); const lit = faceLights([f], lens, az, src?.colour ?? [1, 0.93, 0.84], exposure, TALK_EV); // it comes up with the first shot, not in one frame
      [lit.key, lit.fill].forEach((q, i) => { const l = lights[i]; if (!l) return; l.position.set(...q.at); l.color.setRGB(...q.colour); l.intensity = q.candela * t; l.distance = REACH; l.decay = 2; });
      return true;
    },
  };
}
