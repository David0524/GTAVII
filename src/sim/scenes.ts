/**
 * Small moments on ordinary corners (narrative's content/wonders.json and any list like it), staged from one table: a place, the hours
 * it may start, the weather, how many days between two, and who does what, step by step.
 *
 * Narrative's rules hold for all of them: at most one at a time, twenty minutes of play between two that the player was near; none during a
 * mission, a chase or a scare, and one under way breaks up; nobody turns to the player or waits for them; everyone is an adult of 25 or over.
 * A scene whose props somebody else draws starts only once they said so (`ready(id)`).
 *
 * Events: `scene` {id, phase: 'start' | 'cue' | 'end', cue?, ped?, line?, x, z}: a cue is a sound, a thing to draw or a line to say.
 */
import { hyp, projectOnPoly, sampleAt } from './geom';
import { WalkKind } from './laneFormat';
import { despawnPed, goFree, rejoinSidewalk, reproject, spawnPedNear } from './peds';
import { hiddenSpawn, type Ped, type SimCore } from './state';

/** one thing somebody does: walk to a point (metres from the scene's place: `out` along its facing, `side` to the right of it), hold still doing `act` for `secs`, or give a cue */
export type Beat = { go: [number, number]; pace?: number } | { act: string; secs: number; look?: 'place' | 'away' | number } | { cue: string; line?: string };
export interface Part {
  /** 'passerby': somebody who happens to be walking near; otherwise they're already there when the player comes round the corner (archetype ids, the first the game has) */
  who: 'passerby' | string[]; at?: [number, number]; /** seconds after the start */ after?: number; beats: Beat[]; /** a passerby at least this old-looking (their archetype), else anybody */
}
export interface Scene {
  id: string; /** start hours of the game's clock, e.g. [15, 23]; past midnight: [21, 26] */ hours: [number, number]; /** only in the first so many minutes of an hour or quarter */ on?: { every: number; for: number; only?: number[] };
  weather?: 'any' | 'dry' | 'clear' | 'wet' | 'afterRain'; /** the first and the last date it may start on */ days?: string[]; everyDays: number;
  /** where: points, or a kind of place the engine gave (`setPlaces`) */ at: { x: number; z: number; yaw?: number }[] | string; /** how near the player must be */ near?: number;
  /** how far off a passerby may be to be the one (16 m) */ reach?: number;
  parts: Part[]; /** needs somebody else's prop */ needs?: boolean; cue?: string;
}
interface Actor { part: Part; ped: number; k: number; t: number; begun: boolean; wait: number }
interface Live { scene: Scene; x: number; z: number; yaw: number; t0: number; cast: Actor[] }
type Place = { x: number; z: number; yaw?: number };

const GAP = 20 * 60, SEEN_R = 60;

