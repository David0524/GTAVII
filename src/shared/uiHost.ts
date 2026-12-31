/**
 * SHARED CONTRACT (proposed by the UI stream, engine-owned once merged; ENGINE_RESPONSES ui 1).
 * UiHost: everything the UI reads from the game, as queries and events (ENGINE_REQUESTS ui 1).
 * The UI never imports gameplay, sim or narrative internals. The engine implements this in main.ts;
 * MockHost implements it with fixed data so every screen runs, and is screenshot-tested, alone.
 * Proposed to move to src/shared/uiHost.ts once the engine accepts it.
 */
import type { Input } from '../input/Input';
import type { SaveManager } from '../save/SaveManager';
import type { PerspectiveCamera, Quaternion, Vector3 } from 'three';
import type { UiEvents } from './uiEvents';

/** A street centreline from public/data/streets.json. */
export interface StreetRec { n: string; c: string; w: number; o: number; p: number[] }

export type LeadId = string; // char.*

export interface PlayerView {
  /** yaw = the CAMERA's yaw (map orientation); heading = which way the body faces (the arrow). Same convention: 0 faces -Z. */
  x: number; z: number; yaw: number; heading?: number; speed: number; inVehicle: boolean; lead: LeadId; interior?: string;
  /** feet height (the context prompt keeps off the lead's body) */ y?: number;
  /** Who rides with the player (cast id), or the driver when the player is the passenger: picks the route-call voice. */
  companion?: string;
  /** Active side quest id, for quest-specific voices (route_calls.json voiceByPassenger, e.g. side.baby_cab). */
  quest?: string;
}
/** A place the subway or a cab can take you now. Stops come in the order they are shown; a line's stops stay together. */
export interface TravelStop {
  id: string; name: string; x: number; z: number; /** door to door, the wait included */ minutes: number; /** a cab: what the meter will run to, tip not in it */ cents: number;
  /** subway: the trunk line's key and printed name (sim LINES), and minutes to its next train your way */ line?: string; lineName?: string; nextMin?: number;
  /** a second line under the name: "Your room", "The mark on your map", "Change at Herald Square" */ note?: string; /** why it can't be ridden to now, as the player reads it */ blocked?: string;
}
export interface TravelOffer { mode: 'subway' | 'cab'; from: { name: string; x: number; z: number }; stops: TravelStop[]; /** subway: tokens in your pocket, and the price of one */ tokens?: number; tokenCents?: number; /** a cab ride cut short (black, then the curb); absent, you ride it in the world */ skip?: boolean }
export interface ClockView { date: string; minutes: number; weather: 'clear' | 'overcast' | 'rain'; tempF?: number }

export interface LeadView {
  id: LeadId; name: string; short: string; tagline: string; colour: string;
  cash: number; where: string; available: boolean; reason?: string; // why not switchable right now
  mood?: string;
}

/** What the outfit can hide. The order is the capacity ladder. */
export type Conceal = 'pocket' | 'jacket' | 'longcoat' | 'bag' | 'visible';
export const CONCEAL_ORDER: Conceal[] = ['pocket', 'jacket', 'longcoat', 'bag', 'visible'];
export type ConcealState = 'hidden' | 'printing' | 'visible';

export interface ItemView {
  id: string; name: string; qty: number; kind: 'weapon' | 'ammo' | 'food' | 'tool' | 'key' | 'evidence' | 'paper' | 'valuable' | 'clothing';
  size: Conceal; state: ConcealState; hot?: boolean; condition?: number; // 0..1
  note?: string; value?: number; ammo?: { loaded: number; spare: number }; equipped?: boolean;
  /** using it does something (gauze, a sandwich): Pockets offers "Use it" */
  usable?: boolean;
}
/** The 1974 phone (narrative content/ui/phone.json): a booth or the lead's own phone, the contacts in this lead's book
 *  with a number, what each call does (gameplay owns the effects), and the slips waiting at the lead's channel. */
export type SlipChannel = 'desk' | 'underDoor' | 'service' | 'office';
export interface PhoneSlip { id: string; channel: SlipChannel; from?: string; text: string; /** "2:15 PM" */ time: string; read?: boolean }
export interface PhoneCall { id: string; label: string; type: string; /** cents, the dime included */ cents: number; ready: boolean; /** why not, when not ready ("Tomorrow", "Only when someone's in the cage") */ note?: string }
export interface PhoneContact { id: string; name: string; number: string; calls: PhoneCall[] }
export interface PhoneView {
  /** a booth (a dime a call) or the lead's own phone (free) */
  where: 'booth' | 'own'; place?: string; /** cents (10), 0 at the lead's own phone */ dime: number;
  /** wanted: the booth is a glass box; "Not now." */ wanted: boolean; /** after 01:00: most don't answer */ late: boolean;
  /** null when the lead has no channel (content not loaded, or none written) */
  channel: { id: 'desk' | 'service' | 'office'; name: string; number: string; waiting: number } | null;
  contacts: PhoneContact[];
}
export interface PhoneResult { answered: boolean; text: string; ok: boolean }
export interface OutfitView { name: string; hides: Conceal; heatNote?: string; description: string }
export interface InventoryView { lead: LeadId; cash: number; savings: number; outfit: OutfitView; items: ItemView[]; carCapacity?: string }

