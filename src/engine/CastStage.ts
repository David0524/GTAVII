/**
 * The people of a mission's scenes: brought before the player gets there, in the seat the room has for them or standing
 * round the spot, facing whom they should, and gone only when he is out of sight of them.
 *  - Indoors they wait for the room to be built, then take the slot named for them; without one they stand by the
 *    street door, or by the player when the room has none (an upstairs floor).
 *  - Outdoors they stand on a sidewalk: raised ground at kerb height, open sky above, nobody's wall in the way, and not in a mailbox or a
 *    lamp post (streetSpot.ts). Who is to lean has a wall at his back; with none near he stands.
 * Bodies go through CastBodies, so they can be hurt and photographed.
 */
import { RECEIVER } from './onTheLine';
import * as THREE from 'three/webgpu';
import type { CastBody, CastHandle } from './CastBodies';
import { halfCircle, LIT, type StagePerson } from '../mission/staging';
import type { StreetSpots } from './streetSpot';
import type { Talker } from './talkShot';

type V3 = { x: number; y: number; z: number };
const eyeL = new THREE.Vector3(), eyeR = new THREE.Vector3();
/** where a body's eyes are now, above the place it stands on */
export function talkerOf(ch: { object: THREE.Object3D; jointWorld?(n: string, out?: THREE.Vector3): THREE.Vector3 }, yaw?: number): Talker {
  const o = ch.object.position; if (!ch.jointWorld) return { x: o.x, y: o.y, z: o.z, head: 1.6, yaw }; const l = ch.jointWorld('eye_l', eyeL), r = ch.jointWorld('eye_r', eyeR), y = (l.y + r.y) / 2;
  return { x: (l.x + r.x) / 2, y: o.y, z: (l.z + r.z) / 2, head: y - o.y > 0.2 && y - o.y < 2.2 ? y - o.y : 1.6, yaw, /* (his left is where his left eye is) */ now: Math.atan2(r.z - l.z, l.x - r.x) };
}
/** how high his eyes are over the floor he is on, now: next to nothing for one who lies on it, and he hides nobody then */
export function eyesOver(ch: { object: THREE.Object3D; jointWorld?(n: string, out?: THREE.Vector3): THREE.Vector3 }): number { const y = ch.jointWorld ? ch.jointWorld('eye_l', eyeL).y - ch.object.position.y : 1.6; return y > -0.5 && y < 2.2 ? Math.max(0.1, y) : 1.6; }
export interface StageBody extends CastBody { update(dt: number): void; dispose(): void; act(name: string): void; stopAct?(name: string): void; attachProp?(id: string | null, bone?: string, offset?: readonly number[], rot?: readonly number[]): unknown; /** what he carries of his own (a handbag), seen or not */ setCarried?(visible: boolean): void; lookAt(p: THREE.Vector3 | null): void; setSeat(m: THREE.Matrix4 | null, o?: { hip?: boolean; clip?: string }): void; /** a body keeps its own heading and writes it over object.rotation at every update: the way he faces goes in here */ setLocomotion(s: { velocity: [number, number, number]; grounded: boolean; heading: number; mode: 'walk' }): void; teleport(x: number, y: number, z: number, yaw?: number): void }
export interface StageSlot { role: string; x: number; y: number; z: number; yaw: number; pose?: string; seat?: number; /** inside a kiosk whose solid part covers it */ booth?: boolean }
export interface CastStageDeps {
  /** the character factory is up */
  ready(): boolean;
  spawn(who: string, signal: AbortSignal): Promise<StageBody>;
  bind(who: string, ch: CastBody): CastHandle;
  /** the room's places, [] while it isn't built */
  slots(room: string, cell?: string): StageSlot[];
  /** a clear floor point in a cell of the room's building; null: not built, or no such cell */
  cellSpot?(room: string, cell: string, near?: V3): V3 | null;
  streetDoors(room: string): V3[];
  /** the street door of a story room within `m` of a place out on the sidewalk: where one stands in its opening, and which way out is */
  storyDoor?(x: number, z: number, m: number): (V3 & { yaw: number }) | null;
  inside(room: string): boolean;
  /** the payphone on the street nearest to a point, within 30 m */
  phone?(x: number, z: number): { x: number; z: number } | null;
  /** a fight of the story is on: who stands about in the scene gets down */
  fight?(): boolean;
  /** he is there as a fighter by now: his standing copy goes */
  fights?(who: string): boolean;
  /** a point is in a built room, not out on the street before its open door */
  indoors?(x: number, y: number, z: number): boolean;
  /** nothing of a house over that place: false inside one, built or not */
  sky?(q: { x: number; y: number; z: number }): boolean;
  /** nothing solid between two points a person could stand at */
  clear(a: V3, b: V3): boolean;
  player(): V3;
  /** the lead has sat down with them: his eyes are lower (Ma talked over Teddy's head, M7) */
  sits?(): boolean;
  /** the first solid thing straight down from y0: its height, or null */
  ground(x: number, z: number, y0: number): number | null;
  /** terrain height: the roadway */
  road(x: number, z: number): number;
  /** what stands on the sidewalk */
  street?: StreetSpots;
  /** the parks' benches, and every lamp out of doors */
  benches?(): readonly { x: number; z: number }[];
  lamps?(): readonly { x: number; z: number }[]; /** the street lights are on */ dark?(): boolean;
  /** the middle of a street crossing */
  crossing?(x: number, z: number): boolean;
  /** the car seat he has been given (main's seatInCar), in the world; null: none */
  seat?(who: string): { at: THREE.Matrix4; clip: string } | null;
}
/** outdoors: brought when the player is this near; gone when he is this far from them */
const NEAR = 150, FAR = 45;
/** 'on the corner' of a crossing is this far from its middle: a few steps down the block, not among those who wait for the light (Augie was not to be found there) */
const OFF_CORNER = 22;
/** a sidewalk is this much above the roadway (m) */
const KERB: [number, number] = [0.08, 0.4];
const POSE: Record<string, string> = { lean: 'lean_wall', crouch: 'cower', sit: 'sit', fold_arms: 'fold_arms', phone: 'phone' };

interface Actor { /** his body for the next scene, on its way: he is seen until then */ until?: Actor; /** on his way out of a scene that is over */ walk?: { t: number; yaw: number; off: number }; who: string; person: StagePerson; ch: StageBody | null; cast: CastHandle | null; ac: AbortController | null; at: (V3 & { yaw: number; seat?: number; /** his back to a wall: he keeps the way he faces */ wall?: boolean; /** at the wheel, or beside it */ car?: boolean; /** at a payphone, its receiver in the hand */ phone?: boolean; /** in a booth, a kiosk */ booth?: boolean }) | null; ending: boolean; scene: Scene; /** down with his arms over his head */ ducks?: boolean; /** the way he has been told to face */ yaw?: number; /** on his way round to face the player */ turning?: boolean }
interface Scene { at: { x: number; z: number }; /** when it first found no sidewalk by the place */ far?: number; room: string | null; /** the very room in the building */ cell?: string; /** where one of them was in the scene before: he comes from there (Mr. Hollis from his bed to his door) */ from?: V3; actors: Actor[] }

