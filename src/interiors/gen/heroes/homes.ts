/**
 * Lead homes in apartment towers (content/homes.json): a lobby with the building's character, the fire stair open at the
 * home's floor, a corridor, and a one-bedroom plan fitted to the footprint:
 *   front (facade windows): living room + bedroom   ·   back (along the corridor): foyer, kitchenette, bath.
 * Two buildings use it:
 *   - Delphine Moore, Penn South (1962 ILGWU co-op slab, 7th floor). Grade KEPT: glazed-brick halls, parquet, everything
 *     clean and modest, plants everywhere (portrait: pressing iron on a shelf like a trophy, sewing machine under a cover
 *     she made, framed 1963 union card, her mother's photo, a green notebook, two good dresses and five practical ones).
 *   - Nick Varelas, prewar doorman building at Madison & E 37th (11th floor). Grade PRISTINE: marble lobby with the
 *     doorman's desk (Cas Wojcik), panelled living room, a grand piano nobody plays, Eleni's reading chair, the desk with
 *     the drawer of unpaid bills, the Delacroix 9mm in a velvet case, a balcony door with dead geraniums.
 * References: pass 3 (references/contact/pass3_coop_apartment.jpg, pass3_luxury_apartment.jpg): modest 1956 compact NYC
 * flat (loc_2018728524/-522), panelled living room with a grand piano and a library (loc_2018727227/-228, 2018733682),
 * doorman lobbies (loc_2018732479, 2018727973).
 */
import { M, Pat, type Mat, tint } from '../../kit/materials';
import * as LC from '../../kit/lunchCounter';
import type { Kit } from '../../kit/Kit';
import * as P from '../../kit/props';
import * as DM from '../../kit/domestic';
import * as CV from '../../kit/civic';
import * as DR from '../../kit/dress';
import { rosetteAt } from '../../kit/arch';
import * as G from '../../kit/propsGap';
import { W as WM, rubbed, smokeStain } from '../../kit/wear';
import { kitchenRun, type KitchenStyle } from '../../kit/kitchen';
import { type GenCtx, WALL_T, PARTY, fitRect, bayWindowSpans, floorWindowY } from '../common';
import { coreFacade, stairTower } from '../vertical';
import { towerLayout } from '../../layout';
import { dressCoopLobby, dressPrewarLobby } from './lobbyDress';
import { paperLitter, wornLane } from './pennDress';
import * as SG from '../../kit/soft';

type R4 = [number, number, number, number];
export interface HomePlan { living: R4; bed: R4; foyer: R4; kitchen: R4; bath: R4; dining?: R4; y0: number; H: number; win: { living?: [number, number]; bed?: [number, number]; sill: number; head: number } }
interface HomeSpec {
  floor: number;                         // 0-based floor index of the home
  grand?: boolean;                       // wide pre-war plan: gallery foyer, living room with every facade bay
  label: string;                         // apartment number on the door
  lobby: 'coop1960' | 'prewar';
  finishes: { floor: Mat; wall: Mat; bedWall: Mat; ceiling: Mat; hall: Mat; hallFloor: Mat; diningWall?: Mat; kitchenTable?: Mat };
  dress: (k: Kit, p: HomePlan, c: GenCtx) => void;
  /** v4 art pass (oversight 9 Dec): legible paper (exact-text art ids, src/interiors/artText.ts) and lived-in wear */
  v4?: { calendar: string; fridge: string; mail: string; tv: string; extra?: (k: Kit, p: HomePlan) => void };
  /** narrative 9 Dec: the dining calendar is an old one left up (last December's page, curling), not a current one */
  oldDiningCalendar?: boolean;
  /** the kitchen's own colors, and how much stands about in it */
  kitchen?: Partial<KitchenStyle>;
  /** the resident's name for the NPC slots (resident_<name>); defaults to the v4 calendar's owner */
  resident?: string;
}

// ---------------------------------------------------------------- lived-in extras (art pass, oversight: "Franklin's aunt,
// Floyd's place: dishes, laundry, a TV, magazines, framed photos, window light"). Shared by the flats; each takes the plan
// and keeps to positions the flat's own story dressing leaves free.
const cellIx = (k: Kit, n: string) => k.cells.findIndex((cc) => cc.name === n);
function bathExtras(k: Kit, p: HomePlan, towel: Mat, curtain: Mat) {
  const T = p.bath, y0 = p.y0; k.use(cellIx(k, 'home_bath'));
  k.at(y0, () => {
    G.highTankToilet(k, { x: T[0] + 0.32, z: T[1] + 0.45, yaw: -Math.PI / 2 });
    k.box(T[0] + 0.5, 0.002, T[3] - 1.25, T[0] + 1.3, 0.012, T[3] - 0.82, tint(towel, '#c8a8a0'), { occlude: false });
    k.cyl(T[2] - 0.28, 0, T[3] - 0.3, 0.16, 0.48, tint(M.wood, '#d8c8a8'), 10);
  });
  DM.medicineCabinet(k, { x: T[2] - 0.35, z: T[1] + 0.01, yaw: Math.PI }, y0 + 1.25);
  DM.towelBar(k, T[0] + 0.95, y0 + 1.35, T[1] + 0.01, 0, 1, 0.5, towel);
  DM.showerCurtain(k, T[0] + 0.05, T[0] + 1.65, T[3] - 0.82, y0 + 1.95, curtain);
  for (let q = 0; q < 4; q++) k.cyl(T[0] + 0.25 + q * 0.12, y0 + 0.58, T[3] - 0.12, 0.025 + (q % 2) * 0.01, 0.12 + (q % 2) * 0.06, tint(M.glass, ['#e8c070', '#5a9a7a', '#e8e0d0', '#c86a8a'][q]), 8);
  k.cyl(T[2] - 0.22, y0 + 0.85, T[1] + 0.14, 0.03, 0.1, tint(M.glass, '#c8d8d8'), 8);
  k.cyl(T[0] + 0.12, y0 + 0.75, T[1] + 0.85, 0.055, 0.1, tint(M.paper, '#f4f0e6'), 10);
}
function kitchenExtras(k: Kit, p: HomePlan, cal: string, dishes: Mat, spare = false) {
  const K = p.kitchen, y0 = p.y0; k.use(cellIx(k, 'home_kitchen'));
  const rx = K[2] - K[0] > 5.4 ? K[2] - 4.6 : K[0] + 0.05;   // where the counter run starts (long kitchens start it 4.6 m from the right)
  if (cal) DM.wallCalendar(k, K[0] + 0.02, y0 + 1.55, (K[1] + K[3]) / 2 - 0.3, 1, 0, cal);
  P.wallClock(k, (K[0] + K[2]) / 2, y0 + 2.2, K[1] + 0.02, 0, 1);
  const tight = !k.low && K[2] - K[0] <= 5.4;   // (in a short run the sink and the rack stand there)
  if (!tight) P.tableRadio(k, rx + 0.45, y0 + 0.92, K[3] - 0.3, Math.PI);
  // dishes drying and stacked by the sink, cereal and a coffee can on top of the fridge, the mail
  if (!tight) for (let q = 0; q < 5; q++) k.cyl(rx + 1.15 + (q % 2) * 0.02, y0 + 0.92 + q * 0.018, K[3] - 0.35, 0.11, 0.016, dishes, 14);
  if (!tight) for (let q = 0; q < 3; q++) k.cyl(rx + 1.4 + q * 0.09, y0 + 0.92, K[3] - 0.45, 0.035, 0.1, tint(M.glass, '#d8e0e0'), 8);
  if (!spare || k.low) { const fx = K[2] - 0.83; k.box(fx - 0.12, y0 + 1.6, K[3] - 0.45, fx + 0.06, y0 + 1.88, K[3] - 0.38, tint(M.paper, '#e8c040'), { occlude: false }); k.cyl(fx + 0.17, y0 + 1.6, K[3] - 0.4, 0.06, 0.15, tint(M.paintRed, '#c83a2a'), 10); }
  if (K[3] - K[1] > 3.2 && K[2] - K[0] > 2.4) { const tx = (K[0] + K[2]) / 2, tz = K[1] + (K[3] - K[1] - 0.62) / 2; k.cyl(tx, y0 + 0.76, tz, 0.13, 0.05, tint(M.enamelWhite, '#e8e0d0'), 12, { r1: 0.09 }); for (let q = 0; q < 5; q++) k.cyl(tx - 0.06 + (q % 3) * 0.06, y0 + 0.8 + Math.floor(q / 3) * 0.04, tz - 0.03 + (q % 2) * 0.06, 0.035, 0.05, tint(M.paintRed, ['#c83a2a', '#e8c040', '#d86a2a'][q % 3]), 8); for (let q = 0; q < 3; q++) k.box(tx + 0.18 + q * 0.01, y0 + 0.76 + q * 0.004, tz - 0.12 + q * 0.02, tx + 0.36 + q * 0.01, y0 + 0.763 + q * 0.004, tz + 0.02 + q * 0.02, tint(M.paper, '#f0ece0'), { occlude: false }); }
  // long kitchens: the left of the counter wall becomes a pantry corner: a tall cupboard, open shelves of jars, a radiator,
  // a wall phone, the broom and a pail
  if (K[2] - K[0] > 5.4) {
    const px0 = K[0] + 0.1, wz = K[3];
    k.at(y0, () => {
      G.bb(k, { x: px0 + 0.5, z: wz - 0.3, yaw: 0 }, -0.45, 0, -0.28, 0.45, 2.1, 0.28, tint(M.enamelWhite, '#e4e0d4'), 0.012, { collide: 'cover' });
      k.box(px0 + 0.5 - 0.004, 0.1, wz - 0.585, px0 + 0.5 + 0.004, 2.0, wz - 0.58, tint(M.enamelWhite, '#a8a49a'), { occlude: false });
      for (const dx of [-0.06, 0.06]) k.cyl(px0 + 0.5 + dx, 1.05, wz - 0.6, 0.012, 0.03, M.chrome, 6);
      P.shelves(k, { x: px0 + 1.75, z: wz - 0.15, yaw: 0 }, 1.2, { h: 1.9, d: 0.28, levels: 5, goods: 'jars', mat: tint(M.enamelWhite, '#e8e4d8') });
      P.radiator(k, { x: px0 + 3.0, z: wz - 0.12, yaw: 0 }, 0.8);
      k.tube([px0 + 3.6, 0.2, wz - 0.12], [px0 + 3.62, 1.35, wz - 0.06], 0.012, tint(M.woodDark, '#7a5a3a'), 4); k.box(px0 + 3.55, 0, wz - 0.2, px0 + 3.7, 0.25, wz - 0.06, tint(M.fabricCamel, '#c8b890'), { occlude: false });
      k.cyl(px0 + 3.85, 0, wz - 0.2, 0.15, 0.3, tint(M.steel, '#8a8a82'), 10, { top: false });
      G.wallPayphone(k, { x: px0 + 2.6, z: wz - 0.02, yaw: 0 }, 'kitchen wall phone');   // inside k.at: it sat at lobby height before
    });
  }
  DM.railRound(k, K, y0 + 2.2, tint(M.enamelWhite, '#d8d0bc'));
}
function foyerExtras(k: Kit, p: HomePlan, wood: Mat, seat: Mat, runner: Mat) {
  const F = p.foyer, y0 = p.y0; k.use(cellIx(k, 'home_foyer'));
  k.at(y0, () => {
    DM.hallTree(k, { x: F[2] - 0.02, z: F[3] - 0.85, yaw: Math.PI / 2 }, wood);
    if (F[3] - F[1] > 2.4) DM.telephoneTable(k, { x: F[2] - 0.22, z: F[1] + 0.6, yaw: Math.PI / 2 }, wood, seat);
    k.box(F[0] + 0.3, 0.002, F[1] + 0.3, F[2] - 0.6, 0.012, F[3] - 0.3, runner, { occlude: false });
    for (let q = 0; q < 2; q++) k.bbox(F[2] - 0.75 + q * 0.14, 0.04, F[3] - 0.35, 0.05, 0.04, 0.13, 0, tint(M.vinylBrown, q ? '#2a1a10' : '#3a2a20'), 0.02, { occlude: false });   // shoes by the door
  });
  k.box(F[2] - 0.03, y0 + 1.4, (F[1] + F[3]) / 2 - 0.25, F[2] - 0.01, y0 + 1.85, (F[1] + F[3]) / 2 + 0.1, tint(M.woodDark, '#4a3424'), { occlude: false });
  k.artSlot('photo', F[2] - 0.035, y0 + 1.62, (F[1] + F[3]) / 2 - 0.075, 0.28, 0.38, -1, 0);
  DM.railRound(k, F, y0 + 2.2, tint(M.wood, '#b8a080'));
}
/** Bedroom: a panelled bed in place of the steel one, nightstands with lamps, a chair with clothes over it, the hamper,
 *  curtains, a picture rail and a rosette. `free` says which corner the chair may take. */
function bedroomExtras(k: Kit, p: HomePlan, o: { w: number; wood: Mat; spread: Mat; blanket: Mat; drape: Mat; clothes: Mat; chairZ?: number }) {
  const B = p.bed, y0 = p.y0, bl = Math.min(2.0, B[3] - B[1] - 1.1), cx = (B[0] + B[2]) / 2; k.use(cellIx(k, 'home_bedroom'));
  k.at(y0, () => {
    DM.bed(k, { x: cx, z: B[1] + 0.25, yaw: 0 }, o.w, bl, o.wood, o.spread, { blanket: o.blanket });
    SG.turnDown(k, { x: cx, z: B[1] + 0.25, yaw: 0 }, o.w);   // soft goods: the top sheet folded back, a pillow
    for (const sx of [-1, 1]) { const nx = cx + sx * (o.w / 2 + 0.3); if (nx > B[0] + 0.28 && nx < B[2] - 0.28) { DM.nightstand(k, { x: nx, z: B[1] + 0.45, yaw: Math.PI }, o.wood); SG.doily(k, nx, 0.6, B[1] + 0.45, 0.14); DM.tableLamp(k, nx, 0.6, B[1] + 0.45, tint(M.enamelWhite, '#e8d8c0'), undefined, 0.7); k.box(nx - 0.08, 0.6, B[1] + 0.5, nx + 0.06, 0.63, B[1] + 0.6, tint(M.paper, '#7a3a2a'), { occlude: false }); } }
    const chz = o.chairZ ?? (B[1] + B[3]) / 2 + 0.2;
    P.chair(k, { x: B[2] - 0.42, z: chz, yaw: Math.PI / 2 }, o.wood, tint(o.clothes, '#c8a87a'));
    k.box(B[2] - 0.6, 0.5, chz - 0.2, B[2] - 0.25, 0.92, chz - 0.12, o.clothes, { occlude: false });                         // a cardigan over the back
    k.box(B[2] - 0.62, 0.44, chz - 0.18, B[2] - 0.24, 0.5, chz + 0.18, tint(o.clothes, '#5a6a8a'), { occlude: false });      // folded slacks on the seat
    k.cyl(B[0] + 0.28, 0, B[1] + 0.3, 0.17, 0.52, tint(M.wood, '#c8a870'), 12); k.box(B[0] + 0.16, 0.5, B[1] + 0.24, B[0] + 0.42, 0.6, B[1] + 0.36, tint(o.clothes, '#e8e0d0'), { occlude: false });   // hamper, a shirt spilling
    for (const dx of [-0.07, 0.07]) k.bbox(cx - o.w / 2 - 0.25 + dx, 0.03, B[1] + 1.0, 0.04, 0.03, 0.11, 0, tint(M.fabricRust, '#7a4a3a'), 0.02, { occlude: false });   // slippers
  });
  if (p.win.bed) DM.curtains(k, p.win.bed[0], p.win.bed[1], B[1], 1, p.win.head + 0.12, y0 + 0.05, o.drape);
  DM.railRound(k, B, y0 + 2.2, tint(M.wood, '#b8a080'));
  rosetteAt(k, cx, y0 + p.H, (B[1] + B[3]) / 2, tint(M.plasterCream, '#e8e0d0'), 0.25);
}

/**
 * v4 lived-in pass for the story flats (oversight 9 Dec, precinct standard): legible paper on the fridge, the kitchen
 * calendar, the mail and the TV listings; hand-height scuffs and kitchen yellowing; a ceiling water stain; shoes and a
 * folding shopping cart by the door; a newspaper and an ashtray in the living room; a laundry basket in the bedroom.
 */
