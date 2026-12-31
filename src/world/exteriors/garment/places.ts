/**
 * Two small places the story needs.
 * - The open parking lot on W 37th beside 484 Ninth, with its attendant's booth (building research 2, docs/research/buildings/761; city tax photograph of
 *   1983 to 1988: whether it was already cleared in 1974 is not known). Cars are the vehicles chat's and sim's; the bays they fit are PARKING.
 * - The window on W 38th where the bolt of silk comes loose (narrative/WONDERS.md, 9): a sash thrown up, a pole over the sill with a rope. The cloth is
 *   the streets chat's (src/world/streets/fallingSilk.ts).
 */
import type { BuildingSpec, FaceSpec, FacadeTools } from '../facade';
import type { Kit } from '../kit';
import { line } from './signs';

type P2 = [number, number]; type V3 = [number, number, number];
/** world x (west, east) and z (street, back) of the lot */
export const LOT = { x: [-1110.7, -1094.9] as P2, z: [-1159.1, -1185.6] as P2 };
/** where cars stand, packed as an attendant packs them, four deep with no lane left (the back row first): the middle of each, facing (-sin yaw, -cos yaw);
 *  2.2 m wide, 5.5 m long: mirrors folded, bumper to bumper */
export const PARKING: { x: number; z: number; yaw: number }[] = [-1182.6, -1177.1, -1171.6].flatMap((z) => Array.from({ length: 7 }, (_, i) => ({ x: +(-1109.45 + i * 2.24).toFixed(2), z, yaw: 0 }))).concat(Array.from({ length: 5 }, (_, i) => ({ x: +(-1109.45 + i * 2.24).toFixed(2), z: -1166.1, yaw: 0 }))); // (and a front row that has to be moved first; the booth stands beside it)
const bare = { address: '', collapse: 'faces' as const, floors: [{ kind: 'single' as const, h: 0.1 }], cornice: { h: 0, proj: 0 }, reveal: 0, faces: [], blades: [] };

