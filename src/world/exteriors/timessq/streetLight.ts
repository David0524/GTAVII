/**
 * The signs' own light on street and sidewalk: red before the clothier's block, white under the boards, worked out once per 2.5 m from the signs' list of
 * lit rectangles with houses in the way (tools/exteriors/timessq_street.ts -> streetGrid.ts). Drawn as one soft sheet in the kit's 'pavespill', no light
 * object, no texture. Low goes without. An interim: when the light bake holds these signs, SIGNS_BAKED in ../nodes.ts hands over to it.
 */
import type { BuildingSpec } from '../facade';
import { FULL, STEP, s42, s43, s44, s45, s46, s47 } from './streetGrid';

type Grid = { x0: number; z0: number; nx: number; nz: number; c: string; /** 1 where a sidewalk or an island lies, a curb higher than the road */ up: string };
/** `host`: the piece of the map that calls for it; a sheet cuts no house, so nothing else would. */
/** each sheet is a part of its own, as wide as the ground it lights: hung on a house it went dark whenever that house stood behind the eye */
const sheet = (id: string, S: Grid, host: [number, number]): BuildingSpec => { const b: BuildingSpec['bbox'] = [S.x0, S.x0 + (S.nx - 1) * STEP, S.z0 - 25, S.z0 + (S.nz - 1) * STEP + 25] /* (wider than the sheet: a part that lies behind the eye by its box is not drawn, and the ground at one's feet belongs to it) */, mid: [number, number] = [-606, (b[2] + b[3]) / 2];
  return { id, name: 'The light of the signs on the street', address: '', gameId: 0, bbox: b, seat: [mid], host, collapse: 'faces', floors: [{ kind: 'single', h: 0.1 }], cornice: { h: 0, proj: 0 }, roofH: 0.2, reveal: 0, faces: [], tint: {}, ownSigns: true,
    build: (k, oy, lod, t) => { const c = Uint8Array.from(atob(S.c), (q) => q.charCodeAt(0)), B = k.buf('pavespill'), at = new Map<number, number>(); if (lod === 2) { for (let i = 0; i < 3; i++) { B.p.push(mid[0], oy, mid[1]); B.n.push(0, 1, 0); B.uv.push(0, 1000); B.c.push(0, 0, 0); } B.idx.push(0, 1, 2); return; } // (Low goes without: one empty triangle, so that the part counts as there)
      const v = (i: number, j: number) => { const q = j * S.nx + i; let n = at.get(q); if (n === undefined) { n = B.vc; at.set(q, n); const x = S.x0 + i * STEP, z = S.z0 + j * STEP, h = t.groundAt(x, z); B.p.push(x, (h ?? oy - 0.15) + (S.up[q] === '1' ? 0.17 : 0.025) /* (lying at one height it ran over the feet of tires) */, z); B.n.push(0, 1, 0); B.uv.push(0, 1000); for (let e = 0; e < 3; e++) B.c.push((c[q * 3 + e] / 255) ** 2 * FULL); } return n; }, on = (i: number, j: number) => { const q = (j * S.nx + i) * 3; return Math.max(c[q], c[q + 1], c[q + 2]) > 22; };
      for (let j = 0; j + 1 < S.nz; j++) for (let i = 0; i + 1 < S.nx; i++) if ((on(i, j) ? 1 : 0) + (on(i + 1, j) ? 1 : 0) + (on(i, j + 1) ? 1 : 0) + (on(i + 1, j + 1) ? 1 : 0) > 1) { const a = v(i, j), b = v(i + 1, j), d = v(i, j + 1), e = v(i + 1, j + 1); B.idx.push(a, d, e, a, e, b); } } }; };
const HOST: [number, number] = [-605, -1850];
export const STREET_LIGHT: BuildingSpec[] = [sheet('ts_light_42', s42, [-606, -1590]), sheet('ts_light_43', s43, [-606, -1667]), sheet('ts_light_44', s44, [-606, -1750]), sheet('ts_light_45', s45, HOST), sheet('ts_light_46', s46, HOST), sheet('ts_light_47', s47, HOST)];
let grids: { S: Grid; c: Uint8Array }[] | null = null;
/** how bright the ground is made by the signs at a place in Times Square, 0 outside: what road or sidewalk throws back (color of the sheet above, 0 to about 0.12 a channel), as one number. For whoever sets
 *  the eye's opening at night: the square is a bright place, though the baked light does not know its signs yet */
export function signLightAt(x: number, z: number): number {
  grids ??= [s42, s43, s44, s45, s46, s47].map((S) => ({ S, c: Uint8Array.from(atob(S.c), (q) => q.charCodeAt(0)) }));
  for (const { S, c } of grids) { const u = (x - S.x0) / STEP, v = (z - S.z0) / STEP; if (u < 0 || v < 0 || u > S.nx - 1 || v > S.nz - 1) continue; const i = Math.round(u), j = Math.round(v), k = (j * S.nx + i) * 3; return [0.2126, 0.7152, 0.0722].reduce((n, w, e) => n + w * (c[k + e] / 255) ** 2 * FULL, 0); }
  return 0;
}
