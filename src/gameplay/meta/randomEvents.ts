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
}
export interface EventWorld { x: number; z: number; minutes: number; day: number; heat: boolean; inMission: boolean; act: number }

const hm = (s: string) => { const [h, m] = s.split(':').map(Number); return (h || 0) * 60 + (m || 0); };
/** inside [from, to) on a 24 h clock, wrapping midnight */
export function inWindow(minutes: number, w?: [string, string]) {
  if (!w) return true;
  const a = hm(w[0]), b = hm(w[1]), m = ((minutes % 1440) + 1440) % 1440;
  return a <= b ? m >= a && m < b : m >= a || m < b;
}

export class RandomEvents {
  readonly triggers = new Map<string, EventTrigger>();
  /** absolute game minute each trigger last fired / each group last fired, and where the group last fired */
  readonly lastFired = new Map<string, number>();
  readonly groupLast = new Map<string, { at: number; spot: [number, number] }>();
  readonly live = new Map<string, { group: string | null; spot: [number, number]; since: number }>();
  load(list: readonly EventTrigger[]) { for (const t of list) if (t?.id && t.spots?.length) this.triggers.set(t.id, t); return this.triggers.size; }
  /** Fire the one eligible trigger whose spot is nearest the player, or nothing. */
  tick(w: EventWorld): { trigger: EventTrigger; spot: [number, number] } | null {
    const now = w.day * 1440 + w.minutes;
    let best: { trigger: EventTrigger; spot: [number, number]; d: number } | null = null;
    for (const t of this.triggers.values()) {
      if (this.live.has(t.id)) continue;
      if (t.notDuringMission && w.inMission) continue;
      if (t.noHeat && w.heat) continue;
      if ((t.minActs ?? 0) > w.act) continue;
      if (!inWindow(w.minutes, t.time)) continue;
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
    if (t.group) this.groupLast.set(t.group, { at: now, spot: best.spot });
    this.live.set(t.id, { group: t.group ?? null, spot: best.spot, since: now });
    return { trigger: t, spot: best.spot };
  }
  ended(id: string) { return this.live.delete(id); }
  serialize() { return { last: Object.fromEntries(this.lastFired), groups: Object.fromEntries(this.groupLast) }; }
  restore(d: unknown) {
    const x = d as { last?: Record<string, number>; groups?: Record<string, { at: number; spot: [number, number] }> } | undefined;
    this.lastFired.clear(); this.groupLast.clear(); this.live.clear();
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
