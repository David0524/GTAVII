/**
 * ActorHost over the characters stream's factory (docs/CUTSCENE_PERFORMANCE.md), so cutscenes play the real cast
 * instead of capsule stand-ins. Structural types only (no import of characters internals); the engine wires it:
 *   host.actors = charactersActors(chars, scene)    and calls .update(dt) each frame while a cutscene runs.
 *
 * Until characters ships the stateless `perform(id, frame)` sampler, this maps a resolved ActorFrame onto the
 * Character API they have now: the root pose, the heaviest full-body clip via play() (cross-faded on change), the
 * heaviest upper/additive clip on top, look-at, and hand IK. Expressions, visemes and props are accepted and
 * ignored until their API lands. Seeking (the ?cine= tool, the shot rig) restarts the current clip rather than
 * sampling it at the exact time: playback is right, scrubbing is approximate.
 */
import * as THREE from 'three';
import type { ActorHost } from '../shared/uiHost';
import type { ActorFrame, HandOff } from './performance';
import { castEntries } from './content';
import { cutsTo, placeActor, type Placed } from './placeActor';

export interface CharacterLike {
  readonly object: THREE.Object3D;
  update(dt: number): void;
  play(action: string, opts?: { loop?: boolean; blendIn?: number; speed?: number }): Promise<void>;
  stop(): void;
  lookAt(target: THREE.Vector3 | null): void;
  setHandTarget(side: 'l' | 'r', target: THREE.Vector3 | null, weight?: number): void;
  setLocomotion?(s: { velocity: [number, number, number]; grounded: boolean; heading: number; mode: string }): void;
  /** in a car: the hips on this point (characters' own seat pose) */
  setSeat?(pose: THREE.Matrix4 | null, o?: { hip?: boolean; clip?: string }): void;
  dispose(): void;
}
export interface CharacterFactoryLike {
  spawn(scene: THREE.Object3D, desc: { seed: number; hero?: string; archetype?: string; cine?: boolean }): CharacterLike;
  /** characters bbf68d16: the cutscene (hero) detail for these cast, on every tier; releaseCine drops it after the scene */
  preloadCine?(castIds: readonly string[]): Promise<void>;
  releaseCine?(): void;
}

/** The bit parts: men narrative describes only as an archetype, whose random build came out as a shopper with a handbag. Small cast sheets of our own. */
const man = (id: string, age: number, skinHex: string, hair: string, hairHex: string, wardrobe: string) => ({ id, name: id, gender: 'male', age, appearance: { skinHex, skinTone: '', hair, hairHex, wardrobeByAct: { act1: wardrobe } } });
const woman = (id: string, age: number, skinHex: string, hair: string, hairHex: string, wardrobe: string) => ({ ...man(id, age, skinHex, hair, hairHex, wardrobe), gender: 'female' });
export const EXTRAS = [
  woman('npc.club_member:0', 34, '#8A5A3C', 'Black afro', '#1C1814', 'Rust turtleneck, tan trousers'),
  woman('npc.club_member:1', 29, '#D2A183', 'Long brown hair', '#4A3626', 'Green blouse, denim skirt'),
  woman('npc.club_member:3', 52, '#6E4A34', 'Gray hair', '#8A857C', 'Navy blouse, charcoal skirt, cardigan'),
  woman('npc.club_member:4', 26, '#B98A67', 'Black curly hair', '#1C1814', 'Yellow blouse, brown skirt'),
  woman('npc.club_member:5', 38, '#D8B496', 'Short red hair', '#7A3A22', 'Brown turtleneck, denim skirt'),
  woman('npc.club_member:6', 45, '#5C3D2C', 'Short black hair', '#1C1814', 'White blouse, tan skirt'),
  woman('npc.club_member:7', 31, '#C99A78', 'Long black hair', '#1C1814', 'Rust blouse, charcoal trousers'),
  woman('npc.club_member:2', 41, '#C99A78', 'Short black hair', '#1C1814', 'Cream blouse, brown trousers, cardigan'),
  man('npc.ice_house_worker:0', 44, '#8A5A3C', 'Short black hair', '#1C1814', 'White undershirt, brown trousers, black rubber apron, flat cap'),
  man('npc.ice_house_worker:1', 31, '#C99A78', 'Short brown hair', '#4A3626', 'Blue work shirt with rolled sleeves, tan trousers'),
  man('npc.prentiss_mover:0', 36, '#D2A183', 'Short brown hair', '#5A4430', 'Tan work shirt with rolled sleeves, brown trousers'),
  man('npc.park_sleeper:0', 58, '#B98A67', 'Gray hair', '#8A857C', 'Brown suit jacket, white undershirt, charcoal trousers'),
  man('npc.park_sleeper:1', 47, '#8A5A3C', 'Short black hair', '#1C1814', 'Olive work jacket, tan trousers, flat cap'),
  man('npc.ball_fan:0', 52, '#D2A183', 'Gray hair', '#8A857C', 'White short-sleeved shirt, charcoal trousers'),
  man('npc.ball_fan:1', 38, '#8A5A3C', 'Short black hair', '#1C1814', 'Yellow knit shirt, brown trousers'),
  man('npc.prentiss_mover:1', 29, '#B98A67', 'Black curly hair', '#1C1814', 'Green work shirt with rolled sleeves, charcoal trousers'),
];
/** the nth part of that kind in a scene */
const partOf = (cast: string, taken: Iterable<string>) => { const kind = EXTRAS.filter((e) => e.id.startsWith(`${cast}:`)), t = new Set(taken); return kind.find((e) => !t.has(e.id))?.id ?? kind[0]?.id; };
interface Live extends Placed { ch: CharacterLike; cast: string; full: string; upper: string; props?: string; shaped?: boolean; food?: { hand: THREE.Object3D; piece: FoodPiece }[]; seated?: boolean; at?: string; last?: { x: number; z: number; d: number } }
type Pose = { x: number; y?: number; z: number; heading: number };

