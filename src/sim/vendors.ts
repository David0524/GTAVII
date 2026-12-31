/**
 * Street vendors (STREET_VENDORS.md; types, hours and places from narrative's content/vendors.json).
 *
 * A logical layer like wildlife: every sidewalk spot near the focus has, per day, a deterministic chance of
 * hosting one vendor type (by spot kind, district and hour); the vendor exists only while the player is near.
 *  - Life cycle: a cart is pushed in along the sidewalk at opening time (`arriving` → `open`), packs up and
 *    is pushed away at closing (`closing` → `leaving`); a vendor met mid-shift is simply there. Rain closes
 *    ices and flowers, puts the hot-dog umbrella up and brings out the umbrella peddlers.
 *  - Trade: passers-by join a short queue (more at lunch, coffee at dawn), are served one at a time, walk on
 *    carrying what they bought and sometimes drop the wrapper (`litter`). Vendors call out (`vendorCall`).
 *  - Reactions: gunfire/threats → the vendor ducks behind the cart (steady nerves) or runs; reckless driving
 *    past the cart → `vendorShout`; a cop near an unlicensed peddler → packs up and moves on; a cop near a
 *    monte game → the lookout calls it and the crew bolts (`monteScatter`).
 *  - Gameplay: `vendorSpawned {id, kind, pedId, x, z, cart}` / `vendorGone {id, reason}`; commands
 *    (`flee`, `cower`) and notices (`cartOverturned`, `vendorSale`, `monteFolded`) come in through
 *    Simulation.vendorCommand / vendorNotice. Adults only.
 */
import { inWindow, parseTime, type ArchetypeRt } from './archetypes';
import { sampleAt, hyp, projectOnPoly } from './geom';
import { SpotKind, WalkKind } from './laneFormat';
import type { SimCore, Ped } from './state';
import { hiddenSpawn, SPOT_FURNITURE } from './state';
import { despawnPed, inCut, spawnPedNear } from './peds';
import { onFilmGround } from '../shared/filmGround';

/** and where none ever sets up: the first ground the player stands on (a cart stood between Teddy and Mayhew in the first picture of the game) */
export const CLEAR: readonly { x: number; z: number; r: number }[] = [{ x: -2, z: -20, r: 9 }];
/** vendors that are always at one place (oversight's Madison Square slice): nearest spot of that kind within r m */
const PINS: { x: number; z: number; r: number; spot: SpotKind; kind: VendorKind; /** other hours than its kind keeps */ hours?: [string, string] }[] = [
  { x: -347, z: -1244, r: 6, spot: SpotKind.Storefront, kind: 'hot_dog' }, // W 38th & 6th, NW corner (gameplay: side_hat_wind's hat lands on it)
  { x: 25, z: -32, r: 45, spot: SpotKind.Subway, kind: 'newsstand' }, // 23rd St BMT, Broadway / 5th Ave / 23rd
  { x: 1.3, z: -17.8, r: 6, spot: SpotKind.Storefront, kind: 'shoeshine' }, // the Flatiron's prow, by the cigar store (regulars.ts: reg.shine_prow)
  // Fifth Avenue, where the counters are few: coffee and rolls for the offices in the morning, franks from before lunch to the evening
  { x: -31.7, z: -413.6, r: 5, spot: SpotKind.Storefront, kind: 'coffee_cart', hours: ['06:00', '11:00'] }, // W 28th
  { x: -6.1, z: -607.5, r: 5, spot: SpotKind.Storefront, kind: 'coffee_cart', hours: ['06:00', '11:00'] }, // W 30th
  { x: -32.1, z: -607.5, r: 5, spot: SpotKind.Storefront, kind: 'hot_dog', hours: ['10:30', '21:00'] },
  { x: -6.9, z: -889.3, r: 5, spot: SpotKind.Storefront, kind: 'coffee_cart', hours: ['06:00', '11:00'] }, // W 34th
  { x: -33.1, z: -934.6, r: 5, spot: SpotKind.Storefront, kind: 'hot_dog', hours: ['10:30', '21:00'] },
  { x: -9, z: -1249.1, r: 5, spot: SpotKind.Storefront, kind: 'coffee_cart', hours: ['06:00', '11:00'] }, // W 38th
  { x: -34.7, z: -1212.1, r: 5, spot: SpotKind.Storefront, kind: 'hot_dog', hours: ['10:30', '21:00'] },
  { x: -36, z: -1433.9, r: 5, spot: SpotKind.Storefront, kind: 'hot_dog', hours: ['10:30', '21:00'] }, // the Library, beside its steps (the way up stays free)
  { x: -35.7, z: -1507.1, r: 5, spot: SpotKind.Storefront, kind: 'pretzel_knish', hours: ['10:30', '20:00'] },
  { x: -9.9, z: -1426.9, r: 5, spot: SpotKind.Storefront, kind: 'coffee_cart', hours: ['06:00', '11:00'] },
  // the missions' carts (food, mission play): Fifth Avenue and W 36th at noon (M5: Teddy waits, Lisle's door in view), W 28th before dawn (M10)
  { x: -7.6, z: -1034.8, r: 3, spot: SpotKind.Storefront, kind: 'pretzel_knish', hours: ['10:30', '20:00'] },
  { x: -33.7, z: -1055.8, r: 3, spot: SpotKind.Storefront, kind: 'coffee_cart', hours: ['06:00', '14:30'] },
  { x: -456.7, z: -438.2, r: 3, spot: SpotKind.Stoop, kind: 'coffee_cart', hours: ['04:00', '10:00'] },
];
export type VendorKind = 'coffee_van' | 'hot_dog' | 'pretzel_knish' | 'italian_ice' | 'nut_roaster' | 'coffee_cart' | 'fruit_stand' | 'flower_stand' | 'newsstand' | 'shoeshine' | 'peddler' | 'monte';

interface KindDef {
  hours: [string, string];
  spots: SpotKind[];
  /** districts (archetype area names) where it's common; `only`: nowhere else */
  areas: string[]; only?: boolean;
  /** chance per eligible spot per day (inside its districts) */
  base: number;
  licensed: boolean;
  /** cart/stand prop for the engine/vehicles (null: carried goods only) */
  prop: string | null;
  /** pushed in and out (carts) vs set up in place (stands, blankets) */
  pushed: boolean;
  queue: number; serve: [number, number];
  /** goods sold to ambient customers (menu keys from content/vendors.json) */
  goods: string[];
  /** chance a passer-by stops (per pass, before time-of-day multipliers) */
  pull: number;
  rain: 'close' | 'umbrella' | 'more' | 'same';
  crew?: number;
  /** a vehicle parked at the kerb (coffee van): the vendor serves from its hatch, the queue stands on the sidewalk */
  kerbside?: boolean;
  archetype: string;
}

