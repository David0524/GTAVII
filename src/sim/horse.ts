/**
 * Horses loose in the street (narrative side quest "The Runaway from the Garden"; also any carriage horse that
 * bolts). Animal AI that spooks, can be herded, and comes to a sugar lure.
 *
 *  - `spawn(x, z)` puts a loose horse on the street. Its calm (0..1) climbs slowly while nothing frightens it.
 *  - Spooks: gunfire and threats (alarm), a horn right beside it, a car brushing past fast (within 3.5 m), someone running at it.
 *    A frightened horse bolts (7-9 m/s) away from the fright for a few seconds, along the streets.
 *  - Herding: someone walking up within 8 m pushes it on, away from them (a trot inside 4 m), so the player can
 *    steer it by where they stand.
 *  - Sugar lure: `lure(id, x, z)` - a horse within 18 m that has stopped bolting (calm > 0.25) walks over, stops at the hand and eats (calm rises
 *    fast). `lead(id, actorId)` once caught: it follows that actor at a walk. `release(id)` lets it go.
 *  - It stays on open ground (roads and sidewalks: never into a building). Drivers and pedestrians treat it
 *    as a large obstacle (it rides along as an actor), pigeons scatter from it.
 *  - Views come out with the wildlife (`species: 'horse'`; state stand | graze | walk | trot | bolt | eat | led).
 *    Events: horseSpooked {id, why}, horseBolt, horseCalm, horseLured, horseLed.
 */
import type { SimCore, Actor } from './state';
import type { WildlifeView } from './wildlife';
import { projectOnPoly } from './geom';
import { LinkKind, WalkKind } from './laneFormat';
import { heightAt } from '../shared/terrain';

export interface Horse {
  id: number; x: number; z: number; yaw: number; speed: number; px: number; pz: number;
  state: 'stand' | 'graze' | 'walk' | 'trot' | 'bolt' | 'eat' | 'led';
  calm: number; timer: number; fleeX: number; fleeZ: number;
  lure: { x: number; z: number } | null; leader: string | null; variant: number; spookCd?: number; stuck?: boolean; bestD?: number; bestT?: number;
}

export class Horses {
  list: Horse[] = [];
  private nextId = 900000;
  private horn: { x: number; z: number; t: number }[] = [];

  constructor(private S: SimCore) {}
  /** every honk (Simulation forwards the event): a horn close by frightens it */
  onHonk(x: number, z: number) { if (this.list.length) this.horn.push({ x, z, t: this.S.t }); }

  spawn(x: number, z: number, variant = 0): number {
    const h: Horse = { id: this.nextId++, x, z, yaw: 0, speed: 0, px: x, pz: z, state: 'stand', calm: 0.35, timer: 2, fleeX: x, fleeZ: z, lure: null, leader: null, variant };
    this.list.push(h); return h.id;
  }
  get(id: number) { return this.list.find((h) => h.id === id); }
  lure(id: number, at: { x: number; z: number } | null) { const h = this.get(id); if (!h) return false; h.lure = at; h.bestD = undefined; h.bestT = undefined; return true; }
  lead(id: number, actor: string | null) { const h = this.get(id); if (!h) return false; h.leader = actor; h.state = actor ? 'led' : 'stand'; if (actor) this.S.emit('horseLed', { id, by: actor }); return true; }
  remove(id: number) { this.list = this.list.filter((h) => h.id !== id); }

  /** gunfire / threat near: every horse in range takes fright */
  alarm(x: number, z: number, r: number) { for (const h of this.list) if (Math.hypot(h.x - x, h.z - z) < r) this.spook(h, x, z, 'gunfire', 0.6); }

  private spook(h: Horse, x: number, z: number, why: string, amount: number) {
    if (h.state === 'led' && amount < 0.5) return;
    h.calm = Math.max(0, h.calm - amount);
    if (h.state === 'bolt') { h.fleeX = x; h.fleeZ = z; h.timer = Math.max(h.timer, 2); return; } // already running: keeps going, away from the new fright
    if ((h.spookCd ?? 0) <= this.S.t) { h.spookCd = this.S.t + 3; this.S.emit('horseSpooked', { id: h.id, why, x: h.x, z: h.z }); }
    if (h.calm < 0.3) { h.state = 'bolt'; h.timer = this.S.rng.range(3, 6); h.fleeX = x; h.fleeZ = z; h.leader = null; this.S.emit('horseBolt', { id: h.id, x: h.x, z: h.z }); }
  }

  /** As actors for traffic and crowds (drivers stop for it, people step aside). */
  actors(): Actor[] { return this.list.map((h) => ({ id: `horse${h.id}`, x: h.x, z: h.z, vx: -Math.sin(h.yaw) * h.speed, vz: -Math.cos(h.yaw) * h.speed, radius: 1.3, kind: 'vehicle' as const })); }

  views(out: WildlifeView[]) {
    for (const h of this.list) out.push({ id: h.id, species: 'horse' as WildlifeView['species'], x: h.x, y: heightAt(h.x, h.z), z: h.z, yaw: h.yaw, speed: h.speed, state: h.state, variant: h.variant });
  }

