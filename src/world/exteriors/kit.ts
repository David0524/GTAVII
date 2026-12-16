/**
 * Exteriors geometry kit (pure data, no three.js: runs in the chunk worker once engine's hero-block hook lands).
 *
 * Geometry is authored in a FACE FRAME: s along the wall (m), y up from the building's ground (m), d outward from the
 * wall plane (m, negative = into the wall). A frame maps it to world space. Every vertex carries:
 *   uv     metres (the material's tile size turns it into repeats): walls (s, y), horizontal faces (s, d)
 *   color  a baked grime/occlusion factor (grey, 0..1) the material multiplies into albedo and lamp light
 * Output is one MeshArrays-like buffer per material key, so the slice costs one draw per material, not per piece.
 */

export type MatKey = 'brick' | 'brick_soot' | 'stone' | 'terracotta' | 'slate' | 'glass' | 'sash' | 'iron' | 'shopfront' | 'shopglass' | 'roof' | 'acunit' | 'awning' | 'gate' | 'streak' | 'brick_paint' | 'lettering' | 'limestone' | 'terracotta_buff' | 'limestone_smooth' | 'roadgrime' | 'roadpatch' | 'manhole' | 'clearglass' | 'kiosk' | 'papers' | 'hydrant' | 'mailbox' | 'wire' | 'walkgrime' | 'vault' | 'signs' | 'ghostad' | 'shadow' | 'spikes';
export const MAT_KEYS: MatKey[] = ['brick', 'brick_soot', 'stone', 'terracotta', 'slate', 'glass', 'sash', 'iron', 'shopfront', 'shopglass', 'roof', 'acunit', 'awning', 'gate', 'streak', 'brick_paint', 'lettering', 'limestone', 'terracotta_buff', 'limestone_smooth', 'roadgrime', 'roadpatch', 'manhole', 'clearglass', 'kiosk', 'papers', 'hydrant', 'mailbox', 'wire', 'walkgrime', 'vault', 'signs', 'ghostad', 'shadow', 'spikes'];

export interface Arrays { position: Float32Array; normal: Float32Array; uv: Float32Array; color: Float32Array; index: Uint32Array }

class Buf {
  p: number[] = []; n: number[] = []; uv: number[] = []; c: number[] = []; idx: number[] = [];
  get vc() { return this.p.length / 3; }
  finish(): Arrays { return { position: new Float32Array(this.p), normal: new Float32Array(this.n), uv: new Float32Array(this.uv), color: new Float32Array(this.c), index: new Uint32Array(this.idx) }; }
}

export interface Frame { ox: number; oy: number; oz: number; tx: number; tz: number; nx: number; nz: number }
/** A face frame from a wall's start point (x, z), its direction along the wall and the outward normal (both unit, XZ). */
export const frame = (ox: number, oy: number, oz: number, tx: number, tz: number, nx: number, nz: number): Frame => ({ ox, oy, oz, tx, tz, nx, nz });

type V3 = [number, number, number];

export class Kit {
  private bufs = new Map<MatKey, Buf>();
  /** the current grime factor (vertex colour) and the face frame */
  grime = 1;
  /** overrides for the next polys: an RGB vertex colour (glass: packed lit/seed, half width, blind) and a uv mapper */
  rgb: [number, number, number] | null = null;
  uvMap: ((s: number, y: number, d: number) => [number, number]) | null = null;
  /** building-scale soot: a factor by local height multiplied into the grime of every non-rgb vertex (reads at 20–30 m) */
  heightGrime: ((y: number) => number) | null = null;
  f: Frame = frame(0, 0, 0, 1, 0, 0, 1);
  private buf(m: MatKey) { let b = this.bufs.get(m); if (!b) this.bufs.set(m, (b = new Buf())); return b; }
  /** local (s, y, d) → world */
  w(s: number, y: number, d: number): V3 { const f = this.f; return [f.ox + f.tx * s + f.nx * d, f.oy + y, f.oz + f.tz * s + f.nz * d]; }
  /** local direction (ds, dy, dd) → world */
  wd(ds: number, dy: number, dd: number): V3 { const f = this.f; return [f.tx * ds + f.nx * dd, dy, f.tz * ds + f.nz * dd]; }

