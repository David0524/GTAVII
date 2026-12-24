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
import { TUNE } from '../tuning';
export type WatcherState = 'calm' | 'curious' | 'searching' | 'spotted';
export interface WatcherSpec {
  id: string; name?: string;
  /** the archetype's bark pool (e.g. 'barks.office'): audio voices his curious / searching / shout lines from it */
  pool?: string;
  /** a fixed post (with patrol points walked in order), or `actor` to follow an existing actor's position and facing */
  at?: [number, number]; yaw?: number; patrol?: [number, number][]; actor?: string;
  fov?: number; range?: number; hearing?: number;
  /** knows the crew by sight: a disguise doesn't fool him up close */
  knower?: boolean;
  /** carries a radio (a guard): his alarm reaches every watcher in the zone, not just those in earshot */
  radio?: boolean;
  /** a phone at her post (the secretary): searching, she calls it in; the zone alert fires after delaySec unless the player gets to her first */
  phone?: { countsAsRadio: boolean; delaySec: number };
}
export interface Watcher extends Required<Pick<WatcherSpec, 'id' | 'fov' | 'range' | 'hearing'>> {
  name: string; x: number; z: number; yaw: number; patrol: [number, number][]; leg: number; actor?: string; knower: boolean; pool?: string;
  suspicion: number; state: WatcherState; lastSeen: [number, number] | null; unseenFor: number; seesPlayer: boolean;
  /** an ally has his attention (a cover): he looks away and sees nothing for this long */
  distracted: number;
  /** a post's facing, resumed once a distraction ends */
  homeYaw: number;
  home: [number, number]; radio: boolean; phone: { countsAsRadio: boolean; delaySec: number } | null;
  /** checking out a noise (a thrown coin): walks there, looks about, goes back */
  investigate: { at: [number, number]; until: number } | null;
  /** heading back to his post after a look at a noise */
  returning: boolean;
}
export interface Zone { id: string; x: number; z: number; r: number; restricted: boolean }
export interface Disguise { role: string; outfits?: string[]; holds?: 'bag' | 'crate' }
export interface StealthPlayer {
  x: number; z: number; crouch: boolean; speed: number; sprinting: boolean; noise: number; light: number;
  outfit: string | null; carrying: string; weaponDrawn: boolean;
}
export type StealthEvent =
  | { kind: 'curious' | 'searching' | 'lostInterest'; watcher: string; at: [number, number] }
  | { kind: 'spotted'; watcher: string; at: [number, number]; resolution: 'covered' | 'bluff' | 'detected' | 'warned' }
  | { kind: 'bluffResolved'; watcher: string; ok: boolean }
  | { kind: 'alerted'; watcher: string; by: string; at: [number, number] }
  /** he raised the alarm: a shout (heard within shoutR) or over the radio (the whole zone) */
  | { kind: 'shouted'; watcher: string; radio: boolean; at: [number, number] }
  | { kind: 'investigating'; watcher: string; at: [number, number] }
  | { kind: 'calling' | 'callInterrupted' | 'calledIn'; watcher: string; at: [number, number] };

export const STEALTH = {
  /** a shout carries this far; a radio reaches the whole zone */
  shoutR: 12,
  /** a thrown object: how long they look about once they reach it */
  investigateLook: 4,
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

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)); // (taking turns off one by one never ended for an endless angle)

export class Stealth {
  readonly watchers = new Map<string, Watcher>();
  zones: Zone[] = [];
  disguise: Disguise | null = null;
  covers = 0; bluffs = 0;
  /** narrative's onSpotted.graceSpots: the first spots are warnings (he half-turns, the meter resets) before a real one */
  grace = 0;
  active = false;
  detected = false;
  /** a bluff in progress: the mission is running the dialogue; everyone freezes their meter meanwhile */
  pendingBluff: string | null = null;
  private clock = 0;
  /** calls in progress (the secretary dialling security) */
  readonly calls: { watcher: string; at: [number, number]; fireAt: number }[] = [];
  static INTERRUPT_R = 2;
  private listeners: ((e: StealthEvent) => void)[] = [];
  on(cb: (e: StealthEvent) => void) { this.listeners.push(cb); }
  private emit(e: StealthEvent) { for (const cb of this.listeners) cb(e); }