export interface HealthView { hp: number; max: number; injuries: { region: string; kind: 'graze' | 'wound' | 'bruise' | 'burn'; bandaged: boolean }[]; stamina: number; staminaMax: number; heatExhaustion: number }

/** Police: never a star count. The HUD turns these into radio lines and minimap cones. */
export interface HeatView {
  phase: 'none' | 'spotted' | 'pursuit' | 'lost' | 'searching' | 'cooling';
  cones: { x: number; z: number; dir: number; spread: number; r: number; seeing: boolean }[];
  units: { x: number; z: number; kind: 'foot' | 'car' | 'horse'; seeing: boolean }[];
  searchArea?: { x: number; z: number; r: number; age: number };
  description?: string; // the overheard description
  /** gameplay searchView (fb6acc88): how hard they're looking, 0-5, in words ('radio cars', 'roadblocks', 'the precinct surge'),
   *  and seconds until the report goes cold if he stays as he is (null while chased). */
  tier?: number; tierName?: string; coolingS?: number | null;
}

/** hint: narrative's period-voice hint ("Seventh runs downtown."), shown under the objective for 8 s when it starts;
 *  teach: verbs this objective introduces (the touch help cards key to the story beat). */
export interface ObjectiveView { text: string; target?: { x: number; z: number; label?: string }; mission?: string; hint?: string; teach?: string[] }

export interface ShopItem { id: string; name: string; price: number; kind: ItemView['kind']; size: Conceal; note?: string; stock?: number; illegal?: boolean }
export interface ShopView { id: string; name: string; kind: 'diner' | 'clothes' | 'pawn' | 'fence' | 'hardware' | 'newsstand' | 'liquor' | 'sporting'; keeper: string; greeting: string; items: ShopItem[]; buys?: string[]; open: boolean }

export interface NewsIssue {
  id: string; date: string; masthead: string; price: string; edition: string;
  headline: string; deck: string; stories: { head: string; body: string }[];
  number: { date: string; digits: string; source: string }; // the daily number from the track handle
  races: { track: string; race: number; winner: string; odds: string }[];
  chopList: { cls: string; colour: string; condition: string; pays: number }[];
  ads: { text: string; placeId?: string }[]; // reading an ad can reveal a map place
  /** the Garden's card, and the day's weather as printed */ fight?: string; weather?: string;
}

export interface BusinessView {
  id: string; name: string; kind: string; address: string; owner: LeadId | null;
  price?: number; weeklyIncome: number; trend: number[]; // last 8 weeks
  manager?: string; staff: number; upgrades: { id: string; name: string; cost: number; owned: boolean; effect: string }[];
  trouble: { kind: 'shakedown' | 'protection' | 'brownout' | 'breakin' | 'skimming' | 'inspection'; text: string; due?: string }[];
  ledger: { week: string; gross: number; payroll: number; pad: number; net: number }[];
}

/** A car the lead owns (or has lost to the street, the garage or the pound). */
export interface CarView {
  id: string; name: string; year: number; colour: string; plate: string;
  condition: number; // 0..1
  mileage: number;
  where: { kind: 'street' | 'garage' | 'pound'; x: number; z: number; label: string };
  tickets: { id: string; amount: number; reason: string; date: string }[];
  booted: boolean;
  towed?: { pound: string; fee: number };
  trunk?: string[];
  /** The generated model behind this car (vehicles: save.modelId / save.paint / save.variant), for carThumb. */
  model?: CarModelRef;
}
/** A vehicles-generator model reference: paint is sRGB hex, null = the model's palette colour for `variant`. */
/** gameplay stealthView(): meter 0..1 of the most suspicious watcher (`from`); thresholds .35 curious, .7 searching, 1 spotted. */
export interface StealthView { active: boolean; meter: number; state: 'calm' | 'curious' | 'searching' | 'spotted'; from: { id: string; x: number; z: number } | null }
/** Clothing store (gameplay bc6518e clothingView etc.; the engine maps host.clothing onto gameplay). */
export type ClothingSlot = 'full' | 'outer' | 'top' | 'bottom' | 'shoes' | 'hat' | 'hair' | 'eyes';
export interface ClothingPiece { id: string; name: string; slot: ClothingSlot; tier: string; price: number; days: number; fits?: boolean; colours: { colour: string; owned: boolean; /** what the player reads (US spelling, e.g. "pinstripe gray"); colour is the id */ label?: string }[] }
export interface ClothingView { id: string; name: string; keeper?: string; pieces: ClothingPiece[]; tailoring?: { name: string; ready: boolean; readyLabel: string }[] }
export interface ClothingHost {
  view(shop: string): ClothingView;
  /** Witness words for the look (what people read off you). */
  preview(choice: { piece: string; colour: string }[]): string[];
  buy(shop: string, piece: string, colour: string): 'owned' | 'ordered' | string;
  wear(choice: { piece: string; colour: string }[], o: { inShop?: boolean; atHome?: boolean }): void;
  collect(shop: string): void;
}
export interface CarModelRef { id: string; paint?: number | null; variant?: number }
/** A used-car lot or a showroom. */
export interface LotView {
  id: string; name: string; kind: 'lot' | 'showroom'; salesman: string; patter: string;
  cars: { id: string; name: string; year: number; colour: string; cls: string; trim: string; condition: number; mileage: number; asking: number; notes?: string; model?: CarModelRef }[];
}
export interface ClassifiedAd { id: string; text: string; price: number; phone: string; kind: 'car' | 'room' | 'job' | 'misc'; placeId?: string }
export interface HomeView { id: string; lead: LeadId; name: string; address: string; upgrades: { id: string; name: string; cost: number; owned: boolean; effect: string }[] }
export interface SleepInfo { canSleep: boolean; reason?: string; bed: boolean; restQuality: 'good' | 'poor'; note?: string; nextPinnedDate?: string | null }

