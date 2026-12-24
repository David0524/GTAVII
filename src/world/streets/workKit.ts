/**
 * What the wholesale trade leaves on the sidewalk by its doors: cartons stacked chest high, cloth bales tied with rope, a two-wheel
 * hand truck. Same kit and materials as the curb's trash (exteriors/props.ts), so nothing new is loaded. Local frame: x along the wall,
 * +z to the street, the wall behind (z < 0). Placed by tools/streets/shopWork.ts.
 */
import type { Kit } from '../exteriors/kit';

type C3 = [number, number, number];
const CARD: C3[] = [[0.36, 0.25, 0.14], [0.3, 0.2, 0.11], [0.42, 0.31, 0.19], [0.33, 0.235, 0.145]];
const rnd = (seed: number, i: number) => { const s = Math.sin((seed + 1) * 12.9 + i * 78.2) * 43758.5; return s - Math.floor(s); };

/** closed shipping cartons in two or three piles, 0.6 to 1.25 m high, taped, not quite square on each other */
export function stack(k: Kit, lod: 0 | 1 | 2, seed = 0) {
  let x = -0.62; const piles = 2 + (seed % 2);
  for (let p = 0; p < piles; p++) {
    const w = piles === 3 ? 0.4 : 0.56 + rnd(seed, p) * 0.06, high = 1 + Math.floor(rnd(seed, p + 4) * 3); let y = 0;
    for (let i = 0; i < high; i++) {
      const t = 0.3 + rnd(seed, p * 7 + i) * 0.13, d = 0.19 + rnd(seed, p * 5 + i + 20) * 0.04, slip = i ? (rnd(seed, p * 3 + i + 40) - 0.5) * 0.05 : 0, x0 = x + slip, x1 = x + w + slip, z = slip * 0.8;
      k.col = CARD[(seed + p * 2 + i) % 4]; k.grime = 1; k.box('roofkit', x0, x1, y, y + t - 0.004, z - d, z + d, ['bottom'], 1, i ? 0.88 : 0.68);
      if (lod < 2) { k.col = [0.5, 0.42, 0.27]; k.box('roofkit', x0 - 0.001, x1 + 0.001, y + t - 0.09, y + t - 0.002, z - 0.03, z + 0.03, ['bottom', 'front', 'back']); } // tape over the lid, down both ends
      if (lod === 0) { k.col = [0.09, 0.075, 0.06]; const m = (x0 + x1) / 2; k.wall('roofkit', m - 0.11, m + 0.11, y + t * 0.52, y + t * 0.6, z + d + 0.002); k.wall('roofkit', m - 0.11, m + 0.03, y + t * 0.36, y + t * 0.42, z + d + 0.002); } // stencil, too small to read
      y += t;
    }
    x += w + 0.03;
  }
  k.col = null; k.grime = 1;
}

/** burlap bales, two on the ground and one across them, each with three turns of rope */
export function bales(k: Kit, lod: 0 | 1 | 2, seed = 0) {
  const n = 2 + (seed % 2), one = (x: number, y: number, w: number, t: number, d: number, c: number) => {
    k.col = [0.3 * c, 0.245 * c, 0.165 * c]; k.grime = 1;
    const e = 0.05; // the edges pulled round by the rope
    k.box('roofkit', x - w, x + w, y + e, y + t - e, -d, d, lod === 2 ? ['bottom'] : ['top', 'bottom'], 1, 0.7);
    if (lod === 2) { k.box('roofkit', x - w + e, x + w - e, y, y + t, -d + e, d - e, ['bottom'], 1, 0.7); return; }
    for (const s of [-1, 1]) k.poly('roofkit', [[x - w, y + t - e, s * d], [x + w, y + t - e, s * d], [x + w - e, y + t, s * (d - e)], [x - w + e, y + t, s * (d - e)]], [0, 0.7, s * 0.7]);
    for (const s of [-1, 1]) k.poly('roofkit', [[x + s * w, y + t - e, -d], [x + s * w, y + t - e, d], [x + s * (w - e), y + t, d - e], [x + s * (w - e), y + t, -d + e]], [s * 0.7, 0.7, 0]);
    k.poly('roofkit', [[x - w + e, y + t, d - e], [x + w - e, y + t, d - e], [x + w - e, y + t, -d + e], [x - w + e, y + t, -d + e]], [0, 1, 0]);
    k.box('roofkit', x - w + e, x + w - e, y, y + e, -d + e, d - e, ['top', 'bottom'], 0.7, 0.6);
    k.col = [0.4, 0.33, 0.21]; for (const q of [-0.55, 0, 0.55]) k.box('roofkit', x + q * w - 0.009, x + q * w + 0.009, y + 0.01, y + t + 0.008, -d - 0.008, d + 0.008, ['bottom'], 1, 0.8);
  };
  one(-0.4, 0, 0.37, 0.42, 0.235, 0.95); one(0.4, 0, 0.38, 0.39, 0.23, 1.08); if (n > 2) one(0.03, 0.4, 0.38, 0.4, 0.225, 1);
  k.col = null; k.grime = 1;
}

