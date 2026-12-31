/**
 * Hero-block facade grammar (pure data). A building spec lists its street faces and party walls and a stack of floors;
 * each street face is cut into bays, and every floor dresses its bays with real openings:
 *   - reveals as geometry (jambs, head or arch soffit, sill) instead of the procedural shader's parallax;
 *   - sash windows set back in the reveal (frame, meeting rail, glass);
 *   - stone surrounds, keystones, sills, string courses, carved panels;
 *   - a corbelled brick cornice with a terracotta frieze and modillions;
 *   - a slate mansard with gabled dormers;
 *   - a 1974 ground floor (cast-iron piers, bulkheads, recessed shop glass, transoms, sign fascia).
 * Fire escapes come from fireEscape.ts. See docs/plans/exteriors_slice.md §3 for the kit list.
 */
import { stoneFrame, type FrameSpec } from './stoneFrame';
import { balconet, deepCornice, giantPier, giantSash, type DeepCornice } from './crown';
import { towerFoot, type FootSpec } from './towerFoot';
import { goldAt, goldTile, paintWall, posterRow, wallArtAt, type WallArt } from './wallArt';
import { shopGroups, shopStyles, type Facing, type ShopStyle } from './shopStyle';
import { EMPTY, kindOfSign } from './trades';
import { SIGN_KINDS } from './signKinds';
import { FALLBACK_KINDS, GOODS_CAT } from '../../interiors/shopKinds';
import { KINDS } from '../../interiors/catalog';
import sliceBays from '../../../public/data/interiors/slice_bays.json';
import { Kit, frame, type Frame, type MatKey } from './kit';
import { heightAt, terrainLoaded } from '../../shared/terrain';
import { escapeLayout, escapeSpan, fireEscape, fireEscapeLow, fireEscapeShadow, type EscapeLayout } from './fireEscape';
import { buildFireSite } from './lot';
import { buildMasses, massShadow, type MassSpec } from './mass';
import { BAY_FLOORS, BAY_KINDS } from './bayFloors';
import { COVER, FORM, packLife, SASH_PAINT, useOf, windowLife, type WindowLife, type WindowUse } from './windowLife';
import { CARD_CELLS, CARD_GRID, PRICE_HALVES } from './windowCards';

export type HeadStyle = 'frame' | 'lintel' | 'hood' | 'brick';
/** 'triple': three sashes between two piers on slim mullions, the 1920s loft's own window */
export type FloorKind = 'shop' | 'arched' | 'paired' | 'triple' | 'single';
export interface FloorSpec {
  kind: FloorKind; h: number; sill?: number; head?: number; w?: number; panels?: boolean; courseAbove?: number;
  /** wall material of this storey (default brick); trim and courses stay stone unless `trim` says otherwise */
  mat?: MatKey; trim?: MatKey;
  /** false: no applied stone surround (terracotta-clad shafts) */
  surround?: boolean;
  /** 'paired': round heads on both windows */ arch?: boolean;
  /** 'triple': which of the three have round heads; `sides`: the width of the outer two (m) where the middle one is wider */ arches?: number[]; sides?: number;
  /** a storey of show windows: never painted over, boarded or bricked up */ show?: boolean;
  /** painted stone round every window, on High too (stoneFrame.ts); it takes the place of `surround` */ frame?: FrameSpec;
  /** a small balcony under every window: a slab on two brackets, an iron rail (crown.ts); 'long': one unbroken from end to end */ balcony?: boolean | 'long';
  /** 'arched': a giant arch through two storeys, with its metalwork, between decorated piers (crown.ts) */ giant?: boolean;
  /** this storey carries the face's oriel bays (FaceSpec.oriels) */
  oriel?: boolean;
}
export interface FaceSpec {
  /** wall start and end (world x, z) on the facade line; the outward normal is derived (start → end keeps the street on the left of travel... see frameFor) */
  a: [number, number]; b: [number, number];
  kind: 'street' | 'party' | 'corner';
  /** street faces: bay target width (m) and end margins (m) */
  bay?: number; margin?: number;
  /** the margin at the b end when it differs (windows on a grid the rooms behind already have) */
  marginB?: number;
  /** this face's window width over the shops (m), where it isn't the storeys' own; `gap`: between the two of a pair (0.42) */
  w?: number; gap?: number;
  /** window centers over the shops (m from a) where the front has no even rhythm (pavilions); wins over `bay` */
  at?: number[];
  /** something other than shops at the foot of this front: columns, an arcade, granite, a glass lobby (towerFoot.ts) */
  foot?: FootSpec;
  /** shop storey: its own bay width (a narrow walk-up has two or three windows over one shop window and a door) */
  shopBay?: number; /** its own end margins: redrawing the windows above must not move a shop from the room behind it */ shopMargin?: number;
  /** shop storey: pier centres (m from a) when its bays aren't even, e.g. a stair door beside one wide shop; wins over shopBay */
  shopEdges?: number[];
  /** shop storey: doors at these places along the face (m from a), e.g. the interiors index's street doors */
  doors?: { s: number; w: number; kindId?: number }[];
  /** shop storey: no awnings, painted boards, window cards, neon or roll-down shutters between these two places (m from a): an entrance with its own architecture stands there */
  quiet?: [number, number];
  /** shop storey: one tenant along the whole face (a SHOP_KIND_ID): every bay shows its rooms, not a street of small shops */
  trade?: number;
  /** shop storey: one store holds the whole front; every window without a door of its own shows this kind (SHOP_KIND_ID) */
  shopKind?: number;
  /** shop storey: how each bay's shop is dressed, by bay index (absent: the kit's own striped awnings and shut gates) */
  dress?: ShopDress[];
  /** shop storey: these bays (by index) carry a name board of the area's own: no stock board, no planned sign */
  named?: number[];
  /** shop storey: these bays (by index) are freight entrances, level with the sidewalk: steel doors, no glass, no shop sign or awning */
  freight?: number[];
  /** of those, the ones standing open on a bare dark hall */
  freightOpen?: number[];
  /** mansard hips at the start / end corner (street corner) */
  hipA?: boolean; hipB?: boolean;
  /** party walls: exposed from this height (the neighbour's roof) */
  from?: number;
  fireEscape?: { bays: number[]; fromFloor: number; /** each reaches over this many windows, from its bay on (1) */ span?: number; /** all stairs fall one way (fireEscape.ts) */ fall?: -1 | 0 | 1 };
  /** this face never builds finer than this LOD (secondary fronts: budget) */
  minLod?: 0 | 1 | 2;
  /** bay indices that project as shallow oriels on storeys marked `oriel` */
  oriels?: number[];
}
export interface ShopDress { /** 'plain' canvas of one color, 'metal' a fixed sheet-metal canopy */ awning?: 'none' | 'stripe' | 'plain' | 'metal'; color?: [number, number, number];
  /** a roll-down gate stopped this high over the sidewalk (m); 0 shut. Only over a window without a door or a live room */ gate?: number; /** the show window painted over from inside, in this color */ painted?: [number, number, number];
  /** what the window shows (a SHOP_KIND_ID) where neither a door nor interiors' index says */ kind?: number; /** or the words on the sign over it: the window follows them (trades.ts) */ trade?: string }
/** `order`: a base and a capital, for the tall piers of a stone base */
export interface Piers { fromFloor: number; toFloor: number; mat: MatKey; w: number; proj: number; order?: boolean; /** on every second bay line (and the last) */ every?: number }
export interface BuildingSpec {
  /** a long low building with a row of shops: each shop (two bays) paints its own front in the next of these */
  enamels?: [number, number, number][];
  /** which half of the shop styles its outer shops take (shopStyle.ts); neighbors on a row alternate. Absent: by the building's id */
  shopSide?: 0 | 1;
  /** the number of awnings on the row before this house: the next pattern goes on from there. Absent: by the building's id */
  awnings?: number;
  /** every shop keeps the building's own enamel, bulkheads and band: a front whose record says so */
  plainShops?: boolean;
  /** how strong the soot runs under the cornice and down the piers are (1) */ wash?: number;
  id: string; name: string; address: string; gameId: number;
  /** footprint bbox (world) of the procedural shell this replaces */
  bbox: [number, number, number, number];
  floors: FloorSpec[];
  cornice: { h: number; proj: number; /** a bracketed cornice in another paint than the front */ paint?: [number, number, number]; frieze?: MatKey; corbel?: MatKey; cap?: MatKey; /** a true deep cornice on brackets, 0.8 m out or more (crown.ts); its stone is `cap` */ deep?: DeepCornice };
  /** flat roof polygon (world x, z; convex) at the cornice top, when there is no mansard */
  roof?: [number, number][];
  mansard?: { h: number; inset: number; dormers: boolean; /** the flat top is drawn by another part (a footprint that is no rectangle) */ open?: boolean };
  roofH: number;
  faces: FaceSpec[];
  /** reveal depth (m) */
  reveal: number;
  /** a rooftop billboard on a street face (s along the face, width w), set back 3 m behind the cornice */
  billboard?: { face: number; s: number; w: number };
  /** bare lot-line walls over the neighbours' roofs, and the front's own short returns (`fill`): not faces, so no index moves. They stand
   *  5 cm off engine's shell, which keeps the roof and closes the back */
  lots?: { a: [number, number]; b: [number, number]; from: number; /** its own top, where that isn't the roof (a penthouse) */ to?: number; fill?: boolean; /** a sign of its own covers it: no windows, no stock ad */ plain?: boolean; /** this painted ad on it (wallArt.ts), not one by lot */ ad?: WallArt }[];
  /** a painted wall ad on a party wall (face index) */
  wallAd?: { face: number };
  /** the whole building never builds finer than this LOD (massing passes outside the eight) */
  minLod?: 0 | 1 | 2;
  /** height of this part's base above the sidewalk (a penthouse on the roof) */
  base?: number;
  /** the same for a block of a stacked building whose own walls replace shell walls (the loader cuts them; a `base` part, a penthouse, it
   *  leaves uncut) */
  lift?: number;
  /** vertical piers (terracotta/stone) on every bay line, storeys fromFloor..toFloor inclusive */
  piers?: Piers | Piers[];
  /** 'faces': replace only the street walls (collapse shell triangles within 0.35 m of each street face) and keep the
   *  shell's roof and court walls; default 'bbox' replaces everything inside the footprint box */
  collapse?: 'bbox' | 'faces';
  /** colour multipliers by material (row kit): paint and stone tones that differ from house to house */
  /** (swap) stock materials this building has in another, by LOD; the tint keeps the stock material's name */
  swap?: Record<0 | 1 | 2, Partial<Record<MatKey, MatKey>>>;
  tint?: Partial<Record<MatKey, [number, number, number]>>;
  /** window dress: 'frame' stone architrave (default), 'lintel' flat stone, 'hood' a bracketed cornice hood, 'brick' a soldier course */
  heads?: HeadStyle;
  /** 'corbel' brick and terracotta (default), 'bracket' pressed metal on paired brackets, 'parapet' the cornice gone by 1974: a patched
   *  scar and a coping */
  crown?: 'corbel' | 'bracket' | 'parapet';
  /** blade signs: the atlas tiles this building may hang (BLADE_BY_KIND), one blade in all; absent = the named
   *  buildings' density */
  blades?: number[];
  /** not a building: the fire site's builder (lot.ts) in place of faces and floors */
  lot?: 'firesite';
  /** a landmark of stacked masses (mass.ts) in place of floors and faces */
  mass?: MassSpec;
  /** a landmark front the grammar can't say: its own builder draws everything, with the kit's walls, openings and glass (FacadeTools).
   *  `faces` still lists the street walls: the shell's cut and its distance box come from them */
  /** what stands on this part's roof: drawn after the front, from `oy`, this part's foot */
  onRoof?: (k: Kit, oy: number, lod: 0 | 1 | 2, shadow: boolean) => void;
  build?: (k: Kit, oy: number, lod: 0 | 1 | 2, t: FacadeTools, part?: 'distant' | 'flood') => void;
  /** a landmark seen across the city: `build` also has a very light version (its last argument, 'distant') that stands at any distance, wherever the building
   *  itself is not drawn; the plain far shell inside its outline is cut */
  distant?: boolean;
  /** `build` draws its own version for past 260 m too (its last argument 'distant'; far.ts takes it), without standing at any distance: a building whose
   *  outline from afar is not its street faces */
  /** per face: from and to which height its wall has to be closed, for the gap check only (tools/exteriors/closed.ts). For a piece that stands on a lower roof and for a gable over its eaves; left out: the whole height */
  solid?: [number, number][];
  ownFar?: boolean;
  /** keeps its LOD 2 past 260 m: a sign or slab tower whose face is more than windows, light enough as it is */
  keepFar?: boolean;
  /** the area hangs its own names: none of the kit's painted stock boards */
  ownBoards?: boolean;
  /** Ultra: real sashes on windows whose sill is lower than this, m over the street (11) */
  sashTo?: number;
  /** and a floodlit layer ('flood'): lit surfaces standing a little proud of the walls, shown after dusk only when the host says so */
  flood?: boolean;
  /** its stand-in for the far shadow cascades ('shadow' buffer, with opts.shadowProxy): behind the deepest lit surface, closed at the corners,
   *  the true outline at the cornices. The roof and the back are the shell's, which goes on casting */
  proxy?: (k: Kit, oy: number, t: FacadeTools) => void;
  /** the whole front belongs to one store that letters itself: the game's planned shop signs on it are dropped */
  ownSigns?: boolean;
  /** the first part of a group that replaces the whole shell inside an outline of any shape, not a box: the outline (x, z, x, z …) and the
   *  shell's height, so that a taller neighbor's wall on the same lot line stays (heroCut.ts) */
  cut?: { ring: number[]; h: number };
  /** who is behind the windows above the shops (windowLife.ts); absent: guessed from the name and the number of storeys */
  use?: WindowUse;
  /** the share of lit windows after dark, storey by storey (absent: 0.21 everywhere) */
  lit?: number[];
  /** what each shop of a face is made of (shopStyle.ts ids, shop by shop from the face's start); else dealt */
  makes?: Record<number, string[]>;
  /** offices still at work after dusk, window by window; with it no other window above the shops is lit. `cols` count the storey's windows from the face's start; tubes: a cleaner's
   *  cool ceiling light, else one warm desk lamp low in the window; `late` stays on past eleven, the rest go dark between half past nine and a quarter past ten */
  late?: { face: number; floor: number; cols: [number, number]; tubes?: boolean; late?: boolean }[];
  /** points (world x, z) whose mean ground height seats this part, when it is one of several fronts of a building on a slope */
  seat?: [number, number][];
  /** shifts which shop bays are lit and which gated (rows: not every house alike) */
  phase?: number;
  /** oriel projection (m), default 0.55 */
  orielDepth?: number;
  /** oriels with slanted sides this wide along the wall (m), a narrow window in each */
  orielCant?: number; /** three windows side by side in an oriel's front, not one */ orielRow?: boolean;
}

/** Frame for a face from a to b: s runs a → b, the outward normal is on the right of the viewer facing the wall... we
 *  pick n so that (s, y, d) is right-handed: t = (nz, -nx) ⇔ n = (-tz, tx). */
export function frameFor(f: FaceSpec, oy: number) {
  const dx = f.b[0] - f.a[0], dz = f.b[1] - f.a[1], L = Math.hypot(dx, dz), tx = dx / L, tz = dz / L;
  return { fr: frame(f.a[0], oy, f.a[1], tx, tz, -tz, tx), L };
}

export interface Hole { s0: number; s1: number; y0: number; y1: number; arch: boolean; /** one of several sashes in one opening: 'reveal' draws the opening's own depth, 'pane' the sash and glass alone */ part?: 'reveal' | 'pane' }

/** Level of detail for the current build (set by buildHeroBuilding):
 *  0 Ultra: everything; 1 High: reveals + glass, piers, oriels, courses, cornice without modillions, no sashes / AC /
 *  carved panels / balusters; 2 Low (iPhone): massing only, glass flush on solid walls, no decals. */
export let LOD: 0 | 1 | 2 = 0;
let HEADS: HeadStyle = 'frame', WALL: MatKey = 'brick';
/** above this (m over the sidewalk) a window is only ever seen from far below: its reveal, drawn sash, sill and air conditioner stay; the sill's top,
 *  soot decals, paper signs, box fans and carved surrounds go, and the wall is one strip under a row of windows and one over it */
const HIGH_Y = 25;
/** above this High draws a storey as the far version does, its panes flush: nobody but Ultra's close-up stands nearer than this to it, and a tower's
 *  upper half was most of its triangles */
const FLUSH_Y = 60;
let HIGH = false;
let SASH_TO = 11, OWN_BOARDS = false;
/** also lay the wall planes round the openings into 'relief' (2 cm in): what throws the shadow inside a window's reveal */
let RELIEF = false;

/** Wall plane with rectangular / round-arched holes, between y0 and y1, s0..s1. Holes must not overlap. */
/** how dark the wall is right under what juts out over this storey: 1 nothing there, set by the storey while its wall is built */
let LEDGE = 1;
export function wallWithHoles(k: Kit, m: MatKey, s0: number, s1: number, y0: number, y1: number, holes: Hole[], d = 0) {
  const hs = holes.filter((h) => h.s1 > s0 && h.s0 < s1).sort((a, b) => a.s0 - b.s0);
  if (RELIEF && m !== 'relief') { const c = [k.col, k.rgb, k.uvMap] as const; k.col = k.rgb = k.uvMap = null; wallWithHoles(k, 'relief', s0, s1, y0, y1, holes, d - 0.02); [k.col, k.rgb, k.uvMap] = c; }
  // a storey laps a centimeter over the one below: their quads end at different places along the seam, and hairline sparks of sky showed there
  if (m !== 'relief' && y0 > 1) y0 -= 0.01;
  let s = s0;
  if ((HIGH || m === 'relief') && hs.length > 1 && hs.every((h) => !h.arch && h.y0 === hs[0].y0 && h.y1 === hs[0].y1)) {
    { const g = k.grime, e = m === 'relief' ? 1 : LEDGE; k.wall(m, s0, s1, hs[0].y1, y1, d, [g, g, g * e, g * e]); }
    // below the sills: soot thickest right under each (a pair counts as one), gone a meter down
    if (m === 'relief' || LOD === 2 || hs[0].y0 - y0 < 0.5) k.wall(m, s0, s1, y0, hs[0].y0, d);
    else { const g = k.grime, runs: [number, number][] = []; for (const h of hs) { const e = runs[runs.length - 1]; if (e && h.s0 - e[1] < 0.6) e[1] = h.s1; else runs.push([h.s0, h.s1]); }
      let q = s0; for (const [a, b] of runs) { k.wall(m, q, a, y0, hs[0].y0, d); k.wall(m, a, b, y0, hs[0].y0, d, [g, g, g * 0.36, g * 0.36]); q = b; } k.wall(m, q, s1, y0, hs[0].y0, d); }
    const lap = m === 'relief' ? 0 : 0.01; // the piers run 1 cm into the strips: edges that only meet leave hairline sparks a kilometre from the origin
    for (const h of hs) { k.wall(m, s, h.s0, h.y0 - lap, h.y1 + lap, d); s = h.s1; }
    k.wall(m, s, s1, hs[0].y0 - lap, hs[0].y1 + lap, d); return;
  }
  // (under a cornice or a course the wall darkens over the last bit above the windows: its own strip, so that the shade doesn't run down the whole pier)
  const e = m === 'relief' || LOD === 2 ? 1 : LEDGE, yh = hs.length ? Math.max(y0, ...hs.map((h) => h.y1 + (h.arch ? (h.s1 - h.s0) / 2 : 0)), y1 - 1.3) : y1 - 1.3;
  const pier = (a: number, b: number) => { if (e === 1 || y1 - yh < 0.1) return k.wall(m, a, b, y0, y1, d); const g = k.grime; k.wall(m, a, b, y0, yh, d); k.wall(m, a, b, yh, y1, d, [g, g, g * e, g * e]); };
  for (const h of hs) {
    pier(s, h.s0);
    // below the sill: soot and shade are thickest right under it and gone a meter down (in the vertex colors)
    const under = m !== 'relief' && LOD < 2 && h.y0 - y0 > 0.4 ? h.y0 - 0.2 : 0, g = k.grime;
    if (under) { k.wall(m, h.s0, h.s1, under, h.y0, d, [g * 0.74, g * 0.74, g * 0.3, g * 0.3]); k.wall(m, h.s0, h.s1, y0, under, d, [g, g, g * 0.74, g * 0.74]); } else k.wall(m, h.s0, h.s1, y0, h.y0, d);
    if (!h.arch) { const g = k.grime; k.wall(m, h.s0, h.s1, h.y1, y1, d, [g, g, g * e, g * e]); }
    else {
      const r = (h.s1 - h.s0) / 2, cx = h.s0 + r, N = 10;
      const arc: [number, number, number][] = [], top: [number, number, number][] = [];
      for (let i = 0; i <= N; i++) { const t = Math.PI * (1 - i / N); arc.push([cx + r * Math.cos(t), h.y1 + r * Math.sin(t), d]); top.push([cx + r * Math.cos(t), e < 1 ? yh : y1, d]); }
      k.strip(m, arc, top); if (e < 1 && y1 - yh > 0.001) { const g = k.grime; k.wall(m, h.s0, h.s1, yh, y1, d, [g, g, g * e, g * e]); }
    }
    s = h.s1;
  }
  pier(s, s1);
}

/** Per-window dressing: lit room, room seed, blind (fraction of the pane covered from the top), window AC unit. */
export interface WinDress { lit: boolean; seed: number; blind: number; ac: boolean; streak: number; /** storey index (0 = ground) */ floor?: number; /** an office at work (BuildingSpec.late): 1 desk lamp, 2 the same till late, 3 tubes, 4 tubes till late */ work?: number; /** who is behind it (windowLife.ts); absent: the glass decides from the seed */ life?: WindowLife }

/** Pack a glass vertex colour: r = lit (≥ 0.5) + seed, g = pane half width (m), b = blind bottom height (m) / 3. */
export const fract = (v: number) => v - Math.floor(v);
/** shop glass: blue packs interiors' shop kind for shopRoomNode (0.5 + kindId / 64; window blinds stay under 0.5) */
/** shops that stay open into the night: bar, bodega, coffee shop, deli, diner, newsstand (nodes.ts shopHours has the same list) */
const LATE_KINDS = new Set([1, 4, 6, 7, 8, 12]);
const SLICE_KIND = new Map<string, number>((sliceBays as { id: string; kindId?: number }[]).map((b) => [b.id, b.kindId ?? 0]));
const shopRGB = (lit: boolean, seed: number, halfW: number, kindId = 0, top = 2.4): [number, number, number] =>
  [(lit ? 0.5 : 0) + Math.min(0.49, seed * 0.49), halfW, Math.round(top * 20) + 0.5 + kindId / 64]; // blue: integer part = glass top (uv y, 5 cm steps) for shopRoomNode's room height; fraction = kind
/** window glass: blue's integer part = pane height in 5 cm steps when the shader draws the sash (High, Medium, Low; 0 on Ultra, whose
 *  sashes are geometry), its fraction = blind bottom (m) / 6 */
export const glassRGB = (lit: boolean, seed: number, halfW: number, blindBottom: number, height = 0, life?: WindowLife, near = false): [number, number, number] => {
  const r = (lit ? 0.5 : 0) + Math.min(0.49, seed * 0.49); if (!life) return [r, halfW, Math.round(height * 20) + Math.min(0.98, Math.max(0, blindBottom) / 6)];
  const [a, b] = packLife(life, near); return [r, Math.min(7.9, halfW) + 8 * a, 256 * b + Math.min(255, Math.round(height * 20)) + Math.min(0.98, Math.max(0.02, blindBottom / 6))]; };