function livedInV4(k: Kit, p: HomePlan, o: NonNullable<HomeSpec['v4']>) {
  const { living: L, bed: B, foyer: F, kitchen: K, bath: Ba, y0, H } = p, r = k.wr;
  const cell = (n: string) => k.cells.findIndex((cc) => cc.name === n);
  const STAIN = tint(M.plasterCream, '#a08a5c');
  const wear = (ax: number, az: number, bx: number, bz: number, nx: number, nz: number, n: number, yel = false) => {
    const Ln = Math.hypot(bx - ax, bz - az); if (Ln < 0.6) return; const ux = (bx - ax) / Ln, uz = (bz - az) / Ln;
    for (let q = 0; q < (k.low ? Math.ceil(n / 2) : n); q++) { const s0 = r.range(0.1, Ln - 0.4), s1 = s0 + r.range(0.1, 0.4), y = y0 + r.range(0.75, 1.2); rubbed(k, ax, az, ux, uz, nx, nz, s0, s1, y + r.range(0.02, 0.07) / 2); }
    if (yel) smokeStain(k, ax, az, bx, bz, nx, nz, y0 + Math.max(2.12, H - 1.3), y0 + H - 0.02);   // above the door heads   // cooking and cigarette yellowing, a gradient
  };
  // kitchen: the calendar's legible sheet, a note under a magnet on the fridge, grease-yellowed walls, a ceiling stain
  k.use(cell('home_kitchen'));
  k.artSlot('calendar', K[0] + 0.026, y0 + 1.5, (K[1] + K[3]) / 2 - 0.3, 0.3, 0.44, 1, 0, undefined, undefined, o.calendar);
  wear(K[0], K[3] - 0.05, K[0], K[1] + 0.05, 1, 0, 4, true); wear(K[2], K[1] + 0.05, K[2], K[3] - 0.05, -1, 0, 4, true);
  { const cx = K[0] + (K[2] - K[0]) * 0.7, cz = K[1] + 0.4; k.cyl(cx, y0 + H - 0.003, cz, 0.35, 0.002, STAIN, 14); k.cyl(cx + 0.1, y0 + H - 0.004, cz + 0.05, 0.22, 0.002, tint(M.plasterCream, '#8a7448'), 12); }
  // the fridge note: on the kitchen's z1 wall beside the counter run, at eye height (a magnet holds it)
  { const nx = K[0] + 0.55, nz = K[3] - 0.03; if (k.low) k.artSlot('notice', nx, y0 + 1.45, nz, 0.16, 0.2, 0, -1, undefined, undefined, o.fridge); else k.artSlot('notice', K[2] - 0.8, y0 + 1.22, K[3] - 0.665, 0.13, 0.165, 0, -1, undefined, undefined, o.fridge); }   // (its magnet is in the picture)
  // foyer: shoes by the door, a folding shopping cart, the mail on the floor under the slot, scuffs
  k.use(cell('home_foyer'));
  k.at(y0, () => {
    for (let q = 0; q < (k.low ? 1 : 2); q++) for (const dx of [-0.06, 0.06]) k.bbox(F[0] + 0.35 + q * 0.3 + dx, 0.03, F[1] + 0.3, 0.04, 0.03, 0.12, 0, tint(M.fabricBrown, q ? '#2a2420' : '#5a3a28'), 0.02, { occlude: false });
    const cx = F[2] - 0.35, cz = F[1] + 0.5, WIRE = tint(M.chrome, '#a8a8a0');
    if (!k.low) { for (const [a, b] of [[[cx - 0.18, 0.05, cz - 0.15], [cx - 0.18, 0.95, cz - 0.12]], [[cx + 0.18, 0.05, cz - 0.15], [cx + 0.18, 0.95, cz - 0.12]], [[cx - 0.18, 0.95, cz - 0.12], [cx + 0.18, 0.95, cz - 0.12]]] as [[number, number, number], [number, number, number]][]) k.tube(a, b, 0.008, WIRE, 4);
      for (let y = 0.2; y < 0.75; y += 0.1) k.tube([cx - 0.18, y, cz - 0.15], [cx + 0.18, y, cz - 0.15], 0.004, WIRE, 3); for (const sx of [-0.2, 0.2]) k.cyl(cx + sx, 0, cz, 0.08, 0.02, M.rubber, 10); }
  });
  for (let q = 0; q < 3; q++) k.box(F[0] + 0.5 + q * 0.07, y0 + 0.001 + q * 0.002, F[3] - 0.5 + q * 0.03, F[0] + 0.74 + q * 0.07, y0 + 0.003 + q * 0.002, F[3] - 0.38 + q * 0.03, tint(M.paper, q % 2 ? '#e8e0c8' : '#f4f0e6'), { occlude: false });
  k.artSlot('notice', F[0] + 0.62, y0 + 0.006, F[3] - 0.44, 0.24, 0.12, 0, 0, undefined, undefined, o.mail, { yaw: 0.2 });
  wear(F[0], F[1] + 0.05, F[0], F[3] - 0.05, 1, 0, 3);
  // living: the TV listings and an ashtray on the coffee table / TV top, yesterday's paper by the sofa, scuffs and yellowing
  k.use(cell('home_living'));
  wear(L[0], L[3] - 0.05, L[0], L[1] + 0.05, 1, 0, 6, true); wear(L[2], L[1] + 0.05, L[2], L[3] - 0.05, -1, 0, 5, true);
  paperLitter(k, L[0] + 0.9, y0, (L[1] + L[3]) / 2 + 1.2);
  k.box(L[0] + 1.05, y0 + 0.001, (L[1] + L[3]) / 2 + 0.75, L[0] + 1.21, y0 + 0.006, (L[1] + L[3]) / 2 + 0.98, tint(M.paper, '#e8e0d0'), { occlude: false });
  k.artSlot('notice', L[0] + 1.13, y0 + 0.008, (L[1] + L[3]) / 2 + 0.865, 0.16, 0.23, 0, 0, undefined, undefined, o.tv, { yaw: -0.4 });   // the TV listings dropped by the sofa
  // bedroom: a laundry basket of folded wash at the foot of the bed
  k.use(cell('home_bedroom'));
  k.at(y0, () => { const bx = B[0] + 0.45, bz = B[1] + 0.45; if (!k.low) { k.box(bx - 0.25, 0, bz - 0.17, bx + 0.25, 0.3, bz + 0.17, tint(M.wood, '#c8b080'), { occlude: false, collide: 'cover' }); for (let q = 0; q < 3; q++) k.box(bx - 0.2, 0.3 + q * 0.05, bz - 0.13, bx + 0.2, 0.35 + q * 0.05, bz + 0.13, tint(M.fabricCamel, ['#e8e4d8', '#9ab0c8', '#d8a8a0'][q]), { occlude: false }); } });
  wear(B[0], B[3] - 0.05, B[0], B[1] + 0.05, 1, 0, 3);
  k.use(cell('home_bath')); { const cx = (Ba[0] + Ba[2]) / 2, cz = (Ba[1] + Ba[3]) / 2; k.cyl(cx, y0 + H - 0.003, cz, 0.3, 0.002, STAIN, 14); }
  // v4.1 heavier set-dressing (High only where Low is at its cap): a window air-conditioner, a picture cluster over the
  // sofa, a magazine rack and a footstool; canisters, a percolator and a bread box on the counter; the kitchen table set
  k.use(cell('home_living'));
  if (p.win.living) { const [w0, w1] = p.win.living, ax = (w0 + w1) / 2 + (w1 - w0) * 0.2, sy = p.win.sill; k.box(ax - 0.33, sy, L[1] - 0.25, ax + 0.33, sy + 0.38, L[1] + 0.3, tint(M.enamelCream, '#d8d0bc'), { occlude: false }); k.box(ax - 0.29, sy + 0.05, L[1] + 0.302, ax + 0.29, sy + 0.33, L[1] + 0.31, tint(M.steel, '#8a8a80'), { occlude: false }); for (let y = sy + 0.08; y < sy + 0.31; y += 0.035) k.box(ax - 0.27, y, L[1] + 0.311, ax + 0.27, y + 0.012, L[1] + 0.316, tint(M.steel, '#5a5a52'), { occlude: false }); k.cyl(ax + 0.2, sy + 0.2, L[1] + 0.315, 0.025, 0.02, M.black, 8); }
  if (!k.low) {
    const pz = (L[1] + L[3]) / 2 + 0.3; [[-0.75, 1.55, 0.26, 0.32], [-0.35, 1.7, 0.2, 0.26], [0.05, 1.55, 0.3, 0.24], [0.45, 1.68, 0.22, 0.28]].forEach(([dz, y, w, h], q) => { k.box(L[0] + 0.01, y0 + y - h / 2 - 0.02, pz + dz - w / 2 - 0.02, L[0] + 0.03, y0 + y + h / 2 + 0.02, pz + dz + w / 2 + 0.02, tint(M.woodDark, q % 2 ? '#3a2616' : '#c8a860'), { occlude: false }); k.artSlot('photo', L[0] + 0.032, y0 + y, pz + dz, w, h, 1, 0); });
    k.at(y0, () => {
      const mx = L[0] + 0.35, mz = pz + 1.35; k.box(mx - 0.18, 0, mz - 0.12, mx + 0.18, 0.04, mz + 0.12, tint(M.woodDark, '#5a3a24'), { occlude: false, collide: 'cover' }); for (const sz of [-0.11, 0.11]) k.box(mx - 0.18, 0.04, mz + sz - 0.01, mx + 0.18, 0.38, mz + sz + 0.01, tint(M.woodDark, '#5a3a24'), { occlude: false }); for (let q = 0; q < 4; q++) k.box(mx - 0.15 + q * 0.07, 0.04, mz - 0.08, mx - 0.1 + q * 0.07, 0.34 - (q % 2) * 0.04, mz + 0.08, tint(M.paper, ['#c83a2a', '#e8c040', '#2a5a9a', '#e8e0d0'][q]), { occlude: false });
      k.box(L[0] + 1.2, 0, (L[1] + L[3]) / 2 - 0.8, L[0] + 1.6, 0.36, (L[1] + L[3]) / 2 - 0.45, tint(M.fabricRust, '#8a5a3a'), { occlude: false, collide: 'cover' });   // footstool
    });
  }
  k.use(cell('home_kitchen'));
  k.at(y0, () => {
    const tx = (K[0] + K[2]) / 2, tz = K[1] + (K[3] - K[1] - 0.62) / 2;
    if (K[3] - K[1] > 3.2 && K[2] - K[0] > 2.4) { k.box(tx - 0.42, 0.76, tz + 0.02, tx - 0.12, 0.765, tz + 0.24, tint(M.paper, '#e4dcc4'), { occlude: false }); k.cyl(tx + 0.22, 0.76, tz - 0.15, 0.04, 0.08, tint(M.enamelWhite, '#e8e4d8'), 8); k.cyl(tx + 0.3, 0.76, tz + 0.12, 0.06, 0.07, tint(M.glass, '#d8e0e0'), 10); }
    const rx = K[2] - K[0] > 5.4 ? K[2] - 4.6 : K[0] + 0.05, cz = K[3] - 0.3, room = K[2] - 1.35 - (rx + 1.9);
    if (!k.low && room > 0.5) { k.cyl(rx + 1.95, 0.92, cz, 0.06, 0.22, tint(M.chrome, '#c8c4b8'), 10); k.cyl(rx + 1.95, 1.14, cz, 0.03, 0.04, tint(M.glass, '#a87a4a'), 8); k.box(rx + 2.1, 0.92, cz - 0.15, rx + 2.42, 1.08, cz + 0.12, tint(M.enamelCream, '#c83a2a'), { occlude: false }); }
  });
  o.extra?.(k, p);
}
export function genHomeTower(c: GenCtx, s: HomeSpec) {
  const { k, unit: u } = c;
  const L = towerLayout(u, c.b);
  const x0 = PARTY, zl = L.zs - 0.15, Hl = s.lobby === 'prewar' ? 4.4 : 3.3;
  // ------------------------------------------------ lobby
  const lobby = k.cell('home_lobby', [x0, 0, WALL_T, u.w - PARTY, Hl, zl], 0);
  const coop = s.lobby === 'coop1960';
  coreFacade(c, lobby, { ...L, fh: Hl }, coop ? tint(M.subway, '#c9c2a8') : M.marble, coop ? M.chrome : tint(M.chrome, '#9a8458'), coop ? tint(M.steel, '#8a8a84') : M.woodDark, true);
  k.room(x0, WALL_T, u.w - PARTY, zl, 0, Hl, { floor: coop ? M.terrazzo : M.marble, wall: coop ? tint(M.subway, '#c9c2a8') : M.paneling, ceiling: coop ? M.acoustic : M.ceilingPlaster }, {}, { skip: ['z0', 'z1'] });
  k.wall(L.x0, zl, x0, zl, 0, Hl, coop ? tint(M.subway, '#c9c2a8') : M.marble, 1);
  const lx = (x0 + L.x0) / 2;
  const ex = Math.max(x0 + 0.8, L.x0 - 1.4), doorMat = coop ? tint(M.steel, '#9a9a92') : tint(M.chrome, '#9a8458');
  P.elevatorDoors(k, { x: ex, z: zl - 0.02, yaw: 0 }, 1.0, 2.2, doorMat);
  P.mailboxes(k, { x: x0 + 0.02, z: WALL_T + 1.4, yaw: -Math.PI / 2 }, 6, 4);
  if (coop) {
    // 1962 co-op: terrazzo, glazed tile, a bulletin board of co-op notices, a bench and a rubber plant, globe ceiling lights
    k.box(x0 + 0.02, 1.2, zl - 2.4, x0 + 0.04, 1.9, zl - 1.4, tint(M.wood, '#8a6a44'), { occlude: false });
    k.artSlot('notice', x0 + 0.05, 1.55, zl - 1.9, 0.9, 0.6, 1, 0);
    k.at(0, () => P.bench(k, { x: u.w - PARTY - 0.3, z: WALL_T + 1.0, yaw: -Math.PI / 2 }, 1.6, M.woodLight));
    for (let z = WALL_T + 1.5; z < zl; z += 3) P.globeLight(k, lx, z, Hl, 1.8);
  } else {
    // prewar: marble, panelling, the doorman's desk and stool, a console with a mirror, a brass chandelier
    k.at(0, () => G.bb(k, { x: u.w - PARTY - 0.8, z: WALL_T + 1.8, yaw: Math.PI / 2 }, -0.7, 0, -0.3, 0.7, 1.05, 0.3, M.woodDark, 0.02, { collide: 'cover' }));
    k.slot('doorman', u.w - PARTY - 0.35, 0, WALL_T + 1.8, -Math.PI / 2); // Cas Wojcik: his mood tracks Nick's finances
    k.marker('service', u.w - PARTY - 1.4, 0, WALL_T + 1.8, 'doorman (Cas Wojcik)');
    P.mirror(k, { x: x0 + 0.02, z: (WALL_T + zl) / 2, yaw: -Math.PI / 2 }, 1.1, 1.3, 1.0);
    P.chandelier(k, lx, (WALL_T + zl) / 2, Hl, 2.6);
  }
  k.marker('spawn', u.door.t, 0, WALL_T + 1.2, `${s.label} lobby`);
  // ------------------------------------------------ the fire stair, open at the home's floor
  const f = Math.min(s.floor, L.floors - 1);
  const stairs = stairTower(c, L, lobby, [f]);
  // working elevator (engine Elevators.ts): shaft behind the lobby back wall, cab doors facing the lobby (-z); stops at the
  // lobby and the home floor, with doors on the hall's back wall up there (same wall plane: the hall's back is zl)
  k.elevator('elevator', ex, zl + 0.75, [0, f * L.fh], { w: 1.5, d: 1.4, yaw: 0, labels: ['L', `${f + 1}`], panel: coop ? tint(M.steel, '#8a8a84') : M.paneling });
  const y0 = f * L.fh, H = Math.min(s.grand ? 3.2 : 2.8, L.fh - 0.2);
  // corridor in front of the stair door, running -x
  const cz1 = L.zs - 0.15, cz0 = cz1 - 1.5, dx0 = L.x0 + 0.2;
  const crc = fitRect(c.ring, [dx0 - 1, cz0, L.x1, cz1], [-40, cz0, L.x1, cz1], [], 0.3);
  const cx0 = Math.max(crc[0], (L.x1 - (s.grand ? 19 : 14)));
  const hall = k.cell(`home_hall${f}`, [cx0, y0, cz0, L.x1, y0 + H, cz1], f);
  k.portalRect(stairs[f], hall, dx0, cz1, dx0 + 0.9, cz1, y0, y0 + 2.1);
  // the apartment: from the facade to the corridor, left of the door
  const aw = s.grand ? 15.5 : 8;
  const front = fitRect(c.ring, [cx0, cz0 - 3, Math.min(L.x1, cx0 + aw - 1), cz0], [cx0, WALL_T, Math.min(L.x1, cx0 + aw), cz0], [], 0.25);
  const ax0 = front[0], ax1 = front[2], az0 = Math.max(WALL_T, front[1]), D = cz0 - az0, Wd = ax1 - ax0;
  const doorX = ax1 - 1.1;
  k.floor(cx0, cz0, L.x1, cz1, y0, s.finishes.hallFloor); k.ceiling(cx0, cz0, L.x1, cz1, y0 + H, M.ceilingPlaster);
  k.box(cx0, y0 - 0.25, cz0, L.x1, y0, cz1, M.concrete, { collide: true, faces: 0b000100 });
  k.wall(cx0, cz0, L.x1, cz0, y0, y0 + H, s.finishes.hall, 1, [{ s0: doorX - 0.45 - cx0, s1: doorX + 0.45 - cx0, y0, y1: y0 + 2.05, depth: 0.12 }]);
  k.wall(L.x1, cz1, cx0, cz1, y0, y0 + H, s.finishes.hall, 1, [{ s0: L.x1 - (dx0 + 0.9), s1: L.x1 - dx0, y0, y1: y0 + 2.1, depth: 0 }], { thick: 0.12 });   // (0.2 m thick it stood 5 cm out on the stair's landing: 69 cm between it and the rail, and the player is 70 wide; Teddy never got to dinner by the stairs, M7)
  k.wall(cx0, cz1, cx0, cz0, y0, y0 + H, s.finishes.hall, 1); k.wall(L.x1, cz0, L.x1, cz1, y0, y0 + H, s.finishes.hall, 1);
  for (let x = cx0 + 1.2; x < L.x1; x += 3.5) P.globeLight(k, x, (cz0 + cz1) / 2, y0 + H, 1.4);
  if (ex > cx0 + 0.6 && ex < L.x1 - 0.6) k.at(y0, () => P.elevatorDoors(k, { x: ex, z: cz1 - 0.02, yaw: 0 }, 1.0, 2.2, doorMat));
  k.door(`${u.id}:apt${s.label}`, doorX + 0.45, y0, cz0 + 0.03, 0.9, 2.05, Math.PI, -1, { cellA: hall, cellB: -1, mat: s.lobby === 'prewar' ? M.woodDark : tint(M.paintBrown, '#6a5a48'), key: `key.home.${s.label}` });
  k.box(doorX - 0.08, y0 + 1.55, cz0 + 0.012, doorX + 0.08, y0 + 1.62, cz0 + 0.016, tint(M.chrome, '#b08a4a'), { occlude: false }); // number plate
  k.use(hall);
  // plan: front rooms (living + bed) up to 4.6 m deep, back strip foyer | kitchen | bath
  const zf = az0 + Math.min(4.6, Math.max(3.2, D - 2.4)), lw = Wd * 0.58;
  const living: R4 = [ax0, az0, ax0 + lw, zf], bed: R4 = [ax0 + lw + 0.1, az0, ax1, zf];
  // grand: a gallery-width entrance hall
  // a deep back strip (grand plans) splits: a dining room behind the living room, kitchen and bath behind that
  const split = cz0 - zf > 5.2, zm = split ? zf + 0.1 + Math.min(4.4, (cz0 - zf) * 0.5) : zf;
  const foyer: R4 = [ax1 - (s.grand ? 4.6 : 2.0), zf + 0.1, ax1, cz0], bath: R4 = [ax0, zm + 0.1, ax0 + Math.min(2.2, Wd * 0.3), cz0], kitchen: R4 = [bath[2] + 0.1, zm + 0.1, foyer[0] - 0.1, cz0];
  const dining: R4 | undefined = split ? [ax0, zf + 0.1, foyer[0] - 0.1, zm] : undefined;
  const fin = s.finishes;
  const cellOf = (name: string, r: R4) => k.cell(name, [r[0], y0, r[1], r[2], y0 + H, r[3]], f);
  const cf = cellOf(`home_foyer`, foyer), cl = cellOf('home_living', living), cb = cellOf('home_bedroom', bed), ck = cellOf('home_kitchen', kitchen), cbt = cellOf('home_bath', bath);
  const cd = dining ? cellOf('home_dining', dining) : -1;
  k.portalRect(hall, cf, doorX - 0.45, cz0, doorX + 0.45, cz0, y0, y0 + 2.05);
  // openings: foyer->living (wide arch through the shared z wall), foyer->kitchen (open side), living->bed door, kitchen->bath door
  const arch = { x0: Math.max(foyer[0], living[0]) + 0.2, x1: Math.min(foyer[2], living[2]) - 0.2 };
  const hasArch = arch.x1 - arch.x0 > 0.9;
  // the route into the front rooms when the foyer does not reach the living room: a wide cased opening from the dining
  // room, else a door from the kitchen (both in the shared wall at zf)
  const pass = dining ?? kitchen, pc = dining ? cd : ck;
  const po0 = Math.max(pass[0], living[0]) + 0.3, po1 = Math.min(pass[2], living[2]) - 0.3, ph = dining ? Math.min(1.2, (po1 - po0) / 2) : 0.45, pm = po1 - ph;   // at the foyer end: the sofa owns the middle of that wall
  const passOp = !hasArch && po1 - po0 > 0.9 ? { x0: pm - ph, x1: pm + ph, y1: y0 + (dining ? 2.3 : 2.05) } : null;
  // bath door: in the kitchen's x0 wall near its front end, the same span on both sides
  const bz0 = kitchen[1] + 0.4, bz1 = bz0 + 0.86;
  // foyer side doors (split plans): double doors into the dining room, a door into the kitchen
  const fdD = dining ? [Math.max(dining[1] + 0.4, (dining[1] + dining[3]) / 2 - 0.7), 0] : null; if (fdD) fdD[1] = Math.min(dining![3] - 0.3, fdD[0] + 1.4);
  const fdK = dining ? [kitchen[1] + Math.min(1.0, (kitchen[3] - kitchen[1]) / 2 - 0.45), 0] : null; if (fdK) fdK[1] = fdK[0] + 0.9;
  const bwins = bayWindowSpans(c, living[0], living[2]), bwin = bwins[0], bwin2 = bayWindowSpans(c, bed[0], bed[2])[0];
  const lwins = s.grand ? bwins : bwins.slice(0, 1);
  const [wy0, wy1] = floorWindowY(c, f);
  const sill = Math.max(y0 + 0.35, wy0), head = Math.min(y0 + H - 0.15, wy1);
  // living room
  k.use(cl);
  k.room(...living.slice(0, 2) as [number, number], ...living.slice(2) as [number, number], y0, y0 + H, { floor: fin.floor, wall: fin.wall, ceiling: fin.ceiling },
    { z0: lwins.map((bw) => ({ s0: bw[0] - living[0], s1: bw[1] - living[0], y0: sill, y1: head, depth: 0.3 })), x1: [{ s0: 0.6, s1: 1.5, y0, y1: y0 + 2.05 }], z1: hasArch ? [{ s0: living[2] - arch.x1, s1: living[2] - arch.x0, y0, y1: y0 + 2.2 }] : passOp ? [{ s0: living[2] - passOp.x1, s1: living[2] - passOp.x0, y0, y1: passOp.y1 }] : [] });
  for (const bw of lwins) { k.portalRect(cl, -1, bw[0], living[1], bw[1], living[1], sill, head); k.box(bw[0], sill, living[1] - 0.02, bw[1], head, living[1] - 0.01, M.glass, { glass: true, occlude: false }); }
  if (hasArch) k.portalRect(cf, cl, arch.x0, zf, arch.x1, zf, y0, y0 + 2.2);
  if (passOp) k.portalRect(pc, cl, passOp.x0, zf, passOp.x1, zf, y0, passOp.y1);
  // bedroom
  k.use(cb);
  k.room(bed[0], bed[1], bed[2], bed[3], y0, y0 + H, { floor: fin.floor, wall: fin.bedWall, ceiling: fin.ceiling },
    { z0: bwin2 ? [{ s0: bwin2[0] - bed[0], s1: bwin2[1] - bed[0], y0: sill, y1: head, depth: 0.3 }] : [], x0: [{ s0: bed[3] - bed[1] - 1.5, s1: bed[3] - bed[1] - 0.6, y0, y1: y0 + 2.05 }] });
  if (bwin2) { k.portalRect(cb, -1, bwin2[0], bed[1], bwin2[1], bed[1], sill, head); k.box(bwin2[0], sill, bed[1] - 0.02, bwin2[1], head, bed[1] - 0.01, M.glass, { glass: true, occlude: false }); }
  k.portalRect(cl, cb, living[2], living[1] + 0.6, living[2], living[1] + 1.5, y0, y0 + 2.05);
  k.door(`${u.id}:bedroom`, living[2] + 0.05, y0, living[1] + 0.6, 0.9, 2.05, -Math.PI / 2, -1, { cellA: cl, cellB: cb, mat: fin.floor === M.marble ? M.woodDark : tint(M.paintBrown, '#7a6a58') });
  // foyer, kitchen, bath
  // room() edges: x0 runs -z from r[3]; x1 runs +z from r[1]; z0 runs +x from r[0]; z1 runs -x from r[2]
  const foyerX0 = dining ? [{ s0: foyer[3] - fdD![1], s1: foyer[3] - fdD![0], y0, y1: y0 + 2.2 }, { s0: foyer[3] - fdK![1], s1: foyer[3] - fdK![0], y0, y1: y0 + 2.05 }] : [];
  k.use(cf); k.room(foyer[0], foyer[1], foyer[2], foyer[3], y0, y0 + H, { floor: fin.floor, wall: fin.wall, ceiling: fin.ceiling }, { z1: [{ s0: foyer[2] - (doorX + 0.45), s1: foyer[2] - (doorX - 0.45), y0, y1: y0 + 2.05 }], z0: hasArch ? [{ s0: arch.x0 - foyer[0], s1: arch.x1 - foyer[0], y0, y1: y0 + 2.2 }] : [], x0: foyerX0 }, { skip: dining ? [] : ['x0'] });
  const kDoorX = (kitchen[0] + kitchen[2]) / 2;
  k.use(ck); k.room(kitchen[0], kitchen[1], kitchen[2], kitchen[3], y0, y0 + H, { floor: fin.floor.pat === Pat.LinoPrint ? fin.floor : M.lino, wall: tint(M.enamelWhite, '#e0d8c4'), ceiling: fin.ceiling },
    { x0: [{ s0: kitchen[3] - bz1, s1: kitchen[3] - bz0, y0, y1: y0 + 2.05 }], ...(dining ? { x1: [{ s0: fdK![0] - kitchen[1], s1: fdK![1] - kitchen[1], y0, y1: y0 + 2.05 }], z0: [{ s0: kDoorX - 0.45 - kitchen[0], s1: kDoorX + 0.45 - kitchen[0], y0, y1: y0 + 2.05 }] } : passOp ? { z0: [{ s0: passOp.x0 - kitchen[0], s1: passOp.x1 - kitchen[0], y0, y1: passOp.y1 }] } : {}) },
    { skip: dining ? [] : ['x1'] });
  if (dining) {
    k.portalRect(cf, ck, foyer[0], fdK![0], foyer[0], fdK![1], y0, y0 + 2.05);
    k.door(`${u.id}:kitchen`, foyer[0] - 0.05, y0, fdK![0], 0.9, 2.05, -Math.PI / 2, 1, { cellA: cf, cellB: ck, mat: tint(M.enamelWhite, '#d8d0bc') });
    // the dining room: a cased opening to the living room, double doors to the foyer, a swing door to the kitchen
    k.use(cd); k.room(dining[0], dining[1], dining[2], dining[3], y0, y0 + H, { floor: fin.floor, wall: fin.diningWall ?? fin.wall, ceiling: fin.ceiling },
      { z0: passOp ? [{ s0: passOp.x0 - dining[0], s1: passOp.x1 - dining[0], y0, y1: passOp.y1 }] : [], x1: [{ s0: fdD![0] - dining[1], s1: fdD![1] - dining[1], y0, y1: y0 + 2.2 }], z1: [{ s0: dining[2] - (kDoorX + 0.45), s1: dining[2] - (kDoorX - 0.45), y0, y1: y0 + 2.05 }] }, { trim: true });
    k.portalRect(cf, cd, foyer[0], fdD![0], foyer[0], fdD![1], y0, y0 + 2.2);
    k.portalRect(cd, ck, kDoorX - 0.45, dining[3], kDoorX + 0.45, dining[3], y0, y0 + 2.05);
    k.door(`${u.id}:pantry`, kDoorX - 0.45, y0, dining[3] + 0.05, 0.9, 2.05, 0, 1, { cellA: cd, cellB: ck, mat: tint(M.paintBrown, '#7a6a58') });
  } else k.portalRect(cf, ck, foyer[0], foyer[1], foyer[0], foyer[3], y0, y0 + H);
  k.use(cbt); k.room(bath[0], bath[1], bath[2], bath[3], y0, y0 + H, { floor: M.hexWhite, wall: M.subway, ceiling: fin.ceiling }, { x1: [{ s0: bz0 - bath[1], s1: bz1 - bath[1], y0, y1: y0 + 2.05 }] });
  k.portalRect(ck, cbt, bath[2], bz0, bath[2], bz1, y0, y0 + 2.05);
  k.door(`${u.id}:bath`, bath[2] + 0.05, y0, bz0, 0.86, 2.05, -Math.PI / 2, 1, { cellA: ck, cellB: cbt, mat: tint(M.enamelWhite, '#d8d0bc') });
  // fixtures common to both: kitchen run, bath fixtures, ceiling lights
  // the kitchen run along the corridor wall (kit/kitchen.ts): sink, counter, gas range, refrigerator; wall cabinets; a
  // breakfast table when the room is deep enough. Grand flats get white enamel and chrome, co-op flats mint and maple.
  k.use(ck); k.at(y0, () => {
    const ks: KitchenStyle = s.grand
      ? { front: tint(M.enamelWhite, '#e8e4da'), top: tint(M.formicaCream, '#d8d0bc'), appliance: tint(M.enamelWhite, '#f0ece4'), uppers: tint(M.enamelWhite, '#e8e4da'), grade: 4 }
      : { front: tint(M.enamelWhite, '#b8d0bc'), top: tint(M.formicaCream, '#e0d4b0'), appliance: tint(M.enamelWhite, '#ece6d8'), uppers: { ...tint(M.woodLight, '#b08a5a'), p: 1 }, grade: 3 };
    if (!k.low && s.kitchen) Object.assign(ks, s.kitchen);
    const kf = { x: kitchen[0], z: kitchen[3] - 0.62, yaw: 0 };
    const kw = kitchen[2] - kitchen[0], runX0 = kw > 5.4 ? kw - 4.6 : 0.05;   // v3: long kitchens get a 4.5 m run and a pantry wall, not a 7 m institutional counter
    // the run stops 0.45 m short of the corner: a pedal bin and a broom live in the gap (and the board's corner camera is not inside the fridge)
    { const bx = kitchen[2] - 0.24, bz = kitchen[3] - 0.22; k.cyl(bx, 0, bz, 0.14, 0.42, tint(M.enamelWhite, '#d8d4c8'), 12); k.cyl(bx, 0.42, bz, 0.145, 0.03, tint(M.chrome, '#b8b8b0'), 12);
      k.tube([kitchen[2] - 0.12, 0.02, kitchen[3] - 0.5], [kitchen[2] - 0.06, 1.25, kitchen[3] - 0.08], 0.012, tint(M.wood, '#b08a5a'), 5); k.box(kitchen[2] - 0.2, 0, kitchen[3] - 0.56, kitchen[2] - 0.04, 0.2, kitchen[3] - 0.44, tint(M.fabricCamel, '#c8a860')); }
    kitchenRun(k, kf, runX0, kw - 0.5, ks, (fx) => G.bb(k, { x: kitchen[0] + fx + 0.36, z: kitchen[3] - 0.35, yaw: 0 }, -0.33, 0, -0.32, 0.33, 1.6, 0.32, ks.appliance, 0.06, { collide: 'cover' }));
    if (kitchen[3] - kitchen[1] > 3.2 && kitchen[2] - kitchen[0] > 2.4) {
      const tx = (kitchen[0] + kitchen[2]) / 2, tz = kitchen[1] + (kitchen[3] - kitchen[1] - 0.62) / 2;
      G.dinetteTable(k, { x: tx, z: tz, yaw: 0 }, 0.9, 0.7, s.finishes.kitchenTable ?? (s.grand ? tint(M.formicaCream, '#e8e0cc') : M.formicaTeal));
      G.dinetteChair(k, { x: tx - 0.6, z: tz, yaw: -Math.PI / 2 }, s.grand ? tint(M.vinylBrown, '#8a6a4a') : M.vinylGreen);
      G.dinetteChair(k, { x: tx + 0.6, z: tz, yaw: Math.PI / 2 }, s.grand ? tint(M.vinylBrown, '#8a6a4a') : M.vinylGreen);
    }
  });
  P.globeLight(k, (kitchen[0] + kitchen[2]) / 2, (kitchen[1] + kitchen[3]) / 2, y0 + H, 1.6);
  k.use(cbt); k.at(y0, () => { G.clawfootTub(k, { x: bath[0] + 0.85, z: bath[3] - 0.45, yaw: 0 }); P.sink(k, { x: bath[2] - 0.35, z: bath[1] + 0.3, yaw: Math.PI }); });
  P.globeLight(k, (bath[0] + bath[2]) / 2, (bath[1] + bath[3]) / 2, y0 + H, 1.8);
  k.use(cl); P.globeLight(k, (living[0] + living[2]) / 2, (living[1] + living[3]) / 2, y0 + H, 1.9);
  k.use(cb); P.globeLight(k, (bed[0] + bed[2]) / 2, (bed[1] + bed[3]) / 2, y0 + H, 1.5);
  k.use(cf); P.globeLight(k, (foyer[0] + foyer[2]) / 2, (foyer[1] + foyer[3]) / 2, y0 + H, 1.2);
  k.marker('spawn', (foyer[0] + foyer[2]) / 2, y0, (foyer[1] + foyer[3]) / 2, `home: ${s.label}`);
  if (dining) { k.use(cd); if (s.grand) diningRoom(k, dining, y0, H, fin); else diningAlcove(k, dining, y0, H, !!s.oldDiningCalendar, s.finishes.kitchenTable); }
  const plan: HomePlan = { living, bed, foyer, kitchen, bath, dining, y0, H, win: { living: bwin, bed: bwin2, sill, head } };
  s.dress(k, plan, c);
  if (s.v4) livedInV4(k, plan, s.v4);
  flatWear(k, plan);
  residentSlots(k, plan, s.resident ?? (s.v4 ? s.v4.calendar.replace(/^int\./, '').split('_')[0] : 'tenant'));
  (coop ? dressCoopLobby : dressPrewarLobby)(k, { cell: lobby, x0, x1: u.w - PARTY, zl, H: Hl, door: u.door.t, lift: ex, stair: L.x0 + 0.65 });
  k.use(lobby);
}

