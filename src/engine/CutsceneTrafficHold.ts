/**
 * Traffic during a cutscene set (UI and oversight, 2026-12-03: in M32's ending a live cab drove through Teddy on his
 * walk to his mark). `host.cutsceneSet({center, radius, corridor})` already hides ambient peds in the set; this holds the
 * cars, using only sim's public lane blocks (`emit({type: 'blockLane'})`), which expire on their own:
 *  - the edge: every lane where it crosses a ring just outside the set gets a block, so cars arriving stop and queue
 *    outside, as at a closed street;
 *  - inside: a car already in the set gets a block a few metres ahead in its own lane and stops where it is. It isn't
 *    drawn while the scene plays (the caller filters it with `hidden`), so nothing pops, nothing drives through the cast.
 * Blocks are renewed every second with a 2.5 s expiry, so the street opens up within moments of the scene ending.
 * Cars leaving the set are not held (a block only stops cars behind it on the same lane).
 */
export interface HoldSim {
  readonly time: number;
  readonly vehicles: readonly { id: number; x: number; z: number; yaw: number }[];
  emit(e: { type: 'blockLane'; x: number; z: number; radius?: number; until?: number }): void;
}
export interface CutSetLike { cx: number; cz: number; r2: number }

export function createCutsceneTrafficHold(sim: HoldSim) {
  let t = 1e9;
  const inside = new Set<number>();
  return {
    /** vehicles held inside the set: not drawn while it plays */
    hidden: inside as ReadonlySet<number>,
    /** stats for the probe */
    blocks: 0,
    update(set: CutSetLike | null, dt: number) {
      if (!set) { inside.clear(); t = 1e9; return; }
      t += dt;
      if (t < 1) return;
      t = 0;
      const until = sim.time + 2.5, r = Math.sqrt(set.r2), ring = r + 4;
      let n = 0;
      // the edge: a block every 3 m round the ring (each takes the nearest lane within 3 m)
      const k = Math.max(12, Math.ceil((2 * Math.PI * ring) / 3));
      for (let i = 0; i < k; i++) {
        const a = (i / k) * Math.PI * 2;
        sim.emit({ type: 'blockLane', x: set.cx + Math.cos(a) * ring, z: set.cz + Math.sin(a) * ring, radius: 3, until }); n++;
      }
      // inside: stop each car where it is (traffic yaw: forward is (-sin, -cos))
      inside.clear();
      for (const v of sim.vehicles) {
        if ((v.x - set.cx) ** 2 + (v.z - set.cz) ** 2 > ring * ring) continue;
        inside.add(v.id);
        sim.emit({ type: 'blockLane', x: v.x - Math.sin(v.yaw) * 3.5, z: v.z - Math.cos(v.yaw) * 3.5, radius: 1.5, until }); n++;
      }
      this.blocks = n;
    },
  };
}
