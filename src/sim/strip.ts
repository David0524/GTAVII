/**
 * Eighth Avenue and the corner of Times Square by the hour (narrative's content/strip_hours.json, its rows with `step: 1`): women in twos who
 * talk to each other, stroll a few steps and stand again; doormen and a barker who call to people going by; men with handbills; two plainclothes
 * cops at the curb; a porter who sweeps before dawn. Everybody 25 or older and dressed for the street; nobody is touched, nothing is shown.
 *
 * They are ordinary people of the street to everything else: they run from shots, get bumped, are counted in the crowd. Whoever is driven off is
 * missing for a while, then their place is taken again, out of sight or by someone who walks up. Not built: the row for Marcus (his own schedule),
 * the cashiers (behind glass), the man on the ladder, the sailors and dancers (no clothes for them yet) and the two sweeps (`step: 2`).
 */
import HOURS from '../../content/strip_hours.json';
import { hyp, projectOnPoly, sampleAt } from './geom';
import { WalkKind } from './laneFormat';
import { BAND, bandAt, goFree, inCut, inSolid, reproject, spawnPedNear } from './peds';
import { MARQUEES } from './marquees';
import type { Ped, SimCore } from './state';
import { hiddenSpawn } from './state';

interface Row { id: string; archetype: string; count: number[]; from: string; to: string; step: number; barks?: string }
interface Post {
  row: Row; from: number; to: number; edge: number; s: number; /** m from the wall (or from the curb) */ off: number; curb: boolean; yaw: number; act: string;
  /** strolls this far either way (m), 0: stays */ roam: number; /** the other of a pair */ mate: Post | null; lead: boolean; house: string; /** which of its row it is: only as many as the hour's count stand there */ n: number;
  ped: number; free: number; next: number; call: number; /** where they stand now */ at: number; tries: number;
}
const R = 110, tmp = [0, 0, 0, 0], min = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const inHours = (a: number, b: number, t: number) => (a <= b ? t >= a && t < b : t >= a || t < b);
const h01 = (a: number, b: number) => { let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 1, 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
/** W 37th to 42nd St on Eighth; the Arden (southwest corner of W 39th); the Royal Cafeteria (west side at W 41st) */
const EIGHTH = { x: -881, z0: -1545, z1: -1160 }, ARDEN_Z = -1292, ROYAL_Z = -1455;

export class Strip {
  posts: Post[] | null = null; calls = 0; private next = 0; private held = new Map<number, Post>();
  constructor(private S: SimCore) {}
  has(id: number): boolean { return this.held.has(id); }
  get standing(): { row: string; id: number }[] { return [...this.held].map(([id, q]) => ({ row: q.row.id, id })); }

  private build(): Post[] {
    const S = this.S, net = S.net, g = net.g, out: Post[] = [], rows = new Map((HOURS.rows as Row[]).filter((r) => r.step === 1).map((r) => [r.id, r]));
    const add = (id: string, edge: number, s: number, o: Partial<Post>): Post | null => {
      const row = rows.get(id); if (!row || edge < 0 || s < 5 || s > net.walkLen[edge] - 5) return null;
      const q: Post = { row, from: min(row.from), to: min(row.to) % 1440, edge, s, off: 0.1, curb: false, yaw: 0, act: 'stand', roam: 0, mate: null, lead: true, house: '', n: out.filter((p) => p.row === row && (p.lead || !p.mate)).length, ped: -1, free: 0, next: 0, call: 0, at: s, tries: 4, ...o };
      this.place(q, s); if (inSolid(S, tmp[0], tmp[1])) return null; out.push(q); return q;
    };
    const pair = (id: string, edge: number, s: number, o: Partial<Post>) => { const a = add(id, edge, s - 0.45, o), b = a && add(id, edge, s + 0.45, { ...o, lead: false, n: a.n }); if (a && !b) out.pop(); if (a && b) { a.mate = b; b.mate = a; } };
    // Eighth Avenue's sidewalks, a place every 26 m, taken in an order of their own so few of them don't all stand on one block
    const E: { e: number; s: number; z: number; west: boolean }[] = [];
    g.walkEdges.forEach((W, e) => { if (W.kind !== WalkKind.Sidewalk) return; const P = W.pts, n = P.length, x = (P[0] + P[n - 2]) / 2, z = (P[1] + P[n - 1]) / 2; if (Math.abs(x - EIGHTH.x) > 25 || z < EIGHTH.z0 - 20 || z > EIGHTH.z1 + 20 || Math.abs(P[n - 1] - P[1]) < 3 * Math.abs(P[n - 2] - P[0])) return; for (let s = 13; s < net.walkLen[e] - 12; s += 26) { sampleAt(P, net.walkCum[e], s, tmp); E.push({ e, s, z: tmp[1], west: tmp[0] < EIGHTH.x }); } });
    const order = E.slice().sort((a, b) => h01(Math.round(a.z), a.west ? 3 : 4) - h01(Math.round(b.z), b.west ? 3 : 4));
    for (const q of order) pair('strip.eighth_night', q.e, q.s, { act: 'talk', roam: 11 });
    const at = (z: number, west: boolean) => E.filter((q) => q.west === west).sort((a, b) => Math.abs(a.z - z) - Math.abs(b.z - z))[0];
    const arden = at(ARDEN_Z, true); if (arden) pair('strip.eighth_day', arden.e, arden.s + 4, { act: 'talk' });
    for (const q of order.filter((k) => k.z > -1400 && k.z < -1220).slice(0, 3)) pair('strip.eighth_arrive', q.e, q.s + 5, { act: 'talk' });
    for (const q of order.filter((k) => k.z > -1330).slice(0, 4)) pair('strip.eighth_late', q.e, q.s, { act: 'talk', roam: -1 });
    const near = (x: number, z: number, kind: 'x' | 'z'): [number, number] => { let b = -1, d = 9, s = 0; for (const e of net.sidewalksNear(x, z, 25, new Set())) { const W = g.walkEdges[e], P = W.pts, n = P.length; if (W.kind !== WalkKind.Sidewalk || (Math.abs(P[n - 2] - P[0]) > Math.abs(P[n - 1] - P[1])) !== (kind === 'x')) continue; const p = projectOnPoly(P, x, z); if (p.d < d) { d = p.d; b = e; s = p.s; } } return [b, s]; };
    // every second movie house has its man beside the doors, on the side the line isn't
    MARQUEES.forEach((m, i) => { if (i % 2 || !m.doors.length) return; const dir = m.line.dir === '+x' ? -1 : 1, x = (dir > 0 ? Math.max(...m.doors.map((d) => d.x)) : Math.min(...m.doors.map((d) => d.x))) + dir * 1.3, [e, s] = near(x, m.wallZ, 'x'); add('strip.deuce_doorman', e, s, { house: 'movie', off: 0.35 }); });
    // Times Square's east side (exteriors' docs/exteriors/timessq_doors.json): The Copper Garter and The Peacock Row; their folding boards stay free
    { const [e, s] = near(-553.92, -1600.6, 'z'); add('strip.ts_doorman', e, s, { house: 'gogo', off: 0.35 }); }
    { const [e, s] = near(-552.43, -1591.5, 'z'); add('strip.barker', e, s, { house: 'movie', off: 0.9, roam: 2.2 }); }
    for (const [x, z] of [[-628, -1572], [-588, -1572]]) { const [e, s] = near(x, z, 'z'); add('strip.handbills', e, s, { act: 'handbill', off: 0.7 }); }
    { const q = at(-1376, false); if (q) pair('strip.plainclothes', q.e, q.s, { act: 'talk', curb: true, off: 0.25 }); }
    for (const [x, z] of [[-700, -1564], [-780, -1534]]) { const [e, s] = near(x, z, 'x'); add('strip.sweeper', e, s, { act: 'sweep', roam: 14, off: 1.4 }); }
    return out;
  }
  /** its place `s` m along: x, z into tmp[0..1], the direction to the street into tmp[2] */
  private place(q: Post, s: number) {
    const S = this.S, net = S.net, W = net.g.walkEdges[q.edge], w = W.side > 0 ? 1 : -1; bandAt(S, q.edge, s); const wall = w > 0 ? BAND[1] : BAND[0], curb = w > 0 ? BAND[0] : BAND[1], lat = q.curb ? curb + w * q.off : wall - w * Math.min(q.off, BAND[1] - BAND[0] - 0.3);
    sampleAt(W.pts, net.walkCum[q.edge], s, tmp); const dx = tmp[2], dz = tmp[3]; tmp[0] -= dz * lat; tmp[1] += dx * lat; tmp[2] = Math.atan2(-(w * dz), w * dx); // (as in linger.ts)
  }
  /** how many of a row are out at this minute: its count for tonight, half on Low */
  private want(r: Row): number { const S = this.S, [a, b] = r.count, n = a + Math.round((b - a) * h01(S.dow * 7 + r.id.length, 5)); return Math.max(1, Math.round(n * (S.maxPeds <= 260 ? 0.5 : 1) * (S.weather === 'rain' && r.archetype === 'npc.strip_worker' ? 0.5 : 1))); }

  step() {
    const S = this.S; if (S.t < this.next) return; this.next = S.t + 0.5; const first = S.t < 3, f = S.focus;
    if (!this.posts) { if (f.x < -990 || f.x > -430 || f.z > -1040 || f.z < -1720) return; this.posts = this.build(); }
    let hires = first ? 99 : 2;
    for (const q of this.posts) {
      let p = q.ped >= 0 ? S.pedById.get(q.ped) : undefined; const pairs = q.mate ? 2 : 1, on = inHours(q.from, q.to, S.minute) && q.n * pairs < this.want(q.row);
      this.place(q, q.at); const x = tmp[0], z = tmp[1], yaw = tmp[2], d = hyp(x - f.x, z - f.z);
      if (q.ped >= 0 && !(p?.alive && ((p.state === 'act' && p.actName === q.act) || (p.state === 'free' && (p.then === 'marquee' || p.then === ''))))) { this.held.delete(q.ped); q.ped = -1; q.free = S.t + 40 + 60 * h01(q.n, 9); q.at = q.s; p = undefined; } // (run off, knocked down, arrested)
      if (p) {
        if (!on || d > R + 25) { this.leave(q, p); continue; }
        if (p.state === 'free' && p.then === '') { reproject(S, p, 3); this.stand(q, p, yaw); }
        if (p.state === 'act') this.live(q, p);
        continue;
      }
      if (!on || d > R || S.t < q.free || hires <= 0 || S.cut || S.peds.length >= S.maxPeds + 6) continue;
      if (q.mate && !q.lead && q.mate.ped < 0) continue; // (never one alone)
      if (inSolid(S, x, z) || inCut(S, x, z, 1) || !(first || d > 45 || hiddenSpawn(S, x, z, 22))) continue;
      let taken = false; S.pGrid.query(x, z, 0.6, (i) => { const o = S.peds[i]; if (o?.alive && hyp(o.x - x, o.z - z) < 0.6) taken = true; });
      if (taken) { if (q.act === 'talk' && q.lead && q.mate && q.mate.ped < 0) { const k = ((q.tries = (q.tries + 1) % 9) - 4) * 1.3; if (Math.min(q.s, q.mate.s) + k > 5 && Math.max(q.s, q.mate.s) + k < S.net.walkLen[q.edge] - 5) { q.at = q.s + k; q.mate.at = q.mate.s + k; } } continue; } // (somebody else stands there: a few steps on)
      const arch = S.reg.list.find((a) => a.def.id === q.row.archetype); if (!arch) continue; const n = spawnPedNear(S, x, z, arch, 14); if (!n) continue;
      n.x = n.px = x; n.z = n.pz = z; n.edge = q.edge; n.onRoad = false; reproject(S, n, 1e9); q.ped = n.id; this.held.set(n.id, q); this.stand(q, n, yaw); n.yaw = n.pyaw = n.faceYaw!; q.next = S.t + 15 + 70 * h01(n.id, 3); q.call = S.t + 4 + 10 * h01(n.id, 7); hires--;
    }
  }
  private stand(q: Post, p: Ped, yaw: number) {
    // (a pair half turned to each other and half to the street)
    let to = yaw + (h01(p.id, 13) - 0.5) * 0.4; if (q.mate) { const m = this.S.pedById.get(q.mate.ped); this.place(q.mate, q.mate.at); const mx = m && m.state === 'act' ? m.x : tmp[0], mz = m && m.state === 'act' ? m.z : tmp[1], a = Math.atan2(-(mx - p.x), -(mz - p.z)), dd = Math.atan2(Math.sin(yaw - a), Math.cos(yaw - a)); to = a + dd * 0.35; }
    p.state = 'act'; p.actName = q.act; p.actPrev = 'walk'; p.timer = Infinity; p.v = 0; p.faceYaw = to;
  }
  private leave(q: Post, p: Ped) { this.held.delete(p.id); q.ped = -1; q.at = q.s; q.free = this.S.t + 5; if (p.state === 'free') reproject(this.S, p, 3); p.then = ''; p.state = 'walk'; p.actName = ''; p.faceYaw = undefined; }
  /** what they do while they stand there */
  private live(q: Post, p: Ped) {
    const S = this.S;
    if (q.row.barks && S.t > q.call) {
      let who: Ped | null = null, wd = 5; S.pGrid.query(p.x, p.z, 5, (i) => { const o = S.peds[i]; if (!o || o === p || !o.alive || o.state !== 'walk' || o.onRoad) return; const d = hyp(o.x - p.x, o.z - p.z); if (d < wd) { wd = d; who = o; } }); const o = who as Ped | null;
      const you = S.actors.find((a) => a.kind === 'player' && hyp(a.x - p.x, a.z - p.z) < 5);
      if (o || you) { q.call = S.t + 12 + 8 * S.rng.next(); this.calls++; const tx = you ? you.x : o!.x, tz = you ? you.z : o!.z; p.faceYaw = Math.atan2(-(tx - p.x), -(tz - p.z)); S.emit('pedGreets', { id: p.id, pool: q.row.barks, context: 'pass', house: q.house, who: you ? 'player' : o!.id, mood: 'neutral', recall: null, archetype: p.arch.def.id, x: p.x, z: p.z }); }
    }
    if (!q.roam || !q.lead || S.t < q.next) return; q.next = S.t + 35 + 80 * S.rng.next();
    const m = q.mate ? S.pedById.get(q.mate.ped) : undefined; if (q.mate && m?.state !== 'act') return;
    // on their way to the Royal: always toward it, and in at its door
    let to: number; if (q.roam < 0) { q.next = S.t + 6 + 8 * S.rng.next(); const W = S.net.g.walkEdges[q.edge], P = W.pts, up = P[P.length - 1] < P[1] ? 1 : -1; to = q.at + up * (14 + 8 * S.rng.next()); this.place(q, q.at); if (tmp[1] < ROYAL_Z + 8 || to < 6 || to > S.net.walkLen[q.edge] - 6) { for (const [k, o] of [[q, p], [q.mate, m]] as [Post | null, Ped | undefined][]) if (k && o) { this.leave(k, o); k.free = S.t + 240; } return; } }
    else to = q.s + (S.rng.next() * 2 - 1) * q.roam;
    const go: [Post, Ped, number][] = [[q, p, to]]; if (q.mate && m) go.push([q.mate, m, to + 0.9]);
    for (const [k, , s] of go) { if (s < 5 || s > S.net.walkLen[k.edge] - 5) return; this.place(k, s); const x = tmp[0], z = tmp[1]; if (inSolid(S, x, z) || inCut(S, x, z, 1)) return; let busy = false; S.pGrid.query(x, z, 0.9, (i) => { const o = S.peds[i]; if (o?.alive && o !== p && o !== m && o.state !== 'walk' && hyp(o.x - x, o.z - z) < 0.9) busy = true; }); if (busy) return; }
    for (const [k, o, s] of go) { k.at = s; this.place(k, s); o.speed = 0.85; goFree(o, tmp[0], tmp[1], 'marquee'); }
  }
}
