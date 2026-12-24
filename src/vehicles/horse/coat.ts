/**
 * Coats and markings (ours): per-horse vertex colours over the shared body mesh, chosen by seed.
 * Period New York: the mounted unit rode bays and browns; hansom-cab horses ran to bays, greys,
 * chestnuts and the odd piebald.
 */
import { PART_ID } from './sdf';

export type CoatId = 'bay' | 'darkBay' | 'chestnut' | 'black' | 'grey' | 'fleaGrey' | 'piebald';
export interface Coat {
  id: CoatId;
  body: number; points: number; mane: number; muzzle: number; hoof: number;
  /** points (black legs below the knee) */
  blackPoints: boolean;
  /** white face marking */
  face: 'none' | 'star' | 'blaze' | 'stripe' | 'snip';
  /** white sock height per leg (FL, FR, HL, HR), 0 = none */
  socks: [number, number, number, number];
  seed: number;
}

const COATS: Record<CoatId, Omit<Coat, 'id' | 'face' | 'socks' | 'seed'>> = {
  bay: { body: 0x7a4426, points: 0x16110e, mane: 0x15100d, muzzle: 0x3a2a22, hoof: 0x2a2420, blackPoints: true },
  darkBay: { body: 0x3f2417, points: 0x110d0b, mane: 0x0f0c0a, muzzle: 0x2a1e18, hoof: 0x26201c, blackPoints: true },
  chestnut: { body: 0x7e3f1d, points: 0x6a3418, mane: 0x8e5028, muzzle: 0x4a3024, hoof: 0x4a3a2c, blackPoints: false },
  black: { body: 0x1c1714, points: 0x141110, mane: 0x110e0c, muzzle: 0x231c18, hoof: 0x221c18, blackPoints: false },
  grey: { body: 0xb9b5ae, points: 0x55514d, mane: 0xd6d2ca, muzzle: 0x3a3532, hoof: 0x3a3430, blackPoints: true },
  fleaGrey: { body: 0xcdc8c0, points: 0x8a847c, mane: 0xe0dcd4, muzzle: 0x4a4440, hoof: 0x4a4440, blackPoints: false },
  piebald: { body: 0x18130f, points: 0x18130f, mane: 0x15100d, muzzle: 0x2a201a, hoof: 0x3a3028, blackPoints: false },
};

function rng(seed: number) { let s = (seed * 2654435761) >>> 0 || 7; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

/** A coat by seed; `pool` narrows the colours (e.g. the police unit's bays and browns). */
export function coatFor(seed: number, pool: CoatId[] = ['bay', 'bay', 'darkBay', 'chestnut', 'black', 'grey', 'fleaGrey', 'piebald']): Coat {
  const r = rng(Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b) ^ 0x5bd1e995);
  r(); r();
  const id = pool[Math.floor(r() * pool.length)];
  const faces: Coat['face'][] = ['none', 'none', 'star', 'blaze', 'stripe', 'snip', 'star'];
  const face = faces[Math.floor(r() * faces.length)];
  const socks = [0, 0, 0, 0].map(() => (r() < 0.3 ? 0.12 + r() * 0.3 : 0)) as Coat['socks'];
  return { id, ...COATS[id], face, socks, seed };
}

const lin = (hex: number): [number, number, number] => {
  const c = [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255].map((v) => v / 255);
  return c.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)) as [number, number, number];
};
const mixc = (a: number[], b: number[], t: number) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const sst = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Smooth value noise in 3D (deterministic). */
export function noise3(x: number, y: number, z: number, seed = 0): number {
  const h = (i: number, j: number, k: number) => { let n = (i * 374761393 + j * 668265263 + k * 2147483647 + seed * 144665) | 0; n = (n ^ (n >>> 13)) * 1274126177; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const l = (a: number, b: number, t: number) => a + (b - a) * t;
  return l(l(l(h(xi, yi, zi), h(xi + 1, yi, zi), u), l(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), u), v),
    l(l(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), u), l(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), u), v), w);
}