export const VENDOR_KINDS: Record<VendorKind, KindDef> = {
  coffee_van: { hours: ['05:30', '10:30'], spots: [SpotKind.Storefront, SpotKind.Corner], areas: ['garment district', 'fur district', 'flower district', 'penn station'], only: true, base: 0.12, licensed: true, prop: 'van_coffee', pushed: false, queue: 6, serve: [4, 7], goods: ['coffee_cart.coffee', 'coffee_cart.buttered_roll', 'coffee_cart.danish'], pull: 0.14, rain: 'same', kerbside: true, archetype: 'npc.cart_vendor' },
  hot_dog: { hours: ['10:00', '22:00'], spots: [SpotKind.Corner], areas: ['herald square', 'penn station', '42nd street', 'times square', 'madison square', 'bryant park'], base: 0.085, licensed: true, prop: 'cart_hot_dog', pushed: true, queue: 5, serve: [7, 12], goods: ['hot_dog.frank', 'hot_dog.frank_with_kraut_or_onions', 'hot_dog.soda', 'hot_dog.knish'], pull: 0.08, rain: 'umbrella', archetype: 'npc.cart_vendor' },
  pretzel_knish: { hours: ['09:00', '20:00'], spots: [SpotKind.Subway, SpotKind.Corner], areas: ['bryant park', 'herald square', 'penn station'], base: 0.085, licensed: true, prop: 'cart_pretzel', pushed: true, queue: 3, serve: [5, 9], goods: ['pretzel_knish.hot_pretzel', 'pretzel_knish.potato_knish', 'pretzel_knish.kasha_knish'], pull: 0.06, rain: 'same', archetype: 'npc.cart_vendor' },
  italian_ice: { hours: ['12:00', '21:00'], spots: [SpotKind.Corner], areas: ['chelsea', 'madison square', 'bryant park'], only: true, base: 0.204, licensed: true, prop: 'cart_ices', pushed: true, queue: 4, serve: [4, 8], goods: ['italian_ice.small_ice', 'italian_ice.large_ice', 'italian_ice.rainbow_three_flavours'], pull: 0.07, rain: 'close', archetype: 'npc.cart_vendor' },
  nut_roaster: { hours: ['11:00', '23:00'], spots: [SpotKind.Corner], areas: ['times square', 'herald square', '42nd street'], only: true, base: 0.17, licensed: true, prop: 'cart_nuts', pushed: true, queue: 3, serve: [5, 9], goods: ['nut_roaster.cashews_bag', 'nut_roaster.peanuts_bag', 'nut_roaster.almonds_bag'], pull: 0.05, rain: 'umbrella', archetype: 'npc.cart_vendor' },
  coffee_cart: { hours: ['05:00', '10:00'], spots: [SpotKind.Storefront, SpotKind.Corner], areas: ['garment district', 'flower district'], only: true, base: 0.102, licensed: true, prop: 'cart_coffee', pushed: true, queue: 6, serve: [4, 7], goods: ['coffee_cart.coffee', 'coffee_cart.buttered_roll', 'coffee_cart.danish'], pull: 0.12, rain: 'umbrella', archetype: 'npc.cart_vendor' },
  fruit_stand: { hours: ['07:00', '20:00'], spots: [SpotKind.Storefront], areas: ['chelsea', 'eighth avenue strip'], only: true, base: 0.03, licensed: true, prop: 'stand_fruit', pushed: false, queue: 2, serve: [8, 15], goods: ['fruit_stand.apple', 'fruit_stand.banana', 'fruit_stand.bag_of_cherries'], pull: 0.04, rain: 'same', archetype: 'npc.grocer' },
  flower_stand: { hours: ['08:00', '19:00'], spots: [SpotKind.Storefront, SpotKind.Corner], areas: ['madison square', 'penn station', 'flower district', 'grand central'], only: true, base: 0.102, licensed: true, prop: 'stand_flowers', pushed: false, queue: 2, serve: [10, 20], goods: ['flower_stand.carnation', 'flower_stand.bunch_of_daisies', 'flower_stand.dozen_roses'], pull: 0.025, rain: 'close', archetype: 'npc.flower_seller' },
  newsstand: { hours: ['05:00', '23:00'], spots: [SpotKind.Subway, SpotKind.Corner], areas: [], base: 0.085, licensed: true, prop: 'stand_news', pushed: false, queue: 2, serve: [3, 6], goods: ['newsstand.newspaper', 'newsstand.magazine', 'newsstand.cigarettes', 'newsstand.candy_bar'], pull: 0.06, rain: 'same', archetype: 'npc.news_vendor' },
  shoeshine: { hours: ['07:00', '20:00'], spots: [SpotKind.Storefront], areas: ['penn station', '42nd street', 'herald square', 'grand central'], only: true, base: 0.015, licensed: true, prop: 'stand_shoeshine', pushed: false, queue: 1, serve: [60, 110], goods: ['shoeshine.shine'], pull: 0.02, rain: 'close', archetype: 'npc.shoeshine' },
  peddler: { hours: ['10:00', '22:00'], spots: [SpotKind.Corner, SpotKind.Subway, SpotKind.Storefront], areas: ['times square', 'herald square', 'penn station'], only: true, base: 0.119, licensed: false, prop: 'peddler_case', pushed: false, queue: 2, serve: [6, 14], goods: ['peddler.watch', 'peddler.sunglasses', 'peddler.trinket', 'peddler.record'], pull: 0.03, rain: 'more', archetype: 'npc.peddler' },
  monte: { hours: ['11:00', '23:00'], spots: [SpotKind.Corner, SpotKind.Storefront], areas: ['42nd street', 'times square', 'herald square'], only: true, base: 0.2, licensed: false, prop: 'monte_box', pushed: false, queue: 0, serve: [0, 0], goods: [], pull: 0.1, rain: 'close', crew: 3, archetype: 'npc.monte_dealer' },
};
const KIND_LIST = Object.keys(VENDOR_KINDS) as VendorKind[];
/** Footprint radius (m) of each prop for pedestrian avoidance (vehicles' prop sizes: W x L, about half the length). */
/** across a cart or stand (m), and the ones without a seller's and a customers' side */
const PROP_W: Record<string, number> = { cart_hot_dog: 0.8, cart_pretzel: 0.75, cart_ices: 0.7, cart_nuts: 0.7, cart_coffee: 0.8, stand_fruit: 1.0, stand_flowers: 0.9, stand_news: 1.2 };
/** from the middle of the walking strip to a cart's middle: its seller stands between it and the curb */
const kl0 = (pathOff: number, wide: number) => Math.max(0, pathOff - 0.95 - wide / 2);
const PROP_R: Record<string, number> = {
  cart_hot_dog: 0.8, cart_pretzel: 0.7, cart_ices: 0.65, cart_nuts: 0.6, cart_coffee: 0.75, stand_fruit: 1.0,
  stand_flowers: 0.85, stand_news: 1.15, stand_shoeshine: 0.55, peddler_case: 0.35, monte_box: 0.3,
};

export type VendorState = 'arriving' | 'open' | 'serving' | 'closing' | 'leaving' | 'cower' | 'fled' | 'righting' | 'released';
export interface VendorView {
  id: string; kind: VendorKind; pedId: number; crew: number[]; state: VendorState;
  /** cart/stand prop (engine/vehicles); `prop` null for carried goods */
  prop: string | null; cartX: number; cartZ: number; cartYaw: number;
  open: boolean; umbrella: boolean; queue: number;
  /** stable per vendor: pick the brand/umbrella copy from narrative's list with it */
  variant: number;
  /** peddler's line today (watches / umbrellas / ...) */
  goods: string;
  /** quest dressing set by gameplay/narrative (vehicles' VendorDressing: half, sewnWith, umbrellaText, apron2, dented, bodyVariant) */
  dress?: Record<string, unknown>;
  /** the player eats free here (narrative: a saved cart's thanks) */
  free?: boolean;
}

interface Vendor {
  id: string; kind: VendorKind; def: KindDef; spot: number; /** its seller at the curb, its customers on the sidewalk */ cart: boolean;
  dress?: Record<string, unknown>; dressVariant?: number;
  /** the stall's place on the sidewalk graph: edge, arc position, cart offset toward the kerb */
  edge: number; s: number; kl: number;
  x: number; z: number; yaw: number; cx: number; cz: number; cyaw: number;
  ped: Ped | null; crew: Ped[]; state: VendorState; timer: number;
  queue: Ped[]; serving: Ped | null; nextCall: number; shoutCd: number;
  closeAt: number; variant: number; goods: string; licensed: boolean;
  watchers: Ped[]; reopenT: number;
  /** a newsstand the city's furniture draws: where one stands at its counter, and the way along it; null where that's out in the road */ front?: { x: number; z: number; ax: number; az: number } | null;
}
/** numbers of the drawn newsstands among the stalls, clear of the spots' own */
const STAND = 1e6;

const tmp = [0, 0, 0, 0];
function hash(a: number, b: number) { let h = (Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263)) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return (h ^ (h >>> 16)) >>> 0; }

/** the drawn stand is its own prop */
const STAND_DEF: KindDef = { ...VENDOR_KINDS.newsstand, prop: null };

