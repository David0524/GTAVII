/**
 * Runtime view of the lane graph: cached arc lengths, signal timing, adjacency, spatial lookups.
 */
import { cumLengths, projectOnPoly, sampleAt } from './geom';
import { JuncFlag, LinkKind, RoadFlag, Turn, WalkKind, type LaneGraph, CURB_LAT, CURB_STEP } from './laneFormat';

export const enum Sig { Green = 0, Yellow = 1, Red = 2, None = 3 }

/** A set of junctions that counts its changes, so a reader can tell cheaply that nothing changed. */
export class DarkSet extends Set<number> {
  version = 0;
  override add(j: number) { if (!this.has(j)) this.version++; return super.add(j); }
  override delete(j: number) { const had = super.delete(j); if (had) this.version++; return had; }
  override clear() { if (this.size) this.version++; super.clear(); }
}

const CN = CURB_LAT.length;
/** (a curb running along the crosswalk: one side of it or the other) */
/** to the curb between two samples; where it jumps (a corner cut square) one of the two, the nearer curb a little sooner: down in time, never in the road at the sidewalk's height */
const down = (C: ArrayLike<number>, i: number, t: number) => { const a = C[i], b = C[i + 1]; return Math.abs(b - a) > 0.12 ? (b < a ? (t > 0.12 ? b : a) : t < 0.88 ? a : b) : a + (b - a) * t; };
const between = (C: ArrayLike<number>, i: number, t: number) => { const a = C[i], b = C[i + 1]; return Math.abs(b - a) > 0.6 ? (t < 0.5 ? a : b) : a + (b - a) * t; };

export class Network {
  readonly cum: Float32Array[];
  readonly len: Float32Array;
  /** lanes of two streets that start on top of each other behind a junction: for each, the others and how far along them the overlap goes (m) */
  /** turns nobody can finish: onto a stub too short to wait on, whose own light is never green while the turn's is (Fifth's left onto W 23rd before
   *  Broadway: whoever wanted it stood at the line for good, and the lane behind them) */
  readonly deadTurns = new Set<number>();
  readonly twins = new Map<number, { link: number; to: number }[]>();
  /** Lane link ids per road (all directions). */
  readonly roadLanes: number[][];
  /** Lane link ids per lane group, index = laneIndex. */
  readonly groups = new Map<number, number[]>();
  /** Walk adjacency: per node, list of [edge, otherNode]. */
  readonly walkAdj: [number, number][][];
  readonly walkLen: Float32Array;
  /** each walk edge's walking band in lat (edge frame): sidewalks reach from near the kerb to near the buildings */
  readonly walkLo: Float32Array; readonly walkHi: Float32Array;
  /** crosswalks: m from each end to the curb, 37 places across (laneFormat.ts, CURB_LAT) by 2 ends */ private readonly curbs: Float32Array; private readonly walkFrom = new Map<number, number[]>();
  /** per sidewalk end (edge * 2 + 0 at its start, 1 at its end): how far back from the corner people stand waiting for the light, and until when that holds (peds.ts) */
  readonly waitBack: Float32Array; readonly waitTill: Float64Array;
  readonly walkCum: Float32Array[];
  /** Junction phase start times within the cycle. */
  private phaseStart: number[][];
  /** Lane ids per spatial cell (25 m), from lane sample points. */
  private laneCells = new Map<number, number[]>();
  private walkCells = new Map<number, number[]>();
  readonly laneIds: number[] = [];
  readonly sidewalkIds: number[] = [];
  readonly crosswalkOfJunctionArm = new Map<number, number>();
  /** Incoming lanes (that end) at junction j via arm k: key j*16+k. */
  readonly approachLanes = new Map<number, number[]>();

