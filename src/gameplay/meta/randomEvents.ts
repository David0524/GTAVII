/**
 * Narrative's repeatable random events (content/triggers/enc_ev_*.json, GTA V random-event style): when and where
 * one fires. Gameplay owns this because the rules read gameplay's own state (heat, the clock, the act):
 *  - one of the trigger's spots (`at` plus `alsoAt`, resolved by the engine) within `radius` of the player;
 *  - inside its `time` window (wrapping midnight), not while the player has heat (`noHeat`), not during a story
 *    mission (`notDuringMission`), from act `minActs`;
 *  - its own cooldown (`cooldownMin`, game minutes) since it last fired;
 *  - its group: at most `groupMaxLive` live at once, `groupCooldownMin` since any of the group fired, and not within
 *    `groupMinMFromLast` metres of the group's last spot.
 * `tick` fires at most one per call (the nearest eligible spot); `ended` frees its live slot. Saved: last-fired times.
 */
export interface EventTrigger {
  id: string; spec: string; spots: [number, number][]; radius: number;
  time?: [string, string]; noHeat?: boolean; notDuringMission?: boolean; minActs?: number;
  cooldownMin?: number; group?: string; groupCooldownMin?: number; groupMaxLive?: number; groupMinMFromLast?: number;
  /** narrative's trigger file fields (content/triggers/*.json): fire once ever; story flags all set; weather; the actions */
  once?: boolean; flags?: string[]; weather?: string[]; /** Saturday and Sunday, or the other five */ days?: 'weekday' | 'weekend'; /** only from this day to that one, both in; the day its hours began on counts */ dates?: [string, string]; do?: Record<string, unknown>[];
  /** real-time floor, minutes of unpaused play: an overheard street conversation never repeats inside it, whatever the
   * day-length setting (oversight/narrative 2026-12-09). Repeatable overhears default to 20. */
  cooldownRealMinMin?: number;
}
export interface EventWorld { /** YYYY-MM-DD */ date?: string; x: number; z: number; minutes: number; day: number; heat: boolean; inMission: boolean; act: number; /** the new-game grace is on: encounters wait (overhears don't) */ grace?: boolean; /** unpaused real seconds of play */ realS?: number; flag?: (f: string) => boolean; weather?: string }

/** Real-time floor for a repeatable overhear when the trigger names none (minutes of unpaused play). */
export const OVERHEAR_REAL_FLOOR_MIN = 20;
/**
 * New-game grace (engine report: an encounter fired 0.2 s into a new game and took the slot ahead of M1): no random
 * encounter until the first story mission is done, or until this many unpaused minutes of a game where none is.
 * Overheard talk isn't held: it's ambience and takes no mission slot.
 */
export const NEW_GAME_GRACE_MIN = 20;
/** The real-time floor that applies to a trigger, in seconds (0 = none). */
export function realFloorS(t: EventTrigger) {
  const overhear = (t.do ?? []).some((a) => a?.type === 'overhear');
  const min = t.cooldownRealMinMin ?? (overhear && !t.once ? OVERHEAR_REAL_FLOOR_MIN : 0);
  return Math.max(0, min) * 60;
}
/**
 * A trigger as narrative writes it (content/triggers/*.json: volume {at, alsoAt, radius}, when {time, flags, weather,
 * noHeat, notDuringMission, minActs}, once, cooldownMin, group…, do[]) → EventTrigger. `resolve` turns a place
 * reference into world x/z (the engine's places); a trigger with no resolvable spot is dropped (returned null).
 */
