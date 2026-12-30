/**
 * A big hotel's door on the street (oversight, 25 Dec: the Hotel McAlpin on W 34th): a doorman under the canopy in a day and an evening shift, a
 * cab at the curb now and then with its light on, guests with suitcases who come out to it or walk off, and others who arrive by cab or on foot
 * and go in. Out by eight to noon, in from two to eight; a few late ones; nobody on the door in the small hours. Everybody grown up.
 *
 * The cab is an ordinary called cab (service.ts callCab) that belongs to the house: nobody else is told of it. Getting in and out is fares.ts's.
 */
import { projectOnPoly, hyp } from './geom';
import { WalkKind } from './laneFormat';
import { despawnPed, goFree, inCut, inSolid, reproject, setPedGoal, spawnPedNear } from './peds';
import { callCab, leaveCab } from './service';
import type { Ped, SimCore, Vehicle } from './state';
import { hiddenSpawn } from './state';

interface House { id: string; /** where the doors are, and which way they face (sim yaw) */ x: number; z: number; yaw: number; /** the doorman's place and hours (day, evening) */ man: [number, number]; shifts: [number, number][]; /** where the carpet meets the curb */ curb: [number, number] }
export const HOUSES: House[] = [{ id: 'mcalpin', x: -273.6, z: -893.4, yaw: 0, man: [-274.5, -895.2], shifts: [[420, 930], [930, 1439]], curb: [-273, -899.3] }];
const GUEST = 'npc.bus_terminal_crowd', DOORMAN = 'npc.doorman', R = 90;
/** guests leaving and arriving an hour, by the hour of the day */
const OUT = [4, 2, 1, 1, 2, 6, 14, 26, 36, 40, 40, 34, 24, 16, 14, 12, 12, 12, 14, 14, 10, 8, 6, 5], IN = [8, 5, 3, 1, 1, 1, 2, 4, 6, 8, 10, 14, 18, 22, 28, 34, 38, 40, 36, 30, 22, 18, 14, 10];
type Way = 'out' | 'toCab' | 'come' | 'in' | 'door';
interface Guest { ped: number; way: Way; t: number }

export class Hotels {
  private next = 0; private man = -1; private manShift = -1; private manFree = 0; private manT = 0; private guests: Guest[] = [];
  private cab = -1; private cabFor: 'none' | 'arrive' | 'stand' = 'none'; private cabT = 0; private cabNext = 0; private stood = 0; private outNext = 0; private inNext = 0; private h: House | null = null;
  readonly stats = { out: 0, byCab: 0, in: 0, dropped: 0, stood: 0 };
  constructor(private S: SimCore) {}
  has(id: number): boolean { return id === this.man || this.guests.some((g) => g.ped === id); }
  get doorman(): number { return this.man; }
  get cabId(): number { return this.cab; }
  /** a cab that has just let its fare out here: a guest of the house, with luggage (fares.ts) */
  guestOf(v: Vehicle): string | null { return this.h && v.id === this.cab && this.cabFor === 'arrive' ? GUEST : null; }

  step() {
    const S = this.S; if (S.t < this.next) return; this.next = S.t + 0.25;
    const f = S.focus, h = HOUSES.find((q) => hyp(q.x - f.x, q.z - f.z) < R + (this.h === q ? 25 : 0)) ?? null;
    if (!h) { if (this.h) this.close(); return; }
    if (this.h !== h) { this.h = h; S.parking?.reserve(`hotel:${h.id}`, h.curb[0], h.curb[1] - 1.2, 7.5); this.cabNext = S.t + 5; this.outNext = S.t + 8; this.inNext = S.t + 3; }
    const quiet = !!S.cut || !!S.react?.keptClear(h.x, h.z);
    this.door(h, quiet); this.car(h, quiet); this.people(h, quiet);
  }
  private close() { if (this.cab >= 0) leaveCab(this.S, this.cab); this.cab = -1; this.cabFor = 'none'; const p = this.S.pedById.get(this.man); if (p?.alive) this.off(p); this.man = -1; this.guests.length = 0; this.h = null; }
  private off(p: Ped) { if (p.state !== 'act') return; reproject(this.S, p, 9); p.state = 'walk'; p.actName = ''; p.faceYaw = undefined; }

