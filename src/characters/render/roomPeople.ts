/**
 * People indoors take the room's light: every lit material a person wears (skin, clothes, hair, hats, what they hold) reads it from the
 * drawn object (roomLight.ts), and this gives each person near the camera a sample of the room they stand in, five times a second, eased.
 */
import * as THREE from 'three/webgpu';
import { float } from 'three/tsl';
import { easeRoom, newRoomLight, outdoors, roomIndirect, roomKey, type PersonLight, type RoomLight } from './roomLight';
import { roomHere, updateRoomVolume, type RoomRound } from './roomVolume';
type N = any;
export const ROOM_PEOPLE = typeof location !== 'undefined' && location.search.includes('roomlight');

/** Make a lit node material take the room's light. Call before its first draw (later costs a compile). */
export function roomLit(m: THREE.Material): boolean {
  const q = m as N; if (q.userData.roomLit || typeof q.setupLightingModel !== 'function' || !q.lights) return false; q.userData.roomLit = true;
  const make = q.setupLightingModel.bind(q);
  q.setupLightingModel = (...a: N[]) => { const L = make(...a); if (!L?.direct || !L.indirect) return L; const direct = L.direct.bind(L), indirect = L.indirect.bind(L);
    L.direct = (d: N, b: N) => direct({ ...d, lightColor: outdoors(d.lightColor) }, b);
    L.indirect = (b: N) => { roomIndirect(b); direct({ ...roomKey(), reflectedLight: b.context.reflectedLight }, b); return indirect(b); };
    return L; };
  q.needsUpdate = true; return true;
}

/** The same for materials that draw many people at once: the light of the camera's room where each pixel stands (roomVolume.ts) */
export function roomLitCrowd<M extends THREE.Material>(m: M): M {
  const q = m as N; if (!ROOM_PEOPLE || q.userData.roomLit) return m; q.userData.roomLit = true; const make = q.setupLightingModel.bind(q);
  q.setupLightingModel = (...a: N[]) => { const L = make(...a); if (!L?.direct || !L.indirect) return L; const direct = L.direct.bind(L), indirect = L.indirect.bind(L), here = roomHere(), out = float(1).sub(here.weight);
    L.direct = (d: N, b: N) => direct({ ...d, lightColor: d.lightColor.mul(out) }, b);
    L.indirect = (b: N) => { const c = b.context, f = here.light.mul(here.weight); c.irradiance?.assign(c.irradiance.mul(out).add(f.mul(Math.PI))); c.iblIrradiance?.assign(c.iblIrradiance.mul(out)); c.radiance?.assign(c.radiance.mul(out).add(f)); return indirect(b); };
    return L; };
  return m;
}

interface Someone { root: THREE.Object3D; light: RoomLight; meshes: THREE.Mesh[]; next: number; want: PersonLight | null; seen: boolean }
export class RoomPeople {
  readonly stats = { people: 0, indoors: 0, wrapped: 0 }; private all = new Map<THREE.Object3D, Someone>(); private scan = 0; private p = new THREE.Vector3(); private c = new THREE.Vector3();
  constructor(private scene: THREE.Scene, private lightAt: (x: number, y: number, z: number, out: PersonLight) => boolean, private blank: () => PersonLight, /** the room round a point, for the batched crowd */ private roomRound?: (x: number, y: number, z: number) => RoomRound | null) {}
  update(camera: THREE.Camera, dt: number, now: number) {
    camera.getWorldPosition(this.c); updateRoomVolume(this.roomRound?.(this.c.x, this.c.y, this.c.z) ?? null, now, this.blank);
    if (now >= this.scan) { this.scan = now + 0.5; for (const s of this.all.values()) s.meshes.length = 0;
      this.scene.traverseVisible((o) => { if (!(o as THREE.SkinnedMesh).isSkinnedMesh) return; let r: THREE.Object3D = o; while (r.parent && r.parent !== this.scene && !/^(crowd|people|cast|peds)/i.test(r.parent.name)) r = r.parent;
        if (r.getWorldPosition(this.p).distanceToSquared(this.c) > 900) return; let s = this.all.get(r); if (!s) this.all.set(r, s = { root: r, light: newRoomLight(), meshes: [], next: 0, want: null, seen: false });
        if (!s.meshes.length) r.traverse((m) => { if (!(m as THREE.Mesh).isMesh) return; s!.meshes.push(m as THREE.Mesh); m.userData.room = s!.light; for (const mat of [(m as THREE.Mesh).material].flat()) if (roomLit(mat)) this.stats.wrapped++; }); });
      for (const [r, s] of this.all) if (!s.meshes.length) this.all.delete(r); }
    let inn = 0;
    for (const s of this.all.values()) { const jump = s.root.getWorldPosition(this.p).distanceToSquared((s as N).at ??= this.p.clone()) > 4; (s as N).at.copy(this.p);
      if (now >= s.next || jump) { s.next = now + 0.2; const l = (s.want ??= this.blank()); if (!this.lightAt(this.p.x, this.p.y + 1.15, this.p.z, l)) s.want = null; }
      easeRoom(s.light, s.want, dt, !s.seen || jump); s.seen = true; if (s.want) inn++; }
    this.stats.people = this.all.size; this.stats.indoors = inn;
  }
}
