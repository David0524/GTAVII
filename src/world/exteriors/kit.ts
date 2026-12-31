/**
 * Exteriors geometry kit (pure data, no three.js: runs in the chunk worker once engine's hero-block hook lands).
 *
 * Geometry is authored in a FACE FRAME: s along the wall (m), y up from the building's ground (m), d outward from the
 * wall plane (m, negative = into the wall). A frame maps it to world space. Every vertex carries:
 *   uv     metres (the material's tile size turns it into repeats): walls (s, y), horizontal faces (s, d)
 *   color  a baked grime/occlusion factor (grey, 0..1) the material multiplies into albedo and lamp light
 * Output is one MeshArrays-like buffer per material key, so the slice costs one draw per material, not per piece.
 */

export type MatKey = 'brick' | 'brick_soot' | 'stone' | 'terracotta' | 'slate' | 'glass' | 'sash' | 'bronze' | 'iron' | 'shopfront' | 'shopglass' | 'roof' | 'acunit' | 'awning' | 'gate' | 'streak' | 'brick_paint' | 'lettering' | 'limestone' | 'terracotta_buff' | 'limestone_smooth' | 'marble' | 'esbstone' | 'nickel' | 'polish' | 'redglass' | 'stained' | 'roadgrime' | 'roadpatch' | 'manhole' | 'clearglass' | 'kiosk' | 'papers' | 'hydrant' | 'mailbox' | 'wire' | 'walkgrime' | 'vault' | 'signs' | 'ghostad' | 'clockhand' | 'farwall' | 'relief' | 'shadowiron' | 'shadow' | 'spikes' | 'paint' | 'propsigns' | 'upperletters' | 'fascia' | 'neon' | 'globe' | 'hoopcard' | 'winsigns' | 'spill' | 'well' | 'woodpaint' | 'pavespill' | 'bag' | 'nosing' | 'roofkit' | 'rail' | 'halo' | 'subwaygraf' | 'brownstone' | 'storysign';
export const MAT_KEYS: MatKey[] = ['brick', 'brick_soot', 'stone', 'terracotta', 'slate', 'glass', 'sash', 'bronze', 'iron', 'shopfront', 'shopglass', 'roof', 'acunit', 'awning', 'gate', 'streak', 'brick_paint', 'lettering', 'limestone', 'terracotta_buff', 'limestone_smooth', 'marble', 'esbstone', 'nickel', 'polish', 'redglass', 'stained', 'roadgrime', 'roadpatch', 'manhole', 'clearglass', 'kiosk', 'papers', 'hydrant', 'mailbox', 'wire', 'walkgrime', 'vault', 'signs', 'ghostad', 'clockhand', 'farwall', 'relief', 'shadowiron', 'shadow', 'spikes', 'paint', 'propsigns', 'upperletters', 'fascia', 'neon', 'globe', 'hoopcard', 'winsigns', 'spill', 'well', 'woodpaint', 'pavespill', 'bag', 'nosing', 'roofkit', 'rail', 'halo', 'subwaygraf', 'brownstone', 'storysign'];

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

/** Painted metal's uv says where a piece ends, for its chips (nodes.ts 'paint'): metres from the quad's middle + 16 x its half size in steps of 5 cm, along
 *  and up. 0 = no edge known that way: a facet of something round has none beside it, a wall of paint is too wide to matter */
function paintEdges(pts: V3[], curved: boolean): [number, number][] {
  if (pts.length !== 4) return pts.map(() => [0, 0]);
  const len = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), W = len(pts[0], pts[1]) / 2, H = len(pts[0], pts[3]) / 2, up = pts[3][1] < pts[0][1] ? -1 : 1;
  const enc = (sg: number, half: number, off: boolean) => (off || half > 5 ? 0 : sg * half + 16 * Math.max(1, Math.round(half / 0.05)));
  return pts.map((_, k) => [enc(k === 0 || k === 3 ? -1 : 1, W, curved && W < H), enc((k < 2 ? -1 : 1) * up, H, curved && H <= W)]);
}

