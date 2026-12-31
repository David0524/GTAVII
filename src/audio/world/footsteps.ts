/**
 * Footsteps. Player and named characters: from the characters workstream's animation events
 * (`footstep(e)`; shape requested in ENGINE_REQUESTS). Ambient pedestrians: the nearest few walk
 * with procedurally timed steps from their sim speed (cadence 1.6 + 0.25*v Hz) until the
 * character renderer emits real events. Surface from the world: steel over subway gratings,
 * asphalt on the roadway, concrete on sidewalks, earth in parks; interiors by kind.
 */
import type { Env } from '../env';
import type { Vec3 } from '../config';
import type { Grating } from './subway';
import { Rng } from '../worklets/dsp';
import { hyp } from '../core/hyp';

/** Footstep surfaces; the last six come from the movement brief (characters/engine pass them explicitly). */
export type Surface = 'concrete' | 'asphalt' | 'grating' | 'park' | 'wood' | 'tile' | 'granite' | 'subwaytile' | 'stoop' | 'iron' | 'rung' | 'gravel' | 'carpet' | 'lino';
interface PedLike { id: number; x: number; y: number; z: number; speed: number }

const INTERIOR_SURFACE: Record<string, Surface> = { diner: 'tile', sro: 'tile', bar: 'wood', precinct: 'tile', loft: 'wood', cinema: 'wood', shop: 'tile', subway: 'subwaytile', stairwell: 'concrete',
  home: 'wood', tenement: 'lino', office: 'lino', office_lobby: 'granite', hotel_lobby: 'carpet', apartment_lobby: 'tile', hospital: 'lino', station: 'granite', concourse: 'granite', church: 'granite', cinema_lobby: 'carpet', pool_hall: 'wood', gym: 'wood', union_hall: 'wood', garage: 'concrete', laundromat: 'lino', deli: 'tile', bodega: 'lino', clothing: 'carpet', fur_showroom: 'carpet', garment_showroom: 'wood', hardware: 'wood', shoe_repair: 'wood', tailor: 'wood', newsstand: 'lino', beauty: 'lino', barber: 'tile' };
/** The furnished rooms' own floors (interiors' src/interiors/gen/heroes: the material each room is built with). */
const ROOM_SURFACE: Record<string, Surface> = { 'interior.corwin_lobby': 'carpet', 'interior.corwin_floor11': 'wood', 'interior.corwin_9f': 'wood', 'interior.corwin_basement': 'concrete', 'interior.arden_lobby': 'tile', 'interior.arden_back_stairs': 'concrete', 'interior.station_house_desk': 'granite', 'interior.carmen_apartment': 'lino', 'interior.penn_south_delphine': 'wood', 'interior.varelas_apartment': 'wood', 'interior.varelas_office': 'wood', 'interior.varelas_vault': 'concrete', 'interior.feld_loft': 'wood', 'interior.shamrock_rail': 'wood', 'interior.royal_cafeteria': 'tile', 'interior.herald_lunch_counter': 'tile', 'interior.bank_branch': 'granite', 'interior.lisle_office': 'granite', 'interior.penn_station_concourse': 'granite', 'interior.pennington_er': 'lino', 'interior.velvet_moon_lobby': 'carpet', 'interior.velvet_moon_auditorium': 'carpet', 'interior.fifth_ave_tower': 'granite', 'interior.grand_central_concourse': 'granite', 'interior.grand_central_waiting_room': 'granite', 'interior.mad_toy_center': 'granite', 'interior.mad_telegraph': 'granite', 'interior.western_reunion': 'granite', 'interior.mcalpin_lobby': 'granite', 'interior.mad_prow_cigar': 'tile' };

/** Outdoor surfaces that hold puddles. */
const WET_OK = new Set<Surface>(['concrete', 'asphalt', 'park', 'granite', 'stoop']);

export class Footsteps {
  private phase = new Map<number, number>();
  private gratingGrid = new Map<number, Grating[]>();
  private rng = new Rng(55);
  stats = { steps: 0, external: 0, splashes: 0, wetSteps: 0, followed: 0 };