export class Vendors {
  private list = new Map<string, Vendor>();
  /** spot -> vendor kind chosen for today (or null), per day */
  private plan = new Map<number, VendorKind | null>();
  private planDay = -1;
  private scanT = 0;
  /** spots closed for the rest of the day (overturned cart, chased off) */
  private closed = new Map<number, number>();
  views: VendorView[] = [];
  obsDirty = false;
  sales = 0; scatters = 0; movedOn = 0; calls = 0;

  private pins: Map<number, VendorKind> | null = null; private pinHours = new Map<number, [string, string]>();
  constructor(private S: SimCore, private dayOf: () => number) {}

  private kindFor(spot: number): VendorKind | null {
    const day = this.dayOf();
    if (day !== this.planDay) { this.plan.clear(); this.planDay = day; }
    if (this.plan.has(spot)) return this.plan.get(spot)!;
    const S = this.S, sp = S.net.g.spots[spot];
    let pick: VendorKind | null = null;
    // pinned (the Madison Square slice): the newsstand at the 23rd St BMT stairs by Broadway, every day
    this.pinned(spot);
    if (this.pins!.has(spot)) { this.plan.set(spot, this.pins!.get(spot)!); return this.pins!.get(spot)!; }
    if (CLEAR.some((c) => hyp(sp.x - c.x, sp.z - c.z) < c.r)) { this.plan.set(spot, null); return null; }
    const r = (hash(spot * 31 + day, 977) % 100000) / 100000;
    let acc = 0;
    for (const k of KIND_LIST) {
      const d = VENDOR_KINDS[k];
      if (!d.spots.includes(sp.kind)) continue;
      const inArea = d.areas.some((a) => { const A = S.reg.areas.resolve(a); return A ? sp.x >= A.minX && sp.x <= A.maxX && sp.z >= A.minZ && sp.z <= A.maxZ : false; });
      if (d.only && !inArea) continue;
      let p = d.base * (inArea ? 1 : 0.35) * (sp.kind === SpotKind.Subway && (k === 'newsstand' || k === 'pretzel_knish') ? 2.5 : 1);
      if (sp.kind === SpotKind.Storefront && d.spots[0] !== SpotKind.Storefront) p *= 0.25; // mid-block: there are many more of these
      acc += p;
      if (r < acc) { pick = k; break; }
    }
    this.plan.set(spot, pick);
    return pick;
  }

  /** Is the kind trading now (hours with a per-spot jitter, weather)? */
  private trading(k: VendorKind, spot: number): boolean {
    const d = VENDOR_KINDS[k], S = this.S;
    const j = (hash(spot, this.dayOf() + 7) % 41) - 20; // ±20 min
    const hours = this.pinHours.get(spot) ?? d.hours; if (!inWindow(S.minute, parseTime(hours[0]) + j, parseTime(hours[1]) + j)) return false;
    if (S.weather === 'rain' && d.rain === 'close') return false;
    return true;
  }

  private arch(id: string, fallback: string): ArchetypeRt | undefined {
    const L = this.S.reg.list;
    return L.find((a) => a.def.id === id) ?? L.find((a) => a.def.id === fallback);
  }

  step(dt: number) {
    if ((this.scanT -= dt) <= 0) { this.scanT = 2; this.scan(); }
    if (this.ahead) this.setAhead(dt);
    const n0 = this.list.size;
    for (const v of [...this.list.values()]) this.tick(v, dt);
    if (this.list.size !== n0) this.obsDirty = true;
    if (this.obsDirty) { // carts and stands are sidewalk obstacles for everyone else
      this.obsDirty = false;
      const S = this.S, carts: { x: number; z: number; r: number }[] = [];
      for (const v of this.list.values()) if (v.def.prop && v.state !== 'arriving' && v.state !== 'leaving') carts.push({ x: v.cx, z: v.cz, r: PROP_R[v.def.prop] ?? 0.75 });
      S.obstacles = [...S.obsBase, ...carts];
      S.obsGrid.clear(); S.obstacles.forEach((o, i) => S.obsGrid.add(o.x, o.z, i));
      S.obsBig = S.obsBase.some((o) => o.r > 0.6); // (street furniture: the carts and stands are theirs to queue at)
    }
    this.customers(dt);
    this.writeViews();
  }

  /** a slice-pinned stall's spot (its own regular sets the cart out beside the spot: furniture never takes it) */
  pinned(spot: number): boolean {
    if (!this.pins) { const S = this.S; this.pins = new Map(); for (const pin of PINS) { let best = -1, bd = pin.r; S.net.g.spots.forEach((q, i) => { if (q.kind !== pin.spot) return; const d = Math.hypot(q.x - pin.x, q.z - pin.z); if (d < bd) { bd = d; best = i; } }); if (best >= 0) { this.pins.set(best, pin.kind); if (pin.hours) this.pinHours.set(best, pin.hours); } } }
    return this.pins.has(spot);
  }

  /** nobody sets up where people couldn't get by behind him: on a narrow side street the cart and the vendor filled the whole strip, and the corner behind them jammed */
  private roomToPass(spot: number, k: VendorKind): boolean {
    const def = VENDOR_KINDS[k]; if (k === 'monte' || def.kerbside) return true; // (a game that folds up; a van in the parking lane)
    const net = this.S.net, e = net.g.spots[spot].edge, E = net.g.walkEdges[e]; if (!E) return true;
    const pathOff = Math.max(1.0, Math.min(2.4, net.g.roads[E.owner].sidewalk * 0.42)), kl = Math.max(0, pathOff - 0.8), wide = PROP_W[def.prop ?? '']; // (as in create)
    if (wide !== undefined && (E.side > 0 ? net.walkHi[e] : -net.walkLo[e]) + kl0(pathOff, wide) - PROP_R[def.prop!] < 1.2) return false; // (two abreast get by the box)
    return (E.side > 0 ? net.walkHi[e] : -net.walkLo[e]) + kl - 1 - 0.3 >= 0.6;
  }

  private stands: { x: number; z: number; yaw: number }[] = [];
  /** The newsstands that are drawn (furniture.json 'newsstand': x, z, yaw; the open side is (sin yaw, cos yaw)): each has its man inside while it's open. */
  setStands(list: { x: number; z: number; yaw: number }[], inRoad: (x: number, z: number) => boolean) { this.stands = list; this.inRoad = inRoad; }
  private inRoad: (x: number, z: number) => boolean = () => false;
  private standsStep() {
    const S = this.S, f = S.focus, R = Math.min(70, S.ringP[1]);
    this.stands.forEach((q, i) => {
      const d = hyp(q.x - f.x, q.z - f.z), id = `vendor:${STAND + i}`, v = this.list.get(id); if (d > R + 25) { if (v && v.state !== 'released') this.remove(v, ''); return; } if (d > R) return;
      const open = this.trading('newsstand', STAND + i);
      if (v) { if (!open && (v.state === 'open' || v.state === 'serving') && (d > 40 || hiddenSpawn(S, q.x, q.z, 20))) this.remove(v, 'closed'); return; } // (he's gone home when nobody looks)
      if (!open || (this.closed.get(STAND + i) ?? 0) > S.t || (this.closedDays.get(STAND + i) ?? -1) >= this.dayCount || !(d > 40 || S.t < 1 || hiddenSpawn(S, q.x, q.z, 20))) return;
      const sn = Math.sin(q.yaw), cs = Math.cos(q.yaw), x = q.x + 0.05 * cs + 0.26 * sn, z = q.z - 0.05 * sn + 0.26 * cs, arch = this.arch('npc.news_vendor', 'npc.vendor'), p = arch && spawnPedNear(S, x, z, arch, 14); if (!p) return;
      const near = this.stands.findIndex((o, k) => k < i && hyp(o.x - q.x, o.z - q.z) < 60), hv = hash(i, 4243) % 1000, variant = near < 0 ? hv : hv - (hv % 2) + 1 - (hash(near, 4243) % 2); // (two stands in one view: two different men)
      const cx = q.x + sn * 1.5, cz = q.z + cs * 1.5, back = [-0.7, 0.2, 1.2].some((k) => this.inRoad(cx + sn * 0.7 + cs * k, cz + cs * 0.7 - sn * k)) ? null : { x: cx, z: cz, ax: cs, az: -sn };
      p.vendor = id; p.spot = -1; p.state = 'vendor'; p.v = 0; p.timer = Infinity; p.onRoad = false; p.variant = variant; p.yOff = 0.06; p.stool = true; p.x = p.px = x; p.z = p.pz = z; p.yaw = p.pyaw = Math.atan2(-sn, -cs);
      this.list.set(id, { id, kind: 'newsstand', def: STAND_DEF, spot: STAND + i, edge: p.edge, s: p.s, kl: 0, cart: false, x, z, yaw: p.yaw, cx: q.x, cz: q.z, cyaw: q.yaw, ped: p, crew: [], state: 'open', timer: 0, queue: [], serving: null, nextCall: S.t + S.rng.range(5, 25), shoutCd: 0, closeAt: 0, variant, goods: '', licensed: true, watchers: [], reopenT: 0, front: back });
      S.emit('vendorSpawned', { id, kind: 'newsstand', pedId: p.id, crew: [], x, z, cart: null, licensed: true, goods: '', variant, arriving: false });
    });
  }