/**
 * NPC occupancy (sim 9 Dec): the flat's resident on the sofa in the evening, in bed at night, in the kitchen in the
 * morning, from the scale records the dressing left (sofa and bed footprints), so every flat gets them. Adults only.
 */
/** v4 milestone (9 Dec): the paths a life wears into the floors, foyer to the living room, the kitchen and the bedroom. */
function flatWear(k: Kit, p: HomePlan) {
  const c = (r: R4): [number, number] => [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2];
  const [fx, fz] = c(p.foyer), pv = k.cur;
  for (const [r, cellName] of [[p.living, 'home_living'], [p.kitchen, 'home_kitchen'], [p.bed, 'home_bedroom']] as [R4, string][]) {
    const ci = k.cells.findIndex((cc) => cc.name === cellName); if (ci < 0) continue;
    const [tx, tz] = c(r); k.use(ci);
    // from where the room meets the foyer side to its middle: clipped to the room's own rectangle
    const sx = Math.max(r[0] + 0.3, Math.min(r[2] - 0.3, fx)), sz = Math.max(r[1] + 0.3, Math.min(r[3] - 0.3, fz));
    wornLane(k, sx, sz, tx, tz, 0.6, p.y0);
  }
  k.use(pv);
}

function residentSlots(k: Kit, p: HomePlan, who: string) {
  const role = `resident_${who}`, inR = (r: R4, x: number, z: number) => x > r[0] && x < r[2] && z > r[1] && z < r[3];
  const recs = k.records.filter((q) => q.box[1] > p.y0 - 0.3 && q.box[1] < p.y0 + 0.5);
  const sofa = recs.find((q) => q.type === 'sofa' && inR(p.living, (q.box[0] + q.box[3]) / 2, (q.box[2] + q.box[5]) / 2));
  if (sofa) {
    const [x0, , z0, x1, , z1] = sofa.box, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, alongX = x1 - x0 > z1 - z0;
    const lcx = (p.living[0] + p.living[2]) / 2, lcz = (p.living[1] + p.living[3]) / 2;
    const yaw = alongX ? (lcz > cz ? 0 : Math.PI) : (lcx > cx ? Math.PI / 2 : -Math.PI / 2);   // facing into the room
    k.slot(role, cx, p.y0, cz, yaw, { pose: 'sit', seat: 0.45, hours: ['18:00', '23:00'], tag: 'tv' });   // root on the floor at the sofa
  }
  const bed = recs.find((q) => q.type === 'bed' && inR(p.bed, (q.box[0] + q.box[3]) / 2, (q.box[2] + q.box[5]) / 2));
  if (bed) {
    const [x0, , z0, x1, , z1] = bed.box, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, alongZ = z1 - z0 >= x1 - x0;
    // head at the end nearer the bedroom wall; yaw = head-to-foot
    const yaw = alongZ ? (z0 - p.bed[1] < p.bed[3] - z1 ? 0 : Math.PI) : (x0 - p.bed[0] < p.bed[2] - x1 ? Math.PI / 2 : -Math.PI / 2);
    k.slot(role, cx, bed.box[4] ?? p.y0 + 0.6, cz, yaw, { pose: 'lie', hours: ['23:00', '07:00'] });
  }
  const K = p.kitchen;
  k.slot(role, (K[0] + K[2]) / 2, p.y0, (K[1] + K[3]) / 2, 0, { hours: ['06:30', '09:00'], tag: 'cooking' });
}

