/**
 * A march up a street (M28, 23 August 1974: Broadway from W 31st to W 34th St). A column of grown people walks behind a point the
 * mission moves (`lead`), or on its own (`walk`), stops when it stops, and gathers in a loose half circle at the end (`gather`).
 * The street is closed to cars and cleared of parked ones while it runs, the cross streets wait only while the column goes by,
 * walkers stop at the curb to watch. The marchers count within the crowd's limit: they take ordinary walkers' places.
 */
import SIGNS from '../../content/march_signs.json';
import { cumLengths, hyp, projectOnPoly, sampleAt } from './geom';
import { LinkKind, WalkKind } from './laneFormat';
import type { Ped, SimCore } from './state';
import { hiddenSpawn } from './state';
import { despawnPed, goFree, inSolid, kerbside, roadway, spawnPedNear } from './peds';
import { despawnVehicle } from './traffic';

export interface MarchSpec {
  /** the way it goes, start to end: a point at each corner is enough (it keeps to the middle of the street between them) */
  route: { x: number; z: number }[];
  /** side by side (default 7) and how many in all (default and most: 150 with the full crowd, 40 on Low) */
  abreast?: number; count?: number;
  /** who marches (default npc.marcher) */
  archetype?: string;
  /** a mixed crowd: these in turn, the first `once` of them only one time each (M28: one clergyman, not three) */ mix?: string[]; once?: number;
}
interface Marcher { p: Ped; row: number; col: number; jit: number; s: number; l: number; v: number; /** gathering: where to, and when they set off */ tx: number; tz: number; go: number; there: boolean; /** holds an end of a cloth: stays right on his spot */ cloth?: boolean; /** the way round her he has taken, 1 or -1 */ bow?: number }
/** ahead of the first row (m), between rows, side by side at the most, how fast they can go */
const GAP = 3.5, ROW = 1.35, ABREAST_W = 1.05, TOP = 1.65, OWNER = -28, /** the bedsheet of the second row (engine/marchSigns SHEET, m) */ SHEET_W = 2.2;
const o4 = [0, 0, 0, 0], h01 = (a: number, b: number) => { let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 1, 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 13; return (h >>> 0) / 4294967296; };

export class March {
  readonly list: Marcher[] = []; private cops: Ped[] = []; private watchers = new Set<number>();
  private pts: Float32Array = new Float32Array(0); private cum: Float32Array = new Float32Array(0); private half = 5; private roads = new Set<number>();
  private crossings: { edge: number; s: number }[] = []; private stops: { link: number; s: number; at: number; /** held from this far off (m) */ ahead: number }[] = []; private marchBlocks = 0;
  private s = 0; private want = 0; private leadV = 0; private own = 0; private start = 0; private next = 0; private mode: 'off' | 'column' | 'gather' = 'off'; private cx = 0; private cz = 0;
  constructor(private S: SimCore) {}
  get running() { return this.mode !== 'off'; }
  get size() { return this.list.length; }
  /** how far along its way the head is, 0 to 1 */
  get progress() { const L = this.cum[this.cum.length - 1] - this.start; return this.running && L > 0 ? Math.max(0, Math.min(1, (this.s - this.start) / L)) : 0; }
  /** For the sound of it, each frame if wanted: where its front and its tail are, how many they are, and how fast it goes (m/s; 0 while it stands or is gathered, then front and tail are both its middle). */
  view(): { phase: 'off' | 'column' | 'gather'; front: { x: number; z: number }; tail: { x: number; z: number }; count: number; speed: number } {
    const n = this.list.length, k = Math.min(7, n), mid = (a: number, b: number) => { let x = 0, z = 0; for (let i = a; i < b; i++) { x += this.list[i].p.x; z += this.list[i].p.z; } const c = Math.max(1, b - a); return { x: x / c, z: z / c }; };
    const all = this.mode === 'gather'; return { phase: this.mode, front: all ? mid(0, n) : mid(0, k), tail: all ? mid(0, n) : mid(n - k, n), count: n, speed: this.mode === 'column' ? this.leadV : 0 };
  }
  private rows() { return this.list.length ? this.list[this.list.length - 1].row + 1 : 0; }