export interface StatRow { group: string; label: string; value: string }
export interface CompletionRow { group: string; label: string; done: number; total: number }
export interface Achievement { id: string; name: string; text: string; unlocked?: string; hidden?: boolean }

/** confirm: a weighty choice (content's `confirm`, e.g. "This choice can't be undone."); the UI marks it and asks for a second press. */
export interface DialogueChoice { id: string; text: string; disabled?: string; confirm?: string }

/** Ways out of a precinct cell (gameplay outcomes.ts Release). */
export type CustodyRelease = 'desk' | 'lawyer' | 'bail' | 'night';
/** gameplay custodyView() option: cents (envelope, fee + fine, bail, or the fine from your pockets), hours lost,
 *  whether the property clerk gives your things back, a desk sergeant's odds, who can post bail, gameplay's note. */
export interface CustodyOption { how: CustodyRelease; cents: number; hours: number; propertyBack: boolean; affordable: boolean; chance?: number; by?: string[]; note: string }
export interface CustodyView { lead: LeadId; precinct: string; fine: number; priors: number; options: CustodyOption[] }

export interface CameraHost {
  /** Matches src/camera/CameraDirector (shipped): take the real camera; gameplay cameras keep updating a proxy. */
  acquire(owner: string): PerspectiveCamera;
  /** Hand back, blending from the last cinematic pose to the live gameplay pose over blendSeconds. */
  release(blendSeconds?: number): void;
  /** The live gameplay pose (cinematics plan the hand-back from it). */
  gameplayPose(): { position: Vector3; quaternion: Quaternion; fov: number };
  readonly currentOwner: string;
  /** true while the lens still flies back from a scene: the HUD waits for it */
  readonly landing?: boolean;
}
export interface ActorHost {
  spawn(id: string, cast: string, pose: { x: number; y?: number; z: number; heading: number }): void;
  pose(id: string, pose: { x: number; y?: number; z: number; heading: number }, anim?: string): void;
  despawn(id: string): void;
  // ---- performance tracks (docs/CUTSCENE_PERFORMANCE.md; characters implement). All optional.
  /** Apply a resolved frame (clips sampled at the given times, look, IK, expressions, visemes, props). Replaces pose() for that actor. */
  perform?(id: string, frame: import('../cinematics/performance').ActorFrame): void;
  /** At scene end: turn the cinematic body into the live entity in place (no despawn). */
  handOff?(id: string, after: import('../cinematics/performance').HandOff, pose: { x: number; y?: number; z: number; heading: number }): void;
  /** Pickers for the ?cine= tool. */
  clips?(): { id: string; duration: number; loop: boolean }[];
  expressions?(): string[];
  props?(): string[];
  /** World position of a joint, for look and IK targets. */
  joint?(id: string, joint: string): [number, number, number] | null;
  /** Draw this body or not (it stands on the set either way). */
  show?(id: string, on: boolean): void;
  /** Behind black before the first picture (on), and when it is over (off): everybody is drawn wherever the camera looks, so that their shaders are there. */
  warm?(on: boolean): void;
  /** The body's skin tone ('#rrggbb'): a cutscene's face light is set for it. */
  skin?(id: string): string | undefined;
  /** Before the first frame: load the cast's cutscene (hero) detail (characters preloadCine), so the speaking cast draw at
   *  High on every tier (oversight). */
  preload?(castIds: string[]): Promise<void>;
  /** After the scene, once its bodies are gone or handed off: drop that detail again (characters releaseCine). */
  release?(): void;
}
/**
 * The film pipeline under a cutscene (RENDER_TARGET_GTA6 film row, engine + UI). Cinematics calls set() every frame
 * while a scene plays and reset() once when it ends (back to the gameplay look). Lens: focal length (mm, 35 mm film)
 * and f-stop drive a physical circle of confusion around dofFocusM; exposureEV biases the metered exposure; bloom,
 * vignette and flare scale the time-of-day defaults; grade picks a look; letterbox 0..1 is the 2.39 bars' amount.
 */
