/**
 * Gunfire (combat backlog): the shot, its travel time, the street canyon's echoes, the long tail and the HDR
 * window. The canyon echo is the signature: every shot is followed by discrete slapbacks from the real
 * facades around the shooter (image sources from the same building data the reverb uses), then flutter
 * between parallel walls, the long return from the buildings at the end of the block, and the FDN tail.
 *
 *  - Direct: `gun.<tier>` at the muzzle, delayed by distance / 343 m/s (a far shot is heard after its flash),
 *    air absorption and occlusion from the voice manager, category `gunfire`.
 *  - Echoes: first-order images across the left/right facades and the block-end walls, second order across
 *    the opposite facade, more orders where the canyon flutters. Each is a positional voice at its image
 *    position (so it comes from the wall's direction), delayed by its extra path, attenuated by the
 *    facade's coverage (`gL`/`gR`/`gF`/`gB` from CanyonAnalyzer) and by order. Up to 8 on High, 4 on Low.
 *  - HDR window: the ambience and radio buses dip 3-8 dB by how loud the shot is at the listener, hold
 *    0.25 s and recover over ~1 s. Shots stay loud without raising the integrated level; the TP limiter
 *    (torture-tested) catches the rest.
 *  - Also: near misses (`bulletPass`, a whiz when a trajectory passes within 4 m of the listener),
 *    impacts by material with ricochets, pump/dry-fire/reload foley.
 */
import type { Env } from '../env';
import type { Vec3 } from '../config';
import type { CanyonState } from '../acoustics/canyon';
import { setTimeoutAudio } from './ambience';
import { hyp3 } from '../core/hyp';

export type GunTier = 'cheap' | 'service' | 'magnum' | 'shotgun' | 'auto';

/** A weapon's sound: report family, level, far layer, bullet speed (crack if > 343 m/s), what it ejects and when. */
export interface WeaponSound { family: string; levelDb: number; far: 'gun.far.handgun' | 'gun.far.shotgun' | 'gun.far.rifle'; speed: number; eject: 'shell.brass' | 'shell.hull' | null; ejectAt: number; range: number; cycle?: string }
/** Gameplay's weapons (src/gameplay/data/defaults.ts, cf30cb3). Speeds are typical period loads. */
export const WEAPONS: Record<string, WeaponSound> = {
  'weapon.snub': { family: 'gun.snub', levelDb: 1, far: 'gun.far.handgun', speed: 230, eject: null, ejectAt: 0, range: 45 },
  'weapon.service': { family: 'gun.service', levelDb: 0, far: 'gun.far.handgun', speed: 260, eject: null, ejectAt: 0, range: 60 },
  'weapon.pistol': { family: 'gun.pistol', levelDb: 0, far: 'gun.far.handgun', speed: 360, eject: 'shell.brass', ejectAt: 0.45, range: 55 },
  'weapon.pump': { family: 'gun.shotgun', levelDb: 2, far: 'gun.far.shotgun', speed: 390, eject: 'shell.hull', ejectAt: 0.85, range: 35, cycle: 'gun.pump' },
  'weapon.sawnoff': { family: 'gun.sawnoff', levelDb: 5, far: 'gun.far.shotgun', speed: 360, eject: null, ejectAt: 0, range: 22 },
  'weapon.rifle': { family: 'gun.rifle', levelDb: 2, far: 'gun.far.rifle', speed: 820, eject: 'shell.brass', ejectAt: 1.0, range: 180, cycle: 'gun.reload' },
  'weapon.smg': { family: 'gun.smg', levelDb: -1, far: 'gun.far.handgun', speed: 260, eject: 'shell.brass', ejectAt: 0.4, range: 50 },
};
/** Narrative's named guns (content/items/weapons.json) by calibre in the id; anything else sounds like the service revolver. */
export function weaponSound(id: string): WeaponSound {
  if (WEAPONS[id]) return WEAPONS[id];
  const w = (k: string) => WEAPONS[k];
  if (/_(22|25)_/.test(id)) return { ...w('weapon.snub'), family: 'gun.cheap', levelDb: -5 };
  if (/_9_/.test(id)) return w('weapon.pistol');
  if (/_45_/.test(id)) return { ...w('weapon.pistol'), family: 'gun.smg', speed: 260 };
  if (/_12_|shotgun|pump/.test(id)) return w('weapon.pump');
  if (/_30_|rifle/.test(id)) return w('weapon.rifle');
  if (/smg|auto/.test(id)) return w('weapon.smg');
  return w('weapon.service');
}
const TIER_WEAPON: Record<GunTier, string> = { cheap: 'item.boone_22', service: 'weapon.service', magnum: 'weapon.service', shotgun: 'weapon.pump', auto: 'weapon.smg' };
/** Long tail by canyon kind: avenues and intersections roll longest, parks and open lots barely. */
const TAIL: Record<string, number> = { avenue: 0.5, intersection: 0.6, street: 0.38, park: 0.12, open: 0.1 };
export type Material = 'brick' | 'metal' | 'wood' | 'glass' | 'dirt' | 'concrete' | 'car' | 'metal_thin' | 'flesh' | 'water' | 'asphalt' | 'plaster';
/** Gameplay's world materials (core/world.ts) -> audio's impact sounds. */
const MATERIAL: Record<string, Material> = { brick: 'brick', concrete: 'concrete', metal_thin: 'metal_thin', metal_thick: 'metal', glass: 'glass', wood: 'wood', plaster: 'plaster', flesh: 'flesh', cloth: 'flesh', asphalt: 'asphalt', water: 'water' };
const C = 343;

