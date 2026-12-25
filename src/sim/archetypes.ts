/**
 * NPC archetype runtime. Consumes the `content/npc_archetypes/*.json` slot schema from
 * NARRATIVE_BRIEF.md:
 *   { id, behaviour: walker|loiterer|vendor|commuter|driver|beat_cop|worker, palette[], wardrobe,
 *     props[], schedule[{from,to,area,activity}], density{day,night}, barks }
 * Optional extension (ignored by the narrative schema, honoured here): `params` with
 *   walkSpeed (m/s), jaywalk (0..1), hail (0..1, chance per minute to hail a cab), patience (s before honking),
 *   aggression (0..1), and for drivers `vehicle`: car|cab|truck|bus (else inferred from props).
 * Areas are named districts (table below), intersections ("W 34th St & 6th Ave") or a street name.
 */
import type { Network } from './network';

export type Behaviour = 'walker' | 'loiterer' | 'vendor' | 'commuter' | 'driver' | 'beat_cop' | 'worker' | 'critter';
export type VehicleKind = 'car' | 'cab' | 'truck' | 'bus' | 'police' | 'service' | 'emergency';
export interface ArchetypeDef {
  /** only in these weathers ('clear' | 'overcast' | 'rain'); without it: any (narrative) */
  weather?: string[];
  id: string; behaviour: Behaviour; palette?: string[]; wardrobe?: string; props?: string[];
  schedule?: { from: string; to: string; area?: string; activity?: string }[];
  density?: { day?: number; night?: number }; barks?: string;
  params?: { walkSpeed?: number; jaywalk?: number; hail?: number; patience?: number; aggression?: number; nerve?: number };
  vehicle?: VehicleKind;
  /** service/emergency drivers: the shared vehicle class (src/shared/traffic.ts) */
  vclass?: string;
}
export interface ArchetypeRt {
  def: ArchetypeDef; index: number; behaviour: Behaviour; vehicle: VehicleKind | null;
  walkSpeed: number; jaywalk: number; hail: number; patience: number; aggression: number; nerve: number;
  windows: { from: number; to: number; area: Area | null; activity: string }[];
}

