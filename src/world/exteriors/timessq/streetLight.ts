/**
 * The signs' own light on street and sidewalk: red before the clothier's block, white under the boards, worked out once per 2.5 m from the signs' list of
 * lit rectangles with houses in the way (tools/exteriors/timessq_street.ts -> streetGrid.ts). Drawn as one soft sheet in the kit's 'pavespill', no light
 * object, no texture. Low goes without. An interim: when the light bake holds these signs, SIGNS_BAKED in ../nodes.ts hands over to it.
 */
import type { BuildingSpec } from '../facade';
import { FULL, STEP, s42, s43, s44, s45, s46, s47 } from './streetGrid';

const sheet = (id: string, base: BuildingSpec, S: { x0: number; z0: number; nx: number; nz: number; c: string }): BuildingSpec => ({ id, name: 'The light of the signs on the street', address: base.address, gameId: base.gameId, bbox: base.bbox, seat: base.seat, host: base.host, collapse: 'faces', floors: [{ kind: 'single', h: 0.1 }], cornice: { h: 0, proj: 0 }, roofH: 0.2, reveal: 0, faces: [], tint: {}, ownSigns: true,
  build: (k, oy, lod, t) => { if (lod === 2) return; const c = Uint8Array.from(atob(S.c), (q) => q.charCodeAt(0)), B = k.buf('pavespill'), at = new Map<number, number>(), v = (i: number, j: number) => { const q = j * S.nx + i; let n = at.get(q); if (n === undefined) { n = B.vc; at.set(q, n); const x = S.x0 + i * STEP, z = S.z0 + j * STEP, h = t.groundAt(x, z); B.p.push(x, (h ?? oy - 0.15) + 0.17, z); B.n.push(0, 1, 0); B.uv.push(0, 1000); for (let e = 0; e < 3; e++) B.c.push((c[q * 3 + e] / 255) ** 2 * FULL); } return n; }, on = (i: number, j: number) => { const q = (j * S.nx + i) * 3; return Math.max(c[q], c[q + 1], c[q + 2]) > 30; };
    for (let j = 0; j + 1 < S.nz; j++) for (let i = 0; i + 1 < S.nx; i++) if ((on(i, j) ? 1 : 0) + (on(i + 1, j) ? 1 : 0) + (on(i, j + 1) ? 1 : 0) + (on(i + 1, j + 1) ? 1 : 0) > 1) { const a = v(i, j), b = v(i + 1, j), d = v(i, j + 1), e = v(i + 1, j + 1); B.idx.push(a, d, e, a, e, b); } } });
/** [group it loads with, its part] */
export const streetLight = (at: (id: string) => BuildingSpec): [string, BuildingSpec][] => [['row1970', sheet('ts_light_42', at('row1970'), s42)], ['broadway1500', sheet('ts_light_43', at('broadway1500'), s43)], ['row1440', sheet('ts_light_44', at('row1440'), s44)], ['ts_state', sheet('ts_light_45', at('ts_state'), s45)], ['ts_1560', sheet('ts_light_46', at('ts_1560'), s46)], ['ts_w47', sheet('ts_light_47', at('ts_w47'), s47)]];