/** A formal dining room: table for six under a chandelier, a sideboard with a runner, a china cabinet, a rug, framed pictures. */
function diningRoom(k: Kit, d: R4, y0: number, H: number, fin: HomeSpec['finishes']) {
  const [x0, z0, x1, z1] = d, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, tw = Math.min(2.2, x1 - x0 - 2.6), wood = tint(M.woodDark, '#3a2616');
  k.box(cx - tw / 2 - 0.7, y0 + 0.004, cz - 1.2, cx + tw / 2 + 0.7, y0 + 0.012, cz + 1.2, WM.rug[0], { occlude: false });
  k.at(y0, () => {
    P.table(k, { x: cx, z: cz, yaw: 0 }, tw, 1.0, wood, 0.76, wood);
    for (let q = 0; q < 3; q++) { const x = cx - tw / 2 + 0.35 + q * (tw - 0.7) / 2; P.chair(k, { x, z: cz - 0.75, yaw: 0 }, wood, tint(M.fabricRust, '#6a2a24')); P.chair(k, { x, z: cz + 0.75, yaw: Math.PI }, wood, tint(M.fabricRust, '#6a2a24')); }
    P.chair(k, { x: cx - tw / 2 - 0.45, z: cz, yaw: -Math.PI / 2 }, wood, tint(M.fabricRust, '#6a2a24'));
    // sideboard on the party wall, a runner, candlesticks, a fruit bowl; china cabinet in the corner
    G.bb(k, { x: x0 + 0.3, z: cz, yaw: Math.PI / 2 }, -0.9, 0, -0.25, 0.9, 0.88, 0.25, wood, 0.02, { collide: 'cover' });
    G.bb(k, { x: x0 + 0.3, z: cz, yaw: Math.PI / 2 }, -0.75, 0.88, -0.12, 0.75, 0.885, 0.12, tint(M.paper, '#e8e0cc'), 0.002);
    for (const dz of [-0.6, 0.6]) { k.cyl(x0 + 0.3, 0.885, cz + dz, 0.04, 0.02, M.chrome, 8); k.cyl(x0 + 0.3, 0.905, cz + dz, 0.012, 0.22, tint(M.chrome, '#c8b070'), 6); k.cyl(x0 + 0.3, 1.125, cz + dz, 0.01, 0.12, tint(M.enamelWhite, '#f0ead8'), 6); }
    k.cyl(x0 + 0.3, 0.885, cz, 0.16, 0.08, tint(M.enamelWhite, '#e8e4d8'), 12, { r1: 0.1 });
    G.bb(k, { x: x1 - 0.4, z: z0 + 0.35, yaw: 0 }, -0.5, 0, -0.22, 0.5, 1.95, 0.22, wood, 0.02, { collide: 'cover' });
    G.bb(k, { x: x1 - 0.4, z: z0 + 0.35, yaw: 0 }, -0.42, 0.95, 0.2, 0.42, 1.85, 0.225, M.glass, 0.002);
  });
  k.artSlot('photo', x0 + 0.03, y0 + 1.65, cz, 0.7, 0.5, 1, 0);
  k.artSlot('photo', cx, y0 + 1.6, z1 - 0.03, 0.5, 0.4, 0, -1);
  P.chandelier(k, cx, cz, y0 + H, 2.2);
  void fin;
}

/** the lamp over a dining table that pulls down on its spring: a cream enamel dome with a green rim, a ball to pull it by; it lights the table and little else */
function pullLamp(k: Kit, x: number, z: number, ceil: number, y: number) {
  const f = { x, z, yaw: 0 }, BR = tint(M.chrome, '#9a7a42'), S = k.low ? 12 : 28; LC.lathe(k, f, 0, 0, [[0.055, ceil - 0.05], [0.06, ceil - 0.02], [0.062, ceil]], BR, S); LC.lathe(k, f, 0, 0, [[0.001, ceil - 0.2], [0.03, ceil - 0.19], [0.036, ceil - 0.14], [0.03, ceil - 0.09], [0.012, ceil - 0.075]], BR, 14); k.tube([x, ceil - 0.08, z], [x, ceil - 0.02, z], 0.006, BR, 6); k.tube([x, y + 0.2, z], [x, ceil - 0.19, z], 0.0045, M.black, 6);
  LC.lathe(k, f, 0, 0, [[0.215, y], [0.2, y + 0.05], [0.155, y + 0.115], [0.09, y + 0.155], [0.04, y + 0.17], [0.032, y + 0.2], [0.012, y + 0.215]], tint(M.enamelCream, '#e6dcc0'), S); LC.lathe(k, f, 0, 0, [[0.2165, y - 0.004], [0.218, y + 0.004], [0.2135, y + 0.012]], tint(M.enamelGreen, '#2e5a44'), S, { cap: false }); LC.lathe(k, f, 0, 0, [[0.21, y + 0.002], [0.196, y + 0.047], [0.15, y + 0.11], [0.06, y + 0.15]], tint(M.bulb, '#ffdca4', { e: 0.55 }), S, { inner: true, cap: false });
  LC.lathe(k, f, 0, 0, [[0.001, y + 0.02], [0.022, y + 0.026], [0.032, y + 0.05], [0.026, y + 0.08], [0.014, y + 0.11]], tint(M.bulb, '#fff0cf', { e: 1.7 }), 14); k.tube([x, y - 0.03, z], [x, y + 0.02, z], 0.0025, BR, 5); LC.lathe(k, f, 0, 0, [[0.001, y - 0.05], [0.009, y - 0.045], [0.011, y - 0.038], [0.001, y - 0.028]], BR, 10); k.light(x, y - 0.07, z, [1.0, 0.8, 0.53], 3.4, 'shade', undefined, 3); k.light(x, ceil - 0.55, z, [1.0, 0.68, 0.42], 0.34, 'bulb', undefined, undefined, true); /* what the bright cloth throws back up */ }
/** A maple hutch, 1.2 m wide, its back to the wall at frame z = 0 and the room at -z: drawers and doors below, plates standing on two open shelves above */
function hutch(k: Kit, f: P.Frame, W: Mat) {
  const D = 0.42, bb = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, m: Mat, r = 0.004, o = {}) => G.bb(k, f, x0, y0, z0, x1, y1, z1, m, r, { occlude: false, ...o }), DK = tint(W, '#4e2f1a'), KN = tint(M.chrome, '#a8864a');
  bb(-0.58, 0.07, -D + 0.02, 0.58, 0.84, 0, W, 0.004, { collide: 'cover', occlude: true }); bb(-0.55, 0, -D + 0.05, 0.55, 0.07, 0, DK); bb(-0.6, 0.84, -D, 0.6, 0.87, 0.0, W, 0.008);
  for (const s of [-1, 1]) { const a = s < 0 ? -0.56 : 0.012, b = a + 0.548; bb(a, 0.66, -D + 0.004, b, 0.82, -D + 0.022, W, 0.006); bb(a, 0.1, -D + 0.004, b, 0.64, -D + 0.022, W, 0.006); bb(a + 0.07, 0.17, -D - 0.002, b - 0.07, 0.57, -D + 0.006, tint(W, '#9a683e'), 0.005); for (const [x, y] of [[(a + b) / 2, 0.74], [s < 0 ? b - 0.035 : a + 0.035, 0.42]]) { const [px, pz] = P.toWorld(f, x, -D + 0.004), [qx, qz] = P.toWorld(f, x, -D - 0.022); k.tube([px, y, pz], [qx, y, qz], 0.012, KN, 9); } }
  bb(-0.57, 0.87, -0.012, 0.57, 1.78, 0, tint(W, '#75492a')); for (const s of [-1, 1]) bb(s < 0 ? -0.58 : 0.556, 0.87, -0.26, s < 0 ? -0.556 : 0.58, 1.78, 0, W); bb(-0.6, 1.78, -0.285, 0.6, 1.815, 0, W, 0.01); bb(-0.556, 1.7, -0.262, 0.556, 1.78, -0.246, W, 0.003);
  for (const y of [1.2, 1.49]) { bb(-0.556, y, -0.25, 0.556, y + 0.02, -0.012, W, 0.003); bb(-0.556, y + 0.05, -0.236, 0.556, y + 0.06, -0.228, W, 0.002); }
  // plates on edge behind the rail, leaning back; cups under the shelf; glasses
  const PL = tint(M.porcelain, '#e2ddcc'), BL = tint(M.porcelain, '#3a5a8a'), at = (x: number, y: number, z: number): [number, number, number] => { const [wx, wz] = P.toWorld(f, x, z); return [wx, y, wz]; };
  if (k.low) { for (const y of [1.33, 1.62]) for (let q = 0; q < 4; q++) k.tube(at(-0.4 + q * 0.27, y, -0.09), at(-0.4 + q * 0.27, y + 0.004, -0.075), 0.105, PL, 12); return; }
  for (const [y, r, n] of [[1.22, 0.118, 4], [1.51, 0.098, 5]]) for (let q = 0; q < n; q++) { const x = -0.43 + (q * 0.86) / (n - 1) + (q % 2) * 0.012, disc = (z0: number, z1: number, R: number, m: Mat) => k.tube(at(x, y + 0.002 + r, z0), at(x, y + 0.002 + r, z1), R, m, 26); disc(-0.09, -0.102, r, PL); disc(-0.09, -0.1026, r * 0.9, BL); disc(-0.09, -0.1032, r * 0.865, PL); disc(-0.09, -0.1038, r * 0.62, tint(PL, '#d6d1bf')); }
}