export interface PostHost {
  set(p: { dofFocusM?: number; fStop?: number; focalMm?: number; grain?: number; weave?: number; letterbox?: number;
    halation?: number; exposureEV?: number; bloom?: number; vignette?: number; flare?: number; grade?: import('../cinematics/schema').FilmGrade; /** a cut: exposure jumps with it */ cut?: boolean }): void;
  reset?(): void;
}

export type UiAction =
  | { kind: 'buy'; shop: string; item: string; qty?: number }
  | { kind: 'sell'; shop: string; item: string; qty?: number }
  | { kind: 'equip'; item: string | null }
  | { kind: 'use'; item: string }
  | { kind: 'drop'; item: string }
  | { kind: 'switchLead'; lead: LeadId }
  | { kind: 'buyBusiness'; id: string }
  | { kind: 'upgrade'; business: string; upgrade: string }
  | { kind: 'payTrouble'; business: string; index: number }
  | { kind: 'waypoint'; at: { x: number; z: number } | null }
  | { kind: 'betNumber'; digits: string; stake: number }
  | { kind: 'wait'; until: string /* 'HH:MM' */ }
  | { kind: 'sleep'; until: string /* 'HH:MM' */ }
  | { kind: 'haggle'; lot: string; car: string; offer: number }
  | { kind: 'buyCar'; lot: string; car: string; price: number }
  | { kind: 'payTicket'; car: string; ticket: string }
  | { kind: 'payPound'; car: string }
  | { kind: 'homeUpgrade'; home: string; upgrade: string };
/** `counter` and `accepted` are set by a haggle: the salesman's counter-offer, or that he took the offer. */
export type ActionResult = { ok: true; text?: string; counter?: number; accepted?: boolean } | { ok: false; text: string };