/** a piece of food in a hand (food/RoomFood `hold`): prop 'food:pretzel_held' */
export interface FoodPiece { at(m: THREE.Matrix4 | null): void; dispose(): void }

export function charactersActors(chars: CharacterFactoryLike, scene: THREE.Object3D, opts: { holdFood?: (dish: string) => FoodPiece | null; onHandOff?: (id: string, cast: string, after: HandOff, pose: Pose, ch: CharacterLike) => boolean; ground?: (x: number, z: number) => number } = {}): ActorHost & { update(dt: number): void; dispose(): void; list(): unknown[]; body(id: string): CharacterLike | null } {
  const live = new Map<string, Live>();
  const v = new THREE.Vector3();
  // supporting cast (Mayhew, Odessa, Prentiss, Delroy, Hollis...) build from narrative's cast sheets; unregistered they
  // fall back to a random generic ped (Mayhew came out a grey-haired woman). Idempotent: the factory keeps a map by id.
  (chars as { registerCast?: (e: unknown[]) => void }).registerCast?.([...castEntries(), ...EXTRAS]);
  const place = (a: Live, p: Pose) => {
    // a cut that sets somebody down less than a meter from where he stood: the body went, the planted feet stayed, and he leaned on nothing
    // (M15's last shot, Yiannis; a longer jump the character sees for itself). A walk's step is no longer than the one before it.
    const q = a.last, d = q ? Math.hypot(p.x - q.x, p.z - q.z) : 0; if (cutsTo(d, q?.d ?? 0)) (a.ch as unknown as { resetFootLocks?(): void }).resetFootLocks?.();
    a.last = { x: p.x, z: p.z, d }; placeActor(a, p, opts.ground);
  };
  const seedOf = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7) >>> 0;
  return {
    spawn(id, cast, pose) {
      if (live.has(id)) return;
      // an extra with no sheet of his own ('npc.prentiss_mover'): a body of that kind, a different one for each part
const part = cast.startsWith('npc.') ? partOf(cast, [...live.values()].map((q) => q.cast)) : cast;
      const ch = chars.spawn(scene, part ? { seed: seedOf(part), hero: part, cine: true } : { seed: seedOf(cast + id), archetype: cast }); if (part) cast = part;
      ch.object.userData.cineCast = true; ch.object.userData.linkPriority ??= 5; /* (their shaders before the street's) */ const a: Live = { ch, cast, full: '', upper: '' }; live.set(id, a); place(a, pose);
    },
    pose(id, pose, anim) {
      const a = live.get(id); if (!a) return; place(a, pose);
      if (anim && anim !== a.full) { a.full = anim; void a.ch.play(anim, { loop: true, blendIn: 0.3 }); }
    },
    perform(id, f: ActorFrame) {
      const a = live.get(id); if (!a) return; place(a, f.root);
      // heaviest full-body clip drives the body; the heaviest upper/additive one plays over it
      const top = (layers: string[]) => f.clips.filter((c) => layers.includes(c.layer)).sort((p, q) => q.weight - p.weight)[0];
      const full = top(['full']), upper = top(['upper', 'additive']);
      // 'Driving_Loop' is a car seat: the root's y is the seat point the hips rest on, the feet stay off the ground
      const sat = full?.clip === 'Driving_Loop' && !!a.ch.setSeat;
      if (sat !== !!a.seated) { a.seated = sat; a.at = ''; if (sat) a.full = 'Driving_Loop'; else a.ch.setSeat!(null); }
      if (sat && a.at !== `${f.root.x},${f.root.y},${f.root.z},${f.root.heading}`) { a.at = `${f.root.x},${f.root.y},${f.root.z},${f.root.heading}`; a.ch.setSeat!(new THREE.Matrix4().makeRotationY(f.root.heading + Math.PI).setPosition(f.root.x, f.root.y ?? 0, f.root.z), { hip: true }); }
      if (full && full.clip !== a.full) { a.full = full.clip; void a.ch.play(full.clip, { loop: full.loop, blendIn: 0.3 }); }
      const up = upper && upper.weight > 0.3 ? upper.clip : '';
      if (up !== a.upper) { a.upper = up; if (up) void a.ch.play(up, { loop: upper!.loop, blendIn: 0.2 }); else if (a.full) void a.ch.play(a.full, { loop: true, blendIn: 0.3 }); }
      // a neck turns ~110° at most: a target further round than that is dropped (the head stays with the body)
      // instead of wrenching round to show the back of it to the camera (engine heading 0 faces -Z)
      let la = f.look.at && f.look.weight > 0.2 ? f.look.at : null;
      if (la) { const h = f.root.heading, dx = la[0] - f.root.x, dz = la[2] - f.root.z, L = Math.hypot(dx, dz); if (L > 0.05 && (-Math.sin(h) * dx - Math.cos(h) * dz) / L < Math.cos((110 * Math.PI) / 180)) la = null; }
      a.ch.lookAt(la ? v.set(la[0], la[1], la[2]) : null);
      (a.ch as unknown as { setFace?(f: { visemes: Record<string, number>; expr: Record<string, number>; blinks: boolean }): void }).setFace?.({ visemes: f.visemes, expr: f.expr, blinks: f.blinks });
      for (const side of ['l', 'r'] as const) { const k = f.ik[`hand_${side}`]; a.ch.setHandTarget(side, k ? new THREE.Vector3(...k.at) : null, k?.weight ?? 0); }
      // hand props (characters b68bdb1b attachProp): re-attach only when the set changes; attach '' / null = the prop's usual bone
      const pk = JSON.stringify(f.props);
      if (pk !== a.props) {
        a.props = pk;
        const ap = (a.ch as unknown as { attachProp?: (id: string | null, bone?: string, offset?: readonly number[], rot?: readonly number[]) => unknown }).attachProp;
        for (const q of a.food ?? []) q.piece.dispose(); a.food = [];
        // `hand:hold` (attach hand_l / hand_r): a shape for the hand itself, nothing in it (the medal between Teddy's fingers)
        const shape = (h: 'l' | 'r') => { const q = f.props.find((x) => x.prop.startsWith('hand:') && (x.attach || 'hand_r') === `hand_${h}`)?.prop.slice(5); return q === 'hold' || q === 'pinch' || q === 'grip' ? q : null; }, l = shape('l'), r = shape('r');
        if (l || r || a.shaped) { a.shaped = !!(l || r); (a.ch as unknown as { shapeHands?(l: string | null, r: string | null): void }).shapeHands?.(l, r); }
        if (ap) { ap.call(a.ch, null); for (const q of f.props) { if (q.prop.startsWith('hand:')) continue; try {
          const dish = /^food:(.+)$/.exec(q.prop)?.[1], hand = ap.call(a.ch, dish ? 'grip' : q.prop, q.attach || undefined, q.offset, q.rot) as THREE.Object3D | null, piece = dish && hand ? opts.holdFood?.(dish) : null; if (piece) a.food.push({ hand: hand!, piece });
        } catch { /* unknown prop id */ } } }
      }
      for (const q of a.food ?? []) { q.hand.updateWorldMatrix(true, false); q.piece.at(a.ch.object.visible ? q.hand.matrixWorld : null); }
    },
    handOff(id, after, pose) {
      const a = live.get(id); if (!a) return;
      place(a, pose);
      // the engine can adopt the body as the live entity (companion/ambient); otherwise it goes
      if (after !== 'despawn' && opts.onHandOff?.(id, a.cast, after, pose, a.ch)) { for (const q of a.food ?? []) q.piece.dispose(); live.delete(id); return; }
      for (const q of a.food ?? []) q.piece.dispose(); a.food = []; a.ch.object.removeFromParent(); a.ch.dispose(); live.delete(id);
    },
    despawn(id) { const a = live.get(id); if (!a) return; for (const q of a.food ?? []) q.piece.dispose(); a.food = []; a.ch.object.removeFromParent(); a.ch.dispose(); live.delete(id); },
    // the real bone when the body has it (cast-sheet builds aren't all 1.8 m, and seated heads sit lower), else a standing eye
    joint(id, name = 'Head') {
      const a = live.get(id); if (!a) return null;
      const jw = (a.ch as unknown as { jointWorld?: (n: string, o?: THREE.Vector3) => THREE.Vector3 }).jointWorld;
      if (jw) { try { const q = jw.call(a.ch, name, v); if (Number.isFinite(q.y)) return [q.x, q.y, q.z]; } catch { /* no such bone */ } }
      const p = a.ch.object.position; return [p.x, p.y + 1.62, p.z];
    },
    /** the body itself (the check rig reads its face) */
    body(id: string) { return live.get(id)?.ch ?? null; },
    /** behind black, before the first picture: everybody is drawn once wherever the camera looks, so nobody comes in a shot or four late (Mr. Hollis spoke out of an empty room) */
    warm(on) { for (const a of live.values()) a.ch.object.traverse((o) => { const u = o.userData as { warmCull?: boolean }; if (on) { if (u.warmCull === undefined) { u.warmCull = o.frustumCulled; o.frustumCulled = false; } } else if (u.warmCull !== undefined) { o.frustumCulled = u.warmCull; delete u.warmCull; } }); },
    show(id, on) { const a = live.get(id); if (a) a.ch.object.visible = on; },
    skin(id) { return (live.get(id)?.ch as unknown as { appearance?: { skin?: { tone?: string } } } | undefined)?.appearance?.skin?.tone; },
    update(dt) { for (const a of live.values()) a.ch.update(dt); },
    /** Debug (capture rig): where each cast body is and whether it has anything to draw. */
    list() { return [...live.entries()].map(([id, a]) => { let meshes = 0; a.ch.object.traverse((o) => { if ((o as THREE.Mesh).isMesh) meshes++; }); const p = a.ch.object.position; const ch = a.ch as unknown as { yaw?: number }; return { id, cast: a.cast, at: [p.x, p.y, p.z].map((v) => +v.toFixed(2)), rotY: +a.ch.object.rotation.y.toFixed(2), yaw: ch.yaw !== undefined ? +ch.yaw.toFixed(2) : null, visible: a.ch.object.visible, inScene: !!a.ch.object.parent, meshes, full: a.full }; }); },
    preload: async (castIds) => { await chars.preloadCine?.(castIds.flatMap((c) => (c.startsWith('npc.') ? EXTRAS.filter((e) => e.id.startsWith(`${c}:`)).map((e) => e.id) : [c]))); },
    release() { chars.releaseCine?.(); },
    dispose() { for (const id of [...live.keys()]) this.despawn(id); },
  };
}