  // ---------------------------------------------------------------- the doorman
  private door(h: House, quiet: boolean) {
    const S = this.S, m = S.minute, k = h.shifts.findIndex(([a, b]) => m >= a && m < b); let p = this.man >= 0 ? S.pedById.get(this.man) : undefined;
    if (this.man >= 0 && !(p?.alive && p.state === 'act' && (p.actName === 'stand' || p.actName === 'hail' || p.actName === 'wave'))) { this.man = -1; this.manFree = S.t + 45; p = undefined; } // (ran, or was knocked down: back in a while)
    if (p) {
      if (k !== this.manShift) { this.man = -1; p.actName = ''; p.faceYaw = undefined; goFree(p, h.x, h.z, 'marquee'); this.guests.push({ ped: p.id, way: 'door', t: S.t }); this.manFree = S.t + 12; return; } // (off duty: in at the door, and the next man comes out of it)
      if (S.t > this.manT) { p.actName = 'stand'; p.faceYaw = h.yaw + 0.25 * Math.sin(S.t / 9); }
      return;
    }
    if (k < 0 || quiet || S.t < this.manFree) return; const [x, z] = h.man, far = S.t < 3 || hyp(x - S.focus.x, z - S.focus.z) > 45 || hiddenSpawn(S, x, z, 22);
    if (!far && this.manFree === 0) this.manFree = S.t + 1; const at: [number, number] = far ? [x, z] : [h.x, h.z]; // (in sight: he comes out of the door)
    const n = this.make(DOORMAN, at[0], at[1]); if (!n) return; this.manShift = k;
    if (far) { this.stand(n, h); this.man = n.id; } else { goFree(n, x, z, 'marquee'); this.guests.push({ ped: n.id, way: 'door', t: -1 }); this.manFree = S.t + 20; }
  }
  private stand(p: Ped, h: House) { p.state = 'act'; p.actName = 'stand'; p.actPrev = 'walk'; p.timer = Infinity; p.v = 0; p.faceYaw = h.yaw; }
  /** he puts his arm up for a cab, or nods someone in */
  private sign(act: 'hail' | 'wave', yaw: number, secs: number) { const p = this.S.pedById.get(this.man); if (!p?.alive || p.state !== 'act') return; p.actName = act; p.faceYaw = yaw; this.manT = this.S.t + secs; }

  // ---------------------------------------------------------------- the cab
  private car(h: House, quiet: boolean) {
    const S = this.S, v = this.cab >= 0 ? S.vehicles.find((w) => w.id === this.cab && w.alive) : undefined;
    if (this.cab >= 0 && (!v || (!v.ride && v.state !== 'curb' && this.cabFor !== 'none'))) { this.cab = -1; this.cabFor = 'none'; this.cabNext = S.t + this.pause(); return; }
    if (!v) {
      if (quiet || S.t < this.cabNext || S.maxVehicles < 1) return; const hr = Math.floor(S.minute / 60) % 24, busy = OUT[hr] + IN[hr]; this.cabNext = S.t + 30;
      const id = callCab(S, h.curb[0], h.curb[1], true); if (id < 0) return; this.cab = id; this.cabT = S.t; this.cabFor = S.rng.next() < IN[hr] / busy * 0.7 ? 'arrive' : 'stand'; this.sign('hail', h.yaw + 0.5, 3); return;
    }
    if (!v.ride) return;
    if (v.ride.phase === 'pickup') { if (S.t - this.cabT > 200) this.free(v); return; }
    if (v.ride.phase !== 'waiting') return;
    if (hyp(v.x - h.curb[0], v.z - h.curb[1]) > 16) { this.free(v); return; } // (no room nearer: not ours)
    if (this.cabFor === 'arrive') { v.ride = null; v.hail = null; v.fare = true; v.stopKind = 'dropoff'; v.dwell = 6; this.stats.dropped++; return; } // (fares.ts: they pay and get out)
    if (this.stood === 0 || this.stood < this.cabT) { this.stood = S.t; this.stats.stood++; this.outNext = Math.min(this.outNext, S.t + 12 + 40 * S.rng.next()); }
    if (S.t - this.stood > 80) this.free(v);
  }
  private free(v: Vehicle) { leaveCab(this.S, v.id); this.cab = -1; this.cabFor = 'none'; this.cabNext = this.S.t + this.pause(); }
  /** s until the next one: a minute or so in the busy hours, ten in the small ones */
  private pause(): number { const hr = Math.floor(this.S.minute / 60) % 24; return 15 + 3600 / (OUT[hr] + IN[hr] + 4) * (0.5 + this.S.rng.next()); }

