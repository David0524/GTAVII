/**
 * Park life (Madison Square slice, oversight 10 Dec): people on the park benches by the hour, dog walkers on the
 * park-side sidewalks, a few loners on the benches after midnight. Adults only.
 *
 * Benches come from parks.json ([x, z, yaw]; the seat faces the bench's local +z, so a sitter's yaw is bench yaw + pi;
 * two seats per bench, 0.45 m either side of centre, seat height 0.45 m). Benches within BENCH_R of the focus are
 * filled toward a target share by hour; a bench out of view is filled by seating someone directly, one in view by
 * walking someone in from the nearest sidewalk. Sitters stay a while (longer in the evening) and walk back out.
 *
 *   07-10 0.15 | 10-12 0.3 | 12-14 0.45 (lunch) | 14-17 0.3 | 17-20:30 0.45 (dusk, audio's bench talk) |
 *   20:30-22:30 0.35 | 22:30-24 0.08 | 00-05 0.04 (loners) | 05-07 0.05
 */
import { hiddenSpawn, type Ped, type SimCore } from './state';
import { despawnPed, spawnPedNear } from './peds';
import { projectOnPoly, sampleAt, empty } from './geom';
import { WalkKind } from './laneFormat';
import type { ArchetypeRt } from './archetypes';

export interface Bench { x: number; z: number; yaw: number; seats: [number, number]; /** a sidewalk point with a clear straight walk to the seat (no carriageway between): undefined = not looked yet, null = none */ access?: { x: number; z: number } | null }
const BENCH_R = 110, SEAT_H = 0.45, SEAT_OFF = 0.45;
const tmp = [0, 0];

export function benchShare(minute: number): number {
  const h = minute / 60;
  if (h < 5) return 0.04; if (h < 7) return 0.05; if (h < 10) return 0.15; if (h < 12) return 0.3; if (h < 14) return 0.45;
  if (h < 17) return 0.3; if (h < 20.5) return 0.45; if (h < 22.5) return 0.35; return 0.08;
}

export class ParkLife {
  benches: Bench[] = [];
  /** seated now / walk-ins on the way (stats for the test and the heatmap) */
  seated = 0; walking = 0; dogWalkers = 0; droppedInRoad = 0;
  private scanT = 0;
  private near: number[] = [];
  constructor(private S: SimCore, private leash: (pedId: number) => void) {}