export interface UiHost {
  /**
   * Optional: a real render of a car (vehicles' renderThumbnailBlob(renderer, id, paint, angle, { variant }), image/webp,
   * transparent, ~640×280). Screens show the drawn profile until it resolves, and keep it if this is absent or fails.
   */
  carThumb?(model: CarModelRef, angle: 'side' | 'three-quarter'): Promise<Blob>;
  /**
   * Optional: a studio render of an item (the engine's itemModel, the same model the street draws), image/webp,
   * transparent, 512×512, framed to the item's bounds. `angle` is the turntable yaw in radians (0 = three-quarter).
   */
  itemThumb?(itemId: string, angle?: number): Promise<Blob>;
  /**
   * Optional (characters + engine): the lead wearing a clothing piece in a colourway, the rest of their current outfit
   * kept, a studio render like the shop's mirror (image/webp, transparent, about 512×768, full figure, three-quarter).
   * The tailor's mirror shows it; without it the mirror shows the cloth alone.
   */
  outfitPreview?(lead: string, pick: { piece: string; colour: string }, angle?: number): Promise<Blob>;
  /** Slow the world while the weapon wheel is open (1 = normal): gameplay's, optional. */
  setTimeScale?(scale: number): void;
  /** A cutscene line's rendered speech length in seconds (audio's voice manifest), undefined when it has no render yet. */
  voiceDuration?(speakerId: string, text: string, emotion?: string): number | undefined;
  /** Speak a cutscene line now, unpositioned (the scene's mix), with its render or the placeholder voice; no subtitle (the cutscene draws its own). */
  voiceLine?(speakerId: string, text: string, emotion?: string): void;
  /** Garage (gameplay bc6518e carModsView / installMod / respray): the engine maps it; reasons come back as text. */
  garage?: {
    mods(car: string): { id: string; name: string; price: number; installed: boolean; note?: string }[];
    install(car: string, mod: string): { ok: boolean; text?: string };
    respray(car: string, colour: string, tier: 'quick' | 'quality'): { ok: boolean; text?: string };
    resprayPrice?(tier: 'quick' | 'quality'): number;
  };
  /** Pistol permit (gameplay bc6518e permitStatus / applyForPermit): a gun dealer won't sell a legal gun without one. */
  permit?: { status(): { status: 'none' | 'pending' | 'held' | 'refused'; day?: string }; apply(): { ok: boolean; text?: string } };
  /** Clothing store (gameplay bc6518e); absent = the store opens as a plain shop. */
  clothing?: ClothingHost;
  /** gameplay.stealthView() (88cff28), polled per frame: the most suspicious watcher's meter and bearing. */
  stealth?(): StealthView | null;
  readonly input: Input;
  readonly saves: SaveManager | null;
  readonly streets: StreetRec[];
  readonly baseUrl: string;
  player(): PlayerView;
  clock(): ClockView;
  party(): LeadView[];
  health(): HealthView;
  inventory(lead?: LeadId): InventoryView;
  heat(): HeatView;
  objective(): ObjectiveView | null;
  /** Period district and nearest corner ("The Tenderloin", "Broadway & W 26 St"). */
  location(): { district: string; crossing: string };
  shop(id: string): ShopView | null;
  /** Buy from a street vendor's cart (gameplay buyFromVendor): false when he won't, or you're short. */
  vendorBuy?(vendor: string, good: string): boolean;
  /** Subway and cab (gameplay): the `travel` event opens the screen with offer(); go() takes the money and makes the trip,
   *  and answers when the player stands (or sits) where the trip put them; cancel() when they turn back. */
  travel?: { offer(): TravelOffer | null; go(stop: string): { ok: boolean; text?: string } | Promise<{ ok: boolean; text?: string }>; cancel(): void };
  /** After New game / Continue: whether the lead and the speaking cast of the opening have their meshes (engine's gate).
   *  UI holds the black until ready, with a period card if it takes a moment. Absent = ready. */
  castReady?(): { ready: boolean; progress?: number; /** the factory or the spawn failed: go ahead */ failed?: boolean };
  /** The phone (gameplay): absent = no booths yet. */
  phone?: { view(): PhoneView | null; call(contact: string, call: string): PhoneResult; callIn(): { slips: PhoneSlip[]; text?: string }; slips(): PhoneSlip[] };
  newspaper(): NewsIssue | null;
  businesses(): BusinessView[];
  stats(): StatRow[];
  completion(): CompletionRow[];
  achievements(): Achievement[];
  act(a: UiAction): ActionResult;
  /** Optional (cars, lots, classifieds, homes, sleeping): screens degrade gracefully without them. */
  cars?(): CarView[];
  carLot?(id: string): LotView | null;
  classifieds?(): ClassifiedAd[];
  homes?(): HomeView[];
  sleepInfo?(): SleepInfo;
  /** Story mission markers available now (map stars; cards show the time window, e.g. "Night only · 9 PM–3 AM"). */
  missionMarkers?(): { id: string; title: string; x: number; z: number; window?: [string, string]; lead?: string; blurb?: string }[];
  on<K extends keyof UiEvents>(k: K, cb: (e: UiEvents[K]) => void): () => void;
  camera?: CameraHost;
  /** He is aiming a gun: the dot is up. */
  aiming?(): boolean;
  /** Guns lying on the ground (dropped, disarmed): gameplay's pickup items in world space with their short name (".22"). */
  pickups?(): { id: string; x: number; y: number; z: number; label: string }[];
  /** gameplay `witness` (heading / calling / filed) resolved to positions: someone running to report you, and where to.
   *  Empty once each has filed or been dealt with. */
  witnesses?(): { id: string; x: number; y: number; z: number; state: 'heading' | 'calling'; to?: { kind: 'callbox' | 'payphone' | 'unit'; x: number; y?: number; z: number } }[];
  /** The set of the cutscene playing now, each frame (engine 506672a1 accepted): ambient pedestrians inside the set's
   *  radius or the camera-to-subject corridor are hidden (not despawned) so strangers don't stand in a scene; null clears. */
  /** The street a whole film needs, from behind black before its first picture until it is over (null): carts, their sellers and lines, and street steam are
   *  away from it, and come back when the player does not look. */
  cutsceneGround?(g: import('./filmGround').FilmGround | null): void;
  cutsceneSet?(set: { center: { x: number; z: number }; radius: number; /** the player's first look after the film, lens to lead: kept clear from the last shot on */ landing?: [[number, number, number], [number, number, number]]; corridor: [[number, number, number], [number, number, number]];
    /** crowd 'marks' (a populated interior, oversight P1): people are hidden only within markRadius of the cast's marks
     *  (where each actor stands this frame) or in the corridor; seated, lying, booth and queue occupants only in the
     *  corridor or right on a mark. center/radius still hold traffic. Unset: everyone inside radius, as before. */
    crowd?: 'marks'; marks?: { x: number; z: number }[]; markRadius?: number } | null): void;
  /** Story-state decor flags raised while a cutscene plays (interiors' variants, e.g. cine.m02_box: the bakery box on
   *  the Corwin desk ledge); null clears them at the end. Transient: never written to the save. */
  cutsceneFlags?(flags: string[] | null): void;
  /** a talk on foot is running in cut shots (engine/talkShot.ts): the HUD keeps out of the faces */
  talkShot?(): boolean;
  /** Is the world drawn round the camera now (every chunk the view wants resident and drawn, shaders linked)? A cutscene
   *  holds its first frame behind black until it is (at most 20 s), so it never opens on an unstreamed grey screen. */
  sceneReady?(): boolean;
  /** What the camera's view still lacks, by name: blocks on their way, fronts showing their plain shell, programs, things left out of the last
   *  picture. Empty: all of it is drawn (cinematics/rehearse.ts, before the opening's first picture). */
  viewMissing?(/** the scene's own props and people */ own: import('three/webgpu').Object3D[]): string[];
  /** the picture is shown: nothing waits for it any more */
  viewDone?(): void;
  /** pictures drawn to the end so far */
  drawnFrames?(): number;
  /** Shader programs still compiling/linking (main.ts links.pending()): the warm-up hold also lets go once few are left. */
  pendingLinks?(): number;
  /** of them, those a film's own people wait for: they are invisible until then */
  pendingCast?(): number;
  /** Set dressing for the cutscene playing now (engine 5ce60b10 accepted): placed at play, cleared at the end. */
  cutsceneProps?(props: import('../cinematics/schema').CutsceneProp[]): void;
  clearCutsceneProps?(): void;
  /** A cutscene's interior: build it (resolves when resident) and stream interiors around the cutscene camera until
   *  called with null. Scenes without one leave interiors streaming around the player. */
  cutsceneInterior?(id: string | null): Promise<void>;
  /** The interior's cinema screen (engine 519a3b18 over interiors' screen()): null before interiors load. */
  /** A cutscene line's rendered speech length in seconds (audio's voice manifest), undefined when it has no render yet. */
  voiceDuration?(speakerId: string, text: string, emotion?: string): number | undefined;
  /** Speak a cutscene line now, unpositioned (the scene's mix), with its render or the placeholder voice; no subtitle (the cutscene draws its own). */
  voiceLine?(speakerId: string, text: string, emotion?: string): void;
  interiorScreen?(interiorId: string): { setSource(tex: unknown): void; setShot(n: 0 | 1 | 2 | null): void; setPlaying(on: boolean): void; setHouseLights?(up: boolean): void } | null;
  /** Whether a side quest is complete (a cutscene's showIf {sideComplete}: the screening's full or solo version). */
  sideComplete?(missionId: string): boolean;
  /** A mission's state for the Pocketbook (narrative's missions): unlocked lines show from 'open', struck at 'done'. */
  missionState?(missionId: string): 'locked' | 'open' | 'active' | 'done' | 'failed' | undefined;
  /** A side job has been found (its giver met or its place found): the Pocketbook's side leads. */
  sideFound?(missionId: string): boolean;
  /** gameplay 2cb4c6d3 g.notebook(lead?): narrative's book for the lead, triggers already applied (the Pocketbook's source). */
  notebook?(lead?: string): {
    lead: string; hand: { book: string; hand: string; habit: string } | null; empty: string | null;
    contacts: { id: string; name: string; note?: string; where?: string; character?: string; phone?: string; previous?: string; met: number }[];
    jobs: { id: string; title: string; status: 'open' | 'done' | 'failed'; giver?: string; note?: string; done?: string; side?: boolean; at?: [number, number]; written: number }[];
    addresses: { id: string; name: string; x: number; z: number; note?: string; place?: string; written: number }[];
  } | null;
  /** A story flag's value (the finale's `ending`, mission outcomes): cutscene branch shots with showIf {flag, value}. */
  flag?(name: string): string | number | boolean | undefined;
  /** gameplay custodyView() / release(how, by): false = refused (the desk sergeant kept his hands off the envelope). */
  custody?: { view(): CustodyView | null; release(how: CustodyRelease, by?: string): boolean };
  /** gameplay retryCheckpoint(): the hospital card's Retry inside a mission. */
  retryCheckpoint?(): void;
  /** what a dialogue's conditions read right now (gameplay's MissionRuntime.dialogueState): a cutscene speaks only the lines
   *  the runner would. Absent: every line of the scene plays (labs, the cutscene tool). */
  dialogueState?(): import('../mission/dialogueWalk').WalkState;
  /** a dialogue choice asked by a cutscene (`dlg.x#c1`): the options with their locks, and pick(index), which applies the
   *  effects once and returns the option really taken (MissionRuntime.choiceSet) */
  choiceSet?(ref: string): Promise<{ choices: { id: string; text: string; confirm?: string; disabled?: string }[]; pick(index: number): number } | null>;
  /** the cast a cutscene plays: their live bodies (a companion, a giver at his mark) are hidden while it runs; null shows them */
  cutsceneCast?(castIds: string[] | null): void;
  /** missionEnd's `canSkip`: restore as Retry does, then carry on from the objective after the one that kept failing. */
  skipObjective?(): void;
  /** the person or thing the step of the job asks for (feet, or as far under it as feet are under a head): a mark over it; null when he is near enough for the key */
  talkMark?(): { x: number; y: number; z: number } | null;
  /** turns no car can finish (sim); null while the streets are still loading */
  deadTurns?(): { x: number; z: number; ix: number; iz: number; ox: number; oz: number }[] | null;
  /** a place as content names it ('interior.corwin_lobby', 'W 41st St & 8th Ave') */
  placeAt?(ref: string): { x: number; z: number } | null;
  /** the player is ahead of the story: nothing of it is open before `date` (YYYY-MM-DD), `minutes`; `where` it goes on. Null: something is open, or a job is on */
  storyGap?(): { date: string; minutes: number; mission: string; where?: string } | null;
  /** "Later that week", "later this morning": move the clock on to when the next job opens. Does nothing without a gap. */
  skipToStory?(): void;
  /** Distance along a ray to the first wall, floor or building (static world only, not people or cars); null if clear.
   *  Cinematics pull the camera in front of whatever stands between it and the subject. */
  cameraRay?(o: [number, number, number], dir: [number, number, number], max: number): number | null;
  /** the room a point is in (interior and cell), or null outdoors */
  indoors?(x: number, y: number, z: number): string | null;
  actors?: ActorHost;
  post?: PostHost;
  /** The three.js scene (cinematics add stand-in actors until the characters stream merges). */
  scene?: import('three').Scene;
  /** Stop and resume player control (cutscenes). */
  freezePlayer?(frozen: boolean): void;
  /** the lead stands here now: a film left him somewhere else than it found him */
  placePlayer?(at: { x: number; z: number; heading: number }): void;
  /** Engine performs the state change on a presentation's 'commit' cue (teleport, switch, time skip).
   *  Cinematics also forwards timeline cues here ('audio:<name>' for the audio stream, 'mission.*'). */
  commit?(cue: string, data?: unknown): void;
  /** Hide the player's own body while a cutscene blocks the lead with its own actor. */
  playerVisible?(visible: boolean): void;
  /** Front-end hooks the engine implements: start a new game / continue the latest save. */
  newGame?(): void | Promise<void>;
  /** The click on New game: the street under the black card starts here, before the page has anything else to do (audio 35). */
  cardSound?(on: boolean): void;
  continueGame?(): Promise<boolean>;
  /** The Graphics page (oversight 9.3, engine's tier ladder): what is running right now. Settings keys the engine reads:
   *  qualityPreset ('auto' | tier), resolutionScale (0.5-1), motionBlur (bool), filmGrain (0 | 1), fpsCap, brightness. */
  graphics?(): GraphicsView;
  /** The on-device bench (engine/debug/Bench.ts) as a run the player starts from Settings; the UI draws the panel. */
  benchmark?: { start(): void; state(): BenchView | null };
  /** Engine's device-loss hook (lost WebGL context / WebGPU device): the UI shows the 'picture went out' card, saves, reloads. */
  onGraphicsLost?(cb: (info: { reason?: string }) => void): void;
  /** Context button prompts for the HUD strip: [action, label]. */
  prompts?(): [import('../input/Input').ButtonAction, string][];
  /** What pressing jump would do right now (engine climb/vault detection; MOVEMENT.md), with the edge's world point.
   *  The touch primary button relabels itself; pad/keyboard show one small chip anchored there. */
  traversal?(): { kind: TraversalKind; x: number; y: number; z: number } | null;
  /** World point to CSS px for the gameplay camera (null when behind it). */
  project?(x: number, y: number, z: number): { x: number; y: number } | null;
  /** Touch controls (docs/briefs/TOUCH_CONTROLS.md). Absent: the touch layer runs on foot only (move, look, jump, use). */
  touch?: TouchHost;
  /** gameplay g.nearestInteractable() (186dba71): the one thing the use key acts on now, with where it is (worldPos null
   *  for things about the player himself: Get out, Put down). The context prompt reads this first on every device. */
  /** gameplay g.useHold() (186dba71): the use key held toward the alt verb, 0..1 (0.45 s); the prompt fills its keycap. */
  useHold?(): { progress: number; main: string; alt: string | null } | null;
  interactable?(): { id: string; verb: string; label: string; kind: string; keyAction: 'use' | 'vehicle'; key?: string; alt: { verb: string; label: string } | null; worldPos: [number, number, number] | null } | null;
  /** Static map data. */
  readonly heroes: { name: string; x: number; z: number }[];
}


