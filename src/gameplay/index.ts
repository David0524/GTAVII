/**
 * Gameplay systems for Tenderloin '74: health and damage, combat and weapons, the police response
 * (witnesses → call boxes → precinct reports → response → bribes), items, money, shops, wardrobe,
 * payphones and breakable props. Integration contract: docs/briefs/GAMEPLAY_BRIEF.md. Everything is
 * event-based; no other stream's internals are imported. The core runs headless (tests) and in the
 * `?gameplay=1` test scene.
 *
 * Units: metres, seconds, world frame of src/shared/geo.ts; MONEY IS INTEGER CENTS everywhere here.
 */
import { BoxWorld } from './core/boxworld';
import { Emitter } from './core/events';
import { Rng } from './core/rng';
import { norm, wrapAngle, type V3 } from './core/vec';
import type { WorldQuery } from './core/world';
import { DEFAULT_CONTENT } from './data/defaults';
import type { GameplayContent, GarmentDef, ItemDef, OutfitDef, ShopDef, WeaponDef } from './data/schema';
import { HealthSystem, pedestrianImpactDamage, occupantImpactDamage, fallDamage, type DamageType, type Region } from './health/Health';
import { Registry } from './items/registry';
import { Inventory } from './items/inventory';
import { Shops } from './items/shop';
import { Wardrobe } from './items/wardrobe';
import { Phones } from './items/phone';
import { Props, PROP_DEFS, type PropType } from './props/props';
import { FurnitureStream, type FurnitureItem } from './props/furniture';
import { Teach, SPRINT_TEACH_M } from './meta/teach';
import { Collectibles, type CollectibleSpot } from './meta/collectibles';
import { LEGACY_ITEM_IDS } from './data/narrativeAdapter';
import { us } from './core/usText';
import { Pocketbook, type ContactLine, type JobLine, type AddressLine, type StoryEventKind, type PocketTable } from './meta/notebook';
import { PhoneDirectory, SlipBox, CallLines, fillSlip, whyNotText, DIME_CENTS, type Slip, type CallContext, type CantCall } from './meta/phoneDirectory';
import { RandomEvents, NEW_GAME_GRACE_MIN, fromContentTrigger, latePay, type EventTrigger } from './meta/randomEvents';
import { type HerdSpec, type HerdState, type SootheState, SOOTHE, startHerd, stepHerd, startSoothe, stepSoothe } from './missions/horse';
import { eaten } from './items/edible';
import { Regulars, type FoodFile } from './meta/regulars';
import { CityAnswers, type DeedKind, type NextDay } from './meta/cityAnswers';
import type { GunState } from './items/guns';
import { BLADE, FIGHT, FAIR_START_S, WARD_HURT, WAVE_BREATH_S, type CombatObjective, type NarrativeCombat, ITEM_WEAPON, fighterFor, withNarrative, spawnRing, waves as combatWaves } from './missions/combat';
import { heightAt, CURB_HEIGHT } from '../shared/terrain';
import { MeleeSystem, HOLDUP_STAGGER, MAX_LUNGE, type AttackKind, type FighterProfile } from './combat/melee';
import { CoverSystem, type CoverPoint } from './combat/cover';
import { Aim, type AimTarget, type AssistLevel, type Limb, lockRangeFor } from './combat/aim';
import { Lesson, LESSON_HURT, roundsFor } from './combat/lesson';
import { CombatAI, PATIENCE, PATIENCE_LEARN, LEARN_WARN, PATIENCE_MISS, type Faction, type CombatTarget, type Agent } from './combat/ai';
import { Gun, NEUTRAL_MODS, type ShooterMods, type ShotRay } from './combat/weapons';
import { humanoidHitbox, resolveShots, type ActorHitbox, type ShotResult, type TyreShape } from './combat/ballistics';
import { Witnesses, type ReportPoint } from './police/witnesses';
import { merge as mergeDesc, match, describeText, observe } from './police/description';
import { RoomFloor } from './police/roomFloor';
import { Police, SPEC, expectedBribe as expectedBribeOf, type PublicRoom, type SuspectCtx, type UnitKind } from './police/police';
import { radiusOf as radiusOfCrime, type Crime, type CrimeKind } from './police/crime';
import type { Appearance } from './police/description';
import type { AgentCommand, AgentPort, PedSnapshot } from './police/ports';
import { Outcomes, type Release } from './outcomes';
import { conceal, rollShot, TIERS, JAM_CLEAR, DEFAULT_GUN, lootGun, type Concealment } from './items/guns';
import { stepStamina } from './player/stamina';
import { learn, effects as skillFx } from './player/skills';
import { migrate, SAVE_VERSION, type SaveV3 } from './save';
import { vehicleLook, type PlayerVehicle } from './appearance';
import { TimeKeeper, restQuality, type CantSleep } from './time';
import { Cars, type EntryMethod } from './cars/theft';
import { FireSystem } from './props/fire';
import { TICKET, TICKET_MAJOR, Ownership } from './cars/ownership';
import { ramOutcome } from './cars/theft';
import { Stats } from './meta/stats';
import { Stealth } from './stealth/stealth';
import { Book } from './economy/book';
import { Pool } from './arcade/pool';
import { Rhythm } from './arcade/rhythm';
import { Seating, type Guest, type Table } from './economy/seating';
import { Tells, type TellSubject } from './economy/tells';
import { marketPlan, banquetPlan, roomRound, saboteurScene, specRoom, type MarketSpec, type PerkSpec, type DeferredSpec } from './data/sideAdapter';
import { startRace, stepRace, type RaceState } from './missions/race';
import { judgePhoto, type PhotoObjective, carBetween, type PhotoCar } from './missions/photo';
import { Take, type ShotList } from './missions/stunt';
import { PoliceMirror, simAgentPort, simPedNumber, type SimLike, type SimMemKind } from './integration/simAdapter';
import type { CrimeKind as _CK } from './police/crime';
/** m in front of a call box's door where a caller stands (exteriors' pedestal model) */
export const CALLBOX_USE_M = 0.5;
/**
 * What the street remembers of each crime (sim memory.ts weights: reckless -1, theft -2, gunfire -3, robbed/assault -4,
 * killed -6). Null: nothing a passer-by holds against you (a bribe, a jumped turnstile, a gun on show is the police's
 * business). Bumps and knockdowns are sim's own.
 */
export const MEMORY_OF: Record<_CK, SimMemKind | null> = {
  vandalism: 'reckless', reckless: 'reckless', weapon_seen: null, arson: 'assault', fare_evasion: null, menacing: 'assault',
  resisting: 'assault', bribery_attempt: null, assault: 'assault', theft: 'theft', assault_weapon: 'robbed', carjack: 'robbed',
  hit_and_run: 'assault', shots_fired: 'gunfire', shooting: 'gunfire', assault_officer: 'assault', homicide: 'killed',
  officer_down: 'killed', body_seen: 'killed',
};
import type { SuspectMotion } from './police/pursuit';
import { Bodies, discoveryDelay, type Body } from './police/bodies';
import { loadVendorMenus, MONTE, Monte, SHINE, Vendors, VENDOR_KINDS, type MonteDeal, type VendorKind, type VendorMenus } from './economy/vendors';
import { allowed as moveAllowed, locomotion as moveLocomotion, landing, bargeChance, tackleChance, TACKLE, BARGE_SECONDS, DOORS, LADDER_PER_M, STAMINA_COST, TURNSTILE, type Carrying, type DoorKind, type MoveAction, type MoverState } from './player/movement';
import { Economy, POOL_RATING } from './economy';
import { Closet, type GoodsRecord } from './items/clothing';
import { RetryState, type CheckpointPose, type MidCheckpoint, type ObjectiveLike } from './missions/runtime';
import { Brands, receipt } from './data/brands';
import { loadLuxury, periodCost, periodDays, EVICT_AFTER, type HomeDef, type LandlordLines, type LuxGood, type Tenancy } from './economy/luxury';
import { PERMIT_FLAG } from './data/narrativeAdapter';
import { Arcade } from './arcade';
import { cabFare, cabStops, cabTip, rideMinutes, subwayStops, wayUp, TOKEN, SUBWAY_KMH, type Stop } from './meta/travel';
import { TUNE, SessionRecorder } from './tuning';

export type Quality = 'low' | 'medium' | 'high' | 'ultra';
export type GameplayEventType = 'travel' | 'relationship' | 'teach' | 'taught' | 'quest' | 'take' | 'race' | 'stealth' | 'pedReply' | 'wasted' | 'arrested' | 'crimeWitnessed' | 'reportFiled' | 'shot' | 'hit' | 'propBroken'
  | 'impact' | 'bark' | 'radio' | 'witness' | 'police' | 'melee' | 'money' | 'pickup' | 'ring' | 'call' | 'wear' | 'geyser' | 'tyreShot' | 'notice'
  | 'copKilled' | 'essentialKilled' | 'essentialDown' | 'cleared' | 'released' | 'fire' | 'context' | 'cab' | 'tackle' | 'notebook';

/** Per-quality budgets (brief: 12 combatants on High within 1.5 ms; 6 on mobile Low). */
/** How much a drink goes to your head (0..1 scale; effects stay modest and wear off in a few minutes). */
/** Home upgrades, 1974 prices (cents): a window air conditioner, a floor safe, a police lock. */
export const HOME_UPGRADES: Record<string, number> = { ac: 18900, safe: 12000, lock: 3500 };
export const DRINK: Record<string, number> = { 'item.beer': 0.18, 'item.whiskey': 0.3 }, SOBER_PER_S = 1 / 240;
/** 1974 barber prices (cents) and the boxing gym. */
export const BARBER: Record<string, number> = { 'clean-shaven': 150, moustache: 300, sideburns: 300, beard: 300, 'short hair': 300, 'long hair': 300 }, GYM_SESSION = 100, BOUT_PURSE = 2000;
/** Side-window arc (radians off the car's nose) and spread penalty when shooting from a car. */
export const DRIVEBY_ARC = [Math.PI / 6, (5 * Math.PI) / 6] as const, DRIVEBY_SPREAD = 1.6;
/**
 * Out of a 1974 car's windows, by seat (left-hand drive). Your own side: 30°–150° off the nose. Across the car
 * (the driver shooting out of the passenger window, or the reverse): only 65°–115°, and the spread ×1.5 (GTA V
 * limits each seat to its side the same way). `side` > 0 is left.
 */
export function driveByArc(seat: 'driver' | 'passenger', signedOff: number): { ok: boolean; spreadMul: number } {
  const own = seat === 'driver' ? signedOff > 0 : signedOff < 0, a = Math.abs(signedOff);
  if (own) return { ok: a >= DRIVEBY_ARC[0] && a <= DRIVEBY_ARC[1], spreadMul: 1 };
  return { ok: a >= (65 * Math.PI) / 180 && a <= (115 * Math.PI) / 180, spreadMul: 1.5 };
}
/** Seconds before an unanswered radio check turns into an officer-down report. */
export const RADIO_SILENCE = 45;
/**
 * The 1974 foot patrol (oversight 2026-12-02): a cop on each of the four big squares, and walking beats along the
 * avenues (each point lists corner spellings in narrative's form; the first that resolves wins). Nine men on foot in
 * Midtown: enough that a crime on an avenue is often seen by a uniform, few enough that side streets are yours.
 */
export const BEAT_POSTS: readonly { name: string; points: readonly (readonly string[])[] }[] = [
  { name: 'Herald Square post', points: [['Broadway & W 34th St', 'W 34th St & 6th Ave', '6th Ave & W 34th St']] },
  { name: 'Penn Station post', points: [['7th Ave & W 33rd St', 'W 33rd St & 7th Ave', '8th Ave & W 33rd St']] },
  { name: 'Times Square post', points: [['Broadway & W 42nd St', '7th Ave & W 42nd St', 'W 42nd St & 7th Ave']] },
  { name: 'Madison Square post', points: [['Broadway & 5th Ave & E 23rd St', '5th Ave & E 23rd St', 'Broadway & W 23rd St']] },
  { name: '8th Ave beat, 34th to 42nd', points: [['8th Ave & W 34th St', 'W 34th St & 8th Ave'], ['8th Ave & W 38th St', 'W 38th St & 8th Ave'], ['8th Ave & W 42nd St', 'W 42nd St & 8th Ave']] },
  { name: '7th Ave beat, 23rd to 31st', points: [['7th Ave & W 23rd St', 'W 23rd St & 7th Ave'], ['7th Ave & W 27th St', 'W 27th St & 7th Ave'], ['7th Ave & W 31st St', 'W 31st St & 7th Ave']] },
  { name: '6th Ave beat, 35th to 42nd', points: [['6th Ave & W 35th St', 'W 35th St & 6th Ave'], ['6th Ave & W 38th St', 'W 38th St & 6th Ave'], ['6th Ave & W 42nd St', 'W 42nd St & 6th Ave']] },
  { name: 'Broadway beat, 26th to 33rd', points: [['Broadway & W 26th St'], ['Broadway & W 30th St'], ['Broadway & W 33rd St', 'Broadway & W 32nd St']] },
  { name: '5th Ave beat, 26th to 36th', points: [['5th Ave & E 26th St', '5th Ave & W 26th St'], ['5th Ave & E 31st St', '5th Ave & W 31st St'], ['5th Ave & W 36th St', '5th Ave & E 36th St']] },
];
/** the passenger gunner: rounds per burst and the pause between bursts (s) */
export const GUNNER = { burst: 3, rest: 0.9, settle: 0.8, sway: 4, swayPerMs: 0.35 } as const;
/** damage at which a hit plays the heavy reaction (knockback, knee drop) */
export const HEAVY_HIT = 40;
/** the pistol permit: fee (cents) and the investigation (game days) */
export const PERMIT_FEE = 2000, PERMIT_DAYS = 14, PERMIT_LOOKBACK_DAYS = 90;
/** body-shop respray prices (cents): a quick coat or a proper job */
export const RESPRAY = { quick: 6000, quality: 18000 } as const;
/** the most a bar-table game of pool takes without a mission's market behind it ($50) */
export const POOL_MAX_STAKE = 5000;
export const COMBAT_BUDGET: Record<Quality, { combatants: number; witnesses: number }> = {
  low: { combatants: 6, witnesses: 4 }, medium: { combatants: 9, witnesses: 5 }, high: { combatants: 12, witnesses: 6 }, ultra: { combatants: 16, witnesses: 8 },
};

/** A move direction: [x, z] or {x, z} (UI's TouchHost uses the object form). */
export type MoveDir = [number, number] | { x: number; z: number };
/** 1 by day, 0.45 at night under the street lamps, and between them the half hour of dusk or dawn (New York in summer: light from about 5:15 to 20:45) */
export const dayLight = (min: number) => { const m = ((min % 1440) + 1440) % 1440, up = (m - 300) / 30, down = (1260 - m) / 30; return 0.45 + 0.55 * Math.max(0, Math.min(1, up, down)); };
const dirOf = (d: MoveDir | null | undefined): [number, number] | null => (!d ? null : Array.isArray(d) ? d : [d.x, d.z]);
export interface PlayerBinding { id: string; lead: string; position(): [number, number, number]; aim(): { origin: [number, number, number]; dir: [number, number, number] } }
/** Crimes that leave someone needing an ambulance once they're called in. */
const HURT_KINDS: ReadonlySet<string> = new Set(['shooting', 'homicide', 'assault_weapon', 'officer_down', 'assault_officer', 'hit_and_run']);
export interface SimBinding { on(type: string, cb: (e: any) => void): void; emit(e: any): void; peds: readonly unknown[]; vehicles: readonly unknown[]; command?(id: string, c: AgentCommand): void }
/** Interiors' door list (INTERIORS_BRIEF `doorsForChunk`); chunk (i,j) covers [i*S,(i+1)*S) × [j*S,(j+1)*S). */
export interface DoorInfo { id: string; x: number; z: number; yaw: number; kind: string; locked: boolean; hours?: [string, string] }
export interface DoorsBinding { doorsForChunk(i: number, j: number): readonly DoorInfo[]; chunkSize?: number; open?(id: string): void }
/** Engine mission/trigger runtime (ENGINE_REQUESTS 15): named characters and givers the player can talk to. */
export interface TalkBinding { nearestTalkable(x: number, z: number, radius: number): { id: string; name: string; x: number; z: number } | null; talk(id: string): void }
/** Sim's subway layer (claude/nice-sagan-2jh4m2): stations with entrances, and the deterministic timetable. */
export interface SubwayStation { id: string; name: string; line: string; x: number; z: number; entrances: { x: number; z: number }[]; /** counts up from the line's downtown end */ order?: number; /** stations of one complex across lines (herald_sq, times_sq) */ complex?: string }
export interface SubwayBinding { subwayStations(): readonly SubwayStation[]; nextTrains?(stationId: string, n: number): { line: string; dir: 'uptown' | 'downtown'; inSec: number }[]; trainTravel?(fromId: string, toId: string): { dir: 'uptown' | 'downtown'; sec: number } | null }
export interface VehiclesBinding { on(type: 'impact' | 'destroyed', cb: (e: any) => void): void }

interface Actor { id: string; kind: 'player' | 'npc' | 'ped' | 'cop'; team: 'player' | 'enemy' | 'civilian' | 'police'; pos: () => V3; yaw: () => number; stance: () => 'stand' | 'crouch' | 'down'; vehicleId?: string }

export interface PlayerCombatState {
  weapon: string; aiming: boolean; firing: boolean; cover: CoverPoint | null; peek: boolean; blind: boolean;
  surrendered: boolean; vehicle: PlayerVehicle | null; indoors: boolean; subway: boolean; atHome: boolean; speed: number;
  sprinting: boolean; tempF: number; raining: boolean; unlimitedSprint: boolean; jamClear: number;
  /** heading of the car the player sits in (drive-by arcs) */
  vehicleYaw: number;
  /** crouched / sneaking (stealth) */
  crouch: boolean;
  /** touch fire mode (TOUCH_CONTROLS.md): 'auto' fires when the reticle is on a locked target; 'tap' and 'button' wait for input */
  fireMode: 'auto' | 'tap' | 'button'; gyro: boolean;
  /** what's in the player's hands (MOVEMENT.md rules): a bag, a crate, a body */
  carrying: Carrying; cuffed: boolean;
  /** Interiors: inside a public place (diner, shop, lobby) / in a hiding spot marker */
  indoorsPublic: boolean; hiding: boolean;
  /** ducked into an alley (the engine's alley volumes): shadowed, half sight, cools a little faster */
  alley: boolean;
  lockLimb: Limb; device: 'touch' | 'pad' | 'mouse'; assist: AssistLevel;
}

/** What `nearestInteractable()` returns: one prompt, anchored in the world. */
export interface Interactable { id: string; verb: string; label: string; kind: InteractKind; keyAction: InteractAction; /** the glyph the player has bound right now (engine's bindKeyGlyphs), e.g. 'E', 'F', 'Y' */ key: string; alt: { verb: string; label: string } | null; worldPos: [number, number, number] | null }
/** which input action a verb is on: everything is 'use' (interact), except getting in and out of a car, 'vehicle' (GTA V on PC: E interact, F car) */
export type InteractAction = 'use' | 'vehicle';
export const INTERACT_ACTION: Record<string, InteractAction> = { enterVehicle: 'vehicle', exitVehicle: 'vehicle' };
export type InteractKind = 'item' | 'door' | 'vendor' | 'vehicle' | 'person' | 'police' | 'fire' | 'phone' | 'prop' | 'body' | 'cover' | 'horse' | 'self';
/** Every context verb, what kind of thing it acts on. All of them are on the one `use` key (F / pad Y / touch context button). */
export const INTERACT_VERBS: Record<string, InteractKind> = {
  surrender: 'police', payOff: 'police',
  exitVehicle: 'self', photo: 'self', holdOn: 'self', dropBody: 'self',
  restrain: 'person', tackle: 'person', takedown: 'person', talk: 'person', greet: 'person', apologise: 'person', leanOnWitness: 'person', shoveBack: 'person', spare: 'person',
  loadQuarry: 'vehicle', stowBody: 'vehicle', enterVehicle: 'vehicle',
  carryBody: 'body',
  pickUp: 'item', collect: 'item', grabSpill: 'item',
  answerPhone: 'phone', usePhone: 'phone',
  openHydrant: 'prop',
  door: 'door', subway: 'door', hailCab: 'vehicle', cabIn: 'vehicle',
  buy: 'vendor', shine: 'vendor', monte: 'vendor',
  douse: 'fire',
  sootheHorse: 'horse', takeHalter: 'horse',
  cover: 'cover', leaveCover: 'cover',
};
/** contextAction's priority, highest first (when two are in reach the first wins; the order is the code's, listed for UI and QA). */
export const INTERACT_PRIORITY = ['surrender', 'payOff', 'exitVehicle', 'photo', 'holdOn', 'restrain', 'loadQuarry', 'tackle', 'stowBody', 'dropBody', 'carryBody', 'pickUp', 'takedown', 'answerPhone', 'enterVehicle', 'usePhone', 'openHydrant', 'talk', 'cabIn', 'subway', 'door', 'grabSpill', 'buy', 'shine', 'monte', 'spare', 'shoveBack', 'sootheHorse', 'takeHalter', 'douse', 'collect', 'leanOnWitness', 'apologise', 'hailCab', 'greet', 'leaveCover', 'cover'] as const;
/**
 * Fallback glyphs until the engine calls `bindKeyGlyphs` with its live bindings (it owns src/input/Input.ts, and the
 * player can rebind). These mirror the engine's map as of today: one F 'use' key for everything, cars included.
 */
/** Height (m above ground) at which a wall between an agent and a cover point rules it out; crates and cars are lower. */
export const REACH_EYE_H = 1.7;
export const INTERACT_KEYS = { action: 'use', kbm: 'F', pad: 'Y', touch: 'context button', holdForAltS: 0.45, fallback: { use: { kbm: 'F', pad: 'Y', touch: 'context' }, vehicle: { kbm: 'F', pad: 'Y', touch: 'context' } } } as const;

/** An aim target whose line-of-sight ray runs on first read of `visible` (perf 679474e), then sticks. */
class LazyAimTarget implements AimTarget {
  readonly alive = true;
  private vis: boolean | undefined;
  constructor(readonly id: string, readonly chest: V3, readonly head: V3, readonly legs: V3, readonly hostile: boolean, readonly threat: number, private readonly ray: () => boolean) {}
  get visible() { return (this.vis ??= this.ray()); }
  set visible(v: boolean) { this.vis = v; }
  toJSON() { return { id: this.id, chest: this.chest, head: this.head, legs: this.legs, hostile: this.hostile, alive: this.alive, visible: this.visible, threat: this.threat }; }
}

const BEAT_COP = /^npc\.(beat_cop|police_officer|mounted_officer)$/;
export class Gameplay {
  readonly reg: Registry;
  /** Run seed (?seed=N via the engine, default 0x1974): the shared Rng and the numbers game draw from it, so a bot run's seed reproduces every roll. */
  readonly seed: number;
  readonly rng = new Rng(0x1974);
  readonly world: BoxWorld;
  readonly healthSys = new HealthSystem();
  readonly inv: Inventory;
  readonly shops: Shops;
  readonly wardrobe: Wardrobe;
  readonly phones: Phones;
  readonly props = new Props();
  readonly melee: MeleeSystem;
  readonly cover = new CoverSystem();
  readonly aimer = new Aim();
  readonly ai: CombatAI;
  readonly witnesses: Witnesses;
  readonly policeSys: Police;
  readonly outcomes: Outcomes;
  /** clothing by the piece: the catalogue, what each lead owns, tailoring orders (items/clothing.ts) */
  readonly closet: Closet;
  /** playtest numbers for the tuning panel (tuning.ts): stealth, aim, police, outcomes */
  readonly session: SessionRecorder;
  private lastLock: string | null = null;
  readonly budget: { combatants: number; witnesses: number };
  /** gameplay's side of the clock: sleep / wait rules and world effects (TIME.md) */
  readonly clock = new TimeKeeper();
  /** car records: theft, hot cars, plates, trunks (CORE_SYSTEMS §5) */
  readonly cars: Cars;
  /** fires: molotovs, car fires, arson, spread, engines */
  readonly fire: FireSystem;
  /** owned cars: buying, haggling, titles, tickets, the boot, the pound, garages */
  readonly ownership: Ownership;
  /** stats and completion feed for the UI chat */
  readonly stats = new Stats();
  /** free-roam money: jobs, crime, fences, chop list, gambling, property, loans (ECONOMY.md) */
  readonly economy: Economy;
  /** The Deuce arcade's machines: Night Owl pinball, Dead-Eye Gallery (arcade/). */
  readonly arcade: Arcade;
  private lastPos: V3 | null = null;
  private fireTick = 0;
  /** a car waiting on a hot-wire before it will start */
  hotwiring: string | null = null;
  private bus = new Emitter<Record<GameplayEventType, any>>();
  private actors = new Map<string, Actor>();
  private tyres: TyreShape[] = [];
  /** this frame's drive-by spread multiplier (across the car: ×1.5) */
  private driveBySpread = 1;
  private pendingShots: { shooter: string; ray: ShotRay }[] = [];
  private crimeSeq = 1;
  /** the last blow on each man, and the crime it belongs to */
  /** who swung at the player before he had touched him, and whom he struck first (game time): hitting back is no crime of his */
  private readonly swung = new Map<string, number>(); private readonly hitFirst = new Map<string, number>();
  /** he began it: a man of a story fight does, and so does whoever swung first */
  /** somebody fired near him last (game time) */
  private shotAt = -Infinity; private bledT = 0;
  begunBy(id: string): boolean {
    const a = this.ai.agents.get(id); if (!a || a.faction === 'police') return false; if (this.combatObj && !this.combatObj.done && this.combatObj.ids.includes(id)) return true;
    const t = this.swung.get(id); return t !== undefined && this.time - t < Gameplay.BRAWL.seconds;
  }
  private readonly beatings = new Map<string, { id: number; t: number }>();
  private lastShotsCrime = -1e9;
  private lastMenace = -1e9;
  private time = 0;
  private player: PlayerBinding | null = null;
  private guns = new Map<string, Gun>();
  private sim: SimBinding | null = null;
  private port: AgentPort;
  private flags = new Set<string>();
  /** Story-critical NPCs: their death fails the mission (essentialKilled). Narrative clears them at arc end. */
  readonly essential = new Set<string>();
  private wasClear = true;
  private pendingDiscoveries: { at: number; perp: string; where: [number, number] }[] = [];
  /** bodies: left lying they're found and called in; carried, dropped somewhere quiet, or stowed in a trunk */
  readonly bodies = new Bodies();
  private bodySeenAt = -1e9; private bodySeq = 0;
  readonly pc: PlayerCombatState = {
    weapon: 'weapon.fists', aiming: false, firing: false, cover: null, peek: false, blind: false, surrendered: false, vehicle: null,
    indoors: false, subway: false, alley: false, atHome: false, speed: 0, lockLimb: 'torso', device: 'mouse', assist: 'standard',
    sprinting: false, tempF: 84, raining: false, unlimitedSprint: false, jamClear: 0, vehicleYaw: 0, crouch: false, indoorsPublic: false, hiding: false, fireMode: 'auto', gyro: false, carrying: 'none', cuffed: false,
  };
  /** Last frame's shot results (debug overlay tracers). */
  lastShots: ShotResult[] = [];
  /** per-frame ms. totalMs is from T0 (after the pre-steps) as before; frameMs is the whole updateFrame (PERF x15 step 0:
   *  the bucket split). preMs: gunner/teach/horse/random events/cart fire/perks/furniture; pedsMs: ped bodies, prune,
   *  speeds, run-over; aiMs: player, cover, AI, melee (combatMs, unchanged, is the same span); worldMs: props, cars, fire,
   *  phones, discoveries; tailMs: motion, mirror and the update*() helpers through the context button. */
  timings = { combatMs: 0, policeMs: 0, totalMs: 0, ballisticsMs: 0, frameMs: 0, preMs: 0, pedsMs: 0, aiMs: 0, worldMs: 0, tailMs: 0 };
  /** Light provider for witness/cop perception (engine clock). */
  light = (_x: number, _z: number) => 1;

  constructor(opts: { quality: Quality; strict?: boolean; seed?: number; content: { items: unknown; shops: unknown; weapons: unknown } & Partial<Record<'outfits' | 'garments' | 'precincts' | 'leads', unknown>> }) {
    this.seed = (opts.seed ?? 0x1974) >>> 0; this.rng.reseed(this.seed);
    this.strict = opts.strict ?? ((globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.NODE_TEST_CONTEXT !== undefined);
    const c = opts.content ?? ({} as any);
    const content: GameplayContent = {
      items: Array.isArray(c.items) && c.items.length ? (c.items as ItemDef[]) : DEFAULT_CONTENT.items,
      weapons: Array.isArray(c.weapons) && c.weapons.length ? (c.weapons as WeaponDef[]) : DEFAULT_CONTENT.weapons,
      shops: Array.isArray(c.shops) && c.shops.length ? (c.shops as ShopDef[]) : DEFAULT_CONTENT.shops,
      outfits: (c.outfits as GameplayContent['outfits']) ?? DEFAULT_CONTENT.outfits,
      garments: (c.garments as GameplayContent['garments']) ?? DEFAULT_CONTENT.garments,
      precincts: (c.precincts as GameplayContent['precincts']) ?? DEFAULT_CONTENT.precincts,
      leads: (c.leads as GameplayContent['leads']) ?? DEFAULT_CONTENT.leads,
    };
    this.reg = new Registry(content);
    if ((c as any).vendors) this.loadVendorContent((c as any).vendors);
    // the city's street furniture (request 6), when the content loader found it: bound on the first update
    if ((c as any).archetypes && typeof (c as any).archetypes === 'object') this.loadArchetypeCombat((c as any).archetypes);
    if ((c as any).pocketbook) this.loadPocketbook((c as any).pocketbook);
    if ((c as any).castNames) this.phoneDir.castNames = (c as any).castNames;
    if ((c as any).phone) this.loadPhone((c as any).phone);
    if ((c as any).callScripts) this.loadCallScripts((c as any).callScripts);
    const furn = (c as any).furniture; this.pendingFurniture = Array.isArray(furn) ? furn : Array.isArray(furn?.items) ? furn.items : null;
    this.budget = COMBAT_BUDGET[opts.quality] ?? COMBAT_BUDGET.high;
    this.world = new BoxWorld();
    this.inv = new Inventory(this.reg);
    this.shops = new Shops(this.reg, this.inv);
    this.closet = new Closet([...this.reg.garments.values()]);
    this.closet.seedDefaults();
    for (const c of ((opts.content as any).clothing ?? []) as { shop: string; sells: string[] }[]) this.closet.addShopStrings(c.shop, c.sells);
    this.pendingContent = { luxury: (opts.content as any).luxury, brands: (opts.content as any).brands };
    this.shops.flag = (f) => this.flags.has(f);
    this.wardrobe = new Wardrobe(this.reg, this.inv);
    this.phones = new Phones(this.inv);
    this.melee = new MeleeSystem(this.rng, this.world);
    this.ai = new CombatAI(this.rng);
    this.cars = new Cars(this.rng);
    this.fire = new FireSystem(this.rng);
    this.ownership = new Ownership(this.inv, this.cars);
    // crimes from economy activities go through the same witness system as everything else
    this.arcade = new Arcade((lead, c) => this.inv.spend(lead, c, 'arcade'), () => this.clock.clock.day);
    this.economy = new Economy({ seed: opts.seed == null ? undefined : (this.seed ^ 0x5eed) >>> 0 || 1, inv: this.inv, time: this.clock, crime: (kind, o) => { this.crime(kind, o); }, rng: this.rng, flags: (f) => this.flags.has(f) });
    this.clock.on('timeAdvanced', (e) => { this.ownership.advance(e.fromDay, e.fromMinutes, e.toDay, e.toMinutes); this.ownership.restockWeek(Math.floor(e.toDay / 7)); if (e.toDay > e.fromDay) this.chargeRent(); });
    this.port = this.nullPort();
    this.policeSys = new Police(this.reg.precincts, this.world, this.rng); this.policeSys.seeing = (x, z) => (0.5 + 0.5 * Math.max(0, Math.min(1, this.light(x, z) * dayLight(this.clock.clock.minutes)))) * (this.pc.raining ? 0.8 : 1); this.policeSys.eyesOnStreet = (x, z) => this.pedsWithin(x, z, 45); this.policeSys.floorOf = (R) => (this.roomFloor?.key === R.key && this.roomFloor.floor.done ? this.roomFloor.floor : null);
    this.policeSys.bribeSkill = (id) => (id === this.player?.id ? this.reg.leads.get(this.player.lead)?.bribeSkill ?? 0 : 0);
    this.witnesses = new Witnesses({ peds: () => this.port.peds(), ped: (id) => this.port.ped(id), command: (id, cmd) => this.port.command(id, cmd) }, this.world, this.rng,
      (x, z) => this.light(x, z),
      () => [...this.policeSys.units.values()].filter((u) => u.kind !== 'roadblock').map((u) => ({ id: u.id, x: u.x, z: u.z, available: u.state === 'search' || u.state === 'enroute' })));
    this.witnesses.maxReporters = this.budget.witnesses;
    this.witnesses.maxCandidates = this.budget.witnesses * 4;
    this.outcomes = new Outcomes(this.reg, this.inv, this.healthSys, this.policeSys, this.rng);
    this.session = new SessionRecorder(() => this.time, opts.quality === 'low' ? 'touch' : 'desktop');
    this.outcomes.flag = (f) => this.flags.has(f);
    this.policeSys.payroll = (id) => id === this.player?.id && this.hasAbility('payroll');
    this.policeSys.gameMinutes = () => this.clock.clock.day * 1440 + this.clock.clock.minutes;
    this.policeSys.priorsOf = (perp, pct) => (perp === this.player?.id ? this.outcomes.priors(this.player.lead, pct) : 0);
    this.wire();
    this.loadPendingContent();
  }

  // ------------------------------------------------------------------ contract: events
  on(type: GameplayEventType, cb: (e: any) => void) { return this.bus.on(type, cb); }
  private emit(type: GameplayEventType, e: any) { this.stateVer++; this.bus.emit(type, e); }
  /** bumped by every gameplay event and every tick: the per-frame context cache's key (perf 679474e) */
  private stateVer = 0;

  // ------------------------------------------------------------------ contract: bindings
  bindPlayer(p: PlayerBinding) {
    const prev = this.player;
    if (this.stateLead && this.stateLead !== p.lead) this.swapLead(this.stateLead, p.lead, p.id);
    this.stateLead = p.lead;
    if (prev && prev.id !== p.id) { this.healthSys.remove(prev.id); this.melee.remove(prev.id); this.actors.delete(prev.id); }
    this.player = p;
    { const L = this.reg.leads.get(p.lead); if (L?.home && L.homeAt) this.noteAddress({ id: L.home, name: `${L.name}'s place`, x: L.homeAt[0], z: L.homeAt[1], note: 'home' }); } // the first line in his notebook
    const prof = this.reg.lead(p.lead);
    const inv = this.inv.ensure(p.lead);
    if (!this.healthSys.state(p.id)) this.healthSys.register(p.id, { maxHp: prof.maxHp, regenCeiling: prof.regenCeiling, isPlayer: true, armor: inv.armor });
    this.pc.weapon = inv.equipped;
    this.guns.clear();
    this.actors.set(p.id, { id: p.id, kind: 'player', team: 'player', pos: () => p.position(), yaw: () => yawOf(p.aim().dir), stance: () => this.playerStance() });
    this.melee.remove(p.id);
    this.melee.add(p.id, { pos: p.position(), yaw: 0, weapon: this.meleeWeapon(), profile: this.profileOf(p.lead, false), team: 'player' });
  }
  /** whose health and trouble the player's id carries now, and the health of the leads who are not being played */
  private stateLead: string | null = null;
  private awayHealth: Record<string, unknown> = {};
  /**
   * Another lead takes over the player's body: injuries, and what the police have on him, stay with the one who earned
   * them. The police go on looking for someone who is not on the street, lose him, and still know him when he is back.
   */
  private swapLead(from: string, to: string, id: string) {
    const h = this.healthSys.serialize(id); if (h) this.awayHealth[from] = h;
    this.healthSys.remove(id);
    const prof = this.reg.lead(to); this.healthSys.register(id, { maxHp: prof.maxHp, regenCeiling: prof.regenCeiling, isPlayer: true, armor: this.inv.ensure(to).armor });
    const back = this.awayHealth[to]; if (back) { this.healthSys.deserialize(id, back as never); delete this.awayHealth[to]; }
    for (const [a, b] of [[id, `${id}@${from}`], [`${id}@${to}`, id]]) {
      for (const r of this.policeSys.reports) if (r.perp === a) r.perp = b;
      for (const f of this.policeSys.onFile) if (f.perp === a) f.perp = b;
      for (const w of this.witnesses.list.values()) if (w.perp === a) w.perp = b;
      for (const d of this.bodies.list.values()) if (d.killer === a) d.killer = b; // found an hour later, it was still his (M17: Nick was hunted for Delphine's razor)
      for (const d of this.pendingDiscoveries) if (d.perp === a) d.perp = b;
    }
  }
  bindSim(sim: SimBinding) {
    this.sim = sim;
    if (typeof (sim as any).setGoal === 'function') { this.port = simAgentPort(sim as unknown as SimLike); this.simLike = sim as unknown as SimLike; this.bindSimServices(this.simLike); if (this.simLike.spawnPolice) this.mirror = new PoliceMirror(this.simLike, this.policeSys, () => this.player?.id ?? 'player', () => this.suspectMotion()); sim.on('collision', (e) => this.onSimCollision(e)); return; }
    this.port = {
      peds: () => (sim.peds as readonly any[]).map(pedSnap),
      ped: (id) => { const raw = (sim.peds as readonly any[]).find((q) => `${q.id}` === id || `ped:${q.id}` === id); return raw ? pedSnap(raw) : undefined; },
      command: (id, cmd) => (sim.command ? sim.command(id, cmd) : sim.emit({ type: 'agentCommand', id, cmd })),
    };
    sim.on('collision', (e) => this.onSimCollision(e));
  }
  private doors: DoorsBinding | null = null;
  private talkers: TalkBinding | null = null;
  private doorOpenNow(d: DoorInfo) {
    if (!d.hours) return false;
    const m = this.clock.clock.minutes; const [a, b] = d.hours.map((h) => { const [H, M] = h.split(':').map(Number); return H * 60 + (M || 0); });
    return a <= b ? m >= a && m < b : m >= a || m < b;
  }
  /** the interior the story wants the player in now: its door is open to him, late or early */
  doorHeldOpen: string | null = null;
  /** Shut for the night: the prompt says until when, rather than a door that does nothing. Null: open, or no hours on it. */
  private doorShut(d: DoorInfo): string | null {
    if (this.doorHeldOpen && d.id.split(':')[0] === this.doorHeldOpen) return null;
    if (!d.hours || d.hours[0] === d.hours[1] || (d.hours[0] === '00:00' && d.hours[1] === '24:00') || this.doorOpenNow(d)) return null;
    const [h, m] = d.hours[0].split(':').map(Number); return `Closed. Opens ${h % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''} ${h % 24 < 12 ? 'a.m.' : 'p.m.'}`;
  }
  bindDoors(d: DoorsBinding) { this.doors = d; }
  bindTalk(t: TalkBinding) { this.talkers = t; }
  /** Nearest door within r metres (searches the player's chunk and its neighbours). */
  nearestDoor(x: number, z: number, r = 1.8): DoorInfo | null {
    if (!this.doors) return null;
    const S = this.doors.chunkSize ?? 200, ci = Math.floor(x / S), cj = Math.floor(z / S);
    let best: DoorInfo | null = null, bd = r;
    for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) for (const d of this.doors.doorsForChunk(i, j)) { const k = Math.hypot(d.x - x, d.z - z); if (k <= bd) { bd = k; best = d; } }
    return best;
  }
  /** Who the context button would talk to: engine talkables first; fallback, any sim ped within 2 m (a bark). */
  nearestTalkable(x: number, z: number, r = 2): { id: string; name: string; ped: boolean } | null {
    const t = this.talkers?.nearestTalkable(x, z, r); if (t) return { id: t.id, name: t.name, ped: false };
    let best: PedSnapshot | null = null, bd = r; const y = this.player?.position()[1];
    for (const p of this.port.peds()) { if (!p.alive || (y !== undefined && Math.abs(p.y - y) > 2.2)) continue; /* nobody on the sidewalk is talked to from a roof (M8) */ const k = Math.hypot(p.x - x, p.z - z); if (k <= bd) { bd = k; best = p; } }
    return best ? { id: best.id, name: 'passer-by', ped: true } : null;
  }
  /**
   * Set once the engine binds its driving (bindVehicles): getting in and out of cars is the engine's (Driving.tryEnter /
   * useInCar, which set our `vehicle` context), so gameplay neither offers nor performs enterVehicle / exitVehicle
   * itself. Without it, a press the engine passed on would "drive" a car the engine never entered (first-hour bot, M1).
   */
  externalDriving = false;
  bindVehicles(v: VehiclesBinding) {
    this.externalDriving = true;
    v.on('impact', (e) => this.onVehicleImpact(e));
    v.on('destroyed', (e) => this.emit('notice', { kind: 'vehicleDestroyed', ...e }));
  }
  /** Static world (engine Rapier city). The dynamic layer (props, vehicles, cover pieces) stays in `world`. */
  bindWorld(q: WorldQuery) { this.world.fallback = q; }
  setFlags(flags: Iterable<string>) { this.flags = new Set(flags); }

  // ------------------------------------------------------------------ contract: health
  readonly health = {
    get: (id: string) => this.healthSys.get(id),
    damage: (id: string, d: { amount: number; region?: string; source?: string; type: DamageType }) => { this.applyDamage(id, d); },
  };

  // ------------------------------------------------------------------ contract: police
  readonly police: { readonly reports: ReturnType<Police['view']>; bribe(copId: string, cents: number): 'accepted' | 'refused' | 'insulted' } = (() => {
    const g = this;
    return {
      get reports() { return g.policeSys.view(); },
      bribe: (copId: string, cents: number) => g.bribe(copId, cents),
    };
  })();
  /** Offer a cop a bribe in cents (money is taken only if accepted). */
  bribe(copId: string, cents: number) {
    cents = Math.max(0, Math.round(cents));
    {
      const s = this.suspect();
      const lead = this.player?.lead;
      const near = this.witnesses.active(this.player?.id).length;
      return this.policeSys.bribe(copId, cents, s, (c) => !!lead && this.inv.spend(lead, c, 'bribe'), near);
    }
  }

  // ------------------------------------------------------------------ contract: inventory
  readonly inventory = {
    of: (lead: string) => this.inv.of(lead),
    give: (lead: string, id: string, qty = 1) => { this.inv.give(lead, id, qty); },
    take: (lead: string, id: string, qty = 1) => this.inv.take(lead, id, qty),
  };

  // ------------------------------------------------------------------ world setup (scene / engine)
  addProp(id: string, type: PropType, x: number, y: number, z: number, yaw = 0) {
    this.props.add({ id, type, x, y, z, yaw });
    const pd = PROP_DEFS[type], d = { id, c: [x, y + pd.half[1], z] as V3, h: pd.half, yaw, material: pd.material, enabled: true };
    this.world.add(d);
    if (type === 'call_box') this.witnesses.addPoint({ id, kind: 'callbox', x: x + Math.sin(yaw) * CALLBOX_USE_M, z: z + Math.cos(yaw) * CALLBOX_USE_M, broken: false });
    if (type === 'newsstand' || type === 'trash_can') this.fire.addFlammable(id, x, z, 'paper');
    if (type === 'phone_booth') { this.phones.add({ id, x, z, broken: false }); this.witnesses.addPoint({ id, kind: 'payphone', x, z, broken: false }); }
    if (type === 'newsstand' || type === 'mailbox' || type === 'phone_booth' || type === 'trash_can') this.cover.add({ id, c: [x, y + d.h[1], z], half: d.h as [number, number, number], yaw, height: type === 'newsstand' || type === 'phone_booth' ? 'high' : 'low' });
  }
  /** Remove a prop (streaming): its collider, cover, fuel. A broken call box or payphone comes back whole. */
  removeProp(id: string) {
    const p = this.props.list.get(id); if (!p) return false;
    if (p.effect > 0 || this.fire.fuel.get(id)?.burning) return false; // a geyser or a fire plays out first
    this.props.list.delete(id); this.world.remove?.(id); this.cover.remove(id); this.fire.fuel.delete(id);
    if (p.type === 'call_box' || p.type === 'phone_booth') { this.witnesses.setBroken(id, false); this.phones.setBroken(id, false); }
    return true;
  }
  /**
   * The city's street furniture (public/data/furniture.json, `[type, x, z, yaw][]`). Call boxes and payphones
   * become report points everywhere at once; the breakable props stream in around the player (props/furniture.ts).
   * `ground` gives the street height (default: the shared terrain plus the curb).
   */
  bindFurniture(items: FurnitureItem[], ground: (x: number, z: number) => number = (x, z) => heightAt(x, z) + CURB_HEIGHT) {
    this.furniture = new FurnitureStream(items); this.furnitureGround = ground;
    // a call box's caller stands at its door, not in its column: exteriors' 1970s alarm pedestal faces local +z (the
    // item's yaw, three's rotation.y) with the use point ~0.5 m out (exteriors, 12-16)
    for (const r of this.furniture.reportPoints()) { const o = r.type === 'call_box' ? CALLBOX_USE_M : 0; this.addReportPoint({ id: r.id, kind: r.type === 'call_box' ? 'callbox' : 'payphone', x: r.x + Math.sin(r.yaw) * o, z: r.z + Math.cos(r.yaw) * o, broken: false }); }
    if (this.player) this.streamFurniture(true);
    return { reportPoints: this.furniture.reportPoints().length, props: this.furniture.specs.length };
  }
  private furniture: FurnitureStream | null = null;
  private furnitureGround: (x: number, z: number) => number = () => 0;
  private pendingFurniture: FurnitureItem[] | null = null;
  private streamFurniture(force = false) {
    const F = this.furniture, p = this.player; if (!F || !p) return;
    const pos = p.position(), { add, drop } = F.update(pos[0], pos[2], force);
    for (const id of drop) if (!this.removeProp(id)) F.live.add(id); // still busy: try again next rescan
    for (const s of add) if (!this.props.list.has(s.id)) this.addProp(s.id, s.type, s.x, this.furnitureGround(s.x, s.z), s.z, s.yaw);
  }
  addReportPoint(p: ReportPoint) { this.witnesses.addPoint(p); if (p.kind === 'payphone') this.phones.add({ id: p.id, x: p.x, z: p.z, broken: p.broken, ...(p.room ? { room: p.room, y: p.y } : {}) }); }
  /** A static cover piece (stoop, planter, low wall, crate) with its collision box. */
  addCover(id: string, c: V3, half: [number, number, number], yaw: number, material: 'brick' | 'concrete' | 'wood' | 'metal_thick' = 'concrete') {
    this.world.add({ id, c, h: half, yaw, material });
    this.cover.add({ id, c, half, yaw, height: half[1] * 2 > 1.35 ? 'high' : 'low' });
    if (material === 'wood') this.fire.addFlammable(id, c[0], c[2], 'wood');
  }
  /** A parked/driven car: hollow thin-metal body, solid engine block, four tyres, cover all round. */
  addCar(id: string, x: number, y: number, z: number, yaw: number, size: { length: number; width: number; height: number } = { length: 5.4, width: 2.0, height: 1.38 }) {
    const hl = size.length / 2, hw = size.width / 2;
    this.fire.addFlammable(id, x, z, 'car');
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    const bodyY = y + 0.3 + (size.height - 0.3) / 2;
    this.world.add({ id, c: [x, bodyY, z], h: [hw, (size.height - 0.3) / 2, hl], yaw, material: 'metal_thin', hollow: true });
    this.world.add({ id: `${id}:engine`, c: [x + fx * (hl - 0.9), y + 0.7, z + fz * (hl - 0.9)], h: [hw * 0.7, 0.35, 0.55], yaw, material: 'metal_thick' });
    this.cover.add({ id, c: [x, bodyY, z], half: [hw, (size.height - 0.3) / 2 + 0.15, hl], yaw, height: 'low', vehicle: true });
    const rx = Math.cos(yaw), rz = -Math.sin(yaw);
    this.tyres = this.tyres.filter((t) => t.vehicleId !== id);
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([f, s], i) => this.tyres.push({ vehicleId: id, wheel: i, c: [x + fx * f * (hl - 1.05) + rx * s * (hw - 0.05), y + 0.36, z + fz * f * (hl - 1.05) + rz * s * (hw - 0.05)], r: 0.36 }));
  }
  removeCar(id: string) { this.world.remove(id); this.world.remove(`${id}:engine`); this.cover.remove(id); this.tyres = this.tyres.filter((t) => t.vehicleId !== id); }

  // ------------------------------------------------------------------ mission combat objectives (missions/combat.ts)
  /**
   * Play one of narrative's `combat` objectives: spawn its targets around `anchor` (facing `yaw`), arm the player with
   * the objective's `weapons`, and track it. Poll `combatObjectiveState()`; call `endCombatObjective()` when the
   * mission moves on (it clears what's left standing) or on a retry. Returns the squad id, or null with no player.
   */
  /** `exact`: a hold-up's man stands on the anchor itself (a spot by the desk), not 3 m from it: that was the player, and he stood on his head */
  beginCombatObjective(o: CombatObjective, anchor: V3, yaw = 0, exact = false): string | null {
    if (!this.player) return null;
    this.endCombatObjective(); this.wardDown = null;
    const squad = `obj.${o.id ?? 'combat'}.${Math.round(this.time * 10)}`;
    // the player's weapons for this fight (narrative item ids); the first melee one is in hand for a melee fight
    const lead = this.player.lead; let inHand: string | null = null;
    for (const it of o.weapons ?? []) {
      // the item's own weapon first: ITEM_WEAPON's names are placeholders no item of the story's catalogue carries, so he
      // was handed nothing and every gunfight began with his fists (mission play: M26 o8b)
      const wid = this.weaponForItem(it)?.id; if (!wid) continue;
      const item = this.reg.itemForWeapon(wid); if (item && !this.inv.has(lead, item.id)) this.inv.give(lead, item.id);
      // and a gun the step counts on is one he can fire: loaded, with three more loads in his pocket
      const w = this.reg.weapon(wid), l = this.inv.ensure(lead);
      if (w.class !== 'melee' && w.ammo && this.inv.weapons(lead).includes(wid)) { const mag = w.magazine ?? 6, short = mag * 3 - this.inv.count(lead, w.ammo); if (!l.loaded.get(wid)) { l.loaded.set(wid, mag); this.guns.delete(wid); } if (short > 0) this.inv.give(lead, w.ammo, short); }
      if (!inHand && (o.mode !== 'melee' || this.reg.weapon(wid).class === 'melee')) inHand = wid;
    }
    const was = this.pc.weapon; if (inHand) this.equip(inHand);
    // a firefight the story sends him into: the gun it puts in his hand is loaded, with three cylinders to spare. (Teddy's revolver comes back to him
    // empty in M7 with one loose round, and he stood before three and four armed men in M14 and M18 with a gun that clicked)
    if (inHand && (o.mode === 'firefight' || o.mode === 'survive')) this.roundsFor(inHand);
    // no place of its own (the engine anchors it on the player, at street ground height): the fight starts in front of him,
    // at his own floor height (a lobby is not the street's level), short of any wall (first-hour bot: M1's stick-up man
    // spawned 3 m due 'north' of the desk, behind the lobby wall, and could never be reached)
    const pp = this.player.position();
    const onPlayer = Math.hypot(anchor[0] - pp[0], anchor[2] - pp[2]) < 2;
    if (exact && !onPlayer && o.mode === 'takedown') { const dx = anchor[0] - pp[0], dz = anchor[2] - pp[2], L = Math.hypot(dx, dz); yaw = Math.atan2(-dx, -dz); anchor = [anchor[0] - (dx / L) * 3, anchor[1], anchor[2] - (dz / L) * 3]; }
    else if (onPlayer && o.mode === 'takedown') ({ anchor, yaw } = this.inFrontOfPlayer(3, true));
    this.drew = inHand && inHand !== was ? { now: inHand, was } : null;
    this.combatObj = { o, squad, anchor, yaw, wave: 0, waves: combatWaves(o), ids: [], start: this.time, done: false, failed: null, spawned: 0, onPlayer: onPlayer && o.mode !== 'takedown' };
    this.ai.freshFight(FAIR_START_S); this.fairUntil = this.time + FAIR_START_S; this.spawnWave();
    const drawn = this.reg.weapon(this.pc.weapon).class !== 'melee'; // (aiming is taught to who has a gun in his hand)
    this.teach.need(drawn && (o.mode === 'firefight' || o.mode === 'survive') ? 'lock_on' : o.mode === 'takedown' ? 'disarm' : 'melee', { objective: o.id ?? null }); // once per save, like every other teach
    return squad;
  }
  /** the gun's chamber full and at least three more loads of its rounds in his pockets; what he has beyond that stays */
  private roundsFor(weapon: string) {
    const w = this.reg.weapon(weapon), lead = this.player!.lead, full = w.magazine ?? 0; if (!full || !w.ammo) return;
    this.inv.ensure(lead).loaded.set(weapon, full); const g = this.guns.get(weapon); if (g) g.loaded = full;
    const short = full * 3 - this.inv.reserve(lead, weapon); if (short > 0) this.inv.give(lead, w.ammo, short);
  }
  /**
   * Spawn spots for a fight with no place of its own (anchored on the player), each with a clear line from him:
   * fanned round his facing (0, ±26°, ±52°, ±77°, then behind), at up to 5 m and 0.8 m short of anything the world's
   * rays hit at knee and chest height; a direction with under 2.4 m free is skipped. In a hotel room or corridor this
   * keeps every target in the room with him (first-hour bot gl4: M2's movers spawned beyond the 9F room's walls).
   */
  private clearSpotsAhead(n: number, wave = 0): V3[] {
    const p = this.player!.position(), a = this.player!.aim(), L = Math.hypot(a.dir[0], a.dir[2]);
    const fx = L > 1e-3 ? a.dir[0] / L : 0, fz = L > 1e-3 ? a.dir[2] / L : -1, base = Math.atan2(fx, fz);
    // who comes later comes from farther off, where the place allows it, and is not suddenly there
    const far = wave ? 14 : 5, out: V3[] = [], free: { ang: number; r: number }[] = [];
    for (const off of [0, 0.45, -0.45, 0.9, -0.9, 1.35, -1.35, Math.PI, Math.PI - 0.6, -(Math.PI - 0.6)]) {
      const ang = base + off, dx = Math.sin(ang), dz = Math.cos(ang);
      let t = far + 0.8; for (const h of [0.5, 1.2]) { const hit = this.world.ray([p[0], p[1] + h, p[2]], [dx, 0, dz], far + 0.8, this.player!.id); if (hit) t = Math.min(t, hit.t); }
      let R = Math.min(far, t - 0.8) - (wave % 2) * 0.4;
      while (wave && R > 5 && this.bodyRoom(p[0] + dx * R, p[1], p[2] + dz * R) === null) R -= 0.7; // (not on a bench, and not over a stairwell)
      if (t >= 2.4) free.push({ ang, r: R });
    }
    for (let i = 0; i < n; i++) {
      const f = free[i % Math.max(1, free.length)];
      if (!f) { out.push([p[0] + fx * 1.6, p[1], p[2] + fz * 1.6]); continue; }
      const r = Math.max(1.6, f.r - Math.floor(i / Math.max(1, free.length)) * 0.9);
      out.push([p[0] + Math.sin(f.ang) * r, p[1], p[2] + Math.cos(f.ang) * r]);
    }
    return out;
  }
  /** room for a body at (x, z) on a floor about as high as y (a stair, not a sofa): that floor's height, else null */
  private bodyRoom(x: number, y: number, z: number): number | null {
    const down = this.world.ray([x, y + 1, z], [0, -1, 0], 1.34); if (!down || down.t < 0.66) return null; const f = y + 1 - down.t;
    for (const h of [0.5, 1.2]) for (let k = 0; k < 8; k++) if (this.world.ray([x, f + h, z], [Math.sin(k * Math.PI / 4), 0, Math.cos(k * Math.PI / 4)], 0.3, this.player!.id)) return null;
    return f;
  }
  /** the floor he can walk to from where he stands, out to `reach` m, half a metre apart, with the way to each */
  private floorRound(reach: number): { x: number; y: number; z: number; way: number }[] {
    const p = this.player!.position(), N = 0.5, seen = new Set<string>(['0,0']), out: { x: number; y: number; z: number; way: number }[] = [], q: { i: number; j: number; y: number; way: number }[] = [{ i: 0, j: 0, y: p[1], way: 0 }];
    for (let n = 0; n < q.length; n++) { const c = q[n];
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const i = c.i + a, j = c.j + b, k = `${i},${j}`; if (seen.has(k) || Math.hypot(i, j) * N > reach) continue;
        const x0 = p[0] + c.i * N, z0 = p[2] + c.j * N; if ([0.5, 1.2].some((h) => this.world.ray([x0, c.y + h, z0], [a, 0, b], N, this.player!.id))) continue; // (from another side perhaps)
        seen.add(k); const x = p[0] + i * N, z = p[2] + j * N, y = this.bodyRoom(x, c.y, z); if (y === null) continue;
        const e = { i, j, y, way: c.way + N }; q.push(e); out.push({ x, y, z, way: e.way });
      } }
    return out;
  }
  /**
   * Whoever starts within 8 m of the player starts on floor he can walk to, clear of walls, furniture, him and each other. A place that is not
   * is changed for the nearest that is (tools/gameplay/fightCheck.ts: in M2's corridor two starts in three had a mover in the wall).
   */
  /** a ring round a spot in a passage three meters wide puts men in its walls: such a one is drawn in toward the spot until he fits (none fits: as it was) */
  private nearAnchor(spots: V3[], c: V3): V3[] {
    const out: V3[] = []; if (Math.abs(this.player!.position()[1] - c[1]) > 3 || this.bodyRoom(c[0], c[1], c[2]) === null) return spots;
    const fits = (x: number, z: number) => { const d = Math.hypot(x - c[0], z - c[2]), y = this.bodyRoom(x, c[1], z); return y !== null && out.every((o) => Math.hypot(o[0] - x, o[2] - z) >= 0.8) && (d < 0.1 || ![0.5, 1.2].some((h) => this.world.ray([c[0], c[1] + h, c[2]], [(x - c[0]) / d, 0, (z - c[2]) / d], d, this.player!.id))) ? y : null; };
    for (const s of spots) { let at = s; for (const k of [1, 0.8, 0.6, 0.45, 0.3, 0.15, 0]) { const x = c[0] + (s[0] - c[0]) * k, z = c[2] + (s[2] - c[2]) * k, y = fits(x, z); if (y !== null) { at = [x, y, z]; break; } } out.push(at); }
    return out;
  }
  private onOpenFloor(spots: V3[]): V3[] {
    const p = this.player!.position(), out: V3[] = []; let floor: ReturnType<Gameplay['floorRound']> | null = null;
    for (const s of spots) {
      const dx = s[0] - p[0], dz = s[2] - p[2], d = Math.hypot(dx, dz), apart = (x: number, z: number, m: number) => out.every((o) => Math.hypot(o[0] - x, o[2] - z) >= m);
      if (d > 8 || Math.abs(s[1] - p[1]) > 3) { out.push(s); continue; }
      const y = d >= 1.2 && apart(s[0], s[2], 0.8) && ![0.5, 1.2].some((h) => this.world.ray([p[0], p[1] + h, p[2]], [dx / d, 0, dz / d], d, this.player!.id)) ? this.bodyRoom(s[0], p[1], s[2]) : null;
      if (y !== null) { out.push([s[0], y, s[2]]); continue; }
      floor ??= this.floorRound(7); let best: V3 | null = null;
      for (const [gap, near] of [[0.9, 2], [0.8, 1.2], [0.55, 0.9]]) { let bd = Infinity; for (const f of floor) { const r = Math.hypot(f.x - p[0], f.z - p[2]); if (r < near || !apart(f.x, f.z, gap)) continue; const e = Math.hypot(f.x - s[0], f.z - s[2]) + (f.way - r) * 0.5; if (e < bd) { bd = e; best = [f.x, f.y, f.z]; } } if (best) break; }
      out.push(best ?? s);
    }
    return out;
  }
  /** the player's blows thrown, and per opponent of the story's fight: his health, blows thrown at him since it last fell, where he last got on */
  private swings = 0; private stuckT = 0; private stuck = new Map<string, { hp: number; from: number; since: number; x: number; z: number; still: number }>();
  /**
   * The net under a fight of the story: an opponent who has taken nothing from the player's blows for 20 s, or has been after him with his fists
   * for 20 s without getting anywhere, is set on open floor the player can walk to, out of his sight where there is any.
   */
  private freeStuck(dt: number) {
    const C = this.combatObj; if (!C || C.done || !this.player) { if (this.stuck.size) this.stuck.clear(); return; }
    if ((this.stuckT += dt) < 0.5) return; const step = this.stuckT; this.stuckT = 0; const p = this.player.position(), aim = this.player.aim().dir;
    for (const id of C.ids) {
      const a = this.ai.agents.get(id), hp = this.healthSys.state(id)?.hp ?? 0; if (!a || !a.alive || a.knockedOut || a.wounded || a.state === 'surrender' || a.state === 'flee') { this.stuck.delete(id); continue; }
      const d = Math.hypot(a.pos[0] - p[0], a.pos[2] - p[2]), s = this.stuck.get(id); if (!s || hp < s.hp - 0.01) { this.stuck.set(id, { hp, from: this.swings, since: 0, x: a.pos[0], z: a.pos[2], still: 0 }); continue; }
      s.hp = hp; if (d > 3.5) s.from = this.swings; // blows thrown at somebody else
      s.since = this.swings > s.from ? s.since + step : 0;
      const after = (a.state === 'charge' || a.state === 'melee') && d > 1.9; if (!after || Math.hypot(a.pos[0] - s.x, a.pos[2] - s.z) > 0.6) { s.x = a.pos[0]; s.z = a.pos[2]; s.still = 0; } else s.still += step;
      if (!(s.since > 20 && this.swings - s.from >= 6) && s.still <= 20) continue;
      const floor = this.floorRound(7).filter((f) => Math.hypot(f.x - p[0], f.z - p[2]) >= 1.6 && Math.hypot(f.x - a.pos[0], f.z - a.pos[2]) > 1); if (!floor.length) { this.stuck.delete(id); continue; }
      const L = Math.hypot(aim[0], aim[2]) || 1, hidden = (f: { x: number; y: number; z: number }) => { const dx = f.x - p[0], dz = f.z - p[2], r = Math.hypot(dx, dz); return (dx * aim[0] + dz * aim[2]) / (r * L) < 0.2 || !!this.world.ray([p[0], p[1] + 1.5, p[2]], [dx / r, 0, dz / r], r, this.player!.id); };
      const to = (floor.some(hidden) ? floor.filter(hidden) : floor).sort((u, v) => u.way - v.way).find((f) => f.way >= 3) ?? floor[floor.length - 1];
      a.pos[0] = to.x; a.pos[1] = to.y; a.pos[2] = to.z; a.vel = [0, 0]; a.goal = null; this.stuck.delete(id); this.emit('notice', { kind: 'fighterFreed', id });
    }
  }
  /**
   * A fight anchored on the player: the anchor and yaw for spawnRing so the fight starts in front of him, at his own
   * floor height. Takedown: the gunman stands `reach` m ahead, pulled in to 0.8 m short of the first thing the world's
   * ray hits (never closer than 1.6 m). Other modes: the anchor goes `reach` m ahead (same pull-in) and the ring opens
   * beyond it. Engine heading: forward = (-sin h, -cos h); spawnRing's takedown man is at anchor + forward(yaw)·3.
   */
  private inFrontOfPlayer(reach: number, takedown: boolean): { anchor: V3; yaw: number } {
    const p = this.player!.position(), a = this.player!.aim(), L = Math.hypot(a.dir[0], a.dir[2]);
    let fx = L > 1e-3 ? a.dir[0] / L : 0, fz = L > 1e-3 ? a.dir[2] / L : -1, r = 0;
    // chest and knee height: a wall, and a counter between them (first-hour bot on Low: the stick-up man spawned
    // behind the Corwin's desk, over a chest-high ray, and the player couldn't reach him). Straight ahead if there is room,
    // else the nearest side that has it: facing the counter he was put 1.6 m on, which was in it (run pl12)
    const base = Math.atan2(fx, fz);
    for (const off of [0, 0.45, -0.45, 0.9, -0.9, 1.35, -1.35, 1.9, -1.9, 2.5, -2.5, Math.PI]) {
      const dx = Math.sin(base + off), dz = Math.cos(base + off); let t = Infinity;
      for (const h of [0.5, 1.2]) { const hit = this.world.ray([p[0], p[1] + h, p[2]], [dx, 0, dz], reach + 0.8, this.player!.id); if (hit) t = Math.min(t, hit.t); }
      const free = Number.isFinite(t) ? Math.min(reach, t - 0.8) : reach; if (free > r + 0.1) { r = free; fx = dx; fz = dz; } if (r >= Math.min(1.35, reach)) break;
    }
    r = Math.max(r, 0.9);
    if (takedown) return { anchor: [p[0] + fx * (r - 3), p[1], p[2] + fz * (r - 3)], yaw: Math.atan2(-fx, -fz) };
    // the ring sits behind the anchor as seen along yaw: face the anchor back toward the player
    return { anchor: [p[0] + fx * r, p[1], p[2] + fz * r], yaw: Math.atan2(fx, fz) };
  }
  // ------------------------------------------------------------------ random events (meta/randomEvents.ts)
  /** narrative's repeatable random events: when and where one fires (heat, clock, act, cooldowns, one live at a time) */
  readonly randomEvents = new RandomEvents();
  private story = { act: 1, inMission: false, talking: false };
  private eventT = 0;
  /** the engine's resolved triggers (spots as x/z) */
  loadEventTriggers(list: readonly EventTrigger[]) { return this.randomEvents.load(list); }
  /**
   * Narrative's trigger files as written (content/triggers/*.json: encounters and overheard street talk). `resolve`
   * turns a place reference into world x/z. Each firing raises notice {kind:'randomEvent', id, spec, spot, do}: the
   * engine starts an `encounter`, and hands an `overhear` to audio (dialogue.overhear). Returns the number loaded.
   */
  loadContentTriggers(list: readonly unknown[], resolve: (ref: string) => [number, number] | null) {
    const ts = list.map((r) => fromContentTrigger(r as Record<string, any>, resolve)).filter((t): t is EventTrigger => !!t);
    return this.randomEvents.load(ts);
  }
  /** story flags and weather for narrative's trigger conditions (the engine's mission state) */
  bindTriggerState(o: { flag?: (f: string) => boolean; weather?: () => string }) { this.triggerState = o; }
  private triggerState: { flag?: (f: string) => boolean; weather?: () => string } = {};
  /** story missions completed (storyEvent missionDone; saved): ends the new-game grace for random encounters */
  storyMissionsDone = 0;
  /** unpaused real seconds of play (update() runs only while unpaused): the overhear real-time floor reads it */
  private realPlayS = 0;
  /** the story state the triggers read: the act, and whether a story mission is running */
  setStory(o: { act?: number; inMission?: boolean; talking?: boolean }) { Object.assign(this.story, o); if (o.act) this.wardrobe.act = o.act; }
  /** the engine ends the encounter (done, ignored, walked away): frees its live slot */
  randomEventEnded(id: string) { return this.randomEvents.ended(id); }
  /** what the street says the day after (meta/cityAnswers.ts) */
  readonly city = new CityAnswers();
  /** who comes back is known, and the day's one special (meta/regulars.ts) */
  readonly regulars = new Regulars();
  loadFood(f: FoodFile) { this.regulars.load(f); }
  /** he is at the counter of `biz`: how they greet somebody they know, or null */
  greetedAt(biz: string) { return this.regulars.visit(biz, this.minuteOfAll); }
  loadNextDay(d: NextDay, resolve: (ref: string) => [number, number] | null) { this.city.load(d, resolve); }
  private get minuteOfAll() { return this.clock.clock.day * 1440 + this.clock.clock.minutes; }
  private deed(kind: DeedKind, x: number, z: number) { this.city.deed(kind, x, z, this.minuteOfAll); }
  /** his deeds, from the events that tell of them */
  private wireDeeds() {
    const me = () => this.player?.id, here = () => this.player?.position() ?? [0, 0, 0];
    this.on('hit' as never, ((e: { target: string; shooter?: string; damage: number }) => { if (e.shooter === me() && e.damage > 0 && this.actors.get(e.target)?.kind === 'cop') { const p = here(); this.deed('officer', p[0], p[2]); } }) as never);
    this.on('propBroken' as never, ((e: { type: string; by?: string; at?: V3 }) => { if (e.type === 'storefront_glass' && e.by === me()) { const p = e.at ?? here(); this.deed('shop_wrecked', p[0], p[2]); } }) as never);
    this.on('fire' as never, ((e: { kind: string; fire?: { by?: string; x: number; z: number } }) => { const f = e.fire; if (e.kind === 'ignited' && f && f.by && f.by === me()) this.deed('fire', f.x, f.z); }) as never);
    this.on('notice' as never, ((e: { kind: string }) => { const p = here(); if (e.kind === 'vendorRobbed') this.deed('shop_robbed', p[0], p[2]); else if (e.kind === 'caught' && !this.story.inMission) this.deed('hero', p[0], p[2]); else if (e.kind === 'vehicleDestroyed' && this.pc.vehicle) this.deed('crash', p[0], p[2]); }) as never);
  }
  private updateRandomEvents(dt: number) {
    if ((this.eventT -= dt) > 0 || !this.player) return; this.eventT = 1;
    const p = this.player.position();
    const fired = this.randomEvents.tick({ date: this.clock.clock.date, x: p[0], z: p[2], minutes: this.clock.clock.minutes, day: this.clock.clock.day, heat: this.policeSys.phase(this.player.id) !== 'none', inMission: this.story.inMission, act: this.story.act, realS: this.realPlayS, grace: this.storyMissionsDone === 0 && this.story.act <= 1 && this.realPlayS < NEW_GAME_GRACE_MIN * 60, flag: this.triggerState.flag, weather: this.triggerState.weather?.() });
    if (!fired) { const q = this.city.tick({ x: p[0], z: p[2], at: this.minuteOfAll, busy: this.story.talking || this.pc.indoors || !!this.pc.vehicle || !!this.combatObj || this.policeSys.phase(this.player.id) !== 'none', flag: this.triggerState.flag }); if (q) this.emit('notice', { kind: 'randomEvent', id: q.id, spec: q.script, spot: q.spot, do: [{ type: 'overhear', script: q.script, radius: q.radius, falloff: 'soft' }] }); }
    if (fired) this.emit('notice', { kind: 'randomEvent', id: fired.trigger.id, spec: fired.trigger.spec, spot: fired.spot, do: fired.trigger.do ?? [] });
  }
  /** deliver's `softTimerS`: full pay on time, a quarter less per soft-timer's worth late, never below half */
  latePay(base: number, elapsedS: number, softTimerS?: number) { return latePay(base, elapsedS, softTimerS); }
  /**
   * An event's outcome (narrative's `outcomes.<choice>`): tip / cash [min, max] in dollars, an item given (keep) and
   * fenced for `fence` dollars, a kept item as a witnessed `crime` (`crimeVisible`: the witness system decides),
   * `heat` -1 (wallets handed to a cop), `vendorFreeDays` / `vendorClosedDays` at the spot, `blockGoodwill` (the block
   * remembers you helped). Returns what was applied.
   */
  applyEventOutcome(o: Record<string, unknown>, ctx: { at?: [number, number]; id?: string } = {}) {
    const p = this.player; if (!p) return null;
    const lead = p.lead, pos = p.position(), at = ctx.at ?? [pos[0], pos[2]];
    const range = (v: unknown) => (Array.isArray(v) ? Math.round((Number(v[0]) + this.rng.next() * (Number(v[1] ?? v[0]) - Number(v[0]))) * 100) : typeof v === 'number' ? v * 100 : 0);
    const out: Record<string, unknown> = {};
    const tip = range(o.tip) + range(o.cash); if (tip) { this.inv.addMoney(lead, tip, 'event'); out.cents = tip; }
    if (typeof o.item === 'string') {
      if (!this.reg.items.has(o.item)) this.reg.items.set(o.item, { id: o.item, name: o.item.replace(/^item\./, '').replace(/_/g, ' '), kind: 'misc', price: 0, stack: 9, sellable: true } as ItemDef);
      if (typeof o.fence === 'number') { this.inv.addMoney(lead, o.fence * 100, 'fence'); out.fenced = o.fence * 100; } else { this.inv.give(lead, o.item, 1); out.item = o.item; }
    }
    if (typeof o.crime === 'string') { const c = this.crime(o.crime as CrimeKind, { at: [at[0], pos[1], at[1]], visible: o.crimeVisible !== false }); out.crime = c ? c.kind : null; }
    if (typeof o.heat === 'number' && o.heat < 0) { let n = -o.heat; for (const r of [...this.policeSys.reports].filter((r) => r.perp === p.id).sort((a, b) => b.heat - a.heat)) { if (n <= 0) break; r.heat = Math.max(0, r.heat - 1); n--; } out.heat = o.heat; }
    if (typeof o.vendorFreeDays === 'number') { const id = `ev.free.${ctx.id ?? 'event'}.${this.clock.clock.day}`; this.addVendorPerk({ id, where: { x: at[0], z: at[1], r: 25 }, free: true }); this.timedPerks.push({ id, until: this.clock.clock.day + o.vendorFreeDays }); out.vendorFreeDays = o.vendorFreeDays; }
    if (typeof o.vendorClosedDays === 'number') { this.emit('notice', { kind: 'vendorClosed', at, days: o.vendorClosedDays }); out.vendorClosedDays = o.vendorClosedDays; }
    if (typeof o.blockGoodwill === 'number') { for (let i = 0; i < o.blockGoodwill; i++) this.remember('helped', [at[0], 0, at[1]]); out.blockGoodwill = o.blockGoodwill; }
    this.emit('notice', { kind: 'eventOutcome', id: ctx.id ?? null, ...out });
    return out;
  }
  /** Give an item, registering an id the content didn't declare as a quest item instead of throwing (objective pick-ups). */
  // ------------------------------------------------------------------ the pocket notebook (meta/notebook.ts; UI's Pocketbook page)
  /** one book per lead; narrative's content/ui/pocketbook.json drives it (storyEvent), the note* calls add to the active lead's */
  readonly pocketbook = new Pocketbook((lead, section, line, isNew) => this.emit('notebook', { lead, section, line, isNew }));
  private placeRef: ((ref: string) => { x: number; z: number } | null) | null = null;
  private activeLead() { return this.player?.lead ?? 'char.teddy_arce'; }
  /** The active lead's book: { lead, hand, empty, contacts, jobs (open first), addresses }. 'notebook' {lead, section, line, isNew} per new or changed line. */
  notebook(lead = this.activeLead()) { return this.pocketbook.view(lead); }
  /** narrative's pocketbook.json (the loader passes it as content.pocketbook) */
  loadPocketbook(t: PocketTable) { return this.pocketbook.load(t); }
  /** the engine's place resolver (missions.resolve): addresses and job places get x/z */
  bindPlaces(resolve: (ref: string) => { x: number; z: number } | null) { this.placeRef = resolve; }
  /**
   * The engine forwards the four story events it already has: missionOpen(id), missionDone(id), sideFound(id),
   * placeFound(id). Every pocketbook entry they fire is written in the right book. Returns lines written or changed.
   */
  storyEvent(kind: StoryEventKind, id: string) {
    if (kind === 'missionOpen') this.deliverMissionSlip(id);
    if (kind === 'missionDone') { this.storyMissionsDone++; this.city.mission(id, this.minuteOfAll); }
    return this.pocketbook.fire(kind, id, this.activeLead(), this.clock.clock.day, (r) => this.placeRef?.(r) ?? null);
  }

  // ------------------------------------------------------------------ the 1974 phone (meta/phoneDirectory.ts; narrative content/ui/phone.json)
  readonly phoneDir = new PhoneDirectory();
  readonly slips = new SlipBox();
  readonly callLines = new CallLines();
  loadCallScripts(list: readonly unknown[]) { return this.callLines.load(list); }
  /** contacts in the cage tonight (bail.post, favor.cage): an event state the engine or a mission sets */
  readonly cage = new Set<string>();
  /** the last plate the player looked at or noted (favor.run_plate) */
  lastPlate: { plate: string; vehicleId?: string; owner?: string } | null = null;
  loadPhone(json: unknown) { return this.phoneDir.load(json); }
  setInCage(character: string, on: boolean) { if (on) this.cage.add(character); else this.cage.delete(character); }
  notePlate(plate: string, vehicleId?: string, owner?: string) { this.lastPlate = { plate, vehicleId, owner }; }
  private phoneCtx(ownPhone: boolean): CallContext {
    const lead = this.activeLead(), bk = this.pocketbook.book(lead);
    const knows = (ch: string) => [...bk.contacts.values()].some((c) => c.character === ch || c.id === ch);
    return { lead, wanted: !!this.player && this.policeSys.phase(this.player.id) !== 'none', minutes: this.clock.clock.minutes, day: this.clock.clock.day, act: this.story.act, ownPhone, cashCents: this.inv.ensure(lead).money, knows };
  }
  /** the active lead's phone book for UI: contacts, their calls, and why each can't be made now (null = can) */
  phoneBook(ownPhone = false) { return this.phoneDir.book(this.phoneCtx(ownPhone)); }
  /**
   * Make a call. Pays the dime (payphone) and the call's cost, stamps cooldown and uses, and applies the effect:
   * relationship deltas (event 'relationship'), activities, the cab (the sim's cab or a named driver), the car brought
   * round, favours, bail, info scripts (text-only call lines), a channel's waiting slips. Raises notice {kind:'phoneCall'}.
   */
  phoneCall(contactId: string, label: string, o: { ownPhone?: boolean } = {}) {
    const x = this.phoneCtx(!!o.ownPhone);
    // bail with nobody in the cage: the bondsman says so, nothing is charged or stamped
    { const k = this.phoneDir.contacts.get(contactId), c = k?.calls.find((q) => q.label === label); if (c?.effect === 'bail.post' && !this.cage.size) { this.emit('notice', { kind: 'phoneCall', contact: contactId, label, ok: false, reason: 'nobodyInCage', line: whyNotText(this.phoneDir.content, 'nobodyInCage') }); return { ok: false as const, reason: 'nobodyInCage' as CantCall, line: whyNotText(this.phoneDir.content, 'nobodyInCage') }; } }
    const r = this.phoneDir.call(contactId, label, x);
    if (!r.ok) { if (r.reason === 'night' && !o.ownPhone) this.emit('notice', { kind: 'coinReturn', cents: 0 }); this.emit('notice', { kind: 'phoneCall', contact: contactId, label, ok: false, reason: r.reason, line: r.line }); return r; }
    if (r.cents && !this.inv.spend(x.lead, r.cents, 'phone')) return { ok: false as const, reason: 'noDime' as CantCall };
    const e = r.effect, who = r.contact.character ?? r.contact.id, out: Record<string, unknown> = { kind: e.kind };
    const rel = (delta: number, reason: string) => { if (delta) this.emit('relationship', { a: x.lead, b: who, delta, reason }); };
    switch (e.kind) {
      case 'relationship':
        rel(e.delta, 'phone');
        if (!e.delta) {
          // nobody picks up (rel+0: Carl's 'out', Lisle 'calls back'): in 1974 the dime drops back (oversight via UI)
          out.line = this.phoneDir.content.noAnswer?.default; out.answered = false;
          if (r.cents) { this.inv.addMoney(x.lead, r.cents, 'phone refund'); this.emit('notice', { kind: 'coinReturn', cents: r.cents }); (r as { cents: number }).cents = 0; }
        }
        break;
      case 'activity': this.emit('notice', { kind: 'activityOffer', activity: e.activity, arg: e.arg ?? null, from: who }); out.activity = e.activity; break;
      case 'cab':
        out.called = this.hailCab(); if (out.called) { this.emit('notice', { kind: 'cabCalled', driver: e.driver, etaMin: e.etaMin }); break; }
        // none free: 'Cab on its way.' was a lie, and it kept the dime (playtest)
        out.line = this.phoneDir.content.noAnswer?.noCabs ?? 'Every car we have is out. Try the street.'; if (r.cents) { this.inv.addMoney(x.lead, r.cents, 'phone refund'); this.emit('notice', { kind: 'coinReturn', cents: r.cents }); (r as { cents: number }).cents = 0; } this.phoneDir.lastCall.delete(`${contactId}#${label}`);
        break;
      case 'vehicle': this.emit('notice', { kind: 'vehicleSummon', vehicle: e.vehicle, etaMin: e.etaMin, by: who }); break;
      case 'favor':
        if (e.favor === 'run_plate') { out.plate = this.lastPlate; rel(-1, 'favor'); }
        else if (e.favor === 'cage') { out.booked = [...this.cage]; rel(-1, 'favor'); }
        else this.emit('notice', { kind: 'favor', favor: e.favor, by: who, day: x.day });
        break;
      case 'bail': {
        // the call's cost is the bail (narrative: $50 via the bondsman), already paid with the call
        const jailed = [...this.cage][0]!;
        this.cage.delete(jailed); this.emit('relationship', { a: x.lead, b: jailed, delta: 2, reason: 'bail' }); out.bailed = jailed; break;
      }
      case 'info': {
        // pick one eligible line (its `if` flag holds) through the script's shuffle-bag; play only that line
        const l = this.callLines.pick(e.script, (f) => !!this.triggerState.flag?.(f), () => this.rng.next());
        if (!l) { out.line = this.phoneDir.content.noAnswer?.default; break; }
        this.emit('notice', { kind: 'phoneScript', script: e.script, lineId: l.id, speaker: l.speaker ?? who, text: l.text, channel: 'phone', voiced: false });
        Object.assign(out, { script: e.script, lineId: l.id, speaker: l.speaker ?? who, text: l.text }); break;
      }
      case 'messages': out.slips = this.slips.read(x.lead, e.channel); break;
      default: out.unknown = (e as { effect?: string }).effect;
    }
    // the lead's own channel number (the desk, the answering service) reads the slips waiting there
    const ch = this.phoneDir.content.channels?.[x.lead];
    if (ch && (r.contact.id === `ph.${ch.id}` || r.contact.number === ch.number)) out.slips = this.slips.read(x.lead, ch.id);
    this.emit('notice', { kind: 'phoneCall', contact: contactId, label, ok: true, cents: r.cents, result: out });
    return { ok: true as const, cents: r.cents, result: out };
  }
  /** call the lead's own channel (the Corwin desk, Belmont Answering, Eleni): the slips waiting are read back */
  phoneChannel(o: { ownPhone?: boolean } = {}) {
    const lead = this.activeLead(), ch = this.phoneDir.content.channels?.[lead];
    if (!ch) return { ok: false as const, reason: 'unknown' as CantCall };
    if (this.player && this.policeSys.phase(this.player.id) !== 'none') return { ok: false as const, reason: 'wanted' as CantCall };
    if (!o.ownPhone && !this.inv.spend(lead, DIME_CENTS, 'phone')) return { ok: false as const, reason: 'noDime' as CantCall };
    const slips = this.slips.read(lead, ch.id);
    this.emit('notice', { kind: 'phoneCall', contact: `channel.${ch.id}`, label: ch.name, ok: true, cents: o.ownPhone ? 0 : DIME_CENTS, result: { kind: 'messages', slips } });
    return { ok: true as const, channel: ch.id, slips };
  }
  // ------------------------------------------------------------------ UI's host.phone (UI 96c7e3e7, src/shared/uiHost.ts)
  private phoneWhere: { where: 'booth' | 'own'; place?: string } = { where: 'booth' };
  /** open the dial at a booth or the lead's own phone (the engine calls this before ui.show('phone')) */
  phoneOpen(where: 'booth' | 'own', place?: string) { this.phoneWhere = { where, place }; }
  private slipView(s: Slip) {
    const h = Math.floor(s.minutes / 60) % 24, m = String(Math.floor(s.minutes % 60)).padStart(2, '0');
    return { id: s.id, channel: s.channel, from: s.from, text: s.text, time: `${((h + 11) % 12) + 1}:${m} ${h < 12 ? 'AM' : 'PM'}`, read: s.read };
  }
  /** UI's PhoneView: the lead's book (Pocketbook-gated), each call ready or not and why, the dime, the channel's waiting count */
  phoneView() {
    const own = this.phoneWhere.where === 'own', lead = this.activeLead(), ch = this.phoneDir.content.channels?.[lead];
    const book = this.phoneBook(own);
    return {
      where: this.phoneWhere.where, place: this.phoneWhere.place, dime: own ? 0 : DIME_CENTS,
      wanted: !!this.player && this.policeSys.phase(this.player.id) !== 'none',
      late: (() => { const mm = ((this.clock.clock.minutes % 1440) + 1440) % 1440; return mm >= 60 && mm < 420; })(),
      channel: ch ? { id: ch.id, name: ch.name, number: ch.number ?? '', waiting: this.slips.waiting(lead, ch.id).length } : null,
      contacts: book.map((c) => ({ id: c.id, name: c.name, number: c.number, calls: c.calls.map((k) => {
        const bail = k.effect === 'bail.post' && !this.cage.size;
        const reason = bail ? 'nobodyInCage' : k.why;
        const note = reason ? whyNotText(this.phoneDir.content, reason, k.cooldownMin) : undefined;
        return { id: k.label, label: k.label, type: k.type, cents: (own ? 0 : DIME_CENTS) + Math.round((k.cost ?? 0) * 100), ready: !reason, note: note || undefined, hidden: !!reason && !note };
      }).filter((k) => !k.hidden).map(({ hidden: _h, ...k }) => k) })).filter((c) => c.calls.length),
    };
  }
  /** UI's call(contact, call): { answered, ok, text } */
  phoneCallUi(contact: string, call: string) {
    const r = this.phoneCall(contact, call, { ownPhone: this.phoneWhere.where === 'own' }) as any;
    if (!r.ok) return { answered: r.reason !== 'night' && r.reason !== 'wanted', ok: false, text: r.line ?? (r.reason === 'night' ? this.phoneDir.content.noAnswer?.night ?? whyNotText(this.phoneDir.content, 'night') : whyNotText(this.phoneDir.content, r.reason, this.phoneDir.contacts.get(contact)?.calls.find((q) => q.label === call)?.cooldownMin) || undefined) };
    const res = r.result ?? {};
    const text = res.text ?? res.line ?? (res.kind === 'cab' ? 'Cab on its way.' : res.kind === 'vehicle' ? 'The car will be brought around.' : res.kind === 'favor' && res.plate !== undefined ? (res.plate ? `The plate: ${res.plate.plate}${res.plate.owner ? `, ${res.plate.owner}` : ''}.` : 'No plate to run.') : res.kind === 'favor' && res.booked ? (res.booked.length ? `In the cage: ${res.booked.length}.` : 'Nobody of yours.') : res.bailed ? 'Bail posted.' : undefined);
    return { answered: res.answered !== false, ok: true, text };
  }
  /** UI's callIn(): the lead's channel read back */
  phoneCallIn() { const r = this.phoneChannel({ ownPhone: this.phoneWhere.where === 'own' }) as any; return r.ok ? { slips: r.slips.map((s: Slip) => this.slipView(s)), text: r.slips.length ? undefined : 'No messages.' } : { slips: [], text: r.reason === 'wanted' ? 'Not now.' : 'No dime.' }; }
  /** UI's slips(): every slip kept (read), for the Pocketbook page */
  phoneSlips() { const lead = this.activeLead(); return this.slips.slips.filter((s) => s.lead === lead && s.read).map((s) => this.slipView(s)); }
  /** the lead picks slips up in person: behind the Corwin desk (the pigeonhole) or a note under the door. Raises notice {kind:'slips'} for uiEvents 'slips'. */
  pickUpSlips(how: 'desk' | 'underDoor') { const lead = this.activeLead(); const got = this.slips.read(lead, how); if (got.length) this.emit('notice', { kind: 'slips', how, slips: got.map((s) => this.slipView(s)) }); return got.map((s) => this.slipView(s)); }
  /** UI's host.phone object, as the contract names it */
  phoneHost() { return { view: () => this.phoneView(), call: (c: string, k: string) => this.phoneCallUi(c, k), callIn: () => this.phoneCallIn(), slips: () => this.phoneSlips() }; }
  /** a mission opened: its hook's slip goes to the lead whose channel it names (missionHooks) */
  private deliverMissionSlip(mission: string) {
    const c = this.phoneDir.content; const h = c.missionHooks?.find((m) => m.mission === mission); if (!h) return;
    const lead = Object.entries(c.channels ?? {}).find(([, v]) => v.id === h.channel)?.[0] ?? this.activeLead();
    const slip = this.slips.deliver({ lead, channel: h.channel, from: h.from, text: h.text, day: this.clock.clock.day, minutes: this.clock.clock.minutes, mission });
    if (slip) this.emit('notice', { kind: 'slip', slip });
  }
  /** a slip from a pool ({who} {time}), e.g. when a contact calls while the lead is out */
  leaveSlip(lead: string, channel: string, from: string, whoName: string) {
    const pool = this.phoneDir.content.messagePools?.[channel] ?? []; if (!pool.length) return null;
    const t = pool[Math.floor(this.rng.next() * pool.length)];
    return this.slips.deliver({ lead, channel, from, text: fillSlip(t, whoName, this.clock.clock.minutes), day: this.clock.clock.day, minutes: this.clock.clock.minutes });
  }
  /** Direct writes (the engine / narrative for anything outside the table): the active lead's book. */
  noteContact(c: Omit<ContactLine, 'met'>) { return this.pocketbook.book(this.activeLead()).contact(c, this.clock.clock.day); }
  noteJob(j: Omit<JobLine, 'written'>) { const t = this.pocketbook.jobFor(j.id); return this.pocketbook.book(this.activeLead()).job(t ? { ...j, title: t.title, note: t.note ?? j.note, giver: t.giver ?? j.giver } : j, this.clock.clock.day); }
  noteAddress(a: Omit<AddressLine, 'written'>) { return this.pocketbook.book(this.activeLead()).address(a, this.clock.clock.day); }

  /**
   * The canonical item id for anything a caller might pass: the id itself; gameplay's placeholder ids (item.snub →
   * narrative's item.mercer_38_pocketbook); or a weapon id (weapon.X → the item that carries it). null if nothing fits.
   */
  resolveItemId(id: string): string | null {
    if (this.reg.items.has(id)) return id;
    const legacy = LEGACY_ITEM_IDS[id]; if (legacy && this.reg.items.has(legacy)) return legacy;
    if (id.startsWith('weapon.')) { for (const it of this.reg.items.values()) if (it.weapon === id) return it.id; }
    const back = Object.entries(LEGACY_ITEM_IDS).find(([, v]) => v === id)?.[0]; if (back && this.reg.items.has(back)) return back; // narrative id asked of the default catalogue
    return null;
  }
  /**
   * Give an item by any id form (resolveItemId). A weapon, ammo or other catalogue-shaped id that resolves to nothing
   * is refused LOUDLY (console + a 'notice' {kind:'unknownItem'}), never registered as a useless misc item (oversight:
   * UI's weapon wheel got silent failures). Unknown non-weapon ids (a mission's quest prop) are still registered, as before.
   */
  giveItem(lead: string, id: string, qty = 1) {
    const rid = this.resolveItemId(id);
    if (rid) return this.inv.give(lead, rid, qty);
    if (/^(weapon|item\.ammo|item\.(service|snub|pistol|pump|rifle|sawnoff|knife|revolver|tommy|shotgun))/.test(id) || /_(22|25|32|38|45)_/.test(id)) {
      const msg = `giveItem: unknown weapon/ammo id "${id}" (see g.weaponCatalog() for the canonical ids)`;
      console.warn(msg); this.emit('notice', { kind: 'unknownItem', id, message: msg });
      return false;
    }
    this.reg.items.set(id, { id, name: id.replace(/^item\./, '').replace(/_/g, ' '), kind: 'misc', price: 0, stack: 20, sellable: false } as ItemDef);
    return this.inv.give(lead, id, qty);
  }
  /** Every weapon in the catalogue, canonical ids for UI (the weapon wheel) and tools: item id, weapon id, name, class. */
  weaponCatalog() {
    return [...this.reg.items.values()].filter((i) => i.kind === 'weapon' && i.weapon).map((i) => { const w = this.reg.weapon(i.weapon!); return { item: i.id, weapon: w.id, name: this.displayName(i.id, i.name), class: w.class, family: w.family, ammo: w.ammo ?? null }; });
  }
  private timedPerks: { id: string; until: number }[] = [];
  // the hot-dog cart fire: a real fire on the cart, an extinguisher to put it out, 40 s before the umbrella goes
  private cartFire: { fire: string; t: number; out: boolean; lost: boolean; douseFor: number } | null = null;
  static CART_FIRE = { loseAfterS: 40, douseS: 8, reach: 3 } as const;
  startCartFire(at: [number, number]) { const f = this.fire.start(at[0], at[1], 'wood', null, 1.4); f.fuel = 60; this.cartFire = { fire: f.id, t: 0, out: false, lost: false, douseFor: 0 }; return f.id; }
  cartFireState() { const c = this.cartFire; return c ? { out: c.out, lost: c.lost, elapsedS: +c.t.toFixed(1) } : null; }
  private updateCartFire(dt: number) {
    const c = this.cartFire; if (!c || c.out || c.lost) return;
    c.t += dt;
    if (c.douseFor > 0) { c.douseFor -= dt; if (this.fire.douse(c.fire, (60 / Gameplay.CART_FIRE.douseS) * dt)) { c.out = true; this.emit('notice', { kind: 'cartFireOut' }); return; } }
    if (!this.fire.fires.has(c.fire)) { c.out = true; return; }
    if (c.t >= Gameplay.CART_FIRE.loseAfterS) { c.lost = true; this.emit('notice', { kind: 'cartLost' }); }
  }
  /** crouched within `r` m behind a ped who hasn't turned to you: the radio thief, caught in the act */
  sneakedUpOn(pedId: string, r = 3) {
    const p = this.player, q = this.port.ped(pedId); if (!p || !q || !this.pc.crouch) return false;
    const pos = p.position(), d = Math.hypot(q.x - pos[0], q.z - pos[2]); if (d > r) return false;
    const facing = Math.abs(wrapAngle(Math.atan2(-(pos[0] - q.x), -(pos[2] - q.z)) - q.yaw));
    return facing > Math.PI * 0.55; // he's looking the other way (behind his shoulder line)
  }

  /** things to pick up off the street (meta/collectibles.ts): Hollis's postcards, a goto's scattered `collect` items */
  readonly collectibles = new Collectibles();
  /** Place collectibles (the engine resolves narrative's `at` to x/z). Unknown items are registered as quest items. Returns how many were placed. */
  addCollectibles(list: readonly CollectibleSpot[]) {
    for (const s of list) if (s?.item && !this.reg.items.has(s.item)) this.reg.items.set(s.item, { id: s.item, name: s.label ?? s.item.replace(/^item\./, '').replace(/_/g, ' '), kind: 'misc', price: 0, stack: 99, sellable: false } as ItemDef);
    return this.collectibles.add(list);
  }
  /** the spots close enough to glint, for the engine's sparkle */
  collectibleGlints() { const p = this.player?.position(); return p ? this.collectibles.glint(p[0], p[2]) : []; }
  private pickUpCollectible(id: string) {
    const p = this.player; if (!p) return null;
    const s = this.collectibles.take(id); if (!s) return null;
    this.inv.give(p.lead, s.item, 1);
    this.emit('notice', { kind: 'collected', id: s.id, item: s.item, line: s.line ?? null, speaker: s.speaker ?? null, set: s.set ?? s.id.split('_')[0] });
    return s;
  }
  /** first-need teaching (meta/teach.ts): `teach {verb}` at the first need, `taught {verb}` at the first use */
  readonly teach = new Teach((t, e) => this.emit(t, e));
  private teachT = 0; private heatSeen = false; private playerHits = 0; private blowsTaken = 0;
  /** a fight of the story has just begun: he cannot be hurt yet */
  private fairUntil = 0; private unseen = false;
  /** seconds he is left alone when the picture comes back */
  static BACK_S = 0.8;
  /**
   * The player can't see or do anything: a black screen, an elevator ride, a card, a film. Nobody hurts him then, nor in the first moment after
   * (the movers beat Teddy from 60 to 17 behind the elevator's black). The engine sets it every frame.
   */
  setUnseen(on: boolean) { if (on === this.unseen) return; this.unseen = on; if (!on) { this.fairUntil = Math.max(this.fairUntil, this.time + Gameplay.BACK_S); if (this.combatObj) this.ai.freshFight(Gameplay.BACK_S); } }
  /** whom the step's fight is against and who is still on his feet, for the camera (engine/fightCam) */
  fightFoes(): { x: number; y: number; z: number }[] { const C = this.combatObj; if (!C || C.done) return []; return C.ids.flatMap((id) => { const a = this.ai.agents.get(id), q = a?.alive && !a.knockedOut && !a.wounded ? this.actors.get(id)?.pos() : null; return q ? [{ x: q[0], y: q[1], z: q[2] }] : []; }); }
  /** whom the step protects, down and hurt */
  private wardDown: string | null = null;
  private combatObj: { /** the next wave comes at this time */ breathT?: number; o: CombatObjective; squad: string; anchor: V3; yaw: number; wave: number; waves: ReturnType<typeof combatWaves>; ids: string[]; start: number; done: boolean; failed: string | null; spawned: number; onPlayer?: boolean; /** fighters of this wave that found room, when it spawned, and the retries of one that found none */ waveIds?: number; waveAt?: number; retryAt?: number; firstTry?: number } | null = null;
  /** narrative's archetype combat blocks (id → {weapon, hp, nerve, surrender, style}); the loader passes them in content */
  readonly archetypeCombat = new Map<string, NarrativeCombat>();
  loadArchetypeCombat(m: Record<string, unknown>) { for (const [id, v] of Object.entries(m)) if (v && typeof v === 'object') this.archetypeCombat.set(id, v as NarrativeCombat); }
  /** a narrative weapon item → a gameplay weapon (the registry's item link, else the known names) */
  private weaponForItem(item: string): { id: string; melee: boolean } | null {
    const wid = this.reg.items.get(item)?.weapon ?? (this.reg.weapons.has(item) ? item : ITEM_WEAPON[item]);
    if (!wid || !this.reg.weapons.has(wid)) return null;
    return { id: wid, melee: this.reg.weapon(wid).class === 'melee' };
  }
  private readonly agentLooks = new Map<string, { archetype?: string; character?: string }>();
  /** What a spawned fighter looks like, for the engine's bodies: narrative's archetype or named character (null: a plain hood). */
  agentLook(id: string): { archetype?: string; character?: string } | null { return this.agentLooks.get(id) ?? (this.brawls.get(id)?.archetype ? { archetype: this.brawls.get(id)!.archetype } : null); }
  /** `force`: over the quality budget if need be (a wave none of whose fighters found room) */
  private spawnWave(force = false) {
    const C = this.combatObj!; const w = C.waves[C.wave] ?? [];
    C.waveIds = 0; C.waveAt = this.time;
    const pl = this.player?.position(), marked = C.wave === 0 && C.o.spots && C.o.spots.length >= w.length && pl && C.o.spots.every((q) => Math.abs(q[1] - pl[1]) < 2.5 && Math.hypot(q[0] - pl[0], q[2] - pl[2]) > 1.2 && Math.hypot(q[0] - pl[0], q[2] - pl[2]) < 30) ? C.o.spots.slice(0, w.length) : null;
    const spots = marked ?? this.onOpenFloor(C.onPlayer ? this.clearSpotsAhead(w.length, C.wave) : this.nearAnchor(spawnRing(C.anchor, w.length, C.o.mode, C.yaw, C.wave), C.anchor));
    w.forEach((t, i) => {
      const base = withNarrative(fighterFor(t, C.o.mode), t.archetype ? this.archetypeCombat.get(t.archetype) : undefined, (it) => this.weaponForItem(it));
      // the objective's enemyWeapons win over the archetype's (in turn across the fighters)
      const ew = C.o.enemyWeapons?.length ? this.weaponForItem(C.o.enemyWeapons[(C.spawned++) % C.o.enemyWeapons.length]) : null;
      const armed = ew ? (ew.melee ? { ...base, melee: ew.id, gun: null } : { ...base, gun: ew.id, ammo: base.ammo ?? 12 }) : base;
      const f = C.o.mode === 'melee' ? { ...armed, gun: null } : armed, id = t.character ?? `${C.squad}.${C.wave}.${i}`;
      const a = this.spawnCombatant({ id, faction: f.faction, squad: C.squad, pos: spots[i], yaw: C.yaw, weapon: f.gun, melee: f.melee, ammo: f.ammo, hp: f.hp, leader: i === 0, force });
      if (!a) return; // over the quality budget: the wave is smaller
      C.waveIds!++;
      this.agentLooks.set(id, { ...(t.archetype ? { archetype: t.archetype } : {}), ...(t.character ? { character: t.character } : {}) });
      a.level = C.o.level; if (C.o.mode === 'takedown' && a.gun) { a.holdUp = true; a.patience = (C.o as { tutorial?: unknown }).tutorial ? PATIENCE_LEARN : PATIENCE; if ((C.o as { tutorial?: unknown }).tutorial) a.warnAt = LEARN_WARN; }
      if ((C.o as { tutorial?: unknown }).tutorial && C.o.level === 'easy' && (C.o.mode === 'takedown' || C.o.mode === 'melee')) { a.lesson = new Lesson(roundsFor(w.length)); const mf = this.melee.fighters.get(id); if (mf) mf.profile = { ...mf.profile, speed: mf.profile.speed * 0.62 }; } // (blows that can be read)
      // they have come for him: they face him and know he is there (M2's movers stood with their backs to him, and let him stand)
      { const p = this.player!.position(), dx = p[0] - a.pos[0], dz = p[2] - a.pos[2]; if (Math.hypot(dx, dz) < (marked || C.wave ? 30 : 9) && Math.abs(a.pos[1] - p[1]) < 3) { a.yaw = Math.atan2(-dx, -dz); a.lastKnown = [p[0], p[2]]; if (a.state === 'idle') a.state = 'alert'; } }
      if (f.nerve !== undefined) { a.bravery = f.nerve; a.morale = Math.min(a.morale, 0.4 + f.nerve * 0.6); }
      if (f.noSurrender) a.noSurrender = true;
      C.ids.push(id);
    });
  }
  // ------------------------------------------------------------------ the loose horse (missions/horse.ts; sim's horse)
  /** the quest's horse: its sim id, and which verb is running (herd, soothe, lead) */
  private horse: { id: number; herd: HerdState | null; soothe: SootheState | null; lead: boolean; leadWanted: boolean; broke: boolean; flavour: Set<string>; herdT: number } | null = null;
  /** Put the quest's horse on the street through the sim (or adopt one already there). Returns its id, or null with no sim support. */
  bindHorse(at: [number, number] | { id: number }) {
    const sim = this.simLike; if (!sim?.spawnHorse) return null;
    const id = 'id' in (at as object) ? (at as { id: number }).id : sim.spawnHorse((at as [number, number])[0], (at as [number, number])[1]);
    this.horse = { id, herd: null, soothe: null, lead: false, leadWanted: false, broke: false, flavour: new Set(), herdT: 0 };
    if (!this.horseWired) {
      this.horseWired = true;
      // what breaks a soothe: gunfire on the block, a horn close by; her bolt is the groom's line
      this.on('shot', (e: { origin?: V3 }) => { const v = this.horseView(); if (this.horse && v && (!e.origin || Math.hypot(e.origin[0] - v.x, e.origin[2] - v.z) < 120)) this.horse.broke = true; });
      sim.on?.('honk', (e: { x: number; z: number }) => { const v = this.horseView(); if (this.horse && v && Math.hypot(e.x - v.x, e.z - v.z) < SOOTHE.breakR) this.horse.broke = true; });
      sim.on?.('horseBolt', (e: { id: number }) => { if (this.horse && e.id === this.horse.id) this.horseBark('bolt'); });
    }
    return id;
  }
  private horseWired = false;
  /** garment racks and pushcarts on the herd's stretch (engine: interiors/street props), for the pushboy's line */
  horseRacks: [number, number][] = [];
  setHorseRacks(list: [number, number][]) { this.horseRacks = list.slice(); }
  private horseView() { const h = this.horse; return h ? this.simLike?.horseStates?.find((x) => x.id === h.id) ?? null : null; }
  /** o4 herd: from/to as positions (the engine resolves narrative's corners). Poll herdState(). */
  beginHerd(spec: HerdSpec) { if (!this.horse) return false; this.horse.herd = startHerd(spec); this.horse.herdT = 0; this.horse.soothe = null; this.leadHorse(false); return true; }
  herdState() { const h = this.horse?.herd, v = this.horseView(); if (!h || !v) return null; return { done: h.done, toGoM: Math.round(Math.hypot(v.x - h.spec.to[0], v.z - h.spec.to[1])), pausedS: Math.max(0, +h.pauseFor.toFixed(1)), horse: v.state }; }
  /** o5 soothe: `seconds` beside her with the button held (doubled without sugar). Poll sootheState(). */
  beginSoothe(o: { seconds?: number; withinM?: number } = {}) {
    if (!this.horse || !this.player) return false;
    const sugar = this.inv.has(this.player.lead, 'item.sugar_cubes');
    this.horse.herd = null; this.horse.soothe = startSoothe({ ...o, sugar }); return true;
  }
  sootheState() { const s = this.horse?.soothe; return s ? { done: s.done, progress: +(s.got / s.need).toFixed(2), seconds: s.need, holding: s.holding } : null; }
  /** o6 lead: on the halter, she follows at a walk; a sprint drops it (the context button takes it back). */
  leadHorse(on: boolean) {
    const h = this.horse; if (!h) return false;
    if (on) { h.soothe = null; h.herd = null; } // the lead is the last verb: it replaces the others
    h.leadWanted = on; h.lead = on && !!this.simLike?.horseLead?.(h.id, on ? (this.player?.id ?? 'player') : null);
    if (!on) this.simLike?.horseLead?.(h.id, null);
    return h.lead;
  }
  /** a line from the quest (narrative's herd.lines keys: start, bolt, corner, rack, cab, done) */
  private horseBark(line: string) { const h = this.horse; if (!h) return; const v = this.horseView(); this.emit('bark', { id: `horse:${h.id}`, pool: 'horse', line, bark: line, at: v ? [v.x, 0, v.z] : null }); }
  private updateHorse(dt: number) {
    const h = this.horse, p = this.player; if (!h || !p) return;
    const v = this.horseView(); if (!v) return;
    const pos = p.position();
    if (h.herd) {
      h.herdT += dt;
      const r = stepHerd(h.herd, { x: v.x, z: v.z, bolting: v.state === 'bolt' }, { x: pos[0], z: pos[2] }, dt);
      this.simLike?.horseLure?.(h.id, r.lure);
      for (const e of h.herd.events) this.horseBark(e);
      // the pushboy's line: the first time she passes within 4 m of a garment rack or a vendor's cart; else 6 s in
      if (!h.flavour.has('rack')) {
        const near = this.horseRacks.some(([x, z]) => Math.hypot(x - v.x, z - v.z) < 4) || [...this.vendorPos.values()].some((c) => Math.hypot(c.x - v.x, c.z - v.z) < 4);
        if (near || (h.herdT > 6 && !this.horseRacks.length)) { h.flavour.add('rack'); this.horseBark('rack'); }
      }
      if (!h.flavour.has('cab') && (this.simLike?.vehicles ?? []).some((c: { x: number; z: number; speed?: number }) => Math.hypot(c.x - v.x, c.z - v.z) < 9 && (c.speed ?? 0) < 0.5)) { h.flavour.add('cab'); this.horseBark('cab'); }
    }
    if (h.soothe) {
      const d = Math.hypot(v.x - pos[0], v.z - pos[2]);
      const r = stepSoothe(h.soothe, { dist: d, speed: this.pc.speed, sprinting: this.pc.sprinting, broke: h.broke }, dt);
      h.broke = false;
      if (r === 'broken') this.emit('notice', { kind: 'horseStartled', id: h.id });
      if (r === 'done' && !h.flavour.has('soothed')) { h.flavour.add('soothed'); if (this.inv.has(p.lead, 'item.sugar_cubes')) this.inv.take(p.lead, 'item.sugar_cubes'); this.emit('notice', { kind: 'horseCalm', id: h.id }); }
    }
    if (h.leadWanted && h.lead && this.pc.sprinting) { h.lead = false; this.simLike?.horseLead?.(h.id, null); this.emit('notice', { kind: 'leadDropped', id: h.id }); }
  }
  /** the context button beside the horse: soothe (o5), take the halter (o6) */
  private horseContext(p: V3) {
    const h = this.horse, v = this.horseView(); if (!h || !v) return null;
    if (Math.hypot(v.x - p[0], v.z - p[2]) > SOOTHE.withinM + 0.5) return null;
    if (h.soothe && !h.soothe.done && !h.soothe.holding) return { kind: 'sootheHorse', label: 'Soothe her', target: `horse:${h.id}` };
    if (h.leadWanted && !h.lead) return { kind: 'takeHalter', label: 'Take the halter', target: `horse:${h.id}` };
    return null;
  }

  private updateTeach(dt: number) {
    const T = this.teach, p = this.player; if (!p) return;
    // walking: "push to the rim to run" after 20 m without sprinting; sprinting is the use
    if (!this.pc.vehicle) { if (this.pc.sprinting) T.did('sprint'); else if (this.pc.speed > 0.8) { T.walked += this.pc.speed * dt; if (T.walked >= SPRINT_TEACH_M) T.need('sprint'); } }
    if ((this.teachT -= dt) > 0) return; this.teachT = 0.25;
    const pos = p.position();
    const v = this.pc.vehicle as { seat?: string } | null;
    if (v && (v.seat ?? 'driver') === 'driver') { T.need('drive'); if (this.pc.speed > 5) T.did('drive'); }
    // heat: the first time the police are on you; losing them is the use
    const phase = this.policeSys.phase(p.id);
    if (phase !== 'none') { this.heatSeen = true; T.need('heat'); } else if (this.heatSeen) T.did('heat');
    // a hostile at arm's length; a hold-up; a gun in hand; a gun on the ground
    for (const a of this.ai.agents.values()) {
      if (!a.alive || this.fighterOut(a.id) || a.faction === 'muscle') continue;
      const d = Math.hypot(a.pos[0] - pos[0], a.pos[2] - pos[2]);
      if (a.holdUp && d < 5) T.need('disarm', { target: a.id });
      else if (d < 4 && a.state !== 'idle') T.need('melee', { target: a.id });
    }
    if (this.reg.weapon(this.pc.weapon).class !== 'melee') T.need('lock_on');
    if (this.droppedGuns.some((g) => Math.hypot(g.x - pos[0], g.z - pos[2]) < 4)) T.need('pick_up');
    // what the context button would offer: cover, and a ped's alternate verb
    for (const w of this.witnesses.list.values()) {
      if (w.perp !== p.id || w.state !== 'toReport' || this.witnessCaught.has(w.ped)) continue;
      const q = this.port.ped(w.ped); if (q && Math.hypot(q.x - pos[0], q.z - pos[2]) <= Gameplay.WITNESS_REACH) { this.witnessCaught.add(w.ped); this.witnessBark(w.ped, 'caught'); }
    }
    const c = this.contextActionFrame();
    if (c?.kind === 'cover' && !this.pc.vehicle && this.time - this.shotAt < 6) T.need('cover'); // (when it is of use to him, not at every wall he passes)
    { const h = this.healthSys.state(p.id), bleeds = !!h?.bleeds.length; if (bleeds) this.bledT += 0.25; else { if (this.bledT > 0) T.did('wound'); this.bledT = 0; }
      if (bleeds && !this.fightOn(pos)) T.need('wound'); const g = this.currentGun(); if (g && !g.loaded && !g.reloading && this.inv.reserve(p.lead, g.def.id) > 0) T.need('reload'); }
    if ((c as { alt?: unknown } | null)?.alt) T.need('alt_talk');
  }
  /**
   * Witnesses going to report the player, with positions, for UI's marks (host.witnesses): a tick over each one
   * heading for a call box, payphone or radio car, and where he's heading. 'calling' while he's on the phone.
   */
  witnessMarks(): { id: string; x: number; y: number; z: number; state: 'heading' | 'calling'; to?: { kind: 'callbox' | 'payphone' | 'unit'; x: number; z: number } }[] {
    const p = this.player; if (!p) return [];
    const out: ReturnType<Gameplay['witnessMarks']> = [];
    for (const w of this.witnesses.list.values()) {
      if (w.perp !== p.id || (w.state !== 'toReport' && w.state !== 'calling')) continue;
      const q = this.port.ped(w.ped) ?? this.actors.get(w.ped)?.pos(); if (!q) continue;
      const [x, y, z] = Array.isArray(q) ? q : [q.x, q.y, q.z]; if (Math.abs(y - p.position()[1]) > 6) continue; // (he is up on the ninth floor: nobody down there is his to stop, and the marks stood all over the loft)
      out.push({ id: w.ped, x, y, z, state: w.state === 'calling' ? 'calling' : 'heading', ...(w.target ? { to: { kind: w.target.kind, x: w.target.x, z: w.target.z } } : {}) });
    }
    return out;
  }
  /** Out of the fight: dead, knocked out, down, surrendered or fled. */
  private fighterOut(id: string) {
    const a = this.ai.agents.get(id); if (!a) return true;
    return !a.alive || a.knockedOut || a.state === 'down' || a.state === 'dead' || a.state === 'surrender' || a.state === 'flee' || !!a.wounded;
  }
  /** The objective's progress: done, failed (reason), and who's still up. Advances waves and the survive clock. */
  combatObjectiveState(): { squad: string; mode: string; gone?: number; alive: number; out: number; wave: number; waves: number; elapsed: number; remaining: number | null; done: boolean; failed: string | null } | null {
    const C = this.combatObj; if (!C) return null;
    const out = C.ids.filter((id) => this.fighterOut(id)).length, alive = C.ids.length - out;
    const elapsed = this.time - C.start;
    // nobody of this wave is here (the budget was full): that is not a win. Try again for a moment, then bring them anyway
    if (!C.done && !C.failed && C.waveIds === 0 && (C.waves[C.wave]?.length ?? 0) > 0) {
      if ((C.retryAt ??= C.waveAt! + 1) <= this.time) {
        const force = this.time - (C.firstTry ??= C.waveAt!) >= 4; this.spawnWave(force); C.retryAt = this.time + 1;
        if (force) console.warn(`[combat] ${C.squad}: no room in the budget for 4 s, spawned over it (${C.waveIds})`);
        if (C.waveIds) { C.retryAt = undefined; C.firstTry = undefined; }
      }
      if (C.waveIds === 0) return { squad: C.squad, mode: C.o.mode, alive: 0, out: 0, wave: C.wave + 1, waves: C.waves.length, elapsed: +elapsed.toFixed(1), remaining: null, done: false, failed: null };
      return this.combatObjectiveState();
    }
    if (!C.done && !C.failed) {
      if (C.o.protect && (this.wardDown === C.o.protect || this.healthSys.state(C.o.protect)?.dead)) C.failed = 'protect_down';
      else if (alive === 0 && C.wave + 1 < C.waves.length && !(C.o.mode === 'survive' && C.o.durationSec && elapsed >= C.o.durationSec)) {
        // a breath before the next ones come, and they take a moment to find him, like the first (M27: the next man stood 5 m before her, firing, as the last one fell)
        if (this.time >= (C.breathT ??= this.time + WAVE_BREATH_S)) { C.breathT = undefined; C.wave++; this.ai.freshFight(FAIR_START_S); this.fairUntil = this.time + FAIR_START_S; this.spawnWave(); }
      }
      else if (alive === 0 || (C.o.mode === 'survive' && C.o.durationSec && elapsed >= C.o.durationSec)) {
        C.done = true; this.emit('notice', { kind: 'combatObjectiveDone', squad: C.squad, objective: C.o.id ?? null });
      }
    }
    const left = C.ids.length - C.ids.filter((id) => this.fighterOut(id)).length;
    let hp = 0, max = 0; for (const id of C.ids) { const h = this.healthSys.state(id); max += h?.maxHp ?? 1; hp += h && !this.fighterOut(id) ? Math.max(0, h.hp) : 0; }
    return { squad: C.squad, mode: C.o.mode, /** how much of their strength is gone, 0 to 1 (a line in the middle of a fight) */ gone: max ? +(1 - hp / max).toFixed(3) : 0, alive: left, out: C.ids.length - left, wave: C.wave + 1, waves: C.waves.length, elapsed: +elapsed.toFixed(1),
      remaining: C.o.mode === 'survive' && C.o.durationSec ? Math.max(0, +(C.o.durationSec - elapsed).toFixed(1)) : null, done: C.done, failed: C.failed };
  }
  /** Clear the objective. Fighters still standing (not down, not surrendered) leave the scene. */
  /** the weapon the step put in his hand, and what he had there before */
  private drew: { now: string; was: string } | null = null;
  /** those of the fights that are over who still live: beaten, or on their knees */
  private beaten: string[] = [];
  /** the story is somebody else's now, and the picture is black: they are gone (two of Prentiss's men still crouched in Herald Square among the marchers, M28) */
  sweepBeaten() { for (const id of this.beaten) { const h = this.healthSys.state(id); if (!h || h.dead || this.combatObj?.ids.includes(id)) continue; this.ai.remove(id); this.melee.remove(id); this.healthSys.remove(id); this.actors.delete(id); } this.beaten = []; }
  endCombatObjective() {
    const C = this.combatObj; if (!C) return;
    this.beaten.push(...C.ids);
    // what was drawn for him is put away for him: Teddy walked on with the revolver out, everybody on the street reported it, and the police never let go
    // (mission play: M26, after the firebug's crew)
    if (this.drew && this.pc.weapon === this.drew.now) { this.setAiming(false); this.setFiring(false); this.equip(this.drew.was); } this.drew = null;
    for (const id of C.ids) {
      const a = this.ai.agents.get(id);
      if (a && a.alive && !this.fighterOut(id)) { this.ai.remove(id); this.melee.remove(id); this.healthSys.remove(id); this.actors.delete(id); }
    }
    this.combatObj = null;
  }
  /** he has gone down, or is under arrest: whoever fought him lets go, and nobody waits for him where he comes to himself */
  private fightsOver() { for (const b of this.brawls.values()) b.until = -Infinity; this.swung.clear(); for (const a of this.ai.agents.values()) if (a.alive && a.faction !== 'police' && (a.state === 'charge' || a.state === 'melee')) { a.state = 'idle'; a.target = null; } }
  /** A new job begins: whoever was beaten in the last one's fights is gone (M1's stick-up man stood in the lobby through M2's scene). */
  sweepFighters() { const live = new Set(this.combatObj?.ids ?? []); for (const id of [...this.ai.agents.keys()]) if (id.startsWith('obj.') && !live.has(id)) { this.ai.remove(id); this.melee.remove(id); this.healthSys.remove(id); this.actors.delete(id); } }
  // ------------------------------------------------------------------ disarm and dropped guns
  /** guns knocked out of hands, lying where they fell (Pick up through the context button) */
  readonly droppedGuns: { id: string; weapon: string; x: number; z: number; faction: Faction }[] = [];
  /** Knock the gun out of a gunman's hand: it lands a metre off, he's left with his fists and shaken. */
  private disarm(a: Agent, push: [number, number]) {
    if (!a.gun) return false;
    const L = Math.hypot(push[0], push[1]) || 1;
    this.droppedGuns.push({ id: `drop.${a.id}.${Math.round(this.time * 10)}`, weapon: a.gun.def.id, x: a.pos[0] + push[0] / L, z: a.pos[2] + push[1] / L, faction: a.faction });
    const w = a.gun.def.id; a.gun = null; a.ammo = 0; a.firing = false; a.holdUp = false; a.morale *= 0.4;
    this.emit('notice', { kind: 'disarmed', id: a.id, weapon: w });
    return true;
  }

  /** Spawn an NPC combatant (mission enemies, hired muscle). Respects the quality budget. */
  spawnCombatant(o: { id: string; faction: Faction; squad: string; pos: V3; yaw?: number; weapon?: string | null; melee?: string; ammo?: number; leader?: boolean; hp?: number; /** a mission needs him: the budget does not turn him away */ force?: boolean }) {
    const live = [...this.ai.agents.values()].filter((a) => a.alive).length;
    if (!o.force && live >= this.budget.combatants) return null;
    const gun = o.weapon ? this.reg.weapon(o.weapon) : null;
    const melee = this.reg.weapon(o.melee ?? 'weapon.fists');
    const a = this.ai.spawn({ id: o.id, faction: o.faction, squad: o.squad, pos: o.pos, yaw: o.yaw, gun, melee, ammo: o.ammo, leader: o.leader });
    this.healthSys.register(o.id, { maxHp: o.hp ?? 100 });
    this.melee.add(o.id, { pos: a.pos, yaw: a.yaw, weapon: melee, profile: { damage: 1, speed: 1, parryWindow: 0.1, dodgeIframes: 0.15, npc: true }, team: o.faction === 'muscle' ? 'player' : `squad:${o.squad}` });
    const team = o.faction === 'muscle' ? 'player' : o.faction === 'police' ? 'police' : 'enemy';
    this.actors.set(o.id, { id: o.id, kind: o.faction === 'police' ? 'cop' : 'npc', team, pos: () => a.pos, yaw: () => a.yaw, stance: () => (a.state === 'surrender' ? 'stand' : a.stance) });
    return a;
  }
  /** Hire muscle (Nick): costs cents, spawns an allied combatant that follows the player. */
  hireMuscle(lead: string, cents = 5000): string | null {
    if (!this.reg.lead(lead).hiresMuscle || !this.player) return null;
    if (!this.inv.spend(lead, cents, 'muscle')) return null;
    const p = this.player.position();
    const id = `muscle${this.crimeSeq++}`;
    return this.spawnCombatant({ id, faction: 'muscle', squad: 'player', pos: [p[0] + 1.5, p[1], p[2] + 1.5], weapon: 'weapon.pistol', melee: 'weapon.pipe', ammo: 40, hp: 120 }) ? id : null;
  }
  /** story characters in the world (the engine's companions and givers), by cast id */
  private cast = new Map<string, { pos: () => V3; yaw: () => number }>();
  /** Twice a passer-by's: he walks beside a player who draws fire, and one stray round must not end the job. */
  static CAST_HP = 200;
  /**
   * A story character's body is in the world: he can be hurt by bullets, cars and fire, and his death is `essentialKilled`.
   * The player's fists pass over him (melee team 'player'), and lock-on never picks him. In a combat objective that
   * protects him, the enemy goes for him too. Returns the unbind; binding the same id again replaces the body.
   */
  bindCast(id: string, body: { pos: () => V3; yaw: () => number }): () => void {
    if (this.actors.has(id) && !this.cast.has(id)) return () => {}; // already a fighter here under his own name
    this.cast.set(id, body);
    this.healthSys.register(id, { maxHp: Gameplay.CAST_HP });
    this.actors.set(id, { id, kind: 'npc', team: 'civilian', pos: body.pos, yaw: body.yaw, stance: () => 'stand' });
    this.melee.add(id, { pos: body.pos(), yaw: body.yaw(), weapon: this.reg.weapon('weapon.fists'), profile: { damage: 0, speed: 1, parryWindow: 0, dodgeIframes: 0, npc: true }, team: 'player' });
    this.essential.add(id);
    return () => {
      if (this.cast.get(id) !== body) return;
      if (this.ai.agents.has(id)) { this.cast.delete(id); this.essential.delete(id); return; } // he fights by now, under the same name: his health and his body are the fighter's (M8: 369 blows went through Lonnie)
      this.cast.delete(id); this.essential.delete(id); this.actors.delete(id); this.healthSys.remove(id); this.melee.remove(id);
    };
  }
  // ------------------------------------------------------------------ photo objectives (missions/photo.ts)
  private photo: { o: PhotoObjective & { spottedM?: number }; state: 'pending' | 'taken' | 'spotted'; seenT: number; /** seconds since it began, and whether he has been out of the man's reach since */ t?: number; off?: boolean } | null = null;
  /** seconds a subject has to look at the photographer from too close before he knows */
  static PHOTO_SPOT_S = 1.2;
  /** beside the place the man comes to: this long to get out of his reach (s) */
  static PHOTO_LEAVE_S = 20;
  /** A photo objective begins: true once its people are in the world (bindCast). `spottedM`: closer than this, face to face, he notices. */
  beginPhoto(o: PhotoObjective & { spottedM?: number }): boolean {
    if (!o.place && [o.subject, o.with].some((id) => id && !this.photoFind(id))) return false;
    this.photo = { o, state: 'pending', seenT: 0 }; return true;
  }
  photoState() { return this.photo?.state ?? null; }
  endPhoto() { this.photo = null; }
  /** a photo objective is on (UI's camera button) */
  photoReady() { return this.photo?.state === 'pending' && !this.pc.vehicle; }
  /** a story character who is one of the sim's people now (caught, or followed here): he can be photographed all the same */
  private castAlias = new Map<string, string>();
  aliasCast(id: string, actor: string | null) { if (actor) this.castAlias.set(id, actor); else this.castAlias.delete(id); }
  private photoFind(id: string) {
    const al = this.castAlias.get(id), who = al ? this.actors.get(al) : undefined; if (who && !this.healthSys.state(who.id)?.dead) return { id, pos: who.pos() };
    const c = this.cast.get(id); return c && !this.healthSys.state(id)?.dead ? { id, pos: c.pos() } : null;
  }
  private photoClear = (a: V3, b: V3) => { const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], hit = this.world.ray(a, norm(d), Math.hypot(...d) - 0.4); return !hit || hit.material === 'glass'; };
  /** What is wrong with the picture he would take now; null: nothing. */
  private photoMiss() { return this.photo && this.player ? judgePhoto(this.photo.o, this.player.aim(), (id) => this.photoFind(id), (a, b) => this.photoClear(a, b) && !carBetween(a, b, ((this.simLike as unknown as { vehicles?: PhotoCar[] } | null)?.vehicles) ?? [])) : 'gone'; }
  /** The shutter. True: that is the picture. A miss says why (notice photoMissed). */
  takePhoto(): boolean {
    if (!this.photo || !this.photoReady()) return false;
    const why = this.photoMiss(), subject = this.photo.o.subject ?? null;
    if (why) { this.emit('notice', { kind: 'photoMissed', why, subject }); return false; }
    this.photo.state = 'taken'; this.emit('notice', { kind: 'photoTaken', subject }); return true;
  }
  private updatePhoto(dt: number) {
    const P = this.photo; if (!P || P.state !== 'pending' || !P.o.spottedM || !P.o.subject || !this.player) return;
    const s = this.cast.get(P.o.subject), p = this.player.position(); if (!s) return;
    const q = s.pos(), dx = p[0] - q[0], dz = p[2] - q[2], d = Math.hypot(dx, dz), y = s.yaw();
    const sees = d < P.o.spottedM && (-Math.sin(y) * dx - Math.cos(y) * dz) / (d || 1) > 0.3 && this.photoClear([q[0], q[1] + 1.6, q[2]], [p[0], p[1] + 1.5, p[2]]);
    // he comes to where the player stands talking (Wurtz to Ricky's bench, M13): time to step away before it counts
    P.t = (P.t ?? 0) + dt; if (d > P.o.spottedM) P.off = true;
    P.seenT = sees && (P.off || P.t > Gameplay.PHOTO_LEAVE_S) ? P.seenT + dt : 0; if (P.seenT >= Gameplay.PHOTO_SPOT_S) P.state = 'spotted';
  }
  private pedPruneT = 1;
  /**
   * Forget sim peds the sim no longer has (streamed out, despawned). Without this every ped ever seen stayed an actor,
   * a health record and a melee fighter, and the per-frame loops over them grew all session (first-hour bot
   * diagnostics: +20 actors a minute, 1150 by minute 14; pass 10's page stalled at 34 min). A ped in a fight or a
   * brawl is kept until that ends.
   */
  private pruneGonePeds() {
    const live = new Set<string>(); for (const q of this.port.peds()) live.add(q.id);
    for (const b of this.brawls.values()) live.add(`ped:${b.pedId}`);
    for (const [id, a] of this.actors) {
      if (a.kind !== 'ped' || live.has(id) || this.ai.agents.has(id) || this.brawls.has(id)) continue;
      this.actors.delete(id); this.healthSys.remove(id); this.melee.remove(id); this.childPeds.delete(id);
    }
  }
  /** Register an ambient pedestrian body for hits (sim peds are registered automatically each frame). */
  private ensurePed(p: PedSnapshot) {
    if (this.actors.has(p.id)) return;
    // User rule: there are no child characters anywhere in the game; none exist or spawn. This guard is a safety
    // net only (dead code by design): should a ped ever arrive flagged `child`, it is never a target in any way.
    if (p.child) { this.childPeds.add(p.id); return; }
    this.healthSys.register(p.id, { maxHp: 70 });
    const port = this.port;
    this.actors.set(p.id, { id: p.id, kind: 'ped', team: 'civilian', pos: () => { const q = port.at ? port.at(p.id) : port.ped(p.id); return q ? [q.x, q.y, q.z] : [p.x, p.y, p.z]; }, yaw: () => (port.at ? port.at(p.id) : port.ped(p.id))?.yaw ?? 0, stance: () => 'stand' });
    this.melee.add(p.id, { pos: [p.x, p.y, p.z], yaw: p.yaw, weapon: this.reg.weapon('weapon.fists'), profile: { damage: 0.6, speed: 0.8, parryWindow: 0, dodgeIframes: 0, npc: true }, team: 'civilian' });
  }

  // ------------------------------------------------------------------ player commands (input layer → gameplay)
  equip(weaponId: string) { if (!this.player) return false; if (!this.inv.equip(this.player.lead, weaponId)) return false; this.pc.weapon = weaponId; this.melee.setWeapon(this.player.id, this.meleeWeapon()); this.aimer.release(); return true; }
  cycleWeapon(dir: 1 | -1) { if (!this.player) return; const ws = this.inv.weapons(this.player.lead); const i = ws.indexOf(this.pc.weapon); this.equip(ws[(i + dir + ws.length) % ws.length]); }
  setAiming(on: boolean) { if (on && !this.canMove('aim').ok) return; this.pc.aiming = on; if (on && this.reg.weapon(this.pc.weapon).class !== 'melee') for (const a of this.ai.agents.values()) a.holdUp = false; if (!on && this.pc.device !== 'touch') this.aimer.release(); if (on && this.pc.cover) this.pc.peek = true; if (!on) this.pc.peek = false; }
  setFiring(on: boolean) { this.pc.firing = on && this.canMove('fire').ok; }
  /** Reload, or with a jammed gun, rack it clear (the one button a touch player has for both). */
  reload() { if (this.gunState()?.jammed) { this.clearJam(); return; } const g = this.currentGun(); if (g && this.player && this.inv.reserve(this.player.lead, g.def.id) > 0) this.teach.did('reload'); if (g && this.player) g.startReload(this.inv.reserve(this.player.lead, g.def.id), this.mods()); }
  /** Touch lock-on. */
  /** Touch lock-on: needs no precise aim. Searches a wide cone around where the camera faces (pitch
   *  ignored), then falls back to the best visible threat anywhere in range. */
  lockOn() {
    if (!this.player) return null;
    this.explicitLock = false;
    this.aimer.range = lockRangeFor(this.currentGun()?.def);
    const a = this.player.aim();
    // from a car, only what the window can reach
    const ts = this.pc.vehicle ? this.aimTargets().filter((t) => driveByArc((this.pc.vehicle as { seat?: 'driver' | 'passenger' }).seat ?? 'driver', wrapAngle(Math.atan2(-(t.chest[0] - a.origin[0]), -(t.chest[2] - a.origin[2])) - this.pc.vehicleYaw)).ok) : this.aimTargets();
    const L = Math.hypot(a.dir[0], a.dir[2]);
    const flat: V3 = L > 0.05 ? [a.dir[0] / L, 0, a.dir[2] / L] : [-Math.sin(this.melee.fighters.get(this.player.id)?.yaw ?? 0), 0, -Math.cos(this.melee.fighters.get(this.player.id)?.yaw ?? 0)];
    const cur = this.aimer.locked && ts.find((t) => t.id === this.aimer.locked && t.alive && t.visible);
    if (cur) return cur;
    const c = this.aimer.candidates(a.origin, flat, ts, 160);
    const best = c[0] ?? this.aimer.candidates(a.origin, flat, ts, 360)[0];
    this.aimer.locked = best?.t.id ?? null;
    return best?.t ?? null;
  }
  cycleLock(dir: 1 | -1) { if (!this.player) return null; const a = this.player.aim(); const L = Math.hypot(a.dir[0], a.dir[2]) || 1; return this.aimer.cycle(a.origin, [a.dir[0] / L, 0, a.dir[2] / L], this.aimTargets(), dir); }
  /** Tap an enemy on screen: lock exactly that one (the UI picks the id from its screen hit test). */
  /** the current lock came from a deliberate tap on that person (lockTarget), not lockOn / cycle */
  private explicitLock = false;
  lockTarget(id: string | null) { this.explicitLock = id !== null; if (id === null) { this.aimer.locked = null; return false; } const t = this.aimTargets().find((x) => x.id === id && x.alive && (x.hostile || !!this.ai.agents.get(id)?.wounded)); this.aimer.locked = t ? t.id : null; if (t) this.pc.aiming = true; return !!t; }
  /** For the UI's tap hit test: hostile targets with world points (the UI projects them). */
  lockables() { return this.aimTargets().filter((t) => t.hostile && t.visible).map((t) => ({ id: t.id, chest: t.chest, head: t.head, legs: t.legs, threat: t.threat })); }
  /** Assist strength setting (off | low | standard | strong); gyro aim forces it off. */
  setAssist(level: AssistLevel) { this.pc.assist = this.pc.gyro ? 'off' : level; }
  setLimb(l: Limb) { this.aimer.limb = l; this.pc.lockLimb = l; }
  /**
   * Touch: a drag on the look side while locked (dyPx, screen pixels, negative = up). Up walks the aim to the head
   * (snaps at 70% of NUDGE_PX), down to the legs; `releaseNudge()` on lift returns it to the torso. Never automatic.
   */
  nudgeLock(dyPx: number) { if (!this.aimer.locked) return 0; this.aimer.nudge = Math.max(-1, Math.min(1, -dyPx / TUNE.nudgePx)); return this.aimer.nudge; }
  releaseNudge() { this.aimer.nudge = 0; }
  /**
   * Melee assist (GTA V / RDR2): a swing turns toward the nearest opponent in reach, so a player who walks up to the
   * stick-up man and swings lands it even if the camera is a little off (first-hour bot, M1 o7: every blow whiffed at
   * the camera's facing). Opponents first (squads, police), then anyone; within 2.2 m inside ±100° of the aim, or 1.3 m
   * anywhere. The swing holds that facing until it resolves; then the camera has it back.
   */
  static MELEE_ASSIST = { reach: 2.2, arcRad: (100 * Math.PI) / 180, closeAnyAngle: 1.3 } as const;
  private meleeAssist: string | null = null;
  meleeAttack(kind: AttackKind) {
    if (!this.player || !this.canMove('melee').ok) return false;
    this.swings++; this.syncPlayerFighter();
    const f = this.melee.fighters.get(this.player.id);
    if (f) {
      const A = Gameplay.MELEE_ASSIST; let best: { id: string; yaw: number; score: number } | null = null;
      for (const [id, t] of this.melee.fighters) {
        if (t === f || t.team === f.team || t.state === 'down' || this.melee.spares?.(f.id, id)) continue;
        const d = Math.hypot(t.pos[0] - f.pos[0], t.pos[2] - f.pos[2]); if (d > A.reach || Math.abs(t.pos[1] - f.pos[1]) > 1.2) continue;
        const yaw = Math.atan2(-(t.pos[0] - f.pos[0]), -(t.pos[2] - f.pos[2])), off = Math.abs(wrapAngle(yaw - f.yaw));
        if (off > A.arcRad && d > A.closeAnyAngle) continue;
        const score = d + off * 0.6 + (t.team === 'civilian' ? 3 : 0); // a squad or a cop before a passer-by
        if (!best || score < best.score) best = { id, yaw, score };
      }
      this.meleeAssist = best?.id ?? null;
      if (best) f.yaw = best.yaw;
      // out of fist reach but locked on: the swing steps in (bodies stop ~1.6 m apart, fists reach 1.45 m: without
      // this no punch ever landed on an engine-bodied NPC, first-hour bot gl4: 20 swings at 1.6 m, no hit)
      if (best) {
        const t = this.melee.fighters.get(best.id)!, d = Math.hypot(t.pos[0] - f.pos[0], t.pos[2] - f.pos[2]);
        const reach = kind === 'kick' ? 1.25 : kind === 'grapple' ? 0.95 : f.weapon.melee?.reach ?? 1.1, need = d - (reach + t.radius) + 0.1;
        if (need > 0 && need <= MAX_LUNGE) {
          const ok = this.melee.attack(this.player.id, kind, { lunge: need, lungeAt: best.id });
          if (ok) this.emit('notice', { kind: 'lunge', target: best.id, distance: +need.toFixed(2), yaw: best.yaw });
          return ok;
        }
      }
    }
    return this.melee.attack(this.player.id, kind);
  }
  block(held: boolean) { if (this.player) { this.syncPlayerFighter(); this.melee.block(this.player.id, held); } }
  dodge(dir: [number, number]) {
    if (!this.player || !this.canMove('roll').ok) return false; this.syncPlayerFighter();
    const ok = this.melee.dodge(this.player.id, dir);
    if (ok && this.healthSys.state(this.player.id)?.burning) this.healthSys.treat(this.player.id, { extinguish: this.rng.chance(0.7) }); // stop, drop and roll
    return ok;
  }
  grappleAction(how: 'shove' | 'knee' | 'throw', dir?: [number, number]) { return this.player ? this.melee.grappleAction(this.player.id, how, dir) : false; }
  struggle() { return this.player ? this.melee.struggle(this.player.id) : false; }
  /** Toggle cover: enter the nearest point in the move direction, or leave. */
  toggleCover(dir: MoveDir | null = null) {
    const moveDir = dirOf(dir);
    if (!this.player) return null;
    if (!this.pc.cover && !this.canMove('cover').ok) return null;
    if (this.pc.cover) { this.cover.release(this.player.id); this.pc.cover = null; this.pc.peek = false; return null; }
    const p = this.player.position();
    const c = this.cover.near(p[0], p[2], moveDir, undefined, this.playerThreat());
    if (c) { this.cover.claim(c, this.player.id); this.pc.cover = c; this.teach.did('cover'); }
    return c;
  }
  /** the nearest hostile who knows you're there (alerted or fighting): what cover should face */
  playerThreat(): [number, number] | null {
    const p = this.player?.position(); if (!p) return null;
    let best: [number, number] | null = null, bd = Infinity;
    for (const a of this.ai.agents.values()) {
      if (a.state === 'idle' || a.state === 'dead' || a.state === 'down' || a.state === 'surrender' || a.state === 'flee' || a.state === 'follow' || a.wounded) continue;
      const d = Math.hypot(a.pos[0] - p[0], a.pos[2] - p[2]); if (d < bd) { bd = d; best = [a.pos[0], a.pos[2]]; }
    }
    return best;
  }
  /** Slide along the cover face (-1 left, +1 right as you face it). Returns the new point, or null at the end of the face. */
  coverSlide(side: -1 | 1) { const c = this.pc.cover; if (!c || !this.player) return null; const q = this.cover.slide(c, side); if (q) { this.cover.claim(q, this.player.id); this.pc.cover = q; this.pc.peek = false; } return q; }
  /** Cover to cover: where a dash in this direction would end up (for the UI marker and the engine's run). Null if nothing shields you there. */
  coverSwapTarget(dir: MoveDir) { const c = this.pc.cover; const d = dirOf(dir); return c && d ? this.cover.swapTarget(c, d, undefined, this.playerThreat()) : null; }
  /** Arrived at a swap target (or any free point within reach): take it. */
  takeCoverAt(pointId: string) {
    const p = this.player; if (!p) return null;
    this.cover.rebuild(); const q = this.cover.points.find((x) => x.id === pointId); if (!q || (q.occupant && q.occupant !== p.id)) return null;
    const pos = p.position(); if (Math.hypot(q.x - pos[0], q.z - pos[2]) > 1.5) return null;
    this.cover.claim(q, p.id); this.pc.cover = q; this.pc.peek = false; return q;
  }
  /** the car you're in as it is NOW (a respray, a garage's roof or wheels, tinted glass), not as it was when you got in */
  private liveVehicle() {
    const v = this.pc.vehicle; if (!v) return null;
    const r = this.cars.cars.get(v.id);
    return r ? { ...v, colour: r.colour ?? v.colour, features: r.features, tinted: r.tinted } : v;
  }
  /**
   * The vehicles stream's word for how a car looks (Vehicle.description(): colour, vinylRoof, wheels, whitewalls,
   * tintedGlass, cbAntenna, plate). Call at spawn and after a garage visit; witnesses and police read it.
   */
  setVehicleDescription(carId: string, d: { colour?: string; vinylRoof?: string | false | null; wheels?: string; whitewalls?: boolean; tintedGlass?: boolean; cbAntenna?: boolean }) {
    const r = this.cars.cars.get(carId); if (!r) return false;
    if (d.colour) r.colour = d.colour;
    r.features = [
      ...(d.vinylRoof ? [String(d.vinylRoof).includes('roof') ? String(d.vinylRoof) : `${d.vinylRoof} vinyl roof`] : []),
      ...(d.wheels && /mag/i.test(d.wheels) ? ['mag wheels'] : []),
      ...(d.whitewalls ? ['whitewalls'] : []),
      ...(d.cbAntenna ? ['CB antenna'] : []),
    ];
    r.tinted = !!d.tintedGlass;
    return true;
  }
  // ------------------------------------------------------------------ ramming
  /**
   * Vehicles reports a car-on-car contact; gameplay classifies it (ramOutcome). A takedown involving the player is a
   * `takedown` notice (scoring, the chase objective, the bark), and ramming a police car is assault on an officer.
   */
  carCollision(e: { attacker: string; target: string; contact: 'rear_quarter' | 'rear' | 'side' | 'front'; closing: number; angleDeg: number; targetSpeed: number }) {
    const r = ramOutcome(e); if (!r) return null;
    const mine = this.pc.vehicle?.id;
    if (e.attacker === mine || e.target === mine) this.emit('notice', { kind: 'takedown', how: r.kind, stallSec: r.stallSec, attacker: e.attacker, target: e.target, byPlayer: e.attacker === mine });
    if (e.attacker === mine && this.policeSys.units.has(e.target)) this.crime('assault_officer', { victim: e.target, noise: 20, visible: true });
    return r;
  }
  // ------------------------------------------------------------------ the passenger gunner (story chases)
  /**
   * A companion riding with you shoots for you (GTA V's story chases): out of the passenger side (driveByArc), in short
   * bursts at the target you give it: a car (aims for its tyres, to stop it) or a person. Their skill (0..1) sets the
   * spread. Rounds are real: tyres, engine block and bodies through ballistics, crimes on the gunner.
   */
  setGunner(o: { id: string; weapon: string; skill?: number } | null) { this.gunner = o ? { ...o, gun: new Gun(this.reg.weapon(o.weapon)), skill: o.skill ?? 0.6, burst: 0, rest: 0, settle: 0 } : null; }
  gunnerTarget(id: string | null) { if (this.gunner) this.gunner.target = id; }
  private gunner: { id: string; weapon: string; skill: number; gun: Gun; target?: string | null; burst: number; rest: number; on?: string | null; settle: number } | null = null;
  private updateGunner(dt: number) {
    const G = this.gunner, p = this.player, v = this.pc.vehicle;
    if (!G || !p || !v || !G.target) return;
    G.gun.update(dt, () => G.gun.def.magazine ?? 6); if (G.gun.empty) G.gun.loaded = G.gun.def.magazine ?? 6; // a companion's ammo is the story's business
    if (G.rest > 0) { G.rest -= dt; return; }
    const pos = p.position(), yaw = this.pc.vehicleYaw;
    // the passenger seat: 0.8 m to the right of the driver, at window height
    const origin: V3 = [pos[0] + Math.cos(yaw) * 0.8, pos[1] + 1.15, pos[2] - Math.sin(yaw) * 0.8];
    const tyres = this.tyres.filter((t) => t.vehicleId === G.target);
    const actor = this.actors.get(G.target);
    let aim: V3 | null = null;
    if (tyres.length) { const t = tyres.reduce((a, b) => (Math.hypot(b.c[0] - origin[0], b.c[2] - origin[2]) < Math.hypot(a.c[0] - origin[0], a.c[2] - origin[2]) ? b : a)); aim = [t.c[0], t.c[1], t.c[2]]; }
    else if (actor) { const q = actor.pos(); aim = [q[0], q[1] + 1.2, q[2]]; }
    if (!aim) return;
    const d: V3 = [aim[0] - origin[0], aim[1] - origin[1], aim[2] - origin[2]], L = Math.hypot(d[0], d[1], d[2]) || 1;
    if (L > G.gun.def.range * 0.7) return;
    if (!driveByArc('passenger', wrapAngle(Math.atan2(-d[0], -d[2]) - yaw)).ok) return;
    // settling on a new target takes a moment
    if (G.on !== G.target) { G.on = G.target; G.settle = GUNNER.settle; }
    if (G.settle > 0) { G.settle -= dt; return; }
    if (!G.gun.canFire) return;
    // two cars moving: the jostle grows with speed and shrinks with skill
    const sway = GUNNER.sway * (1.5 - G.skill) + this.pc.speed * GUNNER.swayPerMs;
    const rays = G.gun.fire({ origin, dir: [d[0] / L, d[1] / L, d[2] / L], aiming: true, moveFrac: Math.min(1, this.pc.speed / 15), mods: { ...NEUTRAL_MODS, aimMul: 1.6 - G.skill, swayDeg: sway }, blind: false, rng: this.rng });
    for (const r of rays) this.pendingShots.push({ shooter: G.id, ray: r });
    this.emit('shot', { shooter: G.id, weapon: G.gun.def.id, origin, dir: rays[0]?.dir ?? d, player: false, gunner: true });
    if (++G.burst >= GUNNER.burst) { G.burst = 0; G.rest = GUNNER.rest; }
  }
  /** for characters' setCover: low cover crouches and rises over; high cover leans out at its edge (or the side you slid to) */
  coverState() { const c = this.pc.cover; if (!c) return null; return { height: c.height === 'high' ? 'high' as const : 'low' as const, side: c.edge === -1 ? 'left' as const : 'right' as const, peek: this.pc.peek, blind: this.pc.blind, point: c.id, normal: [c.nx, c.nz] as [number, number] }; }
  setBlindFire(on: boolean) { this.pc.blind = on; }
  /** the first jobs of the story: out of danger he comes back to his whole health by himself, twice as fast; later to 60 of 100, and the rest is food and rest */
  startingOut(on: boolean) { const s = this.player && this.healthSys.state(this.player.id); if (!s || !this.player) return; const c = this.reg.lead(this.player.lead).regenCeiling; s.regenCeiling = on ? 1 : c; s.regenRate = on ? 2 : 1; }
  surrender(on: boolean) { this.pc.surrendered = on; }
  /** A job's load in his hands (engine/Burden.ts): a rack counts as a crate, no sprint and no fence. False: he has let go of it, for a fight or a body. */
  storyLoad(kind: 'bag' | 'crate' | null): boolean {
    const p = this.player?.position(), ok = !!kind && !!p && !this.fightOn(p) && this.pc.carrying !== 'body' && !this.pc.vehicle && !this.pc.cuffed;
    const now = ok ? kind : null; if (now !== this.loaded) { if (this.pc.carrying === (this.loaded ?? 'none') || (now && this.pc.carrying === 'none')) this.pc.carrying = now ?? 'none'; this.loaded = now; }
    return ok;
  }
  private loaded: 'bag' | 'crate' | null = null;
  setContext(c: Partial<Pick<PlayerCombatState, 'vehicle' | 'indoors' | 'subway' | 'atHome' | 'device' | 'assist' | 'speed' | 'sprinting' | 'tempF' | 'raining' | 'unlimitedSprint' | 'vehicleYaw' | 'crouch' | 'indoorsPublic' | 'hiding' | 'alley' | 'fireMode' | 'gyro' | 'carrying' | 'cuffed'>>) { if (c.crouch) this.teach.did('crouch'); Object.assign(this.pc, c); if (this.pc.surrendered && !this.pc.cuffed && ((c.speed ?? 0) > 1 || c.sprinting)) this.pc.surrendered = false; /* (he walks off: his hands are down again) */ if (c.gyro) this.pc.assist = 'off'; }
  /** Take the gun and rounds off a downed enemy within reach. Guns come in random condition and tier. */
  loot(): { weapon: string | null; rounds: number } | null {
    if (!this.player) return null;
    const p = this.player.position(), lead = this.player.lead;
    { const q = this.looseAt(p); if (q && this.inv.give(lead, q.item, q.qty) > 0) { this.loose.splice(this.loose.indexOf(q), 1); const w = this.reg.items.get(q.item)?.weapon; if (w && q.gun) this.inv.ensure(lead).guns.set(w, q.gun); this.emit('pickup', { kind: 'item', item: q.item, qty: q.qty, at: [q.x, p[1], q.z], cents: 0 }); return { weapon: w ?? null, rounds: 0 }; } }
    { const i = this.droppedGuns.findIndex((d) => Math.hypot(d.x - p[0], d.z - p[2]) < 2);
      if (i >= 0) { const d = this.droppedGuns.splice(i, 1)[0], item = this.reg.itemForWeapon(d.weapon);
        if (item) { const state = lootGun(this.rng, d.faction), inv = this.inv.ensure(lead); if (this.inv.give(lead, item.id) > 0) inv.guns.set(d.weapon, state); }
        this.emit('pickup', { kind: 'gun', weapon: d.weapon, rounds: 0, at: [d.x, p[1], d.z], cents: 0 }); this.teach.did('pick_up'); return { weapon: d.weapon, rounds: 0 }; } }
    for (const a of this.ai.agents.values()) {
      if (a.alive || !a.gun || a.looted || Math.hypot(a.pos[0] - p[0], a.pos[2] - p[2]) > 2.5) continue;
      a.looted = true;
      const item = this.reg.itemForWeapon(a.gun.def.id);
      const state = lootGun(this.rng, a.faction);
      const inv = this.inv.ensure(lead);
      if (item && this.inv.give(lead, item.id) > 0) inv.guns.set(a.gun.def.id, state);
      else if (item) { const cur = inv.guns.get(a.gun.def.id); if (cur && state.condition > cur.condition) inv.guns.set(a.gun.def.id, state); }
      const rounds = a.gun.def.ammo ? this.inv.give(lead, a.gun.def.ammo, Math.min(30, a.ammo + a.gun.loaded)) : 0;
      this.emit('pickup', { kind: 'gun', weapon: a.gun.def.id, rounds, at: a.pos, cents: 0 });
      return { weapon: a.gun.def.id, rounds };
    }
    return null;
  }
  hasAbility(a: string) { return !!this.player && (this.reg.lead(this.player.lead).abilities ?? []).includes(a as any); }
  /** Delphine's instant camera on a cop who just took money (needs film). */
  photographCop(unitId: string) {
    if (!this.player || !this.hasAbility('evidence') || !this.inv.take(this.player.lead, 'item.film_pack')) return false;
    const ok = this.policeSys.evidence(unitId, this.player.id);
    if (ok) this.inv.give(this.player.lead, 'item.photo_evidence');
    this.emit('notice', { kind: ok ? 'evidencePhoto' : 'photoNothing', unit: unitId });
    return ok;
  }
  private oldBeatDay = -1;
  /** Teddy's word at the desk: once a game day, if the desk sergeant thinks well of him (relationship flag). */
  oldBeat(precinct: string) {
    if (!this.player || !this.hasAbility('old_beat') || this.oldBeatDay === this.clock.clock.day) return false;
    if (!this.flags.has(`rel.desk.${precinct}`) && !this.flags.has('rel.kearney_2')) return false;
    const ok = this.policeSys.oldBeat(precinct, this.player.id);
    if (ok) this.oldBeatDay = this.clock.clock.day;
    return ok;
  }
  /** One tap clears a jam (JAM_CLEAR s). */
  clearJam() { const gs = this.gunState(); if (gs?.jammed && this.pc.jamClear <= 0) { this.pc.jamClear = JAM_CLEAR; this.emit('notice', { kind: 'clearingJam' }); return true; } return false; }
  /** Put the gun away (it's concealed again if the outfit allows). */
  holster() { this.equip('weapon.fists'); }
  /** The same for a scene: he stops aiming, and the draw key brings it back afterwards. */
  putAway() { if (!this.player || this.pc.weapon === 'weapon.fists') return; this.lastGun = this.pc.weapon; this.holster(); }
  /** Clean every gun the lead owns (safehouse action). */
  cleanGuns() { if (!this.player || !this.pc.atHome) return false; for (const gs of this.inv.ensure(this.player.lead).guns.values()) { gs.condition = 1; gs.jammed = false; } return true; }
  concealment(): Concealment | null {
    if (!this.player) return null;
    const lead = this.player.lead;
    const carried = this.inv.weapons(lead).map((w) => this.reg.weapon(w));
    const c = conceal(this.wardrobe.look(lead), carried, this.pc.weapon, this.inv.has(lead, 'item.bag'), this.pc.tempF, this.inv.has(lead, 'item.handbag'));
    // lux.suit_summer: tropical worsted; a jacket in August that doesn't show it
    if (c.heatLook && this.wearingLux('lux.suit_summer')) c.heatLook = false;
    return c;
  }
  gunState() { if (!this.player) return null; const w = this.reg.weapon(this.pc.weapon); return w.class === 'melee' ? null : this.inv.ensure(this.player.lead).guns.get(w.id) ?? null; }
  /** Custody: how the lead gets out (desk | lawyer | bail by another lead | night). */
  release(how: Release, by?: string) { return this.outcomes.release(how, by); }
  /** The custody screen: each way out with its cost, hours and whether the property comes back. */
  custodyView() { return this.outcomes.custodyView(); }
  // ------------------------------------------------------------------ car work
  carModsView(car: string) { return this.ownership.modsView(car); }
  installMod(car: string, mod: string) { const p = this.player; if (!p) return 'not_yours' as const; const r = this.ownership.install(p.lead, car, mod); if (r === 'installed') this.emit('notice', { kind: 'carWork', car, mod, effects: this.ownership.effects(car) }); return r; }
  /** multipliers for the engine's vehicle model: accel, topSpeed, handling, crashDamage (1 = stock) */
  carEffects(car: string) { return this.ownership.effects(car); }
  /** the installed job ids for the engine (vehicles' vehicle.installMod) */
  installedMods(car: string) { return this.ownership.installedMods(car); }
  /** a CB in the car you're driving: you hear the police band (the UI shows `radio` events) */
  hearsPoliceBand() { const v = this.pc.vehicle; return !!v && this.ownership.hasMod(v.id, 'cbRadio'); }
  addCarMods(list: Parameters<Ownership['addMods']>[0]) { return this.ownership.addMods(list); }
  // ------------------------------------------------------------------ luxury goods and the home ladder (narrative content/luxury.json)
  readonly luxGoods = new Map<string, LuxGood>();
  readonly homes = new Map<string, HomeDef>();
  /** each home's landlord and their lines on the rent notices (narrative) */
  readonly landlord = new Map<string, LandlordLines>();
  /** the landlord says his piece on a rent notice: a desk or phone bark with narrative's line */
  private landlordSays(home: string, context: 'movedIn' | 'rentPaid' | 'rentMissed' | 'evicted', lead: string) {
    const l = this.landlord.get(home); const text = l?.lines[context]; if (!l || !text) return;
    this.emit('bark', { id: `landlord:${home}`, bark: 'landlord', context, speaker: l.speaker, text, lead, phone: context !== 'movedIn' });
  }
  /** lead -> owned luxury good ids (non-outfit; outfit goods are clothing pieces) */
  private readonly luxOwned = new Map<string, Set<string>>();
  /** lead -> where they live, how, and the rent ledger */
  readonly tenancy = new Map<string, Tenancy>();
  /** the mission runtime decides story gates (missions done, act); default reads flags `done:<mission>` and `act.<n>` */
  homeRequirementMet: (req: HomeDef['requires'], lead: string) => boolean = (req) =>
    (req.missionsDone ?? []).every((m) => this.flags.has(`done:${m}`) || this.flags.has(m)) && (req.act === undefined || this.flags.has(`act.${req.act}`)) && (req.flags ?? []).every((f) => this.flags.has(f));
  // ------------------------------------------------------------------ brands (NAMING.md: parodies from narrative's content/brands.json)
  readonly brands = new Brands();
  private pendingContent: { luxury?: unknown; brands?: unknown } | null = null;
  /** narrative's luxury.json and brands.json, when the content path carried them (loaded once the registry is up) */
  private loadPendingContent() { const c = this.pendingContent; this.pendingContent = null; if (c?.luxury) this.loadLuxury(c.luxury); if (c?.brands) this.loadBrands(c.brands); }
  /** Load narrative's brands table: shops, items, weapons and sellers named by it take the parody name. Returns warnings. */
  loadBrands(json: unknown) {
    const w: string[] = []; this.brands.load(json, (m) => w.push(m));
    // copy on rename: the registry shares content objects with every other game (and the defaults)
    // a product keeps its model name: a maker's brand swaps the maker inside it ("Colt X" -> "Colton X"), never the whole name
    const rename = (name: string, b: { parody: string; real?: string }) => (b.real && name.includes(b.real) ? name.split(b.real).join(b.parody) : name);
    for (const it of [...this.reg.items.values()]) { const b = this.brands.of(it.id) ?? (it.weapon ? this.brands.of(it.weapon) : null); if (b) { const n = rename(it.name, b); if (n !== it.name) this.reg.items.set(it.id, { ...it, name: n }); } }
    for (const wd of [...this.reg.weapons.values()]) { const b = this.brands.of(wd.id) ?? this.brands.of(wd.id.replace(/^weapon\./, 'item.')); if (b) { const n = rename(wd.name, b); if (n !== wd.name) this.reg.weapons.set(wd.id, { ...wd, name: n }); } }
    for (const sh of [...this.reg.shops.values()]) { const b = this.brands.of(sh.id) ?? (sh.at ? this.brands.of(sh.at) : null); if (b) this.reg.shops.set(sh.id, { ...sh, name: b.parody }); }
    return w;
  }
  /** the name a player sees for any gameplay id (shop, seller, item, vendor brand): the parody if the table has one */
  displayName(id: string, fallback = id) { return this.brands.name(id, fallback); }
  private emitReceipt(shop: string, lines: { name: string; qty: number; cents: number }[]) {
    const name = this.displayName(shop, this.reg.shops.get(shop)?.name ?? this.luxSellerName(shop) ?? shop);
    this.emit('notice', { kind: 'receipt', receipt: receipt(name, shop, lines, this.clock.clock.day, this.clock.clock.minutes) });
  }
  private luxSellerName(shop: string) { for (const g of this.luxGoods.values()) if (g.sellerId === shop) return g.seller.split(/[,(]/)[0].trim(); return null; }
  loadLuxury(json: unknown) {
    const w: string[] = []; const { goods, homes, landlord } = loadLuxury(json, (m) => w.push(m));
    for (const [h, l] of Object.entries(landlord)) this.landlord.set(h, l);
    for (const g of goods) {
      this.luxGoods.set(g.id, g);
      if (g.slot === 'outfit') this.closet.addGoods([{ id: g.id, name: g.name, noun: g.noun ?? g.name, price: g.price, tier: g.tier as never, colours: g.colours, shops: [g.sellerId], leads: g.leads, days: g.days }]);
    }
    for (const h of homes) this.homes.set(h.id, h);
    return w;
  }
  /** what a seller shows (or everything): price, slot, the hook, whether it's yours and whether it fits */
  luxuryView(seller?: string) {
    const lead = this.player?.lead ?? '';
    return [...this.luxGoods.values()].filter((g) => !seller || g.sellerId === seller).map((g) => ({ id: g.id, name: this.displayName(g.id, g.name), price: g.price, slot: g.slot, seller: this.displayName(g.sellerId, g.seller), sellerId: g.sellerId, hook: g.hook, days: g.days ?? 0, colours: g.colours ?? [], fits: !g.leads?.length || g.leads.includes(lead), owned: this.ownsLux(g.id, lead) }));
  }
  /** Buy a luxury good: an outfit good goes through the tailor (colour, days); the rest is yours now and sets the flag `<id>.<lead>` (lux.watch_steel.char.teddy_arce). */
  buyLuxury(id: string, colour?: string): 'owned' | 'ordered' | 'unknown' | 'doesnt_fit' | 'owned_already' | 'no_money' | 'not_here' | 'no_colour' {
    const p = this.player, g = this.luxGoods.get(id); if (!p || !g) return 'unknown';
    if (g.slot === 'outfit') { const r = this.buyPiece(g.sellerId, id, colour ?? g.colours?.[0] ?? this.closet.pieces.get(id)?.colours[0] ?? ''); if (r === 'owned' || r === 'ordered') this.flags.add(`${id}.${p.lead}`); return r; }
    if (g.leads?.length && !g.leads.includes(p.lead)) return 'doesnt_fit';
    if (g.requires && !this.flags.has(g.requires)) return 'not_here';
    if (this.ownsLux(id) || (g.giftOf && this.ownsLux(g.giftOf)) || [...this.luxGoods.values()].some((o) => o.giftOf === id && this.ownsLux(o.id))) return 'owned_already';
    if (!this.inv.spend(p.lead, g.price, 'luxury')) return 'no_money';
    const s = this.luxOwned.get(p.lead) ?? new Set(); s.add(id); this.luxOwned.set(p.lead, s);
    this.flags.add(`${id}.${p.lead}`); if (g.giftOf) this.flags.add(`${g.giftOf}.${p.lead}`); // the same gift, whichever counter it came from
    this.emit('notice', { kind: 'luxuryBought', id, slot: g.slot, cents: g.price });
    this.emitReceipt(g.sellerId, [{ name: this.displayName(id, g.name), qty: 1, cents: g.price }]);
    return 'owned';
  }
  ownsLux(id: string, lead = this.player?.lead ?? '') { return !!this.luxOwned.get(lead)?.has(id) || [...(this.closet.owned.get(lead) ?? [])].some((k) => k.startsWith(`${id}|`)); }
  /** wearing an outfit good right now (its perk applies while worn) */
  wearingLux(id: string, lead = this.player?.lead ?? '') { const o = this.reg.outfits.get(this.inv.ensure(lead).wearing) as (OutfitDef & { from?: string[] }) | undefined; return !!o?.from?.includes(id); }
  /** The lead's rungs: each home with its price, stash, garage, whether it's open to them yet, and where they live now. */
  homeLadder(lead = this.player?.lead ?? '') {
    const t = this.tenancy.get(lead);
    return [...this.homes.values()].filter((h) => h.lead === lead).sort((a, b) => a.step - b.step).map((h) => ({ ...h, open: this.homeRequirementMet(h.requires, lead), current: t?.home === h.id, how: t?.home === h.id ? t.how : null }));
  }
  /** Move in: rent (the first period up front) or buy (the price, no rent); a garage adds its monthly price. Your stash moves with you. */
  moveIn(homeId: string, how: 'rent' | 'buy' = 'rent', garage = false): 'moved' | 'unknown' | 'not_yours' | 'not_open' | 'cant_buy' | 'cant_rent' | 'no_money' | 'too_much_stash' {
    const p = this.player, h = this.homes.get(homeId); if (!p || !h) return 'unknown';
    if (h.lead !== p.lead) return 'not_yours';
    if (!this.homeRequirementMet(h.requires, p.lead)) return 'not_open';
    if (how === 'buy' && h.buy === null) return 'cant_buy';
    if (how === 'rent' && !h.rent) return 'cant_rent';
    if (this.inv.ensure(p.lead).stash.size > h.stash) return 'too_much_stash';
    const t: Tenancy = { home: h.id, how, garage: garage && (h.garage !== null || h.garageIncluded), since: this.clock.clock.day, paidThrough: this.clock.clock.day, missed: 0 };
    const first = (how === 'buy' ? h.buy! : 0) + periodCost(h, t);
    if (!this.inv.spend(p.lead, first, how === 'buy' ? 'home purchase' : 'rent')) { if (!(this.inv.withdraw(p.lead, Math.max(0, first - this.inv.ensure(p.lead).money)) && this.inv.spend(p.lead, first, how === 'buy' ? 'home purchase' : 'rent'))) return 'no_money'; }
    t.paidThrough = this.clock.clock.day + periodDays(h);
    this.tenancy.set(p.lead, t); this.inv.stashCap.set(p.lead, h.stash);
    this.emit('notice', { kind: 'movedIn', home: h.id, how, cents: first }); this.landlordSays(h.id, 'movedIn', p.lead);
    return 'moved';
  }
  /** Rent comes due at the start of each period: cash, then savings. Two missed periods and the landlord changes the lock. */
  private chargeRent() {
    const day = this.clock.clock.day;
    for (const [lead, t] of this.tenancy) {
      const h = this.homes.get(t.home); if (!h) continue;
      const cost = periodCost(h, t); if (cost <= 0) continue;
      while (t.paidThrough <= day) {
        const l = this.inv.ensure(lead), short = Math.max(0, cost - l.money);
        const paid = (short === 0 || this.inv.withdraw(lead, short)) && this.inv.spend(lead, cost, 'rent');
        t.paidThrough += periodDays(h);
        if (paid) { t.missed = 0; this.emit('notice', { kind: 'rentPaid', lead, home: h.id, cents: cost }); this.landlordSays(h.id, 'rentPaid', lead); continue; }
        t.missed++;
        if (t.missed >= EVICT_AFTER) { this.tenancy.delete(lead); this.inv.stashCap.delete(lead); this.emit('notice', { kind: 'evicted', lead, home: h.id }); this.landlordSays(h.id, 'evicted', lead); break; }
        this.emit('notice', { kind: 'rentMissed', lead, home: h.id, missed: t.missed }); this.landlordSays(h.id, 'rentMissed', lead);
      }
    }
  }
  // ------------------------------------------------------------------ the gun permit
  /**
   * Apply for a pistol permit at the precinct's licence desk: a $20 fee, an investigation, a decision in two game
   * weeks. Refused with an arrest on the record in the last 90 days (in any house). Approved, the licensed dealer
   * sells you guns and ammunition at list price; without it, it's the fence at a markup. One application at a time.
   */
  applyForPermit(): 'applied' | 'pending' | 'held' | 'no_money' | 'none' {
    const p = this.player; if (!p) return 'none';
    const flag = `${PERMIT_FLAG}.${p.lead}`; if (this.flags.has(flag)) return 'held';
    if (this.permits.has(p.lead)) return 'pending';
    if (!this.inv.spend(p.lead, PERMIT_FEE, 'permit fee')) return 'no_money';
    this.permits.set(p.lead, { day: this.clock.clock.day + PERMIT_DAYS });
    this.emit('notice', { kind: 'permitApplied', decideOn: this.clock.clock.day + PERMIT_DAYS });
    this.permitBark('permitApplied');
    return 'applied';
  }
  /** 'none' | 'pending' (with the day) | 'held' | 'refused'; deciding a due application as it's asked. */
  permitStatus(lead = this.player?.lead): { status: 'none' | 'pending' | 'held' | 'refused'; day?: number } {
    if (!lead) return { status: 'none' };
    if (this.flags.has(`${PERMIT_FLAG}.${lead}`)) return { status: 'held' };
    const a = this.permits.get(lead); if (!a) return this.permitRefused.has(lead) ? { status: 'refused' } : { status: 'none' };
    if (this.clock.clock.day < a.day) return { status: 'pending', day: a.day };
    this.permits.delete(lead);
    // the licence division looks back ninety days (narrative's desk line: "Arrest on the sheet, ninety days")
    const record = [...(this.outcomes.records.get(lead)?.values() ?? [])].some((days) => days.some((d) => this.clock.clock.day - d < PERMIT_LOOKBACK_DAYS));
    if (record) { this.permitRefused.add(lead); this.emit('notice', { kind: 'permitRefused', lead }); this.permitBark('permitRefused'); return { status: 'refused' }; }
    this.permitRefused.delete(lead); this.flags.add(`${PERMIT_FLAG}.${lead}`); this.emit('notice', { kind: 'permitGranted', lead }); this.permitBark('permitGranted');
    return { status: 'held' };
  }
  /** the licence desk's lines (narrative barks.permit_desk, contexts = the notice kinds), voiced at the player */
  private permitBark(context: string) { const p = this.player?.position(); this.emit('bark', { id: 'permit_desk', bark: 'permit_desk', pool: 'barks.permit_desk', context, at: p ? [p[0], p[1] + 1.6, p[2]] : null }); }
  private readonly permits = new Map<string, { day: number }>();
  private readonly permitRefused = new Set<string>();
  // ------------------------------------------------------------------ clothing by the piece
  /** What a clothing store shows the current lead: pieces by slot, colours (owned or not), price, tier, tailoring days. */
  /**
   * The clothing store as the UI's contract has it (shared/uiHost.ts ClothingView): the store's display name, its
   * pieces with prices in DOLLARS (the UI's unit), and this lead's tailoring orders here. The closet itself (cents,
   * no shop wrapper) is `closet.view`.
   */
  clothingView(shop: string): { id: string; name: string; keeper?: string; pieces: (ReturnType<Closet['view']>[number])[]; tailoring: { name: string; ready: boolean; readyLabel: string }[] } {
    const name = this.displayName(shop, this.reg.shops.get(shop)?.name ?? this.luxSellerName(shop) ?? shop);
    const p = this.player; if (!p) return { id: shop, name, pieces: [], tailoring: [] };
    const day = this.clock.clock.day;
    const pieces = this.closet.view(shop, p.lead).map((x) => ({ ...x, name: this.displayName(x.id, x.name), price: x.price / 100 }));
    const tailoring = this.closet.orders.filter((o) => o.lead === p.lead && o.shop === shop).map((o) => {
      const left = o.ready - day, pc = this.closet.pieces.get(o.piece);
      return { name: us(`${this.displayName(o.piece, pc?.name ?? o.piece)}, ${o.colour}`), ready: left <= 0, readyLabel: left <= 0 ? 'Ready' : left === 1 ? 'Ready tomorrow' : `Ready in ${left} days` };
    });
    return { id: shop, name, pieces, tailoring };
  }
  /** Buy a piece in a colour: off the rack it's yours now (and you can wear it out of the store); a tailored piece is
   *  paid now and ready `days` later. Returns 'owned' | 'ordered' or the reason it can't be sold. */
  buyPiece(shop: string, piece: string, colour: string): 'owned' | 'ordered' | 'unknown' | 'not_here' | 'no_colour' | 'doesnt_fit' | 'owned_already' | 'no_money' {
    const p = this.player; if (!p) return 'unknown';
    const c = this.closet.check(shop, p.lead, piece, colour);
    if ('reason' in c) return c.reason === 'owned' ? 'owned_already' : c.reason;
    if (!this.inv.spend(p.lead, c.cents, 'clothing')) return 'no_money';
    const r = this.closet.give(shop, p.lead, piece, colour, this.clock.clock.day);
    this.emit('notice', { kind: r === 'owned' ? 'pieceBought' : 'pieceOrdered', shop, piece, colour, cents: c.cents });
    this.emitReceipt(shop, [{ name: us(`${this.displayName(piece, this.closet.pieces.get(piece)!.name)}, ${colour}${r === 'ordered' ? ' (to be fitted)' : ''}`), qty: 1, cents: c.cents }]);
    return r;
  }
  /** Pick up finished tailoring at the shop that took the order. */
  collectTailoring(shop: string) { const p = this.player; if (!p) return []; const got = this.closet.collect(shop, p.lead, this.clock.clock.day); if (got.length) this.emit('notice', { kind: 'tailoringReady', shop, pieces: got }); return got; }
  /** The witness words a look would give, before buying or wearing it (the try-on mirror); the first is what a witness remembers. */
  previewLook(choice: { piece: string; colour: string }[]) {
    const pieces = choice.map((c) => { const p = this.closet.pieces.get(c.piece); const g = p && this.closet.garments.get(p.garment); return g ? { slot: g.slot, noun: g.noun, colour: c.colour } : null; }).filter((x): x is { slot: GarmentDef['slot']; noun: string; colour: string } => !!x);
    const order = ['full', 'outer', 'top', 'hat', 'hair', 'bottom', 'eyes'];
    const words = pieces.filter((p) => p.slot !== 'shoes').sort((a, b) => order.indexOf(a.slot) - order.indexOf(b.slot)).map((p) => us(`${p.colour} ${p.noun}`));
    return words.length ? words : ['dark clothes']; // the UI's contract: the witness words, the headline first
  }
  /** Wear a look composed of owned pieces. `where`: at home, or in the store you bought them in. Returns the outfit id. */
  wearLook(choice: { piece: string; colour: string }[], where: { atHome?: boolean; inShop?: boolean }, name?: string) {
    const p = this.player; if (!p) return null;
    const o = this.closet.compose(p.lead, choice, [...this.reg.outfits.values()].filter((x) => !x.id.startsWith('outfit.look.')), name);
    if (!o) return null;
    (o as OutfitDef & { from?: string[] }).from = choice.map((c) => c.piece); // which pieces (luxury perks read it)
    this.syncGarments(o);
    this.reg.outfits.set(o.id, o); this.looks.set(o.id, o);
    this.inv.ensure(p.lead).outfits.add(o.id);
    return this.wardrobe.change(p.lead, o.id, { atHome: where.atHome, justBought: where.inShop }) ? o.id : null;
  }
  /** narrative's aspirational goods list (ids, tiers, colours, shops); returns how many pieces were added */
  addClothingGoods(list: GoodsRecord[]) { return this.closet.addGoods(list); }
  /** garments the catalogue sells that no wardrobe set draws yet (for the characters stream) */
  meshNeeds() { return this.closet.meshNeeds([...this.reg.outfits.values()].filter((x) => !x.id.startsWith('outfit.look.'))); }
  private readonly looks = new Map<string, OutfitDef>();
  /** garments the closet made from content ("shoes", "wig") join the registry so descriptions can name them */
  private syncGarments(o: OutfitDef) { for (const p of o.pieces) { const g = this.closet.garments.get(p.garment); if (g && !this.reg.garments.has(g.id)) this.reg.garments.set(g.id, g); } }
  /**
   * A body shop respray on a car you own or one you're driving hot: a quick job ($60, same colour coat, the old
   * paint shows in the door jambs) or a quality job ($180, the condition goes up a notch). The colour a witness
   * gave stops matching; the plate is still the chop shop's business. A respray is a 1974 sink with a use.
   */
  respray(car: string, colour: string, tier: 'quick' | 'quality' = 'quick') {
    const p = this.player; const c = this.cars.cars.get(car);
    if (!p || !c || !colour || c.colour === colour) return false;
    const mine = c.owner === p.lead || c.stolenBy === p.lead || c.stolenBy === p.id;
    if (!mine || !this.inv.spend(p.lead, RESPRAY[tier], 'respray')) return false;
    const was = c.colour; c.colour = colour;
    if (tier === 'quality') c.condition = Math.min(1, c.condition + 0.1);
    this.emit('notice', { kind: 'respray', car, from: was, to: colour, tier, cents: RESPRAY[tier] });
    return true;
  }
  /** The desk sergeant's envelope to lose your description from the house's file (after an officer-down). */
  fixFile(precinct: string, cents: number) { const p = this.player; if (!p) return 'nothing' as const; return this.policeSys.fixFile(precinct, p.id, cents, (c) => this.inv.spend(p.lead, c, 'desk')); }
  /** Settle the hospital bill at a cashier. */
  payHospital(cents?: number) { return this.player ? this.outcomes.payDebt(this.player.lead, cents) : 0; }
  // ------------------------------------------------------------------ mission checkpoints
  private checkpointSave: ReturnType<Gameplay['serialize']> | null = null;
  /** A mission checkpoint (the runtime calls it at mission start and at each checkpoint). Wasted or busted inside
   *  a mission, the UI offers Retry (restore this, nothing lost) or Give up (the consequences stand). */
  checkpoint() { this.checkpointSave = JSON.parse(JSON.stringify(this.serialize())); }
  retryCheckpoint() { const c = this.checkpointSave; if (!c) return false; const r = this.retryState.serialize(); this.deserialize(JSON.parse(JSON.stringify(c))); this.retryState.restore(r); this.retryState.retrying = true; this.retryState.mid = null; return true; }
  clearCheckpoint() { this.checkpointSave = null; this.stepSaves.clear(); this.retryState.clear(); }
  /** the whole state as each step of the running job began (money, pockets, rounds in the gun, health), as text: a retry goes back to the step */
  private stepSaves = new Map<string, string>();
  stepCheckpoint(key: string) { this.stepSaves.set(key, JSON.stringify(this.serialize())); }
  /** Back to how it was when that step began; false: no such save. He starts again whole, and not bleeding. */
  retryStep(key: string): boolean {
    const c = this.stepSaves.get(key); if (!c) return false; const r = this.retryState.serialize(); this.deserialize(JSON.parse(c)); this.retryState.restore(r); this.retryState.retrying = true; this.retryState.mid = null;
    const h = this.player ? this.healthSys.state(this.player.id) : null; if (h) { h.bleeds = []; if (h.hp < h.maxHp) this.healthSys.heal(this.player!.id, h.maxHp - h.hp); }
    return true;
  }
  /** mid-objective checkpoints and skip-on-retry (missions/runtime.ts RetryState) */
  readonly retryState = new RetryState();
  /**
   * Call each tick during an objective (the mission runtime): every 90 s of a tail, chase, escort or getaway, when it's
   * safe, saves the pose you give it plus the whole gameplay state (money, ammo, health, heat). Where narrative gives the
   * objective a `midCheckpoint`, that wins: pass `progress` (0..1) and it saves once at `atProgress`. Returns the checkpoint when saved.
   */
  midCheckpoint(o: ObjectiveLike, elapsed: number, pose: CheckpointPose, progress?: number) { return this.retryState.autoCheckpoint(o, elapsed, () => pose, () => this.serialize(), progress); }
  /** A fail: if this objective has a mid-checkpoint, restore the gameplay state from it and return the pose to put the
   *  player, target and timer back; null = retry from the scripted checkpoint (retryCheckpoint). */
  retryFromMid(): MidCheckpoint | null { const m = this.retryState.retry(); if (!m) return null; if (m.party) this.deserialize(JSON.parse(JSON.stringify(m.party))); return m; }
  /** dialogue: record a line as heard; on a retry, `skipDialogue` says it can be skipped */
  dialogueHeard(id: string) { this.retryState.heard(id); }
  skipDialogue(id: string) { return this.retryState.skip(id); }
  get inCheckpoint() { return !!this.checkpointSave; }
  /** Point a gun at / get in a witness's face. */
  intimidate(pedId: string) {
    if (!this.player) return 'none' as const;
    const p = this.player.position(), q = this.port.ped(pedId); if (!q) return 'none' as const;
    const armed = this.reg.weapon(this.pc.weapon).class !== 'melee';
    const r = this.witnesses.intimidate(pedId, { armed, dist: Math.hypot(q.x - p[0], q.z - p[2]) });
    if (r !== 'none') this.crime('menacing', { victim: pedId, visible: true });
    this.emit('witness', { kind: 'intimidate', ped: pedId, result: r }); if (r !== 'none') this.witnessBark(pedId, 'intimidate');
    return r;
  }
  /**
   * A mission objective's scripted witness (content: chase + `witness`, e.g. M1 o7b "Stop Mr. Lefkowitz, or let
   * him call"). He heads for the named call box; the objective resolves to exactly one outcome:
   *  - 'stopped': caught within `catchDistanceM`, intimidated, paid off (or killed: that's its own crime);
   *  - 'called': he files the report, or time runs out (`timeoutS`, default 40: the content's ~25 s walk plus slack).
   * Engine: start it when the objective begins, poll `missionWitnessOutcome` each tick, then set the
   * onStopped/onCalled flags. Heat and the report come from the filing itself.
   */
  missionWitness(key: string, o: { ped: string; to?: string; catchDistanceM?: number; timeoutS?: number; kinds?: CrimeKind[] }): boolean {
    if (!this.player) return false;
    const s = this.suspect(); if (!s) return false;
    const w = this.witnesses.enlist(o.ped, s.id, { kinds: o.kinds ?? ['assault'], perp: { ...s.appearance, evasion: this.reg.lead(this.player.lead).evasion, pos: [s.pos[0], s.pos[1] + 1.2, s.pos[2]] }, at: [s.pos[0], s.pos[2]], to: o.to });
    if (!w) return false;
    const q0 = this.port.ped(o.ped), P0 = this.player.position(), d0 = q0 ? Math.hypot(q0.x - P0[0], q0.z - P0[2]) : null;
    // he walks (slippers, ~1.5 m/s): time enough to reach his box, plus slack, before a timeout counts it as called
    const tg = w.target, etaS = tg && q0 ? Math.hypot(tg.x - q0.x, tg.z - q0.z) / 1.5 : null;
    this.missionWits.set(key, { etaS: etaS === null ? null : +etaS.toFixed(1), ped: o.ped, catchM: o.catchDistanceM ?? 3, timeoutS: o.timeoutS ?? Math.max(40, Math.ceil((etaS ?? 0) + 10)), t: 0, outcome: 'pending', why: null, armed: false, startDist: d0 === null ? null : +d0.toFixed(1), lastD: d0 ?? Infinity, closing: 0, lastP: null });
    this.emit('notice', { kind: 'missionWitness', key, ped: o.ped, state: 'heading', to: w.target?.id ?? null });
    return true;
  }
  missionWitnessOutcome(key: string): 'pending' | 'stopped' | 'called' | null { return this.missionWits.get(key)?.outcome ?? null; }
  /** Why it ended (caught / silenced / dead / filed / timeout / lost) and how far he started from the lead: bot and bug reports. */
  missionWitnessInfo(key: string) { const m = this.missionWits.get(key); return m ? { ped: m.ped, outcome: m.outcome, why: m.why, t: +m.t.toFixed(1), startDist: m.startDist, armed: m.armed, etaS: m.etaS, timeoutS: m.timeoutS } : null; }
  private readonly missionWits = new Map<string, { ped: string; catchM: number; timeoutS: number; t: number; outcome: 'pending' | 'stopped' | 'called'; why: string | null; armed: boolean; startDist: number | null; lastD: number; closing: number; lastP: [number, number] | null; etaS: number | null }>();
  private tickMissionWitnesses(dt: number) {
    if (!this.missionWits.size) return;
    const P = this.player?.position();
    for (const [key, m] of this.missionWits) {
      if (m.outcome !== 'pending') continue;
      m.t += dt;
      const st = this.witnesses.stateOf(m.ped), q = this.port.ped(m.ped);
      let out: 'stopped' | 'called' | null = null, why: string | null = null;
      const d = P && q ? Math.hypot(q.x - P[0], q.z - P[2]) : Infinity;
      // the catch is armed once he has had his head start (more than 2 m past reach): a witness enlisted at the
      // lead's elbow is not "caught" on the first tick (bot fh2: the nearest ped was picked and stopped at t=0)
      if (!m.armed && d > m.catchM + 2) m.armed = true;
      // a catch is the player running him down: the gap has to be closing because the player moves toward him,
      // not because his route brushes past a player standing still (bot fh3: "caught" with the bot waiting)
      if (P && q) {
        const toward = m.lastP && d > 0.01 ? ((P[0] - m.lastP[0]) * (q.x - P[0]) + (P[2] - m.lastP[1]) * (q.z - P[2])) / d : 0; // m the player moved toward him this tick
        if (dt > 0) m.closing += (toward / dt - m.closing) * Math.min(1, dt / 0.4); // smoothed speed toward him, m/s (frame- and substep-proof)
        m.lastP = [P[0], P[2]]; m.lastD = d;
      }
      if (st === 'silenced') { out = 'stopped'; why = 'silenced'; }
      else if (st === 'dead' || (q && !q.alive)) { out = 'stopped'; why = 'dead'; }
      else if (st === 'filed') { out = 'called'; why = 'filed'; }
      else if (m.armed && d <= m.catchM && m.closing > 0.8 && this.witnesses.caught(m.ped)) { out = 'stopped'; why = 'caught'; }
      else if (m.t >= m.timeoutS) { this.witnesses.hurry(m.ped); out = 'called'; why = 'timeout'; }
      else if (st === null || st === 'bystander') { out = 'called'; why = st === null ? 'lost' : 'noBox'; } // never hang
      if (out) { m.outcome = out; m.why = why; this.emit('notice', { kind: 'missionWitness', key, ped: m.ped, state: out, why }); }
    }
  }
  payWitness(pedId: string, cents: number) {
    if (!this.player || this.inv.ensure(this.player.lead).money < cents) return false;
    const ok = this.witnesses.pay(pedId, cents, this.hasAbility('payroll'));
    if (ok) this.inv.spend(this.player.lead, cents, 'witness');
    this.emit('witness', { kind: 'pay', ped: pedId, cents, result: ok }); this.witnessBark(pedId, 'payWitness');
    return ok;
  }
  /** Eat/drink/bandage. Diners heal and stop bleeding when eaten at the counter. */
  /** Whether using it does something. Tokens, film, candles and a dime are 'consumable' too, but other verbs spend those. */
  usable(itemId: string) { return this.useRefusal(itemId) === null; }
  /** why using it does nothing now, in words; null: it does something. ('' : it is no thing to use) */
  useRefusal(itemId: string): string | null {
    const d = this.reg.items.get(itemId); if (!d) return ''; if (d.kind === 'armor') return null; if (d.kind !== 'consumable' && d.kind !== 'misc') return '';
    if (d.stopsBleeding) { const h = this.player ? this.healthSys.state(this.player.id) : null; return h && h.hp >= h.maxHp - 0.5 && !h.bleeds.length ? 'You\'re not hurt.' : null; }
    return d.heal || DRINK[itemId] || (d.kind === 'misc' ? d.price > 0 : true) && eaten(d.name, d.food) ? null : '';
  }
  use(itemId: string) {
    if (!this.player) return false;
    const def = this.reg.items.get(itemId); if (!def) return false;
    const lead = this.player.lead;
    if (def.kind === 'armor') { if (!this.inv.take(lead, itemId)) return false; this.healthSys.setArmor(this.player.id, def.armor ?? 0); this.inv.ensure(lead).armor = def.armor ?? 0; this.emit('notice', { kind: 'vest' }); return true; }
    if (!this.usable(itemId) || !this.inv.take(lead, itemId)) return false;
    const ate = def.stopsBleeding || DRINK[itemId] ? null : eaten(def.name, def.food);
    if (ate) { const li = this.inv.ensure(lead); if (ate.intox) li.intox = Math.min(1, li.intox + ate.intox); if (ate.stamina) li.stamina.value = Math.max(0, Math.min(li.stamina.max, li.stamina.value + ate.stamina)); if (def.heal || ate.heal) this.healthSys.treat(this.player.id, { heal: def.heal ?? ate.heal ?? 0, stopBleeding: false, wearRelief: 0 }); this.emit('notice', { kind: ate.intox ? 'drink' : 'ate', how: ate.how, item: itemId, intox: li.intox }); return true; }
    if (DRINK[itemId]) { const li = this.inv.ensure(lead); li.intox = Math.min(1, li.intox + DRINK[itemId]); this.emit('notice', { kind: 'drink', how: 'drink', item: itemId, intox: li.intox }); return true; }
    this.healthSys.treat(this.player.id, { heal: def.heal ?? 0, stopBleeding: !!def.stopsBleeding, wearRelief: def.stopsBleeding ? (itemId === 'item.blue_plate' ? 0.5 : 0.3) : 0 });
    return true;
  }
  /** a plate at the counter, eaten where he sits (engine/sitMeal): paid when it comes; false: he hasn't the money, or they don't serve it */
  mealPrice(shop: string): number | null { return this.reg.shops.has(shop) ? this.shops.price(shop, 'item.diner_meal') : this.reg.items.get('item.diner_meal')?.price ?? null; }
  counterMeal(shop: string): boolean { const lead = this.player?.lead, price = this.mealPrice(shop); return !!lead && price !== null && this.inv.spend(lead, price, `shop:${shop}`); }
  /** and what it gives, bite by bite: together what the bought plate gives */
  mealBite(share: number) { if (this.player) this.healthSys.treat(this.player.id, { heal: (this.reg.items.get('item.diner_meal')?.heal ?? 40) * share, stopBleeding: share > 0, wearRelief: 0.5 * share }); }
  /** what he has put down himself, where it lies */
  readonly loose: { id: string; item: string; qty: number; x: number; z: number; gun?: GunState }[] = [];
  private looseN = 0;
  /** Put down one of a thing (all of a kind of rounds), at his feet; a gun keeps its state. What a job may still ask for stays with him: a word why. */
  drop(itemId: string): { ok: true } | { ok: false; text: string } {
    const d = this.reg.items.get(itemId); if (!this.player || !d || !this.inv.has(this.player.lead, itemId)) return { ok: false, text: 'You don\'t have that.' };
    if (d.kind === 'key' || d.kind === 'evidence' || (d.kind === 'misc' && !d.price)) return { ok: false, text: 'Better hold on to that.' };
    const lead = this.player.lead, qty = d.kind === 'ammo' ? this.inv.count(lead, itemId) : 1, li = this.inv.ensure(lead), gun = d.weapon ? li.guns.get(d.weapon) : undefined, p = this.player.position(), n = this.looseN++;
    if (d.weapon && this.pc.weapon === d.weapon && this.inv.count(lead, itemId) <= 1) this.equip('weapon.fists'); if (!this.inv.take(lead, itemId, qty)) return { ok: false, text: 'Not possible' };
    const a = n * 2.4; this.loose.push({ id: `loose.${n}`, item: itemId, qty, x: p[0] + Math.sin(a) * 0.5, z: p[2] + Math.cos(a) * 0.5, ...(gun ? { gun: { ...gun } } : {}) }); if (this.loose.length > 30) this.loose.shift();
    return { ok: true };
  }
  private looseAt(p: ArrayLike<number>) { return this.loose.find((q) => Math.hypot(q.x - p[0], q.z - p[2]) < 1.4) ?? null; }
  /** its name without the box it was sold in */
  looseName(itemId: string) { const d = this.reg.items.get(itemId); return d?.weapon ? this.shortName(d.weapon) : (d?.name ?? itemId).replace(/\s*\((box|pack|invented)[^)]*\)/i, '').replace(/^./, (c) => c.toLowerCase()); }
  /** Diner counter: buy and eat in one go. */
  eatAt(shop: string, itemId: string) { if (!this.player) return false; const r = this.shops.buy(this.player.lead, shop, itemId); return r.ok && this.use(itemId); }
  changeOutfit(outfit: string, justBought = false) { return this.player ? this.wardrobe.change(this.player.lead, outfit, { atHome: this.pc.atHome, justBought }) : false; }
  /** Chop shop: new plates on the car you're in (breaks the plate part of descriptions and reports). */
  swapPlates() {
    if (!this.player || !this.inv.take(this.player.lead, 'item.plates')) return false;
    const v = this.pc.vehicle; if (v && this.cars.cars.has(v.id)) this.cars.swapPlates(v.id); else this.inv.ensure(this.player.lead).plates++;
    return true;
  }
  /** Get into a car by a given method. Crimes go through the witness system with the method's noise. */
  enterCar(carId: string, method: EntryMethod, timing?: number) {
    if (!this.canMove('enterVehicle').ok) return { ok: false as const, reason: 'carrying' as const };
    if (!this.player) return null;
    const lead = this.player.lead, sk = skillFx(this.inv.ensure(lead).skills);
    const c = this.cars.cars.get(carId);
    const driver = c?.driver ?? null;
    // a carjack reads the gun in your hand, the driver's nerve and the lead's menace (Nick hires muscle: he has some)
    const armed = this.reg.weapon(this.pc.weapon).class !== 'melee';
    const nerve = driver ? this.port.ped(driver)?.nerve ?? 0.5 : 0.5;
    const res = this.cars.enter(carId, lead, method, { lockMul: sk.lockTime, tempF: this.pc.tempF, timing, armed, nerve, intimidation: this.reg.leads.get(lead)?.hiresMuscle ? 0.5 : 0 });
    if (!res.ok) { if (res.failed) this.emit('notice', { kind: 'slimjimFailed' }); return res; }
    for (const k of res.crimes) this.crime(k, { noise: Math.max(res.noise, 8), victim: driver ?? undefined, visible: true });
    if (method === 'slimjim' || method === 'hotwire') learn(this.inv.ensure(lead).skills, method === 'slimjim' ? 'lockPicked' : 'hotwired');
    if (res.needsHotwire) { this.hotwiring = carId; return res; }
    this.drive(carId);
    return res;
  }
  /** Under the dash. Call after enterCar returned needsHotwire. */
  hotwire() {
    if (!this.hotwiring || !this.player) return null;
    const id = this.hotwiring;
    const res = this.cars.enter(id, this.player.lead, 'hotwire', { lockMul: skillFx(this.inv.ensure(this.player.lead).skills).lockTime, tempF: this.pc.tempF });
    if (res.ok) { this.hotwiring = null; learn(this.inv.ensure(this.player.lead).skills, 'hotwired'); this.drive(id); }
    else this.emit('notice', { kind: 'stalled' });
    return res;
  }
  private drive(carId: string) { const c = this.cars.cars.get(carId); if (c) this.setContext({ vehicle: { id: c.id, vclass: c.vclass, colour: c.colour } }); }
  exitCar() {
    const v = this.pc.vehicle;
    if (v && this.player) {
      const c = this.cars.cars.get(v.id); const p = this.player.position(); if (c) { c.x = p[0]; c.z = p[2]; }
      // your own car left at the kerb: the sim's enforcement watches it (alternate side, hydrants, hours)
      if (c && this.ownership.owned.get(c.id)?.owner === this.player.lead) { this.ownership.parkOnStreet(c.id); this.simLike?.registerParkedCar?.(c.id, p[0], p[2]); }
    }
    this.setContext({ vehicle: null });
  }
  /** The parking rule at a kerb right now (sim's parkingRule), for the UI's "can I leave it here?" hint. */
  parkingRuleAt(x: number, z: number) { return this.simLike?.parkingRule?.(x, z, Math.floor(this.clock.clock.minutes)) ?? null; }

  // ------------------------------------------------------------------ crimes
  /** Report a crime by the player (or any perp). Perception runs immediately. */
  /**
   * Tell sim's block memory (memory.ts) what the player did here: it shifts the block's standing and the witnesses'
   * personal memory (greetings, fear, complaints). Sim records bumps itself; gameplay never passes `byPlayer` on its
   * threat emits or kills, so nothing is counted twice.
   */
  remember(kind: SimMemKind | null | undefined, at: V3 | [number, number, number], pedId?: string) {
    const m = this.memorySim(); if (!kind || !m?.remember) return;
    m.remember(kind, at[0], at[2], pedId ? { pedId: simPedNumber(pedId) } : {});
  }
  /** whichever bound sim has memory (the real sim via SimLike, or a stand-in through bindSim's other branch) */
  private memorySim() { return (this.simLike ?? (this.sim as unknown as Pick<SimLike, 'remember' | 'reputation'> | undefined)) ?? null; }
  /** The player's standing on the block at (x, z) from sim (score < 0 resented, > 0 liked); neutral without sim. */
  reputation(x: number, z: number) { return this.memorySim()?.reputation?.(x, z) ?? { score: 0, last: null, ago: Infinity }; }
  crime(kind: CrimeKind, o: { perp?: string; at?: V3; victim?: string; noise?: number; visible?: boolean; memory?: SimMemKind | null } = {}): Crime | null {
    const perp = o.perp ?? this.player?.id; if (!perp) return null;
    const actor = this.actors.get(perp);
    const at = o.at ?? actor?.pos() ?? [0, 0, 0];
    // one man beaten is one assault, however many blows: they share the crime, so whoever saw it tells it once
    const key = o.victim && (kind === 'assault' || kind === 'assault_weapon') ? `${perp}|${o.victim}|${kind}` : null, before = key ? this.beatings.get(key) : undefined, again = !!before && this.time - before.t < 45;
    const id = again ? before!.id : this.crimeSeq++; if (key) { for (const [k, b] of this.beatings) if (this.time - b.t > 45) this.beatings.delete(k); this.beatings.set(key, { id, t: this.time }); }
    const c: Crime = { id, kind, perp, at: [at[0], at[1], at[2]], time: this.time, noise: o.noise, victim: o.victim, visible: o.visible ?? true };
    if (perp === this.player?.id) {
      const app = this.appearance();
      const ev = this.reg.lead(this.player.lead).evasion;
      const ws = this.witnesses.crime(c, { ...app, evasion: ev, pos: [at[0], at[1] + 1.2, at[2]] });
      this.enlist(c.at); const saw = this.policeSys.witnessedByUnit(kind, this.suspect()!, c.at);
      if (!saw && radiusOfCrime(c) > 30) this.policeSys.heard(c.at, radiusOfCrime(c) * 0.8);
      if (ws.length) this.emit('crimeWitnessed', { crime: c, witnesses: ws.map((w) => ({ ped: w.ped, saw: w.saw })) });
    }
    if (perp === this.player?.id && !again) this.remember(o.memory !== undefined ? o.memory : MEMORY_OF[kind], at, o.victim);
    // gunfire scatters the street (sim flee)
    if (kind === 'shots_fired' || kind === 'shooting' || kind === 'homicide') this.sim?.emit({ type: 'threat', x: at[0], z: at[2], radius: (o.noise ?? 60) * 0.6 });
    return c;
  }

  // ------------------------------------------------------------------ time (TIME.md)
  /** Engine clock feed (minutes since midnight, game day, temperature). */
  setClock(c: { day?: number; minutes?: number; tempF?: number; heatwave?: boolean; date?: string }) {
    this.clock.setClock(c); if (c.tempF !== undefined) this.pc.tempF = c.tempF;
    this.outcomes.day = this.clock.clock.day; this.shops.clock = () => this.clock.clock.minutes;
  }
  /**
   * Why the bed says no, in the world's words, and roughly how long until it won't (oversight: never a silent no).
   * The police search is bounded: units stand down after their search time once he's out of sight (SPEC.search,
   * 45–240 s) or a stake-out's watch ends, so `untilS` is the longest of those still running.
   */
  restRefusal(): { why: Exclude<CantSleep, null>; line: string; untilS: number | null } | null {
    const why = this.canSleep(); if (!why) return null;
    if (why === 'mission') return { why, line: 'Not now. There\'s work to finish.', untilS: null };
    if (why === 'notHome') return { why, line: 'This isn\'t your bed.', untilS: null };
    if (why === 'pursuit') return { why, line: 'Not with the law on your tail.', untilS: null };
    const P = this.player?.position(), r = this.player ? this.policeSys.reportFor(this.player.id) : null;
    let near = false, untilS = 0;
    for (const u of this.policeSys.units.values()) {
      if (!r || u.report !== r.id || (u.state !== 'search' && u.state !== 'enroute')) continue;
      if (P && Math.hypot(u.x - P[0], u.z - P[2]) < 60) near = true;
      const left = u.state === 'search' ? Math.max(0, SPEC[u.kind].search - u.searchFor) : SPEC[u.kind].search + 30;
      const watch = u.watch ? Math.max(0, u.watch.until - this.policeSys.time) : 0;
      untilS = Math.max(untilS, left, watch);
    }
    return { why, line: near ? 'Cops downstairs asking about you. Not tonight.' : 'They\'re still out looking for you. Lie low a while.', untilS: Math.ceil(untilS) || null };
  }
  canSleep(): CantSleep {
    if (this.clock.inMission) return 'mission';
    const ph = this.player ? this.policeSys.phase(this.player.id) : 'none';
    if (ph === 'pursuit' || ph === 'spotted') return 'pursuit';
    if (ph === 'lost' || ph === 'searching') return 'police';
    if (!this.pc.atHome) return 'notHome';
    return null;
  }
  /** Buy a home upgrade for the active lead's place. AC improves rest in the heatwave; the safe and lock are kept for home-security hooks. */
  buyHomeUpgrade(u: 'ac' | 'safe' | 'lock') {
    if (!this.player) return false;
    const li = this.inv.ensure(this.player.lead);
    if (li.home.has(u) || !this.inv.spend(this.player.lead, HOME_UPGRADES[u], `home:${u}`)) return false;
    li.home.add(u); return true;
  }
  /** Sleep in your bed until `hour` (7 morning, 19 evening, or any). Restores, clears injury carry-over, autosaves, advances the world. */
  sleep(hour: number, o: { hasAC?: boolean } = {}): { ok: boolean; reason?: CantSleep; hours?: number; quality?: number } {
    const why = this.canSleep(); if (why) return { ok: false, reason: why };
    const hours = this.clock.until(hour) / 60;
    const q = restQuality(this.clock.clock.heatwave, o.hasAC ?? (!!this.player && this.inv.ensure(this.player.lead).home.has('ac')));
    this.passTime(hours, 'sleep');
    if (this.player) {
      const id = this.player.id, li = this.inv.ensure(this.player.lead);
      this.healthSys.clearPenalty(id);
      this.healthSys.treat(id, { stopBleeding: true, wearRelief: 0.6 * q, heal: 999 * q });
      li.stamina.value = li.stamina.max * q; li.stamina.exhausted = false;
      this.clock.emit('rested', { lead: this.player.lead, quality: q });
    }
    this.clock.emit('autosave', { reason: 'sleep', day: this.clock.clock.day });
    return { ok: true, hours, quality: q };
  }
  /** Wait 1–2 h at a diner counter, bench or lobby: no save, no healing. Not with police searching or in pursuit. */
  wait(hours: number) {
    const why = this.canSleep(); if (why && why !== 'notHome') return { ok: false, reason: why };
    this.passTime(Math.max(0.25, Math.min(2, hours)), 'wait');
    return { ok: true };
  }
  /** Shared world advance for any skipped time (sleep, wait, custody, hospital). */
  passTime(hours: number, how: 'sleep' | 'wait' | 'custody' | 'hospital' | 'mission') {
    const secs = hours * 3600;
    this.policeSys.elapse(secs, how === 'sleep' || how === 'custody' ? 2 : 1);
    this.props.update(secs, [1e9, 1e9]);
    if (how !== 'wait' || this.clock.clock.minutes + hours * 60 >= 24 * 60) this.shops.restock();
    this.clock.advance(hours, how);
    this.outcomes.day = this.clock.clock.day;
  }

  // ------------------------------------------------------------------ fast travel
  // ------------------------------------------------------------------ sim services: responders and the real cab ride
  private simLike: SimLike | null = null;
  /** Sim police agents stand in for gameplay's units (created by bindSim when the sim can spawn police). */
  mirror: PoliceMirror | null = null;
  private motion = { x: 0, z: 0, vx: 0, vz: 0, init: false };
  /** The player's position and smoothed velocity, used for pursuit cut-offs. */
  suspectMotion(): SuspectMotion | null { if (!this.player || !this.motion.init) return null; const m = this.motion; return { x: m.x, z: m.z, vx: m.vx, vz: m.vz, inVehicle: !!this.pc.vehicle }; }
  private trackMotion(dt: number) {
    if (!this.player || dt <= 0) return; const p = this.player.position(), m = this.motion;
    if (!m.init) { m.x = p[0]; m.z = p[2]; m.init = true; return; }
    const k = Math.min(1, dt * 3); m.vx += ((p[0] - m.x) / dt - m.vx) * k; m.vz += ((p[2] - m.z) / dt - m.vz) * k; m.x = p[0]; m.z = p[2];
  }
  /** The cab the player called or is riding: board point for the meter, destination. */
  cab: { id: number; state: 'called' | 'ready' | 'riding'; kerb?: [number, number]; from?: [number, number]; dest?: [number, number]; /** when he called; whether he has been told that it is late */ since?: number; late?: boolean } | null = null;
  private bindSimServices(sim: SimLike) {
    // engines for fires; an ambulance for a shooting or a stabbing once someone has called it in
    this.fire.on('engines', (e: any) => sim.dispatch?.('fire', e.at[0], e.at[1]));
    this.policeSys.on('reportFiled', ({ report: r }) => {
      if (!r.kinds.some((k) => HURT_KINDS.has(k))) return;
      const [x, z] = r.crimeAt;
      if (this.ambulanceAt.some((q) => Math.hypot(q[0] - x, q[1] - z) < 80)) return; // one bus per scene
      this.ambulanceAt.push([x, z]); if (this.ambulanceAt.length > 8) this.ambulanceAt.shift();
      sim.dispatch?.('ambulance', x, z);
    });
    if (typeof (sim as any).subwayStations === 'function') this.bindSubway(sim as unknown as SubwayBinding);
    if (sim.nearestIntersections) {
      // real junctions for pursuit cut-offs and roadblocks. The sim parks the car broadside on the lane nearest the
      // point it's given, so block the arm the suspect is coming along: a point 15 m out on the arm that faces them.
      // (heading (dx, dz) = (-sin yaw, -cos yaw), pointing away from the junction)
      const ni = sim.nearestIntersections.bind(sim);
      this.policeSys.chokepoints = (n) => ni(n[0], n[1], 450, 12).filter((j) => j.dist > 60).map((j) => {
        const tx = n[0] - j.x, tz = n[1] - j.z;
        const yaw = j.armYaw.length ? j.armYaw.reduce((best, y) => (-Math.sin(y) * tx - Math.cos(y) * tz > -Math.sin(best) * tx - Math.cos(best) * tz ? y : best)) : 0;
        return { x: j.x - Math.sin(yaw) * 15, z: j.z - Math.cos(yaw) * 15, yaw: yaw + Math.PI / 2 };
      });
    }
    if (typeof sim.parkingRule === 'function') {
      // the sim enforces the kerb (its parkingRule); gameplay keeps fines, the boot, the pound and garages
      this.ownership.externalTickets = true;
      const carOf = (e: any) => String(e.carId ?? e.id ?? e.vehicleId ?? '');
      const hour = () => this.clock.clock.minutes / 60, day = () => this.clock.clock.day;
      sim.on('ticketIssued', (e) => this.ownership.addTicket(carOf(e), day(), hour(), e.fine === 'major' ? TICKET_MAJOR : TICKET));
      sim.on('towDispatched', (e) => this.emit('notice', { kind: 'towDispatched', car: carOf(e) }));
      sim.on('vehicleTowed', (e) => this.ownership.tow(carOf(e), day()));
    }
    sim.on('pedBumped', (e) => this.onPedBumped(e));
    sim.on('pedConfronts', (e) => this.onConfront(e as { id: number; act: string; target: string; x: number; z: number }));
    // a radio car's PIT on the player's car (sim 4a6ec45): the takedown rules decide the spin and the stall
    sim.on('policeArrived', (e) => this.mirror?.arrived(Number((e as { id: number }).id)));
    sim.on('policeRam', (e) => { const r = e as { id: number; target: string; relSpeed: number; angleDeg: number; side?: string }; const unit = this.mirror?.unitOf(Number(r.id)), mine = this.pc.vehicle?.id;
      if (!unit || !mine) return; this.carCollision({ attacker: unit, target: mine, contact: 'rear_quarter', closing: r.relSpeed, angleDeg: Math.abs(r.angleDeg), targetSpeed: this.pc.speed }); });
    // street vendors placed by the sim (STREET_VENDORS.md): spawned and gone as carts arrive and leave
    sim.on('vendorSpawned', (e) => { this.registerVendor(String(e.id), e.kind, e.x, e.z, e.variant === undefined ? undefined : Number(e.variant)); if (e.pedId !== undefined) this.vendorPed.set(String(e.id), Number(e.pedId)); if (e.cart?.prop) this.cartProp.set(String(e.cart.prop), String(e.id)); });
    // those already standing when gameplay arrives: their 'vendorSpawned' has been and gone (at a new game's start seven of ten, the hot dog man too)
    for (const v of ((sim as unknown as { vendorViews?: readonly { id: string; kind: VendorKind; cartX: number; cartZ: number; variant?: number; pedId?: number; prop?: string | null }[] }).vendorViews ?? [])) { this.registerVendor(v.id, v.kind, v.cartX, v.cartZ, v.variant); if (v.pedId !== undefined) this.vendorPed.set(v.id, v.pedId); }
    sim.on('vendorGone', (e) => this.vendorPos.delete(String(e.id)));
    sim.on('cartHit', (e) => this.cartHit(String(e.id), { by: e.by === 'player' || e.by === this.player?.id ? 'player' : e.byVehicle ? 'car' : 'npc', speed: e.speed ?? 0, driving: !!e.byVehicle }));
    for (const k of ['dispatched', 'responderArrived', 'responderLeft'] as const) sim.on(k, (e) => this.emit('notice', { kind: k, ...e }));
    sim.on('cabReady', (e) => { const c = this.cab; if (c && c.id === e.cabId) { c.state = 'ready'; c.kerb = [e.x, e.z]; this.emit('cab', { kind: 'ready', ...e }); } });
    sim.on('cabTurnAhead', (e) => { if (this.cab?.id === e.cabId) this.emit('cab', { kind: 'turn', ...e }); });
    sim.on('cabGaveUp', (e) => { if (this.cab?.id === e.cabId) { this.cab = null; this.emit('cab', { kind: 'gaveUp', ...e }); } });
    sim.on('cabRideArrived', (e) => { if (this.cab?.id === e.cabId) this.arriveCab(e.x, e.z); });
  }
  private ambulanceAt: [number, number][] = [];
  /** Phone or whistle for a cab (sim picks the free cab with the shortest legal drive). False when no sim cab or none free. */
  hailCab() {
    if (!this.player || !this.simLike?.callCab || this.cab) return false;
    const p = this.player.position(); const id = this.simLike.callCab(p[0], p[2]);
    if (id < 0) return false;
    this.cab = { id, state: 'called', since: this.time }; this.emit('cab', { kind: 'called', cabId: id }); return true;
  }
  /** Get in and give the address. The meter runs from here; the fare is paid on arrival. */
  boardCab(x: number, z: number) {
    if (!this.player || !this.cab || this.cab.state !== 'ready' || !this.simLike?.boardCab) return false;
    const p = this.player.position();
    if (!this.simLike.boardCab(this.cab.id, { x, z })) return false;
    Object.assign(this.cab, { state: 'riding', from: [p[0], p[2]], dest: [x, z] });
    this.setContext({ vehicle: { id: `cab:${this.cab.id}`, kind: 'cab', seat: 'passenger' } as any });
    this.emit('cab', { kind: 'boarded', cabId: this.cab.id }); return true;
  }
  /** Get out early (or on arrival): pay the meter for the distance driven. Stiffing the cabbie is a witnessed fare_evasion. */
  leaveCabNow() { if (this.cab?.state === 'riding' && this.player) { const p = this.player.position(); this.arriveCab(p[0], p[2]); } else if (this.cab) { this.simLike?.leaveCab?.(this.cab.id); this.cab = null; } }
  private arriveCab(x: number, z: number) {
    const c = this.cab!; const from = c.from ?? [x, z]; const lead = this.player!.lead;
    const fare = cabFare(Math.abs(x - from[0]) + Math.abs(z - from[1])), tip = cabTip(fare);
    const tipped = this.inv.spend(lead, fare + tip, 'cab'); const paid = tipped || this.inv.spend(lead, fare, 'cab');
    this.setContext({ vehicle: null });
    if (!paid) this.crime('fare_evasion', { noise: 25 });
    this.simLike?.leaveCab?.(c.id); this.cab = null;
    this.emit('cab', { kind: 'arrived', cabId: c.id, fare, tip: tipped ? tip : 0, paid, x, z });
  }
  /** Ride a cab to (x,z): pay the meter + tip, advance the clock by the ride (the engine teleports or plays it). */
  cabTo(x: number, z: number, skip = true) {
    if (!this.player) return null;
    const p = this.player.position(), meters = Math.abs(x - p[0]) + Math.abs(z - p[2]);
    const fare = cabFare(meters), total = fare + cabTip(fare);
    if (!this.inv.spend(this.player.lead, total, 'cab')) return { ok: false as const, reason: 'broke' as const, fare };
    const minutes = rideMinutes(p[0], p[2], x, z);
    if (skip) this.passTime(minutes / 60, 'wait');
    return { ok: true as const, fare, tip: total - fare, minutes };
  }
  // ------------------------------------------------------------------ where to? (host.travel, UI's screen)
  /** Somebody of the story is with him, or he is on somebody's heels: no train and no cab out of it. Set by the engine. */
  noTravel = false;
  /** A free cab he can wave down: on duty, its roof light on, within sight. */
  private freeCab(p: readonly number[]) {
    if (this.cab || !this.simLike?.callCab) return null; let best: { x: number; z: number } | null = null, bd = 45;
    for (const v of (this.simLike.vehicles ?? []) as readonly { x: number; z: number; vclass?: string; lights?: number }[]) { if (v.vclass !== 'taxi' || !((v.lights ?? 0) & 64)) continue; const d = Math.hypot(v.x - p[0], v.z - p[2]); if (d < bd) { bd = d; best = v; } }
    return best;
  }
  private travelVerb(p: readonly number[]): { kind: 'subway' | 'hailCab' | 'cabIn'; label: string; target?: string } | null {
    const pf = !this.noTravel && this.pc.carrying === 'none' && this.platformStation(); if (pf) return { kind: 'subway', label: 'Take the train', target: `station:${pf.id}` };
    if (this.noTravel || this.pc.indoors || this.pc.carrying !== 'none' || p[1] - this.world.ground(p[0], p[2]) > 2.5) return null;
    if (this.cab?.state === 'ready' && this.cab.kerb && Math.hypot(this.cab.kerb[0] - p[0], this.cab.kerb[1] - p[2]) < 6) return { kind: 'cabIn', label: 'Get in the back', target: String(this.cab.id) };
    const st = this.stationNear(p[0], p[2], 4); if (st && st.line !== 'path' && st.entrances.some((e) => Math.hypot(e.x - p[0], e.z - p[2]) < 4)) return { kind: 'subway', label: `Subway, ${TOKEN}¢`, target: `station:${st.id}` };
    return null;
  }
  /** The platform he stands on, by the engine: its line ('' any). He is past the turnstile already, so the train costs him nothing more (M23: out by the 8th Avenue local). */
  onPlatform: { line: string } | null = null;
  private platformStation() { const f = this.onPlatform, p = this.player?.position(); if (!f || !p) return null; let best: SubwayStation | null = null, bd = 260; for (const s of this.subway?.subwayStations() ?? []) { const d = Math.hypot(s.x - p[0], s.z - p[2]); if ((!f.line || s.line === f.line) && s.line !== 'path' && d < bd) { bd = d; best = s; } } return best; }
  /** is this the kerb, or the roadway? (engine: the street's own heights) */
  atKerb: ((x: number, z: number) => boolean) | null = null;
  private asked: 'subway' | 'cab' | null = null; 
  private askTravel(mode: 'subway' | 'cab') { this.asked = mode; this.emit('travel', { mode }); }
  /** UI's Travel screen. `places`: what a cab can be told (the engine knows the map's mark, the job and his room). */
  travelOffer(places: { id: string; name: string; x: number; z: number; note?: string }[], street = 'The street') {
    if (!this.player || !this.asked) return null; const p = this.player.position();
    if (this.asked === 'cab') { const stops = cabStops(p, places); return stops.length ? { mode: 'cab' as const, skip: true, from: { name: street, x: p[0], z: p[2] }, stops } : null; }
    const st = this.platformStation() ?? this.stationNear(p[0], p[2], 8); if (!st || !this.subway) return null;
    const stops = subwayStops(this.subway as never, st as never); return stops.length ? { mode: 'subway' as const, from: { name: st.name, x: st.x, z: st.z }, tokens: 0, tokenCents: TOKEN, stops } : null;
  }
  /** Pays and rides. Where he comes out is for the engine to stand him on; `want`: the place he is after, for the way up nearest to it. */
  travelGo(id: string, places: { id: string; name: string; x: number; z: number; note?: string }[], want?: { x: number; z: number }): { ok: true; x: number; z: number } | { ok: false; text: string } {
    const o = this.travelOffer(places), s = o?.stops.find((q: Stop) => q.id === id); if (!o || !s || !this.player) return { ok: false, text: 'Not from here.' };
    if (o.mode === 'cab') {
      const c = this.cab, r = this.cabTo(s.x, s.z); if (!r?.ok) return { ok: false, text: 'You can\'t cover the fare.' };
      if (c) this.simLike?.leaveCab?.(c.id); this.cab = null; this.asked = null; this.emit('cab', { kind: 'arrived', cabId: c?.id ?? -1, fare: r.fare, tip: r.tip, paid: true, x: s.x, z: s.z }); return { ok: true, x: s.x, z: s.z };
    }
    if (this.platformStation()) this.setContext({ subway: true }); else if (!this.enterSubway()) return { ok: false, text: 'You need thirty-five cents for a token.' };
    const st = this.subway!.subwayStations().find((q) => `station:${q.id}` === id)!, up = wayUp(st as never, want); this.rideSubwayTo(up.x, up.z, s.minutes); this.asked = null; return { ok: true, x: up.x, z: up.z };
  }
  /** He thought better of it. The cab is let go. */
  travelCancel() { if (this.asked === 'cab') this.leaveCabNow(); this.asked = null; }
  // ------------------------------------------------------------------ the subway in a chase
  private subway: SubwayBinding | null = null;
  bindSubway(b: SubwayBinding) { this.subway = b; }
  /** Seconds between stops (train running time plus dwell), for working out where a train will be. */
  static SUBWAY_STOP_SECONDS = 95;
  /** How long cars watch the stops after the suspect was seen going underground. */
  static STAKEOUT_WINDOW = 600;
  /** Where the player went underground, and whether the police saw it. */
  subwayEntry: { station: SubwayStation; seen: boolean; at: number; staked: string[] } | null = null;
  stationNear(x: number, z: number, r = 120) {
    let best: SubwayStation | null = null, bd = r;
    for (const s of this.subway?.subwayStations() ?? []) for (const e of [{ x: s.x, z: s.z }, ...s.entrances]) { const d = Math.hypot(e.x - x, e.z - z); if (d < bd) { bd = d; best = s; } }
    return best;
  }
  /**
   * Seen going down the stairs: the radio car calls it in, and free cars race the train to the next stops on the
   * line (two each way). A car goes only where it can beat the train. A crowded platform and the right stop are the way out.
   */
  private stakeOutLine(from: SubwayStation) {
    const rep = this.policeSys.reportFor(this.player!.id); if (!rep) return [];
    const sub = this.subway!;
    const line = sub.subwayStations().filter((s) => s.line === from.line && s.id !== from.id);
    const trains = sub.nextTrains?.(from.id, 4) ?? [];
    const wait = (dir: 'uptown' | 'downtown') => trains.find((t) => t.line === from.line && t.dir === dir)?.inSec ?? 150;
    // a line's stops in order (sim's `order` counts up from the downtown end; z as a fallback, uptown is -z)
    const rank = (s: SubwayStation) => s.order ?? -s.z, here = rank(from);
    const ahead = (dir: 'uptown' | 'downtown') => line.filter((s) => (dir === 'uptown' ? rank(s) > here : rank(s) < here)).sort((a, b) => Math.abs(rank(a) - here) - Math.abs(rank(b) - here)).slice(0, 2);
    const free = [...this.policeSys.units.values()].filter((u) => (u.kind === 'radio_car' || u.kind === 'sector_car' || u.kind === 'plainclothes') && !['combat', 'arrest', 'down', 'leave', 'roadblock'].includes(u.state));
    const eyes = [...this.policeSys.units.values()].find((u) => u.ownDesc && (u.state === 'pursuit' || u.state === 'approach' || u.state === 'encounter'));
    if (eyes?.ownDesc) rep.description = mergeDesc(rep.description, eyes.ownDesc);
    const staked: string[] = [], complexes = new Set<string>();
    for (const dir of ['uptown', 'downtown'] as const) ahead(dir).forEach((st, i) => {
      if (st.complex && complexes.has(st.complex)) return; // one complex, not its platforms twice
      // the car's deadline: the next train, a 25 s dwell, then the run (sim's trainTravel; 95 s a stop if absent)
      const run = sub.trainTravel?.(from.id, st.id)?.sec ?? (i + 1) * Gameplay.SUBWAY_STOP_SECONDS;
      const trainEta = wait(dir) + 25 + run;
      const pick = free.filter((q) => !staked.includes(q.id)).map((q) => {
        // the entrance this car reaches first (big stations have 5-14)
        const exit = (st.entrances.length ? st.entrances : [{ x: st.x, z: st.z }]).map((e) => ({ e, d: Math.hypot(q.x - e.x, q.z - e.z) })).sort((a, b) => a.d - b.d)[0];
        return { q, exit: exit.e, eta: this.policeSys.relayDelay + exit.d / 13 };
      }).filter((c) => c.eta < trainEta).sort((a, b) => a.eta - b.eta)[0];
      if (pick && this.policeSys.stakeOut(pick.q.id, [pick.exit.x, pick.exit.z], rep)) {
        staked.push(pick.q.id); if (st.complex) complexes.add(st.complex);
        this.emit('police', { kind: 'subwayStakeout', unit: pick.q.id, station: st.id, name: st.name, trainEta: Math.round(trainEta), unitEta: Math.round(pick.eta) });
      }
    });
    this.emit('radio', { precinct: rep.precinct, at: [from.x, from.z], text: `${this.reg.precincts.find((q) => q.id === rep.precinct)?.name ?? 'Central'}, suspect went into the subway at ${from.name}. Cars to the next stops on the ${from.line === 'sixth' ? 'Sixth Avenue' : from.line === 'seventh' ? 'Seventh Avenue' : from.line === 'eighth' ? 'Eighth Avenue' : from.line === 'broadway' ? 'Broadway' : 'Lexington'} line.` });
    return staked;
  }
  /** Through the turnstile: a token, or jump it (a crime if the token clerk or a transit cop sees). */
  enterSubway(jump = false) {
    if (!this.player) return false;
    if (!jump && !this.inv.spend(this.player.lead, TOKEN, 'token')) return false;
    if (jump) this.crime('fare_evasion', { noise: TURNSTILE.noise });
    const p = this.player.position(), st = this.stationNear(p[0], p[2]);
    if (st) {
      const ph = this.policeSys.phase(this.player.id), seen = ph === 'pursuit' || ph === 'spotted';
      this.subwayEntry = { station: st, seen, at: this.time, staked: seen ? this.stakeOutLine(st) : [] };
    }
    this.setContext({ subway: true });
    return true;
  }
  /** Ride to a station at (x,z) and come up: contact with the police is broken; the clock moves on. */
  rideSubwayTo(x: number, z: number, took?: number) {
    if (!this.player || !this.pc.subway) return null;
    const p = this.player.position(), minutes = took ?? rideMinutes(p[0], p[2], x, z, SUBWAY_KMH) + 4, secs = minutes * 60;
    // minutes underground: the reports cool (he's out of sight), but the cars keep working. The chasers lose
    // him and search where he went down; the staked cars are at their stops when the train pulls in.
    const staked = new Set(this.subwayEntry?.staked ?? []);
    const stakes = [...staked].map((id) => { const u = this.policeSys.units.get(id); return u?.searchPts[0] ? { id, at: [...u.searchPts[0]] as [number, number] } : null; }).filter((q): q is { id: string; at: [number, number] } => !!q);
    // seen going down, with cars at the next stops: they're watching for him (the report holds for the 10-minute
    // stakeout window); otherwise the subway is the escape it always was (3x cooling, as in live play)
    const watched = this.subwayEntry?.seen && stakes.length > 0 && this.time + secs - this.subwayEntry.at <= Gameplay.STAKEOUT_WINDOW;
    this.policeSys.ageReports(secs, watched ? 0 : 3);
    this.props.update(secs, [1e9, 1e9]);
    this.clock.advance(minutes / 60, 'wait');
    const rep = this.policeSys.reportFor(this.player.id);
    for (const u of this.policeSys.units.values()) if (!staked.has(u.id) && ['pursuit', 'approach', 'encounter', 'suspicious'].includes(u.state)) { u.state = 'search'; u.lostFor = 99; u.recog = 0; }
    if (rep) for (const k of stakes) this.policeSys.stakeOut(k.id, k.at, rep, true);
    this.setContext({ subway: false });
    return { minutes };
  }

  // ------------------------------------------------------------------ one context button (TOUCH_CONTROLS.md)
  /** What the single context button would do right now, highest priority first. The UI shows `label`. */
  /**
   * contextAction for the per-frame readers (nearestInteractable, contextPrompt, the frame's prompt timer, teach):
   * one evaluation shared while nothing has changed (perf 679474e: four a frame). The key is the tick and event
   * counter (any gameplay event or tick clears it) plus the player's spot, weapon, car and aim, and the cast size.
   * Verbs and anything that must see a change at once call contextAction() itself.
   */
  private contextActionFrame(): ReturnType<Gameplay['contextAction']> {
    const P = this.player?.position();
    const key = `${this.stateVer}|${P ? `${P[0].toFixed(2)},${P[1].toFixed(2)},${P[2].toFixed(2)}` : ''}|${this.pc.weapon}|${this.pc.vehicle ?? ''}|${this.pc.aiming ? 1 : 0}|${this.pc.cover ? 1 : 0}|${this.story.talking ? 1 : 0}|${this.actors.size}`;
    if (this.ctxCache?.key === key) return this.ctxCache.v;
    const v = this.contextAction(); this.ctxCache = { key, v }; return v;
  }
  /** is the player in a fight now? (his guard is up: engine/fightShow) */
  get inFight(): boolean { return !!this.player && this.fightOn(this.player.position()); }
  /** Somebody has him in reach with his fists or an iron: no car is offered then, nor taken by a second press of the key that got him out of it (M10; oversight, 30 Dec).
   *  A step or two away from them it is: driving off is a way out of a fight. Men with guns do not count, a car is cover from those */
  get atGrips(): boolean {
    const p = this.player?.position(); if (!p) return false;
    for (const a of this.ai.agents.values()) if (a.alive && !a.knockedOut && !a.wounded && !['surrender', 'flee', 'idle', 'down'].includes(a.state) && Math.abs(a.pos[1] - p[1]) < 1.5 && Math.hypot(a.pos[0] - p[0], a.pos[2] - p[2]) < 3 && !a.gun) return true;
    return false;
  }
  /** somebody of a fight is on his feet, on this floor and near, and knows of the player */
  private fightOn(p: readonly number[]): boolean {
    for (const a of this.ai.agents.values()) if (a.alive && !a.knockedOut && !a.wounded && a.faction !== 'muscle' && a.state !== 'surrender' && a.state !== 'flee' && !this.ai.unaware(a.id) && Math.abs(a.pos[1] - p[1]) < 2.5 && Math.hypot(a.pos[0] - p[0], a.pos[2] - p[2]) < 12) return true;
    return false;
  }
  private ctxCache: { key: string; v: ReturnType<Gameplay['contextAction']> } | null = null;
  contextAction(): { kind: 'subway' | 'hailCab' | 'cabIn' | 'photo' | 'douse' | 'collect' | 'sootheHorse' | 'takeHalter' | 'leanOnWitness' | 'shoveBack' | 'surrender' | 'payOff' | 'pickUp' | 'enterVehicle' | 'exitVehicle' | 'answerPhone' | 'usePhone' | 'openHydrant' | 'takedown' | 'cover' | 'leaveCover' | 'talk' | 'door' | 'carryBody' | 'dropBody' | 'stowBody' | 'tackle' | 'restrain' | 'loadQuarry' | 'holdOn' | 'buy' | 'shine' | 'monte' | 'greet' | 'apologise' | 'grabSpill' | 'spare'; label: string; target?: string; alt?: { kind: 'antagonize' | 'surrender'; label: string } } | null { return this.contextOffer() ?? this.giveUp(); }
  /** they come for him, he stands there, and nothing else is to be had: his hands can go up before they are on him (offered in one arrest of four: playtest) */
  private giveUp() {
    if (!this.player || this.pc.vehicle || this.pc.surrendered || (this.pc.speed ?? 0) > 0.8) return null; const p = this.player.position();
    for (const u of this.policeSys.units.values()) if ((u.state === 'approach' || u.state === 'pursuit') && u.lostFor < 1 && Math.hypot(u.x - p[0], u.z - p[2]) < 18) return { kind: 'surrender' as const, label: 'Hands up', target: u.id };
    return null;
  }
  private contextOffer(): { kind: 'subway' | 'hailCab' | 'cabIn' | 'photo' | 'douse' | 'collect' | 'sootheHorse' | 'takeHalter' | 'leanOnWitness' | 'shoveBack' | 'surrender' | 'payOff' | 'pickUp' | 'enterVehicle' | 'exitVehicle' | 'answerPhone' | 'usePhone' | 'openHydrant' | 'takedown' | 'cover' | 'leaveCover' | 'talk' | 'door' | 'carryBody' | 'dropBody' | 'stowBody' | 'tackle' | 'restrain' | 'loadQuarry' | 'holdOn' | 'buy' | 'shine' | 'monte' | 'greet' | 'apologise' | 'grabSpill' | 'spare'; label: string; target?: string; alt?: { kind: 'antagonize' | 'surrender'; label: string } } | null {
    if (!this.player) return null;
    const p = this.player.position();
    const enc = [...this.policeSys.units.values()].find((u) => u.state === 'encounter' && Math.hypot(u.x - p[0], u.z - p[2]) < 9); // (as far as the stop itself holds; at 6 m the offer went out while the officer still had him)
    if (enc) return this.inv.ensure(this.player.lead).money >= 1000 && enc.corrupt !== undefined ? { kind: 'payOff', label: 'Pay off', target: enc.id, alt: { kind: 'surrender', label: 'Hands up' } } : // (with money on him he could not give himself up: only "Pay off" stood there)
      { kind: 'surrender', label: 'Hands up', target: enc.id };
    if (this.pc.vehicle) return this.externalDriving ? null : { kind: 'exitVehicle', label: 'Get out' };
    if (this.photo && this.photoReady() && !this.photoMiss()) return { kind: 'photo', label: 'Take the picture', target: this.photo.o.subject };
    if (this.breakFree) return { kind: 'holdOn', label: 'Hold on!', target: this.breakFree.id };
    // somebody of the story is speaking to him: no 'Locked' and no 'Take cover' over it (Mr. Baek's door, M4)
    if (this.story.talking && !this.fightOn(p)) return null;
    for (const q of this.chaseTargets.keys()) { const a = this.ai.agents.get(q); if (a?.knockedOut && !this.restrained.has(q) && Math.hypot(a.pos[0] - p[0], a.pos[2] - p[2]) < 2) return { kind: 'restrain', label: 'Restrain', target: q }; }
    if ([...this.restrained.values()].some((r) => !r.car)) for (const c of this.cars.cars.values()) if (Math.hypot(c.x - p[0], c.z - p[2]) < 3.5) return { kind: 'loadQuarry', label: 'In the car', target: c.id };
    { const t = this.tackleTarget(); if (t?.quarry && !this.restrained.has(t.id) && this.canTackle(true).ok) return { kind: 'tackle', label: 'Tackle', target: t.id }; }
    if (this.pc.carrying === 'body') {
      for (const c of this.cars.cars.values()) if (Math.hypot(c.x - p[0], c.z - p[2]) < 3.5 && !this.bodies.inCar(c.id).length) return { kind: 'stowBody', label: 'Into the trunk', target: c.id };
      return { kind: 'dropBody', label: 'Put down' };
    }
    { const b = this.bodies.nearest(p[0], p[2], 1.6); if (b && this.pc.carrying === 'none' && !(this.ai.agents.get(b.id)?.gun && !this.ai.agents.get(b.id)?.looted)) return { kind: 'carryBody', label: 'Carry', target: b.id }; }
    for (const a of this.ai.agents.values()) if (!a.alive && a.gun && !a.looted && Math.hypot(a.pos[0] - p[0], a.pos[2] - p[2]) < 2.5) return { kind: 'pickUp', label: `Pick up ${this.shortName(a.gun.def.id)}`, target: a.id };
    for (const d of this.droppedGuns) if (Math.hypot(d.x - p[0], d.z - p[2]) < 2) return { kind: 'pickUp', label: `Pick up ${this.shortName(d.weapon)}`, target: d.id };
    { const q = this.looseAt(p); if (q) return { kind: 'pickUp', label: `Pick up ${this.looseName(q.item)}`, target: q.id }; }
    for (const a of this.ai.agents.values()) if (this.ai.unaware(a.id) && Math.hypot(a.pos[0] - p[0], a.pos[2] - p[2]) < 1.4) return { kind: 'takedown', label: 'Takedown', target: a.id };
    const ring = this.phones.pending.find((c) => c.ringing); if (ring) { const ph = this.phones.phones.get(ring.ringing!); if (ph && Math.hypot(ph.x - p[0], ph.z - p[2]) < 3) return { kind: 'answerPhone', label: 'Answer', target: ph.id }; }
    if (!this.externalDriving) for (const c of this.cars.cars.values()) if (Math.hypot(c.x - p[0], c.z - p[2]) < 3) { const m = this.cars.methods(c.id, this.player.lead); if (m.length) return { kind: 'enterVehicle', label: m[0] === 'keys' || m[0] === 'unlocked' ? 'Get in' : m[0] === 'carjack' ? 'Carjack' : 'Steal car', target: c.id }; }
    // with a man on him there is a fight to see to, and no telephone, counter or stranger ('Phone 10¢' stood there while the movers came at him)
    if (this.fightOn(p)) { const sorry = this.apologyTarget(); if (sorry) return { kind: 'apologise', label: 'Apologize', target: sorry, alt: { kind: 'antagonize', label: 'Mouth off' } }; } // (a street fight can be talked down)
    if (this.fightOn(p)) return this.pc.cover && !(this.pc.device === 'touch') ? { kind: 'leaveCover', label: 'Leave cover' } : !(this.pc.device === 'touch') && this.cover.near(p[0], p[2], null, 2) ? { kind: 'cover', label: 'Take cover' } : null;
    // (a booth on the sidewalk is no telephone of the eleventh floor above it)
    const ph = this.phones.inReach(p, this.pc.indoors, (x, z) => this.world.ground(x, z)); if (ph && !this.talkers?.nearestTalkable(p[0], p[2], 2)) return { kind: 'usePhone', label: 'Phone 10¢', target: ph.id };
    if (this.reg.weapon(this.pc.weapon).family === 'blunt') for (const pr of this.props.list.values()) if (pr.type === 'hydrant' && !this.props.isBroken(pr.id) && Math.hypot(pr.x - p[0], pr.z - p[2]) < 1.6) return { kind: 'openHydrant', label: 'Open hydrant', target: pr.id };
    const t = this.nearestTalkable(p[0], p[2]);
    if (t && !t.ped) return { kind: 'talk', label: `Talk`, target: t.id };
    { const v = this.travelVerb(p); if (v) return v; }
    const d = this.nearestDoor(p[0], p[2]);
    if (d) return { kind: 'door', label: this.doorShut(d) ?? (d.locked ? (this.doorOpenNow(d) ? 'Knock' : 'Locked') : 'Go in'), target: d.id };
    { const sp = this.nearestSpill(p[0], p[2]); if (sp && this.pc.carrying === 'none') { const g = this.spills.get(sp)!; return { kind: 'grabSpill', label: `Grab ${this.goodName(g.good)}`, target: sp }; } }
    { const v = this.vendorNear(p[0], p[2]); if (v && this.pc.carrying === 'none' && this.vendors.open(v, this.economy.nowH()) && !(v.kind === 'monte' && this.copNear(this.vendorPos.get(v.id)!.x, this.vendorPos.get(v.id)!.z, Gameplay.MONTE_LOOKOUT))) return v.kind === 'shoeshine' ? { kind: 'shine', label: `Shine ${this.shinePrice()}¢`, target: v.id } : v.kind === 'monte' ? { kind: 'monte', label: 'Find the lady', target: v.id } : { kind: 'buy', label: 'Buy', target: v.id }; }
    // on foot with nobody to fight and nothing else here: say hello to a passer-by (hold / alt: mouth off)
    for (const a of this.ai.agents.values()) if (a.wounded && a.alive && !a.spared && Math.hypot(a.pos[0] - p[0], a.pos[2] - p[2]) < Gameplay.DOWNED.spareR) return { kind: 'spare', label: 'Leave him be', target: a.id };
    { const c = this.confrontedBy(); if (c) return { kind: 'shoveBack', label: 'Shove back', target: `ped:${c.pedId}` }; }
    { const hc = this.horseContext(p); if (hc) return hc as never; }
    { const c = this.cartFire; if (c && !c.out && !c.lost && this.inv.has(this.player!.lead, 'item.fire_extinguisher')) { const f = this.fire.fires.get(c.fire); if (f && Math.hypot(f.x - p[0], f.z - p[2]) <= Gameplay.CART_FIRE.reach) return { kind: 'douse', label: 'Put it out', target: c.fire } as never; } }
    { const c = this.collectibles.nearest(p[0], p[2]); if (c) return { kind: 'collect', label: `Pick up the ${this.reg.items.get(c.item)?.name ?? 'thing'}`, target: c.id } as never; }
    // a witness on his way to report you, within reach: lean on him, or (hold) pay him off (narrative M1 o7b's verbs)
    for (const w of this.witnesses.list.values()) {
      if (w.perp !== this.player?.id || (w.state !== 'toReport' && w.state !== 'calling')) continue;
      const q = this.port.ped(w.ped); if (!q || Math.hypot(q.x - p[0], q.z - p[2]) > Gameplay.WITNESS_REACH) continue;
      return { kind: 'leanOnWitness', label: 'Lean on him', target: w.ped, alt: { kind: 'payWitness', label: `Pay him off, $${Gameplay.WITNESS_BRIBE / 100}` } } as never;
    }
    { const sorry = this.apologyTarget(); if (sorry) return { kind: 'apologise', label: 'Apologize', target: sorry, alt: { kind: 'antagonize', label: 'Mouth off' } }; }
    // out in the roadway or at its edge, waving, with a free cab in sight
    if (!this.noTravel && !this.pc.indoors && this.pc.carrying === 'none' && this.atKerb?.(p[0], p[2]) && this.freeCab(p)) return { kind: 'hailCab', label: 'Hail a cab' };
    if ((!t || t.ped) && this.touchMode() === 'foot' && this.pc.carrying === 'none') { const q = this.nearestGreetable(); if (q) return { kind: 'greet', label: 'Say hello', target: `ped:${q.id}`, alt: { kind: 'antagonize', label: 'Mouth off' } }; }
    // touch in combat has its own Cover/Leave/Roll button (TouchLayout slot a): don't offer the same thing twice
    const coverButton = this.pc.device === 'touch' && this.touchMode() === 'combat';
    if (this.pc.cover && !coverButton) return { kind: 'leaveCover', label: 'Leave cover' };
    if (!coverButton && this.cover.near(p[0], p[2], null, 2)) return { kind: 'cover', label: 'Take cover' };
    if (t) return { kind: 'talk', label: 'Talk', target: t.id };
    return null;
  }
  /**
   * THE interaction query for UI's on-screen prompts (oversight 2026-12-03, user playtest: "I don't know how to
   * interact with items"). One answer: what the context button does right here, chosen by contextAction's priority
   * (see INTERACT_PRIORITY: a cop stopping you > your car > a fight's loose ends > guns on the ground > phones > cars >
   * talkers > doors > vendors > passers-by > cover), with where it is in the world so the prompt can sit on it.
   *   verb       contextAction's kind ('pickUp', 'door', 'buy', 'enterVehicle', 'douse', ...): see INTERACT_VERBS
   *   label      the words on the chip ("Pick up .38", "Go in", "Buy", "Put it out")
   *   kind       what it is: item | door | vendor | vehicle | person | police | fire | phone | prop | body | cover | horse | self
   *   keyAction  always 'use' (desktop F, pad Y, the touch context button; rebindable in the engine's Input)
   *   alt        a second verb on a hold of the same key (0.45 s): { verb, label }; UI draws the radial (useHold())
   *   worldPos   [x, y, z] to anchor the prompt, or null for things about the player himself (get out, put down)
   * Reads the bound player's position; `playerPos` is accepted for the UI's convenience and ignored.
   */
  nearestInteractable(_playerPos?: readonly number[]): Interactable | null {
    const c = this.contextActionFrame(); if (!c) return null;
    const alt = c.alt ? { verb: c.alt.kind as string, label: c.alt.label } : null;
    const action = INTERACT_ACTION[c.kind] ?? 'use';
    return { id: c.target ?? c.kind, verb: c.kind, label: c.label, kind: INTERACT_VERBS[c.kind] ?? 'self', keyAction: action, key: this.keyGlyph(action), alt, worldPos: this.interactPos(c.kind, c.target) };
  }
  private glyphs: ((action: InteractAction, device: 'mouse' | 'pad' | 'touch') => string | null) | null = null;
  /** The engine hands over its live bindings so every prompt shows the key the player actually has (never a stale 'F'). */
  bindKeyGlyphs(fn: (action: InteractAction, device: 'mouse' | 'pad' | 'touch') => string | null) { this.glyphs = fn; }
  keyGlyph(action: InteractAction = 'use') {
    const dev = this.pc.device === 'pad' ? 'pad' : this.pc.device === 'touch' ? 'touch' : 'mouse';
    const live = this.glyphs?.(action, dev); if (live) return live;
    const f = INTERACT_KEYS.fallback[action]; return dev === 'pad' ? f.pad : dev === 'touch' ? f.touch : f.kbm;
  }
  private interactPos(verb: string, target?: string): [number, number, number] | null {
    if (!target) return null;
    const p3 = (x: number, z: number, y = 1): [number, number, number] => [x, this.world.ground(x, z) + y, z];
    if (verb === 'cabIn') return this.cab?.kerb ? p3(this.cab.kerb[0], this.cab.kerb[1], 1.2) : null;
    if (verb === 'subway') { const P = this.player!.position(), st = this.stationNear(P[0], P[2], 8), e = st && wayUp(st as never, { x: P[0], z: P[2] }); return e ? p3(e.x, e.z, 1.4) : null; }
    if (target.startsWith('ped:')) { const q = this.port.ped(target.slice(4)); return q ? p3(q.x, q.z, 1.7) : null; }
    if (target.startsWith('horse:')) { const v = this.horseView(); return v ? p3(v.x, v.z, 1.8) : null; }
    const u = this.policeSys.units.get(target); if (u) return p3(u.x, u.z, 1.7);
    const a = this.ai.agents.get(target); if (a) return [a.pos[0], a.pos[1] + (a.alive ? 1.7 : 0.3), a.pos[2]];
    const car = this.cars.cars.get(target); if (car) return p3(car.x, car.z, 1.4);
    const dg = this.droppedGuns.find((d) => d.id === target); if (dg) return p3(dg.x, dg.z, 0.2);
    const lo = this.loose.find((d) => d.id === target); if (lo) return p3(lo.x, lo.z, 0.2);
    const ph = this.phones.phones.get(target); if (ph) return p3(ph.x, ph.z, 1.5);
    const pr = this.props.list.get(target); if (pr) return p3(pr.x, pr.z, 0.8);
    const f = this.fire.fires.get(target); if (f) return p3(f.x, f.z, 1);
    const sp = this.spills.get(target); if (sp) return p3(sp.x, sp.z, 0.2);
    const cs = this.collectibles.spots.get(target); if (cs) return p3(cs.x, cs.z, 0.3);
    const vp = this.vendorPos.get(target); if (vp) return p3(vp.x, vp.z, 1.4);
    const q = this.port.ped(target); if (q) return p3(q.x, q.z, 1.7);
    if (verb === 'door' || verb === 'talk') {
      const pp = this.player!.position();
      if (verb === 'door') { const d = this.nearestDoor(pp[0], pp[2]); if (d?.id === target) return p3(d.x, d.z, 1.6); }
      const t = this.talkers?.nearestTalkable(pp[0], pp[2], 2); if (t?.id === target) return p3(t.x, t.z, 1.7);
    }
    return null;
  }
  /** Do the context action (the bribe amount for payOff is the cop's expected price; the UI may offer more). */
  doContextAction(dir: MoveDir | null = null) {
    const moveDir = dirOf(dir);
    const a = this.contextAction(); if (!a || !this.player) return null;
    switch (a.kind) {
      case 'photo': this.takePhoto(); break;
      case 'surrender': this.surrender(true); break;
      case 'payOff': { const r = this.policeSys.reportFor(this.player.id); this.bribe(a.target!, expectedBribeOf(r?.heat ?? 1)); break; }
      case 'pickUp': this.loot(); break;
      case 'leanOnWitness': if (a.target) this.intimidate(a.target); break;
      case 'collect': if (a.target) this.pickUpCollectible(a.target); break;
      case 'douse': if (this.cartFire) this.cartFire.douseFor = 1.2; break; // a press keeps the spray on ~1 s; holding (repeated presses) puts it out
      case 'sootheHorse': if (this.horse?.soothe) this.horse.soothe.holding = true; break;
      case 'takeHalter': this.leadHorse(true); break;
      case 'shoveBack': { const c = this.confrontedBy(); if (c) { this.confronts.delete(c.pedId); this.startBrawl(c.pedId, 'shoved'); } break; }
      case 'takedown': this.takedown(); break;
      case 'answerPhone': this.phones.answer(this.player.lead, a.target!); break;
      case 'enterVehicle': { const m = this.cars.methods(a.target!, this.player.lead)[0]; this.enterCar(a.target!, m); break; }
      case 'exitVehicle': this.exitCar(); break;
      case 'usePhone': this.emit('notice', { kind: 'phoneOpen', where: 'booth', phone: a.target ?? null }); break; // the engine opens UI's dial (host.phone)
      case 'openHydrant': this.openHydrant(); break;
      case 'subway': this.askTravel('subway'); break;
      case 'cabIn': this.askTravel('cab'); break;
      case 'hailCab': if (!this.hailCab()) this.emit('notice', { kind: 'noCab' }); break;
      case 'cover': case 'leaveCover': this.toggleCover(moveDir); break;
      case 'carryBody': this.pickUpBody(); break;
      case 'tackle': this.tackle(); break;
      case 'greet': this.greet(a.target); break;
      case 'grabSpill': this.grabSpill(a.target!); break;
      case 'spare': this.spare(a.target!); break;
      case 'apologise': this.apologise(a.target); break;
      case 'restrain': this.restrain(a.target); break;
      case 'loadQuarry': this.loadQuarry(a.target!); break;
      case 'holdOn': this.holdOn(); break;
      case 'shine': this.shoeshine(a.target!); break;
      case 'buy': case 'monte': this.emit('notice', { kind: a.kind === 'buy' ? 'vendorMenu' : 'monteTable', vendor: a.target, menu: this.vendorMenu(a.target!) }); break;
      case 'dropBody': this.dropBody(); break;
      case 'stowBody': this.stowBody(a.target!); break;
      case 'door': { const d = this.nearestDoor(this.player.position()[0], this.player.position()[2]); if (d && !d.locked) this.doors?.open?.(d.id); this.emit('notice', { kind: 'door', id: a.target, locked: d?.locked ?? false }); break; }
      case 'talk': {
        const tk = this.talkers?.nearestTalkable(this.player.position()[0], this.player.position()[2], 2);
        if (tk && tk.id === a.target) { this.talkers!.talk(a.target!); if (tk.id.startsWith('mission.')) this.noteJob({ id: tk.id, title: tk.name, status: 'open', at: [tk.x, tk.z] }); } // a giver's offer goes in the notebook
        else { this.port.command(a.target!, { type: 'face', x: this.player.position()[0], z: this.player.position()[2] }); this.emit('bark', { who: a.target, line: 'greet' }); }
        break;
      }
    }
    return a;
  }

  // ------------------------------------------------------------------ mission end card stats (UI missionEnd.lines)
  private missionMark: { id: string; t: number; witnessed: number; reported: number; money: number } | null = null;
  private witnessedCount = 0;
  /** reports on the player handed in: a witness the story names (M1's Mr. Lefkowitz) is not one of the street's, and the card said 'None' */
  private reportedCount = 0;
  /** The mission runtime calls this when a mission or side job starts. */
  missionBegin(id: string) { this.sweepFighters(); this.missionMark = { id, t: this.time, witnessed: this.witnessedCount, reported: this.reportedCount, money: this.player ? this.inv.ensure(this.player.lead).money : 0 }; }
  /**
   * Up to three plain stat lines for UI's `missionEnd` card: Time, Witnesses (how many saw something), Heat (what the
   * police have now). The runtime emits the card (title, result, cash) and appends these.
   */
  missionLines(): { label: string; value: string }[] {
    const m = this.missionMark; if (!m) return [];
    const secs = Math.max(0, this.time - m.t), mm = Math.floor(secs / 60), ss = Math.floor(secs % 60);
    const w = Math.max(this.witnessedCount - m.witnessed, this.reportedCount - m.reported);
    const rep = this.player ? this.policeSys.reportFor(this.player.id) : null;
    const heat = !rep ? 'Clean' : rep.heat >= 4.5 ? 'Every precinct' : rep.heat >= 2.5 ? 'Hot' : 'Warm';
    return [{ label: 'Time', value: `${mm}:${String(ss).padStart(2, '0')}` }, { label: 'Witnesses', value: w === 0 ? 'None' : String(w) }, { label: 'Heat', value: heat }];
  }
  /** Mission "lose the police" gate: no open report on the player and no unit with eyes on / closing on them. */
  heatClear(): boolean {
    const id = this.player?.id; if (!id) return true;
    if (this.policeSys.reports.some((r) => r.perp === id)) return false;
    for (const u of this.policeSys.units.values()) if (['pursuit', 'approach', 'encounter', 'suspicious', 'combat'].includes(u.state)) return false;
    return true;
  }
  setEssential(id: string, on = true) { if (on) this.essential.add(id); else this.essential.delete(id); }

  // ------------------------------------------------------------------ frame
  private ctxTimer = 0; private ctxKey = '';
  // ------------------------------------------------------------------ UiHost.touch helpers (UI chat, claude/ui-cinematics 425f04e)
  private lastThreatAt = -1e9; private lastGun = '';
  /** Short display name for button labels: "Pick up .38" rather than the full model name. */
  private shortName(weaponId: string) { const w = this.reg.weapon(weaponId); const cal = w.ammo?.replace(/^item\.ammo_/, ''); return cal ? (/^\d/.test(cal) && !cal.includes('ga') && cal.length <= 2 ? '.' + cal : cal) : w.name.split(' ').at(-1)!.toLowerCase(); }
  /** Which control set the touch layer shows. "Under fire" = shot at or hit in the last 6 s, or a hostile in sight within 35 m. */
  touchMode(): 'combat' | 'drive' | 'foot' {
    if (this.pc.vehicle) return 'drive';
    if (this.pc.weapon !== 'weapon.fists' || this.time - this.lastThreatAt < 6) return 'combat';
    // only combat agents can be hostile: with none awake, skip building every target (perf 679474e: 200 peds a frame)
    let anyAgent = false; for (const a of this.ai.agents.values()) if (a.alive && a.state !== 'surrender' && a.state !== 'flee') { anyAgent = true; break; }
    if (!anyAgent) for (const a of this.actors.values()) if (a.team === 'enemy') { anyAgent = true; break; } // an enemy actor counts even without an agent
    if (anyAgent && this.player) { const p = this.player.position(); if (this.aimTargets().some((t) => t.hostile && t.alive && Math.hypot(t.chest[0] - p[0], t.chest[2] - p[2]) < 35 && t.visible)) return 'combat'; } // cheap tests first: the ray last
    return 'foot';
  }
  /** The player owns a weapon other than fists. */
  armed() { return !!this.player && this.inv.weapons(this.player.lead).some((w) => w !== 'weapon.fists'); }
  /** For the weapon wheel: owned weapons with rounds loaded/reserve. */
  weaponList() {
    if (!this.player) return [];
    const lead = this.player.lead;
    return this.inv.weapons(lead).map((id) => { const w = this.reg.weapon(id); return { id, name: w.name, short: this.shortName(id), loaded: this.inv.ensure(lead).loaded.get(id) ?? 0, reserve: this.inv.reserve(lead, id), equipped: id === this.pc.weapon }; });
  }
  /** Swipe on the reload button: next/previous owned weapon (fists included). */
  swapWeapon(dir: 1 | -1) {
    if (!this.player) return null;
    const ws = this.inv.weapons(this.player.lead); if (!ws.length) return null;
    const i = Math.max(0, ws.indexOf(this.pc.weapon)); const next = ws[(i + dir + ws.length) % ws.length];
    this.equip(next); if (next !== 'weapon.fists') this.lastGun = next; return next;
  }
  /** Tap: draw the last weapon used (or the first owned), or put it away. */
  drawWeapon() {
    if (!this.player) return null;
    if (this.pc.weapon !== 'weapon.fists') { this.lastGun = this.pc.weapon; this.holster(); return 'weapon.fists'; }
    const ws = this.inv.weapons(this.player.lead).filter((w) => w !== 'weapon.fists');
    const pick = ws.includes(this.lastGun) ? this.lastGun : ws[0]; if (!pick) return null;
    this.equip(pick); return pick;
  }
  coverLabel(): 'Cover' | 'Leave' | 'Roll' {
    if (this.pc.cover) return 'Leave';
    if (this.player) { const p = this.player.position(); if (this.cover.near(p[0], p[2], null, 2)) return 'Cover'; }
    return 'Roll';
  }
  /** One button: take or leave cover when there is some, otherwise a dodge roll in moveDir (backwards if none). */
  coverOrRoll(dir: MoveDir | null = null) {
    const moveDir = dirOf(dir);
    const l = this.coverLabel();
    if (l === 'Roll') return this.dodge(moveDir ?? [0, 1]) ? 'Roll' : null;
    this.toggleCover(moveDir); return l;
  }
  /** Swipe on the lock reticle: +1 right / −1 left (same as cycleLock). */
  swipeLock(dir: 1 | -1) { return this.cycleLock(dir); }
  // ------------------------------------------------------------------ time scale (UI's weapon wheel slow-mo, oversight 2026-12-03)
  private timeScales = new Map<string, number>();
  /**
   * Slow the world while something is up (the weapon wheel at ~0.25). Stackable by reason: the slowest wins; clearing
   * one reason leaves the others. Gameplay's own update runs on the scaled clock (AI, police, fire, timers); the engine
   * multiplies its sim, physics and animation dt by `timeScale()` and leaves UI and UI audio on real time.
   */
  setTimeScale(scale: number, reason: string) {
    const s = Math.max(0, Math.min(1, Number.isFinite(scale) ? scale : 1));
    const before = this.timeScale(); this.timeScales.set(reason, s);
    if (this.timeScale() !== before) this.emit('notice', { kind: 'timeScale', scale: this.timeScale(), reasons: [...this.timeScales.keys()] });
  }
  clearTimeScale(reason: string) {
    const before = this.timeScale(); this.timeScales.delete(reason);
    if (this.timeScale() !== before) this.emit('notice', { kind: 'timeScale', scale: this.timeScale(), reasons: [...this.timeScales.keys()] });
  }
  /** The world's clock rate now: the slowest of the active reasons, 1 when none. */
  timeScale() { let s = 1; for (const v of this.timeScales.values()) s = Math.min(s, v); return s; }

  /** tests: rethrow from update() (the live game keeps its frame loop) */
  private strict = false;
  /** frame errors caught in update(): message → count (the first of each is logged and noticed) */
  readonly frameErrors = new Map<string, number>();
  /**
   * One frame of gameplay. An error inside never escapes into the engine's frame loop (oversight P0: a bad police
   * report threw here and the iPhone's world stopped drawing until reload): it is counted, logged once per message and
   * raised as `notice {kind:'error'}`, and the next frame runs as usual. `strict` (the test harness) rethrows.
   */
  update(realDt: number) {
    try { this.updateFrame(realDt); }
    catch (e) {
      if (this.strict) throw e;
      const msg = e instanceof Error ? e.message : String(e), n = (this.frameErrors.get(msg) ?? 0) + 1;
      this.frameErrors.set(msg, n);
      if (n === 1) { console.error('[gameplay] frame error (the frame loop carries on):', e); this.emit('notice', { kind: 'error', message: msg }); }
    }
  }
  private updateFrame(realDt: number) {
    const F0 = now();
    this.realPlayS += Math.max(0, Math.min(1, realDt));
    const dt = realDt * this.timeScale();
    if (this.aimer.locked !== this.lastLock) { this.lastLock = this.aimer.locked; this.session.locked(this.lastLock); if (this.lastLock) this.teach.did('lock_on'); }
    this.updateGunner(dt);
    this.updateTeach(dt);
    this.updateHorse(dt);
    this.updateRandomEvents(dt);
    this.updateCartFire(dt);
    if (this.timedPerks.length) for (const t of this.timedPerks.splice(0)) { if (this.clock.clock.day >= t.until) this.removeVendorPerk(t.id); else this.timedPerks.push(t); }
    if (this.pendingFurniture) { const f = this.pendingFurniture; this.pendingFurniture = null; this.bindFurniture(f); }
    this.streamFurniture();
    const T0 = now(); this.timings.preMs = T0 - F0;
    this.time += dt; this.stateVer++;
    const p = this.player;
    // register sim peds as hittable bodies
    for (const q of this.port.peds()) if (q.alive) this.ensurePed(q);
    if ((this.pedPruneT -= dt) <= 0) { this.pedPruneT = 1; this.pruneGonePeds(); }
    this.sampleSpeeds(dt);
    this.runOverCheck();
    // player gun timers and firing
    const ct0 = now(); this.timings.pedsMs = ct0 - T0;
    // away from it, or on another floor: no longer in cover. (Taken at the foot of the Arden's ladder it held on over the roofs, "Leave cover" on the screen and no shot to be fired: M8)
    if (p && this.pc.cover) { const c = this.pc.cover, q = p.position(); if (Math.hypot(q[0] - c.x, q[2] - c.z) > 4.2 || Math.abs(q[1] - c.y) > 1.8) { this.cover.release(p.id); this.pc.cover = null; this.pc.peek = false; } }
    if (p) this.updatePlayer(dt, p);
    // AI
    this.cover.rebuild();
    this.updatePhoto(dt);
    for (const [id, c] of this.cast) { const f = this.melee.fighters.get(id); if (f) { f.pos = c.pos(); f.yaw = c.yaw(); } }
    // passers-by and officers are where they walk, not where they were first seen: until 25 Dec a blow at one who had gone on met nobody (the men of a fight the AI places itself)
    for (const [id, q] of this.actors) { if ((q.kind !== 'ped' && q.kind !== 'cop') || this.ai.agents.has(id)) continue; const f = this.melee.fighters.get(id); if (!f) continue; const at = q.pos(); f.pos[0] = at[0]; f.pos[1] = at[1]; f.pos[2] = at[2]; f.yaw = q.yaw(); }
    this.ai.update(dt, { world: this.world, cover: this.cover, health: this.healthSys, melee: this.melee, targets: this.combatTargets(), walkable: (ax, az, bx, bz, y) => !this.world.blocked(ax, az, bx, bz, (y ?? this.world.ground(ax, az)) + 0.5), reachable: (ax, az, bx, bz, y) => !this.world.blocked(ax, az, bx, bz, (y ?? this.world.ground(ax, az)) + REACH_EYE_H) });
    // sync police units that are fighting
    for (const u of this.policeSys.units.values()) { const a = this.ai.agents.get(u.id); if (a && u.state === 'combat') { u.x = a.pos[0]; u.z = a.pos[2]; u.yaw = a.yaw; } }
    this.melee.update(dt); this.freeStuck(dt);
    // shots: resolve the whole frame's batch
    const bt = now();
    this.lastShots = this.pendingShots.length ? resolveShots(this.pendingShots, this.hitboxes(), this.world, this.tyres, (s) => this.vehicleOfShooter(s)) : [];
    this.pendingShots = [];
    this.timings.ballisticsMs = now() - bt;
    for (const r of this.lastShots) this.applyShot(r);
    this.healthSys.update(dt);
    this.timings.combatMs = this.timings.aiMs = now() - ct0;
    // police + witnesses
    const pt0 = now();
    const s = this.suspect();
    const perps = new Map<string, { pos: V3; appearance: Appearance; evasion: number }>();
    if (s && p) perps.set(s.id, { pos: [s.pos[0], s.pos[1] + 1.2, s.pos[2]], appearance: s.appearance, evasion: this.reg.lead(p.lead).evasion });
    this.witnesses.update(dt, perps, (r) => this.policeSys.file(r));
    this.tickMissionWitnesses(dt);
    this.growFloor(); this.policeSys.update(dt, s ? [s] : []);
    this.timings.policeMs = now() - pt0;
    // props, phones
    const wt0 = now();
    const pp = p?.position() ?? [0, 0, 0];
    if (p && this.lastPos) { const d = Math.hypot(pp[0] - this.lastPos[0], pp[2] - this.lastPos[2]); if (d < 50) this.stats.add(p.lead, this.pc.vehicle ? 'distanceDriven' : 'distanceOnFoot', d); }
    this.lastPos = [pp[0], pp[1], pp[2]];
    this.props.update(dt, [pp[0], pp[2]]);
    this.cars.update(dt);
    this.updateFire(dt);
    if (this.pc.vehicle && this.player) { const c = this.cars.cars.get(this.pc.vehicle.id); if (c) { c.x = pp[0]; c.z = pp[2]; } }
    if (p) this.phones.update(dt, p.lead, pp[0], pp[2], this.busy());
    for (const d of [...this.pendingDiscoveries]) if (this.time >= d.at) {
      this.pendingDiscoveries.splice(this.pendingDiscoveries.indexOf(d), 1);
      this.policeSys.file({ witness: 'radio', perp: d.perp, kinds: ['officer_down'], desc: { clothes: [] }, lastKnown: d.where, crimeAt: d.where, via: 'unit', time: this.time });
    }
    const tt0 = now(); this.timings.worldMs = tt0 - wt0;
    this.beatCops(dt); this.trackMotion(dt); this.mirror?.update();
    this.updateBodies(); this.updateTackles(); this.updateEscorts(dt); this.updateBrawls(); this.updateCab(); this.updateStreetVendors(); this.updateStealth(dt); this.updateRace(); this.updateTells(dt); this.updateTake(dt); this.payDeferred();
    const clear = this.heatClear();
    if (clear && !this.wasClear) this.emit('cleared', { at: this.time });
    this.wasClear = clear;
    // the context button's label changes at most 4×/s; UI listens for 'context' instead of polling
    if ((this.ctxTimer -= dt) <= 0) { this.ctxTimer = 0.25; const c = this.contextActionFrame(); const k = c ? c.kind + ':' + (c.target ?? '') : ''; if (k !== this.ctxKey) { this.ctxKey = k; this.emit('context', c ?? { kind: null }); } }
    const T1 = now(); this.timings.totalMs = T1 - T0; this.timings.tailMs = T1 - tt0; this.timings.frameMs = T1 - F0;
  }

  private updatePlayer(dt: number, p: PlayerBinding) {
    const lead = p.lead;
    // touch auto-fire: on a locked, visible target with a gun out, it fires by itself (TOUCH_CONTROLS.md)
    // someone goes down or gives up: an automatic lock lets go of them (only a deliberate tap keeps a downed man in the sights)
    if (this.aimer.locked && !this.explicitLock) { const la = this.ai.agents.get(this.aimer.locked); if (la && (la.wounded || la.state === 'surrender' || !la.alive)) this.aimer.release(); }
    if (this.pc.device === 'touch' && this.pc.fireMode === 'auto' && this.aimer.locked && this.currentGun() && !this.pc.surrendered) {
      const t = this.aimTargets().find((x) => x.id === this.aimer.locked);
      // a jammed gun doesn't keep clicking: it waits for Reload (which racks it clear)
      const ta = t ? this.ai.agents.get(t.id) : undefined;
      this.pc.firing = !!t && t.visible && t.alive && (this.explicitLock || !(ta?.wounded || ta?.state === 'surrender')) && !this.gunState()?.jammed && this.pc.jamClear <= 0;
    }
    // stamina and fitness
    const li = this.inv.ensure(lead);
    const mode = this.pc.sprinting ? 'sprint' : this.pc.speed > 2.5 ? 'run' : this.pc.speed > 0.3 ? 'walk' : 'idle';
    // lux.hat_panama: shade takes five degrees off the heat; lux.shoes_custom: +10% sprint
    const tempF = (this.time < this.coolUntil ? Math.min(this.pc.tempF, 80) : this.pc.tempF) - (this.wearingLux('lux.hat_panama') ? 5 : 0);
    if (!stepStamina(li.stamina, dt, mode, tempF, this.pc.unlimitedSprint, this.wearingLux('lux.shoes_custom') ? 1 / 1.1 : 1)) this.pc.sprinting = false;
    if (mode === 'sprint') learn(li.skills, 'sprintSecond', dt);
    if (li.intox > 0) li.intox = Math.max(0, li.intox - SOBER_PER_S * dt);
    if (this.pc.jamClear > 0) { this.pc.jamClear -= dt; if (this.pc.jamClear <= 0) { const gs = this.gunState(); if (gs) gs.jammed = false; this.emit('notice', { kind: 'jamCleared' }); } }
    const fx = this.healthSys.effects(p.id);
    const g = this.currentGun();
    this.aimer.range = lockRangeFor(g?.def);
    if (g) {
      const ev = g.update(dt, (n) => this.inv.takeRounds(lead, g.def.id, n));
      if (ev) { this.inv.ensure(lead).loaded.set(g.def.id, g.loaded); this.emit('notice', { kind: ev === 'reloaded' ? 'reloaded' : 'round' }); }
      if (g.empty && this.pc.firing && !g.reloading) this.reload();
      if (this.pc.firing && g.canFire && !this.pc.surrendered) {
        const a = p.aim();
        let dir: V3 = a.dir, origin: V3 = a.origin;
        if (this.pc.device === 'touch') { const ld = this.aimer.lockedDir(origin, this.aimTargets()); if (ld) dir = ld; }
        // from a car: drive-by weapons only, out of the side windows (30°–150° off the nose either side)
        if (this.pc.vehicle) {
          if (!g.def.driveBy) { this.pc.firing = false; this.emit('notice', { kind: 'noDriveBy', weapon: g.def.id }); return; }
          const arc = driveByArc((this.pc.vehicle as { seat?: 'driver' | 'passenger' }).seat ?? 'driver', wrapAngle(Math.atan2(-dir[0], -dir[2]) - this.pc.vehicleYaw));
          if (!arc.ok) return;
          this.driveBySpread = arc.spreadMul;
        }
        const inCover = !!this.pc.cover && !this.pc.peek;
        const blind = inCover && this.pc.blind;
        if (inCover && !blind) return; // must peek or blind-fire from cover
        if (blind) origin = [origin[0], this.pc.cover!.y + (this.pc.cover!.height === 'low' ? 1.25 : 1.7), origin[2]];
        const gs = this.gunState();
        if (this.pc.jamClear > 0) return;
        if (gs && !rollShot(gs, this.rng, this.pc.raining)) { this.pc.firing = false; g.cooldown = g.def.interval; this.emit('notice', { kind: 'jammed', weapon: g.def.id }); this.emit('shot', { shooter: p.id, weapon: g.def.id, origin, dir, player: true, jammed: true }); return; }
        const drunk = this.inv.ensure(lead).intox;
        const rays = g.fire({ origin, dir, aiming: this.pc.aiming, moveFrac: Math.min(1, this.pc.speed / 3.4), mods: { ...this.mods(), swayDeg: fx.swayDeg + drunk * 3, aimMul: (1 + drunk * 0.8) * this.mods().aimMul * fx.aimMul * (this.pc.vehicle ? DRIVEBY_SPREAD * this.driveBySpread : 1) }, blind, rng: this.rng });
        for (const r of rays) this.pendingShots.push({ shooter: p.id, ray: r });
        this.inv.ensure(lead).loaded.set(g.def.id, g.loaded);
        this.emit('shot', { shooter: p.id, weapon: g.def.id, origin, dir, player: true, blind });
        if (this.time - this.lastShotsCrime > 3) { this.lastShotsCrime = this.time; this.crime('shots_fired', { noise: g.def.noise }); }
        if (!g.def.auto) this.pc.firing = false;
      }
    }
    // visible weapons (in hand, or too big for the outfit) and aiming in the street are menacing (rate limited)
    const cc = this.concealment();
    const shows = (this.pc.aiming && !!g) || (!!cc && cc.visible.some((w) => this.reg.weapon(w).class !== 'melee'));
    if (shows && !this.pc.indoors && this.time - this.lastMenace > 8) {
      const pp = p.position();
      // pointing it at people is menacing; just having it on show is a gun seen
      for (const q of this.port.peds()) if (q.alive && Math.hypot(q.x - pp[0], q.z - pp[2]) < 10) { this.lastMenace = this.time; this.crime(this.pc.aiming ? 'menacing' : 'weapon_seen', { victim: q.id }); break; }
    }
    // keep the player's melee fighter in sync
    this.syncPlayerFighter();
  }

  private applyShot(r: ShotResult) {
    const shooter = this.actors.get(r.shooter);
    const byPlayer = r.shooter === this.player?.id;
    for (const h of r.actorHits) {
      const target = this.actors.get(h.actorId);
      if (byPlayer && this.player) learn(this.inv.ensure(this.player.lead).skills, h.region === 'head' ? 'headshot' : 'shotHit');
      const lv = h.actorId === this.player?.id ? this.ai.agents.get(r.shooter)?.level : undefined;
      const res = this.applyDamage(h.actorId, { amount: h.damage * (lv ? FIGHT[lv].shot : 1), region: h.region, source: r.shooter, type: 'bullet', power: r.shot.power });
      if (h.actorId === this.player?.id) this.lastThreatAt = this.time;
      this.emit('hit', { target: h.actorId, region: h.region, damage: res?.dealt ?? 0, downed: !!res?.downed, point: h.point, shooter: r.shooter, from: shooter?.pos() ?? null, killed: res?.killed, through: h.through,
        // for characters' hit(region, {from: dir, heavy}): the bullet's direction of travel; heavy = a big calibre or a close shotgun
        dir: r.shot.dir, heavy: (res?.dealt ?? h.damage) >= HEAVY_HIT });
      if (byPlayer && target) {
        const kind: CrimeKind = target.kind === 'cop' || this.policeSys.units.has(target.id) ? (res?.killed ? 'officer_down' : 'assault_officer') : res?.killed ? 'homicide' : 'shooting';
        this.crime(kind, { victim: target.id, noise: this.reg.weapon(r.shot.weapon).noise });
      }
    }
    // his own rounds and his partners' frighten nobody (the stick-up man emptied his gun beside a parked car and gave himself up to nobody)
    const side = this.ai.agents.get(r.shooter)?.squad, theirs = (id: string) => id === r.shooter || (side !== undefined && this.ai.agents.get(id)?.squad === side);
    for (const n of r.nearMiss) { if (!theirs(n.actorId)) this.ai.suppress(n.actorId, 1); if (n.actorId === this.player?.id) { this.lastThreatAt = this.time; this.emit('notice', { kind: 'nearMiss', dist: n.dist }); } }
    for (const s of r.surfaces) {
      this.emit('impact', { point: s.point, material: s.material, id: s.id, penetrated: s.penetrated, weapon: r.shot.weapon, ...(s.normal ? { normal: s.normal } : {}) });
      if (this.props.get(s.id)) this.damageProp(s.id, r.shot.damage, 'bullet', r.shooter);
      // rounds into cover next to someone suppress them
      for (const a of this.ai.agents.values()) if (a.alive && !theirs(a.id) && Math.hypot(a.pos[0] - s.point[0], a.pos[2] - s.point[2]) < 1.5) this.ai.suppress(a.id, 0.6);
    }
    for (const t of r.tyres) this.emit('tyreShot', { vehicleId: t.vehicleId, wheel: t.wheel, shooter: r.shooter });
    // rounds into the engine block: vehicles' damage model (steam, then a dead engine) reads these
    for (const s of r.surfaces) if (s.id.endsWith(':engine')) this.emit('notice', { kind: 'engineHit', vehicleId: s.id.slice(0, -':engine'.length), damage: r.shot.damage, shooter: r.shooter, point: s.point });
    void shooter;
  }

  private applyDamage(id: string, d: { amount: number; region?: string; source?: string; type: DamageType; bleed?: number; power?: number; /** bare hands: he is out cold, not dead */ fists?: boolean }) {
    // whom the step says to protect goes down in a quarter of a minute, not in four seconds: he has to have the time to come between (M28: two movers had Mrs. Pruitt down before the first was out)
    if (this.combatObj?.o.protect === id && this.cast.has(id) && d.source !== this.player?.id) d = { ...d, amount: d.amount * WARD_HURT };
    // and whom he protects never dies (oversight, 30 Dec): she goes down hurt, and that loses the fight
    if (this.combatObj?.o.protect === id && this.cast.has(id)) { const h = this.healthSys.state(id); if (h && !h.dead && h.hp - d.amount < 1) { if (this.wardDown !== id) { this.wardDown = id; this.emit('essentialDown', { id, by: d.source ?? null }); } return null; } }
    { const ag = this.ai.agents.get(id); if (ag && ag.holdUp) ag.holdUp = false; }
    if (this.childPeds.has(id) || (id === this.player?.id && (this.unseen || (this.time < this.fairUntil && d.source && this.ai.agents.has(d.source))))) return null;
    // a story fight, and somebody of the scene stands in it (Yiannis between his coats, M14): the other side's stray shots do not kill him, before the
    // player has even turned round. The player's own do
    if (this.cast.has(id) && this.combatObj && !this.combatObj.done && this.combatObj.o.mode !== 'defend' && d.source && this.combatObj.ids.includes(d.source)) return null;
    const before = this.healthSys.state(id);
    if (!before || before.dead) return null;
    if (id === this.ringOpponent && before.hp - d.amount * 1.5 <= 0) d = { ...d, amount: Math.max(0, (before.hp - 5) / 1.5) }; // never lethal in the ring
    const agent = this.ai.agents.get(id);
    // the incapacitated tier (oversight 2026-12-02): about half the gang's would-be-lethal body hits put them down,
    // wounded, instead of dead; never a head shot, never a hit big enough to kill twice over, never twice
    const canDown = !!agent && agent.alive && !agent.wounded && agent.faction !== 'police' && d.type === 'bullet' && d.region !== 'head'
      && d.amount < before.maxHp * 0.9 && this.rng.chance(Gameplay.DOWNED.chance);
    // somebody of the story in a fight (Lonnie, Brannock) has scenes to come, and content fails the job if he dies: a blade or a blow puts him out, alive, and he does
    // not bleed to death on the sidewalk while the job goes on (M8: a homicide on the radio, and it was Lonnie). A bullet in the head is the player's own doing
    const named = !!agent && agent.alive && id.startsWith('char.');
    const res = this.healthSys.damage(id, { ...d, region: d.region as Region | undefined, ...(named ? { bleed: 0 } : {}), ...(canDown || named || (d.fists && (agent?.alive || (!agent && !!this.simLike?.knockOut && this.actors.get(id)?.kind === 'ped'))) ? { downAt: Gameplay.DOWNED.hp } : {}) });
    if (named) { const h = this.healthSys.state(id); if (h) h.bleeds = []; }
    if (res.downed && agent) { if (d.fists || named) { this.ai.knockOut(agent.id); this.emit('notice', { kind: 'knockedOut', id: agent.id }); } else this.putDown(agent); }
    const src = d.source ? this.actors.get(d.source) : null;
    const sp = src?.pos();
    // a passer-by whom fists put down is out cold for half a minute, not dead (four punches were a killing, and the whole precinct came with roadblocks)
    if (res.downed && !agent && d.fists) { const q = this.actors.get(id)!.pos(); this.port.command(id, { type: 'knockOut', seconds: this.rng.range(25, 40), fromX: sp?.[0] ?? q[0], fromZ: sp?.[2] ?? q[2] }); }
    this.ai.onDamaged(id, res.dealt, before.maxHp, sp ? [sp[0], sp[2]] : null, d.source ?? null);
    // cops shot at by the player become combatants
    const u = this.policeSys.units.get(id);
    if (u && d.source === this.player?.id && u.state !== 'combat' && !res.killed) this.copEngage(u.id);
    return res;
  }

  /** wounded: down on the pavement, gun dropped, bleeding out over 60–120 s unless spared */
  static DOWNED = { chance: 0.5, hp: 12, bleedOut: [60, 120] as [number, number], spareR: 2.5 } as const;
  private putDown(a: Agent) {
    a.wounded = true; a.firing = false; a.downedAt = this.time; a.state = 'down'; a.stance = 'down';
    this.cover.release(a.id); a.cover = null;
    const hs = this.healthSys.state(a.id);
    if (hs) { const secs = this.rng.range(Gameplay.DOWNED.bleedOut[0], Gameplay.DOWNED.bleedOut[1]); hs.bleeds = [{ rate: hs.hp / secs, age: 0, minor: false }]; }
    const p = a.pos;
    this.emit('notice', { kind: 'downed', id: a.id, at: [p[0], p[1], p[2]] });
  }
  /** Leave a downed man be: he stops bleeding out (someone calls it in), keeps his hands up and is out of the fight. */
  spare(id: string) {
    const a = this.ai.agents.get(id); if (!a || !a.wounded || !a.alive || a.spared) return false;
    a.spared = true; a.state = 'surrender';
    const hs = this.healthSys.state(id); if (hs) hs.bleeds = [];
    this.simLike?.dispatch?.('ambulance', a.pos[0], a.pos[2]);
    this.emit('notice', { kind: 'spared', id });
    return true;
  }
  private damageProp(id: string, amount: number, cause: 'bullet' | 'melee' | 'impact', by: string | null) {
    this.props.damage(id, amount, cause, by);
  }

  // ------------------------------------------------------------------ wiring
  private wire() {
    this.healthSys.on('died', (e) => {
      const a = this.actors.get(e.id);
      if (e.id === this.player?.id) {
        const p = this.player.position();
        this.cover.release(e.id); this.pc.cover = null; this.aimer.release();
        this.outcomes.wasted(this.player.lead, [p[0], p[2]], e.source, this.player.id);
        return;
      }
      this.ai.onDied(e.id);
      const u = this.policeSys.units.get(e.id); if (u) u.state = 'down';
      if (a && a.kind !== 'cop' && !u) { const q = a.pos(); this.bodies.add(e.id, q[0], q[2], e.source ?? null, this.time, this.bodyDelay(q[0], q[2])); }
      if (a?.kind === 'cop' || u) {
        const at = a?.pos() ?? [u!.x, 0, u!.z];
        this.emit('copKilled', { id: e.id, by: e.source, at, precinct: u?.precinct ?? null });
        // a downed officer is always found: his radio goes quiet. Unwitnessed, the report has no description.
        if (e.source) this.pendingDiscoveries.push({ at: this.time + RADIO_SILENCE, perp: e.source, where: [at[0], at[2]] });
      }
      if (this.essential.has(e.id)) this.emit('essentialKilled', { id: e.id, by: e.source, reason: `${e.id} was killed` });
      if (a?.kind === 'ped') this.port.command(e.id, { type: 'anim', name: 'die' });
      this.melee.remove(e.id);
    });
    this.healthSys.on('injured', (e) => this.emit('notice', { kind: 'injured', ...e }));
    // in a story fight the blows find those who fight: the movers' swings at Teddy killed Mr. Hollis, who stood in his door beside them ('Walter is dead'). Whom the job says to protect can still be hurt
    this.melee.spares = (a, t) => { const C = this.combatObj; return !!C && this.cast.has(t) && !C.ids.includes(t) && (a === this.player?.id || C.o.protect !== t); };
    this.melee.on('hit', (h) => {
      const t = this.actors.get(h.target);
      const pupil = h.attacker === this.player?.id ? this.ai.agents.get(h.target) : undefined, pf = pupil?.lesson ? this.melee.fighters.get(h.target)?.state : undefined, lesson = pupil?.lesson?.blow(h.kind === 'heavy' || h.kind === 'kick' || h.counter, h.blocked, pf === 'windup' || pf === 'active');
      // a blow on a gunman who has you held up rocks him: the tutorial's 'stagger, then a heavy knocks the gun out'
      // (first-hour bot: a light hit only broke the hold-up, and he put three rounds into Teddy at arm's length)
      const heldUp = !!this.ai.agents.get(h.target)?.holdUp; // read before the damage clears it
      const lv = h.target === this.player?.id && this.ai.agents.has(h.attacker) ? this.ai.agents.get(h.attacker)!.level ?? 'normal' : undefined;
      const w0 = h.attacker === this.player?.id ? this.pc.weapon : this.ai.agents.get(h.attacker)?.melee ?? 'weapon.fists', bare = (typeof w0 === 'string' ? w0 : w0.id) === 'weapon.fists', foe = h.attacker === this.player?.id ? this.ai.agents.get(h.target) : undefined;
      const res = this.applyDamage(h.target, { amount: h.damage * (lv && this.ai.agents.get(h.attacker)?.lesson?.patient ? LESSON_HURT : 1) * (lv ? FIGHT[lv].damage * (bare ? FIGHT[lv].fists : (typeof w0 === 'string' ? this.reg.weapon(w0) : w0).family === 'blade' ? BLADE : 1) : 1) * (bare && foe && foe.faction !== 'police' ? FIGHT[foe.level ?? 'normal'].fists : 1), region: h.region, source: h.attacker, type: 'melee', bleed: h.bleed, fists: bare, ...(lesson && pupil ? { amount: lesson.out ? 999 : lesson.share * (this.healthSys.state(h.target)?.maxHp ?? 100), region: 'torso' as Region, bleed: 0, fists: true } : {}) });
      if (lesson?.turned && !lesson.out && pupil?.gun) this.disarm(pupil, h.push);
      { const ag = this.ai.agents.get(h.target), tf = this.melee.fighters.get(h.target); if (heldUp && ag?.gun && tf && h.attacker === this.player?.id && !h.blocked && tf.state !== 'down') this.melee.stagger(tf, HOLDUP_STAGGER); }
      this.emit('hit', { target: h.target, region: h.region, damage: res?.dealt ?? 0, melee: h.kind, blocked: h.blocked, counter: h.counter, shooter: h.attacker, from: this.actors.get(h.attacker)?.pos() ?? null, killed: res?.killed,
        // the blow's direction (the push it gives) and whether it's heavy (a heavy, a kick, or a counter) for characters' hit()
        dir: meleeDir(h.push, this.actors.get(h.attacker)?.pos(), this.actors.get(h.target)?.pos()), heavy: h.kind === 'heavy' || h.kind === 'kick' || h.counter });
      this.emit('melee', { ...h, attack: h.kind, kind: 'hit' });
      { const ag = this.ai.agents.get(h.target); if (ag) { ag.holdUp = false; if (h.attacker === this.player?.id && !h.blocked && ag.alive && ag.gun && (h.kind === 'heavy' || h.counter) && this.disarm(ag, h.push)) this.teach.did('disarm'); } }
      // blows he takes with his hands down: the guard is asked for after the second
      if (h.target === this.player?.id && !this.gunState()) { if (h.blocked) this.teach.did('guard'); else if (++this.blowsTaken >= 2) this.teach.need('guard'); }
      // the player's blows: the first landed is melee learnt; the second asks for a heavy; a heavy is heavy learnt
      if (h.attacker === this.player?.id && !h.blocked) { this.teach.did('melee'); if (h.kind === 'heavy') this.teach.did('heavy'); else if (++this.playerHits >= 2) this.teach.need('heavy'); }
      // he shoved first (sim's last straw): hitting back inside the window is the brawl he asked for, not an assault
      if (h.attacker === this.player?.id && t?.kind === 'ped') { const n = Number(String(t.id).replace(/^ped:/, '')), c = this.confronts.get(n);
        if (c !== undefined && this.time - c <= Gameplay.CONFRONT.window) { this.confronts.delete(n); this.startBrawl(n, 'shoved'); return; } }
      if (h.attacker === this.player?.id && t && !h.blocked && !this.sanctioned) {
        const armed = this.reg.weapon(this.pc.weapon).class === 'melee' && this.pc.weapon !== 'weapon.fists';
        // blows given back are no business of the police: nobody phones about the man who was attacked (oversight: 'Searching' after a brawl he didn't start)
        const own = t.kind !== 'cop' && !res?.killed && this.begunBy(h.target);
        // an officer who sees him strike a man who has not raised a hand yet is another matter
        if (own && !this.swung.has(h.target) && !this.hitFirst.has(h.target) && this.player && this.policeSys.witnessedByUnit('assault', this.suspect()!, this.player.position())) this.hitFirst.set(h.target, this.time);
        if (!own) { this.hitFirst.set(h.target, this.time); this.crime(t.kind === 'cop' ? 'assault_officer' : res?.killed ? 'homicide' : armed ? 'assault_weapon' : 'assault', { victim: t.id, ...(this.simLike?.street && t.kind === 'ped' && !res?.killed ? { memory: null } : {}) }); }
        if (t.kind === 'ped' && !this.simLike?.street) this.port.command(t.id, { type: 'flee', fromX: this.player!.position()[0], fromZ: this.player!.position()[2] });
      }
    });
    // he strikes at the air in front of a gun: whoever holds it will not look on for long
    this.melee.on('whiff', (e: { id: string }) => { if (e.id !== this.player?.id) return; const p = this.player!.position(); for (const a of this.ai.agents.values()) if (a.holdUp && a.patience !== undefined && Math.hypot(a.pos[0] - p[0], a.pos[2] - p[2]) < 7) a.patience -= PATIENCE_MISS; });
    this.melee.on('windup', (e: { id: string }) => { const a = this.ai.agents.get(e.id); if (!a || a.faction === 'police' || this.time - (this.hitFirst.get(e.id) ?? -Infinity) < Gameplay.BRAWL.seconds) return; for (const [k, t] of this.swung) if (this.time - t > 120) this.swung.delete(k); this.swung.set(e.id, this.time); });
    for (const k of ['windup', 'parried', 'guardBroken', 'stagger', 'knockdown', 'dodge', 'grab', 'release', 'whiff'] as const) this.melee.on(k, (e: any) => this.emit('melee', { ...e, attack: e.kind, kind: k }));
    this.melee.on('slam', (e) => { if (this.props.get(e.surface)) this.damageProp(e.surface, e.damage * 2, 'melee', e.attacker); this.emit('melee', { kind: 'slam', ...e }); });
    this.melee.on('weaponBroken', (e) => { if (e.id === this.player?.id) { const item = this.reg.itemForWeapon(e.weapon); if (item) this.inv.take(this.player.lead, item.id); this.equip('weapon.fists'); } this.emit('melee', { kind: 'weaponBroken', ...e }); });
    this.ai.on('fire', (e) => {
      { const me = this.player?.position(); if (me && Math.hypot(e.origin[0] - me[0], e.origin[2] - me[2]) < 45) this.shotAt = this.time; }
      const rays = e.gun.fire({ origin: e.origin, dir: e.dir, aiming: true, moveFrac: 0, mods: NEUTRAL_MODS, rng: this.rng });
      for (const r of rays) this.pendingShots.push({ shooter: e.id, ray: r });
      this.emit('shot', { shooter: e.id, weapon: e.gun.def.id, origin: e.origin, dir: e.dir, player: false });
    });
    this.ai.on('bark', (e) => this.emit('bark', e));
    this.ai.on('lessonSwing', () => this.teach.need('guard'));
    this.ai.on('surrendered', (e) => this.emit('notice', { kind: 'surrendered', id: e.id }));
    this.ai.on('fled', (e) => this.emit('notice', { kind: 'fled', id: e.id }));
    this.props.on('broken', (e) => {
      this.emit('propBroken', e);
      if (e.type === 'call_box' || e.type === 'phone_booth') { this.witnesses.setBroken(e.id, true); this.phones.setBroken(e.id, true); }
      if (e.by === this.player?.id) this.crime(e.type === 'storefront_glass' ? 'vandalism' : 'vandalism', { at: e.at, noise: e.type === 'storefront_glass' ? 60 : e.type === 'hydrant' ? 45 : undefined });
      const b = this.world.get(e.id); if (b && (e.type === 'storefront_glass' || e.type === 'trash_can')) b.enabled = false;
    });
    this.props.on('reset', (e) => { const b = this.world.get(e.id); if (b) b.enabled = true; if (e.type === 'call_box' || e.type === 'phone_booth') { this.witnesses.setBroken(e.id, false); this.phones.setBroken(e.id, false); } });
    this.props.on('geyser', (e) => this.emit('geyser', e));
    for (const k of ['ignited', 'spread', 'out', 'engines'] as const) this.fire.on(k, (e: any) => this.emit('fire', { kind: k, ...e }));
    for (const k of ['bought', 'sold', 'ticket', 'booted', 'towed', 'released'] as const) this.ownership.on(k, (e: any) => this.emit('notice', { kind: `car_${k}`, ...e }));
    this.ownership.on('towed', (e) => { for (const b of this.bodies.openTrunk(e.car)) this.bodyFound(b, e.car); });
    this.props.on('coins', (e) => { if (this.player) { this.inv.addMoney(this.player.lead, e.cents, 'coins'); this.emit('pickup', { kind: 'coins', ...e }); } });
    this.witnesses.on('witnessed', (e) => { this.emit('witness', { kind: 'witnessed', ...e }); this.witnessBark((e as { ped?: string }).ped, 'start'); });
    this.witnesses.on('heading', (e) => { this.emit('witness', { kind: 'heading', ...e }); if (e.to !== 'unit') this.witnessBark(e.ped, 'run'); if (e.to !== 'unit') this.teach.need('witness', { ped: e.ped, to: e.to, box: e.id, x: e.x, z: e.z }); });
    this.witnesses.on('calling', (e) => { this.emit('witness', { kind: 'calling', ...e }); this.witnessBark((e as { ped?: string }).ped, 'called'); });
    this.witnesses.on('silenced', (e) => { this.emit('witness', { kind: 'silenced', ...e }); this.teach.did('witness'); });
    this.witnesses.on('panicked', (e) => this.emit('witness', { kind: 'panicked', ...e }));
    this.policeSys.on('reportFiled', (e) => { if (!e.merged && e.report.perp === this.player?.id) this.reportedCount++; });
    this.policeSys.on('reportFiled', (e) => this.emit('reportFiled', { precinct: e.report.precinct, severity: e.report.heat, description: e.report.description, lastKnown: e.report.lastKnown, via: e.via, merged: e.merged, id: e.report.id }));
    this.policeSys.on('radio', (e) => this.emit('radio', e));
    this.policeSys.on('crewOut', (e) => { for (const id of e.crew) this.registerCop(id); });
    this.policeSys.on('dispatched', (e) => { this.registerCop(e.unit.id); this.emit('police', { kind: 'dispatched', unit: e.unit.id, unitKind: e.unit.kind, report: e.report.id }); });
    for (const k of ['spotted', 'stop', 'pursuit', 'lost', 'bribe', 'roadblock', 'standDown', 'cleared', 'investigate', 'checkInterior'] as const) this.policeSys.on(k, (e: any) => this.emit('police', { kind: k, ...e }));
    this.policeSys.on('engage', (e) => this.copEngage(e.unit));
    this.policeSys.on('arrested', (e) => {
      if (!this.player || e.suspect !== this.player.id) return;
      this.cover.release(e.suspect); this.pc.cover = null; this.pc.surrendered = false; this.aimer.release();
      this.outcomes.arrested(this.player.lead, e.precinct, e.heat, e.kinds);
    });
    this.cars.on('ownerReport', (e) => {
      const c = this.cars.cars.get(e.car); if (!c?.stolenBy) return;
      const perp = c.stolenBy === this.player?.lead ? this.player.id : c.stolenBy;
      this.policeSys.file({ witness: `owner:${e.car}`, perp, kinds: ['theft'], crimeIds: [-1000 - this.crimeSeq++], desc: { clothes: [], vehicle: { id: e.car, vclass: { v: e.vclass, c: 0.95 }, colour: { v: e.colour, c: 0.95 }, plate: { v: e.plate, c: 0.95 } } }, lastKnown: e.at, crimeAt: e.at, via: 'payphone', time: this.time });
      this.emit('police', { kind: 'carReported', car: e.car, plate: e.plate });
    });
    this.cars.on('stolen', (e) => this.emit('notice', { kind: 'stolen', ...e }));
    this.cars.on('driverReacts', (e) => {
      const p = this.player?.position();
      if (e.reaction === 'flee' || e.reaction === 'callbox') this.port.command(e.driver, { type: 'flee', fromX: p?.[0] ?? 0, fromZ: p?.[2] ?? 0 });
      // he swings for his car: a real brawl (the sim hands the ped over), or at least squares up
      if (e.reaction === 'fight') { const n = Number(String(e.driver).replace(/^ped:/, '')); if (!(Number.isFinite(n) && this.startBrawl(n, 'robbed'))) this.simLike?.pedAct?.(n, 'square_up', 1.5); }
      // hands up and out: he watches you go, then reports (the theft report's 30 s)
      if (e.reaction === 'comply') { const n = Number(String(e.driver).replace(/^ped:/, '')); if (Number.isFinite(n)) this.simLike?.pedAct?.(n, 'hands_up', 3); }
      this.emit('notice', { kind: 'driverReacts', ...e });
    });
    this.wireStats(); this.wireDeeds();
    this.session.attach((t, fn) => this.on(t as any, fn), () => this.player?.id ?? null);
    // the time lost passes for the world (reports age, units go back to their beats, shops restock), then the cut
    this.outcomes.on('wasted', (e) => {
      // the street fight that put him down is over: the hospital can be within walkAway of it, and the man stood there swinging as he woke (playtest)
      this.fightsOver(); this.passTime(e.hoursLost, 'hospital'); this.emit('wasted', { ...e, checkpoint: !!this.checkpointSave, debtTotal: this.outcomes.debt.get(e.lead) ?? 0 }); });
    this.outcomes.on('arrested', (e) => { this.fightsOver(); this.equip('weapon.fists'); this.emit('arrested', e); });
    this.outcomes.on('released', (e) => { if (e.how === 'desk' && this.player) this.policeSys.clearOnFile(this.player.id, e.precinct, 'desk'); this.passTime(e.hoursLost, 'custody'); this.emit('released', e); });
    this.outcomes.on('debtPaid', (e) => this.emit('notice', { kind: 'debtPaid', ...e }));
    this.outcomes.on('deskRefused', (e) => this.emit('notice', { kind: 'deskRefused', ...e }));
    this.outcomes.hoursToMorning = () => this.clock.until(7) / 60;
    // the hospital's collector: half of what comes in (not your own savings) until the bill is settled
    this.inv.on('money', (e) => { if (e.delta > 0 && e.reason !== 'withdraw' && e.reason !== 'property returned' && this.outcomes.debt.get(e.lead)) this.outcomes.garnish(e.lead, e.delta); });
    this.outcomes.on('propertyReturned', (e) => this.emit('notice', { kind: 'propertyReturned', ...e }));
    this.inv.on('money', (e) => this.emit('money', e));
    // a change of clothes or hat: the description on file no longer fits
    this.wardrobe.on('wear', (e) => { if (this.player && e.lead === this.player.lead) this.policeSys.clearOnFile(this.player.id); this.emit('wear', e); });
    for (const k of ['onFile', 'recognised', 'fileCleared'] as const) this.policeSys.on(k, (e: any) => this.emit('police', { kind: k, ...e }));
    this.phones.on('ring', (e) => this.emit('ring', e));
    for (const k of ['answered', 'placed', 'message', 'ringStop'] as const) this.phones.on(k, (e: any) => this.emit('call', { kind: k, ...e }));
  }

  private wireStats() {
    this.bus.on('crimeWitnessed', () => { this.witnessedCount++; });
    const L = () => this.player?.lead ?? '';
    const me = () => this.player?.id;
    this.bus.on('shot', (e) => { if (e.player && !e.jammed) this.stats.add(L(), 'shotsFired'); });
    this.bus.on('hit', (e) => { if (e.shooter !== me()) return; if (e.melee) this.stats.add(L(), 'meleeHits'); else { this.stats.add(L(), 'shotsHit'); if (e.region === 'head') this.stats.add(L(), 'headshots'); } if (e.killed) this.stats.add(L(), 'kills'); });
    this.bus.on('copKilled', (e) => { if (e.by === me()) this.stats.add(L(), 'copsKilled'); });
    this.bus.on('melee', (e) => { if (e.kind === 'parried' && e.defender === me()) this.stats.add(L(), 'parries'); if (e.kind === 'takedown' && !e.lethal) this.stats.add(L(), 'knockouts'); });
    this.bus.on('wasted', (e) => { this.stats.add(e.lead, 'timesWasted'); this.stats.add(e.lead, 'hospitalCents', e.paid); });
    this.bus.on('arrested', (e) => this.stats.add(e.lead, 'timesArrested'));
    this.bus.on('police', (e) => { if (e.kind === 'bribe') { if (e.result === 'accepted') { this.stats.add(L(), 'bribesPaid'); this.stats.add(L(), 'bribeCents', e.cents); } else this.stats.add(L(), 'bribesRefused'); } if (e.kind === 'lost') this.stats.add(L(), 'chasesEscaped'); });
    this.bus.on('witness', (e) => { if (e.kind === 'silenced') this.stats.add(L(), 'witnessesSilenced'); });
    this.bus.on('reportFiled', (e) => { if (!e.merged) this.stats.add(L(), 'reportsAgainst'); });
    this.bus.on('notice', (e) => { if (e.kind === 'stolen') this.stats.add(L(), 'carsStolen'); if (e.kind === 'car_bought') this.stats.add(e.lead, 'carsBought'); });
    this.bus.on('propBroken', (e) => { if (e.by === me()) { this.stats.add(L(), 'propsBroken'); if (e.type === 'hydrant') this.stats.add(L(), 'hydrantsOpened'); } });
    this.bus.on('fire', (e) => { if (e.kind === 'ignited' && e.fire.by === me() && e.fire.source === 'molotov') this.stats.add(L(), 'firesStarted'); });
    this.bus.on('money', (e) => this.stats.add(e.lead, e.delta > 0 ? 'moneyEarned' : 'moneySpent', Math.abs(e.delta)));
    this.bus.on('call', (e) => { if (e.kind === 'placed') this.stats.add(e.lead, 'phoneCalls'); });
    this.shops.on('outfitBought', (e) => this.stats.add(e.lead, 'outfitsBought'));
    this.shops.on('bought', (e) => this.emitReceipt(e.shop, [{ name: this.reg.items.get(e.item)?.name ?? e.item, qty: e.qty, cents: e.cents }]));
    this.clock.on('timeAdvanced', (e) => { if (e.how === 'sleep' && this.player) this.stats.add(this.player.lead, 'nightsSlept'); if (e.how === 'live' && e.toDay > e.fromDay) this.shops.restock(); });
  }

  /**
   * The beat cops one sees in the street are the sim's people, and until 25 December that is all they were: one stood a meter from a blow and walked on (playtest B26).
   * Near a crime, and near him while he is wanted, they are police like any other: they see, know the description and act. Twenty quiet seconds later they are back on
   * their beat.
   */
  private enlist(at: V3, r = 45) {
    const sim = this.simLike; if (!sim?.spawnPolice) return; const have = new Set([...this.policeSys.units.values()].map((u) => u.ped));
    for (const p of sim.peds) { if (!BEAT_COP.test(p.archetype) || Math.hypot(p.x - at[0], p.z - at[2]) > r || p.state === 'dead' || p.state === 'external') continue; const id = `ped:${p.id}`; if (have.has(id) || sim.police?.some((q) => q.agentId === p.id && q.mode !== 'idle')) continue;
      const u = this.policeSys.addUnit('foot', this.policeSys.precinctAt(p.x, p.z).id, p.x, p.z); u.ped = id; u.yaw = p.yaw; this.registerCop(u.id); }
  }
  private enlistT = 0;
  private beatCops(dt: number) {
    if (!this.player || (this.enlistT -= dt) > 0) return; this.enlistT = 1; if (this.policeSys.reportFor(this.player.id)) this.enlist(this.player.position(), 60);
    for (const u of [...this.policeSys.units.values()]) if (u.ped && u.state === 'post' && u.report === null && u.t > 20 && !this.policeSys.reportFor(this.player.id)) this.policeSys.units.delete(u.id);
  }
  /** Cop units become physical: health, melee body and hit capsules. */
  registerCop(id: string) {
    if (this.actors.has(id)) return;
    const u = this.policeSys.units.get(id); if (!u) return;
    this.healthSys.register(id, { maxHp: 110 });
    const P = this.policeSys;
    this.actors.set(id, { id, kind: 'cop', team: 'police', pos: () => { const v = P.units.get(id); return v ? [v.x, this.world.ground(v.x, v.z), v.z] : [0, -100, 0]; }, yaw: () => P.units.get(id)?.yaw ?? 0, stance: () => 'stand', vehicleId: u.kind.endsWith('car') ? id : undefined });
    this.melee.add(id, { pos: [u.x, 0, u.z], yaw: u.yaw, weapon: this.reg.weapon('weapon.nightstick'), profile: { damage: 1, speed: 1, parryWindow: 0.12, dodgeIframes: 0.15, npc: true }, team: 'police' });
  }
  private copEngage(id: string) {
    const u = this.policeSys.units.get(id); if (!u || this.ai.agents.has(id)) return;
    this.registerCop(id);
    u.state = 'combat';
    const a = this.ai.spawn({ id, faction: 'police', squad: `pct:${u.precinct}`, pos: [u.x, this.world.ground(u.x, u.z), u.z], yaw: u.yaw, gun: this.reg.weapon('weapon.service'), melee: this.reg.weapon('weapon.nightstick'), ammo: 18 });
    if (this.player) this.ai.alert(id, [this.player.position()[0], this.player.position()[2]], this.player.id);
    // actor position now follows the AI body
    const act = this.actors.get(id); if (act) { act.pos = () => a.pos; act.yaw = () => a.yaw; }
  }

  registerPolice(kind: UnitKind, pct: string, x: number, z: number, o?: { corrupt?: number; investigator?: boolean }) {
    const u = this.policeSys.addUnit(kind, pct, x, z, o);
    this.registerCop(u.id);
    return u;
  }

  /**
   * The city's police on foot before anything happens (engine audit: until now only the test scene placed any, so no
   * street cop could witness or stop anyone): fixed posts at the four big squares and walking beats along the
   * avenues. `resolve` is the engine's street-name resolver (narrative's corner strings); points it can't place are
   * skipped. Gameplay owns the density: BEAT_POSTS. Returns what it registered.
   */
  registerBeatPosts(resolve: (corner: string) => { x: number; z: number } | null | undefined) {
    const at = (alts: readonly string[]) => { for (const a of alts) { const p = resolve(a); if (p && Number.isFinite(p.x)) return [p.x, p.z] as [number, number]; } return null; };
    const out: { name: string; unit: string; beat: number }[] = [];
    for (const b of BEAT_POSTS) {
      const pts = b.points.map(at).filter((x): x is [number, number] => !!x);
      if (!pts.length) continue;
      const [x, z] = pts[0], pct = this.policeSys.precinctAt(x, z).id;
      const u = this.policeSys.addUnit('foot', pct, x, z, { beat: pts.length >= 2 ? pts : undefined });
      this.registerCop(u.id);
      out.push({ name: b.name, unit: u.id, beat: pts.length });
    }
    return out;
  }

  // ------------------------------------------------------------------ queries for UI, scene and engine
  currentGun(): Gun | null {
    const w = this.reg.weapon(this.pc.weapon);
    if (w.class === 'melee' || !this.player) return null;
    let g = this.guns.get(w.id);
    if (!g) { g = new Gun(w, this.inv.ensure(this.player.lead).loaded.get(w.id) ?? 0); this.guns.set(w.id, g); }
    return g;
  }
  meleeWeapon(): WeaponDef { const w = this.reg.weapon(this.pc.weapon); return w.class === 'melee' ? w : this.reg.weapon('weapon.fists'); }
  mods(): ShooterMods {
    if (!this.player) return NEUTRAL_MODS;
    const p = this.reg.lead(this.player.lead), fam = this.reg.weapon(this.pc.weapon).family;
    const t = TIERS[(this.gunState() ?? DEFAULT_GUN).tier], sk = skillFx(this.inv.ensure(this.player.lead).skills);
    return { aimMul: (p.aim[fam] ?? p.aim.default) * t.spread * sk.aimMul, recoilMul: p.recoilControl * t.recoil, reloadMul: p.reloadSpeed * t.reload, swayDeg: 0 };
  }
  profileOf(lead: string, npc: boolean): FighterProfile { const m = this.reg.lead(lead).melee; return { damage: m.damage, speed: m.speed, parryWindow: m.parryWindow, dodgeIframes: m.dodgeIframes, npc }; }
  private syncPlayerFighter() {
    if (!this.player) return; const f = this.melee.fighters.get(this.player.id); if (!f) return;
    f.pos = this.player.position();
    // mid-swing with an assist target: keep facing him until the blow resolves (melee assist); otherwise the camera's aim
    const t = this.meleeAssist && f.attack ? this.melee.fighters.get(this.meleeAssist) : null;
    if (t && t.state !== 'down') f.yaw = Math.atan2(-(t.pos[0] - f.pos[0]), -(t.pos[2] - f.pos[2]));
    else { this.meleeAssist = null; f.yaw = yawOf(this.player.aim().dir); }
  }
  private playerStance(): 'stand' | 'crouch' | 'down' { const c = this.pc.cover; return (c && !this.pc.peek && c.height === 'low') || (this.pc.crouch && !this.pc.aiming) ? 'crouch' : 'stand'; }
  /** Footstep noise radius (m): sneaking 2, walking 6, running 12, sprinting 20, × stealth skill; gunfire is separate. */
  footstepNoise() {
    if (!this.player) return 0;
    const sp = this.pc.speed, sk = skillFx(this.inv.ensure(this.player.lead).skills).sneakNoise;
    const base = sp < 0.2 ? 0 : this.pc.crouch ? 2 : this.pc.sprinting ? 20 : sp > 2.5 ? 12 : 6;
    return base * sk;
  }
  /** Open a hydrant the 1974 way: a wrench or a length of pipe on the nut (any blunt melee weapon). Vandalism if seen. */
  openHydrant(): string | null {
    if (!this.player || this.reg.weapon(this.pc.weapon).family !== 'blunt') return null;
    const p = this.player.position();
    for (const pr of this.props.list.values()) {
      if (pr.type !== 'hydrant' || this.props.isBroken(pr.id) || Math.hypot(pr.x - p[0], pr.z - p[2]) > 1.6) continue;
      this.props.damage(pr.id, 9999, 'melee', this.player.id);
      return pr.id;
    }
    return null;
  }
  /** Throw a firebomb at a point (lock-on target or aim point). Arson: a witnessed crime, and the fire spreads. */
  throwMolotov(at: V3) {
    if (!this.player || !this.inv.take(this.player.lead, 'item.molotov')) return null;
    const p = this.player.position();
    if (Math.hypot(at[0] - p[0], at[2] - p[2]) > 22) { const d = norm([at[0] - p[0], 0, at[2] - p[2]]); at = [p[0] + d[0] * 22, at[1], p[2] + d[2] * 22]; }
    const f = this.fire.start(at[0], at[2], 'molotov', this.player.id);
    this.crime('arson', { noise: 35 });
    return f;
  }
  private updateFire(dt: number) {
    this.fire.update(dt);
    if ((this.fireTick += dt) < 0.5 || !this.fire.fires.size) return;
    this.fireTick = 0;
    for (const a of this.actors.values()) { const q = a.pos(); const f = this.fire.at(q[0], q[2]); if (f) this.applyDamage(a.id, { amount: 4, type: 'fire', source: f.by ?? undefined }); }
    for (const [id, m] of this.fire.fuel) if (m.burning && this.props.get(id)) this.damageProp(id, 999, 'impact', null);
  }
  /** Drunk: 0..1 for the engine's camera sway and control wobble (modest, short). */
  intox() { return this.player ? this.inv.ensure(this.player.lead).intox : 0; }
  /** Barber: a shave or a new look changes what witnesses remember about the face. */
  groom(style: string) {
    if (!this.player || !(style in BARBER) || !this.inv.spend(this.player.lead, BARBER[style], 'barber')) return false;
    this.inv.ensure(this.player.lead).grooming = style; return true;
  }
  /** Boxing gym: an hour's session (a buck) builds strength or wind; time passes. */
  train(kind: 'strength' | 'stamina', hours = 1) {
    if (!this.player || !this.inv.spend(this.player.lead, GYM_SESSION * hours, 'gym')) return false;
    const li = this.inv.ensure(this.player.lead);
    learn(li.skills, kind === 'strength' ? 'meleeHit' : 'sprintSecond', kind === 'strength' ? 12 * hours : 900 * hours);
    if (kind === 'stamina') li.stamina.base = li.stamina.max = Math.max(li.stamina.base, 60 + 0.8 * li.skills.stamina);
    this.passTime(hours, 'wait');
    return true;
  }
  /** An amateur bout: a sanctioned fight (no crime), fists only, a purse for the winner. */
  /** the gym pays one purse a day per lead (sparring after that is for the skill) */
  private boutPaidDay = new Map<string, number>();
  bout(opponent = 'boxer'): string | null {
    if (!this.player) return null;
    const p = this.player.position();
    this.sanctioned = true;
    this.equip('weapon.fists');
    const a = this.spawnCombatant({ id: opponent, faction: 'hood', squad: 'ring', pos: [p[0], p[1], p[2] - 3], yaw: 0, weapon: null, melee: 'weapon.fists', hp: 90 });
    if (!a) return null;
    this.ai.alert(opponent, [p[0], p[2]], this.player.id);
    this.ringOpponent = opponent;
    const off = this.healthSys.on('damaged', (e) => {
      if (e.id !== opponent) return;
      if (e.hp < 15) { this.sanctioned = false; this.ringOpponent = null; this.ai.knockOut(opponent); const day = this.clock.clock.day; const paid = this.player && this.boutPaidDay.get(this.player.lead) !== day; if (this.player && paid) { this.boutPaidDay.set(this.player.lead, day); this.inv.addMoney(this.player.lead, BOUT_PURSE, 'purse'); } this.emit('notice', { kind: 'boutWon', purse: BOUT_PURSE }); off(); }
    });
    return opponent;
  }
  sanctioned = false;
  /** the ring: an amateur bout ends in a knockout, never a death */
  private ringOpponent: string | null = null;
  /** The men of a fight who are on their feet near the player: the engine does not let him walk through them. Not those down, crawling or held. */
  inTheWay(): { x: number; z: number }[] {
    const out: { x: number; z: number }[] = []; if (!this.player) return out; const p = this.actors.get(this.player.id)?.pos(); if (!p) return out;
    for (const a of this.ai.agents.values()) {
      if (!a.alive || a.knockedOut || a.wounded || a.faction === 'muscle' || Math.abs(a.pos[0] - p[0]) > 3 || Math.abs(a.pos[2] - p[2]) > 3 || Math.abs(a.pos[1] - p[1]) > 1.2) continue;
      const s = this.melee.fighters.get(a.id)?.state; if (s === 'down' || s === 'grappled') continue;
      out.push({ x: a.pos[0], z: a.pos[2] });
    }
    return out;
  }

  /** Takedown from behind on an unaware enemy within 1.4 m: a blade kills, anything else knocks out. */
  takedown(): { id: string; lethal: boolean } | null {
    if (!this.player) return null;
    const p = this.player.position();
    for (const a of this.ai.agents.values()) {
      if (!this.ai.unaware(a.id) || Math.hypot(a.pos[0] - p[0], a.pos[2] - p[2]) > 1.4) continue;
      const behind = Math.abs(wrapAngle(Math.atan2(-(p[0] - a.pos[0]), -(p[2] - a.pos[2])) - a.yaw)) > Math.PI * 0.55;
      if (!behind) continue;
      const lethal = this.reg.weapon(this.pc.weapon).family === 'blade';
      if (lethal) this.applyDamage(a.id, { amount: 999, region: 'torso', type: 'melee', source: this.player.id });
      else this.ai.knockOut(a.id);
      learn(this.inv.ensure(this.player.lead).skills, 'unseenTakedown');
      this.crime(lethal ? 'homicide' : 'assault', { victim: a.id, noise: 4 });
      this.emit('melee', { kind: 'takedown', id: a.id, lethal });
      // in a stealth section: his eyes close, and anyone else who sees it spots you on the spot ("quietly remove")
      if (this.stealth.active) { for (const w of [...this.stealth.watchers.values()]) if (w.actor === a.id) this.stealth.watchers.delete(w.id); this.stealth.loudAct([a.pos[0], a.pos[2]], (fx, fz, tx, tz) => this.stealthLos(fx, fz, tx, tz), 'takedown'); }
      return { id: a.id, lethal };
    }
    return null;
  }
  /** Movement multiplier for the engine's controller (limp, crouch in cover). */
  moveMul() { if (!this.player) return 1; const e = this.healthSys.effects(this.player.id); return e.speedMul * this.reg.lead(this.player.lead).sprint; }
  canSprint() { if (!this.player) return true; const st = this.inv.ensure(this.player.lead).stamina; return this.healthSys.effects(this.player.id).canSprint && (this.pc.unlimitedSprint || !st.exhausted); }
  stamina() { if (!this.player) return null; const st = this.inv.ensure(this.player.lead).stamina; return { value: st.value, max: st.max, exhausted: st.exhausted }; }

  appearance(): Appearance {
    const p = this.player!;
    const prof = this.reg.lead(p.lead);
    const armed = this.reg.weapon(this.pc.weapon).class !== 'melee' && (this.pc.aiming || this.pc.firing);
    return { subject: prof.description, sex: prof.sex, build: prof.build, look: this.wardrobe.look(p.lead), vehicle: vehicleLook(this.liveVehicle(), this.pc.vehicle ? this.cars.cars.get(this.pc.vehicle.id)?.plateGen ?? this.inv.ensure(p.lead).plates : 0), armed };
  }
  /**
   * The chase for the UI (minimap and HUD, no stars): phase, tier in 1974 words, the last-known ghost, the search
   * circle, every unit's sight cone, roadblocks with sawhorse and cruiser positions, and the projected cooling time.
   * Changes at 4 Hz; poll it, or on the 'police' events.
   */
  searchView() { const p = this.player; return this.policeSys.searchView(p?.id ?? 'player', this.suspect() ?? undefined); }
  /** the public room he is in, with its door (engine) */
  publicRoom: PublicRoom | null = null;
  /** its floor, for the officers who come in (built a few squares a frame while one is on his way to the door; kept until he is in another room) */
  private roomFloor: { key: string; floor: RoomFloor } | null = null;
  private growFloor() { const R = this.publicRoom, wanted = R && [...this.policeSys.units.values()].some((u) => u.inside?.key === R.key); if (!R || !wanted || !this.player) return;
    if (this.roomFloor?.key !== R.key) { const id = this.player.id, L = Math.hypot(R.in[0] - R.door[0], R.in[1] - R.door[1]) || 1; this.roomFloor = { key: R.key, floor: new RoomFloor((o, d, max) => this.world.ray(o, d, max, id), [R.in[0], R.y, R.in[1]], [(R.in[0] - R.door[0]) / L, (R.in[1] - R.door[1]) / L]) }; } this.roomFloor.floor.grow(30); }
  suspect(): SuspectCtx | null {
    const p = this.player; if (!p) return null;
    const h = this.healthSys.state(p.id);
    return {
      id: p.id, pos: p.position(), appearance: this.appearance(), speed: this.pc.speed, weaponDrawn: this.reg.weapon(this.pc.weapon).class !== 'melee' && (this.pc.aiming || this.pc.weapon !== 'weapon.fists'), /* in his hand; a holstered gun that merely shows is a weapon_seen for witnesses, not a drawn gun for every cop in sight (first-hour bot: a new game started wanted) */ oddLook: this.concealment()?.heatLook ?? false, crowd: this.playerCrowd(), indoorsPublic: this.pc.indoorsPublic, room: this.pc.indoorsPublic ? this.publicRoom : null, hiding: this.pc.hiding,
      bleeding: !!h && h.bleeds.length > 0, indoors: this.pc.indoors, subway: this.pc.subway, alley: this.pc.alley, inVehicle: !!this.pc.vehicle, low: this.pc.crouch, car: this.pc.vehicle?.id, carYaw: this.pc.vehicleYaw, surrendered: this.pc.surrendered,
    };
  }
  /** Crowd cover at a point: pedestrians within 6 m (4+ = a crowd) × the lead's blend. */
  /** The player's crowd cover, refreshed at 4 Hz (24 µs a scan with 400 peds; crowds don't change per frame). */
  private crowdCache = { at: -1, v: 0 };
  private playerCrowd() {
    if (!this.player) return 0;
    if (this.time - this.crowdCache.at >= 0.25 || this.crowdCache.at < 0) { this.crowdCache.v = this.crowdAt(this.player.position()); this.crowdCache.at = this.time; }
    return this.crowdCache.v;
  }
  /** Living peds closer than r metres. */
  private pedsWithin(x: number, z: number, r: number) {
    if (this.port.countNear) return this.port.countNear(x, z, r);
    let n = 0; for (const q of this.port.peds()) if (q.alive && Math.hypot(q.x - x, q.z - z) < r) n++;
    return n;
  }
  crowdAt(pos: V3) {
    if (!this.player) return 0;
    return Math.min(1, this.pedsWithin(pos[0], pos[2], 6) / 4) * (this.reg.lead(this.player.lead).crowdCover ?? 0.3);
  }
  /** the car a shooter sits in (his rounds leave through it): the player's and his passenger gunner's */
  private vehicleOfShooter(s: string): string | null {
    const v = this.pc.vehicle?.id ?? null; if (!v) return null;
    return s === this.player?.id || s === this.gunner?.id ? v : null;
  }
  hitboxes(): ActorHitbox[] {
    const out: ActorHitbox[] = [];
    for (const a of this.actors.values()) {
      const h = this.healthSys.state(a.id); if (h?.dead) continue;
      const u = this.policeSys.units.get(a.id); if (u && (u.kind.endsWith('car') || u.kind === 'roadblock') && u.state !== 'combat') continue; // cops inside cars: the car shell covers them
      out.push(humanoidHitbox(a.id, a.pos(), a.yaw(), a.stance()));
    }
    return out;
  }
  /**
   * Everyone aimable. `visible` is lazy (perf 679474e): the line-of-sight ray runs only for targets a caller
   * actually asks about, so a crowd of 200 costs object building, not 200 rays against every box.
   */
  aimTargets(): AimTarget[] { return this.buildAimTargets(); }
  private buildAimTargets(): AimTarget[] {
    const out: AimTarget[] = [];
    if (!this.player) return out;
    const eye = this.player.aim().origin;
    for (const a of this.actors.values()) {
      if (a.id === this.player.id) continue;
      const h = this.healthSys.state(a.id); if (!h || h.dead) continue;
      const ai = this.ai.agents.get(a.id);
      const hostile = !ai?.wounded && (a.team === 'enemy' || (a.team === 'police' && (ai?.state !== undefined))) && ai?.state !== 'surrender' && ai?.state !== 'flee';
      const p = a.pos(), crouch = a.stance() === 'crouch' ? 0.66 : 1;
      const chest: V3 = [p[0], p[1] + 1.2 * crouch, p[2]];
      const visRay = () => { const d = [chest[0] - eye[0], chest[1] - eye[1], chest[2] - eye[2]] as V3, L = Math.hypot(...d); const hit = this.world.ray(eye, norm(d), L - 0.4); return !hit || hit.material === 'glass' || hit.material === 'metal_thin'; };
      // legs: the right thigh (0.10 m off centre, as the hitboxes are), never the gap between the legs
      const yw = a.yaw(), rx = Math.cos(yw) * 0.1, rz = -Math.sin(yw) * 0.1;
      out.push(new LazyAimTarget(a.id, chest, [p[0], p[1] + 1.66 * crouch, p[2]], [p[0] + rx, p[1] + 0.55 * crouch, p[2] + rz], hostile, ai?.firing ? 1 : ai ? 0.5 : 0, visRay));
    }
    return out;
  }
  combatTargets(): CombatTarget[] {
    const out: CombatTarget[] = [];
    const p = this.player;
    if (p && !this.healthSys.state(p.id)?.dead && !this.pc.surrendered) { const pp = p.position(); out.push({ id: p.id, pos: pp, vel: [0, 0], team: 'player', alive: true, inCover: !!this.pc.cover, stance: this.playerStance(), noise: this.footstepNoise(), light: this.light(pp[0], pp[2]) }); }
    const ward = this.combatObj?.o.protect, w = ward ? this.cast.get(ward) : undefined;
    if (w && this.wardDown !== ward && !this.healthSys.state(ward!)?.dead) out.push({ id: ward!, pos: w.pos(), vel: [0, 0], team: 'player', alive: true, inCover: false, stance: 'stand' });
    for (const a of this.ai.agents.values()) if (a.alive && a.faction !== 'muscle' && a.state !== 'surrender' && a.state !== 'flee') out.push({ id: a.id, pos: a.pos, vel: a.vel, team: 'enemy', alive: true, inCover: a.state === 'inCover', stance: a.stance });
    return out;
  }
  busy() { return [...this.ai.agents.values()].some((a) => a.alive && a.faction !== 'muscle' && a.target && a.state !== 'surrender' && a.state !== 'flee') || [...this.policeSys.units.values()].some((u) => u.state === 'pursuit' || u.state === 'encounter' || u.state === 'combat'); }

  /** Everything the HUD needs in one snapshot. */
  hud() {
    const p = this.player; if (!p) return null;
    const h = this.healthSys.state(p.id)!;
    const g = this.currentGun();
    const inv = this.inv.ensure(p.lead);
    const enc = [...this.policeSys.units.values()].find((u) => u.state === 'encounter' || u.state === 'approach');
    return {
      hp: h.hp, maxHp: h.maxHp, armor: h.armor, injuries: this.healthSys.get(p.id).injuries, bleeding: this.healthSys.bleedRate(h), effects: this.healthSys.effects(p.id),
      weapon: this.reg.weapon(this.pc.weapon).name, weaponId: this.pc.weapon, loaded: g?.loaded ?? null, reserve: g ? this.inv.reserve(p.lead, g.def.id) : null, reloading: g?.reloading ? g.reloading.t / g.reloading.dur : null,
      spread: g ? g.spread(this.pc.aiming, Math.min(1, this.pc.speed / 3.4), this.mods()) : 0, recoil: g?.recoil ?? 0,
      lock: this.aimer.locked, limb: this.aimer.limb, cover: this.pc.cover ? { height: this.pc.cover.height, peek: this.pc.peek, blind: this.pc.blind } : null,
      money: inv.money, outfit: this.wardrobe.look(p.lead).headline, witnesses: this.witnesses.active(p.id).map((w) => ({ ped: w.ped, state: w.state, target: w.target })),
      encounter: enc ? { unit: enc.id, state: enc.state, kind: enc.kind, t: enc.t } : null,
      reports: this.policeSys.view(), melee: this.melee.fighters.get(p.id)?.state ?? 'idle',
    };
  }

  // ------------------------------------------------------------------ external events
  /** What is said when a car touches him in the road (content/barks/lead_traffic.json): his own line first, at most every 20 s; else its driver's. Once, when he is worn down
   *  under 60, that. Nothing over a story talk. The engine passes it on to the voices. */
  private bumper = { at: -1e9, worn: false };
  private bumperWords() {
    const p = this.player; if (!p || this.story.talking) return; const hp = this.healthSys.state(p.id)?.hp ?? 100, B = this.bumper; if (hp > 80) B.worn = false;
    const worn = hp < 60 && !B.worn, his = worn || this.time - B.at >= 20; if (his) B.at = this.time; if (worn) B.worn = true; const at = p.position();
    this.emit('notice', { kind: 'bumperWords', pool: his ? 'barks.lead_traffic' : 'barks.road_rage', context: his ? (worn ? 'worn' : 'nudged') : 'pedestrian', who: his ? p.lead.replace(/^char\./, '').split('_')[0] : null, x: at[0], z: at[2] });
  }
  private onVehicleImpact(e: { vehicleId?: string; speed?: number; dv?: number; ped?: string; occupant?: string; driver?: string; prop?: string; impulse?: number }) {
    // e.ped: a pedestrian struck at relative speed e.speed; e.occupant: someone inside a car that changed velocity by e.dv
    if (e.ped && e.speed && (this.struck.get(e.ped) ?? -1) <= this.time) {
      this.struck.set(e.ped, this.time + Gameplay.RUN_OVER.cooldown);
      const hurt = pedestrianImpactDamage(e.speed); if (hurt <= 0) { if (e.ped === this.player?.id && e.speed > 0.8 && !e.driver) this.bumperWords(); return; } const res = this.applyDamage(e.ped, { amount: hurt, type: 'impact', source: e.driver });
      // seen, felt and heard like any other blow
      if (res && res.dealt > 0 && e.ped === this.player?.id) { const p = this.player.position(); this.emit('hit', { target: e.ped, region: 'torso', damage: res.dealt, melee: 'car', blocked: false, heavy: true, from: null, killed: res.killed }); this.emit('notice', { kind: 'carKnock', speed: e.speed, point: [p[0], p[1] + 0.9, p[2]] }); if (!res.killed) this.bumperWords(); }
      if (e.driver && e.driver === this.player?.id && res && res.dealt > 0) {
        // one death under his wheels is a hit and run (level three), not a murder with the whole city after him; a second within two minutes is no accident any more
        const again = res.killed && this.time - this.ranOverAt < 120; if (res.killed) this.ranOverAt = this.time; this.crime(again ? 'homicide' : 'hit_and_run', { victim: e.ped }); }
    }
    if (e.occupant && e.dv && e.vehicleId && !e.vehicleId.startsWith('sim:')) this.lastCarImpactAt = this.time;
    if (e.occupant && e.dv && e.occupant === this.player?.id && e.dv > 2) this.take?.take.crash();
    if (e.occupant && e.dv) this.applyDamage(e.occupant, { amount: occupantImpactDamage(e.dv), type: 'impact' });
    if (e.prop && e.speed) { const v = this.cartProp.get(e.prop); if (v) this.cartHit(v, { by: e.driver === this.player?.id ? 'player' : 'car', speed: e.speed, driving: true }); else this.damageProp(e.prop, e.speed * 25, 'impact', e.driver ?? null); }
  }
  private ranOverAt = -1e9;
  private readonly childPeds = new Set<string>();
  /** per-ped cooldown (game s) so one strike is one impact, whoever reports it (engine physics or this check) */
  private struck = new Map<string, number>();
  private lastCarImpactAt = -Infinity;
  /** car footprint for the run-over check (m): a 1974 full-size sedan, about 5.4 × 2.0 */
  static RUN_OVER = { halfLen: 2.7, halfWid: 1.0, pedRadius: 0.3, minSpeed: 2, cooldown: 2 } as const;
  /**
   * The player's car against sim pedestrians. Sim peds are kinematic, so the physics car never reports them; gameplay
   * checks the footprint from the player position, `vehicleYaw` and `speed` (setContext) each frame.
   */
  private runOverCheck() {
    const v = this.pc.vehicle, pl = this.player;
    if (!v || !pl || this.pc.speed < Gameplay.RUN_OVER.minSpeed) return;
    const p = pl.position(), yaw = this.pc.vehicleYaw ?? 0, fx = -Math.sin(yaw), fz = -Math.cos(yaw), R = Gameplay.RUN_OVER;
    for (const q of this.port.peds()) {
      if (!q.alive || q.child) continue;
      const rx = q.x - p[0], rz = q.z - p[2];
      if (Math.abs(rx) > 4 || Math.abs(rz) > 4) continue;
      if (Math.abs(rx * fx + rz * fz) < R.halfLen + R.pedRadius && Math.abs(rx * fz - rz * fx) < R.halfWid + R.pedRadius)
        this.onVehicleImpact({ vehicleId: v.id, ped: q.id, speed: this.pc.speed, driver: pl.id });
    }
  }
  private onSimCollision(e: { a?: string; b?: string; speed?: number; /** the car's own */ own?: number; ped?: string; x?: number; z?: number; vehicle?: string | number; actor?: string | number }) {
    if (e.ped && this.childPeds.has(`${e.ped}`)) return;
    if (e.ped && e.speed) { this.onVehicleImpact({ ped: `${e.ped}`, speed: e.speed, vehicleId: e.vehicle !== undefined ? `${e.vehicle}` : undefined }); return; }
    // sim traffic.ts: a traffic car against an external actor {vehicle, actor, speed}; the engine names both the
    // player on foot and the player's car 'player'. On foot: a pedestrian strike. In the car: sim traffic is kinematic,
    // so this may be the only report of the crash; equal masses, so the occupant's change is about half the closing
    // speed. Skipped when the physics car reported a crash in the last 0.3 s (the same contact).
    const pl = this.player;
    if (e.actor === undefined || !pl || `${e.actor}` !== pl.id || !e.speed || e.speed <= 1) return;
    const vid = e.vehicle !== undefined ? `sim:${e.vehicle}` : undefined;
    // on foot only the car's own speed hurts: who runs into one that stands has walked into a door, and was not run over (M10: 13 to 18 of health at every crossing he ran across, 68 in the brawl)
    if (!this.pc.vehicle) { const speed = Math.min(e.speed, e.own ?? e.speed); if (speed > 1) this.onVehicleImpact({ ped: pl.id, speed, vehicleId: vid }); }
    else if (this.time - this.lastCarImpactAt > 0.3) { this.onVehicleImpact({ occupant: pl.id, dv: e.speed * 0.5, vehicleId: this.pc.vehicle.id }); this.emit('notice', { kind: 'trafficCrash', vehicle: vid, speed: e.speed }); }
  }
  /** The engine reports a fall from height (m) for any actor. */
  fell(id: string, dropM: number) { const d = fallDamage(dropM); if (d > 0) this.applyDamage(id, { amount: d, type: 'fall' }); }

  // ------------------------------------------------------------------ street vendors (STREET_VENDORS.md)
  readonly vendors = new Vendors();
  /** Menus and prices from narrative's content/vendors.json (the single source); empty until loaded. */
  vendorMenus: VendorMenus = Object.fromEntries(VENDOR_KINDS.map((k) => [k, []])) as unknown as VendorMenus;
  /** Load narrative's vendors.json. Returns the warnings (goods with no effects row). */
  loadVendorContent(json: unknown) { const w: string[] = []; this.vendorMenus = loadVendorMenus(json as any, (m) => w.push(m)); this.brandsByType = new Map(((json as any)?.vendors ?? []).map((v: any) => [v.type, v.brands ?? []])); return w; }
  /** narrative's vendors.json: the brands of each vendor type; sim's `variant` picks one (stable per vendor) */
  private brandsByType = new Map<string, string[]>();
  readonly vendorBrand = new Map<string, string>();
  private vendorPos = new Map<string, { x: number; z: number }>();
  /** the person at each cart (sim's pedId), for the brawler hand-off */
  private vendorPed = new Map<string, number>();
  /** cart prop id (vehicles/engine physics) -> vendor id, so a car hitting the cart knocks it over */
  private cartProp = new Map<string, string>();
  private montes = new Map<string, Monte>();
  private monteDeals = new Map<number, { vendor: string; deal: MonteDeal }>();
  /** For the rest of this game time (s), a cold ice or a soda takes the edge off the heat: sprint drains as at 80°F. */
  private coolUntil = -1;
  registerVendor(id: string, kind: VendorKind, x: number, z: number, variant?: number) {
    if (!(VENDOR_KINDS as readonly string[]).includes(kind)) return false;
    { const bs = this.brandsByType.get(kind); if (bs?.length && variant !== undefined) this.vendorBrand.set(id, bs[variant % bs.length]); }
    if (!this.vendors.list.has(id)) this.vendors.add(id, kind, this.economy.nowH());
    this.vendorPos.set(id, { x, z }); return true;
  }
  vendorNear(x: number, z: number, r = 2.5) {
    let best: string | null = null, bd = r;
    for (const [id, p] of this.vendorPos) { const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; best = id; } }
    return best ? this.vendors.list.get(best)! : null;
  }
  /** The menu for the UI: goods with affordability (the cart must be standing). */
  vendorMenu(id: string) {
    const v = this.vendors.list.get(id); if (!v || !this.player) return null;
    const cash = this.inv.ensure(this.player.lead).money;
    return { kind: v.kind, regular: this.isRegular(id), refuses: this.vendorRefuses(id), open: this.vendors.open(v, this.economy.nowH()), goods: this.vendorMenus[v.kind].filter((g) => !g.rainOnly || this.pc.raining).map((g) => { const cents = this.perkPrice(id, g.id, g.cents); return { ...g, cents, listCents: g.cents, perk: cents < g.cents, affordable: cash >= cents }; }), shine: v.kind === 'shoeshine' ? { cents: this.shinePrice(), ...SHINE } : null };
  }
  /** Buy and eat or pocket. Food heals a little, drinks restore breath, an ice cools you in the heat, coffee sobers a touch. */
  buyFromVendor(id: string, goodId: string) {
    const v = this.vendors.list.get(id); if (!v || !this.player || !this.vendors.open(v, this.economy.nowH())) return false;
    if (this.vendorRefuses(id)) { this.emit('notice', { kind: 'vendorRefuses', vendor: id }); return false; }
    const g = this.vendorMenus[v.kind].find((x) => x.id === goodId); if (!g || (g.rainOnly && !this.pc.raining)) return false;
    const lead = this.player.lead, li = this.inv.ensure(lead);
    const price = this.perkPrice(id, g.id, g.cents);
    if (price > 0 && !this.inv.spend(lead, price, `vendor:${v.kind}`)) return false;
    this.applyGood(g); void li;
    { const k = `${lead}|${id}`; this.vendorVisits.set(k, (this.vendorVisits.get(k) ?? 0) + 1); }
    this.emit('notice', { kind: 'vendorSale', vendor: id, good: g.id, cents: price, free: price === 0, eatSeconds: g.eatSeconds ?? 0 });
    this.simLike?.vendorNotice?.({ kind: 'vendorSale', vendor: id, good: g.id });
    return true;
  }
  private shinePrice() { return this.vendorMenus.shoeshine.find((g) => g.id === 'shoeshine.shine')?.cents ?? 50; }
  /** A shine: the file's price (50¢) and a quarter tip; shined shoes for the day (a grooming touch). */
  shoeshine(id: string) {
    const v = this.vendors.list.get(id); if (!v || v.kind !== 'shoeshine' || !this.player) return false;
    if (this.vendorRefuses(id)) { this.emit('notice', { kind: 'vendorRefuses', vendor: id }); return false; }
    if (!this.inv.spend(this.player.lead, this.shinePrice() + SHINE.tip, 'shoeshine')) return false;
    const li = this.inv.ensure(this.player.lead); li.grooming = li.grooming.includes('shined shoes') ? li.grooming : (li.grooming ? li.grooming + ', ' : '') + 'shined shoes';
    this.emit('notice', { kind: 'shined', vendor: id, seconds: SHINE.seconds });
    { const at = this.vendorPos.get(id); if (at) this.remember('tipped', [at.x, 0, at.z]); }
    return true;
  }
  // ---- regulars and the sidewalk wire (narrative's side.vendor_tipsters)
  /** purchases per lead per vendor: three makes you a regular (or narrative's flag after The Sidewalk Wire) */
  readonly vendorVisits = new Map<string, number>();
  private lastTip = new Map<string, number>();
  static REGULAR_AFTER = 3;
  static TIP = { radius: 600, everyGameH: 1, flag: 'flag.sidewalk_wire' } as const;
  isRegular(vendorId: string) {
    if (!this.player) return false;
    if (this.vendorRefuses(vendorId)) return false;
    const at = this.vendorPos.get(vendorId), liked = at ? this.reputation(at.x, at.z).score >= Gameplay.STANDING.liked : false;
    return this.flags.has(Gameplay.TIP.flag) || (this.vendorVisits.get(`${this.player.lead}|${vendorId}`) ?? 0) >= Gameplay.REGULAR_AFTER - (liked ? 1 : 0);
  }
  /**
   * Block standing (sim memory) at the cart: well liked (≥ 2.5, a favour or two) and the vendor treats you as a
   * regular one visit sooner; resented (≤ -4: a robbery or an assault on this block, fading over the next half hour)
   * and he won't serve you or talk. Prices stay the file's: a 1974 hot dog man doesn't haggle, he refuses.
   */
  static STANDING = { liked: 2.5, refused: -4 } as const;
  vendorRefuses(vendorId: string) { const at = this.vendorPos.get(vendorId); return !!at && this.reputation(at.x, at.z).score <= Gameplay.STANDING.refused; }
  /**
   * "What have you seen?" A regular gets the street's view of the police within 600 m: beat posts, cars
   * searching, roadblocks and subway stakeouts (as map hints), and whether they're asking around about someone
   * who looks like you. Once per vendor per game hour. Tips, not money; heat 0.
   */
  vendorTip(vendorId: string) {
    const v = this.vendors.list.get(vendorId), at = this.vendorPos.get(vendorId);
    if (!v || !at || !this.player || !this.isRegular(vendorId)) return null;
    const nowH = this.economy.nowH(), last = this.lastTip.get(vendorId);
    if (last !== undefined && nowH - last < Gameplay.TIP.everyGameH) return { hints: [], line: 'nothing new since you asked' };
    this.lastTip.set(vendorId, nowH);
    const hints: { at: [number, number]; kind: 'post' | 'search' | 'roadblock' | 'stakeout' | 'car'; text: string }[] = [];
    for (const u of this.policeSys.units.values()) {
      if (Math.hypot(u.x - at.x, u.z - at.z) > Gameplay.TIP.radius || u.state === 'down' || u.state === 'leave') continue;
      const kind = u.watch ? 'stakeout' : u.state === 'roadblock' ? 'roadblock' : u.state === 'post' ? 'post' : u.state === 'search' || u.state === 'enroute' ? 'search' : 'car';
      const what = { stakeout: 'a car sitting on the subway stairs', roadblock: 'a roadblock', post: u.kind === 'foot' ? 'the beat cop on his corner' : 'a radio car parked up', search: 'cops going door to door', car: 'a patrol car cruising' }[kind];
      hints.push({ at: [u.x, u.z], kind, text: `${what}, ${this.placeNameAt(u.x, u.z)}` });
    }
    hints.sort((a, b) => Math.hypot(a.at[0] - at.x, a.at[1] - at.z) - Math.hypot(b.at[0] - at.x, b.at[1] - at.z)); // nearest is spoken
    const rep = this.policeSys.reportFor(this.player.id);
    const looks = rep && match(rep.description, this.appearance()) >= 0.45 ? describeText(rep.description, 0.4) || 'somebody' : null;
    // narrative's barks (content/barks.json): vendor_tip_warning {description}; vendor_tip_cops by hint kind {where}; vendor_tip_quiet
    const bark: { key: string; context?: string; vars: Record<string, string> } = looks ? { key: 'barks.vendor_tip_warning', vars: { description: looks } }
      : hints.length ? { key: 'barks.vendor_tip_cops', context: hints[0].kind, vars: { where: this.placeNameAt(hints[0].at[0], hints[0].at[1]) } }
      : { key: 'barks.vendor_tip_quiet', vars: {} };
    // plain-text fallback for builds without the bark table
    const line = looks ? `They're asking about ${looks}. Sounds a lot like you.` : hints.length ? `Cops around: ${hints.slice(0, 3).map((h) => h.text).join('; ')}.` : 'Quiet today. Nobody\'s looking for nobody.';
    this.emit('bark', { id: vendorId, bark: bark.key, context: bark.context, vars: bark.vars, at: [at.x, 0, at.z] });
    this.emit('notice', { kind: 'vendorTip', vendor: vendorId, line, hints, bark });
    return { hints, line, bark };
  }
  private placeNameAt(x: number, z: number) { return this.policeSys.placeName(x, z); }
  /** Take the till (or the peddler's roll). Small change for real heat: a theft, armed robbery with a gun out. */
  robVendor(id: string) {
    const v = this.vendors.list.get(id); if (!v || !this.player) return null;
    const armed = this.reg.weapon(this.pc.weapon).class !== 'melee' || this.pc.aiming;
    const cents = this.vendors.rob(v, this.economy.nowH());
    if (cents > 0) this.inv.addMoney(this.player.lead, cents, 'vendor robbery');
    const at = this.vendorPos.get(id);
    this.crime(armed ? 'assault_weapon' : 'theft', { memory: 'robbed', victim: id, noise: armed ? 18 : 12, at: at ? [at.x, this.player.position()[1], at.z] : undefined });
    const pp = this.player.position();
    // unarmed, a vendor with some nerve swings back (the hot-dog man; brawler hand-off); otherwise flee or cower
    const ped = this.vendorPed.get(id);
    if (!armed && ped !== undefined && this.rng.chance(Gameplay.FIGHT_BACK[v.kind] ?? 0) && this.startBrawl(ped, 'robbed')) { /* fighting */ }
    else if (this.simLike?.vendorCommand) this.simLike.vendorCommand(id, { type: armed ? 'cower' : 'flee', x: pp[0], z: pp[2] });
    else this.port.command(id, { type: armed ? 'cower' : 'flee', fromX: pp[0], fromZ: pp[2] } as any);
    this.emit('notice', { kind: 'vendorRobbed', vendor: id, cents, armed });
    return { cents, armed };
  }
  /**
   * A cart is hit (the sim or vehicles report it; or the player barges it): over 3 m/s it goes over, goods spill,
   * and the vendor is out of business for 2 game hours. The player doing it is vandalism on foot, reckless in a car.
   */
  // ------------------------------------------------------------------ mission objectives: chase.race and deliver.getaway (narrative 76eb5fed)
  race: (RaceState & { rivalPos: () => [number, number] | null }) | null = null;
  /**
   * `chase.race`: race the rival (a sim vehicle id, or any position source) to `to`. No timer; the rival rubber-bands
   * (sim applies `setVehicleSpeedMul`). Emits `race {kind: 'raceWon' | 'raceLost'}` once; losing is a story beat.
   */
  beginRace(o: { to: [number, number]; rival: string | number; rivalPos?: () => [number, number] | null }) {
    if (!this.player) return null;
    const sim = this.simLike, vid = typeof o.rival === 'number' ? o.rival : Number(String(o.rival).replace(/^veh:/, ''));
    const rivalPos = o.rivalPos ?? (() => { const v = sim?.vehicles?.find((x) => x.id === vid); return v ? [v.x, v.z] as [number, number] : null; });
    const rp = rivalPos(); if (!rp) return null;
    const p = this.player.position();
    this.race = { ...startRace(o.to, String(o.rival), [p[0], p[2]], rp), rivalPos };
    return this.race;
  }
  raceView() { const r = this.race; if (!r || !this.player) return null; const p = this.player.position(), rp = r.rivalPos(); return { done: r.done, rivalSpeedMul: r.rivalSpeedMul, playerToGo: Math.round(Math.hypot(r.to[0] - p[0], r.to[1] - p[2])), rivalToGo: rp ? Math.round(Math.hypot(r.to[0] - rp[0], r.to[1] - rp[1])) : null }; }
  private updateRace() {
    const r = this.race; if (!r || r.done || !this.player) return;
    const rp = r.rivalPos(); if (!rp) return;
    const p = this.player.position();
    const res = stepRace(r, [p[0], p[2]], rp);
    const vid = Number(r.rival.replace(/^veh:/, '')); if (Number.isFinite(vid)) this.simLike?.setVehicleSpeedMul?.(vid, r.rivalSpeedMul);
    if (res) { this.emit('race', { kind: res === 'won' ? 'raceWon' : 'raceLost', rival: r.rival }); if (Number.isFinite(vid)) this.simLike?.setVehicleSpeedMul?.(vid, 1); }
  }
  /**
   * `deliver.getaway`: the objective starts mid-chase. A report at `heat` (2 by default) and radio cars already on
   * your tail, 70 m+ behind; the brownout darkens every signal (sim `setSignalsDark`). Delivering with heat on is
   * fine: later objectives' requireNoHeat takes care of losing them.
   */
  startGetaway(o: { heat?: number; cars?: number; kinds?: CrimeKind[]; brownout?: boolean } = {}) {
    if (!this.player) return null;
    const p = this.player.position(), yaw = this.pc.vehicle ? this.pc.vehicleYaw ?? 0 : yawOf(this.player.aim().dir);
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    const desc = observe(this.appearance(), 0.9, this.rng);
    const r = this.policeSys.file({ witness: 'getaway', perp: this.player.id, kinds: o.kinds ?? ['theft'], desc, lastKnown: [p[0], p[2]], crimeAt: [p[0], p[2]], via: 'unit', time: this.time } as any);
    r.heat = Math.max(r.heat, o.heat ?? 2);
    const units: string[] = [];
    for (let i = 0; i < (o.cars ?? 2); i++) {
      const back = 70 + i * 25, side = i % 2 ? 3 : -3;
      const u = this.registerPolice('radio_car', r.precinct, p[0] - fx * back + fz * side, p[2] - fz * back - fx * side, { corrupt: 0 });
      u.yaw = yaw; this.policeSys.startPursuit(u, r, [p[0], p[2]], desc); units.push(u.id);
    }
    if (o.brownout) this.simLike?.setSignalsDark?.(true);
    this.emit('notice', { kind: 'getaway', report: r.id, heat: r.heat, units });
    return { report: r.id, units };
  }
  // ---- narrative's side data (data/sideAdapter.ts): the runtime calls these at a side piece's start or end
  /** Open a side spec's `markets` (and fix the ones that are fixed). Returns the market views. */
  sideMarkets(markets: MarketSpec[]) {
    return markets.map((m) => {
      const p = marketPlan(m), o = p.open;
      if (o.kind === 'race') this.book.openRace(o.id, o.title, o.horses!);
      else if (o.kind === 'fight') this.book.openFight(o.id, o.title, o.a!, o.b!);
      else this.book.openStreet(o.id, o.title, o.runners!, o.pot);
      if (p.fix) this.book.fix(o.id, p.fix);
      return this.book.view(o.id)!;
    });
  }
  /** A Corner Pocket market's game: the opponent's true rating plays, the shown one is on the view; his tells go in a room. */
  sidePool(m: MarketSpec, stake?: number) {
    const pool = marketPlan(m).pool; if (!pool) return null;
    if (pool.tells?.length) this.beginRoom(`pool:${m.id}`, [{ id: 'opponent', name: pool.opponent, tells: pool.tells, truth: !!pool.sandbag }], pool.sandbag ? ['opponent'] : []);
    this.book.markets.delete(m.id); // startPool opens its own street market under this id
    return this.startPool({ opponent: pool.opponent, rating: pool.rating, shownRating: pool.shownRating, stake: stake ?? (m.kind === 'street' ? Math.min(m.pot, 2500) : undefined), market: m.id });
  }
  /** The Banquet: the seating plan and the waiters' room. */
  sideBanquet(b: Parameters<typeof banquetPlan>[0] & Parameters<typeof saboteurScene>[0]) {
    const plan = banquetPlan(b); this.beginSeating(plan.guests, plan.tables);
    const sab = saboteurScene(b); if (sab) this.beginRoom(sab.scene, sab.subjects, sab.answer);
    return { tables: plan.tables, guests: plan.guests.length, saboteur: sab?.scene ?? null };
  }
  /** A side spec's own room (monte.json, corner_pocket.json `readRoom`); `question` picks the answer key (shills, dealer...). */
  sideSpecRoom(r: Parameters<typeof specRoom>[0], question?: string) { const x = specRoom(r, question); this.beginRoom(x.scene, x.subjects, x.answer); return x.answer; }
  /** A Read the Room round from activity.read_the_room. */
  sideRoom(activity: Parameters<typeof roomRound>[0], round: string) { const r = roomRound(activity, round); if (!r) return null; this.beginRoom(round, r.subjects, r.answer); return r.answer; }
  /** A side piece's rewards beyond money: vendor perks (`where` resolved by the runtime) and dated payouts. */
  sideRewards(r: { vendorPerks?: PerkSpec[]; deferred?: DeferredSpec[] }, where: (place: string) => { x: number; z: number; r: number } | null = () => null) {
    for (const p of r.vendorPerks ?? []) this.addVendorPerk({ ...p, kinds: p.kinds as VendorKind[] | undefined, where: p.where ? where(p.where) ?? undefined : undefined });
    for (const d of r.deferred ?? []) this.deferred.push({ ...d });
  }
  /** dated payouts (Vito's second $40 at Labor Day): paid when the clock's date reaches them (and the flag holds) */
  readonly deferred: DeferredSpec[] = [];
  private payDeferred() {
    const date = this.clock.clock.date; if (!date || !this.player || !this.deferred.length) return;
    for (let i = this.deferred.length - 1; i >= 0; i--) {
      const d = this.deferred[i];
      if (date < d.date) continue;
      this.deferred.splice(i, 1);
      if (d.flag && !this.flags.has(d.flag)) continue;
      this.inv.addMoney(this.player.lead, Math.round(d.money * 100), 'deferred reward'); // rewards.* money is dollars (as rewards.money); choices and pots are cents
      this.emit('notice', { kind: 'deferredReward', money: d.money, date: d.date });
    }
  }
  // ---- side-quest state for audio's foreshadow barks (ENGINE_REQUESTS 15): 'discovered' stops the foreshadowing,
  //      'after' switches to the after lines. The runtime calls this; audio binds or listens to `quest`.
  readonly questStates = new Map<string, 'discovered' | 'after'>();
  private audioQuest: ((id: string, state: 'discovered' | 'after') => void) | null = null;
  bindAudioQuests(fn: (id: string, state: 'discovered' | 'after') => void) { this.audioQuest = fn; for (const [id, st] of this.questStates) fn(id, st); }
  questState(id: string, state: 'discovered' | 'after') {
    if (this.questStates.get(id) === state || (this.questStates.get(id) === 'after' && state === 'discovered')) return;
    this.questStates.set(id, state); this.audioQuest?.(id, state); this.emit('quest', { id, state });
  }
  // ---- Night Rate: Stunt Driver (missions/stunt.ts): the shot list, judged
  take: { take: Take; cameraPos?: () => [number, number] | null; payCents: number } | null = null;
  /** Roll a take: the shot list, the camera car's position source (optional), and the pay for a printed take. Retakes are free. */
  startTake(list: ShotList, o: { cameraPos?: () => [number, number] | null; payCents?: number } = {}) { this.take = { take: new Take(list), cameraPos: o.cameraPos, payCents: o.payCents ?? 5000 }; return this.take.take; }
  takeView() { const t = this.take?.take; return t ? { beat: t.beat, done: t.done, results: t.results } : null; }
  private updateTake(dt: number) {
    const tk = this.take; if (!tk || tk.take.done || !this.player) return;
    const p = this.player.position(), cam = tk.cameraPos?.() ?? null;
    const res = tk.take.update(dt, [p[0], p[2]], this.pc.speed, this.pc.vehicleYaw ?? 0, cam ? Math.hypot(cam[0] - p[0], cam[1] - p[2]) : null);
    if (res) {
      if (res.printed && tk.payCents > 0) this.inv.addMoney(this.player.lead, tk.payCents, 'stunt take');
      this.emit('take', { ...res, call: res.printed ? 'Print it!' : 'Again!', pay: res.printed ? tk.payCents : 0 });
      // the first A.D. on the bullhorn (narrative's barks.stunt_ad): print, crash, the first beat missed, or out of frame
      const missed = res.beats.find((b) => !b.ok);
      this.emit('bark', { id: 'npc.first_ad', bark: 'barks.stunt_ad', context: res.printed ? 'print' : res.crashed ? 'crash' : missed ? missed.kind : 'frame', label: missed?.label });
    }
  }
  /** the brownout ends (the mission's last objective, or the lights come back) */
  endBrownout() { this.simLike?.setSignalsDark?.(false); }

  // ------------------------------------------------------------------ stealth (stealth/stealth.ts; narrative's sneak and disguise)
  readonly stealth = new Stealth();
  /**
   * Start a stealth section (the mission runtime, from a `sneak` or `disguise` objective): watchers (posts, patrols or
   * bound to an actor id such as an AI agent or 'ped:N'), zones (restricted or not), an optional disguise role, and
   * how many ally covers and bluffs the section allows. Events: `stealth {kind, watcher, at, resolution?}`.
   */
  beginStealth(o: Parameters<Stealth['begin']>[0]) { this.wireStealth(); this.stealth.begin(o); this.teach.need('crouch'); }
  private stealthWired = false;
  private wireStealth() { if (this.stealthWired) return; this.stealthWired = true; this.stealth.on((e) => {
      this.emit('stealth', e);
      // positioned and voiced for audio: the watcher's head and his archetype's bark pool
      const w = 'watcher' in e ? this.stealth.watchers.get(e.watcher) : undefined;
      const head = (): [number, number, number] => (w ? [w.x, this.world.ground(w.x, w.z) + 1.6, w.z] : [0, 0, 0]);
      if (w && (e.kind === 'curious' || e.kind === 'searching')) this.emit('bark', { id: e.watcher, bark: e.kind === 'curious' ? 'stealth_curious' : 'stealth_searching', at: head(), pool: w.pool });
      if (w && e.kind === 'shouted') this.emit('bark', { id: e.watcher, bark: e.radio ? 'stealth_radio' : 'stealth_shout', at: head(), pool: w.pool, radio: e.radio });
      // the ally's lines: she turns him away ('cover'), or she's got nothing left ('cover_spent')
      const cb = this.stealth.coverBy;
      if (cb && e.kind === 'spotted') this.emit('bark', { id: cb.id, bark: cb.barks ?? 'cover', context: e.resolution === 'covered' ? 'cover' : 'cover_spent' });
    }); }
  endStealth() { this.stealth.end(); }
  /** For UI: the detection meter (0..1, the most suspicious watcher and where he is) and every cone. */
  stealthView() { return this.stealth.view(); }
  /**
   * Throw something to make a noise at `at` (up to 15 m away): a coin (a penny; heard 12 m) or the bottle in your hand
   * (heard 18 m; it's gone). Calm watchers in earshot go and look; returns who went, or null if it can't be thrown.
   */
  throwDistraction(at: [number, number], what: 'coin' | 'bottle' = 'coin') {
    if (!this.player) return null;
    const p = this.player.position();
    if (Math.hypot(at[0] - p[0], at[1] - p[2]) > Gameplay.THROW.range) return null;
    if (what === 'bottle') { if (this.pc.weapon !== 'weapon.bottle') return null; this.holster(); this.inv.take(this.player.lead, 'item.bottle', 1); }
    else if (!this.inv.spend(this.player.lead, 1, 'thrown coin')) return null;
    const going = this.stealth.noise(at, Gameplay.THROW.loudness[what]);
    this.emit('notice', { kind: 'thrown', what, at, going });
    return going;
  }
  static THROW = { range: 15, loudness: { coin: 12, bottle: 18 } } as const;
  /** The mission's bluff dialogue finished: ok lets that watcher go, otherwise the section is blown. */
  resolveBluff(ok: boolean) { return this.stealth.resolveBluff(ok); }
  /** a watcher's eyes (1.6 m) to a point at chest height: clear, or through glass */
  private stealthLos(fx: number, fz: number, tx: number, tz: number) {
    const eye: V3 = [fx, this.world.ground(fx, fz) + 1.6, fz], to: V3 = [tx, this.world.ground(tx, tz) + 1.1, tz];
    const d: V3 = [to[0] - eye[0], to[1] - eye[1], to[2] - eye[2]], L = Math.hypot(d[0], d[1], d[2]) || 1;
    const hit = this.world.ray(eye, [d[0] / L, d[1] / L, d[2] / L], L - 0.3);
    return !hit || hit.material === 'glass';
  }
  private updateStealth(dt: number) {
    const st = this.stealth; if (!st.active || !this.player) return;
    this.wireStealth();
    // a watcher who's been knocked out or killed watches nothing (finding him is the bodies system's business)
    for (const w of [...st.watchers.values()]) { if (!w.actor) continue; const a = this.ai.agents.get(w.actor); if ((a && (!a.alive || a.knockedOut || a.wounded)) || this.healthSys.state(w.actor)?.dead) st.watchers.delete(w.id); }
    const p = this.player.position(), lead = this.player.lead;
    const g = this.reg.weapon(this.pc.weapon);
    st.update(dt, {
      x: p[0], z: p[2], crouch: this.pc.crouch, speed: this.pc.speed, sprinting: this.pc.sprinting, noise: this.footstepNoise(), light: this.light(p[0], p[2]),
      outfit: this.wardrobe.wearing(lead), carrying: this.pc.carrying, weaponDrawn: g.class !== 'melee' && (this.pc.aiming || this.pc.firing),
    }, (fx, fz, tx, tz) => this.stealthLos(fx, fz, tx, tz), (id) => { const a = this.actors.get(id); if (!a) return null; const q = a.pos(); return { x: q[0], z: q[2], yaw: a.yaw() }; });
  }
  // ---- the Practice Chair (arcade/rhythm.ts): cut, wash and set to the radio, no fail
  rhythm: Rhythm | null = null;
  /** Start a session; the UI drives song time and passes presses and releases (seconds since start). */
  startRhythm(o: { offset?: number } = {}) { this.rhythm = new Rhythm(this.pc.device === 'touch' ? 'touch' : 'pad', o.offset ?? 0); return { notes: this.rhythm.notes.map((n) => ({ i: n.i, t: n.t, kind: n.kind, end: n.end, phase: n.phase })), length: this.rhythm.length }; }
  rhythmPress(t: number) { return this.rhythm?.press(t) ?? null; }
  rhythmRelease(t: number) { return this.rhythm?.release(t) ?? null; }
  /** Advance song time; when the song ends, the result (grade A/B/C for the dialogue) and a notice. */
  rhythmTick(t: number) {
    const r = this.rhythm; if (!r || r.over) return null;
    r.tick(t);
    if (r.over) { const res = r.result(); this.emit('notice', { kind: 'rhythmDone', ...res }); return res; }
    return null;
  }
  // ---- table management (economy/seating.ts): the Buyers' Banquet seating plan
  seating: Seating | null = null;
  beginSeating(guests: Guest[], tables: Table[]) { this.seating = new Seating(guests, tables); return this.seating; }
  seatGuest(guest: string, table: string) { return this.seating?.seat(guest, table) ?? false; }
  checkSeating() { return this.seating?.check() ?? null; }
  // ---- Corner Pocket (arcade/pool.ts): eight-ball against a rated opponent, optionally with money on it
  pool: { game: Pool; market: string | null; shown: number } | null = null;
  /** Rack up against an opponent (rating 0–100); with `stake`, a side bet at even money settles on the result. */
  startPool(o: { opponent?: string; rating: number; shownRating?: number; stake?: number; market?: string }) {
    if (!this.player) return null;
    // a bar table: a real opponent's rating, and a stake a bar game takes unless the mission's market sets it
    o = { ...o, rating: Math.max(POOL_RATING[0], Math.min(POOL_RATING[1], o.rating)), stake: o.stake && !o.market ? Math.min(o.stake, POOL_MAX_STAKE) : o.stake };
    const game = new Pool(this.rng, 50, o.rating);
    let market: string | null = null;
    if (o.stake) {
      market = o.market ?? `pool:${Math.round(this.time * 1000)}`;
      this.book.openStreet(market, `Eight-ball against ${o.opponent ?? 'the house'}`, [{ id: 'player', name: 'You', odds: 2 }, { id: 'opponent', name: o.opponent ?? 'Him', odds: 2 }], o.stake);
      if (!this.placeBet(market, 'player', o.stake)) { this.book.markets.delete(market); return null; }
    }
    this.pool = { game, market, shown: o.shownRating ?? o.rating };
    return this.poolView();
  }
  poolView() { const p = this.pool; if (!p) return null; const g = p.game; return { opponentRating: p.shown, balls: g.balls.map((b) => ({ ...b })), turn: g.turn, group: g.playerGroup, over: g.over, options: g.turn === 'player' ? g.options('player').slice(0, 6) : [], events: g.events.slice(-6) }; }
  /** Your shot: a ball, a pocket, the meter (1 = sweet spot). Then the opponent plays until it's your turn again. */
  poolShoot(ball: number, pocket: number, timing: number) {
    const p = this.pool; if (!p) return null;
    const res = p.game.shoot(ball, pocket, timing); if (!res) return null;
    for (let i = 0; i < 30 && p.game.turn === 'opponent' && !p.game.over; i++) p.game.opponentTurn();
    if (p.game.over) this.finishPool();
    return this.poolView();
  }
  private finishPool() {
    const p = this.pool; if (!p) return;
    if (p.market) this.settleMarket(p.market, p.game.over === 'player' ? 'player' : 'opponent');
    this.emit('notice', { kind: 'poolOver', winner: p.game.over });
  }
  // ---- Read the Room (economy/tells.ts): tells in a scene, read by the lead's perception (Delphine's special)
  readonly tells = new Tells();
  perception() { return this.player ? this.reg.lead(this.player.lead).perception ?? 0.5 : 0.5; }
  beginRoom(scene: string, subjects: TellSubject[], answer?: string[]) { this.tells.begin(scene, subjects, answer); }
  endRoom(scene: string) { this.tells.end(scene); }
  private tellDist(s: TellSubject) {
    if (!this.player) return null;
    const p = this.player.position();
    const at = s.actor ? this.actors.get(s.actor)?.pos() : s.at ? [s.at[0], 0, s.at[1]] : null;
    return at ? Math.hypot(at[0] - p[0], at[2] - p[2]) : null;
  }
  private updateTells(dt: number) { if (this.tells.scenes.size) this.tells.watch(dt, (s) => this.tellDist(s)); }
  /** Tap someone: the tells this lead can make out from here (more with time spent near them). */
  inspect(scene: string, subject: string) {
    const s = this.tells.scenes.get(scene)?.subjects.find((x) => x.id === subject); if (!s) return null;
    const res = this.tells.inspect(scene, subject, this.perception(), this.tellDist(s) ?? 0);
    if (res) this.emit('notice', { kind: 'tells', scene, subject, tells: res.tells, more: res.more });
    return res;
  }
  guessRoom(scene: string, subject: string) { const g = this.tells.guess(scene, subject); if (g) this.emit('notice', { kind: 'roomRead', scene, subject, correct: g.correct }); return g; }
  // ---- the betting book (economy/book.ts): Teletrack, ringside, street side bets
  readonly book = new Book(this.rng);
  openRace(id: string, title: string, horses: string[]) { return this.book.view(this.book.openRace(id, title, horses).id); }
  openFight(id: string, title: string, a: { name: string; rating: number }, b: { name: string; rating: number }) { return this.book.view(this.book.openFight(id, title, a, b).id); }
  openStreetBet(id: string, title: string, runners: { id: string; name: string; odds: number }[], maxStake?: number) { return this.book.view(this.book.openStreet(id, title, runners, maxStake).id); }
  /** the mission's tip or fix: this market settles this way */
  fixMarket(id: string, runner: string) { this.book.fix(id, runner); }
  marketView(id: string) { return this.book.view(id); }
  /** Stake cash on a runner; false if closed, outside the window's limits, or you can't cover it. */
  placeBet(market: string, runner: string, stakeCents: number) {
    if (!this.player) return false;
    const lead = this.player.lead;
    if (!this.inv.spend(lead, stakeCents, `bet:${market}`)) return false;
    const t = this.book.bet(market, runner, stakeCents, lead);
    if (!t) { this.inv.addMoney(lead, stakeCents, 'refund'); return false; }
    this.emit('notice', { kind: 'betPlaced', market, runner, stake: stakeCents });
    return true;
  }
  /** Settle a market (the race is run, the bout fought, or the player's contest decided by `winner`) and pay out. */
  settleMarket(id: string, winner?: string) {
    const res = this.book.settle(id, winner); if (!res) return null;
    let net = 0;
    for (const p of res.pays) { if (p.returns > 0) this.inv.addMoney(p.ticket.lead, p.returns, `bet:${id}`); net += p.returns - p.ticket.stake; }
    this.emit('notice', { kind: 'marketSettled', market: id, result: res.result, net });
    return { result: res.result, net };
  }
  // ---- vendor perks (side-quest rewards: "the carts on Eighth chip in", Vito's free ices, the brothers' franks)
  /**
   * A perk makes goods free (`free: true`) or cheaper (`discount` 0..1) at the vendors it covers: by `vendors` id, or
   * within `where` (a circle), optionally only `kinds` and `goods`, and only while `flag` is set. Saved.
   */
  readonly vendorPerks = new Map<string, { id: string; vendors?: string[]; where?: { x: number; z: number; r: number }; kinds?: VendorKind[]; goods?: string[]; free?: boolean; discount?: number; flag?: string }>();
  addVendorPerk(p: { id: string; vendors?: string[]; where?: { x: number; z: number; r: number }; kinds?: VendorKind[]; goods?: string[]; free?: boolean; discount?: number; flag?: string }) { this.vendorPerks.set(p.id, p); }
  removeVendorPerk(id: string) { return this.vendorPerks.delete(id); }
  private perkPrice(vendorId: string, goodId: string, cents: number) {
    const v = this.vendors.list.get(vendorId), at = this.vendorPos.get(vendorId); if (!v) return cents;
    let best = cents;
    for (const p of this.vendorPerks.values()) {
      if (p.flag && !this.flags.has(p.flag)) continue;
      if (p.vendors && !p.vendors.includes(vendorId) && !p.vendors.includes(this.vendorBrand.get(vendorId) ?? '')) continue; // by vendor id or brand
      if (p.where && (!at || Math.hypot(at.x - p.where.x, at.z - p.where.z) > p.where.r)) continue;
      if (p.kinds && !p.kinds.includes(v.kind)) continue;
      if (p.goods && !p.goods.includes(goodId)) continue;
      best = Math.min(best, p.free ? 0 : Math.round(cents * (1 - (p.discount ?? 0))));
    }
    return best;
  }
  /** A dialogue choice that costs money (Vito's $200): the runtime gates the choice on canAfford and charges with pay. */
  canAfford(cents: number) { return !!this.player && this.inv.ensure(this.player.lead).money >= cents; }
  pay(cents: number, why: string) { return !!this.player && this.inv.spend(this.player.lead, cents, why); }
  /** Food and drink effects (bought or grabbed off the pavement). */
  private applyGood(g: { item?: string; heal?: number; stamina?: number; sober?: number; cool?: number }) {
    if (!this.player) return;
    const lead = this.player.lead, li = this.inv.ensure(lead);
    if (g.item) this.inv.give(lead, g.item, 1);
    if (g.heal) this.healthSys.heal(this.player.id, g.heal);
    if (g.stamina) li.stamina.value = Math.min(li.stamina.max, li.stamina.value + g.stamina);
    if (g.sober) li.intox = Math.max(0, li.intox - g.sober);
    if (g.cool) this.coolUntil = Math.max(this.coolUntil, this.time) + g.cool * 1800;
  }
  private goodName(id: string) { const n = id.split('.').pop() ?? id; return n.replace(/_/g, ' ').replace(/\b(rain only)\b/, '').trim(); }
  /** a police unit (not down or leaving) within r metres */
  private copNear(x: number, z: number, r: number) { for (const u of this.policeSys.units.values()) if (u.state !== 'down' && u.state !== 'leave' && Math.hypot(u.x - x, u.z - z) < r) return u; return null; }
  /** the monte lookout sees a uniform at 40 m: no new deals, and a deal on the table is swept up with your stake */
  static MONTE_LOOKOUT = 40;
  /** carts that go over (a hot-dog cart; not a newsstand, a shoeshine box or a peddler's coat) and what knocks them */
  static CARTS: readonly VendorKind[] = ['hot_dog', 'pretzel_knish', 'italian_ice', 'nut_roaster', 'coffee_cart', 'fruit_stand', 'flower_stand'];
  static CART_BUMP = { radius: 1.1, playerSpeed: 4.5, npcSpeed: 4 } as const;
  /** goods on the pavement after a cart goes over: grab one (free; petty theft if the vendor's standing over it) */
  readonly spills = new Map<string, { vendor: string; good: string; x: number; z: number; until: number }>();
  private spillSeq = 0;
  static SPILL = { max: 3, seconds: 90, ownerR: 6 } as const;
  private updateStreetVendors() {
    if (!this.player || !this.vendorPos.size) return;
    const p = this.player.position(), R = Gameplay.CART_BUMP, nowH = this.economy.nowH();
    // monte crews bolt when a uniform turns up: a stake on the table goes with them
    for (const [dealId, d] of [...this.monteDeals]) {
      const at = this.vendorPos.get(d.vendor);
      if (at && this.copNear(at.x, at.z, Gameplay.MONTE_LOOKOUT)) {
        this.monteDeals.delete(dealId);
        const v = this.vendors.list.get(d.vendor); if (v) this.vendors.overturn(v, nowH, 1); // gone for the hour
        this.emit('notice', { kind: 'monteScatter', vendor: d.vendor, lost: d.deal.stake });
        this.simLike?.vendorNotice?.({ kind: 'monteScatter', vendor: d.vendor });
      }
    }
    for (const [id, at] of this.vendorPos) {
      const v = this.vendors.list.get(id); if (!v || !Gameplay.CARTS.includes(v.kind) || !this.vendors.open(v, nowH)) continue;
      // the player sprinting through it on foot
      if (!this.pc.vehicle && this.pc.speed >= R.playerSpeed && Math.hypot(p[0] - at.x, p[2] - at.z) < R.radius) { this.cartHit(id, { by: 'player', speed: this.pc.speed }); continue; }
      // someone fleeing through it (a chase quarry, a brawler legging it)
      for (const a of this.ai.agents.values()) {
        if (!a.alive || Math.hypot(a.pos[0] - at.x, a.pos[2] - at.z) >= R.radius) continue;
        const sp = this.measuredSpeed(a.id); if (sp !== null && sp >= R.npcSpeed) { this.cartHit(id, { by: 'npc', speed: sp }); break; }
      }
    }
    for (const [sid, sp] of this.spills) if (this.time > sp.until) this.spills.delete(sid);
  }
  /** Goods spilled within 1.5 m of the player, nearest first. */
  nearestSpill(x: number, z: number, r = 1.5) {
    let best: string | null = null, bd = r;
    for (const [sid, sp] of this.spills) { const d = Math.hypot(sp.x - x, sp.z - z); if (d < bd) { bd = d; best = sid; } }
    return best;
  }
  /** Pick a spilled good up off the pavement and eat or pocket it. With the vendor within 6 m it's a (petty) theft. */
  grabSpill(sid: string) {
    const sp = this.spills.get(sid); if (!sp || !this.player) return false;
    const v = this.vendors.list.get(sp.vendor); const g = v ? this.vendorMenus[v.kind].find((x) => x.id === sp.good) : undefined;
    this.spills.delete(sid);
    if (g) this.applyGood(g);
    const at = this.vendorPos.get(sp.vendor), p = this.player.position();
    const owner = at && Math.hypot(at.x - p[0], at.z - p[2]) < Gameplay.SPILL.ownerR && (this.vendorPed.get(sp.vendor) === undefined || !this.brawls.has(`brawl:${this.vendorPed.get(sp.vendor)}`));
    if (owner) this.crime('theft', { victim: sp.vendor, noise: 6 });
    this.emit('notice', { kind: 'spillGrabbed', vendor: sp.vendor, good: sp.good, theft: !!owner, eatSeconds: g?.eatSeconds ?? 0 });
    return true;
  }
  cartHit(id: string, o: { by: 'player' | 'car' | 'npc'; speed: number; driving?: boolean }) {
    const v = this.vendors.list.get(id); if (!v || o.speed < 3 || !this.vendors.open(v, this.economy.nowH())) return false;
    this.vendors.overturn(v, this.economy.nowH(), 2);
    const at0 = this.vendorPos.get(id), goods = this.vendorMenus[v.kind].filter((g) => !g.rainOnly);
    const spilled: string[] = [];
    if (at0) for (let i = 0; i < Math.min(Gameplay.SPILL.max, goods.length); i++) {
      const g = goods[this.rng.int(0, goods.length - 1)], a = this.rng.next() * Math.PI * 2, r = 0.6 + this.rng.next() * 0.9;
      const sid = `spill${++this.spillSeq}`; this.spills.set(sid, { vendor: id, good: g.id, x: at0.x + Math.cos(a) * r, z: at0.z + Math.sin(a) * r, until: this.time + Gameplay.SPILL.seconds }); spilled.push(sid);
    }
    this.emit('notice', { kind: 'cartOverturned', vendor: id, by: o.by, spill: this.vendorMenus[v.kind].map((g) => g.id), spills: spilled.map((sid) => ({ id: sid, ...this.spills.get(sid)! })) });
    this.simLike?.vendorNotice?.({ kind: 'cartOverturned', vendor: id });
    if (o.by === 'player') { const at = this.vendorPos.get(id); this.crime('reckless', { victim: id, noise: 20, at: at && this.player ? [at.x, this.player.position()[1], at.z] : undefined }); }
    return true;
  }
  /** Three-card monte: put the stake down and watch the deal. Returns the deal (with the tell timing for the UI). */
  monteDeal(id: string, stakeCents: number) {
    const v = this.vendors.list.get(id); if (!v || v.kind !== 'monte' || !this.player) return null;
    if (!this.vendors.open(v, this.economy.nowH())) return null;
    { const at = this.vendorPos.get(id); if (at && this.copNear(at.x, at.z, Gameplay.MONTE_LOOKOUT)) { this.emit('notice', { kind: 'monteLookout', vendor: id }); return null; } }
    const m = this.montes.get(id) ?? (this.montes.set(id, new Monte(this.rng)), this.montes.get(id)!);
    const li = this.inv.ensure(this.player.lead);
    // the eye for the palm: the better of stealth and perception (Read the Room helps), dulled by drink
    const eye = Math.max(0, Math.min(1, Math.max((li.skills.stealth ?? 50) / 100, this.perception()) * (1 - li.intox)));
    const d = m.deal(stakeCents, eye); if (!d) return null;
    if (!this.inv.spend(this.player.lead, stakeCents, 'monte')) return null;
    this.monteDeals.set(d.id, { vendor: id, deal: d });
    return { dealId: d.id, stake: d.stake, dealSeconds: MONTE.dealSeconds, tellAt: d.tellAt, tellWindow: d.tellWindow, shownQueen: d.shownQueen };
  }
  /** Point at a card; `pressedAt` = when (s into the deal) the player pressed to follow the bent corner, or null. */
  montePick(dealId: number, card: 0 | 1 | 2, pressedAt: number | null) {
    const r = this.monteDeals.get(dealId); if (!r || !this.player) return null;
    this.monteDeals.delete(dealId);
    const res = this.montes.get(r.vendor)!.pick(r.deal, card, pressedAt);
    if (res.won) this.inv.addMoney(this.player.lead, r.deal.stake * 2, 'monte');
    if (res.folded) { this.emit('notice', { kind: 'monteFolded', vendor: r.vendor }); this.simLike?.vendorNotice?.({ kind: 'monteFolded', vendor: r.vendor }); }
    return res;
  }

  // ------------------------------------------------------------------ sidewalk bumps (sim's pedBumped)
  /**
   * Barging through a 1974 sidewalk crowd (vs GTA V's shoulder-barge reactions, RDR2's jostle):
   *  - an angry pedestrian shoves back 35% of the time: a 0.5 s stumble for the player;
   *  - knocking someone down is `reckless` (mild, only if seen); three inside 30 s are one complaint; an `assault` only when somebody is thrown down hard, again and again.
   * A brush costs nothing. The sim plays the reactions and the get-up.
   */
  // ------------------------------------------------------------------ greet / antagonize (RDR2-style street talk)
  /**
   * Who's close enough to talk to: a sim pedestrian within 2.5 m, alive, going about their day (not fleeing,
   * fighting or down). Never a child (none exist; safety net).
   */
  nearestGreetable(r = 2.5) {
    if (!this.player) return null;
    const p = this.player.position(), peds = (this.simLike ?? (this.sim as unknown as SimLike | undefined))?.peds ?? [];
    let best: (typeof peds)[number] | null = null, bd = r;
    for (const q of peds) {
      // distance first: the street is a few hundred peds and this runs every frame; the id strings are built only for the few in reach
      const d = Math.hypot(q.x - p[0], q.z - p[2]); if (!(d < bd) || Math.abs(q.y - p[1]) > 2.2) continue; // (nobody says hello from a roof to the sidewalk, M8)
      const s = q.state;
      if (s === 'dead' || s === 'flee' || s === 'down' || s === 'cower' || s === 'angry' || s === 'fight' || this.childPeds.has(`ped:${q.id}`) || this.brawls.has(`brawl:${q.id}`)) continue;
      bd = d; best = q;
    }
    return best;
  }
  /** per ped: when the player last greeted / mouthed off at them (game s), and how many taunts in a row */
  private rapport = new Map<number, { greetedAt: number; tauntedAt: number; taunts: number; shovedAt?: number }>();
  static TALK = { tauntWindow: 30, remembered: 600, toughNerve: 0.55, shoveAfter: 2, brawlAfter: 3, ignoreChance: 0.4 } as const;
  private talkTarget(id?: string) {
    if (!this.player) return null;
    const peds = (this.simLike ?? (this.sim as unknown as SimLike | undefined))?.peds ?? [];
    const n = id ? simPedNumber(id) : this.nearestGreetable()?.id;
    const q = n === undefined ? null : peds.find((x) => x.id === n) ?? null;
    if (!q) return null;
    const p = this.player.position(); if (Math.hypot(q.x - p[0], q.z - p[2]) > 3.5) return null;
    return q;
  }
  private replyBark(q: { id: number; archetype: string; x: number; y: number; z: number }, context: string, mood: string, recall: string | null = null) {
    // the same shape as sim's pedGreets, so narrative's pools (barks.<archetype>, contexts greet | greet_known |
    // antagonize | fear | complain) voice both; `ignore` is a look and nothing said
    const pool = `barks.${q.archetype.replace(/^npc\./, '')}`;
    this.emit('bark', { id: `ped:${q.id}`, bark: pool, pool, context, mood, recall, archetype: q.archetype, at: [q.x, q.y, q.z] });
    this.emit('pedReply', { id: `ped:${q.id}`, context, mood, recall, archetype: q.archetype });
    return { context, mood };
  }
  /**
   * Say hello. The answer comes from what this person and this block know of you: someone you mouthed off at
   * in the last ten minutes snaps back or shies away; on a block that resents you (sim reputation ≤ -3) they
   * complain or keep clear; on one that likes you (≥ 2.5), or someone you've greeted before, it's a warm hello;
   * otherwise a nod, and four in ten New Yorkers don't answer at all. Player line: `bark {bark: 'barks.player_greet'}`.
   */
  greet(id?: string) {
    const q = this.talkTarget(id); if (!q || !this.player) return null;
    const r = this.rapport.get(q.id) ?? { greetedAt: -Infinity, tauntedAt: -Infinity, taunts: 0 };
    const rep = this.reputation(q.x, q.z).score, T = Gameplay.TALK, tough = q.nerve >= T.toughNerve;
    const p = this.player.position();
    this.emit('bark', { id: this.player.id, lead: this.leadTag(), bark: 'barks.player_greet', context: rep >= 2.5 || this.time - r.greetedAt < T.remembered ? 'warm' : 'plain', at: p, to: `ped:${q.id}` });
    let out: { context: string; mood: string };
    if (this.time - r.tauntedAt < T.remembered) out = this.replyBark(q, tough ? 'antagonize' : 'fear', tough ? 'angry' : 'scared', 'antagonized');
    else if (rep <= -3) out = this.replyBark(q, tough ? 'complain' : 'fear', tough ? 'sour' : 'wary', null);
    else if (rep >= 2.5 || this.time - r.greetedAt < T.remembered) out = this.replyBark(q, 'greet_known', 'friendly', rep >= 2.5 ? 'block' : 'greeted');
    else if (this.rng.chance(T.ignoreChance)) out = this.replyBark(q, 'ignore', 'neutral');
    else out = this.replyBark(q, 'greet', 'neutral');
    if (out.context !== 'ignore') this.simLike?.pedAct?.(q.id, out.context === 'fear' ? 'flinch' : 'nod', 1.2);
    r.greetedAt = this.time; r.taunts = 0; this.rapport.set(q.id, r);
    return { target: `ped:${q.id}`, ...out };
  }
  /**
   * Mouth off. Shy people back away; steady ones give it back. Keep at it with a steady one and they shove you
   * (the second taunt in 30 s), then square up (the third: a street fight, which they start, so no crime on
   * you unless you're the one who swings first outside it). With a gun out it's menacing, a crime. The street
   * remembers either way (sim `remember('bumped')`, a small mark against you, with this ped's personal memory).
   * Player line: `bark {bark: 'barks.player_antagonize'}`.
   */
  antagonize(id?: string) {
    const q = this.talkTarget(id); if (!q || !this.player) return null;
    const T = Gameplay.TALK, tough = q.nerve >= T.toughNerve, p = this.player.position();
    const r = this.rapport.get(q.id) ?? { greetedAt: -Infinity, tauntedAt: -Infinity, taunts: 0 };
    r.taunts = this.time - r.tauntedAt < T.tauntWindow ? r.taunts + 1 : 1; r.tauntedAt = this.time; this.rapport.set(q.id, r);
    this.emit('bark', { id: this.player.id, lead: this.leadTag(), bark: 'barks.player_antagonize', context: r.taunts > 1 ? 'again' : 'first', at: p, to: `ped:${q.id}` });
    const armed = this.pc.weapon !== 'weapon.fists';
    if (this.isCopPed(q.id)) {
      // a beat cop doesn't shove, fight or run: he warns you, then it's a stop (menacing in front of an officer)
      const stop = armed || r.taunts >= T.brawlAfter;
      if (stop) this.crime('menacing', { victim: `ped:${q.id}`, at: [q.x, q.y, q.z], noise: 8 });
      else this.remember(this.tauntKind(), [q.x, q.y, q.z], `ped:${q.id}`);
      const out = stop ? this.replyBark(q, 'cop_stop', 'stern', armed ? 'violence' : null) : this.replyBark(q, 'antagonize', 'warning');
      return { target: `ped:${q.id}`, ...out, escalated: stop ? 'stop' as const : 'none' as const };
    }
    if (armed) this.crime('menacing', { victim: `ped:${q.id}`, at: [q.x, q.y, q.z], noise: 8 });
    else this.remember(this.tauntKind(), [q.x, q.y, q.z], `ped:${q.id}`);
    if (!tough || armed) {
      const out = this.replyBark(q, 'fear', 'scared');
      this.simLike?.setGoal?.(q.id, { kind: 'goto', x: q.x + (q.x - p[0]) * 4, z: q.z + (q.z - p[2]) * 4, speed: armed ? 4 : 1.8, urgent: armed });
      return { target: `ped:${q.id}`, ...out, escalated: 'none' as const };
    }
    const out = this.replyBark(q, 'antagonize', 'angry');
    if (r.taunts >= T.brawlAfter && this.startBrawl(q.id, 'provoked')) return { target: `ped:${q.id}`, ...out, escalated: 'brawl' as const };
    if (r.taunts >= T.shoveAfter) {
      this.simLike?.pedAct?.(q.id, 'shove', 0.9);
      this.stumbleUntil = Math.max(this.stumbleUntil, this.time + Gameplay.BUMP.shoveStumble);
      r.shovedAt = this.time;
      this.emit('notice', { kind: 'shovedBack', by: `ped:${q.id}`, provoked: true });
      return { target: `ped:${q.id}`, ...out, escalated: 'shove' as const };
    }
    this.simLike?.pedAct?.(q.id, 'square_up', 1.5);
    return { target: `ped:${q.id}`, ...out, escalated: 'none' as const };
  }
  /** a foot patrolman (sim lists him under `police` with his ped id as agentId; archetype as a fallback) */
  isCopPed(n: number) {
    const sim = this.simLike ?? (this.sim as unknown as SimLike | undefined);
    return !!sim?.police?.some((u) => u.kind === 'foot' && u.agentId === n) || /cop|patrol|police/.test(sim?.peds?.find((x) => x.id === n)?.archetype ?? '');
  }
  /**
   * What a taunt is to the street: sim's 'insulted' (agreed 2026-12-02) once sim lists it in `memoryKinds`; until
   * then 'bumped', the nearest kind sim already weighs (an unknown kind would poison its block score).
   */
  private tauntKind(): SimMemKind { const k = (this.memorySim() as { memoryKinds?: readonly string[] } | null)?.memoryKinds; return k?.includes('insulted') ? 'insulted' : 'bumped'; }
  /** the lead as narrative tags lines: 'char.teddy_arce' -> 'teddy' */
  private leadTag() { return (this.player?.lead ?? '').replace(/^char\./, '').split('_')[0]; }
  static SORRY = { window: 8, brawlGrace: 5 } as const;
  /** Someone who shoved you in the last 8 s, or a street fight in its first 5 s: the button offers an apology. */
  private apologyTarget(): string | null {
    if (!this.player) return null;
    const p = this.player.position();
    for (const [id, b] of this.brawls) {
      const a = this.ai.agents.get(id);
      if (a?.alive && b.until - this.time > Gameplay.BRAWL.seconds - Gameplay.SORRY.brawlGrace && Math.hypot(a.pos[0] - p[0], a.pos[2] - p[2]) < 3.5) return `ped:${b.pedId}`;
    }
    for (const [n, r] of this.rapport) if (r.shovedAt !== undefined && this.time - r.shovedAt < Gameplay.SORRY.window && this.talkTarget(`ped:${n}`)) return `ped:${n}`;
    return null;
  }
  /**
   * Back down. Accepted (more likely from the calmer, the fewer taunts, and on a block that doesn't resent you):
   * the taunts are forgotten and a fight in its first seconds ends ('calmed'). Rejected: a parting shot and they
   * walk off; a fight carries on. Player line `bark {bark: 'barks.player_apologise', lead}`; reply
   * `accept_apology` | `reject_apology`. The street doesn't hold a climb-down against you.
   */
  apologise(id?: string) {
    if (!this.player) return null;
    const n = id ? simPedNumber(id) : undefined; if (n === undefined) return null;
    const b = this.brawls.get(`brawl:${n}`), r = this.rapport.get(n) ?? { greetedAt: -Infinity, tauntedAt: -Infinity, taunts: 0 };
    const peds = (this.simLike ?? (this.sim as unknown as SimLike | undefined))?.peds ?? [];
    const q = peds.find((x) => x.id === n) ?? (b ? (() => { const a = this.ai.agents.get(`brawl:${n}`)!; return { id: n, archetype: b.archetype ?? 'npc.passerby', x: a.pos[0], y: a.pos[1], z: a.pos[2], nerve: 0.8 }; })() : null);
    if (!q) return null;
    const p = this.player.position();
    this.emit('bark', { id: this.player.id, lead: this.leadTag(), bark: 'barks.player_apologise', context: b ? 'fight' : 'shove', at: p, to: `ped:${n}` });
    const rep = this.reputation(q.x, q.z).score;
    const chance = Math.max(0.1, Math.min(0.9, 0.85 - 0.35 * Math.max(0, q.nerve - 0.5) - 0.15 * Math.max(0, r.taunts - 1) - (rep <= -3 ? 0.25 : 0) - (b ? 0.15 : 0)));
    const ok = this.rng.chance(chance);
    const out = this.replyBark(q as any, ok ? 'accept_apology' : 'reject_apology', ok ? 'grudging' : 'contemptuous');
    if (ok) {
      r.taunts = 0; r.shovedAt = undefined; r.tauntedAt = -Infinity; this.rapport.set(n, r);
      if (b) b.until = this.time; // updateBrawls hands them back to sim next frame ('calmed')
    } else { r.shovedAt = undefined; this.rapport.set(n, r); if (!b) this.simLike?.setGoal?.(n, { kind: 'goto', x: q.x + (q.x - p[0]) * 3, z: q.z + (q.z - p[2]) * 3, speed: 1.6 }); }
    return { target: `ped:${n}`, accepted: ok, chance, ...out };
  }
  // ---- the one use button on pad and keyboard, matching UI's touch: tap = main verb, hold 0.45 s = alternate
  static HOLD_ALT = 0.4; // UI's touch long-press (radial fill), oversight 2026-12-02
  private useBtn = { down: false, t: 0, fired: false };
  /**
   * Call every frame with whether `use` (F / pad Y) is held. With no alternate on offer the main verb fires on the
   * press (no added latency for "Get out"); with one, a release before 0.45 s fires the main verb and reaching
   * 0.45 s fires the alternate at once, with nothing on release. Returns what fired this frame.
   */
  useButton(held: boolean, dt: number): 'main' | 'alt' | null {
    const u = this.useBtn;
    if (held && !u.down) { u.down = true; u.t = 0; u.fired = false; if (!this.contextAction()?.alt) { u.fired = true; this.doContextAction(this.moveDirHint()); return 'main'; } return null; }
    if (held && u.down) { u.t += dt; if (!u.fired && u.t >= Gameplay.HOLD_ALT) { u.fired = true; this.doAltContextAction(); return 'alt'; } return null; }
    if (!held && u.down) { u.down = false; if (!u.fired) { u.fired = true; this.doContextAction(this.moveDirHint()); return 'main'; } }
    return null;
  }
  private moveDirHint(): [number, number] | null { return null; }
  /** For UI's radial fill on pad and keys: how far into the hold for the alternate (0..1), while `use` is down and an alternate is on offer. */
  useHold() { const u = this.useBtn; if (!u.down || u.fired) return null; const c = this.contextAction(); return c?.alt ? { progress: Math.min(1, u.t / Gameplay.HOLD_ALT), main: c.label, alt: c.alt.label } : null; }
  /** The prompt chip: "Say hello · Hold [F] Mouth off" ([Y] on pad); just the label when there's no alternate. */
  contextPrompt(glyph = this.keyGlyph('use')) {
    const c = this.contextActionFrame(); if (!c) return null;
    return c.alt ? `${c.label} · Hold [${glyph}] ${c.alt.label}` : c.label;
  }
  /** The alternate on the context button (hold on touch, a second key elsewhere): mouth off instead of hello. */
  doAltContextAction() { const a = this.contextAction(); if (a?.alt) this.teach.did('alt_talk'); if ((a?.alt?.kind as string) === 'payWitness' && a?.target) { this.payWitness(a.target, Gameplay.WITNESS_BRIBE); return null; } /* the bribe's outcome goes out on the witness event */ if (a?.alt?.kind === 'surrender') { this.surrender(true); return null; } return a?.alt?.kind === 'antagonize' ? this.antagonize(a.target) : null; }
  static BUMP = { shoveBack: 0.35, shoveStumble: 0.5, /** knocking people over by running: nobody calls the police for one or two (a crowded sidewalk, and he was in a hurry) */ recklessAfter: 3, assaultAfter: 6, window: 30 } as const;
  private shoves = new Map<string, number[]>();
  // ------------------------------------------------------------------ brawlers (sim's releasePed hand-off)
  /** Chance a vendor swings back when robbed unarmed (the hot-dog man; peddlers and the monte crew run). */
  static FIGHT_BACK: Partial<Record<VendorKind, number>> = { hot_dog: 0.5, pretzel_knish: 0.3, newsstand: 0.35, fruit_stand: 0.3, coffee_cart: 0.25 };
  /** A street fight lasts until someone's down, the brawler loses heart, the player walks off (25 m) or 30 s pass. */
  static BRAWL = { seconds: 30, walkAway: 25, hp: 55 } as const;
  readonly brawls = new Map<string, { pedId: number; until: number; reason: 'shoved' | 'robbed' | 'provoked'; archetype?: string }>();
  /** sim's last straw (grudge 3): a ped shoved the player. For CONFRONT.window s the player may shove back (a brawl he
   *  started, so no crime) or hit him (the same); walking off lets it go, and sim lowers his grudge itself. */
  static CONFRONT = { window: 6, reach: 2.5 } as const;
  /** close enough to a running witness to lean on him or pay him (m); what a bribe on the street costs (cents) */
  static WITNESS_REACH = 2.5; static WITNESS_BRIBE = 2000;
  private witnessCaught = new Set<string>();
  /** a witness's line, by narrative's keys (M1 o7b `witness.lines`: start, run, intimidate, payWitness, caught, called); the engine picks the text */
  private witnessBark(ped: string | undefined, line: 'start' | 'run' | 'intimidate' | 'payWitness' | 'caught' | 'called') {
    if (!ped) return; const q = this.port.ped(ped);
    this.emit('bark', { id: ped, pool: 'witness', line, bark: line, at: q ? [q.x, q.y, q.z] : null });
  }
  readonly confronts = new Map<number, number>();
  private onConfront(e: { id: number; act: string; target: string; x: number; z: number }) {
    if (e.target !== 'player' || !this.player) return;
    // he has had enough and swings: that is a fight, and he began it
    if (e.act === 'swing') { if (this.startBrawl(Number(e.id), 'provoked')) this.swung.set(`brawl:${e.id}`, this.time); return; }
    this.confronts.set(Number(e.id), this.time);
    this.emit('notice', { kind: 'confronted', ped: `ped:${e.id}`, act: e.act, at: [e.x, 0, e.z] });
    this.emit('melee', { kind: 'stagger', target: this.player.id, attacker: `ped:${e.id}`, light: true }); // the shove lands: a half-step back
  }
  /** the ped who just shoved you, if he's still in reach and the moment hasn't passed */
  private confrontedBy(): { pedId: number } | null {
    const p = this.player?.position(); if (!p) return null;
    for (const [pedId, t] of this.confronts) {
      if (this.time - t > Gameplay.CONFRONT.window) { this.confronts.delete(pedId); continue; }
      const q = this.port.ped(String(pedId)); if (q && Math.hypot(q.x - p[0], q.z - p[2]) <= Gameplay.CONFRONT.reach) return { pedId };
    }
    return null;
  }
  /** Take a ped over from the sim as a fist fighter (non-lethal fists; the brawler started it, so no crime for the player). */
  startBrawl(pedId: number, reason: 'shoved' | 'robbed' | 'provoked') {
    const sim = this.simLike; if (!sim?.releasePed || !this.player) return false;
    const id = `brawl:${pedId}`; if (this.brawls.has(id)) return false;
    const q = this.port.ped(String(pedId)) ?? this.port.ped(`ped:${pedId}`); if (!q || q.child) return false; // safety net: no children exist
    if (!sim.releasePed(pedId)) return false;
    if (!this.spawnCombatant({ id, faction: 'hood', squad: id, pos: [q.x, q.y, q.z], weapon: null, melee: 'weapon.fists', hp: Gameplay.BRAWL.hp })) { sim.reclaimPed?.(pedId); return false; }
    const p = this.player.position(); this.ai.alert(id, [p[0], p[2]], 'player');
    const archetype = sim.peds?.find((x) => x.id === pedId)?.archetype; // kept for their lines while gameplay drives them
    this.brawls.set(id, { pedId, until: this.time + Gameplay.BRAWL.seconds, reason, archetype });
    this.emit('notice', { kind: 'brawl', id, pedId, reason });
    return true;
  }
  /** the phoned cab: past two minutes he is told that it is stuck, once (sim: 14 of 200 calls, when nothing moves) */
  private updateCab() { const c = this.cab; if (c?.state === 'called' && !c.late && this.time - (c.since ?? this.time) > 120) { c.late = true; this.emit('cab', { kind: 'late', cabId: c.id }); } }
  private updateBrawls() {
    const sim = this.simLike; if (!sim || !this.player) return;
    const p = this.player.position();
    for (const [id, b] of [...this.brawls]) {
      const a = this.ai.agents.get(id);
      if (!a || !a.alive) { this.brawls.delete(id); (sim as any).kill?.(b.pedId); continue; }
      const far = Math.hypot(a.pos[0] - p[0], a.pos[2] - p[2]) > Gameplay.BRAWL.walkAway;
      const done = this.time >= b.until || far || a.state === 'flee' || a.state === 'surrender' || a.knockedOut;
      if (done) {
        this.brawls.delete(id); this.ai.remove(id); this.melee.remove(id); this.actors.delete(id);
        sim.reclaimPed?.(b.pedId); this.emit('notice', { kind: 'brawlOver', id, pedId: b.pedId, how: a.knockedOut ? 'down' : far ? 'walkedOff' : a.state === 'flee' ? 'ran' : 'calmed' });
        continue;
      }
      sim.moveReleasedPed?.(b.pedId, a.pos[0], a.pos[2], a.yaw ?? 0, Math.hypot(a.vel?.[0] ?? 0, a.vel?.[1] ?? 0));
    }
  }
  private knockdowns: number[] = []; private complained = -1e9;
  onPedBumped(e: { id: string | number; kind: 'brush' | 'stumble' | 'knockdown'; response: 'angry' | 'frightened' | 'annoyed' | 'none'; x: number; z: number; by?: string; /** he fell hard, or was thrown (movement, sim) */ hard?: boolean }) {
    if (!this.player || (e.by && e.by !== this.player.id && e.by !== 'player')) return;
    const id = `${e.id}`;
    if (this.childPeds.has(id)) return; // safety net (no children exist)
    if (e.response === 'angry' && this.rng.chance(Gameplay.BUMP.shoveBack)) {
      this.stumbleUntil = Math.max(this.stumbleUntil, this.time + Gameplay.BUMP.shoveStumble);
      this.emit('notice', { kind: 'shovedBack', by: id });
      if (!Number.isNaN(Number(id))) this.simLike?.pedAct?.(Number(id), 'shove', 0.9);
      const n = (this.shoves.get(id) ?? []).filter((t) => this.time - t < 60); n.push(this.time); this.shoves.set(id, n);
      if (n.length >= 2 && !Number.isNaN(Number(id))) this.startBrawl(Number(id), 'shoved');
    }
    if (e.kind === 'knockdown') {
      this.knockdowns = this.knockdowns.filter((t) => this.time - t < Gameplay.BUMP.window); this.knockdowns.push(this.time);
      const at: V3 = [e.x, this.player.position()[1], e.z];
      // running into people is no assault (movement's rule): one complaint for a run through a crowd, not one for each; more only for who is thrown down hard, again and again
      const n = this.knockdowns.length, B = Gameplay.BUMP; if (e.hard && n >= B.assaultAfter) this.crime('assault', { victim: id, at, noise: 6 });
      else if (n >= B.recklessAfter && this.time - this.complained >= B.window) { this.complained = this.time; this.crime('reckless', { victim: id, at, noise: 6 }); }
    }
  }

  // ------------------------------------------------------------------ the tackle (foot-chase finisher)
  /** Mission chase quarries: who can be tackled to finish a chase, from how close, and whether it's lawful
   *  (a purse snatcher or a bail skip: no crime; a bystander: assault). Set by the mission runtime. */
  /** measured ground speed (m/s, smoothed over about 0.3 s) of AI agents within 30 m of the player: tackles read it */
  private speeds = new Map<string, { x: number; z: number; v: number }>();
  private sampleSpeeds(dt: number) {
    if (dt <= 0 || !this.player) return;
    const p = this.player.position(), k = Math.min(1, dt / 0.3);
    for (const a of this.ai.agents.values()) {
      if (Math.abs(a.pos[0] - p[0]) > 30 || Math.abs(a.pos[2] - p[2]) > 30) { this.speeds.delete(a.id); continue; }
      const s = this.speeds.get(a.id);
      if (!s) { this.speeds.set(a.id, { x: a.pos[0], z: a.pos[2], v: NaN }); continue; }
      const inst = Math.hypot(a.pos[0] - s.x, a.pos[2] - s.z) / dt;
      s.v = Number.isNaN(s.v) ? inst : s.v + (inst - s.v) * k; s.x = a.pos[0]; s.z = a.pos[2];
    }
  }
  /** Measured speed of an agent near the player, or null before two samples. */
  measuredSpeed(id: string) { const v = this.speeds.get(id)?.v; return v === undefined || Number.isNaN(v) ? null : v; }
  readonly chaseTargets = new Map<string, { catchDistanceM: number; lawful: boolean; noBolt: boolean }>();
  /** `noBolt`: once restrained, never tries to break free (a story walk, e.g. M26 o8c). */
  setChaseTarget(id: string, o: { catchDistanceM?: number; lawful?: boolean; noBolt?: boolean } = {}) { this.chaseTargets.set(id, { catchDistanceM: o.catchDistanceM ?? TACKLE.reach, lawful: o.lawful ?? true, noBolt: !!o.noBolt }); }
  clearChaseTarget(id: string) { this.chaseTargets.delete(id); }
  private stumbleUntil = -1;
  private tackleRecover: { id: string; at: number }[] = [];
  /** Who a tackle would go for right now: a chase quarry first, else anyone in the cone (police heat applies). */
  tackleTarget(): { id: string; dist: number; quarry: boolean } | null {
    if (!this.player) return null;
    const p = this.player.position(), yaw = yawOf(this.player.aim().dir), touch = this.pc.device === 'touch';
    const reach = touch ? TACKLE.touchReach : TACKLE.reach, cone = ((touch ? TACKLE.touchConeDeg : TACKLE.coneDeg) / 2) * Math.PI / 180;
    let best: { id: string; dist: number; quarry: boolean } | null = null;
    for (const a of this.actors.values()) {
      if (a.id === this.player.id || a.kind === 'player') continue;
      // distance first: nearly every actor is out of reach, so the health and restraint lookups run for the few that aren't
      const q = a.pos(), dx = q[0] - p[0], dz = q[2] - p[2], d = Math.hypot(dx, dz);
      const ct = this.chaseTargets.get(a.id);
      if (d > (ct ? Math.max(reach, ct.catchDistanceM) : reach)) continue;
      const h = this.healthSys.state(a.id); if (!h || h.dead) continue;
      if (this.ai.agents.get(a.id)?.knockedOut || this.restrained.has(a.id)) continue;
      // facing: forward is (-sin yaw, -cos yaw)
      const ang = Math.acos(Math.max(-1, Math.min(1, (-Math.sin(yaw) * dx - Math.cos(yaw) * dz) / Math.max(1e-6, d))));
      if (ang > cone && d > 0.8) continue;
      const cand = { id: a.id, dist: d, quarry: !!ct };
      if (!best || (cand.quarry && !best.quarry) || (cand.quarry === best.quarry && d < best.dist)) best = cand;
    }
    return best;
  }
  /**
   * Dive at the legs. Non-lethal: 5 hp (never below 1), the quarry is down 4 s (pinned 3 s). A miss: you sprawl
   * for 0.9 s. Tackling a bystander is an assault (a cop: assaulting an officer); a lawful chase quarry is a
   * citizen's arrest, no crime. Emits `tackle {target, hit, quarry}`, the hook for narrative's `finish: "tackle"`.
   */
  tackle(): { hit: boolean; target: string | null; reason?: string } {
    if (!this.player) return { hit: false, target: null, reason: 'no player' };
    if (this.time < this.stumbleUntil) return { hit: false, target: null, reason: 'down' };
    const t = this.tackleTarget(), v = this.canTackle(!!t?.quarry); if (!v.ok) return { hit: false, target: null, reason: v.reason };
    const st = this.inv.ensure(this.player.lead).stamina;
    st.value = Math.max(0, st.value - STAMINA_COST.tackle); if (st.value <= 0) st.exhausted = true;
    if (!t) { this.stumbleUntil = this.time + TACKLE.stumble; this.emit('tackle', { target: null, hit: false, quarry: false }); return { hit: false, target: null, reason: 'nobody in reach' }; }
    const agent = this.ai.agents.get(t.id);
    const quarrySpeed = this.measuredSpeed(t.id) ?? (agent ? (agent.state === 'flee' ? 5 : 1.5) : 4); // measured; the state guess only before two frames
    const chance = tackleChance({ sprinting: this.pc.sprinting, speed: this.pc.speed, quarrySpeed, strength: this.inv.ensure(this.player.lead).skills.strength ?? 50, s: this.moverState() });
    const hit = this.rng.chance(chance);
    const ct = this.chaseTargets.get(t.id), a = this.actors.get(t.id)!;
    // the act itself is seen whether it lands or not: when he is touched (at once, the man stood cowering before anybody was near him)
    const act = ct?.lawful ? null : () => this.crime(a.kind === 'cop' || this.policeSys.units.has(t.id) ? 'assault_officer' : 'assault', { victim: t.id, noise: 8 });
    if (!hit) act?.();
    // the run-in: from here to his back, with the man still running; nobody goes down before he is touched
    const me = this.player.position(), to = a.pos(), touchIn = Math.max(TACKLE.handsUpS, (t.dist - TACKLE.touchM) / TACKLE.gain), run = { yaw: Math.atan2(-(to[0] - me[0]), -(to[2] - me[2])), touchIn: +touchIn.toFixed(3), speed: +Math.min(9, Math.max(0, quarrySpeed) + Math.max(0, t.dist - TACKLE.touchM) / touchIn).toFixed(2), after: +Math.max(0.1, 0.4 * quarrySpeed - 0.2).toFixed(2) }; // (a man who only walked drops where he is, and the player stops at his feet, not in his legs)
    if (!hit) { this.stumbleUntil = this.time + TACKLE.stumble; this.emit('tackle', { target: t.id, hit: false, quarry: !!ct, chance, run }); return { hit: false, target: t.id }; }
    if (ct?.lawful) { const ap = a.pos(); this.remember('helped', ap); } // the street saw you stop a purse snatcher
    const hs = this.healthSys.state(t.id);
    if (hs) this.applyDamage(t.id, { amount: Math.min(TACKLE.damage, Math.max(0, hs.hp - 1)), type: 'melee', source: this.player.id });
    this.tackleLand.push({ id: t.id, agent: !!agent, at: this.time + touchIn, act }); this.stumbleUntil = this.time + touchIn + 0.6; // (one at a time)
    this.emit('tackle', { target: t.id, hit: true, quarry: !!ct, chance, pin: TACKLE.pin, stun: TACKLE.stun, run });
    if (ct) this.emit('notice', { kind: 'caught', target: t.id });
    return { hit: true, target: t.id };
  }
  private tackleLand: { id: string; agent: boolean; at: number; act: (() => void) | null }[] = [];
  private updateTackles() {
    for (const l of [...this.tackleLand]) if (this.time >= l.at) {
      this.tackleLand.splice(this.tackleLand.indexOf(l), 1);
      if (l.agent) { this.ai.knockOut(l.id); this.tackleRecover.push({ id: l.id, at: this.time + TACKLE.stun }); } else this.port.command(l.id, { type: 'anim', name: 'tackled' });
      this.emit('notice', { kind: 'tackleLanded', target: l.id }); l.act?.(); // (he is down before it is a crime: told first, he turned round to face it and fell the wrong way)
    }
    for (const r of [...this.tackleRecover]) if (this.time >= r.at) {
      this.tackleRecover.splice(this.tackleRecover.indexOf(r), 1);
      const a = this.ai.agents.get(r.id);
      // a chase quarry that was caught stays down for the mission to resolve; anyone else gets up and runs
      if (a && a.alive && !this.chaseTargets.has(r.id)) { a.knockedOut = false; a.state = 'flee'; }
    }
  }
  /** Quarries restrained (cuffs for a cop, a belt or rope for anyone else) and walking with the player, or loaded in a car. */
  readonly restrained = new Map<string, { car: string | null }>();
  static RESTRAIN_SECONDS = 2.5;
  /**
   * Breaking free (vs RDR2's prisoners): a restrained quarry on foot tries to bolt now and then, more often when the
   * escort lags (> 4 m) or the player draws a gun or fights. The player has BREAK_WINDOW s to mash the one button
   * (`holdOn`, BREAK_PRESSES presses; the same on touch). Fail and they're free and running: a chase target again.
   */
  static BREAK = { perSecond: 0.012, laggingMul: 4, distractedMul: 3, window: 1.5, presses: 4 } as const;
  /** A bolt in progress: who, when it ends, presses so far. */
  breakFree: { id: string; until: number; presses: number } | null = null;
  /** Mash to keep hold of a bolting quarry. */
  holdOn() {
    const b = this.breakFree; if (!b) return false;
    b.presses++;
    if (b.presses >= Gameplay.BREAK.presses) { this.breakFree = null; this.emit('notice', { kind: 'heldOn', target: b.id }); }
    return true;
  }
  /**
   * Restrain a tackled quarry within 2 m: they get up with their hands bound and walk beside you (escort) until
   * you put them in a car (`loadQuarry`). Only a downed chase quarry, never a bystander. Emits `notice {kind: 'restrained'}`.
   */
  restrain(id?: string) {
    if (!this.player || this.pc.carrying !== 'none') return false;
    const p = this.player.position();
    const target = id ?? [...this.chaseTargets.keys()].find((q) => { const a = this.ai.agents.get(q); return !!a && a.knockedOut && Math.hypot(a.pos[0] - p[0], a.pos[2] - p[2]) < 2; });
    const a = target ? this.ai.agents.get(target) : undefined;
    if (!target || !a || !a.alive || !a.knockedOut || !this.chaseTargets.has(target) || this.restrained.has(target)) return false;
    if (Math.hypot(a.pos[0] - p[0], a.pos[2] - p[2]) > 2) return false;
    this.restrained.set(target, { car: null });
    a.knockedOut = false; a.state = 'surrender'; a.firing = false;
    this.emit('notice', { kind: 'restrained', target, seconds: Gameplay.RESTRAIN_SECONDS });
    return true;
  }
  /** Put a restrained quarry in the back of a car within 3.5 m (the mission drives them in). */
  loadQuarry(carId: string, id?: string) {
    if (!this.player) return false;
    const c = this.cars.cars.get(carId); const p = this.player.position();
    if (!c || Math.hypot(c.x - p[0], c.z - p[2]) > 3.5) return false;
    const q = id ?? [...this.restrained.entries()].find(([, r]) => !r.car)?.[0];
    const r = q ? this.restrained.get(q) : undefined; if (!q || !r || r.car) return false;
    r.car = carId;
    this.emit('notice', { kind: 'quarryLoaded', target: q, car: carId });
    return true;
  }
  private updateEscorts(dt: number) {
    if (!this.player) return;
    const b = this.breakFree;
    if (b && this.time >= b.until) {
      // they're loose: running, and a chase target again (the tackle is back on the button)
      this.breakFree = null; this.restrained.delete(b.id);
      const a = this.ai.agents.get(b.id); if (a && a.alive) { a.state = 'flee'; a.knockedOut = false; }
      this.emit('notice', { kind: 'brokeFree', target: b.id });
    }
    const p = this.player.position();
    for (const [id, r] of this.restrained) {
      const a = this.ai.agents.get(id); if (!a || !a.alive) { this.restrained.delete(id); continue; }
      a.state = 'surrender'; a.firing = false;
      if (r.car) { const c = this.cars.cars.get(r.car); if (c) { a.pos[0] = c.x; a.pos[2] = c.z; } continue; }
      // walks a pace behind at the player's side (1.2 m), never faster than a hurried walk
      const dx = p[0] - a.pos[0], dz = p[2] - a.pos[2], d = Math.hypot(dx, dz);
      // trying their luck: lagging escort or a distracted captor (a gun out, a fight) makes it likelier
      if (!this.breakFree && !this.chaseTargets.get(id)?.noBolt) {
        const lag = d > 4 ? Gameplay.BREAK.laggingMul : 1, distracted = this.pc.aiming || this.pc.firing || this.pc.weapon !== 'weapon.fists' ? Gameplay.BREAK.distractedMul : 1;
        const nerve = 0.5 + 0.5 * a.bravery;
        if (this.rng.chance(Gameplay.BREAK.perSecond * lag * distracted * nerve * dt)) {
          this.breakFree = { id, until: this.time + Gameplay.BREAK.window, presses: 0 };
          this.emit('notice', { kind: 'breakFree', target: id, window: Gameplay.BREAK.window, presses: Gameplay.BREAK.presses });
        }
      }
      if (d > 1.2) { const step = Math.min(d - 1.2, 2.2 * dt); a.pos[0] += (dx / d) * step; a.pos[2] += (dz / d) * step; }
    }
  }
  /** True while the player is sprawled after a missed tackle (the engine plays the stumble, input is ignored). */
  get stumbling() { return this.time < this.stumbleUntil; }

  // ------------------------------------------------------------------ bodies
  /** How long until passers-by find a body here (crowd within 25 m, light, indoors). */
  private bodyDelay(x: number, z: number, indoors = false) {
    return discoveryDelay(Math.min(1, this.pedsWithin(x, z, 25) / 8), this.light(x, z), indoors);
  }
  private updateBodies() {
    const carried = this.bodies.carried();
    if (carried && this.player) {
      const p = this.player.position(); carried.x = p[0]; carried.z = p[2];
      // anyone who sees a man carrying a body calls it in (the witness system decides who saw)
      if (!this.pc.indoors && this.time - this.bodySeenAt > 4) { this.bodySeenAt = this.time; this.crime('body_seen', { visible: true, noise: 0 }); }
    }
    for (const b of this.bodies.due(this.time)) this.bodyFound(b);
  }
  /** Someone found it: a homicide report (no description), unless the killing is already reported here. */
  private bodyFound(b: Body, car?: string) {
    this.emit('police', { kind: 'bodyFound', body: b.id, at: [b.x, b.z], car: car ?? null });
    const known = this.policeSys.reports.some((r) => r.kinds.includes('homicide') && Math.hypot(r.crimeAt[0] - b.x, r.crimeAt[1] - b.z) < 30);
    if (known && !car) return;
    const c = car ? this.cars.cars.get(car) : null;
    const perp = car ? (c?.owner === this.player?.lead || this.ownership.owned.get(car)?.owner === this.player?.lead ? this.player!.id : (b.killer ?? 'unknown')) : (b.killer ?? 'unknown');
    const vehicle = c ? { id: c.id, vclass: { v: c.vclass, c: 1 }, colour: { v: c.colour, c: 1 }, plate: { v: this.cars.plate(c.id), c: 1 } } : undefined;
    this.policeSys.file({ witness: `found:${b.id}`, perp, kinds: ['homicide'], crimeIds: [-20000 - this.bodySeq++], desc: { clothes: [], ...(vehicle ? { vehicle } : {}) }, lastKnown: [b.x, b.z], crimeAt: [b.x, b.z], via: 'payphone', time: this.time } as any);
  }
  /** Pick up the nearest body (both hands; the rules then apply: no guns, no climbing, no car). */
  pickUpBody() {
    if (!this.player || this.pc.carrying !== 'none' || this.pc.cuffed || this.pc.surrendered || this.pc.vehicle) return false;
    const p = this.player.position(); const b = this.bodies.nearest(p[0], p[2], 2);
    if (!b || !this.bodies.pickUp(b.id)) return false;
    this.setContext({ carrying: 'body' }); this.aimer.release(); this.pc.aiming = false; this.pc.firing = false;
    this.emit('notice', { kind: 'body', action: 'pickedUp', body: b.id });
    return true;
  }
  /** Put it down here (a hiding-spot marker keeps it from passers-by). */
  dropBody() {
    const b = this.bodies.carried(); if (!b || !this.player) return false;
    const p = this.player.position();
    this.bodies.drop(b.id, p[0], p[2], this.time, this.bodyDelay(p[0], p[2], this.pc.indoors), this.pc.hiding);
    this.setContext({ carrying: 'none' });
    this.emit('notice', { kind: 'body', action: 'dropped', body: b.id, hidden: this.pc.hiding });
    return true;
  }
  /** Into the trunk of a car within reach (one body per trunk). Found if the car is towed or searched. */
  stowBody(carId: string) {
    const b = this.bodies.carried(); const c = this.cars.cars.get(carId); if (!b || !c || !this.player) return false;
    const p = this.player.position();
    if (Math.hypot(c.x - p[0], c.z - p[2]) > 3.5 || this.bodies.inCar(carId).length) return false;
    this.bodies.stow(b.id, carId); this.setContext({ carrying: 'none' });
    this.emit('notice', { kind: 'body', action: 'stowed', body: b.id, car: carId });
    return true;
  }
  /** The police open a car's trunk (a stop on a hot car, a roadblock): anything in it is found, and the report has the car. */
  searchTrunk(carId: string) { const found = this.bodies.openTrunk(carId); for (const b of found) this.bodyFound(b, carId); return found.length; }

  // ------------------------------------------------------------------ movement rules (MOVEMENT.md)
  /** The rules' view of the player right now. */
  moverState(): MoverState {
    const p = this.player; const lead = p ? this.inv.ensure(p.lead) : null;
    const fx = p ? this.healthSys.effects(p.id) : { limp: 0, canSprint: true };
    const inj = p ? this.healthSys.get(p.id).injuries : [];
    const wear = p ? (this.healthSys.serialize(p.id)?.wear as Record<string, number> | undefined) : undefined;
    return {
      carrying: this.pc.carrying, limp: fx.limp, legCrippled: !fx.canSprint, armWear: Math.max(wear?.arm_l ?? 0, wear?.arm_r ?? 0),
      intox: lead?.intox ?? 0, staminaValue: lead ? lead.stamina.value : 100, exhausted: lead?.stamina.exhausted ?? false,
      aiming: this.pc.aiming, inCover: !!this.pc.cover, inVehicle: !!this.pc.vehicle, surrendered: this.pc.surrendered, cuffed: this.pc.cuffed,
      burning: inj.includes('burning'), bleeding: inj.includes('bleeding'),
    };
  }
  /** May the player do this now? The engine asks before committing a traversal; the UI greys the button with `reason`. */
  canMove(a: MoveAction) { return moveAllowed(a, this.moverState()); }
  /** The man he has chased through half the district he can jump at with his last breath (a poorer jump, tackleChance): the prompt went away with his wind, and
   *  whoever ran flat out behind him never got it back (mission play: M26 o8c, 350 m at his heels) */
  private canTackle(quarry: boolean) { const s = this.moverState(); return moveAllowed('tackle', quarry ? { ...s, staminaValue: Math.max(s.staminaValue, STAMINA_COST.tackle) } : s); }
  /** Speed, sway, turn, stop and stumble multipliers, plus the gait layer for characters. */
  locomotion() { const st = this.player ? this.inv.ensure(this.player.lead).stamina : null; return moveLocomotion(this.moverState(), st ? st.value / st.max : 1); }
  /**
   * The engine performed a traversal: pay its stamina (ladders per metre). Returns false (and spends nothing)
   * when it's not allowed; the engine should have asked `canMove` first.
   */
  traversed(a: MoveAction, metres = 0) {
    if (!this.player || !this.canMove(a).ok) return false;
    const st = this.inv.ensure(this.player.lead).stamina;
    const cost = a === 'sprint' ? 0 : STAMINA_COST[a] + (a === 'ladder' ? LADDER_PER_M * metres : 0);
    st.value = Math.max(0, st.value - cost); if (st.value <= 0) st.exhausted = true;
    if (a === 'climb' || a === 'fenceClimb' || a === 'roofJump' || a === 'vault') this.emit('notice', { kind: 'traversal', action: a });
    return true;
  }
  /** The engine's landing: height fallen (m) and whether the roll was timed. Damage, leg wear and ragdoll. */
  landed(heightM: number, rolled = false) {
    if (!this.player) return null;
    const l = landing(heightM, rolled);
    if (l.damage > 0) this.applyDamage(this.player.id, { amount: l.damage, type: 'fall' });
    if (l.ragdoll || l.damage > 0) this.emit('notice', { kind: 'landing', height: heightM, ...l });
    return l;
  }
  /**
   * Shoulder-barge a locked door. One attempt: stamina, noise, maybe it gives. Somebody else's door is a heard
   * crime (vandalism). Returns the outcome for the engine (play the hit, open the door on `opened`).
   */
  bargeDoor(door: { id: string; kind: DoorKind; mine?: boolean; at?: [number, number] }) {
    if (!this.player) return null;
    const v = this.canMove('shoulderBarge'); if (!v.ok) return { opened: false, refused: v.reason, seconds: 0 };
    this.traversed('shoulderBarge');
    const chance = bargeChance(door.kind, this.inv.ensure(this.player.lead).skills.strength ?? 50, this.moverState());
    const opened = this.rng.chance(chance);
    const p = this.player.position();
    if (!door.mine) this.crime('vandalism', { noise: DOORS[door.kind].noise, at: door.at ? [door.at[0], p[1], door.at[1]] : undefined });
    this.emit('notice', { kind: 'barge', door: door.id, opened, chance: +chance.toFixed(2) });
    if (opened) this.doors?.open?.(door.id);
    return { opened, chance, seconds: BARGE_SECONDS };
  }
  /** Over the turnstile instead of paying the 35¢ token: fare evasion, if the clerk or a transit cop sees. */
  vaultTurnstile() {
    if (!this.player) return false;
    if (!this.canMove('turnstileVault').ok) return false;
    this.traversed('turnstileVault');
    return this.enterSubway(true);
  }

  // ------------------------------------------------------------------ save
  serialize(): SaveV3 {
    const health: Record<string, unknown> = {};
    Object.assign(health, this.awayHealth);
    if (this.player) health[this.player.lead] = this.healthSys.serialize(this.player.id);
    return { stateLead: this.stateLead ?? undefined, teach: this.teach.serialize(), collected: this.collectibles.serialize(), randomEvents: this.randomEvents.serialize(this.realPlayS), city: this.city.serialize(), regulars: this.regulars.serialize(), storyDone: this.storyMissionsDone, phone: { dir: this.phoneDir.serialize(), slips: this.slips.serialize(), cage: [...this.cage], bags: this.callLines.serialize() }, notebook: this.pocketbook.serialize(), v: SAVE_VERSION as 4, economy: this.economy.serialize(), arcade: this.arcade.serialize(), vendors: this.vendors.serialize(), vendorVisits: Object.fromEntries(this.vendorVisits), vendorPerks: [...this.vendorPerks.values()], book: this.book.serialize(), questStates: Object.fromEntries(this.questStates), deferred: this.deferred, luxury: { owned: Object.fromEntries([...this.luxOwned].map(([l, s]) => [l, [...s]])), tenancy: Object.fromEntries(this.tenancy) }, permits: { pending: Object.fromEntries(this.permits), refused: [...this.permitRefused] }, closet: this.closet.serialize(), looks: [...this.looks.values()], bodies: this.bodies.serialize().map((b) => ({ ...b, discoverAt: b.discoverAt < 0 ? -1 : Math.max(0, b.discoverAt - this.time), diedAt: 0 })), stats: this.stats.serialize(), ownership: this.ownership.serialize(), cars: this.cars.serialize(), inventory: this.inv.serialize(), health, police: this.policeSys.serialize(), shops: this.shops.serialize(), phones: this.phones.serialize(), props: this.props.serialize(), outcomes: this.outcomes.serialize(), activeLead: this.player?.lead };
  }
  deserialize(raw: unknown) {
    const s = migrate(raw);
    // composed looks are outfits: register them before the inventory refers to them
    this.looks.clear(); for (const o of ((s as any).looks ?? []) as OutfitDef[]) { this.syncGarments(o); this.looks.set(o.id, o); this.reg.outfits.set(o.id, o); }
    this.closet.restore((s as any).closet);
    this.teach.restore((s as any).teach);
    this.collectibles.restore((s as any).collected);
    this.randomEvents.restore((s as any).randomEvents, this.realPlayS); this.city.restore((s as any).city); this.regulars.restore((s as any).regulars);
    this.pocketbook.restore((s as any).notebook);
    this.storyMissionsDone = typeof (s as any).storyDone === 'number' ? (s as any).storyDone : (Object.keys((s as any).notebook ?? {}).length ? 1 : 0);
    { const ph = (s as any).phone; this.phoneDir.restore(ph?.dir); this.slips.restore(ph?.slips); this.callLines.restore(ph?.bags); this.cage.clear(); for (const c of ph?.cage ?? []) this.cage.add(c); }
    this.permits.clear(); this.permitRefused.clear();
    this.luxOwned.clear(); this.tenancy.clear();
    for (const [l, a] of Object.entries(((s as any).luxury?.owned ?? {}) as Record<string, string[]>)) this.luxOwned.set(l, new Set(a));
    for (const [l, t] of Object.entries(((s as any).luxury?.tenancy ?? {}) as Record<string, Tenancy>)) { this.tenancy.set(l, t); const h = this.homes.get(t.home); if (h) this.inv.stashCap.set(l, h.stash); }
    for (const [l, a] of Object.entries(((s as any).permits?.pending ?? {}) as Record<string, { day: number }>)) this.permits.set(l, a);
    for (const l of ((s as any).permits?.refused ?? []) as string[]) this.permitRefused.add(l);
    this.inv.deserialize(s.inventory);
    // resolve legacy '@first:' outfit placeholders and make sure start outfits are owned
    for (const [lead, l] of this.inv.leads) {
      const prof = this.reg.leads.get(lead); if (!prof) continue;
      for (const o of prof.startOutfits) l.outfits.add(o);
      if (!l.wearing || l.wearing.startsWith('@first:') || !this.reg.outfits.has(l.wearing)) l.wearing = prof.startOutfits[0];
    }
    this.policeSys.deserialize(s.police as any);
    this.shops.deserialize(s.shops);
    this.phones.deserialize(s.phones as any);
    this.props.deserialize(s.props as any);
    this.outcomes.deserialize(s.outcomes as any);
    this.cars.deserialize((s as any).cars ?? []);
    this.ownership.deserialize((s as any).ownership);
    this.stats.deserialize((s as any).stats);
    if ((s as any).economy) this.economy.restore((s as any).economy);
    if ((s as any).arcade) this.arcade.restore((s as any).arcade);
    if ((s as any).vendors) this.vendors.restore((s as any).vendors);
    if ((s as any).vendorVisits) for (const [k, n] of Object.entries((s as any).vendorVisits as Record<string, number>)) this.vendorVisits.set(k, n);
    this.vendorPerks.clear(); for (const p of ((s as any).vendorPerks ?? []) as any[]) this.vendorPerks.set(p.id, p);
    this.book.restore((s as any).book);
    this.deferred.length = 0; this.deferred.push(...(((s as any).deferred ?? []) as DeferredSpec[]));
    this.questStates.clear(); for (const [k, v] of Object.entries(((s as any).questStates ?? {}) as Record<string, 'discovered' | 'after'>)) this.questStates.set(k, v);
    if ((s as any).bodies) this.bodies.restore(((s as any).bodies as any[]).map((b) => ({ ...b, discoverAt: b.discoverAt < 0 ? -1 : this.time + b.discoverAt })));
    if (this.player) {
      const all = { ...((s.health as Record<string, unknown>) ?? {}) }, mine = this.player.lead, was = (s as { stateLead?: string }).stateLead ?? mine;
      const h = all[was]; if (h) this.healthSys.deserialize(this.player.id, h as never); delete all[was]; this.awayHealth = all;
      if (was !== mine) this.swapLead(was, mine, this.player.id); // a checkpoint or a save of another lead
      this.stateLead = mine;
      this.pc.weapon = this.inv.ensure(this.player.lead).equipped; this.guns.clear();
    }
  }

  private nullPort(): AgentPort { return { peds: () => [], ped: () => undefined, command: () => {} }; }
  get now() { return this.time; }
}

function yawOf(d: [number, number, number] | V3) { return Math.atan2(-d[0], -d[2]); }
function pedSnap(q: any): PedSnapshot {
  const id = typeof q.id === 'string' ? q.id : `ped:${q.id}`;
  return { id, x: q.x, y: q.y ?? 0, z: q.z, yaw: q.yaw ?? 0, alive: q.alive ?? q.state !== 'dead', nerve: q.nerve, child: q.child ?? q.archetype?.includes?.('child') };
}
const now = () => (globalThis.performance ? globalThis.performance.now() : Date.now());

export { DEFAULT_CONTENT } from './data/defaults';
export type { GameplayContent } from './data/schema';
/** a melee blow's direction of travel: the push, else attacker → target */
function meleeDir(push: [number, number], a?: V3, t?: V3): V3 {
  let x = push[0], z = push[1];
  if (Math.hypot(x, z) < 1e-6 && a && t) { x = t[0] - a[0]; z = t[2] - a[2]; }
  const L = Math.hypot(x, z) || 1; return [x / L, 0, z / L];
}