/** Reveal (jambs, head/soffit, sill bed) + sash window + interior-mapped glass for one hole, set back `depth`. */
export function opening(k: Kit, h: Hole, depth: number, wallMat: MatKey, win: WinDress, floorY0: number) {
  const g0 = k.grime;
  // window by window: real sashes, louvres and brackets only where someone on the sidewalk can get near them; above ~11 m the glass shader
  // draws the sash, as on High (sashes alone were 265k of the named fronts' and rows' 690k triangles at Ultra)
  const G: 0 | 1 | 2 = LOD === 0 && h.y0 > SASH_TO ? 1 : LOD;
  if (LOD === 2) {
    // flush glass on the solid wall: the window grid, no reveal
    if (win.life?.brick && !h.arch) return; // (bricked up: the wall is whole)
    const r2 = (h.s1 - h.s0) / 2, c2 = h.s0 + r2;
    // the blind bottom (m above the sill) rides in the vertex colour as on the higher tiers: Low draws it as a flat band
    k.rgb = glassRGB(win.lit, win.seed, r2, win.blind > 0 ? (h.y1 - h.y0) * (1 - win.blind) : 99, h.y1 - h.y0 + (h.arch ? r2 : 0), win.life); k.rgb[0] += 8 * (win.work ?? 0); k.uvMap = (s, y) => [s - c2, y - h.y0];
    k.wall('glass', h.s0, h.s1, h.y0, h.y1, 0.015);
    if (h.arch) { const N = 6, arc: [number, number, number][] = [], base: [number, number, number][] = []; for (let i = 0; i <= N; i++) { const t = Math.PI * (1 - i / N); arc.push([c2 + r2 * Math.cos(t), h.y1 + r2 * Math.sin(t), 0.015]); base.push([c2 + r2 * Math.cos(t), h.y1, 0.015]); } k.strip('glass', base, arc); }
    k.rgb = null; k.uvMap = null; return;
  }
  const inset = depth, back = inset + 0.05; // glass plane; the reveal runs 1 cm past the glass (it stopped 4 cm short of it: slits of sky beside every window)
  const r = (h.s1 - h.s0) / 2, cx = h.s0 + r;
  if (h.part !== 'pane') {
  // jambs: darker toward the back (contact occlusion the GTAO pass refines)
  k.poly(wallMat, [[h.s0, h.y0, 0], [h.s0, h.y0, -back], [h.s0, h.y1, -back], [h.s0, h.y1, 0]], [1, 0, 0], [g0 * 0.8, g0 * 0.35, g0 * 0.35, g0 * 0.8]);
  k.poly(wallMat, [[h.s1, h.y0, -back], [h.s1, h.y0, 0], [h.s1, h.y1, 0], [h.s1, h.y1, -back]], [-1, 0, 0], [g0 * 0.35, g0 * 0.8, g0 * 0.8, g0 * 0.35]);
  if (!h.arch) {
    k.poly(wallMat, [[h.s0, h.y1, 0], [h.s0, h.y1, -back], [h.s1, h.y1, -back], [h.s1, h.y1, 0]], [0, -1, 0], [g0 * 0.45, g0 * 0.25, g0 * 0.25, g0 * 0.45]);
  } else {
    const N = 10, front: [number, number, number][] = [], rear: [number, number, number][] = [];
    for (let i = 0; i <= N; i++) { const t = Math.PI * (1 - i / N); const p = [cx + r * Math.cos(t), h.y1 + r * Math.sin(t)]; front.push([p[0], p[1], 0]); rear.push([p[0], p[1], -back]); }
    k.grime = g0 * 0.6; k.strip(wallMat, front, rear, true); k.grime = g0;
  }
  // sill bed (the stone sill sits on top, outside)
  k.poly('stone', [[h.s0, h.y0, -back], [h.s0, h.y0, 0], [h.s1, h.y0, 0], [h.s1, h.y0, -back]], [0, 1, 0], g0 * 0.8);
  }
  if (h.part === 'reveal') return;
  const life = win.life;
  if (life?.brick && !h.arch) { const c = k.tint?.[wallMat] ?? [1, 1, 1]; k.grime = g0 * 0.85; k.col = [c[0] * 0.86, c[1] * 0.92, c[2] * 0.95]; const pane = h.part === 'pane', e = pane ? 0.03 : 0; k.wall(wallMat, h.s0 - e, h.s1 + e, h.y0 - e, h.y1 + e, pane ? -inset - 0.02 : -inset * 0.55); k.col = null; k.grime = g0; return; } // bricked up long ago, half a brick back
  const paint = life ? (SASH_PAINT[life.paint].map((v, i) => v / [0.19, 0.15, 0.11][i]) as [number, number, number]) : null, wasCol = k.col; k.col = paint ?? wasCol;
  // sash: outer frame, meeting rail (1-over-1 double hung, 1880s), glass behind
  const fd = -inset + 0.02, ft = 0.07, fz = 0.05;
  const top = h.y1;
  const ac = G < 2 && (life ? life.ac : win.ac) && !h.arch && h.s1 - h.s0 > 0.8; // LOD1 too (the cabinet alone): the facade at 30-60 m is LOD1, where they must read
  if (G === 0) k.box('sash', h.s0, h.s1, h.y0, h.y0 + ft, fd - fz, fd, ['back', 'left', 'right', 'bottom']);
  if (G === 0) k.box('sash', h.s0, h.s0 + ft, h.y0, top, fd - fz, fd, ['back', 'left', 'top', 'bottom']);
  if (G === 0) k.box('sash', h.s1 - ft, h.s1, h.y0, top, fd - fz, fd, ['back', 'right', 'top', 'bottom']);
  // an AC unit props the lower sash up onto its top
  const lift = life && !ac && !h.arch ? (life.raise / 7) * 0.46 * (top - h.y0) : 0, raised = !life && !ac && !h.arch && win.seed > 0.82 && win.seed < 0.9; // a lower sash pushed up for air (1974 summer)
  const mid = ac ? h.y0 + 0.5 : raised ? h.y0 + (top - h.y0) * 0.9 : h.y0 + (top - h.y0) * (life?.form === FORM.aluminum ? 0.28 : 0.52);
  if (G === 0 && (ac || (life?.form !== FORM.plate && life?.form !== FORM.steel))) k.box('sash', h.s0, h.s1, mid - 0.035, mid + 0.035, fd - fz - 0.03, fd - 0.03, ['back', 'left', 'right']); // meeting rail, upper sash proud
  if (G === 0 && lift > 0.05) k.box('sash', h.s0 + ft, h.s1 - ft, h.y0 + lift, h.y0 + lift + 0.06, fd - fz - 0.01, fd - 0.01, ['back', 'left', 'right']); // the lower sash pushed up: its bottom rail
  if (G === 0) k.box('sash', h.s0, h.s1, top - ft, top, fd - fz, fd, ['back', 'left', 'right', 'top']);
  // the arched head: a frame ring between the reveal arc and the glass arc on both tiers (the 7 cm gap read as a white
  // arc rim on the Western Union's arched storeys at Ultra; LOD1's glass reaches the reveal)
  if (h.arch && G === 0) { const zr = fd - fz - 0.008, N = 10, o2: [number, number, number][] = [], i2: [number, number, number][] = []; for (let i = 0; i <= N; i++) { const t = Math.PI * (1 - i / N); o2.push([cx + r * Math.cos(t), h.y1 + r * Math.sin(t), zr]); i2.push([cx + (r - ft) * Math.cos(t), h.y1 + (r - ft) * Math.sin(t), zr]); } k.strip('sash', i2, o2); k.strip('sash', i2, o2, true); }
  // glass: interior-mapped room behind (uv = metres from the pane's bottom centre; colour packs lit/seed, half width, blind)
  // LOD1 builds no sash boxes: the glass then runs to the reveal (no 7 cm gap round it, where the sky showed through
  // as a white rim at High; 0 extra tris, where a flat frame cost 10 a window)
  const fo = G === 0 ? ft : 0; k.col = wasCol;
  const halfW = r - fo, gy0 = ac && G === 0 ? mid + 0.035 : h.y0 + fo; // (past the near tier the pane runs down behind the cabinet, which has no side panels there)
  const blindBottom = life ? (top - fo - gy0) * (1 - life.drop) : win.blind > 0 ? (top - fo - gy0) * (1 - win.blind) : 99;
  k.rgb = glassRGB(win.lit, win.seed, halfW, blindBottom, G === 1 || life ? (G === 1 ? h.y1 - h.y0 + (h.arch ? halfW : 0) : top - fo - gy0) : 0, ac && life ? { ...life, raise: 0 } : life, G === 0); k.rgb[0] += 8 * (win.work ?? 0); k.uvMap = (s, y) => [s - cx, y - gy0];
  const tuck = fo ? 0.03 : 0.002; // the pane's edge sits behind its frame, or the 1 cm between them opens at a slant; at High 2 mm past the reveal, or float rounding leaves a hairline of sky
  k.wall('glass', h.s0 + fo - tuck, h.s1 - fo + tuck, gy0 - tuck, top - fo + (h.arch ? 0 : tuck), fd - fz - 0.01);
  if (h.arch) {
    const N = 10, arc: [number, number, number][] = [], base: [number, number, number][] = [];
    for (let i = 0; i <= N; i++) { const t = Math.PI * (1 - i / N); arc.push([cx + (r - fo + tuck) * Math.cos(t), h.y1 + (r - fo + tuck) * Math.sin(t), fd - fz - 0.01]); base.push([cx + (r - fo) * Math.cos(t), h.y1 - fo, fd - fz - 0.01]); }
    k.strip('glass', base, arc);
  }
  k.rgb = null; k.uvMap = null;
  // (no glow on the wall round a lit window: a room doesn't light its own outside wall; it read as a frame drawn on the brick)
  // gold-leaf loft lettering (a firm's name and trade) on ~1 in 16 upper-floor windows, floors 2–6; picked from the
  // window seed so the rest of the dressing is unchanged (upperletters atlas: wallArt.ts)
  if (G < 2 && !h.arch && win.floor !== undefined && win.floor >= 1 && win.floor <= 5 && !ac && fract(win.seed * 97.3) < 0.06 && (!life || (life.cover < COVER.paper && life.form < FORM.aluminum))) {
    const e = goldAt(fract(Math.sin(win.seed * 9173.3 + k.f.ox * 1.37 + k.f.oz * 2.11 + cx * 0.73) * 43758.5453)), lw = Math.min(e < 32 ? 0.95 : 1.3, (h.s1 - h.s0) - 2 * ft - 0.06), lh = lw / 2, G4 = goldTile(e);
    const ly0 = gy0 + Math.max(0.08, (mid - gy0 - lw / 2) / 2), lx0 = cx - lw / 2;
    if (lw > 0.4 && ly0 + lh < top - ft) {
      k.rgb = [1, 1, 1]; k.uvMap = (s2, y) => [G4[0] + ((s2 - lx0) / lw) * G4[2], G4[1] + ((y - ly0) / lh) * G4[3]];
      k.wall('upperletters', lx0, lx0 + lw, ly0, ly0 + lh, fd - fz - 0.006); k.rgb = null; k.uvMap = null;
    }
  }
  // a paper FOR RENT / OFFICE SPACE sign taped in ~5% of windows (signs atlas row 3)
  if (G < 2 && !HIGH && !h.arch && win.seed > 0.95 && !win.lit && (!life || life.cover < COVER.board)) {
    const t = Math.floor((win.seed - 0.95) * 60) % 3, sw = Math.min(0.55, (h.s1 - h.s0) * 0.6), y0p = h.y0 + 0.25, sx0 = cx - sw / 2;
    k.rgb = [1, 1, 1]; k.uvMap = (s2, y) => [t / 4 + ((s2 - sx0) / sw) * 0.25, ((y - y0p) / sw) * 0.25];
    k.wall('signs', sx0, sx0 + sw, y0p, y0p + sw, fd - fz + 0.003); k.rgb = null; k.uvMap = null;
  }
  if (h.arch && G === 0) k.box('sash', h.s0, h.s1, h.y1 - ft, h.y1, fd - fz, fd, []); // fanlight bar
  if (ac) {
    // window AC unit (1974: everywhere): cabinet through the opening, out past the wall face, a louvred front, side curtains
    // (no two alike: a smaller or bigger make, pushed to one side, sticking out more or less, sagging on its bracket)
    const u1 = fract(win.seed * 47.9), u2 = fract(win.seed * 71.3), aw = 0.27 + u1 * 0.07, ax = cx + (u2 - 0.5) * Math.max(0, h.s1 - h.s0 - 2 * ft - 2 * aw) * 0.9, out = G === 0 ? 0.32 : 0.2 + fract(win.seed * 19.7) * 0.22;
    const a0 = ax - aw, a1 = ax + aw, y0 = h.y0 + 0.04, y1 = mid - 0.03 - (G === 0 ? 0 : u1 < 0.4 ? 0.07 : 0);
    // makes: beige, white, wood-brown front, gray steel, one gone yellow
    if (life) { const mk = fract(win.seed * 113.7), g2 = 0.8 + 0.3 * fract(win.seed * 29.9); k.col = (mk < 0.35 ? [1, 1, 1] : mk < 0.55 ? [1.25, 1.28, 1.36] : mk < 0.7 ? [0.5, 0.42, 0.36] : mk < 0.87 ? [0.68, 0.72, 0.8] : [1.05, 0.9, 0.62]).map((v) => v * g2) as [number, number, number]; }
    k.grime = 0.8; k.box('acunit', a0, a1, y0, y1, fd - 0.05, out, ['back'], 0.9, 0.6); // (with its top at every distance: from a roof across the street it stood open like a bracket)
    if (G === 0) {
      k.grime = 0.45; for (let yy = y0 + 0.06; yy < y1 - 0.05; yy += 0.13) k.box('acunit', a0 + 0.04, a1 - 0.04, yy, yy + 0.016, 0.32, 0.335, ['back', 'bottom', 'left', 'right']); // louvres: front and top faces only (hero budget)
      k.grime = 0.7; k.wall('acunit', h.s0 + ft - 0.02, a0 + 0.02, y0 - 0.02, y1 + 0.03, fd - fz); k.wall('acunit', a1 - 0.02, h.s1 - ft + 0.02, y0 - 0.02, y1 + 0.03, fd - fz); // side panels: front faces only
    } else { k.grime = 0.35; const g0 = y0 + 0.05, gh = (y1 - 0.05 - g0) / 3; for (let q = 0; q < (HIGH ? 1 : 3); q++) k.wall('acunit', a0 + 0.04, a1 - 0.04, g0 + q * gh, HIGH ? y1 - 0.05 : g0 + (q + 0.72) * gh, out + 0.002); } // LOD1: a dark grille in three bands, one panel high up
    if (G === 0) k.bar('iron', [ax, y0 - 0.02, 0.3], [ax, h.y0 - 0.35, 0.0], 0.03); // bracket to the wall below the sill
    // condensate drip: a dark wet run down the wall from under the cabinet (rust-brown, narrow)
    if (G < 2) { const dL = Math.min(h.y0 - 0.15 - floorY0, 0.7 + fract(win.seed * 7.7) * 0.9), d0 = ax - 0.18, d1 = ax + 0.18, yd = h.y0 - 0.1;
      if (dL > 0.3) { k.rgb = [1.0, d1 - d0, fract(win.seed * 3.7) + (life?.rust ? 8 : 0)]; k.uvMap = (s, y) => [(s - d0) / (d1 - d0), (yd - y) / dL]; k.wall('streak', d0, d1, yd - dL, yd, 0.007); k.rgb = null; k.uvMap = null; } }
    k.col = wasCol;
  } else if (G < 2 && !HIGH && !h.arch && win.floor !== undefined && win.floor >= 1 && fract(win.seed * 53.1) < 0.06) {
    // a box fan wedged in the lower sash: square frame, a wire grille disc, the hub
    const fs = Math.min(0.5, (h.s1 - h.s0) - 2 * ft - 0.04), f0 = cx - fs / 2, fy0 = h.y0 + ft + 0.02;
    k.grime = 0.8; k.box('acunit', f0, f0 + fs, fy0, fy0 + fs, fd - fz - 0.12, fd - fz + 0.02, ['back']);
    k.grime = 0.34; k.lathe('acunit', [cx, fy0 + fs / 2, fd - fz + 0.021], [0, 0, 1], [[0.0, 0], [fs * 0.42, 0]], 14, [false, false]); // the blades' shade behind a wire guard: rings and spokes, not a black hole
    { const c: [number, number] = [cx, fy0 + fs / 2], z = fd - fz + 0.026, m = LOD ? (h.y0 > 9 ? 8 : 10) : 16; for (const r of LOD ? (h.y0 > 9 ? [0.4] : [0.24, 0.4]) : [0.15, 0.24, 0.33, 0.42]) for (let i = 0; i < m; i++) { const a = (i / m) * Math.PI * 2, b = ((i + 1) / m) * Math.PI * 2, r0 = r * fs - 0.006, r1 = r * fs + 0.006; k.poly('acunit', [[c[0] + Math.cos(a) * r0, c[1] + Math.sin(a) * r0, z], [c[0] + Math.cos(a) * r1, c[1] + Math.sin(a) * r1, z], [c[0] + Math.cos(b) * r1, c[1] + Math.sin(b) * r1, z], [c[0] + Math.cos(b) * r0, c[1] + Math.sin(b) * r0, z]], [0, 0, 1], 0.95); } for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 4, x = Math.cos(a) * fs * 0.42, y = Math.sin(a) * fs * 0.42, n = [-Math.sin(a) * 0.006, Math.cos(a) * 0.006]; k.poly('acunit', [[c[0] - x - n[0], c[1] - y - n[1], z], [c[0] + x - n[0], c[1] + y - n[1], z], [c[0] + x + n[0], c[1] + y + n[1], z], [c[0] - x + n[0], c[1] - y + n[1], z]], [0, 0, 1], 0.95); } }
    k.lathe('acunit', [cx, fy0 + fs / 2, fd - fz + 0.022], [0, 0, 1], [[0.05, 0], [0.04, 0.03], [0.0, 0.035]], 10, [false, false]);
  }
  if (life && G < 2 && !HIGH) {
    if (life.plant) windowBox(k, h, win.seed);
    // newer brick let in under the sill, toothed into the old: another red, cleaner
    if (life.patch && !ac && (wallMat === 'brick' || wallMat === 'brick_soot') && h.y0 - floorY0 > 0.62) { const c = k.tint?.[wallMat] ?? [1, 1, 1], q = win.seed > 0.5 ? [1.24, 1.06, 0.98] : [0.8, 0.88, 0.95], y1 = h.y0 - 0.14, n = 3, dh = Math.min(0.24, (y1 - floorY0 - 0.04) / n); k.col = [c[0] * q[0], c[1] * q[1], c[2] * q[2]]; k.grime = g0; for (let i = 0; i < n; i++) k.wall(wallMat, h.s0 - 0.1 - ((i + 1) % 2) * 0.11, h.s1 - (win.seed > 0.7 ? 0.5 : 0) + (i % 2) * 0.11, y1 - (i + 1) * dh, y1 - i * dh, 0.004); k.col = wasCol; }
  }
  // soot streak below the sill: a decal just proud of the wall, down toward the floor below (never onto the shop fascia)
  if (win.streak > (HIGH ? 0.3 : 0) && G < 2) { // (up a tower the worst ones: dirt under the sills is what tells its storeys apart)
    const ys = h.y0 - 0.13, L = Math.min(ys - floorY0 - 0.05, 0.9 + win.streak * 1.8), w0 = h.s0 - 0.22, w1 = h.s1 + 0.22;
    if (L > 0.2) { k.rgb = [win.streak, w1 - w0, win.seed + (life?.rust && !ac ? 8 : 0)]; k.uvMap = (s, y) => [(s - w0) / (w1 - w0), (ys - y) / L]; k.wall('streak', w0, w1, ys - L, ys, 0.006); k.rgb = null; k.uvMap = null; }
  }
  k.grime = g0;
}

/** a few pots on the sill: clay and coffee cans, leaves in ragged tufts */
function windowBox(k: Kit, h: Hole, seed: number) {
  const g = k.grime, n = 2 + Math.floor(seed * 2.99), w = h.s1 - h.s0; k.grime = 0.9;
  for (let i = 0; i < n; i++) { const q = fract(seed * 37.1 + i * 0.618), s = h.s0 + 0.14 + ((w - 0.28) * (i + 0.2 + q * 0.6)) / n, t = 0.16 + q * 0.2, y = h.y0 + 0.13;
    k.col = q < 0.55 ? [0.26, 0.11, 0.06] : [0.3, 0.29, 0.27]; k.box('paint', s - 0.065, s + 0.065, h.y0, y, -0.05, 0.08, ['back', 'bottom']);
    k.col = q < 0.3 ? [0.09, 0.14, 0.04] : q < 0.75 ? [0.05, 0.1, 0.035] : [0.12, 0.15, 0.06]; for (let j = 0; j < 4; j++) { const a = (j - 1.5) * 0.5 + (q - 0.5) * 0.5; k.poly('paint', [[s - 0.03, y - 0.01, 0.015], [s + 0.03, y - 0.01, 0.015], [s + Math.sin(a) * t + 0.055, y + Math.cos(a) * t * 0.75, 0.06 + (j % 2) * 0.05], [s + Math.sin(a) * t * 1.15, y + Math.cos(a) * t, 0.03 + (j % 2) * 0.05], [s + Math.sin(a) * t - 0.055, y + Math.cos(a) * t * 0.7, 0.05]], [0, 0.3, 0.95]); } }
  k.col = null; k.grime = g;
}

/** Stone surround: jamb strips, lintel (or arch ring with a keystone), projecting sill with ears. */
function surround(k: Kit, h: Hole, opts: { lintel: number; band: number; proj: number }) {
  const { band: b, proj: p } = opts;
  if (LOD === 2) return;
  if (HIGH) { // what shows from the street below: the sill's face and underside, the head's face and underside
    const g = k.grime, cut = ['back', 'top', 'left', 'right'];
    k.box('stone', h.s0 - b - 0.08, h.s1 + b + 0.08, h.y0 - 0.12, h.y0, 0, p + 0.07, cut, g * 0.95, g * 0.55);
    if (HEADS === 'frame') return; const yh = h.arch ? h.y1 + (h.s1 - h.s0) / 2 : h.y1;
    if (HEADS === 'brick') { k.grime = g * 0.8; k.wall(WALL, h.s0 - 0.12, h.s1 + 0.12, yh, yh + 0.24, 0.025); k.grime = g; } else k.box('stone', h.s0 - 0.16, h.s1 + 0.16, yh, yh + 0.24, 0, 0.05, cut, g, g * 0.8);
    if (HEADS === 'hood') k.box('stone', h.s0 - 0.24, h.s1 + 0.24, yh + 0.24, yh + 0.34, 0, 0.24, ['back', 'top'], g, g * 0.35);
    return;
  }
  if (HEADS !== 'frame') {
    const g = k.grime, a0 = h.s0 - 0.16, a1 = h.s1 + 0.16, yh = h.arch ? h.y1 + (h.s1 - h.s0) / 2 : h.y1;
    if (HEADS === 'brick') { k.grime = g * 0.8; k.box(WALL, a0 + 0.04, a1 - 0.04, yh, yh + 0.24, 0, 0.025); }
    else k.box('stone', a0, a1, yh, yh + 0.24, 0, 0.05, LOD && h.y0 > 14 ? ['back', 'left', 'right'] : ['back'], g, g * 0.8); // (without the 5 and 11 cm ends of lintel and sill, up there: exteriors 3)
    if (HEADS === 'hood') {
      k.box('stone', a0 - 0.08, a1 + 0.08, yh + 0.24, yh + 0.34, 0, 0.24, ['back'], g, g * 0.35);
      if (LOD === 0) for (const s of [a0, a1 - 0.12]) k.box('stone', s, s + 0.12, yh - 0.12, yh + 0.24, 0.05, 0.17, ['back'], g * 0.8, g * 0.6);
    }
    k.box('stone', h.s0 - 0.12, h.s1 + 0.12, h.y0 - 0.13, h.y0, 0, 0.11, LOD && h.y0 > 14 ? ['back', 'left', 'right'] : ['back'], g * 0.95, g * 0.5);
    k.grime = g; return;
  }
  if (LOD === 1) { k.box('stone', h.s0 - b - 0.08, h.s1 + b + 0.08, h.y0 - 0.12, h.y0, 0, p + 0.07, ['back', 'left', 'right'], k.grime * 0.95, k.grime * 0.55); return; }
  if (h.y0 > 11) { k.wall('stone', h.s0 - b, h.s0, h.y0, h.y1, p); k.wall('stone', h.s1, h.s1 + b, h.y0, h.y1, p); } // 35 mm proud: its edges are under a pixel from the street
  else for (const [a, c] of [[h.s0 - b, h.s0], [h.s1, h.s1 + b]]) k.box('stone', a, c, h.y0, h.y1, 0, p, ['back', 'top', 'bottom']);
  if (!h.arch) k.box('stone', h.s0 - b - 0.05, h.s1 + b + 0.05, h.y1, h.y1 + opts.lintel, 0, p + 0.015);
  else {
    const r = (h.s1 - h.s0) / 2, cx = h.s0 + r, N = 12;
    const inner: [number, number, number][] = [], outer: [number, number, number][] = [], innerB: [number, number, number][] = [], outerB: [number, number, number][] = [];
    for (let i = 0; i <= N; i++) {
      const t = Math.PI * (1 - i / N), c = Math.cos(t), s = Math.sin(t);
      inner.push([cx + r * c, h.y1 + r * s, p]); outer.push([cx + (r + b) * c, h.y1 + (r + b) * s, p]);
      innerB.push([cx + r * c, h.y1 + r * s, 0]); outerB.push([cx + (r + b) * c, h.y1 + (r + b) * s, 0]);
    }
    k.strip('stone', inner, outer); // face
    k.strip('stone', outerB, outer, true); // outer edge
    k.strip('stone', innerB, inner); // soffit edge
    // keystone
    k.box('stone', cx - 0.13, cx + 0.13, h.y1 + r - 0.05, h.y1 + r + b + 0.12, 0, p + 0.03);
  }
  // sill with ears, sloped top approximated flat, drip shadow under it
  k.box('stone', h.s0 - b - 0.08, h.s1 + b + 0.08, h.y0 - 0.12, h.y0, 0, p + 0.07, ['back'], k.grime * 0.95, k.grime * 0.55);
  // pigeon spikes on the sill (Ultra): a bristle strip along the front edge (a 1970s retrofit on half the sills)
  if (LOD === 0 && h.y0 < 11 && ((h.s0 * 7.31) % 1) < 0.5) pigeonSpikes(k, h.s0 - b, h.s1 + b, h.y0, p + 0.03);
}