/** Neutral defaults and test data. Generic bodies only; nothing narrative. */
export const BUILTIN_ARCHETYPES: ArchetypeDef[] = [
  { id: 'npc.commuter', behaviour: 'commuter', palette: ['#3a3f4b', '#7a6a55', '#c9c2b0'], wardrobe: 'Office clothes, jacket over the arm in the heat', props: ['newspaper'],
    schedule: [{ from: '07:00', to: '10:00', activity: 'commute' }, { from: '16:30', to: '19:30', activity: 'commute' }, { from: '10:00', to: '16:30', activity: 'errand' }],
    density: { day: 0.9, night: 0.15 }, barks: 'barks.commuter', params: { walkSpeed: 1.55, jaywalk: 0.45, hail: 0.08 } },
  { id: 'npc.worker_handcart', behaviour: 'worker', palette: ['#5b5246', '#8c7f6a'], wardrobe: 'Work shirt, apron, cap', props: ['handcart'],
    schedule: [{ from: '07:00', to: '18:00', area: 'Garment District', activity: 'work' }],
    density: { day: 0.5, night: 0.02 }, barks: 'barks.worker', params: { walkSpeed: 1.1, jaywalk: 0.55 } },
  { id: 'npc.shopper', behaviour: 'walker', palette: ['#a0522d', '#d2b48c', '#556b2f'], wardrobe: 'Summer dress or slacks, shopping bag', props: ['shopping_bag'],
    schedule: [{ from: '09:30', to: '20:00', activity: 'shop' }], density: { day: 0.8, night: 0.1 }, barks: 'barks.shopper', params: { walkSpeed: 1.25, jaywalk: 0.25, hail: 0.12 } },
  { id: 'npc.tourist', behaviour: 'walker', palette: ['#ff6347', '#fffacd', '#87ceeb'], wardrobe: 'Sun hat, camera, street map', props: ['camera', 'street_map'],
    density: { day: 0, night: 0 }, barks: 'barks.shopper', params: { walkSpeed: 1.0, jaywalk: 0.1 } }, // (placed by scenarios: the tourist crowds; narrative: shopper pool's tourist lines for now)
  { id: 'npc.loiterer', behaviour: 'loiterer', palette: ['#2f2f2f', '#6b4f3a'], wardrobe: 'Undershirt or open collar, slacks', props: [],
    density: { day: 0.35, night: 0.5 }, barks: 'barks.loiterer', params: { walkSpeed: 1.0, jaywalk: 0.6 } },
  { id: 'npc.beat_cop', behaviour: 'beat_cop', palette: ['#1f2a44', '#c0c0c0'], wardrobe: 'Generic dark-blue patrol uniform, cap', props: ['nightstick'],
    density: { day: 0.12, night: 0.1 }, barks: 'barks.beat_cop', params: { walkSpeed: 1.0, jaywalk: 0 } },
  { id: 'npc.vendor', behaviour: 'vendor', palette: ['#e8e2d0', '#8b0000'], wardrobe: 'White apron, paper hat', props: ['vendor_cart'],
    schedule: [{ from: '08:00', to: '21:00', activity: 'sell' }], density: { day: 0, night: 0 }, barks: 'barks.vendor' },
  // street vendors (vendors.ts places them; never ambient spawns). Content archetypes with the same ids override.
  { id: 'npc.cart_vendor', behaviour: 'vendor', palette: ['#ffffff', '#8b0000', '#2f4f4f'], wardrobe: 'White apron over shirtsleeves, paper cap, money belt', props: ['vendor_cart', 'tongs'], density: { day: 0, night: 0 } },
  { id: 'npc.grocer', behaviour: 'vendor', palette: ['#f2efe6', '#3b5323'], wardrobe: 'Grocer\'s apron, rolled sleeves, pencil behind the ear', props: ['paper_bags'], density: { day: 0, night: 0 } },
  { id: 'npc.flower_seller', behaviour: 'vendor', palette: ['#5b4a3a', '#c8b48a'], wardrobe: 'Cardigan, work apron, florist scissors on a string', props: ['flower_buckets'], density: { day: 0, night: 0 } },
  { id: 'npc.news_vendor', behaviour: 'vendor', palette: ['#3a3a3a', '#7a6a4a'], wardrobe: 'Flat cap, change apron, cardigan, cigarette', props: ['change_apron'], density: { day: 0, night: 0 } },
  { id: 'npc.shoeshine', behaviour: 'vendor', palette: ['#2e2e2e', '#6b4f2e'], wardrobe: 'Shirtsleeves, waistcoat, polish-stained rag', props: ['shine_box'], density: { day: 0, night: 0 } },
  { id: 'npc.peddler', behaviour: 'vendor', palette: ['#4a4a4a', '#8a7a5a'], wardrobe: 'Long raincoat lined with watches, or a folding case', props: ['peddler_case'], density: { day: 0, night: 0 } },
  { id: 'npc.monte_dealer', behaviour: 'vendor', palette: ['#5a2a2a', '#d0c090'], wardrobe: 'Leisure suit, open collar, gold chain, quick hands', props: ['cardboard_box', 'cards'], density: { day: 0, night: 0 } },
  { id: 'npc.monte_shill', behaviour: 'vendor', palette: ['#3a4a5a', '#b0a080'], wardrobe: 'Ordinary office clothes, too eager', density: { day: 0, night: 0 } },
  { id: 'npc.monte_lookout', behaviour: 'vendor', palette: ['#2a2a2a', '#7a7a7a'], wardrobe: 'Windbreaker, hands in pockets, watching the corner', density: { day: 0, night: 0 } },
  { id: 'npc.pigeon_feeder', behaviour: 'loiterer', palette: ['#5a5348', '#3c3a36', '#8a8070'], wardrobe: 'Old man, overcoat even in summer, paper bag of bread crumbs', props: ['bread_bag'],
    schedule: [{ from: '08:00', to: '18:00', activity: 'feed pigeons' }], density: { day: 0.03, night: 0 }, barks: 'barks.park', params: { walkSpeed: 0.8, jaywalk: 0.2 } },
  { id: 'npc.dog_walker', behaviour: 'walker', palette: ['#4a5a6a', '#8a7a5a', '#3a3a3a'], wardrobe: 'Adult in a car coat or cardigan, a leash in one hand', props: ['leash'],
    density: { day: 0, night: 0 }, barks: 'barks.park', params: { walkSpeed: 1.0, jaywalk: 0.1 } }, // (park.ts spawns them, with a dog on the leash)
  { id: 'npc.mounted_officer', behaviour: 'beat_cop', palette: ['#1f2a44', '#5a3e2b'], wardrobe: 'Generic mounted-patrol uniform and helmet, on a bay horse', props: ['horse'],
    schedule: [{ from: '10:00', to: '22:00', area: 'Times Square' }, { from: '10:00', to: '22:00', area: 'Herald Square' }, { from: '10:00', to: '22:00', area: 'Penn Station' }],
    density: { day: 0.02, night: 0.01 }, barks: 'barks.beat_cop', params: { walkSpeed: 1.25, jaywalk: 0, nerve: 0.95 } },
  { id: 'npc.police_officer', behaviour: 'beat_cop', palette: ['#1f2a44', '#c0c0c0'], wardrobe: 'Generic dark-blue patrol uniform, cap', props: ['nightstick'],
    density: { day: 0, night: 0 }, barks: 'barks.beat_cop', params: { walkSpeed: 1.2, jaywalk: 0, nerve: 0.95 } },
  { id: 'npc.police_driver', behaviour: 'driver', vehicle: 'police', props: ['police'], density: { day: 0, night: 0 }, barks: 'barks.police_radio', params: { patience: 4, aggression: 0.6 } },
  // Service and emergency traffic (generic; nothing narrative)
  { id: 'npc.mail_carrier', behaviour: 'driver', vehicle: 'service', vclass: 'mail_truck', schedule: [{ from: '08:00', to: '17:30', activity: 'deliver' }], density: { day: 0.1, night: 0 }, params: { patience: 8, aggression: 0.2 } },
  { id: 'npc.soft_serve', behaviour: 'driver', vehicle: 'service', vclass: 'ice_cream', schedule: [{ from: '12:00', to: '21:00', activity: 'sell' }], density: { day: 0.06, night: 0 }, params: { patience: 10, aggression: 0.1 } },
  { id: 'npc.traffic_agent', behaviour: 'walker', palette: ['#6b4f2e', '#c8b48a'], wardrobe: 'Generic brown traffic-agent uniform, ticket book', props: ['ticket_book'],
    schedule: [{ from: '08:00', to: '18:00', activity: 'enforce' }], density: { day: 0.03, night: 0 }, params: { walkSpeed: 1.1, jaywalk: 0, nerve: 0.5 } },
  { id: 'npc.tow_driver', behaviour: 'driver', vehicle: 'service', vclass: 'tow_truck', density: { day: 0, night: 0 }, params: { patience: 6, aggression: 0.4 } },
  { id: 'npc.street_sweeper', behaviour: 'driver', vehicle: 'service', vclass: 'street_sweeper', density: { day: 0, night: 0 }, params: { patience: 20, aggression: 0 } },
  { id: 'npc.emt_driver', behaviour: 'driver', vehicle: 'emergency', vclass: 'ambulance', density: { day: 0, night: 0 }, params: { patience: 3, aggression: 0.7 } },
  { id: 'npc.fire_driver', behaviour: 'driver', vehicle: 'emergency', vclass: 'fire_engine', density: { day: 0, night: 0 }, params: { patience: 3, aggression: 0.6 } },
  // Wildlife (behaviour 'critter': flocks and swarms run by src/sim/wildlife.ts, not as pedestrians)
  { id: 'npc.pigeon_flock', behaviour: 'critter', palette: ['#8C8C8C', '#4B0082'], wardrobe: 'Pigeons', schedule: [{ from: '05:00', to: '21:00', activity: 'loiter' }], density: { day: 0.5, night: 0 } },
  { id: 'npc.rat_swarm', behaviour: 'critter', palette: ['#3B3B3B'], wardrobe: 'Rats', schedule: [{ from: '00:00', to: '24:00', activity: 'loiter' }], density: { day: 0.1, night: 0.4 } },
  // Drivers (vehicle archetypes)
  { id: 'npc.driver_private', behaviour: 'driver', vehicle: 'car', density: { day: 1, night: 0.6 }, barks: 'barks.driver', params: { patience: 6, aggression: 0.4 } },
  { id: 'npc.cab_driver', behaviour: 'driver', vehicle: 'cab', props: ['cab'], density: { day: 0.8, night: 1 }, barks: 'barks.cabbie', params: { patience: 3, aggression: 0.8 } },
  { id: 'npc.delivery_driver', behaviour: 'driver', vehicle: 'truck', props: ['truck'], schedule: [{ from: '05:00', to: '19:00', area: 'Garment District', activity: 'deliver' }, { from: '06:00', to: '18:30', area: 'Madison Square', activity: 'deliver' }, { from: '19:00', to: '21:30', area: 'Madison Square', activity: 'deliver' }], // (evening: beer and linen drops to the bars and restaurants on 23rd; the toy and wholesale blocks round the Flatiron and 200 Fifth: trucks all day)
    density: { day: 0.45, night: 0.08 }, barks: 'barks.trucker', params: { patience: 5, aggression: 0.5 } },
  { id: 'npc.bus_driver', behaviour: 'driver', vehicle: 'bus', props: ['bus'], density: { day: 0.35, night: 0.12 }, barks: 'barks.bus', params: { patience: 8, aggression: 0.2 } },
];

