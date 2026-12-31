/**
 * Reasons to be somewhere (oversight, 23 Dec): some of the people walking by stop at the building line for a while. The
 * street holds no more people for it, but not everyone on it is only on the way through.
 *
 *  - reads the paper, smokes, or just leans there watching the street.  act `readPaper`, `smoke`, `lean`
 *  - waits for someone (`waitSomeone`): and someone comes. A walker heading their way stops, the two talk (`talk`), and
 *    they walk on together. Nobody by the end of their patience: they leave alone.
 *  - in the rain, people without an umbrella stand in under a shopfront and watch it come down (`shelter`) till it eases.
 *
 * Near the focus only (R). In view someone walks over to the wall; out of view they're simply there. Never where it would
 * leave no room to pass, at a door, in a cutscene's shot, or by an active mission's marker. Adults only, like everyone.
 */
import type { Ped, SimCore } from './state';
import { hiddenSpawn } from './state';
import { SpotKind, WalkKind } from './laneFormat';
import { hyp, sampleAt } from './geom';
import { inSquare } from './districts';
import { bandAt, BAND, goFree, inCut, inSolid, joinUp, ordinaryWalker, reproject } from './peds';

const R = 90, SPACING = 5, WALK_ROOM = 2.0;
const NAMES = new Set(['readPaper', 'smoke', 'waitSomeone', 'shelter', 'talk']);
interface Rec { id: number; name: string; dur: number; /** since when, on the spot */ t0: number; yaw: number; /** who they were waiting for */ friend: number; /** when they turn up, at the earliest (after they've given up: they don't) */ meetT: number; /** the one who came */ came?: boolean }
const tmp = [0, 0, 0, 0];

/** share of the people near the player who are standing somewhere for a reason of this kind */
export function lingerShare(minute: number, rain: number): number {
  if (rain > 0.15) return 0.12;
  const h = minute / 60;
  if (h < 5) return 0.05; if (h < 7) return 0.06; if (h < 9.5) return 0.08; if (h < 11.5) return 0.11; if (h < 14.5) return 0.14; if (h < 16.5) return 0.12; if (h < 18.5) return 0.1; if (h < 23) return 0.15; return 0.1;
}

export class Linger {
  private recs = new Map<number, Rec>();
  private next = 0;
  started: Record<string, number> = {}; met = 0;
  /** street doors (doors.ts, hero interiors): nobody stands in one */
  doorNear: ((x: number, z: number) => boolean) | null = null;
  constructor(private S: SimCore) {}
  has(id: number): boolean { return this.recs.has(id); }

  /** a `free` walk ended with then 'linger' (peds.ts) */
  arrived(p: Ped) {
    const r = this.recs.get(p.id), S = this.S; reproject(S, p, 3);
    if (!r) { p.state = 'walk'; return; }
    if (r.came) { // the one they were waiting for: the two of them talk
      const w = S.pedById.get(r.friend), wr = w && this.recs.get(w.id);
      if (!w || !wr || w.state !== 'act' || w.actName !== 'waitSomeone') { this.recs.delete(p.id); p.state = 'walk'; return; }
      const T = S.rng.range(6, 15);
      this.stand(p, 'talk', T, Math.atan2(-(w.x - p.x), -(w.z - p.z))); this.stand(w, 'talk', T, Math.atan2(-(p.x - w.x), -(p.z - w.z)));
      r.name = wr.name = 'talk'; this.met++; S.emit('peopleMet', { a: w.id, b: p.id, x: w.x, z: w.z }); return;
    }
    r.t0 = S.t; this.stand(p, r.name, r.dur, r.yaw);
  }
  private stand(p: Ped, name: string, dur: number, yaw: number) { p.state = 'act'; p.actName = name; p.actPrev = 'walk'; p.timer = dur; p.v = 0; p.faceYaw = yaw; }

