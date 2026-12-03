/**
 * The horse's small parts and hair (ours): ears and eyes (too fine for the coarse body cells), and
 * hair ribbons for the mane, forelock, tail and a draft horse's feathering, textured with a strand
 * alpha map. All are skinned to the same skeleton as the body.
 */
import * as THREE from 'three/webgpu';
import { bones, B, LEG_BONES, LEGS, BUILDS, type HorseBuild, type V3 } from './rig';
import { skinAt, surfaceHit, type HorseLod } from './body';
import { noise3 } from './coat';

function rng(seed: number) { let s = (seed * 2654435761) >>> 0 || 3; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

class Builder {
  pos: number[] = []; nrm: number[] = []; uv: number[] = []; si: number[] = []; sw: number[] = []; idx: number[] = [];
  /** per vertex: [kind, t along, lock id] for colouring */
  tag: number[] = [];
  v(p: V3, n: V3, uv: [number, number], skin: [number[], number[]], tag: [number, number, number]) {
    this.pos.push(...p); this.nrm.push(...n); this.uv.push(...uv); this.si.push(...skin[0]); this.sw.push(...skin[1]); this.tag.push(...tag);
    return this.pos.length / 3 - 1;
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    return g;
  }
}

const norm = (v: V3): V3 => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];

/** Skin by height along a chain of bones (tail, legs): weights between the two bones whose heads bracket y. */
function chainSkin(chain: number[], heads: V3[], y: number): [number[], number[]] {
  for (let i = 0; i < chain.length - 1; i++) {
    const y0 = heads[i][1], y1 = heads[i + 1][1];
    if (y <= y0 && y >= y1) { const t = (y0 - y) / (y0 - y1); return [[chain[i], chain[i + 1], 0, 0], [1 - t, t, 0, 0]]; }
  }
  return y > heads[0][1] ? [[chain[0], 0, 0, 0], [1, 0, 0, 0]] : [[chain[chain.length - 1], 0, 0, 0], [1, 0, 0, 0]];
}

/** A hair ribbon along `path` (points), `side` the across direction, width w at the root tapering to tipW. */
function ribbon(b: Builder, path: V3[], side: V3, w: number, tipW: number, u0: number, skin: (p: V3, t: number) => [number[], number[]], tag: [number, number]) {
  const n = path.length;
  const base = b.pos.length / 3;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const tan = norm(i < n - 1 ? add(path[i + 1], path[i], -1) : add(path[i], path[i - 1], -1));
    const sd = norm(side);
    const nm = norm(cross(tan, sd));
    const ww = (w + (tipW - w) * t) / 2;
    const p = path[i];
    const sk = skin(p, t);
    b.v(add(p, sd, -ww), nm, [u0, t], sk, [tag[0], t, tag[1]]);
    b.v(add(p, sd, ww), nm, [u0 + 0.25, t], sk, [tag[0], t, tag[1]]);
  }
  for (let i = 0; i < n - 1; i++) { const a = base + i * 2; b.idx.push(a, a + 1, a + 3, a, a + 3, a + 2); }
}

export type ManeStyle = 'pulled' | 'full' | 'roached' | 'braided';
export interface HairGeo { geo: THREE.BufferGeometry; tag: Float32Array }
export interface PartsGeo { ears: THREE.BufferGeometry; earTag: Float32Array; eyes: THREE.BufferGeometry }