  constructor(readonly g: LaneGraph) {
    this.cum = g.links.map((l) => cumLengths(l.pts));
    this.len = new Float32Array(this.cum.map((c) => c[c.length - 1] || 0.01));
    this.roadLanes = g.roads.map(() => []);
    this.findTwins();
    g.links.forEach((l, i) => {
      if (l.kind !== LinkKind.Lane) return;
      this.laneIds.push(i);
      this.roadLanes[l.owner].push(i);
      const grp = this.groups.get(l.group) ?? []; grp[l.laneIndex] = i; this.groups.set(l.group, grp);
      const key = l.endJ * 16 + l.endArm;
      (this.approachLanes.get(key) ?? this.approachLanes.set(key, []).get(key)!).push(i);
      const c = this.cum[i], o = [0, 0, 0, 0];
      for (let s = 0; s <= c[c.length - 1]; s += 10) { sampleAt(l.pts, c, s, o); this.addCell(this.laneCells, o[0], o[1], i); }
    });
    for (const [k, grp] of this.groups) this.groups.set(k, grp.filter((x) => x !== undefined)); // (a lane the pipeline dropped leaves a hole: kerbside to centre, in order)
    for (const e of g.walkEdges) if (e.kind === WalkKind.Crosswalk && e.half === Math.fround(1.2)) e.half = 1.5; // (as painted: the lines are 3 m apart, tools/pipeline/build.ts)
    this.walkAdj = g.walkNodes.map(() => []);
    this.walkCum = g.walkEdges.map((e) => cumLengths(e.pts));
    this.walkLen = new Float32Array(this.walkCum.map((c) => c[c.length - 1] || 0.01));
    this.waitBack = new Float32Array(g.walkEdges.length * 2); this.waitTill = new Float64Array(g.walkEdges.length * 2).fill(-1);
    this.walkLo = new Float32Array(g.walkEdges.length); this.walkHi = new Float32Array(g.walkEdges.length);
    this.curbs = new Float32Array(g.walkEdges.length * CN * 2).fill(0.9); g.walkEdges.forEach((e, i) => { if (e.curb) this.curbs.set(e.curb, i * CN * 2); if (e.walkFrom) this.walkFrom.set(i, e.walkFrom); });
    g.walkEdges.forEach((e, i) => {
      // the kerb is on lat sign -side; old files (no kerbW/bldgW) keep the symmetric band
      const kw = e.kind === WalkKind.Sidewalk && e.side ? e.kerbW ?? e.half : e.half, bw = e.kind === WalkKind.Sidewalk && e.side ? e.bldgW ?? e.half : e.half;
      if (e.side > 0) { this.walkLo[i] = -kw; this.walkHi[i] = bw; } else { this.walkLo[i] = -bw; this.walkHi[i] = kw; }
    });
    g.walkEdges.forEach((e, i) => {
      this.walkAdj[e.a].push([i, e.b]); this.walkAdj[e.b].push([i, e.a]);
      if (e.kind === WalkKind.Sidewalk) {
        this.sidewalkIds.push(i);
        const c = this.walkCum[i], o = [0, 0, 0, 0];
        for (let s = 0; s <= c[c.length - 1]; s += 8) { sampleAt(e.pts, c, s, o); this.addCell(this.walkCells, o[0], o[1], i); }
      } else this.crosswalkOfJunctionArm.set(e.owner * 16 + e.arm, i);
    });
    this.phaseStart = g.junctions.map((j) => { let t = 0; return j.phases.map((p) => { const s = t; t += p.green + p.yellow + p.allRed; return s; }); });
    this.coordinateShortLinks(); this.findDeadTurns(); this.findWalkToo();
  }

