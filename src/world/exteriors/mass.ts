/**
 * Landmarks made of stacked masses (Met Life's block on Madison Avenue, 41 Madison): each mass is a footprint and a height, its walls start
 * where a lower mass's roof meets them, and its windows sit on one storey grid for the whole building. Four wall kinds: 'deco' (projecting
 * piers, dark spandrels), 'office' (plain limestone, paired windows), 'campanile' (Met Life's tower: three window groups a side, clocks,
 * loggia, pyramid) and 'curtain' (1974 bronze glass). Pure data on the facade grammar's own parts; no new material.
 * Met Life by 1974: the tower's marble stripped smooth in the 1960s, the south block rebuilt plain in the 1950s, the 1928-50 north building.
 * (The tower on top of the south block in the source heights is from the 2020s: left out.)
 */
import { fract, frameFor, glassRGB, opening, wallWithHoles, LOD, type BuildingSpec } from './facade';
import type { Kit, MatKey } from './kit';
import { metBase, metCorner } from './metFoot';
import { gothicCrown, gothicWall } from './newYorkLife';
import { stripsWall, towerShaft } from './massStrips';
import { letters } from './props';

type P2 = [number, number];
export type MassKind = 'deco' | 'office' | 'campanile' | 'curtain' | /** Met Life's south block of the 1950s (massStrips.ts) */ 'strips' | 'steps' | 'box' | /** New York Life (newYorkLife.ts) */ 'gothicFoot' | 'gothic' | 'gothicCrown';
export interface Mass { ring: P2[]; h: number; kind: MassKind; storey?: number; bay?: number }
export interface MassSpec { masses: Mass[]; storey: number; bay: number; seed: number; /** 'deco' walls with relief: the panes lie back between full piers and a band at every floor */ deep?: boolean; /** 'deep' walls: between the piers one unbroken upright strip of this color (dark metal or slate spandrels), no bands of the wall's brick at the floors */ strips?: [number, number, number]; /** only on masses at least this high (m) */ stripsFrom?: number; /** 'deep' walls: the two floors under the top stand in an arcade, round arches of this material between the piers */ arcade?: MatKey; /** a cornice this far out (m) in place of the plain parapet */ crown?: number; /** walls that aren't on `fronts` are bare lot-line walls of this brick, with a few windows */ blank?: MatKey; /** the walls' material (limestone if not given) */ wall?: MatKey; /** start this high (m) along `fronts`: a shop storey from the facade grammar stands below, as another part of the group; other walls run down plain */ above?: number; fronts?: [P2, P2][]; /** blocks another front draws: they only hide the walls against them */ others?: Mass[]; /** share of lit windows after dark (0.13 if not given; 0.2 for curtain walls); near 0 for a closed building */ lit?: number; /** no coping: a fluted blank band whose tips stand up against the sky (Met Life north) */ crest?: boolean; }
/** the building in hand's own share of lit windows */
let LATE: number | undefined;

