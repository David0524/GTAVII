/**
 * Storefront signs on hero fronts (ENGINE_REQUESTS 8, exteriors). The generic sign plan (storefrontText) places a
 * board along each unit's frontage; on a hero front that board can straddle a cast-iron pier ("KAPLAN BE | TY PARLOR").
 * Exteriors' heroSignSlots(spec, oy) gives one slot per shop bay: centre, yaw, and the clear width between piers.
 * Each planned sign inside a hero footprint moves to the nearest free slot on a face looking the same way and takes the
 * slot's width (Storefronts fits the text to the board); a sign with no slot within reach is dropped, never left on a pier.
 */
import { HERO_BUILDINGS } from './exteriors/buildings';
import { heroSignSlots, type BuildingSpec } from './exteriors/facade';
import { heroBaseY } from './heroBase';
import type { PlannedSign } from './storefrontText';

export type SignSlot = { x: number; y: number; z: number; yaw: number; width: number; height: number };
export interface HeroSlots { id: string; bbox: [number, number, number, number]; slots: SignSlot[] }

/** every hero's sign slots (heroes without a shop storey have none) */
export function heroSlots(specs: Record<string, BuildingSpec> = HERO_BUILDINGS, baseY: (s: BuildingSpec) => number = heroBaseY): HeroSlots[] {
  return Object.entries(specs).map(([id, s]) => ({ id, bbox: s.bbox as [number, number, number, number], slots: heroSignSlots(s, baseY(s)) }));
}

const REACH = 8; // m: a sign further than this from every free slot on its face is dropped

export function seatHeroSigns(signs: PlannedSign[], heroes: HeroSlots[]): { signs: PlannedSign[]; seated: number; dropped: number } {
  const out: PlannedSign[] = [];
  let seated = 0, dropped = 0;
  const used = new Set<SignSlot>();
  for (const s of signs) {
    // (every front whose box holds it: a through-block building has one front a side, and the next lot's box reaches a metre over)
    const near = heroes.filter((hh) => hh.slots.length && s.x >= hh.bbox[0] - 1 && s.x <= hh.bbox[1] + 1 && s.z >= hh.bbox[2] - 1 && s.z <= hh.bbox[3] + 1);
    if (!near.length) { out.push(s); continue; }
    let best: SignSlot | null = null, bd = REACH;
    for (const h of near) for (const sl of h.slots) {
      if (used.has(sl)) continue;
      const nx = Math.sin(sl.yaw), nz = Math.cos(sl.yaw);
      if (nx * s.ox + nz * s.oz < 0.7) continue; // a face looking another way
      const d = Math.hypot(sl.x - s.x, sl.z - s.z);
      if (d < bd) { bd = d; best = sl; }
    }
    if (!best) { dropped++; continue; }
    used.add(best); seated++;
    const ox = Math.sin(best.yaw), oz = Math.cos(best.yaw);
    out.push({ ...s, x: best.x, y: best.y, z: best.z, ox, oz, ax: oz, az: -ox, w: best.width, h: Math.min(s.h, best.height) });
  }
  return { signs: out, seated, dropped };
}