  begin(o: MarchSpec): number {
    if (this.running) this.end(); const S = this.S, abreast = Math.max(2, Math.min(10, Math.round(o.abreast ?? 7) || 7)), cap = S.maxPeds <= 260 ? 40 : Math.min(150, Math.round(S.maxPeds * 0.3));
    const n = Math.max(0, Math.min(cap, Number.isFinite(o.count) ? Math.round(o.count!) : cap)), arch = S.reg.list.find((a) => a.def.id === (o.archetype ?? 'npc.marcher')) ?? S.reg.list.find((a) => a.behaviour === 'walker');
    const R = (o.route ?? []).filter((p) => Number.isFinite(p.x) && Number.isFinite(p.z)); if (R.length < 2 || !arch || !n) return 0;
    this.lay(R, Math.ceil(n / abreast) * ROW + GAP + 4);
    this.clear(); this.makeRoom(n);
    const w = Math.min(ABREAST_W, (this.half * 2 - 1.6) / Math.max(1, abreast - 1));
    const byId = (id: string) => S.reg.list.find((a) => a.def.id === id), solo = (o.mix ?? []).slice(0, o.once ?? 0).map(byId).filter((a) => !!a), rest = (o.mix ?? []).slice(o.once ?? 0).map(byId).filter((a) => !!a);
    const who = (i: number) => (i >= 4 && (i - 4) % 5 === 0 && solo[(i - 4) / 5]) || (rest.length && i % 5 !== 0 ? rest[Math.floor(h01(i, 17) * rest.length)] : null) || arch;
    for (let i = 0; i < n; i++) {
      // two carry the banner between them in front; everybody else in rows behind it
      const k = i - 2, row = i < 2 ? 0 : 1 + Math.floor(k / abreast), col = i < 2 ? i : k % abreast, inRow = i < 2 ? 2 : Math.min(abreast, n - 2 - (row - 1) * abreast), jit = h01(i, 3), s = this.s - GAP - row * ROW - (i < 2 ? 0 : (jit - 0.5) * 0.7), l = i < 2 ? (i ? 1 : -1) * SIGNS.banner.sizeM[0] / 2 : (col - (inRow - 1) / 2) * w + (h01(i, 5) - 0.5) * 0.35;
      this.at(s, l); const x = o4[0], z = o4[1], p = spawnPedNear(S, x, z, who(i), 60); if (!p) break;
      p.scriptId = 'march'; p.state = 'external'; p.goal = null; p.x = p.px = x; p.z = p.pz = z; p.y = 0; p.onRoad = true; p.yaw = p.pyaw = Math.atan2(-o4[2], -o4[3]); p.v = 0;
      p.carry = i < 2 ? SIGNS.banner.id : this.signFor(i - 2, n - 2); p.carryUntil = Infinity;
      this.list.push({ p, row, col, jit, s, l, v: 0, tx: x, tz: z, go: 0, there: false });
    }
    this.mode = 'column'; this.own = 0; this.leadV = 0; this.want = this.s;
    // an officer or two at each end, their backs to it
    const cop = S.reg.list.find((a) => a.def.id === 'npc.police_officer'); for (const [s, l, back] of [[Math.max(1, this.tail() - 9), -this.half * 0.45, 1], [Math.max(1, this.tail() - 9), this.half * 0.45, 1], [this.cum[this.cum.length - 1] - 1, this.half * 0.8, 0]]) {
      this.at(s, l); const x = o4[0], z = o4[1], yaw = Math.atan2(-o4[2], -o4[3]) + (back ? Math.PI : 0), p = cop && spawnPedNear(S, x, z, cop, 60); if (!p) continue;
      p.scriptId = 'march'; p.state = 'external'; p.x = p.px = x; p.z = p.pz = z; p.y = 0; p.onRoad = true; p.yaw = p.pyaw = yaw; p.v = 0; this.cops.push(p);
    }
    S.emit('march', { phase: 'start', count: this.list.length, banner: this.list.filter((m) => m.row === 0).map((m) => m.p.id), peds: this.list.map((m) => m.p.id), front: this.list.filter((m) => m.row === 1).map((m) => m.p.id), x: this.pts[0], z: this.pts[1] });
    return this.list.length;
  }
  /** Where its head is to be: the column keeps 3.5 m behind it. Call it every frame while someone leads. */
  lead(x: number, z: number) {
    if (this.mode !== 'column' || !Number.isFinite(x) || !Number.isFinite(z)) return; const s = projectOnPoly(this.pts, x, z).s;
    if (Math.abs(s - this.want) > 25) { this.want = this.s = s; for (const m of this.list) { m.s = this.target(m); m.v = 0; this.put(m); } return; } // (a checkpoint: they are there already)
    this.own = 0; if (s > this.want) this.want = s;
  }
  /** On its own up the street at this pace (m/s); 0 stops it. */
  walk(speed: number) { this.own = Number.isFinite(speed) ? Math.max(0, Math.min(TOP, speed)) : 0; }
  /** They come together around (x, z) in a loose half circle on the side `yaw` looks to (whoever speaks faces them), 2.6 m and more away. */
  gather(x: number, z: number, r = 12, yaw?: number) {
    if (this.mode === 'off' || !Number.isFinite(x) || !Number.isFinite(z)) return; const S = this.S, near = 2.7, far = Math.max(near + 3, Number.isFinite(r) ? r : 12);
    if (yaw === undefined || !Number.isFinite(yaw)) { let mx = 0, mz = 0; for (const m of this.list) { mx += m.p.x - x; mz += m.p.z - z; } yaw = Math.atan2(-mx, -mz); }
    // first the two cloths, each held open between its two, with nobody between it and the middle: a man stood before the bedsheet's HOME for the whole talk (M28)
    const open: { a: number; q: number; half: number }[] = [], placed = new Set<Marcher>(), free = (px: number, pz: number) => !inSolid(S, px, pz) && (roadway(S, px, pz) || kerbside(S, px, pz)), turn = (u: number) => Math.atan2(Math.sin(u), Math.cos(u));
    const pl = S.actors.find((q) => q.kind === 'player'), beyond = pl && hyp(x - pl.x, z - pl.z) > 0.5 ? Math.atan2(-(x - pl.x), -(z - pl.z)) : null; // the bedsheet behind her, as whoever comes up to her sees her
    for (const [two, w, first, to] of [[this.list.filter((m) => m.row === 2 && (m.col === 2 || m.col === 4)), SHEET_W, -0.7, beyond], [this.list.filter((m) => m.row === 0), SIGNS.banner.sizeM[0], 0.7, beyond === null ? null : beyond + 1.05]] as [Marcher[], number, number, number | null][]) {
      if (two.length !== 2) continue; let done = false;
      for (let q = to === null ? 4 : 3.4; q <= 6.5 && !done; q += 0.5) for (const off of [...(to === null ? [] : [to - yaw, to - yaw + 0.3, to - yaw - 0.3, to - yaw + 0.55, to - yaw - 0.55, ...(two[0].row === 0 ? [to - yaw - 2.1, to - yaw - 2.4, to - yaw - 1.8] : [])]), first, first * 1.4, first * 0.6, first * 1.9, -first, -first * 1.6, 0]) {
        const a = yaw + off, half = Math.atan((w / 2 + 0.45) / q), dx = -Math.sin(a), dz = -Math.cos(a), at2 = [-1, 1].map((e) => [x + dx * q + dz * e * w / 2, z + dz * q - dx * e * w / 2]);
        if (beyond !== null && Math.abs(turn(a - beyond)) > 1.75 /* not on the player's side of her: the banner hung before Nick for all his lines */ || open.some((o) => Math.abs(turn(o.a - a)) < o.half + half) || !free(x + dx * q, z + dz * q) || at2.some(([px, pz]) => !free(px, pz))) continue;
        if (hyp(two[0].p.x - at2[0][0], two[0].p.z - at2[0][1]) + hyp(two[1].p.x - at2[1][0], two[1].p.z - at2[1][1]) > hyp(two[0].p.x - at2[1][0], two[0].p.z - at2[1][1]) + hyp(two[1].p.x - at2[0][0], two[1].p.z - at2[0][1])) at2.reverse();
        two.forEach((m, i) => { m.tx = at2[i][0]; m.tz = at2[i][1]; m.go = S.t; m.there = false; m.cloth = true; m.bow = undefined; placed.add(m); }); open.push({ a, q, half }); done = true; break;
      }
    }
    const spots: [number, number, number][] = []; let k = 0;
    for (let ring = 0; spots.length < this.list.length && ring < 24; ring++) {
      const q = near + ring * 1.0; if (q > far && spots.length >= this.list.length * 0.6 && q > far + 6) break; const span = Math.min(2.6, 1.75 + ring * 0.06), m = Math.floor((2 * span * q) / 1.0);
      for (let i = 0; i <= m; i++, k++) { const a = yaw - span + (2 * span * i) / Math.max(1, m) + (h01(k, 7) - 0.5) * (0.4 / q), d = q + (h01(k, 9) - 0.5) * 0.5, sx = x - Math.sin(a) * d, sz = z - Math.cos(a) * d; if (inSolid(S, sx, sz) || !(roadway(S, sx, sz) || kerbside(S, sx, sz)) || (beyond !== null && d < 6 && Math.abs(turn(a - beyond)) > Math.PI - 0.55) /* the way between him and her stays free */ || open.some((o) => d < o.q + 0.8 && Math.abs(turn(a - o.a)) < o.half)) continue; spots.push([sx, sz, ring]); }
    }
    const left = this.list.filter((m) => !placed.has(m)), t = S.t; for (const m of left) m.cloth = false;
    for (const [sx, sz, ring] of spots) { if (!left.length) break; let b = 0, bd = Infinity; for (let i = 0; i < left.length; i++) { const d = hyp(left[i].p.x - sx, left[i].p.z - sz); if (d < bd) { bd = d; b = i; } } const m = left[b]; left[b] = left[left.length - 1]; left.pop(); m.tx = sx; m.tz = sz; m.go = t + ring * 0.25 + m.jit * 1.5; m.there = false; }
    for (const m of left) { m.tx = m.p.x; m.tz = m.p.z; m.go = t; m.there = true; }
    this.mode = 'gather'; this.cx = x; this.cz = z; S.emit('march', { phase: 'gather', x, z });
  }
  /** Over: they drift off onto the sidewalks as ordinary people, and the street opens again. */
  end() {
    if (this.mode === 'off') return; const S = this.S;
    for (const p of [...this.list.map((m) => m.p), ...this.cops]) if (p.alive && p.scriptId === 'march') { p.scriptId = undefined; p.carry = undefined; p.carryUntil = undefined; if (p.state === 'external') this.home(p); }
    for (const id of this.watchers) { const p = S.pedById.get(id); if (p?.alive && p.state === 'act') p.timer = Math.min(p.timer, S.rng.range(1, 8)); }
    this.list.length = 0; this.cops.length = 0; this.watchers.clear(); this.mode = 'off'; for (const r of this.roads) S.closedRoads.delete(r); this.roads.clear(); S.blocks = S.blocks.filter((b) => b.owner !== OWNER); this.marchBlocks = 0;
    S.emit('march', { phase: 'end' });
  }
  private home(p: Ped) {
    const S = this.S, net = S.net; let be = -1, bd = 60, bs = 0; for (const e of net.sidewalksNear(p.x, p.z, 60, new Set())) { if (net.g.walkEdges[e].kind !== WalkKind.Sidewalk) continue; const pr = projectOnPoly(net.g.walkEdges[e].pts, p.x, p.z); if (pr.d < bd) { bd = pr.d; be = e; bs = pr.s; } }
    if (be < 0) { despawnPed(S, p); return; } sampleAt(net.g.walkEdges[be].pts, net.walkCum[be], bs, o4); p.edge = p.toEdge = be; p.s = p.toS = bs; p.speed = 0.9 + 0.5 * h01(p.id, 11); goFree(p, o4[0], o4[1], 'attach');
  }

