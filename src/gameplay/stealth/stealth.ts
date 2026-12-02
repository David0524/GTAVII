/**
 * Mission stealth (oversight 2026-12-02; narrative's `sneak` and `disguise` objectives, M20 and M15).
 *
 * One shared system, driven by data from the mission runtime:
 *  - Watchers: named people with a view cone (fov, range) and ears. Each builds suspicion of the player 0..1:
 *    seen inside the cone (closer, standing, moving fast, in good light and in a restricted zone all fill it faster),
 *    or heard (footstep noise louder than the distance). Unseen, it drains after a short memory.
 *    Thresholds: 0.35 curious (turns to look, a bark), 0.7 searching (walks to where he saw you), 1.0 spotted.
 *  - Zones: restricted (being there at all is suspicious) or public (only odd behaviour is).
 *  - Disguise: a role (the ice crew). You pass while you wear one of its outfits or carry its prop (a block of ice).
 *    In role, only odd acts count (running, a drawn gun, crouching); a "knower" (Wurtz's man) inspects you up close.
 *  - Spotted: an ally covers for you while covers last (Marjorie, twice), else a bluff (the mission runs the
 *    dialogue and calls resolveBluff), else detected (the mission's onSpotted: fail or escalate).
 * Pure: no engine, sim or UI imports. The facade feeds it the player's state and a line-of-sight test.
 *
 * Measured against GTA V (stealth mode: a crouch, noise and sight with a minimap ring) and RDR2 (crouch, sight
 * cones you can't see, a "?" over heads, disguise-free); ours shows the meter and cones only (UI's choice).
 */
export type WatcherState = 'calm' | 'curious' | 'searching' | 'spotted';
export interface WatcherSpec {
  id: string; name?: string;
  /** a fixed post (with patrol points walked in order), or `actor` to follow an existing actor's position and facing */
  at?: [number, number]; yaw?: number; patrol?: [number, number][]; actor?: string;
  fov?: number; range?: number; hearing?: number;
  /** knows the crew by sight: a disguise doesn't fool him up close */
  knower?: boolean;
}
export interface Watcher extends Required<Pick<WatcherSpec, 'id' | 'fov' | 'range' | 'hearing'>> {
  name: string; x: number; z: number; yaw: number; patrol: [number, number][]; leg: number; actor?: string; knower: boolean;
  suspicion: number; state: WatcherState; lastSeen: [number, number] | null; unseenFor: number; seesPlayer: boolean;
  /** an ally has his attention (a cover): he looks away and sees nothing for this long */
  distracted: number;
  /** a post's facing, resumed once a distraction ends */
  homeYaw: number;
}
export interface Zone { id: string; x: number; z: number; r: number; restricted: boolean }
export interface Disguise { role: string; outfits?: string[]; holds?: 'bag' | 'crate' }
export interface StealthPlayer {
  x: number; z: number; crouch: boolean; speed: number; sprinting: boolean; noise: number; light: number;
  outfit: string | null; carrying: string; weaponDrawn: boolean;
}
export type StealthEvent =
  | { kind: 'curious' | 'searching' | 'lostInterest'; watcher: string; at: [number, number] }
  | { kind: 'spotted'; watcher: string; at: [number, number]; resolution: 'covered' | 'bluff' | 'detected' }
  | { kind: 'bluffResolved'; watcher: string; ok: boolean };

export const STEALTH = {
  fov: 110, range: 22, hearing: 1,
  fill: 0.45, // per second at mid range: about 1.6 s to spotted walking 8 m off in a restricted room (GTA V / RDR2 take 1–2 s)
  drain: 0.35, memory: 2.5,
  curious: 0.35, searching: 0.7,
  posture: { crouch: 0.45, stand: 1 },
  motion: { still: 0.6, walk: 1, run: 1.8, sprint: 2.6 },
  restricted: 1.5,
  /** in disguise, normal behaviour fills the meter at this share; a knower within inspect metres fills it anyway */
  inRole: 0, inspect: 4, inspectRate: 0.45,
  /** inside this range, in the cone, it's immediate */
  point: 2.2,
  walkSpeed: 1.4,
  /** an ally's cover buys this many seconds of his attention */
  coverSeconds: 6,
} as const;