const inRing = (r: P2[], x: number, z: number) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
const area = (r: P2[]) => r.reduce((a, p, i) => { const q = r[(i + 1) % r.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;

/** ear clipping for a simple ring; triangles as index triples */
export function earclip(r: P2[]): [number, number, number][] {
  const idx = r.map((_, i) => i), out: [number, number, number][] = [], s = Math.sign(area(r));
  const cr = (a: P2, b: P2, c: P2) => ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) * s;
  for (let guard = 0; idx.length > 3 && guard < 5000; guard++) {
    let cut = false;
    for (let i = 0; i < idx.length; i++) {
      const a = idx[(i + idx.length - 1) % idx.length], b = idx[i], c = idx[(i + 1) % idx.length], k = cr(r[a], r[b], r[c]);
      if (Math.abs(k) < 1e-6) { idx.splice(i, 1); cut = true; break; }
      if (k < 0 || idx.some((q) => q !== a && q !== b && q !== c && cr(r[a], r[b], r[q]) >= 0 && cr(r[b], r[c], r[q]) >= 0 && cr(r[c], r[a], r[q]) >= 0)) continue;
      out.push([a, b, c]); idx.splice(i, 1); cut = true; break;
    }
    if (!cut) break;
  }
  if (idx.length === 3) out.push([idx[0], idx[1], idx[2]]);
  return out;
}

interface Wall { a: P2; b: P2; from: number }
/** a mass's walls where the open air or a lower roof meets them, outward normal (-tz, tx) */
export function massWalls(all: Mass[], m: Mass): Wall[] {
  const r = area(m.ring) > 0 ? [...m.ring].reverse() : m.ring, out: Wall[] = [];
  // (the frame's normal is (-tz, tx): out of a ring wound with negative shoelace area in x, z)
  for (let i = 0; i < r.length; i++) {
    const p = r[i], q = r[(i + 1) % r.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 0.15) continue;
    const t: P2 = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], N = Math.max(1, Math.round(L / 1.5)); let s0 = 0, h0 = -1;
    const at = (s: number): P2 => [p[0] + t[0] * s, p[1] + t[1] * s];
    const put = (s1: number) => { if (h0 < m.h - 0.8) out.push({ a: at(s0), b: at(s1), from: h0 }); };
    for (let k = 0; k < N; k++) {
      const c = at(((k + 0.5) * L) / N), h = Math.max(0, ...all.filter((o) => o !== m && inRing(o.ring, c[0] - t[1] * 0.5, c[1] + t[0] * 0.5)).map((o) => o.h));
      if (h0 < 0) h0 = h; else if (Math.abs(h - h0) > 0.5) { put((k * L) / N); s0 = (k * L) / N; h0 = h; }
    }
    put(L);
  }
  return out;
}

const LIME: MatKey = 'limestone_smooth';
/** the storeys someone on the sidewalk stands next to get real openings; above, panes flush between projecting piers */
const DEEP = 14;

function massWall(k: Kit, w: Wall, top: number, kind: MassKind, S: MassSpec, n: number) {
  const L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]), ground = w.from < 1, y0 = ground ? -3 : w.from - 0.3;
  const h = (q: number) => fract(Math.sin(S.seed * 3.17 + n * 11.3 + q * 5.731) * 43758.5), st = S.storey;
  k.resetState();
  const wall: MatKey = kind === 'curtain' ? 'paint' : S.wall ?? LIME, margin = Math.min(1.1, L * 0.08), nb = Math.max(1, Math.round((L - 2 * margin) / S.bay)), bw = (L - 2 * margin) / nb;
  const ww = kind === 'curtain' ? bw - 0.12 : kind === 'deco' ? (S.deep ? bw * 0.56 : S.crest ? Math.min(1.75, bw * 0.55) : Math.min(1.45, bw * 0.5)) : kind === 'campanile' ? Math.min(1.15, bw * 0.62) : Math.min(2.1, bw * 0.6), sill = kind === 'curtain' ? 0.75 : 0.85, wh = kind === 'curtain' ? st - 0.85 : kind === 'office' ? 2.2 : 1.95;
  const first = Math.ceil((w.from + 0.2) / st), last = Math.floor((top - (S.crest ? 3.4 : 0.9)) / st) - 1; // whole storeys between the roofs
  const small = L < 1.8, glass = (i: number, c: number, y: number, d: number) => { // one pane, its room packed as everywhere
    const q = h(100 + i * 37 + c * 7); k.rgb = glassRGB(q < (LATE ?? (kind === 'curtain' ? 0.2 : 0.13)), fract(q * 91.7), ww / 2, kind !== 'curtain' && fract(q * 13.1) < 0.45 ? wh * (0.35 + fract(q * 5.3) * 0.5) : 99, kind === 'curtain' ? 0 : wh);
    const s = margin + (c + 0.5) * bw; k.uvMap = (s2, yy) => [s2 - s, yy - y]; k.wall('glass', s - ww / 2, s + ww / 2, y, y + wh, d); k.rgb = null; k.uvMap = null;
  };
  const soot = (a: number, b: number, y: number, len: number, str: number) => { if (b - a < 0.15 || len < 0.2) return; k.rgb = [str, b - a, fract(a * 0.37 + y * 0.11)]; k.uvMap = (s, yy) => [(s - a) / (b - a), (y - yy) / len]; k.wall('streak', a, b, y - len, y, 0.006); k.rgb = null; k.uvMap = null; };
  // the wall itself
  let yl = y0; k.grime = 0.95;
  if (ground && S.crest) { yl = top < 46 && L > 8.5 ? metCorner(k, L) : metBase(k, L, n, L > 25); k.resetState(); k.grime = 0.95; }
  else if (ground && !small && kind !== 'curtain' && LOD < 2) {
    // ground storey: rusticated blocks on a polished granite plinth, tall arched windows, bronze doors in the middle arches; then storeys of
    // real openings, block-jointed too up to DEEP
    const RU: MatKey = 'limestone', g = st * 1.55, N = Math.max(1, Math.floor(nb / 2)), mid = L > 9 ? Math.floor(N / 2) : -1, door = (c: number) => c === mid || (L > 60 && (c === 1 || c === N - 2));
    const holes = Array.from({ length: N }, (_, c) => { const s = margin + ((c + 0.5) * (L - 2 * margin)) / N, r = Math.min(1.25, (L / N) * 0.28); return { s0: s - r, s1: s + r, y0: door(c) ? 0.02 : 1.0, y1: g - r - 0.9, arch: true }; });
    k.wall(RU, 0, L, y0, 0.0); wallWithHoles(k, RU, 0, L, 0, g, holes);
    holes.forEach((o, c) => {
      const s = (o.s0 + o.s1) / 2, r = (o.s1 - o.s0) / 2;
      k.grime = 0.9; opening(k, o, 0.42, RU, { lit: door(c) || h(c) < 0.5, seed: h(c + 9), blind: 0, ac: false, streak: 0 }, 0);
      // the arch: a smooth moulding round it and a keystone
      const M = 10, arc = (q: number): [number, number, number][] => [[s - q, o.y0, 0.06], ...Array.from({ length: M + 1 }, (_, v) => [s - q * Math.cos((v / M) * Math.PI), o.y1 + q * Math.sin((v / M) * Math.PI), 0.06] as [number, number, number]), [s + q, o.y0, 0.06]];
      k.grime = 0.92; k.strip(LIME, arc(r), arc(r + 0.26)); k.grime = 0.6; k.strip(LIME, arc(r + 0.26), arc(r + 0.26).map(([a, b]) => [a, b, 0] as [number, number, number]));
      k.grime = 0.95; k.box(LIME, s - 0.2, s + 0.2, o.y1 + r - 0.06, o.y1 + r + 0.55, 0, 0.16, ['back'], 1, 0.6);
      if (door(c)) { // a pair of bronze doors under a glazed fan, lanterns either side
        const D: MatKey = 'sash', B: [number, number, number] = [0.85, 0.62, 0.4], d0 = -0.38, d1 = -0.3, top2 = Math.min(o.y1 - 0.1, 2.75); k.col = B; k.grime = 0.9;
        for (const [a, b] of [[o.s0, o.s0 + 0.12], [s - 0.09, s + 0.09], [o.s1 - 0.12, o.s1]]) k.box(D, a, b, 0, top2, d0, d1, ['back', 'top', 'bottom']);
        k.box(D, o.s0, o.s1, top2, top2 + 0.22, d0, d1 + 0.05, ['back']); k.box(D, o.s0, o.s1, 0, 0.42, d0, d1, ['back', 'bottom']); k.box(D, o.s0, o.s1, o.y1 - 0.05, o.y1 + 0.05, d0, d1, ['back']);
        k.col = [2.2, 1.6, 0.75]; k.box(D, s - r * 0.62, s - 0.16, 1.02, 1.07, d1, d1 + 0.06, ['back']); k.box(D, s + 0.16, s + r * 0.62, 1.02, 1.07, d1, d1 + 0.06, ['back']); k.col = null;
        k.box('stone', o.s0 - 0.3, o.s1 + 0.3, -0.5, 0.1, -0.42, 0.34, ['back', 'bottom'], 0.9, 0.6);
        for (const q of [-1, 1]) { const x = s + q * (r + 0.72); k.col = [0.05, 0.045, 0.035]; k.bar('paint', [x, 2.5, 0], [x, 2.62, 0.3], 0.05); k.lathe('paint', [x, 2.98, 0.32], [0, 1, 0], [[0.17, 0], [0.12, 0.09], [0.02, 0.2]], 8, [true, false]); k.col = [1, 0.85, 0.6]; k.cyl('globe', x, 0.32, 2.55, 2.98, 0.12, 0.15, 8); k.col = null; }
      }
    });
    // plinth, broken at the doors; a string course over the arches
    let ps = 0; const plinth = (a: number, b: number) => { if (b - a > 0.1) { k.grime = 0.8; k.col = [0.42, 0.42, 0.44]; k.box('stone', a, b, -0.6, 0.86, 0, 0.12, ['back', 'bottom'], 1, 0.7); k.col = null; } };
    holes.forEach((o, c) => { if (door(c)) { plinth(ps, o.s0 - 0.3); ps = o.s1 + 0.3; } }); plinth(ps, L);
    k.grime = 0.9; k.box(LIME, 0, L, g, g + 0.45, 0, 0.3, ['back'], 1, 0.45); k.box(LIME, 0, L, g - 0.16, g, 0, 0.12, ['back'], 0.7, 0.5); yl = g;
    for (let i = Math.ceil(g / st + 0.1); i <= last && i * st < DEEP; i++) {
      const y1 = (i + 1) * st, hs = Array.from({ length: nb }, (_, c) => { const s = margin + (c + 0.5) * bw; return { s0: s - ww / 2, s1: s + ww / 2, y0: i * st + sill, y1: i * st + sill + wh, arch: false }; });
      k.grime = 0.95; wallWithHoles(k, RU, 0, L, yl, y1, hs); yl = y1;
      hs.forEach((o, c) => { const q = h(100 + i * 37 + c * 7); k.grime = 0.9; opening(k, o, 0.28, RU, { lit: q < (LATE ?? 0.13), seed: fract(q * 91.7), blind: fract(q * 13.1) < 0.45 ? 0.4 : 0, ac: fract(q * 7.7) < 0.1, streak: 0 }, i * st);
        k.grime = 0.95; k.box(LIME, o.s0 - 0.12, o.s1 + 0.12, o.y0 - 0.16, o.y0, 0, 0.13, ['back'], 1, 0.4); soot(o.s0 - 0.1, o.s1 + 0.1, o.y0 - 0.16, Math.min(1.5, o.y0 - 0.16 - (i * st - (st - sill - wh))), 0.55 + q * 0.4); }); // rain washes the sill's dirt down
    }
    // a belt closing the jointed base, and the soot each ledge keeps dry under it
    k.grime = 0.9; k.box(LIME, 0, L, yl - 0.05, yl + 0.4, 0, 0.26, ['back'], 1, 0.45);
    for (let c = 0; c <= N; c++) { const a = c ? holes[c - 1].s1 + 0.28 : 0, b = c < N ? holes[c].s0 - 0.28 : L; soot(a, b, g - 0.16, 3.2, 0.95); }
    if (kind === 'campanile' && Math.abs(w.a[0] - w.b[0]) < 1 && w.a[0] < 152) { k.col = [0.1, 0.085, 0.06]; letters(k, 'paint', 'MEGAPOLITAN LIFE', L / 2, g + 0.72, 0, 0.72, 0.05, LOD, 0.16); k.col = null; } // cut over the Madison Avenue doors (content/landmarks.json)
  }
  if (kind === 'curtain') k.col = [0.045, 0.036, 0.028]; // bronze-anodized aluminium
  const shaft = kind === 'campanile' && L > 15; if (shaft) towerShaft(k, L, yl, top, st, S.seed, n); else { k.grime = 1; k.wall(wall, 0, L, yl, top); }
  if (!small && !shaft) for (let i = Math.max(first, Math.ceil(yl / st - 0.01)); i <= last; i++) { if (ground && i === 0 && kind !== 'curtain') continue; for (let c = 0; c < nb; c++) glass(i, c, i * st + sill, 0.012); }
  // piers: the wall's relief from the ground up to the parapet (as the storeys above DEEP have flush panes)
  if (LOD < 2 && !small && S.deep && kind === 'deco') { // piers 34 cm and bands 22 cm out: every window sits in a real recess, at three quads a pier and three a floor
    const pd = 0.34, yb = Math.max(yl, w.from), g2 = (bw - ww) / 2, jit = (q: number) => 0.88 + h(q) * 0.12;
    for (let c = 0; c <= nb; c++) { const a = c ? margin + c * bw - g2 : -pd, b = c < nb ? margin + c * bw + g2 : L + pd; k.grime = jit(700 + c); k.box(wall, a, b, yb, top - 0.5, 0, pd, ['back', 'bottom', 'top', ...(c ? [] : ['left']), ...(c < nb ? [] : ['right'])], 1, 0.92); }
    const strips = S.strips && top >= (S.stripsFrom ?? 0) ? S.strips : null, arc = S.arcade && L > 5 && last - first > 3 ? last : 99, tint = k.col;
    if (strips) for (let i = first - 1; i <= last; i++) { const a = Math.max(yb, i * st + sill + wh), b = Math.min(top - 0.5, (i + 1) * st + sill); if (b - a < 0.1) continue; if (i === last) { k.grime = 0.9; k.box(wall, 0, L, a, b, 0, 0.22, ['back', 'left', 'right'], 1, 0.72); continue; } const v = 0.85 + h(820 + i) * 0.3; k.col = [strips[0] * v, strips[1] * v, strips[2] * v]; k.wall('paint', 0, L, a, b, 0.03); k.col = tint; }
    if (arc < 99) for (let c = 0; c < nb; c++) { // from pier to pier: a round head over the top window, a dark panel between the two floors
      const s = margin + (c + 0.5) * bw, r = ww / 2, ys = arc * st + sill + wh - r * 0.55, y1 = Math.min(top - 0.5, ys + r + 0.55), N = 6, bow = Array.from({ length: N + 1 }, (_, j): [number, number, number] => [s - r * Math.cos((j / N) * Math.PI), ys + r * Math.sin((j / N) * Math.PI), pd - 0.02]); k.grime = 0.95; k.strip(S.arcade!, bow, bow.map(([x]): [number, number, number] => [x, y1, pd - 0.02])); k.grime = 0.6; k.strip(S.arcade!, bow.map(([x, y]): [number, number, number] => [x, y, 0.02]), bow); k.col = [0.06, 0.06, 0.055]; k.wall('paint', s - r, s + r, (arc - 1) * st + sill + wh, arc * st + sill, 0.04); k.col = tint; }
    if (!strips) for (let i = first - 1; i <= last; i++) { const a = Math.max(yb, i * st + sill + wh), b = Math.min(top - 0.5, (i + 1) * st + sill); if (b - a < 0.1 || i === arc - 1) continue; k.grime = jit(800 + i) * 0.96; k.box(wall, 0, L, a, b, 0, 0.22, ['back', 'left', 'right'], 1, 0.72); }
  } else if (LOD < 2 && !small && kind !== 'office' && !shaft) {
    const pw = kind === 'curtain' ? 0.12 : (bw - ww) * 0.62, pd = kind === 'curtain' ? 0.16 : 0.32, yb = Math.max(yl, w.from);
    if (kind === 'curtain') k.col = [0.06, 0.047, 0.035];
    for (let c = 0; c <= nb; c++) { const s = Math.min(L - pw / 2, Math.max(pw / 2, margin + c * bw)); k.grime = 0.95; k.box(wall, s - pw / 2, s + pw / 2, yb, top - (kind === 'curtain' ? 0 : 0.5), 0, pd, ['back', 'bottom']); }
  } else if (LOD < 2 && !small && !shaft) for (let i = Math.max(1, first); i <= last; i += 1) if (i * st > yl && i % 4 === 0) { k.grime = 0.85; k.box(wall, 0, L, i * st - 0.12, i * st + 0.12, 0, 0.12, ['back'], 1, 0.6); } // belt courses on the plain block
  // parapet
  if (S.crown && L > 1.8) { const o = S.crown; k.grime = 0.92; k.box(wall, 0, L, top - 2.1, top - 1.2, 0, 0.4, ['back'], 1, 0.55); k.box(LIME, -o, L + o, top - 1.2, top - 0.3, 0, o, ['back'], 1, 0.35); k.wall(wall, 0, L, top - 0.3, top + 0.5, 0); if (LOD < 2) for (let s = 0.4; s < L - 0.3; s += LOD ? 1.5 : 0.75) k.box(LIME, s, s + 0.3, top - 1.65, top - 1.2, 0.4, o * 0.75, ['back', 'top'], 0.85, 0.5); k.col = null; return; }
  if (S.crest && LOD < 2 && L > 1.2) { // flutes of three heights, rising to the middle of the wall: the scalloped edge of every setback
    const y = top - 3.1, nf = Math.max(2, Math.round(L / (LOD ? 1.6 : 1.15))), fw = L / nf; k.grime = 0.9; k.wall(wall, 0, L, top, top + 0.3, 0); k.wall(wall, 0, L, y, top + 0.3, 0.02, [0.95, 0.95, 0.8, 0.8]);
    for (let i = 0; i < nf; i++) { const q = i % 3 === 1 ? 1 : 0.45, tip = top + 0.35 + 0.75 * q, a = i * fw + fw * 0.12, b = (i + 1) * fw - fw * 0.12, d = 0.2 + 0.18 * q, c = (a + b) / 2; k.grime = 0.95; k.box(wall, a, b, y - 0.6 * q, tip - 0.25, 0, d, LOD ? ['back', 'top', 'bottom'] : ['back', 'top'], 1, 0.7); k.grime = 1; k.poly(wall, [[a, tip - 0.25, d], [b, tip - 0.25, d], [c + 0.12, tip, d - 0.1], [c - 0.12, tip, d - 0.1]], [0, 0.37, 0.93]); k.box(wall, a, b, top, tip - 0.25, -0.3, 0, LOD ? ['bottom', 'front', 'left', 'right'] : ['bottom', 'front'], 1, 0.8); }
    k.rgb = [0.8, L, h(3)]; k.uvMap = (u, v) => [u / L, (y - v) / 8]; k.wall('streak', 0, L, Math.max(yl, y - 8), y, 0.008); k.rgb = null; k.uvMap = null; return;
  }
  k.grime = 0.9; k.box(wall, -0.04, L + 0.04, top - 0.55, top + 0.5, 0, kind === 'curtain' ? 0.1 : 0.36, kind === 'curtain' ? ['back'] : ['back'], 1, 0.6); k.wall(wall, 0, L, top, top + 0.5, 0); k.col = null;
  if (LOD < 2 && kind !== 'curtain' && L > 3) { k.rgb = [0.8, L, h(3)]; k.uvMap = (s, y) => [s / L, (top - 0.55 - y) / 6]; k.wall('streak', 0, L, Math.max(yl, top - 6.5), top - 0.55, 0.008); k.rgb = null; k.uvMap = null; }
}