  private findDeadTurns() {
    this.g.links.forEach((A, a) => {
      if (A.kind !== LinkKind.Lane || A.next.length < 2 || !this.isSignal(A.endJ)) return;
      for (const c of A.next) {
        const out = this.g.links[c].next[0]; if (this.g.links[c].turn === 0 || out === undefined || this.len[out] > 14 || !this.isSignal(this.g.links[out].endJ)) continue; let ok = 0;
        for (let t = 0; t < 270 && ok < 4; t++) if (this.laneSignal(a, t) === Sig.Green && this.laneSignal(out, t) === Sig.Green && this.laneSignal(out, t + this.len[c] / 5 + 2.5) === Sig.Green) ok++;
        if (ok < 4) this.deadTurns.add(c);
      }
    });
  }
  /** Off the curb: on crosswalk e at (s, lat), between where the pavement ends at one side and begins at the other. */
  offCurb(e: number, s: number, lat: number): boolean {
    const L = this.walkLen[e], far = s > L / 2, d = far ? L - s : s, q = Math.max(-1, Math.min(CN, (lat - CURB_LAT[0]) / CURB_STEP)), k = Math.max(0, Math.min(CN - 2, Math.floor(q))), /* (a little past the outermost sample: on along the curb's curve) */ i = (far ? CN : 0) + k, F = this.walkFrom.get(e);
    return d > down(this.curbs, e * CN * 2 + i, q - k) - 0.03 || F !== undefined && d < between(F, i, q - k) + 0.02; // (3 cm onto the curbstone's face: never on the road at the sidewalk's height)
  }
  /**
   * Closely spaced signals (a lane under 10 m between two signalled junctions: Flatiron, where Broadway and Fifth
   * merge between 23rd and 24th, three others, and Park at 42nd): the downstream arm's green follows the upstream phases that feed
   * the short lane. The pipeline's offsets ignored this, so a car let in on green had no room past the next line and
   * waited in the box (Broadway at Flatiron got ~6 s of each 90 s cycle and queued back past 25th). Fed by one
   * phase: start with it (plus a second to cross). Fed by two: centre the downstream green on their changeover, so each
   * gets about half. Idempotent (offsets are written onto the graph's junctions; upstream ones are settled first).
   */
  private coordinateShortLinks() {
    const g = this.g, J = g.junctions;
    const pairs: { u: number; d: number; arm: number; feed: Set<number> }[] = [];
    const key = new Map<string, (typeof pairs)[number]>();
    g.links.forEach((L, l) => {
      if (L.kind !== LinkKind.Lane || this.len[l] > 10 || L.startJ < 0 || L.endJ < 0 || L.startJ === L.endJ) return;
      if (!this.isSignalled(L.startJ) || !this.isSignalled(L.endJ) || J[L.startJ].cycle !== J[L.endJ].cycle) return;
      const k = L.startJ + '>' + L.endJ + ':' + L.endArm;
      let pr = key.get(k); if (!pr) { pr = { u: L.startJ, d: L.endJ, arm: L.endArm, feed: new Set() }; key.set(k, pr); pairs.push(pr); }
    });
    if (!pairs.length) return;
    // which upstream phases feed each short lane: the stop-line phase of every lane whose connector leads into it
    g.links.forEach((L) => {
      if (L.kind !== LinkKind.Lane || L.endJ < 0) return;
      for (const c of L.next) { const out = g.links[c].next[0]; if (out === undefined) continue; const O = g.links[out];
        const pr = key.get(O.startJ + '>' + O.endJ + ':' + O.endArm); if (!pr || pr.u !== L.endJ || this.len[out] > 10) continue;
        const ph = J[L.endJ].arms[L.endArm].phase; if (ph >= 0) pr.feed.add(ph); }
    });
    const done = new Set<number>();
    for (let pass = 0; pass < 4; pass++) for (const pr of pairs) {
      if (done.has(pr.d) || !pr.feed.size || J[pr.d].flags & JuncFlag.Timed) continue;
      if (pairs.some((q) => q.d === pr.u && !done.has(q.u) && q.u !== pr.d && !done.has(pr.u) && pass < 3)) continue; // settle the upstream junction first
      const U = J[pr.u], D = J[pr.d], pd = D.arms[pr.arm].phase; if (pd < 0) continue;
      const fs = [...pr.feed].sort((a, b) => a - b);
      let start: number;
      if (fs.length === 1) start = U.offset + this.phaseStart[pr.u][fs[0]] + 1;
      else { // the changeover into a fed phase from another fed phase
        const n = U.phases.length; let f2 = fs[1];
        for (const f of fs) if (pr.feed.has((f + n - 1) % n)) { f2 = f; break; }
        start = U.offset + this.phaseStart[pr.u][f2] - D.phases[pd].green / 2 + 1;
      }
      D.offset = (((start - this.phaseStart[pr.d][pd]) % D.cycle) + D.cycle) % D.cycle;
      done.add(pr.d);
    }
  }