const hairCache = new Map<string, HairGeo>();
/** Mane (`maneLen` m: 0.12 pulled short for the police, longer on a carriage horse), forelock, tail and feathers. */
export function hairGeometry(build: HorseBuild, lod: HorseLod, maneStyle: ManeStyle = 'full'): HairGeo {
  const key = `${build}:${lod}:${maneStyle}`;
  const hit = hairCache.get(key);
  if (hit) return hit;
  const bd = bones(build);
  const D = BUILDS[build];
  const k = D.k;
  const r = rng(build === 'draft' ? 11 : 7);
  const b = new Builder();
  const dens = [1, 0.7, 0.45, 0.25][lod];
  const segs = lod >= 2 ? 3 : 5;
  // ---- mane: locks along the crest, falling to the off (right) side
  const poll = bd[B.head].pos;
  if (maneStyle === 'braided') {
    // show plaits: small button knots along the crest, on the off side, and one on the forelock
    const nK = 24;
    const knot = (c: V3, r: [number, number, number], bone: () => [number[], number[]], id: number) => {
      const n = lod >= 2 ? 5 : 8, base = b.pos.length / 3;
      for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
        const th = (i / n) * Math.PI, ph = (j / n) * Math.PI * 2;
        const d: V3 = [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)];
        b.v([c[0] + d[0] * r[0], c[1] + d[1] * r[1], c[2] + d[2] * r[2]], d, [j / n * 0.25, 0.04], bone(), [0, 0.2, id]);
      }
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a2 = base + i * (n + 1) + j, b2 = a2 + n + 1; b.idx.push(a2, b2, a2 + 1, a2 + 1, b2, b2 + 1); }
    };
    for (let i = 0; i < nK; i++) {
      const t = (i + 0.5) / nK;
      const z = poll[2] + 0.09 * k + t * (bd[B.chest].pos[2] - 0.08 * k - poll[2] - 0.09 * k);
      const hit = surfaceHit(build, [0.5, 2.4 * k, z], norm([-0.25, -1, 0]));
      if (!hit) continue;
      const c: V3 = [hit[0] + 0.008, hit[1] + 0.006, hit[2]];
      knot(c, [0.016 * k, 0.02 * k, 0.017 * k], () => skinAt(build, 0.02, hit[1] - 0.04, hit[2]), i);
    }
    knot([0, poll[1] + 0.005 * k, poll[2] - 0.06 * k], [0.014 * k, 0.026 * k, 0.014 * k], () => [[B.head, 0, 0, 0], [1, 0, 0, 0]], 99);
  }
  if (maneStyle !== 'roached' && maneStyle !== 'braided') {
    const nLocks = Math.round(120 * dens);
    for (let i = 0; i < nLocks; i++) {
      const t = (i + r() * 0.6) / nLocks;
      const z = poll[2] + 0.07 * k + t * (bd[B.chest].pos[2] - 0.06 * k - poll[2] - 0.07 * k);
      const hit = surfaceHit(build, [0, 2.4 * k, z], [0, -1, 0]);
      if (!hit) continue;
      const root: V3 = [hit[0] + (r() - 0.5) * 0.02, hit[1] - 0.012, hit[2]];
      const len = (maneStyle === 'pulled' ? 0.1 + r() * 0.05 : 0.16 + r() * 0.12) * (1 - t * 0.25) * k;
      const sideK = r() < 0.12 ? -1 : 1; // a few locks fall to the near side
      const path: V3[] = [];
      for (let s = 0; s <= segs; s++) {
        const u = s / segs;
        // up and over the crest, then down the side of the neck
        const over = Math.min(1, u * 2.2);
        path.push([root[0] + sideK * (0.02 + 0.06 * over) * k, root[1] + 0.025 * Math.sin(Math.PI * Math.min(1, u * 1.6)) - len * Math.max(0, u - 0.25) * 1.25, root[2] + u * 0.03 * k]);
      }
      const side: V3 = [0, 0.15, 1];
      ribbon(b, path, side, 0.05 * k, 0.03 * k, r() * 0.75, (p) => skinAt(build, Math.sign(p[0]) * Math.min(Math.abs(p[0]), 0.04), root[1] - 0.04, p[2]), [0, i]);
      if (lod <= 1) {
        // an under layer lying closer to the neck
        const p2 = path.map((p, s): V3 => [p[0] * 0.85, p[1] + 0.006 * s, p[2] + 0.004]);
        ribbon(b, p2, side, 0.05 * k, 0.03 * k, r() * 0.75, (p) => skinAt(build, Math.sign(p[0]) * Math.min(Math.abs(p[0]), 0.04), root[1] - 0.04, p[2]), [0, i + 1000]);
      }
    }
    // forelock: locks from between the ears lying down the forehead, following the face (body.ts's frame:
    // a down the face, f out of the forehead)
    const HU: V3 = [0, -0.835, -0.551], HN: V3 = [0, 0.551, -0.835];
    const face = (x: number, a: number): V3 => {
      const o: V3 = [x, poll[1] + (HU[1] * a + HN[1] * 0.3) * k, poll[2] + (HU[2] * a + HN[2] * 0.3) * k];
      const h = surfaceHit(build, o, [0, -HN[1], -HN[2]]);
      return h ? add(h, HN, 0.005 * k) : [x, poll[1] + HU[1] * a * k, poll[2] + HU[2] * a * k];
    };
    const nF = Math.max(4, Math.round(14 * dens));
    for (let i = 0; i < nF; i++) {
      const x0 = (r() - 0.5) * 0.06 * k, len = (0.13 + r() * 0.08) * k;
      const path: V3[] = [];
      for (let s = 0; s <= segs; s++) {
        const u = s / segs, x = x0 * (1 + u * 0.8) + (r() - 0.5) * 0.004;
        // starts lifted off the poll, then lies on the face
        path.push(add(face(x, -0.03 + (len / k) * u), HN, 0.012 * k * (1 - u) * (1 - u)));
      }
      ribbon(b, path, [1, 0, 0], 0.024 * k, 0.01 * k, r() * 0.75, () => [[B.head, 0, 0, 0], [1, 0, 0, 0]], [1, i]);
    }
  }
  // ---- tail: from the dock, falling to about hock height, fanning out
  const tailChain = [B.tail1, B.tail2, B.tail3, B.tail4, B.tail5];
  const heads = tailChain.map((i) => bd[i].pos);
  const nT = Math.round(150 * dens);
  const bottom = (build === 'draft' ? 0.5 : 0.48) * k;
  for (let i = 0; i < nT; i++) {
    const a = r() * Math.PI * 2;
    const along = r() * 0.85;
    const d0 = heads[0], d2 = heads[2];
    const root: V3 = [Math.cos(a) * 0.035 * k, d0[1] + (d2[1] - d0[1]) * along, d0[2] + (d2[2] - d0[2]) * along + Math.sin(a) * 0.03 * k];
    const end = bottom + (r() - 0.3) * 0.12 * k;
    const spread = (r() - 0.5) * 0.3 * k;
    const path: V3[] = [];
    const tsegs = segs + 2;
    for (let s = 0; s <= tsegs; s++) {
      const u = s / tsegs;
      const y = root[1] + (end - root[1]) * u;
      // out over the buttocks first (the dock's arch), then straight down
      const back = 0.06 * Math.sin(Math.PI * Math.min(1, u * 1.6)) * k + 0.03 * u * k;
      path.push([root[0] + spread * u * u + (noise3(i, u * 4, 0) - 0.5) * 0.02, y, Math.max(root[2], heads[4][2] - 0.02) + back + (root[2] - heads[0][2]) * (1 - u) * 0.3]);
    }
    const ang = a + Math.PI / 2;
    ribbon(b, path, [Math.cos(ang), 0, Math.sin(ang)], 0.06 * k, 0.05 * k, r() * 0.75, (p) => chainSkin(tailChain, heads, p[1]), [2, i]);
  }
  // ---- feathering (draft): fringes off the back of the fetlocks, over the coronet
  if (D.feather > 0 && lod <= 2) {
    for (const leg of LEGS) {
      const [, , , ca, pa, ho] = LEG_BONES[leg];
      const fet = bd[pa].pos, cor = bd[ho].pos;
      const n = Math.round(26 * dens * D.feather);
      for (let i = 0; i < n; i++) {
        const a = (r() - 0.5) * Math.PI * 1.4 + Math.PI / 2; // mostly behind (+z) and the sides
        const rr = 0.05 * D.leg;
        const y0 = fet[1] + 0.06 * k + r() * 0.08 * k;
        const root: V3 = [fet[0] + Math.cos(a) * rr, y0, fet[2] + Math.sin(a) * rr];
        const path: V3[] = [];
        for (let s = 0; s <= 3; s++) { const u = s / 3; path.push([root[0] + Math.cos(a) * 0.02 * u, y0 + (0.025 - y0) * u, root[2] + Math.sin(a) * 0.03 * u + 0.01 * u]); }
        const heads2: V3[] = [bd[ca].pos, fet, cor];
        ribbon(b, path, [Math.cos(a + Math.PI / 2), 0, Math.sin(a + Math.PI / 2)], 0.035, 0.03, r() * 0.75, (p) => chainSkin([ca, pa, ho], heads2, p[1]), [3, i]);
        void cor;
      }
    }
  }
  const out: HairGeo = { geo: b.geo(), tag: new Float32Array(b.tag) };
  hairCache.set(key, out);
  return out;
}

