/**
 * Environmental foreshadowing (narrative content/foreshadow.json + barks.foreshadow): overheard talk near a side
 * quest's place before the player has met the quest, and `<quest>_after` lines once it has resolved.
 *
 *  - Where: narrative writes places as words. ANCHORS below maps each context to something audio can locate:
 *    a street (the nearest point of that street to the listener), an avenue between two cross streets, a place
 *    from content/places.json ("W 29th St & 8th Ave", or a street between two avenues), live vendors of a type,
 *    or the brownout. Three contexts have no position anywhere yet and stay silent (listed in AUDIO_PROGRESS).
 *  - When: within 30 m of the anchor, outdoors, the quest in the right state (gameplay calls
 *    `audio.questState(id, 'before' | 'discovered' | 'after')`; unknown quests count as 'before'). One line per
 *    context per 5 minutes, one foreshadow line city-wide per 45 s; positional, subtitled as overheard.
 */
import type { Env } from '../env';
import type { Vec3 } from '../config';
import type { StreetRec, Intersection } from '../acoustics/geometry';
import { hyp } from '../core/hyp';

type Anchor =
  | { street: string } | { avenue: string; from: number; to: number } | { place: string | string[] }
  | { vendor: string | null; nearAvenue?: string } | { brownout: true } | { dynamic: true };

/** context -> anchor. Comments quote narrative's `where`. */
export const ANCHORS: Record<string, Anchor> = {
  pigeon_commodore: { street: 'West 29th Street' },            // W 29th St sidewalk
  pigeon_commodore_after: { street: 'West 29th Street' },
  photo_night_desk: { vendor: 'newsstand' },                    // Near any newsstand
  the_lost_husband: { place: 'loc.kafeneio' },                  // Kafeneio, W 30s
  four_pianos: { street: 'West 35th Street' },                  // W 35th St
  garment_rush: { avenue: '7th Avenue', from: 35, to: 40 },     // 7th Ave, garment blocks
  numbers_runner: { place: 'loc.poole_shine' },                 // Earl's shine stand (the Deuce)
  hill_races: { avenue: 'Park Avenue', from: 34, to: 40 },      // Cab stands near Murray Hill (approximate: Park Ave in the E 30s)
  otb_tips: { place: ['loc.penn_hack_stand', 'loc.cop_bar'] }, // Cab fares and bar regulars
  purse_snatch: { street: 'West 34th Street' },                 // W 34th St shoppers
  monte: { street: 'West 42nd Street' },                        // W 42nd St
  tar_beach: { street: 'West 32nd Street' },                    // W 32nd St walk-up stoop
  bryant_brawl: { place: 'loc.bryant_park' },                   // Bryant Park
  old_beat: { place: 'loc.station_house' },                     // Station house steps
  insomnia_drives: { place: 'loc.varelas_apartment' },          // Nick's doorman
  water_tank_radio: { avenue: '9th Avenue', from: 26, to: 42 }, // A 9th Ave stoop
  water_tank_radio_after: { avenue: '9th Avenue', from: 26, to: 42 },
  brownout_relief: { brownout: true },                          // Brownout streets
  vendor_tipsters: { vendor: 'hot_dog' },                       // Hot-dog carts
  cart_racket: { vendor: null, nearAvenue: '8th Avenue' },      // Carts on Eighth Ave
  permit_fight: { place: 'loc.herald_sq_store' },               // Herald Square shoppers
  whispering_corner: { place: 'loc.grand_central' },            // Grand Central information booth (heard at the terminal's corner)
  platform_dip_vendor: { vendor: null },                        // Any vendor near a subway entrance (any vendor until subway entrances are known)
  club_crisis: { place: 'loc.arden_hotel' },                    // Rita's bar: the lobby bar of the Hotel Arden (589 8th Ave, interiors)
  collections_marked: { place: 'loc.calloway_car' },           // Calloway's parked car: east kerb of 5th Ave, W 33rd-34th (narrative places.json); a runtime anchor overrides it
};

const RANGE = 30, GAP = 45, PER_CONTEXT = 300;
const norm = (n: string) => n.replace(/^W /, 'West ').replace(/^E /, 'East ').replace(/ St$/, ' Street').replace(/ Ave$/, ' Avenue').trim();

export class Foreshadow {
  private entries: { quest: string; state: 'before' | 'after'; context: string }[] = [];
  private places = new Map<string, [number, number]>();
  private states = new Map<string, string>();
  private last = new Map<string, number>(); private lastAny = -1e9; private t = 0;
  contentEnabled = true;
  stats = { lines: 0, contexts: 0, unresolved: [] as string[], missingPlaces: [] as string[], missingStreets: [] as string[], heard: [] as string[] };

