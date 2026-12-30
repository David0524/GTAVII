/**
 * The light of the room the camera is in, for everybody drawn in batches (the crowd's baked and far people, all of Low): a small 3D texture
 * over the room, read where the pixel stands. People near the camera have a light of their own with a direction (roomPeople.ts).
 */
import * as THREE from 'three/webgpu';
import { float, normalWorld, positionWorld, smoothstep, texture3D, uniform, vec4 } from 'three/tsl';
import type { PersonLight } from './roomLight';
type N = any;
export interface RoomRound { key: string; box: readonly number[]; inv: THREE.Matrix4; light(x: number, y: number, z: number, out: PersonLight): void }
const NX = 16, NY = 6, NZ = 16, data = new Uint16Array(NX * NY * NZ * 4), half = THREE.DataUtils.toHalfFloat;
const tex = new THREE.Data3DTexture(data, NX, NY, NZ); tex.type = THREE.HalfFloatType; tex.format = THREE.RGBAFormat; tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.colorSpace = THREE.NoColorSpace; tex.name = 'crowd.roomLight'; tex.needsUpdate = true;
const inv = uniform(new THREE.Matrix4()) as N, lo = uniform(new THREE.Vector3()) as N, size = uniform(new THREE.Vector3(1, 1, 1)) as N, on = uniform(0) as N;
/** 1 inside the room, 0 out of it, and the soft light on a surface there (rgb: the walls' unit) */
export function roomHere(): { weight: N; light: N } {
  const q = inv.mul(vec4(positionWorld as N, 1)).xyz.sub(lo).div(size), side = (v: N): N => smoothstep(-0.02, 0, v).mul(smoothstep(1.02, 1, v)), t = (texture3D as N)(tex, q.clamp(0.5 / NX, 1 - 0.5 / NX));
  return { weight: side(q.x).mul(side(q.y)).mul(side(q.z)).mul(on), light: t.rgb.mul(float(1).add(t.a.mul((normalWorld as N).y))) };
}
let key = '', next = 0;
export function updateRoomVolume(room: RoomRound | null, now: number, blank: () => PersonLight) {
  if (!room) { on.value = 0; key = ''; return; }
  if (room.key === key && now < next) return; key = room.key; next = now + 0.5;   // a new room at once, lamps and daylight twice a second
  const b = room.box, o = blank(); inv.value.copy(room.inv); lo.value.set(b[0], b[1], b[2]); size.value.set(b[3] - b[0], b[4] - b[1], b[5] - b[2]); on.value = 1;
  for (let k = 0, i = 0; k < NZ; k++) for (let j = 0; j < NY; j++) for (let h = 0; h < NX; h++, i += 4) {
    room.light(b[0] + ((h + 0.5) / NX) * (b[3] - b[0]), b[1] + ((j + 0.5) / NY) * (b[4] - b[1]), b[2] + ((k + 0.5) / NZ) * (b[5] - b[2]), o); let up = 0, dn = 0;
    for (let c = 0; c < 3; c++) { data[i + c] = half((o.fillUp[c] + o.fillDown[c]) / 2 + o.key[c] / 4); up += o.fillUp[c] + o.key[c] * Math.max(0, o.dir[1]); dn += o.fillDown[c] + o.key[c] * Math.max(0, -o.dir[1]); }
    data[i + 3] = half(up + dn > 1e-5 ? (0.8 * (up - dn)) / (up + dn) : 0); }
  tex.needsUpdate = true;
}