/** Met Life's tower above its shaft: the arcaded loggia, a set-back drum of storeys, the pyramid with its dormers, the gold cupola. */
export function campanileTop(k: Kit, ring: P2[], y: number, oy: number, lod: 0 | 1 | 2) {
  const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2, hx = (Math.max(...xs) - Math.min(...xs)) / 2, hz = (Math.max(...zs) - Math.min(...zs)) / 2;
  const sq = (i: number): { a: P2; b: P2 }[] => { const X = hx - i, Z = hz - i; return ([[[cx + X, cz + Z], [cx - X, cz + Z]], [[cx - X, cz + Z], [cx - X, cz - Z]], [[cx - X, cz - Z], [cx + X, cz - Z]], [[cx + X, cz - Z], [cx + X, cz + Z]]] as [P2, P2][]).map(([b, a]) => ({ a, b })); };
  const side = (f: { a: P2; b: P2 }) => { const q = frameFor({ ...f, kind: 'party' }, oy); k.resetState(); k.f = q.fr; return q.L; };
  const y1 = y + 16, y2 = y1 + 32.5, i1 = 2.4, i2 = Math.min(hx, hz) - 4.3; // drum top, pyramid top
  for (const f of sq(i1)) { // the drum: tall paired windows between pilasters
    const L = side(f); k.grime = 0.95; k.wall(LIME, 0, L, y - 0.3, y1); const n = 5, bw = L / n;
    for (let c = 0; c < n; c++) for (let j = 0; j < 4; j++) { const s = (c + 0.5) * bw, yy = y + 0.9 + j * 3.75; k.rgb = glassRGB(fract(c * 0.37 + j * 0.61) < 0.12, fract(c * 0.71 + j * 0.23), 0.6, 99, 2.2); k.uvMap = (s2, v) => [s2 - s, v - yy]; k.wall('glass', s - 0.6, s + 0.6, yy, yy + 2.2, 0.012); k.rgb = null; k.uvMap = null; }
    if (lod < 2) for (let c = 0; c <= n; c++) { const s = Math.min(L - 0.4, Math.max(0.4, c * bw)); k.box(LIME, s - 0.4, s + 0.4, y, y1 - 0.8, 0, 0.35, ['back', 'bottom']); }
    k.grime = 0.85; k.box(LIME, -0.7, L + 0.7, y1 - 0.8, y1 + 0.5, 0, 0.8, ['back'], 1, 0.6);
  }
  sq(i1).forEach((f, e) => { // the pyramid, three rows of small dormers
    const g = sq(i2)[e], q = frameFor({ ...f, kind: 'party' }, oy), L = q.L, r = i2 - i1, M = Math.hypot(g.b[0] - g.a[0], g.b[1] - g.a[1]); k.resetState(); k.f = q.fr; k.grime = 0.85;
    k.strip(LIME, [[0, y1 + 0.5, 0], [L, y1 + 0.5, 0]], [[(L - M) / 2, y2, -r], [(L + M) / 2, y2, -r]]);
    if (lod < 2) [5, 4, 4, 3, 2].forEach((n, row) => { const v = 0.05 + row * 0.185, yy = y1 + 0.5 + (y2 - y1) * v, d = -r * v, H = 2.7 - row * 0.15; for (let c = 0; c < n; c++) { const s = L / 2 + (c - (n - 1) / 2) * (3.6 - row * 0.12); // a stone dormer: its window dark and deep, a gable over it
      k.grime = 0.9; k.box(LIME, s - 0.95, s + 0.95, yy, yy + H, d - 1.7, d + 0.5, ['back', 'bottom', 'top'], 1, 0.7); k.poly(LIME, [[s - 1.1, yy + H, d + 0.6], [s + 1.1, yy + H, d + 0.6], [s, yy + H + 1.0, d + 0.6]], [0, 0, 1]); for (const e of [-1, 1]) k.poly(LIME, e < 0 ? [[s - 1.1, yy + H, d - 1.9], [s - 1.1, yy + H, d + 0.6], [s, yy + H + 1.0, d + 0.6], [s, yy + H + 1.0, d - 2.1]] : [[s + 1.1, yy + H, d + 0.6], [s + 1.1, yy + H, d - 1.9], [s, yy + H + 1.0, d - 2.1], [s, yy + H + 1.0, d + 0.6]], [e * 0.67, 0.74, 0]);
      k.col = [0.045, 0.045, 0.045]; k.grime = 1; k.wall('paint', s - 0.6, s + 0.6, yy + 0.35, yy + H - 0.25, d + 0.512); k.col = null; } });
  });
  // the cupola: an octagonal colonnade, a gilded dome and lantern, lit after dusk
  k.resetState(); k.f = frameFor({ a: [cx, cz], b: [cx + 1, cz], kind: 'party' }, oy).fr;
  const seg = lod === 2 ? 8 : 16, col = (n: number, R: number, r: number, a: number, b: number) => { if (lod < 2) for (let i = 0; i < n; i++) { const q = ((i + 0.5) / n) * Math.PI * 2; k.cyl(LIME, Math.cos(q) * R, Math.sin(q) * R, a, b, r, r * 0.88, 6, [false, false]); } };
  k.grime = 0.9; k.box(LIME, -5.1, 5.1, y2 - 0.7, y2 + 0.3, -5.1, 5.1, [], 1, 0.5); k.box(LIME, -4.9, 4.9, y2 + 0.3, y2 + 1.3, -4.9, 4.9, ['bottom'], 1, 0.8); k.cyl(LIME, 0, 0, y2 + 1.3, y2 + 2.1, 4.2, 4.2, 8);
  k.grime = 0.42; k.cyl(LIME, 0, 0, y2 + 2.1, y2 + 9, lod === 2 ? 3.5 : 2.5, lod === 2 ? 3.5 : 2.5, 8, [false, false]); k.grime = 0.92; col(8, 3.55, 0.52, y2 + 2.1, y2 + 9); k.cyl(LIME, 0, 0, y2 + 9, y2 + 10.3, 4.3, 4.5, 8, [true, true]);
  k.col = [0.72, 0.47, 0.13]; k.lathe('paint', [0, y2 + 10.3, 0], [0, 1, 0], [[3.7, 0], [3.5, 1.1], [2.8, 2.3], [2.0, 3.0]], seg, [false, true]); k.col = null; k.cyl(LIME, 0, 0, y2 + 13.2, y2 + 13.9, 2.1, 2.1, 8); col(8, 1.62, 0.22, y2 + 13.9, y2 + 17.3); k.cyl(LIME, 0, 0, y2 + 17.3, y2 + 18, 2.1, 2.2, 8, [true, true]);
  k.col = [0.72, 0.47, 0.13]; k.lathe('paint', [0, y2 + 18, 0], [0, 1, 0], [[1.75, 0], [1.5, 1.0], [0.7, 1.9], [0.36, 2.3], [0.46, 2.7], [0.2, 3.3], [0.05, 5.6]], seg, [false, true]); k.col = null;
  k.col = [1, 0.82, 0.5]; k.uvMap = () => [0, 8000.5]; k.cyl('globe', 0, 0, y2 + 13.9, y2 + 17.2, 1.2, 1.2, 8); k.uvMap = null; k.col = null; // the lantern: flashes the time (towerSignal.ts)
}