/** A strip of anti-pigeon spikes: a thin base rail and a row of fine wires fanned up (one bar each ~6 cm). */
function pigeonSpikes(k: Kit, s0: number, s1: number, y: number, d: number) {
  const g = k.grime; k.grime = 0.7;
  k.box('wire', s0, s1, y, y + 0.012, d - 0.02, d + 0.02, ['back', 'bottom']);
  // the wires: two crossed alpha-comb cards (the 'spikes' shader cuts ~16 wires per metre), 4 tris a strip
  k.rgb = [1, 1, 1]; k.uvMap = (s2, yy) => [s2, (yy - y) / 0.1];
  k.poly('spikes', [[s0, y + 0.01, d - 0.03], [s1, y + 0.01, d - 0.03], [s1, y + 0.1, d + 0.03], [s0, y + 0.1, d + 0.03]], [0, 0.5, 1]);
  k.poly('spikes', [[s0, y + 0.01, d + 0.03], [s1, y + 0.01, d + 0.03], [s1, y + 0.1, d - 0.03], [s0, y + 0.1, d - 0.03]], [0, 0.5, 1]);
  k.rgb = null; k.uvMap = null;
  k.grime = g;
}

/** Corbelled brick cornice with terracotta frieze, modillions and a stone cap. */
/** how high over the street the crown being built sits: from 25 m up nobody tells its blocks and spikes apart, not on Ultra either */
let CROWN_Y = 0;
function cornice(k: Kit, s0: number, s1: number, y: number, h: number, proj: number, ext0: number, ext1: number, mats: { frieze?: MatKey; corbel?: MatKey; cap?: MatKey } = {}) {
  const FR = mats.frieze ?? 'terracotta', CO = mats.corbel ?? 'brick', CA = mats.cap ?? 'stone';
  const a = s0 - ext0, b = s1 + ext1;
  // terracotta frieze band, 40% of the height
  const fh = h * 0.4;
  k.grime = 0.8; k.box(FR, a, b, y, y + fh, 0, 0.06, ['back']);
  // corbel courses: three stepped brick courses
  const ch = h * 0.3 / 3;
  for (let i = 0; i < 3 && LOD < 2; i++) { k.grime = 0.72 + i * 0.04; k.box(CO, a - (i + 1) * 0.02 * Number(ext0 > 0), b + (i + 1) * 0.02 * Number(ext1 > 0), y + fh + i * ch, y + fh + (i + 1) * ch, 0, 0.08 + i * 0.07, ['back']); }
  if (LOD === 2) { k.grime = 0.74; k.box(CO, a, b, y + fh, y + fh + 3 * ch, 0, 0.15, ['back']); } // one course from afar: without it the sky showed through
  // modillions under the cap
  const yc = y + fh + 3 * ch, mh = h * 0.18;
  for (let s = a + 0.25; LOD === 0 && CROWN_Y < 25 && proj > 0.3 && s < b - 0.2; s += 0.55) { k.grime = 0.7; k.box(CA, s, s + 0.16, yc, yc + mh, 0.2, proj - 0.05, ['back']); }
  k.grime = 0.8; k.box(CA, a, b, yc, yc + mh, 0, 0.22, ['back']);
  // cap: the projecting crown
  k.grime = 0.9; k.box(CA, a - 0.02, b + 0.02, yc + mh, y + h, 0, proj, ['back'], 0.95, LOD || CROWN_Y >= 25 ? 0.62 : 0.25); // (no modillions past 45 m: the soffit takes their average, or it reads as a black line)
  if (LOD === 0 && CROWN_Y < 25) pigeonSpikes(k, a, b, y + h, proj - 0.06);
  k.grime = 1;
}

/** Pressed-metal cornice on paired brackets (Italianate walk-ups), sheet metal in the shopfront's enamel: frieze, brackets
 *  at the ends and over the piers, dentils, a two-step crown. */
function bracketCornice(k: Kit, L: number, y: number, h: number, proj: number, at: number[]) {
  const M: MatKey = 'paint', yb = y + h * 0.62;
  k.grime = 0.75; k.box(M, 0, L, y, yb, 0, 0.07, ['back']);
  k.box(M, 0, L, y, y + 0.09, 0, 0.13, ['back']);
  for (const c of LOD < 2 ? at : []) for (const s of at.length > 4 ? [c] : [c - 0.17, c + 0.17]) {
    const a = Math.min(Math.max(s, 0.1), L - 0.1);
    k.box(M, a - 0.07, a + 0.07, y + h * 0.3, yb, 0.07, proj * 0.72, ['back'], 0.8, 0.5); // the head, and the scroll under it
    k.box(M, a - 0.06, a + 0.06, y + 0.12, y + h * 0.3, 0.07, proj * 0.32, ['back', 'top'], 0.7, 0.5);
  }
  for (let s = 0.12; LOD === 0 && CROWN_Y < 25 && s < L - 0.12; s += 0.21) k.box(M, s, s + 0.1, yb - 0.13, yb, 0.07, 0.17, ['back', 'top']);
  k.grime = 0.85; k.box(M, -0.02, L + 0.02, yb, yb + h * 0.16, 0, proj * 0.8, ['back'], 0.85, 0.3);
  k.box(M, -0.05, L + 0.05, yb + h * 0.16, y + h, 0, proj, ['back'], 0.95, 0.5);
  if (LOD === 0) pigeonSpikes(k, 0, L, y + h, proj - 0.06);
  k.grime = 1;
}
/** The cornice came down (rust, a city order): the wall carried up, a band of newer patching where it hung, a thin coping. */
function strippedParapet(k: Kit, L: number, y: number, h: number, wall: MatKey) {
  const t = k.tint?.[wall] ?? [1, 1, 1];
  k.grime = 0.95; k.wall(wall, 0, L, y, y + h);
  k.col = [t[0] * 1.35 + 0.1, t[1] * 1.35 + 0.1, t[2] * 1.35 + 0.1]; k.box(wall, 0, L, y + h * 0.12, y + h * 0.62, 0, 0.02, ['back'], 1, 0.7); k.col = null;
  k.grime = 0.8; k.box('stone', -0.03, L + 0.03, y + h - 0.12, y + h, -0.3, 0.07, ['back'], 0.95, 0.4);
  k.grime = 1;
}

/** Gabled dormer on a mansard: front wall with a sash window, terracotta gable, slate cheeks and roof. */
function dormer(k: Kit, cx: number, y0: number, w: number, depth: number, wallH: number) {
  if (LOD === 2) return;
  const s0 = cx - w / 2, s1 = cx + w / 2, d0 = -0.15, yW = y0 + wallH, yG = yW + w * 0.55;
  const hole: Hole = { s0: cx - 0.36, s1: cx + 0.36, y0: y0 + 0.35, y1: y0 + wallH - 0.3, arch: false };
  // front wall (red brick) with hole, a shallow reveal
  const f0 = k.f; void f0;
  k.grime = 0.85;
  // front at d = d0: shift by drawing with d offset
  wallWithHoles(k, 'brick', s0, s1, y0, yW, [hole], d0);
  k.poly('brick', [[hole.s0, hole.y0, d0], [hole.s0, hole.y0, d0 - 0.15], [hole.s0, hole.y1, d0 - 0.15], [hole.s0, hole.y1, d0]], [1, 0, 0], 0.6);
  k.poly('brick', [[hole.s1, hole.y0, d0 - 0.15], [hole.s1, hole.y0, d0], [hole.s1, hole.y1, d0], [hole.s1, hole.y1, d0 - 0.15]], [-1, 0, 0], 0.6);
  k.poly('brick', [[hole.s0, hole.y1, d0], [hole.s0, hole.y1, d0 - 0.15], [hole.s1, hole.y1, d0 - 0.15], [hole.s1, hole.y1, d0]], [0, -1, 0], 0.5);
  k.grime = 0; k.wall('glass', hole.s0, hole.s1, hole.y0, hole.y1, d0 - 0.13);
  k.box('sash', hole.s0, hole.s1, (hole.y0 + hole.y1) / 2 - 0.03, (hole.y0 + hole.y1) / 2 + 0.03, d0 - 0.13, d0 - 0.09, []);
  k.grime = 0.85;
  k.box('stone', hole.s0 - 0.08, hole.s1 + 0.08, hole.y0 - 0.08, hole.y0, d0, d0 + 0.06, ['back']);
  // gable triangle (terracotta tile face) and its stone coping
  k.poly('terracotta', [[s0, yW, d0], [s1, yW, d0], [cx, yG, d0]], [0, 0, 1], 0.85);
  // side cheeks (slate) back into the mansard
  k.poly('slate', [[s0, y0, d0 - depth], [s0, y0, d0], [s0, yW, d0], [s0, yW, d0 - depth]], [-1, 0, 0], 0.7);
  k.poly('slate', [[s1, y0, d0], [s1, y0, d0 - depth], [s1, yW, d0 - depth], [s1, yW, d0]], [1, 0, 0], 0.7);
  // gable roof planes, a small overhang
  const o = 0.12;
  k.strip('slate', [[s0 - o, yW - o * 0.55, d0 + o], [cx, yG + 0.04, d0 + o]], [[s0 - o, yW - o * 0.55, d0 - depth], [cx, yG + 0.04, d0 - depth]]);
  k.strip('slate', [[cx, yG + 0.04, d0 + o], [s1 + o, yW - o * 0.55, d0 + o]], [[cx, yG + 0.04, d0 - depth], [s1 + o, yW - o * 0.55, d0 - depth]]);
  // coping bars along the gable
  k.bar('stone', [s0 - o, yW - o * 0.55, d0 + 0.02], [cx, yG + 0.08, d0 + 0.02], 0.1);
  k.bar('stone', [cx, yG + 0.08, d0 + 0.02], [s1 + o, yW - o * 0.55, d0 + 0.02], 0.1);
  k.grime = 1;
}

/** The 1974 ground floor: piers at bay lines, bulkheads, recessed plate glass, transom, sign fascia. */
/** One shop bay as interiors' slice.ts sees it: a unit behind (clear glass) and/or a door (s = door centre from the face's a end). */
/** A light pool lying on the real pavement: the terrain under each corner (+ the kerb), 2 cm up. A flat quad at the building's base
 *  level sank into a sloping sidewalk and was cut off in a straight line. Flat where no terrain is loaded (tools). */
export function pavePool(k: Kit, s0: number, s1: number, d0: number, d1: number) {
  const n = LOD === 2 ? 1 : 3, m = LOD === 2 ? 1 : 2, y = (s: number, d: number) => { const p = k.w(s, 0, d), g = groundAt(p[0], p[2]); return g === null ? 0.012 : Math.max(-0.8, Math.min(0.8, g + 0.17 - p[1])); };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const a = s0 + ((s1 - s0) * i) / n, b = s0 + ((s1 - s0) * (i + 1)) / n, c = d0 + ((d1 - d0) * j) / m, e = d0 + ((d1 - d0) * (j + 1)) / m;
    k.poly('pavespill', [[a, y(a, c), c], [a, y(a, e), e], [b, y(b, e), e], [b, y(b, c), c]], [0, 1, 0]);
  }
}
const groundAt = (x: number, z: number): number | null => (terrainLoaded() ? heightAt(x, z) : null);

export interface BayEntry { unit: string | null; door: { s: number; w: number; h: number } | null; /** interiors' SHOP_KIND_ID for the bay (slice_bays.json kindId); 0 = generic shop */ kindId?: number; /** this fascia board and no other */ board?: number }
/** the one Chock Full o' Nerves on the block: the coffee shop at 200 Fifth on 23rd St */
const CHAIN = 'f200:0:4';

/** lettering atlas rows (tools/exteriors/signs.py: LUNCHEONETTE, SHOE REPAIR · HATS CLEANED, CUT RATE DRUGS,
 *  TAILOR · ALTERATIONS) by interiors' SHOP_KIND_ID: coffee shop and diner, shoe repair, drugstore, tailor; other kinds
 *  get no trade lettering (a cloth awning still) */
const LETTER_ROW: Record<number, number> = { 6: 0, 8: 0, 16: 1, 23: 2, 17: 3 };
/** window neon tiles (neon atlas: 0 BAR, 1 BEER, 2 OPEN, 3 LIQUORS, 4 COFFEE SHOP, 5 Rhinegilt, 6 Shuffler, 7 PIZZA) a bay
 *  of that interiors kind may show; any other kind gets OPEN (the fresh live boards had COFFEE SHOP in the pawn shop) */
/** blade and wall-sign tiles (signs2 atlas row 2, eight across: 0 BAR 1 HOTEL 2 LOANS 3 SHOES 4 DRUGS 5 LUNCH 6 CLEANERS 7 DELI) by the
 *  trade of the shop below; other trades hang none. Bays with no known shop take one by position */
const BLADE_BY_KIND: Record<number, number> = { 1: 0, 14: 2, 16: 3, 23: 4, 6: 5, 8: 5, 17: 6, 10: 6, 7: 7, 4: 7 };
/** the boards and blades one building already shows: nobody hangs LUNCH three times on one front */
let HUNG = new Set<string>();
const once = (k: string): boolean => (HUNG.has(k) ? false : (HUNG.add(k), true));
/** when a live room of this trade puts its lights out (interiors' own hours, catalog.ts), minutes after midnight, past 1440 for the small hours; one that never closes: 3000 */
const ROOM_KIND = ['', 'bar', 'barber', 'beauty', 'bodega', 'clothing', 'coffee_shop', 'deli', 'diner', 'florist', 'laundromat', 'liquor', 'newsstand', 'office_lobby', 'pawn', 'pool_hall', 'shoe_repair', 'tailor'] as const;
export const roomCloses = (kind: number): number => { const q = (KINDS as Record<string, { hours?: [string, string] }>)[ROOM_KIND[kind] ?? '']?.hours; if (!q) return 3000; const [a, b] = q.map((v) => +v.slice(0, 2) * 60 + +v.slice(3)); return b <= a ? b + 1440 : b; };
/** a made-up shop's closing time, minutes after midnight: nodes.ts shopHours has the same rule */
export const shopCloses = (seed: number, late: boolean): number => { const h = fract(seed * 29.7); return late ? h * 200 + 1390 : h < 0.33 ? h * 300 + 1150 : h < 0.66 ? (h - 0.33) * 200 + 1290 : 3000; };
const saltOf = (id: string, fI: number) => ((Array.from(`${id}:${fI}`).reduce((hh, c) => (hh * 31 + c.charCodeAt(0)) >>> 0, 7) % 9973) / 9973);
const bladeTile = (spec: BuildingSpec, fI: number, i: number): number | undefined => { const kd = SLICE_KIND.get(`${spec.id}:${fI}:${i}`); return kd ? BLADE_BY_KIND[kd] : [5, 1, 4, 0, 6, 7, 3][(i * 3 + fI) % 7]; };
/** painted fascia boards (fascia atlas, tools/exteriors/storesigns.py: 0 Nadine's 1 Chock Full 2 Hoarder & Hart 3 Mr. Lucky's
 *  4 Krause Hardware 5 CUT RATE DRUGS 6 LIQUORS 7 CAMERAS) by kind. A known shop with no board of its trade gets none (the
 *  green frieze shows; engine's shop sign names it): Krause Hardware hung over the live beauty salon. Kind 0: any board */
const FASCIA_BY_KIND: Record<number, number[]> = { 6: [3], 7: [3], 8: [3, 2], 11: [6], 21: [4], 23: [5] };
const NEON_BY_KIND: Record<number, number[]> = { 1: [0, 1, 5, 6], 11: [3, 5, 6], 15: [0, 1], 4: [1, 2], 7: [1, 2], 6: [4, 2], 8: [4, 2, 7] };
/** the card for a window: the next of its trade along the street (by place, so that houses built apart agree), the far sidewalk half a list on, and never one this
 *  building already shows; when a trade runs out, one of the general cards (content/window_cards.json) */
function cardAt(k: Kit, s: number, kind: number, c: number): number {
  const f = k.f, step = Math.round(((f.ox + f.tx * s) * Math.abs(f.tx) + (f.oz + f.tz * s) * Math.abs(f.tz)) / 3.3) + 4000, side = f.nx + f.nz > 0 ? 0.5 : 0;
  for (const list of [CARD_CELLS[kind] ?? [], CARD_CELLS[0]]) for (let q = 0; q < list.length; q++) { const e = list[(step + Math.floor((side + c * 0.27) * list.length) + q) % list.length]; if (once(`c${e}`)) return e; }
  return CARD_CELLS[0][(step + c) % CARD_CELLS[0].length];
}
/** the small price cards of a trade that shows its prices (content/window_prices.json), three to six in a window: its larger card and the next few from a start of the shop's own, hung the
 *  way the trade hangs them: 'side' a column down one edge of the glass, 'top' a row over the heads, 'sill' stood along the ledge, 'all' stuck wherever there was room */
const PRICE_HANG: Record<number, 'side' | 'top' | 'sill' | 'all'> = { 6: 'side', 16: 'side', 7: 'top', 4: 'all', 23: 'all', 1: 'sill', 2: 'sill', 5: 'sill', 12: 'sill', 14: 'sill', 21: 'sill' };
function priceCards(k: Kit, kind: number, seed: number, a: number, b: number, top: number, d: number, hung: [number, number, number, number][]) {
  const list = PRICE_HALVES[kind], way = PRICE_HANG[kind]; if (!list || !way || b - a < 1) return;
  const R = (q: number) => fract(seed * 97.31 + q * 0.618 + Math.sin(q * 12.9 + seed * 41) * 43.7), n = 3 + Math.floor(R(1) * 4), from = Math.floor(R(2) * (list.length - 1)), left = R(3) < 0.5;
  const first = once(`p${kind}`); let put = 0; // (the larger card once a house)
  for (let q = 0; q < n * 3 && put < n; q++) {
    const big = !put && first, e = big ? list[0] : list[1 + (from + put) % (list.length - 1)], w = (big ? 0.3 : 0.22) * (way === 'sill' ? 0.85 : 1), h = w / 2, wide = b - a - 0.16 - w;
    const s0 = way === 'side' ? (left ? a + 0.09 : b - 0.09 - w) + (left ? 1 : -1) * R(q + 9) * 0.05 : a + 0.08 + wide * (way === 'all' ? R(q + 9) : (q + 0.5 + (R(q + 9) - 0.5) * 0.6) / n % 1),
      y0 = way === 'side' ? Math.min(top - 0.35, 1.95) - q * 0.175 : way === 'top' ? Math.min(top - 0.3, 2.0) + (R(q + 5) - 0.5) * 0.08 : way === 'sill' ? 0.62 + R(q + 5) * 0.06 : 0.75 + R(q + 5) * (Math.min(top - 0.3, 2.05) - 0.75);
    if (y0 < 0.6 || s0 < a + 0.03 || s0 + w > b - 0.03 || hung.some(([x0, x1, z0, z1]) => s0 < x1 + 0.03 && s0 + w > x0 - 0.03 && y0 < z1 + 0.02 && y0 + h > z0 - 0.02)) continue;
    const c = e >> 1, cx = c % CARD_GRID, cy = Math.floor(c / CARD_GRID) + (e & 1) / 2; hung.push([s0, s0 + w, y0, y0 + h]); put++;
    k.rgb = [1, 1, 1]; k.uvMap = (s, y) => [(cx + (s - s0) / w) / CARD_GRID, 1 - (cy + 0.5 - (y - y0) / h / 2) / CARD_GRID]; k.wall('winsigns', s0, s0 + w, y0, y0 + h, d); k.rgb = null; k.uvMap = null;
  }
}
let ENAMELS: [number, number, number][] | null = null; // the building's `enamels`, likewise
let QUIET: [number, number] | null = null; // the face's `quiet` stretch, while its shop storey is built
let NAMED: number[] = [];
let AWNING = 0; // the next awning's pattern
let STYLED: { side: number; whole: boolean; makes?: string[] } | null = null; // shops of their own make, while the shop storey is built
let LADDERS: [number, number][] = []; // where a fire escape's drop ladder comes down, while the shop storey under it is built: no awning there
let DRESS: ShopDress[] | null = null; // the face's `dress`, while its shop storey is built
let OPEN: number[] = [];
let FREIGHT: number[] = []; // the face's `freight` bays, while its shop storey is built
/** the hall's one tube under the ceiling, as light on its walls: baked into their color, brightest beside it, a third of that at the floor */
const hallLight = (p: [number, number, number], m0: number, top: number): number => { const x = Math.max(0, Math.abs(p[0] - m0) - 0.6), y = top - 0.17 - p[1], z = p[2] + 1.06, q = x * x + y * y + z * z; return Math.min(1.25, 0.3 + 1.05 / (1 + q * 0.42)); };
/** an open hall's three walls: brick under many coats of whitewash, gray gloss paint to elbow height worn through by the racks, a black strip of
 *  mop dirt along the floor */
function hallWalls(k: Kit, a: number, b: number, B: number, E: number, y0: number, top: number, m0: number) {
  type P3 = [number, number, number]; const Y = [y0 - 0.12, y0 + 0.07, y0 + 0.2, y0 + 0.5, y0 + 0.95, y0 + 1.17, y0 + 1.19, y0 + 2, (y0 + 2 + top) / 2, top + 0.02], DIRT = [0.2, 0.24, 0.55, 0.62, 0.6, 0.85, 0.82, 1, 1, 0.8];
  const sides: { at: (u: number, y: number) => P3; n: P3; u0: number; u1: number }[] = [{ at: (u, y) => [a, y, E + B - u], n: [1, 0, 0], u0: B, u1: E }, { at: (u, y) => [b, y, u], n: [-1, 0, 0], u0: B, u1: E }, { at: (u, y) => [u, y, B + 0.01], n: [0, 0, 1], u0: a - 0.02, u1: b + 0.02 }];
  sides.forEach(({ at, n, u0, u1 }, w) => { const N = 5; for (let j = 0; j + 1 < Y.length; j++) for (let i = 0; i < N; i++) {
    const U = [i, i + 1].map((q) => u0 + ((u1 - u0) * q) / N), P = [at(U[0], Y[j]), at(U[1], Y[j]), at(U[1], Y[j + 1]), at(U[0], Y[j + 1])];
    const g = P.map((p, q) => { const row = q < 2 ? j : j + 1, col = q === 1 || q === 2 ? i + 1 : i, edge = col === 0 || col === N ? 0.78 : 1, v = 0.86 + 0.28 * fract(Math.sin((w * 7 + col) * 12.9898 + row * 78.233 + m0 * 3.7) * 43758.5453); return DIRT[row] * edge * v * hallLight(p, m0, top); });
    k.col = j < 5 ? [1.6, 1.5, 1.9] : [4.4, 3.9, 4.6]; /* (the set is a dark green paint: brought to gray gloss 0.15 and old white 0.4) */ k.poly('brick_paint', P, n, g); } });
  k.col = null;
}
/** a freight entrance from pier to pier: a roll-down door or a pair of steel leaves 22 cm deep, iron guards on the corners the trucks and racks
 *  scrape, a worn steel sill level with the sidewalk */