/** Distance to the nearest jittered cell point (cellular noise), 0 .. ~1. */
export function worley(x: number, y: number, z: number, seed = 0): number {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  let best = 9;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
    const cx = xi + i, cy = yi + j, cz = zi + k;
    const px = cx + noise3(cx * 7.1, cy * 3.3, cz * 5.7, seed) , py = cy + noise3(cx * 2.9, cy * 8.1, cz * 1.3, seed + 1), pz = cz + noise3(cx * 4.3, cy * 6.7, cz * 9.1, seed + 2);
    best = Math.min(best, Math.hypot(x - px, y - py, z - pz));
  }
  return best;
}

/** The vertex colours (linear RGB) of a coat on a body mesh; `pollY/pollZ` locate the face markings. */
export function coatColours(c: Coat, pos: Float32Array, part: Uint8Array, leg: Int8Array, poll: [number, number, number], k = 1, ao?: Float32Array): Float32Array {
  const out = new Float32Array(pos.length);
  const body = lin(c.body), points = lin(c.points), muzzle = lin(c.muzzle), hoof = lin(c.hoof), white = lin(0xe9e4da), pink = lin(0xb89890);
  const r = rng(c.seed + 5);
  const dark = lin(c.id === 'grey' ? 0x6e6a66 : c.body);
  const pieSeed = Math.floor(r() * 1000);
  for (let v = 0; v < pos.length / 3; v++) {
    const x = pos[v * 3], y = pos[v * 3 + 1] / k, z = pos[v * 3 + 2] / k;
    const p = part[v], li = leg[v];
    let col = body.slice();
    // countershading: a touch darker along the topline, lighter under the belly and flank (sun-bleached)
    const top = sst(1.25, 1.55, y), under = sst(1.0, 0.82, y) * (p === PART_ID.body ? 1 : 0);
    col = mixc(col, col.map((q) => q * 0.74), top * 0.8);
    col = mixc(col, col.map((q) => Math.min(1, q * 1.32 + 0.012)), under * 0.75);
    // the points: lower legs, and the face below the eyes, run darker even on coats without black points
    const isLegP = p === PART_ID.legF || p === PART_ID.legH;
    if (isLegP && !c.blackPoints && c.id !== 'grey' && c.id !== 'fleaGrey') col = mixc(col, col.map((q) => q * 0.72), sst(0.75, 0.35, y));
    if (p === PART_ID.head && c.id !== 'grey' && c.id !== 'fleaGrey') col = mixc(col, col.map((q) => q * 0.85), 0.6);
    // bays and chestnuts in good condition show faint dapples over the barrel and quarters
    if ((c.id === 'bay' || c.id === 'chestnut' || c.id === 'darkBay') && p === PART_ID.body) {
      const d = worley(x * 9, y * 9, z * 9, c.seed + 21) + (noise3(x * 24, y * 24, z * 24, c.seed) - 0.5) * 0.3;
      const spot = sst(0.32, 0.12, d), ring = sst(0.3, 0.45, d) * sst(0.6, 0.45, d);
      const w = sst(0.95, 1.2, y) * (0.5 + 0.5 * sst(-0.3, 0.4, z));
      col = col.map((q) => q * (1 + (spot * 0.09 - ring * 0.07) * w));
    }
    if (c.id === 'grey') {
      // dapples: rings of darker grey on the body, fading on the legs and head
      // dapples: pale round spots in a darker grey net (cellular), fading on the legs and head
      const d1 = worley(x * 11, y * 11, z * 11, c.seed) + (noise3(x * 30, y * 30, z * 30, c.seed) - 0.5) * 0.25;
      const net = sst(0.42, 0.7, d1);
      col = mixc(col, dark, net * 0.55 * sst(0.75, 1.05, y) * (p === PART_ID.body ? 1 : 0.5));
    }
    if (c.id === 'fleaGrey') {
      const n = noise3(x * 140, y * 140, z * 140, c.seed);
      if (n > 0.8) col = mixc(col, lin(0x7a5a48), 0.35);
    }
    if (c.id === 'piebald') {
      const n = noise3(x * 2.6 + 3, y * 2.2, z * 2.6, pieSeed) + noise3(x * 7, y * 7, z * 7, pieSeed + 1) * 0.25;
      if (n > 0.6 && p !== PART_ID.muzzle) col = white.slice();
    }
    // broad value variation over the whole coat (muscle shading, clipped and grown-out patches)
    col = col.map((q) => q * (0.93 + noise3(x * 3.1, y * 3.1, z * 3.1, c.seed + 3) * 0.14));
    if (c.id === 'chestnut' || c.id === 'bay' || c.id === 'darkBay') {
      // a faint mealy/dark mottling so a big flat flank isn't a single colour
      const n = noise3(x * 14, y * 14, z * 14, c.seed + 9);
      col = col.map((q) => q * (0.94 + n * 0.12));
    }
    const isLeg = p === PART_ID.legF || p === PART_ID.legH || p === PART_ID.hoof;
    if (isLeg && c.blackPoints) {
      const knee = p === PART_ID.legF || (p === PART_ID.hoof && li < 2) ? 0.6 : 0.62;
      col = mixc(col, points, sst(knee + 0.12, knee - 0.06, y + (noise3(x * 20, y * 20, z * 20) - 0.5) * 0.06));
    }
    if (p === PART_ID.neck && c.blackPoints && c.id !== 'grey') {
      // ear rims and the crest under the mane read darker on bays
      col = mixc(col, points, sst(1.95, 2.05, y) * 0.8);
    }
    // muzzle: darker, softer
    if (p === PART_ID.muzzle) col = mixc(col, muzzle, 0.92);
    // white markings
    if (li >= 0 && c.socks[li] > 0) {
      // a soft, ragged edge where the white hair meets the coat
      const e = c.socks[li] + (noise3(x * 40, y * 40, z * 40, c.seed + 7) - 0.5) * 0.04;
      col = mixc(col, white, sst(e + 0.015, e - 0.015, y));
    }
    if (p === PART_ID.head || p === PART_ID.muzzle) {
      // distance along the face from the forehead toward the muzzle, and across it
      const fy = poll[1] - y, fz = poll[2] - z;
      const along = (fy * 0.83 + fz * 0.56); // the face runs down-forward
      const front = -((fy * 0.56) - (fz * 0.83)); // + toward the front surface
      const across = Math.abs(x);
      const onFace = front > -0.02;
      let m = 0;
      if (onFace) {
        if (c.face === 'star') m = Math.hypot(across / 0.035, (along - 0.15) / 0.045) < 1 ? 1 : 0;
        if (c.face === 'stripe') m = across < 0.016 + along * 0.02 && along > 0.12 && along < 0.46 ? 1 : 0;
        // a blaze narrows down the nasal bone and stops above the nostrils (the muzzle keeps its dark skin, a pink snip between)
        if (c.face === 'blaze') m = p === PART_ID.muzzle ? (across < 0.016 && along < 0.6 ? 1 : 0) : (across < 0.028 + along * 0.03 + (noise3(x * 30, y * 30, z * 30, c.seed + 5) - 0.5) * 0.012 && along > 0.08 && along < 0.53 ? 1 : 0);
        if (c.face === 'snip') m = Math.hypot(across / 0.02, (along - 0.56) / 0.04) < 1 ? 1 : 0;
      }
      if (m) col = p === PART_ID.muzzle ? mixc(white, pink, 0.5) : white.slice();
    }
    if (p === PART_ID.hoof) {
      const wh = li >= 0 && c.socks[li] > 0;
      col = mixc(wh ? lin(0x8a7a62) : hoof, lin(0x0e0c0a), 0.15);
    }
    // street dust and grime up the lower legs and on the hooves, patchy
    const dust = sst(0.42, 0.04, y) * (0.55 + 0.45 * noise3(x * 18, y * 9, z * 18, c.seed + 11)) * (isLeg || p === PART_ID.hoof ? 1 : 0.3);
    col = mixc(col, lin(0x7d7062), dust * 0.4);
    // muscle shading: the grooves between muscle groups, behind the elbow, the flank and the throat sit in shadow
    if (ao && p !== PART_ID.hoof) { const a = 0.62 + 0.38 * Math.pow(ao[v], 1.4); col = col.map((q) => q * a); }
    out[v * 3] = col[0]; out[v * 3 + 1] = col[1]; out[v * 3 + 2] = col[2];
  }
  return out;
}