/** What the sim stages of narrative's first ones; hours, weather and days between are theirs (`merge`). Those without a prop work as they are. */
export const STAGED: Scene[] = [
  { id: 'wonder.pay_phone', hours: [15, 23], everyDays: 4, at: 'payphone', near: 28, cue: 'ring', parts: [{ who: 'passerby', after: 9, beats: [{ go: [0.75, 0] }, { cue: 'pickUp' }, { act: 'use_payphone', secs: 5, look: 'place' },
    { cue: 'line', line: "Hello? … No. … No, he's not here. … No. He just left." }, { act: 'use_payphone', secs: 10, look: 'place' }, { cue: 'hangUp' }, { act: 'look', secs: 2, look: 'away' }] }] },
  { id: 'wonder.steam_warm', hours: [4.33, 5.17], weather: 'afterRain', everyDays: 5, at: 'steam', near: 90, cue: 'steam', needs: true, parts: [{ who: ['npc.worker', 'npc.office_cleaner'], at: [0.9, 0.3], beats: [{ act: 'stand', secs: 90, look: 'place' }] }] },
  { id: 'wonder.bronze_smiths', hours: [12, 19], on: { every: 60, for: 3, only: [12, 18] }, everyDays: 1, at: [{ x: -352, z: -893 }], near: 80, cue: 'bell', needs: true, parts: [{ who: 'passerby', after: 1.5, beats: [{ act: 'look', secs: 3, look: 'place' }, { cue: 'checkWatch' }, { act: 'check_watch', secs: 3 }] }] },
  { id: 'wonder.gold_street', hours: [20.08, 20.43], weather: 'clear', days: ['1974-07-11', '1974-07-15'], everyDays: 1, at: 'street_west', near: 70, cue: 'sunset', reach: 34, parts: [0, 1, 2, 4, 5, 7, 9, 12, 14].map((after, i) => ({ who: 'passerby' as const, after, beats: [{ act: i % 4 === 2 ? 'look' : 'stare', secs: 9 + (i * 7) % 16, look: Math.PI / 2 + ((i * 5) % 7 - 3) * 0.04 }] })) },
  { id: 'wonder.tower_quarters', hours: [21, 26], on: { every: 15, for: 2 }, weather: 'clear', everyDays: 1, at: 'seated', near: 60, cue: 'bells', parts: [] },
  { id: 'wonder.grinder', hours: [10.83, 11.5], weather: 'dry', everyDays: 7, at: 'grinder', near: 90, cue: 'handBell', needs: true, parts: [0, 1, 2].map((i) => ({ who: ['npc.garment_cutter'], at: [1.1 + i * 0.15, 0.4 - i * 0.95] as [number, number], beats: [{ act: i ? 'talk' : 'stand', secs: 40 + i * 14, look: i ? 'place' as const : 'place' as const }] })) },
  { id: 'wonder.falling_silk', hours: [9.83, 10.67], weather: 'dry', everyDays: 8, at: 'silk', near: 80, cue: 'silk', needs: true, parts: [{ who: ['npc.garment_pushboy', 'npc.worker'], at: [1.6, 0.9], beats: [{ act: 'look', secs: 5, look: 'place' }, { go: [0.7, 0.1] }, { cue: 'takeCore' }, { act: 'stand', secs: 26, look: 'place' }] }, { who: ['npc.garment_cutter', 'npc.worker'], at: [1.9, -0.9], beats: [{ act: 'point', secs: 6, look: 'place' }, { act: 'look', secs: 26, look: 'place' }] }] },
];

export class Scenes {
  live: Live | null = null;
  /** the day in the calendar ('1974-07-11') and its number */ date = ''; day = 0;
  /** a mission is on, or the player is wanted: nothing starts, what's on breaks up */ quiet = false;
  /** when it last rained, sim seconds */ private rained = -1e9;
  private list: Scene[] = STAGED.map((s) => ({ ...s })); private places: Record<string, Place[]> = {}; private drawn = new Set<string>(); private lastDay = new Map<string, number>();
  private next = 0; private lastNear = -15 * 60; // (the first one not in the first five minutes)
  private o4 = [0, 0, 0, 0];
  readonly stats = { started: 0, ended: 0, broken: 0 };
  constructor(private S: SimCore, private seated: () => Ped[], private inRoad: (x: number, z: number) => boolean) {}

  /** narrative's file: what it says about hours, weather, dates and days between wins over the table here */
  merge(rows: { id: string; hours?: string; weather?: string; dates?: string[]; everyDays?: number; lines?: string[] }[]) {
    for (const r of rows) {
      const s = this.list.find((q) => q.id === r.id); if (!s) continue;
      const m = /^(\d+):(\d+)-(\d+):(\d+)$/.exec(r.hours ?? ''); if (m) { const a = +m[1] + +m[2] / 60, b = +m[3] + +m[4] / 60; s.hours = [a, b < a ? b + 24 : b]; }
      if (r.dates) s.days = r.dates; if (r.everyDays) s.everyDays = r.everyDays;
      const w = r.weather ?? ''; s.weather = /after rain/.test(w) ? 'afterRain' : /clear/.test(w) ? 'clear' : /dry/.test(w) ? 'dry' : /rain|wet/.test(w) ? 'wet' : s.weather && !w ? s.weather : 'any';
      if (r.lines?.length) for (const p of s.parts) for (const b of p.beats) if ('cue' in b && b.line) b.line = r.lines[0];
    }
  }
  /** more scenes, or others in place of those with the same id */
  add(rows: Scene[]) { for (const r of rows) { const k = this.list.findIndex((q) => q.id === r.id); if (k >= 0) this.list[k] = r; else this.list.push(r); } }
  /** the places of a kind: 'payphone', 'steam', 'grinder', 'silk'; (-sin yaw, -cos yaw) points to where a person stands at it */
  setPlaces(kind: string, list: Place[]) { this.places[kind] = list; }
  /** whoever draws a scene's prop (or plays its sound, where that's all there is) says it's there */
  ready(id: string, on = true) { if (on) this.drawn.add(id); else this.drawn.delete(id); }