  private findTwins() {
    const g = this.g, starts = new Map<number, number[]>(), o = [0, 0, 0, 0]; g.links.forEach((L, l) => { if (L.kind === LinkKind.Lane && L.startJ >= 0) (starts.get(L.startJ) ?? starts.set(L.startJ, []).get(L.startJ)!).push(l); });
    for (const L of starts.values()) for (const a of L) for (const b of L) {
      if (a === b || g.links[a].owner === g.links[b].owner || this.len[a] < 4 || this.len[b] < 4) continue; let to = 0; // (along b)
      for (let s = 0; s <= Math.min(12, this.len[b]); s += 0.5) { sampleAt(g.links[b].pts, this.cum[b], s, o); if (projectOnPoly(g.links[a].pts, o[0], o[1]).d < 2.1) to = s; }
      if (to > 0) (this.twins.get(a) ?? this.twins.set(a, []).get(a)!).push({ link: b, to });
    }
  }
  private addCell(m: Map<number, number[]>, x: number, z: number, id: number) {
    const k = cellKey(x, z, 25); const l = m.get(k) ?? m.set(k, []).get(k)!;
    if (l[l.length - 1] !== id) l.push(id);
  }
  lanesNear(x: number, z: number, r: number, out: Set<number>) { cellsAround(this.laneCells, x, z, r, 25, out); return out; }
  sidewalksNear(x: number, z: number, r: number, out: Set<number>) { cellsAround(this.walkCells, x, z, r, 25, out); return out; }

  /** Junctions whose signals are unpowered (brownout): treated as all-way stops. */
  readonly dark = new DarkSet();
  isSignal(j: number) { return j >= 0 && (this.g.junctions[j].flags & JuncFlag.Signal) !== 0 && !this.dark.has(j); }
  /** Has signal hardware (even if currently dark from a brownout). */
  isSignalled(j: number) { return j >= 0 && (this.g.junctions[j].flags & JuncFlag.Signal) !== 0; }