  /** A planar polygon (fan, convex) in local coords with one local normal; uv picked by the normal's dominant axis. */
  poly(m: MatKey, pts: V3[], nl: V3, grime: number[] | number = this.grime) {
    const b = this.buf(m), v0 = b.vc, nw = this.wd(nl[0], nl[1], nl[2]);
    const ay = Math.abs(nl[1]), as = Math.abs(nl[0]);
    pts.forEach(([s, y, d], k) => {
      const p = this.w(s, y, d); b.p.push(...p); b.n.push(...nw);
      // uv in metres: walls facing out (s, y); side faces (d, y); top/bottom (s, d)
      if (this.uvMap) b.uv.push(...this.uvMap(s, y, d)); else if (ay > 0.7) b.uv.push(s, d); else if (as > 0.7) b.uv.push(d, y); else b.uv.push(s, y);
      if (this.rgb) b.c.push(...this.rgb); else { const g = (typeof grime === 'number' ? grime : grime[k]) * (this.heightGrime ? this.heightGrime(y) : 1); b.c.push(g, g, g); }
    });
    for (let k = 1; k + 1 < pts.length; k++) b.idx.push(v0, v0 + k, v0 + k + 1);
  }
  /** Quad on the wall plane (facing out) at depth d, s0..s1 × y0..y1; optional grime per corner [bl, br, tr, tl]. */
  wall(m: MatKey, s0: number, s1: number, y0: number, y1: number, d = 0, g?: number[]) {
    if (s1 - s0 < 1e-4 || y1 - y0 < 1e-4) return;
    this.poly(m, [[s0, y0, d], [s1, y0, d], [s1, y1, d], [s0, y1, d]], [0, 0, 1], g ?? this.grime);
  }
  /** Axis-aligned box in the face frame; `skip` names faces to leave out ('back' against the wall, 'bottom', ...). */
  box(m: MatKey, s0: number, s1: number, y0: number, y1: number, d0: number, d1: number, skip: string[] = ['back'], gTop = this.grime, gBot = this.grime) {
    const has = (k: string) => !skip.includes(k);
    const G = (y: number) => (y > (y0 + y1) / 2 ? gTop : gBot);
    const face = (pts: V3[], n: V3) => this.poly(m, pts, n, pts.map((p) => G(p[1])));
    if (has('front')) face([[s0, y0, d1], [s1, y0, d1], [s1, y1, d1], [s0, y1, d1]], [0, 0, 1]);
    if (has('back')) face([[s1, y0, d0], [s0, y0, d0], [s0, y1, d0], [s1, y1, d0]], [0, 0, -1]);
    if (has('top')) face([[s0, y1, d1], [s1, y1, d1], [s1, y1, d0], [s0, y1, d0]], [0, 1, 0]);
    if (has('bottom')) face([[s0, y0, d0], [s1, y0, d0], [s1, y0, d1], [s0, y0, d1]], [0, -1, 0]);
    if (has('left')) face([[s0, y0, d0], [s0, y0, d1], [s0, y1, d1], [s0, y1, d0]], [-1, 0, 0]);
    if (has('right')) face([[s1, y0, d1], [s1, y0, d0], [s1, y1, d0], [s1, y1, d1]], [1, 0, 0]);
  }
  /** A thin bar between two local points (square section `t`): railings, balusters, stringers, ladder rails. */
  bar(m: MatKey, a: V3, b: V3, t: number) {
    const dir: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...dir);
    if (L < 1e-4) return;
    const u: V3 = [dir[0] / L, dir[1] / L, dir[2] / L];
    // two perpendiculars
    const ref: V3 = Math.abs(u[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const cr = (x: V3, y: V3): V3 => [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
    const nrm = (x: V3): V3 => { const l = Math.hypot(...x); return [x[0] / l, x[1] / l, x[2] / l]; };
    const p = nrm(cr(u, ref)), q = cr(u, p), h = t / 2;
    const corner = (o: V3, i: number): V3 => { const sp = i & 1 ? h : -h, sq = i & 2 ? h : -h; return [o[0] + p[0] * sp + q[0] * sq, o[1] + p[1] * sp + q[1] * sq, o[2] + p[2] * sp + q[2] * sq]; };
    const ring = [0, 1, 3, 2]; // around the section
    for (let k = 0; k < 4; k++) {
      const i0 = ring[k], i1 = ring[(k + 1) % 4];
      const A0 = corner(a, i0), A1 = corner(a, i1), B1 = corner(b, i1), B0 = corner(b, i0);
      const mid: V3 = [(A0[0] + A1[0]) / 2 - a[0], (A0[1] + A1[1]) / 2 - a[1], (A0[2] + A1[2]) / 2 - a[2]];
      this.poly(m, [A0, A1, B1, B0], nrm(mid));
    }
  }
  /** Quad strip between two polylines of equal length (arches, sloped roofs); normal per quad from the geometry. */
  strip(m: MatKey, a: V3[], b: V3[], flip = false) {
    for (let k = 0; k + 1 < a.length; k++) {
      const q: V3[] = flip ? [a[k], b[k], b[k + 1], a[k + 1]] : [a[k], a[k + 1], b[k + 1], b[k]];
      const e1: V3 = [q[1][0] - q[0][0], q[1][1] - q[0][1], q[1][2] - q[0][2]], e2: V3 = [q[3][0] - q[0][0], q[3][1] - q[0][1], q[3][2] - q[0][2]];
      let n: V3 = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
      const l = Math.hypot(...n); if (l < 1e-9) continue; n = [n[0] / l, n[1] / l, n[2] / l];
      this.poly(m, q, n);
    }
  }
  /** Vertical cylinder (or frustum r0→r1) in the face frame, centre (s, d), y0..y1; caps optional. uv: (angle·r, y). */
  cyl(m: MatKey, cs: number, cd: number, y0: number, y1: number, r0: number, r1 = r0, seg = 12, caps: [boolean, boolean] = [false, true]) {
    const ring = (y: number, r: number) => Array.from({ length: seg + 1 }, (_, i) => { const a = (i / seg) * Math.PI * 2; return [cs + Math.cos(a) * r, y, cd + Math.sin(a) * r] as V3; });
    const A = ring(y0, r0), B = ring(y1, r1);
    // walls: normal from geometry (strip), outward with this winding
    this.strip(m, A, B, true);
    if (caps[1]) this.poly(m, B.slice(0, seg).reverse(), [0, 1, 0]);
    if (caps[0]) this.poly(m, A.slice(0, seg), [0, -1, 0]);
  }
  /** Polygons in WORLD space (roofs that span faces): pts are world [x, y, z], normal world. */
  worldPoly(m: MatKey, pts: V3[], n: V3) {
    const b = this.buf(m), v0 = b.vc;
    for (const p of pts) { b.p.push(...p); b.n.push(...n); b.uv.push(p[0], p[2]); if (this.rgb) b.c.push(...this.rgb); else b.c.push(this.grime, this.grime, this.grime); }
    for (let k = 1; k + 1 < pts.length; k++) b.idx.push(v0, v0 + k, v0 + k + 1);
  }
  finish(): Partial<Record<MatKey, Arrays>> {
    const out: Partial<Record<MatKey, Arrays>> = {};
    for (const [k, b] of this.bufs) if (b.idx.length) out[k] = b.finish();
    return out;
  }
  stats() { let tris = 0, verts = 0; for (const b of this.bufs.values()) { tris += b.idx.length / 3; verts += b.vc; } return { tris, verts, materials: this.bufs.size }; }
}