  private busy(x: number, z: number): boolean {
    const S = this.S; if (this.quiet) return true;
    if (S.keepClear?.some((k) => hyp(k.x - x, k.z - z) < 60)) return true;
    if (S.react?.scares.some((k) => hyp(k.x - x, k.z - z) < 120)) return true;
    return S.sirens.some((k) => hyp(k.x - x, k.z - z) < 120);
  }
  private fits(s: Scene): boolean {
    const S = this.S, h = S.minute / 60, h2 = h + 24; if (!(h >= s.hours[0] && h < s.hours[1]) && !(h2 >= s.hours[0] && h2 < s.hours[1])) return false;
    if (s.on && (S.minute % s.on.every >= s.on.for || (s.on.only && !s.on.only.includes(Math.floor(h))))) return false;
    if (s.needs && !this.drawn.has(s.id)) return false; if (s.days && !(this.date >= s.days[0] && this.date <= s.days[s.days.length - 1])) return false;
    if (this.day - (this.lastDay.get(s.id) ?? -99) < s.everyDays) return false;
    const wet = S.weather === 'rain'; switch (s.weather) { case 'dry': return !wet; case 'clear': return S.weather === 'clear'; case 'wet': return wet; case 'afterRain': return !wet && S.t - this.rained < 40 * 60; default: return true; }
  }
  private placesOf(s: Scene): Place[] {
    if (typeof s.at !== 'string') return s.at;
    if (s.at === 'seated') return this.seated().map((p) => ({ x: p.x, z: p.z, yaw: p.yaw }));
    if (s.at === 'street_west') { // any cross street's sidewalk near the player
      const S = this.S, out: Place[] = []; for (const e of S.net.sidewalksNear(S.focus.x, S.focus.z, 40, new Set())) { const P = S.net.g.walkEdges[e].pts, n = P.length; if (Math.abs(P[n - 2] - P[0]) > 60) { const pr = projectOnPoly(P, S.focus.x, S.focus.z); sampleAt(P, S.net.walkCum[e], pr.s, this.o4); out.push({ x: this.o4[0], z: this.o4[1] }); } } return out;
    }
    const L = this.places[s.at] ?? []; if (s.at !== 'payphone') return L;
    return L.filter((q) => hyp(q.x - this.S.focus.x, q.z - this.S.focus.z) < (s.near ?? 60) && !this.inRoad(q.x - Math.sin(q.yaw ?? 0), q.z - Math.cos(q.yaw ?? 0))); // (some phones face the street: nobody answers from the gutter)
  }
  private free = (p: Ped) => p.alive && p.state === 'walk' && !p.onRoad && !p.goal && !p.rk && !p.vendor && !p.castId && !p.scriptId && !p.cop2 && !p.cop && !p.carry && p.mate === undefined && !p.mates && p.deliverV === undefined && p.crossNext !== undefined && p.crossNext < 0;