const partsCache = new Map<string, PartsGeo>();
export function partsGeometry(build: HorseBuild, lod: HorseLod): PartsGeo {
  const key = `${build}:${lod}`;
  const hit = partsCache.get(key);
  if (hit) return hit;
  const bd = bones(build);
  const k = BUILDS[build].k;
  const e = new Builder();
  const seg = lod >= 2 ? 6 : 10, rings = lod >= 2 ? 4 : 7;
  for (const [bone, s] of [[B.earL, -1], [B.earR, 1]] as const) {
    const base = bd[bone].pos;
    const len = 0.155 * k, wid = 0.046 * k, dep = 0.032 * k;
    // the ear's axis: up, splayed out and a touch forward
    const ax = norm([s * 0.24, 1, -0.1]);
    const fw = norm(cross(ax, [s, 0, 0])); // points forward-ish
    const sd = norm(cross(fw, ax));
    const start = e.pos.length / 3;
    for (let i = 0; i <= rings; i++) {
      const t = i / rings;
      // leaf-shaped: a broad base pinched at the root, widest a third of the way up, a fine tip curling in
      const radius = Math.pow(Math.sin(Math.PI * Math.min(1, 0.12 + 0.95 * t)), 0.85) * (1 - t * 0.2) * (t > 0.97 ? 0.3 : 1);
      const c = add(add(base, ax, len * t - 0.02 * k), [-s, 0, 0], 0.03 * k * t * t * t);
      for (let j = 0; j <= seg; j++) {
        const a = (j / seg) * Math.PI * 2;
        // cupped: the front half is pushed in toward the back (the ear's opening faces forward)
        const cs = Math.cos(a), sn = Math.sin(a);
        const cup = sn > 0 ? 1 - 1.6 * sn * (1 - t * 0.7) : 1;
        const p = add(add(c, sd, cs * wid * radius), fw, sn * dep * radius * cup);
        const nm = norm(add(add([0, 0, 0], sd, cs), fw, sn * (sn > 0 ? -1 : 1)));
        e.v(p, nm, [j / seg, t], [[bone, 0, 0, 0], [1, 0, 0, 0]], [4, t, sn > 0.3 && t < 0.9 ? 1 : 0]);
      }
    }
    for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) {
      const a = start + i * (seg + 1) + j, b2 = a + seg + 1;
      e.idx.push(a, b2, a + 1, a + 1, b2, b2 + 1);
    }
  }
  // eyes: a glossy eyeball seated on the orbit (dark iris, a wide horizontal pupil, a sliver of white at
  // the back corner), with upper and lower lids in the coat (built into the ear mesh for its colours)
  const ey = new Builder();
  const poll = bd[B.head].pos;
  const eyeCol: number[] = [];
  for (const s of [-1, 1]) {
    // the face frame from body.ts: a = 0.155 down the face, f = -0.012 (the orbit's centre)
    const ey0: V3 = [0, poll[1] + (-0.835 * 0.155 + 0.551 * -0.012) * k, poll[2] + (-0.551 * 0.155 - 0.835 * -0.012) * k];
    const hit = surfaceHit(build, [s * 0.4, ey0[1], ey0[2]], [-s, 0, 0]) ?? [s * 0.11 * k, ey0[1], ey0[2]];
    const R = 0.023 * k, n = lod >= 2 ? 6 : 12;
    // the eye looks out and a little forward
    const ax = norm([s, 0.05, -0.32]);
    const up = norm(add([0, 1, 0], ax, -ax[1]));
    let bk = norm(cross(up, ax)); if (bk[2] < 0) bk = [-bk[0], -bk[1], -bk[2]]; // toward the back of the head (+z)
    const c: V3 = add(hit, ax, -R * 0.55);
    const st = ey.pos.length / 3;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n * 2; j++) {
      const th = (i / n) * Math.PI, ph = (j / (n * 2)) * Math.PI * 2;
      // local: l0 along the eye axis, l1 up, l2 back; almond: longer front-to-back
      const l0 = Math.cos(th), l1 = Math.sin(th) * Math.cos(ph), l2 = Math.sin(th) * Math.sin(ph);
      const d: V3 = add(add(add([0, 0, 0], ax, l0 * 0.9), up, l1 * 0.82), bk, l2 * 1.18);
      ey.v(add(c, d, R), norm(d), [j / (n * 2), i / n], [[B.head, 0, 0, 0], [1, 0, 0, 0]], [5, 0, 0]);
      const pupil = l0 > 0.55 && Math.abs(l1) < 0.2 && Math.abs(l2) < 0.48;
      const white = l0 > 0.2 && l2 > 0.78;
      eyeCol.push(...(white ? [0.62, 0.55, 0.48] : pupil ? [0.004, 0.003, 0.002] : [0.05 + 0.03 * l0, 0.022 + 0.01 * l0, 0.01]));
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < n * 2; j++) { const a = st + i * (n * 2 + 1) + j, b2 = a + n * 2 + 1; ey.idx.push(a, a + 1, b2, a + 1, b2 + 1, b2); }
    // lids: two arcs of tube around the opening, the upper heavier, meeting at the corners
    const ls = e.pos.length / 3, segL = lod >= 2 ? 8 : 16, ringL = 6;
    for (const lid of [1, -1]) {
      const base = e.pos.length / 3;
      for (let i = 0; i <= segL; i++) {
        const u = i / segL, ang = Math.PI * u; // front corner -> back corner over the top (or bottom)
        const rim: V3 = add(add(add(c, ax, R * 0.42), up, lid * Math.sin(ang) * R * 0.78), bk, -Math.cos(ang) * R * 1.2);
        const tr = (lid > 0 ? 0.0085 : 0.006) * k * (0.35 + 0.65 * Math.sin(ang));
        for (let j = 0; j <= ringL; j++) {
          const a = (j / ringL) * Math.PI * 2;
          const radial = norm(add(add([0, 0, 0], up, lid * Math.sin(ang)), bk, -Math.cos(ang)));
          const nm = norm(add(add([0, 0, 0], ax, Math.cos(a)), radial, Math.sin(a)));
          e.v(add(rim, nm, tr), nm, [u, j / ringL], [[B.head, 0, 0, 0], [1, 0, 0, 0]], [4, 0, 0]);
        }
      }
      for (let i = 0; i < segL; i++) for (let j = 0; j < ringL; j++) {
        const a = base + i * (ringL + 1) + j, b2 = a + ringL + 1;
        if (lid * s > 0) e.idx.push(a, b2, a + 1, a + 1, b2, b2 + 1); else e.idx.push(a, a + 1, b2, a + 1, b2 + 1, b2);
      }
    }
    void ls;
  }
  const ears = e.geo();
  const eyes = ey.geo();
  eyes.setAttribute('color', new THREE.Float32BufferAttribute(eyeCol, 3));
  const out: PartsGeo = { ears, earTag: new Float32Array(e.tag), eyes };
  partsCache.set(key, out);
  return out;
}

