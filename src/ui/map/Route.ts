/**
 * Pencilled route (no GPS in 1974): shortest path over the real street centrelines.
 * On foot, one-ways don't matter and expressways are off limits; by car, the 1974 one-way table in
 * streets.json is honoured. turns() lists the call-outs ("left on West 34th") that a passenger lead
 * or a cabbie reads out (Audio + Narrative voice them; the HUD shows them too, since no information
 * may be audio-only).
 */
import type { StreetRec } from './grid';

export type RouteMode = 'foot' | 'car';
interface Edge { to: number; len: number; street: number; fwd: boolean }

/** a turn no car can finish (sim network.deadTurns: Fifth's left onto W 23rd stands at a light that never lets it through): where, the way in and the way out (unit) */
export interface DeadTurn { x: number; z: number; ix: number; iz: number; ox: number; oz: number }
/** the sim's dead turns by place and direction; its connector numbers change with every new map. Null: the network is not there yet */
export function deadTurnsOf(net: { deadTurns?: ReadonlySet<number>; g?: { links: { pts: ArrayLike<number> }[] } } | null | undefined): DeadTurn[] | null {
  if (!net?.g) return null; const way = (ax: number, az: number, bx: number, bz: number) => { const L = Math.hypot(bx - ax, bz - az) || 1; return [(bx - ax) / L, (bz - az) / L]; };
  return [...(net.deadTurns ?? [])].flatMap((c) => { const p = net.g!.links[c]?.pts, n = p?.length ?? 0; if (n < 4) return []; const i = way(p[0], p[1], p[2], p[3]), o = way(p[n - 4], p[n - 3], p[n - 2], p[n - 1]); return [{ x: (p[0] + p[n - 2]) / 2, z: (p[1] + p[n - 1]) / 2, ix: i[0], iz: i[1], ox: o[0], oz: o[1] }]; });
}

const Q = 2; // quantise vertices to 0.5 m so shared OSM nodes merge

export class RouteGraph {
  readonly nx: number[] = []; readonly nz: number[] = [];
  private adj: Edge[][] = [];
  private key = new Map<string, number>();
  private cellIdx = new Map<string, number[]>();

  constructor(readonly streets: StreetRec[]) {
    streets.forEach((s, si) => {
      const foot = !/motorway|trunk/.test(s.c);
      for (let k = 2; k < s.p.length; k += 2) {
        const a = this.node(s.p[k - 2], s.p[k - 1]), b = this.node(s.p[k], s.p[k + 1]);
        if (a === b) continue;
        const len = Math.hypot(s.p[k] - s.p[k - 2], s.p[k + 1] - s.p[k - 1]);
        // fwd: travelling a->b follows the polyline direction. s.o: 0 two-way, 1 one-way along, -1 against.
        this.adj[a].push({ to: b, len, street: foot ? si : ~si, fwd: true });
        this.adj[b].push({ to: a, len, street: foot ? si : ~si, fwd: false });
      }
    });
  }
  private node(x: number, z: number) {
    const k = `${Math.round(x * Q)},${Math.round(z * Q)}`;
    let i = this.key.get(k);
    if (i === undefined) {
      i = this.nx.length; this.key.set(k, i); this.nx.push(x); this.nz.push(z); this.adj.push([]);
      const ck = `${Math.floor(x / 50)},${Math.floor(z / 50)}`; const c = this.cellIdx.get(ck) ?? []; c.push(i); this.cellIdx.set(ck, c);
    }
    return i;
  }
  /** turns a car's line keeps off */
  dead: readonly DeadTurn[] = [];
  private isDead(w: number, u: number, v: number): boolean {
    const ux = this.nx[u], uz = this.nz[u], a = Math.hypot(ux - this.nx[w], uz - this.nz[w]) || 1, b = Math.hypot(this.nx[v] - ux, this.nz[v] - uz) || 1;
    return this.dead.some((q) => Math.hypot(q.x - ux, q.z - uz) < 30 && ((ux - this.nx[w]) * q.ix + (uz - this.nz[w]) * q.iz) / a > 0.8 && ((this.nx[v] - ux) * q.ox + (this.nz[v] - uz) * q.oz) / b > 0.8);
  }
  get nodeCount() { return this.nx.length; }