/** the nearest open sidewalk to (x, z), out to 26 m; null when there is none loaded */
/** `from`: no nearer than this, and then the one nearest to `to` at that distance */
export function sidewalkNear(d: Pick<CastStageDeps, 'ground' | 'road' | 'indoors'>, x: number, z: number, from = 0, to?: { x: number; z: number }): { x: number; y: number; z: number } | null {
  if (from) for (let r = from; r <= from + 8; r += 2) { let best: { x: number; y: number; z: number } | null = null, bd = 1e9; for (let k = 0; k < 48; k++) { const a = (k / 48) * Math.PI * 2, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r, road = d.road(px, pz), y = d.ground(px, pz, road + 40), e = to ? Math.hypot(px - to.x, pz - to.z) : k; if (y !== null && y - road >= KERB[0] && y - road <= KERB[1] && e < bd) { bd = e; best = { x: px, y, z: pz }; } } if (best) return best; }
  for (let r = 0; r <= 26; r += 2) for (let k = 0; k < (r ? 16 : 1); k++) {
    const a = (k / 16) * Math.PI * 2, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r, road = d.road(px, pz), y = d.ground(px, pz, road + 40);
    if (y !== null && y - road >= KERB[0] && y - road <= KERB[1]) return { x: px, y, z: pz };
  }
  return null;
}

/** the street lamps within `r` m of the place, nearest first */
export function lampsNear(lamps: readonly { x: number; z: number }[], at: { x: number; z: number }, r = 26): { x: number; z: number }[] {
  return lamps.map((l) => ({ l, d: Math.hypot(l.x - at.x, l.z - at.z) })).filter((q) => q.d < r).sort((a, b) => a.d - b.d).map((q) => q.l);
}

/**
 * Where somebody stands to talk under a street lamp at night (look critic): 2 to 4 m from under it, not straight below, for that blackens the eyes, and so that
 * it lights his face from the front and one side, 30 to 60 degrees off the way he looks at `from`, who comes to him. `on`: the sidewalk there, or null.
 */
export function underLamp<T extends { x: number; z: number }>(lamp: { x: number; z: number }, from: { x: number; z: number }, on: (x: number, z: number) => T | null): T | null {
  let best: T | null = null, top = Infinity;
  for (const r of [2, 2.6, 3.2, 3.8]) for (let k = 0; k < 16; k++) {
    const q = on(lamp.x + Math.sin(k * Math.PI / 8) * r, lamp.z + Math.cos(k * Math.PI / 8) * r); if (!q) continue;
    const off = Math.abs(Math.atan2(Math.sin(Math.atan2(from.x - q.x, from.z - q.z) - Math.atan2(lamp.x - q.x, lamp.z - q.z)), Math.cos(Math.atan2(from.x - q.x, from.z - q.z) - Math.atan2(lamp.x - q.x, lamp.z - q.z)))) * 180 / Math.PI;
    const bad = Math.max(0, 30 - off, off - 60) + r * 0.5; if (bad < top) { top = bad; best = q; }
  }
  return best && top < 40 ? best : null;
}
/** a place he is tied to by content: the lamp does not draw him away from it */
export const TIED = /\b(sedan|door|doors|doorway|shop|store|stoop|booth|desk|bench|stool|counter|platform|dock|marquee|entrance|payphone|telephone|banner|crowd|player|in (his|her) way|(beside|against) (his|her|a|the) \w+)\b/i;

/** the bench a scene is told to be at ('beside a west terrace bench'): one near the place and, first of all, near a lamp, so that he is seen at night */
export function benchNear(benches: readonly { x: number; z: number }[], lamps: readonly { x: number; z: number }[], at: { x: number; z: number }, r = 36): { x: number; z: number; lamp: { x: number; z: number } | null } | null {
  let best: { x: number; z: number; lamp: { x: number; z: number } | null } | null = null, bc = 1e9;
  for (const b of benches) { const d = Math.hypot(b.x - at.x, b.z - at.z); if (d > r) continue; let lamp: { x: number; z: number } | null = null, ld = 20; for (const l of lamps) { const q = Math.hypot(l.x - b.x, l.z - b.z); if (q < ld) { ld = q; lamp = l; } } const c = d + ld * 2; if (c < bc) { bc = c; best = { x: b.x, z: b.z, lamp }; } }
  return best;
}

/** `n` places round `c` with nothing between, the roomiest first; where there are too few, the nearest one is shared out */
export function openSpots(c: V3, n: number, clear: (q: V3) => boolean): V3[] {
  const out: V3[] = [];
  for (const r of [2.6, 1.9, 1.3]) for (let k = 0; k < 16 && out.length < n; k++) {
    const a = (k / 16) * Math.PI * 2, q = { x: c.x + Math.sin(a) * r, y: c.y, z: c.z + Math.cos(a) * r };
    if (out.every((o) => Math.hypot(o.x - q.x, o.z - q.z) > 0.9) && clear(q)) out.push(q);
  }
  while (out.length < n) out.push({ x: c.x + 0.9 * (out.length + 1), y: c.y, z: c.z });
  return out;
}

/**
 * Places for people standing about in a room: on its bare floor, not in a chair or behind a wall, clear of the street door and of each
 * other, near `c` (somebody seated there, else the door) and nearest first. Fewer than `n` when the room has no more.
 */
export function roomSpots(d: Pick<CastStageDeps, 'ground' | 'clear'>, c: V3, door: V3 | null, slots: { x: number; y: number; z: number }[], n: number, seated: boolean, rings = seated ? [1.4, 1.8, 2.3, 2.9, 3.6] : [2.6, 3.3, 4, 4.8, 5.6]): V3[] {
  const out: V3[] = [], flat = (x: number, z: number) => { const y = d.ground(x, z, c.y + 1.2); return y !== null && Math.abs(y - c.y) < 0.12; }, eye = { ...c, y: c.y + 0.5 };
  for (const r of rings) for (let k = 0; k < 16 && out.length < n; k++) {
    const a = (k / 16) * Math.PI * 2, q = { x: c.x + Math.sin(a) * r, y: c.y, z: c.z + Math.cos(a) * r };
    if (door && Math.hypot(q.x - door.x, q.z - door.z) < 2.4) continue;
    if (out.some((o) => Math.hypot(o.x - q.x, o.z - q.z) < 1) || slots.some((o) => Math.abs(o.y - q.y) < 1.5 && Math.hypot(o.x - q.x, o.z - q.z) < 0.8)) continue;
    if (flat(q.x, q.z) && flat(q.x + 0.3, q.z) && flat(q.x - 0.3, q.z) && flat(q.x, q.z + 0.3) && flat(q.x, q.z - 0.3) && d.clear(eye, q)) out.push(q);
  }
  return out;
}