const BEHAVIOURS: Behaviour[] = ['walker', 'loiterer', 'vendor', 'commuter', 'driver', 'beat_cop', 'worker', 'critter'];
const DEFAULT_SPEED: Record<Behaviour, number> = { walker: 1.3, loiterer: 1.0, vendor: 1.0, commuter: 1.5, driver: 0, beat_cop: 1.0, worker: 1.1, critter: 0 };
/** Courage by behaviour (gameplay: who runs to a call box, who freezes). */
const DEFAULT_NERVE: Record<Behaviour, number> = { walker: 0.35, loiterer: 0.55, vendor: 0.5, commuter: 0.4, driver: 0.45, beat_cop: 0.9, worker: 0.55, critter: 0 };
const DEFAULT_JAY: Record<Behaviour, number> = { walker: 0.3, loiterer: 0.5, vendor: 0.2, commuter: 0.45, driver: 0, beat_cop: 0, worker: 0.5, critter: 0 };

export function parseTime(s: string): number {
  const m = /^(\d{1,2}):(\d{2})$/.exec(s.trim());
  if (!m) throw new Error(`bad time "${s}"`);
  if (+m[1] === 24 && +m[2] === 0) return 1440; // "24:00" = end of day
  return (+m[1] % 24) * 60 + +m[2];
}
/** Is minute-of-day t inside [from, to) (wrapping past midnight)? */
export function inWindow(t: number, from: number, to: number) { return from <= to ? t >= from && t < to : t >= from || t < to; }