function freightBay(k: Kit, a: number, b: number, h: number, i: number, pierMat: MatKey) {
  const D = -0.22, top = h - 1.0, roll = i % 2 === 0, m0 = (a + b) / 2;
  // the front stands on its building's mean ground; a rack needs the door on the pavement in front of it, up or down the slope
  const y0 = terrainLoaded() ? Math.max(-1.6, Math.min(1.2, heightAt(k.f.ox + k.f.tx * m0 + k.f.nx * 0.4, k.f.oz + k.f.tz * m0 + k.f.nz * 0.4) + 0.15 - k.f.oy)) : 0, F = Math.min(-0.5, y0 - 0.5);
  if (LOD === 2) { k.col = [2.4, 2.4, 2.3]; k.grime = 0.8; k.wall('iron', a - 0.01, b + 0.01, F, top + 0.01, 0.02); k.col = null; return; } // (Low and the far version never load the gate's slats)
  k.poly(pierMat, [[a, F, 0], [a, F, D], [a, top, D], [a, top, 0]], [1, 0, 0], 0.5); k.poly(pierMat, [[b, F, D], [b, F, 0], [b, top, 0], [b, top, D]], [-1, 0, 0], 0.5); k.poly(pierMat, [[a, top, 0], [a, top, D], [b, top, D], [b, top, 0]], [0, -1, 0], 0.35);
  k.grime = 0.55; k.col = [0.13, 0.12, 0.11]; k.box('roofkit', a, b, F, y0 + 0.012, D - 0.02, 0.03, ['back', 'bottom', 'left', 'right']); k.col = null; // (plain: the iron set's flakes stretched into bright slivers along the sill)
  if (OPEN.includes(i)) { // open for the racks: a bare hall 2 m deep, whitewash gone gray, a concrete floor, the freight elevator's gate shut at the back; a tube light, unlit by day's measure
    const B = -2.05, E = D + 0.012, W0: [number, number, number] = [0.5, 0.49, 0.45]; k.col = W0; hallWalls(k, a, b, B, E, y0, top, m0);
    k.col = W0; k.poly('roofkit', [[a, top, E], [a, top, B], [b, top, B], [b, top, E]], [0, -1, 0], [0.7, 0.55, 0.55, 0.7]); k.col = null; const lie = (q: number) => (terrainLoaded() ? Math.max(y0 - 0.12, Math.min(y0 + 0.12, heightAt(k.f.ox + k.f.tx * q + k.f.nx * 0.2, k.f.oz + k.f.tz * q + k.f.nz * 0.2) + 0.15 - k.f.oy)) : y0) + 0.014, ya = lie(a), yb = lie(b);
    k.poly('stone', [[a, ya, B], [a, ya, E + 0.24], [b, yb, E + 0.24], [b, yb, B]], [0, 1, 0], [0.5, 0.85, 0.85, 0.5]); // the floor lies with the sidewalk across the door, or its uphill end comes in as a wedge
    
    // the freight elevator: a dark shaft behind a gate of upright wooden slats in a steel frame, halved for lifting
    const c = m0 - 0.12, q = Math.min(0.95, (b - a) / 2 - 0.35), g1 = y0 + 2.35, zg = B + 0.05; k.col = [0.035, 0.035, 0.038]; k.wall('roofkit', c - q, c + q, y0, g1, B + 0.02);
    k.col = [0.27, 0.19, 0.11]; const sl = LOD === 0 ? 11 : 8; for (let i2 = 0; i2 < sl; i2++) { const x = c - q + 0.08 + ((2 * q - 0.16) * (i2 + 0.5)) / sl, w = (q / sl) * 0.62; k.wall('roofkit', x - w, x + w, y0 + 0.08, g1 - 0.06, zg, [0.6, 0.6, 0.5, 0.5]); }
    k.col = [0.11, 0.11, 0.105]; for (const yy of [y0 + 0.05, y0 + 1.12, y0 + 1.22, g1 - 0.08]) k.box('roofkit', c - q, c + q, yy, yy + 0.07, zg, zg + 0.03, ['back'], 0.7, 0.5); for (const x of [c - q, c + q - 0.06]) k.box('roofkit', x, x + 0.06, y0, g1, zg, zg + 0.035, ['back', 'top', 'bottom'], 0.6, 0.6);
    // a tube under the ceiling and the elevator's bare bulb over the gate
    k.col = [0.95, 1, 0.94]; k.box('roofkit', m0 - 0.6, m0 + 0.6, top - 0.2, top - 0.14, -1.1, -1.02, [], 1, 1); k.col = [1.5, 1.2, 0.75]; k.box('roofkit', c - 0.045, c + 0.045, g1 + 0.12, g1 + 0.23, zg, zg + 0.09, ['back'], 1, 1);
    // the platform scale by the other wall: deck, post, round dial
    { const x = a + 0.42, z = -0.95; k.col = [0.12, 0.15, 0.13]; k.box('roofkit', x - 0.28, x + 0.28, ya, ya + 0.11, z - 0.34, z + 0.34, ['bottom'], 0.8, 0.6); k.box('roofkit', x - 0.05, x + 0.05, ya + 0.11, ya + 1.12, z - 0.34, z - 0.25, ['bottom'], 0.8, 0.7); const R = 0.17, dial = (r: number, d: number) => k.poly('roofkit', Array.from({ length: LOD ? 8 : 14 }, (_, n2): [number, number, number] => { const t = (n2 / (LOD ? 8 : 14)) * Math.PI * 2; return [x + Math.cos(t) * r, ya + 1.26 + Math.sin(t) * r, d]; }), [0, 0, 1], 0.85); dial(R, z - 0.24); k.col = [0.55, 0.54, 0.48]; dial(R * 0.82, z - 0.236); k.col = [0.06, 0.05, 0.05]; k.wall('roofkit', x - 0.008, x + 0.008, ya + 1.25, ya + 1.38, z - 0.232); }
    k.col = null; k.grime = 0.6;
    // fifty years of work: flaked and sooted whitewash, scuffs at the height of racks and wheels, tallies in grease pencil, notices, oil on the floor
    { type P3 = [number, number, number]; const R = (n2: number) => fract(Math.sin((m0 + k.f.ox + i * 3.1) * 12.9898 + n2 * 78.233) * 43758.5453);
      const at = (w: 0 | 1 | 2, u: number, y: number, d: number): P3 => (w === 0 ? [a + d, y, u] : w === 1 ? [b - d, y, u] : [u, y, B + 0.01 + d]), nl = (w: 0 | 1 | 2): P3 => (w === 0 ? [1, 0, 0] : w === 1 ? [-1, 0, 0] : [0, 0, 1]);
      const flat = (w: 0 | 1 | 2, pts: [number, number][], d: number, g = 0.8) => { const Q = pts.map(([u, y]) => at(w, u, y, d)); k.poly('roofkit', w === 0 ? Q.reverse() : Q, nl(w), g); }; // (pts counter-clockwise with u to the right or, on the side walls, out to the street)
      const span = (w: 0 | 1 | 2): [number, number] => (w === 2 ? [a + 0.1, b - 0.1] : [B + 0.1, E - 0.05]);
      // paint gone to the brick: where the wet comes in under the ceiling, and low in the corners where the racks hit; here and there a curl of the old white coat at the edge
      const hole = (w: 0 | 1 | 2, u: number, y: number, ru: number, rv: number, key: number, d: number) => {
        const N = LOD ? 22 : 34, rim = Array.from({ length: N }, (_, j) => { const t = (j / N) * Math.PI * 2, jag = 0.5 + 0.42 * R(key + j * 1.7) + 0.24 * Math.sin(t * 2 + R(key) * 6) + 0.14 * Math.sin(t * 5 + R(key + 1) * 6); return [Math.cos(t) * ru * jag, Math.sin(t) * rv * jag * (Math.sin(t) < 0 ? 1.5 : 0.8)] as [number, number]; });
        const [u0, u1] = [w === 2 ? a : B, w === 2 ? b : E], on = ([x, v]: [number, number], f: number): [number, number] => [Math.max(u0, Math.min(u1, u + x * f)), Math.max(y0, Math.min(top, y + v * f))], tri = (m: MatKey, pts: [number, number][], dd: number, g: number) => { const Q = pts.map(([x, v]) => at(w, x, v, dd)); k.poly(m, w === 0 ? Q.reverse() : Q, nl(w), g); };
        const lit = hallLight(at(w, u, y, 0), m0, top); for (let j = 0; j < N; j++) { const p = rim[j], q = rim[(j + 1) % N]; k.col = [0.36, 0.42, 0.44]; tri('brick', [[u, y], on(p, 1), on(q, 1)], d, lit * 0.62); if (R(key + j * 3.1) < 0.4) { k.col = [0.46, 0.445, 0.4]; tri('roofkit', [on(p, 1), on([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], 1.13), on(q, 1)], d + 0.001, lit * 0.9); } } };
      for (let n2 = 0; n2 < 7; n2++) { const w = ([2, 0, 1, 2, 2, 0, 1] as const)[n2], [u0, u1] = span(w), low = n2 > 4, ru = low ? 0.16 + R(n2) * 0.14 : 0.3 + R(n2) * 0.34, rv = low ? 0.2 + R(n2 + 40) * 0.16 : 0.22 + R(n2 + 40) * 0.34, end = R(n2 + 80) < 0.5 ? 0.12 : 0.88; hole(w, u0 + (u1 - u0) * (n2 === 3 ? 0.5 : end) + (R(n2 + 90) - 0.5) * 0.3, low ? y0 + 0.42 + R(n2 + 120) * 0.35 : top - 0.28 - R(n2 + 120) * 0.55, ru, rv, 200 + n2 * 31, 0.003 + n2 * 0.003); }
      for (let n2 = 0; n2 < 16; n2++) { const w = (n2 % 3) as 0 | 1 | 2, [u0, u1] = span(w), s = 0.025 + R(n2 + 700) * 0.06, u = u0 + s + R(n2 + 720) * (u1 - u0 - 2 * s), y = y0 + 0.3 + R(n2 + 740) * (top - y0 - 0.6); k.col = n2 % 3 ? [0.25, 0.21, 0.165] : [0.56, 0.54, 0.49]; flat(w, [[u - s, y], [u - s * 0.2, y - s * 1.4], [u + s, y - s * 0.3], [u + s * 0.5, y + s]], 0.028, hallLight(at(w, u, y, 0), m0, top)); } // chips
      // racks, trucks and cartons have run along these walls at the height of a hand truck's rail and of a wheel
      for (let n2 = 0; n2 < (LOD ? 30 : 44); n2++) { const w = (n2 % 3) as 0 | 1 | 2, [u0, u1] = span(w), l = 0.12 + R(n2 + 300) ** 2 * 1.1, u = u0 + R(n2 + 320) * Math.max(0, u1 - u0 - l), y = y0 + (n2 % 4 ? 0.62 + (R(n2 + 340) + R(n2 + 350) - 1) * 0.36 : 0.1 + R(n2 + 340) * 0.14), dy = (R(n2 + 360) - 0.5) * 0.05, th = 0.006 + R(n2 + 380) * 0.014; if (w === 2 && u + l > c - q - 0.05 && u < c + q + 0.05) continue;
        k.col = n2 % 5 === 0 ? [0.42, 0.4, 0.36] : n2 % 5 === 1 ? [0.15, 0.085, 0.05] : [0.045, 0.043, 0.04]; flat(w, [[u, y], [u + l * 0.6, y + dy * 0.6 - th * 0.4], [u + l, y + dy], [u + l * 0.5, y + dy * 0.5 + th]], 0.031, 0.7); }
      const side = c + q + 0.14, room = b - 0.12 - side; k.col = [0.1, 0.09, 0.1]; // beside the gate: tallies, then the notices
      if (room > 0.35) { for (let g = 0; g < 2; g++) for (let j = 0; j < 5; j++) { const x = side + (j < 4 ? j * 0.035 : -0.01), y = y0 + 1.72 - g * 0.17; flat(2, j < 4 ? [[x, y], [x + 0.008, y], [x + 0.01, y + 0.11], [x + 0.002, y + 0.11]] : [[x, y + 0.02], [x + 0.14, y + 0.08], [x + 0.14, y + 0.09], [x, y + 0.03]], 0.006, 0.9); } }
      for (let n2 = 0; n2 < 4; n2++) { const pw = 0.15 + (n2 % 2) * 0.06, ph = 0.21 + (n2 % 3) * 0.05, left = n2 % 2 === 0, u = left ? c - q - 0.16 - pw - R(n2 + 400) * 0.1 : Math.min(b - 0.15 - pw, side + 0.16 + R(n2 + 400) * 0.1), y = y0 + 1.36 + (n2 >> 1) * 0.34 + R(n2 + 420) * 0.05, t = (R(n2 + 440) - 0.5) * 0.03; if (left ? u < a + 0.1 : u < side) continue; k.col = ([[0.6, 0.58, 0.49], [0.6, 0.49, 0.24], [0.56, 0.36, 0.33], [0.55, 0.57, 0.55]] as P3[])[n2]; flat(2, [[u, y], [u + pw, y + t], [u + pw, y + ph + t], [u, y + ph]], 0.008, 0.85); }
      const fy = (x: number) => ya + ((yb - ya) * (x - a)) / (b - a) + 0.004; k.col = [0.13, 0.105, 0.085]; for (let n2 = 0; n2 < 5; n2++) { const x0 = a + 0.75 + R(n2 + 500) * Math.max(0.1, b - a - 1.6), z0 = B + 0.4 + R(n2 + 520) * 1.3, r0 = 0.08 + R(n2 + 540) * 0.2; k.poly('roofkit', Array.from({ length: 7 }, (_, j): P3 => { const t = (-j / 7) * Math.PI * 2, r = r0 * (0.6 + R(n2 * 9 + j + 560) * 0.4), x = x0 + Math.cos(t) * r * 1.3; return [x, fy(x), z0 + Math.sin(t) * r]; }), [0, 1, 0], 0.7); }
      // the operator's chair, bentwood gone gray, beside the gate
      if (b - a > 2.7) { const x = a + 0.4, z = B + 0.36, f0 = fy(x); k.col = [0.2, 0.13, 0.075]; k.box('roofkit', x - 0.2, x + 0.2, f0 + 0.42, f0 + 0.455, z - 0.19, z + 0.2, [], 0.85, 0.6); for (const [lx, lz, h1] of [[-0.18, 0.17, 0.42], [0.15, 0.17, 0.42], [-0.18, -0.19, 0.88], [0.15, -0.19, 0.88]]) k.box('roofkit', x + lx, x + lx + 0.03, f0, f0 + h1, z + lz, z + lz + 0.03, ['bottom'], 0.8, 0.6); for (const yy of [0.62, 0.8]) k.box('roofkit', x - 0.17, x + 0.17, f0 + yy, f0 + yy + 0.06, z - 0.18, z - 0.165, [], 0.8, 0.8); }
      k.col = null; }
    // cartons along one wall, waiting for the elevator: out of the way of the racks
    for (const [z0, z1, h0, h1] of [[-1.95, -1.5, 0, 0.42], [-1.45, -1.02, 0, 0.36], [-1.9, -1.52, 0.42, 0.74]]) { const w = 0.46 + h0 * 0.1; k.col = h0 ? [0.31, 0.21, 0.12] : [0.36, 0.25, 0.14]; k.box('roofkit', b - 0.05 - w, b - 0.05, y0 + h0, y0 + h1, z0, z1, ['back', 'right', 'bottom'], 0.7, 0.5); k.col = [0.46, 0.33, 0.17]; k.box('roofkit', b - 0.08 - w * 0.55, b - 0.08 - w * 0.42, y0 + h1 - 0.1, y0 + h1 + 0.003, z0, z1 + 0.003, ['back', 'left', 'right', 'bottom'], 0.7, 0.7); } k.col = null;
    if (roll) { k.box('iron', a, b, top - 0.34, top, D, D + 0.17, ['back']); k.grime = 0.8; k.wall('gate', a, b, top - 0.52, top - 0.33, D + 0.02); for (const [p, r] of [[a, a + 0.07], [b - 0.07, b]]) { k.grime = 0.6; k.box('iron', p, r, y0, top - 0.34, D, D + 0.08, ['back']); } }
    else { k.col = [0.1, 0.102, 0.1]; for (const [p, r] of [[a + 0.01, a + 0.06], [b - 0.06, b - 0.01]]) k.box('paint', p, r, y0 + 0.03, Math.min(top - 0.3, y0 + 3), -1.6, D, [], 0.75, 0.55); k.col = null; } // the leaves, folded back against the walls
  } else if (roll) { k.grime = 0.8; k.wall('gate', a, b, y0, top, D); k.grime = 0.6; k.box('iron', a, b, top - 0.34, top, D, D + 0.17, ['back']); k.box('iron', a, b, y0 + 0.012, y0 + 0.13, D, D + 0.05, ['back']); for (const [p, q] of [[a, a + 0.07], [b - 0.07, b]]) k.box('iron', p, q, y0, top - 0.34, D, D + 0.08, ['back']); }
  else { // two steel leaves, dented panels, strap hinges and a kick plate
    const C: [number, number, number][] = [[0.085, 0.088, 0.09], [0.12, 0.122, 0.12], [0.075, 0.09, 0.082]], m = (a + b) / 2, lh = Math.min(top - 0.3, y0 + 3.0); k.col = C[(i + Math.round(h * 10)) % 3]; k.grime = 0.85; k.wall('paint', a, b, y0, top, D, [0.6, 0.6, 0.95, 0.95]);
    for (const [p, q] of [[a + 0.06, m - 0.015], [m + 0.015, b - 0.06]]) { k.grime = 0.9; k.box('paint', p, q, y0 + 0.05, lh, D, D + 0.05, ['back'], 1, 0.6); k.box('paint', p + 0.14, q - 0.14, y0 + (lh - y0) * 0.55, lh - 0.16, D + 0.05, D + 0.07, ['back'], 0.9, 0.75); }
    k.col = null; k.grime = 0.6; k.box('iron', a + 0.06, b - 0.06, y0 + 0.05, y0 + 0.36, D + 0.05, D + 0.06, ['back']); k.box('iron', a, b, lh, lh + 0.1, D, D + 0.09, ['back']); k.bar('iron', [m - 0.09, y0 + 1.0, D + 0.11], [m - 0.09, y0 + 1.35, D + 0.11], 0.03); k.bar('iron', [m + 0.09, y0 + 1.0, D + 0.11], [m + 0.09, y0 + 1.35, D + 0.11], 0.03);
  }
  k.grime = 0.7; for (const [p, q] of [[a - 0.12, a + 0.012], [b - 0.012, b + 0.12]]) k.box('iron', p, q, y0, y0 + 1.25, 0.1, 0.135, ['back', 'bottom']); // corner guards
  k.grime = 0.6;
}
/** How far a shop bay's own pavement (or the shop's own floor) lies above or below its building's base, once that is more than the kit's sills,
 *  bulkheads and thresholds can take up (0 within 40 cm): a long front on a hill steps its shops down the street, its fascia stays level */