/** by the window of a shop, in staging's words */
export const AT_WINDOW = /\bat the window\b/i;
/** on the guests' side of a bar: a slot's yaw looks over it. Its stools are taken for as wide as they are */
export function beforeBar(d: Pick<CastStageDeps, 'ground' | 'clear'>, keep: V3 & { yaw: number }, slots: { x: number; y: number; z: number }[], n: number): V3[] {
  const fx = Math.sin(keep.yaw), fz = Math.cos(keep.yaw), out = (m: number) => ({ x: keep.x + fx * m, y: keep.y, z: keep.z + fz * m });
  return roomSpots(d, out(2.4), null, slots, n * 4, true, [0, 0.6, 1.1, 1.6, 2.2, 2.8]).filter((q) => (q.x - keep.x) * fx + (q.z - keep.z) * fz > 1.6).slice(0, n);
}

/** One man holding up a room: open floor 3 to 6 m from the player and in his sight, as near the desk (or counter, or till) as there is; behind a
 *  pillar or in a corner a little nearer to him, before he gets none (then he stood in the Corwin's counter, and no blow reached him). */
export function holdUpSpot(d: Pick<CastStageDeps, 'ground' | 'clear'>, /** the camera can show somebody there: a place that is not half behind a pillar comes first */ seen: ((q: V3) => boolean) | null, pl: V3, door: V3 | null, slots: StageSlot[]): V3 | null {
  const desk = slots.filter((s) => Math.abs(s.y - pl.y) < 1.5 && /desk|counter|clerk|cashier|bartender|shopkeeper/.test(s.role)).sort((a, b) => Math.hypot(a.x - pl.x, a.z - pl.z) - Math.hypot(b.x - pl.x, b.z - pl.z))[0]; if (!desk) return null;
  for (const ask of seen ? [seen, null] : [null]) for (const [rings, most, byDoor] of [[[3, 3.8, 4.6, 5.4, 6.2], 5, door], [[3, 3.8, 4.6, 5.4, 6.2], 9, door], [[2.6, 2.2, 1.9], 9, door], [[3.8, 3, 2.6, 2.2, 1.9], 12, null]] as [number[], number, V3 | null][]) {
    let best: V3 | null = null, bd = most;
    for (const r of rings) for (const q of roomSpots(d, pl, byDoor, slots, 16, false, [r])) { const e = Math.hypot(q.x - desk.x, q.z - desk.z); if (e < bd && (!ask || ask(q))) { bd = e; best = q; } }
    if (best) return best;
  }
  return null;
}

