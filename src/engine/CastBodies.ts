/**
 * Story characters standing or walking in the world (a mission's companion, a giver at his mark), tied to gameplay.
 * Their bodies are the engine's, so without this gameplay does not know they are there: bullets and cars passed through
 * them, and nobody could ever die for the `essential_died` fail type. Binding gives them health and a hitbox, plays
 * their hit reactions and lays them down when killed.
 */
import * as THREE from 'three/webgpu';
import { applyHit, type GameplayHit } from '../characters/gameplayHooks';

export interface CastBody { object: THREE.Object3D; setDowned(mode: 'lie' | null): void }
interface GameplayLike {
  bindCast?(id: string, body: { pos(): [number, number, number]; yaw(): number }): () => void;
  on(type: 'hit' | 'essentialKilled' | 'essentialDown', cb: (e: never) => void): unknown;
}
export interface CastHandle { readonly down: boolean; release(): void }
interface Entry { id: string; ch: CastBody; down: boolean; unbind: (() => void) | null }

/** onDeath runs after the body is down, so whoever lets go of it then (the mission failing) knows he is dead */
export function createCastBodies(gameplay: () => GameplayLike | null, onDeath: (id: string) => void, hit: (ch: CastBody, e: GameplayHit) => void = (ch, e) => applyHit(ch as never, e)) {
  let away: Set<string> | null = null; const live = new Set<Entry>(); let wired: GameplayLike | null = null;
  const bind = (en: Entry) => {
    const g = gameplay(); if (!g?.bindCast || en.unbind) return;
    if (wired !== g) {
      wired = g;
      g.on('hit', ((e: GameplayHit & { target: string; killed?: boolean }) => { for (const x of live) if (x.id === e.target && !x.down && !e.killed) hit(x.ch, e); }) as never);
      // hurt, not dead: he lies there, and nobody is told of a death (the fight's own failure says it)
      g.on('essentialDown', ((e: { id: string }) => { for (const x of live) if (x.id === e.id && !x.down) { x.down = true; x.ch.setDowned('lie'); } }) as never);
      g.on('essentialKilled', ((e: { id: string }) => {
        let any = false;
        for (const x of live) if (x.id === e.id && !x.down) { x.down = any = true; x.ch.setDowned('lie'); }
        if (any) onDeath(e.id);
      }) as never);
    }
    const o = en.ch.object;
    en.unbind = g.bindCast(en.id, { pos: () => [o.position.x, o.position.y, o.position.z], yaw: () => o.rotation.y + Math.PI }); // bodies face +Z, gameplay's yaw faces -Z
  };
  return {
    add(id: string, ch: CastBody): CastHandle {
      const en: Entry = { id, ch, down: false, unbind: null }; live.add(en); bind(en);
      return { get down() { return en.down; }, release() { live.delete(en); en.unbind?.(); en.unbind = null; } };
    },
    /** each frame: bodies that landed before gameplay had loaded, and those a cutscene plays kept out of sight */
    update() { for (const en of live) { if (!en.unbind) bind(en); if (away?.has(en.id)) en.ch.object.visible = false; } },
    /** A cutscene plays these people itself: their live bodies are hidden until it ends (null), so nobody is there twice. */
    hide(ids: string[] | null) {
      if (!ids && away) for (const en of live) if (away.has(en.id)) en.ch.object.visible = true;
      away = ids ? new Set(ids) : null;
      if (away) for (const en of live) if (away.has(en.id)) en.ch.object.visible = false;
    },
  };
}
