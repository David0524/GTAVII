/**
 * La Perla de Cantón, 288 Eighth Avenue (narrative content/food.json `sit`; biz.perla_canton): a Cuban-Chinese lunch counter open to the avenue.
 * Nobody walks in. Exteriors draw all of it with their front (exteriors/chelsea/eighth.ts: the window, the steel counter, the five stools on the
 * sidewalk, the small room behind); this unit gives the game what belongs to it: who sits where, where the plate stands, where the cook stands, and
 * the counter as something solid. The numbers are the front's. Placed by tools/interiors/perla.ts, only together with that front.
 */
import { M, tint } from '../../kit/materials';
import { type GenCtx } from '../common';

/** world numbers (exteriors): the front's line and ends; along it from the south end: window from A to B, the middles of the stools */
export const PERLA = { x: -862.11, z0: -162.64, z1: -155.23, a: 0.55, b: 5.65, sill: 1.02, deep: 1.95, stools: [0, 1, 2, 3, 4].map((i) => 1.15 + i * 0.975), out: 0.78 } as const;

export function genPerla(c: GenCtx) {
  const { k } = c, q = PERLA, L = q.z1 - q.z0, X = (s: number) => L - s, walk = -0.015;
  const room = k.cell('interior.perla_canton', [X(q.b), 0, -1.1, X(q.a), 2.9, q.deep], 0, true); k.use(room);
  // the duckboard the cook stands on
  for (let x = X(q.b) + 0.25; x < X(q.a) - 0.3; x += k.low ? 0.24 : 0.12) k.box(x, 0.0, 0.62, x + 0.09, 0.03, 1.3, tint(M.wood, '#5a4632', { wear: 0.9 }), { occlude: false });
  k.collider({ c: [(X(q.a) + X(q.b)) / 2, q.sill / 2, 0.07], h: [(q.b - q.a) / 2 + 0.05, q.sill / 2, 0.43], yaw: 0, cover: true });
  q.stools.forEach((s, i) => {
    k.slot('perla_stool', X(s), walk, -q.out, 0, { pose: 'sit', seat: 0.72 });   // he faces the counter; the avenue is behind him, and before the camera that looks out over the plate
    k.marker('prop', X(s), q.sill, -0.14, `perla_plate ${i + 1}`);
  });
  k.slot('perla_cook', X((q.a + q.b) / 2), 0.03, 0.95, Math.PI, { hours: ['11:00', '23:00'] });
}