  /** a parked car's place that has to be empty while it runs */
  covers(x: number, z: number): boolean { return this.mode !== 'off' && projectOnPoly(this.pts, x, z).d < this.half + 0.6; }
  /** a crosswalk the column is on or about to be: people wait for it to go by */
  holds(edge: number): boolean { if (this.mode !== 'column') return false; for (const c of this.crossings) if (c.edge === edge) return c.s > this.tail() - 2 && c.s < this.s + 18; return false; }
  private tail() { return this.s - GAP - this.rows() * ROW; }
  private at(s: number, l: number) { sampleAt(this.pts, this.cum, Math.max(0, Math.min(this.cum[this.cum.length - 1], s)), o4); o4[0] -= o4[3] * l; o4[1] += o4[2] * l; }
  /** Its way: down the middle of the streets it was given, begun far enough back for everybody to stand on it. */
  private lay(R: { x: number; z: number }[], back: number) {
    const net = this.S.net, out: number[] = []; let half = 9; const mid = (x: number, z: number, dx: number, dz: number): [number, number, number] | null => {
      let best: [number, number, number] | null = null, bd = 15; for (let i = 0; i < net.g.roads.length; i++) { const Q = net.g.roads[i], pr = projectOnPoly(Q.pts, x, z); if (pr.d >= bd) continue; let cum = 0; for (let k = 2; k < Q.pts.length; k += 2) { const ax = Q.pts[k - 2], az = Q.pts[k - 1], ex = Q.pts[k] - ax, ez = Q.pts[k + 1] - az, L = hyp(ex, ez) || 1; if (pr.s <= cum + L + 1e-6) { if (Math.abs((ex * dx + ez * dz) / L) < 0.8) break; const t = Math.max(0, Math.min(1, (pr.s - cum) / L)); bd = pr.d; best = [ax + ex * t, az + ez * t, i]; break; } cum += L; } } return best; };
    const d0 = hyp(R[1].x - R[0].x, R[1].z - R[0].z) || 1, P = [{ x: R[0].x - ((R[1].x - R[0].x) / d0) * back, z: R[0].z - ((R[1].z - R[0].z) / d0) * back }, ...R];
    this.roads.clear();
    for (let i = 1; i < P.length; i++) { const dx = P[i].x - P[i - 1].x, dz = P[i].z - P[i - 1].z, L = hyp(dx, dz); if (L < 0.5) continue; const n = Math.max(1, Math.ceil(L / 6)); for (let k = i === 1 ? 0 : 1; k <= n; k++) { const x = P[i - 1].x + (dx * k) / n, z = P[i - 1].z + (dz * k) / n, m = mid(x, z, dx / L, dz / L); if (m) { half = Math.min(half, net.g.roads[m[2]].width / 2); this.roads.add(m[2]); } out.push(m ? m[0] : x, m ? m[1] : z); } }
    // (where one street's middle hands over to the next: no kink)
    for (let pass = 0; pass < 3; pass++) for (let k = 2; k + 2 < out.length; k += 2) { out[k] = (out[k - 2] + 2 * out[k] + out[k + 2]) / 4; out[k + 1] = (out[k - 1] + 2 * out[k + 1] + out[k + 3]) / 4; }
    this.pts = new Float32Array(out); this.cum = cumLengths(this.pts); this.half = Math.max(3.5, half); this.s = this.start = this.want = projectOnPoly(this.pts, R[0].x, R[0].z).s;
    this.crossings.length = 0; this.stops.length = 0; const total = this.cum[this.cum.length - 1];
    net.g.walkEdges.forEach((E, e) => { if (E.kind !== WalkKind.Crosswalk) return; const L = net.walkLen[e]; sampleAt(E.pts, net.walkCum[e], L / 2, o4); const pr = projectOnPoly(this.pts, o4[0], o4[1]); if (pr.d < this.half && pr.s > 1 && pr.s < total - 1) { const a = projectOnPoly(this.pts, E.pts[0], E.pts[1]).s, b = projectOnPoly(this.pts, E.pts[E.pts.length - 2], E.pts[E.pts.length - 1]).s; if (Math.abs(a - b) < L * 0.7) this.crossings.push({ edge: e, s: pr.s }); } });
    // cars of the cross streets: held at their line, or short of the column where a street runs through its way, while it goes by; those that could only turn into its own street, all along
    net.g.links.forEach((L, l) => {
      if (L.kind !== LinkKind.Lane || this.roads.has(L.owner)) return; const len = net.len[l], J = net.g.junctions[L.endJ], pr = J && projectOnPoly(this.pts, J.x, J.z);
      if (L.next.length && L.next.every((c) => this.roads.has(net.g.links[net.g.links[c].next[0]]?.owner))) { this.stops.push({ link: l, s: Math.max(0, len - 1.5), at: -1, ahead: 0 }); return; }
      if (pr && pr.d < this.half + 6 && pr.s > 1 && pr.s < total - 1) { this.stops.push({ link: l, s: Math.max(0, len - 1.5), at: pr.s, ahead: 45 }); return; }
      for (let s = 6; s < len; s += 2) { sampleAt(L.pts, net.cum[l], s, o4); if (Math.abs(o4[0] - this.pts[0]) > total + 20 || Math.abs(o4[1] - this.pts[1]) > total + 20) { s += 30; continue; } const q = projectOnPoly(this.pts, o4[0], o4[1]); if (q.d < this.half + 1 && q.s > 1 && q.s < total - 1) { this.stops.push({ link: l, s: s - 4, at: q.s, ahead: 110 /* (whoever waits for the light on its way has a whole cycle to get off it) */ }); break; } }
    });
  }
  /** nothing on wheels in the way of it */
  private clear() {
    const S = this.S; for (const r of this.roads) S.closedRoads.set(r, Infinity);
    for (const v of S.vehicles) if (v.alive && !v.cop && !v.ride && projectOnPoly(this.pts, v.x, v.z).d < this.half + 1.5) despawnVehicle(S, v);
    for (const p of S.peds) if (p.alive && p.onRoad && !p.goal && !p.cop2 && !p.castId && !p.scriptId && p.state !== 'external' && p.state !== 'dead' && projectOnPoly(this.pts, p.x, p.z).d < this.half) despawnPed(S, p);
  }
  private makeRoom(n: number) {
    const S = this.S, over = S.peds.length + n + 3 - S.maxPeds; if (over <= 0) return;
    const L = S.peds.filter((p) => p.alive && (p.state === 'walk' || p.state === 'waitCross') && !p.goal && !p.cop && !p.cop2 && !p.castId && !p.scriptId && !p.regular && !p.vendor && p.deliverV === undefined).map((p) => ({ p, d: hyp(p.x - S.focus.x, p.z - S.focus.z) + (hiddenSpawn(S, p.x, p.z, 20) ? 1000 : 0) })).sort((a, b) => b.d - a.d);
    for (let i = 0; i < over && i < L.length; i++) despawnPed(S, L[i].p);
  }
  private target(m: Marcher) { return this.s - GAP - m.row * ROW - (m.row ? (m.jit - 0.5) * 0.7 : 0); }
  /** the hand-painted signs, spread over the column (content/march_signs.json; on Low its first six) */
  private signFor(i: number, n: number): string | undefined { const m = n < 60 ? 6 : SIGNS.signs.length, every = n / m, k = Math.floor(i / every); return k < m && i === Math.min(n - 1, Math.floor(every * (k + 0.2 + 0.6 * h01(k, 31)))) ? SIGNS.signs[k].id : undefined; }
  private put(m: Marcher) { this.at(m.s, m.l); const p = m.p; p.px = p.x = o4[0]; p.pz = p.z = o4[1]; p.yaw = p.pyaw = Math.atan2(-o4[2], -o4[3]); }

