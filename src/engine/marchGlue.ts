/**
 * The march up Broadway (M28; sim/march.ts) as the story's steps want it: an objective's `march` says who leads the column, or that it walks by on its own, or
 * round whom it gathers. Steps with the same way go on with the same column; a step without `march` has none, and so has the end of the job.
 */
type P = { x: number; z: number };
export interface MarchWish {
  /** the way it goes: places, start to end */ route: string[];
  /** it follows this person */ lead?: string;
  /** it walks on its own at this pace (m/s) */ walk?: number;
  /** its head begins this far (m) short of the player instead of at the start of its way: he sees it come */ ahead?: number;
  /** a talk of the step waits until its head is this near him (m) */ near?: number;
  /** he hurries on to where it ends: once he is well before it, it is there already */ meet?: boolean;
  /** who walks in it (npc archetypes), the first `once` of them one time each */ mix?: string[]; once?: number;
  /** it comes together round this person */ gather?: string; /** how wide the half circle is (m) */ r?: number }
export interface MarchSim { begin(o: { route: P[]; mix?: string[]; once?: number }): number; lead(x: number, z: number): void; walk(speed: number): void; gather(x: number, z: number, r?: number, yaw?: number): void; end(): void; view?(): { front: P }; readonly running: boolean; /** how many there are; those too far from the player are taken away */ readonly size?: number }
const dist = (a: P, b: P) => Math.hypot(a.x - b.x, a.z - b.z), near = (a: P | null, b: P | null, r: number) => !!a && !!b && dist(a, b) < r;
/** how far along the line the point nearest to q is, how far q is off it, and the length of all */
function along(R: P[], q: P) { let s = 0, best = 0, bd = Infinity; for (let i = 1; i < R.length; i++) { const a = R[i - 1], b = R[i], L = dist(a, b) || 1, t = Math.max(0, Math.min(1, ((q.x - a.x) * (b.x - a.x) + (q.z - a.z) * (b.z - a.z)) / (L * L))), d = Math.hypot(q.x - a.x - (b.x - a.x) * t, q.z - a.z - (b.z - a.z) * t); if (d < bd) { bd = d; best = s + t * L; } s += L; } return { s: best, total: s, off: bd }; }
/** the line from `from` m on */
export function rest(R: P[], from: number): P[] { let s = 0; for (let i = 1; i < R.length; i++) { const L = dist(R[i - 1], R[i]); if (s + L > from) { const k = Math.max(0, (from - s) / L); return [{ x: R[i - 1].x + (R[i].x - R[i - 1].x) * k, z: R[i - 1].z + (R[i].z - R[i - 1].z) * k }, ...R.slice(i)]; } s += L; } return R.slice(-2); }
/** the player is this far before its head: he will be there first */
const BEFORE = 30, STOP_SHORT = 12, /** nearer than this to the end when they are moved there: people farther off are not kept */ SEEN = 80;
export function createMarchGlue(d: { sim(): MarchSim | undefined; place(ref: string): P | null; who(id: string): P | null; player(): P }) {
  let way = '', gathered = '', tryAt = 0, met = false, round: P | null = null, led: string | undefined, closing = 0;
  const head = () => { const m = d.sim(); return way && m?.running ? m.view?.().front ?? null : null; };
  return {
    /** how far its head is from the player (m); Infinity: there is none */
    distance() { const h = head(); return h ? dist(h, d.player()) : Infinity; },
    /** each frame: the active step's wish and its key; null when no job runs or the step has none */
    update(dt: number, key: string, wish: MarchWish | null | undefined) {
      const m = d.sim(); if (!m) return; tryAt -= dt; const off = () => { m.end(); way = gathered = ''; met = false; tryAt = 0; };
      // the fight is lost and the job with it: they close round her for the seconds till the card, and are gone after that
      if (!wish) { if (!way) return; const q = !key && led ? d.who(led) : null; if (q && !closing && !gathered) { closing = 8; gathered = 'closing'; m.gather(q.x, q.z, 8); return; } if (!key && closing > 0 && (closing -= dt) > 0) return; off(); closing = 0; led = undefined; return; }
      closing = 0; led = wish.lead;
      const w = wish.route.join('|'), all = wish.route.map((r) => d.place(r)).filter((q): q is P => !!q);
      // a column that has gathered does not form up again by itself: the next way, or the same one tried again, is a new one. And one that is still far off when it is to stand round her is brought there
      const her = wish.gather ? d.who(wish.gather) : null, late = !!wish.gather && !wish.walk && !!head() && (gathered ? !!her && !near(her, head(), 45) : all.length > 1 && dist(head()!, all[all.length - 1]) > 45);
      if (way && (w !== way || !m.running || m.size === 0 /* (he went too far from them) */ || (gathered && !wish.gather) || late)) off();
      if (!way) {
        if (tryAt > 0) return; tryAt = 1; let at = all; if (at.length < 2) return; const T = along(at, d.player());
        if (wish.gather && !wish.walk) at = rest(at, T.total - 14); // from a saved game or after Retry: they come the last few steps, not the whole way
        // (the lead is being switched: the player is still the one before, at 34th and Seventh, and the column began past Nick)
        else if (wish.ahead && T.off > 45) { tryAt = 0; return; }
        else if (wish.ahead) at = rest(at, Math.max(0, Math.min(T.total - 14, T.s - wish.ahead)));
        if (!m.begin({ route: at, ...(wish.mix ? { mix: wish.mix, once: wish.once ?? 0 } : {}) })) return; way = w;
      }
      if (wish.gather && !(wish.walk && gathered === '' && !near(d.who(wish.gather), head(), 25)) /* (on the way to her: they walk on until they are there) */) { const key = `at ${wish.gather}`, q = d.who(wish.gather); /* (she is put on the sidewalk a moment later than the step begins, and not where its place is) */ if (q && (gathered !== key || !round || dist(q, round) > 3)) { gathered = key; round = { x: q.x, z: q.z }; m.gather(q.x, q.z, wish.r ?? 12); } return; }
      if (wish.lead) { const q = d.who(wish.lead); if (q) m.lead(q.x, q.z); return; }
      if (wish.meet && !met) { const h = head(), T = along(all, d.player()); if (h && T.s - along(all, h).s > BEFORE && T.total - T.s < SEEN) { met = true; const e = rest(all, T.total - STOP_SHORT)[0]; m.lead(e.x, e.z); } }
      m.walk(met ? 0 : wish.walk ?? 0);
    },
  };
}
