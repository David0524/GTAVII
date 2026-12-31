/**
 * Grows a head of hair on a measured scalp (scalp.ts): a scalp tone under the hair, layers of strand cards that start at
 * this head's own hairline and follow a comb direction over the skull, fine short hairs along the edge, a few flyaways.
 * A style (styles.ts) is a comb field and a list of layers. Same input, same hair. Pure data (no three.js).
 * `detail` 1 is the close-up; fewer, wider cards with fewer segments below that, so every distance is the same haircut.
 */
import { Scalp, type V3, type Hairline, sub, dot, cross, norm, mad, clamp, smooth, lerp } from './scalp';

/** a parting: from the front hairline back to the crown, `x` sideways (-1..1, + his left) on the unit skull */
export interface Part { x: number; back: number }
/** the nearest point of a parting, and how far off it a spot is, mm (signed: + on the broad side) */
export function toPart(d: V3, p: Part): { q: V3; mm: number; along: number } {
  const z = clamp(d[2], p.back, 0.86), x = p.x * (1 + 0.05 * Math.sin(z * 5 + 1) + 0.02 * Math.sin(z * 13 + 2) + 0.012 * Math.sin(z * 31)), y = Math.sqrt(Math.max(0.05, 1 - x * x - z * z)), q = norm([x, y, z]), a = Math.acos(clamp(dot(q, d), -1, 1)) * 88;
  return { q, mm: a * (d[0] < q[0] === p.x > 0 ? 1 : -1), along: clamp((d[2] - p.back) / 0.12) };
}
export interface Spot { d: V3; /** mm inside the hairline */ inside: number; /** degrees from the front */ az: number; /** mm above the eyes */ up: number; /** 0..1 */ rnd: number }
export interface Layer {
  n: number; /** atlas tiles (0-15) */ tiles: number[]; /** mm */ len: [number, number]; w: [number, number]; /** height over the skin, mm */ h: [number, number];
  segs?: number; /** share of roots kept at a spot, 0..1 */ where?: (s: Spot) => number;
  /** direction jitter, radians */ jit?: number; /** how far past the hairline a card may lie, mm */ past?: number;
  /** 0 lies along the scalp .. 1 stands straight out (coils) */ stand?: number;
  /** a curl round the card's own path: radius and pitch, mm */ ring?: { r: [number, number]; pitch: [number, number] };
  /** a side-to-side wave: amplitude and wavelength, mm, neighbours in step */ wave?: { a: number; l: number };
  /** 0 deep in the hair .. 1 its surface: shading */ depth?: [number, number]; /** tips drop toward the head, 0..1 */ tuck?: number; /** lies over the ear */ over?: boolean;
  /** roots sit this far off the scalp, mm (times `vol`): the inside of a big round shape is filled layer by layer */ base?: [number, number];
  /** below this height over the eyes (mm) it hangs free, straight down, clear of the neck */ hang?: number;
  /** roots spread this far (mm) outside the hairline */ edge?: number;
  /** kept however far away the detail drops */ core?: boolean;
  /** fine single hairs (the hairline): part cover instead of a cut-out edge */ soft?: boolean; /** half as strong: the haze */ faint?: boolean; /** thins toward the edge: lighter hairs nearer the skin */ rim?: boolean; /** patches of clipped hair in the skin (beard.ts stubble), `depth` their strength */ shade?: boolean;
}
export interface Style {
  line: Hairline; /** raises (+) or lowers the whole front, mm */ front?: number;
  /** comb direction at a spot (any vector: it is laid onto the scalp) */ flow: (s: Spot, sc: Scalp) => V3;
  /** where the haircut's own edge is, mm inside it, if not the hairline (a bald crown's rim) */ bound?: (s: Spot) => number;
  /** height multiplier over the head */ vol?: (s: Spot) => number; /** length multiplier */ len?: (s: Spot) => number;
  /** scalp tone's cover, 0..1 */ cap: (s: Spot) => number; capH?: number; /** a big round shape: the tone stands this high inside it, mm times `vol`, so no sky shows through */ capUp?: number; /** the tone starts and is full this far inside the edge, mm */ tone?: [number, number];
  /** pulled together at a tie: a knot (radius `r`, mm) or a tail (`len`, mm); comb the layers toward it (styles.ts `toTie`) */ gather?: { d: V3; kind: 'bun' | 'tail'; r: number; len?: number };
  /** cornrows: braids lying on the scalp from the front hairline to the nape. Degrees from row to row, a braid's width and height and the length of one crossing, mm */ rows?: { gap: number; w: number; h: number; pitch: number };
  /** a set: the whole surface rises and falls in waves `l` mm apart and `a` high, counted from `from`, every lock in step */ roll?: { a: number; l: number; from: V3 };
  part?: Part; layers: Layer[]; /** 0 dry .. 1 pomade */ shine: number; /** 0 straight .. 1 tight coil: the highlight breaks up */ coil: number; /** how far the tips may trail the head, mm */ sway?: number;
}
export interface Groom {
  position: Float32Array; normal: Float32Array; tangent: Float32Array; uv: Float32Array;
  /** root-to-tip (cap: cover), depth 0..1, card random, 1 = scalp tone */ hA: Float32Array; index: Uint32Array; vertexCount: number;
}

