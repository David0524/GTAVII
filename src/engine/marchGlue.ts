/**
 * The march up Broadway (M28; sim/march.ts) as the story's steps want it: an objective's `march` says who leads the column, or that it walks by on its own, or
 * round whom it gathers. Steps with the same way go on with the same column; a step without `march` has none, and so has the end of the job.
 */
export interface MarchWish { /** the way it goes: places, start to end */ route: string[]; /** it follows this person */ lead?: string; /** it walks on its own at this pace (m/s) */ walk?: number; /** it comes together round this person */ gather?: string; /** how wide the half circle is (m) */ r?: number }
export interface MarchSim { begin(o: { route: { x: number; z: number }[] }): number; lead(x: number, z: number): void; walk(speed: number): void; gather(x: number, z: number, r?: number, yaw?: number): void; end(): void; readonly running: boolean }
type At = { x: number; z: number } | null;
export function createMarchGlue(d: { sim(): MarchSim | undefined; place(ref: string): At; who(id: string): At }) {
  let way = '', gathered = '', tryAt = 0;
  return {
    /** each frame: the active step's wish and its key; null when no job runs or the step has none */
    update(dt: number, key: string, wish: MarchWish | null | undefined) {
      const m = d.sim(); if (!m) return; tryAt -= dt;
      if (!wish) { if (way) { m.end(); way = gathered = ''; } return; }
      // a column that has gathered does not form up again by itself: the next way, or the same one tried again, is a new one
      const w = wish.route.join('|'); if (way && (w !== way || !m.running || (gathered && !wish.gather))) { m.end(); way = gathered = ''; }
      if (!way) {
        if (tryAt > 0) return; tryAt = 1; let at = wish.route.map((r) => d.place(r)).filter((q): q is { x: number; z: number } => !!q); if (at.length < 2) return;
        // gathering from a saved game or after Retry: they come the last few steps, not the whole way
        if (wish.gather) { const b = at[at.length - 1], a = at[at.length - 2], L = Math.hypot(b.x - a.x, b.z - a.z) || 1, k = Math.min(1, 14 / L); at = [{ x: b.x + (a.x - b.x) * k, z: b.z + (a.z - b.z) * k }, b]; }
        if (!m.begin({ route: at })) return; way = w;
      }
      if (wish.gather) { const q = d.who(wish.gather); if (q && gathered !== key) { gathered = key; m.gather(q.x, q.z, wish.r ?? 12); } return; }
      if (wish.lead) { const q = d.who(wish.lead); if (q) m.lead(q.x, q.z); return; }
      m.walk(wish.walk ?? 0);
    },
  };
}