  nearestNode(x: number, z: number, mode: RouteMode): number {
    let best = -1, bd = Infinity;
    for (let r = 0; r < 6 && best < 0; r++) {
      const cx = Math.floor(x / 50), cz = Math.floor(z / 50);
      for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (const n of this.cellIdx.get(`${cx + i},${cz + j}`) ?? []) {
        if (!this.adj[n].some((e) => this.usable(e, mode))) continue;
        const d = Math.hypot(this.nx[n] - x, this.nz[n] - z); if (d < bd) { bd = d; best = n; }
      }
    }
    return best;
  }
  private usable(e: Edge, mode: RouteMode) {
    const si = e.street < 0 ? ~e.street : e.street;
    if (mode === 'foot') return e.street >= 0;
    const o = this.streets[si].o;
    return !o || (o > 0) === e.fwd;
  }

  /** The nearest point on any street this mode may use: its edge a→b, and the point. A corner will not do: a door in the middle of a
   *  block can be nearer to a corner of the next street, and the line then went through the houses (M24: the loft on W 30th, from 31st). */
  nearestPoint(x: number, z: number, mode: RouteMode): { a: number; b: number; street: number; fwd: boolean; x: number; z: number } | null {
    let best: { a: number; b: number; street: number; fwd: boolean; x: number; z: number } | null = null, bd = Infinity;
    for (let a = 0; a < this.nx.length; a++) for (const e of this.adj[a]) {
      if (!this.usable(e, mode)) continue;
      const ax = this.nx[a], az = this.nz[a], dx = this.nx[e.to] - ax, dz = this.nz[e.to] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), px = ax + dx * t, pz = az + dz * t, d = Math.hypot(px - x, pz - z);
      if (d < bd) { bd = d; best = { a, b: e.to, street: e.street < 0 ? ~e.street : e.street, fwd: e.fwd, x: px, z: pz }; }
    }
    return best;
  }

  /** A*: returns the polyline (x,z pairs) and the street index per segment, or null. */
  find(ax: number, az: number, bx: number, bz: number, mode: RouteMode): { pts: number[]; streets: number[]; length: number } | null {
    const s = this.nearestPoint(ax, az, mode), t = this.nearestPoint(bx, bz, mode);
    if (!s || !t) return null;
    const far = (n: number, p: { x: number; z: number }) => Math.hypot(this.nx[n] - p.x, this.nz[n] - p.z);
    const both = (p: { a: number; b: number; street: number; fwd: boolean }) => this.usable({ to: p.a, len: 0, street: /motorway|trunk/.test(this.streets[p.street].c) ? ~p.street : p.street, fwd: !p.fwd }, mode); // may the edge be taken the other way?
    const direct = s.street === t.street && ((s.a === t.a && s.b === t.b) || (s.a === t.b && s.b === t.a)) && (both(s) || far(s.a, s) <= far(s.a, t)) ? Math.hypot(s.x - t.x, s.z - t.z) : Infinity;
    const N = this.nx.length, g = new Float64Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1), via = new Int32Array(N).fill(-1);
    const heap = new MinHeap(), h = (n: number) => far(n, t), start = (n: number) => { const d = far(n, s); if (d < g[n]) { g[n] = d; heap.push(n, d + h(n)); } };
    start(s.b); if (both(s)) start(s.a);
    let end = -1, length = direct; const reach = (n: number) => { if (g[n] + h(n) < length) { length = g[n] + h(n); end = n; } };
    while (heap.size) {
      const u = heap.pop();
      if (g[u] + h(u) >= length) break; // nothing left can be shorter
      if (u === t.a || (u === t.b && both(t))) reach(u);
      for (const e of this.adj[u]) {
        if (!this.usable(e, mode)) continue;
        if (mode === 'car' && this.dead.length && prev[u] >= 0 && this.isDead(prev[u], u, e.to)) continue;
        const ng = g[u] + e.len;
        if (ng < g[e.to]) { g[e.to] = ng; prev[e.to] = u; via[e.to] = e.street < 0 ? ~e.street : e.street; heap.push(e.to, ng + h(e.to)); }
      }
    }
    if (!Number.isFinite(length)) return null;
    const nodes: number[] = [], streets: number[] = [];
    for (let n = end; n >= 0; n = prev[n]) { nodes.push(n); if (prev[n] >= 0) streets.push(via[n]); }
    nodes.reverse(); streets.reverse();
    const pts: number[] = [ax, az, s.x, s.z];
    for (const n of nodes) pts.push(this.nx[n], this.nz[n]);
    pts.push(t.x, t.z, bx, bz);
    const legs = [s.street, ...streets, ...(nodes.length ? [t.street] : [])];
    // a point that falls on a corner makes a leg of no length, whose direction would call a turn that is not there
    for (let i = legs.length - 1; i >= 0 && legs.length > 1; i--) if (Math.hypot(pts[2 * i + 4] - pts[2 * i + 2], pts[2 * i + 5] - pts[2 * i + 3]) < 0.01) { pts.splice(i === legs.length - 1 ? 2 * i + 2 : 2 * i + 4, 2); legs.splice(i, 1); }
    return { pts, streets: legs, length };
  }
}