/** Validate one archetype JSON; returns a list of problems (empty = ok). */
export function validateArchetype(d: any): string[] {
  const e: string[] = [];
  if (typeof d?.id !== 'string' || !/^npc\.[a-z0-9_]+$/.test(d.id)) e.push(`id must be "npc.snake_case" (got ${JSON.stringify(d?.id)})`);
  if (!BEHAVIOURS.includes(d?.behaviour)) e.push(`${d?.id}: behavior must be one of ${BEHAVIOURS.join('|')}`);
  for (const w of d?.schedule ?? []) { try { parseTime(w.from); parseTime(w.to); } catch (x) { e.push(`${d?.id}: ${(x as Error).message}`); } }
  for (const k of ['day', 'night'] as const) if (d?.density?.[k] !== undefined && !(d.density[k] >= 0 && d.density[k] <= 1)) e.push(`${d?.id}: density.${k} must be 0..1`);
  return e;
}

// ------------------------------------------------------------------ areas
export interface Area { name: string; minX: number; maxX: number; minZ: number; maxZ: number }
/** Named districts as [west avenue, east avenue, south street, north street]. */
const DISTRICTS: Record<string, [string, string, number, number]> = {
  'garment district': ['9th Avenue', '6th Avenue', 34, 42],
  'flower district': ['7th Avenue', '6th Avenue', 26, 29],
  'fur district': ['8th Avenue', '7th Avenue', 27, 30],
  'herald square': ['7th Avenue', '5th Avenue', 33, 36],
  'times square': ['8th Avenue', '6th Avenue', 41, 44],
  '42nd street': ['8th Avenue', '5th Avenue', 41, 43],
  'eighth avenue strip': ['9th Avenue', '7th Avenue', 38, 44],
  'madison square': ['6th Avenue', 'Madison Avenue', 22, 26],
  'flatiron': ['6th Avenue', 'Park Avenue South', 19, 26],
  'penn station': ['8th Avenue', '7th Avenue', 31, 33],
  'chelsea': ['9th Avenue', '7th Avenue', 19, 29],
  'koreatown': ['6th Avenue', '5th Avenue', 31, 33],
  'bryant park': ['6th Avenue', '5th Avenue', 40, 42],
  'murray hill': ['Madison Avenue', '3rd Avenue', 34, 42],
  'tenderloin': ['7th Avenue', '5th Avenue', 23, 42],
  'grand central': ['Vanderbilt Avenue', 'Lexington Avenue', 41, 45],
  "hell's kitchen": ['11th Avenue', '9th Avenue', 34, 45],
  'broadway wholesale': ['6th Avenue', '5th Avenue', 26, 31],
};