  // (parks.json has benches out on plazas that are carriageway in the lane graph, e.g. Broadway through the Flatiron
  // triangle: those are dropped, and a walk-in never crosses a road)
  private roadBox: number[][] | null = null;
  private inRoad(x: number, z: number): boolean {
    const g = this.S.net.g;
    if (!this.roadBox) this.roadBox = g.roads.map((R) => { let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity; for (let k = 0; k < R.pts.length; k += 2) { a = Math.min(a, R.pts[k]); b = Math.max(b, R.pts[k]); c = Math.min(c, R.pts[k + 1]); d = Math.max(d, R.pts[k + 1]); } const w = R.width / 2 + 0.6; return [a - w, b + w, c - w, d + w]; });
    for (let i = 0; i < g.roads.length; i++) { const B = this.roadBox[i]; if (x < B[0] || x > B[1] || z < B[2] || z > B[3]) continue; if (projectOnPoly(g.roads[i].pts, x, z).d < g.roads[i].width / 2 + 0.6) return true; }
    return false;
  }
  private clearPath(ax: number, az: number, bx: number, bz: number): boolean {
    const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 1.5);
    for (let k = 1; k < n; k++) if (this.inRoad(ax + (bx - ax) * k / n, az + (bz - az) * k / n)) return false;
    return true;
  }
  private accessOf(b: Bench): { x: number; z: number } | null {
    if (b.access !== undefined) return b.access;
    const S = this.S, net = S.net, o = [0, 0, 0, 0], cands: [number, number, number][] = [];
    for (const e of net.sidewalksNear(b.x, b.z, 90, new Set())) {
      const E = net.g.walkEdges[e]; if (E.kind !== WalkKind.Sidewalk) continue;
      const pr = projectOnPoly(E.pts, b.x, b.z); if (pr.d > 90) continue;
      sampleAt(E.pts, net.walkCum[e], pr.s, o); cands.push([pr.d, o[0], o[1]]);
    }
    cands.sort((p, q) => p[0] - q[0]);
    b.access = null;
    for (const [, x, z] of cands.slice(0, 6)) if (this.clearPath(x, z, b.x, b.z)) { b.access = { x, z }; break; }
    return b.access;
  }
  setBenches(list: number[][]) { this.benches = list.map(([x, z, yaw]) => ({ x, z, yaw, seats: [-1, -1] as [number, number] })); this.checked = false; }
  private checked = false;

  private arch(ids: string[]): ArchetypeRt | undefined {
    const S = this.S; const id = ids[S.rng.int(ids.length)];
    return S.reg.list.find((a) => a.def.id === id);
  }
  /** seat k of bench b: world point and the sitter's yaw */
  seat(b: Bench, k: number, out: number[]): number {
    const c = Math.cos(b.yaw), s = Math.sin(b.yaw), o = k ? SEAT_OFF : -SEAT_OFF;
    out[0] = b.x + c * o + s * 0.08; out[1] = b.z - s * o + c * 0.08;
    return b.yaw + Math.PI;
  }
  private alive(id: number): Ped | undefined { const p = this.S.pedById.get(id); return p && p.alive ? p : undefined; }

  step(dt: number) {
    const S = this.S; if (!this.benches.length) return;
    if (!this.checked) { this.checked = true; const n0 = this.benches.length; this.benches = this.benches.filter((b) => !this.inRoad(b.x, b.z)); this.droppedInRoad = n0 - this.benches.length; }
    if ((this.scanT -= dt) <= 0) {
      this.scanT = 1;
      const f = S.focus; empty(this.near);
      this.benches.forEach((b, i) => { if ((b.x - f.x) ** 2 + (b.z - f.z) ** 2 < BENCH_R * BENCH_R) this.near.push(i); });
      // who's still there (despawned, culled, scared off)
      let seated = 0, walking = 0, taken = 0;
      for (const b of this.benches) for (let k = 0; k < 2; k++) {
        const id = b.seats[k]; if (id < 0) continue;
        const p = this.alive(id);
        if (!p || (p.state !== 'bench' && !(p.state === 'free' && p.then === 'bench'))) { b.seats[k] = -1; continue; }
        if (p.state === 'bench') seated++; else walking++;
      }
      for (const i of this.near) { const b = this.benches[i]; if (b.seats[0] >= 0) taken++; if (b.seats[1] >= 0) taken++; }
      this.seated = seated; this.walking = walking;
      // fill toward the hour's share of the seats near the focus (a few per second at most)
      const want = Math.round(this.near.length * 2 * benchShare(S.minute));
      const night = S.minute < 5 * 60 || S.minute >= 22.5 * 60;
      for (let n = 0; n < 3 && taken < want && this.near.length; n++) {
        const i = this.near[S.rng.int(this.near.length)], b = this.benches[i];
        // a pair shares a bench in the evening; otherwise people take an empty one first (strangers sit apart)
        let k = b.seats[0] < 0 ? 0 : b.seats[1] < 0 ? 1 : -1; if (k < 0) continue;
        if (b.seats[1 - k] >= 0 && night) continue;
        const arch = night ? this.arch(['npc.loiterer']) : this.arch(['npc.shopper', 'npc.commuter', 'npc.tourist', 'npc.loiterer', 'npc.shopper']);
        if (!arch) break;
        const yaw = this.seat(b, k, tmp);
        const acc = this.accessOf(b); if (!acc) continue; // (no sidewalk with a clear walk to it)
        const hidden = hiddenSpawn(S, tmp[0], tmp[1], 20);
        const p = spawnPedNear(S, acc.x, acc.z, arch, 3); if (!p) continue;
        b.seats[k] = p.id; taken++;
        (p as any).bench = i * 2 + k;
        if (hidden || S.t < 1) { p.x = p.px = tmp[0]; p.z = p.pz = tmp[1]; this.sit(p, yaw); }
        else { p.state = 'free'; p.tx = tmp[0]; p.tz = tmp[1]; p.then = 'bench'; p.toEdge = p.edge; p.toS = p.s; p.speed = Math.min(p.speed, 1.1); }
      }
      // over the hour's share (22:30: the park empties): the longest-seated leave first, a few at a time
      if (taken > want + 2) {
        let left = Math.min(2, taken - want);
        for (const i of this.near) { if (!left) break; const b = this.benches[i]; for (let k = 0; k < 2 && left; k++) { const p = b.seats[k] >= 0 ? this.alive(b.seats[k]) : undefined; if (p && p.state === 'bench' && p.timer > 30) { p.timer = S.rng.range(0, 20); left--; } } }
      }
      this.dogs();
    }
  }

  /** seated: still, facing out from the bench; leaves after a while (longer in the evening and with company) */
  sit(p: Ped, yaw: number) {
    const S = this.S, h = S.minute / 60;
    p.state = 'bench'; p.v = 0; p.yaw = p.pyaw = Math.atan2(Math.sin(yaw), Math.cos(yaw)); p.onRoad = false;
    p.timer = S.rng.range(180, 900) * (h >= 17 && h < 22.5 ? 1.6 : 1);
    S.emit('benchSit', { id: p.id, x: p.x, z: p.z, bench: (p as any).bench >> 1 });
  }
  /** a seated person's seat height above the ground (PedView.seat) */
  static readonly SEAT_H = SEAT_H;

  // ---------------------------------------------------------------- the Flatiron's corner wind
  /** The prow (north tip of the Flatiron, at 23rd St): gusts every 15-40 s, 3-6 s long, blowing south down the
   *  block (+z) and swirling round the point. Walkers within 70 m slow walking into it and hurry with it (peds.ts),
   *  and PedView.brace says who's holding a hat or clutching a coat (characters' pose; otherwise the pace is the cue).
   *  `windGust` {x, z, strength, seconds} fires at each gust's start when the focus is within 200 m (audio). */
  static readonly PROW = { x: 3, z: -25, r: 70 };
  private gustT = 5; private gustLeft = 0;
  stepWind(dt: number) {
    const S = this.S, P = ParkLife.PROW;
    if (this.gustLeft > 0) { this.gustLeft -= dt; if (this.gustLeft <= 0) S.gust = null; return; }
    if ((this.gustT -= dt) > 0) return;
    const night = S.minute < 6 * 60 || S.minute > 22 * 60;
    this.gustT = S.rng.range(15, 40) * (night ? 1.5 : 1); this.gustLeft = S.rng.range(3, 6);
    const k = S.rng.range(0.5, 1), a = S.rng.range(-0.5, 0.5); // (it swirls: south, a little either way)
    S.gust = { x: P.x, z: P.z, r: P.r, dx: Math.sin(a), dz: Math.cos(a), k };
    if ((S.focus.x - P.x) ** 2 + (S.focus.z - P.z) ** 2 < 200 * 200) S.emit('windGust', { x: P.x, z: P.z, strength: +k.toFixed(2), seconds: +this.gustLeft.toFixed(1) });
  }
  /** hat / coat while a gust blows round them, else '' */
  brace(p: Ped): '' | 'hat' | 'coat' {
    const g = this.S.gust; if (!g || (p.state !== 'walk' && p.state !== 'waitCross')) return '';
    if ((p.x - g.x) ** 2 + (p.z - g.z) ** 2 > g.r * g.r) return '';
    const m = p.id % 5; return m === 0 ? 'hat' : m < 3 ? 'coat' : ''; // (most people: 1 in 5 holds a hat on, 2 in 5 clutch a coat)
  }

  // ---------------------------------------------------------------- dog walkers
  private walkers = new Set<number>();
  private dogs() {
    const S = this.S, h = S.minute / 60;
    for (const id of this.walkers) if (!this.alive(id)) this.walkers.delete(id);
    this.dogWalkers = this.walkers.size;
    // mornings and evenings mostly; a couple at midday; none 01-06
    const want = h < 1 ? 1 : h < 6 ? 0 : h < 9 ? 3 : h < 17 ? 1 : h < 22 ? 3 : 2;
    if (this.walkers.size >= want || !this.near.length || !S.rng.chance(0.25)) return;
    const b = this.benches[this.near[S.rng.int(this.near.length)]];
    const arch = this.arch(['npc.dog_walker']); if (!arch) return;
    const p = spawnPedNear(S, b.x, b.z, arch, 90); if (!p) return;
    if (!hiddenSpawn(S, p.x, p.z, 15) && S.t > 1) { despawnPed(S, p); return; } // (nobody pops in where the camera looks)
    p.speed = Math.min(p.speed, 1.0);
    this.walkers.add(p.id); this.leash(p.id);
  }
}

