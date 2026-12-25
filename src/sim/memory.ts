/**
 * NPC memory of the player and greetings (REFERENCE_GAMES: the RDR2 level of NPC memory and greetings).
 *
 *  - Block memory: every block (sidewalk-side road id, `Simulation.blockAt`) keeps a decaying reputation of the
 *    player from what happened there: helped/tipped raise it; bumped, knocked down, reckless driving, theft,
 *    robbery, assault, gunfire and killings lower it (half-life ~15 sim minutes).
 *  - Personal memory: people who saw it (within the event's witness radius) remember what the player did,
 *    for about ten minutes.
 *  - Greetings: when the player passes close in front of someone, now and then (most New Yorkers say nothing)
 *    they react from what they know: recall a favour, antagonise (steady nerves) or flinch and keep away
 *    (shaky nerves), complain on a block with a bad reputation, or greet in passing on a friendly one.
 *    Event `pedGreets {id, pool, context, mood, recall, x, z}`: `pool` is the archetype's bark set
 *    (narrative's barks.*), `context` one of greet | greet_known | antagonize | fear | complain |
 *    player_running | forgiven | last_straw; `grudge` 0..3 (insults to their face raise it, 5 min or a tip/favour
 *    lower it; at 3 they shove: `pedConfronts`). `recallTag` (helped | robbed | violence) picks narrative's matching `recall` line variant.
 *  - The look of the player (`Simulation.setPlayerLook`): now and then someone close by and facing them says something about the police
 *    after them, bad driving, a beating or good clothes (`pedGreets` with context wanted | bad_driving | bruised | sharp, `look: true`).
 *  - Sources: the sim records player bumps, gunfire, kills and robbed vendors itself; gameplay reports the rest
 *    with `Simulation.remember(kind, x, z, opts)`.
 */
import { hyp } from './geom';
import type { SimCore, Ped } from './state';
import { crossMidblock, setPedGoal } from './peds';

export type MemKind = 'helped' | 'tipped' | 'insulted' | 'bumped' | 'knockdown' | 'reckless' | 'theft' | 'robbed' | 'assault' | 'gunfire' | 'killed';
const WEIGHT: Record<MemKind, number> = { helped: 3, tipped: 1.5, insulted: -0.6, bumped: -0.4, knockdown: -1.2, reckless: -1, theft: -2, robbed: -4, assault: -4, gunfire: -3, killed: -6 };
const WITNESS_R: Record<MemKind, number> = { helped: 12, tipped: 8, insulted: 6, bumped: 1.1, knockdown: 15, reckless: 20, theft: 20, robbed: 20, assault: 25, gunfire: 70, killed: 40 };
export const MEM_KINDS = Object.keys(WEIGHT) as MemKind[];
const HALF_LIFE = 900; // s
const PERSONAL = 600; // s
const GRUDGE_WEAR = 300; // s per grudge level

export type PlayerLook = 'wanted' | 'bad_driving' | 'bruised' | 'sharp';
/** Seconds between two people remarking on it, whoever they are. */
const LOOK_GAP: Record<PlayerLook, number> = { wanted: 12, bad_driving: 30, bruised: 45, sharp: 120 }; // (clothes last all day, and the pools are three lines each)
const LOOK_R = 5, LOOK_CHANCE = 0.08; // (as often as anyone says hello: narrative's pools are sized for it)
/** what most people say: nothing. The chance of a word from a passer-by, friendly block or not */
const TALK_CHANCE = 0.08;
/** ...and from someone who saw the player do harm, once the moment itself has passed */
const SOUR_CHANCE = 0.25;
/** never more than two people speaking near the player at once (oversight): a line is about this long */
const LINE_S = 4, VOICES = 2;
/** The pools with lines for it (narrative); everyone else says a passer-by's. Police on the beat don't gossip about a wanted man. */
const LOOK_POOLS = new Set(['beat_cop', 'cab_driver', 'chelsea', 'commuter', 'deuce', 'garment', 'hells_kitchen', 'neighbor', 'office', 'park', 'passerby', 'plainclothes', 'shopper', 'sro', 'street_tough', 'strip', 'truck_driver', 'wholesaler'].map((n) => `barks.${n}`));
/** pools without lines for a block that has it in for the player (narrative): those people say a passer-by's */
const NO_SOUR = new Set(['barks.vendor_calls', 'barks.grand_central', 'barks.stunt_ad']);
const POLICE_POOLS = new Set(['barks.beat_cop', 'barks.plainclothes']);