  /** spots a film has cleared (S.film: its whole ground, shared/filmGround.ts): back when it is over and nobody looks */
  private filmed = new Set<number>();
  /** the film's ground is free of carts, sellers and lines, the story's own too; also of one that is just being pushed across it */
  clearFilm(now = false) { const S = this.S; if (S.film) this.clearLine((x, z) => onFilmGround(S.film, x, z, 0.6), true); if (now) this.writeViews(); }

  private scan() {
    const S = this.S, f = S.focus, g = S.net.g, R = S.ringP[1]; this.clearFilm(); if (this.stands.length) this.standsStep();
    // drop vendors far away (they carry on off-screen; we just stop simulating them)
    for (const v of [...this.list.values()]) if (hyp(v.x - f.x, v.z - f.z) > R + 25 && v.state !== 'released') this.remove(v, '');
    if (!g.spots.length) return;
    for (let i = 0; i < g.spots.length; i++) {
      const sp = g.spots[i];
      if (Math.abs(sp.x - f.x) > R || Math.abs(sp.z - f.z) > R || hyp(sp.x - f.x, sp.z - f.z) > R) continue;
      const k = this.kindFor(i); if (!k || !this.roomToPass(i, k)) continue; if (k === 'newsstand' && !this.pinned(i) && this.stands.some((q) => hyp(q.x - sp.x, q.z - sp.z) < 40)) continue; // (there's one standing here already)
      const id = `vendor:${i}`;
      const cl = this.closed.get(i);
      if (cl !== undefined && S.t < cl) continue;
      if ((this.closedDays.get(i) ?? -1) >= this.dayCount) continue; // (closed for days: burnt out, the permit pulled)
      const v = this.list.get(id);
      const trading = this.trading(k, i);
      if (!v && k !== 'newsstand') {
        if (S.film && onFilmGround(S.film, sp.x, sp.z, 1.6)) { this.filmed.add(i); continue; } // (the cart stands up to 1.6 m beside its spot)
        if (this.filmed.has(i)) { if (S.film || !(hyp(sp.x - f.x, sp.z - f.z) > 60 || hiddenSpawn(S, sp.x, sp.z, 20))) continue; this.filmed.delete(i); }
      }
      if (!v && trading) {
        // a loiterer standing on the spot steps aside for the stall
        const own = S.spotOwner[i];
        if (own === SPOT_FURNITURE) continue; // (a well or a mailbox on it)
        if (own >= 0) { const q = S.pedById.get(own); if (q && q.vendor) continue; if (q) { if (q.state === 'free' && q.then === 'loiter') { q.then = 'attach'; q.toEdge = q.edge; q.toS = q.s; } q.spot = -1; if (q.state === 'loiter') q.timer = 0; } S.spotOwner[i] = -1; }
        // arriving only in the first minutes of the shift (otherwise the stall is simply there)
        const j = (hash(i, this.dayOf() + 7) % 41) - 20, from = parseTime(VENDOR_KINDS[k].hours[0]) + j;
        const justOpened = ((S.minute - from + 1440) % 1440) < 12 && VENDOR_KINDS[k].pushed;
        this.create(i, k, justOpened); if (S.film) this.clearFilm(); // (its cart may stand farther from the spot than one thinks)
      } else if (v && !trading && (v.state === 'open' || v.state === 'serving')) { v.state = 'closing'; v.timer = 15; }
    }
  }

  private copNear(x: number, z: number, r: number, footOnly = false): { x: number; z: number } | null {
    const S = this.S; let cop: { x: number; z: number } | null = null;
    S.pGrid.query(x, z, r, (i) => { const q = S.peds[i]; if (!cop && q && q.alive && (q.cop || q.cop2) && hyp(q.x - x, q.z - z) < r) cop = { x: q.x, z: q.z }; });
    if (!cop && !footOnly) for (const w of S.vehicles) if (w.alive && w.cop && (!w.cop.role || w.cop.role === 'police') && hyp(w.x - x, w.z - z) < r) { cop = { x: w.x, z: w.z }; break; }
    return cop;
  }