interface Plane { n: [number, number]; d: number }
interface Image { p: Vec3; g: number; order: number; first: Plane; last: Plane }
export interface ShotReport { weapon?: string; layers?: { near: number; far: number; tail: number; tailRate: number }; interior?: string; tier: GunTier | string; distance: number; delay: number; echoes: { delay: number; gain: number; order: number }[]; hdrDb: number }

export class Gunfire {
  lastCrack: { delay: number; report: number } | null = null;
  stats = { shells: 0, cracks: 0, shots: 0, echoes: 0, blocked: 0, whiz: 0, impacts: 0, lastShot: null as ShotReport | null };
  private lastWhiz = -1; private lastShotT = -1; private lastTailT = -1; private ejectN = 0;
  constructor(private env: Env, private hdr: (db: number) => void) {}
  /** A shot within the last `s` seconds. */
  recent(s = 45) { return this.lastShotT >= 0 && this.env.ctx.currentTime - this.lastShotT < s; }

  /** Image sources for a shot at s in canyon c (2D in x/z; the height stays the muzzle's). */
  images(s: Vec3, c: CanyonState, maxN: number): Image[] {
    const nR: [number, number] = [-c.az, c.ax], nL: [number, number] = [c.az, -c.ax], ax: [number, number] = [c.ax, c.az];
    // Plane = {p : dot(p - s, n) = d}; mirror q across it.
    const mirror = (q: Vec3, n: [number, number], d: number): Vec3 => { const k = 2 * (d - ((q[0] - s[0]) * n[0] + (q[2] - s[2]) * n[1])); return [q[0] + k * n[0], q[1], q[2] + k * n[1]]; };
    const refl = (g: number) => Math.min(0.85, g * 1.15); // facade coverage -> reflection gain (brick/stone ~0.9 absorbs little)
    const L = { n: nL, d: c.dL, g: refl(c.gL) }, R = { n: nR, d: c.dR, g: refl(c.gR) };
    const F = { n: ax, d: c.dF }, B = { n: [-ax[0], -ax[1]] as [number, number], d: c.dB };
    const out: Image[] = [];
    // First order: both facades and the two block ends (the end walls are partial: cross-streets open them).
    for (const w of [L, R]) if (w.g > 0.05 && w.d < 150) out.push({ p: mirror(s, w.n, w.d), g: w.g, order: 1, first: w, last: w });
    if (c.gF > 0.03 && c.dF < 150) out.push({ p: mirror(s, F.n, F.d), g: refl(c.gF), order: 1, first: F, last: F });
    if (c.gB > 0.03 && c.dB < 150) out.push({ p: mirror(s, B.n, B.d), g: refl(c.gB), order: 1, first: B, last: B });
    // Higher orders between the parallel facades (the canyon's flutter): alternate L/R.
    const orders = c.flutter > 0.2 ? 4 : 2;
    for (const first of [L, R]) {
      let q = s, g = 1, w = first;
      for (let k = 1; k <= orders; k++) {
        if (w.g <= 0.05 || w.d >= 150) break;
        q = mirror(q, w.n, w.d); g *= w.g;
        if (k >= 2) out.push({ p: q, g, order: k, first, last: w });
        w = w === L ? R : L;
      }
    }
    return out.sort((a, b) => b.g - a.g).slice(0, maxN);
  }