/** A modest dining alcove (co-op flats): a chrome dinette for four, a maple hutch with the good dishes, a calendar, a globe light. */
const alcoveTable = (d: R4): [number, number] => [d[0] + Math.min(1.6, (d[2] - d[0]) * 0.35), (d[1] + d[3]) / 2];
function diningAlcove(k: Kit, d: R4, y0: number, H: number, oldCal = false, cloth: Mat = tint(M.fabricCamel, '#e8e0d0')) {
  const [x0, , , z1] = d, [cx, cz] = alcoveTable(d);
  k.at(y0, () => {
    G.dinetteTable(k, { x: cx, z: cz, yaw: 0 }, 1.0, 0.75, tint(M.formicaCream, '#d8c8a0'));
    { const e = k.low ? 0.008 : 0; SG.tableCloth(k, cx - 0.5 - e, cz - 0.375 - e, cx + 0.5 + e, cz + 0.375 + e, k.low ? 0.764 : 0.76, 0.2, cloth); }   // a cloth over the formica
    for (const [dx, dz, yaw] of [[0, -0.6, Math.PI], [0, 0.6, 0], [-0.75, 0, -Math.PI / 2], [0.75, 0, Math.PI / 2]] as number[][]) (k.low ? G.dinetteChair : P.chromeChair)(k, { x: cx + dx, z: cz + dz, yaw }, tint(M.vinylGreen, '#5a7a5a'));
    hutch(k, { x: x0 + 0.05, z: cz, yaw: -Math.PI / 2 }, tint(M.wood, '#8a5a34', { wear: 0.5 }));
  });
  // a giveaway calendar from the automat (parody brand HOARDER & HART AUTOMAT). oldCal (Delphine, narrative 9 Dec): an
  // old one never taken down, still on December 1973, its lower pages curling up off the wall (her notes are on the
  // Hanyang House calendar in the kitchen)
  if (!oldCal) k.artSlot('calendar', cx, y0 + 1.6, z1 - 0.03, 0.45, 0.68, 0, -1, undefined, 'brand.hoarder_hart');
  else {
    k.artSlot('calendar', cx, y0 + 1.6, z1 - 0.03, 0.45, 0.68, 0, -1, undefined, 'brand.hoarder_hart', 'int.hoarder_hart_calendar_old');
    // the curl (oversight 9 Dec: "reads as a tan block"): the bottom-right corner of the sheets lifts off the wall as a
    // curved triangular flap in the page's own yellowed paper, bending away from a fold line across the corner, with a
    // soft shadow on the page beneath it (darkest under the lifted tip, fading to nothing at the fold)
    const z0 = z1 - 0.03, s = 0.14, n = 5, xr = cx + 0.225, yb = y0 + 1.6 - 0.34;
    const PAPER = [0.96, 0.91, 0.76], SH = [0.34, 0.3, 0.22];   // a shade above the page: the tilt bakes darker
    const flap = { positions: [] as number[], normals: [] as number[], colors: [] as number[], indices: [] as number[] };
    const shadow = { positions: [] as number[], normals: [] as number[], colors: [] as number[], indices: [] as number[] };
    const rowStart: number[] = [];
    for (let a = 0; a <= n; a++) {   // rows from the fold (a = 0) to the tip (a = n); row a has n - a + 1 points
      rowStart.push(flap.positions.length / 3);
      for (let b = 0; b <= n - a; b++) {
        // barycentric over the corner triangle: fold endpoints (xr - s, yb) and (xr, yb + s), tip at (xr, yb)
        const d = a / n, t = n - a > 0 ? b / (n - a) : 0.5;
        const fx = xr - s + s * t, fy = yb + s * t;            // on the fold line
        const x = fx + (xr - fx) * d, y = fy + (yb - fy) * d;  // toward the tip
        const lift = 0.05 * d * d, curlUp = 0.012 * d * d * d;
        const dl = 0.1 * d / s;                                 // d(lift)/d(distance from the fold)
        const nx = -dl * 0.7, ny = dl * 0.7, nz = -1, nl = Math.hypot(nx, ny, nz);
        flap.positions.push(x, y - y0 + curlUp, z0 - 0.003 - lift); flap.normals.push(nx / nl, ny / nl, nz / nl); flap.colors.push(...PAPER.map((c) => c * (1 - 0.12 * d)));
        // the shadow on the page: the flap's footprint pushed a little down and right (the lamp is above), darkest at the tip
        const sk = 0.4 + 0.6 * d;
        shadow.positions.push(x + 0.012 * d, y - y0 - 0.014 * d, z0 - 0.0015); shadow.normals.push(0, 0, -1); shadow.colors.push(...PAPER.map((c, q) => c + (SH[q] - c) * sk * 0.85));
      }
    }
    for (let a = 0; a < n; a++) for (let b = 0; b < n - a; b++) {
      const p0 = rowStart[a] + b, p1 = p0 + 1, q0 = rowStart[a + 1] + b;
      flap.indices.push(p0, p1, q0); shadow.indices.push(p0, p1, q0);   // wound to face the room (-z)
      if (b < n - a - 1) { const q1 = q0 + 1; flap.indices.push(p1, q1, q0); shadow.indices.push(p1, q1, q0); }
    }
    k.rawMesh(shadow, 0, y0, 0, 0, 1, 25 as Mat['pat']);
    k.rawMesh(flap, 0, y0, 0, 0, 1, 25 as Mat['pat']);
  }
  if (cloth.pat === Pat.Oilcloth) { pullLamp(k, cx, cz, y0 + H, y0 + 1.66); k.fillOf(cellIx(k, 'home_dining'), 0.42); } else P.globeLight(k, cx, cz, y0 + H, 1.5);
}

// ---------------------------------------------------------------- Delphine Moore, Penn South 7th floor (kept)
const plantAt = (k: Kit, x: number, z: number, y0: number, tall: boolean) => {
  const r = k.wr; k.cyl(x, y0, z, 0.16, 0.3, WM.terracotta, 10, { r1: 0.2, collide: true });
  const crown = CV.plantCrown(tall ? 'calathea' : 'fern_small', tall ? 1.6 : 1.0);
  if (!k.low && crown) {   // CC0 scanned leaves (alpha cards) on Medium and up; procedural on Low
    k.cyl(x, y0 + 0.28, z, 0.185, 0.015, tint(M.concrete, '#3a2a1c'), 10);
    k.model(crown.key, x, y0 + 0.29, z, r.range(0, Math.PI * 2), crown.s);
    k.record('plant', x - crown.r, y0, z - crown.r, x + crown.r, y0 + 0.29 + crown.h, z + crown.r);
    return;
  }
  k.record('plant', x - 0.4, y0, z - 0.4, x + 0.4, y0 + (tall ? 1.4 : 0.8), z + 0.4);
  const h = tall ? r.range(0.9, 1.3) : r.range(0.35, 0.6);
  for (let q = 0; q < (tall ? 12 : 8); q++) {
    const a = (q / (tall ? 12 : 8)) * Math.PI * 2 + r.range(-0.3, 0.3), L = r.range(0.3, 0.5) * (tall ? 1 : 0.7), y1 = y0 + 0.3 + h * r.range(0.5, 0.8);
    k.tube([x, y0 + 0.3, z], [x + Math.cos(a) * L * 0.45, y1 + L * 0.3, z + Math.sin(a) * L * 0.45], 0.03, WM.leaf, 5);
    k.tube([x + Math.cos(a) * L * 0.45, y1 + L * 0.3, z + Math.sin(a) * L * 0.45], [x + Math.cos(a) * L, y1 - L * 0.05, z + Math.sin(a) * L], 0.022, WM.leaf, 5);
  }
};
export function genDelphine(c: GenCtx) {
  genHomeTower(c, {
    floor: 6, label: '7C', lobby: 'coop1960',
    // butter yellow and white, little on the counter, one good thing: the flame-orange casserole
    kitchen: { life: 'spare', front: tint(M.enamelWhite, '#d8b45e'), uppers: tint(M.enamelWhite, '#e2dccb'), top: tint(M.formicaCream, '#6a6a66') },
    oldDiningCalendar: true,
    v4: { calendar: 'int.delphine_calendar', fridge: 'int.delphine_fridge', mail: 'int.delphine_mail', tv: 'int.carmen_tv' }   /* narrative: one TV GLUED cover serves both flats */,
    finishes: { floor: tint(M.planks, '#8a6a46'), wall: tint(M.plasterCream, '#e2d8bc'), bedWall: tint(M.plasterBlue, '#a8b4b4'), ceiling: M.ceilingPlaster, hall: tint(M.subway, '#d0c8ae'), hallFloor: M.terrazzo },
    dress: (k, p) => {
      const { living: Lr, bed: Br, y0 } = p;
      k.use(k.cells.findIndex((cc) => cc.name === 'home_living'));
      // living: a small sofa, the sewing machine under its cover by the window, the pressing iron on a shelf like a trophy
      k.at(y0, () => {
        P.sofa(k, { x: Lr[0] + 0.5, z: (Lr[1] + Lr[3]) / 2 + 0.3, yaw: -Math.PI / 2 }, Math.min(1.8, Lr[3] - Lr[1] - 1.6), tint(M.fabricOlive, '#7a8058'));   // on the party wall: the back wall carries the dining opening
        if (!p.dining) { G.dinetteTable(k, { x: Lr[0] + 0.9, z: Lr[1] + 1.6, yaw: 0 }, 0.9, 0.7, M.formicaTeal); G.dinetteChair(k, { x: Lr[0] + 0.9, z: Lr[1] + 2.2, yaw: Math.PI }, M.vinylGreen); }
        P.sewingMachine(k, { x: Lr[2] - 1.25, z: Lr[1] + 0.55, yaw: Math.PI });
        if (Lr[2] - Lr[0] > 3.6 && Lr[3] - Lr[1] > 3.4) SG.clothesHorse(k, { x: Lr[2] - 1.2, z: Lr[1] + 1.8, yaw: 0.3 }, 0.9, 1.3);   // the wash drying by the window
      });
      { const cx = Lr[2] - 1.3, cz = Lr[1] + 0.55; k.bbox(cx, y0 + 0.9, cz, 0.24, 0.14, 0.16, 0, tint(M.fabricRust, '#b06a4a'), 0.06, { occlude: false }); k.bbox(cx, y0 + 0.765, cz, 0.28, 0.015, 0.2, 0, tint(M.fabricRust, '#9a5a3a'), 0.01, { occlude: false }); }   // the fitted cover she made, its skirt on the table
      k.box(Lr[0] + 0.02, y0 + 1.5, Lr[1] + 1.0, Lr[0] + 0.3, y0 + 1.53, Lr[1] + 2.2, M.woodDark, { occlude: false });            // shelf
      k.box(Lr[0] + 0.08, y0 + 1.53, Lr[1] + 1.4, Lr[0] + 0.24, y0 + 1.66, Lr[1] + 1.65, tint(M.chrome, '#8a8a84'));             // the pressing iron
      k.marker('prop', Lr[0] + 0.15, y0 + 1.6, Lr[1] + 1.5, 'the pressing iron she kept, like a trophy');
      k.artSlot('photo', Lr[0] + 0.03, y0 + 1.85, Lr[1] + 1.9, 0.22, 0.28, 1, 0);   // framed union card, 1963
      k.artSlot('photo', Lr[0] + 0.03, y0 + 1.85, Lr[1] + 1.3, 0.2, 0.25, 1, 0);    // her mother's photo, Wilmington
      // the green notebook (decoy) on the table: the dining alcove's dinette when there is one (diningAlcove's table spot)
      const D = p.dining, nx = D ? D[0] + Math.min(1.6, (D[2] - D[0]) * 0.35) - 0.1 : Lr[0] + 0.79, nz = D ? (D[1] + D[3]) / 2 - 0.05 : Lr[1] + 1.575;
      if (D) k.use(k.cells.findIndex((cc) => cc.name === 'home_dining'));
      k.box(nx - 0.09, y0 + 0.761, nz - 0.125, nx + 0.09, y0 + 0.775, nz + 0.125, tint(M.fabricOlive, '#3a6a3a'), { occlude: false });
      k.marker('stash', nx, y0 + 0.78, nz, 'green notebook (decoy: she never writes in it)');
      k.use(k.cells.findIndex((cc) => cc.name === 'home_living'));
      k.marker('wait', Lr[0] + 0.5, y0 + 0.44, (Lr[1] + Lr[3]) / 2 + 0.3, 'sofa');
      // plants: a lot of plants (sill, corners, table)
      for (const [px, pz, tall] of [[Lr[0] + 0.35, Lr[1] + 0.35, true], [Lr[2] - 0.35, Lr[3] - 0.35, true], [Lr[0] + 0.35, Lr[3] - 0.4, false], [(Lr[0] + Lr[2]) / 2 - 0.4, Lr[1] + 0.3, false], [(Lr[0] + Lr[2]) / 2 + 0.3, Lr[1] + 0.3, false]] as [number, number, boolean][]) plantAt(k, px, pz, y0, tall);
      k.box(Lr[0] + 0.6, y0 + 0.004, Lr[1] + 2.4, Lr[2] - 0.6, y0 + 0.012, Lr[3] - 1.1, WM.rug[1], { occlude: false });
      // bedroom: bed with a chenille spread, wardrobe (outfit change), dresser, a plant on the sill
      k.use(k.cells.findIndex((cc) => cc.name === 'home_bedroom'));
      k.at(y0, () => P.dresser(k, { x: Br[2] - 0.55, z: Br[3] - 0.3, yaw: Math.PI }, 0.9));
      k.at(y0, () => G.bb(k, { x: Br[0] + 0.35, z: Br[3] - 0.8, yaw: Math.PI / 2 }, -0.5, 0, -0.3, 0.5, 1.9, 0.3, tint(M.wood, '#6a4a30'), 0.02, { collide: 'cover' }));
      k.marker('wardrobe', Br[0] + 0.7, y0, Br[3] - 0.8, 'two good dresses, five practical ones');
      k.marker('bed', (Br[0] + Br[2]) / 2, y0 + 0.55, Br[1] + 1.0, "Delphine's bed (save / sleep)");
      plantAt(k, Br[2] - 0.35, Br[1] + 0.3, y0, false);
      // bath: the string over the tub for drying prints (act 2 dressing hangs prints on it)
      const bt = p.bath; k.use(k.cells.findIndex((cc) => cc.name === 'home_bath'));
      k.tube([bt[0] + 0.1, y0 + 1.9, bt[3] - 0.45], [bt[2] - 0.1, y0 + 1.9, bt[3] - 0.45], 0.003, M.paper, 4);
      k.marker('prop', (bt[0] + bt[2]) / 2, y0 + 1.85, bt[3] - 0.45, 'string over the bath (act 2: prints drying)');
      // ------------------------------------------------ art pass (lived-in): bedroom, bath, kitchen, foyer, then the living room
      bedroomExtras(k, p, { w: 1.35, wood: tint(M.wood, '#8a5a36'), spread: tint(M.fabricCamel, '#e0cfa8'), blanket: tint(M.fabricRust, '#3a6a5a'), drape: tint(M.fabricRust, '#c8a050'), clothes: tint(M.fabricCamel, '#b05a4a') });
      bathExtras(k, p, tint(M.fabricCamel, '#e8c890'), tint(M.paper, '#d8e0e8'));
      kitchenExtras(k, p, '', tint(M.enamelWhite, '#e8e4d8'), true);
      foyerExtras(k, p, tint(M.wood, '#8a5a36'), tint(M.vinylGreen, '#5a7a5a'), tint(M.carpetRed, '#5a3a3a'));
      k.use(cellIx(k, 'home_living'));
      { const zm = (Lr[1] + Lr[3]) / 2, sl = Math.min(1.8, Lr[3] - Lr[1] - 1.6);
        k.at(y0, () => {
          P.consoleTV(k, { x: Lr[2] - 0.45, z: zm + 0.3, yaw: Math.PI / 2 }, false);
          if (p.dining) DM.coffeeTable(k, { x: Lr[0] + 1.35, z: zm + 0.3, yaw: -Math.PI / 2 }, 0.9, 0.45, tint(M.wood, '#7a4c2c'));
          DM.floorLamp(k, Lr[0] + 0.3, zm + 0.3 + sl / 2 + 0.3);
          for (let q = 0; q < 4; q++) k.box(Lr[0] + 0.3, 0.44 + q * 0.05, zm - 0.45 + (q % 2) * 0.02, Lr[0] + 0.62, 0.48 + q * 0.05, zm - 0.12 + (q % 2) * 0.02, tint(M.fabricCamel, ['#e8e0d0', '#8ab0c8', '#e8c8a0', '#f0f0ea'][q]), { occlude: false });   // folded laundry on the sofa
          k.cyl(Lr[0] + 1.05, 0, zm - 0.9, 0.24, 0.3, tint(M.wood, '#c8a870'), 14, { top: false }); k.box(Lr[0] + 0.88, 0.22, zm - 1.05, Lr[0] + 1.22, 0.34, zm - 0.75, tint(M.fabricCamel, '#d8c8e0'), { occlude: false });   // the basket still to fold
          for (let q = 0; q < 4; q++) k.box(Lr[2] - 1.3 + q * 0.03, 0.012 + q * 0.012, zm + 0.1 + q * 0.04, Lr[2] - 1.05 + q * 0.03, 0.022 + q * 0.012, zm + 0.42 + q * 0.04, tint(M.paper, ['#c83a2a', '#e8d870', '#3a3a3a', '#2a6ac8'][q]), { occlude: false });   // magazines by the TV
        });
        k.box(Lr[2] - 0.65, y0 + 0.81, zm + 0.0, Lr[2] - 0.25, y0 + 0.812, zm + 0.6, tint(M.paper, '#f4f0e6'), { occlude: false });   // a doily on the set
        DR.wallFrames(k, { x: Lr[2] - 0.02, z: zm + 0.3, yaw: Math.PI / 2 }, 1.2, y0 + 1.7, 3);
        if (p.win.living) DM.curtains(k, p.win.living[0], p.win.living[1], Lr[1], 1, p.win.head + 0.12, y0 + 0.05, tint(M.fabricRust, '#c8a050'));
        DM.railRound(k, Lr, y0 + 2.2, tint(M.wood, '#b8a080'));
        rosetteAt(k, (Lr[0] + Lr[2]) / 2, y0 + p.H, (Lr[1] + Lr[3]) / 2, tint(M.plasterCream, '#e8e0d0'), 0.28);
      }
    },
  });
}