/** a clock four storeys tall, plain-faced (content/brands.json: "the clock faces plain"). The hands tell the game's time: every vertex sits on
 *  the pivot, uv = its offset from there at twelve o'clock (across, along), red = 1 for the hour hand (nodes.ts 'clockhand') */
export function clock(k: Kit, s: number, y: number, r: number, lod: 0 | 1 | 2) {
  const n = lod === 2 ? 20 : 40, ring = (q: number, d: number): [number, number, number][] => Array.from({ length: n + 1 }, (_, i) => [s + Math.cos((i / n) * Math.PI * 2) * q, y + Math.sin((i / n) * Math.PI * 2) * q, d]);
  k.grime = 0.8; k.strip('stone', ring(r + 0.55, 0.5), ring(r, 0.6)); k.strip('stone', ring(r + 0.55, 0.0), ring(r + 0.55, 0.5));
  k.rgb = [0, 1, 0]; k.uvMap = () => [0, 0]; k.strip('clockhand', ring(r, 0.5), ring(0.05, 0.5)); k.rgb = null; k.uvMap = null; k.col = [0.03, 0.03, 0.032]; k.grime = 1;
  const bar = (a: number, r0: number, r1: number, w: number, d: number) => { const c = Math.sin(a), e = Math.cos(a); k.poly('paint', [[s + c * r0 - e * w, y + e * r0 + c * w, d], [s + c * r0 + e * w, y + e * r0 - c * w, d], [s + c * r1 + e * w, y + e * r1 - c * w, d], [s + c * r1 - e * w, y + e * r1 + c * w, d]], [0, 0, 1]); };
  for (let i = 0; i < 12; i++) bar((i / 12) * Math.PI * 2, r * 0.76, r * 0.93, i % 3 ? 0.11 : 0.2, 0.56);
  const hand = (hour: number, tail: number, tip: number, w: number, d: number) => {
    const pts: [number, number][] = [[-w * 0.6, -tail], [w * 0.6, -tail], [w, tip * 0.12], [w * 0.8, tip * 0.8], [0, tip], [-w * 0.8, tip * 0.8], [-w, tip * 0.12]]; let i = 0;
    k.rgb = [hour, 0, 0]; k.uvMap = () => pts[i++]; k.poly('clockhand', pts.map(() => [s, y, d] as [number, number, number]), [0, 0, 1]); k.rgb = null; k.uvMap = null;
  };
  hand(1, r * 0.14, r * 0.56, 0.24, 0.62); hand(0, r * 0.18, r * 0.86, 0.16, 0.68);
  k.lathe('paint', [s, y, 0.5], [0, 0, 1], [[0.3, 0], [0.3, 0.2], [0.05, 0.24]], 10, [false, true]); k.col = null; // the hub
}