interface BlockMem { score: number; t: number; last: MemKind; lastT: number }

export class Memory {
  private blocks = new Map<number, BlockMem>();
  private nextGreet = 0;
  greetings = 0;

  constructor(private S: SimCore, private blockAt: (x: number, z: number) => number) {}

  remember(kind: MemKind, x: number, z: number, opts: { witnessR?: number; pedId?: number } = {}) {
    if (!(kind in WEIGHT)) return; // unknown kinds are ignored (never a NaN reputation)
    const S = this.S, b = this.blockAt(x, z);
    if (b >= 0) {
      const m = this.blocks.get(b) ?? { score: 0, t: S.t, last: kind, lastT: S.t };
      m.score = this.decayed(m) + (kind === 'bumped' ? 0 : WEIGHT[kind]); m.t = S.t; m.last = kind; m.lastT = S.t; // (brushing past people on a packed sidewalk is between the two of them, not the block's business)
      this.blocks.set(b, m);
    }
    const r = opts.witnessR ?? WITNESS_R[kind];
    S.pGrid.query(x, z, r, (i) => {
      const p = S.peds[i];
      if (!p || !p.alive || p.cop2 || hyp(p.x - x, p.z - z) > r) return;
      // the worst thing they saw sticks (a favour doesn't erase a shooting)
      if (!p.memKind || S.t - (p.memT ?? -1e9) > PERSONAL || WEIGHT[kind] < WEIGHT[p.memKind as MemKind]) { p.memKind = kind; p.memT = S.t; }
    });
    if (opts.pedId !== undefined) {
      const p = S.pedById.get(opts.pedId);
      if (p) {
        p.memKind = kind; p.memT = S.t;
        // a grudge (0..3) against the player: insults to their face raise it, kindness lets it go
        const g = this.grudgeOf(p);
        if (kind === 'insulted') this.setGrudge(p, Math.min(3, g + 1));
        else if ((kind === 'tipped' || kind === 'helped') && g > 0) { this.setGrudge(p, Math.max(0, g - (kind === 'helped' ? 2 : 1))); if (p.grudge === 0) p.forgive = true; }
        else if (kind === 'assault' || kind === 'robbed' || kind === 'knockdown') this.setGrudge(p, 3);
      }
    }
  }

  /** Grudge level after time has worn it down (one level per 5 min without a new insult). */
  grudgeOf(p: Ped): number {
    const g = p.grudge ?? 0; if (!g) return 0;
    const worn = Math.floor((this.S.t - (p.grudgeT ?? this.S.t)) / GRUDGE_WEAR);
    const left = Math.max(0, g - worn);
    if (left !== g) { p.grudge = left; p.grudgeT = (p.grudgeT ?? this.S.t) + worn * GRUDGE_WEAR; if (!left) p.forgive = true; }
    return left;
  }
  private setGrudge(p: Ped, g: number) {
    if (g !== (p.grudge ?? 0)) this.S.emit('pedGrudge', { id: p.id, grudge: g, archetype: p.arch.def.id });
    if (g > (p.grudge ?? 0)) p.greetCd = 0; // a fresh insult: they react the next time the player is close
    p.grudge = g; p.grudgeT = this.S.t;
  }

  /** narrative's blockGoodwill: shifts the block's standing without anyone witnessing a deed */
  goodwill(x: number, z: number, amount: number) {
    const b = this.blockAt(x, z); if (b < 0 || !Number.isFinite(amount)) return;
    const m = this.blocks.get(b) ?? { score: 0, t: this.S.t, last: 'helped' as MemKind, lastT: this.S.t };
    m.score = this.decayed(m) + amount; m.t = this.S.t; this.blocks.set(b, m);
  }
  private decayed(m: BlockMem) { return m.score * Math.pow(0.5, (this.S.t - m.t) / HALF_LIFE); }