  private create(spot: number, kind: VendorKind, arrive: boolean) {
    const S = this.S, g = S.net.g, net = S.net, sp = g.spots[spot], def = VENDOR_KINDS[kind];
    if (!def.licensed && this.copNear(sp.x, sp.z, 20, true)) return; // nobody sets up a game under a cop's nose
    if (kind === 'monte' && this.shotNear(sp.x, sp.z)) return; // (nor where there has just been shooting)
    const E = g.walkEdges[sp.edge];
    if (!E || E.kind !== WalkKind.Sidewalk) return;
    const elen = net.walkLen[sp.edge];
    if (elen < 14) return; // a sliver of sidewalk at a corner: no room for a stall
    const s = Math.max(5, Math.min(elen - 5, sp.s)); // clear of the corner, where the band tapers
    sampleAt(E.pts, net.walkCum[sp.edge], s, tmp);
    const dx = tmp[2], dz = tmp[3];
    // the walking band's centre sits `pathOff` in from the kerb (lanes.ts): carts stand ~0.8 m in from the
    // kerb, the vendor behind on the building side facing the kerb; a monte box sits mid-band
    const kerb = -E.side; // sign toward the kerb across the band
    const road = g.roads[E.owner], pathOff = Math.max(1.0, Math.min(2.4, road.sidewalk * 0.42));
    const kl = kind === 'monte' ? 0 : def.kerbside ? Math.max(0, pathOff - 0.2) : Math.max(0, pathOff - 0.8);
    let cx = tmp[0] - dz * kerb * kl, cz = tmp[1] + dx * kerb * kl;
    let vx = cx + dz * kerb * 1.0, vz = cz - dx * kerb * 1.0;
    let toKerbYaw = Math.atan2(-(cx - vx), -(cz - vz));
    let cyaw = Math.atan2(-dx, -dz);
    // A cart as vehicles built it: its seller at the curb behind it, its customers on the sidewalk before it (local +x to them)
    const wide = def.kerbside ? undefined : PROP_W[def.prop ?? ''], cart = wide !== undefined && kl0(pathOff, wide) + wide / 2 + 0.45 <= (kerb < 0 ? -net.walkLo[sp.edge] : net.walkHi[sp.edge]) + 0.1; // (where the curb comes in along the block he'd stand in the road: the old way round, he on the wall's side)
    if (cart) {
      const k = kl0(pathOff, wide), at = k + wide / 2 + 0.45; // (he stands half a meter from the curb)
      cx = tmp[0] - dz * kerb * k; cz = tmp[1] + dx * kerb * k; vx = tmp[0] - dz * kerb * at; vz = tmp[1] + dx * kerb * at;
      toKerbYaw = Math.atan2(-(cx - vx), -(cz - vz)); cyaw = Math.atan2(dx * kerb, dz * kerb);
    }
    if (def.kerbside) {
      // the van in the parking lane, hatch (its right side) to the kerb; the vendor inside at the hatch, facing out
      const off = pathOff + 1.25;
      cx = tmp[0] - dz * kerb * off; cz = tmp[1] + dx * kerb * off;
      const fx = -dx * kerb, fz = -dz * kerb, rx = -fz, rz = fx; // right side of the van = toward the sidewalk
      cyaw = Math.atan2(-fx, -fz);
      vx = cx + rx * 0.55 - fx * 1.14; vz = cz + rz * 0.55 - fz * 1.14; // (vehicles' anchors: the hatch is 1.14 m behind the centre, 0.45 m in from the hatch side)
      toKerbYaw = Math.atan2(-rx, -rz);
    }
    const arch = this.arch(def.archetype, 'npc.vendor');
    if (!arch) return;
    const p = spawnPedNear(S, vx, vz, arch, 12);
    if (!p) return;
    const variant = hash(spot, 4242) % 1000;
    const goods = kind === 'peddler' ? (S.weather === 'rain' ? 'umbrellas' : ['watches', 'sunglasses', 'trinkets', 'records'][variant % 4]) : '';
    const v: Vendor = {
      id: `vendor:${spot}`, kind, def, spot, edge: sp.edge, s, kl: cart ? kl0(pathOff, wide) : kl, cart, x: vx, z: vz, yaw: toKerbYaw, cx, cz, cyaw,
      ped: p, crew: [], state: 'open', timer: 0, queue: [], serving: null, nextCall: S.t + S.rng.range(5, 25), shoutCd: 0,
      closeAt: 0, variant, goods, licensed: def.licensed, watchers: [], reopenT: 0,
    };
    p.vendor = v.id; p.spot = spot; S.spotOwner[spot] = p.id;
    if (arrive) {
      // pushed in from ~35 m back along the sidewalk
      const back = Math.max(0, s - 35 * (hash(spot, 9) % 2 ? 1 : -1));
      sampleAt(E.pts, net.walkCum[sp.edge], Math.min(net.walkLen[sp.edge], back), tmp);
      p.x = p.px = tmp[0]; p.z = p.pz = tmp[1];
      v.state = 'arriving';
    } else {
      p.x = p.px = vx; p.z = p.pz = vz; p.yaw = p.pyaw = toKerbYaw;
    }
    p.state = 'vendor'; p.v = 0; p.timer = Infinity; p.onRoad = !!def.kerbside; // (in the van, at the hatch)
    if (def.kerbside) S.parking?.reserve(`vendor:${spot}`, cx, cz, 7);
    if (def.kerbside) p.yOff = 0.8; // on the box floor at the hatch (vehicles: van_coffee floor 0.8 m)
    // monte: dealer + shills around the box, a lookout up the block
    if (kind === 'monte') {
      const shill = this.arch('npc.monte_shill', 'npc.loiterer'), look = this.arch('npc.monte_lookout', 'npc.loiterer');
      const ls = Math.max(1, Math.min(elen - 1, s + (s < elen / 2 ? 9 : -9))); // lookout up the block, on the sidewalk
      sampleAt(E.pts, net.walkCum[sp.edge], ls, tmp);
      const spots: [number, number, ArchetypeRt | undefined][] = [
        [cx + dx * 1.1, cz + dz * 1.1, shill], [cx - dx * 1.1, cz - dz * 1.1, shill],
        [tmp[0], tmp[1], look],
      ];
      for (const [x, z, a] of spots) {
        if (!a) continue;
        const q = spawnPedNear(S, x, z, a, 12); if (!q) continue;
        q.x = q.px = x; q.z = q.pz = z; q.state = 'vendor'; q.v = 0; q.timer = Infinity; q.vendor = v.id;
        q.yaw = q.pyaw = Math.atan2(-(cx - x), -(cz - z));
        v.crew.push(q);
      }
      v.crew[v.crew.length - 1] && (v.crew[v.crew.length - 1].yaw = Math.atan2(dx, dz)); // lookout watches the street
    }
    this.list.set(v.id, v);
    this.obsDirty = true;
    S.emit('vendorSpawned', { id: v.id, kind, pedId: p.id, crew: v.crew.map((q) => q.id), x: vx, z: vz, cart: def.prop ? { prop: def.prop, x: cx, z: cz, yaw: v.cyaw } : null, licensed: v.licensed, goods, variant, arriving: arrive });
  }

  /** game days elapsed (the clock wrapping past midnight) */
  dayCount = 0;
  private lastMinute = -1;
  private closedDays = new Map<number, number>();
  private freeDays = new Map<number, number>();
  /** called every step: count midnights */
  tickDay() { const m = this.S.minute; if (this.lastMinute >= 0 && m < this.lastMinute - 600) this.dayCount++; this.lastMinute = m; }
  /** narrative events (ev_cart_fire lost): the stall stays away for n game days, from today */
  closeDays(id: string, n: number): boolean {
    const spot = +id.replace('vendor:', ''); if (!Number.isFinite(spot)) return false;
    this.closedDays.set(spot, this.dayCount + Math.max(0, n - 1));
    const v = this.list.get(id); if (v) this.remove(v, 'closed');
    return true;
  }
  /** narrative events (ev_cart_fire saved): free food for the player for n game days (gameplay's prices read `free`) */
  freeForDays(id: string, n: number): boolean { const spot = +id.replace('vendor:', ''); if (!Number.isFinite(spot)) return false; this.freeDays.set(spot, this.dayCount + Math.max(0, n - 1)); return true; }
  isFree(spot: number) { return (this.freeDays.get(spot) ?? -1) >= this.dayCount; }
  setDress(id: string, dress: Record<string, unknown> | null, variant?: number): boolean {
    const v = this.list.get(id); if (!v) return false;
    v.dress = dress ?? undefined; v.dressVariant = dress ? variant : undefined; return true;
  }
  private remove(v: Vendor, reason: string) {
    const S = this.S;
    if (v.def.kerbside) S.parking?.release(v.id);
    for (const q of [v.ped, ...v.crew, ...v.queue, ...v.watchers]) if (q && q.alive && q.vendor === v.id) q.vendor = undefined;
    if (v.def.kerbside && v.ped) v.ped.yOff = undefined;
    for (const q of v.queue) if (q.alive && q.state === 'queue') q.timer = 0;
    for (const q of v.watchers) if (q.alive && q.state === 'watch') q.timer = 0;
    if (S.spotOwner[v.spot] === v.ped?.id) S.spotOwner[v.spot] = -1;
    for (const q of [v.ped, ...v.crew]) if (q && q.alive && (q.state === 'vendor' || q.state === 'free')) despawnPed(S, q);
    this.list.delete(v.id);
    if (reason) S.emit('vendorGone', { id: v.id, kind: v.kind, reason });
  }

  /** Walk a vendor ped back onto the sidewalk graph as an ordinary pedestrian (fled, moved on). */
  private release(q: Ped, flee: boolean, fromX = q.x, fromZ = q.z) {
    const S = this.S, net = S.net;
    q.vendor = undefined;
    if (q.spot >= 0 && S.spotOwner[q.spot] === q.id) S.spotOwner[q.spot] = -1;
    q.spot = -1;
    const e = net.g.walkEdges[q.edge]; sampleAt(e.pts, net.walkCum[q.edge], q.s, tmp);
    q.toEdge = q.edge; q.toS = q.s; q.state = 'free'; q.tx = tmp[0]; q.tz = tmp[1]; q.then = flee ? 'flee' : 'attach';
    if (flee) { q.fleeX = fromX; q.fleeZ = fromZ; q.fleeSpeed = S.rng.range(3.6, 4.8); q.timer = S.rng.range(6, 12); }
  }