  /** Signal state for a phase at time t (s). */
  phaseState(j: number, phase: number, t: number): Sig {
    const J = this.g.junctions[j];
    if (!(J.flags & JuncFlag.Signal) || phase < 0) return Sig.None;
    const tau = (((t - J.offset) % J.cycle) + J.cycle) % J.cycle;
    const st = this.phaseStart[j][phase], p = J.phases[phase];
    const d = tau - st;
    if (d >= 0 && d < p.green) return Sig.Green;
    if (d >= p.green && d < p.green + p.yellow) return Sig.Yellow;
    return Sig.Red;
  }
  /**
   * How long (s) phaseState and timeToGreen's green / not green for this phase, and `timeToGreen >= need`, keep the answers
   * they give at t: time left in the cycle to the nearest of the instants where one of them can change. 0 when t is within
   * `eps` of one (either side: rounding decides there) or the timing isn't finite. With no `need`, only the state's instants.
   */
  steadyFor(j: number, phase: number, t: number, eps: number, need?: number): number {
    const J = this.g.junctions[j], c = J.cycle, p = J.phases[phase], st = this.phaseStart[j][phase];
    const tau = (((t - J.offset) % c) + c) % c;
    let left = Infinity;
    for (let k = 0; k < (need === undefined ? 4 : 5); k++) {
      // the cycle's wrap, green on, yellow on, red on, and the last moment with `need` seconds to go
      const at = k === 0 ? 0 : k === 1 ? st : k === 2 ? st + p.green : k === 3 ? st + p.green + p.yellow : st - need!;
      const d = (((at - tau) % c) + c) % c;
      if (!(d > eps && d < c - eps)) return 0;
      if (d < left) left = d;
    }
    return left;
  }
  /** Seconds until this phase next turns green (0 if green now). */
  timeToGreen(j: number, phase: number, t: number): number {
    const J = this.g.junctions[j];
    const tau = (((t - J.offset) % J.cycle) + J.cycle) % J.cycle;
    const st = this.phaseStart[j][phase], p = J.phases[phase];
    const d = tau - st;
    if (d >= 0 && d < p.green) return 0;
    return ((st - tau) % J.cycle + J.cycle) % J.cycle;
  }
  /** Signal state governing the stop line at the end of lane `l`. */
  laneSignal(l: number, t: number): Sig {
    const L = this.g.links[l];
    if (L.endJ < 0 || !this.isSignal(L.endJ)) return Sig.None;
    return this.phaseState(L.endJ, this.g.junctions[L.endJ].arms[L.endArm].phase, t);
  }
  /** laneSignal at clock.t (the clock is an object: a number argument is boxed when the call isn't inlined, and the
   *  hot loops ask this for every car) */
  laneSignalAt(l: number, clock: { t: number }): Sig { return this.laneSignal(l, clock.t); }
  /** walkAllowed at clock.t, crossing time in NQ[0] (numbers through scratch, not arguments) */
  walkAllowedQ(j: number, arm: number, clock: { t: number }): boolean { return this.walkAllowed(j, arm, clock.t, NQ[0]); }
  /** Phases, besides the arm's own, whose cars drive straight on over the crosswalk of an arm (junction * 16 + arm): where three streets meet. At W 45th
   *  people had WALK over Seventh's south side while Broadway had green right through it: neither got across. */
  readonly walkToo = new Map<number, number[]>();
  private findWalkToo() {
    const arms = new Map<number, number>(); for (const [k, e] of this.crosswalkOfJunctionArm) arms.set(e, k);
    for (const C of this.g.links) {
      if (C.kind !== LinkKind.Connector || C.turn !== Turn.Straight || C.startJ < 0 || !this.isSignalled(C.startJ)) continue; const J = this.g.junctions[C.startJ]; if (J.phases.length < 3) continue;
      const f = J.arms[C.startArm].phase; if (f < 0) continue;
      for (const cr of C.crossings) { const k = arms.get(cr.walkEdge); if (k === undefined || k >> 4 !== C.startJ) continue; const own = J.arms[k & 15].phase, l = this.walkToo.get(k) ?? []; if (own < 0 || f === own || l.includes(f) || l.length + 2 >= J.phases.length) continue; l.push(f); this.walkToo.set(k, l); }
    }
    // (never a crosswalk with no time left to cross: there the cars go on yielding)
    for (const k of [...this.walkToo.keys()]) { let most = 0; for (let t = 0; t < 120; t++) most = Math.max(most, this.walkLeft(k >> 4, k & 15, t)); if (most < this.walkLen[this.crosswalkOfJunctionArm.get(k)!] / 1.1 + 4) this.walkToo.delete(k); }
  }
  /** Seconds left to walk over this arm's crosswalk: till the first street that drives over it gets green; 0 while one has green or yellow. */
  walkLeft(j: number, arm: number, t: number): number {
    const ph = this.g.junctions[j].arms[arm].phase; if (this.phaseState(j, ph, t) !== Sig.Red) return 0;
    let left = this.timeToGreen(j, ph, t); const too = this.walkToo.get(j * 16 + arm);
    if (too) for (let i = 0; i < too.length; i++) { if (this.phaseState(j, too[i], t) !== Sig.Red) return 0; left = Math.min(left, this.timeToGreen(j, too[i], t)); }
    return left;
  }
  /** Pedestrian signal for the crosswalk across arm k of junction j: may a ped START crossing now, given crossing time? */
  walkAllowed(j: number, arm: number, t: number, crossTime: number): boolean {
    if (!this.isSignal(j)) return true;
    const ph = this.g.junctions[j].arms[arm].phase;
    if (ph < 0) return true;
    // Turning traffic from other phases yields; just make sure we finish before our arm turns green.
    return this.walkLeft(j, arm, t) >= crossTime + 2;
  }

