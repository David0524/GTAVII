/**
 * The Garment District at work (07:00-18:00, not on Sundays): people push rolling racks of clothes and loaded hand trucks
 * out of one loft building's freight entrance, along the sidewalk, across at the light, and in at another's.
 *
 * The pusher is an ordinary person on a `goto` (PedView.carry says what's in their hands: 'garment_rack', 'hand_truck_loaded',
 * 'hand_truck'); where the rack itself is comes from `racks()`: it's rolled end-on ahead of them and swings a little late
 * into a turn. People coming the other way make room for the rack, not just for its pusher. Frightened, they let go of it
 * and run, and it stays where it was until nobody's looking.
 */
import { sampleAt, hyp, projectOnPoly } from './geom';
import { LinkKind, WalkKind } from './laneFormat';
import { dockMen, docksOf, stepDocks } from './deliveries';
import { BAND, bandAt, despawnPed, nudge, goFree, reproject, setPedGoal, spawnPedNear } from './peds';
import { hiddenSpawn } from './state';
import type { Actor, Ped, SimCore } from './state';

/** exteriors' content/exteriors/loading_bays.json: x, z the middle of the door at the wall line; (-sin yaw, -cos yaw) points out to the street; width of the opening, m */
export interface Bay { id: string; x: number; z: number; yaw: number; width: number;
  /** what goes in and out here: racks of clothes (07:00-18:00, the default), cartons (the wholesale houses on Broadway: 07:30-18:00, a few still closing up till 21:45), flowers (W 28th: 04:00-09:30) */
  load?: 'racks' | 'cartons' | 'flowers';
  /** the hall behind it stands open and can be seen into */ open?: boolean }
/** exteriors' `chairs`: x, z the middle of the seat; whoever sits there looks out along (-sin yaw, -cos yaw) */
export interface HallChair { id: string; bay: string; x: number; z: number; y: number; yaw: number }
export type RackKind = 'garment_rack' | /** a canvas cart of cut cloth, pushed ahead by its rim */ 'cloth_cart' | 'hand_truck_loaded' | 'hand_truck' | 'box' | 'flowers';
/** how busy a kind of trade is at this hour, 0..1 */
function trade(load: Bay['load'], h: number): number {
  if (load === 'flowers') return h >= 4 && h < 7.5 ? 1 : h >= 7.5 && h < 9.5 ? 0.5 : 0;
  if (load === 'cartons') return h >= 7.5 && h < 9.5 ? 0.6 : h >= 9.5 && h < 16 ? 1 : h >= 16 && h < 18 ? 0.6 : h >= 18 && h < 21.75 ? 0.25 : 0;
  return h >= 12 && h < 13 ? 0.35 : h >= 8 && h < 17 ? 1 : h >= 7 && h < 18 ? 0.5 : 0;
}
export interface RackView { id: number; kind: RackKind; x: number; z: number; yaw: number; /** who pushes it, or -1: left standing */ ped: number; variant: number }
/** share of the carts that go by the road where there's a way */
const ROAD_SHARE = 0.6;
interface Trip { rack: RackView; to: Bay; phase: 'out' | 'walk' | 'road' | 'in' | 'left'; /** by the road: the points of the way, and which he's going to */ path: { x: number; z: number; road: boolean }[] | undefined; at: number | undefined; /** between the parked trucks, looking whether anything's coming */ wait: boolean; /** 0 pushed end-on, 1 broadside (at the kerb) */ turn: number }
/** centre of the thing ahead of its pusher, its length and half width */
const DIM: Record<RackKind, [number, number, number]> = { garment_rack: [1.15, 1.5, 0.32], cloth_cart: [0.95, 1.1, 0.36], hand_truck_loaded: [0.6, 0.6, 0.3], hand_truck: [0.6, 0.5, 0.28], box: [0.38, 0.35, 0.24], flowers: [0.38, 0.4, 0.26] };
const R = 100, MAX = 12, HALL_R = 85;
/** trucks standing at the freight entrances of one block (exteriors 5's proposal for W 35th-39th): two in working hours, one early and late */
function trucksAt(load: Bay['load'], h: number): number { return load === 'flowers' ? (h >= 4 && h < 9 ? 1 : 0) : h >= 8 && h < 17 ? 2 : h >= 7 && h < 18 ? 1 : 0; }
/** men standing about at an open freight hall: most at lunch */
function menAt(h: number): number { return h >= 12 && h < 13 ? 1.15 : h >= 8 && h < 17 ? 0.7 : h >= 7 && h < 18 ? 0.4 : 0; }
/** Feld's building: mission M4 starts there with racks of its own */
const QUIET = new Set(['bay_294_1']);
/** people standing in the way: how far to the rack's right, room needed */
const ST: number[] = [];