export class Kit {
  private bufs = new Map<MatKey, Buf>();
  /** the current grime factor (vertex colour) and the face frame */
  grime = 1;
  /** overrides for the next polys: an RGB vertex colour (glass: packed lit/seed, half width, blind) and a uv mapper */
  rgb: [number, number, number] | null = null;
  uvMap: ((s: number, y: number, d: number) => [number, number]) | null = null;
  /** inside a room behind glass: the share of the street's daylight that gets to a depth `d` (no ceiling or side wall shades it otherwise). `lit` hands it to lamp glass
   *  (nodes.ts 'globe', uv.y 11000: by day only, what glows after dusk stays) and bakes it into plain colors */
  day: ((d: number) => number) | null = null;
  /** a paint colour multiplied by the grime factor (the 'paint' material: one draw for every painted prop colour) */
  col: [number, number, number] | null = null;
  /** per-building colour multipliers by material (painted brick, shopfront enamel, trim): vertex colour, so no new material,
   *  program or texture */
  tint: Partial<Record<MatKey, [number, number, number]>> | null = null;
  /** building-scale soot: a factor by local height multiplied into the grime of every non-rgb vertex (reads at 20–30 m) */
  heightGrime: ((y: number) => number) | null = null;
  f: Frame = frame(0, 0, 0, 1, 0, 0, 1);
  /** Clear the per-poly overrides (rgb, uvMap, col) and reset grime: call at every face / storey / prop boundary so a
   *  missed reset can't leak packed glass colours or uv mappers onto the next piece (the prow bug, c31431dd). */
  resetState(grime = 1) { this.rgb = null; this.uvMap = null; this.col = null; this.grime = grime; }
  /** a material's raw buffers, for a builder with its own smooth surfaces */
  buf(m: MatKey) { let b = this.bufs.get(m); if (!b) this.bufs.set(m, (b = new Buf())); return b; }
  /** local (s, y, d) → world */
  w(s: number, y: number, d: number): V3 { const f = this.f; return [f.ox + f.tx * s + f.nx * d, f.oy + y, f.oz + f.tz * s + f.nz * d]; }
  /** local direction (ds, dy, dd) → world */
  wd(ds: number, dy: number, dd: number): V3 { const f = this.f; return [f.tx * ds + f.nx * dd, dy, f.tz * ds + f.nz * dd]; }

  /** A planar polygon with its own normal and finished color at every corner (show windows: the light is baked in). */
  lit(m: MatKey, pts: V3[], nl: V3[], colors: V3[], uv?: [number, number][]) {
    if (this.day && (m === 'globe' || m === 'roofkit')) { const f = pts.map((p) => this.day!(p[2])); if (m === 'globe') uv ??= f.map((q): [number, number] => [q, 11000.5]); else colors = colors.map((c, k): V3 => [c[0] * f[k], c[1] * f[k], c[2] * f[k]]); }
    const b = this.buf(m), v0 = b.vc;
    pts.forEach(([s, y, d], k) => { b.p.push(...this.w(s, y, d)); b.n.push(...this.wd(...nl[k])); if (uv) b.uv.push(...uv[k]); else b.uv.push(s, y); b.c.push(...colors[k]); });
    for (let k = 1; k + 1 < pts.length; k++) b.idx.push(v0, v0 + k, v0 + k + 1);
  }