const wrap = (a: number) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

export class Stealth {
  readonly watchers = new Map<string, Watcher>();
  zones: Zone[] = [];
  disguise: Disguise | null = null;
  covers = 0; bluffs = 0;
  active = false;
  detected = false;
  /** a bluff in progress: the mission is running the dialogue; everyone freezes their meter meanwhile */
  pendingBluff: string | null = null;
  private listeners: ((e: StealthEvent) => void)[] = [];
  on(cb: (e: StealthEvent) => void) { this.listeners.push(cb); }
  private emit(e: StealthEvent) { for (const cb of this.listeners) cb(e); }

  begin(o: { watchers: WatcherSpec[]; zones?: Zone[]; disguise?: Disguise | null; covers?: number; bluffs?: number }) {
    this.watchers.clear();
    for (const w of o.watchers) {
      const p = w.at ?? w.patrol?.[0] ?? [0, 0];
      this.watchers.set(w.id, { id: w.id, name: w.name ?? w.id, x: p[0], z: p[1], yaw: w.yaw ?? 0, patrol: w.patrol ?? [], leg: 0, actor: w.actor,
        fov: w.fov ?? STEALTH.fov, range: w.range ?? STEALTH.range, hearing: w.hearing ?? STEALTH.hearing, knower: !!w.knower,
        suspicion: 0, state: 'calm', lastSeen: null, unseenFor: 99, seesPlayer: false, distracted: 0, homeYaw: w.yaw ?? 0 });
    }
    this.zones = o.zones ?? []; this.disguise = o.disguise ?? null;
    this.covers = o.covers ?? 0; this.bluffs = o.bluffs ?? 0;
    this.active = true; this.detected = false; this.pendingBluff = null;
  }
  end() { this.active = false; this.watchers.clear(); this.pendingBluff = null; }

  inDisguise(p: StealthPlayer) {
    const d = this.disguise; if (!d) return false;
    return (!!p.outfit && !!d.outfits?.includes(p.outfit)) || (!!d.holds && p.carrying === d.holds);
  }
  zoneAt(x: number, z: number) { return this.zones.find((zn) => Math.hypot(x - zn.x, z - zn.z) <= zn.r) ?? null; }