export class Freight {
  private trips: Trip[] = []; private next = 0; private busy = new Map<string, number>(); private bays: Bay[] = []; private views: RackView[] = [];
  started = 0; delivered = 0; left = 0; /** went by the road */ inRoad = 0;
  /** what walkers make room for (peds.ts goes through them like it does the player): two circles along each rack */
  readonly shapes: Actor[] = [];
  readonly pushers = new Set<number>();
  weekday = 5;
  private docks: ReturnType<typeof docksOf> | null = null; private nextDock = 0; private hall = new Map<number, string>(); private dockRacks = new Map<number, RackView>();
  constructor(private S: SimCore) { S.racks = this.shapes; S.pushers = this.pushers; }
  setBays(list: Bay[]) { this.bays = list.filter((b) => b.width >= 1.6 && !QUIET.has(b.id)); this.reach.clear(); this.docks = null; }
  racks(): readonly RackView[] { return this.views; }

  step(dt: number) {
    if (!this.bays.length && !this.trips.length) return;
    const S = this.S;
    if (S.t >= this.next) { this.next = S.t + 1; this.start(); }
    if (S.t >= this.nextDock) { this.nextDock = S.t + 0.8; this.docks ??= docksOf(S, this.bays); const h = S.minute / 60, d = this.docks;
      if (this.weekday !== 0) { stepDocks(S, d.filter((k) => (k.bay.load ?? 'racks') === 'racks'), this.weekday === 6 ? (h < 13 ? Math.min(1, trucksAt('racks', h)) : 0) : trucksAt('racks', h)); stepDocks(S, d.filter((k) => k.bay.load === 'cartons'), Math.min(1, trucksAt('cartons', h))); }
      this.men(h); this.operators(h); }
    const men = dockMen(S);
    if (!this.trips.length && !men.length) { if (this.shapes.length || this.views.length) this.shapes.length = this.views.length = 0; this.dockRacks.clear(); return; }
    for (const T of this.trips) this.run(T, dt);
    for (const T of this.trips) if (T.rack.id < 0) this.pushers.delete(T.rack.ped);
    this.trips = this.trips.filter((T) => T.rack.id >= 0);
    this.views.length = 0; this.shapes.length = 0;
    // the hand trucks between a truck's tailgate and the freight door
    for (const id of this.dockRacks.keys()) if (!men.some((p) => p.id === id)) this.dockRacks.delete(id);
    for (const p of men) {
      if (p.carry !== 'hand_truck_loaded' && p.carry !== 'hand_truck') { this.dockRacks.delete(p.id); continue; }
      const r = this.dockRacks.get(p.id) ?? { id: S.nextId++, kind: p.carry as RackKind, x: 0, z: 0, yaw: p.yaw, ped: p.id, variant: p.id % 4 }; this.dockRacks.set(p.id, r); r.kind = p.carry as RackKind;
      let d = p.yaw - r.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); r.yaw += d * Math.min(1, dt * 5); const f = DIM[r.kind][0]; r.x = p.x - Math.sin(r.yaw) * f; r.z = p.z - Math.cos(r.yaw) * f; this.views.push(r);
      if (!p.onRoad) this.shapes.push({ id: `rack${r.id}`, x: r.x, z: r.z, vx: -Math.sin(r.yaw) * p.v, vz: -Math.cos(r.yaw) * p.v, radius: DIM[r.kind][2], kind: 'rack', owner: p.id } as unknown as Actor);
    }
    for (const T of this.trips) {
      const r = T.rack, [, len, half] = DIM[r.kind], fx = -Math.sin(r.yaw), fz = -Math.cos(r.yaw), p = r.ped >= 0 ? S.pedById.get(r.ped) : undefined, v = p ? p.v : 0; this.views.push(r);
      for (const k of len > 1 ? [-0.4, 0.4] : [0]) this.shapes.push({ id: `rack${r.id}`, x: r.x + fx * k, z: r.z + fz * k, vx: fx * v, vz: fz * v, radius: half, kind: 'rack', owner: r.ped } as unknown as Actor);
      // nobody stands in it: whoever it was rolled onto (someone looking in a window, waiting at the curb) gives way sideways
      const L = len / 2 + 0.2, wide = half + 0.22;
      S.pGrid.query(r.x, r.z, L + 0.4, (i) => {
        const q = S.peds[i]; if (!q || !q.alive || q.id === r.ped) return;
        const dx = q.x - r.x, dz = q.z - r.z, along = dx * fx + dz * fz, side = -dx * fz + dz * fx; if (Math.abs(along) > L || Math.abs(side) > wide) return;
        const m = Math.min(0.03, wide - Math.abs(side)) * (side < 0 ? -1 : 1); const ox = q.x, oz = q.z; nudge(S, q, -fz * m, fx * m);
        // stopped nose to nose with it, he that way and I this: after a moment one steps round the end of it and walks on
        if (v < 0.4 && q.state === 'walk' && q.v < 0.4 && !q.goal && q.mate === undefined && this.pressed(q.id)) {
          const E = S.net.g.walkEdges[q.edge]; {
            // past its other end, on the side they're on (by the corner: as far as the sidewalk goes, and on from there)
            const go = (along >= 0 ? -1 : 1) * (len / 2 + 1.1), sd = (side < 0 ? -1 : 1) * (half + 0.45);
            for (const k of [1, -1]) { // (or the other side, if that one is the wall or the road)
              const X = r.x + fx * go - fz * sd * k, Z = r.z + fz * go + fx * sd * k, pr = projectOnPoly(E.pts, X, Z), over = pr.s < 0.2 || pr.s > S.net.walkLen[q.edge] - 0.2; bandAt(S, q.edge, pr.s);
              if (over ? pr.d > 1.8 : pr.side * pr.d < BAND[0] || pr.side * pr.d > BAND[1]) continue;
              q.toEdge = q.edge; q.toS = pr.s; q.jamT = 0; goFree(q, X, Z, 'attach'); return;
            }
          }
        }
        if (hyp(q.x - ox, q.z - oz) < Math.abs(m) * 0.5) { const e = along < 0 ? -0.04 : 0.04; nudge(S, q, fx * e, fz * e); } // (a wall or the curb there: out by the nearer end)
      });
    }
  }
  chairs: HallChair[] = [];
  /** who sits on each chair (ped id) */ private sitters = new Map<string, number>();
  /** the freight operator on his chair just inside the open hall, looking out at the street, till six */
  private operators(h: number) {
    const S = this.S, on = this.weekday >= 1 && this.weekday <= 5 && h >= 7 && h < 18;
    for (const c of this.chairs) {
      const id = this.sitters.get(c.id), p = id === undefined ? undefined : S.pedById.get(id), near = hyp(c.x - S.focus.x, c.z - S.focus.z) < HALL_R;
      if (id !== undefined && (!p || !p.alive || p.state !== 'bench')) { this.sitters.delete(c.id); continue; }
      if (p) { if (!on || !near) if (hiddenSpawn(S, c.x, c.z, 15)) { despawnPed(S, p); this.sitters.delete(c.id); } continue; }
      if (!on || !near || S.peds.length >= S.maxPeds || (S.t > 20 && !hiddenSpawn(S, c.x, c.z, 15))) continue;
      const arch = S.reg.list.find((q) => q.def.id === 'npc.garment_cutter') ?? S.reg.list.find((q) => q.behaviour === 'worker'); if (!arch) return;
      const q = spawnPedNear(S, c.x, c.z, arch, 9); if (!q) continue;
      q.x = q.px = c.x; q.z = q.pz = c.z; q.yaw = q.pyaw = c.yaw; q.v = 0; q.state = 'bench'; q.timer = Infinity; q.onRoad = false; q.carry = undefined; this.sitters.set(c.id, q.id);
    }
  }
  /** men who work there stand about at the open freight halls: back to the wall with a cigarette, or two talking; they come out of the door and go back in */
  private men(h: number) {
    const S = this.S, n = this.weekday === 0 || S.rain > 0.4 ? 0 : this.weekday === 6 && h >= 13 ? 0 : menAt(h);
    for (const id of this.hall.keys()) { const p = S.pedById.get(id); if (!p || !p.alive || p.state === 'walk' || p.state === 'flee' || p.rk) this.hall.delete(id); }
    if (S.peds.length >= S.maxPeds || !n) return;
    for (const b of this.bays) {
      if (!b.open || (b.load ?? 'racks') !== 'racks' || hyp(b.x - S.focus.x, b.z - S.focus.z) > HALL_R) continue;
      let have = 0; for (const v of this.hall.values()) if (v === b.id) have++; if (have >= Math.floor(n + ((Math.abs(b.x * 13.7 + b.z * 5.3) + Math.floor(h) * 3.7) % 1)) || !S.rng.chance(S.t < 20 ? 1 : 0.12)) continue;
      const ox = -Math.sin(b.yaw), oz = -Math.cos(b.yaw), side = (b.x * 7 | 0) % 2 ? 1 : -1, along = (b.width / 2 + 0.55 + (have % 2) * 0.95) * (have >= 2 ? -side : side), out = have === 1 ? 0.75 : 0.42;
      const x = b.x + ox * out - oz * along, z = b.z + oz * out + ox * along; let taken = false; S.pGrid.query(x, z, 0.7, (i) => { const q = S.peds[i]; if (q && q.alive && hyp(q.x - x, q.z - z) < 0.6) taken = true; }); if (taken) continue;
      const ids = ['npc.garment_cutter', 'npc.garment_pushboy', 'npc.truck_driver'], arch = S.reg.list.find((q) => q.def.id === ids[S.rng.int(3)]) ?? S.reg.list.find((q) => q.behaviour === 'worker'); if (!arch) return;
      const p = spawnPedNear(S, x, z, arch, 9); if (!p) continue; if (S.net.g.walkEdges[p.edge].kind !== WalkKind.Sidewalk) { despawnPed(S, p); continue; }
      const seen = S.t > 20 && !hiddenSpawn(S, x, z, 20); this.hall.set(p.id, b.id); p.carry = undefined;
      const mate = have === 1 ? [...this.hall].find(([id, v]) => v === b.id && id !== p.id)?.[0] : undefined, m = mate !== undefined ? S.pedById.get(mate) : undefined;
      p.actPrev = 'walk'; p.actName = m ? 'talk' : S.rng.next() < 0.6 ? 'smoke' : 'stand'; p.timer = S.rng.range(90, 420); p.faceYaw = m ? Math.atan2(-(m.x - x), -(m.z - z)) : b.yaw;
      if (seen) { p.x = p.px = b.x + ox * 0.1; p.z = p.pz = b.z + oz * 0.1; p.yaw = p.pyaw = b.yaw; goFree(p, x, z, 'hall'); }
      else { p.x = p.px = x; p.z = p.pz = z; p.yaw = p.pyaw = p.faceYaw; p.v = 0; p.state = 'act'; }
    }
  }
  private start() {
    const S = this.S, h = S.minute / 60; if (this.weekday === 0 || S.rain > 0.4) return;
    const near = this.bays.filter((b) => trade(b.load, h) > 0 && hyp(b.x - S.focus.x, b.z - S.focus.z) < R); if (near.length < 1) return;
    const want = Math.min(MAX, Math.ceil(near.reduce((n, b) => n + trade(b.load, h), 0) * 0.7), Math.ceil(S.maxPeds / 42));
    if (this.trips.length >= want || S.peds.length >= S.maxPeds || !S.rng.chance(S.t < 30 ? 1 : 0.4)) return;
    // (one from the side where the road is the only way, if none is out there now)
    const south = this.weekday >= 1 && this.weekday <= 5 && !this.trips.some((T) => T.path) ? near.filter((q) => !this.targets(q).length && (this.busy.get(q.id) ?? -1) <= S.t) : [], a = south.length && S.rng.next() < 0.6 ? south[S.rng.int(south.length)] : near[S.rng.int(near.length)]; if ((this.busy.get(a.id) ?? -1) > S.t) return;
    // (where the sidewalk is too narrow for a rack the road is the only way: W 37th's south side)
    const far = this.targets(a), street = this.weekday >= 1 && this.weekday <= 5 && (!far.length || S.rng.next() < ROAD_SHARE) ? this.bays.filter((q) => q !== a && (q.load ?? 'racks') === (a.load ?? 'racks') && Math.abs(q.x - a.x) + Math.abs(q.z - a.z) < 170) : [];
    let path: Trip['path'], b = far.length ? far[S.rng.int(far.length)] : a; for (let n = 0; n < 6 && !path && street.length; n++) { const t = street[S.rng.int(street.length)]; path = this.byRoad(a, t) ?? undefined; if (path) b = t; }
    if (b === a) return; const ox = -Math.sin(a.yaw), oz = -Math.cos(a.yaw);
    for (const q of S.actors) if (hyp(q.x - a.x - ox, q.z - a.z - oz) < 3.5) return; // (not into the player's back)
    let blocked = false; S.pGrid.query(a.x + ox * 1.5, a.z + oz * 1.5, 1.6, (i) => { const q = S.peds[i]; if (q && q.alive && hyp(q.x - a.x - ox * 1.5, q.z - a.z - oz * 1.5) < 1.4) blocked = true; }); if (blocked) return; // (they look before they come out)
    const arch = S.reg.list.find((q) => q.def.id === 'npc.garment_pushboy') ?? S.reg.list.find((q) => q.behaviour === 'worker'); if (!arch) return;
    const p = spawnPedNear(S, a.x + ox, a.z + oz, arch, 9); if (!p) return;
    if (S.net.g.walkEdges[p.edge].kind !== WalkKind.Sidewalk) { despawnPed(S, p); return; }
    const u = S.rng.next(), kind: RackKind = (a.load ?? 'racks') === 'racks' && u >= 0.5 && u < 0.62 ? 'cloth_cart' : a.load === 'cartons' ? (u < 0.5 ? 'hand_truck_loaded' : u < 0.8 ? 'box' : 'hand_truck') : a.load === 'flowers' ? (u < 0.65 ? 'flowers' : 'hand_truck_loaded') : u < 0.62 ? 'garment_rack' : u < 0.86 ? 'hand_truck_loaded' : 'hand_truck';
    p.x = p.px = a.x + ox * 0.1; p.z = p.pz = a.z + oz * 0.1; p.yaw = p.pyaw = a.yaw; p.carry = kind; p.carryUntil = Infinity;
    const E = S.net.g.walkEdges[p.edge], pr = projectOnPoly(E.pts, a.x, a.z), out = Math.max(1.2, pr.d); // out to the middle of the walk, then along it
    goFree(p, a.x + ox * out, a.z + oz * out, 'marquee');
    const f = DIM[kind][0]; this.trips.push({ rack: { id: S.nextId++, kind, x: p.x + ox * f, z: p.z + oz * f, yaw: a.yaw, ped: p.id, variant: S.rng.int(4) }, to: b, phase: 'out', turn: 0, path, at: undefined, wait: false });
    this.pushers.add(p.id); this.busy.set(a.id, S.t + 12); this.started++;
  }
  /** where a rack from this bay can go: another bay 22 to 170 m off, with room for a rack and someone passing it (2.2 m) all the way there */
  private targets(a: Bay): Bay[] {
    const c = this.reach.get(a.id); if (c) return c;
    const net = this.S.net, edgeOf = (b: Bay) => { let best = -1, bd = 6; for (const e of net.sidewalksNear(b.x, b.z, 12, new Set())) { const d = projectOnPoly(net.g.walkEdges[e].pts, b.x, b.z).d; if (d < bd) { bd = d; best = e; } } return best; };
    const wide = (e: number) => net.g.walkEdges[e].kind !== WalkKind.Sidewalk || net.walkHi[e] - net.walkLo[e] >= 2.2 || net.walkLen[e] < 12;
    const from = edgeOf(a), out: Bay[] = [];
    if (from >= 0 && wide(from)) {
      const seen = new Map<number, number>([[from, 0]]), todo = [from]; // (wide sidewalks and crossings joined to this one, up to 3 crossings away)
      for (let e = todo.shift(); e !== undefined; e = todo.shift()) for (const n of [net.g.walkEdges[e].a, net.g.walkEdges[e].b]) for (const [o] of net.walkAdj[n]) { const k = seen.get(e)! + 1; if (k <= 5 && !seen.has(o) && wide(o)) { seen.set(o, k); todo.push(o); } }
      for (const b of this.bays) { const d = hyp(b.x - a.x, b.z - a.z); if (d > 22 && d < 170 && (b.load ?? 'racks') === (a.load ?? 'racks') && seen.has(edgeOf(b))) out.push(b); }
    }
    this.reach.set(a.id, out); return out;
  }
  private reach = new Map<string, Bay[]>();
  /**
   * Down the middle of the street between the parked trucks, as the men did (Documerica 549867 and 549850, April 1973): out through a gap in the
   * parked row, along its left-hand edge with the traffic, and in through another gap. (The trucks that double-park for the freight halls stand on
   * the right.) Null: no such way from a to b just now.
   */
  private byRoad(a: Bay, b: Bay): { x: number; z: number; road: boolean }[] | null {
    const S = this.S, net = S.net, o = [0, 0, 0, 0];
    for (const l of net.lanesNear(a.x, a.z, 16, new Set())) {
      const L = net.g.links[l], R = net.g.roads[L.owner]; if (L.kind !== LinkKind.Lane || R.oneway === 0 || L.laneIndex !== L.laneCount - 1) continue;
      const pa = projectOnPoly(L.pts, a.x, a.z), pb = projectOnPoly(L.pts, b.x, b.z); if (pa.side > 0 || pb.side > 0 || pa.d > 16 || pb.d > 16 || pb.s - pa.s < 20) continue; // (left curb to left curb only: across the lane, between standing cars, they and the drivers waited for each other)
      const len = net.len[l], half = L.width / 2, gap = (s: number, d: number) => { for (let k = 0; k < 24; k++) { const q = s + d * k; if (q > 6 && q < len - 6 && S.parked!.gapAt(l, q - 1.6, q + 1.6, -1)) return q; } return NaN; };
      const s0 = gap(pa.s, 1), s1 = gap(pb.s, -1); if (!(s1 - s0 > 14)) return null;
      const at = (s: number, off: number, road: boolean) => { sampleAt(L.pts, net.cum[l], s, o); return { x: o[0] + o[3] * off, z: o[1] - o[2] * off, road }; }; // (off: to the left of the way)
      const wa = (half + 2.4 + pa.d) / 2, wb = (half + 2.4 + pb.d) / 2, c = half + 1.6, ln = half - 0.4;
      return [at(pa.s, wa, false), at(s0, wa, false), at(s0, c, true), at(s0, ln, true), at(s1, ln, true), at(s1, c, true), at(s1, wb, false), at(pb.s, wb, false)];
    }
    return null;
  }
  /** something on wheels right in front of the cart, or coming up as he's about to step out from between the trucks */
  private traffic(r: RackView, out: boolean): boolean {
    const S = this.S, fx = -Math.sin(r.yaw), fz = -Math.cos(r.yaw), L = DIM[r.kind][1] / 2; let y = false;
    S.vGrid.query(r.x, r.z, out ? 22 : 9, (i) => {
      const v = S.vehicles[i]; if (!v || !v.alive || y) return; const vx = -Math.sin(v.yaw), vz = -Math.cos(v.yaw);
      if (out) { const d = (r.x - v.x) * vx + (r.z - v.z) * vz; if (d > -v.len / 2 - 1.5 && d < v.len / 2 + 3 + v.v * 2.5 && Math.abs((r.x - v.x) * vz - (r.z - v.z) * vx) < 6) y = true; return; }
      for (const k of [L + 0.3, L + 1]) { const dx = r.x + fx * k - v.x, dz = r.z + fz * k - v.z; if (Math.abs(dx * vx + dz * vz) < v.len / 2 + 0.25 && Math.abs(dx * vz - dz * vx) < v.wid / 2 + 0.45) y = true; }
    });
    return y;
  }
  private run(T: Trip, dt: number) {
    const S = this.S, r = T.rack;
    if (T.phase === 'left') { if (hiddenSpawn(S, r.x, r.z, 25) || hyp(r.x - S.focus.x, r.z - S.focus.z) > 150) r.id = -1; return; }
    const p = S.pedById.get(r.ped);
    if (!p || !p.alive) { if (T.phase === 'in') { this.delivered++; r.id = -1; } else if (hyp(r.x - S.focus.x, r.z - S.focus.z) > 90) r.id = -1; else this.letGo(T, null); return; }
    if (p.state === 'flee' || p.state === 'cower' || p.state === 'dead' || p.state === 'act') { this.letGo(T, p); return; } // (runs, or is knocked down)
    if (T.path && T.phase === 'road') {
      const q = T.path[T.at!]; if (p.state !== 'free') { this.letGo(T, p); return; }
      const step = (T.at === 3 && T.wait) ? this.traffic(r, true) : false; if (T.wait && !step) T.wait = false; p.speed = step ? 0.02 : Math.max(0.02, Math.min(this.pace(r), this.room(r, p, dt), q.road && this.traffic(r, false) ? 0 : 9));
      if (p.then === '') {
        if (++T.at! >= T.path.length) { T.path = undefined; T.phase = 'in'; p.roadLeg = false; p.speed = this.pace(r); goFree(p, T.to.x, T.to.z, 'enterDoor'); }
        else { const n = T.path[T.at!]; p.roadLeg = n.road; if (n.road) p.onRoad = true; goFree(p, n.x, n.z, 'marquee'); T.wait = T.at === 3; if (T.at === 4) this.inRoad++; }
      }
    } else if (p.state === 'free' && p.then === '' && T.phase === 'out' && T.path) { T.phase = 'road'; T.at = 0; goFree(p, T.path[0].x, T.path[0].z, 'marquee'); }
    else if (p.state === 'free' && p.then === '') {
      if (T.phase === 'out') { reproject(S, p, 3); p.state = 'walk'; T.phase = 'walk'; const b = T.to; setPedGoal(S, p, { kind: 'goto', x: b.x - Math.sin(b.yaw) * 1.5, z: b.z - Math.cos(b.yaw) * 1.5, speed: this.pace(r) }); }
    } else if (T.phase === 'walk' && p.state === 'hold') { p.goal = null; T.phase = 'in'; goFree(p, T.to.x, T.to.z, 'enterDoor'); }
    else if (T.phase === 'walk' && !p.goal) { this.letGo(T, p); return; }
    if (T.phase === 'walk' && p.goal) p.goal.speed = Math.min(this.pace(r), this.room(r, p, dt));
    // the rack: ahead of the pusher, swinging into the turn over a third of a second or so
    // (waiting to cross: turned broadside along the kerb in front of him, not sticking out into the road)
    const wait = p.state === 'waitCross' && (r.kind === 'garment_rack' || r.kind === 'cloth_cart'); T.turn += ((wait ? 1 : 0) - T.turn) * Math.min(1, dt * 4);
    let d = p.yaw + (T.turn > 0.02 ? T.turn * Math.PI / 2 : 0) - r.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); r.yaw += d * Math.min(1, dt * 5);
    const f = DIM[r.kind][0] * (1 - T.turn) + 0.62 * T.turn, dir = r.yaw - T.turn * Math.PI / 2; r.x = p.x - Math.sin(dir) * f; r.z = p.z - Math.cos(dir) * f;
  }
  private pace(r: RackView) { return r.kind === 'hand_truck' || r.kind === 'box' || r.kind === 'flowers' ? 1.3 : 1.05; }
  /** How fast the rack may roll with the people in front of it (0: someone's right there), and which line to take: past
   *  whoever stands about, on the side with room; whoever walks or waits in its way steps aside ("watch your back!"). */
  private room(r: RackView, me: Ped, dt: number): number {
    const S = this.S, [, len, half] = DIM[r.kind], fx = -Math.sin(r.yaw), fz = -Math.cos(r.yaw); let v = 9; ST.length = 0;
    S.pGrid.query(r.x + fx * 2, r.z + fz * 2, 4.5, (i) => {
      const q = S.peds[i]; if (!q || !q.alive || q === me) return;
      const dx = q.x - r.x, dz = q.z - r.z, a = dx * fx + dz * fz, b = dx * -fz + dz * fx, side = Math.abs(b), ahead = a - len / 2;
      if (a < -len / 2 - 0.25 || ahead > 5) return;
      const pusher = this.pushers.has(q.id), walks = q.state === 'walk' || q.state === 'waitCross' || q.state === 'hail';
      if (!walks || pusher || q.v < 0.05 && q.state === 'hail') { ST.push(b, pusher ? half + 0.4 : half + 0.32); }
      if (ahead > 2.2 || side > half + 0.32) return;
      if (ahead > 0.1) { const along = Math.max(0, -Math.sin(q.yaw) * fx * q.v - Math.cos(q.yaw) * fz * q.v); v = Math.min(v, ahead < 0.55 ? along * 0.8 : along + (ahead - 0.45) * 0.7); }
      if (ahead < 1.6 && walks && !pusher && !q.onRoad) { // to the side they're on, unless there's a wall
        const s = b >= 0 ? 1 : -1, m = Math.min(half + 0.34 - side, dt * 1.3), x0 = q.x, z0 = q.z; nudge(S, q, -fz * s * m, fx * s * m);
        if (hyp(q.x - x0, q.z - z0) < m * 0.3) nudge(S, q, fz * s * m * 1.3, -fx * s * m * 1.3);
      }
    });
    const E = me.edge >= 0 ? S.net.g.walkEdges[me.edge] : null;
    if (E && E.kind === WalkKind.Sidewalk) {
      bandAt(S, me.edge, me.s); const at = me.lat * me.dir, lo = me.dir > 0 ? BAND[0] : -BAND[1], hi = me.dir > 0 ? BAND[1] : -BAND[0], pref = (lo + hi) / 2 + (hi - lo) * 0.25; // (a little right of the middle)
      let best = pref, cost = 1e9;
      for (let k = 0; k <= 10; k++) {
        const g = lo + ((hi - lo) * k) / 10; let c = Math.abs(g - pref) * 0.5 + Math.abs(g - at) * 0.4;
        for (let n = 0; n < ST.length; n += 2) { const over = ST[n + 1] - Math.abs(at + ST[n] - g); if (over > 0) c += 5 + over * 10; }
        if (c < cost) { cost = c; best = g; }
      }
      me.latGoal = best; me.latGoalT = S.t + 1;
      // working round someone: creep on sideways rather than stand there
      if (v < 0.35 && Math.abs(best - at) > 0.12) v = 0.35;
    }
    if (v < 0.3 && S.t > this.callT) { this.callT = S.t + 9 + S.rng.next() * 12; S.emit('rackCall', { id: me.id, x: me.x, z: me.z }); }
    return Math.max(0, v);
  }
  private callT = 0;
  /** who stands pressed against a rack (ped id -> since when, last seen so) */
  private passT = new Map<number, { t0: number; t: number }>();
  /** true once they have stood so for a second and a half */
  private pressed(id: number): boolean {
    const t = this.S.t, e = this.passT.get(id);
    if (!e || t - e.t > 0.7) { if (this.passT.size > 60) this.passT.clear(); this.passT.set(id, { t0: t, t }); return false; }
    e.t = t; if (t - e.t0 < 1.5) return false; this.passT.delete(id); return true;
  }
  private letGo(T: Trip, p: Ped | null) { if (p) { p.carry = undefined; p.carryUntil = undefined; if (p.goal) p.goal = null; } this.pushers.delete(T.rack.ped); T.rack.ped = -1; T.phase = 'left'; this.left++; this.S.emit('rackLeft', { id: T.rack.id, kind: T.rack.kind, x: T.rack.x, z: T.rack.z }); }
}