  step() {
    const S = this.S; if (S.weather === 'rain') this.rained = S.t; if (S.t < this.next) return; this.next = S.t + 0.25;
    if (this.live) { this.run(this.live); return; }
    if (S.t - this.lastNear < GAP || ((S.t * 4) | 0) % 8) return;
    for (const s of this.list) {
      if (!this.fits(s)) continue; const near = s.near ?? 60;
      const L = this.placesOf(s).filter((q) => { const d = hyp(q.x - S.focus.x, q.z - S.focus.z); return d < near && d > 5; }); if (!L.length) continue;
      const q = L[S.rng.int(L.length)]; if (this.busy(q.x, q.z) || (s.at === 'payphone' && this.taken(q.x - Math.sin(q.yaw ?? 0) * 0.75, q.z - Math.cos(q.yaw ?? 0) * 0.75, -1))) continue; if (this.start(s, q)) return;
    }
  }
  private start(s: Scene, q: Place): boolean {
    const S = this.S, set = s.parts.filter((p) => p.who !== 'passerby'); if (set.length && !hiddenSpawn(S, q.x, q.z, 18)) return false; // (they're there already when one comes round the corner)
    const live: Live = { scene: s, x: q.x, z: q.z, yaw: q.yaw ?? 0, t0: S.t, cast: s.parts.map((part) => ({ part, ped: -1, k: 0, t: 0, begun: false, wait: 0 })) };
    if (s.parts.some((p) => p.who === 'passerby') && !this.passer(live)) return false; // (nobody about: it would ring for nobody)
    for (const a of live.cast) if (a.part.who !== 'passerby') {
      const [x, z] = this.at(live, a.part.at ?? [1, 0]), arch = (a.part.who as string[]).map((id) => S.reg.list.find((r) => r.def.id === id)).find(Boolean) ?? S.reg.list.find((r) => r.behaviour === 'worker'), p = arch && spawnPedNear(S, x, z, arch, 9);
      if (!p) { for (const b of live.cast) { const w = S.pedById.get(b.ped); if (w) despawnPed(S, w); } return false; }
      p.x = p.px = x; p.z = p.pz = z; p.carry = undefined; p.state = 'act'; p.actPrev = 'walk'; p.actName = 'stand'; p.timer = Infinity; p.v = 0; a.ped = p.id; p.yaw = p.pyaw = Math.atan2(-(q.x - x), -(q.z - z));
    }
    this.live = live; this.lastDay.set(s.id, this.day); this.stats.started++; if (hyp(q.x - S.focus.x, q.z - S.focus.z) < SEEN_R) this.lastNear = S.t;
    S.emit('scene', { id: s.id, phase: 'start', x: q.x, z: q.z }); if (s.cue) this.cue(live, s.cue, -1); return true;
  }
  private at(L: Live, o: [number, number]): [number, number] { const fx = -Math.sin(L.yaw), fz = -Math.cos(L.yaw); return [L.x + fx * o[0] - fz * o[1], L.z + fz * o[0] + fx * o[1]]; }
  /** somebody walking by, near the place but not on top of it; not the one beside the player */
  private passer(L: Live): Ped | null {
    const S = this.S, R = L.scene.reach ?? 16; let best: Ped | null = null, bd = R;
    S.pGrid.query(L.x, L.z, R, (i) => { const p = S.peds[i]; if (!p || !this.free(p) || L.cast.some((a) => a.ped === p.id)) return; const d = L.scene.reach ? R * (((p.id * 7919) % 97) / 97) : hyp(p.x - L.x, p.z - L.z); if (hyp(p.x - L.x, p.z - L.z) > R) return; if (d < bd && d > 1 && S.net.g.walkEdges[p.edge].kind === WalkKind.Sidewalk) { bd = d; best = p; } });
    return best;
  }
  private cue(L: Live, cue: string, ped: number, line?: string) { this.S.emit('scene', { id: L.scene.id, phase: 'cue', cue, ped, line, x: L.x, z: L.z }); }
  private run(L: Live) {
    const S = this.S, t = S.t - L.t0; let left = false;
    if (hyp(L.x - S.focus.x, L.z - S.focus.z) < SEEN_R) this.lastNear = S.t;
    if (this.busy(L.x, L.z) || t > 240 || hyp(L.x - S.focus.x, L.z - S.focus.z) > 160) { this.end(L, true); return; }
    for (const a of L.cast) {
      if (a.k >= a.part.beats.length) continue; left = true; if (t < (a.part.after ?? 0)) continue;
      if (a.ped < 0) { const p = this.passer(L); if (p) { a.ped = p.id; p.latGoalT = -1; } else if (t > (a.part.after ?? 0) + 20) a.k = 99; continue; }
      const p = S.pedById.get(a.ped); if ((!p || !p.alive) && a.part.who === 'passerby' && L.cast.length > 2) { a.k = 99; continue; } /* (one of many who looked has gone: the others look on) */ if (!p || !p.alive || p.rk || p.state === 'flee' || p.state === 'dead') { this.end(L, true); return; } // (frightened, hit, or gone: that's the end of it)
      const b = a.part.beats[a.k];
      if ('cue' in b) { this.cue(L, b.cue, p.id, b.line); a.k++; a.begun = false; continue; }
      if (!a.begun) {
        a.begun = true; a.t = S.t; p.goal = null;
        if ('go' in b) { const [x, z] = this.at(L, b.go); if (this.taken(x, z, p.id)) { if (p.state !== 'act') { p.state = 'act'; p.actPrev = 'walk'; p.actName = 'look'; p.timer = Infinity; p.v = 0; } a.begun = false; if (S.t - (a.wait ||= S.t) > 20) { this.end(L, true); return; } continue; } this.head(L, p, b.go); } // (somebody else got there first: waits a moment)
        else { if (p.state !== 'act') p.actPrev = 'walk'; p.state = 'act'; p.actName = b.act; p.timer = Infinity; p.v = 0; p.faceYaw = b.look === 'place' ? Math.atan2(-(L.x - p.x), -(L.z - p.z)) : b.look === 'away' ? Math.atan2(L.x - p.x, L.z - p.z) : b.look; }
      } else if ('go' in b && p.then === '' && S.t - a.t < 25 && hyp(p.x - this.at(L, b.go)[0], p.z - this.at(L, b.go)[1]) > 0.25) this.head(L, p, b.go); // (round the thing first, or somebody was in the way)
      else if ('go' in b ? p.then === '' || p.state !== 'free' : S.t - a.t >= b.secs) { a.k++; a.begun = false; if ('go' in b) { reproject(S, p, 3); p.state = 'act'; p.actPrev = 'walk'; p.actName = 'stand'; p.timer = Infinity; p.v = 0; } if (a.k >= a.part.beats.length) this.let(p); }
      else if ('go' in b && S.t - a.t > 25) { this.end(L, true); return; }
    }
    if (!left && t > 20) this.end(L, false);
  }
  /** somebody is standing (or sitting) on the spot */
  private taken(x: number, z: number, but: number): boolean { let y = false; this.S.pGrid.query(x, z, 1.2, (i) => { const p = this.S.peds[i]; if (p && p.alive && p.id !== but && p.v < 0.3 && hyp(p.x - x, p.z - z) < 1) y = true; }); return y; }
  /** toward the spot, round the thing itself if it's in between */
  private head(L: Live, p: Ped, go: [number, number]) {
    const [x, z] = this.at(L, go), dx = x - p.x, dz = z - p.z, d = hyp(dx, dz) || 1, t = ((L.x - p.x) * dx + (L.z - p.z) * dz) / d, side = ((L.x - p.x) * dz - (L.z - p.z) * dx) / d;
    if (t > 0 && t < d && Math.abs(side) < 0.6) { const right = (p.x - L.x) * Math.cos(L.yaw) - (p.z - L.z) * Math.sin(L.yaw) >= 0 ? 1 : -1, [wx, wz] = this.at(L, [0.3, right * 0.95]); if (hyp(wx - p.x, wz - p.z) > 0.25) { goFree(p, wx, wz, 'scene'); return; } }
    goFree(p, x, z, 'scene');
  }
  /** back to their own business */
  private let(p: Ped) { p.faceYaw = undefined; p.timer = 0; if (p.state === 'act' || p.state === 'free') { p.actName = ''; p.then = ''; rejoinSidewalk(this.S, p); } }
  private end(L: Live, broken: boolean) {
    const S = this.S; for (const a of L.cast) { const p = S.pedById.get(a.ped); if (p && p.alive && !p.rk && a.k < a.part.beats.length && p.state !== 'flee') this.let(p); }
    if (broken && L.scene.parts.length && !L.cast.some((a) => a.k > 1)) this.lastDay.delete(L.scene.id); // (it never got going: it may come round again today)
    this.live = null; if (broken) this.stats.broken++; else this.stats.ended++; S.emit('scene', { id: L.scene.id, phase: 'end', broken, x: L.x, z: L.z });
  }
}
