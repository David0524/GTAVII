/**
 * The two bronzes on Duffy Square, both looking down the square to the south: the chaplain of 1937, near eight feet tall, in uniform, his helmet at his feet
 * and a book in his hands, before a Celtic cross of polished green granite more than seventeen feet high (the city's press office, 2001; the parks
 * department's own words as other pages quote them); and nearer W 46th Street the song-and-dance man of 1959, 8 ft 7 in. Sizes of figures and cross are on
 * record; the pedestals and the exact spots are by eye. The figures are sculpted fresh, no likeness (tools/exteriors/duffy.py).
 */
import type { BuildingSpec, FacadeTools } from '../facade';
import type { Kit, MatKey } from '../kit';
import { begin, paint } from '../herald/mercys';
import { set } from '../midtown42/library';
import type { Lod, P2, V3 } from '../midtown42/theater';
import { CHAPLAIN, CHAPLAIN_FAR, CHAPLAIN_NEAR, SHOWMAN, SHOWMAN_FAR, SHOWMAN_NEAR } from './bronzeMesh';

const R: MatKey = 'roofkit', BRONZE: V3 = [0.1, 0.105, 0.075], GREEN: V3 = [0.075, 0.1, 0.083], GRAY: V3 = [0.36, 0.35, 0.33];
const block = (k: Kit, s: number, w: number, y0: number, y1: number, d0: number, d1: number, c: V3) => { paint(c, 1); k.box(R, s - w / 2, s + w / 2, y0, y1, d0, d1, ['bottom'], 1, 0.7); };
/** ring segments between the arms, seen from the front, the back and the rim */
function ring(k: Kit, s: number, y: number, r0: number, r1: number, d0: number, d1: number, lod: Lod) { const n = lod ? 3 : 6; paint(GREEN, 1); for (let q = 0; q < 4; q++) for (let i = 0; i < n; i++) { const a = q * (Math.PI / 2) + 0.3 + ((Math.PI / 2 - 0.6) * i) / n, b = a + (Math.PI / 2 - 0.6) / n, p = (r: number, t: number, d: number): V3 => [s + r * Math.cos(t), y + r * Math.sin(t), d], m = (a + b) / 2, o: V3 = [Math.cos(m), Math.sin(m), 0];
  k.poly(R, [p(r0, a, d1), p(r1, a, d1), p(r1, b, d1), p(r0, b, d1)], [0, 0, 1]); if (lod === 2) continue; k.poly(R, [p(r0, b, d0), p(r1, b, d0), p(r1, a, d0), p(r0, a, d0)], [0, 0, -1]); k.poly(R, [p(r1, a, d1), p(r1, a, d0), p(r1, b, d0), p(r1, b, d1)], o); k.poly(R, [p(r0, b, d1), p(r0, b, d0), p(r0, a, d0), p(r0, a, d1)], [-o[0], -o[1], 0]); } }
function cross(k: Kit, s: number, d: number, lod: Lod) { const y = 4.28, t = 0.17; block(k, s, 1.25, 0.36, 0.95, d - 0.34, d + 0.34, GREEN); for (const [w, a, b] of [[0.72, 0.95, 2.4], [0.64, 2.4, y - 0.27], [0.56, y + 0.27, 5.3]] as V3[]) block(k, s, w, a, b, d - t, d + t, GREEN); block(k, s, 1.95, y - 0.27, y + 0.27, d - t, d + t, GREEN); ring(k, s, y, 0.56, 0.76, d - t * 0.7, d + t * 0.7, lod);
  if (lod < 2) { const C: V3 = [0.13, 0.16, 0.135]; paint(C, 1); for (const [a, b, p, q] of [[-0.2, 0.2, 1.05, y - 0.3], [-0.2, 0.2, y + 0.3, 5.18], [-0.86, 0.86, y - 0.17, y + 0.17]]) k.wall(R, s + a, s + b, p, q, d + t + 0.012); paint(GREEN, 1); const e = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [s + 0.13 * Math.cos((i * Math.PI) / 4), y + 0.13 * Math.sin((i * Math.PI) / 4), d + t + 0.03] as V3); k.poly(R, e, [0, 0, 1]); } }
const statue = (id: string, name: string, gameId: number, x: number, z: number, top: number, build: (k: Kit, lod: Lod) => void): BuildingSpec => { const W: [P2, P2][] = [[[x - 2, z + 1.5], [x + 2, z + 1.5]], [[x + 2, z + 1.5], [x + 2, z - 1.5]], [[x + 2, z - 1.5], [x - 2, z - 1.5]], [[x - 2, z - 1.5], [x - 2, z + 1.5]]];
  return { id, name, address: 'Duffy Square', gameId, bbox: [x - 2, x + 2, z - 1.5, z + 1.5], collapse: 'bbox', floors: [{ kind: 'single', h: top }], cornice: { h: 0, proj: 0 }, roofH: top, reveal: 0.1, tint: {}, ownSigns: true, seat: [[x, z]], host: [-605, -1850], faces: W.map(([a, b]) => ({ a, b, kind: 'street' as const })),
    build: (k, oy, lod, t: FacadeTools) => { begin(k, lod, t, gameId); const { fr } = t.frameFor([x - 2, z], [x + 2, z], oy); k.f = fr; build(k, lod); paint(null, 1); k.resetState(); },
    proxy: (k, oy, t) => { const { fr } = t.frameFor([x - 2, z], [x + 2, z], oy); k.f = fr; for (const d of [-0.3, 0.3]) { k.wall('shadow', 1.55, 2.45, 0, top, d); k.wall('shadow', 1.2, 2.8, 0, 1.4, d); } } }; };
const chaplain = statue('duffy_statue', 'The chaplain of the Fighting 69th', 920221, -626, -1908, 5.3, (k, lod) => { block(k, 2, 4, -0.3, 0.18, -1.5, 1.5, GRAY); block(k, 2, 3.2, 0.18, 0.36, -1.15, 1.15, GRAY); cross(k, 2, -0.55, lod); block(k, 2, 1.5, 0.36, 0.62, -0.2, 0.95, GREEN); block(k, 2, 1.24, 0.62, 1.5, -0.1, 0.84, GREEN); block(k, 2, 1.36, 1.5, 1.62, -0.16, 0.9, GREEN); set(k, [CHAPLAIN_NEAR, CHAPLAIN, CHAPLAIN_FAR][lod], 2, 1.63, 0.28, 1.28, 1, BRONZE); });
const showman = statue('cohan_statue', 'The song-and-dance man', 920222, -621.5, -1889.5, 4.5, (k, lod) => { block(k, 2, 2.6, -0.3, 0.2, -1.3, 1.3, GRAY); block(k, 2, 1.5, 0.2, 0.55, -0.72, 0.78, GRAY); block(k, 2, 1.2, 0.55, 1.72, -0.55, 0.62, GRAY); block(k, 2, 1.36, 1.72, 1.86, -0.63, 0.7, GRAY); set(k, [SHOWMAN_NEAR, SHOWMAN, SHOWMAN_FAR][lod], 2, 1.865, -0.05, 1.38, 1, BRONZE); if (lod < 2) { paint(BRONZE, 1); k.box(R, 1.6, 2.4, 0.9, 1.4, 0.62, 0.645, ['back']); } });
export const BRONZES: Record<string, BuildingSpec> = { duffy_statue: chaplain, cohan_statue: showman };
