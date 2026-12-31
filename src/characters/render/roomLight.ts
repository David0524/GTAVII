/**
 * A room's own light on a person (agreed with interiors, 24 Dec: Interiors.lightAt, src/interiors/runtime/peopleLight.ts on their branch):
 * soft light from above and from below, one key with a direction, in the walls' unit (a white matte surface shows the value). Indoors
 * it takes the place of the sun, the sky fill and the street lamps, by `weight`; outdoors (0) nothing changes. The values are read
 * from the drawn object (userData.room), so nobody needs a shader of their own and walking through a door compiles nothing.
 */
import * as THREE from 'three/webgpu';
import { cameraViewMatrix, float, mix, normalView, normalWorld, uniform, vec4 } from 'three/tsl';
export interface PersonLight { fillUp: ArrayLike<number>; fillDown: ArrayLike<number>; key: ArrayLike<number>; dir: ArrayLike<number> }
export interface RoomLight { weight: number; up: THREE.Vector3; down: THREE.Vector3; key: THREE.Vector3; dir: THREE.Vector3; /** soft light from the camera's side, the bounce card a cameraman sets up: a face turned from the lamp still reads */ front: THREE.Vector3; /** 0 pale to 1 deep skin: the card stands nearer to dark skin */ melanin: number }
/** how strong the card is: share of the room's own light round the person. A scene is lit for its faces, play less so (main.ts) */
export const FRONT = { play: 0.14, scene: 0.3, now: 0.14 };
export const newRoomLight = (): RoomLight => ({ weight: 0, front: new THREE.Vector3(), melanin: 0, up: new THREE.Vector3(), down: new THREE.Vector3(), key: new THREE.Vector3(), dir: new THREE.Vector3(0, 1, 0) });
type N = any;
const room = (o: any): RoomLight | undefined => o?.object?.userData?.room, v3 = (k: 'up' | 'down' | 'key' | 'dir' | 'front', d: THREE.Vector3) => (uniform(new THREE.Vector3()) as N).onObjectUpdate((f: any) => room(f)?.[k] ?? d), ZERO = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
export const roomU: { weight: N; up: N; down: N; key: N; dir: N; front: N } = { front: v3('front', ZERO), weight: (uniform(0) as N).onObjectUpdate((f: any) => room(f)?.weight ?? 0), up: v3('up', ZERO), down: v3('down', ZERO), key: v3('key', ZERO), dir: v3('dir', UP) };
/** in a lighting model's direct(): the scene's own lights leave as the room's comes in */
export const outdoors = (lightColor: N): N => lightColor.mul(float(1).sub(roomU.weight));
/** first thing in indirect(): the sky's fill and reflections give way to the room's soft light */
export function roomIndirect(builder: any) {
  const c = builder.context, w = roomU.weight, fill = mix(roomU.down, roomU.up, (normalWorld as N).y.mul(0.5).add(0.5)).add(roomU.front.mul((normalView as N).z.max(0))), out = float(1).sub(w);
  c.irradiance?.assign(c.irradiance.mul(out).add(fill.mul(w).mul(Math.PI))); c.iblIrradiance?.assign(c.iblIrradiance.mul(out)); c.radiance?.assign(c.radiance.mul(out).add(fill.mul(w)));
}
/** the key as one more light for direct(), unshadowed: view-space direction and colour (x pi: our unit is what a white wall shows) */
export const roomKey = () => ({ lightDirection: (cameraViewMatrix as N).mul(vec4(roomU.dir, 0)).xyz.normalize(), lightColor: roomU.key.mul(roomU.weight).mul(Math.PI) });
/** eases a person's light toward a sample (0.2 s), or takes it at once: a cut, a teleport, a first sight. null: outdoors */
export function easeRoom(r: RoomLight, s: PersonLight | null, dt: number, snap = false) {
  const k = snap ? 1 : 1 - Math.exp(-Math.max(0, dt) / 0.2), first = r.weight < 0.001; r.weight += ((s ? 1 : 0) - r.weight) * k; if (!s) return;
  const q = first ? 1 : k, to = (v: THREE.Vector3, a: ArrayLike<number>) => { v.x += (a[0] - v.x) * q; v.y += (a[1] - v.y) * q; v.z += (a[2] - v.z) * q; };
  to(r.up, s.fillUp); to(r.down, s.fillDown); to(r.key, s.key); to(r.dir, s.dir); { const f = FRONT.now * (1 + 1.6 * r.melanin); r.front.set(((s.fillUp[0] + s.fillDown[0]) / 2 + s.key[0] * 0.7) * f, ((s.fillUp[1] + s.fillDown[1]) / 2 + s.key[1] * 0.7) * f, ((s.fillUp[2] + s.fillDown[2]) / 2 + s.key[2] * 0.7) * f); }
  if (r.dir.lengthSq() < 1e-6) r.dir.set(0, 1, 0); r.dir.normalize();
}