  constructor(private env: Env, private streets: () => StreetRec[], private inters: () => Intersection[], private vendorsAt: (type: string | null) => Vec3[], private bark: (context: string, at: () => Vec3) => Promise<boolean>, private baseUrl: string) {}

  async load() {
    if (!this.contentEnabled) return;
    const get = async (f: string) => { try { const r = await fetch(`${this.baseUrl}content/${f}`); return r.ok && (r.headers.get('content-type') ?? '').includes('json') ? r.json() : null; } catch { return null; } };
    const [fs, pl] = await Promise.all([get('foreshadow.json'), get('places.json')]);
    for (const e of fs?.entries ?? []) if (e.kind === 'bark' && e.context) this.entries.push({ quest: e.quest, state: e.state === 'after' ? 'after' : 'before', context: e.context });
    for (const p of pl?.places ?? []) { const xz = this.resolvePlace(p.at, p.between); if (xz) this.places.set(p.id, xz); }
    this.stats.contexts = this.entries.length;
    this.stats.unresolved = this.entries.filter((e) => !ANCHORS[e.context]).map((e) => e.context);
    // Places named in ANCHORS that didn't resolve against the map (a typo or a renamed place would show up here).
    this.stats.missingPlaces = Object.values(ANCHORS).flatMap((x) => ('place' in x ? [x.place].flat() : [])).filter((id) => !this.places.has(id));
    this.stats.missingStreets = Object.values(ANCHORS).flatMap((x) => ('street' in x ? [x.street] : 'avenue' in x ? [x.avenue] : [])).filter((n) => !this.streets().some((st) => st.n === n));
  }

  private dynamic = new Map<string, () => Vec3 | null>();
  /** A runtime anchor for a context (e.g. collections_marked: Calloway's car, `() => car.position` once it spawns; null removes it). */
  setAnchor(context: string, at: (() => Vec3 | null) | null) { if (at) this.dynamic.set(context, at); else this.dynamic.delete(context); }

  /** 'discovered' silences the before-lines; 'after' switches to the `<quest>_after` lines. */
  questState(id: string, state: 'before' | 'discovered' | 'after') { this.states.set(id, state); this.states.set(id.replace(/^mission\.side_/, ''), state); }