  constructor(private env: Env, gratings: Grating[]) {
    for (const g of gratings) { const k = this.key(g.x, g.z); let a = this.gratingGrid.get(k); if (!a) this.gratingGrid.set(k, (a = [])); a.push(g); }
  }
  private key(x: number, z: number) { return Math.floor(x / 20) * 100003 + Math.floor(z / 20); }

  surfaceAt(x: number, z: number): Surface {
    if (this.env.interior && this.env.interiorId && ROOM_SURFACE[this.env.interiorId]) return ROOM_SURFACE[this.env.interiorId];
    if (this.env.interior) return INTERIOR_SURFACE[this.env.interior] ?? 'tile';
    const a = this.gratingGrid.get(this.key(x, z)); if (a) for (const g of a) if (Math.abs(g.x - x) < 1.2 && Math.abs(g.z - z) < 2.2) return 'grating';
    if (this.env.geo.inPark(x, z)) return 'park';
    const ns = this.env.geo.nearestStreet(x, z, 40);
    if (ns && ns.d < ns.street.w / 2) return 'asphalt';
    if (ns && ns.d < ns.street.w / 2 + 0.45) return 'granite'; // the kerbstone at the sidewalk edge
    return 'concrete';
  }

  /** External footstep event (player/characters). Unknown fields are tolerated. */
  footstep(e: { position?: Vec3; x?: number; y?: number; z?: number; surface?: string; intensity?: number; run?: boolean; who?: string }) {
    const p: Vec3 = e.position ?? [e.x ?? 0, e.y ?? 0, e.z ?? 0];
    // The game says 'concrete' for every floor (main.ts setGround), so that word means "don't know": look it up. Concrete is
    // what the lookup gives on a sidewalk anyway.
    const said = normSurface(e.surface), surf = said && said !== 'concrete' ? said : this.surfaceAt(p[0], p[2]);
    this.stats.external++;
    this.step(p, surf, e.intensity ?? (e.run ? 1 : 0.7), e.who === 'player' ? 7 : 4);
  }

  private step(p: Vec3, surf: Surface, intensity: number, priority: number) {
    this.stats.steps++;
    this.env.oneShot(`step.${surf}`, { category: 'footstep', gain: 0.45 * intensity, at: [p[0], Math.max(0.05, p[1]), p[2]], priority, rate: this.rng.range(0.94, 1.06) });
    // Wet streets: some footfalls land in a puddle (more of them the wetter it is; never indoors or on a grating).
    const wet = this.env.weather.wet;
    // The film of water under every sole, growing with the wet (none under an awning's dry strip).
    if (wet > 0.12 && !this.env.interior && WET_OK.has(surf) && surf !== 'park') { this.stats.wetSteps++; this.env.oneShot('step.wet', { category: 'footstep', gain: 0.74 * intensity * Math.min(1, wet * 1.2) * (1 - 0.7 * this.env.cover), at: [p[0], Math.max(0.05, p[1]), p[2]], priority: priority - 1, rate: this.rng.range(0.9, 1.1) }); }
    // The player (priority 7) finds puddles often; ambient walkers mostly step round them (a crowd of splashes is a din).
    const player = priority >= 7, pr = (player ? 0.45 : 0.12) * wet;
    if (wet > 0.3 && !this.env.interior && WET_OK.has(surf) && this.rng.next() < pr) { this.stats.splashes++; this.env.oneShot('splash.foot', { category: 'footstep', gain: (player ? 0.4 : 0.25) * intensity, at: [p[0], Math.max(0.05, p[1]), p[2]], priority, rate: this.rng.range(0.9, 1.1) }); }
  }