export function parkingLot(gameId: number): BuildingSpec {
  const [x0, x1] = LOT.x, [z0, z1] = LOT.z;
  return { ...bare, id: 'garment_lot761', name: 'parking lot, W 37th', gameId, bbox: [x0, x1, z1, z0], roofH: 4, seat: [[x0, z0], [x1, z0]], proxy: () => { /* a booth and a fence */ },
    build: (k: Kit, oy: number, lod: 0 | 1 | 2, t: FacadeTools) => {
      const y = (x: number, z: number) => (t.groundAt(x, z) ?? oy - 0.15) + 0.15; k.resetState();
      // patched asphalt, oil in the bays, and worn white lines
      const nx = lod === 2 ? 1 : 3, nz = lod === 2 ? 2 : 6; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = x0 + ((x1 - x0) * i) / nx, b = x0 + ((x1 - x0) * (i + 1)) / nx, c = z0 + ((z1 - z0) * j) / nz, d = z0 + ((z1 - z0) * (j + 1)) / nz; k.grime = 0.8 + ((i * 7 + j * 5) % 4) * 0.06; k.worldPoly('roof', [[a, y(a, c) + 0.025, c], [b, y(b, c) + 0.025, c], [b, y(b, d) + 0.025, d], [a, y(a, d) + 0.025, d]], [0, 1, 0]); }
      if (lod < 2) { const h = 0.034; k.rgb = [0.34, 0.33, 0.3]; for (let i = 0; i <= 6; i++) { const x = -1110.6 + i * 2.6; /* (nobody has parked by the lines for years) */ k.worldPoly('roofkit', [[x - 0.05, y(x, -1168) + h, -1168], [x + 0.05, y(x, -1168) + h, -1168], [x + 0.05, y(x, z1) + h, z1 + 0.1], [x - 0.05, y(x, z1) + h, z1 + 0.1]], [0, 1, 0]); }
        k.rgb = [0.02, 0.019, 0.018]; for (const p of PARKING) k.worldPoly('roofkit', Array.from({ length: 7 }, (_, i): V3 => { const a = (-i / 7) * Math.PI * 2, r = 0.3 + 0.2 * Math.abs(Math.sin(i * 2.3 + p.z + p.x)); return [p.x + Math.cos(a) * r, y(p.x, p.z) + 0.033, p.z - 1.3 + Math.sin(a) * r * 1.4]; }), [0, 1, 0]);
        // where cars wait for the attendant: old drips run together, a patch of newer asphalt, tire marks to the gate
        const blot = (x: number, z: number, r: number, c: V3, h2: number) => { k.rgb = c; k.worldPoly('roofkit', Array.from({ length: 9 }, (_, i): V3 => { const a = (-i / 9) * Math.PI * 2, q = r * (0.7 + 0.3 * Math.abs(Math.sin(i * 2.7 + x * 3 + z))); return [x + Math.cos(a) * q, y(x, z) + h2, z + Math.sin(a) * q * 1.25]; }), [0, 1, 0]); };
        for (const [x, z, r] of [[-1104.2, -1161.6, 0.85], [-1102.3, -1163.4, 0.6], [-1100.9, -1161, 0.45], [-1106.3, -1163.8, 0.55], [-1099.2, -1164.6, 0.7], [-1103.2, -1165.4, 0.4], [-1108.3, -1162, 0.5]]) { blot(x, z, r, [0.034, 0.032, 0.03], 0.031); blot(x + 0.08, z - 0.05, r * 0.55, [0.014, 0.013, 0.012], 0.035); }
        k.rgb = [0.028, 0.028, 0.03]; for (const x of [-1103.9, -1102.5]) k.worldPoly('roofkit', [[x, y(x, z0) + 0.03, z0], [x + 0.2, y(x, z0) + 0.03, z0], [x + 0.35, y(x, -1165) + 0.03, -1165], [x + 0.15, y(x, -1165) + 0.03, -1165]], [0, 1, 0]); } k.rgb = null;
      // pipe rail along the sidewalk, open for 5.5 m in the middle
      const f0 = y(x0, z0), rail = (a: number, b: number) => { const L = b - a; k.f = t.frameFor([a, z0], [b, z0], y((a + b) / 2, z0)).fr; k.col = [0.34, 0.27, 0.07]; k.grime = 0.8; for (const h of [0.5, 0.95]) k.box('paint', 0, L, h - 0.03, h + 0.03, -0.03, 0.03, []); for (let i = 0; i <= Math.ceil(L / 1.8); i++) { const s = Math.min(L - 0.04, Math.max(0.04, (L * i) / Math.ceil(L / 1.8))); k.box('paint', s - 0.04, s + 0.04, -0.2, 1.0, -0.04, 0.04, []); } k.col = null; }; void f0; rail(x0 + 0.1, -1105.6); rail(-1100, x1 - 0.1);
      // the attendant's booth: boards painted dark green years ago, a window on two sides, a stovepipe
      { const w = 1.7, d = 2.1, bx = x1 - 0.5 - w, bz = z0 - 1.2; k.f = t.frameFor([bx, bz], [bx + w, bz], y(bx + w / 2, bz)).fr; const G: V3 = [0.055, 0.075, 0.055]; k.grime = 0.85; k.col = G; k.box('paint', 0, w, -0.2, 2.35, -d, 0, ['bottom']); k.col = [0.05, 0.05, 0.048]; k.box('paint', -0.18, w + 0.18, 2.35, 2.47, -d - 0.18, 0.28, []);
        k.col = [0.06, 0.075, 0.085]; k.wall('paint', 0.18, w - 0.18, 1.05, 1.95, 0.012); if (lod < 2) { k.col = [0.36, 0.35, 0.31]; for (const [a, b, c, e] of [[0.12, w - 0.12, 1.0, 1.06], [0.12, w - 0.12, 1.94, 2.0], [0.12, 0.19, 1.0, 2.0], [w - 0.19, w - 0.12, 1.0, 2.0], [w / 2 - 0.03, w / 2 + 0.03, 1.0, 2.0]]) k.box('paint', a, b, c, e, 0, 0.03); k.box('paint', 0.1, w - 0.1, 0.95, 1.0, 0, 0.16); k.col = [0.12, 0.12, 0.115]; k.cyl('paint', w - 0.35, -d + 0.4, 2.4, 3.3, 0.06, 0.06, 7); }
        // its west side, toward the entrance: the door and the rates
        k.f = t.frameFor([bx, bz - d], [bx, bz], y(bx, bz)).fr; k.col = [0.07, 0.09, 0.068]; k.wall('paint', 0.2, 0.95, 0, 2.0, 0.012); k.col = [0.52, 0.5, 0.43]; k.wall('roofkit', 1.12, 1.95, 1.0, 2.0, 0.014); if (lod < 2) { k.col = [0.25, 0.04, 0.03]; line(k, 'PARK', 1.535, 1.72, 0.02, 0.17, 0.7); k.col = [0.04, 0.04, 0.045]; line(k, 'ALL DAY', 1.535, 1.45, 0.02, 0.12, 0.7); line(k, '$2.50', 1.535, 1.14, 0.02, 0.2, 0.7); } }
      // the keys on their board beside the door, and the chair he sits on when it is quiet
      { const bx = x1 - 0.5 - 1.7, bz = z0 - 1.2, g = y(bx - 0.5, bz); k.f = t.frameFor([bx, bz - 2.1], [bx, bz], g).fr; if (lod < 2) { k.col = [0.24, 0.16, 0.09]; k.box('paint', 0.98, 1.09, 0.95, 1.95, 0, 0.03); for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) if ((i * 5 + j * 3) % 7) { k.col = [0.5, 0.48, 0.4]; k.wall('roofkit', 0.99 + j * 0.05, 1.025 + j * 0.05, 1.05 + i * 0.145, 1.12 + i * 0.145, 0.036); }
          k.col = [0.27, 0.28, 0.27]; const cs = 1.45, cd = 0.55; k.box('paint', cs - 0.21, cs + 0.21, 0.43, 0.46, cd - 0.2, cd + 0.2, []); k.box('paint', cs - 0.21, cs + 0.21, 0.62, 0.86, cd - 0.23, cd - 0.2, []); for (const a of [-0.19, 0.17]) { k.bar('paint', [cs + a, 0, cd + 0.22], [cs + a, 0.88, cd - 0.24], 0.024); k.bar('paint', [cs + a, 0, cd - 0.24], [cs + a, 0.45, cd + 0.16], 0.024); } k.col = null; } }
      // the sign on two pipes over the rail
      { const a = x0 + 0.5, w = 3.4; k.f = t.frameFor([a, z0 - 0.3], [a + w, z0 - 0.3], y(a + w / 2, z0)).fr; k.col = [0.2, 0.2, 0.19]; k.grime = 0.8; for (const s of [0.3, w - 0.3]) k.cyl('paint', s, 0, -0.2, 3.9, 0.05, 0.05, lod === 2 ? 4 : 8); k.col = [0.5, 0.48, 0.41]; k.box('roofkit', 0, w, 2.55, 3.8, 0.05, 0.12, [], 0.95, 0.8); if (lod < 2) { k.col = [0.27, 0.045, 0.035]; line(k, 'PARKING', w / 2, 3.12, 0.127, 0.45, w - 0.4); k.col = [0.04, 0.04, 0.045]; line(k, 'CARS & TRUCKS', w / 2, 2.72, 0.127, 0.22, w - 0.4); } }
      k.resetState();
    } };
}