  step() {
    const S = this.S; if (S.t < this.next) return; const first = this.next === 0; this.next = S.t + 1;
    const rain = S.rain, share = lingerShare(S.minute, rain);
    for (const [id, r] of this.recs) {
      const p = S.pedById.get(id);
      const here = p && p.alive && ((p.state === 'act' && p.actName === r.name) || (p.state === 'free' && p.then === 'linger'));
      if (!here) {
        this.recs.delete(id);
        // talked, and off together
        if (p && p.alive && r.name === 'talk' && r.friend >= 0 && !r.came) { const q = S.pedById.get(r.friend); if (q && q.alive && p.state === 'walk' && q.state === 'walk' && p.edge === q.edge) joinUp(S, q, p); }
        continue;
      }
      if (r.name === 'waitSomeone' && p.state === 'act' && r.friend < 0 && S.t > r.meetT) this.meet(p, r);
      if (r.name === 'shelter' && p.state === 'act' && rain < 0.15) p.timer = Math.min(p.timer, 1 + (id % 7)); // (it's easing: off they go, not all at once)
    }
    if (S.cut) return;
    let n = 0, on = 0; const C: Ped[] = [], f = S.focus;
    for (const p of S.peds) {
      if (!p.alive || p.cop2 || p.state === 'external' || p.state === 'bench' || hyp(p.x - f.x, p.z - f.z) > R) continue;
      n++; if (this.recs.has(p.id) || (p.state === 'act' && NAMES.has(p.actName))) { on++; continue; }
      if (p.state === 'walk' && ordinaryWalker(p) && !p.onRoad && !p.cop && !p.jaywalking && p.goalSpot < 0) C.push(p);
    }
    const square = inSquare(f) && rain < 0.15 && S.minute >= 17 * 60; let want = Math.round(n * (square ? Math.max(share, 0.3) : share)) - on; // (Times Square of an evening: a third of them stand about)
    if (want <= 0 || !C.length) return;
    want = first || S.t < 3 ? want : Math.min(want, 3);
    if (square) C.sort((a, b) => this.toCorner(a) - this.toCorner(b)); const i0 = square ? 0 : S.rng.int(C.length); // (and they stand at the corners)
    for (let k = 0; k < C.length && want > 0; k++) if (this.start(C[(i0 + k) % C.length])) want--;
  }

  private toCorner(p: Ped): number { const L = this.S.net.walkLen[p.edge], s = Math.min(p.s, L - p.s); return s < 9 ? 40 + s : s; }
  /** where p could stand: at the building line a little further on; x, z in OUT, facing the street */
  private spotFor(p: Ped, ahead: number): boolean {
    const S = this.S, net = S.net, e = p.edge, E = net.g.walkEdges[e], len = net.walkLen[e];
    if (E.kind !== WalkKind.Sidewalk) return false;
    const s = p.s + p.dir * ahead; if (s < 9 || s > len - 9) return false;
    bandAt(S, e, s); if (BAND[1] - BAND[0] < WALK_ROOM) return false;
    const w = E.side > 0 ? 1 : -1, lat = w > 0 ? BAND[1] : BAND[0]; sampleAt(E.pts, net.walkCum[e], s, tmp);
    const x = tmp[0] - tmp[3] * lat, z = tmp[1] + tmp[2] * lat;
    // room to pass: nothing solid standing across from here, nobody already standing close by
    let ok = !inSolid(S, x, z) && !(this.doorNear && this.doorNear(x, z)); if (!ok) return false;
    const narrow = BAND[1] - BAND[0] < 3;
    S.obsGrid.query(x, z, 3.5, (i) => { const o = S.obstacles[i], d = hyp(o.x - x, o.z - z); if (d < o.r + 0.6 || (narrow && d < 3.5)) ok = false; });
    S.pGrid.query(x, z, SPACING, (i) => { const q = S.peds[i]; if (!q || q === p || !q.alive) return; const d = hyp(q.x - x, q.z - z); if ((d < SPACING && q.state !== 'walk') || d < 0.8) ok = false; });
    if (!ok) return false;
    for (const r of this.recs.values()) { const q = S.pedById.get(r.id); if (q && q !== p && q.state === 'free' && hyp(q.tx - x, q.tz - z) < SPACING) return false; }
    if (S.keepClear) for (const k of S.keepClear) if (hyp(k.x - x, k.z - z) < 8) return false;
    for (const a of S.actors) if (a.kind === 'player' && hyp(a.x - x, a.z - z) < 1.6) return false;
    this.ox = x; this.oz = z; this.oyaw = Math.atan2(-(w * tmp[3]), w * tmp[2]); // (away from the wall: the wall is along w * (-dz, dx))
    return true;
  }
  private ox = 0; private oz = 0; private oyaw = 0;