export function normalizeStreet(s: string): string {
  let n = s.trim().replace(/\./g, '');
  n = n.replace(/^W(est)?\s+/i, 'West ').replace(/^E(ast)?\s+/i, 'East ');
  n = n.replace(/\s+St(reet)?$/i, ' Street').replace(/\s+Ave(nue)?$/i, ' Avenue');
  if (/^(Sixth Avenue|Avenue of the Americas)$/i.test(n)) n = '6th Avenue';
  const ord: Record<string, string> = { Fifth: '5th', Seventh: '7th', Eighth: '8th', Ninth: '9th', Third: '3rd' };
  n = n.replace(/^(Fifth|Seventh|Eighth|Ninth|Third) /, (_m, w) => `${ord[w]} `);
  return n;
}

export class AreaResolver {
  private aveX = new Map<string, number>();
  private streetZ = new Map<number, number>();
  constructor(net: Network) {
    const xs = new Map<string, number[]>(), zs = new Map<number, number[]>();
    net.g.roads.forEach((r) => {
      const name = net.g.names[r.name];
      const p = r.pts;
      for (let k = 0; k < p.length; k += 2) {
        if (/Avenue|Broadway/.test(name) && !/Street$/.test(name)) (xs.get(name) ?? xs.set(name, []).get(name)!).push(p[k]);
        const m = /^(?:East|West) (\d+)(?:st|nd|rd|th) Street$/.exec(name);
        if (m) (zs.get(+m[1]) ?? zs.set(+m[1], []).get(+m[1])!).push(p[k + 1]);
      }
    });
    const med = (a: number[]) => a.sort((x, y) => x - y)[a.length >> 1];
    for (const [k, v] of xs) this.aveX.set(k, med(v));
    for (const [k, v] of zs) this.streetZ.set(k, med(v));
  }
  private stZ(n: number): number | undefined {
    if (this.streetZ.has(n)) return this.streetZ.get(n);
    // interpolate/extrapolate at ~80 m per block
    const keys = [...this.streetZ.keys()].sort((a, b) => a - b);
    if (!keys.length) return undefined;
    const near = keys.reduce((b, k) => (Math.abs(k - n) < Math.abs(b - n) ? k : b), keys[0]);
    return this.streetZ.get(near)! - (n - near) * 80;
  }
  /** A numbered avenue outside the data (9th, 10th, 11th): ~285 m per avenue west of the nearest one we have. */
  private aveByNumber(name: string): number | undefined {
    const m = /^(\d+)(?:st|nd|rd|th) Avenue$/.exec(name); if (!m) return undefined;
    let best: [number, number] | undefined;
    for (const [k, x] of this.aveX) { const q = /^(\d+)(?:st|nd|rd|th) Avenue$/.exec(k); if (q && (!best || Math.abs(+q[1] - +m[1]) < Math.abs(best[0] - +m[1]))) best = [+q[1], x]; }
    return best ? best[1] - (+m[1] - best[0]) * 285 : undefined;
  }
  resolve(area: string | undefined): Area | null {
    if (!area) return null;
    const key = area.trim().toLowerCase();
    const d = DISTRICTS[key];
    if (d) {
      // avenues outside the data (e.g. 9th Ave) fall back to ~270 m beyond the other bound
      let x0 = this.aveX.get(d[0]) ?? this.aveByNumber(d[0]), x1 = this.aveX.get(d[1]) ?? this.aveByNumber(d[1]);
      if (x0 === undefined && x1 !== undefined) x0 = x1 - 400;
      if (x1 === undefined && x0 !== undefined) x1 = x0 + 400;
      const zS = this.stZ(d[2]), zN = this.stZ(d[3]);
      if (x0 === undefined || x1 === undefined || zS === undefined || zN === undefined) return null;
      return { name: area, minX: Math.min(x0, x1), maxX: Math.max(x0, x1), minZ: Math.min(zS, zN), maxZ: Math.max(zS, zN) };
    }
    const parts = area.split('&').map((p) => normalizeStreet(p));
    if (parts.length === 2) {
      const pick = (n: string): { x?: number; z?: number } => {
        if (this.aveX.has(n)) return { x: this.aveX.get(n) };
        const m = /^(?:East|West) (\d+)/.exec(n); if (m) return { z: this.stZ(+m[1]) };
        return {};
      };
      const a = pick(parts[0]), b = pick(parts[1]);
      const x = a.x ?? b.x, z = a.z ?? b.z;
      if (x !== undefined && z !== undefined) return { name: area, minX: x - 100, maxX: x + 100, minZ: z - 100, maxZ: z + 100 };
    }
    return null; // unknown area: treated as "anywhere" by the caller, and reported by validate
  }
}