  private tick(v: Vendor, dt: number) {
    const S = this.S, p = v.ped;
    if (v.state === 'released') return;
    if (!p || !p.alive || (p.vendor !== v.id && v.state !== 'fled')) { this.remove(v, hyp(v.x - S.focus.x, v.z - S.focus.z) > S.ringP[1] ? '' : 'gone'); return; }
    switch (v.state) {
      case 'arriving': { // pushing the cart in
        const dx = v.x - p.x, dz = v.z - p.z, d = hyp(dx, dz), sp = 1.0;
        if (d < 0.15) { p.x = v.x; p.z = v.z; p.yaw = v.yaw; v.state = 'open'; this.obsDirty = true; S.emit('vendorOpened', { id: v.id, kind: v.kind }); }
        else { p.x += (dx / d) * Math.min(d, sp * dt); p.z += (dz / d) * Math.min(d, sp * dt); p.yaw = Math.atan2(-dx, -dz); p.v = sp; }
        break;
      }
      case 'open': case 'serving': {
        p.v = 0; p.x = v.x; p.z = v.z;
        if (v.cart) for (let i = 0; i < v.queue.length; i++) { const q = v.queue[i]; if (q.state !== 'queue') continue; const o = i ? v.queue[i - 1] : null, d = Math.atan2(-((o ? o.x : v.cx) - q.x), -((o ? o.z : v.cz) - q.z)) - q.yaw, a = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(a) > 0.15) q.yaw += Math.sign(a) * Math.min(Math.abs(a), 4 * dt); } // (the first looks at the cart, the others at who is before them)
        if (v.state === 'open' && v.queue.length && v.queue[0].state === 'queue') { v.serving = v.queue[0]; v.state = 'serving'; v.timer = S.rng.range(v.def.serve[0], v.def.serve[1]); p.yaw = v.yaw; S.emit('vendorServing', { id: v.id, kind: v.kind, pedId: p.id, customer: v.serving.id, sec: v.timer }); } // customer pays; shoeshine: shine until vendorServed
        if (v.state === 'serving') {
          if (!v.serving || !v.serving.alive || v.serving.state !== 'queue') { v.serving = null; v.state = 'open'; v.queue = v.queue.filter((q) => this.inLine(v, q)); break; }
          if ((v.timer -= dt) <= 0) this.sell(v);
        }
        // calls when people are about
        if (S.t >= v.nextCall && v.kind !== 'monte') {
          v.nextCall = S.t + S.rng.range(15, 40);
          let near = 0; S.pGrid.query(v.x, v.z, 15, (i) => { const q = S.peds[i]; if (q && q.alive && !q.vendor) near++; });
          if (near >= 2) { this.calls++; S.emit('vendorCall', { id: v.id, kind: v.kind, pedId: p.id, x: v.x, z: v.z, bark: 'barks.vendor_calls' }); }
        }
        this.copCheck(v);
        this.trafficCheck(v, dt);
        if (v.kind === 'monte') this.monteCrowd(v);
        break;
      }
      case 'righting': if ((v.timer -= dt) <= 0) { v.state = 'closing'; v.timer = 10; this.closed.set(v.spot, S.t + 2 * 3600); S.emit('cartRighted', { id: v.id }); } break; // props.right(id)
      case 'closing': {
        for (const q of v.queue) if (q.alive && q.state === 'queue') q.timer = 0;
        v.queue = [];
        if ((v.timer -= dt) <= 0) {
          if (v.def.pushed) { v.state = 'leaving'; v.timer = 40; }
          else { this.remove(v, 'closed'); }
        }
        break;
      }
      case 'leaving': { // pushing the cart away along the sidewalk, then gone
        const E = S.net.g.walkEdges[p.edge], dir = hash(v.spot, 3) % 2 ? 1 : -1;
        sampleAt(E.pts, S.net.walkCum[p.edge], Math.max(0, Math.min(S.net.walkLen[p.edge], v.s + dir * 40)), tmp);
        const dx = tmp[0] - p.x, dz = tmp[1] - p.z, d = hyp(dx, dz);
        if (d < 0.3 || (v.timer -= dt) <= 0) { this.remove(v, 'closed'); break; }
        p.x += (dx / d) * dt; p.z += (dz / d) * dt; p.yaw = Math.atan2(-dx, -dz); p.v = 1;
        break;
      }
      case 'cower': { // behind the cart
        p.v = 0;
        if ((v.timer -= dt) <= 0) { p.state = 'vendor'; p.x = v.x; p.z = v.z; v.state = 'open'; S.emit('vendorRecovered', { id: v.id }); }
        break;
      }
      case 'fled': { // the vendor ran; the stall stays shut for a while and the record goes
        if ((v.timer -= dt) <= 0) { this.closed.set(v.spot, S.t + 1800); this.remove(v, 'fled'); }
        break;
      }
    }
    // keep the stall's cart position for the queue; the cart follows the vendor while pushed
    if (v.state === 'arriving' || v.state === 'leaving') { const f = 1.2; v.cx = p.x - Math.sin(p.yaw) * f; v.cz = p.z - Math.cos(p.yaw) * f; v.cyaw = p.yaw; }
  }

  /** A film needs this ground: whoever waits in line on it is gone, and a vendor whose own pitch it is has moved on, cart and all (a newsstand stays: it is a building). */
  clearLine(on: (x: number, z: number) => boolean, film = false) {
    for (const v of [...this.list.values()]) {
      for (const q of v.queue) if (q.alive && on(q.x, q.z)) { q.vendor = undefined; despawnPed(this.S, q); }
      if (v.serving && !v.serving.alive) { v.serving = null; if (v.state === 'serving') v.state = 'open'; }
      const n = v.queue.length; v.queue = v.queue.filter((q) => q.alive); if (v.queue.length !== n) this.placeQueue(v);
      if (v.kind !== 'newsstand' && (film || !this.pinned(v.spot)) && (on(v.x, v.z) || on(v.cx, v.cz))) { if (film) this.filmed.add(v.spot); else this.closed.set(v.spot, this.S.t + 600); this.remove(v, 'movedOn'); }
    }
  }

  /** in the line, or on the way to it (dropped from it while still walking over, they came all the same and stood about) */
  private inLine(v: Vendor, q: Ped): boolean { return q.alive && q.vendor === v.id && (q.state === 'queue' || (q.state === 'free' && q.then === 'queue')); }
  private sell(v: Vendor) {
    const S = this.S, q = v.serving!;
    const good = v.def.goods.length ? v.def.goods[S.rng.int(v.def.goods.length)] : '';
    q.carry = good.split('.')[1] ?? good; q.carryUntil = S.t + S.rng.range(25, 60); q.buyCd = S.t + 600;
    q.vendor = undefined; q.timer = 0; // back to walking next step
    v.queue = v.queue.filter((x) => x !== q && this.inLine(v, x));
    v.serving = null; v.state = 'open'; this.sales++;
    S.emit('vendorServed', { id: v.id, kind: v.kind, pedId: q.id, good });
    // the rest shuffle up
    this.placeQueue(v);
  }

  /** A point on the stall's sidewalk, `along` metres from it (toward mid-block), `lat` toward the kerb. */
  private onStallSidewalk(v: Vendor, along: number, lat: number): [number, number] {
    const net = this.S.net, E = net.g.walkEdges[v.edge], len = net.walkLen[v.edge];
    const dir = v.s < len / 2 ? 1 : -1; // grow toward the middle of the block, never round the corner
    const s = Math.max(1, Math.min(len - 1, v.s + dir * along));
    sampleAt(E.pts, net.walkCum[v.edge], s, tmp);
    const kerb = -E.side, l = Math.max(-E.half, Math.min(v.kl, lat));
    return [tmp[0] - tmp[3] * kerb * l, tmp[1] + tmp[2] * kerb * l];
  }
  private queueSlot(v: Vendor, i: number): [number, number] {
    if (v.cart) { // where there's room to get by behind them: the first before the cart, the others in a line along it. Else at the cart's end
      const net = this.S.net, E = net.g.walkEdges[v.edge], wall = E.side > 0 ? net.walkHi[v.edge] : -net.walkLo[v.edge], lat = v.kl - PROP_W[v.def.prop!] / 2 - 0.55;
      return wall + lat - 0.3 >= 1.3 ? this.onStallSidewalk(v, i * 0.85, lat) : this.onStallSidewalk(v, (v.kind === 'newsstand' ? 1.7 : 1.3) + i * 0.85, Math.max(0, v.kl - 0.5));
    }
    if (v.front) { const k = i ? 0.75 : -0.25; return [v.front.x + v.front.ax * k, v.front.z + v.front.az * k]; } // (side by side at the counter)
    return this.onStallSidewalk(v, 1.3 + i * 0.85, Math.max(0, v.kl - 0.5));
  }
  private placeQueue(v: Vendor) {
    v.queue.forEach((q, i) => {
      if (!q.alive) return;
      const [x, z] = this.queueSlot(v, i);
      if (q.state === 'queue') { q.state = 'free'; q.then = 'queue'; }
      q.tx = x; q.tz = z;
    });
  }

  /** Straight there along the pavement? (one sidewalk can bend round a building's corner: they'd walk through it) */
  private straightTo(q: Ped, to: [number, number]): boolean {
    const net = this.S.net, E = net.g.walkEdges[q.edge];
    for (const k of [0.25, 0.5, 0.75]) {
      const x = q.x + (to[0] - q.x) * k, z = q.z + (to[1] - q.z) * k, pr = projectOnPoly(E.pts, x, z), wall = pr.side === E.side;
      if (wall && pr.d > (E.side > 0 ? net.walkHi[q.edge] : -net.walkLo[q.edge]) + 0.25) return false;
    }
    return true;
  }

  /** Ambient passers-by join queues (lunch and dawn rushes); monte draws a small crowd. */
  private customers(dt: number) {
    const S = this.S, h = S.minute / 60;
    for (const v of this.list.values()) {
      if (v.state !== 'open' && v.state !== 'serving') continue;
      if (v.kind === 'monte' || v.front === null) continue;
      if (v.queue.length >= v.def.queue) continue;
      if (S.cut) { const [x, z] = this.queueSlot(v, v.queue.length); if (inCut(S, x, z, 0.5)) continue; } // (the line would stand in a cutscene's shot)
      const rush = v.kind === 'coffee_cart' ? (h >= 6 && h < 9 ? 3 : 1) : (h >= 11.5 && h < 14 ? 2.5 : h >= 17 && h < 19 ? 1.6 : 1);
      S.pGrid.query(v.x, v.z, 7, (i) => {
        if (v.queue.length >= v.def.queue) return;
        const q = S.peds[i];
        if (!q || !q.alive || q.vendor || q.goal || q.cop2 || q.state !== 'walk' || (q.buyCd ?? 0) > S.t || q.onRoad || q.edge !== v.edge) return; // same stretch of sidewalk (no cutting corners)
        if (!['walker', 'commuter', 'loiterer', 'worker'].includes(q.arch.behaviour)) return;
        if (!S.rng.chance(v.def.pull * rush * dt * 2)) return;
        const at = this.queueSlot(v, v.queue.length); if (!this.straightTo(q, at) || inCut(S, at[0], at[1], 0.3)) return; // (nobody lines up in a film's picture)
        q.buyCd = S.t + 300; q.vendor = v.id;
        v.queue.push(q);
        const [x, z] = this.queueSlot(v, v.queue.length - 1);
        q.toEdge = q.edge; q.toS = q.s; q.state = 'free'; q.tx = x; q.tz = z; q.then = 'queue';
      });
    }
  }

  private monteCrowd(v: Vendor) {
    const S = this.S;
    v.watchers = v.watchers.filter((q) => q.alive && q.state === 'watch' || q.state === 'free' && q.then === 'watch');
    if (v.watchers.length >= 4) return;
    S.pGrid.query(v.cx, v.cz, 9, (i) => {
      if (v.watchers.length >= 4) return;
      const q = S.peds[i];
      if (!q || !q.alive || q.vendor || q.goal || q.cop2 || q.state !== 'walk' || (q.buyCd ?? 0) > S.t || q.onRoad || q.edge !== v.edge) return; // same stretch of sidewalk (no cutting corners)
      if (!S.rng.chance(0.02)) return;
      q.buyCd = S.t + 400; q.vendor = v.id;
      // in a loose bunch beside the box along the sidewalk (never out into the street)
      const [tx, tz] = this.onStallSidewalk(v, S.rng.range(1.2, 2.4), S.rng.range(-0.5, 0.5));
      q.toEdge = q.edge; q.toS = q.s; q.state = 'free'; q.tx = tx; q.tz = tz; q.then = 'watch';
      v.watchers.push(q);
    });
    for (const q of v.watchers) if (q.state === 'watch') q.yaw = Math.atan2(-(v.cx - q.x), -(v.cz - q.z));
  }

  /** shooting around here that people still keep away from */
  private shotNear(x: number, z: number): { x: number; z: number } | null { for (const q of this.S.react?.scares ?? []) if (hyp(q.x - x, q.z - z) < 110) return q; return null; }
  /** Police near unlicensed trade: peddlers pack up and move on; monte crews bolt. */
  private copCheck(v: Vendor) {
    if (v.licensed) return;
    const S = this.S, R = v.kind === 'monte' ? 25 : 15;
    const lookout = v.kind === 'monte' ? v.crew[v.crew.length - 1] ?? v.ped! : v.ped!;
    const shot = v.kind === 'monte' ? this.shotNear(v.cx, v.cz) : null, cop = shot ?? this.copNear(lookout.x, lookout.z, R); // (shots: the game is over, and they run from those)
    // a peddler only packs up when the cop lingers (a passing beat cop sometimes looks the other way)
    if (!cop || (!shot && !S.rng.chance(v.kind === 'monte' ? 0.02 : 0.08))) return; // ~0.6 s for the lookout to call it
    const c = cop as { x: number; z: number };
    if (v.kind === 'monte') {
      this.scatters++;
      S.emit('monteScatter', { id: v.id, x: v.cx, z: v.cz, lookout: lookout.id });
      this.bolt(v, c);
    } else {
      this.movedOn++;
      S.emit('peddlerMovedOn', { id: v.id, x: v.x, z: v.z });
      for (const q of v.queue) if (q.alive) { q.vendor = undefined; if (q.state === 'queue') q.timer = 0; }
      this.release(v.ped!, false);
      this.closed.set(v.spot, S.t + 1800);
      this.list.delete(v.id);
      S.emit('vendorGone', { id: v.id, kind: v.kind, reason: 'movedOn' });
    }
  }

  /** Someone tearing past the cart: the vendor shouts after them. */
  private trafficCheck(v: Vendor, dt: number) {
    const S = this.S;
    if ((v.shoutCd -= dt) > 0) return;
    for (const a of S.actors) {
      const sp = hyp(a.vx, a.vz);
      if (a.kind === 'vehicle' && sp > 11 && hyp(a.x - v.cx, a.z - v.cz) < 7) { v.shoutCd = 20; S.emit('vendorShout', { id: v.id, at: a.id, x: v.x, z: v.z }); return; }
    }
  }

  /** Gunfire / threat near the stall (called from threaten()). */
  onThreat(x: number, z: number, r: number) {
    const S = this.S;
    for (const v of this.list.values()) {
      if (!v.ped || v.state === 'released' || v.state === 'fled' || v.state === 'leaving') continue;
      const d = hyp(v.x - x, v.z - z); if (d > r * 1.6) continue;
      if (v.kind === 'monte') { // the game's over
        for (const q of [v.ped, ...v.crew]) if (q.alive) this.release(q, true, x, z);
        this.list.delete(v.id); this.closed.set(v.spot, S.t + 3600);
        S.emit('vendorGone', { id: v.id, kind: v.kind, reason: 'fled' }); continue;
      }
      for (const q of v.queue) if (q.alive) { q.vendor = undefined; if (q.state === 'queue') q.timer = 0; }
      v.queue = []; v.serving = null;
      if (v.front !== undefined || v.ped.nerve > 0.5 || (v.def.prop && S.rng.chance(0.5))) { // duck behind the cart
        v.state = 'cower'; v.timer = S.rng.range(8, 16); v.ped.state = 'cower';
        v.ped.x = v.x + (v.x - v.cx) * 0.3; v.ped.z = v.z + (v.z - v.cz) * 0.3;
        S.emit('vendorCower', { id: v.id });
      } else {
        v.state = 'fled'; v.timer = 40; this.release(v.ped, true, x, z);
        S.emit('vendorFled', { id: v.id });
      }
    }
  }

  // ---------------------------------------------------------------- gameplay
  command(id: string, cmd: { type: 'flee' | 'cower'; x?: number; z?: number }): boolean {
    const v = this.list.get(id); if (!v || !v.ped) return false;
    const x = cmd.x ?? v.x + 3, z = cmd.z ?? v.z;
    if (cmd.type === 'cower') { v.state = 'cower'; v.timer = 12; v.ped.state = 'cower'; return true; }
    v.state = 'fled'; v.timer = 40; this.release(v.ped, true, x, z); return true;
  }
  /** a story wants a game on the way of one of its walkers (his script id), so much of that way ahead of him; tried for a few seconds, till his way is known */
  private ahead: { who: string; share: number; t: number; /** chosen; they are there once it is near enough to be lived in */ spot?: number } | null = null; private storyGame: string | null = null;
  private setAhead(dt: number) {
    const A = this.ahead!, S = this.S, g = S.net.g, net = S.net; if (A.spot === undefined && (A.t -= dt) <= 0) { this.ahead = null; return; }
    if (A.spot !== undefined) {
      const q = g.spots[A.spot]; if (hyp(q.x - S.focus.x, q.z - S.focus.z) > S.ringP[1] - 5) return;
      this.ahead = null; if (S.spotOwner[A.spot] >= 0) return; this.create(A.spot, 'monte', false); const id = `vendor:${A.spot}`; this.storyGame = this.list.has(id) ? id : null; return;
    }
    const p = S.peds.find((q) => q.scriptId === A.who && q.alive); if (!p || p.state !== 'walk' || !p.goal || !p.path?.length) return;
    // how far along his way each block of it begins, and which way he takes it
    const E0 = g.walkEdges[p.edge], legs = [{ e: p.edge, from: -(p.dir > 0 ? p.s : net.walkLen[p.edge] - p.s), up: p.dir > 0 }]; let d = net.walkLen[p.edge] + legs[0].from, n = p.dir > 0 ? E0.b : E0.a;
    for (const e of p.path) { const E = g.walkEdges[e], up = E.a === n; legs.push({ e, from: d, up }); d += net.walkLen[e]; n = up ? E.b : E.a; }
    // the mission counts her way as the crow flies (MissionRuntime.behind), so the box is put down by the same count: it stood 86 m off when she had come so far
    const end = g.walkEdges[p.path[p.path.length - 1]]; sampleAt(end.pts, net.walkCum[p.path[p.path.length - 1]], p.goal.s ?? 0, tmp); const ex = tmp[0], ez = tmp[1], all = hyp(ex - p.x, ez - p.z) || 1, want = A.share * all + 18; let best = -1, bd = 26;
    g.spots.forEach((q, i) => {
      const L = legs.find((l) => l.e === q.edge); if (!L || S.spotOwner[i] >= 0 || S.spotOwner[i] === SPOT_FURNITURE || this.list.has(`vendor:${i}`) || this.kindFor(i) !== null) return;
      const at = L.from + (L.up ? q.s : net.walkLen[q.edge] - q.s), off = Math.abs(all - hyp(ex - q.x, ez - q.z) - want); if (at < 30 || off >= bd) return;
      bd = off; best = i;
    });
    if (best < 0) this.ahead = null; else A.spot = best;
  }
  /** a game breaks up: all of them off, away from whom they fear */
  private bolt(v: Vendor, from: { x: number; z: number }) {
    for (const q of [v.ped!, ...v.crew]) if (q.alive) this.release(q, true, from.x, from.z);
    for (const q of v.watchers) if (q.alive) { q.vendor = undefined; if (q.state === 'watch') q.timer = 0; }
    this.closed.set(v.spot, this.S.t + 3600); this.list.delete(v.id); this.obsDirty = true;
    this.S.emit('vendorGone', { id: v.id, kind: v.kind, reason: 'police' });
  }
  notice(n: { kind: string; vendor: string; good?: string; share?: number; from?: string }): boolean {
    const S = this.S;
    if (n.kind === 'monteAhead') { this.ahead = { who: n.vendor, share: n.share ?? 0.2, t: 20 }; return true; }
    if (n.kind === 'monteScatter') { // the lookout has seen somebody (gameplay: the player; a story: whom he takes for the law); the shout is theirs to give
      this.ahead = null; const v = this.list.get(n.vendor || this.storyGame || ''), a = n.from ? S.peds.find((q) => q.scriptId === n.from) : undefined; if (!v || v.kind !== 'monte') return false;
      this.bolt(v, a ?? { x: S.focus.x, z: S.focus.z }); return true;
    }
    const v = this.list.get(n.vendor); if (!v || !v.ped) return false;
    if (n.kind === 'cartOverturned') { v.state = 'righting'; v.timer = S.rng.range(6, 10); for (const q of v.queue) if (q.alive && q.state === 'queue') q.timer = 0; v.queue = []; S.emit('vendorAct', { id: v.id, pedId: v.ped.id, act: 'right_cart' }); return true; }
    if (n.kind === 'vendorSale') { S.emit('vendorAct', { id: v.id, pedId: v.ped.id, act: 'serve', good: n.good ?? '' }); return true; }
    if (n.kind === 'monteFolded') {
      for (const q of [v.ped, ...v.crew]) if (q.alive) this.release(q, false);
      for (const q of v.watchers) if (q.alive) { q.vendor = undefined; if (q.state === 'watch') q.timer = 0; }
      this.list.delete(v.id); this.closed.set(v.spot, S.t + 3 * 3600);
      S.emit('vendorGone', { id: v.id, kind: v.kind, reason: 'folded' }); return true;
    }
    return false;
  }
  /** Physics moved a cart (shoved, not tipped): queue and avoidance follow it. */
  cartMoved(id: string, x: number, z: number, yaw: number): boolean {
    const v = this.list.get(id); if (!v) return false;
    v.cx = x; v.cz = z; v.cyaw = yaw; this.obsDirty = true; return true;
  }
  /** A vendor ped handed to gameplay (brawl) / given back. */
  setReleased(pedId: number, released: boolean) {
    for (const v of this.list.values()) if (v.ped?.id === pedId) { v.state = released ? 'released' : 'open'; if (!released) { v.ped.state = 'vendor'; v.ped.x = v.x; v.ped.z = v.z; v.ped.vendor = v.id; } }
  }

  get count() { return this.list.size; }
  byKind() { const o: Record<string, number> = {}; for (const v of this.list.values()) o[v.kind] = (o[v.kind] ?? 0) + 1; return o; }

  private writeViews() {
    const out = this.views, S = this.S; let n = 0;
    // (view objects and their crew arrays are reused in place; every field is present from the start, so they share one shape)
    for (const v of this.list.values()) {
      const o = out[n] ?? (out[n] = { id: '', kind: 'coffee_van', pedId: -1, crew: [], state: 'open', prop: null, cartX: 0, cartZ: 0, cartYaw: 0, open: false, umbrella: false, queue: 0, variant: 0, goods: '', dress: undefined, free: undefined });
      n++;
      o.id = v.id; o.kind = v.kind; o.pedId = v.ped?.id ?? -1; o.state = v.state; o.prop = v.def.prop;
      const cr = o.crew, src = v.crew;
      for (let i = 0; i < src.length; i++) cr[i] = src[i].id;
      while (cr.length > src.length) cr.pop();
      o.cartX = v.cx; o.cartZ = v.cz; o.cartYaw = v.cyaw; o.open = v.state === 'open' || v.state === 'serving';
      o.umbrella = v.def.rain === 'umbrella' && (S.weather === 'rain' || v.kind === 'hot_dog'); o.queue = v.queue.length;
      o.variant = v.dressVariant ?? v.variant; o.goods = v.goods; o.dress = v.dress; o.free = this.isFree(v.spot) || undefined;
    }
    while (out.length > n) out.pop();
  }
}