  /** Seconds since this arm's crossing went red for traffic (its walk began), at clock.t; 0 if not red now. */
  walkElapsed(j: number, arm: number, clock: { t: number }): number {
    const J = this.g.junctions[j], ph = J.arms[arm].phase; if (ph < 0) return 0;
    const t = clock.t; if (this.walkLeft(j, arm, t) <= 0) return 0;
    const p = J.phases[ph]; let since = J.cycle - p.green - p.yellow - this.timeToGreen(j, ph, t);
    const too = this.walkToo.get(j * 16 + arm); if (too) for (let i = 0; i < too.length; i++) { const q = J.phases[too[i]]; since = Math.min(since, J.cycle - q.green - q.yellow - this.timeToGreen(j, too[i], t)); }
    return since;
  }
  roadName(r: number) { return this.g.names[this.g.roads[r].name]; }
  isAvenue(r: number) { return (this.g.roads[r].flags & RoadFlag.Avenue) !== 0; }
}

export function cellKey(x: number, z: number, cs: number) { return ((Math.floor(x / cs) + 2048) << 12) | (Math.floor(z / cs) + 2048); }
export function cellsAround(m: Map<number, number[]>, x: number, z: number, r: number, cs: number, out: Set<number>) {
  const i0 = Math.floor((x - r) / cs), i1 = Math.floor((x + r) / cs), j0 = Math.floor((z - r) / cs), j1 = Math.floor((z + r) / cs);
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const l = m.get(((i + 2048) << 12) | (j + 2048)); if (l) for (const v of l) out.add(v); }
}

/** (x, z, r) for AgentGrid.cellsNearQ */
/** walking speed the pedestrian signals are timed for (m/s; the Walk sign shows while there's time to cross at it) */
export const PED_SPEED = 1.3;
/** scratch for walkAllowedQ: [crossing time] */
export const NQ = new Float64Array(1);
export const GQ = new Float64Array(3);

