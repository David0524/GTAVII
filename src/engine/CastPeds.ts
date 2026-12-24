/**
 * The named people the sim walks about: a mission's man to follow, chase or shake off (sim agents, `cast` on their view).
 * The crowd renderer draws archetypes only, so Lisle was a different passer-by at every step of M5 (mission play, 24 Dec).
 * Near the player each gets his own Character, and his crowd instance is hidden (`hiddenPeds`), as CombatantBodies does for cops.
 * Once drawn he keeps his body until he is far off or gone, also after the mission has let go of him: nobody turns into a stranger in view.
 * Heading: sim yaw is the engine convention, a Character's rest pose faces +Z (yaw + π).
 */
export interface CastPedView { id: number; cast: string; x: number; y: number; z: number; yaw: number; speed: number; state: string }
export interface CastPedBody {
  object: { position: { set(x: number, y: number, z: number): unknown }; visible: boolean; removeFromParent(): unknown };
  setLocomotion(s: { velocity: [number, number, number]; grounded: boolean; heading: number; mode: 'walk' | 'run' | 'sprint' }): void;
  setDowned(d: 'lie' | null): void; update(dt: number): void; dispose(): void;
}
/** built from here on (he is a mission's man, so there are one or two at once), let go past FAR */
export const NEAR = 90, FAR = 120;

export function createCastPeds(d: {
  build(who: string, signal: AbortSignal): Promise<CastPedBody>;
  player(): { x: number; z: number };
  /** he also stands somewhere as himself (CastStage): then the one walking off is nobody again */
  elsewhere?(who: string): boolean;
}) {
  interface One { who: string; ac: AbortController; ch: CastPedBody | null; down: boolean; seen: boolean }
  const all = new Map<number, One>(), hidden = new Set<number>(), refused = new Set<string>();
  const drop = (id: number, o: One) => { all.delete(id); hidden.delete(id); o.ac.abort(); if (o.ch) { o.ch.object.removeFromParent(); o.ch.dispose(); } };
  return {
    hiddenPeds: hidden as ReadonlySet<number>,
    get count() { return all.size; },
    /** `out`: not to be seen now (inside a cutscene's set) */
    update(dt: number, peds: Iterable<CastPedView>, out?: (p: CastPedView) => boolean) {
      const pl = d.player(); for (const o of all.values()) o.seen = false;
      for (const p of peds) {
        let o = all.get(p.id); const who = p.cast?.startsWith('char.') ? p.cast : ''; if (!o && !who) continue;
        const far = Math.hypot(p.x - pl.x, p.z - pl.z);
        if (o && ((who && who !== o.who) || far > FAR || (!who && d.elsewhere?.(o.who)))) { drop(p.id, o); o = undefined; }
        if (!o) {
          if (!who || far > NEAR || refused.has(who)) continue;
          const one: One = o = { who, ac: new AbortController(), ch: null, down: false, seen: true }; all.set(p.id, one);
          d.build(who, one.ac.signal).then((ch) => { if (one.ac.signal.aborted) { ch.object.removeFromParent(); ch.dispose(); } else one.ch = ch; })
            .catch((e) => { if (!one.ac.signal.aborted) { refused.add(who); all.delete(p.id); console.warn(`[castPeds] ${who}`, e); } });
        }
        o.seen = true; const c = o.ch; if (!c) continue;
        hidden.add(p.id); c.object.visible = !out?.(p); c.object.position.set(p.x, p.y, p.z);
        const h = p.yaw + Math.PI, down = /^down|dead/i.test(p.state);
        c.setLocomotion({ velocity: [Math.sin(h) * p.speed, 0, Math.cos(h) * p.speed], grounded: true, heading: h, mode: p.speed > 4 ? 'sprint' : p.speed > 2.2 ? 'run' : 'walk' });
        if (down !== o.down) { o.down = down; c.setDowned(down ? 'lie' : null); }
        c.update(dt);
      }
      for (const [id, o] of all) if (!o.seen) drop(id, o);
    },
    dispose() { for (const [id, o] of all) drop(id, o); },
  };
}
