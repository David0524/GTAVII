/**
 * Buildings made of stacked blocks: the Hotel Pennsylvania's four wings on their stone base, One Penn Plaza's slab on its podium. Each block is
 * an ordinary spec for the shared grammar with its own foot and roof; a wall another block hides is left out. Outlines and heights: the hotel
 * from docs/exteriors/herald_massing.json (USGS laser survey), One Penn from the game's own parts.
 */
import { pennLobby } from './pennLobby';
import { plaza, PLAZA_LIVE } from './pennPlaza';
import type { BuildingSpec, FaceSpec, FacadeTools, FloorSpec } from '../facade';
import type { Kit, MatKey } from '../kit';
import { farOnly } from '../farKit';
import { hotelPortico, porticoShadow, staffDoor } from './portico';

type P2 = [number, number]; type V3 = [number, number, number];
export interface Mass { id: string; /** x0, x1, z0, z1 */ r: [number, number, number, number]; from: number; to: number; style: Style; /** when it differs from the building's */ gameId?: number; /** drawn and swapped together with this other block */ group?: string }
type Style = 'hotelBase' | 'hotelWing' | 'hotelTop' | 'annex' | 'curtain' | 'podium' | 'piers' | 'bands' | 'finned';

const STONE: MatKey = 'limestone_smooth', BUFF: MatKey = 'terracotta_buff', BRONZE: MatKey = 'paint';
const HOTEL_TINT: BuildingSpec['tint'] = { limestone_smooth: [0.8, 0.765, 0.69], limestone: [0.8, 0.77, 0.7] /* cream-yellow limestone, sooted */, terracotta_buff: [0.57, 0.54, 0.485] /* gray-tan brick */, stone: [1.1, 1.15, 1.25], shopfront: [1.4, 0.64, 0.5] /* bronze, darkened */ };
/** dark anodized bronze and grey-brown spandrel glass: 6 to 10% reflectance */
const PENN_TINT: BuildingSpec['tint'] = { paint: [0.085, 0.07, 0.056] as V3, limestone_smooth: [0.62, 0.62, 0.64], shopfront: [0.75, 0.42, 0.42] };

/** smooth metal, precast concrete and glass: the kit's old paint, chipped down to its red primer, is not for these */
const PENN_SWAP: BuildingSpec['swap'] = { 0: { paint: 'roofkit' }, 1: { paint: 'roofkit' }, 2: { paint: 'roofkit' } };

function floorsFor(style: Style, h: number, ground: boolean): { floors: FloorSpec[]; crown: number } {
  const crown = style === 'hotelWing' || style === 'hotelTop' ? 1.2 : style === 'hotelBase' ? 1.5 : 0.7, out: FloorSpec[] = [];
  let rest = h - crown;
  if (ground) { const g = style === 'podium' ? 5.2 : 5.6; out.push({ kind: 'shop', h: g, mat: style === 'podium' || style === 'curtain' || style === 'bands' || style === 'finned' ? STONE : 'limestone', trim: STONE, courseAbove: 0.3 }); rest -= g; }
  const each = style === 'hotelBase' ? 4.0 : style === 'annex' ? 4.1 : 3.55, n = Math.max(1, Math.round(rest / each)), fh = rest / n;
  for (let i = 0; i < n; i++) {
    if (style === 'hotelBase') out.push({ kind: i === 0 ? 'single' : 'paired', /* square heads all through: city photograph of the 1980s, and in color FEIS 2008 ch. 8 p. 21 (building research 2) */ h: fh, mat: 'limestone', trim: STONE, w: i === 0 ? 1.9 : 1.05, sill: 0.7, head: fh - 0.45, ...(i === n - 1 ? { courseAbove: 0.4 } : {}) });
    else if (style === 'hotelWing') { const top = n > 6 && i >= n - 2; out.push({ kind: 'paired', h: fh, mat: top ? STONE : BUFF, trim: STONE, w: 0.95, sill: 0.8, head: fh - 0.75, surround: false, ...(n > 6 && i === n - 3 ? { courseAbove: 0.45 } : i === 0 ? { courseAbove: 0.3 } : {}) }); }
    else if (style === 'curtain' || style === 'podium' || style === 'bands' || style === 'finned') out.push({ kind: 'single', h: fh, mat: BRONZE, trim: BRONZE, w: 1.35, sill: 0.75, head: fh - 0.12, surround: false });
    else out.push({ kind: 'paired', h: fh, mat: BUFF, trim: STONE, w: 1.0, sill: 0.8, head: fh - 0.7, surround: false });
  }
  return { floors: out, crown };
}