/**
 * What the touch layer needs from gameplay and vehicles (TOUCH_CONTROLS.md). Shapes follow gameplay's
 * "UI contract for TOUCH_CONTROLS.md" and vehicles' DriverAssist notes; the engine adapter forwards.
 * Movement, look, jump and the analog pedals go through Input (touchMove, addLook, touchHeld,
 * touchPedals), so pad and keyboard stay untouched. Everything optional degrades to "not shown".
 */
export type TouchMode = 'foot' | 'combat' | 'drive';
export type TraversalKind = 'vault' | 'climb' | 'fence' | 'ladder' | 'drop' | 'gap';
/** Verbs shown for each traversal (touch button label, HUD chip). */
export const TRAVERSAL_VERB: Record<TraversalKind, string> = { vault: 'Vault', climb: 'Climb', fence: 'Over', ladder: 'Up', drop: 'Drop', gap: 'Jump' };
/** alt: a second verb on the same button (gameplay's greet/antagonize: "Say hello" / alt "Mouth off"); touch = long-press, pad/keys = hold `use`. */
/** at: where the thing is (the car door, the gun, the person, the vendor's counter), so the prompt and its marker sit on
 *  it in the world (UI ContextPrompt, playtest 2026-12-03). Without it the prompt sits bottom right. */