/** does this wall stand on one of the street fronts? */
const onFront = (S: MassSpec, w: Wall): boolean => { const c: P2 = [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2]; return (S.fronts ?? []).some(([p, q]) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), s = ((c[0] - p[0]) * (q[0] - p[0]) + (c[1] - p[1]) * (q[1] - p[1])) / l, d = Math.abs((c[0] - p[0]) * (q[1] - p[1]) - (c[1] - p[1]) * (q[0] - p[0])) / l; return d < 0.6 && s > -0.3 && s < l + 0.3; }); };
/** a bare side wall over the neighbours: brick, a column of windows here and there, soot under the coping, patches of newer brick */
function blankWall(k: Kit, L: number, from: number, top: number, S: MassSpec, n: number) {
  const m = S.blank!, h = (q: number) => fract(Math.sin(S.seed * 5.71 + n * 7.7 + q * 3.913) * 43758.5); k.resetState(); k.grime = 0.8; k.wall(m, 0, L, from < 1 ? -3 : from - 0.3, top); k.grime = 0.9; k.box('stone', -0.03, L + 0.03, top, top + 0.5, -0.3, 0.1, ['bottom'], 1, 0.7);
  if (LOD === 2 || L < 5) return; const cols = Math.floor(L / 9), st = S.storey, y0 = Math.max(from + 1, st * 2);
  for (let c = 0; c < cols; c++) { if (h(c) < 0.3) continue; const s = ((c + 0.3 + h(c + 20) * 0.4) * L) / cols; for (let i = Math.ceil(y0 / st); (i + 1) * st < top - 1; i++) { const q = h(c * 31 + i), y = i * st + 0.9; if (q < 0.12) { k.grime = 0.6 + q * 3; k.wall(m, s - 0.55, s + 0.55, y, y + 1.7, 0.012); continue; } /* bricked up */ k.rgb = glassRGB(q > 0.86, fract(q * 91), 0.5, q < 0.5 ? 0.8 : 99, 1.7); k.uvMap = (a, b) => [a - s, b - y]; k.wall('glass', s - 0.5, s + 0.5, y, y + 1.7, 0.012); k.rgb = null; k.uvMap = null; k.grime = 0.8; k.box('stone', s - 0.62, s + 0.62, y - 0.14, y, 0, 0.1, ['back', 'bottom'], 1, 0.6); } }
  for (let i = 0; i < L / 6; i++) { const a = h(50 + i) * (L - 3), b = a + 1.5 + h(70 + i) * 3, len = Math.min(top - from, 4 + h(90 + i) * 12); k.rgb = [0.5 + h(110 + i) * 0.5, b - a, h(i)]; k.uvMap = (s, y) => [(s - a) / (b - a), (top - y) / len]; k.wall('streak', a, Math.min(L, b), top - len, top, 0.02); k.rgb = null; k.uvMap = null; }
}
/** on every side of the tower: the clock over the 25th to 27th floors, the arcaded loggia under the shaft's cornice */
export function loggiaAndClock(k: Kit, L: number, top: number, lod: 0 | 1 | 2) {
  clock(k, L / 2, 107.5, 4.05, lod);
  const y = top - 18; k.grime = 0.8; k.box(LIME, -0.6, L + 0.6, y - 1.1, y, 0, 1.1, ['back'], 1, 0.5); // the balcony it stands on
  k.grime = 0.55; k.wall(LIME, 0.4, L - 0.4, y, y + 13.6, 0.34); const c = 5, bw = (L - 2) / c;
  for (let i = 0; i < c; i++) { const s0 = 1 + i * bw + 0.55, s1 = 1 + (i + 1) * bw - 0.55, r = (s1 - s0) / 2, sm = (s0 + s1) / 2; k.col = [0.2, 0.22, 0.28]; k.grime = 1; k.wall('sash', s0, s1, y + 0.9, y + 10, 0.42); const N = 8; k.strip('sash', Array.from({ length: N + 1 }, (_, j) => [sm - r * Math.cos((j / N) * Math.PI), y + 10, 0.42] as [number, number, number]), Array.from({ length: N + 1 }, (_, j) => [sm - r * Math.cos((j / N) * Math.PI), y + 10 + r * Math.sin((j / N) * Math.PI), 0.42] as [number, number, number])); k.col = null; }
  if (lod < 2) for (let i = 0; i <= c; i++) { const s = 1 + i * bw; k.grime = 0.95; k.box(LIME, s - 0.5, s + 0.5, y, y + 13.6, 0.34, 0.8, ['back', 'bottom']); }
  if (lod < 2) { k.col = [0.05, 0.05, 0.05]; k.grime = 1; for (let i = 0; i < c * 2; i++) { const s = 1 + (i + 0.5) * bw / 2; k.wall('paint', s - 0.5, s + 0.5, y + 14.9, y + 16.1, 0.02); } k.col = null; k.grime = 0.9; k.box(LIME, -0.2, L + 0.2, y + 13.6, y + 14.2, 0, 0.9, ['back'], 1, 0.5); } // a row of small square windows in the frieze
  k.grime = 0.85; k.box(LIME, -1, L + 1, top - 0.6, top + 0.7, 0, 1.3, ['back'], 1, 0.5);
}