/** A glass wall: a spandrel band and a window band a floor, mullions the full height, a louvred plant floor every 20 or so. The panes span five
 *  mullion bays and share a light switch, as open-plan floors do: about 1 triangle a window instead of 27 */
function curtainWall(faces: { a: P2; b: P2 }[], from: number, to: number, piers = false) {
  const PIER: V3 = [0.36, 0.325, 0.27], half = piers ? 0.3 : 0.07, out = piers ? 0.95 : 0.2, foot = piers && from < 6 ? -from - 1.4 : 0; // concrete piers from the plaza to the roof, well forward of dark glass (city photograph of block 781 lot 2, 1983 to 1988), or bronze mullions
  return (k: Kit, oy: number, lod: 0 | 1 | 2, t: FacadeTools) => {
    const n = Math.max(1, Math.round((to - from) / 3.7)), h = (to - from) / n; let q = 0x51ed;
    const rnd = () => { q = (Math.imul(q ^ (q >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0; return ((q ^ (q >>> 13)) >>> 0) / 4294967296; };
    for (const f of faces) {
      const { fr, L } = t.frameFor(f.a, f.b, oy + from); k.f = fr; k.resetState();
      const bays = Math.max(1, Math.round(L / (piers ? 3.1 : 1.55))), m = L / bays, step = piers ? [1, 2, 5][lod] : lod === 2 ? 10 : 5, D = lod === 2 ? 0 : -0.08;
      for (let i = 0; i < n; i++) {
        const y0 = i * h, plant = i > 0 && i % 21 === 20, g0 = y0 + 0.95, floorLit = rnd() < 0.22;
        k.grime = 0.8; k.wall(BRONZE, 0, L, y0, plant ? y0 + h : g0, 0, [0.7, 0.7, 0.9, 0.9]); if (plant) { if (lod < 2) for (let y = y0 + 0.4; y < y0 + h - 0.3; y += 0.5) { k.grime = 0.4; k.wall(BRONZE, 0, L, y, y + 0.16, 0.01); } continue; }
        if (lod < 2) { k.grime = 0.5; k.poly(BRONZE, [[0, g0, D], [0, g0, 0], [L, g0, 0], [L, g0, D]], [0, 1, 0]); }
        for (let j = 0; j < bays; j += step) { const s0 = j * m, s1 = Math.min(L, (j + step) * m), c = (s0 + s1) / 2; k.rgb = t.glassRGB(floorLit ? rnd() < 0.8 : rnd() < 0.1, piers && rnd() < 0.55 ? [0.11, 0.115, 0.118][(i + j) % 3] : rnd(), (s1 - s0) / 2, rnd() < (piers ? 0.42 : 0.35) ? 0.35 + rnd() * 2.1 : 99) /* offices: blinds at every height, no two rooms alike (from the forecourt the upper rows were one black sheet) */; k.uvMap = (s, y) => [s - c, y - g0]; k.wall('glass', s0, s1, g0, y0 + h + (D ? 0.12 : 0), D); /* up behind the next spandrel: a slit of sky showed there from the sidewalk */ k.rgb = null; k.uvMap = null; }
      }
      const every = lod === 2 ? 2 : 1; for (let j = 0; j <= bays; j += every) { const s = Math.min(L - half, Math.max(half, j * m)); k.grime = 0.95; if (piers) k.col = PIER; if (lod === 2) k.wall(BRONZE, s - (piers ? 0.5 : 0.11), s + (piers ? 0.5 : 0.11), foot, to - from, 0.02); else k.box(BRONZE, s - half, s + half, foot, to - from, D, out, ['back', 'top', 'bottom'], 1, 0.9); }
      if (piers && from > 1 && !(f.a[0] === f.b[0] && f.b[1] < f.a[1]) /* Seventh Avenue has its own hall there */) { k.col = [0.05, 0.043, 0.034]; k.box('roofkit', 0, L, -1.32, 0.3, 0.02, 0.24, ['back'], 1, 0.7); k.col = null; } // a plain bronze band over the lobby's glass
      if (piers && lod < 2) { k.col = [0.045, 0.04, 0.034]; for (let j = 0; j < bays; j++) k.box(BRONZE, (j + 0.5) * m - 0.05, (j + 0.5) * m + 0.05, 0, to - from - 0.9, D, 0.1, ['back', 'top', 'bottom'], 1, 0.9); k.col = null; }
      k.grime = 0.85; if (piers) k.col = PIER; k.box(BRONZE, 0, L, to - from - 0.9, to - from + 0.9, -0.3, out + 0.04, ['left', 'right']); k.col = null;
    }
  };
}

/** One Penn Plaza: a silver-gray metal band and a ribbon of dark glass a floor, unbroken round the tower, no mullion standing forward; on the lower wings close pale fins run up over
 *  them, and for the first storeys over the street the bands behind the fins are dark, so one sees upright slots (city photographs of 1983 to 1988: block 783 lots 1, 48 and 70, block 809
 *  lot 75; read by building research 2). The exact gray is a GUESS: both daylight pictures are pale in themselves */
/** up to here (m over the sidewalk) the lower wings show dark slots between the fins */
const SLOTS = 18.5;
const SILVER: V3 = [0.37, 0.38, 0.375], SLOT: V3 = [0.05, 0.053, 0.05];
function bandWall(faces: { a: P2; b: P2 }[], from: number, to: number, fins: boolean, slots = 0) {
  return (k: Kit, oy: number, lod: 0 | 1 | 2, t: FacadeTools) => {
    const H = to - from, n = Math.max(1, Math.round(H / 3.7)), h = H / n, B = 1.55; let q = 0x2a6d;
    const rnd = () => { q = (Math.imul(q ^ (q >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0; return ((q ^ (q >>> 13)) >>> 0) / 4294967296; };
    for (const f of faces) {
      const { fr, L } = t.frameFor(f.a, f.b, oy + from); k.f = fr; k.resetState();
      const bays = Math.max(1, Math.round(L / 1.55)), m = L / bays, step = lod === 2 ? 10 : 5, D = lod === 2 ? 0 : -0.07;
      for (let i = 0; i < n; i++) {
        const y0 = i * h, plant = !fins && i > 0 && i % 21 === 20, g0 = y0 + B, dark = y0 < slots, tone = 0.95 + rnd() * 0.08, C: V3 = dark ? SLOT : [SILVER[0] * tone, SILVER[1] * tone, SILVER[2] * tone], floorLit = rnd() < 0.22;
        k.col = C; k.grime = 1; k.wall(BRONZE, 0, L, y0, plant ? y0 + h : g0, 0, [0.88, 0.88, 1, 1]);
        if (lod < 2 && !dark) { k.col = [C[0] * 0.45, C[1] * 0.45, C[2] * 0.45]; for (const y of plant ? [0.6, 1.1, 1.6, 2.1, 2.6, 3.1] : [B * 0.5]) k.wall(BRONZE, 0, L, y0 + y, y0 + y + (plant ? 0.2 : 0.02), 0.006); if (lod < 1) for (let j = 5; j < bays; j += 5) k.wall(BRONZE, j * m - 0.01, j * m + 0.01, y0, plant ? y0 + h : g0, 0.006); } /* the joints between the sheets */
        if (plant) continue;
        if (lod < 2) { k.col = C; k.grime = 0.7; k.poly(BRONZE, [[0, g0, D], [0, g0, 0], [L, g0, 0], [L, g0, D]], [0, 1, 0]); } k.col = null;
        for (let j = 0; j < bays; j += step) { const s0 = j * m, s1 = Math.min(L, (j + step) * m), c = (s0 + s1) / 2; k.rgb = t.glassRGB(floorLit ? rnd() < 0.8 : rnd() < 0.1, rnd() < 0.8 ? [0.11, 0.115, 0.118][(i + j) % 3] : 0.02 + rnd() * 0.014, (s1 - s0) / 2, rnd() < 0.2 ? 0.5 + rnd() * 1.4 : 99) /* one landlord's pale shades, most panes plain dark glass: the houses' colored curtains looked wrong here */; k.uvMap = (s, y) => [s - c, y - g0]; k.wall('glass', s0, s1, g0, y0 + h + (D ? 0.12 : 0), D); k.rgb = null; k.uvMap = null; }
        if (!fins && lod < 2) { k.col = [0.1, 0.104, 0.1]; k.grime = 1; for (let j = 0; j <= bays; j++) { const s = Math.min(L - 0.025, Math.max(0.025, j * m)); k.wall(BRONZE, s - 0.025, s + 0.025, g0, y0 + h, D + 0.012); } } // thin flush bars between the panes
      }
      if (fins) { k.col = [SILVER[0] * 1.12, SILVER[1] * 1.12, SILVER[2] * 1.1]; const every = lod === 2 ? 2 : 1; for (let j = 0; j <= bays; j += every) { const s = Math.min(L - 0.09, Math.max(0.09, j * m)); k.grime = 1; if (lod === 2) k.wall(BRONZE, s - 0.14, s + 0.14, 0, H, 0.03); else k.box(BRONZE, s - 0.09, s + 0.09, 0, H, D, 0.32, ['back', 'top', 'bottom'], 1, 0.85); } }
      k.col = SILVER; k.grime = 0.95; k.box(BRONZE, 0, L, H - 0.9, H + 0.9, -0.3, fins ? 0.34 : 0.03, ['left', 'right']); k.col = null;
    }
  };
}
function bandFar(faces: { a: P2; b: P2 }[], from: number, to: number, fins: boolean, slots = 0) {
  return (k: Kit, oy: number, t: FacadeTools) => { const F = farOnly(k, SILVER), H = to - from, n = Math.max(1, Math.round(H / 3.7)), low = slots ? Math.round(slots / (H / n)) : 0, ys = (low * H) / n;
    for (const f of faces) { const { fr, L } = t.frameFor(f.a, f.b, oy + from); k.f = fr; k.resetState(); const g = Math.max(1, Math.round(L / 7.75)); k.col = SILVER;
      for (let j = 0; j < g; j++) F.windows((j * L) / g, ((j + 1) * L) / g, ys, H - 0.9, n - low);
      if (low) { k.col = SLOT; k.wall('paint', 0, L, 0, ys, 0); } k.col = SILVER; k.wall('paint', 0, L, H - 0.9, H + 0.9, 0.02); if (fins) { const b = Math.max(1, Math.round(L / 3.1)); for (let j = 0; j <= b; j++) { const s = Math.min(L - 0.14, Math.max(0.14, (j * L) / b)); k.wall('paint', s - 0.14, s + 0.14, 0, H, 0.05); } } }
    k.resetState(); };
}

/** the same wall past 260 m: ribbons of dark glass between darker spandrels, eight meters to a light switch, Two Penn's concrete piers in front. Without it
 *  the far city's plain front stood there, a pale tower with small windows until one came near */
function curtainFar(faces: { a: P2; b: P2 }[], from: number, to: number, piers: boolean) {
  return (k: Kit, oy: number, t: FacadeTools) => { const F = farOnly(k, [0.055, 0.047, 0.04]), H = to - from, n = Math.max(1, Math.round(H / 3.7));
    for (const f of faces) { const { fr, L } = t.frameFor(f.a, f.b, oy + from); k.f = fr; k.resetState(); k.col = [0.055, 0.047, 0.04]; const g = Math.max(1, Math.round(L / 7.75)), foot = piers && from < 6 ? -from - 1.4 : 0;
      for (let j = 0; j < g; j++) F.windows((j * L) / g, ((j + 1) * L) / g, 0, H - 0.9, n);
      k.wall('paint', 0, L, H - 0.9, H + 0.9, 0.02); if (piers) { k.col = [0.36, 0.325, 0.27]; const b = Math.max(1, Math.round(L / 3.1)); for (let j = 0; j <= b; j++) { const s = Math.min(L - 0.3, Math.max(0.3, (j * L) / b)); k.wall('paint', s - 0.42, s + 0.42, foot, H, 0.5); } k.wall('paint', 0, L, H - 0.9, H + 0.9, 0.52); } }
    k.resetState(); };
}

/** Two Penn's plaza on Seventh: planters of pebbled concrete with dark shrubs along the piers, a lantern between them (the same photograph; its broad steps wait for ground of their own) */
function planters(k: Kit, oy: number, lod: 0 | 1 | 2, t: FacadeTools, x: number, z0: number, z1: number) {
  if (lod === 2) return; const { fr, L } = t.frameFor([x, z1], [x, z0], oy); k.f = fr; k.resetState(); let q = 0x2f6e2b1; const rnd = () => { q = (Math.imul(q ^ (q >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0; return ((q ^ (q >>> 13)) >>> 0) / 4294967296; };
  for (let s = 9; s < L - 14; s += 15.5) {
    if (Math.abs(s + 4 - L / 2) < 9) continue; const a = s, b = s + 8, d0 = 1.5, d1 = 3.3, p = k.w((a + b) / 2, 0, 2.4), g = t.groundAt(p[0], p[2]), y = g === null ? 0 : g + 0.15 - oy, h = y + 1.0;
    k.col = [0.4, 0.31, 0.2]; k.box('stone', a, b, y - 0.8, h, d0, d1, ['bottom', 'top'], 1, 0.6); k.box('stone', a, b, h - 0.02, h + 0.02, d0, d0 + 0.2, ['bottom', 'back']); k.box('stone', a, b, h - 0.02, h + 0.02, d1 - 0.2, d1, ['bottom', 'back']); k.col = [0.05, 0.04, 0.03]; k.poly('stone', [[a, h - 0.06, d1], [b, h - 0.06, d1], [b, h - 0.06, d0], [a, h - 0.06, d0]], [0, 1, 0]);
    // clipped yew: one rounded body over the planter's length, its skin broken into tufts light and dark, leaves standing off it
    const nu = lod ? 34 : 80, nv = lod ? 9 : 18, a1 = a + 0.14, b1 = b - 0.14, dm = (d0 + d1) / 2, hd = (d1 - d0) / 2 - 0.16, hs = (i: number, j: number) => Math.abs(Math.sin(i * 12.9898 + j * 78.233 + s) * 43758.5453) % 1;
    const skin = (u: number, v: number, out = 0): V3 => { const g = Math.PI * v, end = Math.pow(Math.min(1, Math.min(u, 1 - u) * 14), 0.4), H = 0.52 + 0.05 * Math.sin(u * 9 + s) + 0.035 * Math.sin(u * 23 + s * 2), c = Math.cos(g), z = Math.sign(c) * Math.pow(Math.abs(c), 0.45), y = Math.pow(Math.sin(g), 0.45); return [a1 + u * (b1 - a1), h - 0.08 + (y * H + out) * (0.35 + 0.65 * end), dm + z * (hd + out) * (0.6 + 0.4 * end)]; };
    const P = (i: number, j: number) => skin(i / nu, j / nv, (hs(i, j) - 0.5) * 0.07), nl = (j: number): V3 => { const g = (Math.PI * j) / nv; return [0, Math.sin(g), Math.cos(g)]; }, C = (i: number, j: number): V3 => { const g = (0.45 + hs(i + 40, j) * 1.0) * (0.45 + 0.55 * Math.sin((Math.PI * j) / nv)); return [0.019 * g, 0.029 * g, 0.013 * g]; };
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) k.lit('roofkit', [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], [nl(j), nl(j), nl(j + 1), nl(j + 1)], [C(i, j), C(i + 1, j), C(i + 1, j + 1), C(i, j + 1)]);
    for (let i = 0, n = lod ? 260 : 1300; i < n; i++) { const p = skin(0.02 + rnd() * 0.96, 0.06 + rnd() * 0.8, 0.025), w = (lod ? 0.04 : 0.028) * (0.7 + rnd() * 0.6), r = rnd() * 6.28, x1 = Math.cos(r) * w, y2 = Math.sin(r) * w, g = 0.6 + rnd() * 0.8; k.col = [0.022 * g, 0.035 * g, 0.015 * g]; k.poly('roofkit', [[p[0] - x1, p[1] - y2, p[2]], [p[0] + x1, p[1] + y2, p[2] + 0.02], [p[0] - y2 * 0.6, p[1] + x1 * 0.6 + w * 0.8, p[2] + 0.02]], [0, 0.6, 0.8]); }
    const c = b + 3.4; k.col = [0.045, 0.043, 0.04]; k.box('roofkit', c - 0.07, c + 0.07, y, y + 3.4, 2.4 - 0.07, 2.4 + 0.07, ['bottom'], 1, 0.8); k.box('roofkit', c - 0.3, c + 0.3, y + 3.92, y + 4.04, 2.1, 2.7, [], 1, 0.7); k.col = [1, 0.88, 0.66]; k.box('globe', c - 0.22, c + 0.22, y + 3.4, y + 3.92, 2.18, 2.62, ['top', 'bottom']);
  }
  k.resetState();
}
/** the blocks of one building as specs; each takes its seat from the whole outline, so they stand on one level */
export function massSpecs(name: string, address: string, gameId: number, ms: Mass[], seat: P2[], doors: Record<string, { face: number; s: number; w: number; kindId?: number }[]> = {}): BuildingSpec[] {
  return ms.flatMap((m): BuildingSpec[] => {
    const [x0, x1, z0, z1] = m.r, glass = m.style === 'curtain' || m.style === 'podium' || m.style === 'piers' || m.style === 'bands' || m.style === 'finned', { floors, crown } = floorsFor(m.style, m.to - m.from, m.from < 1);
    const F: [P2, P2][] = [[[x0, z1], [x1, z1]], [[x1, z1], [x1, z0]], [[x1, z0], [x0, z0]], [[x0, z0], [x0, z1]]];
    // hidden: sampled along the wall, 40 cm out, inside another block that is at least as tall
    const shown = F.map(([a, b]) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n: P2 = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; return [0.05, 0.25, 0.5, 0.75, 0.95].some((t) => { const x = a[0] + (b[0] - a[0]) * t + n[0] * 0.4, z = a[1] + (b[1] - a[1]) * t + n[1] * 0.4; return !ms.some((o) => o !== m && o.to >= m.to - 0.01 && o.from <= m.from + 0.01 && x > o.r[0] && x < o.r[1] && z > o.r[2] && z < o.r[3]); }); });
    const faces: FaceSpec[] = F.flatMap(([a, b], i) => (shown[i] ? [{ a, b, kind: 'street' as const, bay: glass ? 1.65 : m.id === 'penn_base' ? 3.9 : 3.6, ...(glass ? { quiet: [0, 999] as P2 } : {}), ...(m.style === 'piers' ? { trade: 13 } : {}) /* Two Penn has lobbies at its foot, no shops */, ...(m.id === 'penn_base' && i === 2 ? { quiet: [STAFF - 1.9, STAFF + 1.9] as P2 } : {}), ...(m.id === 'penn_base' && i === 3 ? { quiet: [PORTICO - 10.5, PORTICO + 10.5] as P2 } : {}), margin: glass ? 0.25 : 0.8, shopBay: glass ? 6.6 : 3.9, hipA: !glass, hipB: !glass, doors: (doors[m.id] ?? []).filter((d) => d.face === i).map(({ s, w, kindId }) => ({ s, w, kindId })) }] : []));
    if (glass) { // the sidewalk storey from the grammar, the glass above it from its own builder
      const G = m.from < 1 ? 5.2 : 0, roof = [[x0, z1], [x1, z1], [x1, z0], [x0, z0]] as P2[], silver = m.style === 'bands' || m.style === 'finned', fins = m.style === 'finned', slots = fins ? SLOTS - G : 0, wall = silver ? bandWall(faces, m.from + G, m.to, fins, slots) : curtainWall(faces, m.from + G, m.to, m.style === 'piers'), common = { name, address, gameId: m.gameId ?? gameId, bbox: [x0, x1, z0, z1] as BuildingSpec['bbox'], collapse: 'faces' as const, seat, tint: PENN_TINT, blades: [], reveal: 0.1, heads: 'lintel' as const };
      const top: BuildingSpec = { ...common, id: m.id, floors: [{ kind: 'single', h: m.from + G < 1 ? m.to - 1 : 0.12 }], cornice: { h: 0, proj: 0 }, roofH: m.to, faces, ownFar: true, swap: PENN_SWAP, build: (k, oy, lod, t, part) => { if (part) { if (part === 'distant') { (silver ? bandFar(faces, m.from + G, m.to, fins, slots) : curtainFar(faces, m.from + G, m.to, m.style === 'piers'))(k, oy, t); for (const tri of [[0, 1, 2], [0, 2, 3]]) k.farRoof(tri.map((i): V3 => [roof[i][0], oy + m.to, roof[i][1]]), [0.09, 0.085, 0.08]); } return; } wall(k, oy, lod, t); k.grime = 0.7; k.worldPoly('roof', roof.map(([x, z]) => [x, oy + m.to, z] as V3), [0, 1, 0]); if (m.id === 'twopenn') { if (PLAZA_LIVE) plaza(k, oy, lod, t, [x1, z1], [x1, z0]); else planters(k, oy, lod, t, x1, z0, z1); pennLobby(k, oy, lod, t, [x1, z1], [x1, z0], G); } },
        proxy: (k, oy, t) => { for (const f of faces) { const { fr, L } = t.frameFor(f.a, f.b, oy); k.f = fr; k.wall('shadow', 0.2, L - 0.2, m.from + G, m.to + 0.9, -0.2); } k.worldPoly('shadow', roof.map(([x, z]) => [x, oy + m.to - 0.05, z] as V3), [0, 1, 0]); } };
      return G ? [top, { ...common, swap: PENN_SWAP, id: `${m.id}_street`, /* One Penn's foot: one dark bronze band all round under the silver ledge, dark piers, the landlord's rule (the wings' foot is dark in the city's photograph of the 1980s, block 783 lot 48; the bronze is a GUESS) */ ...(silver ? { enamels: [[0.21, 0.138, 0.105]] as V3[], plainShops: true /* (the newer kit's switch: no shop make of its own; unknown and harmless before the map step) */ } : {}), floors: [{ kind: 'shop', h: G - 0.35, mat: m.style === 'piers' || silver ? BRONZE : STONE, courseAbove: 0.3, trim: m.style === 'piers' || silver ? BRONZE : STONE }], cornice: { h: 0.35, proj: 0.12, frieze: m.style === 'piers' ? BRONZE : STONE, corbel: m.style === 'piers' ? BRONZE : STONE, cap: m.style === 'piers' ? BRONZE : STONE }, roofH: G, faces: m.id === 'twopenn' ? faces.filter((f) => f.a[0] !== x1 || f.b[0] !== x1) : faces }] : [top];
    }
    // walls that look into the light courts are only glimpsed from the street, at a slant: the far version will do
    const outer = (a: P2, b: P2) => a[0] === b[0] ? a[0] === X0 || a[0] >= X1 : a[1] >= Z1 - 0.6 || a[1] === Z0;
    for (const f of faces) if (m.from > 1 && !outer(f.a, f.b)) f.minLod = 2;
    return [{
      id: m.id, name, address, gameId, bbox: [x0, x1, z0, z1], collapse: 'faces' as const, seat, ...(m.from > 0 ? { lift: m.from } : {}), floors, roofH: m.to - m.from, blades: [], heads: 'lintel' as const,
      cornice: { h: crown, proj: m.style === 'hotelBase' ? 0.8 : m.style === 'hotelWing' ? 0.55 : 0.35, frieze: STONE, corbel: STONE, cap: STONE },
      reveal: 0.22, tint: HOTEL_TINT, faces, roof: [[x0, z1], [x1, z1], [x1, z0], [x0, z0]] as P2[],
    }];
  });
}

/** the middle of the Seventh Avenue front and its bay (15 across): the portico's columns stand on the piers */
const PORTICO = 30.4, PORTICO_BAY = (60.8 - 1.6) / 15;
/** the staff entrance on W 33rd St, metres from the east end of that front: the middle of a shop bay, 10 m from Seventh Avenue (mission 6 ends here) */
const STAFF = 0.8 + 24.5 * ((105.7 - 1.6) / 27);
const X0 = -586.7, X1 = -481, Z0 = -814.3, Z1 = -753.5;
export const HOTEL: Mass[] = [
  { id: 'penn_base', r: [X0, X1, Z0, Z1], from: 0, to: 18.2, style: 'hotelBase' },
  { id: 'penn_annex', r: [X1, -468.3, Z0, Z1], from: 0, to: 22, style: 'annex' },
  { id: 'penn_wing1', r: [X0, -567, Z0, Z1], from: 18.2, to: 77.8, style: 'hotelWing' }, { id: 'penn_wing4', r: [-501, X1, Z0, Z1], from: 18.2, to: 77.8, style: 'hotelWing' },
  { id: 'penn_wing2', r: [-557, -539.5, -784, -754], from: 18.2, to: 83, style: 'hotelWing' }, { id: 'penn_wing3', r: [-529, -511, -784, -754], from: 18.2, to: 85.3, style: 'hotelWing' },
  { id: 'penn_spine', r: [-567, -501, -800, -784], from: 18.2, to: 84.6, style: 'hotelWing' }, { id: 'penn_north', r: [-562, -506, -810, -800], from: 18.2, to: 77.8, style: 'hotelWing' },
  // roof houses on the survey's own outlines (herald_massing.json): one drawn half a metre inside its block leaves the plain shell showing
  { id: 'penn_mid1', r: [-585, -569, -813, -754], from: 77.8, to: 82.5, style: 'hotelTop' }, { id: 'penn_top1', r: [-582, -572, -810, -758], from: 82.5, to: 86.7, style: 'hotelTop' },
  { id: 'penn_mid4', r: [-500, -483, -812, -755], from: 77.8, to: 81.4, style: 'hotelTop' }, { id: 'penn_top4', r: [-495, -488, -798, -763], from: 81.4, to: 89.5, style: 'hotelTop' },
  { id: 'penn_topn', r: [-556, -510, -808, -785], from: 77.8, to: 91.5, style: 'hotelTop' },
];
export const ONE_PENN: Mass[] = [
  { id: 'onepenn_tower', r: [-809.7, -716, -874.2, -849.5], from: 0, to: 223, style: 'bands' },
  { id: 'onepenn_south', r: [-801.1, -724.2, -849.5, -845.5], from: 0, to: 210, style: 'bands', gameId: 4201 }, { id: 'onepenn_north', r: [-801.1, -724.2, -878.2, -874.2], from: 0, to: 210, style: 'bands', gameId: 6129 },
  { id: 'onepenn_mid', r: [-763.8, -688.9, -883.8, -840.1], from: 0, to: 47, style: 'finned', gameId: 4200 }, { id: 'onepenn_low', r: [-727.1, -670.8, -892.3, -831.7], from: 0, to: 27, style: 'finned', gameId: 4202 },
];
/** Two Penn: the office slab beside the Garden with its plant house, and the low block toward 31st */
export const TWO_PENN: Mass[] = [
  { id: 'twopenn', r: [-688.75, -644.75, -798.8, -687.8], from: 0, to: 125.5, style: 'piers' }, { id: 'twopenn_plant', r: [-677, -656, -771, -721], from: 125.5, to: 131.5, style: 'piers', group: 'twopenn' },
  { id: 'twopenn_low', r: [-698.9, -663, -720.3, -678.75], from: 0, to: 16, style: 'podium', gameId: 5589 },
];
const ring = (r: Mass['r']): P2[] => [[r[0], r[3]], [r[1], r[3]], [r[1], r[2]], [r[0], r[2]]];
export const MASSES: Record<string, BuildingSpec> = Object.fromEntries([
  ...massSpecs('Hotel Pennsylvania', '401 Seventh Avenue', 4138, HOTEL, ring([X0, -468.3, Z0, Z1]), { penn_base: [{ face: 3, s: -783.45 - Z0, w: 1.6, kindId: 13 }] /* the ballroom, interiors' z */ }),
  ...massSpecs('One Penn Plaza', '250 West 34th Street', 4199, ONE_PENN, ring([-809.7, -670.8, -892.3, -831.7])),
  ...massSpecs('Two Penn Plaza', '2 Pennsylvania Plaza', 5588, TWO_PENN, ring([-688.75, -644.75, -798.8, -687.8]), { twopenn: [{ face: 2, s: 31.3, w: 1.6, kindId: 13 }] /* the Garden's lobby, interiors' x -676.05 */ }),
  { id: 'penn_portico', name: 'Hotel Pennsylvania, entrance', address: '401 Seventh Avenue', gameId: 4138, bbox: [X0 - 4, X0, -796, -771] as BuildingSpec['bbox'], collapse: 'faces' as const, floors: [{ kind: 'single' as const, h: 0.12 }], cornice: { h: 0, proj: 0 }, roofH: 14.6, reveal: 0,
    seat: ring([X0, -468.3, Z0, Z1]), tint: HOTEL_TINT, faces: [], build: hotelPortico([X0, Z0], [X0, Z1], PORTICO, PORTICO_BAY), proxy: porticoShadow([X0, Z0], [X0, Z1], PORTICO, PORTICO_BAY) },
  { id: 'penn_staff', name: 'Hotel Pennsylvania, staff entrance', address: 'West 33rd Street', gameId: 4138, bbox: [X1 - STAFF - 2, X1 - STAFF + 2, Z0 - 1.6, Z0] as BuildingSpec['bbox'], collapse: 'faces' as const, floors: [{ kind: 'single' as const, h: 0.12 }], cornice: { h: 0, proj: 0 }, roofH: 4.6, reveal: 0,
    seat: ring([X0, -468.3, Z0, Z1]), tint: HOTEL_TINT, faces: [], build: staffDoor([X1, Z0], [X0, Z0], STAFF), proxy: (k: Kit, oy: number, t: FacadeTools) => { k.f = t.frameFor([X1, Z0], [X0, Z0], oy).fr; k.box('shadow', STAFF - 1.85, STAFF + 1.85, -0.6, 4.55, 0, 0.3, []); } },
].map((s) => [s.id, s]));
/** groups by how far apart they stand, so a wing across the block keeps its far version */
export const MASS_GROUPS: Record<string, string[]> = Object.fromEntries([...HOTEL, ...ONE_PENN, ...TWO_PENN].filter((m) => !m.group && MASSES[m.id].faces.length).map((m) => [m.id, [`${m.id}_street`, m.id, ...[...HOTEL, ...ONE_PENN, ...TWO_PENN].filter((q) => q.group === m.id).map((q) => q.id), ...(m.id === 'penn_base' ? ['penn_portico', 'penn_staff'] : [])].filter((q) => MASSES[q])]));
