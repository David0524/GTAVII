/**
 * Things to pick up off the street: narrative's collectibles (Hollis's 20 postcards, content/collectibles/*.json) and
 * a goto objective's scattered `collect` items. The engine resolves each spot's `at` to a position and adds it; the
 * context button picks up the nearest within REACH; what's been picked up is saved and never comes back.
 * `glint(x, z)`: the spots near enough to sparkle (RDR2's collectible glint, 6 m by default) for the engine's VFX.
 */
export interface CollectibleSpot { id: string; x: number; z: number; item: string; line?: string; speaker?: string; label?: string; glintM?: number; set?: string }
export const COLLECT = { reach: 1.5, glint: 6 } as const;

export class Collectibles {
  readonly spots = new Map<string, CollectibleSpot>();
  readonly taken = new Set<string>();
  add(list: readonly CollectibleSpot[]) { let n = 0; for (const s of list) { if (!s?.id || !Number.isFinite(s.x) || !Number.isFinite(s.z)) continue; this.spots.set(s.id, s); n++; } return n; }
  /** the nearest spot still lying there, within reach */
  nearest(x: number, z: number, r: number = COLLECT.reach) {
    let best: CollectibleSpot | null = null, bd = r;
    for (const s of this.spots.values()) { if (this.taken.has(s.id)) continue; const d = Math.hypot(s.x - x, s.z - z); if (d <= bd) { bd = d; best = s; } }
    return best;
  }
  take(id: string) { const s = this.spots.get(id); if (!s || this.taken.has(id)) return null; this.taken.add(id); return s; }
  glint(x: number, z: number) { return [...this.spots.values()].filter((s) => !this.taken.has(s.id) && Math.hypot(s.x - x, s.z - z) <= (s.glintM ?? COLLECT.glint)).map((s) => ({ id: s.id, x: s.x, z: s.z })); }
  /** how many of a set (an id prefix like 'postcard.hollis') are in hand, of how many placed */
  count(prefix: string) { const all = [...this.spots.keys()].filter((k) => k.startsWith(prefix)); return { got: all.filter((k) => this.taken.has(k)).length, of: all.length }; }
  serialize() { return [...this.taken]; }
  restore(d: unknown) { this.taken.clear(); if (Array.isArray(d)) for (const id of d) if (typeof id === 'string') this.taken.add(id); }
}
