/**
 * Which street lamps own a shadow map (pure, tests/lampShadows.test.ts). Lamps and houses never move, so a map drawn once stays right; only the
 * choice of lamps follows the player. A map is handed on only when its lamp has faded out, so nothing jumps.
 */
export interface MapSlot { /** lamp id, -1 free */ id: number; /** drawn at least once for this lamp */ drawn: boolean; /** 0..1: how much of its shadow is shown */ fade: number; /** frames since it was drawn */ age: number; /** the city has changed since: draw it again soon, showing the old map until then */ stale?: boolean }
export const freeSlot = (): MapSlot => ({ id: -1, drawn: false, fade: 0, age: 0 });

/** Give the free maps to the wanted lamps nobody holds (nearest first) and move every fade by one step. `rate`: per second */
export function stepMaps(slots: MapSlot[], want: readonly number[], dt: number, rate = 1.5) {
  const wanted = new Set(want), held = new Set(slots.map((s) => s.id));
  for (const s of slots) {
    s.age++;
    if (s.id < 0) continue;
    if (wanted.has(s.id)) { if (s.drawn) s.fade = Math.min(1, s.fade + dt * rate); continue; }
    s.fade = Math.max(0, s.fade - dt * rate);
    if (s.fade === 0) { s.id = -1; s.drawn = false; }
  }
  for (const id of want) { if (held.has(id)) continue; const s = slots.find((q) => q.id < 0); if (!s) break; s.id = id; s.drawn = false; s.fade = 0; s.age = 0; }
}

/** the map to draw this frame, -1 none: first one never drawn, in the order of `want`; else the oldest, every `refresh` frames (houses stream in, doors open) */
export function nextMap(slots: readonly MapSlot[], want: readonly number[], frame: number, refresh: number): number {
  for (const id of want) { const k = slots.findIndex((s) => s.id === id && !s.drawn); if (k >= 0) return k; }
  for (const id of want) { const k = slots.findIndex((s) => s.id === id && s.stale); if (k >= 0) return k; }
  if (frame % refresh) return -1;
  let best = -1; slots.forEach((s, k) => { if (s.drawn && s.id >= 0 && (best < 0 || s.age > slots[best].age)) best = k; });
  return best;
}

/** The nearest lamps also show people and cars: which of the few live maps follows which lamp's map. A pair stays together while it can.
 *  `of[m]`: the map that live map m follows, -1 none. Returns the live maps to redraw now: newcomers first, then the longest unseen, `most` at a time */
export function stepLive(of: number[], ages: number[], near: readonly number[], most: number): number[] {
  const want = new Set(near); of.forEach((k, m) => { ages[m]++; if (k >= 0 && !want.has(k)) { of[m] = -1; ages[m] = 0; } });
  for (const k of near) { if (of.includes(k)) continue; const m = of.indexOf(-1); if (m < 0) break; of[m] = k; ages[m] = 1e9; }
  const due = of.map((k, m) => ({ k, m })).filter((q) => q.k >= 0).sort((a, b) => ages[b.m] - ages[a.m]).slice(0, most).map((q) => q.m); for (const m of due) ages[m] = 0;
  return due;
}

/** what the lamp table carries for a lamp: 0 no map, else map + 1 + fade (never a whole step up) */
export const mapCode = (map: number, fade: number) => (map < 0 || fade <= 0 ? 0 : map + 1 + Math.min(1, fade) * 0.99);

/** the map looks straight down from the head: half its width is this many times the drop, so its rim is 71.6 degrees off the vertical */
export const SPREAD = 3;
export const NEAR = 0.35, FAR = 24;
/** where point (dx, drop, dz) from a head falls in its map, and the depth stored there for something at that place. A point beside or above the rim is
 *  slid down to the rim: walls stand upright, so whatever stands before the lowered point stands before the real one too */
export function mapPoint(dx: number, drop: number, dz: number) {
  const m = Math.max(Math.abs(dx), Math.abs(dz)), d = Math.max(drop, m / (SPREAD * 0.985), NEAR * 1.02);
  return { u: 0.5 + dx / (d * SPREAD) / 2, v: 0.5 + dz / (d * SPREAD) / 2, depth: FAR / (FAR - NEAR) - (FAR * NEAR) / ((FAR - NEAR) * d) };
}
