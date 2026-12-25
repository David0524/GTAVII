/**
 * Facade openings for a unit: the single source of truth for where the facade must be cut
 * (street door, recessed alcove, display windows, transom). Used by the interior generators,
 * the test-scene shells and (via ENGINE_REQUESTS) the engine's facade builder, so the hole in
 * the outside wall always matches the reveals inside.
 *
 * Coordinates: s along the unit's frontage (0..w from the unit origin), y above the unit floor.
 */
import type { UnitRec } from './indexFormat';
import { isCoreKind } from './indexFormat';
import { sliceUnit, bayEdges } from './slice';

export interface FacadeOpening { s0: number; s1: number; y0: number; y1: number; kind: 'door' | 'alcove' | 'window' | 'transom' }
export type Era = 'original' | 'deco' | 'modern';

function h(seed: number, k: number) { let x = Math.imul(seed ^ (k * 0x9e3779b9), 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16; return (x >>> 0) / 4294967296; }

/** Storefront remodel era from the building year and the unit seed (deterministic). */
export function unitEra(u: UnitRec, year: number): Era {
  const r = h(u.seed, 1), r2 = h(u.seed, 2);
  if (year < 1915) return r < 0.45 ? 'modern' : r2 < 0.4 ? 'deco' : 'original';
  if (year < 1940) return r < 0.5 ? 'modern' : 'deco';
  return 'modern';
}
/** Ground-floor ceiling height for a unit's building. */
export const groundCeiling = (fh: number) => Math.max(3.2, Math.min(4.6, fh * 1.12));
export const DOOR_H = 2.25;
export const PARTY_INSET = 0.12;
/** Pennington ER ambulance recess span along the frontage (3 m, at the end farther from the street door), or null if it will not fit. */
export function ambulanceSpan(u: UnitRec): [number, number] | null {
  const dt = u.door.t, dw = u.door.w, right = dt <= u.w / 2;
  const s0 = right ? u.w - PARTY_INSET - 0.45 - 3.0 : PARTY_INSET + 0.45, s1 = s0 + 3.0;
  return (right ? s0 > dt + dw / 2 + 2.0 : s1 < dt - dw / 2 - 2.0) ? [s0, s1] : null;
}

/** story rooms that are shops: display windows either side of the door, like any shop */
export const SHOP_HEROES = new Set(['interior.seoul_star', 'interior.kafeneio', 'interior.lucky_quarter', 'interior.zelnicks']);
const HERO_WINDOWS: Record<string, { sill: number; w: number; gap: number }> = {
  'interior.station_house_desk': { sill: 0.95, w: 1.2, gap: 1.0 },
  'interior.bank_branch': { sill: 0.8, w: 1.5, gap: 0.9 },
};
/** Street doors wider than the unit door's record: the arena's 8th Ave entrance (exteriors builds doors, canopy and lettering to this size) */
export const HERO_DOORS: Record<string, { w: number; h: number; transom: [number, number] }> = { 'interior.velvet_moon_lobby': { w: 1.6, h: 2.25, transom: [2.33, 2.7] }, 'interior.penn_station_concourse': { w: 3.6, h: 2.6, transom: [2.68, 3.1] } };
/** units nobody walks into: a counter open to the street. No door, no opening, no 'Go in' */
export const OPEN_COUNTERS = new Set(['interior.perla_canton']);
export function facadeOpenings(u: UnitRec, year: number, fh: number): FacadeOpening[] {
  const sl = sliceUnit(u); if (sl) return sliceOpenings(sl, groundCeiling(fh));
  if (OPEN_COUNTERS.has(u.id)) return [];   // a counter window, drawn whole by exteriors' front
  const H = groundCeiling(fh), era = unitEra(u, year);
  const dt = u.door.t, dw = u.door.w, recess = u.door.recess;
  const winTop = Math.min(H - 0.35, 2.9);
  const out: FacadeOpening[] = [];
  if (isCoreKind(u.kind) || u.kind === 'pool_hall' || u.kind === 'gym' || u.kind === 'cinema_lobby' || (u.kind === 'hero' && !SHOP_HEROES.has(u.id))) {
    // Grand Central, 42nd St: three pairs of bronze doors 4.2 m apart, each under its grille (exteriors' terminal.ts leaves these bays open)
    if (u.id === 'interior.grand_central_concourse') return [0, -4.2, 4.2].flatMap((q): FacadeOpening[] => [{ s0: dt + q - 1.5, s1: dt + q + 1.5, y0: 0, y1: 2.5, kind: 'door' }, { s0: dt + q - 1.5, s1: dt + q + 1.5, y0: 2.62, y1: 3.6, kind: 'transom' }]);
    // the Hotel McAlpin: three pairs of doors, a light at each side, one transom over the five (gen/heroes/mcalpin.ts builds them; exteriors leave the bay open)
    if (u.id === 'interior.mcalpin_lobby') return [...[-1.72, 0, 1.72].map((q): FacadeOpening => ({ s0: dt + q - 0.8, s1: dt + q + 0.8, y0: 0, y1: 2.45, kind: 'door' })), { s0: dt - 3.13, s1: dt - 2.63, y0: 0.45, y1: 2.45, kind: 'window' }, { s0: dt + 2.63, s1: dt + 3.13, y0: 0.45, y1: 2.45, kind: 'window' }, { s0: dt - 3.13, s1: dt + 3.13, y0: 2.57, y1: 3.55, kind: 'transom' }];
    const big = HERO_DOORS[u.id]; if (big) return [{ s0: dt - big.w / 2, s1: dt + big.w / 2, y0: 0, y1: big.h, kind: 'door' }, { s0: dt - big.w / 2, s1: dt + big.w / 2, y0: big.transom[0], y1: big.transom[1], kind: 'transom' }];
    const wide = u.kind === 'garage';
    out.push({ s0: dt - dw / 2, s1: dt + dw / 2, y0: 0, y1: wide ? 3.6 : DOOR_H, kind: 'door' });
    if (!wide && winTop - DOOR_H > 0.4) out.push({ s0: dt - dw / 2, s1: dt + dw / 2, y0: DOOR_H + 0.08, y1: winTop, kind: 'transom' });
    // Pennington General's ambulance entrance: an open drive-up recess at the frontage end away from the street door
    if (u.id === 'interior.pennington_er') { const a = ambulanceSpan(u); if (a) out.push({ s0: a[0], s1: a[1], y0: 0, y1: Math.min(H - 0.15, 3.0), kind: 'alcove' }); }
    // tall street windows either side of the door on the heroes that read as civic street-fronts (oversight 9 Dec: the
    // precinct and bank had none, so no street view and no sun). The interior glazes them and makes them street portals
    // (gen/vertical.ts streetWindows); the exterior cuts the same openings (world/openings.ts)
    if (HERO_WINDOWS[u.id]) {
      const { sill: ws, w: ww, gap } = HERO_WINDOWS[u.id], lo = PARTY_INSET + 0.5, hi = u.w - PARTY_INSET - 0.5;
      for (let x = lo; x + ww <= hi; x += ww + gap) if (x + ww < dt - dw / 2 - 0.6 || x > dt + dw / 2 + 0.6) out.push({ s0: x, s1: x + ww, y0: ws, y1: winTop, kind: 'window' });
    }
    return out;
  }
  const sill = u.kind === 'bar' ? 0.9 : era === 'modern' ? 0.35 : 0.55;
  const alcW = recess > 0 ? dw + 1.0 : dw;
  const a0 = dt - alcW / 2, a1 = dt + alcW / 2;
  out.push({ s0: a0, s1: a1, y0: 0, y1: recess > 0 ? winTop : DOOR_H, kind: recess > 0 ? 'alcove' : 'door' });
  for (const [s0, s1] of [[PARTY_INSET + 0.3, a0 - 0.2], [a1 + 0.2, u.w - PARTY_INSET - 0.3]] as [number, number][]) {
    if (s1 - s0 < 0.7) continue;
    out.push({ s0, s1, y0: sill, y1: winTop, kind: 'window' });
  }
  if (recess === 0 && winTop - DOOR_H > 0.4) out.push({ s0: a0, s1: a1, y0: DOOR_H + 0.08, y1: winTop, kind: 'transom' });
  return out;
}

/** Madison Square slice units (slice.ts): glass in every bay between the exteriors' piers (0.55 m wide, a 0.55 m bulkhead),
 *  the door centred in its bay with a transom over it and glass either side when the bay leaves room. */
function sliceOpenings(sl: NonNullable<ReturnType<typeof sliceUnit>>, H: number): FacadeOpening[] {
  const e = bayEdges(sl.face), out: FacadeOpening[] = [], top = Math.min(H - 0.3, sl.face.head ?? 3.6), PIER = 0.275;
  const dh = sl.face.doorH ?? (sl.doorW > 1.2 ? 2.6 : 2.3), d0 = sl.doorS - sl.doorW / 2, d1 = sl.doorS + sl.doorW / 2;
  for (let i = Math.max(0, sl.def.from); i <= Math.min(e.length - 2, sl.def.to); i++) {
    const q0 = +(sl.s1 - e[i + 1] + PIER).toFixed(3), q1 = +(sl.s1 - e[i] - PIER).toFixed(3);
    if (i === sl.def.door) {
      out.push({ s0: d0, s1: d1, y0: 0, y1: dh, kind: 'door' });
      if (top - dh > 0.4) out.push({ s0: d0, s1: d1, y0: dh + 0.08, y1: top, kind: 'transom' });
      if (d0 - 0.12 - q0 >= 0.6) out.push({ s0: q0, s1: d0 - 0.12, y0: 0.55, y1: top, kind: 'window' });
      if (q1 - d1 - 0.12 >= 0.6) out.push({ s0: d1 + 0.12, s1: q1, y0: 0.55, y1: top, kind: 'window' });
    } else out.push({ s0: q0, s1: q1, y0: 0.55, y1: top, kind: 'window' });
  }
  const W = sl.s1 - sl.s0; if (sl.def.span) for (const o of out) if (o.kind === 'window') { o.s0 = Math.max(o.s0, 0.25); o.s1 = Math.min(o.s1, W - 0.25); }   // a neighbor's hall took a little of the bay
  return out.filter((o) => o.s1 - o.s0 > 0.3).sort((p, q) => p.s0 - q.s0);
}