  /** A planar polygon (fan, convex) in local coords with one local normal; uv picked by the normal's dominant axis. */
  poly(m: MatKey, pts: V3[], nl: V3, grime: number[] | number = this.grime, curved = false) {
    const pe = m === 'paint' && !this.uvMap ? paintEdges(pts, curved) : null;
    const b = this.buf(m), v0 = b.vc, nw = this.wd(nl[0], nl[1], nl[2]);
    const ay = Math.abs(nl[1]), as = Math.abs(nl[0]);
    pts.forEach(([s, y, d], k) => {
      const p = this.w(s, y, d); b.p.push(...p); b.n.push(...nw);
      // uv in metres: walls facing out (s, y); side faces (d, y); top/bottom (s, d)
      if (pe) b.uv.push(...pe[k]); else if (this.uvMap) b.uv.push(...this.uvMap(s, y, d)); else if (ay > 0.7) b.uv.push(s, d); else if (as > 0.7) b.uv.push(d, y); else b.uv.push(s, y);
      if (this.rgb) b.c.push(...this.rgb); else { const g = (typeof grime === 'number' ? grime : grime[k]) * (this.heightGrime ? this.heightGrime(y) : 1); const c = this.col ?? this.tint?.[m] ?? [1, 1, 1]; b.c.push(c[0] * g, c[1] * g, c[2] * g); }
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
      if (Math.hypot(...n) < 1e-9) { // the quad's first corner is pinched (an arc meeting its springing line): take the normal at the far side
        const f1: V3 = [q[2][0] - q[1][0], q[2][1] - q[1][1], q[2][2] - q[1][2]], f2: V3 = [q[3][0] - q[1][0], q[3][1] - q[1][1], q[3][2] - q[1][2]];
        n = [f1[1] * f2[2] - f1[2] * f2[1], f1[2] * f2[0] - f1[0] * f2[2], f1[0] * f2[1] - f1[1] * f2[0]];
      }
      const l = Math.hypot(...n); if (l < 1e-9) continue; n = [n[0] / l, n[1] / l, n[2] / l];
      this.poly(m, q, n, this.grime, true);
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
  /** a closed soft shape: P(u, v) goes once round (u 0..1) from the foot (v 0) to the top (v 1); smooth normals from its neighbors (streets: garbage bags) */
  skin(m: MatKey, P: (u: number, v: number) => V3, seg: number, rows: number) {
    const b = this.buf(m), v0 = b.vc, e = 0.01, c = this.col ?? this.tint?.[m] ?? [1, 1, 1];
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= seg; i++) {
      // at a closed end the round has no width: its normal is taken a little way in
      const u = i / seg, v = j / rows, p = P(u, v), q = Math.min(0.96, Math.max(0.02, v)), a = P(u - e, q), a1 = P(u + e, q), d = P(u, q - e), d1 = P(u, q + e), U: V3 = [a1[0] - a[0], a1[1] - a[1], a1[2] - a[2]], V: V3 = [d1[0] - d[0], d1[1] - d[1], d1[2] - d[2]];
      const n: V3 = [V[1] * U[2] - V[2] * U[1], V[2] * U[0] - V[0] * U[2], V[0] * U[1] - V[1] * U[0]], l = Math.hypot(...n) || 1;
      b.p.push(...this.w(p[0], p[1], p[2])); b.n.push(...this.wd(n[0] / l, n[1] / l, n[2] / l)); b.uv.push(...(this.uvMap ? this.uvMap(p[0], p[1], p[2]) : [u, v])); const g = this.grime * (this.heightGrime ? this.heightGrime(p[1]) : 1); b.c.push(c[0] * g, c[1] * g, c[2] * g);
    }
    for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) { const o = v0 + j * (seg + 1) + i, q = o + seg + 1; b.idx.push(o, q, q + 1, o, q + 1, o + 1); }
  }
  /** Surface of revolution with SMOOTH normals (cast iron and turned metal: hydrants, meter posts, lamp globes, nozzles).
   *  `o` the axis origin in local coords, `ax` the unit axis (local), `prof` [radius, distance along the axis] from the
   *  base; consecutive equal-t entries make a flat shoulder. Caps close the ends when their radius > 0. uv: (angle·r, t). */
  lathe(m: MatKey, o: V3, ax: V3, prof: [number, number][], seg = 16, caps: [boolean, boolean] = [false, true]) {
    const ref: V3 = Math.abs(ax[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const cr = (x: V3, y: V3): V3 => [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
    let p = cr(ax, ref); const lp = Math.hypot(...p); p = [p[0] / lp, p[1] / lp, p[2] / lp]; const q = cr(ax, p);
    const b = this.buf(m);
    const at = (r: number, t: number, a: number): V3 => { const c = Math.cos(a) * r, s = Math.sin(a) * r; return [o[0] + ax[0] * t + p[0] * c + q[0] * s, o[1] + ax[1] * t + p[1] * c + q[1] * s, o[2] + ax[2] * t + p[2] * c + q[2] * s]; };
    const push = (lp3: V3, ln: V3, u: number, v: number, y: number) => {
      b.p.push(...this.w(lp3[0], lp3[1], lp3[2])); const nw = this.wd(ln[0], ln[1], ln[2]); b.n.push(...nw); b.uv.push(u, v);
      if (this.rgb) b.c.push(...this.rgb); else { const g = this.grime * (this.heightGrime ? this.heightGrime(y) : 1), c = this.col ?? this.tint?.[m] ?? [1, 1, 1]; b.c.push(c[0] * g, c[1] * g, c[2] * g); }
    };
    for (let k = 0; k + 1 < prof.length; k++) {
      const [r0, t0] = prof[k], [r1, t1] = prof[k + 1];
      if (r0 < 1e-5 && r1 < 1e-5) continue;
      // the section's normal in (radial, axial): perpendicular to the profile segment, pointing out
      const dr = r1 - r0, dt = t1 - t0, L = Math.hypot(dr, dt); if (L < 1e-6) continue;
      const nr = dt / L, nt = -dr / L;
      const v0 = b.vc;
      for (let i = 0; i <= seg; i++) {
        const a = (i / seg) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
        const n: V3 = [ax[0] * nt + (p[0] * c + q[0] * s) * nr, ax[1] * nt + (p[1] * c + q[1] * s) * nr, ax[2] * nt + (p[2] * c + q[2] * s) * nr];
        const A = at(r0, t0, a), B = at(r1, t1, a);
        push(A, n, a * Math.max(r0, 0.02), t0, A[1]); push(B, n, a * Math.max(r1, 0.02), t1, B[1]);
      }
      for (let i = 0; i < seg; i++) { const a0 = v0 + i * 2, a1 = a0 + 2; b.idx.push(a0, a1, a1 + 1, a0, a1 + 1, a0 + 1); }
    }
    const cap = (r: number, t: number, sgn: number) => {
      if (r < 1e-5) return; const v0 = b.vc, n: V3 = [ax[0] * sgn, ax[1] * sgn, ax[2] * sgn];
      for (let i = 0; i < seg; i++) { const a = (i / seg) * Math.PI * 2, P = at(r, t, a); push(P, n, Math.cos(a) * r, Math.sin(a) * r, P[1]); }
      for (let i = 1; i + 1 < seg; i++) { if (sgn > 0) b.idx.push(v0, v0 + i, v0 + i + 1); else b.idx.push(v0, v0 + i + 1, v0 + i); }
    };
    if (caps[0]) cap(prof[0][0], prof[0][1], -1);
    if (caps[1]) cap(prof[prof.length - 1][0], prof[prof.length - 1][1], 1);
  }
  /** Polygons in WORLD space (roofs that span faces): pts are world [x, y, z], normal world. */
  worldPoly(m: MatKey, pts: V3[], n: V3) {
    const b = this.buf(m), v0 = b.vc;
    for (const p of pts) { b.p.push(...p); b.n.push(...n); b.uv.push(p[0], p[2]); if (this.rgb) b.c.push(...this.rgb); else b.c.push(this.grime, this.grime, this.grime); }
    for (let k = 1; k + 1 < pts.length; k++) b.idx.push(v0, v0 + k, v0 + k + 1);
  }
  /** a flat roof piece of the far version (world x, y, z), no windows */
  farRoof(pts: V3[], c: V3) { this.rgb = c; const b = this.buf('farwall'), v0 = b.vc; for (const p of pts) { b.p.push(...p); b.n.push(0, 1, 0); b.uv.push(0, -5); b.c.push(...c); } b.idx.push(v0, v0 + 1, v0 + 2); this.rgb = null; }
  finish(): Partial<Record<MatKey, Arrays>> {
    const out: Partial<Record<MatKey, Arrays>> = {};
    for (const [k, b] of this.bufs) if (b.idx.length) out[k] = b.finish();
    return out;
  }
  stats() { let tris = 0, verts = 0; for (const b of this.bufs.values()) { tris += b.idx.length / 3; verts += b.vc; } return { tris, verts, materials: this.bufs.size }; }
}