export function contains(a: Area, x: number, z: number) { return x >= a.minX && x <= a.maxX && z >= a.minZ && z <= a.maxZ; }

const RAIN_ONLY = ['rain'];
export class ArchetypeRegistry {
  readonly list: ArchetypeRt[] = [];
  readonly warnings: string[] = [];
  /** the weather now (Simulation.step) */
  weather = 'clear';
  constructor(readonly areas: AreaResolver) {}
  register(defs: ArchetypeDef[]) {
    for (const given of defs) {
      // The game's own files (content/npc_archetypes) carry the same ids as some built-ins and say who these people are;
      // what they leave out (how fast, how patient, whether they hail cabs, what they drive) stays the built-in's. A
      // driver's share of the traffic is the sim's to tune, so that stays too.
      const old = this.list.find((a) => a.def.id === given?.id)?.def;
      const d: ArchetypeDef = old ? { ...given, params: { ...old.params, ...given.params }, vehicle: given.vehicle ?? old.vehicle, vclass: given.vclass ?? old.vclass, density: old.behaviour === 'driver' ? old.density : given.density } : given;
      const errs = validateArchetype(d);
      if (errs.length) { this.warnings.push(...errs); continue; }
      const behaviour = d.behaviour;
      const vehicle: VehicleKind | null = behaviour !== 'driver' ? null
        : d.vehicle ?? ((['cab', 'truck', 'bus'] as VehicleKind[]).find((k) => d.props?.some((q) => new RegExp(`\\b${k}\\b`).test(q))) ?? 'car'); // ("box truck", "cab (vehicle_role.cab)")
      const windows = (d.schedule ?? []).map((w) => {
        const area = this.areas.resolve(w.area);
        if (w.area && !area) this.warnings.push(`${d.id}: unknown area "${w.area}" (treated as anywhere)`);
        return { from: parseTime(w.from), to: parseTime(w.to), area, activity: w.activity ?? '' };
      });
      const rt: ArchetypeRt = {
        def: d, index: 0, behaviour, vehicle,
        walkSpeed: d.params?.walkSpeed ?? DEFAULT_SPEED[behaviour], jaywalk: d.params?.jaywalk ?? DEFAULT_JAY[behaviour],
        hail: d.params?.hail ?? 0, patience: d.params?.patience ?? 5, aggression: d.params?.aggression ?? 0.4, nerve: d.params?.nerve ?? DEFAULT_NERVE[behaviour], windows,
      };
      const existing = this.list.findIndex((a) => a.def.id === d.id);
      if (existing >= 0) { rt.index = existing; this.list[existing] = rt; } else { rt.index = this.list.length; this.list.push(rt); }
    }
  }
  /** Spawn weight of an archetype at a place and minute of day. */
  weight(a: ArchetypeRt, x: number, z: number, minute: number): number {
    const w0 = a.def.weather ?? (a.def.id === 'npc.rain_pedestrian' ? RAIN_ONLY : null); if (w0 && !w0.includes(this.weather)) return 0; // (raincoats and bonnets: only when it rains)
    const day = minute >= 6 * 60 && minute < 20 * 60;
    const dens = day ? a.def.density?.day ?? 0.5 : a.def.density?.night ?? 0.2;
    if (!a.windows.length) return dens;
    let best = 0;
    for (const w of a.windows) {
      if (!inWindow(minute, w.from, w.to)) continue;
      best = Math.max(best, !w.area || contains(w.area, x, z) ? 1 : 0.15);
    }
    return dens * best;
  }
  activity(a: ArchetypeRt, minute: number): string {
    for (const w of a.windows) if (inWindow(minute, w.from, w.to)) return w.activity;
    return '';
  }
  pick(filter: (a: ArchetypeRt) => boolean, x: number, z: number, minute: number, r: number): ArchetypeRt | null {
    let total = 0;
    for (const a of this.list) if (filter(a)) total += this.weight(a, x, z, minute);
    if (total <= 0) return null;
    let t = r * total;
    for (const a of this.list) if (filter(a)) { t -= this.weight(a, x, z, minute); if (t <= 0) return a; }
    return null;
  }
}
