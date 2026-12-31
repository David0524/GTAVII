import type { V3 } from '../core/vec';

/** What a floor needs of the world: a ray that leaves the player's own body out. */
export type FloorRay = (o: V3, d: V3, max: number) => unknown | null;
type P2 = [number, number];
interface Cell { i: number; j: number; y: number; way: number; from: number }

/**
 * The floor of a public room, as far as one can walk from a step inside its street door: half-meter squares with room for a body, found by
 * rays a few squares at a time (a bar of 20 x 8 m is some 600 of them: all at once was a hitch). Officers go about a room on it, round the pool
 * table and along the bar, and never through a wall or a counter (playtest B42: before this they knew one straight line from the door).
 */
export class RoomFloor {
  static readonly N = 0.5;
  readonly cells: Cell[] = [];
  private readonly at = new Map<string, number>();
  private next = 0;
  constructor(private readonly ray: FloorRay, readonly start: V3, /** which way the room lies from the street door: the floor ends at the door (it ran out over the sidewalk) */ private readonly into: P2 = [0, 0], private readonly reach = 24, private readonly max = 1600) { this.add(0, 0, start[1], 0, -1); }
  get done() { return this.next >= this.cells.length || this.cells.length >= this.max; }
  private add(i: number, j: number, y: number, way: number, from: number) { this.at.set(`${i},${j}`, this.cells.length); this.cells.push({ i, j, y, way, from }); }
  private xz(c: Cell): P2 { return [this.start[0] + c.i * RoomFloor.N, this.start[2] + c.j * RoomFloor.N]; }
  /** room for a body there, on a floor about as high as `y` (a stair, not a sofa): that floor's height */
  private room(x: number, y: number, z: number): number | null {
    const down = this.ray([x, y + 1, z], [0, -1, 0], 1.34) as { t: number } | null; if (!down || down.t < 0.66) return null; const f = y + 1 - down.t;
    for (const h of [0.5, 1.2]) for (let k = 0; k < 8; k++) if (this.ray([x, f + h, z], [Math.sin((k * Math.PI) / 4), 0, Math.cos((k * Math.PI) / 4)], 0.28)) return null;
    return f;
  }
  /** look at `n` more squares */
  grow(n: number) {
    const N = RoomFloor.N;
    for (; n > 0 && !this.done; n--) {
      const k = this.next++, c = this.cells[k], [x, z] = this.xz(c);
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const i = c.i + a, j = c.j + b; if (this.at.has(`${i},${j}`) || Math.hypot(i, j) * N > this.reach || i * N * this.into[0] + j * N * this.into[1] < -0.3) continue;
        if ([0.5, 1.2].some((h) => this.ray([x, c.y + h, z], [a, 0, b], N))) continue; // (from another side perhaps)
        const y = this.room(x + a * N, c.y, z + b * N); if (y !== null) this.add(i, j, y, c.way + N, k);
      }
    }
  }
  /** the square nearest to a point (within `r` m), or -1 */
  nearest(x: number, z: number, r = 1.6): number {
    let best = -1, bd = r * r; this.cells.forEach((c, k) => { const q = this.xz(c), d = (q[0] - x) ** 2 + (q[1] - z) ** 2; if (d < bd) { bd = d; best = k; } }); return best;
  }
  y(x: number, z: number): number | null { const k = this.nearest(x, z, 1); return k < 0 ? null : this.cells[k].y; }
  /** every square on the straight line between two points is floor */
  private straight(a: P2, b: P2) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 0.2), N = RoomFloor.N;
    for (let k = 1; k < n; k++) { const x = a[0] + ((b[0] - a[0]) * k) / n, z = a[1] + ((b[1] - a[1]) * k) / n; if (!this.at.has(`${Math.round((x - this.start[0]) / N)},${Math.round((z - this.start[2]) / N)}`)) return false; }
    return true;
  }
  /** the way from one point to another over the floor, corners only; null when there is none */
  path(from: P2, to: P2, near = 1.6): P2[] | null {
    const a = this.nearest(from[0], from[1], 3), b = this.nearest(to[0], to[1], near); if (a < 0 || b < 0) return null;
    const back = new Map<number, number>([[b, -1]]), q = [b];
    for (let n = 0; n < q.length && !back.has(a); n++) { const c = this.cells[q[n]]; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = this.at.get(`${c.i + i},${c.j + j}`); if (k !== undefined && !back.has(k)) { back.set(k, q[n]); q.push(k); } } }
    if (!back.has(a)) return null;
    const all: P2[] = []; for (let k = a; k >= 0; k = back.get(k)!) all.push(this.xz(this.cells[k]));
    const out: P2[] = []; let here = from, n = 0;
    while (n < all.length) { let m = all.length - 1; while (m > n && !this.straight(here, all[m])) m--; out.push(all[m]); here = all[m]; n = m + 1; }
    return out;
  }
  /** where he goes to look a room over: its far end, and whatever is far from both that and the door; the nearer first */
  spots(n = 2): P2[] {
    const out: P2[] = [], have: P2[] = [[this.start[0], this.start[2]]];
    for (let k = 0; k < n; k++) { let best: P2 | null = null, bd = 3.5; for (const c of this.cells) { const q = this.xz(c), d = Math.min(...have.map((h) => Math.hypot(h[0] - q[0], h[1] - q[1]))); if (d > bd) { bd = d; best = q; } } if (!best) break; out.push(best); have.push(best); }
    const way = (p: P2) => this.cells[this.nearest(p[0], p[1])]?.way ?? 0; return out.sort((a, b) => way(a) - way(b));
  }
}