export function baySeat(k: Kit, a: number, b: number, h: number, own: number | null = null): number {
  if (own === null && !terrainLoaded()) return 0; const m = (a + b) / 2;
  const d = own ?? heightAt(k.f.ox + k.f.tx * m + k.f.nx * 0.15, k.f.oz + k.f.tz * m + k.f.nz * 0.15) + 0.15 - k.f.oy; return Math.abs(d) > 0.4 && Math.abs(d) < 2 ? Math.min(d, Math.max(0, h - 4.1)) : 0; // (uphill only as far as a whole door still fits under the fascia)
}
/** the foot of a pier: half a metre down, or as deep under its pavement where the street falls away */
const footAt = (k: Kit, s: number): number => { if (!terrainLoaded()) return -0.5; const d = heightAt(k.f.ox + k.f.tx * s + k.f.nx * 0.1, k.f.oz + k.f.tz * s + k.f.nz * 0.1) + 0.15 - k.f.oy; return d < -0.35 && d > -2 ? d - 0.3 : -0.5; };
/** a part of a shop front in the shop's own facing: wood and sheet metal in the kit's enamel, the rest in 'bronze' with the facing's code (nodes.ts 'trim'). Low has no 'bronze' */
function facing(k: Kit, F: Facing | null, draw: (m: MatKey) => void) {
  if (!F) return draw('shopfront'); const c = k.col, u = k.uvMap;
  if (!F.code || LOD === 2) { k.col = [F.col[0] / 0.075, F.col[1] / 0.118, F.col[2] / 0.088]; /* (over the set's own green, as ENAMEL) */ draw('shopfront'); }
  else { k.col = F.col; k.uvMap = (s, y, d) => [s + d, y + 10 + 100 * F.code]; draw('bronze'); }
  k.col = c; k.uvMap = u;
}
/** a shut shop's entrance: a porch let into the show window, a tiled floor, glass on its inner side, the door at its back. `e` is the bay's end it stands at, `dir` the way in along the wall */
function shopPorch(k: Kit, e: number, dir: 1 | -1, w: number, d: number, deep: number, floor: number, sill: number, top: number, S: ShopStyle, room: [number, number, number]) {
  const F = k.f, back = d - deep, inner = e + dir * w, inBack = e + dir * (w - 0.24), lo = Math.min(e, inBack), hi = Math.max(e, inBack), y0 = floor + 0.004, yu = floor - 0.03, dw = Math.min(0.94, hi - lo - 0.12), c = (lo + hi) / 2, l0 = c - dw / 2, l1 = c + dw / 2, dh = Math.min(2.2, top - 0.3);
  k.rgb = null; k.uvMap = null; k.col = null; k.grime = 0.8;
  facing(k, { code: 4, col: [0.33, 0.31, 0.26] }, (m) => k.poly(m, dir > 0 ? [[e, y0, d], [inner, y0, d], [inBack, y0, back], [e, y0, back]] : [[inner, y0, d], [e, y0, d], [e, y0, back], [inBack, y0, back]], [0, 1, 0], [0.8, 0.8, 0.5, 0.5]));
  facing(k, S.frame, (m) => {
    k.poly(m, dir > 0 ? [[e, yu, d], [e, yu, back], [e, top, back], [e, top, d]] : [[e, yu, back], [e, yu, d], [e, top, d], [e, top, back]], [dir, 0, 0], [0.75, 0.5, 0.45, 0.7]); // the side at the pier
    k.poly(m, dir > 0 ? [[e, top, d], [e, top, back], [inBack, top, back], [inner, top, d]] : [[inner, top, d], [inBack, top, back], [e, top, back], [e, top, d]], [0, -1, 0], 0.45);
    k.box(m, lo, l0, yu, top, back - 0.04, back + 0.03, ['back'], 0.7, 0.55); k.box(m, l1, hi, yu, top, back - 0.04, back + 0.03, ['back'], 0.7, 0.55); k.box(m, l0, l1, dh, dh + 0.08, back - 0.04, back + 0.03, ['back'], 0.7, 0.7);
    // the leaf: stiles, rails, a kick plate
    k.box(m, l0, l1, yu, y0 + 0.28, back - 0.03, back + 0.01, ['back'], 0.7, 0.5); k.box(m, l0, l1, dh - 0.11, dh, back - 0.03, back + 0.01, ['back'], 0.7, 0.7); for (const s of [l0, l1 - 0.09]) k.box(m, s, s + 0.09, y0, dh, back - 0.03, back + 0.01, ['back'], 0.7, 0.6);
    k.box(m, inner - 0.035, inner + 0.035, yu, top, d - 0.03, d + 0.06, [], 0.8, 0.65); // the corner post
  });
  k.grime = 0.7; k.box('iron', l0 + 0.1, l1 - 0.1, y0 + 1.02, y0 + 1.06, back + 0.02, back + 0.06, []);
  const m0 = (l0 + l1) / 2; k.rgb = [room[0], dw / 2, room[2]]; k.uvMap = (s, y) => [s - m0, y - 0.55]; k.wall('shopglass', l0 + 0.09, l1 - 0.09, y0 + 0.28, dh - 0.11, back); k.wall('shopglass', l0, l1, dh + 0.08, top, back); k.rgb = null; k.uvMap = null;
  // the inner side: the show window goes round the corner
  const wx = inBack - inner, wd = back - d, L = Math.hypot(wx, wd), ax = dir > 0 ? inBack : inner, ad = dir > 0 ? back : d, ts = (dir > 0 ? -wx : wx) / L, td = (dir > 0 ? -wd : wd) / L; // (seen from the porch, left to right)
  const T: [number, number] = [F.tx * ts + F.nx * td, F.tz * ts + F.nz * td]; k.f = { ...F, ox: F.ox + F.tx * ax + F.nx * ad, oz: F.oz + F.tz * ax + F.nz * ad, tx: T[0], tz: T[1], nx: -T[1], nz: T[0] };
  k.grime = 0.6; facing(k, S.base, (m) => k.wall(m, 0, L, yu, sill + 0.04, 0.01)); k.rgb = [room[0], L / 2, room[2]]; k.uvMap = (s, y) => [s - L / 2, y - 0.55]; k.wall('shopglass', 0, L, sill, top, 0); k.rgb = null; k.uvMap = null;
  k.f = F; k.grime = 0.6;
}
function shopFloor(k: Kit, L: number, bays: number[], h: number, pierMat: MatKey = 'brick_paint', entries: BayEntry[] | null = null, clear = false, salt = 0, phase = 0, floors: (number | null)[] | null = null) {
  const pier = 0.55, DEEP = -0.35;
  const edges = bays, tint0 = k.tint, shop = (i: number) => { if (ENAMELS) k.tint = { ...tint0, shopfront: ENAMELS[Math.floor((i + phase) / 2) % ENAMELS.length] }; };
  const level = k.f, tall = h, groups = STYLED ? shopGroups(edges.slice(0, -1).map((_, i) => entries?.[i] ?? {}), STYLED.whole) : null, G = groups ? groups[groups.length - 1] + 1 : 0;
  const styles = groups ? shopStyles(Array.from({ length: G }, (_, g) => entries?.[groups.indexOf(g)]?.kindId ?? 0), salt, STYLED!.side, STYLED!.makes) : null, styleAt = (i: number): ShopStyle | null => (styles ? styles[groups![Math.min(i, groups!.length - 1)]] : null);
  for (let i = 0; i < edges.length; i++) {
    shop(i); k.f = level; h = tall;
    const s = edges[i];
    const ST = styleAt(i), PS = i > 0 && groups && groups[i - 1] !== groups[Math.min(i, groups.length - 1)] ? styleAt(i - 1)! : ST, P = i === 0 || i === edges.length - 1 ? 'own' : PS?.pier ?? 'own', yF = footAt(k, s);
    // the pier between two shops, as the shop on its left has it: bare masonry, clad in its panels, painted over, or a slim iron column before a dark recess
    k.grime = 0.7;
    if (P === 'clad') facing(k, PS!.base, (m) => k.box(m, s - pier / 2, s + pier / 2, yF, h - 1.0, 0, 0.14, ['back'], 1, 0.85));
    else if (P === 'painted') facing(k, { code: 0, col: PS!.band.col }, (m) => k.box(m, s - pier / 2, s + pier / 2, yF, h - 1.0, 0, 0.12, ['back'], 0.92, 0.6));
    else if (P === 'column') { k.box(pierMat, s - pier / 2, s + pier / 2, yF, h - 1.0, 0, 0.02, ['back'], 0.5, 0.4); facing(k, { code: 0, col: PS!.band.col }, (m) => { if (LOD < 2) k.cyl(m, s, 0.12, yF, h - 1.0, 0.1, 0.085, 10, [false, false]); else k.box(m, s - 0.09, s + 0.09, yF, h - 1, 0.02, 0.18, ['back']); if (LOD === 2) return; k.box(m, s - 0.16, s + 0.16, yF, yF + 0.42, 0, 0.27, ['back'], 0.9, 0.6); k.box(m, s - 0.15, s + 0.15, h - 1.3, h - 1.0, 0, 0.25, ['back'], 0.9, 0.7); }); }
    else k.box(pierMat, s - pier / 2, s + pier / 2, yF, h - 1.0, 0, 0.12, ['back'], 0.92, 0.68); // dirtiest at kick height
    if (i + 1 >= edges.length) break;
    const a = s + pier / 2, b = edges[i + 1] - pier / 2;
    if (FREIGHT.includes(i)) { freightBay(k, a, b, h, i, pierMat); continue; }
    const seat = baySeat(k, a, b, h, floors?.[i] ?? null); if (seat) { k.f = { ...level, oy: level.oy + seat }; h = tall - seat; } // (all below is measured from this shop's own floor)
    // a painted fascia board over most bays (sign-writer's enamel: fascia atlas, 8 boards; every tier, it reads far)
    const fk = entries?.[i]?.kindId ?? 0, fRows = fk ? FASCIA_BY_KIND[fk] ?? [] : [0, 2, 3, 4, 5, 6, 7]; // (row 1, Chock Full o' Nerves, hangs once on the block: CHAIN)
    const board = entries?.[i]?.board;
    const quiet = !!QUIET && b > QUIET[0] && a < QUIET[1];
    if (!quiet && !OWN_BOARDS && !NAMED.includes(i) && (board !== undefined || (fRows.length && (i * 5 + Math.round(L * 7)) % 4 !== 3))) {
      const j0 = (i * 3 + Math.round(L * 13)) % Math.max(1, fRows.length), row = board ?? [...fRows.slice(j0), ...fRows.slice(0, j0)].find((r) => !HUNG.has(`f${r}`)), fy0 = h - 0.93, fy1 = h - 0.15;
      if (row !== undefined) { HUNG.add(`f${row}`); k.rgb = [1, 1, 1]; k.uvMap = (s2, y) => [(s2 - a) / (b - a), 1 - (row + 1) / 8 + ((y - fy0) / (fy1 - fy0)) / 8];
      k.wall('fascia', a, b, fy0, fy1, 0.165); k.rgb = null; k.uvMap = null; }
    }
    if (LOD === 2) {
      const lit2 = quiet || ((i + phase) * 7) % 3 !== 1; // as the higher tiers: two bays in three open
      k.rgb = shopRGB(lit2, baySeed(i, salt, entries?.map((q) => q?.kindId) ?? []), (b - a) / 2, entries?.[i]?.kindId ?? 0, h - 1.05 - 0.55); k.uvMap = (s2, y) => [s2 - (a + b) / 2, y - 0.55]; // (the glass's real top: with the default the room's ceiling cut across it, white and black)
      // 2 cm proud of the wall line: interiors' unit fronts sit on d = 0 and z-fought this glass into white noise
      k.wall(entries?.[i]?.unit && clear ? 'clearglass' : 'shopglass', a - 0.01, b + 0.01, 0.0, h - 0.99, 0.02); k.rgb = null; k.uvMap = null;
      { const foot = Math.min(footAt(k, a), footAt(k, b)); if (foot < 0) { k.grime = 0.6; k.wall('shopfront', a - 0.01, b + 0.01, foot, 0.0, 0.02); k.grime = 0.7; } } // down to the sidewalk where it slopes: the room's floor showed under the glass
      if (lit2 || entries?.[i]?.unit) { // the pavement light pool on Low too (2 tris)
        const m2 = (a + b) / 2; k.rgb = [0.7 + ((i * 0.618) % 1) * 0.5, (b - a) / 2 - 0.1, (i * 7) % 5 === 1 ? 0.8 : 0]; k.uvMap = (s2, _y, d2) => [s2 - m2, d2 - 0.02];
        pavePool(k, a - 2.2, b + 2.2, 0.02, 3.4); k.rgb = null; k.uvMap = null;
      }
      continue;
    }
    // the glass of a shop whose door interiors hang (0.12 m in from the wall line) stands just before that door; a window without one lies back
    const Ed = entries?.[i]?.door ?? null, mine = groups ? groups[i] : -1, manned = !!groups && groups.some((g, q) => g === mine && entries?.[q]?.door), glassD = ST && manned ? -0.03 : DEEP;
    const sl = ST?.sill ?? 0.55, FR = ST?.frame ?? null, BA = ST?.base ?? null;
    // a shop nobody can enter has its door too: at the back of a small porch, in its first wide bay
    const shut0 = !entries?.[i]?.unit && !DRESS?.[i] && !(!!QUIET && b > QUIET[0] && a < QUIET[1]) && ((i + phase) * 7) % 3 === 1 && (i + phase) % 2 === 1;
    const porch = ST && !manned && !shut0 && !DRESS?.[i] && !NAMED.includes(i) && b - a > 2.45 && groups!.indexOf(mine) === i ? { left: (i * 5 + Math.round(salt * 40)) % 2 === 0, w: 1.3, deep: 0.75 } : null;
    const p0 = porch ? (porch.left ? a : b - porch.w) : 0, p1 = p0 + (porch?.w ?? 0); // (the porch's mouth)
    const wa = porch?.left ? p1 : a, wb = porch && !porch.left ? p0 : b, wm = (wa + wb) / 2; // the pane that cards, lettering and neon go on
    // bulkhead (split round a door)
    k.grime = 0.6;
    const bulk = (q0: number, q1: number) => { if (q1 - q0 > 0.01) facing(k, BA, (m) => k.box(m, q0, q1, -0.5, sl, glassD - 0.05, glassD + 0.08, ['back'], BA ? 1 : 0.8, BA ? 0.8 : 0.5)); };
    if (Ed) { bulk(a, Ed.s - Ed.w / 2 - 0.06); bulk(Ed.s + Ed.w / 2 + 0.06, b); } else if (porch) { bulk(a, p0); bulk(p1, b); } else bulk(a, b);
    // reveal sides and soffit
    facing(k, FR, (m) => {
      k.poly(m, [[a, -0.5, 0], [a, -0.5, glassD], [a, h - 1.0, glassD], [a, h - 1.0, 0]], [1, 0, 0], 0.5);
      k.poly(m, [[b, -0.5, glassD], [b, -0.5, 0], [b, h - 1.0, 0], [b, h - 1.0, glassD]], [-1, 0, 0], 0.5);
      k.poly(m, [[a, h - 1.0, 0], [a, h - 1.0, glassD], [b, h - 1.0, glassD], [b, h - 1.0, 0]], [0, -1, 0], 0.4);
      k.grime = 0.5; k.wall(m, a - 0.1, b + 0.1, h - 1.08, h - 0.8, glassD - 0.03); k.grime = 0.6; // the head above the glass (it stops 5 cm under the soffit)
    });
    // the recess floor: a stone threshold at the level of the shop's own floor (one front, but each shop on its own ground: engine
    // cuts the pavement to that floor, and its bright panel stood up in front of the bulkheads), its riser down past the pavement
    const walk = (q: number) => heightAt(k.f.ox + k.f.tx * q + k.f.nx * 0.15, k.f.oz + k.f.tz * q + k.f.nz * 0.15) + 0.15 - k.f.oy; // the sidewalk before this bay
    // (a door keeps its shop's floor; under a show window, or with no unit behind, level with the higher end of the sidewalk, or the pavement
    // comes up through it in bright slivers)
    const at = floors?.[i] ?? null, own = at === null ? null : at - seat, high = terrainLoaded() ? Math.max(walk(a), walk(b)) : 0, thr = Math.max(-0.45, Math.min(0.5, own === null ? high : Ed ? own : Math.max(own, high))) + 0.015;
    if (Ed && thr < 0) { k.grime = 0.5; k.box('sash', Ed.s - Ed.w / 2 - 0.06, Ed.s + Ed.w / 2 + 0.06, thr - 0.05, 0.01, glassD - 0.03, glassD + 0.03, []); k.grime = 0.6; }
    k.box('stone', a, b, -0.9 - Math.max(0, seat), thr, glassD - 0.06, 0.02, ['back', 'bottom', 'left', 'right'], 0.55, 0.45);
    // plate glass + transom; mullion in wide bays. A bay with an interiors unit behind gets clear glass (their room shows);
    // a door bay gets a door leaf + transom in place of the bulkhead and lower glass.
    const E = entries?.[i] ?? null, unit = !!E?.unit, door = E?.door ?? null;
    const lit = quiet || ((i + phase) * 7) % 3 !== 1, // two bays in three open with the lights up at 20:50; the rest shut, display lit
      D = DRESS?.[i], half = !unit && !door ? D?.gate : undefined, painted = !unit && !door ? D?.painted : undefined,
      gated = !unit && !door && (half !== undefined ? half < 0.05 : !D && !lit && (i + phase) % 2 === 1), seed = baySeed(i, salt, entries?.map((q) => q?.kindId) ?? []); // salted per building and face: bay i of every shop front no longer shares a layout
    const gTop = h - 1.75, mid = (a + b) / 2, hw = (b - a) / 2;
    // shopRoomNode sizes its room to the glass (sill at uv y 0, top passed in vertex blue): the transom included
    const ry = 0.55, gTopUV = h - 1.05 - ry;
    const GM: MatKey = unit && clear ? 'clearglass' : 'shopglass';
    k.rgb = shopRGB(lit, seed, hw, E?.kindId ?? 0, gTopUV); k.uvMap = (s2, y) => [s2 - mid, y - ry];
    if (door) {
      const d0 = Math.max(a + 0.05, door.s - door.w / 2), d1 = Math.min(b - 0.05, door.s + door.w / 2), dh = Math.min(door.h, gTop - 0.1), yb = Math.min(0, thr) - 0.02; // (from just under the threshold's top)
      if (d0 - a > 0.25) k.wall(GM, a, d0 - 0.05, sl, gTop, glassD);
      if (b - d1 > 0.25) k.wall(GM, d1 + 0.05, b, sl, gTop, glassD);
      { const c = [k.rgb, k.uvMap] as const; k.rgb = null; k.uvMap = null; // too narrow for glass: a painted panel beside the frame
        if (d0 - a <= 0.25) facing(k, FR, (m) => k.wall(m, a, d0, yb, gTop, glassD)); if (b - d1 <= 0.25) facing(k, FR, (m) => k.wall(m, d1, b, yb, gTop, glassD)); [k.rgb, k.uvMap] = c; }
      k.wall(GM, d0 - 0.05, d1 + 0.05, dh + 0.07, gTop + 0.02, glassD); // transom over the door
      if (ST) { k.rgb = unit && clear ? k.rgb : [k.rgb![0] + 4, k.rgb![1], k.rgb![2]]; k.wall('clearglass', d0, d1, yb, dh + 0.01, glassD); } // interiors hang the leaf: this pane shows the shop from afar and is gone close by
      k.rgb = null; k.uvMap = null;
      // door frame and leaf (or leaves): dark varnished wood with a glazed upper panel, a brass push bar
      k.grime = 0.6;
      const FD = (m0: (m: MatKey) => void) => (FR ? facing(k, FR, m0) : m0('sash'));
      FD((m) => { k.box(m, d0 - 0.06, d0, yb, dh + 0.08, glassD - 0.04, glassD + 0.06, []); k.box(m, d1, d1 + 0.06, yb, dh + 0.08, glassD - 0.04, glassD + 0.06, []);
        k.box(m, d0 - 0.06, d1 + 0.06, dh, dh + 0.08, glassD - 0.04, glassD + 0.06, []); });
      const leaves = door.w > 1.3 ? 2 : 1, lw = (d1 - d0) / leaves;
      if (!ST) for (let j = 0; j < leaves; j++) {
        const l0 = d0 + j * lw, l1 = l0 + lw;
        k.box('sash', l0 - 0.01, l1 + 0.01, 0, 0.9, glassD - 0.02, glassD + 0.02, []);
        k.box('sash', l0 - 0.01, l0 + 0.1, 0.9, dh + 0.02, glassD - 0.02, glassD + 0.02, []); k.box('sash', l1 - 0.1, l1 + 0.01, 0.9, dh + 0.02, glassD - 0.02, glassD + 0.02, []);
        k.box('sash', l0 - 0.01, l1 + 0.01, dh - 0.12, dh + 0.02, glassD - 0.02, glassD + 0.02, []);
        k.rgb = shopRGB(lit, seed, (l1 - l0) / 2 - 0.1, E?.kindId ?? 0, gTopUV); k.uvMap = (s2, y) => [s2 - (l0 + l1) / 2, y - 0.9];
        k.wall(GM, l0 + 0.1, l1 - 0.1, 0.9, dh - 0.12, glassD + 0.005); k.rgb = null; k.uvMap = null;
        k.box('iron', l0 + 0.15, l1 - 0.15, 1.0, 1.04, glassD + 0.02, glassD + 0.06, []); // push bar
      }
      k.rgb = shopRGB(lit, seed, hw, E?.kindId ?? 0, gTopUV); k.uvMap = (s2, y) => [s2 - mid, y - ry];
    } else if (porch) {
      if (p0 - a > 0.1) k.wall(GM, a, p0, sl, gTop, glassD); if (b - p1 > 0.1) k.wall(GM, p1, b, sl, gTop, glassD);
      shopPorch(k, porch.left ? a : b, porch.left ? 1 : -1, porch.w, glassD, porch.deep, thr, sl, gTop, ST!, [k.rgb![0], k.rgb![1], k.rgb![2]]);
      k.rgb = shopRGB(lit, seed, hw, E?.kindId ?? 0, gTopUV); k.uvMap = (s2, y) => [s2 - mid, y - ry];
    } else {
      k.wall(GM, a, b, sl, gTop, glassD);
    }
    k.wall(GM, a, b, gTop + 0.08, h - 1.05, glassD); // the transom: inside the room's top (shopRoomNode top = h - 1.05)
    k.rgb = null; k.uvMap = null;
    k.grime = 0.6;
    facing(k, FR, (m) => {
      k.box(m, a, b, gTop, gTop + 0.08, glassD, glassD + 0.06, ['back']); if (ST) k.box(m, porch && porch.left ? p1 : a, porch && !porch.left ? p0 : door ? Math.max(a, door.s - door.w / 2 - 0.06) : b, sl, sl + 0.05, glassD, glassD + 0.07, ['back']);
      const g0 = porch?.left ? p1 : a, g1 = porch && !porch.left ? p0 : b, n = ST ? (g1 - g0 > 1.7 ? ST.bars : 0) : 1; // upright bars, where there is no door
      if (b - a > 2.4 && !door) for (let q = 1; q <= n; q++) { const c = g0 + ((g1 - g0) * q) / (n + 1), w = ST && FR!.code ? 0.025 : 0.04; k.box(m, c - w, c + w, sl, h - 1.05, glassD, glassD + 0.06, ['back']); }
    });
    if (painted) { k.col = painted; k.grime = 0.9; k.wall('paint', a, b, sl, gTop, glassD + 0.008, [0.8, 0.72, 1, 0.92]); k.col = null; k.grime = 0.6; } // whitewash or old enamel over the plate glass, the transom left clear
    if (gated || half !== undefined) {
      // roll-down steel gate, pulled down for the night (or stopped halfway by someone at work), its box under the fascia and side guides
      const foot = gated ? 0 : Math.min(half!, h - 1.6); if (foot) { k.grime = 0.6; k.box('iron', a + 0.05, b - 0.05, foot - 0.06, foot, -0.07, -0.01, []); }
      k.grime = 0.85; k.box('gate', a, b, foot, h - 1.2, -0.06, -0.02, ['back']);
      k.grime = 0.6; k.box('iron', a - 0.03, b + 0.03, h - 1.2, h - 1.0, -0.06, 0.05, ['back']);
      k.box('iron', a, a + 0.05, 0.0, h - 1.2, -0.07, 0.0, ['back']); k.box('iron', b - 0.05, b, 0.0, h - 1.2, -0.07, 0.0, ['back']);
    }
    // the shop's light thrown out across the pavement after dusk (lit shops and interiors units; not a gated bay): one
    // additive quad from the glass ~3.4 m out, at every tier (2 tris a bay; no light, no shadow)
    if (!gated && (lit || unit)) {
      k.rgb = [0.7 + seed * 0.5, hw - 0.1 + (unit ? 20 : LATE_KINDS.has(E?.kindId ?? 0) ? 10 : 0), (i * 7) % 5 === 1 ? 0.8 : 0]; k.uvMap = (s2, _y, d2) => [s2 - mid, d2 - glassD];
      pavePool(k, a - 2.2, b + 2.2, 0.02, 3.4);
      k.rgb = null; k.uvMap = null;
    }
    if (!gated && LOD < 2 && E?.kindId === EMPTY && !unit) { const e = door ? Math.max(wa, door.s + door.w / 2 + 0.15) : wa; if (wb - e > 1.4) posterRow(k, e + 0.05, wb - 0.05, 0.95, i * 7 + Math.round(L * 3), undefined, glassD + 0.01); } // a shop to let: pasted over
    // hand-lettered cards taped inside the glass at eye level (winsigns atlas, 4 × 4), one or two a bay, clear of the door
    const hung: [number, number, number, number][] = door ? [[door.s - door.w / 2 - 0.12, door.s + door.w / 2 + 0.12, -1, 9]] : []; // what the small price cards keep clear of
    if (!gated && !painted && !quiet && LOD < 2 && (i * 7 + Math.round(L * 5)) % 5 !== 4) {
      const cards = (i + Math.round(L)) % 3 === 0 ? 2 : 1;
      for (let c = 0; c < cards; c++) {
        const e = cardAt(k, mid, E?.kindId ?? 0, c), cw = 0.42 + ((i + c) % 3) * 0.06, cy0 = 0.72 + ((i * 3 + c) % 4) * 0.12;
        let c0 = c === 0 ? wa + 0.12 + ((i * 13) % 5) * 0.08 : wb - 0.12 - cw;
        if (door && c0 + cw > door.s - door.w / 2 - 0.1 && c0 < door.s + door.w / 2 + 0.1) c0 = c0 < door.s ? Math.max(a + 0.05, door.s - door.w / 2 - 0.15 - cw) : Math.min(b - 0.05 - cw, door.s + door.w / 2 + 0.15);
        if (c0 < wa + 0.03 || c0 + cw > wb - 0.03) continue;
        k.rgb = [1, 1, 1]; k.uvMap = (s2, y) => [(e % CARD_GRID + (s2 - c0) / cw) / CARD_GRID, 1 - (Math.floor(e / CARD_GRID) + 1 - (y - cy0) / cw) / CARD_GRID];
        k.wall('winsigns', c0, c0 + cw, cy0, cy0 + cw, glassD + 0.006); k.rgb = null; k.uvMap = null; hung.push([c0, c0 + cw, cy0, cy0 + cw]);
      }
    }
    if (!gated && !painted && !quiet && LOD < 2) priceCards(k, E?.kindId ?? 0, seed, wa, wb, gTop, glassD + 0.007, hung);
    if (gated) {
      // (gate drawn above)
    } else if (!quiet && !painted && i % 3 === 2) {
     const opts = NEON_BY_KIND[E?.kindId ?? 0] ?? (LATE_KINDS.has(E?.kindId ?? 0) ? [2] : null); if (opts) { // (OPEN burns only where the shop does stay open late)
      // a neon in the window (neon atlas: 2 × 4 tiles; the gas colour in the vertex colour), on the glass
      const e = opts[(i + Math.round(L * 3)) % opts.length], nw = Math.min(1.4, wb - wa - 0.3), nh = nw / 2, n0 = wm - nw / 2, ny0 = 1.35;
      const gas: [number, number, number][] = [[1.0, 0.16, 0.12], [0.25, 0.45, 1.0], [1.0, 0.3, 0.7], [0.3, 1.0, 0.45], [1.0, 0.62, 0.18]];
      { const g = gas[(i * 3 + e) % gas.length], out = Math.round((unit ? roomCloses(E?.kindId ?? 0) : shopCloses(seed, LATE_KINDS.has(E?.kindId ?? 0))) / 10); k.rgb = [g[0] * 0.98 + 2 * out, g[1], g[2]]; } /* (red carries 2 x the tens of minutes at which the shop, and its neon, go dark) */ k.uvMap = (s2, y) => [(e % 2) * 0.5 + ((s2 - n0) / nw) * 0.5, 1 - (Math.floor(e / 2) + 1) * 0.25 + ((y - ny0) / nh) * 0.25];
      k.wall('neon', n0, n0 + nw, ny0, ny0 + nh, glassD + 0.012); k.rgb = null; k.uvMap = null; }
    } else if (!quiet && LOD < 2) {
      // hand-painted gold-leaf lettering on the plate glass (atlas row by bay), just proud of the glass
      // only the trade the bay really is (interiors' kind): the live-unit boards showed SHOE REPAIR on a beauty parlor
      const row = LETTER_ROW[E?.kindId ?? 0] ?? -1, lw = Math.min(wb - wa - 0.3, 2.6), l0 = wm - lw / 2, ly0 = 1.55, lh = lw / 8;
      if (row >= 0 && !painted && wb - wa > 1.3) { k.rgb = [1, 1, 1]; k.uvMap = (s2, y) => [(s2 - l0) / lw, 1 - (row + 1) / 4 + ((y - ly0) / lh) / 4];
      k.wall('lettering', l0, l0 + lw, ly0, ly0 + lh, glassD + 0.004); k.rgb = null; k.uvMap = null; }
      // both street tiers draw it (Ultra swaps tiers with distance: an awning must not pop in); half the shops have one, a stair door never
      if (!quiet && b - a > 2 && !LADDERS.some(([p, q]) => q > a - 0.1 && p < b + 0.1) && (D?.awning ? D.awning !== 'none' : (i + phase) % 2 === 0)) {
      // canvas awning on iron arms, rolled out (striped canvas: rgb = stripe colour)
      const ya = h - 1.05, out = 1.25, drop = 0.55;
      // eight patterns in turn along the row, so none comes back within four shops: six stripes, two plain canvases
      const pal: [number, number, number][] = [[0.32, 0.07, 0.05], [0.08, 0.2, 0.12], [0.09, 0.1, 0.2], [0.35, 0.22, 0.05], [0.13, 0.13, 0.13], [0.2, 0.09, 0.05], [0.06, 0.13, 0.09], [0.24, 0.05, 0.045]], pat = AWNING++ % pal.length;
      k.rgb = D?.color ?? pal[pat]; const one = D?.awning ? D.awning === 'plain' || D.awning === 'metal' : pat >= 6; k.uvMap = (s2, y, d) => [one ? 0.03 + ((s2 - a) / (b - a)) * 0.1 : s2 - a, y + d]; // (one color: every point falls in the shader's first stripe)
      if (D?.awning === 'metal') { k.col = k.rgb; k.rgb = null; k.uvMap = null; k.grime = 0.85; k.box('paint', a, b, ya - 0.2, ya - 0.06, 0.05, 0.95, ['back'], 1, 0.6); k.col = null; k.grime = 0.6; k.bar('iron', [a + 0.1, h - 0.3, 0.17], [a + 0.1, ya - 0.06, 0.9], 0.03); k.bar('iron', [b - 0.1, h - 0.3, 0.17], [b - 0.1, ya - 0.06, 0.9], 0.03); continue; } // a flat tin canopy on two rods
      k.strip('awning', [[a, ya, 0.05], [b, ya, 0.05]], [[a, ya - drop, out], [b, ya - drop, out]], true);
      k.strip('awning', [[a, ya - drop, out], [b, ya - drop, out]], [[a, ya - drop, 0.05], [b, ya - drop, 0.05]], true); // underside (dark)
      k.wall('awning', a, b, ya - drop - 0.25, ya - drop, out);
      k.rgb = null; k.uvMap = null;
      k.grime = 0.7; k.bar('iron', [a + 0.05, ya - 0.6, 0.05], [a + 0.05, ya - drop, out - 0.05], 0.025); k.bar('iron', [b - 0.05, ya - 0.6, 0.05], [b - 0.05, ya - drop, out - 0.05], 0.025);
      }
    }
  }
  k.f = level; h = tall;
  // a brass Siamese standpipe connection on the first pier (FDNY: two hose inlets on a Y body, chained caps), LOD0/1
  if (LOD < 2 && edges.length > 1) {
    const sx = edges[0] + 0.55, sy = baySeat(k, sx, sx, h), B: [number, number, number] = [0.5, 0.38, 0.16];
    k.col = B; k.grime = 0.7;
    k.lathe('paint', [sx, sy + 0.35, 0.12], [0, 0, 1], [[0.07, 0], [0.07, 0.06], [0.09, 0.08], [0.09, 0.12]], 10, [false, false]); // wall flange and body
    for (const dx of [-1, 1]) {
      const dir: [number, number, number] = [dx * 0.5, 0.25, 0.83]; const l = Math.hypot(...dir), u: [number, number, number] = [dir[0] / l, dir[1] / l, dir[2] / l];
      k.lathe('paint', [sx, sy + 0.38, 0.22], u, [[0.05, 0], [0.05, 0.14], [0.065, 0.15], [0.065, 0.2], [0.03, 0.21]], 10, [false, true]);
    }
    k.col = null; k.grime = 1;
  }
  // sign fascia band across the whole front (painted sheet metal over the old lintel), a drip cap on top
  k.grime = 0.75;
  if (styles && groups) styles.forEach((S, g) => { const i0 = groups.indexOf(g), i1 = groups.lastIndexOf(g) + 1; facing(k, S.band, (m) => k.box(m, edges[i0] - (g ? 0 : pier / 2), edges[i1] + (g + 1 < styles.length ? 0 : pier / 2), h - S.band0, h - 0.08, 0, 0.16 + (g % 2) * 0.012, ['back'], S.band.code ? 1 : 0.8, S.band.code ? 0.85 : 0.6)); });
  else if (!ENAMELS) k.box('shopfront', edges[0] - pier / 2, edges[edges.length - 1] + pier / 2, h - 1.0, h - 0.08, 0, 0.16, ['back'], 0.8, 0.6);
  else for (let i = 0; i + 1 < edges.length; i++) { shop(i); k.box('shopfront', edges[i] - (i ? 0 : pier / 2), edges[i + 1] + (i + 2 < edges.length ? 0 : pier / 2), h - 1.0, h - 0.08, 0, 0.16, ['back'], 0.8, 0.6); }
  k.tint = tint0;
  k.box('iron', edges[0] - pier / 2 - 0.02, edges[edges.length - 1] + pier / 2 + 0.02, h - 0.08, h, 0, 0.22, ['back']);
  k.grime = 1; void L;
}