/** Uniform grid of agent indices rebuilt every step. */
export class AgentGrid {
  // Cells over a fixed box around the city; points outside clamp to its border cells, so queries stay correct (callers
  // filter by distance). Held in typed arrays (perf, 10 Dec: the old flat array of per-cell JS arrays was 1.3M slots
  // per 4 m grid, about 12 MB on the Low heap): adds go into a pending list, and the first query after a change sorts
  // them by cell (counting sort, insertion order kept within a cell) into `ids`, behind an open-addressed cell table.
  private static X0 = -2600; private static Z0 = -3200; private static SPAN = 4600;
  private n: number;
  private pk = new Int32Array(256); private pv = new Int32Array(256); private m = 0; private dirty = false;
  private hk = new Int32Array(0); private mask = -1;
  /** a cell's home slot: the low bits of its row and column side by side, so neighbours never share one (only cells hundreds of metres apart do) and a row's slots are worked out once */
  private jb = 0; private jm = 0;
  /** per table slot: first index into `ids` and how many */
  readonly start: Int32Array = new Int32Array(0); readonly count: Int32Array = new Int32Array(0);
  private cur = new Int32Array(0); private slotOf = new Int32Array(256);
  /** agent ids sorted by cell */
  ids = new Int32Array(256);
  constructor(readonly cs: number) { this.n = Math.ceil(AgentGrid.SPAN / cs); }
  private ix(v: number, o: number) { const i = Math.floor((v - o) / this.cs); return i < 0 ? 0 : i >= this.n ? this.n - 1 : i; }
  clear() { this.m = 0; this.dirty = true; }
  /** add with (x, z) in GQ (numbers passed to a call that isn't inlined are boxed: the grids are rebuilt every step) */
  addQ(id: number) {
    if (this.m === this.pk.length) { const k2 = new Int32Array(this.m * 2); k2.set(this.pk); this.pk = k2; const v2 = new Int32Array(this.m * 2); v2.set(this.pv); this.pv = v2; }
    this.pk[this.m] = this.ix(GQ[0], AgentGrid.X0) << 13 | this.ix(GQ[1], AgentGrid.Z0); this.pv[this.m++] = id; this.dirty = true;
  }
  add(x: number, z: number, id: number) {
    if (this.m === this.pk.length) { const k2 = new Int32Array(this.m * 2); k2.set(this.pk); this.pk = k2; const v2 = new Int32Array(this.m * 2); v2.set(this.pv); this.pv = v2; }
    this.pk[this.m] = this.ix(x, AgentGrid.X0) << 13 | this.ix(z, AgentGrid.Z0); this.pv[this.m++] = id; this.dirty = true;
  }
private probe(k: number, h: number): number { const mask = this.mask, hk = this.hk; do { h = (h + 1) & mask; if (hk[h] === k) return h; } while (hk[h] !== -1); return -1; }
  private build() {
    this.dirty = false;
    const m = this.m; let size = 1024; while (size < m * 2) size *= 2;
    if (size > this.hk.length) { this.hk = new Int32Array(size); (this as any).start = new Int32Array(size); (this as any).count = new Int32Array(size); this.cur = new Int32Array(size); }
    if (m > this.ids.length) { let c = this.ids.length; while (c < m) c *= 2; this.ids = new Int32Array(c); this.slotOf = new Int32Array(c); }
    const hk = this.hk, cnt = this.count, st = this.start, cur = this.cur, so = this.slotOf, pk = this.pk;
    size = hk.length; this.mask = size - 1; const mask = this.mask, jb = this.jb = (31 - Math.clz32(size)) >> 1, jm = this.jm = (1 << jb) - 1; hk.fill(-1); cnt.fill(0);
    for (let i = 0; i < m; i++) {
      const k = pk[i]; let h = ((k >>> 13) << jb | (k & jm)) & mask;
      while (hk[h] !== k && hk[h] !== -1) h = (h + 1) & mask;
      hk[h] = k; cnt[h]++; so[i] = h;
    }
    let a = 0; for (let h = 0; h < size; h++) { st[h] = a; cur[h] = a; a += cnt[h]; }
    for (let i = 0; i < m; i++) this.ids[cur[so[i]]++] = this.pv[i];
  }
  /** The non-empty cells within r of (x, z), as table slots into `out` (reused); returns how many. Read a slot's
   *  agents as ids[start[slot] .. start[slot] + count[slot]). */
  cellsNear(x: number, z: number, r: number, out: number[]): number { GQ[0] = x; GQ[1] = z; GQ[2] = r; return this.cellsNearQ(out); }
  /** cellsNear with (x, z, r) in GQ: a double passed to a call that isn't inlined is boxed (allocated) each time,
   *  one written to a Float64Array isn't (the hot loops call this) */
  cellsNearQ(out: number[]): number {
    const x = GQ[0], z = GQ[1], r = GQ[2];
    if (this.dirty) this.build();
    if (!this.m) return 0;
    const i0 = this.ix(x - r, AgentGrid.X0), i1 = this.ix(x + r, AgentGrid.X0), j0 = this.ix(z - r, AgentGrid.Z0), j1 = this.ix(z + r, AgentGrid.Z0);
    let c = 0;
    const hk = this.hk, mask = this.mask, jb = this.jb, jm = this.jm;
    for (let i = i0; i <= i1; i++) { const row = i << 13, hr = i << jb; for (let j = j0; j <= j1; j++) { let h = (hr | (j & jm)) & mask; const q = hk[h]; if (q === -1) continue; if (q !== (row | j)) { h = this.probe(row | j, h); if (h < 0) continue; } out[c++] = h; } }
    return c;
  }
  query(x: number, z: number, r: number, cb: (id: number) => void) {
    if (this.dirty) this.build();
    if (!this.m) return;
    const i0 = this.ix(x - r, AgentGrid.X0), i1 = this.ix(x + r, AgentGrid.X0), j0 = this.ix(z - r, AgentGrid.Z0), j1 = this.ix(z + r, AgentGrid.Z0);
    const st = this.start, cnt = this.count;
    const hk = this.hk, mask = this.mask, jb = this.jb, jm = this.jm;
    for (let i = i0; i <= i1; i++) { const row = i << 13, hr = i << jb; for (let j = j0; j <= j1; j++) { let h = (hr | (j & jm)) & mask; if (hk[h] === -1) continue; if (hk[h] !== (row | j)) { h = this.probe(row | j, h); if (h < 0) continue; } const ids = this.ids; for (let t = st[h], e = t + cnt[h]; t < e; t++) cb(ids[t]); } }
  }
}