  /**
   * Somebody the player is following on foot (M9: "I can hear his shoes from here"): his own leather soles, thin and clear from 16 to 55 m, gone by 70, from where he
   * walks and at his pace; the left heel is loose and taps again a moment later. So his steps also tell how far off he is.
   */
  followed: () => { id: number; x: number; z: number; speed: number } | null = () => null; private tailPh = 0; private left = false;
  private followedSteps(dt: number, lx: number, lz: number): number {
    const q = this.followed(); if (!q || q.speed <= 0.3) return q ? q.id : -1; const d = hyp(q.x - lx, q.z - lz); this.tailPh += (1.5 + q.speed * 0.28) * dt; if (this.tailPh < 1) return q.id; this.tailPh %= 1; this.left = !this.left; if (d >= 70) return q.id;
    const at: Vec3 = [q.x, this.env.vm.listener.position[1] - 1.5, q.z], g = 0.6 * Math.min(1, (70 - d) / 15) * (d < 8 ? 0.6 : 1); this.stats.followed++;
    this.env.oneShot('step.concrete', { category: 'crowd', gain: g, at, rate: this.rng.range(1.12, 1.18), priority: 6, wet: 0.7 }); if (this.left) this.env.oneShot('step.concrete', { category: 'crowd', gain: g * 0.4, at, rate: 1.5, delay: 0.055, priority: 5, wet: 0.7 });
    return q.id;
  }
  /** Procedural steps for the nearest ambient pedestrians. */
  private nP: PedLike[] = new Array(8); private nD = new Float64Array(8);
  /** `indoor`: the people inside the room the player is in (the sim's occupants). */
  update(dt: number, peds: readonly unknown[] | null, indoor?: readonly unknown[]) {
    if (!peds || !this.env.live) return;
    const __p1 = this.env.vm.listener.position, lx = __p1[0], lz = __p1[2];
    const K = this.env.q.name === 'low' ? 2 : this.env.q.name === 'medium' ? 3 : 5;
    const his = this.followedSteps(dt, lx, lz);
    // The K nearest walkers, by insertion into fixed scratch arrays (no per-frame allocation: PERF's churn sampling).
    const nP = this.nP, nD = this.nD; let nn = 0;
    for (let s = 0; s < 2; s++) for (const q of (s ? indoor ?? [] : peds) as PedLike[]) { const d = hyp(q.x - lx, q.z - lz); if (d >= 16 || q.speed <= 0.3 || q.id === his || (s && Math.abs(q.y - __p1[1] + 1.6) > 3)) continue;
      if (nn < K) nn++; else if (d >= nD[K - 1]) continue;
      let i = nn - 1; while (i > 0 && nD[i - 1] > d) { nD[i] = nD[i - 1]; nP[i] = nP[i - 1]; i--; } nD[i] = d; nP[i] = q; }
    for (let k = 0; k < nn; k++) { const p = nP[k];
      const cad = 1.6 + p.speed * 0.25; let ph = (this.phase.get(p.id) ?? this.rng.next()) + cad * dt;
      if (ph >= 1) { ph -= 1; this.step([p.x, p.y, p.z], this.surfaceAt(p.x, p.z), Math.min(1, 0.4 + p.speed * 0.25), 3); }
      this.phase.set(p.id, ph);
    }
    if (this.phase.size > 200) this.phase.clear();
    let n = 0; for (const q of peds as PedLike[]) if (Math.abs(q.x - lx) < 25 && Math.abs(q.z - lz) < 25) n++;
    this.env.peds.near = Math.min(1, n / 18); this.env.peds.fromSim = true;
  }
}

const ALIASES: Record<string, Surface> = { carpet: 'carpet', rug: 'carpet', lino: 'lino', linoleum: 'lino', terrazzo: 'granite', marble: 'granite', kerb: 'granite', curb: 'granite', granite: 'granite', tar: 'gravel', roof: 'gravel', gravel: 'gravel', fire_escape: 'iron', fireescape: 'iron', metal: 'iron', iron: 'iron', ladder: 'rung', rung: 'rung', stoop: 'stoop', wood_stoop: 'stoop', subway_tile: 'subwaytile', subwaytile: 'subwaytile', tile: 'tile', wood: 'wood', concrete: 'concrete', sidewalk: 'concrete', asphalt: 'asphalt', road: 'asphalt', grating: 'grating', grate: 'grating', park: 'park', grass: 'park', dirt: 'park' };
/** Callers may name surfaces their own way; unknown names fall back to the world lookup. */
function normSurface(s: string | undefined): Surface | undefined { return s ? ALIASES[s.toLowerCase().replace(/[\s-]/g, '_')] : undefined; }