export function fromContentTrigger(raw: Record<string, any>, resolve: (ref: string) => [number, number] | null): EventTrigger | null {
  if (!raw?.id) return null;
  const v = raw.volume ?? {}, w = raw.when ?? {};
  const refs = [v.at, ...(Array.isArray(v.alsoAt) ? v.alsoAt : [])].filter((x) => typeof x === 'string');
  const spots = refs.map((r) => resolve(r)).filter((p): p is [number, number] => !!p && Number.isFinite(p[0]) && Number.isFinite(p[1]));
  if (!spots.length) return null;
  const doList = Array.isArray(raw.do) ? raw.do : [];
  return {
    id: raw.id, spec: String(doList[0]?.spec ?? doList[0]?.script ?? doList[0]?.type ?? raw.id), spots, radius: Number(v.radius ?? 20),
    time: Array.isArray(w.time) ? [w.time[0], w.time[1]] : undefined, noHeat: !!w.noHeat, notDuringMission: !!w.notDuringMission, minActs: w.minActs,
    cooldownMin: raw.cooldownMin, group: raw.group, groupCooldownMin: raw.groupCooldownMin, groupMaxLive: raw.groupMaxLive, groupMinMFromLast: raw.groupMinMFromLast,
    once: !!raw.once, flags: Array.isArray(w.flags) ? w.flags : [], weather: Array.isArray(w.weather) ? w.weather : undefined, days: w.days === 'weekday' || w.days === 'weekend' ? w.days : undefined, dates: typeof w.date === 'string' ? [w.date, w.date] : Array.isArray(w.dateRange) ? [w.dateRange[0], w.dateRange[1]] : undefined, do: doList,
    cooldownRealMinMin: typeof raw.cooldownRealMinMin === 'number' ? raw.cooldownRealMinMin : undefined,
  };
}

const hm = (s: string) => { const [h, m] = s.split(':').map(Number); return (h || 0) * 60 + (m || 0); };
/** inside [from, to) on a 24 h clock, wrapping midnight */
export function inWindow(minutes: number, w?: [string, string]) {
  if (!w) return true;
  const a = hm(w[0]), b = hm(w[1]), m = ((minutes % 1440) + 1440) % 1440;
  return a <= b ? m >= a && m < b : m >= a || m < b;
}

/** the day a window past midnight began: Saturday 22:00 to 02:00 is Saturday's still at one o'clock */
const nightOf = (date: string, minutes: number, w?: [string, string]) => (w && hm(w[0]) > hm(w[1]) && minutes < hm(w[1]) ? new Date(Date.parse(`${date.slice(0, 10)}T12:00:00Z`) - 86_400_000).toISOString() : date);
export const isWeekend = (date: string) => { const d = new Date(`${date.slice(0, 10)}T12:00:00Z`).getUTCDay(); return d === 0 || d === 6; };