/** What a landmark's own builder (BuildingSpec.build) borrows from the grammar */
export interface FacadeTools { wallWithHoles: typeof wallWithHoles; glassRGB: typeof glassRGB; shopRGB: typeof shopRGB; pavePool: typeof pavePool; groundAt: typeof groundAt; baySeat: typeof baySeat; /** a run of shop bays (pier centres in m) in the current frame */ shopFloor: typeof shopFloor; frameFor: (a: [number, number], b: [number, number], oy: number) => { fr: Frame; L: number } }
const TOOLS: FacadeTools = { wallWithHoles, glassRGB, shopRGB, pavePool, groundAt, baySeat, shopFloor, frameFor: (a, b, oy) => frameFor({ a, b, kind: 'street' }, oy) };

/** how much farther a face's cornice runs than its wall, so that it meets the one round the corner: half the turn, times its depth. 0 where no other face joins */
function miter(spec: BuildingSpec, f: FaceSpec, end: -1 | 1): number {
  const P = end < 0 ? f.a : f.b, o = spec.faces.find((q) => q !== f && q.kind !== 'party' && Math.hypot((end < 0 ? q.b : q.a)[0] - P[0], (end < 0 ? q.b : q.a)[1] - P[1]) < 0.02); if (!o) return 0;
  const d = (q: FaceSpec) => { const x = q.b[0] - q.a[0], z = q.b[1] - q.a[1], l = Math.hypot(x, z); return [x / l, z / l]; }, [p, q] = end < 0 ? [d(o), d(f)] : [d(f), d(o)], turn = Math.atan2(p[0] * q[1] - p[1] * q[0], p[0] * q[0] + p[1] * q[1]);
  return -spec.cornice.proj * Math.tan(turn / 2);
}
/** A lot-line wall as New York leaves them: common brick, a coping, a few odd windows, a soil pipe, a firm's old sign. */
export function lotWall(k: Kit, spec: BuildingSpec, w: NonNullable<BuildingSpec['lots']>[number], n: number) {
  const L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]), top = w.to ?? spec.roofH, y0 = w.from > 0 ? w.from - 0.6 : -0.5, H = top - w.from;
  const h = (q: number) => fract(Math.sin((spec.gameId ?? 1) * 0.731 + n * 17.17 + q * 3.137) * 43758.5);
  k.resetState();
  if (w.fill) { const F = spec.floors, s = F[0]; k.grime = 0.8; k.wall(s.mat ?? 'brick_paint', 0, L, -0.5, s.h, 0.05); k.grime = 0.92; k.wall(F[1]?.mat ?? s.mat ?? 'brick', 0, L, s.h, top, 0.05); return; } // (5 cm out like the lot walls: engine's shell may still stand in this very plane)
  k.f = { ...k.f, ox: k.f.ox + k.f.nx * 0.05, oz: k.f.oz + k.f.nz * 0.05 };
  // common brick, muted as the modern photographs show it (docs/refs/exteriors.md): red-brown, gray-brown, tan, near-gray, by drawn reflectance over the
  // set's own clean color; one tone a wall, so a row of them doesn't read as one
  const M: MatKey = 'brick_soot', TONES: [number, number, number][] = [[0.235, 0.14, 0.1], [0.2, 0.145, 0.115], [0.27, 0.2, 0.15], [0.19, 0.147, 0.115], [0.225, 0.165, 0.132], [0.215, 0.125, 0.092]], T0 = TONES[Math.floor(h(8) * TONES.length)], v0 = 0.9 + h(9) * 0.22, C: [number, number, number] = [(T0[0] * v0) / 0.27, (T0[1] * v0) / 0.215, (T0[2] * v0) / 0.175]; // (the sooty set, even and near neutral: the red set's few dark bricks turned blue under a muted tint and drew a plaid)
  k.col = C;
  if (LOD === 2 || L < 6 || H < 6) k.wall(M, 0, L, y0, top, 0, [0.92, 0.92, 0.8, 0.8]);
  else { // seventy years on one wall: broad uneven soot, darker under the coping and along the edges, never a flat field that shows the brick's own tile
    const nx = Math.min(9, Math.round(L / 4)), ny = Math.min(12, Math.round((top - y0) / 4.5)), g = (i: number, j: number) => { const e = j === ny ? 0.8 : j === ny - 1 ? 0.92 : 1, c = i === 0 || i === nx ? 0.94 : 1; return (0.76 + 0.3 * h(200 + i * 17 + j * 5.3)) * e * c; };
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) k.wall(M, (L * i) / nx, (L * (i + 1)) / nx, y0 + ((top - y0) * j) / ny, y0 + ((top - y0) * (j + 1)) / ny, 0, [g(i, j), g(i + 1, j), g(i + 1, j + 1), g(i, j + 1)]);
    // where the wall was mended: a paler or darker patch of newer brick
    if (L > 9 && H > 9) for (let q = 0; q < 2; q++) if (h(300 + q) < 0.7) { const pw = 1.2 + h(310 + q) * 2.6, ph = 1 + h(320 + q) * 3.2, a = 0.6 + h(330 + q) * (L - pw - 1.2), b = Math.max(y0, w.from) + 1 + h(340 + q) * Math.max(0.1, H - ph - 2.5), u = h(350 + q) < 0.5 ? 0.7 : 1.28; k.col = [C[0] * u, C[1] * (u * 1.03), C[2] * (u * 1.05)]; k.wall(M, a, a + pw, b, b + ph, 0.006); k.col = C; }
  }
  // it stands 5 cm out: closed at both ends, or a slit of sky shows at the corner where the front begins
  k.col = C; for (const e of [0, L]) { const q = e ? [0, -0.12] : [-0.12, 0]; k.poly(M, [[e, y0, q[0]], [e, y0, q[1]], [e, top, q[1]], [e, top, q[0]]], [e ? 1 : -1, 0, 0], [0.92, 0.92, 0.8, 0.8]); }
  k.col = null;
  k.grime = 0.75; k.box(h(1) < 0.5 ? 'stone' : 'terracotta', -0.05, L + 0.05, top, top + 0.16, -0.3, 0.05, ['back'], 0.9, 0.5);
  if (L < 4 || H < 3.5 || w.plain) return;
  // the painted sign first: windows keep off it
  const ad = L > 9 && H > 7 && (w.ad !== undefined || h(2) < (w.from > 0 ? 0.6 : 0.2)), aw = Math.min(L - 1.6, 13, (H - 2) * 1.9), ah = aw / 2, a0 = h(3) < 0.5 ? 0.8 : L - 0.8 - aw, ay = top - 1.1 - ah;
  if (ad) paintWall(k, w.ad ?? wallArtAt(h(4)), a0, ay, aw, 0.012);
  // odd windows in columns that line up with nothing: many on a court, a few over a neighbour's roof (the city could brick them up)
  const court = w.from <= 0, step = court ? 3.4 : 5.5, cols = Math.max(1, Math.floor((L - 1.5) / step)), m0 = (L - (cols - 1) * step) / 2;
  for (let c = 0; c < cols; c++) {
    if (h(10 + c) > (court ? 0.85 : 0.5)) continue;
    const s = m0 + c * step + (h(30 + c) - 0.5) * 0.9, ww = 0.7 + h(50 + c) * 0.3;
    for (let y = Math.max(w.from + 1.6, 1.6), f = 0; y + 1.6 < top - 0.7; y += 3.65, f++) {
      const q = h(70 + c * 31 + f); if (q > 0.88 || (ad && s + ww > a0 - 0.3 && s < a0 + aw + 0.3 && y + 1.6 > ay - 0.2)) continue;
      const wh = 1.45; k.col = null;
      if (q > 0.76) { k.grime = 0.62; k.col = C; k.wall(M, s, s + ww, y, y + wh, 0.015); k.col = null; } // bricked up, the infill darker
      else { k.rgb = glassRGB(fract(q * 13.7) < 0.16, fract(q * 57.1), ww / 2, fract(q * 7.3) < 0.4 ? wh * 0.55 : 99, wh); k.uvMap = (s2, yy) => [s2 - s - ww / 2, yy - y]; k.wall('glass', s, s + ww, y, y + wh, 0.012); k.rgb = null; k.uvMap = null; }
      if (LOD < 2) { const far = LOD && y > 9; k.grime = 0.6; k.box('stone', s - 0.08, s + ww + 0.08, y - 0.1, y, 0, 0.08, far ? ['back', 'left', 'right', 'top'] : ['back'], 0.9, 0.5); if (far) k.wall('stone', s - 0.1, s + ww + 0.1, y + wh, y + wh + 0.16, 0.03, [0.4, 0.4, 0.7, 0.7]); else k.box('stone', s - 0.1, s + ww + 0.1, y + wh, y + wh + 0.16, 0, 0.03, ['back'], 0.7, 0.4); } // (over 9 m a lintel 3 cm thick is its face, a sill its face and underside: exteriors 3)
    }
  }
  if (LOD < 2) {
    if (h(5) < 0.7) { const s = 0.5 + h(6) * (L - 1); if (!ad || s < a0 - 0.2 || s > a0 + aw + 0.2) { k.col = [0.05, 0.05, 0.052]; k.grime = 0.9; k.cyl('paint', s, 0.12, y0, top + 1.1, 0.07, 0.07, 6); k.col = null; } }
    k.rgb = [0.8, L, h(7)]; k.uvMap = (s, y) => [s / L, (top - y) / 3]; k.wall('streak', 0, L, Math.max(y0, top - 3), top, 0.008); k.rgb = null; k.uvMap = null;
  }
}

/** the bare side walls' stand-in */
function lotShadow(k: Kit, spec: BuildingSpec, oy: number) { for (const w of spec.lots ?? []) { const { fr, L } = frameFor({ a: w.a, b: w.b, kind: 'party' }, oy); k.f = fr; k.wall('shadow', 0, L, w.from > 0 ? w.from - 0.6 : -0.5, w.to ?? spec.roofH, w.fill ? -0.5 : 0); } }

export interface BuildResult { kit: Kit; holes: number }

/** Build a hero building. `oy` is the sidewalk height at the facade (world y); `seed` varies lit windows. */
/** On a slope the sidewalk falls away under a long front, whose walls end half a metre to a metre below its floor: a plain wall down into the ground
 *  along every street face where that happens (two triangles a face, none on level ground). */