/**
 * Per-vertex coat effects: x = where sweat shows (a damp sheen on the neck, behind the elbows, under the girth and
 * saddle, down the flanks, between the hind legs; 0..1, scaled at run time by the horse's `sweat`), y = dust
 * (rougher, matte: the lower legs), z = where lather whips up once the horse is hot: where the harness and the
 * legs rub (the neck under the reins and collar, the girth, between the hind legs, under the breeching).
 * `work` (0..1) is kept for callers that bake a fixed level in.
 */
export function coatFx(pos: Float32Array, part: Uint8Array, k = 1, work = 1): Float32Array {
  const out = new Float32Array((pos.length / 3) * 3);
  for (let v = 0; v < pos.length / 3; v++) {
    const x = pos[v * 3], y = pos[v * 3 + 1] / k, z = pos[v * 3 + 2] / k, p = part[v];
    let sw = 0, la = 0;
    if (p === PART_ID.neck) {
      sw = Math.max(sw, sst(1.15, 1.4, y) * sst(1.8, 1.55, y) * 0.85);
      la = Math.max(la, sst(1.2, 1.35, y) * sst(1.6, 1.45, y) * sst(0.12, 0.2, Math.abs(x)) * 0.9); // the sides, under the reins
    }
    if (p === PART_ID.body) {
      const girth = Math.exp(-(((z + 0.45) / 0.12) ** 2) - (((y - 0.95) / 0.12) ** 2));
      sw = Math.max(sw, girth); // girth, behind the elbows
      sw = Math.max(sw, Math.exp(-(((z + 0.1) / 0.3) ** 2) - (((y - 1.5) / 0.08) ** 2)) * 0.7); // under the saddle
      sw = Math.max(sw, sst(0.9, 1.1, y) * sst(1.45, 1.2, y) * sst(-0.7, -0.4, z) * sst(0.55, 0.3, z) * 0.55); // the flanks
      sw = Math.max(sw, Math.exp(-(((z + 0.55) / 0.2) ** 2) - (((y - 1.15) / 0.25) ** 2)) * 0.6); // the shoulder
      const between = Math.exp(-(((z - 0.55) / 0.12) ** 2) - ((Math.abs(x) - 0.08) / 0.07) ** 2 - (((y - 1.0) / 0.12) ** 2));
      sw = Math.max(sw, between); // between the hind legs
      la = Math.max(la, girth * 0.9, between, Math.exp(-(((z - 0.75) / 0.12) ** 2) - (((y - 1.06) / 0.08) ** 2)) * 0.7); // ... and the breeching
    }
    const n = noise3(x * 12, y * 12, z * 12, 5);
    out[v * 3] = Math.min(1, sw * work * (0.7 + 0.6 * n));
    const leg = p === PART_ID.legF || p === PART_ID.legH || p === PART_ID.hoof;
    out[v * 3 + 1] = sst(0.42, 0.04, y) * (leg ? 1 : 0.3);
    out[v * 3 + 2] = Math.min(1, la * (0.6 + 0.8 * noise3(x * 25, y * 25, z * 25, 9)));
  }
  return out;
}

/** Mane/tail colour (linear) with per-lock variation. */
export function hairColour(c: Coat, t: number, lock: number): [number, number, number] {
  const base = lin(c.mane);
  const n = noise3(lock * 0.37, t * 3, 0.5, c.seed);
  let col = base.map((q) => q * (0.75 + n * 0.5)) as [number, number, number];
  if (c.id === 'piebald' && n > 0.62) col = lin(0xdcd6cc);
  if (c.id === 'chestnut') col = mixc(col, lin(0xa86a3a), t * 0.4) as [number, number, number]; // sun-bleached ends
  if (c.id === 'bay' || c.id === 'darkBay') col = mixc(col, lin(0x3a2418), t * 0.35) as [number, number, number]; // rusty, sunburnt ends
  return col;
}