  /** On open ground: a road (lane plus parking lane) or a sidewalk. */
  private open(x: number, z: number): boolean {
    const net = this.S.net;
    for (const l of net.lanesNear(x, z, 8, new Set())) { const L = net.g.links[l]; if (L.kind !== LinkKind.Lane) continue; if (projectOnPoly(L.pts, x, z).d < L.width / 2 + 2.6) return true; }
    for (const e of net.sidewalksNear(x, z, 8, new Set())) { const E = net.g.walkEdges[e]; if (E.kind === WalkKind.Sidewalk && projectOnPoly(E.pts, x, z).d < E.half + 0.2) return true; }
    return false;
  }

  step(dt: number) {
    const S = this.S;
    this.horn = this.horn.filter((x) => S.t - x.t < 0.5);
    for (const h of this.list) {
      h.px = h.x; h.pz = h.z; h.timer -= dt;
      // frights
      for (const x of this.horn) if (Math.hypot(x.x - h.x, x.z - h.z) < 8) this.spook(h, x.x, x.z, 'horn', 0.15); // (Midtown honks all day: only one right beside it)
      this.horn.length = 0;
      let push: Actor | null = null, pd = Infinity;
      for (const a of S.actors) {
        if (a.id.startsWith('horse')) continue;
        const d = Math.hypot(a.x - h.x, a.z - h.z), sp = Math.hypot(a.vx, a.vz);
        if (a.kind === 'vehicle' && d < 3.5 && sp > 8) this.spook(h, a.x, a.z, 'car', 0.15 * dt * 10);
        else if (a.kind === 'player' && d < 6 && sp > 3 && h.state !== 'led' && h.state !== 'eat') this.spook(h, a.x, a.z, 'running', 0.3 * dt * 5);
        if (a.kind === 'player' && d < 8 && d < pd) { pd = d; push = a; }
      }
      S.vGrid.query(h.x, h.z, 6, (i) => { const v = S.vehicles[i]; if (v && v.v > 8 && Math.hypot(v.x - h.x, v.z - h.z) < 3.5) this.spook(h, v.x, v.z, 'car', 0.15 * dt * 10); }); // (a city horse is used to traffic a lane away)
      // what it does
      let goal: [number, number] | null = null, sp = 0;
      if (h.state === 'bolt') {
        if (h.timer <= 0) { h.state = 'stand'; h.timer = 2; }
        else { const dx = h.x - h.fleeX, dz = h.z - h.fleeZ, d = Math.hypot(dx, dz) || 1; goal = [h.x + dx / d * 10, h.z + dz / d * 10]; sp = 8; }
      } else if (h.state === 'led' && h.leader) {
        const a = S.actors.find((x) => x.id === h.leader);
        if (a && Math.hypot(a.x - h.x, a.z - h.z) > 2.2) { goal = [a.x, a.z]; sp = Math.min(3.5, Math.max(1.2, Math.hypot(a.vx, a.vz))); }
        h.calm = Math.min(1, h.calm + dt * 0.02);
      } else if (h.lure && h.calm > 0.25 && Math.hypot(h.lure.x - h.x, h.lure.z - h.z) < 18) { // sugar beats being herded
        const d = Math.hypot(h.lure.x - h.x, h.lure.z - h.z);
        if (d < (h.bestD ?? Infinity) - 0.2) { h.bestD = d; h.bestT = S.t; }
        const noGain = S.t - (h.bestT ?? S.t) > 2; // as close as the ground lets it get
        if (d > 1.4 && !(d < 3.5 && (h.stuck || noGain))) { goal = [h.lure.x, h.lure.z]; sp = 1.3; if (h.state !== 'walk') S.emit('horseLured', { id: h.id }); h.state = 'walk'; } // (as close as the ground allows)
        else { h.state = 'eat'; h.calm = Math.min(1, h.calm + dt * 0.15); }
      } else if (push && h.state !== 'eat') {
        // herded: moves on, away from whoever walks up
        const dx = h.x - push.x, dz = h.z - push.z, d = Math.hypot(dx, dz) || 1;
        goal = [h.x + dx / d * 6, h.z + dz / d * 6]; sp = d < 4 ? 3.2 : 1.4; h.state = d < 4 ? 'trot' : 'walk';
      } else {
        h.calm = Math.min(1, h.calm + dt * 0.02);
        if (h.timer <= 0) { h.state = S.rng.chance(0.5) ? 'graze' : 'stand'; h.timer = S.rng.range(4, 12); if (h.calm > 0.6 && h.state === 'graze') S.emit('horseCalm', { id: h.id }); }
      }
      // move, staying on open ground (turn off a wall rather than into it)
      if (goal && sp > 0) {
        const want = Math.atan2(-(goal[0] - h.x), -(goal[1] - h.z));
        let moved = false;
        for (const off of [0, 0.5, -0.5, 1.0, -1.0, 1.6, -1.6]) {
          const yaw = want + off, nx = h.x - Math.sin(yaw) * sp * dt, nz = h.z - Math.cos(yaw) * sp * dt;
          if (!this.open(nx, nz)) continue;
          let dy = yaw - h.yaw; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI;
          h.yaw += Math.max(-3 * dt, Math.min(3 * dt, dy));
          h.x = nx; h.z = nz; moved = true; break;
        }
        h.speed = moved ? sp : 0; h.stuck = !moved;
        if (!moved && h.state === 'bolt') h.timer = Math.min(h.timer, 0.5); // cornered: it stops
      } else h.speed = 0;
    }
  }
}