export function buildMasses(k: Kit, spec: BuildingSpec, oy: number) {
  const S = spec.mass!; let n = 0; LATE = S.lit;
  k.heightGrime = (y) => (y < 2.4 ? 0.7 + 0.125 * Math.max(0, y) : 1); // the street's splash and hands
  for (const m of S.masses) {
    if (m.kind === 'gothicCrown') { k.f = { ox: 0, oy, oz: 0, tx: 1, tz: 0, nx: 0, nz: 1 }; gothicCrown(k, m.ring, Math.max(...S.masses.filter((q) => q !== m).map((q) => q.h)), m.h, LOD); continue; }
    for (const w0 of massWalls(S.others ? [...S.masses, ...S.others] : S.masses, m)) {
      let w = w0; k.f = frameFor({ a: w.a, b: w.b, kind: 'party' }, oy).fr;
      if (S.blank && !onFront(S, w)) { blankWall(k, Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]), w.from, m.h, S, n++); continue; }
      if (S.above && w.from < S.above) {
        const L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]), shop = onFront(S, w); w = { ...w, from: S.above };
        if (!shop) { k.resetState(); k.grime = 0.85; k.wall(S.wall ?? LIME, 0, L, w0.from < 1 ? -3 : w0.from - 0.3, S.above - 0.25); }
        if (m.h - S.above < 1) continue;
      }
 if (m.kind === 'gothicFoot' || m.kind === 'gothic') gothicWall(k, Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]), w.from, m.h, m.kind, n++, k.f.nx < -0.9);
      else if (m.kind === 'strips' || m.kind === 'steps' || m.kind === 'box') stripsWall(k, Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]), w.from, m.h, m.kind, m.storey ?? S.storey, S.seed, n++); else massWall(k, w, m.h, m.kind, { ...S, storey: m.storey ?? S.storey, bay: m.bay ?? S.bay }, n++);
      if (m.kind === 'campanile') { // the clocks stand on every side's middle, over the 25th to 27th floors; the loggia under the shaft's cornice
        const L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]); if (L >= 15) { k.resetState(); loggiaAndClock(k, L, m.h, LOD); }
      }
    }
    k.resetState(); k.grime = 0.8;
    for (const t of earclip(m.ring)) { const q = t.map((i) => [m.ring[i][0], oy + m.h, m.ring[i][1]] as [number, number, number]); const up = (q[1][2] - q[0][2]) * (q[2][0] - q[0][0]) - (q[1][0] - q[0][0]) * (q[2][2] - q[0][2]) > 0; k.worldPoly('roof', up ? q : [q[0], q[2], q[1]], [0, 1, 0]); }
    if (m.kind === 'campanile') campanileTop(k, m.ring, m.h, oy, LOD);
  }
  k.heightGrime = null;
}