export function createCastStage(d0: CastStageDeps) {
  const d = d0;
  const actors = new Set<Actor>();
  /** the place named for him, else the one with his name on it; never one that somebody of the scene has already (both ladies had one lobby seat) */
  const slotFor = (p: StagePerson, slots: StageSlot[], taken: ReadonlySet<StageSlot>) => {
    const name = p.who.replace(/^(char|npc)\./, ''), free = slots.filter((s) => !taken.has(s));
    // his place for just this scene: 'marcus_service_door' for "at the gray service door" (he sat in his chair in the back room, a wall between him and her: M6)
    const said = new Set((p.spot ?? '').toLowerCase().split(/[^a-z]+/)), own = free.find((s) => { const w = s.role.split('_'); return w.length > 1 && name.split('_').includes(w[0]) && w.slice(1).every((q) => said.has(q)); });
    return free.find((s) => s.role === p.slot) ?? own ?? free.find((s) => s.role === name) ?? free.find((s) => s.role.length > 3 && name.split('_').includes(s.role)) ?? null; // 'bondsman' is the place of char.bondsman_rizzo
  };
  /** him in that place: on its chair if he is to sit, whether or not the room says it is one; beside the furniture if he is to stand */
  const into = (a: Actor, q: StageSlot, slots: StageSlot[]): NonNullable<Actor['at']> => {
    const y = d.ground(q.x, q.z, q.y + 1.7), h = y === null ? 0 : y - q.y, sits = q.pose === 'sit' || a.person.pose === 'sit', at = { x: q.x, y: q.y, z: q.z, yaw: q.yaw };
    if (q.booth) return { ...at, booth: true };
    if (sits && (q.seat !== undefined || (h > 0.25 && h < 0.65))) return { ...at, seat: q.seat ?? h };
    if (h <= 0.15) return at;
    const by = roomSpots(d, q, null, slots.filter((s) => s !== q), 1, true, [0.5, 0.7, 0.9, 1.2, 1.6])[0]; return by ? { ...at, ...by } : at;
  };

  /** him into the car seat he has, if he has one */
  const inCar = (a: Actor) => { const q = d.seat?.(a.who); if (!q) return false; const e = q.at.elements; a.at = { x: e[12], y: e[13], z: e[14], yaw: Math.atan2(e[8], e[10]), car: true }; a.ch?.setSeat(q.at, { hip: true, clip: q.clip }); return true; };
  /** places for a scene's people; null: not yet (the room isn't built, the street isn't loaded) */
  const place = (s: Scene): boolean => {
    const pl = d0.player();
    // a room's people stand in it: through its open door the pavement is as flat and as clear (Miss Moore showed Nick her shop from the sidewalk, M17;
    // Bernard planned the burglary from outside the Corwin's door, M21)
    // people of a room stay inside, and a scene of the street stays out of the shops: their floors lie as high as a sidewalk (M18: Brannock 'at the dock' sat in the beauty parlor next door)
    const d = d0.indoors ? { ...d0, ground: (x: number, z: number, y0: number) => { const y = d0.ground(x, z, y0); return y !== null && d0.indoors!(x, y + 0.2, z) === !!s.room ? y : null; } } : d0;
    if (s.room) {
      // (nobody of it was here before: from the place in the house that has his name. After Retry Mr. Hollis stood in the middle of the corridor, before the elevator, and nobody got past him: M2)
      if (s.cell && !s.from) for (const a of s.actors) { const parts = a.who.replace(/^(char|npc)\./, '').split('_'), q = d.slots(s.room).find((q) => q.role.length > 3 && parts.includes(q.role.split('_')[0])); if (q) { s.from = { x: q.x, y: q.y, z: q.z }; break; } }
      const spot = s.cell ? d.cellSpot?.(s.room, s.cell, s.from) ?? null : null, slots = d.slots(s.room, spot ? s.cell : undefined), rest: Actor[] = [], here = d.inside(s.room); if (!slots.length && !here) return false;
      // the room the step names isn't built yet (Retry brings him back from the hospital): not beside the player instead. Mr. Hollis was put next to Teddy inside 1112, the scene
      // wanted Teddy in the corridor, and the marker led him to a man behind a wall (M2 o4c). A house without such a room: after 8 s as before
      if (s.cell && !spot && d.cellSpot && performance.now() - (s.far ??= performance.now()) < 8000) return false;
      const taken = new Set(slots.filter((q) => [...actors].some((a) => a.scene !== s && a.at && Math.abs(a.at.y - q.y) < 1 && Math.hypot(a.at.x - q.x, a.at.z - q.z) < 0.35)));
      for (const a of s.actors) { const q = slotFor(a.person, slots, taken); if (q) { taken.add(q); a.at = into(a, q, slots); } else rest.push(a); }
      // 'at the table', with no place of his own: a free chair of the room, nearest to the others
      for (const a of [...rest]) if (a.person.pose === 'sit') {
        const by = s.actors.find((b) => b.at)?.at ?? spot, q = slots.filter((c) => c.pose === 'sit' && !taken.has(c)).sort((u, v) => (by ? Math.hypot(u.x - by.x, u.z - by.z) - Math.hypot(v.x - by.x, v.z - by.z) : 0))[0];
        if (q && (!by || (Math.hypot(q.x - by.x, q.z - by.z) < 4 && Math.abs(q.y - by.y) < 1))) { taken.add(q); a.at = into(a, q, slots); rest.splice(rest.indexOf(a), 1); }
      }
      if (!rest.length) return true;
      if (spot) { // in the room the step names, on its bare floor
        const by = s.actors.find((a) => a.at)?.at, c = by ?? spot, open = roomSpots(d, c, null, slots, rest.length, true, by ? undefined : [0, 0.6, 1.1, 1.6, 2.2, 3, 4]), old = halfCircle(spot, spot, rest.length, 0.9); rest.forEach((a, i) => { a.at = { ...(open[i] ?? old[i]), y: c.y, yaw: 0 }; }); return true;
      }
      // with whoever is there already (Mr. Feld waits in his loft, and his nephew and Carmen stood nine floors below at the street door), else on the
      // storey where the room's own places are, else by the door
      const mate = s.actors.find((a) => a.at)?.at ?? [...actors].find((a) => a.scene.room === s.room && a.at && !a.ending && !s.actors.includes(a))?.at;
      const own = slots.filter((q) => !/^(resident_stoop|sunbather|sleeper|vehicle_)/.test(q.role)).sort((a, b) => a.y - b.y), street = d.streetDoors(s.room)[0], mid = own[own.length >> 1], up = !mate && street && mid && Math.abs(mid.y - street.y) > 2.5 ? mid : null;
      const door = mate && street && Math.abs(mate.y - street.y) > 2.5 ? undefined : up ? undefined : street, seated = mate ?? up; if (!seated && !door && !here) return false;
      const c = seated ?? door ?? pl, from = door ?? pl, spots = halfCircle(c, from, rest.length, seated ? 1.4 : 2.6).map((q) => (d.ground(q.x, q.z, c.y + 1.2) === null ? c : q));
      // 'at the window': by the street, not between the lead and the one she came to (M11: Lonnie hid Tina at her own table)
      if (door && mate) for (const a of rest.filter((x) => AT_WINDOW.test(x.person.spot ?? ''))) { const q = roomSpots(d, door, door, slots, 12, false).filter((w) => Math.hypot(w.x - mate.x, w.z - mate.z) > 3)[0]; if (q) { a.at = { ...q, yaw: 0 }; rest.splice(rest.indexOf(a), 1); } }
      if (!rest.length) return true;
      // whoever comes to somebody behind a bar stands before it (M8: Brannock among Rita's bottles)
      const keep = slots.find((q) => /^(bartender|counterman)/.test(q.role) && mate && Math.hypot(q.x - mate.x, q.z - mate.z) < 0.3), before = keep && beforeBar(d, keep, slots, rest.length);
      const open = before?.length ? before : seated || door ? roomSpots(d, c, door ?? null, slots, rest.length, !!seated) : [];
      rest.forEach((a, i) => { a.at = { ...(open[i] ?? spots[i]), y: c.y, yaw: 0 }; });
      if (!seated && !door) openSpots(pl, rest.length, (q) => d.clear(pl, q)).forEach((q, i) => { rest[i].at = { ...q, yaw: 0 }; }); // a corridor, an upstairs room: not in a wall
      return true;
    }
    if (Math.hypot(pl.x - s.at.x, pl.z - s.at.z) > NEAR) return false;
    for (const a of s.actors) if (!a.at) inCar(a);
    if (s.actors.every((a) => a.at)) return true;
    const atBench = s.actors.some((a) => /\bbench\b/i.test(a.person.spot ?? '')) ? benchNear(d.benches?.() ?? [], d.lamps?.() ?? [], s.at) : null;
    // beside it, on the lamp's side: clear of the seat (a bench is 2 m long and has no collider of its own)
    const L = atBench?.lamp ? Math.hypot(atBench.lamp.x - atBench.x, atBench.lamp.z - atBench.z) || 1 : 1, beside = atBench && { x: atBench.x + (atBench.lamp ? (atBench.lamp.x - atBench.x) / L * 1.6 : 1.6), z: atBench.z + (atBench.lamp ? (atBench.lamp.z - atBench.z) / L * 1.6 : 0) };
    // somebody of them is here since the scene before: the others come to him (Wurtz stood at the corner of 6th Avenue, to be photographed with Ricky at his bench)
    // (nor only one of these: Brannock is photographed at Earl's stand, and Earl belongs to the scene before)
    const stays = (s.actors.find((a) => a.ch && a.at && !a.at.car) ?? [...actors].find((a) => a.ch && a.at && !a.at.car && !a.scene.room && !s.actors.includes(a) && Math.hypot(a.scene.at.x - s.at.x, a.scene.at.z - s.at.z) < 5))?.at;
    /** room for his shoulders: not in the thickness of a front (M18: Brannock 'at the dock' was a hand coming out of the bricks) */
    const elbow = (q: V3) => [0, 1, 2, 3, 4, 5, 6, 7].every((k) => d.clear(q, { x: q.x + Math.sin(k * Math.PI / 4) * 0.45, y: q.y, z: q.z + Math.cos(k * Math.PI / 4) * 0.45 }));
    const curb = (x: number, z: number): V3 | null => { const road = d.road(x, z), y = d.ground(x, z, road + 40); return y !== null && y - road >= KERB[0] && y - road <= KERB[1] ? { x, y, z } : null; }, on = (x: number, z: number): V3 | null => { const q = curb(x, z); return q && elbow(q) ? q : null; };
    // 'at his stand', 'under the streetlight': in the light of the nearest lamp, a step off its post (Earl Poole was a voice out of the dark behind a mailbox)
    // (the light hangs over the roadway: the nearest free sidewalk to it. A post in the middle of the crossing, as at 42nd & 7th, has none: the next lamp)
    const lit = !atBench && s.actors.some((a) => LIT.test(a.person.spot ?? '')) ? lampsNear(d.lamps?.() ?? [], s.at).map((post) => [1, 1.6, 2.3, 3, 3.8].map((r) => Array.from({ length: 16 }, (_, k) => on(post.x + Math.sin(k * Math.PI / 8) * r, post.z + Math.cos(k * Math.PI / 8) * r)).find((q): q is V3 => !!q && !d.street?.taken(q))).find((q) => q)).find((q) => q) : null;
    // at night people stop to talk where there is light (Earl, Navarro and Delphine were 15 to 20 m from the nearest lamp, black faces: M3, M9)
    const bright = !atBench && d.dark?.() && s.actors.every((a) => !!a.person.spot && !TIED.test(a.person.spot)) ? lampsNear(d.lamps?.() ?? [], s.at).map((l) => underLamp(l, pl, (x, z) => { const q = on(x, z); return q && !d.street?.taken(q) ? q : null; })).find((q) => q) ?? null : null;
    const c = stays ? { x: stays.x, y: stays.y, z: stays.z } : bright ? { ...bright } : lit ? { ...lit } : (beside && sidewalkNear(d, beside.x, beside.z)) ?? sidewalkNear(d, s.at.x, s.at.z, d.crossing?.(s.at.x, s.at.z) ? OFF_CORNER : 0, pl); if (!c) return false;
    // the street comes in piece by piece: with no sidewalk yet the nearest floor of its height was that of a house, twelve metres off (Brannock, M18). It may still come
    if (!stays && !atBench && !bright && !lit && !d.crossing?.(s.at.x, s.at.z) && Math.hypot(c.x - s.at.x, c.z - s.at.z) > 8 && performance.now() - (s.far ??= performance.now()) < 8000) return false;
    // (who is still here from another scene counts too, where he stands now: M6, Tina was put inside Brannock)
    const had: { x: number; z: number }[] = [...actors].filter((a) => a.ch && !a.scene.room && (a.at || a.scene !== s)).map((a) => (a.scene === s ? a.at! : a.ch!.object.position)), free = (q: V3 | null): q is V3 => !!q && !d.street?.taken(q) && (Math.abs(pl.y - q.y) > 1.5 || Math.hypot(pl.x - q.x, pl.z - q.z) > 1.3) /* nor in him who stands there already (Yiannis at Teddy's nose, M18) */ && had.every((o) => Math.hypot(o.x - q.x, o.z - q.z) > 0.75);
    // a step and a half from one to the next: the driver and Mr. Baek argued across two and a half metres
    const n = s.actors.length, r = n < 2 ? 1.7 : Math.max(0.75, Math.min(2.2, 0.7 / Math.sin(Math.PI * 0.4 / (n - 1))));
    // 'at a payphone 10 m off': at the nearest one, the receiver at the ear and the back to everybody (Tina stood beside them, looking into the lens, while
    // Delphine said "back to us", M22)
    for (const a of s.actors) if (!a.at && /\bpay ?phone\b/i.test(a.person.spot ?? '')) {
      const f = d.phone?.(c.x, c.z) ?? d.phone?.(s.at.x, s.at.z), near = f && [1.05, 1.25, 1.5].flatMap((r) => Array.from({ length: 12 }, (_, k) => on(f.x + Math.sin(k * Math.PI / 6) * r, f.z + Math.cos(k * Math.PI / 6) * r))).find((q): q is V3 => !!q && !d.street?.taken(q));
      if (near) { a.at = { ...near, yaw: Math.atan2(f.x - near.x, f.z - near.z), wall: true, phone: true }; had.push(a.at); }
    }
    // he is still in the house and will come out by the door: they stand on the far side of the place, not between it and him (Delphine 'in the dock door' stood in Nick, who came out of it: M18)
    const inHouse = Math.abs(pl.y - c.y) > 2.5 || !!d0.indoors?.(pl.x, pl.y + 0.2, pl.z), from = inHouse ? { ...pl, x: 2 * c.x - pl.x, z: 2 * c.z - pl.z } : pl;
    halfCircle(c, from, n, inHouse ? r + 0.9 : r).forEach((q, i) => {
      const a = s.actors[i]; if (a.at && (a.ch || a.at.car || a.at.phone)) return; // here since the scene before
      // 'in his shop doorway': in the opening of that room's own street door, facing out (Bauer stood two meters out on the sidewalk, then at the wall three meters beside it, M11)
      const inDoor = /\bin (his|her|the)( \w+)? doorway\b/i.test(a.person.spot ?? '') ? d.storyDoor?.(s.at.x, s.at.z, 3) ?? null : null; if (inDoor && had.every((o) => Math.hypot(o.x - inDoor.x, o.z - inDoor.z) > 0.6)) { a.at = { ...inDoor, wall: true }; had.push(a.at); return; }
      const wall = a.person.pose === 'lean' ? d.street?.wall(c) : null, w = wall && (/\bdoorway\b/i.test(a.person.spot ?? '') ? curb : on)(wall.x, wall.z); /* in a doorway his back is 30 cm off the door: with an elbow's room asked for he stood out on the sidewalk (Bauer, M11). Elsewhere it stays asked for: Brannock's hand came out of the bricks (M18) */ if (w && had.every((o) => Math.hypot(o.x - w.x, o.z - w.z) > 0.75)) { a.at = { ...w, yaw: wall!.yaw, wall: true }; had.push(a.at); return; }
      // first where nothing stands between him and the place, or him and the player: the floor of a loading bay is as high as the sidewalk, and while its house is not
      // built nothing tells that it is indoors (Brannock and Yiannis stood in there, 7 and 14 m from Teddy: M18)
      const open = (v: V3 | null): v is V3 => free(v) && d.sky?.(v) !== false && (d.clear({ x: s.at.x, y: v.y, z: s.at.z }, v) || d.clear(pl, v));
      let to = on(q.x, q.z); for (const ok of [open, free]) { for (let r = 0.8; !ok(to) && r <= 4; r += 0.4) for (let k = 0; k < 16 && !ok(to); k++) to = on(c.x + Math.sin(k * Math.PI / 8) * r, c.z + Math.cos(k * Math.PI / 8) * r); if (ok(to)) break; to = on(q.x, q.z); }
      a.at = free(to) ? { ...to, yaw: 0 } : { x: c.x + (i - (s.actors.length - 1) / 2) * 0.8, y: c.y, z: c.z, yaw: 0 }; had.push(a.at);
    });
    return true;
  };
  const faceYaw = (a: Actor): number | null => {
    const f = a.person.faces, other = f && f !== 'player' ? a.scene.actors.find((b) => b !== a && b.who.endsWith(f)) : null;
    if (f && f !== 'player' && !other) return null; // a thing: as he was placed
    const t = other?.at ?? d.player(); return Math.atan2(t.x - a.at!.x, t.z - a.at!.z); // bodies face +Z
  };
  /** he faces that way: at once (put down there), or he turns to it */
  const face = (a: Actor, yaw: number, now = false) => {
    const ch = a.ch!, p = ch.object.position; a.yaw = yaw; ch.setLocomotion({ velocity: [0, 0, 0], grounded: true, heading: yaw, mode: 'walk' }); if (now) { ch.object.rotation.y = yaw; ch.teleport(p.x, p.y, p.z, yaw); }
  };
  const enter = (a: Actor) => {
    const ac = a.ac = new AbortController();
    void d.spawn(a.who, ac.signal).then((ch) => {
      if (ac.signal.aborted || !a.at) { ch.object.removeFromParent(); ch.dispose(); return; }
      a.ch = ch; ch.object.position.set(a.at.x, a.at.y, a.at.z); face(a, a.at.seat !== undefined || a.at.wall ? a.at.yaw : faceYaw(a) ?? a.at.yaw, true);
      if (a.at.car) inCar(a);
      else if (a.at.seat !== undefined) ch.setSeat(new THREE.Matrix4().makeRotationY(a.at.yaw).setPosition(a.at.x, a.at.y + a.at.seat, a.at.z), { hip: true, clip: 'sit' });
      else if (a.at.phone) { ch.act(POSE.phone); ch.setCarried?.(false); /* and her handbag beside the cord looked like the telephone's body: it is on her shoulder or on the shelf, not in the picture */ ch.attachProp?.('phone_handset', 'hand_r', RECEIVER.at, RECEIVER.turn); } // (Tina had her empty hand at her ear, M22)
      else if (a.person.pose && a.person.pose !== 'sit' && POSE[a.person.pose] && !(a.person.pose === 'lean' && !a.scene.room && d.street && !a.at.wall)) ch.act(POSE[a.person.pose]);
      for (const [i, p] of (a.person.carries ?? []).slice(0, 2).entries()) ch.attachProp?.(p, i ? 'hand_l' : undefined);
      a.cast = d.bind(a.who, ch);
    }).catch((e) => { a.ac = null; if ((e as Error)?.name !== 'AbortError') { actors.delete(a); console.error(`[stage] ${a.who} failed to build`, e); } });
  };
  const leave = (a: Actor) => { a.ac?.abort(); a.cast?.release(); if (a.ch) { a.ch.object.removeFromParent(); a.ch.dispose(); } actors.delete(a); };
  const look = new THREE.Vector3();
  let talk: { by: string; to: string | null; lead: string } | null = null;
  /** who is with the player now and in no scene meanwhile */ const away = new Set<string>();
  return {
    /** Bring these people to a scene; the return lets them go (they stay until the player is away from them). */
    stage(people: StagePerson[], at: { x: number; z: number }, room: string | null, cell?: string): () => void {
      const s: Scene = { at, room, cell, actors: [] };
      for (const person of people) {
        // he is still standing there from the scene before, in the same place: he stays, and belongs to this one
        const here = [...actors].find((a) => a.who === person.who && a.scene.room === room && a.scene.cell === cell && Math.hypot(a.scene.at.x - at.x, a.scene.at.z - at.z) < 5);
        if (here) { const was = here.person.pose, now = person.pose; if (here.ch && was !== now && here.at?.seat === undefined) { if (was && POSE[was]) here.ch.stopAct?.(POSE[was]); if (now && now !== 'sit' && now !== 'lean' && POSE[now]) here.ch.act(POSE[now]); } here.walk = undefined; here.ending = false; here.person = person; here.scene = s; s.actors.push(here); continue; }
        let old: Actor | null = null; // he stays where he is until his body for this scene is there (Sam Feld was not to be seen in his first line)
        for (const a of [...actors]) if (a.who === person.who) { if (room && a.scene.room === room && a.at) s.from = { x: a.at.x, y: a.at.y, z: a.at.z }; if (a.ch && !a.until) old = a; else leave(a); }
        const a: Actor = { who: person.who, person, ch: null, cast: null, ac: null, at: null, ending: false, scene: s }; actors.add(a); s.actors.push(a); if (old) { old.until = a; old.walk = undefined; }
      }
      return () => { for (const a of s.actors) if (a.scene === s) { a.ending = true; if (!a.ch) leave(a); } };
    },
    update(dt: number) {
      if (!d.ready()) return;
      const pl = d.player(), scenes = new Set([...actors].map((a) => a.scene));
      for (const s of scenes) if (s.actors.some((a) => !a.at || (!a.ch && !a.ac && !away.has(a.who))) && (s.actors.every((a) => a.at) || place(s))) for (const a of s.actors) if (!a.ac && !away.has(a.who)) enter(a);
      for (const a of [...actors]) {
        if (a.ch && d.fights?.(a.who)) { leave(a); continue; } // (two Lonnies in one fist fight, M8)
        if (a.until) { if (a.until.ch || !actors.has(a.until)) leave(a); else a.ch?.update(dt); continue; }
        if (!a.ch) continue;
        const p = a.ch.object.position, far = Math.hypot(p.x - pl.x, p.z - pl.z);
        // his scene is over and another goes on at the same spot without him: he walks away (M4's driver stood before Mr. Baek, who was talking)
        if (a.ending && !a.scene.room && !/\b(his|her) (stand|cart|shop|store|door|booth|desk|stoop|newsstand)/i.test(a.person.spot ?? '') && !a.cast?.down && a.at?.seat === undefined && !a.at?.car && (a.walk || [...scenes].some((q) => q !== a.scene && !q.room && q.actors.some((b) => !b.ending && b.ch) && Math.hypot(q.at.x - a.scene.at.x, q.at.z - a.scene.at.z) < 8))) {
          const w = (a.walk ??= { t: 0, yaw: Math.atan2(p.x - pl.x, p.z - pl.z), off: 0 }); w.t += dt; const step = (yaw: number) => ({ x: p.x + Math.sin(yaw) * 1.2, y: p.y, z: p.z + Math.cos(yaw) * 1.2 });
          if ((w.off -= dt) <= 0) { w.off = 0.4; for (const k of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.4, -2.4]) { const q = step(w.yaw + k), y = d.ground(q.x, q.z, p.y + 1.2); if (y !== null && Math.abs(y - p.y) < 0.3 && d.clear(p, q)) { w.yaw += k; break; } } }
          p.x += Math.sin(w.yaw) * 1.35 * dt; p.z += Math.cos(w.yaw) * 1.35 * dt; const y = d.ground(p.x, p.z, p.y + 1.2); if (y !== null && Math.abs(y - p.y) < 0.4) p.y = y; a.ch.object.rotation.y = w.yaw; a.ch.lookAt(null);
          a.ch.setLocomotion({ velocity: [Math.sin(w.yaw) * 1.35, 0, Math.cos(w.yaw) * 1.35], grounded: true, heading: w.yaw, mode: 'walk' }); a.ch.update(dt); if (w.t > 14 || far > 25) leave(a); continue;
        }
        if (a.ending && (far > FAR || (a.scene.room && !d.inside(a.scene.room)))) { leave(a); continue; }
        // each frame, like the player at the wheel: the car settles on its springs after it is put down
        if ((a.at?.car || d.seat?.(a.who)) && !inCar(a)) { a.ch.setSeat(null); a.at = null; if (!place(a.scene)) a.at = { x: p.x, y: d.road(p.x, p.z), z: p.z, yaw: 0 }; const q = a.at as V3; p.set(q.x, q.y, q.z); face(a, faceYaw(a) ?? a.ch.object.rotation.y, true); } // got in, or out
        { const duck = !!d.fight?.() && far < 30 && !a.cast?.down && a.at?.seat === undefined && !a.at?.car; if (duck !== !!a.ducks) { a.ducks = duck; if (duck) a.ch.act('cower'); else { a.ch.stopAct?.('cower'); const pose = a.person.pose && a.person.pose !== 'sit' ? POSE[a.person.pose] : undefined; if (pose && (a.person.pose !== 'lean' || a.at?.wall) && !a.cast?.down) a.ch.act(pose); } } }
        // while somebody has the word: his eyes on whom he speaks to, everybody else's on him
        const eyes = (() => { const T = talk; if (!T || far > 14) return undefined; const at = (w: string | null): THREE.Vector3 | null => { if (!w) return null; if (w === T.lead) return look.set(pl.x, pl.y + (d.sits?.() ? 1.15 : 1.55), pl.z); for (const b of actors) if (b.who === w && b.ch && b !== a) { const q = b.ch.object.position; return look.set(q.x, q.y + (b.at?.seat !== undefined ? 1.15 : 1.55), q.z); } return null; }; return a.who === T.by ? (T.to === 'self' ? null : at(T.to) ?? at(T.lead)) : [...actors].some((b) => b.who === T.by && b.scene === a.scene) || T.by === T.lead ? at(T.by) ?? undefined : undefined; })();
        if (!a.cast?.down) a.ch.lookAt(eyes !== undefined ? eyes : (a.person.faces ?? 'player') === 'player' && far < 8 ? look.set(pl.x, pl.y + (d.sits?.() ? 1.15 : 1.55), pl.z) : null);
        // (from the traffic lane it is 9 to 13 m: Navarro and Delroy spoke past the cab, M3)
        // he was placed facing the player when that was a street away: standing, he turns to him as he comes up (M13: Ricky talked to Delphine side-on)
        const other = (a.person.faces ?? 'player') !== 'player'; // (two who face each other: he who was here before turns as well)
        // his back to a wall, and he is spoken to from beside or behind him, further round than a neck turns: off the wall and round (M27: Brannock beside the loft's door gave Nick, who came out of it, his back all through the talk)
        if (talk && a.ch && a.at?.wall && !a.at.phone && !a.at.car && !a.cast?.down && !a.ducks && far < 5 && !other && [...a.scene.actors].some((b) => b.who === talk!.by || b.who === talk!.to)) { const w = faceYaw(a); if (w !== null && Math.abs(Math.atan2(Math.sin(w - a.at.yaw), Math.cos(w - a.at.yaw))) > 0.9) { a.at.wall = false; a.ch.stopAct?.(POSE.lean); } }
        if (!a.cast?.down && (other || far < (talk ? 14 : 8)) && a.at && a.at.seat === undefined && !a.at.wall && a.person.pose !== 'crouch' && (!other || !a.scene.room)) {
          const y = a.yaw ?? a.ch.object.rotation.y, want = faceYaw(a); if (want !== null) { const off = Math.atan2(Math.sin(want - y), Math.cos(want - y)); if (a.turning || Math.abs(off) > 0.5) { a.turning = Math.abs(off) > 0.05; face(a, y + Math.sign(off) * Math.min(Math.abs(off), 2.5 * dt)); } }
        }
        if (far < 90) a.ch.update(dt);
      }
    },
    /** Where the lead stands who is switched to in a room: by the place that is his there ('nick_desk'), else by the first one a person has; on bare floor.
     *  Null: not built yet, or nowhere. */
    leadSpot(room: string, who: string): (V3 & { yaw: number }) | null {
      /* (the room itself before what belongs to it: Delphine fought Brannock's men on the subway platform under the concourse, and fell on the tracks, M32) */ const itself = d.slots(room, room), slots = itself.length ? itself : d.slots(room), first = who.replace(/^(char|npc)\./, '').split('_')[0], own = slots.filter((s) => s.role.split('_')[0] === first), rest = slots.filter((s) => !own.includes(s) && !s.booth && !/^(resident_stoop|sunbather|sleeper|vehicle_|staff_|counterman|\w+_clerk)/.test(s.role));
      // not only the first one: in Penn Station that was the man in the newsstand, with no floor beside him, and Delphine was left at the street door (M32)
      for (const q of [...own, ...rest].slice(0, 12)) { const by = roomSpots(d, q, null, slots.filter((s) => s !== q), 1, true, [0.7, 0.9, 1.2, 1.6, 2, 2.5])[0]; if (by) return { ...by, yaw: q.yaw }; }
      return null;
    },
    /** those who stand or sit within `r` m of a point, on its floor (Teddy stepped up on Bernard's chair, and on him, for a whole talk: M21) */
    standing(p: V3, r: number): { x: number; z: number }[] { const out: { x: number; z: number }[] = []; for (const a of actors) if (a.ch && !a.at?.car && !a.cast?.down) { const q = a.ch.object.position; if (Math.abs(q.y - p.y) < 1.5 && Math.hypot(q.x - p.x, q.z - p.z) < r) out.push({ x: q.x, z: q.z }); } return out; },
    /** The seat of that name in the room he is in, for the lead, if he stands near enough to sit down on it (4 m, his floor). The nearest free one, when several have the name. Null: none. */
    leadSeat(room: string, role: string, free: (q: V3) => boolean = () => true): (V3 & { yaw: number; seat: number }) | null {
      if (!d.inside(room)) return null; const pl = d.player(), far = (s: { x: number; z: number }) => Math.hypot(s.x - pl.x, s.z - pl.z), had = (s: V3) => [...actors].some((a) => a.at && !a.ending && Math.abs(a.at.y - s.y) < 1 && Math.hypot(a.at.x - s.x, a.at.z - s.z) < 0.5);
      const q = d.slots(room).filter((s) => s.role === role && s.pose === 'sit' && s.seat !== undefined && Math.abs(s.y - pl.y) < 1 && far(s) < 4 && !had(s) && free(s)).sort((u, v) => far(u) - far(v))[0]; return q ? { x: q.x, y: q.y, z: q.z, yaw: q.yaw, seat: q.seat! } : null;
    },
    /** whoever belongs to a scene that is over goes at once: the picture is black (Yiannis stood on behind Delphine, his back to her, minutes after he had
     *  talked with Teddy and in another lead's scene) */
    sweep() { for (const a of [...actors]) if (a.ending) leave(a); },
    /** a sidewalk place about `m` metres from (x, z), in the open, from which a man standing there is seen */
    watchSpot(x: number, z: number, m: number): V3 | null {
      // under the open sky: she watched from the loading bay's dark, whose floor is as high as the sidewalk (Delphine, M18). An awning is no roof, 7 m up is
      const sky = (q: V3) => d.sky?.(q) !== false, c = sidewalkNear(d, x, z); if (!c) return null; let best: V3 | null = null, bc = 1e9;
      for (const r of [m, m - 2, m + 2, m - 4, m + 4]) for (let k = 0; k < 32; k++) {
        const px = c.x + Math.sin(k * Math.PI / 16) * r, pz = c.z + Math.cos(k * Math.PI / 16) * r, road = d.road(px, pz), y = d.ground(px, pz, road + 40); if (y === null || y - road < KERB[0] || y - road > KERB[1]) continue;
        const q = { x: px, y, z: pz }; if (d.street?.taken(q) || !d.clear(q, c) || !sky(q)) continue; const cost = Math.abs(r - m) + Math.abs(y - c.y) * 5; if (cost < bc) { bc = cost; best = q; }
      }
      return best;
    },
    /** somebody of a scene stands (or is about to) within `r` m of there, on about that floor */
    somebodyAt(q: V3, r = 0.9) { for (const a of actors) { const p = a.ch && !a.ending ? a.ch.object.position : a.at; if (p && Math.abs(p.y - q.y) < 1.5 && Math.hypot(p.x - q.x, p.z - q.z) < r) return true; } return false; },
    /** whoever is there sits or stands in a booth: seen through its window, though what is round him is solid */
    inBooth(q: V3) { for (const a of actors) if (a.at?.booth && Math.hypot(a.at.x - q.x, a.at.z - q.z) < 0.5 && Math.abs(a.at.y - q.y) < 1.5) return true; return false; },
    /** where one of them stands; null: not in the world (yet) */
    /** he walks at the player's side from now on: whatever stands of him in a scene goes, there is one of him (Mrs. Pruitt stayed in the lobby while she walked up Broadway, and her
     *  lines waited for the one in the lobby: M28) */
    joins(who: string) {
      away.add(who);
      // a scene still to come keeps the place: Calloway, protected in the fight, was struck out of the talk after it and spoke from nowhere (M12)
      for (const a of [...actors]) if (a.who === who) { const s = a.scene, again = !a.ending && !a.until; leave(a); if (again) { const b: Actor = { who, person: a.person, ch: null, cast: null, ac: null, at: null, ending: false, scene: s }; actors.add(b); s.actors[s.actors.indexOf(a)] = b; } }
    },
    /** the player has let him go: he may stand in a scene again */
    parts(who: string) { away.delete(who); },
    /** where somebody stands on foot nearest to a place of the map: off the crossing, on the sidewalk */
    sidewalk(x: number, z: number, to?: { x: number; z: number }) { return sidewalkNear(d, x, z, d.crossing?.(x, z) ? OFF_CORNER : 0, to); },
    where(who: string) { for (const a of actors) if (a.who === who && a.ch && (!a.ending || a.until)) { const p = a.ch.object.position; return { x: p.x, y: p.y, z: p.z }; } return null; },
    /** the body itself, for a gesture of the story */
    body(who: string): unknown { for (const a of actors) if (a.who === who && a.ch && (!a.ending || a.until)) return a.ch; return null; },
    /** his eyes and the way he faces, for the camera of a talk (engine/talkShot); who stands turns to whom he talks with, so only a seat fixes it */
    talker(who: string): Talker | null { for (const a of actors) if (a.who === who && a.ch && (!a.ending || a.until)) return talkerOf(a.ch, a.at?.seat !== undefined ? a.at.yaw : undefined); return null; },
    /** who has the word now, and to whom: they look at each other (null: nobody) */
    talk(t: { by: string; to: string | null; lead: string } | null) { talk = t; },
    /** everybody of the scenes who is in the world */
    bodies(): { who: string; at: V3; ch: StageBody }[] { return [...actors].filter((a) => a.ch).map((a) => ({ who: a.who, at: a.ch!.object.position, ch: a.ch! })); },
    /** the places marked for the people of a fight: interiors name them after the men (mover_one, mover_two) */
    fightSpots: (room: string, archetypes: string[]): [number, number, number][] => { const n = archetypes.map((q) => /([a-z]+)$/.exec(q)?.[1]).filter(Boolean); return n.length ? d.slots(room).filter((s) => n.some((q) => new RegExp(`^${q}_(one|two|three|four)$`).test(s.role))).map((s) => [s.x, s.y, s.z]) : []; },
    holdUpSpot: (room: string, seen: ((q: V3) => boolean) | null = null) => (d.inside(room) ? holdUpSpot(d, seen, d.player(), d.streetDoors(room)[0] ?? null, d.slots(room)) : null),
    /** open floor in front of the room's desk, on the side people come to it, and with room behind him for the camera: a pillar at his back had the
     *  lens in his neck, and he was not in the picture of his own telephone call */
    deskSpot(room: string): V3 | null {
      const slots = d.slots(room), door = d.streetDoors(room)[0], desk = slots.find((q) => /desk/.test(q.role)); if (!desk) return null;
      // the clerk may be behind a grille: the public's side is the one that is seen from the door and from the other places of the room
      const from = [...(door ? [door] : []), ...slots.filter((q) => q !== desk && Math.abs(q.y - desk.y) < 1.5 && Math.hypot(q.x - desk.x, q.z - desk.z) > 2)].slice(0, 6); let best: V3 | null = null, bd = 1e9;
      const roomBehind = (q: V3) => { const ux = q.x - desk.x, uz = q.z - desk.z, L = Math.hypot(ux, uz) || 1; return [0, 0.5, -0.5].filter((a) => { const c = Math.cos(a), s = Math.sin(a); return d.clear(q, { x: q.x + (ux * c + uz * s) / L * 1.9, y: q.y, z: q.z + (uz * c - ux * s) / L * 1.9 }); }).length; };
      const flat = (x: number, z: number) => { const y = d.ground(x, z, desk.y + 1.2); return y !== null && Math.abs(y - desk.y) < 0.15; };
      for (const r of [1.1, 1.4, 1.7, 2, 2.4, 2.8]) for (let k = 0; k < 24; k++) {
        const a = (k / 24) * Math.PI * 2, q = { x: desk.x + Math.sin(a) * r, y: desk.y, z: desk.z + Math.cos(a) * r }; if (r > bd || (door && Math.hypot(q.x - door.x, q.z - door.z) < 1.8)) continue;
        if (flat(q.x, q.z) && flat(q.x + 0.3, q.z) && flat(q.x - 0.3, q.z) && flat(q.x, q.z + 0.3) && flat(q.x, q.z - 0.3) && (!from.length || from.some((f) => d.clear({ ...f, y: f.y + 0.5 }, q)))) { const cost = r + (3 - roomBehind(q)) * 0.5; if (cost < bd) { bd = cost; best = q; } }
      }
      return best;
    },
    /** where the clerk's place behind the desk is */
    deskAt(room: string): V3 | null { const q = d.slots(room).find((s) => /desk/.test(s.role)); return q ? { x: q.x, y: q.y, z: q.z } : null; },
    /** a scene's person has this place: whoever the room had put there is not drawn (Mrs. Pruitt sat inside a lobby resident) */
    takes(x: number, y: number, z: number) { for (const a of actors) if (a.at && a.ch && Math.abs(a.at.y - y) < 1.2 && Math.hypot(a.at.x - x, a.at.z - z) < 0.6) return true; return false; },
    /** who is in the world now (tests, __T74) */
    get present() { return [...actors].filter((a) => a.ch).map((a) => a.who); },
  };
}
