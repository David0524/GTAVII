/**
 * What the wholesale trade leaves on the sidewalk by its doors: cartons stacked chest high, cloth bales tied with rope, a two-wheel
 * hand truck. Same kit and materials as the curb's trash (exteriors/props.ts), so nothing new is loaded. Local frame: x along the wall,
 * +z to the street, the wall behind (z < 0). Placed by tools/streets/shopWork.ts.
 */
import type { Kit } from '../exteriors/kit';
import { cardboard, carton, cartons } from './cartonKit';

type C3 = [number, number, number];
const rnd = (seed: number, i: number) => { const s = Math.sin((seed + 1) * 12.9 + i * 78.2) * 43758.5; return s - Math.floor(s); };

/** shipping cartons in two or three piles, 0.6 to 1.3 m high, not quite square on each other; tied, printed, a corner gone, the top one open */
export function stack(k: Kit, lod: 0 | 1 | 2, seed = 0) {
  let x = -0.6; const piles = 2 + (seed % 2), S = seed * 11 + 3; k.grime = 1;
  for (let p = 0; p < piles; p++) {
    const w = piles === 3 ? 0.38 : 0.55 + rnd(S, p) * 0.05, high = 1 + Math.floor(rnd(S, p + 4) * 3), kind = Math.floor(rnd(S, p + 60) * 5), print = Math.floor(rnd(S, p + 64) * 4) as 0 | 1 | 2 | 3; let y = 0;
    for (let i = 0; i < high; i++) { const n = p * 7 + i, last = i === high - 1, t = 0.3 + rnd(S, n) * 0.12, crush = rnd(S, n + 20) < 0.3 ? 0.12 + rnd(S, n + 30) * 0.2 : 0.03;
      carton(k, { x: x + w / 2 + (i ? (rnd(S, n + 40) - 0.5) * 0.05 : 0), y, z: i ? (rnd(S, n + 50) - 0.5) * 0.04 : 0, w, d: 0.38 + rnd(S, n + 10) * 0.05, t, turn: i ? (rnd(S, n + 55) - 0.5) * 0.12 : 0, seed: S + n, crush: last ? crush : Math.min(crush, 0.06), open: last && rnd(S, n + 70) < 0.35, flap: 0.1, tie: rnd(S, n + 80) < 0.4, wet: i ? 0 : 0.35, print, board: rnd(S, n + 90) < 0.75 ? kind : (kind + 1) % 5 }, lod); y += t * (1 - (last ? crush : Math.min(crush, 0.06)) * 0.4); }
    x += w + 0.03;
  }
  k.col = null; k.grime = 1;
}

/** burlap bales, two on the ground and one across them, each with two turns of rope */
export function bales(k: Kit, lod: 0 | 1 | 2, seed = 0) {
  const n = 2 + (seed % 2), one = (x: number, y: number, w: number, t: number, d: number, c: number) => {
    k.col = [0.2 * c, 0.15 * c, 0.09 * c]; k.grime = 1;
    const e = 0.05; // the edges pulled round by the rope
    k.box('roofkit', x - w, x + w, y + e, y + t - e, -d, d, lod === 2 ? ['bottom'] : ['top', 'bottom'], 1, 0.7);
    if (lod === 2) { k.box('roofkit', x - w + e, x + w - e, y, y + t, -d + e, d - e, ['bottom'], 1, 0.7); return; }
    for (const s of [-1, 1]) k.poly('roofkit', [[x - w, y + t - e, s * d], [x + w, y + t - e, s * d], [x + w - e, y + t, s * (d - e)], [x - w + e, y + t, s * (d - e)]], [0, 0.7, s * 0.7]);
    for (const s of [-1, 1]) k.poly('roofkit', [[x + s * w, y + t - e, -d], [x + s * w, y + t - e, d], [x + s * (w - e), y + t, d - e], [x + s * (w - e), y + t, -d + e]], [s * 0.7, 0.7, 0]);
    k.poly('roofkit', [[x - w + e, y + t, d - e], [x + w - e, y + t, d - e], [x + w - e, y + t, -d + e], [x - w + e, y + t, -d + e]], [0, 1, 0]);
    k.box('roofkit', x - w + e, x + w - e, y, y + e, -d + e, d - e, ['top', 'bottom'], 0.7, 0.6);
    k.col = [0.27, 0.21, 0.13]; for (const q of [-0.5, 0.48]) k.box('roofkit', x + q * w - 0.009, x + q * w + 0.009, y + 0.01, y + t + 0.008, -d - 0.008, d + 0.008, ['bottom'], 1, 0.8);
  };
  one(-0.43, 0, 0.35, 0.44, 0.235, 0.85); one(0.41, 0, 0.37, 0.36, 0.21, 1.2); if (n > 2) one(-0.2, 0.44, 0.36, 0.37, 0.2, 1.02);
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
export const WORK: Record<string, { half: number; deep: number; r: number }> = { stack: { half: 0.65, deep: 0.5, r: 0.55 }, bales: { half: 0.8, deep: 0.48, r: 0.6 }, handtruck: { half: 0.3, deep: 0.5, r: 0.3 }, cardboard: { half: 0.6, deep: 0.58, r: 0.5 } };
/** what a person or a car bumps into: upright posts inside the goods (Physics.addPosts). The curb's bags, cans and cartons have none: a car pushes those aside */
export function workPosts(items: readonly (readonly [string, number, number, number, ...unknown[]])[], ground: (x: number, z: number) => number): { x: number; y: number; z: number; r: number; h: number }[] {
  const P: Record<string, [number[], number, number]> = { stack: [[-0.36, 0, 0.36], 0.21, 0.95], bales: [[-0.52, 0, 0.52], 0.23, 0.6], handtruck: [[0], 0.22, 1.2] };
  return items.flatMap(([t, x, z, yaw]) => { const p = P[t]; return p ? p[0].map((s) => { const a = x + Math.cos(yaw) * s, b = z - Math.sin(yaw) * s; return { x: a, y: ground(a, b), z: b, r: p[1], h: p[2] }; }) : []; });
}
export const WORK_BUILDERS: Record<string, (k: Kit, lod: 0 | 1 | 2, seed?: number) => void> = { stack, bales, handtruck, cartons, cardboard };