/** away from the nearest of these directions, over the skull */
export const away = (d: V3, src: V3[]): V3 => { let s = src[0], b = -2; for (const q of src) { const k = dot(q, d); if (k > b) { b = k; s = q; } } return norm(sub([d[0] * b, d[1] * b, d[2] * b], s)); };
/** smooth value noise on a direction, -1..1 */
export function field(d: V3, f: number, k: number): number {
  const p = [d[0] * f + k * 17.3, d[1] * f + k * 5.1, d[2] * f - k * 9.7], i = p.map(Math.floor), q = p.map((x, a) => { const t = x - i[a]; return t * t * (3 - 2 * t); });
  const h = (x: number, y: number, z: number) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647) ^ Math.imul(k | 0, 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 2147483648 - 1; };
  let v = 0; for (let a = 0; a < 8; a++) { const x = a & 1, y = (a >> 1) & 1, z = a >> 2; v += h(i[0] + x, i[1] + y, i[2] + z) * (x ? q[0] : 1 - q[0]) * (y ? q[1] : 1 - q[1]) * (z ? q[2] : 1 - q[2]); }
  return v;
}

export function* groomSteps(sc: Scalp, st: Style, o: { seed: number; detail?: number; slice?: number }): Generator<void, Groom> {
  let t0 = performance.now(); const slice = o.slice ?? 2, detail = o.detail ?? 1;
  let sd = (o.seed ^ 0x9e3779b9) >>> 0; const rnd = () => { sd = (sd + 0x6d2b79f5) >>> 0; let t = sd; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const rg = (a: [number, number]) => lerp(a[0], a[1], rnd());
  sc.setHairline(st.line.map(([a, h]) => [a, h + (st.front ?? 0) * smooth(75, 30, a)]));
  const mm = sc.s / 1000, P: number[] = [], Nn: number[] = [], T: number[] = [], UV: number[] = [], A: number[] = [], I: number[] = [];
  const spot = (d: V3): Spot => ({ d, inside: sc.inside(d), az: sc.az(d), up: sc.up(d), rnd: 0 });
  // ---- the scalp's tone under the hair: a fine grid just over the skin, its cover thinning out toward the hairline
  // (a coarser grid's flat faces cut into the round skull by up to `sag` mm: it is raised by that, or scalp shows through in diamonds)
  // (0.45: a passer-by's nearest version; their coarse skulls have corners that came through the tone as gray chips at the crown)
  const sag = detail > 0.6 ? 0 : detail > 0.32 ? 1.2 : detail > 0.25 ? 2.4 : /* (Low's lead: the coarsest skull, seen from a metre) */ detail > 0.05 ? 1.3 : 2;
  // (far away it is lifted to the hair's own height and carries the shape, with a few cards for the outline)
  const far = detail < 0.05, hi = far ? st.layers.reduce((m, l) => Math.max(m, l.core ? l.h[1] + (l.base?.[1] ?? 0) * 0.9 : 0), 0) : 0 /* (a round afro's tufts sit 3 cm out: over a tone at the skull they floated as black flakes) */, speck = detail < 0.01;
  {
    const E = detail > 0.32 ? 36 : speck ? 6 : far ? 11 : 16, R = detail > 0.32 ? 60 : speck ? 10 : far ? 18 : 28, id = new Int32Array((E + 1) * (R + 1)).fill(-1), cov: number[] = [];
    for (let e = 0; e <= E; e++) for (let a = 0; a <= R; a++) {
      const el = Math.PI / 2 - (e / E) * 2.62, az = (a / R) * 2 * Math.PI, d: V3 = [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)], s = spot(d);
      const cv = s.inside > (far ? -8 : -4) ? clamp(st.cap(s)) * (far ? smooth(-7, 5, s.inside) : 1 - (1 - smooth((st.tone?.[0] ?? 1) + 3 * field(d, 14, 3), (st.tone?.[1] ?? 31) + 3 * field(d, 22, 5), st.bound ? Math.min(s.inside, st.bound(s)) : s.inside)) ** 2) : 0;
      cov[e * (R + 1) + a] = cv; if (s.inside < -14) continue;
      id[e * (R + 1) + a] = P.length / 3; const p = sc.point(d, ((st.capH ?? 0.9) + sag + (far ? 0 : (st.capUp ?? 0) * (detail > 0.6 ? 1.1 : 1.4) * /* (fewer tufts further apart: the shape under them comes up to their roots, or they hung in the air) */ (st.vol?.(s) ?? 1)) + hi * 1.05 * (st.vol?.(s) ?? 1) * (1 + 0.3 * field(d, 5, 61) + 0.16 * field(d, 11, 67))) * mm), n = far ? norm([sc.normal(d)[0] + 0.3 * field(d, 9, 71), sc.normal(d)[1] + 0.3 * field(d, 9, 73), sc.normal(d)[2] + 0.3 * field(d, 9, 79)]) : sc.normal(d), f = norm(mad(st.flow(s, sc), n, -dot(st.flow(s, sc), n)));
      P.push(...p); Nn.push(...n); T.push(...f); { const pt = !far && st.part && d[1] > 0 ? toPart(d, st.part) : null; UV.push(pt ? clamp(0.5 + pt.mm / 100) : 1, pt ? pt.along : 0); } A.push(cv, far ? 1 : st.capUp ? 0.6 : 0, 0.5, 1); // (y = 1: this tone is all the hair there is, from far off; 0.6: the inside of a round afro, seen between its tufts)
    }
    for (let e = 0; e < E; e++) for (let a = 0; a < R; a++) { const w = R + 1, q = [e * w + a, (e + 1) * w + a, (e + 1) * w + a + 1, e * w + a + 1], v = q.map((k) => id[k]); if (v.some((k) => k < 0) || q.every((k) => !(cov[k] > 0.01))) continue; if (e) I.push(v[0], v[1], v[3]); I.push(v[1], v[2], v[3]); }
  }
  // one card along a path: `w` its width (m), `d0` where it is rooted
  const emit = (L: Layer, pts: V3[], nor: V3[], d0: V3, len: number, w: number, tile: number, dep: number, cr: number, mark: number, lit = sc.c) => {
    nor.push(nor[nor.length - 1]);
    const stand = L.stand ?? 0, M = pts.length, base = P.length / 3, roll = (rnd() - 0.5) * 0.7, col = tile % 8, row = tile >> 3, flip = rnd() < 0.5;
    // the cropped tiles are short strands all over: a short card takes a piece in proportion, not the whole length squeezed
    const prop = tile >= 14 || tile === 7, span = prop ? clamp(len * mm / w / 4, 0.05, 1) : 1, v0 = (1 - span) * rnd();
    const R0 = L.ring ? rg(L.ring.r) * mm : 0, turns = L.ring ? len / rg(L.ring.pitch) : 0, ph0 = L.ring ? rnd() * 6.283 : 0, hand = rnd() < 0.5 ? -1 : 1;
    const wph = L.wave ? field(d0, 5, 23) * 3 : 0, cs: V3[] = [], ns: V3[] = [];
    for (let i = 0; i < M; i++) {
      const t = i / (M - 1), F = norm(sub(pts[Math.min(M - 1, i + 1)], pts[Math.max(0, i - 1)])), N0 = norm(mad(nor[i], F, -dot(nor[i], F))), S0 = cross(F, N0); let c = pts[i], N = N0;
      if (R0) { const a = ph0 + hand * turns * 6.283 * t, g = R0 * smooth(0, 0.22, t); N = norm([N0[0] * Math.sin(a) + S0[0] * Math.cos(a), N0[1] * Math.sin(a) + S0[1] * Math.cos(a), N0[2] * Math.sin(a) + S0[2] * Math.cos(a)]); c = mad(mad(c, N, g), N0, g * 0.8); }
      else if (L.wave) c = mad(c, S0, L.wave.a * mm * Math.sin(wph + t * len / L.wave.l * 6.283) * smooth(0, 0.2, t));
      cs.push(c); ns.push(N);
    }
    for (let i = 0; i < M; i++) {
      const t = i / (M - 1), F = norm(sub(cs[Math.min(M - 1, i + 1)], cs[Math.max(0, i - 1)])); let N = norm(mad(ns[i], F, -dot(ns[i], F))), S = cross(F, N);
      if (stand > 0.3) { const a = cr * 6.283; S = norm(mad([S[0] * Math.cos(a), S[1] * Math.cos(a), S[2] * Math.cos(a)], N, Math.sin(a))); }
      else { const c = Math.cos(roll), q = Math.sin(roll); S = norm(mad([S[0] * c, S[1] * c, S[2] * c], N, q)); }
      const hw = w * 0.5 * (0.72 + 0.28 * smooth(0, 0.2, t)) * (1 - 0.45 * t * t), V0 = norm(sub(cs[i], lit)); V0[1] = Math.max(V0[1], -0.15); // (hair below the ears hangs: lit from the side, not from under)
      // lit as part of a rounded lock on a rounded head, not as a flat card
      N = norm(mad(N, V0, stand > 0.3 ? 2.2 : R0 ? 0.55 : 2));
      for (const e of [-1, 1]) { P.push(...mad(cs[i], S, hw * e)); Nn.push(...norm(mad(N, S, (R0 ? 0.42 : 0.2) * e))); T.push(...F); const u = (flip ? -e : e) * 0.47 + 0.5; UV.push((col + u) / 8, 1 - (row + clamp(v0 + span * t, 0.004, 0.992)) / 2); A.push(t, dep, cr, mark); }
      if (i) { const b = base + i * 2; I.push(b - 2, b - 1, b, b - 1, b + 1, b); }
    }
  };
  // ---- strand cards
  let card = 0;
  for (const L of speck ? [] : st.layers) {
    const keep = detail > 0.32 ? detail : L.core ? detail * (L.stand ? 1.15 : 1.5) : detail * 0.5, n = Math.round(L.n * keep), wide = Math.min(3.2, 1 / Math.sqrt(keep));
    const segs = Math.max(2, Math.round((L.segs ?? 6) * (detail > 0.32 ? 1 : detail > 0.1 ? (L.hang !== undefined ? 0.9 : 0.55) : 0.35))), turn = rnd() * 6.28;
    for (let k = 0; k < n; k++) {
      if ((k & 31) === 0 && performance.now() - t0 > slice) { yield; t0 = performance.now(); }
      // roots: evenly over the sphere (a golden spiral), each nudged off its place
      const y = 1 - (k + rnd()) / n * 1.82, rr = Math.sqrt(Math.max(0, 1 - y * y)), g = k * 2.399963 + turn; const j = 1.6 / Math.sqrt(n);
      const d0 = norm([Math.cos(g) * rr + (rnd() - 0.5) * j, y + (rnd() - 0.5) * j, Math.sin(g) * rr + (rnd() - 0.5) * j]), s = spot(d0); s.rnd = rnd();
      if (s.inside < -(L.edge ?? 0) + 2.2 * field(d0, 16, 7) || (L.where && rnd() > L.where(s))) continue;
      if ((L.stand || L.rim) && sc.r(d0, true) - sc.r(d0) > 4 * mm) continue; // (behind an ear: hair that stands up, or lies loose at the edge, would come through it)
      const len = rg(L.len) * (st.len?.(s) ?? 1), H = rg(L.h) * (st.vol?.(s) ?? 1), edge0 = st.bound ? Math.min(s.inside, st.bound(s)) : s.inside,
        // locks grow narrower toward the edge: no block of hair starts there
        // and a short lock is a thin one (at full width it was a chip)
        w = rg(L.w) * wide * mm * (L.soft ? 1 : (0.42 + 0.58 * smooth(6, 26, edge0)) * (L.stand ? 1 : clamp(len / 42, detail > 0.32 ? 0.3 : 0.7, 1))), tile = L.tiles[Math.floor(rnd() * L.tiles.length)], cr = rnd(), dep = rg(L.depth ?? [0.5, 1]);
      if (detail < 0.32 && !L.soft && !L.stand && rnd() > smooth(14, 36, len)) continue; // (clipped hair from a metre off is its tone: single short locks stood on it as chips)
      // the comb direction, turned a little for this card (a slow drift neighbours share, and its own)
      const stand0 = L.stand ?? 0, drift = (L.jit ?? 0.12) * (1.1 * field(d0, 7, 11) + 0.9 * (rnd() - 0.5) * 2), past = L.soft ? L.past ?? 4 : s.az > 122 && detail > 0.32 ? lerp(-11, L.past ?? 4, rnd() ** 0.7) /* (at the nape no two locks end at one height: level ends hung together in clumps) */ : detail > 0.32 && !stand0 && s.az < 80 ? lerp(-9, (L.past ?? 4) * 0.5, rnd() ** 1.6) /* (nor does a whole lock run along the front line: it was a painted stroke; the single hairs are the edge) */ : (L.past ?? 4) * (0.25 + 1.1 * rnd()), stand = L.stand ?? 0, lie = (L.soft ? (st.capH ?? 0.9) + 0.25 : 0.3) + (L.base ? rg(L.base) * (st.vol?.(s) ?? 1) : 0) + sag; // (single hairs lie over the scalp's tone, root and all)
      let p = sc.point(d0, lie * mm, L.over), sN = segs, step = (len / segs) * mm; let ear = 0; const earMax = 5 + 9 * cr, pts: V3[] = [p], nor: V3[] = [], tan: V3[] = []; let dir: V3 | null = null;
      for (let i = 0; i < sN; i++) {
        const d = sc.dir(p), rHere = sc.r(d, L.over), q = spot(d), N = sc.normal(d, L.over); let f = st.flow(q, sc); f = norm(mad(f, N, -dot(f, N)));
        const c = Math.cos(drift), sn = Math.sin(drift), x = cross(N, f); f = norm([f[0] * c + x[0] * sn, f[1] * c + x[1] * sn, f[2] * c + x[2] * sn]);
        if (dir) f = norm(mad(f, dir, 0.6)); dir = f; const t1 = (i + 1) / sN;
        nor.push(N); tan.push(f);
        if (L.hang !== undefined && q.up < L.hang) {
          // free fall, never into the head, the jaw or the neck; what starts before the ear swings back past the jaw (straight down it closed
          // under the chin like a scarf)
          const ahead = (p[2] - sc.c[2]) / mm, fall = norm([f[0] * 0.2 + Math.sign(p[0] - sc.c[0]) * 0.1 * smooth(0, 40, ahead), -1, f[2] * 0.2 - 0.75 * smooth(-12, 22, ahead)]); dir = fall; p = mad(p, fall, step); const e = sc.dir(p), rr = Math.hypot(p[0] - sc.c[0], p[1] - sc.c[1], p[2] - sc.c[2]), min = sc.r(e, true) + (H * 0.8 + 1) * mm; if (rr < min) p = mad(sc.c, e, min);
          nor[nor.length - 1] = norm([N[0], N[1] * 0.2, N[2]]); pts.push(p); continue;
        }
        if (stand > 0) { const up = stand * (1 - 0.35 * t1); p = mad(p, norm([f[0] * (1 - up) + N[0] * up, f[1] * (1 - up) + N[1] * up, f[2] * (1 - up) + N[2] * up]), step); }
        else {
          const m = mad(p, f, step), dm = sc.dir(m); if (st.gather && dot(dm, st.gather.d) > 0.993 && i >= 1) { sN = i; break; }
          const hh = H * smooth(0, 0.32, t1) * (1 - (L.tuck ?? 0.35) * t1 * t1) + lie + 0.1 + (st.roll && !L.soft ? st.roll.a * (0.5 + 0.5 * Math.sin((Math.acos(clamp(dot(dm, st.roll.from), -1, 1)) * 88 / st.roll.l) * 6.283 + 2.6 * field(dm, 2.6, 51))) * smooth(0, 0.3, t1) * smooth(4, 22, sc.inside(dm)) : 0);
          // it ends where the haircut does
          if (sc.inside(dm) < -past && i >= 1) { sN = i; break; }
          // over the rim of an ear it bridges the step, as hair does, instead of folding down it
          // the ear: its folds are finer than the measured map, and a short lock led across them came through in black bits. It ends on the ear's
          // upper edge, now shorter, now longer; what lies under the ear ends before it. (long hair, `hang`, falls clear of it)
          const rr = sc.r(dm, L.over); if (L.hang === undefined && i >= 1 && sc.r(dm, true) - sc.r(dm) > 3.5 * mm) { ear += step / mm; if (!L.over || ear > earMax) { sN = i; break; } }
          p = mad(sc.c, dm, clamp(rr, rHere - step * 0.45, rHere + step * 0.6) + hh * mm);
        }
        pts.push(p);
      }
      if (pts.length < 3) continue;
      // hair bends in curves: the steps of the path are rounded off (locks that cross the ear and drop off its lobe twice more)
      if (stand <= 0) for (let it = L.over || L.hang !== undefined ? 3 : 1; it > 0; it--) { let a = pts[0]; for (let i = 1; i < pts.length; i++) { const b = pts[i], c = i + 1 < pts.length ? pts[i + 1] : ([2 * b[0] - a[0], 2 * b[1] - a[1], 2 * b[2] - a[2]] as V3); pts[i] = [(a[0] + 2 * b[0] + c[0]) / 4, (a[1] + 2 * b[1] + c[1]) / 4, (a[2] + 2 * b[2] + c[2]) / 4]; a = b; } }
      // how a card meets the skin. Single hairs: 0.2 (strong) .. 0.4 (faint), weaker the nearer the edge. Locks: 0 .. 0.1, how far their roots
      // break up into single hairs (near the edge or a parting no lock starts whole)
      const ed = edge0, pt = st.part && d0[1] > 0 ? toPart(d0, st.part) : null, pm = pt ? lerp(99, Math.abs(pt.mm), pt.along) : 99;
      const mark = L.shade ? 0.47 : L.soft ? 0.4 - 0.2 * (L.faint ? 0.45 : L.rim ? 0.14 + 0.86 * smooth(-3, 17, Math.min(ed, pm + 9)) : 1) : 0.1 * Math.max(smooth(30, 12, ed), smooth(14, 3, pm));
      emit(L, pts, nor, d0, len, w, tile, dep, cr, mark);
      card++;
    }
  }
  // ---- cornrows: each a run of short locks crossing in from its two sides by turns, over a dark core as wide as the braid; bare scalp between
  if (st.rows && !speck) {
    const R = st.rows, close = detail > 0.32, pitch = R.pitch * (detail > 0.6 ? 1 : close ? 1.35 : 2.2), half = Math.floor(82 / R.gap);
    for (let k = -half; k < half; k++) {
      const la = ((k + 0.5) * R.gap * Math.PI) / 180, line: V3[] = [], keepLine = (run: V3[]) => { if (run.length > line.length) { line.length = 0; line.push(...run); } }; let run: V3[] = [];
      if (performance.now() - t0 > slice) { yield; t0 = performance.now(); }
      // over the skull in a plane beside the middle one, as far as hair grows; the lower the row, the more its plane leans out, so it runs back over
      // the ear instead of arching round it
      const lean = 0.34 * smooth(12, 66, Math.abs(k + 0.5) * R.gap), sx = k < 0 ? -1 : 1, sl = Math.sin(Math.abs(la)), cl = Math.cos(la), px = Math.cos(lean), py = -Math.sin(lean);
      for (let i = 0; i <= 120; i++) { const f = ((-20 + i * 2) * Math.PI) / 180, d = norm([sx * (px * sl - py * cl * Math.sin(f)) + 0.01 * Math.sin(f * 3 + k), py * sl + px * cl * Math.sin(f), cl * Math.cos(f)]), q = sc.inside(d); if (q > 1.5 && sc.r(d, true) - sc.r(d) < 5 * mm) run.push(d); else { keepLine(run); run = []; } }
      keepLine(run); if (line.length < 8) continue;
      const pt = line.map((d) => sc.point(d, 0)), S: number[] = [0]; for (let i = 1; i < pt.length; i++) S.push(S[i - 1] + Math.hypot(...sub(pt[i], pt[i - 1])) / mm); const all = S[S.length - 1];
      // a place on the braid: `s` mm along it, `x` across and `h` off the skin, mm; it starts thin and ends thin
      const slim = (s: number) => 0.4 + 0.6 * smooth(0, 16, s) * smooth(0, 26, all - s);
      const place = (s: number, x: number, h: number) => { const q = clamp(s, 0, all); let i = 1; while (i < S.length - 1 && S[i] < q) i++; const t = (q - S[i - 1]) / (S[i] - S[i - 1] || 1), d = norm([lerp(line[i - 1][0], line[i][0], t), lerp(line[i - 1][1], line[i][1], t), lerp(line[i - 1][2], line[i][2], t)]), N = sc.normal(d), F = norm(sub(pt[i], pt[i - 1])), X = norm(cross(F, N)), z = slim(q); return { p: sc.point(norm(mad(d, X, (x * z * mm) / sc.r(d))), (h * z + 0.7) * mm), N, X, F }; };
      const step = close ? 7 : 14, m = Math.max(2, Math.round(all / step));
      for (let i = 0; i <= m; i++) {
        const base = P.length / 3; for (const e of [-1, 0, 1]) { const q = place((i / m) * all, e * R.w * 0.52, e ? 0 : R.h * (close ? 0.55 : 0.9)); P.push(...q.p); Nn.push(...norm(mad(q.N, q.X, e * 0.8))); T.push(...q.F); UV.push(1, 0); A.push(e ? 0.55 : 1, 0, 0.5, 1); }
        if (i) for (const o of [0, 1]) { const a = base - 3 + o, b = base + o; I.push(a, b, a + 1, a + 1, b, b + 1); }
      }
      if (far) continue;
      const n = Math.floor((all / pitch) * 2), sg = close ? 3 : 2;
      for (let j = 0; j < n; j++) {
        const s0 = (j / 2 - 0.35) * pitch, sd = j & 1 ? 1 : -1, cr = rnd(), base = P.length / 3, w = R.w * 0.3 * (0.9 + 0.2 * rnd()) * (close ? 1 : 1.5), tile = j % 3, v0 = 0.15 + 0.4 * rnd(), cs: ReturnType<typeof place>[] = [];
        for (let i = 0; i <= sg; i++) { const t = i / sg; cs.push(place(s0 + t * pitch * 1.45, sd * R.w * lerp(0.46, -0.12, t * t * 0.4 + t * 0.6), R.h * (0.35 + 0.75 * Math.sin(Math.PI * (0.08 + 0.72 * t))))); }
        for (let i = 0; i <= sg; i++) {
          const q = cs[i], t = i / sg, F = norm(sub(cs[Math.min(sg, i + 1)].p, cs[Math.max(0, i - 1)].p)), N = norm(mad(q.N, q.X, sd * lerp(0.75, 0, t))), W = norm(cross(F, N)), hw = w * slim(clamp(s0, 0, all)) * mm * (0.75 + 0.25 * Math.sin(Math.PI * t));
          for (const e of [-1, 1]) { P.push(...mad(q.p, W, hw * e)); Nn.push(...norm(mad(N, W, 0.75 * e))); T.push(...F); UV.push((tile + e * 0.44 + 0.5) / 8, 1 - (v0 + 0.22 * t) / 2); A.push(0.07 + 0.36 * t, 0.55 + 0.4 * Math.sin(Math.PI * t), cr, 0); }
          if (i) { const b = base + i * 2; I.push(b - 2, b - 1, b, b - 1, b + 1, b); }
        }
      }
    }
  }
  // ---- hair gathered at the tie: a coiled knot, or a tail that hangs from it, clear of the head and the neck
  if (st.gather && !speck) {
    const G = st.gather, N = sc.normal(G.d), side = norm(cross([0, 1, 0], N)), upv = cross(N, side), keep = detail > 0.32 ? 1 : detail > 0.1 ? 0.3 : 0.1, wide = Math.min(2.6, 1 / Math.sqrt(keep));
    if (G.kind === 'bun') {
      const R = G.r * mm, F = R * 0.72, c = sc.point(G.d, F * 0.12), n = Math.round(150 * keep), sg = detail > 0.32 ? 7 : 4, L: Layer = { n, tiles: [0, 1, 2], len: [0, 0], w: [0, 0], h: [0, 0] };
      for (let k = 0; k < n; k++) {
        // hair wound round the knot: arcs of circles about its axis, tilted a little, from its rim to its middle, in two layers
        const layer = k < n * 0.4 ? 0.88 : 0.97 + 0.07 * rnd(), lat = lerp(-0.35, 1.45, Math.sqrt(rnd())), a0 = rnd() * 6.283, arc = lerp(1.1, 2.1, rnd()) * (lat > 1 ? 1.4 : 1), climb = (rnd() - 0.35) * 0.45, pts: V3[] = [], nor: V3[] = [];
        for (let i = 0; i <= sg; i++) { const t = i / sg, a = a0 + arc * t, l = Math.min(1.5, lat + climb * t), q = Math.cos(l) * R * layer, u = Math.cos(a) * q, v = Math.sin(a) * q, z = Math.sin(l) * F * layer; pts.push([c[0] + side[0] * u + upv[0] * v + N[0] * z, c[1] + side[1] * u + upv[1] * v + N[1] * z, c[2] + side[2] * u + upv[2] * v + N[2] * z]); nor.push(norm(sub(pts[i], c))); }
        emit(L, pts, nor.slice(0, -1), G.d, arc * R / mm, lerp(7, 12, rnd()) * wide * mm, L.tiles[k % 3], layer < 0.9 ? 0.25 : lerp(0.6, 1, rnd()), rnd(), 0, c);
      }
    } else {
      const n = Math.round(190 * keep), sg = detail > 0.32 ? 9 : 5, len = G.len ?? 240, root = sc.point(G.d, 6 * mm), L: Layer = { n, tiles: [0, 1, 2, 3], len: [0, 0], w: [0, 0], h: [0, 0], wave: { a: 4, l: 110 } };
      for (let k = 0; k < n; k++) {
        const a = rnd() * 6.283, rr = Math.sqrt(rnd()), l = len * lerp(0.62, 1, Math.sqrt(rnd())), step = (l / sg) * mm; let p = mad(mad(root, side, Math.cos(a) * rr * 9 * mm), upv, Math.sin(a) * rr * 9 * mm), v = norm(mad(mad(N, side, Math.cos(a) * rr * 0.16), upv, 0.12 + Math.sin(a) * rr * 0.2)); const pts: V3[] = [p], nor: V3[] = [];
        for (let i = 0; i < sg; i++) {
          // it leaves the tie the way it was pulled and falls under its own weight, never inside the head or the nape behind it
          v = norm([v[0] * 0.55, v[1] * 0.55 - 0.62, v[2] * 0.55]); p = mad(p, v, step); const d = sc.dir(p), r = Math.hypot(p[0] - sc.c[0], p[1] - sc.c[1], p[2] - sc.c[2]), min = sc.r(d) + (5 + 9 * rr) * mm; if (sc.up(d) > -70 && r < min) p = mad(sc.c, d, min);
          p[0] = lerp(p[0], root[0] + Math.cos(a) * rr * (16 - 9 * (i / sg)) * mm, 0.35); const out = norm(mad(mad(N, side, Math.cos(a) * 1.2), upv, 0.2)); pts.push([...p] as V3); nor.push(out);
        }
        emit(L, pts, nor, G.d, l, lerp(8, 13, rnd()) * wide * mm, L.tiles[Math.floor(rnd() * 4)], lerp(0.35, 1, rr), rnd(), 0, [root[0], pts[sg >> 1][1], root[2]]);
      }
    }
  }
  return { position: Float32Array.from(P), normal: Float32Array.from(Nn), tangent: Float32Array.from(T), uv: Float32Array.from(UV), hA: Float32Array.from(A), index: Uint32Array.from(I), vertexCount: P.length / 3 };
}
export function groom(sc: Scalp, st: Style, o: { seed: number; detail?: number }): Groom { const g = groomSteps(sc, st, { ...o, slice: Infinity }); let r = g.next(); while (!r.done) r = g.next(); return r.value; }