/** the stand-in for the far shadow cascades: every wall half a metre behind its lit face (the street storeys' openings go 0.42 m deep), a slab
 *  for the parapet's edge, the roofs */
export function massShadow(k: Kit, spec: BuildingSpec, oy: number) {
  const S = spec.mass!;
  for (const m of S.masses) {
    if (m.kind === 'gothicCrown') { // the octagon and its steep roof, as gothicCrown draws them
      const y0 = Math.max(...S.masses.filter((q) => q !== m).map((q) => q.h)), cx = m.ring.reduce((a, p) => a + p[0], 0) / m.ring.length, cz = m.ring.reduce((a, p) => a + p[1], 0) / m.ring.length;
      k.f = { ox: cx, oy, oz: cz, tx: 1, tz: 0, nx: 0, nz: 1 }; k.cyl('shadow', 0, 0, y0 - 1, y0 + 9, 12, 12, 8, [false, false]); k.cyl('shadow', 0, 0, y0 + 9, m.h - 4, 11.2, 0.6, 8, [false, false]); continue;
    }
    for (const w of massWalls(S.others ? [...S.masses, ...S.others] : S.masses, m)) {
      const { fr, L } = frameFor({ a: w.a, b: w.b, kind: 'party' }, oy); if (L < 0.3) continue; k.f = fr;
      k.wall('shadow', 0.06, L - 0.06, w.from < 1 ? -3 : w.from - 0.3, m.h - 0.1, -0.5); if (m.h < 30) k.box('shadow', 0.02, L - 0.02, m.h - 0.5, m.h + 0.45, -0.5, 0.3, ['back', 'left', 'right']); // (a 30 cm lip's shadow is lost from higher up)
    }
    if (m.kind === 'campanile') { // the drum and the pyramid, as campanileTop draws them
      const xs = m.ring.map((p) => p[0]), zs = m.ring.map((p) => p[1]), x0 = Math.min(...xs) + 2.4, x1 = Math.max(...xs) - 2.4, z0 = Math.min(...zs) + 2.4, z1 = Math.max(...zs) - 2.4, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, y = oy + m.h;
      const c: P2[] = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; c.forEach((a, i) => { const b = c[(i + 1) % 4]; k.worldPoly('shadow', [[a[0], y, a[1]], [b[0], y, b[1]], [b[0], y + 16.5, b[1]], [a[0], y + 16.5, a[1]]], [0, 1, 0]); k.worldPoly('shadow', [[a[0], y + 16.5, a[1]], [b[0], y + 16.5, b[1]], [cx, y + 58, cz]], [0, 1, 0]); });
    }
    for (const t of earclip(m.ring)) k.worldPoly('shadow', t.map((i) => [m.ring[i][0], oy + m.h - 0.05, m.ring[i][1]] as [number, number, number]), [0, 1, 0]);
  }
}