// ---------------------------------------------------------------- Nick Varelas, Madison & E 37th, 11th floor (pristine)
export function genVarelas(c: GenCtx) {
  genHomeTower(c, {
    floor: 10, label: '11A', lobby: 'prewar', grand: true, resident: 'nick',
    finishes: { floor: tint(M.planks, '#6a4a2a'), wall: M.paneling, bedWall: tint(M.wallpaper, '#8a7a5a'), ceiling: M.ceilingPlaster, hall: tint(M.wallpaper, '#a08a64'), hallFloor: M.carpetRed, diningWall: tint(M.wallpaperGreen, '#56604a') },
    dress: (k, p) => {
      const { living: Lr, bed: Br, y0 } = p;
      k.use(k.cells.findIndex((cc) => cc.name === 'home_living'));
      k.at(y0, () => {
        // the grand piano nobody plays: curved case on three legs, lid closed, a runner and photos on top
        const px = Lr[0] + 1.3, pz = Lr[1] + 1.4;
        const rings = [0, 1].map((q) => { const out: [number, number, number][] = []; for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, rx = 0.75, rz = 0.95 * (Math.sin(a) > 0 ? 1 : 0.55); out.push([px + Math.cos(a) * rx, 0.62 + q * 0.3, pz - Math.sin(a) * rz]); } return out; });
        k.loft(rings, tint(M.black, '#141210'), { capEnd: true });
        for (const [lx, lz] of [[-0.6, -0.4], [0.6, -0.4], [0, 0.8]]) k.cyl(px + lx, 0, pz - lz, 0.04, 0.62, tint(M.black, '#141210'), 8, { r1: 0.05 });
        G.bb(k, { x: px, z: pz + 0.75, yaw: 0 }, -0.4, 0, -0.18, 0.4, 0.5, 0.18, tint(M.black, '#141210'), 0.02); // bench
        k.collider({ c: [px, 0.46, pz], h: [0.75, 0.46, 0.9], yaw: 0, cover: true });
        // Eleni's reading chair with her glasses on a ledger, a lamp table, the sofa, worry beads on every table
        P.armchair(k, { x: Lr[2] - 0.8, z: Lr[1] + 1.2, yaw: Math.PI * 0.85 }, tint(M.fabricRust, '#7a3a2a'));
        P.sofa(k, { x: (Lr[0] + Lr[2]) / 2, z: Lr[3] - 0.55, yaw: 0 }, Math.min(2.2, Lr[2] - Lr[0] - 1.4), tint(M.fabricCamel, '#b89a6a'));
        P.table(k, { x: Lr[2] - 0.6, z: Lr[1] + 2.1, yaw: 0 }, 0.5, 0.5, M.woodDark, 0.6, M.woodDark);
        P.table(k, { x: (Lr[0] + Lr[2]) / 2, z: Lr[3] - 1.6, yaw: 0 }, 1.1, 0.6, M.woodDark, 0.45, M.woodDark);
      });
      k.marker('prop', Lr[0] + 1.3, y0 + 0.92, Lr[1] + 1.4, 'the grand piano nobody plays');
      k.marker('prop', Lr[2] - 0.6, y0 + 0.62, Lr[1] + 2.1, "Eleni's glasses on a ledger");
      k.marker('wait', Lr[2] - 0.8, y0 + 0.47, Lr[1] + 1.2, "Eleni's reading chair");
      for (const [ax, az, nx] of [[Lr[0] + 0.03, Lr[1] + 2.6, 1], [Lr[0] + 0.03, Lr[1] + 3.2, 1], [Lr[2] - 0.03, Lr[3] - 1.4, -1]] as [number, number, number][]) k.artSlot('photo', ax, y0 + 1.6, az, 0.4, 0.3, nx, 0); // Kastoria lake, the first shop, the 1962 banquet
      k.box(Lr[0] + 0.6, y0 + 0.004, Lr[1] + 2.2, Lr[2] - 0.6, y0 + 0.012, Lr[3] - 1.0, WM.rug[0], { occlude: false });
      P.chandelier(k, (Lr[0] + Lr[2]) / 2, (Lr[1] + Lr[3]) / 2, y0 + p.H, 2.4);
      // bedroom: the desk with the bills drawer and the velvet case, the bed, wardrobe
      k.use(k.cells.findIndex((cc) => cc.name === 'home_bedroom'));
      k.at(y0, () => {
        P.desk(k, { x: Br[2] - 0.8, z: Br[3] - 0.5, yaw: Math.PI }, 1.2, 0.6, M.woodDark);
        G.bb(k, { x: Br[0] + 0.35, z: Br[3] - 0.9, yaw: Math.PI / 2 }, -0.6, 0, -0.3, 0.6, 2.0, 0.3, M.woodDark, 0.02, { collide: 'cover' });
      });
      k.box(Br[2] - 1.2, y0 + 0.76, Br[3] - 0.65, Br[2] - 0.85, y0 + 0.82, Br[3] - 0.45, tint(M.fabricRust, '#4a1a2a'), { occlude: false }); // velvet case
      k.marker('stash', Br[2] - 1.0, y0 + 0.8, Br[3] - 0.55, 'the Delacroix 9mm in a velvet case (unloaded since 1956)');
      k.marker('burglary', Br[2] - 0.6, y0 + 0.6, Br[3] - 0.5, 'desk drawer of unpaid bills');
      k.marker('wardrobe', Br[0] + 0.7, y0, Br[3] - 0.9, 'wardrobe');
      k.marker('bed', (Br[0] + Br[2]) / 2, y0 + 0.55, Br[1] + 1.0, "Nick's bed (save / sleep)");
      // the balcony door in the living-room window bay, dead geraniums in a box outside it
      // ------------------------------------------------ art pass (lived-in, kept): the icon corner, bedroom, bath, kitchen, foyer, living
      bedroomExtras(k, p, { w: 1.5, wood: tint(M.woodDark, '#5a3a24'), spread: tint(M.fabricRust, '#5a2a2a'), blanket: tint(M.fabricCamel, '#c8b890'), drape: tint(M.fabricRust, '#6a2a2a'), clothes: tint(M.fabricCamel, '#3a3a4a') });
      { const iz = Br[1] + 1.25, iy = y0 + 1.75;   // Eleni's icon corner: a small shelf, the icon, a red-glass oil lamp (kandili) burning
        k.box(Br[0] + 0.02, iy - 0.32, iz - 0.2, Br[0] + 0.18, iy - 0.3, iz + 0.2, tint(M.woodDark, '#4a2a1a'), { occlude: false });
        k.artSlot('photo', Br[0] + 0.03, iy, iz, 0.22, 0.3, 1, 0);
        k.cyl(Br[0] + 0.1, iy - 0.3, iz, 0.03, 0.07, tint(M.glass, '#c81a1a', { e: 0.8 }), 8); k.light(Br[0] + 0.2, iy - 0.2, iz, [1.0, 0.35, 0.2], 0.3, 'bulb', 0.6); }
      // the bedroom's dresser under the icon (brush, cologne, the jewellery box), a rug, Nick's suit on a valet stand
      k.at(y0, () => {
        P.dresser(k, { x: Br[0] + 0.25, z: Br[1] + 2.0, yaw: -Math.PI / 2 }, 1.0);
        CV.rug(k, (Br[0] + Br[2]) / 2 - 1.3, Br[1] + 2.4, (Br[0] + Br[2]) / 2 + 1.0, Br[1] + 3.6, 0, tint(M.carpetRed, '#7a4a3a'), tint(M.carpetRed, '#3a2a2a'));
        const vx = Br[2] - 0.3, vz = Br[3] - 1.3; k.cyl(vx, 0, vz, 0.18, 0.03, tint(M.woodDark, '#4a2a1a'), 10); k.cyl(vx, 0.03, vz, 0.02, 1.0, tint(M.woodDark, '#4a2a1a'), 6); k.tube([vx - 0.22, 1.05, vz], [vx + 0.22, 1.05, vz], 0.02, tint(M.woodDark, '#4a2a1a'), 5);
        G.bb(k, { x: vx, z: vz, yaw: Math.PI / 2 }, -0.24, 0.45, -0.08, 0.24, 1.05, 0.08, tint(M.fabricCamel, '#3a3a44'), 0.04);
      });
      for (let q = 0; q < 3; q++) k.cyl(Br[0] + 0.2, y0 + 0.95, Br[1] + 1.75 + q * 0.07, 0.022, 0.1 + q * 0.03, tint(M.glass, ['#c8a050', '#8a5a2a', '#d8e0e0'][q]), 8);
      k.bbox(Br[0] + 0.22, y0 + 1.0, Br[1] + 2.25, 0.07, 0.05, 0.12, 0, tint(M.woodDark, '#5a2a2a'), 0.01, { occlude: false });
      k.box(Br[0] + 0.15, y0 + 0.95, Br[1] + 2.4, Br[0] + 0.3, y0 + 0.98, Br[1] + 2.46, tint(M.woodDark, '#3a2a1a'), { occlude: false });
      // the gallery foyer: a console table with a mirror, a bench, two paintings, an urn of umbrellas and walking sticks
      { const F = p.foyer; k.use(cellIx(k, 'home_foyer'));
        k.at(y0, () => {
          const cz = F[1] + 2.4; G.bb(k, { x: F[2] - 0.25, z: cz, yaw: Math.PI / 2 }, -0.6, 0.72, -0.2, 0.6, 0.78, 0.2, tint(M.woodDark, '#4a2a1a'), 0.01, { collide: 'cover' });
          for (const dz of [-0.55, 0.55]) k.cyl(F[2] - 0.25, 0, cz + dz, 0.03, 0.72, tint(M.woodDark, '#4a2a1a'), 8, { r1: 0.02 });
          k.cyl(F[2] - 0.25, 0.78, cz + 0.3, 0.08, 0.3, tint(M.glass, '#2a4a6a'), 10, { r1: 0.05 }); k.box(F[2] - 0.35, 0.78, cz - 0.4, F[2] - 0.15, 0.8, cz - 0.1, tint(M.chrome, '#b08a4a'), { occlude: false });
          P.bench(k, { x: F[0] + 0.35, z: (F[1] + F[3]) / 2 - 0.4, yaw: -Math.PI / 2 }, 1.4, tint(M.woodDark, '#4a2a1a'));
          k.cyl(F[0] + 0.35, 0, F[3] - 0.4, 0.14, 0.55, tint(M.enamelWhite, '#c8b898'), 12); for (let q = 0; q < 3; q++) k.tube([F[0] + 0.33 + q * 0.03, 0.2, F[3] - 0.4], [F[0] + 0.3 + q * 0.05, 0.95, F[3] - 0.42 + q * 0.02], 0.012, q ? M.black : tint(M.woodDark, '#6a4a2a'), 4);
          CV.rug(k, F[0] + 0.8, F[1] + 0.6, F[2] - 0.7, F[3] - 0.6, 0.012, tint(M.carpetRed, '#7a2a2a'), tint(M.carpetRed, '#2a2a3a'));
        });
        P.mirror(k, { x: F[2] - 0.02, z: F[1] + 2.4, yaw: Math.PI / 2 }, 0.8, 1.0, y0 + 1.1);
        for (const [pz, w] of [[F[1] + 1.0, 0.7], [(F[1] + F[3]) / 2 + 1.8, 0.9]] as [number, number][]) if (pz < F[3] - 0.6) { k.box(F[0] + 0.01, y0 + 1.25, pz - w / 2 - 0.05, F[0] + 0.05, y0 + 1.95, pz + w / 2 + 0.05, tint(M.chrome, '#a08850'), { occlude: false }); k.artSlot('photo', F[0] + 0.055, y0 + 1.6, pz, w, 0.6, 1, 0); }
      }
      bathExtras(k, p, tint(M.fabricCamel, '#f0f0ea'), tint(M.paper, '#e8e8e0'));
      kitchenExtras(k, p, '', tint(M.enamelWhite, '#f0f0ea'));
      foyerExtras(k, p, tint(M.woodDark, '#5a3a24'), tint(M.vinylBrown, '#4a2a1a'), tint(M.carpetRed, '#6a2a2a'));
      k.use(cellIx(k, 'home_living'));
      k.at(y0, () => {
        P.consoleTV(k, { x: Lr[0] + 0.45, z: Lr[1] + 2.9, yaw: -Math.PI / 2 }, false);
        DM.floorLamp(k, Lr[2] - 0.35, Lr[1] + 0.55);
        CV.pottedPalm(k, Lr[2] - 0.45, (Lr[1] + Lr[3]) / 2 - 0.6, tint(M.enamelWhite, '#c8b898'), 1.5);   // by the windows, mid-wall: in the corner the living board camera stood in its fronds
        // a drinks cart: metaxa, ouzo, glasses on a brass tray
        { const dx = Lr[0] + 0.45, dz = Lr[3] - 0.45; for (const [lx, lz] of [[-0.25, -0.16], [0.25, -0.16], [-0.25, 0.16], [0.25, 0.16]]) k.cyl(dx + lx, 0, dz + lz, 0.012, 0.7, tint(M.chrome, '#b08a4a'), 5);
          for (const y of [0.25, 0.7]) k.box(dx - 0.28, y, dz - 0.19, dx + 0.28, y + 0.02, dz + 0.19, tint(M.glass, '#c8c4b8'), { occlude: false });
          for (let q = 0; q < 4; q++) k.cyl(dx - 0.18 + q * 0.12, 0.72, dz - 0.05, 0.035, 0.24 + (q % 2) * 0.06, tint(M.glass, ['#8a5a2a', '#e8e8e0', '#3a5a3a', '#c8a050'][q]), 8);
          for (let q = 0; q < 3; q++) k.cyl(dx - 0.12 + q * 0.12, 0.72, dz + 0.1, 0.025, 0.07, M.glass, 8); }
      });
      // on the piano: a lace runner, three framed photos, a vase; the Greek paper and worry beads on the tables
      { const px = Lr[0] + 1.3, pz = Lr[1] + 1.4;
        k.box(px - 0.3, y0 + 0.921, pz - 0.09, px + 0.3, y0 + 0.924, pz + 0.09, tint(M.paper, '#f4f0e6'), { occlude: false });   // a lace runner (60 x 18 cm)
        for (let q = 0; q < 3; q++) { const fx = px - 0.25 + q * 0.22, fz = pz - 0.02 + (q % 2) * 0.06, fy = 0.15 - q * 0.15; k.obox(fx, y0 + 1.01, fz, 0.065, 0.085, 0.008, fy, tint(M.chrome, '#a08850')); k.obox(fx, y0 + 1.01, fz - 0.009, 0.05, 0.068, 0.002, fy, tint(M.paper, '#8a7a64')); }   // standing photo frames, 13 x 17 cm
        k.cyl(px + 0.45, y0 + 0.924, pz + 0.2, 0.06, 0.24, tint(M.glass, '#3a6a8a'), 10, { r1: 0.04 });
        const tx = (Lr[0] + Lr[2]) / 2; for (let q = 0; q < 2; q++) k.box(tx - 0.3 + q * 0.04, y0 + 0.451 + q * 0.006, Lr[3] - 1.75 + q * 0.03, tx + 0.05 + q * 0.04, y0 + 0.455 + q * 0.006, Lr[3] - 1.45 + q * 0.03, tint(M.newsprint, '#d8d0b8'), { occlude: false });
        for (let q = 0; q < 12; q++) { const a = (q / 12) * Math.PI * 2; k.cyl(Lr[2] - 0.6 + Math.cos(a) * 0.05, y0 + 0.61, Lr[1] + 2.1 + Math.sin(a) * 0.08, 0.009, 0.01, tint(M.glass, '#c8a050'), 4); } }
      if (p.win.living) for (const bw of (p.win.living ? [p.win.living] : [])) DM.curtains(k, bw[0], bw[1], Lr[1], 1, p.win.head + 0.12, y0 + 0.05, tint(M.fabricRust, '#7a2a2a'));
      DM.railRound(k, Lr, y0 + 2.2, tint(M.woodDark, '#5a3a24'));
      if (p.win.living) { const [w0, w1] = p.win.living; k.use(k.cells.findIndex((cc) => cc.name === 'home_living')); k.box(w0 + 0.1, y0, Lr[1] - 0.6, w1 - 0.1, y0 + 0.3, Lr[1] - 0.35, tint(M.wood, '#5a3a24'), { occlude: false }); for (let q = 0; q < 5; q++) k.tube([w0 + 0.2 + q * (w1 - w0 - 0.4) / 4, y0 + 0.3, Lr[1] - 0.48], [w0 + 0.25 + q * (w1 - w0 - 0.4) / 4, y0 + 0.55, Lr[1] - 0.5], 0.01, WM.deadLeaf, 4); k.marker('prop', (w0 + w1) / 2, y0 + 0.3, Lr[1] - 0.5, 'balcony with dead geraniums'); }
    },
  });
}