  /**
   * Is this echo's path open? The first leg leaves the shooter toward its first wall; the last leg runs from the
   * last reflection point (where the listener->image line meets the last wall) to the listener. A building on
   * either leg (the shooter round a corner or indoors, the listener behind a corner) blocks the echo; the
   * image itself always sits "behind" its wall, so it can't be tested directly.
   */
  private open(s: Vec3, l: Vec3, im: Image): boolean {
    const g = this.env.geo, f = im.first;
    const fx = s[0] + (f.d - 0.6) * f.n[0], fz = s[2] + (f.d - 0.6) * f.n[1];
    if (g.crossings(s[0], s[2], fx, fz, 3.5, 1) > 0) return false;
    const w = im.last, ex = im.p[0] - l[0], ez = im.p[2] - l[2];
    // Plane of the last wall in world terms: dot(p - s, n) = d. Solve along l + u (image - l).
    const den = ex * w.n[0] + ez * w.n[1]; if (Math.abs(den) < 1e-6) return false;
    const u = (w.d - ((l[0] - s[0]) * w.n[0] + (l[2] - s[2]) * w.n[1])) / den; if (u <= 0 || u >= 1) return false;
    const px = l[0] + u * ex - 0.6 * w.n[0], pz = l[2] + u * ez - 0.6 * w.n[1];
    return g.crossings(px, pz, l[0], l[2], 3.5, 1) === 0;
  }

  /** A gunshot at `at` (muzzle). `indoors`: the shooter is inside (no street echoes; the interior reverb does it). */
  /** A gunshot by tier (the first API; maps onto the weapon table). */
  shot(at: Vec3, tier: GunTier = 'service', o: { indoors?: boolean; suppressEchoes?: boolean; /** Test only: replace the shot with another family (gun-check uses a click). */ family?: string } = {}): ShotReport {
    const w = tier === 'magnum' ? { ...WEAPONS['weapon.service'], family: 'gun.magnum', levelDb: 2 } : tier === 'service' ? { ...WEAPONS['weapon.service'] } : tier === 'shotgun' ? { ...WEAPONS['weapon.pump'], cycle: undefined, eject: null } : weaponSound(TIER_WEAPON[tier]);
    if (tier === 'service') w.family = 'gun.service';
    if (tier === 'auto') w.family = 'gun.service';
    return this.fire(at, w, { ...o, label: tier, auto: tier === 'auto' });
  }

  /** A gunshot by gameplay's weapon id ('weapon.pistol', narrative's 'item.delacroix_9_continental'...). */
  weaponShot(at: Vec3, weapon: string, o: { indoors?: boolean } = {}): ShotReport { return this.fire(at, weaponSound(weapon), { ...o, label: weapon, auto: weapon === 'weapon.smg' }); }