  /** The player's standing on the block at (x,z): score (negative = bad) and the last thing remembered there. */
  reputation(x: number, z: number) {
    const b = this.blockAt(x, z), m = b >= 0 ? this.blocks.get(b) : undefined;
    if (!m) return { score: 0, last: null as MemKind | null, ago: Infinity };
    return { score: +this.decayed(m).toFixed(2), last: m.last, ago: this.S.t - m.lastT };
  }

  /** People who saw what the player did keep away from them (walk avoidance uses this). */
  fearful(p: Ped): boolean {
    if (!p.memKind || this.S.t - (p.memT ?? -1e9) > PERSONAL) return false;
    return WEIGHT[p.memKind as MemKind] <= -3 && p.nerve < 0.55;
  }

  /** air temperature (F) for heat lines (Simulation passes the scenarios' value) */
  tempF = () => 75;
  private nextAmbient = 60;
  ambient = 0;

  /** People talking to themselves and each other about the day (narrative's idle / rain / heat / brownout / night
   *  pools): now and then (every 1.5-3 min) someone standing or walking near the player says a line. */
  private ambientLine(pl: { x: number; z: number }) {
    const S = this.S;
    if (S.t < this.nextAmbient) return;
    this.nextAmbient = S.t + S.rng.range(90, 180);
    const cands: Ped[] = [];
    S.pGrid.query(pl.x, pl.z, 12, (i) => { const p = S.peds[i]; if (p && p.alive && !p.cop2 && (p.greetCd ?? 0) <= S.t && ['loiter', 'queue', 'waitBus', 'waitCross', 'walk', 'vendor'].includes(p.state) && hyp(p.x - pl.x, p.z - pl.z) < 12) cands.push(p); });
    if (!cands.length) { this.nextAmbient = S.t + 20; return; }
    const p = cands[S.rng.int(cands.length)];
    if (!this.voice()) { this.nextAmbient = S.t + 8; return; }
    // what's on people's minds: a dark signal nearby, the rain, the heat, the hour
    let dark = false;
    for (const j of S.net.dark) { const J = S.net.g.junctions[j]; if (hyp(J.x - p.x, J.z - p.z) < 90) { dark = true; break; } }
    const h = S.minute / 60;
    const context = dark ? 'brownout' : S.weather === 'rain' ? 'rain' : this.tempF() >= 90 && h > 10 && h < 20 ? 'heat' : h >= 22 || h < 5 ? 'night' : 'idle';
    p.greetCd = S.t + 45; this.ambient++;
    p.eyesT = S.t + 2.5; S.emit('pedGreets', { id: p.id, pool: p.arch.def.barks ?? `barks.${p.arch.def.id.replace(/^npc\./, '')}`, context, mood: 'ambient', recall: null, archetype: p.arch.def.id, x: p.x, z: p.z, ambient: true });
  }