  /**
   * One step. `actorPose` gives a bound watcher's position and facing; `los` tests a clear line from a watcher's
   * eyes to the player. Returns nothing; read `view()` and listen to events.
   */
  update(dt: number, p: StealthPlayer, los: (fx: number, fz: number, tx: number, tz: number) => boolean, actorPose?: (id: string) => { x: number; z: number; yaw: number } | null) {
    if (!this.active || this.detected || this.pendingBluff) return;
    const zone = this.zoneAt(p.x, p.z);
    const disguised = this.inDisguise(p);
    const motion = p.speed < 0.2 ? STEALTH.motion.still : p.sprinting ? STEALTH.motion.sprint : p.speed > 2.5 ? STEALTH.motion.run : STEALTH.motion.walk;
    const odd = p.weaponDrawn || p.sprinting || p.speed > 2.5 || (disguised && p.crouch);
    for (const w of this.watchers.values()) {
      // where the watcher is and looks
      const pose = w.actor && actorPose ? actorPose(w.actor) : null;
      if (pose) { w.x = pose.x; w.z = pose.z; w.yaw = pose.yaw; }
      else this.walk(w, dt);
      const dx = p.x - w.x, dz = p.z - w.z, d = Math.hypot(dx, dz);
      const inCone = Math.abs(wrap(Math.atan2(-dx, -dz) - w.yaw)) <= (w.fov * Math.PI / 180) / 2;
      if (w.distracted > 0 && (w.distracted -= dt) <= 0 && !w.patrol.length && !w.actor) w.yaw = w.homeYaw; // back to his post's view
      const sees = w.distracted <= 0 && inCone && d <= w.range && los(w.x, w.z, p.x, p.z);
      const heard = w.distracted <= 0 && p.noise * w.hearing > d;
      w.seesPlayer = sees;
      let rate = 0;
      if (sees) {
        if (d <= STEALTH.point && !disguised) rate = 99;
        else {
          const near = Math.max(0.15, 1.3 - d / w.range);
          let r = STEALTH.fill * near * (p.crouch ? STEALTH.posture.crouch : STEALTH.posture.stand) * motion * (0.35 + 0.65 * p.light);
          if (zone?.restricted) r *= STEALTH.restricted;
          else if (!disguised && !odd) r = 0; // a public place: walking about is nothing to see
          if (disguised) r = odd ? r : r * STEALTH.inRole;
          if (disguised && w.knower && d <= STEALTH.inspect) r = Math.max(r, STEALTH.inspectRate);
          if (p.weaponDrawn) r = Math.max(r, 2.5);
          rate = r;
        }
      } else if (heard && (zone?.restricted || odd)) rate = 0.5;
      if (rate > 0) {
        w.suspicion = Math.min(1, w.suspicion + rate * dt); w.unseenFor = 0; w.lastSeen = [p.x, p.z];
        if (!sees) w.yaw = Math.atan2(-dx, -dz); // turns toward the sound
      } else {
        w.unseenFor += dt;
        if (w.unseenFor > STEALTH.memory) w.suspicion = Math.max(0, w.suspicion - STEALTH.drain * dt);
      }
      this.step(w, p);
      if (this.detected || this.pendingBluff) return;
    }
  }

  private step(w: Watcher, p: StealthPlayer) {
    const s = w.suspicion, was = w.state;
    const next: WatcherState = s >= 1 ? 'spotted' : s >= STEALTH.searching ? 'searching' : s >= STEALTH.curious ? 'curious' : 'calm';
    if (next === was) return;
    w.state = next;
    const at: [number, number] = w.lastSeen ?? [p.x, p.z];
    if (next === 'curious' && was === 'calm') this.emit({ kind: 'curious', watcher: w.id, at });
    else if (next === 'searching') this.emit({ kind: 'searching', watcher: w.id, at });
    else if (next === 'calm') this.emit({ kind: 'lostInterest', watcher: w.id, at });
    else if (next === 'spotted') {
      if (this.covers > 0) {
        this.covers--; w.suspicion = 0.2; w.state = 'calm'; w.distracted = STEALTH.coverSeconds; w.yaw += Math.PI; // the ally turns him away
        this.emit({ kind: 'spotted', watcher: w.id, at, resolution: 'covered' });
      } else if (this.bluffs > 0) {
        this.bluffs--; this.pendingBluff = w.id;
        this.emit({ kind: 'spotted', watcher: w.id, at, resolution: 'bluff' });
      } else {
        this.detected = true;
        this.emit({ kind: 'spotted', watcher: w.id, at, resolution: 'detected' });
      }
    }
  }