export class RandomEvents {
  readonly triggers = new Map<string, EventTrigger>();
  /** absolute game minute each trigger last fired / each group last fired, and where the group last fired */
  readonly lastFired = new Map<string, number>();
  readonly groupLast = new Map<string, { at: number; spot: [number, number] }>();
  readonly live = new Map<string, { group: string | null; spot: [number, number]; since: number }>();
  /** unpaused real seconds of play at each trigger's last firing (the real-time floor) */
  readonly lastFiredReal = new Map<string, number>();
  /** `once` triggers that have fired */
  readonly spent = new Set<string>();
  /** floors carried over a save/load: unpaused real seconds until each may fire again (independent of load order) */
  readonly realBlockedUntil = new Map<string, number>();
  load(list: readonly EventTrigger[]) { for (const t of list) if (t?.id && t.spots?.length) this.triggers.set(t.id, t); return this.triggers.size; }
  /** Fire the one eligible trigger whose spot is nearest the player, or nothing. */
  tick(w: EventWorld): { trigger: EventTrigger; spot: [number, number] } | null {
    const now = w.day * 1440 + w.minutes;
    let best: { trigger: EventTrigger; spot: [number, number]; d: number } | null = null;
    for (const t of this.triggers.values()) {
      if (this.live.has(t.id)) continue;
      if (t.once && this.spent.has(t.id)) continue;
      if (w.grace && !(t.do ?? []).every((a) => a?.type === 'overhear')) continue;
      if (t.flags?.length && !(w.flag && t.flags.every((f) => w.flag!(f)))) continue;
      if (t.weather?.length && !t.weather.includes('any') && w.weather && !t.weather.includes(w.weather)) continue;
      { const lr = this.lastFiredReal.get(t.id), floor = realFloorS(t); if (lr !== undefined && floor > 0 && w.realS !== undefined && w.realS - lr < floor) continue; }
      { const until = this.realBlockedUntil.get(t.id); if (until !== undefined && w.realS !== undefined && w.realS < until) continue; }
      if (t.notDuringMission && w.inMission) continue;
      if (t.noHeat && w.heat) continue;
      if ((t.minActs ?? 0) > w.act) continue;
      if (!inWindow(w.minutes, t.time)) continue;
      if (t.days && w.date && isWeekend(nightOf(w.date, w.minutes, t.time)) !== (t.days === 'weekend')) continue;
      if (t.dates && w.date) { const d = nightOf(w.date, w.minutes, t.time).slice(0, 10); if (d < t.dates[0] || d > t.dates[1]) continue; }
      const last = this.lastFired.get(t.id);
      if (last !== undefined && now - last < (t.cooldownMin ?? 0)) continue;
      if (t.group) {
        const liveInGroup = [...this.live.values()].filter((l) => l.group === t.group).length;
        if (liveInGroup >= (t.groupMaxLive ?? Infinity)) continue;
        const g = this.groupLast.get(t.group);
        if (g && now - g.at < (t.groupCooldownMin ?? 0)) continue;
      }
      for (const s of t.spots) {
        const d = Math.hypot(s[0] - w.x, s[1] - w.z); if (d > t.radius) continue;
        const g = t.group ? this.groupLast.get(t.group) : undefined;
        if (g && Math.hypot(s[0] - g.spot[0], s[1] - g.spot[1]) < (t.groupMinMFromLast ?? 0)) continue;
        if (!best || d < best.d) best = { trigger: t, spot: s, d };
      }
    }
    if (!best) return null;
    const t = best.trigger;
    this.lastFired.set(t.id, now);
    if (w.realS !== undefined) this.lastFiredReal.set(t.id, w.realS);
    if (t.once) this.spent.add(t.id);
    if (t.group) this.groupLast.set(t.group, { at: now, spot: best.spot });
    this.live.set(t.id, { group: t.group ?? null, spot: best.spot, since: now });
    return { trigger: t, spot: best.spot };
  }
  ended(id: string) { return this.live.delete(id); }
  /** Saved: game-minute stamps, groups, spent onces, and each real-time floor still running (seconds left at save). */
  serialize(realS?: number) {
    const realLeft: Record<string, number> = {};
    if (realS !== undefined) {
      for (const [id, at] of this.lastFiredReal) { const t = this.triggers.get(id), left = t ? realFloorS(t) - (realS - at) : 0; if (left > 0) realLeft[id] = Math.round(left); }
      for (const [id, until] of this.realBlockedUntil) { const left = until - realS; if (left > 0) realLeft[id] = Math.max(realLeft[id] ?? 0, Math.round(left)); }
    }
    return { last: Object.fromEntries(this.lastFired), groups: Object.fromEntries(this.groupLast), spent: [...this.spent], realLeft };
  }
  restore(d: unknown, realS = 0) {
    const x = d as { last?: Record<string, number>; groups?: Record<string, { at: number; spot: [number, number] }>; spent?: string[]; realLeft?: Record<string, number> } | undefined;
    this.lastFired.clear(); this.groupLast.clear(); this.live.clear(); this.lastFiredReal.clear(); this.spent.clear(); this.realBlockedUntil.clear();
    for (const id of x?.spent ?? []) if (typeof id === 'string') this.spent.add(id);
    // a floor still running at save resumes after the load: as if it fired (floor - left) seconds ago
    for (const [k, left] of Object.entries(x?.realLeft ?? {})) if (typeof left === 'number' && left > 0) this.realBlockedUntil.set(k, realS + left);
    for (const [k, v] of Object.entries(x?.last ?? {})) if (typeof v === 'number') this.lastFired.set(k, v);
    for (const [k, v] of Object.entries(x?.groups ?? {})) if (v && typeof v.at === 'number') this.groupLast.set(k, v);
  }
}

/** `softTimerS` on a deliver: full pay on time, then down a quarter per extra soft-timer's worth, never below half. */
export function latePay(base: number, elapsedS: number, softTimerS?: number) {
  if (!softTimerS || elapsedS <= softTimerS) return base;
  const over = (elapsedS - softTimerS) / softTimerS;
  return Math.round(base * Math.max(0.5, 1 - 0.25 * Math.ceil(over)));
}