  step(dt: number) {
    if (this.mode === 'off') return; const S = this.S, total = this.cum[this.cum.length - 1];
    if (S.t >= this.next) { this.next = S.t + 0.5; this.street(); }
    if (this.own > 0) this.want = Math.min(total, this.want + this.own * dt);
    const s0 = this.s; this.s = Math.min(this.want, this.s + TOP * dt); this.leadV += ((this.s - s0) / dt - this.leadV) * Math.min(1, dt * 2);
    for (let i = this.list.length - 1; i >= 0; i--) { const m = this.list[i], p = m.p; if (!p.alive || p.state !== 'external') { if (p.alive) { p.scriptId = undefined; if (p.carry) p.carryUntil = S.t + 3; } this.list.splice(i, 1); } } // (knocked down, or taken over by the mission)
    if (this.mode === 'column') this.column(dt); else this.crowd(dt);
    for (const p of this.cops) if (p.alive && p.state === 'external') { p.px = p.x; p.pz = p.z; p.pyaw = p.yaw; p.lodN = 1; p.lodT = S.t; p.v = 0; }
  }
  private column(dt: number) {
    const S = this.S;
    for (const m of this.list) {
      const p = m.p, err = this.target(m) - m.s; p.px = p.x; p.pz = p.z; p.pyaw = p.yaw; p.lodN = 1; p.lodT = S.t;
      // each sets off a moment after the one in front, and stops a step sooner or later
      let v = this.leadV > 0.15 || err > 0.35 + m.jit * 0.6 ? Math.max(0, Math.min(TOP, this.leadV + err * 0.55)) : 0; if (err < -0.25) v = Math.min(v, this.leadV * 0.6);
      m.v += Math.max(-1.8 * dt, Math.min(1.1 * dt, v - m.v)); if (m.v < 0.06 && v === 0) m.v = 0; m.s += m.v * dt;
      const sway = m.v > 0.2 && m.row > 0 ? Math.sin(S.t * (0.25 + 0.2 * m.jit) + m.row * 1.7 + m.col * 2.9) * 0.14 : 0; this.at(m.s, m.l + sway); const hx = o4[2], hz = o4[3]; let x = o4[0], z = o4[1];
      [x, z] = this.giveWay(p, x, z);
      const dx = x - p.x, dz = z - p.z, d = hyp(dx, dz), mx = Math.min(d, 1.9 * dt); if (d > 1e-4) { p.x += (dx / d) * mx; p.z += (dz / d) * mx; }
      p.v = mx / dt; const near = m.v > 0.25 ? Math.atan2(-hx, -hz) : Math.atan2(-hx, -hz) + Math.sin(S.t * 0.11 * (1 + m.jit) + m.col * 2.1 + m.row) * 0.45; this.turn(p, near, dt);
    }
  }
  private crowd(dt: number) {
    const S = this.S; for (const m of this.list) {
      const p = m.p; p.px = p.x; p.pz = p.z; p.pyaw = p.yaw; p.lodN = 1; p.lodT = S.t; let x = p.x, z = p.z, v = 0;
      let dx = m.tx - p.x, dz = m.tz - p.z; const d = hyp(dx, dz);
      // who carries the cloth and has to get to the other side of her goes round her in a wide bow, on the side where the player is not
      let bow = false; if (m.cloth && d > 1.5) { const th = Math.atan2(p.x - this.cx, p.z - this.cz), to = Math.atan2(m.tx - this.cx, m.tz - this.cz), un = (u: number) => Math.atan2(Math.sin(u), Math.cos(u)); let rest = un(to - th); if (Math.abs(rest) > 0.5) { if (m.bow === undefined) m.bow = this.bowSide(th, to); if (rest * m.bow < 0) rest += m.bow * 2 * Math.PI; const n = th + m.bow * Math.min(0.5, Math.abs(rest)); dx = this.cx + Math.sin(n) * 4.6 - p.x; dz = this.cz + Math.cos(n) * 4.6 - p.z; bow = true; } }
      if (S.t >= m.go && d > (m.there ? (m.cloth ? 0.12 : 0.6) : 0.06)) {
        m.there = false; const dn = hyp(dx, dz) || 1; let fx = dx / dn, fz = dz / dn; v = Math.min(1.25 + 0.3 * m.jit, 0.35 + d);
        // round whoever stands in the middle, not past their nose
        const ox = this.cx - p.x, oz = this.cz - p.z, al = ox * fx + oz * fz, si = ox * -fz + oz * fx; if (!bow && al > 0 && al < d && al < 6 && Math.abs(si) < 2.5) { const k = si > 0 ? -1 : 1, w = 1 - Math.max(0, al - 3) / 3; fx += -fz * k * w * 1.4; fz += dx / dn * k * w * 1.4; const L = hyp(fx, fz) || 1; fx /= L; fz /= L; }
        // and round each other
        S.pGrid.query(p.x, p.z, 1, (i) => { const q = S.peds[i]; if (!q || q === p || !q.alive) return; const qx = p.x - q.x, qz = p.z - q.z, qd = hyp(qx, qz); if (qd > 0.02 && qd < 0.75) { const f = (0.75 - qd) * 1.6; fx += (qx / qd) * f; fz += (qz / qd) * f; } });
        const L = Math.min(1, hyp(fx, fz)); x += fx * v * dt; z += fz * v * dt; v *= L; if (L > 0.3) this.turn(p, Math.atan2(-fx, -fz), dt);
      } else { m.there = true; this.turn(p, Math.atan2(-(this.cx - p.x), -(this.cz - p.z)) + Math.sin(S.t * 0.09 * (1 + m.jit) + m.col) * 0.12, dt); }
      const [gx, gz] = this.giveWay(p, x, z, 1.15); p.v = Math.min(v || hyp(gx - p.x, gz - p.z) / dt, 1.9); p.x = gx; p.z = gz; const road = roadway(S, gx, gz); p.onRoad = road; p.y = road ? 0 : 0.15;
    }
  }
  /** which way round the middle from one bearing to the other: not past the player, nor through a wall; else the shorter */
  private bowSide(th: number, to: number): number {
    const pl = this.S.actors.find((q) => q.kind === 'player'), cost = (k: number) => { let way = (to - th) * k; way -= Math.floor(way / (2 * Math.PI)) * 2 * Math.PI; let c = way; for (let u = 0; u < way; u += 0.25) { const x = this.cx + Math.sin(th + k * u) * 4.6, z = this.cz + Math.cos(th + k * u) * 4.6; if (inSolid(this.S, x, z)) c += 4; if (pl && hyp(pl.x - x, pl.z - z) < 1.8) c += 4; } return c; };
    return cost(1) <= cost(-1) ? 1 : -1;
  }
  /** a step aside for the player and whoever walks with them */
  private giveWay(p: Ped, x: number, z: number, room = 0.55 /* when they listen: more, nobody at his shoulder while he talks */): [number, number] {
    for (const a of this.S.actors) { if (a.kind !== 'player') continue; const dx = x - a.x, dz = z - a.z, d = hyp(dx, dz), r = a.radius + room; if (d < r) { const k = r / (d || 1); x = a.x + (d ? dx : 1) * k; z = a.z + (d ? dz : 0) * k; } }
    const dx = x - p.x, dz = z - p.z, d = hyp(dx, dz); return d > 0.07 ? [p.x + (dx / d) * 0.07, p.z + (dz / d) * 0.07] : [x, z];
  }
  private turn(p: Ped, to: number, dt: number) { const d = Math.atan2(Math.sin(to - p.yaw), Math.cos(to - p.yaw)); p.yaw += Math.max(-2.6 * dt, Math.min(2.6 * dt, d * Math.min(1, dt * 5))); }
  /** twice a second: the cross streets, and the people at the curb */
  private street() {
    const S = this.S, t0 = this.tail(), col = this.mode === 'column', want: typeof this.stops = []; for (const q of this.stops) if (q.at < 0 || (q.at > t0 - 9 && q.at < this.s + q.ahead)) want.push(q);
    if (want.length || this.marchBlocks) { S.blocks = S.blocks.filter((b) => b.owner !== OWNER); for (const q of want) S.blocks.push({ link: q.link, s: q.s, until: Infinity, owner: OWNER }); this.marchBlocks = want.length; }
    for (const v of S.vehicles) if (v.alive && !v.cop && !v.ride && this.roads.has(S.net.g.links[v.link]?.owner) && hiddenSpawn(S, v.x, v.z, 15) && projectOnPoly(this.pts, v.x, v.z).d < this.half + 1) despawnVehicle(S, v);
    for (const id of this.watchers) { const p = S.pedById.get(id); if (!p?.alive || p.state !== 'act') this.watchers.delete(id); }
    if (!col || this.watchers.size >= Math.min(45, S.maxPeds * 0.12)) return;
    let n = 0; for (const p of S.peds) {
      if (!p.alive || p.state !== 'walk' || p.onRoad || S.net.g.walkEdges[p.edge]?.kind !== WalkKind.Sidewalk || p.goal || p.rk || p.vendor || p.castId || p.scriptId || p.cop || p.cop2 || p.carry || p.jaywalking || p.mate !== undefined) continue;
      if ((p.id + Math.floor(S.t * 2)) % 6 || h01(p.id, 21) > 0.55) continue; const pr = projectOnPoly(this.pts, p.x, p.z); if (pr.d > this.half + 7 || pr.s < t0 - 4 || pr.s > this.s + 22) continue;
      sampleAt(this.pts, this.cum, pr.s, o4); p.state = 'act'; p.actPrev = 'walk'; p.actName = 'look'; p.timer = S.rng.range(10, 55); p.v = 0; p.faceYaw = Math.atan2(-(o4[0] - p.x), -(o4[1] - p.z)); this.watchers.add(p.id); if (++n >= 3) break;
    }
  }
}