  private start(p: Ped): boolean {
    const S = this.S, wet = S.rain > 0.15; if (wet && p.umb < 9) return false; // (an umbrella up: on their way)
    const hidden = S.t < 3 || hiddenSpawn(S, p.x, p.z, 20);
    if (!this.spotFor(p, hidden ? 0 : S.rng.range(1.5, 4))) return false;
    if (wet && !this.byShop(p.edge, this.ox, this.oz)) return false;
    const h = S.minute / 60, u = S.rng.next();
    const paper = h >= 6 && h < 20 ? (h < 10 ? 0.4 : 0.22) : 0, name = wet ? 'shelter' : u < paper ? 'readPaper' : u < paper + 0.32 ? 'smoke' : 'waitSomeone';
    const dur = name === 'shelter' ? S.rng.range(60, 240) : name === 'smoke' ? S.rng.range(25, 70) : name === 'waitSomeone' ? S.rng.range(35, 110) : S.rng.range(25, 90);
    const r: Rec = { id: p.id, name, dur, t0: S.t, yaw: this.oyaw + S.rng.range(-0.35, 0.35), friend: -1, meetT: S.t + S.rng.range(12, 120) };
    this.recs.set(p.id, r); this.started[name] = (this.started[name] ?? 0) + 1;
    if (hidden) { p.x = p.px = this.ox; p.z = p.pz = this.oz; p.yaw = p.pyaw = r.yaw; r.t0 = S.t - S.rng.range(0, dur * 0.7); reproject(S, p, 3); this.stand(p, name, dur - (S.t - r.t0), r.yaw); }
    else goFree(p, this.ox, this.oz, 'linger');
    return true;
  }
  /** beside a shopfront (its doorway and awning) */
  private shops: Map<number, number[]> | null = null;
  private byShop(e: number, x: number, z: number): boolean {
    const g = this.S.net.g;
    if (!this.shops) { this.shops = new Map(); g.spots.forEach((q, i) => { if (q.kind === SpotKind.Storefront || q.kind === SpotKind.Stoop) { const l = this.shops!.get(q.edge); if (l) l.push(i); else this.shops!.set(q.edge, [i]); } }); }
    for (const i of this.shops.get(e) ?? []) if (hyp(g.spots[i].x - x, g.spots[i].z - z) < 6) return true;
    return false;
  }

  /** the one they're waiting for: an ordinary walker coming along the same sidewalk, 3 to 12 m off */
  private meet(w: Ped, r: Rec) {
    const S = this.S; let best: Ped | null = null, bd = 12;
    S.pGrid.query(w.x, w.z, 12, (i) => {
      const q = S.peds[i]; if (!q || q === w || !q.alive || q.state !== 'walk' || q.edge !== w.edge || q.onRoad || q.cop || q.jaywalking || q.goalSpot >= 0 || !ordinaryWalker(q) || this.recs.has(q.id)) return;
      const along = (w.s - q.s) * q.dir; if (along < 3 || along > 12) return; const d = hyp(q.x - w.x, q.z - w.z); if (d < bd) { bd = d; best = q; }
    });
    const q = best as Ped | null; if (!q || inCut(S, w.x, w.z, 1)) return;
    // stops short of them on the side they came from, a step out from the wall
    const E = S.net.g.walkEdges[w.edge]; sampleAt(E.pts, S.net.walkCum[w.edge], Math.max(0, w.s), tmp);
    const wx = -tmp[3] * (E.side > 0 ? 1 : -1), wz = tmp[2] * (E.side > 0 ? 1 : -1), x = w.x - tmp[2] * q.dir * 0.8 - wx * 0.3, z = w.z - tmp[3] * q.dir * 0.8 - wz * 0.3;
    if (inSolid(S, x, z)) return;
    r.friend = q.id; w.timer = Math.max(w.timer, 14); w.faceYaw = Math.atan2(-(q.x - w.x), -(q.z - w.z)); // (sees them coming)
    this.recs.set(q.id, { id: q.id, name: 'talk', dur: 10, t0: S.t, yaw: 0, friend: w.id, meetT: 0, came: true });
    goFree(q, x, z, 'linger');
  }
}