export interface Turn { atM: number; dir: 'left' | 'right' | 'bear left' | 'bear right'; onto: string; x: number; z: number }

/** Turn call-outs where the route changes street by more than 25°. */
export function turns(route: { pts: number[]; streets: number[] }, streets: StreetRec[]): Turn[] {
  const out: Turn[] = [];
  let along = 0;
  // route.pts = [start, n0, n1, ..., nk, end]; segment i (n_i -> n_{i+1}) has street streets[i]
  for (let i = 1; i < route.streets.length; i++) {
    const p = route.pts;
    const ax = p[2 * i], az = p[2 * i + 1], bx = p[2 * i + 2], bz = p[2 * i + 3], cx = p[2 * i + 4], cz = p[2 * i + 5];
    along += Math.hypot(bx - ax, bz - az);
    const a = streets[route.streets[i - 1]].n, b = streets[route.streets[i]].n;
    if (!b || a === b) continue;
    const h1 = Math.atan2(bz - az, bx - ax), h2 = Math.atan2(cz - bz, cx - bx);
    let d = h2 - h1; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    if (Math.abs(d) < 0.44) continue;
    // world: x east, z south; turning toward +angle (clockwise on screen with z down) is a right turn
    const dir = d > 0 ? (d > 1.1 ? 'right' : 'bear right') : (d < -1.1 ? 'left' : 'bear left');
    if (out.length && out[out.length - 1].onto === b) continue;
    out.push({ atM: Math.round(along), dir, onto: b, x: bx, z: bz });
  }
  return out;
}