export interface TouchContext { kind: string; label: string; alt?: { kind: string; label: string }; at?: { x: number; y: number; z: number } }
export interface TouchHost {
  /** Which control state to show. Combat = a weapon drawn or under fire. */
  mode(): TouchMode;
  /** A weapon is available (on-foot weapon button, drive-by button). */
  armed(): boolean;
  /** gameplay.contextAction(): the one context button (null hides it). */
  context(): TouchContext | null;
  /** gameplay.doContextAction(moveDir?). */
  doContext(moveDir?: { x: number; z: number }): void;
  /** gameplay.nudgeLock(dyPx) / releaseNudge() (4539391): a vertical look drag while locked moves the lock to head/legs. */
  nudgeLock?(dyPx: number): void;
  releaseNudge?(): void;
  /** gameplay.doAltContextAction(): the context's alt verb (shown when context().alt is set). */
  doAltContext?(): void;
  /** gameplay.lockables(): world points the UI projects and hit-tests for tap-to-lock. */
  lockables?(): { id: string; x: number; y: number; z: number; threat?: number }[];
  locked?(): string | null;
  lockTarget?(id: string | null): void;
  swipeLock?(dir: 1 | -1): void;
  /** World point to CSS px (null when behind the camera). */
  project?(x: number, y: number, z: number): { x: number; y: number } | null;
  /** fireMode 'tap' | 'button' (auto fires on its own). */
  setFiring?(on: boolean): void;
  reload?(): void;
  swapWeapon?(dir: 1 | -1): void;
  /** Cover near cover, leave cover, or roll otherwise; the label says which ('Cover' | 'Leave' | 'Roll'). */
  coverLabel?(): string;
  coverOrRoll?(moveDir?: { x: number; z: number }): void;
  /** On foot: tap draws or holsters (gameplay remembers the last gun); hold opens the UI's weapon selector. */
  drawWeapon?(): void;
  handbrake?(on: boolean): void;
  /** A `photo` objective is active (M5): the touch layout shows a camera button; takePhoto() frames and shoots. */
  photoReady?(): boolean;
  takePhoto?(): void;
  /** A stealth context (a tail, a sneak): the touch layout shows Crouch; crouch() toggles it, crouched() reads it. */
  stealthy?(): boolean;
  crouch?(): void;
  crouched?(): boolean;
  horn?(on: boolean): void;
  driveBy?(on: boolean): void;
  /** Settings the touch layer forwards: gameplay.setContext/setAssist, vehicles' DriverAssist. */
  configure?(c: { fireMode: 'auto' | 'tap' | 'button'; aimAssist: 'off' | 'low' | 'standard' | 'strong'; gyro: 'off' | 'aim' | 'always';
    steerAssist: boolean; steerAssistStrength: number; autoAccelerate: boolean }): void;
}

/** What the renderer is doing now, for the Graphics page header. */
export interface GraphicsView {
  /** the tier running ('auto' resolved) */
  tier: 'low' | 'medium' | 'high' | 'ultra';
  /** the player left it on Automatic; `autoStep` is where AutoQuality's ladder stands (0 = the tier as chosen) */
  auto: boolean;
  autoStep?: { level: number; of: number; name: string };
  /** render resolution: the drawing buffer and its scale against the screen */
  width: number; height: number; scale: number;
  backend: 'webgpu' | 'webgl';
  adapter?: string;
  /** a change made on this page that only takes hold after a restart (e.g. the tier on WebGPU) */
  restartToApply?: boolean;
  /** the settings keys the engine honors today (the rest say "Takes effect in a later update") */
  applies: string[];
}
/** A bench run: `step` "post stack off" etc, i of n; `report` is the text to paste back once done. */
export interface BenchView { running: boolean; done: boolean; i: number; n: number; step?: string; report?: string;
  rows?: { name: string; p50: number; p95: number }[] }