  /** who covers for you, and her bark pool (narrative: char.marjorie_kell, barks.marjorie_cover) */
  coverBy: { id: string; barks?: string } | null = null;
  begin(o: { watchers: WatcherSpec[]; zones?: Zone[]; disguise?: Disguise | null; covers?: number; bluffs?: number; coverBy?: string; coverBarks?: string; graceSpots?: number }) {
    this.coverBy = o.coverBy ? { id: o.coverBy, barks: o.coverBarks } : null;
    this.watchers.clear();
    for (const w of o.watchers) {
      const p = w.at ?? w.patrol?.[0] ?? [0, 0];
      this.watchers.set(w.id, { id: w.id, name: w.name ?? w.id, x: p[0], z: p[1], yaw: w.yaw ?? 0, patrol: w.patrol ?? [], leg: 0, actor: w.actor,
        fov: w.fov ?? STEALTH.fov, range: w.range ?? STEALTH.range, hearing: w.hearing ?? STEALTH.hearing, knower: !!w.knower, pool: w.pool,
        suspicion: 0, state: 'calm', lastSeen: null, unseenFor: 99, seesPlayer: false, distracted: 0, homeYaw: w.yaw ?? 0, home: [p[0], p[1]], radio: !!w.radio, phone: w.phone ?? null, investigate: null, returning: false });
    }
    this.zones = o.zones ?? []; this.disguise = o.disguise ?? null;
    this.covers = o.covers ?? 0; this.bluffs = o.bluffs ?? 0; this.grace = o.graceSpots ?? 0;
    this.active = true; this.detected = false; this.pendingBluff = null;
  }
  end() { this.active = false; this.watchers.clear(); this.pendingBluff = null; this.calls.length = 0; }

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
    this.clock += dt;
    // calls in progress: the player gets to her (2 m) or she's gone, and it's cut off; else security hears at the delay
    for (let i = this.calls.length - 1; i >= 0; i--) {
      const c = this.calls[i], w = this.watchers.get(c.watcher);
      if (!w || Math.hypot(p.x - w.x, p.z - w.z) <= Stealth.INTERRUPT_R) { this.calls.splice(i, 1); this.emit({ kind: 'callInterrupted', watcher: c.watcher, at: c.at }); continue; }
      if (this.clock >= c.fireAt) { this.calls.splice(i, 1); this.alertOthers({ ...w, radio: true }, c.at, STEALTH.searching + 0.05); this.emit({ kind: 'calledIn', watcher: c.watcher, at: c.at }); }
    }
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
          let r = STEALTH.fill * TUNE.stealthFill * near * (p.crouch ? STEALTH.posture.crouch : STEALTH.posture.stand) * motion * (0.35 + 0.65 * p.light);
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
        if (w.unseenFor > STEALTH.memory) w.suspicion = Math.max(0, w.suspicion - STEALTH.drain * TUNE.stealthDrain * dt);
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
    else if (next === 'searching') {
      this.emit({ kind: 'searching', watcher: w.id, at }); this.alertOthers(w, at, STEALTH.curious + 0.05);
      if (w.phone?.countsAsRadio && !this.calls.some((c) => c.watcher === w.id)) { this.calls.push({ watcher: w.id, at, fireAt: this.clock + w.phone.delaySec }); this.emit({ kind: 'calling', watcher: w.id, at }); }
    }
    else if (next === 'calm') this.emit({ kind: 'lostInterest', watcher: w.id, at });
    else if (next === 'spotted') {
      if (this.grace > 0) {
        // a warning: he half-turns, thinks better of it; every meter resets
        this.grace--;
        for (const o of this.watchers.values()) { o.suspicion = 0; o.state = 'calm'; }
        this.emit({ kind: 'spotted', watcher: w.id, at, resolution: 'warned' });
      } else if (this.covers > 0) {
        this.covers--; w.suspicion = 0.2; w.state = 'calm'; w.distracted = STEALTH.coverSeconds; w.yaw += Math.PI; // the ally turns him away
        this.emit({ kind: 'spotted', watcher: w.id, at, resolution: 'covered' });
      } else if (this.bluffs > 0) {
        this.bluffs--; this.pendingBluff = w.id;
        this.emit({ kind: 'spotted', watcher: w.id, at, resolution: 'bluff' });
      } else {
        this.detected = true;
        this.alertOthers(w, at, STEALTH.searching + 0.05);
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
  /**
   * Room-wide alerts: a watcher who starts searching shouts (everyone within shoutR), or radios the zone if he has a
   * radio. Each of them rises to at least `level` and turns toward where he saw you.
   */
  private alertOthers(from: Watcher, at: [number, number], level: number) {
    const zone = this.zoneAt(from.x, from.z);
    this.emit({ kind: 'shouted', watcher: from.id, radio: !!(from.radio && zone), at });
    for (const o of this.watchers.values()) {
      if (o === from || o.distracted > 0) continue;
      const heard = Math.hypot(o.x - from.x, o.z - from.z) <= STEALTH.shoutR || (from.radio && zone && this.zoneAt(o.x, o.z) === zone);
      if (!heard || o.suspicion >= level) continue;
      o.suspicion = level; o.lastSeen = at; o.investigate = null; o.yaw = Math.atan2(-(at[0] - o.x), -(at[1] - o.z));
      this.emit({ kind: 'alerted', watcher: o.id, by: from.id, at });
      const next: WatcherState = level >= STEALTH.searching ? 'searching' : 'curious';
      if (o.state !== next && o.state !== 'spotted') o.state = next;
    }
  }
  /**
   * A distraction: a noise at `at` heard within `loudness` metres. Watchers who aren't already onto you (calm) go to
   * look at it, look about for a few seconds, then go back to their post or patrol. Returns who's going.
   */
  noise(at: [number, number], loudness: number) {
    if (!this.active) return [];
    const going: string[] = [];
    for (const w of this.watchers.values()) {
      if (w.state !== 'calm' || w.actor || Math.hypot(w.x - at[0], w.z - at[1]) > loudness) continue;
      w.investigate = { at, until: Infinity }; w.yaw = Math.atan2(-(at[0] - w.x), -(at[1] - w.z)); going.push(w.id);
      this.emit({ kind: 'investigating', watcher: w.id, at });
    }
    return going;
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
    if (w.investigate && w.state === 'calm') {
      const iv = w.investigate, dx = iv.at[0] - w.x, dz = iv.at[1] - w.z, d = Math.hypot(dx, dz);
      if (iv.until === Infinity && d < 1.2) iv.until = this.clock + STEALTH.investigateLook; // there: look about
      if (iv.until !== Infinity) { w.yaw += dt * 1.2; if (this.clock >= iv.until) { w.investigate = null; w.returning = true; } return; }
      const step = Math.min(d, STEALTH.walkSpeed * dt); w.x += (dx / d) * step; w.z += (dz / d) * step; w.yaw = Math.atan2(-dx, -dz); return;
    }
    const away = Math.hypot(w.x - w.home[0], w.z - w.home[1]);
    const goal: [number, number] | null = w.state === 'searching' && w.lastSeen ? w.lastSeen : w.patrol.length > 1 ? w.patrol[w.leg % w.patrol.length] : away > 0.5 && w.state === 'calm' && w.returning ? w.home : null;
    if (!goal) { if (w.returning && away <= 0.5) { w.yaw = w.homeYaw; w.returning = false; } return; }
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
export function stealthFromObjective(o: { type: 'sneak' | 'disguise'; sightCones?: string[]; watchers?: string[]; onSpotted?: string | { graceSpots?: number }; covers?: number; bluffs?: number;
  role?: string; outfits?: string[]; holds?: 'bag' | 'crate'; restricted?: boolean; coverBy?: string; coverBarks?: string }, watcher: (name: string) => WatcherSpec | null, zone: Omit<Zone, 'restricted'> | null) {
  const names = o.sightCones ?? o.watchers ?? [];
  const watchers = names.map((n) => watcher(n)).filter((w): w is WatcherSpec => !!w);
  return {
    watchers,
    zones: zone ? [{ ...zone, restricted: o.restricted ?? true }] : [],
    disguise: o.type === 'disguise' ? { role: o.role ?? 'crew', outfits: o.outfits, holds: o.holds } : null,
    covers: o.covers ?? 0, coverBy: o.coverBy, coverBarks: o.coverBarks,
    bluffs: o.bluffs ?? (typeof o.onSpotted === 'string' && o.onSpotted.trim().toLowerCase().startsWith('bluff') ? 1 : 0),
    graceSpots: typeof o.onSpotted === 'object' && o.onSpotted ? o.onSpotted.graceSpots ?? 0 : 0,
  };
}

/**
 * Interiors' stealth markup (`interiors.stealth(interiorId)`, world space, null until the interior is streamed in):
 * posts and patrols by name become watchers, zones by name become zones. Heading convention is shared
 * (forward = (-sin yaw, -cos yaw)), so yaw passes straight through. The mission names which posts and patrols are
 * watched and who they are (pool, radio, knower, phone); interiors only says where.
 */
export interface InteriorStealth {
  posts: Record<string, { at: [number, number]; y: number; yaw: number; props?: string[] }>;
  patrols: Record<string, { loop: boolean; points: { name: string; at: [number, number]; y: number }[] }>;
  zones: Record<string, { x: number; z: number; y: number; r: number; restricted: boolean }>;
}
export function interiorWatcher(m: InteriorStealth | null, name: string, who: Omit<WatcherSpec, 'at' | 'yaw' | 'patrol' | 'actor'> & { id?: string } = { id: name }): WatcherSpec | null {
  if (!m) return null;
  const id = who.id ?? name;
  const post = m.posts[name];
  if (post) return { ...who, id, at: [...post.at], yaw: post.yaw, ...(post.props?.includes('desk_phone') && who.phone === undefined ? { phone: { countsAsRadio: true, delaySec: 3 } } : {}) };
  const pat = m.patrols[name];
  if (pat && pat.points.length) {
    const pts = pat.points.map((p) => [...p.at] as [number, number]);
    // a non-looping patrol walks back the way it came
    const patrol = pat.loop || pts.length < 3 ? pts : [...pts, ...pts.slice(1, -1).reverse()];
    const [a, b] = [pts[0], pts[1] ?? pts[0]];
    return { ...who, id, at: [...a], yaw: Math.atan2(-(b[0] - a[0]), -(b[1] - a[1])), patrol };
  }
  return null;
}
export function interiorZone(m: InteriorStealth | null, name: string, id = name): Zone | null {
  const z = m?.zones[name]; return z ? { id, x: z.x, z: z.z, r: z.r, restricted: z.restricted } : null;
}