// ---------------------------------------------------------------- Carmen Arce, Penn South, W 26th St & 8th Ave (kept)
// content/homes.json: sewing machine by the window, saint candles, Teddy's academy photo face-up, a pot always on the stove;
// interiors.json: the kitchen table. Two buildings over from Delphine; they nod in the elevator.
export function genCarmen(c: GenCtx) {
  genHomeTower(c, {
    floor: 4, label: '5D', lobby: 'coop1960', kitchen: { life: 'full' },
    v4: { calendar: 'int.carmen_calendar', fridge: 'int.carmen_fridge', mail: 'int.carmen_mail', tv: 'int.carmen_tv' },
    finishes: { floor: { ...tint(M.lino, '#5e7a6a'), pat: Pat.LinoPrint, p: 0.85 }, wall: tint(M.plasterYellow, '#e4d4a4'), bedWall: tint(M.plasterBlue, '#b4c0c8'), ceiling: M.ceilingPlaster, hall: tint(M.subway, '#d0c8ae'), hallFloor: M.terrazzo, kitchenTable: { ...tint(M.formicaCream, '#b4281e'), pat: Pat.Oilcloth, wear: 0.9 } },   // the red oilcloth table
    dress: (k, p) => {
      const { living: Lr, bed: Br, y0 } = p;
      const cell = (n: string) => k.cells.findIndex((cc) => cc.name === n);
      k.use(cell('home_living'));
      k.at(y0, () => {
        // the sewing machine by the window, with a basket of mending; the sofa with a crocheted throw; the TV
        if (p.win.living) { const [w0, w1] = p.win.living; P.sewingMachine(k, { x: (w0 + w1) / 2, z: Lr[1] + 0.55, yaw: Math.PI }); G.bb(k, { x: (w0 + w1) / 2 + 0.9, z: Lr[1] + 0.5, yaw: 0 }, -0.22, 0, -0.18, 0.22, 0.3, 0.18, tint(M.wood, '#b08a5a'), 0.05); }
        P.sofa(k, { x: Lr[0] + 0.5, z: (Lr[1] + Lr[3]) / 2 + 0.3, yaw: -Math.PI / 2 }, Math.min(1.9, Lr[3] - Lr[1] - 1.6), tint(M.fabricRust, '#8e2422'));   // the good red velour
        SG.slipcover(k, { x: Lr[0] + 0.5, z: (Lr[1] + Lr[3]) / 2 + 0.3, yaw: -Math.PI / 2 }, Math.min(1.9, Lr[3] - Lr[1] - 1.6));   // the good sofa under clear plastic
        SG.throwOverArm(k, { x: Lr[0] + 0.5, z: (Lr[1] + Lr[3]) / 2 + 0.3, yaw: -Math.PI / 2 }, Math.min(1.9, Lr[3] - Lr[1] - 1.6), 1);   // the crocheted afghan folded over one arm (it was a flat slab that read as a hovering plank)
        P.consoleTV(k, { x: Lr[2] - 0.45, z: (Lr[1] + Lr[3]) / 2 + 0.3, yaw: Math.PI / 2 }, false);
      });
      // the saint candles: a shelf altar with tall glass novena candles, a framed saint, Teddy's academy photo face-up
      const ax = Lr[2] - 0.03, az = Lr[3] - 1.1;   // the back of the x1 wall (the bedroom door is at its front)
      k.box(ax - 0.25, y0 + 1.0, az - 0.45, ax, y0 + 1.03, az + 0.45, tint(M.woodDark, '#4a3424'), { occlude: false });
      for (let q = 0; q < 5; q++) { const cz = az - 0.36 + q * 0.18, col = ['#c82a2a', '#e8e0c0', '#2a6ac8', '#c82a2a', '#d8b020'][q]; k.cyl(ax - 0.12, y0 + 1.03, cz, 0.035, 0.2, tint(M.glass, col), 8); k.light(ax - 0.12, y0 + 1.28, cz, [1.0, 0.7, 0.4], 0.22, 'bulb', 0.6); }
      k.artSlot('photo', ax - 0.005, y0 + 1.45, az - 0.2, 0.22, 0.3, -1, 0);    // the saint
      k.artSlot('photo', ax - 0.005, y0 + 1.45, az + 0.22, 0.24, 0.3, -1, 0);   // Teddy's academy class photo, face-up
      k.marker('prop', ax - 0.12, y0 + 1.1, az, 'saint candles and Teddy\'s academy photo (face-up)');
      // the kitchen: the pot always on the stove, the kitchen table with the oilcloth
      k.use(cell('home_kitchen'));
      const K = p.kitchen;
      k.marker('prop', K[2] - 1.35, y0 + 1.0, K[3] - 0.45, 'a pot always on the stove');
      // M7, dinner at Ma's (content/scene_staging.json): Carmen at the head of the table, the neighbor across from Teddy; Carmen at the stove
      { const [tx, tz] = p.dining ? alcoveTable(p.dining) : [(K[0] + K[2]) / 2, K[1] + (K[3] - K[1] - 0.62) / 2], sit = { pose: 'sit' as const, seat: 0.45 };
        k.marker('wait', tx, y0 + 0.45, tz - (p.dining ? 0.6 : 0), 'the kitchen table');
        if (p.dining) {
          k.use(cell('home_dining'));
          k.slot('carmen_table', tx - 0.75, y0, tz, Math.PI / 2, sit); k.slot('carmen_guest', tx, y0, tz + 0.6, Math.PI, sit); k.slot('carmen_visitor', tx, y0, tz - 0.6, 0, sit);
          // Food's plates and the roast stand where foodSpots.ts says; the room lays the cutlery, napkins and glasses round them, a pitcher, salt and pepper
          const y = y0 + 0.7652, T: P.Frame = { x: tx, z: tz, yaw: 0 };
          for (const [px, pz, yaw, gx, gz] of [[-0.28, 0, -Math.PI / 2, -0.42, 0.29], [0, 0.25, 0, 0.25, 0.21], [0, -0.25, Math.PI, -0.244, -0.2]]) { const [wx, wz] = [tx + px, tz + pz], F: P.Frame = { x: wx, z: wz, yaw };
            if (!k.low) { const u = 0.186, v = 0.206, back = px ? 0.07 : 0.01; LC.foldedNapkin(k, F, -v - 0.012, y, 0.012 + back, 0.03 - px * 0.1); LC.cutlery(k, F, -0.168, y, back, 'fork', 0.015); LC.cutlery(k, F, u, y, back, 'knife', -0.02); LC.footShade(k, F, -0.165, back, 0.045, 0.23, y - 0.0004); LC.footShade(k, F, u + 0.004, back, 0.045, 0.25, y - 0.0004); LC.footShade(k, F, -v - 0.008, 0.016 + back, 0.095, 0.19, y - 0.0004); /* clear of a plate 0.15 round its middle (food) */ LC.footShade(k, T, gx, gz + 0.012, 0.125, 0.13, y); }
            LC.tumbler(k, T, gx, y, gz, 0.35 + gz, '#cfdcdc'); }
          if (!k.low) { LC.footShade(k, T, 0.42, 0.3, 0.19, 0.17, y); LC.footShade(k, T, 0.44, -0.24, 0.09, 0.13, y); }
          LC.pitcher(k, T, 0.42, y, 0.29, 2.4); for (const [z, col] of [[-0.265, '#efe9da'], [-0.215, '#4a4038']] as [number, string][]) { LC.lathe(k, T, 0.44, z, [[0.0155, y + 0.003], [0.0145, y + 0.045]], tint(M.paper, col), 12); LC.lathe(k, T, 0.44, z, [[0.018, y], [0.0165, y + 0.055]], tint(M.glass, '#e0e8e4'), 14, { glass: true, cap: false }); LC.lathe(k, T, 0.44, z, [[0.0175, y + 0.054], [0.0175, y + 0.064], [0.01, y + 0.073]], tint(M.chrome, '#b8b8b0'), 14); }
          DR.wallFrames(k, { x: tx - 0.75, z: p.dining[3] - 0.02, yaw: 0 }, 1.5, y0 + 1.62, 2);
          // the wall by the kitchen door: a switch in a halo of thumbs, a nail left in the plaster, scrapes from chair backs
          if (!k.low) { const wz = p.dining[3], wx = (K[0] + K[2]) / 2 - 0.72, wear = (x: number, yy: number, w: number, h: number, c: [number, number, number]) => k.quad([x - w / 2, yy - h / 2, wz - 0.004], [w, 0, 0], [0, h, 0], [0, 0, -1], { c, pat: Pat.Wear, p: h / 2, wear: 0, e: w } as Mat, { glass: true, tess: 99, uv0: [0, -h / 2] });
            k.box(wx - 0.036, y0 + 1.16, wz - 0.012, wx + 0.036, y0 + 1.28, wz - 0.004, tint(M.vinylBrown, '#cfc3a2', { p: 0 }), { occlude: false }); k.box(wx - 0.005, y0 + 1.21, wz - 0.024, wx + 0.005, y0 + 1.234, wz - 0.012, tint(M.vinylBrown, '#b8ab8a', { p: 0 }), { occlude: false }); for (const q of [-0.045, 0.045]) k.tube([wx, y0 + 1.22 + q, wz - 0.012], [wx, y0 + 1.22 + q, wz - 0.0135], 0.004, tint(M.chrome, '#9a917c'), 8);
            wear(wx, y0 + 1.2, 0.5, 0.55, [0.62, 0.52, 0.4]); wear(wx + 0.05, y0 + 1.17, 0.5, 0.4, [0.5, 0.42, 0.32]); k.tube([tx + 0.93, y0 + 1.72, wz], [tx + 0.93, y0 + 1.722, wz - 0.012], 0.0022, tint(M.black, '#3a342c'), 6); wear(tx - 0.2, y0 + 0.82, 1.3, 0.4, [0.55, 0.47, 0.38]); wear(tx + 1.0, y0 + 0.5, 1.1, 0.5, [0.5, 0.42, 0.33]); }
          // on the hutch: the radio, a candle to the saint, oranges in a bowl, letters behind the bowl
          { const D0 = p.dining, H: P.Frame = { x: D0[0] + 0.05, z: tz, yaw: -Math.PI / 2 }, hy = y0 + 0.87, w = (x: number, z: number) => P.toWorld(H, x, z), [rx, rz] = w(-0.33, -0.2), [bx, bz] = w(0.3, -0.24), [vx, vz] = w(0.02, -0.2);
            P.tableRadio(k, rx, hy, rz, H.yaw); LC.lathe(k, { x: bx, z: bz, yaw: 0 }, 0, 0, [[0.05, hy], [0.055, hy + 0.012], [0.11, hy + 0.05], [0.13, hy + 0.075], [0.126, hy + 0.076], [0.1, hy + 0.05], [0.001, hy + 0.02]], tint(M.porcelain, '#4a7a86'), 22, { cap: false });
            for (let q = 0; q < 5; q++) { const a = q * 1.57, r = q < 4 ? 0.055 : 0, oy = hy + (q < 4 ? 0.062 : 0.108), R = 0.036; LC.lathe(k, { x: bx + Math.cos(a) * r, z: bz + Math.sin(a) * r, yaw: 0 }, 0, 0, [[0.002, oy - R], [R * 0.7, oy - R * 0.72], [R, oy], [R * 0.72, oy + R * 0.7], [0.004, oy + R * 0.96]], tint(M.vinylRed, q === 2 ? '#c87a1c' : '#d08a26', { p: 0 }), 12); }
            LC.lathe(k, { x: vx, z: vz, yaw: 0 }, 0, 0, [[0.03, hy + 0.004], [0.031, hy + 0.05], [0.001, hy + 0.051]], tint(M.paper, '#efe6cc', { e: 0.25 }), 14); LC.lathe(k, { x: vx, z: vz, yaw: 0 }, 0, 0, [[0.033, hy], [0.035, hy + 0.09]], tint(M.glass, '#c03a2a'), 16, { glass: true, cap: false }); k.tube([vx, hy + 0.052, vz], [vx, hy + 0.074, vz], 0.004, tint(M.bulb, '#ffc070', { e: 1.6 }), 6); k.light(vx, hy + 0.12, vz, [1, 0.66, 0.34], 0.16, 'bulb', 0.6); }
          k.use(cell('home_kitchen'));
        }
        k.slot('carmen_stove', K[2] - 1.68, y0, K[3] - 1.05, 0); }
      // bedroom: the bed with a chenille spread, a dresser with a mirror, a rosary on the post
      k.use(cell('home_bedroom'));
      const MAPLE = tint(M.wood, '#9a6a40'), bl = Math.min(2.0, Br[3] - Br[1] - 1.1), bcx = (Br[0] + Br[2]) / 2;
      k.at(y0, () => {
        DM.bed(k, { x: bcx, z: Br[1] + 0.25, yaw: 0 }, 1.4, bl, MAPLE, tint(M.fabricCamel, '#e8dcc0'), { blanket: tint(M.fabricRust, '#9a3a3a') });
        SG.turnDown(k, { x: bcx, z: Br[1] + 0.25, yaw: 0 }, 1.4);
        P.dresser(k, { x: Br[2] - 0.48, z: Br[3] - 0.9, yaw: Math.PI / 2 });   // back to the wall (depth 0.48)
        for (const sx of [-1, 1]) { const nx = bcx + sx * 1.0; if (nx > Br[0] + 0.3 && nx < Br[2] - 0.3) { DM.nightstand(k, { x: nx, z: Br[1] + 0.45, yaw: Math.PI }, MAPLE); DM.tableLamp(k, nx, 0.6, Br[1] + 0.45, tint(M.enamelWhite, '#e8d8c0'), undefined, 0.7); } }
        CV.rug(k, bcx - 1.0, Br[1] + 0.6, bcx - 0.75, Br[1] + 0.6 + bl * 0.7, 0, tint(M.carpetRed, '#c8b090'), tint(M.carpetRed, '#8a5a4a'));
        // the wardrobe on the x0 wall, front half (the door is at the back of that wall)
        { const wz = Br[1] + 1.96; if (wz + 0.55 < Br[3] - 1.6) { G.bb(k, { x: Br[0] + 0.3, z: wz, yaw: -Math.PI / 2 }, -0.5, 0, -0.3, 0.5, 1.9, 0.3, MAPLE, 0.015, { collide: 'cover' }); k.box(Br[0] + 0.6, 0.1, wz - 0.003, Br[0] + 0.605, 1.8, wz + 0.003, tint(MAPLE, '#5a3a20'), { occlude: false }); for (const dz of [-0.06, 0.06]) k.cyl(Br[0] + 0.615, 1.05, wz + dz, 0.012, 0.012, tint(M.chrome, '#b08a4a'), 6); k.box(Br[0] + 0.25, 1.9, wz - 0.48, Br[0] + 0.55, 2.05, wz + 0.1, tint(M.paper, '#b8a080'), { occlude: false }); } }
        // a chair with a cardigan over its back, slippers by the bed, the hamper
        P.chair(k, { x: Br[2] - 0.45, z: Br[1] + 0.55, yaw: Math.PI / 2 + 0.4 }, MAPLE, tint(M.fabricCamel, '#c8a87a'));
        k.box(Br[2] - 0.62, 0.55, Br[1] + 0.35, Br[2] - 0.28, 0.85, Br[1] + 0.42, tint(M.fabricCamel, '#7a8a6a'), { occlude: false });
        for (const dx of [-0.07, 0.07]) k.bbox(bcx - 0.85 + dx, 0.03, Br[1] + 0.9, 0.04, 0.03, 0.11, 0, tint(M.fabricRust, '#c86a7a'), 0.02, { occlude: false });
        k.cyl(Br[2] - 0.3, 0, Br[3] - 1.75, 0.18, 0.55, tint(M.wood, '#c8a870'), 12); k.cyl(Br[2] - 0.3, 0.55, Br[3] - 1.75, 0.19, 0.03, tint(M.wood, '#a8885a'), 12);
      });
      // the dresser top: mirror, a jewellery box, perfume bottles, a photo of Teddy in uniform, the rosary
      { const dx = Br[2] - 0.3, dz = Br[3] - 0.9;
        P.mirror(k, { x: Br[2] - 0.02, z: dz, yaw: Math.PI / 2 }, 0.7, 0.8, y0 + 1.1);
        k.bbox(dx - 0.05, y0 + 1.0, dz - 0.25, 0.08, 0.05, 0.12, 0, tint(M.woodDark, '#5a2a2a'), 0.01, { occlude: false });
        for (let q = 0; q < 4; q++) k.cyl(dx - 0.08, y0 + 0.95, dz + 0.05 + q * 0.08, 0.022, 0.07 + (q % 2) * 0.05, tint(M.glass, ['#e8c8d8', '#c8e0e8', '#e8d8a0', '#d8a8c8'][q]), 8);
        k.box(dx - 0.1, y0 + 0.95, dz + 0.36, dx - 0.08, y0 + 1.17, dz + 0.5, tint(M.chrome, '#b08a4a'), { occlude: false });
        for (let q = 0; q < 10; q++) { const a = (q / 10) * Math.PI * 2; k.cyl(dx - 0.12 + Math.cos(a) * 0.06, y0 + 0.95, dz - 0.05 + Math.sin(a) * 0.06, 0.008, 0.008, tint(M.glass, '#c83a5a'), 4); }
      }
      k.artSlot('photo', Br[2] - 0.095, y0 + 1.06, Br[3] - 0.9 + 0.43, 0.12, 0.17, -1, 0);   // Teddy in uniform
      DM.crucifix(k, Br[0] + 0.01, y0 + 1.9, Br[3] - 2.3, 1, 0);
      if (p.win.bed) DM.curtains(k, p.win.bed[0], p.win.bed[1], Br[1], 1, p.win.head + 0.12, y0 + 0.05, tint(M.fabricRust, '#5a7a9a'));
      DM.railRound(k, Br, y0 + 2.2, tint(M.wood, '#b8a080'));
      rosetteAt(k, bcx, y0 + p.H, (Br[1] + Br[3]) / 2, tint(M.plasterCream, '#e8e0d0'), 0.25);
      k.marker('bed', (Br[0] + Br[2]) / 2, y0 + 0.55, Br[1] + 1.0, "Carmen's bed");
      // ------------------------------------------------ art pass v2 (3 Dec): the living room, foyer, bath and kitchen dressed
      k.use(cell('home_living'));
      { const zm = (Lr[1] + Lr[3]) / 2, sl = Math.min(1.9, Lr[3] - Lr[1] - 1.6), WAL = tint(M.woodDark, '#6a4428');
        k.at(y0, () => {
          CV.rug(k, Lr[0] + 0.95, zm - 0.9, Lr[2] - 1.0, zm + 1.4, 0, tint(M.carpetRed, '#a85a3a'), tint(M.carpetRed, '#4a5a3a'));
          DM.coffeeTable(k, { x: Lr[0] + 1.35, z: zm + 0.3, yaw: -Math.PI / 2 }, 1.0, 0.5, WAL);
          P.armchair(k, { x: Lr[0] + 0.65, z: Lr[1] + 0.65, yaw: -Math.PI / 2 - 0.7 }, tint(M.fabricRust, '#6a7a5a'));
          k.box(Lr[0] + 0.45, 0.88, Lr[1] + 0.5, Lr[0] + 0.85, 0.89, Lr[1] + 0.8, tint(M.paper, '#f4f0e6'), { occlude: false });   // antimacassar
          DM.floorLamp(k, Lr[0] + 0.3, Lr[1] + 1.3);
          const ez = zm + 0.3 + sl / 2 + 0.32; if (ez < Lr[3] - 0.3) { DM.nightstand(k, { x: Lr[0] + 0.3, z: ez, yaw: -Math.PI / 2 }, WAL, 0.45, 0.45, 0.58); DM.tableLamp(k, Lr[0] + 0.3, 0.58, ez, tint(M.enamelWhite, '#c8a870')); }
          { const bx = Lr[0] + 1.05, bz = Lr[1] + 0.35; k.cyl(bx, 0, bz, 0.16, 0.22, tint(M.wood, '#c8a870'), 12, { top: false }); for (let q = 0; q < 3; q++) k.cyl(bx - 0.06 + q * 0.06, 0.18, bz + (q % 2) * 0.05, 0.05, 0.08, tint(M.fabricCamel, ['#c84a5a', '#e8d8a0', '#5a8ab8'][q]), 8); }   // the mending basket
          CV.pottedPalm(k, Lr[2] - 0.35, Lr[1] + 0.3, tint(M.enamelWhite, '#c86a4a'), 0.9);
          DR.wallFrames(k, { x: Lr[0] + 0.02, z: zm + 0.3, yaw: -Math.PI / 2 }, Math.max(0.8, sl - 0.3), 1.6, 3);
          if (p.win.living) P.radiator(k, { x: (p.win.living[0] + p.win.living[1]) / 2, z: Lr[1] + 0.12, yaw: Math.PI }, 0.9);
        });
        // on the TV: a doily, photos in frames, a vase of plastic flowers
        { const tx = Lr[2] - 0.45, tz = zm + 0.3; k.box(tx - 0.2, y0 + 0.81, tz - 0.3, tx + 0.2, y0 + 0.812, tz + 0.3, tint(M.paper, '#f4f0e6'), { occlude: false });
          for (const dz of [-0.35, -0.15]) k.box(tx - 0.03, y0 + 0.812, tz + dz, tx + 0.01, y0 + 0.98, tz + dz + 0.13, tint(M.chrome, '#b08a4a'), { occlude: false });
          k.cyl(tx, y0 + 0.812, tz + 0.32, 0.05, 0.18, tint(M.glass, '#5a8a7a'), 10, { r1: 0.03 }); for (let q = 0; q < 5; q++) k.cyl(tx - 0.04 + (q % 3) * 0.04, y0 + 1.0 + (q % 2) * 0.05, tz + 0.3 + (q % 2) * 0.04, 0.03, 0.03, tint(M.fabricRust, ['#e84a5a', '#f0d040', '#e88aa0'][q % 3]), 6); }
        DM.crucifix(k, Lr[2] - 0.01, y0 + 1.75, zm + 0.3, -1, 0);
        DM.wallCalendar(k, Lr[0] + 1.0, y0 + 1.6, Lr[3] - 0.01, 0, -1, '#c8783a');
        if (p.win.living) DM.curtains(k, p.win.living[0], p.win.living[1], Lr[1], 1, p.win.head + 0.12, y0 + 0.05, tint(M.fabricRust, '#9a3a2a'));
        DM.railRound(k, Lr, y0 + 2.2, tint(M.wood, '#b8a080'));
        rosetteAt(k, (Lr[0] + Lr[2]) / 2, y0 + p.H, (Lr[1] + Lr[3]) / 2, tint(M.plasterCream, '#e8e0d0'), 0.28);
      }
      // the foyer: hall tree, the telephone bench (her line to the precinct), a runner, a framed Sacred Heart
      k.use(cell('home_foyer'));
      { const F = p.foyer, fz = (F[1] + F[3]) / 2;
        k.at(y0, () => {
          DM.hallTree(k, { x: F[2] - 0.02, z: F[3] - 0.85, yaw: Math.PI / 2 }, tint(M.woodDark, '#6a4428'));
          if (F[3] - F[1] > 2.4) DM.telephoneTable(k, { x: F[2] - 0.22, z: F[1] + 0.6, yaw: Math.PI / 2 }, tint(M.woodDark, '#6a4428'), tint(M.vinylGreen, '#5a7a5a'));
          k.box(F[0] + 0.3, 0.002, F[1] + 0.3, F[2] - 0.6, 0.012, F[3] - 0.3, tint(M.carpetRed, '#7a3a3a'), { occlude: false });
          k.box(F[0] + 0.4, 0.012, F[1] + 0.4, F[2] - 0.7, 0.014, F[3] - 0.4, tint(M.carpetRed, '#a86a4a'), { occlude: false });
        });
        k.box(F[2] - 0.03, y0 + 1.4, fz - 0.25, F[2] - 0.01, y0 + 1.85, fz + 0.1, tint(M.woodDark, '#4a3424'), { occlude: false });
        k.artSlot('photo', F[2] - 0.035, y0 + 1.62, fz - 0.075, 0.28, 0.38, -1, 0);
        DM.railRound(k, F, y0 + 2.2, tint(M.wood, '#b8a080'));
        { const dx = F[2] - 1.1; k.box(dx + 0.55, y0 + 1.3, F[3] - 0.03, dx + 0.65, y0 + 1.45, F[3] - 0.01, tint(M.enamelWhite, '#e8e4d8'), { occlude: false }); k.cyl(dx + 0.6, y0 + 1.3, F[3] - 0.06, 0.04, 0.05, tint(M.enamelWhite, '#e8e4d8'), 8, { r1: 0.025 }); }   // holy-water font by the door
        { const sz = F[1] + 0.3; k.box(F[0] + 0.05, y0 + 1.0, sz, F[0] + 0.25, y0 + 1.03, sz + 0.6, tint(M.woodDark, '#6a4428'), { occlude: false }); k.cyl(F[0] + 0.15, y0 + 1.03, sz + 0.2, 0.07, 0.02, tint(M.glass, '#3a7a8a'), 10); for (let q = 0; q < 3; q++) k.box(F[0] + 0.12 + q * 0.02, y0 + 1.05, sz + 0.18 + q * 0.03, F[0] + 0.14 + q * 0.02, y0 + 1.054, sz + 0.24 + q * 0.03, tint(M.chrome, '#c8c0a8'), { occlude: false }); k.box(F[0] + 0.08, y0 + 1.03, sz + 0.38, F[0] + 0.22, y0 + 1.05, sz + 0.56, tint(M.paper, '#e8e0c8'), { occlude: false }); }   // a shelf: key dish, keys, the mail
      }
      // the bath: toilet, medicine cabinet, towels, shower curtain, bath mat, hamper
      k.use(cell('home_bath'));
      { const T = p.bath;
        k.at(y0, () => {
          G.highTankToilet(k, { x: T[0] + 0.32, z: T[1] + 0.45, yaw: -Math.PI / 2 });
          k.box(T[0] + 0.5, 0.002, T[3] - 1.25, T[0] + 1.3, 0.012, T[3] - 0.82, tint(M.fabricCamel, '#e8b0b8'), { occlude: false });
          k.cyl(T[2] - 0.3, 0, T[3] - 0.3, 0.17, 0.5, tint(M.wood, '#d8c8a8'), 10);
        });
        DM.medicineCabinet(k, { x: T[2] - 0.35, z: T[1] + 0.01, yaw: Math.PI }, y0 + 1.25);
        DM.towelBar(k, T[0] + 0.95, y0 + 1.35, T[1] + 0.01, 0, 1, 0.5, tint(M.fabricCamel, '#e89aa8'));
        DM.showerCurtain(k, T[0] + 0.05, T[0] + 1.65, T[3] - 0.82, y0 + 1.95, tint(M.paper, '#d8e8e0'));
        k.cyl(T[0] + 0.12, y0 + 0.75, T[1] + 0.85, 0.055, 0.1, tint(M.paper, '#f4f0e6'), 10);   // toilet roll
        for (let q = 0; q < 4; q++) k.cyl(T[0] + 0.25 + q * 0.12, y0 + 0.58, T[3] - 0.12, 0.025 + (q % 2) * 0.01, 0.12 + (q % 2) * 0.06, tint(M.glass, ['#e8c070', '#5a9a7a', '#e8e0d0', '#c86a8a'][q]), 8);   // bottles on the tub rim
        k.box(T[2] - 0.5, y0 + 0.85, T[1] + 0.12, T[2] - 0.42, y0 + 0.88, T[1] + 0.18, tint(M.enamelWhite, '#f0c8d0'), { occlude: false });   // soap
        k.cyl(T[2] - 0.22, y0 + 0.85, T[1] + 0.14, 0.03, 0.1, tint(M.glass, '#c8d8d8'), 8); for (const dx of [-0.01, 0.012]) k.cyl(T[2] - 0.22 + dx, y0 + 0.95, T[1] + 0.14, 0.004, 0.08, tint(M.paintRed, dx > 0 ? '#3a6ac8' : '#c83a3a'), 4);   // toothbrush glass
        k.at(y0, () => { k.bbox(T[2] - 0.4, 0.03, T[3] - 1.2, 0.15, 0.03, 0.18, 0, tint(M.enamelWhite, '#e8e4dc'), 0.02, { occlude: false }); });   // bathroom scale
      }
      // the kitchen: the clock, a fruit bowl where there is a table (her calendar comes with the lived-in pass, the radio stands on the hutch)
      k.use(cell('home_kitchen'));
      { const K2 = p.kitchen;
        P.wallClock(k, (K2[0] + K2[2]) / 2, y0 + 2.2, K2[1] + 0.02, 0, 1);
        if (K2[3] - K2[1] > 3.2 && K2[2] - K2[0] > 2.4) { const tx = (K2[0] + K2[2]) / 2, tz = K2[1] + (K2[3] - K2[1] - 0.62) / 2; k.cyl(tx, y0 + 0.76, tz, 0.13, 0.05, tint(M.enamelWhite, '#e8e0d0'), 12, { r1: 0.09 }); for (let q = 0; q < 5; q++) k.cyl(tx - 0.06 + (q % 3) * 0.06, y0 + 0.8 + Math.floor(q / 3) * 0.04, tz - 0.03 + (q % 2) * 0.06, 0.035, 0.05, tint(M.paintRed, ['#c83a2a', '#e8c040', '#d86a2a'][q % 3]), 8); }
        DM.railRound(k, K2, y0 + 2.2, tint(M.enamelWhite, '#d8d0bc'));
      }
    },
  });
}
