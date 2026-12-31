/**
 * What the food shops of Ninth Avenue put out on the sidewalk: slanted stands of crates, fish on ice, sausages, birds and cheeses on a rail under the awning,
 * sacks, pots, plants, a hanging scale, prices on cards. The trades are building research 2's (SHOPS_1974.md, proven or likely for 1974), the names
 * narrative's (content/signs_avenues.json, 5b362410f); how each stand looked is a guess after period photographs of the avenue in general.
 */
import type { BuildingSpec, FaceSpec, FacadeTools } from '../facade';
import type { Kit } from '../kit';
import { line } from './signs';

type V3 = [number, number, number];
export type Goods = 'fruit' | 'fish' | 'meat' | 'birds' | 'bread' | 'cheese' | 'sacks' | 'pots' | 'coffee' | 'plants';
export interface Stand { f: FaceSpec; of: BuildingSpec; /** the bay it stands before, m from the face's start */ e0: number; e1: number; goods: Goods; card: string }
/** the sign's words -> what stands before the shop, and the card in it */
export const FOOD: Record<string, [Goods, string]> = {
  'PEPPER ALLEY PRODUCE': ['fruit', '3 LB 29¢'], 'PLUM CORNER': ['fruit', '3 FOR 25¢'], 'TOMATO TOMMASINO · PRODUCE': ['fruit', '4 LB $1'], 'THE COLD SCALE · FISH': ['fish', 'PORGIES 59¢'], 'BACCALARO FISH': ['fish', 'WHITING 49¢'],
  'TRE SALSICCE PORK STORE': ['meat', 'SWEET · HOT'], 'SCARAMELLA PRIME MEATS': ['meat', 'CHUCK 89¢'], 'THALASSINOS & NEPHEW': ['cheese', 'FETA 99¢'], 'CHICKARELLI POULTRY': ['birds', 'FRYERS 49¢'], 'SALUMERIA BONACORTE': ['cheese', 'HEROS $1'], 'PROVOLINI CHEESE': ['cheese', 'IN THE PIECE'],
  'FORNO SANTORELLA': ['bread', 'ROUND 45¢'], 'POPPY & CRUMB · BAKERY': ['bread', 'RYE 49¢'], 'CROSTARELLA BAKERY': ['bread', 'LONG 35¢'], 'DRY BEANS & SONS': ['sacks', 'LENTILS 25¢'], 'PAPRIKAS & DAUGHTERS · SPICES': ['sacks', 'PAPRIKA'], 'ZITELLA MACARONI': ['sacks', '5 LB $1'], 'TINDAHAN NI ALING NENA': ['sacks', 'RICE 25 LB'],
  'FOUR WINDS COFFEE & TEA': ['coffee', 'ROASTED TODAY'], 'POTS WITHOUT LIDS': ['pots', 'ANY 2 $3'],
};
const FRUIT: V3[] = [[0.56, 0.22, 0.03], [0.4, 0.035, 0.02], [0.6, 0.44, 0.05], [0.1, 0.2, 0.045], [0.45, 0.06, 0.03], [0.05, 0.025, 0.06], [0.24, 0.3, 0.07], [0.32, 0.22, 0.12], [0.5, 0.3, 0.08]];
const WOOD: V3 = [0.3, 0.2, 0.11], RAIL: V3 = [0.18, 0.18, 0.17];
const toss = (a: number, b: number, c: number) => { const v = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return v - Math.floor(v); };
/** the stretch of the bay a stand may take: clear of the shop's door by 0.45 m, and of its piers */
export function reach(q: Stand): [number, number] | null {
  const a = q.e0 + 0.25, b = q.e1 - 0.25, d = q.f.doors?.find((v) => v.s >= q.e0 - 0.05 && v.s < q.e1); if (!d) return b - a > 1 ? [a, b] : null;
  const s = Math.min(q.e1 - 0.32 - d.w / 2, Math.max(q.e0 + 0.32 + d.w / 2, d.s)), l: [number, number] = [a, s - d.w / 2 - 0.45], r: [number, number] = [s + d.w / 2 + 0.45, b], w = l[1] - l[0] > r[1] - r[0] ? l : r; return w[1] - w[0] > 0.8 ? w : null;
}
/** round lumps in a crate: little eight-sided stones */
function lump(k: Kit, s: number, y: number, d: number, r: number, h = r, dl = r) {
  const P: V3[] = [[s + r, y, d], [s, y, d + dl], [s - r, y, d], [s, y, d - dl]], T: V3 = [s, y + h, d]; for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 1) % 4], n: V3 = [(a[0] + b[0]) / 2 - s, r * 0.8, (a[2] + b[2]) / 2 - d], l = Math.hypot(...n); k.poly('roofkit', [b, a, T], [n[0] / l, n[1] / l, n[2] / l], [0.8, 0.8, 1.1]); }
}
function crate(k: Kit, s: number, y: number, d: number, w: number, dp: number, col: V3, seed: number, near: boolean, big = 0.05) {
  k.col = WOOD; k.box('roofkit', s, s + w, y, y + 0.14, d, d + dp, ['back', 'bottom', 'top'], 1, 0.7); k.col = [col[0] * 0.55, col[1] * 0.55, col[2] * 0.55]; k.poly('roofkit', [[s, y + 0.11, d + dp], [s + w, y + 0.11, d + dp], [s + w, y + 0.13, d], [s, y + 0.13, d]], [0, 1, 0], 0.9); if (!near) return;
  const n = Math.max(2, Math.floor(w / (big * 2.1))), m = Math.max(2, Math.floor(dp / (big * 2.1))); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const v = 0.75 + toss(i + seed, j, 3) * 0.5; k.col = [col[0] * v, col[1] * v, col[2] * v]; lump(k, s + (i + 0.5) * (w / n), y + 0.1 + toss(i, j, seed) * 0.035, d + (j + 0.5) * (dp / m), big, big * 1.3); }
}
/** things on a rail over the window's front, under the awning */
function hang(k: Kit, a: number, b: number, y: number, goods: 'meat' | 'birds' | 'cheese' | 'pots', near: boolean) {
  const d = 0.34; k.col = RAIL; k.box('roofkit', a, b, y, y + 0.025, d, d + 0.025, []); for (const s of [a + 0.05, b - 0.05]) k.box('roofkit', s, s + 0.02, y, y + 0.02, 0.02, d, []); if (!near) { k.col = goods === 'pots' ? [0.3, 0.3, 0.29] : goods === 'birds' ? [0.45, 0.33, 0.2] : goods === 'meat' ? [0.24, 0.07, 0.045] : [0.45, 0.33, 0.14]; k.wall('roofkit', a + 0.1, b - 0.1, y - 0.4, y - 0.08, d); return; }
  const n = Math.max(3, Math.floor((b - a) / (goods === 'birds' ? 0.26 : goods === 'pots' ? 0.34 : 0.17)));
  for (let i = 0; i < n; i++) { const s = a + ((i + 0.5) * (b - a)) / n, q = toss(i, a, 7), v = 0.8 + q * 0.4;
    if (goods === 'pots') { k.col = [0.36 * v, 0.36 * v, 0.35 * v]; k.lathe('roofkit', [s, y - 0.32, d], [0, 1, 0], [[0.1, 0], [0.12, 0.16]], 7, [true, false]); k.box('roofkit', s - 0.01, s + 0.01, y - 0.16, y, d, d + 0.02, []); continue; }
    if (goods === 'birds') { k.col = [0.52 * v, 0.38 * v, 0.24 * v]; k.lathe('roofkit', [s, y - 0.46, d], [0, 1, 0], [[0.02, 0], [0.085, 0.1], [0.075, 0.2], [0.03, 0.3], [0.02, 0.44]], 6, [false, false]); continue; } // plucked, by the feet
    if (goods === 'cheese' && i % 3 !== 2) { k.col = [0.5 * v, 0.36 * v, 0.13 * v]; const l = 0.16 + q * 0.2; k.lathe('roofkit', [s, y - 0.1 - l, d], [0, 1, 0], [[0.02, 0], [0.065, l * 0.35], [0.05, l * 0.8], [0.018, l], [0.006, l + 0.1]], 6, [false, false]); continue; }
    k.col = [0.27 * v, 0.075 * v, 0.045 * v]; const l = 0.32 + q * 0.3; k.lathe('roofkit', [s, y - 0.05 - l, d], [0, 1, 0], [[0.012, 0], [0.032, 0.04], [0.032, l - 0.03], [0.008, l]], 5, [false, false]); }
}
function scale(k: Kit, s: number, y: number) { const d = 0.62; k.col = RAIL; k.bar('roofkit', [s, y + 0.5, d - 0.3], [s, y + 0.32, d], 0.018); k.col = [0.55, 0.55, 0.52]; k.lathe('roofkit', [s, y + 0.18, d - 0.03], [0, 0, 1], [[0.13, 0], [0.13, 0.06]], 12, [false, true]); k.col = [0.05, 0.05, 0.05]; k.wall('roofkit', s - 0.006, s + 0.006, y + 0.18, y + 0.28, d + 0.035); k.col = [0.4, 0.4, 0.39]; for (const e of [-0.13, 0.13]) k.bar('roofkit', [s, y + 0.05, d], [s + e, y - 0.22, d], 0.008); k.lathe('roofkit', [s, y - 0.26, d], [0, 1, 0], [[0.09, 0], [0.16, 0.05]], 9, [true, false]); }