  // ---------------------------------------------------------------- the guests
  private make(arch: string, x: number, z: number): Ped | null {
    const S = this.S; if (S.peds.length >= S.maxPeds + 6) return null; const a = S.reg.list.find((q) => q.def.id === arch), p = a && spawnPedNear(S, x, z, a, 14); if (!p) return null;
    p.x = p.px = x; p.z = p.pz = z; p.onRoad = false; return p;
  }
  private people(h: House, quiet: boolean) {
    const S = this.S, hr = Math.floor(S.minute / 60) % 24, few = S.maxPeds <= 260 ? 0.6 : 1;
    if (!quiet && S.t >= this.outNext) {
      this.outNext = S.t + 3600 / (OUT[hr] * few) * (0.5 + S.rng.next()); const p = this.make(GUEST, h.x, h.z);
      if (p) { const e = p.edge, cab = this.waiting(); this.stats.out++; p.toEdge = e; p.toS = p.s; const c = projectOnPoly(S.net.g.walkEdges[e].pts, h.x, h.z), k = (c.d - 1.2) / c.d, o = this.foot(e, h); goFree(p, h.x + (o[0] - h.x) * k, h.z + (o[1] - h.z) * k, cab ? 'marquee' : 'attach'); p.toS = c.s; this.guests.push({ ped: p.id, way: cab ? 'toCab' : 'out', t: S.t }); if (cab) this.sign('wave', Math.atan2(-(h.curb[0] - h.man[0]), -(h.curb[1] - h.man[1])), 3); }
    }
    if (!quiet && S.t >= this.inNext) { // on foot from up or down the block, out of sight when they start
      this.inNext = S.t + 3600 / (IN[hr] * few) * (0.5 + S.rng.next());
      for (let i = 0; i < 6; i++) { const side = S.rng.next() < 0.5 ? -1 : 1, x = h.x + side * (28 + 40 * S.rng.next()), z = this.foot(this.edge(h), { ...h, x })[1]; { const P = S.net.g.walkEdges[this.edge(h)].pts, a = Math.min(P[0], P[P.length - 2]) + 4, b = Math.max(P[0], P[P.length - 2]) - 4; if (x < a || x > b) continue; } if (inSolid(S, x, z) || inCut(S, x, z, 1) || !hiddenSpawn(S, x, z, 25) && S.t > 5) continue; const p = this.make(GUEST, x, z); if (!p) break; reproject(S, p, 1e9); p.dir = side > 0 ? -1 : 1; this.send(p, h); break; }
    }
    // whoever has just got out of our cab
    if (this.cabFor === 'arrive') for (const p of S.peds) if (p.alive && p.state === 'walk' && p.arch.def.id === GUEST && p.startT !== -7 && hyp(p.x - h.curb[0], p.z - h.curb[1]) < 14 && !this.has(p.id) && this.out.has(p.id)) { this.out.delete(p.id); this.send(p, h); }
    let n = 0; for (const g of this.guests) if (this.one(g, h)) this.guests[n++] = g; this.guests.length = n;
  }
  /** let out of our cab: theirs from the moment they stand on the sidewalk (fares.ts) */
  readonly out = new Set<number>();
  private edge(h: House): number { let b = -1, bd = 20; for (const e of this.S.net.sidewalksNear(h.x, h.z, 20, new Set())) { const W = this.S.net.g.walkEdges[e]; if (W.kind !== WalkKind.Sidewalk) continue; const d = projectOnPoly(W.pts, h.x, h.z).d; if (d < bd) { bd = d; b = e; } } return b; }
  /** the walking line of the sidewalk straight out from (x, z) */
  private foot(e: number, h: { x: number; z: number }): number[] { const P = this.S.net.g.walkEdges[e].pts, q = projectOnPoly(P, h.x, h.z); let s = q.s; for (let i = 0; i + 3 < P.length; i += 2) { const L = hyp(P[i + 2] - P[i], P[i + 3] - P[i + 1]); if (s <= L || i + 5 >= P.length) { const k = Math.min(1, s / L); return [P[i] + (P[i + 2] - P[i]) * k, P[i + 1] + (P[i + 3] - P[i + 1]) * k]; } s -= L; } return [h.x, h.z]; }
  private send(p: Ped, h: House) { const o = this.foot(this.edge(h), h); setPedGoal(this.S, p, { kind: 'goto', x: o[0], z: o[1], speed: 1.2 }); this.guests.push({ ped: p.id, way: 'come', t: this.S.t }); }
  private waiting(): Vehicle | null { if (this.cab < 0 || this.cabFor !== 'stand') return null; const v = this.S.vehicles.find((w) => w.id === this.cab && w.alive); return v?.ride?.phase === 'waiting' && v.state === 'curb' ? v : null; }
  /** false: no longer ours */
  private one(g: Guest, h: House): boolean {
    const S = this.S, p = S.pedById.get(g.ped); if (!p?.alive) return false;
    if (g.way === 'out') return p.state === 'free';
    if (g.way === 'toCab') {
      if (p.state !== 'free') return false; if (p.then !== '') return true; const v = this.waiting(); p.toEdge = p.edge; reproject(S, p, 1e9); p.toS = p.s;
      if (!v) { p.state = 'walk'; return false; } // (gone meanwhile: on foot)
      const E = S.net.g.walkEdges[p.edge]; v.ride = null; v.stopKind = 'pickup'; v.dwell = 25; v.hail = { ped: p.id, road: E.owner, side: E.side, x: p.x, z: p.z, claimedBy: v.id, t: S.t, back: false }; p.hail = v.hail; p.state = 'hail'; p.v = 0; S.hails.push(v.hail); this.stats.byCab++; return false;
    }
    if (g.way === 'come') {
      if (p.state === 'hold' || (p.goal && hyp(p.x - h.x, p.z - h.z) < 5.5 && p.state === 'walk')) { setPedGoal(S, p, null); goFree(p, h.x, h.z, 'marquee'); g.way = 'in'; this.sign('wave', Math.atan2(-(p.x - h.man[0]), -(p.z - h.man[1])), 2.5); return true; }
      return !!p.goal && S.t - g.t < 180;
    }
    // on the carpet, or the doorman going on or off
    if (p.state !== 'free') return false; if (p.then !== '') return true;
    if (g.t < 0) { this.stand(p, h); this.man = p.id; return false; }
    if (g.way === 'in') this.stats.in++; despawnPed(S, p); return false;
  }
}