  /**
   * One shot, layered by distance and place:
   *  - near (report): full weight to ~25 m, then thinning as the far layer takes over (it's the air and the street
   *    that make a distant shot sound different, not just quieter);
   *  - far (`gun.far.*`): a low rounded pop and the street rolling it, rising from 20 m to full by ~120 m;
   *  - echoes (image sources) of the report near, of the far layer past 60 m;
   *  - tail (`gun.tail`): the canyon's long roll, scaled by canyon kind (avenue > street > park) and stretched to its RT60;
   *  - interior: a shot inside with the listener inside is the report in the room (no street echoes or tail; the
   *    interior reverb carries it); a street shot heard from inside is only the far layer, through the walls;
   *    a shot inside heard from the street is the far layer and a muffled report.
   */
  private fire(at: Vec3, w: WeaponSound, o: { indoors?: boolean; suppressEchoes?: boolean; family?: string; label: string; auto?: boolean }): ShotReport {
    const env = this.env, l = env.vm.listener.position;
    const d = hyp3(at[0] - l[0], at[1] - l[1], at[2] - l[2]);
    const gain = Math.pow(10, w.levelDb / 20), fam = o.family ?? w.family, delay = d / C;
    const rate = o.family ? 1 : o.auto ? env.rng.range(1.0, 1.06) : env.rng.range(0.97, 1.03);
    const listenerIn = !!env.interior, shooterIn = !!o.indoors || (listenerIn && d < 10);
    const farW = o.family ? 0 : Math.max(0, Math.min(1, (d - 20) / 100));
    let nearG = 1 - 0.6 * farW, farG = farW * 0.9;
    if (listenerIn && !shooterIn) { nearG = 0; farG = 0.6; }          // street shot heard indoors: through the walls
    else if (!listenerIn && shooterIn) { nearG *= 0.4; farG = Math.max(farG, 0.6); } // shot inside heard from the street
    const rep: ShotReport = { tier: o.label, weapon: o.label, distance: d, delay, echoes: [], hdrDb: 0, interior: listenerIn ? (shooterIn ? 'inside' : 'street-from-inside') : shooterIn ? 'inside-from-street' : 'street', layers: { near: +nearG.toFixed(2), far: +farG.toFixed(2), tail: 0, tailRate: 1 } };
    if (nearG > 0) env.oneShot(fam, { category: 'gunfire', at, gain: gain * nearG, rate, priority: 9, delay, wet: shooterIn && listenerIn ? 2 : 1 });
    if (farG > 0) env.oneShot(w.far, { category: 'gunfire', at, gain: gain * farG, rate: env.rng.range(0.95, 1.05), priority: 8, delay: delay + 0.004 });
    this.eject(at, w, d, o.auto);
    if (!shooterIn && !listenerIn && !o.suppressEchoes) {
      // Analyse the canyon at the shooter without disturbing the listener's reverb state.
      const keep = env.canyon.state, keepRays = env.canyon.lastRays.map((r) => ({ ...r })); /* analyze reuses the ray objects */ const c = env.canyon.analyze(at[0], at[2], 24); env.canyon.state = keep; env.canyon.lastRays = keepRays;
      let maxN = env.q.name === 'low' ? 4 : env.q.name === 'medium' ? 6 : 8;
      // Rapid fire: the canyon smears a burst together anyway; later rounds get the strongest few echoes only.
      const now = env.ctx.currentTime; if (now - this.lastShotT < 0.3) maxN = Math.min(maxN, 3); this.lastShotT = now;
      for (const im of this.images(at, c, maxN * 2)) {
        if (rep.echoes.length >= maxN) break;
        if (!this.open(at, l, im)) { this.stats.blocked++; continue; }
        const path = hyp3(im.p[0] - l[0], im.p[1] - l[1], im.p[2] - l[2]);
        const ed = path / C; if (ed - delay < 0.012) continue; // fused with the direct sound (precedence effect)
        // Echoes lose highs at each bounce (rate drop is a cheap tilt) on top of the voice manager's air absorption.
        env.oneShot(d > 60 && !o.family ? w.far : fam, { category: 'gunfire', at: im.p, gain: gain * im.g * (d > 60 ? Math.max(farG, 0.5) : nearG), rate: o.family ? 1 : rate * (1 - 0.03 * im.order), priority: 7, delay: ed, wet: 1.3, occlude: false });
        rep.echoes.push({ delay: +(ed - delay).toFixed(4), gain: +im.g.toFixed(3), order: im.order });
      }
      this.stats.echoes += rep.echoes.length;
      // The canyon's tail: diffuse, so placed at the shooter but never occluded; length follows the street's RT60.
      if (!o.family) {
        const amt = (TAIL[c.kind] ?? 0.3) * (1 - 0.5 * c.openness), tr = Math.max(0.7, Math.min(1.4, 1.6 / Math.max(0.5, c.rt60)));
        if (amt > 0.05 && !(o.auto && env.ctx.currentTime - this.lastTailT < 0.6)) { this.lastTailT = env.ctx.currentTime; env.oneShot('gun.tail', { category: 'gunfire', at, gain: gain * amt, rate: tr, priority: 6, delay: delay + 0.03, wet: 1.5, occlude: false }); }
        rep.layers!.tail = +amt.toFixed(2); rep.layers!.tailRate = +tr.toFixed(2);
      }
    }
    // HDR window: deeper for close, loud shots. Timed to the shot's arrival.
    const loud = Math.max(0, Math.min(1, 1 - Math.log10(Math.max(1, d / 8)) / Math.log10(60))) * gain; // 1 at <=8 m, 0 by ~480 m
    if (loud > 0.08) { rep.hdrDb = +(-3 - 5 * loud).toFixed(1); const db = rep.hdrDb; if (delay < 0.02) this.hdr(db); else setTimeoutAudio(env, delay, () => this.hdr(db)); }
    this.stats.shots++; this.stats.lastShot = rep;
    return rep;
  }