function footWalls(k: Kit, spec: BuildingSpec, oy: number) {
  if (!terrainLoaded()) return;
  for (const face of spec.faces) { if (face.kind !== 'street' || face.from) continue; const { fr, L } = frameFor(face, oy); let low = 0;
    for (let i = 0, n = Math.max(1, Math.ceil(L / 6)); i <= n; i++) { const s = (i * L) / n; low = Math.min(low, heightAt(fr.ox + fr.tx * s + fr.nx * 0.5, fr.oz + fr.tz * s + fr.nz * 0.5) + 0.15 - oy); }
    if (low < -0.3) { k.f = fr; k.grime = 0.6; k.wall('stone', 0, L, low - 0.4, -0.3, -0.012); } }
  k.resetState();
}
export function buildHeroBuilding(spec: BuildingSpec, oy0: number, opts: {
  night?: boolean; seed?: number; lod?: 0 | 1 | 2;
  /** interiors' sliceBays(heroId, faceIndex): doors and units per shop bay (engine's hook passes it) */
  bays?: (face: number) => BayEntry[] | null;
  /** clear glass on bays with a unit behind (false on boards until interiors' units are in the build) */
  clearGlass?: boolean;
  /** also emit the 'shadow' proxy buffer (opt-in: draw it shadow-only, and stop the detailed meshes casting) */
  shadowProxy?: boolean;
  /** only the landmark's version for any distance, or its floodlit layer (BuildingSpec.distant, flood) */
  part?: 'distant' | 'flood';
  /** also emit 'relief': the wall planes round every opening, as a caster for the nearest fronts */
  relief?: boolean;
} = {}): BuildResult {
  const k = new Kit();
  LOD = opts.lod ?? 0; RELIEF = !!opts.relief; HUNG = new Set();
  const oy = oy0 + (spec.base ?? 0) + (spec.lift ?? 0);
  k.tint = spec.tint ?? null; k.swap = spec.swap?.[LOD] ?? null; HEADS = spec.heads ?? 'frame';
  if (spec.lot) { buildFireSite(k, oy, LOD); return { kit: k, holes: 0 }; }
  if (spec.mass) { buildMasses(k, spec, oy); k.resetState(); if (opts.shadowProxy) massShadow(k, spec, oy); return { kit: k, holes: 0 }; }
  if (!opts.part && !spec.base && !spec.lift) footWalls(k, spec, oy);
  if (spec.build) { spec.build(k, oy, LOD, TOOLS, opts.part); if (opts.part) { k.resetState(); return { kit: k, holes: 0 }; } k.resetState(); (spec.lots ?? []).forEach((w, n) => { k.f = frameFor({ a: w.a, b: w.b, kind: 'party' }, oy).fr; lotWall(k, spec, w, n); }); k.resetState(); if (opts.shadowProxy) { spec.proxy?.(k, oy, TOOLS); if (spec.proxy) lotShadow(k, spec, oy); } return { kit: k, holes: 0 }; }
  let rnd = (opts.seed ?? 1) >>> 0;
  const rand = () => { rnd = (Math.imul(rnd ^ (rnd >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0; return rnd / 4294967296; };
  const floorsTop = spec.floors.reduce((a, f) => a + f.h, 0);
  const yc = floorsTop + spec.cornice.h;
  let holes = 0;
  // building-scale soot (reads at 20–30 m): dark under the cornice fading over ~7 m, a dirty ground storey
  const gTop = floorsTop, gGround = spec.floors[0].h;
  // (occlusion a metre and up is baked lighting's; this is dirt only: the drip band under the cornice, splash at the foot)
  k.heightGrime = (y) => (y > gTop - 2.5 ? 0.78 + 0.22 * Math.min(1, Math.max(0, gTop - y) / 2.5) : 1) * (y < 1 ? 0.8 + 0.2 * Math.max(0, y) : 1); void gGround; // 1974 soot: heavy under the cornice, a dirty ground storey (oversight vs DOCUMERICA)
  const lod0 = LOD;
  // runs of consecutive 'corner' faces (a rounded corner or the prow): each face's arc offset and its run's length, so a
  // window column can be cut across the middle of a long nose (the Flatiron prow has a window on every storey)
  const runOf = new Map<FaceSpec, { off: number; len: number }>();
  {
    const F = spec.faces, n = F.length, cornerLen = (f: FaceSpec) => Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]);
    for (let i = 0; i < n; i++) {
      if (F[i].kind !== 'corner' || (F[(i - 1 + n) % n].kind === 'corner' && !(i === 0 && F.every((f) => f.kind === 'corner')))) continue; // (a part that is all round corner starts at its first segment)
      const run: FaceSpec[] = []; for (let j = i; F[j % n].kind === 'corner' && run.length < n; j++) run.push(F[j % n]);
      const len = run.reduce((t, f) => t + cornerLen(f), 0); let off = 0;
      for (const f of run) { runOf.set(f, { off, len }); off += cornerLen(f); }
    }
  }
  for (const face of spec.faces) {
    SASH_TO = (spec.sashTo ?? 11) - (spec.base ?? 0) - (spec.lift ?? 0); /* (over the street: a setback's floors count from its own foot) */ OWN_BOARDS = !!spec.ownBoards;
    k.resetState();
    LOD = Math.max(lod0, spec.minLod ?? 0, face.minLod ?? 0) as 0 | 1 | 2;
    const { fr, L } = frameFor(face, oy); k.f = fr;
    if (face.kind === 'party') {
      // plain sooty common brick from the neighbour's roof to ours, a stone coping on top
      k.grime = 0.9; k.wall('brick_soot', 0, L, (face.from ?? 0) - 0.3, spec.roofH, 0, [0.95, 0.95, 0.75, 0.75]);
      k.grime = 0.8; k.box('stone', 0, L, spec.roofH, spec.roofH + 0.25, -0.35, 0.04, ['back']);
      if (spec.wallAd && spec.wallAd.face === spec.faces.indexOf(face) && LOD < 2) {
        const aw = Math.min(L - 0.6, 9), ah = aw / 2, a0 = (L - aw) / 2, y0a = Math.max((face.from ?? 0) + 1.2, spec.roofH - ah - 2.5);
        paintWall(k, 'shuffler', a0, y0a, aw, 0.01);
      }
      continue;
    }
    if (face.kind === 'corner') {
      // short (rounded-corner) segments: solid storeys in each storey's material, courses and cornice wrap round
      let yy = 0;
      for (const f of spec.floors) {
        k.resetState();
        if (f.kind === 'shop') {
          // the rounded corners carry shop glass too (the prow shop wraps the nose): plate glass over a bulkhead, fascia
          k.grime = 0.7; k.wall(f.mat ?? 'brick_paint', 0, L, -0.5, 0.55); k.wall(f.mat ?? 'brick_paint', 0, L, f.h - 1.0, f.h);
          k.rgb = glassRGB(false, 0.4, Math.max(0.2, L / 2), 0); k.uvMap = (s2, y) => [s2 - L / 2, y - 0.55]; k.wall('glass', -0.05, L + 0.05, 0.5, f.h - 0.95, -0.36);
          { // the recess closed all round: sill, head, and a jamb where the run of glass begins and ends
            k.rgb = null; k.uvMap = null; const q = -0.4, hh = f.h - 1.0, M = f.mat ?? 'brick_paint', R = runOf.get(face); k.grime = 0.55;
            k.poly(M, [[0, 0.55, 0], [L, 0.55, 0], [L, 0.55, q], [0, 0.55, q]], [0, 1, 0]); k.poly(M, [[0, hh, q], [L, hh, q], [L, hh, 0], [0, hh, 0]], [0, -1, 0]);
            if (!R || R.off < 1e-3) k.poly(M, [[0, 0.55, 0], [0, 0.55, q], [0, hh, q], [0, hh, 0]], [1, 0, 0]);
            if (!R || R.off + L > R.len - 1e-3) k.poly(M, [[L, 0.55, q], [L, 0.55, 0], [L, hh, 0], [L, hh, q]], [-1, 0, 0]);
          }
          // shades drawn (window glass, blind from the sill): a lit room traced per short segment glowed as a stretched checker (5b), an unlit one as a saturated sky-blue column (prow_plaza fa3a783d+)
          k.rgb = null; k.uvMap = null; // (a comment once swallowed this reset: the glass colour leaked onto the round above the shop and blackened the prow)
        } else {
          // the nose of a long rounded run (the prow) carries a window on every storey, cut across the run's middle
          const R = runOf.get(face), ww = Math.min(1.1, (f.w ?? 0.9) * 1.1), wy0 = yy + (f.sill ?? 0.8), wy1 = yy + Math.min(f.h - 0.35, f.head ?? 2.9);
          const c = R && R.len > 1.4 ? R.len / 2 - R.off : NaN, s0 = Math.max(0, c - ww / 2), s1 = Math.min(L, c + ww / 2);
          k.grime = 0.97; // the narrow round reads darker than the flat fronts at street distance: keep it clean
          if (!(s1 - s0 > 0.02)) k.wall(f.mat ?? 'brick', 0, L, yy, yy + f.h);
          else {
            const m = f.mat ?? 'brick', dIn = -0.14;
            k.wall(m, 0, L, yy, wy0); k.wall(m, 0, L, wy1, yy + f.h); k.wall(m, 0, s0, wy0, wy1); k.wall(m, s1, L, wy0, wy1);
            k.grime = 0.6; k.poly(f.trim ?? m, [[s0, wy0, 0], [s1, wy0, 0], [s1, wy0, dIn], [s0, wy0, dIn]], [0, 1, 0]); // sill bed
            k.grime = 0.4; k.poly(f.trim ?? m, [[s0, wy1, dIn], [s1, wy1, dIn], [s1, wy1, 0], [s0, wy1, 0]], [0, -1, 0]); // head soffit
            // jambs at the window's two ends (the glass is 14 cm in: without them the sky, and the sun, came through beside it)
            k.grime = 0.5; if (s0 === c - ww / 2) k.poly(f.trim ?? m, [[s0, wy0, 0], [s0, wy0, dIn - 0.01], [s0, wy1, dIn - 0.01], [s0, wy1, 0]], [1, 0, 0]);
            if (s1 === c + ww / 2) k.poly(f.trim ?? m, [[s1, wy0, dIn - 0.01], [s1, wy0, 0], [s1, wy1, 0], [s1, wy1, dIn - 0.01]], [-1, 0, 0]);
            const fi = spec.floors.indexOf(f), seed = fract(fi * 0.618 + 0.31), lit = fract(fi * 0.377 + 0.2) < 0.2;
            k.rgb = glassRGB(lit, seed, ww / 2, fract(seed * 7.7) < 0.5 ? (wy1 - wy0) * 0.6 : 99); k.uvMap = (s2, y) => [s2 - c, y - wy0];
            k.wall('glass', s0, s1, wy0, wy1, dIn); k.rgb = null; k.uvMap = null;
          }
        }
        // courses wrap the round: no end caps between segments (they stacked into dark slivers), a lighter underside
        if (f.courseAbove) { k.grime = 0.95; k.box(f.trim ?? 'stone', -0.02, L + 0.02, yy + f.h - f.courseAbove, yy + f.h, 0, 0.08, ['back', 'left', 'right'], 1.0, 0.8); }
        yy += f.h;
      }
      if (spec.cornice.deep) deepCornice(k, L, floorsTop, spec.cornice.h, spec.cornice.proj, miter(spec, face, -1), miter(spec, face, 1), spec.cornice.cap ?? 'stone', spec.cornice.deep, LOD, true);
      else cornice(k, 0, L, floorsTop, spec.cornice.h, spec.cornice.proj, 0.03, 0.03, spec.cornice);
      continue;
    }
    const margin = face.margin ?? 0.8, bayT = face.bay ?? 3.7;
    const at = face.at, span = L - margin - (face.marginB ?? margin), n = at?.length ?? Math.max(1, Math.round(span / bayT)), bw = span / n;
    const edges = at ? [margin, ...at.slice(1).map((c, i) => (at[i] + c) / 2), L - (face.marginB ?? margin)] : Array.from({ length: n + 1 }, (_, i) => margin + i * bw);
    const centers = at ?? edges.slice(0, -1).map((e) => e + bw / 2);
    let y = 0; let topHoles: Hole[] = [];
    const faceLod = LOD;
    for (let fi = 0; fi < spec.floors.length; fi++) {
      k.resetState();
      const f = spec.floors[fi], y0 = y, y1 = y + f.h; y = y1;
      if (f.kind === 'shop' && face.foot) { towerFoot(k, L, f.h, face.foot, face.doors ?? [], spec.gameId + spec.faces.indexOf(face)); k.resetState(); continue; }
      if (f.kind === 'shop') {
        // shop kind per bay for interiors' shopRoomNode: from engine's entries when it passes kindId, else from
        // interiors' slice_bays.json by id hero:face:bay
        const fI = spec.faces.indexOf(face), ents0 = opts.bays?.(fI) ?? null;
        const edgesS = shopEdges(face, L), nS = edgesS.length - 1;
        const salt = ((Array.from(`${spec.id}:${fI}`).reduce((hh, c) => (hh * 31 + c.charCodeAt(0)) >>> 0, 7) % 9973) / 9973);
        // bays with no slice kind get interiors' neighbour-aware fallback (never the previous bay's display category)
        const kinds = bayKinds(spec, fI, ents0);
        const ents = Array.from({ length: nS }, (_, b) => {
          // a door from the spec (the interiors index's street door), clear of the piers
          const D = ents0?.[b] ? null : face.doors?.find((d) => d.s >= edgesS[b] && d.s < edgesS[b + 1]), dl = edgesS[b] + 0.32 + (D?.w ?? 0) / 2, dr = edgesS[b + 1] - 0.32 - (D?.w ?? 0) / 2;
          const door = D && dl <= dr ? { s: Math.min(dr, Math.max(dl, D.s)), w: D.w, h: 2.25 } : null;
          const kindId = kinds[b];
          return { unit: ents0?.[b]?.unit ?? null, door: ents0?.[b]?.door ?? door, kindId, board: `${spec.id}:${fI}:${b}` === CHAIN ? 1 : undefined };
        });
        LADDERS = escapesOf(spec, face).flatMap((q) => (q.ladder ? [[q.ladder.s0, q.ladder.s1] as [number, number]] : []));
        AWNING = (spec.awnings ?? spec.gameId * 3) + 3 * fI;
        STYLED = spec.plainShops ? null : { side: spec.shopSide ?? spec.gameId % 2, whole: !!(face.trade || face.shopKind), makes: spec.makes?.[fI] };
        QUIET = face.quiet ?? null; ENAMELS = spec.enamels ?? null; FREIGHT = face.freight ?? []; NAMED = face.named ?? []; DRESS = face.dress ?? null; OPEN = face.freightOpen ?? [];
        shopFloor(k, L, edgesS, f.h, f.mat ?? 'brick_paint', ents0 || face.doors ? ents : ents.map((e) => ({ ...e, unit: null, door: null })), opts.clearGlass ?? true, salt, spec.phase ?? 0, BAY_FLOORS[`${spec.id}:${fI}`]?.map((v) => (v === null ? null : v - oy)) ?? null);
        // brick returns at the face ends beside the outer piers
        k.grime = 0.75; k.wall('brick_paint', 0, edgesS[0] - 0.265, footAt(k, 0), f.h, 0, [0.72, 0.72, 0.9, 0.9]); k.wall('brick_paint', edgesS[nS] + 0.265, L, footAt(k, L), f.h, 0, [0.72, 0.72, 0.9, 0.9]);
        continue;
      }
      const hs: Hole[] = [];
      const sill = y0 + (f.sill ?? 0.75), head = y0 + (f.head ?? f.h - 0.7);
      for (const c of centers) {
        if (f.kind === 'triple') {
          const w = face.w ?? f.w ?? 0.95;
          const ws = f.sides ?? w, stS = (w + ws) / 2 + (f.sides ? 0.35 : 0.12);
          for (const j of [-1, 0, 1]) { const wj = j ? ws : w, round = !!f.arches?.includes(j + 1); hs.push({ s0: c + j * stS - wj / 2, s1: c + j * stS + wj / 2, y0: sill, y1: round ? head - wj / 2 : head, arch: round }); }
        } else if (f.kind === 'paired') {
          const w = face.w ?? f.w ?? 0.92, gap = face.gap ?? 0.42;
          const hy = f.arch ? head - w / 2 : head; hs.push({ s0: c - gap / 2 - w, s1: c - gap / 2, y0: sill, y1: hy, arch: !!f.arch }, { s0: c + gap / 2, s1: c + gap / 2 + w, y0: sill, y1: hy, arch: !!f.arch });
        } else if (f.kind === 'arched') {
          const w = f.w ?? 1.45; hs.push({ s0: c - w / 2, s1: c + w / 2, y0: sill, y1: head - w / 2, arch: true });
        } else {
          const w = face.w ?? f.w ?? 1.1; hs.push({ s0: c - w / 2, s1: c + w / 2, y0: sill, y1: head, arch: false });
        }
      }
      const cant = f.oriel && spec.orielCant ? spec.orielCant : 0;
      if (cant) for (const b of face.oriels ?? []) { const own = hs.findIndex((h) => h.s0 >= edges[b] && h.s1 <= edges[b + 1]); if (own < 0) continue; const w = Math.min(1.5, edges[b + 1] - edges[b] - 0.5 - 2 * cant - 0.5), c = centers[b]; hs.splice(own, hs.filter((h) => h.s0 >= edges[b] && h.s1 <= edges[b + 1]).length, ...(spec.orielRow ? [-1, 0, 1].map((q) => { const W = edges[b + 1] - edges[b] - 0.5 - 2 * cant - 0.3, w3 = (W - 0.3) / 3; return { s0: c + q * (w3 + 0.15) - w3 / 2, s1: c + q * (w3 + 0.15) + w3 / 2, y0: sill, y1: head, arch: false }; }) : [{ s0: c - w / 2, s1: c + w / 2, y0: sill, y1: head, arch: false }])); }
      topHoles = hs;
      LOD = faceLod === 1 && (spec.base ?? 0) + (spec.lift ?? 0) + y0 > FLUSH_Y ? 2 : faceLod;
      const WM: MatKey = f.mat ?? 'brick'; WALL = WM; HIGH = LOD < 2 && (spec.base ?? 0) + (spec.lift ?? 0) + y0 > HIGH_Y; RELIEF = !!opts.relief && (spec.base ?? 0) + (spec.lift ?? 0) + y0 < 16; // (higher up a reveal's own shadow is under a pixel or two from the street)
      const use = spec.use ?? useOf(spec.name, spec.floors.length, spec.crown), dress = (col: number): WinDress => ({ life: spec.floors[0].kind !== 'shop' && spec.floors.length < 3 ? undefined : windowLife(`${spec.id}:${spec.faces.indexOf(face)}`, use, fi, col), lit: rand() < (spec.lit?.[fi] ?? 0.21), seed: rand(), blind: rand() < 0.55 ? 0.15 + rand() * 0.75 : 0, ac: fi >= 2 && rand() < 0.26, streak: rand() < 0.68 ? 0.12 + rand() ** 1.7 * 0.95 : 0, floor: fi });
      // oriel bays: their openings move out onto the oriel's front; the main wall behind is solid
      const orielBays = f.oriel ? (face.oriels ?? []).filter((b) => b < n) : [];
      const inOriel = (h: Hole) => orielBays.some((b) => h.s0 >= edges[b] && h.s1 <= edges[b + 1]);
      const mainHoles = hs.filter((h) => !inOriel(h));
      // grime: darker at the floor's top under the projecting course, lighter mid-wall
      const framed = (h: Hole) => !f.frame?.every || Math.floor(hs.indexOf(h) / (f.kind === 'paired' ? 2 : 1)) % f.frame.every === 1;
      k.grime = 0.92;
      // the loft's triple window past the nearest version: one wide opening, its slim mullions back at the sash
      const wide = f.kind === 'triple' && !f.arches && (LOD === 1 || (LOD === 0 && (spec.base ?? 0) + (spec.lift ?? 0) + sill > 11)), spans: Hole[] = wide ? Array.from({ length: mainHoles.length / 3 }, (_, i) => ({ ...mainHoles[i * 3], s1: mainHoles[i * 3 + 2].s1, part: 'reveal' as const })) : mainHoles;
      LEDGE = fi === spec.floors.length - 1 ? (spec.cornice.proj > 0.3 ? 0.36 : 0.75) : (f.courseAbove ?? 0) > 0.15 ? 0.6 : 1;
      wallWithHoles(k, WM, 0, L, y0, y1, LOD === 2 ? [] : spans); LEDGE = 1;
      if (wide) spans.forEach((h, i) => { k.grime = 0.9; opening(k, h, spec.reveal, WM, { lit: false, seed: 0, blind: 0, ac: false, streak: 0 }, y0); for (const j of [0, 1]) { k.grime = 0.6; k.wall(WM, mainHoles[i * 3 + j].s1 - 0.025, mainHoles[i * 3 + j + 1].s0 + 0.025, h.y0 - 0.01, h.y1 + 0.01, -spec.reveal - 0.03); } k.box(f.trim ?? WM, h.s0 - 0.06, h.s1 + 0.06, h.y0 - 0.1, h.y0, 0, 0.09, HIGH ? ['back', 'top', 'left', 'right'] : ['back'], 1.0, 0.35); });
      // soot caught under a belt course and washed down from it (glazed shafts only: on rough stone the pier runs carry it)
      const belt = (s0: number, s1: number) => { if (LOD === 2 || !fi || f.surround !== false || (f.courseAbove ?? 0) < 0.28) return;
        const dh = Math.min(1.1, f.h - (f.head ?? f.h - 0.7) + 0.25); k.rgb = [0.9, s1 - s0, (fi * 0.37 + s0 * 0.11) % 1]; k.uvMap = (s2, y) => [(s2 - s0) / (s1 - s0), (y1 - y) / dh]; k.wall('streak', s0, s1, y1 - dh, y1, 0.004); k.rgb = null; k.uvMap = null; };
      belt(0, L);
      for (const h of mainHoles) {
        const D = dress(hs.indexOf(h));
        if (f.show && D.life) { D.life = { ...D.life, cover: D.life.cover > COVER.net ? COVER.bare : D.life.cover, brick: false }; }
        if (spec.late) { const q = spec.late.find((v) => v.face === spec.faces.indexOf(face) && v.floor === fi && hs.indexOf(h) >= v.cols[0] && hs.indexOf(h) <= v.cols[1]); D.lit = false; D.work = q ? (q.tubes ? 3 : 1) + (q.late ? 1 : 0) : 0;
          if (q && D.life) D.life = { ...D.life, cover: q.tubes && D.seed < 0.5 ? COVER.bare : COVER.venetian, color: D.seed < 0.4 ? 0 : 1, drop: q.tubes ? 0.15 + D.seed * 0.3 : 0.3 + D.seed * 0.3, brick: false }; }
        if (h.s1 - h.s0 > 1.7) { D.life = undefined; D.ac = false; D.blind = D.seed < 0.4 ? 0.12 + D.seed : 0; } // (a wide window: a blind drawn all the way down was one flat gray sheet)
        k.grime = 0.9; opening(k, wide ? { ...h, part: 'pane' } : h, spec.reveal, WM, D, y0);
        if (wide) { holes++; continue; }
        // (high up a pair shares one sill and one lintel: from the street the 40 cm between them can't be told)
        const twin = HIGH && f.kind === 'paired' && !orielBays.length ? mainHoles.indexOf(h) : -1; if (twin % 2 === 1) { holes++; continue; }
        const dressed = twin >= 0 && mainHoles[twin + 1] ? { ...h, s1: mainHoles[twin + 1].s1 } : h;
        k.grime = 0.9 * (0.62 + 0.4 * fract(Math.sin(h.s0 * 12.9898 + h.y0 * 78.233) * 43758.5453)); // (no two stone frames weathered alike)
        if (f.frame && framed(h)) { holes++; continue; }
        if (f.surround !== false) surround(k, dressed, { lintel: 0.28, band: 0.14, proj: 0.035 });
        else if (LOD < 2) {
          // terracotta shafts: no applied surround, but every window keeps a projecting sill (a light top catching the sky
          // over a dark drip shadow) so the window reads as a hole at 100 m+, not a flat stripe
          k.box(f.trim ?? WM, dressed.s0 - 0.06, dressed.s1 + 0.06, h.y0 - 0.1, h.y0, 0, 0.09, HIGH ? ['back', 'top', 'left', 'right'] : ['back'], 1.0, 0.35);
        }
        holes++;
      }
      if (f.frame) { stoneFrame(k, mainHoles.filter(framed), f.frame, WM, spec.reveal, LOD, f.kind === 'paired'); k.resetState(); }
      for (const b of orielBays) {
        const od = spec.orielDepth ?? 0.55, o0 = edges[b] + 0.25, o1 = edges[b + 1] - 0.25, base = k.f;
        // sides (solid, in the oriel's material), then shift the frame out by od for the front and its openings
        k.grime = 0.85;
        if (cant) for (const e of [0, 1]) { // slanted sides, each with its narrow window
          const [sa, da, sb, db] = e ? [o1 - cant, od, o1, 0] : [o0, 0, o0 + cant, od], lc = Math.hypot(sb - sa, db - da), ts = (sb - sa) / lc, td = (db - da) / lc, tx = base.tx * ts + base.nx * td, tz = base.tz * ts + base.nz * td, c = lc / 2, w = Math.min(0.62, lc - 0.4);
          k.f = { ...base, ox: base.ox + base.tx * sa + base.nx * da, oz: base.oz + base.tz * sa + base.nz * da, tx, tz, nx: -tz, nz: tx };
          const h: Hole = { s0: c - w / 2, s1: c + w / 2, y0: sill, y1: head, arch: false }; wallWithHoles(k, WM, 0, lc, y0, y1, LOD === 2 ? [] : [h]); k.grime = 0.9; opening(k, h, 0.16, WM, { lit: false, seed: rand(), blind: 0.2, ac: false, streak: 0 }, y0); k.f = base; k.grime = 0.85;
        } else {
        k.poly(WM, [[o0, y0, 0], [o0, y0, od], [o0, y1, od], [o0, y1, 0]], [-1, 0, 0]);
        k.poly(WM, [[o1, y0, od], [o1, y0, 0], [o1, y1, 0], [o1, y1, od]], [1, 0, 0]);
        }
        const prevO = fi > 0 && spec.floors[fi - 1].oriel, nextO = fi + 1 < spec.floors.length && spec.floors[fi + 1].oriel;
        if (!prevO) k.poly(WM, [[o0, y0, 0], [o1, y0, 0], [o1 - cant, y0, od], [o0 + cant, y0, od]], [0, -1, 0], 0.3); // soffit, in shadow
        if (!nextO) { k.poly(WM, [[o0 + cant, y1, od], [o1 - cant, y1, od], [o1, y1, 0], [o0, y1, 0]], [0, 1, 0], 0.7); }
        k.f = { ...base, ox: base.ox + base.nx * od, oz: base.oz + base.nz * od };
        const oh = hs.filter((h) => h.s0 >= edges[b] && h.s1 <= edges[b + 1]);
        wallWithHoles(k, WM, o0 + cant, o1 - cant, y0, y1, LOD === 2 ? [] : oh); belt(o0 + cant, o1 - cant); if (f.courseAbove && cant) { k.grime = 0.85; k.box(f.trim ?? WM, o0 + cant - 0.05, o1 - cant + 0.05, y1 - Math.min(0.3, f.courseAbove), y1, 0, 0.1, ['back'], 0.95, 0.4); }
        for (const h of oh) { k.grime = 0.9; opening(k, h, spec.reveal, WM, dress(hs.indexOf(h)), y0); holes++; }
        k.f = base;
      }
      if (f.giant) {
        const T = f.trim ?? WM, dg = LOD === 2 ? 0.03 : -spec.reveal + 0.02; hs.forEach((h) => giantSash(k, h.s0, h.s1, h.y0, h.y1, dg, LOD));
        const pw = Math.min(1.7, (edges[1] - edges[0]) - (hs[0].s1 - hs[0].s0) - 0.7); edges.forEach((e, i) => giantPier(k, i === 0 ? Math.max(pw / 2, e) : i === n ? Math.min(L - pw / 2, e) : e, pw, y0, y1 - (f.courseAbove ?? 0), T, faceLod));
      }
      // carved stone panels between the bays (terracotta-like relief blocks)
      if (f.panels && LOD === 0) for (let i = 1; i < edges.length - 1; i++) {
        k.grime = 0.8; k.box('stone', edges[i] - 0.26, edges[i] + 0.26, sill + 0.15, head - 0.25, 0, 0.05, ['back'], 0.85, 0.6);
        k.box('stone', edges[i] - 0.18, edges[i] + 0.18, sill + 0.35, head - 0.45, 0.05, 0.075, ['back']);
      }
      if (f.balcony === 'long') balconet(k, 0.4, L - 0.4, y0 + 0.05, f.trim ?? WM, LOD);
      else if (f.balcony) for (const h of f.kind === 'paired' ? hs.filter((_, i) => i % 2 === 0).map((h, i) => ({ s0: h.s0, s1: hs[i * 2 + 1].s1 })) : hs) balconet(k, h.s0, h.s1, sill - 0.05, f.trim ?? WM, LOD);
      // string course above this floor (stone), wrapping the corner by its projection
      if (f.courseAbove) {
        const ch = f.courseAbove, ext0 = face.hipA ? 0.08 : 0, ext1 = face.hipB ? 0.08 : 0;
        k.grime = 0.85; k.box(f.trim ?? 'stone', -ext0, L + ext1, y1 - ch, y1, 0, ch > 0.3 ? 0.16 : 0.08, ['back'], 0.95, 0.3);
        // baked occlusion under the course (reads under overcast, no sun needed): a soft dark band on the wall below,
        // on the piers only so it never films glass
        if (LOD < 2) {
          const yb = y1 - ch, hb = Math.min(0.55, Math.max(0.15, yb - (head + 0.05)));
          const gaps: [number, number][] = []; let s0 = 0;
          for (const h of [...hs].sort((p, q) => p.s0 - q.s0)) { if (h.s0 - 0.2 > s0 + 0.05) gaps.push([s0, h.s0 - 0.2]); s0 = Math.max(s0, h.s1 + 0.2); }
          if (L > s0 + 0.05) gaps.push([s0, L]);
          for (const [g0, g1] of gaps) { k.rgb = [0.9, 60, (g0 * 0.13) % 1]; k.uvMap = (s2, y) => [(s2 - g0) / (g1 - g0), (yb - y) / hb]; k.wall('streak', g0, g1, yb - hb, yb, 0.004); }
          k.rgb = null; k.uvMap = null;
        }
      }
    }
    HIGH = false; LOD = faceLod;
    // rain wash under the cornice: a broad soot band down the top floor
    // (on the piers between the top floor's openings only: a decal over a hole would film the glass)
    {
      const gaps: [number, number][] = []; let s0 = 0;
      for (const h of [...topHoles].sort((p, q) => p.s0 - q.s0)) { if (h.s0 - 0.2 > s0 + 0.05) gaps.push([s0, h.s0 - 0.2]); s0 = Math.max(s0, h.s1 + 0.2); }
      if (L > s0 + 0.05) gaps.push([s0, L]);
      for (const [g0, g1] of LOD < 2 ? gaps : []) { k.rgb = [0.75 * (spec.wash ?? 1), g1 - g0, (g0 * 0.37) % 1]; k.uvMap = (s2, y) => [(s2 - g0) / (g1 - g0), (floorsTop - y) / 2.2]; k.wall('streak', g0, g1, floorsTop - 2.2, floorsTop, 0.004); }
      k.rgb = null; k.uvMap = null;
    }
    // long soot runs down the piers from the cornice to the shop fascia (bay edges: the piers clear of openings)
    for (let i = 0; i < edges.length && LOD < 2; i++) {
      const c = edges[i], w0 = c - (i === 0 ? 0.35 : 0.5), w1 = c + (i === edges.length - 1 ? 0.35 : 0.5), yTop = floorsTop - 0.05, yBot = spec.floors[0].h + 0.3, Ls = yTop - yBot;
      k.rgb = [0.85 * (spec.wash ?? 1), w1 - w0, (i * 0.31) % 1]; k.uvMap = (s2, yy) => [(s2 - w0) / (w1 - w0), (yTop - yy) / Ls];
      k.wall('streak', w0, w1, yBot, yTop, 0.005); k.rgb = null; k.uvMap = null;
    }
    // cornice
    CROWN_Y = (spec.base ?? 0) + (spec.lift ?? 0) + floorsTop;
    if (spec.crown === 'bracket') { const t0 = k.tint; if (spec.cornice.paint) k.tint = { ...t0, paint: spec.cornice.paint }; bracketCornice(k, L, floorsTop, spec.cornice.h, spec.cornice.proj, edges.map((e, i) => (i === 0 ? 0.3 : i === n ? L - 0.3 : e))); k.tint = t0; }
    else if (spec.crown === 'parapet') strippedParapet(k, L, floorsTop, spec.cornice.h, WALL);
    else if (spec.cornice.deep) deepCornice(k, L, floorsTop, spec.cornice.h, spec.cornice.proj, miter(spec, face, -1), miter(spec, face, 1), spec.cornice.cap ?? 'stone', spec.cornice.deep, LOD);
    else cornice(k, 0, L, floorsTop, spec.cornice.h, spec.cornice.proj, face.hipA ? spec.cornice.proj : 0, face.hipB ? spec.cornice.proj : 0, spec.cornice);
    // mansard: a sloped slate band from the cornice back by `inset`, hipped at street corners
    if (spec.mansard) {
      const { h: mh, inset } = spec.mansard, yt = yc + mh;
      const a0: [number, number, number] = [0, yc, 0], a1: [number, number, number] = [L, yc, 0];
      const b0: [number, number, number] = [face.hipA ? inset : 0, yt, -inset], b1: [number, number, number] = [face.hipB ? L - inset : L, yt, -inset];
      k.grime = 0.85; k.strip('slate', [a0, a1], [b0, b1]);
      if (spec.mansard.dormers) for (const c of centers) dormer(k, c, yc + 0.15, 1.45, 1.3, 2.3);
      // metal crest at the top edge
      k.grime = 0.8; k.box('iron', b0[0], b1[0], yt, yt + 0.12, -inset - 0.05, -inset + 0.05, []);
    }
    // vertical piers on the bay lines (Flatiron: terracotta piers run the height of the shaft)
    for (const P of spec.piers ? [spec.piers].flat() : []) {
      let ya = 0, yb = 0; spec.floors.forEach((f, i) => { if (i < P.fromFloor) ya += f.h; if (i <= P.toFloor) yb += f.h; }); if (P.order) yb -= spec.floors[P.toFloor].courseAbove ?? 0;
      for (let i = 0; i < edges.length; i++) { if (i % (P.every ?? 1) && i < edges.length - 1) continue;
        const ob = (face.oriels ?? []).some((b) => b === i || b === i - 1), c = P.order ? Math.min(L - P.w / 2, Math.max(P.w / 2, edges[i])) : edges[i]; // an oriel beside: the pier stands proud of the oriel side
        k.grime = 0.85; k.box(P.mat, c - P.w / 2, c + P.w / 2, ya, yb, 0, P.proj + (ob ? 0.15 : 0), ['back'], 0.9, 0.7);
        if (P.order && LOD < 2) { k.grime = 0.9; k.box(P.mat, c - P.w / 2 - 0.1, c + P.w / 2 + 0.1, yb - 0.55, yb, 0, P.proj + 0.12, ['back'], 1, 0.6); k.box(P.mat, c - P.w / 2 - 0.05, c + P.w / 2 + 0.05, yb - 0.8, yb - 0.7, 0, P.proj + 0.05, ['back'], 1, 0.6); k.box(P.mat, c - P.w / 2 - 0.08, c + P.w / 2 + 0.08, ya, ya + 0.45, 0, P.proj + 0.08, ['back', 'bottom'], 1, 0.7); }
      }
    }
    // projecting blade signs above the fascia (1973 density) (signs atlas row 2), iron bracket on top
    if (LOD < 2 && spec.floors[0].kind === 'shop' && !face.foot) {
      const sh = spec.floors[0].h, fIdx = spec.faces.indexOf(face), liveB = opts.bays?.(fIdx) ?? null, kindsB = bayKinds(spec, fIdx, liveB), eS = shopEdges(face, L), under = (i: number) => Math.max(0, Math.min(kindsB.length - 1, eS.findIndex((v) => v > edges[i] + 0.3) - 1)); // the shop the sign hangs over: the shops' bays are not the bays of the storeys above
      // even piers carry the tall blade; the odd piers the painted signs skip get a shorter one (more projecting signs,
      // per the DOCUMERICA reference), its top lower so neighbours don't read as one row
      for (let i = 1; i < edges.length - 1; i++) {
        const odd = i % 2 === 1;
        if (spec.blades ? !spec.blades.length || i !== 1 + (spec.phase ?? 0) % Math.max(1, edges.length - 2) : odd && (i + fIdx) % 3 !== 2) continue;
        const t = spec.blades ? spec.blades[0] : BLADE_BY_KIND[kindsB[under(i)]]; if (t === undefined || !once(`b${t}`)) continue;
        const c = edges[i], y0b = sh + 0.35, y1b = sh + (odd ? 1.85 : 2.75), d0 = 0.18, d1 = odd ? 0.72 : 1.05; // the short blade keeps the atlas tile's aspect
        k.grime = 0.85; k.box('shopfront', c - 0.05, c + 0.05, y0b, y1b, d0, d1, ['back']);
        // a plastic box with tubes in it, lit as long as its shop: red 2 + the bay's seed, blue 1 a shop that closes late (nodes.ts, the plain atlas)
        k.rgb = [2 + 0.98 * baySeed(under(i), saltOf(spec.id, fIdx), kindsB), liveB?.[under(i)]?.unit ? 2 + roomCloses(kindsB[under(i)] ?? 0) / 10000 : 1, LATE_KINDS.has(kindsB[under(i)] ?? 0) ? 1 : 0]; // (green 2 and more: a live room is under it; the sign goes out when that closes, at (green - 2) x 10000 minutes)
        // +s face: seen from +s, +d runs to the viewer's left, so u runs with (d1 - d) to keep the letters unmirrored
        k.uvMap = (_s, y, d) => [t / 8 + ((d1 - d) / (d1 - d0)) * 0.125, 0.25 + ((y - y0b) / (y1b - y0b)) * 0.25];
        k.poly('signs', [[c + 0.052, y0b, d1], [c + 0.052, y0b, d0], [c + 0.052, y1b, d0], [c + 0.052, y1b, d1]], [1, 0, 0]);
        k.uvMap = (_s, y, d) => [t / 8 + ((d - d0) / (d1 - d0)) * 0.125, 0.25 + ((y - y0b) / (y1b - y0b)) * 0.25];
        k.poly('signs', [[c - 0.052, y0b, d0], [c - 0.052, y0b, d1], [c - 0.052, y1b, d1], [c - 0.052, y1b, d0]], [-1, 0, 0]);
        k.rgb = null; k.uvMap = null;
        k.grime = 0.7; k.bar('iron', [c, y1b + 0.05, 0.0], [c, y1b + 0.05, d1 + 0.05], 0.04); k.bar('iron', [c, y1b - 0.6, 0.0], [c, y1b + 0.05, d1 * 0.7], 0.025);
      }
    }
    // signs painted straight onto the brick between the windows of the first two storeys, on the piers the blades skip
    // (the stacked wall signs of the 1973 street: signs atlas row 2 read flat, faded by the 'signs' material's grime)
    if (LOD < 2 && spec.floors[0].kind === 'shop' && !spec.blades && !face.foot) {
      const sh = spec.floors[0].h, fIdx = spec.faces.indexOf(face);
      for (let i = 1; i < edges.length - 1; i += 2) {
        if ((i + fIdx) % 3 === 2) continue;
        const t = bladeTile(spec, fIdx, i - 1); if (t === undefined || !once(`b${t}`)) continue;
        const c = edges[i], w = 0.62, y0p = sh + 0.45, y1p = sh + 3.2;
        k.grime = 0.75; k.rgb = null; k.uvMap = (s2, y) => [t / 8 + ((s2 - (c - w / 2)) / w) * 0.125, 0.25 + ((y - y0p) / (y1p - y0p)) * 0.25];
        k.wall('signs', c - w / 2, c + w / 2, y0p, y1p, 0.012); k.uvMap = null;
      }
    }
    // rooftop billboard (iron frame, the board facing the street)
    if (spec.billboard && spec.billboard.face === spec.faces.indexOf(face) && LOD < 2) {
      const { s: bs, w: bw2 } = spec.billboard, yb = spec.roofH, bh = bw2 / 4, dB = -3.2;
      k.grime = 0.8;
      for (let x = bs - bw2 / 2 + 0.4; x <= bs + bw2 / 2 - 0.3; x += bw2 / 4) { k.bar('iron', [x, yb, dB], [x, yb + 1.4 + bh, dB], 0.08); k.bar('iron', [x, yb, dB - 1.6], [x, yb + 1.4 + bh * 0.7, dB - 0.05], 0.06); }
      k.bar('iron', [bs - bw2 / 2, yb + 1.3, dB - 0.05], [bs + bw2 / 2, yb + 1.3, dB - 0.05], 0.06);
      k.box('shopfront', bs - bw2 / 2 - 0.1, bs + bw2 / 2 + 0.1, yb + 1.35, yb + 1.45 + bh + 0.1, dB - 0.08, dB, ['front']);
      k.rgb = [1, 1, 1]; k.uvMap = (s2, y) => [(s2 - (bs - bw2 / 2)) / bw2, 0.75 + ((y - (yb + 1.4)) / bh) * 0.25];
      k.wall('signs', bs - bw2 / 2, bs + bw2 / 2, yb + 1.4, yb + 1.4 + bh, 0.005 + dB); k.rgb = null; k.uvMap = null;
      // a gooseneck lamp row for the night
      for (let x = bs - bw2 / 2 + 1; x < bs + bw2 / 2; x += bw2 / 4) k.bar('iron', [x, yb + 1.45 + bh, dB], [x, yb + 1.45 + bh + 0.3, dB + 0.6], 0.03);
    }
    // fire escape
    if (face.fireEscape) {
      const levels = escapeLevels(spec, face), { fall = 0, span = 1 } = face.fireEscape;
      if (LOD < 2) { for (const b of face.fireEscape.bays) if (b + span <= centers.length) fireEscape(k, ...escapeSpan((centers[b] + centers[b + span - 1]) / 2, bw * (span - 0.05), L), levels, spec.floors[0].h, LOD === 1, fall); }
      else for (const b of face.fireEscape.bays) if (b + span <= centers.length) fireEscapeLow(k, ...escapeSpan((centers[b] + centers[b + span - 1]) / 2, bw * (span - 0.05), L), levels, spec.floors[0].h, fall);
    }
  }
  k.heightGrime = null;
  (spec.lots ?? []).forEach((w, n) => { k.f = frameFor({ a: w.a, b: w.b, kind: 'party' }, oy).fr; lotWall(k, spec, w, n); }); k.resetState();
  LOD = lod0;
  // flat roof (tar) inside the mansard
  if (spec.mansard && !spec.mansard.open) {
    const [x0, x1, z0, z1] = spec.bbox, ins = spec.mansard.inset, yt = oy + yc + spec.mansard.h;
    const streetN = spec.faces.some((f) => f.kind === 'street' && f.a[1] === f.b[1] && f.a[1] === z0);
    const streetE = spec.faces.some((f) => f.kind === 'street' && f.a[0] === f.b[0] && f.a[0] === x1);
    const X0 = x0, X1 = streetE ? x1 - ins : x1, Z0 = streetN ? z0 + ins : z0, Z1 = z1;
    for (const m of (opts.shadowProxy ? ['roof', 'shadow'] : ['roof']) as MatKey[]) { k.grime = 0.8; k.worldPoly(m, [[X0, yt, Z1], [X1, yt, Z1], [X1, yt, Z0], [X0, yt, Z0]], [0, 1, 0]); }
  }
  // the shadow stand-in (the loader casts from this, not from the detailed walls): every wall one quad half a metre in, behind the deepest lit
  // surface, so a front never shades its own glass; the cornice as one slab at its true projection, the mansard, the flat roof, the bare side
  // walls. A bay with a live room behind clear glass stays open under the shop's head, so the sun still gets in. 'shadowiron' has the fire
  // escapes. 'faces' buildings (the rows) list street fronts only: their backs and roofs are engine's shell, which goes on casting.
  const D = -0.5;
  for (const face of opts.shadowProxy ? spec.faces : []) {
    const { fr, L } = frameFor(face, oy); k.f = fr; const party = face.kind === 'party', e = party || L < 1 ? 0 : 0.06;
    const top = party ? spec.roofH : yc;
    const shop = spec.floors[0].kind === 'shop' && face.kind === 'street', live = shop && (opts.clearGlass ?? true) ? opts.bays?.(spec.faces.indexOf(face)) : null, eS = live ? shopEdges(face, L) : [];
    const open = (live ?? []).flatMap((b, i) => (b?.unit && i + 1 < eS.length ? [[eS[i] + 0.15, eS[i + 1] - 0.15]] : [])), hS = open.length ? spec.floors[0].h - 1 : 0, foot = party ? (face.from ?? 0) : -0.5, d = party ? -0.05 : D;
    k.grime = 1; k.wall('shadow', e, L - e, open.length ? hS : foot, top, d);
    if (open.length) { let s = e; for (const [o0, o1] of open) { k.wall('shadow', s, o0, foot, hS, d); s = o1; } k.wall('shadow', s, L - e, foot, hS, d); }
    if (party) continue;
    if (spec.cornice.proj >= 0.25) k.box('shadow', 0, L, floorsTop + spec.cornice.h * 0.5, yc, D, spec.cornice.proj, ['left', 'right', 'back']); // (a coping a hand deep throws no shadow one sees; it was three quarters of a loft's casters)
    if (spec.mansard) k.strip('shadow', [[0, yc, 0], [L, yc, 0]], [[face.hipA ? spec.mansard.inset : 0, yc + spec.mansard.h, -spec.mansard.inset], [face.hipB ? L - spec.mansard.inset : L, yc + spec.mansard.h, -spec.mansard.inset]]);
    if (face.fireEscape) {
      const margin = face.margin ?? 0.8, span = L - margin - (face.marginB ?? margin), n = Math.max(1, Math.round(span / (face.bay ?? 3.7))), bw = span / n, levels: number[] = []; let yy = 0;
      spec.floors.forEach((f, i) => { if (i >= face.fireEscape!.fromFloor) levels.push(yy); yy += f.h; });
      for (const b of face.fireEscape.bays) if (b + (face.fireEscape.span ?? 1) <= n) fireEscapeShadow(k, ...escapeSpan(margin + (b + (face.fireEscape.span ?? 1) / 2) * bw, bw * ((face.fireEscape.span ?? 1) - 0.05), L), levels, face.fireEscape.fall ?? 0);
    }
  }
  if (opts.shadowProxy) lotShadow(k, spec, oy);
  if (spec.roof) {
    const yt = oy + yc, r = spec.roof;
    for (const m of (opts.shadowProxy ? ['roof', 'shadow'] : ['roof']) as MatKey[]) { k.grime = 0.8; k.worldPoly(m, r.map(([x, z]) => [x, yt, z] as [number, number, number]), [0, 1, 0]); }
  }
  if (spec.onRoof) { k.resetState(); spec.onRoof(k, oy, lod0, !!opts.shadowProxy); k.resetState(); }
  return { kit: k, holes };
}

/** Faces from a footprint ring (world x, z, ordered so that n = (-tz, tx) points outward): nearly collinear runs are
 *  merged; runs shorter than `minStreet` become 'corner' faces (rounded corners, the prow). */
export function facesFromRing(ring: [number, number][], o: { minStreet?: number; bay?: number; margin?: number; mergeDeg?: number; oriels?: (len: number) => number[]; shopBay?: number } = {}): FaceSpec[] {
  const minStreet = o.minStreet ?? 3, cosT = Math.cos(((o.mergeDeg ?? 4) * Math.PI) / 180);
  const pts = ring.slice(); const out: FaceSpec[] = [];
  const dir = (a: [number, number], b: [number, number]) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l]; };
  // start at a corner: the vertex whose incoming and outgoing directions differ most
  let start = 0, worst = 2;
  for (let i = 0; i < pts.length; i++) { const p = pts[(i - 1 + pts.length) % pts.length], c = pts[i], nx = pts[(i + 1) % pts.length]; const d0 = dir(p, c), d1 = dir(c, nx), dt = d0[0] * d1[0] + d0[1] * d1[1]; if (dt < worst) { worst = dt; start = i; } }
  const R = [...pts.slice(start), ...pts.slice(0, start)];
  let a = R[0], prev = R[0], d = dir(R[0], R[1]);
  const flush = (b: [number, number]) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.05) return;
    out.push(L >= minStreet ? { a, b, kind: 'street', bay: o.bay, margin: o.margin, oriels: o.oriels?.(L), ...(o.shopBay ? { shopBay: o.shopBay } : {}) } : { a, b, kind: 'corner' });
  };
  for (let i = 1; i <= R.length; i++) {
    const c = R[i % R.length], nd = dir(prev, c);
    if (nd[0] * d[0] + nd[1] * d[1] < cosT) { flush(prev); a = prev; d = nd; }
    prev = c;
  }
  flush(prev);
  return out;
}