/** "Left on Thirty-Fourth" style call-out text (period speech: numbers as words). */
/** which way the route runs from here, as New York says it (the island's grid leans 29 degrees east of north) */
export function wayBack(pts: ArrayLike<number>, x: number, z: number): string {
  let k = 2; while (k < pts.length - 2 && Math.hypot(pts[k] - x, pts[k + 1] - z) < 25) k += 2; const dx = pts[k] - x, dz = pts[k + 1] - z, A = (29 * Math.PI) / 180, up = dx * Math.sin(A) - dz * Math.cos(A), east = dx * Math.cos(A) + dz * Math.sin(A);
  return `Turn round, ${Math.abs(up) > Math.abs(east) ? (up > 0 ? 'uptown' : 'downtown') : east > 0 ? 'east' : 'west'}`;
}
export function callout(t: Turn): string {
  const st = t.onto.match(/^(?:West|East) (\d+)(?:st|nd|rd|th) Street$/);
  const av = t.onto.match(/^(\d+)(?:st|nd|rd|th) Avenue$/);
  const what = st ? numberWord(+st[1]) : av ? `${numberWord(+av[1])} Avenue` : t.onto;
  return `${t.dir[0].toUpperCase()}${t.dir.slice(1)} on ${what}`;
}
const ONES = ['', 'First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth', 'Eleventh', 'Twelfth', 'Thirteenth', 'Fourteenth', 'Fifteenth', 'Sixteenth', 'Seventeenth', 'Eighteenth', 'Nineteenth'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty'];
const TENTH = ['', '', 'Twentieth', 'Thirtieth', 'Fortieth', 'Fiftieth'];
function numberWord(n: number) { if (n < 20) return ONES[n]; const t = Math.floor(n / 10), o = n % 10; return o ? `${TENS[t]}-${ONES[o]}` : TENTH[t]; }

class MinHeap {
  private k: number[] = []; private v: number[] = [];
  get size() { return this.k.length; }
  push(key: number, val: number) {
    const k = this.k, v = this.v; k.push(key); v.push(val); let i = k.length - 1;
    while (i > 0) { const p = (i - 1) >> 1; if (v[p] <= v[i]) break; [k[p], k[i]] = [k[i], k[p]]; [v[p], v[i]] = [v[i], v[p]]; i = p; }
  }
  pop() {
    const k = this.k, v = this.v, top = k[0], lk = k.pop()!, lv = v.pop()!;
    if (k.length) {
      k[0] = lk; v[0] = lv; let i = 0;
      for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < k.length && v[l] < v[m]) m = l; if (r < k.length && v[r] < v[m]) m = r; if (m === i) break; [k[m], k[i]] = [k[i], k[m]]; [v[m], v[i]] = [v[i], v[m]]; i = m; }
    }
    return top;
  }
}

/** Narrative's call-out pool (content/barks/route_calls.json): lines with {street}/{avenue} slots, tagged
 *  by voice. Picks a line that agrees with the turn (direction word and street vs avenue), so a voiced
 *  line can never contradict the call-out the HUD prints. Returns null when no line fits. */
export interface CallLine { context: string; text: string; emotion?: string }
export function voicedCallout(t: Turn, voice: string, pool: CallLine[], seed = 0): string | null {
  const isAve = /Avenue$|^Broadway$/.test(t.onto), dir = t.dir.includes('left') ? 'left' : 'right', other = dir === 'left' ? 'right' : 'left';
  const name = callout(t).replace(/^.*? on /, '');
  const ok = pool.filter((l) => l.context === voice && new RegExp(`\\b${dir}\\b`, 'i').test(l.text) && !new RegExp(`\\b${other}\\b`, 'i').test(l.text)
    && (isAve ? l.text.includes('{avenue}') : l.text.includes('{street}')));
  if (!ok.length) return null;
  return ok[Math.abs(seed) % ok.length].text.replace('{street}', name).replace('{avenue}', name);
}

/** Who speaks the call-outs (narrative's route_calls.json voiceByPassenger): the quest wins (side.baby_cab), then the
 *  companion, then the default fare voice. Driving alone, nobody speaks; the HUD line still shows the turn. */
export function routeVoice(table: Record<string, string>, companion?: string, quest?: string): string | null {
  if (quest && table[quest]) return table[quest];
  if (!companion) return null;
  return table[companion] ?? table.default ?? 'fare';
}

/** Audio's route-voice preload (ENGINE_REQUESTS 25, audio fae39b95): a call waits at most 0.8 s for its voice fragments,
 *  so the first call of a voice whose bank isn't resident fell back to the placeholder. The moment a fare boards (the
 *  voice resolves in a vehicle) or the voice changes, ask once for it to load, before the first turn is called. */
export class RoutePreload {
  private last: string | null = null;
  /** Call every frame with the current route voice (null on foot or driving alone); returns the voice to preload when it
   *  just became (or changed to) a speaking voice, else null. Getting out and back in with the same fare preloads again. */
  tick(voice: string | null): string | null {
    if (voice === this.last) return null;
    this.last = voice;
    return voice;
  }
}
