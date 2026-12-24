/**
 * The cloth cart of the Garment District, after the National Archives photograph of April 1973 (docs/refs/exteriors.md): a welded steel frame on
 * four casters, bolts of cloth laid flat with their ends out, a strap over the load. 1.5 m long, 0.6 m wide, for sim.racks().
 * One mesh in one plain vertex-colored material ('roofkit': no texture), so a street full of them is one instanced draw. Local space: origin on
 * the ground in the middle, +z the way it is pulled, y up, metres.
 */
import { Kit, frame, type Arrays } from '../kit';

type V3 = [number, number, number];
const CLOTH: V3[] = [[0.42, 0.36, 0.24], [0.3, 0.06, 0.055], [0.07, 0.12, 0.22], [0.4, 0.38, 0.34], [0.13, 0.2, 0.13], [0.36, 0.17, 0.09], [0.05, 0.05, 0.055], [0.24, 0.1, 0.2], [0.5, 0.42, 0.2], [0.2, 0.27, 0.3]];
export const CART = { length: 1.5, width: 0.6, height: 1.42 };
/** `variant` changes the load; lod 0 near (to about 25 m), 1 beyond */
export function buildClothCart(lod: 0 | 1, variant = 0): Arrays {
  const k = new Kit(); k.f = frame(0, 0, 0, 1, 0, 0, 1); k.resetState(); // s = x, d = z
  const rnd = (i: number) => { const v = Math.sin((variant + 1) * 12.9898 + i * 78.233) * 43758.5453; return v - Math.floor(v); }, W = CART.width / 2, L = CART.length / 2, STEEL: V3 = [0.1, 0.1, 0.098], deck = 0.24, top = 1.32;
  const M = 'roofkit' as const, bar = (a: V3, b: V3, t: number) => k.bar(M, a, b, t);
  k.col = STEEL; k.grime = 0.9;
  k.box(M, -W, W, deck - 0.03, deck, -L, L, [], 0.9, 0.5);
  for (const x of [-W + 0.02, W - 0.02]) { for (const z of [-L + 0.02, L - 0.02]) bar([x, deck, z], [x, top, z], 0.032); bar([x, top, -L], [x, top, L], 0.032); bar([x, 0.78, -L + 0.02], [x, 0.78, L - 0.02], 0.024); }
  for (const z of [-L + 0.02, L - 0.02]) bar([-W, top, z], [W, top, z], 0.032);
  bar([-W + 0.06, top + 0.09, L - 0.02], [W - 0.06, top + 0.09, L - 0.02], 0.03); for (const x of [-W + 0.07, W - 0.07]) bar([x, top, L - 0.02], [x, top + 0.09, L - 0.02], 0.026); // the handle he pulls it by
  for (const x of [-W + 0.08, W - 0.08]) for (const z of [-L + 0.14, L - 0.14]) { // casters
    k.col = [0.03, 0.03, 0.03]; if (lod) k.box(M, x - 0.02, x + 0.02, 0, 0.17, z - 0.075, z + 0.075, ['top']); else { k.lathe(M, [x - 0.02, 0.085, z], [1, 0, 0], [[0.085, 0], [0.085, 0.04]], 10, [true, true]); k.col = STEEL; k.box(M, x - 0.032, x + 0.032, 0.17, deck - 0.03, z - 0.03, z + 0.03, ['top', 'bottom']); for (const q of [-0.03, 0.03]) k.box(M, x + q - 0.004, x + q + 0.004, 0.07, 0.18, z - 0.02, z + 0.02, []); }
  }
  // the bolts: rows of cloth rolled on cardboard tubes, laid lengthwise, a few pushed out of line
  let y = deck, i = 0; const rows = 4 + Math.floor(rnd(90) * 2), seg = lod ? 5 : 9;
  for (let row = 0; row < rows; row++) {
    const r = 0.062 + rnd(row + 40) * 0.028, n = Math.floor((2 * W - 0.09) / (2 * r)), x0 = -((n - 1) * r) + (row % 2 ? r * 0.35 : 0);
    for (let j = 0; j < n; j++) { i++; if (row === rows - 1 && rnd(i) < 0.35) continue; const x = Math.min(W - 0.05 - r, Math.max(-W + 0.05 + r, x0 + j * 2 * r)), q = r * (0.86 + rnd(i + 7) * 0.13), cy = y + r, out = (rnd(i + 13) - 0.5) * 0.16, l = L - 0.05 - rnd(i + 19) * 0.12, c = CLOTH[Math.floor(rnd(i + 23) * CLOTH.length)];
      k.col = c; k.grime = 0.95; k.lathe(M, [x, cy, -l + out], [0, 0, 1], [[q, 0], [q, 2 * l]], seg, [false, false]);
      for (const [z, s] of [[-l + out, -1], [l + out, 1]]) { const P = Array.from({ length: seg }, (_, a): V3 => { const t = ((s > 0 ? a : -a) / seg) * Math.PI * 2; return [x + Math.cos(t) * q, cy + Math.sin(t) * q, z]; }); k.col = [c[0] * 0.72, c[1] * 0.72, c[2] * 0.72]; k.poly(M, P, [0, 0, s]);
        if (!lod) { k.col = [0.34, 0.26, 0.16]; k.poly(M, P.map(([a, b]): V3 => [x + (a - x) * 0.32, cy + (b - cy) * 0.32, z + s * 0.003]), [0, 0, s]); } }
    }
    y += 2 * r * 0.93;
  }
  if (!lod) { k.col = [0.36, 0.32, 0.22]; const h = Math.min(top - 0.03, y + 0.02); for (const z of [-0.42, 0.38]) { bar([-W, 0.8, z], [-W + 0.08, h, z], 0.02); bar([-W + 0.08, h, z], [W - 0.08, h, z], 0.02); bar([W - 0.08, h, z], [W, 0.8, z], 0.02); } }
  return k.finish()[M]!;
}