/** the silk's window: house 2689, fourth floor over W 38th */
export const SILK = { gameId: 2689, floor: 3, window: 4 };
export function silkWindow(of: BuildingSpec, f: FaceSpec): BuildingSpec & { sill: { s: number; y: number } } {
  const L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]), q = of.floors[SILK.floor], foot = of.floors.slice(0, SILK.floor).reduce((n, v) => n + v.h, 0), y0 = foot + (q.sill ?? 0.75), y1 = foot + (q.head ?? q.h - 0.7), m = f.margin ?? 0.8, n = Math.max(1, Math.round((L - 2 * m) / (f.bay ?? 3.7))), bw = (L - 2 * m) / n, w = q.w ?? 0.92;
  const all = Array.from({ length: n }, (_, i) => m + (i + 0.5) * bw).flatMap((c) => (q.kind === 'paired' ? [c - 0.21 - w / 2, c + 0.21 + w / 2] : [c])), s = all[Math.min(SILK.window, all.length - 1)], mid = y0 + (y1 - y0) * 0.55, D = -of.reveal;
  return { ...bare, id: 'garment_silk', name: 'the open window, W 38th', gameId: of.gameId, bbox: of.bbox, roofH: 1, seat: of.seat ?? of.faces.flatMap((v) => [v.a, v.b]), sill: { s, y: y0 }, proxy: () => { /* nothing one sees */ },
    build: (k: Kit, oy: number, lod: 0 | 1 | 2, t: FacadeTools) => {
      if (lod === 2) return; k.f = t.frameFor(f.a, f.b, oy).fr; k.resetState();
      k.col = [0.012, 0.012, 0.013]; k.wall('roofkit', s - w / 2 + 0.04, s + w / 2 - 0.04, y0 + 0.02, mid, D + 0.02); // the lower sash is up: the dark of the cutting room
      k.col = [0.3, 0.27, 0.2]; k.grime = 0.8; k.box('roofkit', s - w / 2 + 0.02, s + w / 2 - 0.02, mid - 0.05, mid + 0.05, D + 0.01, D + 0.06); // its rail
      k.col = [0.24, 0.15, 0.08]; k.bar('roofkit', [s + 0.3, y0 + 0.86, D], [s, y0 + 0.93, 0.62], 0.07); k.bar('roofkit', [s - 0.3, y0 + 0.86, D], [s, y0 + 0.93, 0.62], 0.05); // a hoist pole and its brace, out through the opening
      k.col = [0.1, 0.1, 0.095]; k.box('roofkit', s - 0.05, s + 0.05, y0 + 0.78, y0 + 0.92, 0.45, 0.55, []); // the block; the rope runs back in over the sill
      k.col = [0.36, 0.3, 0.2]; k.bar('roofkit', [s + 0.02, y0 + 0.8, 0.5], [s + 0.1, y0 + 0.04, 0.05], 0.025); k.bar('roofkit', [s + 0.1, y0 + 0.04, 0.05], [s + 0.14, y0 + 0.02, D + 0.03], 0.025);
      k.resetState();
    } };
}
