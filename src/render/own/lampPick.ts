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

/** a live map: the copy of a nearby lamp's map with people and cars in it. `of`: the map it follows, -1 free; `fade`: how much of its own it shows */
export interface LiveMap { of: number; drawn: boolean; fade: number; age: number }
export const freeLive = (): LiveMap => ({ of: -1, drawn: false, fade: 0, age: 0 });
/** Live maps follow the nearest lamps (`near`: their maps, nearest first). One that is no longer near fades out before it is handed on, a new one fades in
 *  once drawn: people's shadows would jump some 15 m from the eye otherwise. Returns those to redraw now, newcomers first, then the longest unseen */
export function stepLive(live: LiveMap[], near: readonly number[], most: number, dt: number, rate = 2.5): number[] {
  const want = new Set(near);
  for (const m of live) { m.age++; if (m.of < 0) continue; if (want.has(m.of)) { if (m.drawn) m.fade = Math.min(1, m.fade + dt * rate); } else { m.fade = Math.max(0, m.fade - dt * rate); if (m.fade === 0) { m.of = -1; m.drawn = false; } } }
  for (const k of near) { if (live.some((m) => m.of === k)) continue; const m = live.find((q) => q.of < 0); if (!m) break; m.of = k; m.drawn = false; m.fade = 0; m.age = 1e9; }
  const due = live.map((m, k) => ({ m, k })).filter((q) => q.m.of >= 0).sort((a, b) => b.m.age - a.m.age).slice(0, most); for (const q of due) { q.m.age = 0; q.m.drawn = true; }
  return due.map((q) => q.k);
}

/** What the lamp table carries for a lamp, in one number: 0 no map; else map + 1, 64 x (live map + 1), 512 x the live map's fade in 63 steps, and after the
 *  point the fade (never a whole step up). `live` counts from 0 among the live maps. Fits a 32 bit float */
export const mapCode = (map: number, fade: number, live = -1, liveFade = 0) => (map < 0 || fade <= 0 ? 0 : map + 1 + (live >= 0 && liveFade > 0 ? 64 * (live + 1) + 512 * Math.round(Math.min(1, liveFade) * 63) : 0) + Math.min(1, fade) * 0.99);

/** the map looks straight down from the head: half its width is this many times the drop, so its rim is 71.6 degrees off the vertical */
export const SPREAD = 3;
export const NEAR = 0.35, FAR = 24;
/** where point (dx, drop, dz) from a head falls in its map, and the depth stored there for something at that place. A point beside or above the rim is
 *  slid down to the rim: walls stand upright, so whatever stands before the lowered point stands before the real one too */
export function mapPoint(dx: number, drop: number, dz: number) {
  const m = Math.max(Math.abs(dx), Math.abs(dz)), d = Math.max(drop, m / (SPREAD * 0.985), NEAR * 1.02);
  return { u: 0.5 + dx / (d * SPREAD) / 2, v: 0.5 + dz / (d * SPREAD) / 2, depth: FAR / (FAR - NEAR) - (FAR * NEAR) / ((FAR - NEAR) * d) };
}
