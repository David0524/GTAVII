/**
 * People indoors take the room's light: every lit material a person wears (skin, clothes, hair, hats, what they hold) reads it from the
 * drawn object (roomLight.ts), and this gives each person near the camera a sample of the room they stand in, five times a second, eased.
 */
import * as THREE from 'three/webgpu';
import { float } from 'three/tsl';
import { easeRoom, newRoomLight, outdoors, roomIndirect, roomKey, type PersonLight, type RoomLight } from './roomLight';
import { roomHere, updateRoomVolume, type RoomRound } from './roomVolume';
type N = any;
/** For Low, where people in dim rooms are nearly black; off until its cost is measured (main.ts sets it before any material is made; ?roomlight). */
export const ROOM_PEOPLE = { on: false };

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
  const q = m as N; if (!ROOM_PEOPLE.on || q.userData.roomLit) return m; q.userData.roomLit = true; const make = q.setupLightingModel.bind(q);
  q.setupLightingModel = (...a: N[]) => { const L = make(...a); if (!L?.direct || !L.indirect) return L; const direct = L.direct.bind(L), indirect = L.indirect.bind(L), here = roomHere(), out = float(1).sub(here.weight);
    L.direct = (d: N, b: N) => direct({ ...d, lightColor: d.lightColor.mul(out) }, b);
    L.indirect = (b: N) => { const c = b.context, f = here.light.mul(here.weight); c.irradiance?.assign(c.irradiance.mul(out).add(f.mul(Math.PI))); c.iblIrradiance?.assign(c.iblIrradiance.mul(out)); c.radiance?.assign(c.radiance.mul(out).add(f)); return indirect(b); };
    return L; };
  return m;
}

/** ?roomball: a gray ball (18% albedo) by each near person's head, in the same light: is the face lit as the room is? */
const BALL = typeof location !== 'undefined' && location.search.includes('roomball');
function ball(light: RoomLight): THREE.Mesh { const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.9, metalness: 0 }); m.color.setRGB(0.18, 0.18, 0.18); roomLit(m); const b = new THREE.Mesh(new THREE.SphereGeometry(0.075, 32, 20), m); b.name = 'room_ball'; b.userData.room = light; return b; }

interface Someone { /** where the light is read: the head joint (cutscene bodies, the player, sitters alike); 1.15 m up without one */ head: THREE.Object3D | null; ball?: THREE.Mesh; root: THREE.Object3D; light: RoomLight; meshes: THREE.Mesh[]; next: number; want: PersonLight | null; seen: boolean }
export class RoomPeople {
  /** who speaks in a talk of play, and what is done to the room's light on him (engine/talkLight liftSpeaker) */ speaker: { of: THREE.Object3D; lift(l: PersonLight): void } | null = null;
  readonly stats = { people: 0, indoors: 0, wrapped: 0 }; private all = new Map<THREE.Object3D, Someone>(); private scan = 0; private p = new THREE.Vector3(); private h = new THREE.Vector3(); private c2 = new THREE.Vector3(); private c = new THREE.Vector3();
  constructor(private scene: THREE.Scene, private lightAt: (x: number, y: number, z: number, out: PersonLight) => boolean, private blank: () => PersonLight, /** the room round a point, for the batched crowd */ private roomRound?: (x: number, y: number, z: number) => RoomRound | null) {}
  private isOf(o: THREE.Object3D | null, root: THREE.Object3D) { for (; o; o = o.parent) if (o === root) return true; return false; }
  update(camera: THREE.Camera, dt: number, now: number) {
    camera.getWorldPosition(this.c); updateRoomVolume(this.roomRound?.(this.c.x, this.c.y, this.c.z) ?? null, now, this.blank);
    if (now >= this.scan) { this.scan = now + 0.5; for (const s of this.all.values()) s.meshes.length = 0;
      this.scene.traverseVisible((o) => { if (!(o as THREE.SkinnedMesh).isSkinnedMesh) return; let r: THREE.Object3D = o; while (r.parent && r.parent !== this.scene && !/^(crowd|people|cast|peds)/i.test(r.parent.name)) r = r.parent;
        if (r.getWorldPosition(this.p).distanceToSquared(this.c) > 900) return; let s = this.all.get(r); if (!s) this.all.set(r, s = { head: (o as THREE.SkinnedMesh).skeleton?.bones.find((q) => q.name === 'head') ?? null, root: r, light: newRoomLight(), meshes: [], next: 0, want: null, seen: false });
        if (!s.meshes.length) s.head = (o as THREE.SkinnedMesh).skeleton?.bones.find((q) => q.name === 'head') ?? null;   // (a change of clothes brings new joints)
        if (!s.meshes.length) r.traverse((m) => { if (typeof m.userData.melanin === 'number') s!.light.melanin = m.userData.melanin; if (!(m as THREE.Mesh).isMesh) return; s!.meshes.push(m as THREE.Mesh); m.userData.room = s!.light; for (const mat of [(m as THREE.Mesh).material].flat()) if (roomLit(mat)) this.stats.wrapped++; }); });
      for (const [r, s] of this.all) if (!s.meshes.length) { s.ball?.removeFromParent(); this.all.delete(r); } }
    let inn = 0;
    for (const s of this.all.values()) { const jump = s.root.getWorldPosition(this.p).distanceToSquared((s as N).at ??= this.p.clone()) > 4; (s as N).at.copy(this.p);
      if (now >= s.next || jump) { s.next = now + 0.2; const l = (s.want ??= this.blank()); const h = s.head?.parent ? s.head.getWorldPosition(this.h) : this.h.copy(this.p).setY(this.p.y + 1.15); if (!this.lightAt(h.x, h.y + (s.head ? 0.08 : 0), h.z, l)) s.want = null; else if (this.speaker && this.isOf(this.speaker.of, s.root)) this.speaker.lift(l);
        if (BALL) { if (!s.ball) this.scene.add(s.ball = ball(s.light)); s.ball.position.set(h.x, h.y + 0.12, h.z); this.c2.copy(this.c).sub(s.ball.position).setY(0).normalize(); s.ball.position.x += this.c2.z * 0.24; s.ball.position.z -= this.c2.x * 0.24; } }
      easeRoom(s.light, s.want, dt, !s.seen || jump); s.seen = true; if (s.want) inn++; }
    this.stats.people = this.all.size; this.stats.indoors = inn;
  }
}