  private look: PlayerLook | null = null; private quiet = false; remarks = 0;
  setLook(look: PlayerLook | null, quiet: boolean) { if (look !== this.look) this.nextLook = Math.min(this.nextLook, this.S.t + 12); this.look = look; this.quiet = quiet; }
  private nextLook = 0;
  private said: number[] = [];
  /** is there room for another voice near the player? (and takes it) */
  private voice(): boolean { const t = this.S.t; while (this.said.length && this.said[0] < t - LINE_S) this.said.shift(); if (this.said.length >= VOICES) return false; this.said.push(t); return true; }
  shunned: Record<string, number> = { look: 0, aside: 0, cross: 0 };
  /** The block dislikes the player, or there are police after them: people don't say so, they show it. Coming the player's way they look, most
   *  step aside, and a few cross the street well before they meet. Each person once a minute. (By id, no draw from S.rng.) */
  private shun(pl: { x: number; z: number; radius: number }) {
    const S = this.S, wanted = this.look === 'wanted'; if (pl.radius > 1.2 || (!wanted && this.reputation(pl.x, pl.z).score > -3)) return;
    S.pGrid.query(pl.x, pl.z, 14, (i) => {
      const p = S.peds[i]; if (!p || !p.alive || p.state !== 'walk' || p.onRoad || p.goal || p.cop || p.cop2 || p.castId || p.scriptId || p.vendor || S.t - p.shunT < 60) return;
      const dx = pl.x - p.x, dz = pl.z - p.z, d = hyp(dx, dz); if (d > 14 || d < 1) return;
      const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw), ahead = fx * dx + fz * dz; if (ahead / d < 0.7) return; // (coming towards them)
      const h = Math.sin(p.id * 78.233) * 43758.5453, u = h - Math.floor(h), alone = p.mate === undefined && !p.mates;
      if (d > 7) { if (alone && u < 0.12 && p.nerve < 0.7 && crossMidblock(S, p)) { p.shunT = S.t; p.eyesT = S.t + 1.5; this.shunned.cross++; } return; }
      p.shunT = S.t; p.eyesT = S.t + 1.5 + u; this.shunned.look++;
      if (u < 0.75) { const side = -fz * dx + fx * dz, r = p.lat * p.dir; p.latGoal = r + (side >= 0 ? side - 1.5 : side + 1.5); p.latGoalT = S.t + 4; this.shunned.aside++; } // (a metre and a half between us)
    });
  }
  /** One person near the player, facing them, remarks on how they look. Each gets one chance in four as they pass. (No draw from S.rng: the street is
   *  the same whatever the player looks like.) */
  private remark(pl: { x: number; z: number; radius: number }) {
    const S = this.S, look = this.look; if (!look || S.t < this.nextLook || pl.radius > 1.2) return; // (1.2: in a car)
    let best: Ped | null = null, bd = LOOK_R;
    S.pGrid.query(pl.x, pl.z, LOOK_R, (i) => {
      const p = S.peds[i]; if (!p || !p.alive || p.cop2 || (p.greetCd ?? 0) > S.t || !['walk', 'loiter', 'vendor', 'waitCross', 'waitBus', 'queue'].includes(p.state)) return;
      const dx = pl.x - p.x, dz = pl.z - p.z, d = hyp(dx, dz); if (d > bd || d < 0.3) return;
      if ((-Math.sin(p.yaw) * dx - Math.cos(p.yaw) * dz) / d < 0.5) return; // within 60 degrees of straight ahead of them
      if (this.grudgeOf(p) > 0 || p.forgive || (p.memKind && S.t - (p.memT ?? -1e9) < PERSONAL)) return; // (they have something of their own to say)
      if (look === 'wanted' && POLICE_POOLS.has(p.arch.def.barks ?? '')) return;
      best = p; bd = d;
    });
    const p = best as Ped | null; if (!p) return;
    const u = Math.sin(p.id * 12.9898 + Math.floor(S.t) * 78.233) * 43758.5453; p.greetCd = S.t + 45;
    if (u - Math.floor(u) >= LOOK_CHANCE || !this.voice()) return;
    this.nextLook = S.t + LOOK_GAP[look]; this.remarks++;
    const own = p.arch.def.barks ?? '';
    p.eyesT = S.t + 2.5; S.emit('pedGreets', { id: p.id, pool: LOOK_POOLS.has(own) ? own : 'barks.passerby', context: look, mood: look === 'wanted' ? 'wary' : 'neutral', recall: null, archetype: p.arch.def.id, x: p.x, z: p.z, look: true });
  }

  step(dt: number) {
    const S = this.S;
    if (S.t < this.nextGreet) return;
    this.nextGreet = S.t + 0.5;
    const pl = S.actors.find((a) => a.kind === 'player'); if (!pl) return;
    if (this.quiet) return; // (a scene is playing: nobody talks over it)
    this.shun(pl);
    this.remark(pl);
    this.ambientLine(pl);
    const sp = hyp(pl.vx, pl.vz);
    S.pGrid.query(pl.x, pl.z, 4, (i) => {
      const p = S.peds[i];
      if (!p || !p.alive || p.cop2 || (p.greetCd ?? 0) > S.t || !(['walk', 'loiter', 'vendor', 'waitCross', 'hail', 'waitBus', 'queue'].includes(p.state) || (p.state === 'act' && p.forgive && !p.goal && p.scriptId === undefined && !p.regular))) return; // (stopped at a window, he can still say it's all right)
      const dx = pl.x - p.x, dz = pl.z - p.z, d = hyp(dx, dz); if (d > 3.5 || d < 0.3) return;
      p.greetCd = S.t + 45;
      const personal = p.memKind && S.t - (p.memT ?? -1e9) < PERSONAL ? (p.memKind as MemKind) : null;
      const rep = this.reputation(p.x, p.z).score;
      const grudge = this.grudgeOf(p);
      let context = '', mood = '', shove = false;
      if (grudge === 3 && p.memKind === 'assault' && p.nerve < 0.5) { context = 'fear'; mood = 'scared'; S.react?.run(p, pl.x, pl.z, 3, 5); } // (they've been hit: no coming back for more. Only insulted: they shove, as before)
      else if (grudge === 3) { context = 'last_straw'; mood = 'furious'; shove = true; p.greetCd = S.t + 20; }
      else if (grudge === 2) { context = 'antagonize'; mood = 'angry'; }
      else if (grudge === 1) { context = 'greet_known'; mood = 'cold'; }
      else if (p.forgive) { context = 'forgiven'; mood = 'grudging'; }
      else if (personal && WEIGHT[personal] > 0) { context = 'greet_known'; mood = 'grateful'; }
      else if (personal && WEIGHT[personal] < 0) {
        if (S.t - (p.memT ?? -1e9) > 20 && !S.rng.chance(SOUR_CHANCE)) { p.eyesT = S.t + 2; if (p.state === 'walk') p.v *= 0.5; return; } // (most only look, and slow a step)
        if (p.nerve >= 0.55 || p.arch.aggression > 0.6) { context = 'antagonize'; mood = 'angry'; }
        else { context = 'fear'; mood = 'scared'; }
      } else if (rep <= -3) { if (!S.rng.chance(TALK_CHANCE)) return; context = S.rng.chance(0.5) ? 'complain' : 'fear'; mood = context === 'fear' ? 'wary' : 'sour'; }
      else if (sp > 4 && S.rng.chance(0.25)) { context = 'player_running'; mood = 'annoyed'; }
      else if (rep >= 2.5 && S.rng.chance(0.5)) { context = 'greet'; mood = 'friendly'; }
      else if (S.rng.chance(TALK_CHANCE)) { context = 'greet'; mood = S.minute < 11 * 60 ? 'brisk' : 'neutral'; } // most say nothing
      if (!context) return;
      if (!shove && !this.voice()) { p.greetCd = S.t + 6; p.eyesT = S.t + 2; return; } // (enough people talking: a look, and perhaps later)
      this.greetings++; if (context === 'forgiven') p.forgive = false; // (once it's been said: not when too many others were talking)
      if (context === 'fear' && p.state === 'walk') p.v *= 0.4; // a hesitation as the player passes
      if (context === 'antagonize' || context === 'greet_known' || context === 'greet') p.yaw = Math.atan2(dx, dz) + Math.PI; // a look at the player
      const recallTag = grudge > 0 ? 'insulted' : !personal ? undefined : personal === 'helped' || personal === 'tipped' ? 'helped' : personal === 'theft' || personal === 'robbed' ? 'robbed' : personal === 'assault' || personal === 'gunfire' || personal === 'killed' || personal === 'knockdown' ? 'violence' : personal === 'insulted' ? 'insulted' : undefined;
      if (shove) {
        // the last straw: he squares up and shoves the player (gameplay decides if it becomes a fight)
        setPedGoal(S, p, { kind: 'act', name: 'shove', duration: 1.2 });
        p.yaw = p.pyaw = Math.atan2(-dx, -dz);
        S.emit('pedConfronts', { id: p.id, act: 'shove', target: 'player', x: p.x, z: p.z, archetype: p.arch.def.id });
        this.setGrudge(p, 2); // got it off his chest, for now
      }
      p.eyesT = S.t + 2.5; const own = p.arch.def.barks ?? `barks.${p.arch.def.id.replace(/^npc\./, '')}`;
      S.emit('pedGreets', { grudge, recallTag, id: p.id, pool: (context === 'fear' || context === 'complain') && NO_SOUR.has(own) ? 'barks.passerby' : own, context, mood, recall: personal, archetype: p.arch.def.id, x: p.x, z: p.z });
    });
    void dt;
  }
}