/** Pier centres of a face's shop storey (m from its a end): the one place the build, the sign slots and interiors read them. */
export function shopEdges(face: FaceSpec, L: number): number[] {
  if (face.shopEdges) return face.shopEdges;
  const margin = face.shopMargin ?? face.margin ?? 0.8, n = Math.max(1, Math.round((L - 2 * margin) / (face.shopBay ?? face.bay ?? 3.7)));
  return Array.from({ length: n + 1 }, (_, i) => margin + (i * (L - 2 * margin)) / n);
}

/** What each bay of a shop storey sells (SHOP_KIND_ID): its own shop's, or a made-up one where no shop of
 *  interiors' stands. tools/exteriors/shopnames.ts holds them against the signs. */
const escapeLevels = (spec: BuildingSpec, face: FaceSpec): number[] => { const out: number[] = []; let y = 0; spec.floors.forEach((f, i) => { if (i >= face.fireEscape!.fromFloor) out.push(y); y += f.h; }); return out; };
/** a face's fire escapes, measured as they are drawn */
export function escapesOf(spec: BuildingSpec, face: FaceSpec): EscapeLayout[] {
  if (!face.fireEscape || spec.build) return [];
  const L = Math.hypot(face.b[0] - face.a[0], face.b[1] - face.a[1]), m = face.margin ?? 0.8, span = L - m - (face.marginB ?? m), n = Math.max(1, Math.round(span / (face.bay ?? 3.7))), bw = span / n;
  const { fall = 0, span: wide = 1 } = face.fireEscape; return face.fireEscape.bays.filter((b) => b + wide <= n).map((b) => escapeLayout(...escapeSpan(m + (b + wide / 2) * bw, bw * (wide - 0.05), Math.hypot(face.b[0] - face.a[0], face.b[1] - face.a[1])), escapeLevels(spec, face), spec.floors[0].h, fall));
}
/** what a bay shows where neither a door, interiors' index nor the area says: trades without food (food stands only where it is sold), one or two to a kind of display */
const MADE_UP = FALLBACK_KINDS.includes(24) /* interiors' list, once it has the trades without a street name: wholesale, services, closing, empty */ ? [...new Set(FALLBACK_KINDS)] : [5, 21, 14, 16, 17, 12, 22, 23, 11];
/** the shop nobody named: of those, one whose display this front has shown least, never the neighbor's */
function madeUpKind(q: number, prev: number, had: number[]): number {
  const uses = (id: number) => had.filter((o) => GOODS_CAT[o] === GOODS_CAT[id]).length, j = Math.floor((((Math.sin(q * 12.9898 + 61) * 43758.5453) % 1) + 1) % 1 * MADE_UP.length);
  return [...MADE_UP.slice(j), ...MADE_UP.slice(0, j)].filter((id) => GOODS_CAT[id] !== GOODS_CAT[prev]).sort((x, y) => uses(x) - uses(y))[0];
}
/** the seed that dresses bay i's window: floor(seed * 4), interiors' version of a trade's display, is another one for each of four shops of a kind in a row along a
 *  front, floor(seed * 8) for each of eight */
export const baySeed = (i: number, salt: number, kinds: (number | undefined)[]): number => { const n = kinds.slice(0, i).filter((q) => q === kinds[i]).length; return ((((Math.floor(salt * 4) + n) % 4) * 2 + (Math.floor(n / 4) + Math.floor(salt * 8)) % 2) + 0.02 + 0.96 * ((i * 0.618 + salt) % 1)) / 8; };
export function bayKinds(spec: BuildingSpec, fI: number, live: BayEntry[] | null = null): number[] {
  const face = spec.faces[fI], L = Math.hypot(face.b[0] - face.a[0], face.b[1] - face.a[1]), e = shopEdges(face, L), salt = ((Array.from(`${spec.id}:${fI}`).reduce((hh, c) => (hh * 31 + c.charCodeAt(0)) >>> 0, 7) % 9973) / 9973);
  let prev = 0; const had: number[] = [];
  return Array.from({ length: e.length - 1 }, (_, b) => {
    const known = live?.[b]?.kindId ?? face.doors?.find((d) => d.s >= e[b] && d.s < e[b + 1])?.kindId ?? (kindOfSign(face.dress?.[b]?.trade ?? '') || undefined) ?? face.shopKind ?? (SIGN_KINDS[`${spec.id}:${fI}:${b}`] || SLICE_KIND.get(`${spec.id}:${fI}:${b}`) || (face.shopEdges ? 0 : BAY_KINDS[`${spec.id}:${fI}`]?.[b])) ?? 0;
    prev = face.trade ?? (known || face.dress?.[b]?.kind || kindOfSign(face.dress?.[b]?.trade ?? '') || madeUpKind((b * 0.618 + salt) % 1, prev, had)); had.push(prev); return prev;
  });
}

/** Sign slots for engine's Storefronts inside a hero footprint: one per shop bay, centred on the fascia band, so signs
 *  sit within the bays instead of straddling piers. World x/z of the slot centre, y (world) of its centre, width/height
 *  (m) of the clear fascia between piers, yaw = atan2(nx, nz) of the outward normal, and the face index. */
export function heroSignSlots(spec: BuildingSpec, oy: number) {
  const out: { x: number; y: number; z: number; yaw: number; width: number; height: number; face: number; bay: number }[] = [];
  if (spec.ownSigns) return [{ x: Infinity, y: 0, z: Infinity, yaw: 0, width: 0, height: 0, face: 0, bay: 0 }]; // one slot out of every sign's reach: engine drops signs it can't seat
  const shop = spec.floors[0]; if (shop.kind !== 'shop') return out;
  spec.faces.forEach((face, fi) => {
    if (face.kind !== 'street') return;
    const { fr, L } = frameFor(face, oy), e = shopEdges(face, L);
    for (let i = 0; i + 1 < e.length; i++) {
      const s = (e[i] + e[i + 1]) / 2, bw = e[i + 1] - e[i], d = 0.17;
      if (bw < 2 || face.freight?.includes(i) || face.named?.includes(i) || (face.quiet && e[i + 1] > face.quiet[0] + 0.1 && e[i] < face.quiet[1] - 0.1)) continue; // a stair or freight door, or a front that carries no name
      out.push({ x: fr.ox + fr.tx * s + fr.nx * d, y: oy + shop.h - 0.54, z: fr.oz + fr.tz * s + fr.nz * d, yaw: Math.atan2(fr.nx, fr.nz), width: bw - 0.55 - 0.1, height: 0.8, face: fi, bay: i });
    }
  });
  return out;
}

/** Bay layout per face for interiors (src/interiors/slice.ts keys units and doors by hero id + face index + bay):
 *  pier-centre positions in world x/z, the outward normal, and the shop-storey height. Pure; same formula as the build. */
export function heroBays(spec: BuildingSpec, oy: number) {
  return spec.faces.map((face, fi) => {
    if (face.kind !== 'street') return { face: fi, kind: face.kind, piers: [] as [number, number][], normal: [0, 0] as [number, number], shopH: 0, y: oy };
    const { fr, L } = frameFor(face, oy);
    const piers = shopEdges(face, L).map((s) => { return [+(fr.ox + fr.tx * s).toFixed(3), +(fr.oz + fr.tz * s).toFixed(3)] as [number, number]; });
    return { face: fi, kind: face.kind, piers, normal: [fr.nx, fr.nz] as [number, number], shopH: spec.floors[0].kind === 'shop' ? spec.floors[0].h : 0, y: oy + (spec.base ?? 0) };
  });
}
