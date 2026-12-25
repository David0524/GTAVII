/**
 * Light on the face of who speaks in a talk of play. The films light faces with the engine's idle flash lights (cinematics/faceLight.ts); a talk in play had
 * what the street gave it, and at night that was nothing: Earl Poole at 42nd & Seventh and Lonnie on Eighth were a dark shape with a subtitle (M9).
 * The same pair, softer: it is still that corner, at that hour. Moving a light that is already there costs nothing; there is never a new one.
 * No light without a source one can see (oversight, 25 Dec): in the street it comes from the lamp, sign or sun that does most for this face, and where there is none
 * there is none. In a room people take the room's own light and no lamp of the scene (characters/render/roomPeople.ts): there its main light, from where it really
 * comes, does more for who speaks (`liftSpeaker`).
 */
import type * as THREE from 'three/webgpu';
import { faceLights, faceTarget, keyAngle, REACH, skinOf, strongestSource, type Face, type Source } from '../cinematics/faceLight';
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
interface Room { fillUp: number[]; fillDown: number[]; key: number[] }
/** a room's main light on him, as a source: where its light really comes from (people without the room's own light, characters/render/roomPeople.ts: Delphine in Rita's bar was a black shape, M27). Null: no light there */
export function roomSource(l: { key: ArrayLike<number>; dir: ArrayLike<number> }, eye: readonly number[]): Source | null {
  const p = Math.max(l.key[0], l.key[1], l.key[2]); if (!(p > 1e-4)) return null;
  return { at: [eye[0] + l.dir[0] * 3, eye[1] + l.dir[1] * 3, eye[2] + l.dir[2] * 3], colour: [l.key[0] / p, l.key[1] / p, l.key[2] / p], power: p };
}
const lum = (c: ArrayLike<number>) => 0.21 * c[0] + 0.72 * c[1] + 0.07 * c[2];
/** a room's light on who speaks: as much more of its main light, and half of that of the soft one, as his face lacks; at most `max` times */
export function liftSpeaker(l: Room, skin: number, exposure: number, max = 2.6): number {
  const s = Math.min(0.6, Math.max(0.03, skin)), shows = (lum(l.key) * 0.7 + (lum(l.fillUp) + lum(l.fillDown)) / 2) * s * exposure, g = Math.min(max, Math.max(1, (faceTarget(skin) * 2 ** TALK_EV) / Math.max(1e-4, shows)));
  for (let i = 0; i < 3; i++) { l.key[i] *= g; l.fillUp[i] *= (1 + g) / 2; l.fillDown[i] *= (1 + g) / 2; } return g;
}
export function createTalkLight() {
  let shot: Shot | null = null, src: Source | null = null, az: { az: number; el: number } | null = null, t = 0;
  return {
    /** each frame, after the lights' owner has set them. `now`: the shot of the talk, null when there is none */
    update(dt: number, now: Shot | null, who: Joints | null, lights: readonly THREE.PointLight[], scene: THREE.Object3D, exposure: number, /** indoors: the light of the room where his eyes are */ room: ((eye: [number, number, number]) => Source | null) | null = null): boolean {
      if (!now || !who || lights.length === 0) { shot = null; t = 0; return false; }
      const f = faceOf(who); if (!f) return false; const lens: [number, number, number] = [now.eye.x, now.eye.y, now.eye.z];
      if (shot !== now || !az) { shot = now; src = room ? room(f.eye) : strongestSource(scene, f.eye, lights); az = keyAngle(f, lens, src?.at ?? null); t = src ? t : 0; } if (!src) return false; // chosen once a shot: a lamp doesn't walk with him
      t = Math.min(1, t + dt / 0.35); const lit = faceLights([f], lens, az, src?.colour ?? [1, 0.93, 0.84], exposure, TALK_EV); // it comes up with the first shot, not in one frame
      [lit.key, lit.fill].forEach((q, i) => { const l = lights[i]; if (!l) return; l.position.set(...q.at); l.color.setRGB(...q.colour); l.intensity = q.candela * t; l.distance = REACH; l.decay = 2; });
      return true;
    },
  };
}
