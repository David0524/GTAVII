/** Two postwar fronts without windows (1980s tax photographs by building research, confidence C): the open parking garage at 29-35 W 28th, dark slots between checkered screens of white and
 *  green panels, and 835 Sixth's blue-green checkered upper floor over a block of shops. Each hangs on the plain wall the row kit draws (described.ts: no upper storeys), with an upright PARK sign. */
import type { BuildingSpec, FacadeTools } from '../facade';
import type { Kit } from '../kit';
import { drawSign, type WallSign } from './signs';

type P2 = [number, number]; type V3 = [number, number, number];
interface Panels { /** decks above the shops: more than one stands open between its screens */ decks: number; w: number; colors: [V3, V3]; /** where the sign stands out: face and metres along it */ sign: [number, number]; signY: [number, number] }
export const PANELS: Record<number, Panels> = {
  4042: { decks: 6, w: 1.22, colors: [[0.5, 0.49, 0.45], [0.1, 0.2, 0.12]], sign: [0, 30.6], signY: [7, 17] },
  920053: { decks: 1, w: 1.52, colors: [[0.16, 0.27, 0.28], [0.095, 0.18, 0.2]], sign: [1, 31], signY: [4.6, 11.5] },
};
const rnd = (a: number, b: number) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
export function panelPart(id: string, spec: BuildingSpec, gameId: number): BuildingSpec {
  const D = PANELS[gameId], shop = spec.floors[0].h, top = spec.roofH, dh = (top - shop - 0.35) / D.decks, open = D.decks > 1;
  const blade = (oy: number, t: FacadeTools): WallSign[] => { const f = spec.faces[D.sign[0]], { fr } = t.frameFor(f.a, f.b, oy), s = D.sign[1], at = (e: number, d: number): P2 => [fr.ox + fr.tx * (s + e) + fr.nx * d, fr.oz + fr.tz * (s + e) + fr.nz * d], h = D.signY[1] - D.signY[0];
    const one = (c: string, i: number) => ({ s: 0.95, y: D.signY[1] - ((i + 1) * h) / 4, w: 1.5, h: h / 4, lines: [c], style: 'board' as const, ground: [0.06, 0.065, 0.07] as V3, ink: [0.55, 0.52, 0.42] as V3, out: 0.08 }); return ['P', 'A', 'R', 'K'].flatMap((c, i) => [{ ...one(c, i), a: at(0, 0.2), b: at(0, 2.1) }, { ...one(c, i), a: at(0, 2.1), b: at(0, 0.2) }]); };
  const xs = spec.faces.flatMap((f) => [f.a[0], f.b[0]]), zs = spec.faces.flatMap((f) => [f.a[1], f.b[1]]);
  const draw = (k: Kit, oy: number, lod: 0 | 1 | 2, t: FacadeTools) => {
    spec.faces.forEach((f, n) => { const { fr, L } = t.frameFor(f.a, f.b, oy), m = Math.max(1, Math.round(L / D.w)), w = L / m; k.f = fr;
      for (let i = 0; i < D.decks; i++) { const y = shop + 0.1 + i * dh, y1 = open ? y + dh * 0.52 : top - 0.3; k.resetState();
        if (open) { k.col = [0.016, 0.016, 0.017]; k.wall('paint', 0, L, y1 - 0.05, y + dh, 0.03); k.col = [0.17, 0.17, 0.165]; k.grime = 0.8; k.box('paint', 0, L, y + dh - 0.22, y + dh + 0.02, 0.03, 0.34, ['back', 'left', 'right']); if (lod < 2) for (let c = 0; c <= 4; c++) { const s = Math.min(L - 0.2, Math.max(0.2, (c * L) / 4)); k.box('paint', s - 0.2, s + 0.2, y1, y + dh - 0.2, 0.03, 0.12, ['back', 'top', 'bottom']); } }
        for (let j = 0; j < m; j++) { const c = D.colors[(i + j + n) % 2], q = 0.9 + 0.18 * rnd(i * 31 + j, gameId); k.grime = 1; k.col = [c[0] * q, c[1] * q, c[2] * q]; if (lod === 2) k.wall('paint', j * w, (j + 1) * w, y, y1, 0.36); else k.box('paint', j * w + 0.015, (j + 1) * w - 0.015, y, y1, 0.1, 0.33 + (((i + j) % 2) * 0.05), ['back'], 1, 0.72); }
      } });
    k.resetState(); for (const g of blade(oy, t)) drawSign(k, oy, lod, t, g); k.resetState();
  };
  return { id, name: 'panels', address: spec.address, gameId, bbox: [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)], collapse: 'faces', floors: [{ kind: 'single', h: 0.1 }], cornice: { h: 0, proj: 0 }, roofH: top, reveal: 0, faces: [], ownFar: true, ownSigns: true, blades: [], seat: spec.faces.flatMap((f) => [f.a, f.b]),
    build: (k, oy, lod, t, part) => { if (part !== 'flood') draw(k, oy, part ? 2 : lod, t); },
    proxy: (k, oy, t) => { spec.faces.forEach((f) => { const { fr, L } = t.frameFor(f.a, f.b, oy); k.f = fr; k.box('shadow', 0, L, shop + 0.1, top - 0.3, 0, 0.3, ['back']); }); } };
}