/**
 * Strand alpha map (ours): 128 x 256, RGBA. Columns are strands of varied thickness and shade that thin
 * out toward the tips (v = 1), so alpha-tested ribbons read as hair.
 */
let strandTex: THREE.DataTexture | null = null;
export function strandTexture() {
  if (strandTex) return strandTex;
  const W = 128, H = 256, d = new Uint8Array(W * H * 4);
  const r = rng(99);
  const cols: { x: number; w: number; len: number; shade: number }[] = [];
  for (let i = 0; i < 110; i++) cols.push({ x: r() * W, w: 1.0 + r() * 2.0, len: 0.55 + r() * 0.45, shade: 0.6 + r() * 0.4 });
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = y / (H - 1);
    let a = 0, sh = 0;
    for (const c of cols) {
      // strands wander a little
      const cx = c.x + Math.sin(v * 7 + c.x) * 1.2;
      let dx = Math.abs(x - cx); dx = Math.min(dx, W - dx);
      const cover = Math.max(0, 1 - dx / c.w) * (v < c.len ? 1 : 0) * (1 - Math.max(0, v - c.len + 0.12) / 0.12 * 0.0);
      if (cover > a) { a = cover; sh = c.shade; }
    }
    // the root end is dense
    if (v < 0.12) { a = Math.max(a, 0.85 - v * 3); sh = Math.max(sh, 0.55); }
    const i = (y * W + x) * 4;
    d[i] = d[i + 1] = d[i + 2] = Math.round(255 * sh); d[i + 3] = Math.round(255 * Math.min(1, a * 1.2));
  }
  strandTex = new THREE.DataTexture(d, W, H, THREE.RGBAFormat);
  strandTex.wrapS = THREE.RepeatWrapping; strandTex.wrapT = THREE.ClampToEdgeWrapping;
  strandTex.magFilter = THREE.LinearFilter; strandTex.minFilter = THREE.LinearMipmapLinearFilter; strandTex.generateMipmaps = true;
  strandTex.needsUpdate = true;
  return strandTex;
}