export function foodStand(q: Stand): BuildingSpec | null {
  const R = reach(q); if (!R) return null; const { f, of } = q, [a, b] = R, W = b - a, id = `gf_${of.gameId}`;
  return { id, name: 'goods on the sidewalk', address: '', gameId: of.gameId, bbox: of.bbox, collapse: 'faces', floors: [{ kind: 'single', h: 0.1 }], cornice: { h: 0, proj: 0 }, roofH: 1, reveal: 0, faces: [], blades: [], seat: of.seat ?? of.faces.flatMap((v) => [v.a, v.b]), proxy: () => { /* under the awning's shadow */ },
    build: (k: Kit, oy: number, lod: 0 | 1 | 2, t: FacadeTools) => {
      const fr = t.frameFor(f.a, f.b, oy).fr; k.f = fr; k.resetState(); k.grime = 0.95; const p = k.w((a + b) / 2, 0, 0.6), g = t.groundAt(p[0], p[2]); k.f = { ...fr, oy: g === null ? oy : g + 0.15 }; const near = lod < 2, seed = of.gameId % 97, G = q.goods;
      const card = (s: number, y: number, d: number) => { if (!near) return; const w = Math.max(0.3, q.card.length * 0.045); k.col = [0.62, 0.6, 0.52]; k.box('roofkit', s - w / 2, s + w / 2, y, y + 0.17, d, d + 0.012, []); k.col = [0.3, 0.03, 0.025]; line(k, q.card, s, y + 0.04, d + 0.018, 0.09, w - 0.04); };
      if (G === 'fruit' || G === 'fish') { // two steps of crates on trestles, the front one lower
        const n = Math.max(2, Math.round(W / 0.52)), w = W / n; for (const [y, d] of [[0.62, 0.12], [0.42, 0.56]]) { k.col = WOOD; k.box('roofkit', a, b, y - 0.05, y, d, d + 0.42, ['back'], 0.9, 0.5); for (let i = 0; i <= 3; i++) k.box('roofkit', a + (i * (W - 0.06)) / 3, a + (i * (W - 0.06)) / 3 + 0.06, -0.12, y - 0.05, d + 0.34, d + 0.4, ['top', 'bottom'], 0.8, 0.5);
          for (let i = 0; i < n; i++) { const c = G === 'fish' ? ([0.56, 0.6, 0.62] as V3) : FRUIT[Math.floor(toss(i, y * 10, seed) * FRUIT.length)]; crate(k, a + i * w + 0.02, y, d, w - 0.04, 0.42, c, seed + i, near, G === 'fish' ? 0.035 : 0.042 + toss(i, y, 5) * 0.022);
            if (G === 'fish' && near) for (let j = 0; j < 5; j++) { const v = 0.6 + toss(i, j, 9) * 0.7; k.col = j % 5 === 3 && i % 2 ? [0.42 * v, 0.14 * v, 0.1 * v] : [0.2 * v, 0.22 * v, 0.23 * v]; lump(k, a + (i + 0.5) * w, y + 0.15, d + 0.06 + j * 0.075, w * 0.4, 0.035, 0.034); } } }
        card(a + W * 0.3, 0.72, 0.99); if (near) scale(k, b - 0.22, 1.55); return; }
      if (G === 'meat' || G === 'birds' || G === 'cheese') { hang(k, a, b, 2.38, G, near); card(a + W * 0.5, 1.02, 0.13); if (G === 'birds') { for (let i = 0; i < 2; i++) { k.col = WOOD; k.box('roofkit', a + 0.1 + i * 0.75, a + 0.75 + i * 0.75, 0, 0.32 + i * 0.3, 0.16, 0.62, ['back'], 1, 0.7); } } if (G === 'cheese') { k.col = [0.26, 0.17, 0.09]; k.lathe('roofkit', [b - 0.35, 0, 0.42], [0, 1, 0], [[0.22, 0], [0.27, 0.3], [0.23, 0.62]], near ? 10 : 6, [false, true]); k.col = [0.6, 0.58, 0.5]; k.lathe('roofkit', [b - 0.35, 0.6, 0.42], [0, 1, 0], [[0.2, 0.025], [0.02, 0.03]], 8, [false, false]); } return; } // (feta in the barrel)
      if (G === 'bread') { k.col = WOOD; k.box('roofkit', a, b, 0.5, 0.56, 0.14, 0.62, ['back'], 1, 0.6); for (const s of [a, b - 0.06]) k.box('roofkit', s, s + 0.06, 0, 0.5, 0.2, 0.56, ['top', 'bottom'], 0.8, 0.5); if (near) for (let i = 0, n = Math.floor(W / 0.24); i < n; i++) { const v = 0.8 + toss(i, seed, 2) * 0.4; k.col = [0.4 * v, 0.23 * v, 0.09 * v]; if (i % 3) lump(k, a + (i + 0.5) * (W / n), 0.56, 0.38, 0.11, 0.09, 0.2); else for (const d of [0.26, 0.42]) lump(k, a + (i + 0.5) * (W / n), 0.56, d, 0.1, 0.1); } else { k.col = [0.36, 0.2, 0.08]; k.box('roofkit', a, b, 0.56, 0.66, 0.2, 0.56, ['back', 'bottom']); } card(a + W * 0.5, 0.36, 0.64); return; }
      if (G === 'sacks' || G === 'coffee') { const n = Math.max(2, Math.floor(W / 0.52)), IN: V3[] = G === 'coffee' ? [[0.09, 0.045, 0.02], [0.13, 0.065, 0.03]] : [[0.5, 0.42, 0.26], [0.32, 0.13, 0.05], [0.2, 0.22, 0.09], [0.55, 0.5, 0.4], [0.42, 0.06, 0.02]]; for (let i = 0; i < n; i++) { const s = a + (i + 0.5) * (W / n), h = 0.46 + toss(i, seed, 4) * 0.14, v = 0.85 + toss(i, 2, seed) * 0.3; k.col = [0.34 * v, 0.26 * v, 0.16 * v]; k.lathe('roofkit', [s, -0.02, 0.42], [0, 1, 0], [[0.19, 0], [0.235, h * 0.45], [0.19, h], [0.215, h + 0.05], [0.17, h + 0.02]], near ? 9 : 5, [false, false]); k.col = IN[i % IN.length]; k.lathe('roofkit', [s, h, 0.42], [0, 1, 0], [[0.18, 0], [0.01, 0.05]], near ? 9 : 5, [false, false]); } card(a + W * 0.5, 0.62, 0.3); return; }
      if (G === 'pots') { hang(k, a, b, 2.38, 'pots', near); for (let i = 0, n = Math.floor(W / 0.5); i < n; i++) { const s = a + (i + 0.5) * (W / n), v = 0.8 + toss(i, seed, 1) * 0.4; k.col = i % 3 === 1 ? [0.1 * v, 0.17 * v, 0.3 * v] : [0.38 * v, 0.39 * v, 0.38 * v]; k.lathe('roofkit', [s, 0, 0.4], [0, 1, 0], [[0.14, 0], [0.2, 0.26]], near ? 9 : 5, [false, false]); k.lathe('roofkit', [s, 0.2, 0.4], [0, 1, 0], [[0.14, 0], [0.2, 0.26]], near ? 9 : 5, [false, true]); } card(a + W * 0.5, 0.75, 0.13); return; }
    } };
}
/** what walkers go round: circles along each stand, [x, z, r] as in fifth/standOut.ts */
export function standCircles(list: Stand[]): { x: number; z: number; r: number }[] {
  return list.flatMap((q) => { const R = reach(q); if (!R) return []; const L = Math.hypot(q.f.b[0] - q.f.a[0], q.f.b[1] - q.f.a[1]), tx = (q.f.b[0] - q.f.a[0]) / L, tz = (q.f.b[1] - q.f.a[1]) / L, D = q.goods === 'fruit' || q.goods === 'fish' ? 0.55 : 0.36, n = Math.max(1, Math.round((R[1] - R[0]) / 0.8)); return Array.from({ length: n }, (_, i) => { const s = R[0] + ((i + 0.5) * (R[1] - R[0])) / n; return { x: +(q.f.a[0] + tx * s - tz * D).toFixed(2), z: +(q.f.a[1] + tz * s + tx * D).toFixed(2), r: D }; }); });
}