  private corners = new Map<string, [number, number] | null>(); // places share corners: solve each pair once
  private intersection(a: string, b: string): [number, number] | null {
    const A = norm(a), B = norm(b), key = `${A}|${B}`; // ordered: the first crossing found depends on which street is walked first
    if (this.corners.has(key)) return this.corners.get(key)!;
    const r = this.solveCorner(A, B); this.corners.set(key, r); return r;
  }
  private solveCorner(A: string, B: string): [number, number] | null {
    for (const it of this.inters()) if ((it.a === A && it.b === B) || (it.a === B && it.b === A)) return [it.x, it.z];
    // Not in the intersection table (e.g. where Broadway crosses at a shallow angle): intersect the two centrelines.
    const segs = (n: string) => this.streets().filter((st) => st.n === n), SA = segs(A), SB = segs(B); // once (re-filtered per point: 8 MB at load)
    for (const s1 of SA) for (const s2 of SB) for (let i = 2; i < s1.p.length; i += 2) for (let j = 2; j < s2.p.length; j += 2) {
      const ax = s1.p[i - 2], az = s1.p[i - 1], bx = s1.p[i], bz = s1.p[i + 1], cx = s2.p[j - 2], cz = s2.p[j - 1], dx = s2.p[j], dz = s2.p[j + 1];
      const den = (bx - ax) * (dz - cz) - (bz - az) * (dx - cx); if (Math.abs(den) < 1e-9) continue;
      const t = ((cx - ax) * (dz - cz) - (cz - az) * (dx - cx)) / den, u = ((cx - ax) * (bz - az) - (cz - az) * (bx - ax)) / den;
      if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return [ax + t * (bx - ax), az + t * (bz - az)];
    }
    // Still nothing (the map's Broadway has a gap at Herald Square): the closest approach of the two, if within 80 m.
    let best: [number, number] | null = null, bd = 80;
    for (const s1 of SA) for (let i = 0; i < s1.p.length; i += 2) for (const s2 of SB) for (let j = 0; j < s2.p.length; j += 2) {
      const d = hyp(s1.p[i] - s2.p[j], s1.p[i + 1] - s2.p[j + 1]); if (d < bd) { bd = d; best = [(s1.p[i] + s2.p[j]) / 2, (s1.p[i + 1] + s2.p[j + 1]) / 2]; }
    }
    return best;
  }
  /** "W 29th St & 8th Ave" -> the corner; "W 31st St" between ["7th Ave", "8th Ave"] -> mid-block. */
  private resolvePlace(at: string, between?: string[]): [number, number] | null {
    if (!at) return null;
    const parts = at.split('&').map((x) => x.trim());
    if (parts.length >= 2) return this.intersection(parts[0], parts[1]);
    if (between?.length === 2) { const p = this.intersection(at, between[0]), q = this.intersection(at, between[1]); if (p && q) return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; }
    return null;
  }
  /** Nearest point of a named street to (x, z), optionally limited to a cross-street range for avenues. */
  private nearestOn(name: string, x: number, z: number, range?: [number, number]): [number, number] | null {
    let best: [number, number] | null = null, bd = Infinity;
    const zr = range ? [this.env.map.z(range[0]), this.env.map.z(range[1])].sort((p, q) => p - q) : null;
    for (const s of this.streets()) {
      if (s.n !== name) continue;
      for (let k = 2; k < s.p.length; k += 2) {
        const ax = s.p[k - 2], az = s.p[k - 1], bx = s.p[k], bz = s.p[k + 1], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
        const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)); let px = ax + u * dx, pz = az + u * dz;
        if (zr) pz = Math.max(zr[0], Math.min(zr[1], pz));
        const d = hyp(px - x, pz - z); if (d < bd) { bd = d; best = [px, pz]; }
      }
    }
    return best;
  }

  /** Where this context can be heard from the listener right now (nearest anchor point), or null. */
  anchor(context: string, x: number, z: number): [number, number] | null {
    const a = ANCHORS[context]; if (!a) return null;
    if ('street' in a) return this.nearestOn(a.street, x, z);
    if ('avenue' in a) return this.nearestOn(a.avenue, x, z, [a.from, a.to]);
    if (this.dynamic.has(context)) { const p = this.dynamic.get(context)!(); if (p) return [p[0], p[2]]; }
    if ('place' in a) { let best: [number, number] | null = null, bd = Infinity; for (const id of [a.place].flat()) { const p = this.places.get(id); if (p) { const d = hyp(p[0] - x, p[1] - z); if (d < bd) { bd = d; best = p; } } } return best; }
    if ('vendor' in a) {
      let best: [number, number] | null = null, bd = Infinity;
      for (const v of this.vendorsAt(a.vendor)) {
        if (a.nearAvenue) { const q = this.nearestOn(a.nearAvenue, v[0], v[2]); if (!q || hyp(q[0] - v[0], q[1] - v[2]) > 30) continue; }
        const d = hyp(v[0] - x, v[2] - z); if (d < bd) { bd = d; best = [v[0], v[2]]; }
      }
      return best;
    }
    if ('brownout' in a) return this.env.power(x, z) === 'off' ? [x + 6, z + 4] : null;
    if ('dynamic' in a) { const p = this.dynamic.get(context)?.(); return p ? [p[0], p[2]] : null; }
    return null;
  }

  update(dt: number) {
    if (!this.env.live || !this.entries.length || this.env.interior) return;
    if ((this.t -= dt) > 0) return; this.t = 2;
    const now = this.env.ctx.currentTime; if (now - this.lastAny < GAP) return;
    const __p1 = this.env.vm.listener.position, x = __p1[0], z = __p1[2];
    let pick: { context: string; at: [number, number]; d: number } | null = null;
    for (const e of this.entries) {
      const st = this.states.get(e.quest) ?? this.states.get(e.context.replace(/_after$/, '')) ?? 'before';
      if (st !== e.state) continue;
      if (now - (this.last.get(e.context) ?? -1e9) < PER_CONTEXT) continue;
      const at = this.anchor(e.context, x, z); if (!at) continue;
      const d = hyp(at[0] - x, at[1] - z); if (d > RANGE) continue;
      if (!pick || d < pick.d) pick = { context: e.context, at, d };
    }
    if (!pick) return;
    // Overheard from a couple of metres off the anchor (passers-by, a stoop, the stand), not from the listener's ear.
    const a = this.env.rng.range(0, Math.PI * 2), r = this.env.rng.range(2, 4);
    const p: Vec3 = [pick.at[0] + Math.cos(a) * r, 0, pick.at[1] + Math.sin(a) * r]; p[1] = this.groundAt(p[0], p[2]) + 1.6;
    this.last.set(pick.context, now); this.lastAny = now;
    void this.bark(pick.context, () => p).then((ok) => { if (ok) { this.stats.lines++; this.stats.heard.push(pick!.context); } });
  }
  groundAt: (x: number, z: number) => number = () => 0;
}