  /**
   * Something nobody should see (a takedown, a gun drawn, a body dragged): any watcher with a clear view of `at`
   * within his range spots you at once, public room or not.
   */
  loudAct(at: [number, number], los: (fx: number, fz: number, tx: number, tz: number) => boolean, what: string) {
    if (!this.active || this.detected || this.pendingBluff) return null;
    for (const w of this.watchers.values()) {
      if (w.distracted > 0) continue;
      const dx = at[0] - w.x, dz = at[1] - w.z, d = Math.hypot(dx, dz);
      const inCone = Math.abs(wrap(Math.atan2(-dx, -dz) - w.yaw)) <= (w.fov * Math.PI / 180) / 2;
      if (d <= w.range && inCone && los(w.x, w.z, at[0], at[1])) { w.suspicion = 1; w.lastSeen = at; this.step(w, { x: at[0], z: at[1] } as StealthPlayer); return { seenBy: w.id, what }; }
    }
    return null;
  }
  /** The mission's bluff dialogue ended: ok resets that watcher (he lets it go), otherwise you're detected. */
  resolveBluff(ok: boolean) {
    const id = this.pendingBluff; if (!id) return false;
    this.pendingBluff = null;
    const w = this.watchers.get(id);
    if (ok && w) { w.suspicion = 0.25; w.state = 'calm'; w.unseenFor = 0; }
    else this.detected = true;
    this.emit({ kind: 'bluffResolved', watcher: id, ok });
    return true;
  }

  /** a fixed post looks along its yaw; a patrol walks its points at strolling pace and looks where it walks;
   *  searching walks toward where he saw you */
  private walk(w: Watcher, dt: number) {
    const goal: [number, number] | null = w.state === 'searching' && w.lastSeen ? w.lastSeen : w.patrol.length > 1 ? w.patrol[w.leg % w.patrol.length] : null;
    if (!goal) return;
    const dx = goal[0] - w.x, dz = goal[1] - w.z, d = Math.hypot(dx, dz);
    if (d < 0.5) { if (w.state !== 'searching') w.leg++; return; }
    const step = Math.min(d, STEALTH.walkSpeed * dt);
    w.x += (dx / d) * step; w.z += (dz / d) * step; w.yaw = Math.atan2(-dx, -dz);
  }

  /** For UI: the meter (the most suspicious watcher) with where it comes from, and every cone. */
  view() {
    let top: Watcher | null = null;
    for (const w of this.watchers.values()) if (!top || w.suspicion > top.suspicion) top = w;
    return {
      active: this.active, detected: this.detected, bluffing: this.pendingBluff, covers: this.covers, bluffs: this.bluffs,
      meter: top ? +top.suspicion.toFixed(3) : 0, state: top?.state ?? 'calm', from: top ? { id: top.id, x: top.x, z: top.z } : null,
      watchers: [...this.watchers.values()].map((w) => ({ id: w.id, name: w.name, x: w.x, z: w.z, yaw: w.yaw, fov: w.fov, range: w.range, suspicion: +w.suspicion.toFixed(3), state: w.state, sees: w.seesPlayer })),
    };
  }
}

/**
 * Narrative's objective → beginStealth arguments (the mission runtime calls this). Fields:
 *  - sneak: `sightCones` (watcher names, resolved by `watcher(name)` to a post, patrol or actor), `to` (the zone),
 *    `onSpotted` ("bluff: ..." allows one bluff), `covers` (ally covers; M20's Marjorie: 2), `restricted` (default true).
 *  - disguise: `role`, `outfits` (outfit ids) and/or `holds` ('crate' for the ice), `watchers`, the zone.
 */
export function stealthFromObjective(o: { type: 'sneak' | 'disguise'; sightCones?: string[]; watchers?: string[]; onSpotted?: string; covers?: number; bluffs?: number;
  role?: string; outfits?: string[]; holds?: 'bag' | 'crate'; restricted?: boolean }, watcher: (name: string) => WatcherSpec | null, zone: Omit<Zone, 'restricted'> | null) {
  const names = o.sightCones ?? o.watchers ?? [];
  const watchers = names.map((n) => watcher(n)).filter((w): w is WatcherSpec => !!w);
  return {
    watchers,
    zones: zone ? [{ ...zone, restricted: o.restricted ?? true }] : [],
    disguise: o.type === 'disguise' ? { role: o.role ?? 'crew', outfits: o.outfits, holds: o.holds } : null,
    covers: o.covers ?? 0,
    bluffs: o.bluffs ?? (o.onSpotted?.trim().toLowerCase().startsWith('bluff') ? 1 : 0),
  };
}