/** the two-wheel hand truck, tipped back against the wall: rails, three bars, curved handles, toe plate, rubber tires */
export function handtruck(k: Kit, lod: 0 | 1 | 2, seed = 0) {
  const paint: C3 = seed % 2 ? [0.1, 0.14, 0.11] : [0.28, 0.055, 0.04], H = 1.22, tip = 0.17;
  const P = (x: number, h: number): C3 => [x, 0.12 + h * Math.cos(tip), 0.02 - h * Math.sin(tip)], seg = lod === 0 ? 14 : lod === 1 ? 9 : 6;
  k.col = paint; k.grime = 0.8;
  for (const s of [-1, 1]) {
    k.bar('paint', P(s * 0.2, -0.08), P(s * 0.2, H), 0.032); k.bar('paint', P(s * 0.2, H), [s * 0.17, 0.12 + H * Math.cos(tip) + 0.05, -0.1 - H * Math.sin(tip) * 0.45], 0.028);
  }
  for (const h of lod === 2 ? [0.3, 0.9] : [0.12, 0.45, 0.8, 1.12]) k.bar('paint', P(-0.2, h), P(0.2, h), 0.024);
  k.col = [0.17, 0.165, 0.16]; k.box('paint', -0.21, 0.21, 0.004, 0.018, 0.02, 0.25, ['bottom']); k.bar('paint', [-0.27, 0.125, -0.03], [0.27, 0.125, -0.03], 0.022); // toe plate, axle
  for (const s of [-1, 1]) {
    k.col = [0.035, 0.035, 0.036]; k.lathe('paint', [s * 0.27 - 0.024, 0.125, -0.03], [1, 0, 0], [[0.112, 0], [0.125, 0.012], [0.125, 0.036], [0.112, 0.048]], seg, [true, true]);
    if (lod === 0) { k.col = [0.3, 0.29, 0.27]; k.lathe('paint', [s * 0.27 + s * 0.022 - (s < 0 ? 0.006 : 0), 0.125, -0.03], [1, 0, 0], [[0.06, 0], [0.06, 0.006]], 12, [true, true]); }
  }
  k.col = null; k.grime = 1;
}

/** half length along the wall, depth to the street (m), and the walkers' circle */
export const WORK: Record<string, { half: number; deep: number; r: number }> = { stack: { half: 0.65, deep: 0.46, r: 0.55 }, bales: { half: 0.8, deep: 0.48, r: 0.6 }, handtruck: { half: 0.3, deep: 0.5, r: 0.3 } };
/** what a person or a car bumps into: upright posts inside the goods (Physics.addPosts). The curb's bags, cans and cartons have none: a car pushes those aside */
export function workPosts(items: readonly (readonly [string, number, number, number, ...unknown[]])[], ground: (x: number, z: number) => number): { x: number; y: number; z: number; r: number; h: number }[] {
  const P: Record<string, [number[], number, number]> = { stack: [[-0.36, 0, 0.36], 0.21, 0.95], bales: [[-0.52, 0, 0.52], 0.23, 0.6], handtruck: [[0], 0.22, 1.2] };
  return items.flatMap(([t, x, z, yaw]) => { const p = P[t]; return p ? p[0].map((s) => { const a = x + Math.cos(yaw) * s, b = z - Math.sin(yaw) * s; return { x: a, y: ground(a, b), z: b, r: p[1], h: p[2] }; }) : []; });
}
export const WORK_BUILDERS: Record<string, (k: Kit, lod: 0 | 1 | 2, seed?: number) => void> = { stack, bales, handtruck };
