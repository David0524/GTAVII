/**
 * Everything the player can pick up off the street gets a model where the prompt points (2026-12-03, oversight from the
 * UI board: "[F] Pick up .38" over empty pavement).
 *
 * Sources, all read from gameplay each frame (gameplay owns the state; this only draws it):
 *  - g.droppedGuns: knocked out of a hand (disarm), lying where they fell;
 *  - a dead or downed gunman's gun, not yet looted: gameplay offers "Pick up" at the body, but CombatantBodies takes
 *    the gun out of a dead character's hand, so it used to vanish. It lies by his gun hand, placed once when he falls;
 *  - g.spills: goods off an overturned cart (2-3 of the good scattered around the spill point);
 *  - g.collectibles: placed spots not yet taken (Hollis's postcards, a goto's scattered `collect` items).
 * Items further than DRAW_M from the camera are hidden; models are built on first sight and dropped when the source goes.
 *
 * `pickups()` is the UI host's `pickups` list (prompt anchoring): guns on the ground and on bodies.
 */
import * as THREE from 'three/webgpu';
import { itemModel, disposeItemModel } from '../render/itemModels';

interface AgentLike { id: string; alive: boolean; looted?: boolean; pos: number[]; yaw: number; gun: { def: { id: string } } | null }
export interface GroundItemsGameplay {
  droppedGuns?: { id: string; weapon: string; x: number; z: number }[];
  /** put down by the player */
  loose?: { id: string; item: string; x: number; z: number }[];
  looseName?(item: string): string;
  ai?: { agents: Map<string, AgentLike> };
  spills?: Map<string, { good: string; x: number; z: number }>;
  collectibles?: { spots: Map<string, { id: string; x: number; z: number; item: string }>; taken: Set<string> };
  shortName?(weapon: string): string;
}

const DRAW_M = 70;

function hash(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0) / 4294967296; }

export function createGroundItems(o: { scene: THREE.Scene; gameplay: GroundItemsGameplay; ground: (x: number, z: number) => number; camera: () => THREE.Camera }) {
  const group = new THREE.Group(); group.name = 'groundItems';
  o.scene.add(group);
  const g = o.gameplay;
  const live = new Map<string, THREE.Object3D>();
  /** where a fallen gunman's gun landed: fixed when he first goes down */
  const corpseGun = new Map<string, { x: number; z: number; weapon: string }>();
  const seen = new Set<string>();

  function place(key: string, id: string, x: number, z: number, yaw: number) {
    seen.add(key);
    let m = live.get(key);
    // static where it lies: placed once (the ground query is a ray cast)
    if (!m) { m = itemModel(id); m.rotation.y = yaw; m.position.set(x, o.ground(x, z), z); group.add(m); live.set(key, m); }
    return m;
  }

  return {
    object: group,
    get count() { return live.size; },
    update() {
      seen.clear();
      const cam = o.camera().position;
      const near = (x: number, z: number) => Math.hypot(x - cam.x, z - cam.z) < DRAW_M;
      for (const d of g.droppedGuns ?? []) if (near(d.x, d.z)) place(`drop:${d.id}`, d.weapon, d.x, d.z, hash(d.id) * Math.PI * 2);
      for (const d of g.loose ?? []) if (near(d.x, d.z)) place(`loose:${d.id}`, d.item, d.x, d.z, hash(d.id) * Math.PI * 2);
      // a fallen gunman's gun, by his right hand (the character lies along its heading)
      const agents = g.ai?.agents;
      if (agents) {
        for (const a of agents.values()) {
          if (a.alive || !a.gun || a.looted) { corpseGun.delete(a.id); continue; }
          let c = corpseGun.get(a.id);
          if (!c) {
            const side = 0.45 + hash(a.id) * 0.25, fwd = (hash(a.id + 'f') - 0.5) * 0.5;
            const rx = Math.cos(a.yaw), rz = -Math.sin(a.yaw), fx = Math.sin(a.yaw), fz = Math.cos(a.yaw);
            c = { x: a.pos[0] + rx * side + fx * fwd, z: a.pos[2] + rz * side + fz * fwd, weapon: a.gun.def.id };
            corpseGun.set(a.id, c);
          }
          if (near(c.x, c.z)) place(`corpse:${a.id}`, c.weapon, c.x, c.z, a.yaw + (hash(a.id + 'r') - 0.5) * 1.6);
        }
        for (const id of corpseGun.keys()) if (!agents.has(id)) corpseGun.delete(id);
      }
      // spilled goods: a little scatter of the good, so a 5 cm apple still reads as "something fell here"
      for (const [sid, sp] of g.spills ?? []) {
        if (!near(sp.x, sp.z)) continue;
        const n = 2 + Math.floor(hash(sid) * 2);
        for (let i = 0; i < n; i++) {
          const a = hash(`${sid}.${i}`) * Math.PI * 2, r = i === 0 ? 0 : 0.12 + hash(`${sid}.r${i}`) * 0.22;
          place(`spill:${sid}.${i}`, sp.good, sp.x + Math.cos(a) * r, sp.z + Math.sin(a) * r, hash(`${sid}.y${i}`) * Math.PI * 2);
        }
      }
      const col = g.collectibles;
      if (col) for (const s of col.spots.values()) if (!col.taken.has(s.id) && near(s.x, s.z)) place(`collect:${s.id}`, s.item, s.x, s.z, hash(s.id) * Math.PI * 2);
      for (const [k, m] of live) if (!seen.has(k)) { disposeItemModel(m); live.delete(k); }
    },
    /** UI host `pickups()`: guns on the ground and by bodies, with gameplay's short name (".38") */
    pickups(): { id: string; x: number; y: number; z: number; label: string }[] {
      const out: { id: string; x: number; y: number; z: number; label: string }[] = [];
      const name = (w: string) => g.shortName?.(w) ?? w.replace(/^weapon\./, '');
      for (const d of g.droppedGuns ?? []) out.push({ id: d.id, x: d.x, y: o.ground(d.x, d.z) + 0.05, z: d.z, label: name(d.weapon) });
      for (const d of g.loose ?? []) out.push({ id: d.id, x: d.x, y: o.ground(d.x, d.z) + 0.05, z: d.z, label: g.looseName?.(d.item) ?? d.item });
      for (const [id, c] of corpseGun) out.push({ id, x: c.x, y: o.ground(c.x, c.z) + 0.05, z: c.z, label: name(c.weapon) });
      return out;
    },
    dispose() { for (const m of live.values()) disposeItemModel(m); group.removeFromParent(); live.clear(); corpseGun.clear(); },
  };
}