  /** Casings and hulls on the pavement, where the shooter stands (within 25 m of the listener; every other round of a burst). */
  private eject(at: Vec3, w: WeaponSound, d: number, auto?: boolean) {
    if (!w.eject || d > 25 || (auto && this.ejectN++ % 2)) return;
    const env = this.env, g = env.geo.inPark(at[0], at[2]) ? 0.35 : 1; // grass swallows the tinkle
    const a = env.rng.range(0, Math.PI * 2), r = env.rng.range(0.8, 1.6), p: Vec3 = [at[0] + Math.cos(a) * r, Math.max(0.02, at[1] - 1.35), at[2] + Math.sin(a) * r];
    if (w.cycle) env.oneShot(w.cycle, { category: 'footstep', at, gain: 0.5, priority: 6, delay: d / C + w.ejectAt - 0.35 });
    env.oneShot(w.eject, { category: 'footstep', at: p, gain: 0.45 * g, rate: env.rng.range(0.92, 1.08) * (g < 1 ? 0.8 : 1), priority: 4, delay: d / C + w.ejectAt });
    this.stats.shells++;
  }

  /** Gameplay's combat events (src/gameplay/index.ts): shot (incl. jams), impact by material. */
  bindGameplay(gp: { on(type: string, cb: (e: any) => void): void }) {
    gp.on('shot', (e: { weapon?: string; origin?: Vec3; dir?: Vec3; jammed?: boolean; indoors?: boolean }) => {
      if (!e?.origin) return;
      if (e.jammed) { this.foley('dry', e.origin); return; }
      const w = weaponSound(e.weapon ?? 'weapon.service');
      this.weaponShot(e.origin, e.weapon ?? 'weapon.service', { indoors: e.indoors });
      if (e.dir) this.bulletPass(e.origin, [e.origin[0] + e.dir[0] * w.range, e.origin[1] + e.dir[1] * w.range, e.origin[2] + e.dir[2] * w.range], w.speed);
    });
    gp.on('impact', (e: { point?: Vec3; material?: string }) => { if (e?.point) this.impact(e.point, MATERIAL[e.material ?? ''] ?? 'brick'); });
    gp.on('notice', (e: { kind?: string; point?: Vec3 }) => { if (e?.kind === 'carKnock' && e.point) this.impact(e.point, 'flesh'); });
    gp.on('hit', (e: { point?: Vec3; melee?: string }) => { if (e?.point && !e.melee) this.impact(e.point, 'flesh'); });
  }

  /**
   * A round's flight from `from` to `to` at `speed` m/s. Supersonic rounds (9 mm, .30, buckshot) crack as they pass
   * within 15 m: the shock reaches the listener before the report. Subsonic ones (.38, .45) whiz within 4 m.
   */
  bulletPass(from: Vec3, to: Vec3, speed = 260) {
    const l = this.env.vm.listener.position;
    const v = [to[0] - from[0], to[1] - from[1], to[2] - from[2]], L2 = v[0] * v[0] + v[1] * v[1] + v[2] * v[2] || 1;
    const t = Math.max(0, Math.min(1, ((l[0] - from[0]) * v[0] + (l[1] - from[1]) * v[1] + (l[2] - from[2]) * v[2]) / L2));
    const p: Vec3 = [from[0] + v[0] * t, from[1] + v[1] * t, from[2] + v[2] * t];
    const d = hyp3(p[0] - l[0], p[1] - l[1], p[2] - l[2]);
    const now = this.env.ctx.currentTime;
    if (speed > C * 1.02) {
      if (d > 15 || now - this.lastWhiz < 0.06) return; this.lastWhiz = now; this.stats.cracks++;
      const tb = Math.sqrt(L2) * t / speed, delay = tb + d / C; // bullet to the closest point, then the shock to the ear
      this.lastCrack = { delay, report: hyp3(from[0] - l[0], from[1] - l[1], from[2] - l[2]) / C };
      // A round going by within a few metres is the loudest thing in the moment: louder than its own distant report.
      this.env.oneShot('bullet.crack', { category: 'gunfire', at: p, gain: 0.5 + 1.2 * (1 - d / 15), priority: 9, delay, occlude: false });
      return;
    }
    if (d > 4 || now - this.lastWhiz < 0.08) return; this.lastWhiz = now; this.stats.whiz++;
    // The round (~260 m/s for a .38) arrives before the report from the muzzle.
    this.env.oneShot('bullet.whiz', { category: 'impact', at: p, gain: 0.5 * (1 - d / 5), rate: this.env.rng.range(0.9, 1.1), priority: 8, delay: Math.sqrt(L2) * t / 260 });
  }

  /** A bullet hit at `at` by material; hard surfaces sometimes ricochet. */
  impact(at: Vec3, material: Material = 'brick') {
    // Per material: family, gain, rate (pitch/size), ricochet chance. Thin metal (car bodies, phone booths) rings higher;
    // plaster is a dusty brick hit; asphalt a duller, lower one; flesh and cloth a body thwack; water a plunk.
    const M: Record<Material, [string, number, number, number]> = {
      brick: ['impact.brick', 0.6, 1, 0.3], concrete: ['impact.brick', 0.6, 1.1, 0.35], plaster: ['impact.brick', 0.5, 1.25, 0], asphalt: ['impact.dirt', 0.6, 0.85, 0.25],
      metal: ['impact.metal', 0.6, 0.85, 0.35], metal_thin: ['impact.metal', 0.55, 1.35, 0.15], car: ['impact.metal', 0.55, 1.35, 0.15],
      wood: ['impact.wood', 0.6, 1, 0], glass: ['glass', 0.5, 1, 0], dirt: ['impact.dirt', 0.55, 1, 0], flesh: ['impact.flesh', 0.55, 1, 0], water: ['impact.water', 0.6, 1, 0],
    };
    const [fam, g, r, rico] = M[material] ?? M.brick;
    this.stats.impacts++;
    this.env.oneShot(fam, { category: 'impact', at, gain: g, rate: r * this.env.rng.range(0.94, 1.06), priority: 6 });
    if (rico && this.env.rng.next() < rico) this.env.oneShot('bullet.ricochet', { category: 'impact', at, gain: 0.4, rate: this.env.rng.range(0.9, 1.1), priority: 6 });
  }

  /** Weapon handling foley at the shooter: 'pump' | 'dry' | 'reload'. */
  foley(kind: 'pump' | 'dry' | 'reload', at: Vec3) { this.env.oneShot(`gun.${kind}`, { category: 'footstep', at, gain: 0.6, priority: 7 }); }
}
