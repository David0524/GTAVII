/**
 * Mission and trigger runtime, engine Phase 7 (NARRATIVE_BRIEF "engine contract"; docs/HANDOFF_WIRING.md step 6).
 * Pure logic: everything engine-side comes in through MissionHost, so it runs headless in tests.
 *
 *  - Availability: a mission is available when `requires` holds (flags, notFlags, act, date range, time window).
 *    Status per mission lives in the narrative save state (locked | available | active | done | failed).
 *  - Start: 'talk' → the giver stands at start.at and is talkable (gameplay.bindTalk); 'auto' → walking within 40 m
 *    of start.at; 'enter_interior' → being inside that interior.
 *  - Objectives, in order. Playable now: goto, dialogue (lines + choices + setFlags), enter_interior, wait, switch_to,
 *    enter_vehicle; deliver/follow/escort/chase/evade complete on reaching their destination when they name one.
 *    combat and photo are NOT playable yet: they complete after a short notice, so a mission can be walked
 *    end to end (honest placeholder, `skipped` in missionLines).
 *  - Fail: wasted / arrested (gameplay events) → failed card, retry from the last checkpoint objective.
 *  - Mission car: a leg driven in a bound vehicle_role car counts only from inside it, and the mission fails when a car it
 *    still needs is wrecked or cannot be driven (the `vehicle_destroyed` fail type).
 *  - End: rewards (money, setFlags, unlock), gameplay missionLines → UI missionEnd card; `discover` for the mission's
 *    places with notify from the place's content (silent by default) and mission = id.
 */
import { linePlays, lineIf, meets, type Requires, type WalkState } from './dialogueWalk';
import { LIT, peopleFor, speakersOf, type SceneStaging, type StagePerson } from './staging';
import { ESCAPE_RUN, OVER_ROOFS, judgeChase, planChase, refuge, roofWay, type Hop, type AgentSpec, type AgentState, type Chase } from './chase';
import type { Places, PlaceRec } from './places';
import { objectiveActive, rotate, type When } from '../gameplay/missions/runtime';
import { buildShift, isDimNight, LATE_SHARE, specialEditions, type ActivityDef } from './activities';
import { failLine, failReason, retryLine, type FailsFile, type Heard } from './failLines';
import { worldClock } from '../world/Clock';
import { CarryOnGuard } from '../gameplay/integration/carryOn';

export interface MissionDef {
  id: string; title: string; number?: number; act?: number; playAs?: string; giver?: string;
  requires?: { missionsDone?: string[]; flags?: string[]; notFlags?: string[]; act?: number; timeWindow?: [string, string]; dateRange?: [string, string]; /** any of these */ weather?: string[]; /** in the lead's pockets */ items?: string[]; /** a brownout night */ dim?: boolean; /** a job done at least this often */ visits?: { id: string; n: number } };
  /** phone: a payphone rings as the player goes by. system: begun with the job `by` (mission/activities.ts gives it that job's start) */
  start: { type: 'talk' | 'auto' | 'enter_interior' | 'phone' | 'system'; who?: string; at?: string; marker?: string; by?: string };
  /** one shift of a repeatable job (mission/activities.ts) */
  activity?: { cooldownMin: number; shift: number; /** done later than this, it pays less */ lateAfterS?: number };
  /** a special edition of this job: offered in its place */
  editionOf?: string;
  /** side pieces (content/side): no `start`; they begin on walking up to `where` (normalized by normalizeSide) */
  kind?: string; where?: string; leads?: string[]; acts?: number[];
  /** something it needs that the game does not have yet: not offered until this is gone from content */
  blockedOn?: string[];
  repeatable?: { weekday?: string; rotate?: string[] };
  objectives: Objective[];
  checkpoints?: string[];
  /** how the job can go wrong. timer: `seconds` from the start of `objective` (or of the mission) */
  fail?: { type: string; objective?: string; seconds?: number; by?: string; withinM?: number; note?: string }[];
  /** money is dollars. moneyByLead: who earned what (money is then only the total for the card); moneyIf: more or less by flag */
  rewards?: Effects & { money?: number; moneyByLead?: Record<string, number>; moneyIf?: { flag: string; lead: string; money: number; why?: string }[]; unlock?: string[]; /** the act the story moves on to */ act?: number; relationships?: Record<string, number>; vendorPerks?: unknown[]; deferred?: unknown[]; setDate?: string };
  locations?: string[];
}
/** What a line, a choice, an objective or a job brings about. One shape and one function (MissionRuntime.apply) for all of them. */
export interface Effects { setFlags?: string[]; setRelationships?: Record<string, number>; /** the same, as objectives and rewards write it */ relationships?: Record<string, number>; items?: string[] }
/** A chase whose quarry is a witness heading to report (M1 o7b): it resolves to exactly one outcome. */
export interface WitnessSpec { name?: string; from?: string; to?: string; resolve?: string[]; timeoutS?: number; onStopped?: { setFlags?: string[] }; onCalled?: { setFlags?: string[]; heat?: number } }
export interface Power { zone: import('../world/PowerGrid').PowerZone; state: 'off' | 'on' | 'dim'; /** 'HH:MM': the job passed, it stays so until that hour of the night */ until?: string }
export interface Objective { /** what goes through his head on the way, by the share of it that is behind him */ thoughts?: { at: number; script: string; /** something that happens there at the same time */ event?: string }[]; /** a climb or a leap on the way, by the names of interiors' traversal marks */ traversal?: { move?: string; marker?: string; at?: string }[]; /** where it happens when no marker, to or at says so: a room, a place, a corner, or 'here' (wherever the player is) */ place?: string; /** the part of that building, by interiors' cell name */ room?: string; witness?: WitnessSpec; /** a thing carried, handed over at the end of it */ item?: string; /** jobs: the clock it is paid by */ timeLimitSec?: number; catchDistanceM?: number; hint?: string; teach?: string[]; mode?: string; targets?: unknown[]; weapons?: string[]; durationSec?: number; protect?: string; waves?: number[]; nonLethalAllowed?: boolean; when?: When | null; onSpotted?: string; sightCones?: string[]; watchers?: string[]; id: string; type: string; text?: string; to?: string; at?: string; radius?: number; script?: string; marker?: string; until?: string; target?: string; who?: string; character?: string; if?: string; route?: string[]; dialogue?: string[];
  /** systemic objectives run by a host system (gameplay's horse: herd, a `wait` with `calm`, an `escort` of an npc) */
  herd?: { from?: string; to?: string; radius?: number; lines?: Record<string, [string, string]>; [k: string]: unknown }; calm?: { target?: string; withinM?: number; [k: string]: unknown };
  /** a walk together: what the other says, one line at a time, when the player has left the way (M1, Mayhew). With the last he goes on alone and waits at the end of it */
  stray?: { dialogue: string; note?: string };
  /** enter_interior: being there is not enough; it is done when he has put his hand to this marker of the room (interiors' name for it) */
  use?: { marker: string; label: string };
  /** the lights of those blocks from this step on, until the job ends or a later step says otherwise (engine's zones) */
  power?: Power;
  fallbackType?: string; seconds?: number; pickup?: string; speed?: string; note?: string;
  /** enter_vehicle: the mission's car ('vehicle_role.cab'), placed parked at `at` (or the start) when the mission begins */
  vehicle?: string;
  /** a drive leg after enter_vehicle that may also be done on foot or in another car */
  vehicleOptional?: boolean;
  /** it does not count while the police are after the player */
  requireNoHeat?: boolean;
  /** what finishing it brings: flags the story reads later, prints and papers into the lead's pocket */
  onComplete?: Effects;
  /** photo: who has to be in the picture, how big, and how close is too close */
  subject?: string; with?: string; minScreenFraction?: number; avoidSpottedM?: number;
  /** the job goes on without it: walking away from it is an answer */
  optional?: boolean;
  /** dialogue: speakers on a telephone or a radio (never brought), and where the others sit */
  /** the card's words when whom he protects goes down: 'Mrs. Pruitt got hurt' */ hurtText?: string;
  /** how hard this fight is, where the mission's number would make it harder or easier than it is meant (M28: fists against crowbars, and somebody to protect) */ level?: 'easy' | 'normal' | 'hard';
  /** a talk he gets out of the car for */ onFoot?: boolean;
  /** the march up Broadway in this step (engine/marchGlue.ts) */ march?: import('../engine/marchGlue').MarchWish;
  offstage?: string[]; seats?: Record<string, string>; /** the thing in the room at which this scene plays (interiors' marker): he has to have walked up to it. 'coin locker' */ beside?: string; /** what the subject of a photo has in his hands (staging.ts `carries`) */ carries?: string[]; /** and where he stands, in staging's words: 'under the street lamp' */ spot?: string;
  /** dialogue: all of it on the telephone */
  /** when the step is done the picture goes dark and he stands there: the way between is not shown */
  cutTo?: string;
  /** ... already when so much of the way (0 to 1) is behind him, or behind whom he follows, and nobody is speaking: a long walk with nothing more on it (M12, M6) */ cutAt?: number;
  voice?: boolean;
  /** switch_to: the change of lead happens by itself, as this kind of cut */
  cut?: string;
  /** a chase that is a race to a place (gameplay race.ts) */
  race?: { to?: string; onLose?: { setFlags?: string[] }; [k: string]: unknown };
  /** chase, follow, evade: mission/chase.ts */
  from?: string | string[]; vehicleAllowed?: boolean; invert?: boolean; loseDistanceM?: number; keepWithinM?: number; breakDistanceM?: number; caughtDistanceM?: number; safeZones?: string[]; midCheckpoint?: { at?: string; [k: string]: unknown };
  /** an evade inside a building: the men of `from` come in at `gate` once the player is that far in from it (m), and it is over at the slot `far`, from where he comes out at `to` */
  indoors?: { room: string; gate: string; far: string; startM?: number; to?: { room: string; slot: string } };
  /** dialogue in a car: the scene's own, parked there from the step `since` (else from this one) with `driver` at the wheel; the lead sits beside him while they talk */
  car?: { id: string; vclass?: string; model?: string; x: number; z: number; yaw?: number; driver?: string; since?: string } }
export interface DialogueLine { /** seconds of silence after it, where no voice was heard (a clip carries its own) */ pause?: number; /** he lies: his small habit just before it (Nick's ring, Delphine's bracelet) */ tell?: boolean; id: string; speaker?: string; emotion?: string; text?: string; if?: string; /** after this line plays, jump here (a branch's last line: "l_end") */ goto?: string;
  requires?: Requires; ifRelationship?: Record<string, string>; ifGrade?: string; repeatOnly?: boolean; setFlags?: string[]; setRelationships?: Record<string, number>;
  choices?: DialoguePick[] }
/** An option. Its condition not met: it stays on screen, greyed, with `disabledText`. money: cents, spent (negative) or earned. */
export interface DialoguePick { id?: string; text: string; goto?: string; setFlags?: string[]; setRelationships?: Record<string, number>; money?: number; confirm?: string; if?: string; requires?: Requires; disabledText?: string }
export type Status = 'locked' | 'available' | 'active' | 'done' | 'failed';
export interface NarrativeState {
  act: number; flags: Record<string, boolean>; missions: Record<string, Status | string>; relationships: Record<string, number>;
  /** dialogue choices picked: dialogue id → choice line id (gameplay runtime `when: {choice}`) */
  choices?: Record<string, string>;
  /** completed visits of repeatable side pieces (rotate) */
  visits?: Record<string, number>;
  /** repeatable jobs: when each was last finished, in minutes since 1970 */
  jobsAt?: Record<string, number>;
  /** fail and retry lines already heard, by pool (mission/failLines.ts) */
  heard?: Heard;
}

/** Side pieces carry `where` instead of `start`: they begin when the player walks up (auto, 40 m). */
export function normalizeSide(m: MissionDef): MissionDef {
  if (m.start) return m;
  const r = { ...(m.requires ?? {}) };
  if (m.acts?.length && r.act === undefined) r.act = Math.min(...m.acts);
  return { ...m, requires: r, start: { type: 'auto', at: m.where }, playAs: m.leads && !m.leads.includes('any') && m.leads.length === 1 ? m.leads[0] : m.playAs };
}
const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

/** ok; destroyed: wrecked for good; dead: the engine cannot start again, or the car is on its roof */
export interface MissionCar { x: number; z: number; state: 'ok' | 'dead' | 'destroyed' }
/** a car reported dead gets this long (s) to prove otherwise before the mission fails */
const DEAD_CAR_S = 8;
const CAR_WORD: [RegExp, string][] = [[/cab/, 'cab'], [/van/, 'van'], [/truck/, 'truck']];
/** what the HUD calls a mission car: 'vehicle_role.box_truck' → 'truck' */
const carWord = (role: string) => CAR_WORD.find(([re]) => re.test(role))?.[1] ?? 'car';
/**
 * The role car objective `idx` must be done in, or null. enter_vehicle names it; the goto, deliver and race legs after it
 * keep it until the player switches character. `vehicleOptional` opts a leg out; a foot chase never needs the car.
 */
export function legVehicle(m: MissionDef, idx: number): string | null {
  const o = m.objectives[idx]; if (!o || o.vehicleOptional) return null;
  if (o.type === 'enter_vehicle') return o.vehicle?.startsWith('vehicle_role.') ? o.vehicle : null;
  if (o.type !== 'goto' && o.type !== 'deliver' && !(o.type === 'chase' && o.race)) return null;
  for (let i = idx - 1; i >= 0; i--) {
    const q = m.objectives[i];
    if (q.type === 'switch_to') return null;
    if (q.type === 'enter_vehicle') return q.vehicle?.startsWith('vehicle_role.') ? q.vehicle : null;
  }
  return null;
}

/** a truck to lead or follow: he does that from the car he got in at step `boarded` (M15: after a Retry at the ice house his car was gone, and the truck drove off without him) */
const drivesAlong = (m: MissionDef, k: number, boarded: number) => /^(follow|escort|chase)$/.test(m.objectives[k].type) && !!m.objectives[k].target?.startsWith('vehicle_role.') && !m.objectives.slice(boarded + 1, k).some((q) => q.type === 'switch_to' || q.type === 'enter_vehicle');

export interface MissionHost {
  /** interior: the kind (null outdoors). where: the ids the point is in (hero id, tagged child unit, cell) and the child
   *  units tagged anywhere in that build, so 'interior.corwin_floor11' only counts on the 11th floor, not on 9F or the lobby */
  player(): { x: number; z: number; /** feet */ y?: number; lead: string; inCar: boolean; /** of the car he drives (m/s) */ speed?: number; interior: string | null; where?: { ids: string[]; units: string[] }; /** the car being driven (enter_vehicle with a role) */ vehicleId?: string | null };
  clock(): { minutes: number; date: string; weather?: string };
  /** has the active lead got this on him */
  hasItem?(item: string): boolean;
  /** what is said when a job fails and when it is tried again */
  fails?: FailsFile | null;
  /** where one of a scene's people stands; null: not in the world (yet) */
  stagedAt?(who: string): { x: number; y: number; z: number } | null;
  /** from where the player stands the camera can show this spot: near him, nothing before it */
  inPicture?(at: { x: number; y: number; z: number }): boolean;
  /** the player is still in the street doorway of the building he is in: not in the room yet */
  inDoorway?(): boolean;
  /** a point of that cell's floor, for the marker; null: not built, or no such cell */
  cellSpot?(room: string, cell: string): { x: number; z: number } | null;
  /** open floor in front of a room's desk: where one answers its telephone; null: no desk */
  deskSpot?(room: string): { x: number; z: number } | null;
  /** the desk itself, where its telephone stands */
  deskAt?(room: string): { x: number; y: number; z: number } | null;
  /** a thing of the room by interiors' marker, by its type or a word of its name: 'stash', 'coin locker' */
  /** how far off the head of the march is (m) */
  marchDistance?(): number;
  markSpot?(room: string, what: string): { x: number; y?: number; z: number } | null;
  /** the height of the street door of the building he is in */
  streetY?(): number;
  /** the name people call somebody by */
  nameOf?(id: string): string;
  /** a room of this build by its id: the sidewalk at its street door, and whether being in it can be told; null: not built */
  room?(id: string): { x: number; z: number; exact: boolean } | null;
  /** the payphone nearest to a point */
  nearestPhone?(x: number, z: number, r: number): { x: number; z: number } | null;
  state(): NarrativeState;
  loadDialogue(id: string): Promise<{ lines: DialogueLine[] } | null>;
  /** play one line (audio + subtitle); resolves when heard and readable */
  say(line: DialogueLine, script: string): Promise<void>;
  /** last: who just spoke and what they said (UI's choice screen leads with it) */
  choose(prompt: string | undefined, choices: { id: string; text: string; confirm?: string; disabled?: string }[], last?: { speaker?: string; line?: string }): Promise<string>;
  objective(o: { text: string; target?: { x: number; z: number; label?: string }; mission?: string; hint?: string; teach?: string[] } | null): void;
  notify(text: string): void;
  discover(placeId: string, notify: 'silent' | 'toast', mission: string): void;
  missionEnd(e: { result: 'passed' | 'failed'; side?: boolean; title: string; reason?: string; cash?: number; lines?: { label: string; value: string }[]; /** failed often enough here: offer skip() */ canSkip?: boolean }): void;
  addMoney(cents: number): void;
  /** pay (or charge, negative) one lead's own wallet, whoever is being played */
  payLead?(lead: string, cents: number, why?: string): void;
  /** an item into the active lead's pockets; false when the game has no such item */
  giveItem?(item: string): boolean;
  /** a side piece's vendor perks and dated payouts (gameplay sideRewards) */
  sideRewards?(r: { vendorPerks?: unknown[]; deferred?: unknown[] }): void;
  /** the police are after the player, or still searching */
  wanted?(): boolean;
  /**
   * The story goes on as another lead: change over, at `to` when content names a place (his own whereabouts otherwise),
   * and resolve when the player has control. False: not possible now (the player changes over by hand).
   */
  /** `room`: he is in it when the picture comes back, not on the sidewalk before it */
  switchLead?(lead: string, to: { x: number; z: number } | null, cut: string, room?: string): Promise<boolean>;
  /** the story moves on to this date (YYYY-MM-DD) */
  setDate?(date: string): void;
  /** the evening the calendar waits on for this job (world/calendar), or null; and back to it, when the job was left or lost */
  eveFor?(mission: string): string | null; backToEve?(date: string): void;
  setWeather?(w: 'clear' | 'overcast' | 'rain'): void;
  /**
   * A cutscene stands in for this dialogue: play it and resolve true, or false to have the lines spoken in the world.
   * Its choices go through choiceSet(), so a lock or an effect works the same in both.
   */
  scene?(missionId: string, objectiveId: string, script: string): Promise<boolean>;
  /** cents in the lead's pocket (choices that need or cost money) */
  money?(): number;
  /** the grade of the rhythm game just played, for lines with ifGrade */
  rhythmGrade?(): string | undefined;
  /** the way on foot, as the map shows it */
  wayOnFoot?(from: { x: number; z: number }, to: { x: number; z: number }): { x: number; z: number }[] | null;
  /** the player stands out in the roadway, among the cars */
  roadway?(): boolean;
  /** skip the clock forward to HH:MM (a fade, as in "Wait until 21:30") */
  waitTo?(hhmm: string): void;
  /** "Wait until 21:30?" (UI waitPrompt); resolves true to skip ahead */
  /** a film, a card or a menu is up: no question is laid over it */
  covered?(): boolean;
  askWait?(missionId: string, title: string, from: string, to: string): Promise<boolean>;
  missionBegin?(id: string): void;
  missionLines?(): { label: string; value: string }[];
  /** a cast character walking with the player (escort/follow); returns a release */
  companion?(castId: string): () => void;
  /** he stops where he is and waits for the player (true), or comes along again; returns where he stands */
  companionStay?(castId: string, stay: boolean): { x: number; z: number } | null;
  /** let go of now, he walks off toward there, and not merely away from the lead */
  companionLeaves?(castId: string, to: { x: number; z: number }): void;
  /** giver standing at a place, talkable; returns a remover */
  /** `room`: he waits inside it. The return lets him go; its `at` says where he stands (null: not there yet) */
  placeGiver?(castId: string, x: number, z: number, room?: string, /** his place in the scene he begins with */ as?: StagePerson): (() => void) & { at?: () => { x: number; y: number; z: number } | null };
  /** Someone to chase, tail, shake off or race (the sim's mission agents). One at a time; begin again replaces him. */
  agentBegin?(spec: AgentSpec): void;
  /** where he is and how it stands; 'failed': he could not be placed; null: on his way */
  agentState?(): AgentState | 'failed' | null;
  /** hold: he stands where he is, for the scene that follows; ambient: he goes about his business */
  agentEnd?(how: 'hold' | 'ambient' | 'remove'): void;
  /** who was held walks on to there, and stands; false: nobody is held */
  agentWalk?(x: number, z: number): boolean;
  /** the rhythm game has a screen: 'done' once it has been played */
  rhythmState?(): 'done' | 'playing' | null;
  /** the lights of a zone (world/PowerGrid): 'm15', 'm18' or a rectangle; `seconds` of play later they come back, left out: when it is switched on again. Saved and restored with the game */
  power?(zone: import('../world/PowerGrid').PowerZone, state: 'on' | 'dim' | 'off', seconds?: number): void;
  /** the people of a scene, brought before the player gets there; the return lets them go once he is away */
  stage?(people: StagePerson[], at: { x: number; z: number }, room: string | null, cell?: string): () => void;
  /** an elevator has him: its dark is on the screen */
  riding?(): boolean;
  /** a short dip to black before this talk, in which who has said goodbye goes (M7: the nurse, before Ma hears about Carl's money). True while it lasts */
  interval?(mission: string, objective: string): boolean;
  /** a scene begins: what he has in his hand goes away (he talked to Mayhew with the gun out, and the street called the police on him) */
  putAway?(): void;
  /** narrative's staging for a dialogue objective (content/scene_staging.json), if it has one */
  staging?(missionId: string, objectiveId: string): SceneStaging | null;
  /** whom a line is said to: a cast id, 'player', 'other', 'all', 'self', 'phone' (content/talk_eyes.json) */
  saidTo?(script: string, line: string): string | null;
  /** a photo objective: true once its people can be photographed; its state; its end */
  photoBegin?(o: { subject?: string; with?: string; minScreenFraction?: number; spottedM?: number; /** the subject is a place, not a person */ place?: { x: number; z: number } }): boolean;
  photoState?(): 'pending' | 'taken' | 'spotted' | null;
  photoEnd?(): void;
  /** a mission's car (vehicle_role.*) parked at a place: returns its vehicle id (null: none placed); idempotent per role */
  placeMissionVehicle?(role: string, x: number, z: number): string | null;
  /** a placed mission car: where it is and whether it can still be driven; null when it no longer exists */
  missionVehicle?(role: string): MissionCar | null;
  /** A scene's own car, parked at the free kerb place nearest (x, z), or exactly there when `yaw` is given; nobody can take it. Its id, or null. Stays till sceneCarGone. */
  sceneCar?(c: { id: string; /** the car of this role (content/vehicle_roles.json) */ role?: string; vclass?: string; model?: string; x: number; z: number; yaw?: number; paint?: number; /** switched on: 'beacon', 'head', 'hazard' */ lights?: string[] }): string | null;
  /** a place on the sidewalk about `m` metres from (x, z) with a clear view of it: where a lead stands who watches somebody there */
  watchSpot?(x: number, z: number, m: number): { x: number; z: number } | null;
  sceneCarGone?(id: string): void;
  /** where a scene's car stands */
  sceneCarAt?(id: string): { x: number; z: number } | null;
  /** somebody of the scene (`stage`) sits in it; null: out again */
  seatInCar?(who: string, car: string | null, seat?: 'driver' | 'passenger'): void;
  /** the player gets in beside the driver (no controls, no way out by himself); null: out on his side. False: could not. */
  ride?(car: string | null): boolean;
  /** the mission ended: take its car away unless the player is in it */
  releaseMissionVehicle?(role: string): void;
  /** story beats for gameplay's pocketbook (g.storyEvent, 2cb4c6d3): a mission offered, a side piece found, a mission done */
  /** a small case with the police is laid aside between two jobs of the story */
  settleLaw?(): void;
  /** the talk of a walk: he is in a shop, in a fight or out of earshot of whom he walks with (`far`: m that count as out of earshot) */
  walkApart?(far: number): boolean;
  /** a word of the other's when the talk goes on (companions.json `resume`) */
  walkResume?(): Promise<void>;
  story?(kind: 'missionOpen' | 'missionDone' | 'sideFound', id: string): void;
  /** gameplay g.questState: a side piece discovered (player near its place) / resolved */
  questState?(id: string, state: 'discovered' | 'after'): void;
  /** sneak / disguise objectives (gameplay stealthFromObjective + beginStealth); the zone is the objective's place */
  stealthBegin?(o: Objective, zone: { id: string; x: number; z: number; r: number } | null, missionId: string): void;
  stealthEnd?(): void;
  /** gameplay's combat-objective driver (d005b28a): spawn the squad at the anchor, poll, tear down on leave */
  combatBegin?(o: Objective, at: { x: number; y?: number; z: number } | null): boolean;
  /** where in a room one man holds it up: open floor by its desk or counter, in the player's sight and a few steps from him; null: no such place */
  holdUpSpot?(room: string): { x: number; y: number; z: number } | null;
  /** places marked in the room for the people of this fight */ fightSpots?(room: string, archetypes: string[]): [number, number, number][];
  combatState?(): { done: boolean; failed: string | null } | null;
  combatEnd?(): void;
  /** Systemic objectives (herd; `wait` with `calm`; `escort` of an npc target): the host takes it (true) or not (false,
   *  and the runtime falls back: herd → its fallbackType, calm-wait → its seconds, escort → reach `to`). `places`: the
   *  objective's resolved points. systemPrepare: the objective before one the host runs (put the horse on the street
   *  as the player arrives). pickup: a goto's `pickup` item on arrival. */
  systemPrepare?(o: Objective, places: { from: { x: number; z: number } | null; to: { x: number; z: number } | null }): void;
  /** Gameplay request 29: send the chase's quarry to report as a real witness (gameplay.missionWitness). */
  witnessBegin?(key: string, o: Objective, places: { from: { x: number; z: number } | null; to: { x: number; z: number } | null }): boolean;
  /** 'stopped' | 'called' once resolved (gameplay.missionWitnessOutcome); 'pending' or null while running. */
  witnessOutcome?(key: string): 'pending' | 'stopped' | 'called' | null;
  /** Gameplay's live witness state; its timeoutS (the walk's eta + 10 s, minimum 40) replaces the content default. */
  witnessInfo?(key: string): { timeoutS?: number } | null;
  systemBegin?(o: Objective, places: { from: { x: number; z: number } | null; to: { x: number; z: number } | null }): boolean;
  systemState?(): { done: boolean; failed: string | null } | null;
  systemEnd?(o: Objective): void;
  pickup?(item: string): void;
  /** a retry: the player back at a spot he stood on, on its floor, however high */
  putBack?(at: { x: number; y: number; z: number }): void;
  /** where a slot of a room is, by its role; null: the room is not built, or has none */
  roomSlot?(room: string, slot: string): { x: number; y: number; z: number } | null;
  /** a named point of a climb (interiors' traversal marks), when the building it is on stands and is loaded */
  climb?(name: string): Hop | null;
  /** through a way the city does not have between two buildings: black, and he stands at that slot of the other room. False: it could not be built */
/** dark, and he stands there, out of his car (Objective.cutTo) */
  carryTo?(x: number, z: number): Promise<boolean>;
  takeTo?(room: string, slot: string): Promise<boolean>;
  /** gameplay retry (request 20): a checkpoint at mission start, cleared on pass; mid-objective saves gameplay throttles */
  checkpoint?(): void;
  clearCheckpoint?(): void;
  /** gameplay's save of everything as a step begins, and back to it (false: it has none) */
  stepCheckpoint?(key: string): void;
  retryStep?(key: string): boolean;
  /** the clock back to a time it has shown */
  setClock?(c: { date: string; minutes: number }): void;
  midCheckpoint?(o: Objective, elapsedSec: number): void;
  /** at a counter with a stool for him: free, he sits and eats, his plate is empty (or he has left it); null: none here */
  atTable?(): 'free' | 'eats' | 'done' | null;
  /** something happens on the way, beside a thought (M12: a monte crew folds as she comes along). `ahead`: nothing yet, but it will at so much of the way of whoever walks there: set it up */
  onTheWay?(event: string, about: string | null, ahead?: number): void;
  /** a dialogue line was heard / may be skipped on a retry */
  heard?(lineKey: string): void;
  skip?(lineKey: string): boolean;
}

const isDone = (s: unknown) => typeof s === 'string' && s.startsWith('done');
/** a job of the main story (side pieces repeat, come and go) */
/** "Go into …" as the HUD can show it (40 characters): without the writers' brackets ("OTB parlor, invented"), the room itself where it has a name
 *  of its own ("the whispering arches"), else the house */
export function goInto(name: string | undefined): string {
  if (!name) return 'Go in';
  const n = name.replace(/\s*\([^)]*\)/g, ''), own = n.split(': ').at(-1)!; for (const q of [n, ...(/^the /.test(own) ? [own] : []), n.split(/[:,] /)[0]]) if (q.length <= 29) return `Go into ${q}`; // ("Go down to …" has 29 left)
  return 'Go inside';
}
const isMain = (m: MissionDef) => m.number !== undefined && m.kind !== 'side';
/** how anyone feels about anyone, from hate to trust */
const FEELING = 5;
/** the lead objective `idx` is played by: the last switch before it, else the job's own; undefined when content doesn't say */
export function leadAt(m: MissionDef, idx: number): string | undefined {
  for (let i = Math.min(idx, m.objectives.length) - 1; i >= 0; i--) if (m.objectives[i].type === 'switch_to') return m.objectives[i].character ?? m.objectives[i].target;
  return m.playAs;
}
const hm = (s: string) => { const [h, m] = s.split(':').map(Number); return (h % 24) * 60 + (m || 0); };
const inWindow = (min: number, w: [string, string]) => { const a = hm(w[0]), b = hm(w[1]); return a <= b ? min >= a && min < b : min >= a || min < b; };
/** The mission part of a save (section 'mission'). */
export interface SavedMission { id: string; objective: string; elapsed: number; /** corner of a walked route reached so far */ leg?: number }

/** m off the way before the other stops; m away from him before he loses patience; s between his lines */
/** How far p is from the piece of the way A to B, the nearest point of it, and how far along that is (m). */
function offWay(p: { x: number; z: number }, A: { x: number; z: number }, B: { x: number; z: number }) {
  const dx = B.x - A.x, dz = B.z - A.z, L = Math.hypot(dx, dz), k = L ? Math.max(0, Math.min(1, ((p.x - A.x) * dx + (p.z - A.z) * dz) / (L * L))) : 0, x = A.x + dx * k, z = A.z + dz * k;
  return { x, z, along: k * L, off: Math.hypot(p.x - x, p.z - z) };
}
export const STRAY = { off: 30, far: 40, wait: 45, first: 10, start: 60, past: 25 } as const;
/** objectives a host system runs (gameplay's horse) when it can: herd, a calm-wait, an escort of an npc */
const isSystemic = (o: Objective) => o.type === 'herd' || (o.type === 'wait' && !!o.calm) || (o.type === 'escort' && !!o.target?.startsWith('npc.'));
/** the `fail` types content declares that something acts on. player_down and busted: main.ts (wasted, arrested);
 *  vehicle_destroyed: lostCar. essential_died: castDied. timer: outOfTime. spotted: sneaking (main.ts) photographs (photograph) and tails (pursue), as target_lost and caught. tests/missionGate.test.ts holds content to this list. */
/** a fight or a scene whose people can't be placed: how often to try again, and for how long before the job is called off */
/** a body takes a while to build on a slow machine: a photo waits this long for its people */
/** so long the one who was followed has to reach the other before the picture may be taken without that */
const MEET_S = 60;
const PHOTO_GIVE_UP_S = 45;
/** how near a street scene's people the player has to be for it to begin (m) */
const TALK_M = { foot: 3.2, car: 11, room: 3 } as const; // (6.5 on foot: Mr. Baek talked from behind two passers-by)
/** no word of a chase's man this long (s): he was not placed */
const AGENT_WAIT_S = 5;
const SPAWN_RETRY_S = 2, SPAWN_GIVE_UP_S = 14;
/** where a refused spawn tries next, round the place it was meant for (m) */
const SPAWN_NUDGE: readonly [number, number][] = [[0, 0], [8, 0], [-8, 0], [0, 8], [0, -8], [16, 0], [0, 16]];
/** a `wait` counts while the player stays within this of where it began (m) */
const WAIT_NEAR_M = 25;
/** m to whom he walks with: beyond this a talk stops, and within this it goes on */
const EARSHOT_M = 15, BACK_M = 12;
/** fails at the same objective before the card offers to skip it */
export const SKIP_AFTER = 3;
export const FAILS_READ: ReadonlySet<string> = new Set(['player_down', 'busted', 'vehicle_destroyed', 'essential_died', 'timer', 'spotted', 'target_lost', 'caught']);
/** an escape over the roofs goes on till he is over them, this long at most */
const ROOFS_S = 300;
/** so long he may look for his stool before he is asked whether to wait (s) */
const STOOL_S = 25;
/** so long is it quiet between a line and a thought (s) */
const HUSH_S = 5;
/** so far from a small job's talk he has left it */
const LEFT_M = 60;
/** ... and this long back down before whoever waits under the roofs can have him (s) */
const LOW_S = 3;
const PLACEHOLDER = new Set(['combat', 'photo']); // photo is live when the host has photoBegin; combat is live when the host has combatBegin (gameplay d005b28a)

/** "Talk to Mrs. Pruitt in the lobby" on the key: "Talk to Mrs. Pruitt" */
export function talkLabel(text: string | undefined, name?: string): string {
  const m = /^((?:Talk to|Check on|Meet|Speak with) .+?)(?: (?:in|at|by|on|under|behind|outside|near|before|for|about)\b.*|[,.].*)?$/.exec((text ?? '').replace(/\b(Mrs|Mr|Ms|Dr|Sgt|Lt|Det)\./g, '$1\u0000')); const s = m?.[1].replace(/\u0000/g, '.');
  return s && s.length <= 32 ? s.replace(/^Meet /, 'Talk to ') : name ? `Talk to ${name}` : 'Talk';
}

const CALM_S = 4;

/** "Answer the desk phone", "Use the desk to wait for 11 p.m.": what he does there, without when and where */
export function thingLabel(text: string | undefined): string {
  const s = (text ?? '').replace(/(?:, | in | at | on | by | to wait| until ).*$/, '').replace(/\.$/, ''); return s && s.length <= 32 && !/^Wait/.test(s) ? s : /wait|until/i.test(text ?? '') ? 'Wait' : 'Use it';
}
export interface StepMark { kind: 'person' | 'thing'; label: string; x: number; y: number; z: number; d: number; key: boolean }

export class MissionRuntime {
  active: { def: MissionDef; idx: number; /** where the way of this step began, and how long nobody has said anything (s): Objective.thoughts */ way?: { x: number; z: number }; /** what will happen on it has been set up (host.onTheWay) */ laid?: boolean; /** the rest of the way to a house has been left out */ wasCut?: boolean; hush?: number; /** the player has left the walk (Objective.stray): where the other waits, for how long he has seen nothing of him, what he has said; gone ahead */ stray?: { at: { x: number; z: number }; t: number; n: number; shop?: boolean; /** the player has been away from him: only then can he be back */ left?: boolean; gone?: boolean }; /** he has used what the step wants him to (Objective.use) */ used?: boolean; lostRace?: boolean; t: number; busy: boolean; skipped: number; asked?: boolean; leg?: number; /** the step that stopped waiting for him to come in or up to somebody */ /** talks of a walk still being said, and the last of them */ walkTalk?: number; walkChain?: Promise<unknown>; gaveUp?: number; sysTried?: boolean; witTried?: boolean; witLive?: boolean; /** seconds since the mission (or this retry) began */ total: number; spawnT?: number; spawnTries?: number; anchor?: { x: number; z: number }; said?: string; /** a dialogue waiting: for the police to give up, or for the player to come into the room */ held?: string; /** where he stood when the talk began */ talkAt?: { x: number; z: number }; /** s he has not been at the wheel yet, the car he is to drive after waiting */ wheelT?: number; heldT?: number; /** s he has stood by them, unseen by the camera */ closeT?: number; /** how long he has been on his way up or down to them */ climbT?: number; /** over the roofs (M8): points passed; built, as last seen */ /** since when he is down at street level again (s) */ lowT?: number; hops?: number; roofs?: Hop[]; photoLive?: boolean; /** the one who was followed here is on his way to the other in the picture */ met?: number; /** a tail: where it began, and whether the thought on the way has been said */ from?: { x: number; z: number }; /** the thought on the way is being spoken; s he has been there meanwhile */ saying?: number; thought?: boolean; wasNear?: boolean; chase?: Chase | null; chaseT?: number; hudT?: number } | null = null;
  private givers = new Map<string, { remove: () => void; x: number; z: number; who: string; down?: boolean; at?: () => { x: number; y: number; z: number } | null }>();
  private interiorsById: Map<string, { address: string; kind?: string; name?: string }>;
  checkT = 0;
  private releaseCompanion: (() => void) | null = null;
  /** a talk start's giver, kept from begin() until the first non-dialogue objective (or the mission ends) */
  private heldGiver: (() => void) | null = null;
  private releaseHeldGiver() { const r = this.heldGiver; this.heldGiver = null; this.heldWho = null; r?.(); }
  private heldWho: string | null = null;
  /** cast id of the companion now walking with the player (kept across objectives when the same) */
  private companionWho: string | null = null;

  constructor(private host: MissionHost, private places: Places, readonly missions: Map<string, MissionDef>, interiors: { id: string; address: string; kind?: string; name?: string }[], private placeRecs: Map<string, PlaceRec>) {
    this.interiorsById = new Map(interiors.map((i) => [i.id, i]));
    for (const [id, m] of missions) if (!m.start) missions.set(id, normalizeSide(m));
  }
  private discovered = new Set<string>();
  /** missions already reported as offered (story missionOpen fires once per session per mission) */
  private opened = new Set<string>();

  /** The repeatable jobs and the side pieces that come with them. */
  addActivities(jobs: readonly ActivityDef[], pieces: readonly MissionDef[]) {
    this.jobs = new Map(jobs.map((j) => [j.id, j]));
    for (const m of specialEditions(pieces, this.jobs)) this.missions.set(m.id, m);
    for (const j of jobs) { const d = buildShift(j, this.host.state().visits?.[j.id] ?? 0, (r) => !!this.where(r)); if (d) this.missions.set(j.id, d); }
    for (const m of this.missions.values()) if (m.editionOf) (this.editions.get(m.editionOf) ?? this.editions.set(m.editionOf, []).get(m.editionOf)!).push(m.id);
  }
  private jobs: ReadonlyMap<string, ActivityDef> = new Map();
  private editions = new Map<string, string[]>();
  private rangAt = -Infinity;
  /** a job's next shift, once the last is done (or a save with other shifts behind it was loaded) */
  private freshShift(m: MissionDef): MissionDef {
    const n = this.host.state().visits?.[m.id] ?? 0; if (!m.activity || m.activity.shift === n || this.active?.def === m) return m;
    const d = buildShift(this.jobs.get(m.id)!, n, (r) => !!this.where(r)); if (!d) return m;
    this.missions.set(m.id, d); return d;
  }

  /** Resolve a narrative place reference (loc.*, interior.*, intersection, address) to world x/z. */
  resolve(ref: string) { return this.where(ref); }

  status(id: string): Status {
    const s = this.host.state().missions[id] as Status | undefined, m = this.missions.get(id);
    if (!m) return s === 'done' ? 'done' : 'locked'; // an id this build doesn't have (UI asks by id): never throw
    // a repeatable job: never done for good, never failed for good; its special edition goes first
    if (m.activity) {
      if (this.active?.def.id === id) return 'active';
      if (this.absMinute() - (this.host.state().jobsAt?.[id] ?? -Infinity) < m.activity.cooldownMin) return 'done';
      return this.requirementsMet(m) && !(this.editions.get(id) ?? []).some((e) => this.status(e) === 'available') ? 'available' : 'locked';
    }
    // repeatable side pieces: 'done@<date>' — available again on a later day that meets the requirements
    if (s?.startsWith('done@')) return s.slice(5) !== this.host.clock().date && this.requirementsMet(m) ? 'available' : 'done';
    if (s === 'done' || s === 'active' || s === 'failed') return s;
    return this.requirementsMet(m) ? 'available' : 'locked';
  }

  requirementsMet(m: MissionDef): boolean {
    const st = this.host.state(), r = m.requires ?? {}, c = this.host.clock();
    if ((r.flags ?? []).some((f) => !st.flags[f])) return false;
    if ((r.notFlags ?? []).some((f) => st.flags[f])) return false;
    if (r.act !== undefined && st.act < r.act) return false;
    if ((r.missionsDone ?? []).some((id) => !isDone(st.missions[id]))) return false;
    // a night job (21:00-01:00): the hour after midnight belongs to the evening before
    const w = r.timeWindow, late = !!w && hm(w[0]) > hm(w[1]) && c.minutes < hm(w[1]);
    const day = late ? new Date(Date.parse(c.date + 'T12:00:00Z') - 86_400_000).toISOString().slice(0, 10) : c.date;
    // the story's dates say "not before": a job of the main story then waits until it is played (26 of 32 have one day only)
    const eve = this.host.eveFor?.(m.id); // (a day the calendar waits for: the job opens on the evening before, at its own hour, and brings its day along)
    if (r.dateRange && !(eve && c.date >= eve) && (day < r.dateRange[0] || (!isMain(m) && day > r.dateRange[1]))) return false;
    if (r.timeWindow && !inWindow(c.minutes, r.timeWindow)) return false;
    if (r.weather && !isMain(m) && c.weather && !r.weather.includes(c.weather)) return false; // the story never waits for the sun
    if (r.dim && !isDimNight(c.date, c.minutes)) return false;
    if (r.items?.some((i) => !this.host.hasItem?.(i))) return false;
    if (r.visits && (st.visits?.[r.visits.id] ?? 0) < r.visits.n) return false;
    if (m.acts?.length && !m.acts.includes(st.act)) return false;
    if (m.blockedOn?.length || (!this.host.rhythmState && m.objectives.some((o) => o.type === 'rhythm'))) return false;
    if (m.repeatable?.weekday && WEEKDAYS[new Date(c.date + 'T12:00:00Z').getUTCDay()] !== m.repeatable.weekday) return false;
    return true;
  }

  /** how a main job stands, its day and hour aside (world/calendar) */
  standing(id: string): 'done' | 'open' | 'active' | 'shut' {
    if (this.active?.def.id === id) return 'active'; const m = this.missions.get(id); if (!m || isDone(this.host.state().missions[id])) return 'done';
    return this.requirementsMet({ ...m, requires: { ...(m.requires ?? {}), dateRange: undefined, timeWindow: undefined, weather: undefined } }) ? 'open' : 'shut';
  }
  /**
   * Nothing of the story can be done now, only later: when, and the job that opens then (the earliest), and where. Null while a story job runs or any is
   * open, and for a wait of an hour or less; in the first five jobs for no wait at all (oversight, 31 Dec: M3 ends about 4 AM, M4 opens at 8 the same
   * morning, and nothing told a new player; before, only a later day counted).
   */
  storyGap(): { date: string; minutes: number; mission: string; where?: string } | null {
    if (this.active) return null; type G = { date: string; minutes: number; mission: string; where?: string };
    const c = this.host.clock(), today = c.date, st = this.host.state(); let best: G | null = null, first = 0;
    const later = (g: G) => (Date.parse(`${g.date}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 60_000 + g.minutes - c.minutes;
    for (const m of this.missions.values()) {
      if (!isMain(m) || isDone(st.missions[m.id])) continue;
      const r = m.requires ?? {}, from = r.dateRange?.[0];
      if (!this.requirementsMet({ ...m, requires: { ...r, dateRange: undefined, timeWindow: undefined } })) continue;
      const eve = this.host.eveFor?.(m.id), day = eve ?? from, opens = r.timeWindow ? hm(r.timeWindow[0]) : 9 * 60; let g: G;
      if (day && day > today) g = { date: day, minutes: opens, mission: m.id };
      else if (!this.onlyTheHour(m)) return null; // it is open, or waits for something no clock brings
      else g = { date: opens > c.minutes ? today : new Date(Date.parse(`${today}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10), minutes: opens, mission: m.id };
      if (!best || later(g) < later(best)) { best = { ...g, where: this.startAt(m)?.name }; first = m.number ?? 99; }
    }
    return best && (first <= 5 || later(best) > 60) ? best : null;
  }

  /** The day the story names for its next job, for the player to read (the sleep card). Nothing waits for it: a job whose day has gone by is still there. */
  pinnedDate(): string | null {
    const st = this.host.state(); let d: string | null = null;
    for (const m of this.missions.values()) { const last = isMain(m) ? m.requires?.dateRange?.[1] : undefined; if (last && !isDone(st.missions[m.id]) && (!d || last < d)) d = last; }
    return d;
  }
  /** Saves from before `rewards.act` was read finished Act 1's last job and stayed in Act 1: the act follows what is done. */
  private syncAct() {
    const st = this.host.state();
    for (const m of this.missions.values()) if (m.rewards?.act !== undefined && m.rewards.act > st.act && isDone(st.missions[m.id])) st.act = m.rewards.act;
  }
  /** gameplay fh23: night_desk starts {marker:'interior.corwin_lobby', at:'loc.corwin_hotel'}. Asking only `at` (a loc,
   *  never in where.ids) said no inside the lobby, so any of the refs given counts. */
  inAnyInterior(refs: (string | undefined)[], p: ReturnType<MissionHost['player']>) {
    const rs = refs.filter((r): r is string => !!r);
    return rs.length ? rs.some((r) => this.inInterior(r, p)) : this.inInterior(undefined, p);
  }

  /** Is the player inside the interior `ref`? Exact when the host reports where (a tagged room or the hero itself); a
   *  room of this build the player isn't in, or another known interior, is a no. Otherwise (untagged generic unit) the
   *  old rule: any interior within 60 m of the ref's address. */
  inInterior(ref: string | undefined, p: ReturnType<MissionHost['player']>) {
    if (!p.interior) return false;
    const tgt = this.where(ref), near = !tgt || Math.hypot(tgt.x - p.x, tgt.z - p.z) < 60;
    if (!ref || !p.where) return near;
    // ids: the building, the room of it that he is in, the cell. The Corwin's lobby is the building's id too, and the 11th floor is not the lobby
    if (p.where.ids[0] === ref && p.where.ids[1] !== ref && this.interiorsById.has(p.where.ids[1])) return false;
    if (p.where.ids.includes(ref)) return true;
    if (p.where.units.includes(ref)) return false;
    // a room this build has is that room and no other: a diner at Feld's address is not his loft on nine (story run, M4)
    const room = this.roomOf(ref); if (room) return !room.exact && p.where.ids.includes(room.id);
    if (p.where.ids.some((id) => this.interiorsById.has(id))) return false;
    return near;
  }

  /**
   * Gameplay request 29 (narrative pass13): a witness chase always resolves to one outcome and sets its flags.
   * With gameplay's witness live, its outcome decides (caught / leaned on / paid = stopped; filed = called).
   * Without it (headless, no host hook, spawn failed): the content's timeout counts as called, never a silent 3 s pass.
   */
  private witnessChase(a: NonNullable<MissionRuntime['active']>, o: Objective): boolean {
    const w = o.witness!, key = `${a.def.id}.${o.id}`;
    if (!a.witTried || (!a.witLive && this.host.witnessBegin && this.retryDue(a))) {
      a.witTried = true; a.witLive = !!this.host.witnessBegin?.(key, o, { from: this.nudged(a, this.where(w.from)), to: this.where(w.to) ?? null });
      if (a.witLive) a.t = 0; // his walk starts now
    }
    let out = a.witLive ? this.host.witnessOutcome?.(key) ?? null : null;
    // gameplay's own timeout (it files the report when it expires) wins while its witness is live, so the two agree
    const gi = a.witLive ? this.host.witnessInfo?.(key) ?? null : null;
    if ((out === null || out === 'pending') && a.t >= (gi?.timeoutS ?? w.timeoutS ?? 40) + (a.witLive ? 5 : 0)) { out = 'called'; if (!a.witLive) console.warn(`[mission] ${key}: no witness could be placed; counted as called`); }
    if (out !== 'stopped' && out !== 'called') return false;
    const st = this.host.state();
    for (const f of (out === 'stopped' ? w.onStopped : w.onCalled)?.setFlags ?? []) st.flags[f] = true;
    return true;
  }

  where(ref?: string) {
    if (ref && this.relocated && ref === this.relocated.from) return { x: this.relocated.x, z: this.relocated.z, name: this.places.resolve(ref)?.name ?? ref };
    if (!ref) return null;
    const p = this.places.resolve(this.interiorsById.get(ref)?.address ?? ref);
    // the room's own street door, not the middle of the block its address names (up to 120 m apart, and across an avenue)
    // (Mr. Baek stood on the asphalt of a parking lot down the block: his shop has another name than his place)
    const door = this.roomOf(ref.startsWith('loc.') ? this.places.place(ref)?.interior ?? `interior.${ref.slice(4)}` : ref);
    return door ? { x: door.x, z: door.z, name: p?.name ?? this.interiorsById.get(ref)?.name ?? ref } : p;
  }
  private rooms = new Map<string, { x: number; z: number; exact: boolean; id: string }>();
  /** Where the build has this room: its street door; `exact`: it can tell when the player is in it. A room inside another
   *  (the Arden's back stairs, the Varelas vault) has the door of the one at the same address. Null: the build has neither. */
  private roomOf(ref: string) {
    if (!this.host.room || !ref.startsWith('interior.')) return null;
    const had = this.rooms.get(ref); if (had) return had;
    let r = this.host.room(ref), id = ref;
    if (!r) {
      const base = (a?: string) => a?.split('(')[0].trim(), mine = base(this.interiorsById.get(ref)?.address); if (!mine) return null;
      for (const [k, v] of this.interiorsById) if (k !== ref && base(v.address) === mine && (r = this.host.room(k))) { id = k; r = { ...r, exact: false }; break; }
    }
    if (!r) return null;
    const out = { ...r, id }; this.rooms.set(ref, out); return out;
  }

  // ---- encounters a trigger starts (gameplay request 25: narrative's content/triggers, run by gameplay's RandomEvents)
  /** side pieces a trigger file starts: never begun by walking up to them (the trigger owns when, where and how often) */
  readonly triggered = new Set<string>();
  /** the spot a triggered encounter fired at: its start place resolves there (a trigger with `alsoAt` fires at the nearest) */
  private relocated: { from: string; x: number; z: number } | null = null;
  /** called once when any mission ends: passed, failed or abandoned */
  onEnded: ((id: string, how: 'passed' | 'failed' | 'abandoned') => void) | null = null;
  /** Begin a trigger-started encounter at `spot`. Repeats are the trigger's business (cooldowns), so a piece already done
   *  runs again. False when another mission is running or the spec isn't in this build. */
  beginTriggered(id: string, spot?: { x: number; z: number }) {
    const m = this.missions.get(id); if (!m || m.blockedOn?.length || this.active || this.askedT > 0 || this.storyWaits()) return false;
    this.relocated = spot && m.start.at ? { from: m.start.at, x: spot.x, z: spot.z } : null;
    this.begin(m);
    return true;
  }
  /** Quietly drop the running mission (a triggered encounter the player walked away from): no card, no fail. */
  abandon() {
    const a = this.active; if (!a) return;
    const cur = this.current(); if (cur && (cur.type === 'sneak' || cur.type === 'disguise')) this.host.stealthEnd?.();
    if (this.combatLive) { this.combatLive = false; this.host.combatEnd?.(); }
    this.endSystem(cur);
    this.releaseCompanion?.(); this.releaseCompanion = null; this.companionWho = null; this.releaseHeldGiver(); this.carAway();
    this.host.state().missions[a.def.id] = 'available';
    this.host.clearCheckpoint?.();
    this.host.objective(null);
    this.active = null;
    this.ended(a.def.id, 'abandoned');
  }
  private ended(id: string, how: 'passed' | 'failed' | 'abandoned') {
    { const m = this.missions.get(id); if (how === 'passed' && m && isMain(m)) this.calm = CALM_S; } { const p = this.host.player(); this.passedAt = how === 'passed' ? { x: p.x, z: p.z } : null; }
    if (how !== 'passed') { const eve = this.host.eveFor?.(id); if (eve) this.host.backToEve?.(eve); }
    this.lightsBack(how === 'passed');
    this.letPeopleGo(); this.host.photoEnd?.(); this.heldAgent = null; this.host.agentEnd?.('ambient');
    this.relocated = null;
    for (const id of this.sceneCars) this.host.sceneCarGone?.(id); this.sceneCars.clear(); this.carDue = null;
    for (const role of this.roleCars.keys()) this.host.releaseMissionVehicle?.(role);
    this.roleCars.clear();
    this.onEnded?.(id, how);
  }
  /** vehicle_role.* → the placed car's id, for the active mission (gameplay/narrative dr3: M3 "Get in Delroy's cab") */
  private roleCars = new Map<string, string>();
  private placeRoles(m: MissionDef, fromObjective = 0) {
    if (!this.host.placeMissionVehicle) return;
    for (const [i, o] of m.objectives.entries()) {
      if (o.type !== 'enter_vehicle' || !o.vehicle?.startsWith('vehicle_role.') || this.roleCars.has(o.vehicle)) continue;
      // a retry past the boarding: the new car waits by the player, not back where the mission began
      if (fromObjective > i && !m.objectives.some((_, k) => k >= fromObjective && (legVehicle(m, k) === o.vehicle || drivesAlong(m, k, i)))) continue;
      const at = fromObjective > i ? this.host.player() : [o.at, o.place, m.start.at, m.start.marker].map((r) => this.where(r)).find((w) => !!w) ?? null; if (!at) continue; // (content names it in `place`: Moretti's van stood at the Corwin, 300 m from her shop, M10)
      const id = this.host.placeMissionVehicle(o.vehicle, at.x, at.z); if (id) this.roleCars.set(o.vehicle, id);
    }
  }

  /** Where the story goes on: every main job that can be begun now, for the map. Who waits in a room is marked at its street door, not at the corner the house's
   *  address names (M11: Rita is in her bar, and the corner thirty metres off was empty). */
  startMarkers(): { id: string; title: string; x: number; z: number; lead?: string; window?: [string, string] }[] {
    const out: ReturnType<MissionRuntime['startMarkers']> = []; if (this.active && isMain(this.active.def)) return out;
    for (const m of this.missions.values()) {
      if (!isMain(m) || m.start.type === 'phone') continue; const w = m.requires?.timeWindow as [string, string] | undefined;
      // only the hour is wrong: marked all the same, with its hours on the card. Six hours in the infirmary took the star of a job from 7 to 11 PM off the map
      if (this.status(m.id) !== 'available' && !this.onlyTheHour(m)) continue;
      const at = this.startAt(m); if (at) out.push({ id: m.id, title: m.title, x: at.x, z: at.z, ...(m.playAs ? { lead: m.playAs } : {}), ...(w ? { window: w } : {}) });
    }
    return out;
  }
  /** everything is there for it but the time of day */
  private onlyTheHour(m: MissionDef): boolean { return !!m.requires?.timeWindow && this.status(m.id) === 'locked' && this.requirementsMet({ ...m, requires: { ...m.requires, timeWindow: undefined } }); }
  private early: string | null = null;
  /** where he passed a job: the next one's "Wait until …?" does not come up over that moment (first-hour playthrough). He is asked when he has been away, or waits at the desk */
  /** s after a job is passed in which nothing else of the story begins: the end card has the picture for itself */
  private calm = 0;
  private passedAt: { x: number; z: number } | null = null;
  /** at the desk or the bed, by the place of a story job hours too soon: its own card instead of the plain one. False: nothing of the story waits here */
  waitHere(): boolean {
    const p = this.host.player(); if (this.active) return false; const m = [...this.missions.values()].find((q) => { const at = isMain(q) && q.start.type !== 'phone' && this.onlyTheHour(q) ? this.startAt(q) : null; return !!at && Math.hypot(at.x - p.x, at.z - p.z) <= 25; });
    if (!m) return false; this.passedAt = this.early = null; this.tooEarly(m, p, 25); return this.early === m.id;
  }
  /**
   * What the step asks of him, and where it is: the person he is to talk to, the telephone he is to answer, the desk he is to wait at, whom he is to
   * photograph. One rule for every step: as long as something waits for him to come up to it, it is marked, and near by it has a key (first-hour playthrough:
   * half a minute beside Mrs. Pruitt, more than one before Mr. Hollis, and the wrong telephone). `key`: false, the mark alone.
   */
  wantsMark: StepMark | null = null;
  private marks(o: Objective, kind: StepMark['kind'], at: { x: number; y?: number; z: number } | null | undefined, name?: string, key = true) {
    const p = this.host.player(); if (!at) return; const d = Math.hypot(at.x - p.x, at.z - p.z), y = at.y ?? p.y ?? 0; if (d < 40) this.wantsMark = { kind, label: kind === 'person' ? talkLabel(o.text, name) : thingLabel(o.text), x: at.x, y, z: at.z, d, key: key && Math.abs(y - (p.y ?? y)) < 2.5 };
  }
  /** he pressed it: they talk now, whatever stands between them */
  talkNow(): boolean { const a = this.active; if (!a || a.busy || !this.wantsMark?.key) return false; a.gaveUp = a.idx; this.wantsMark = null; return true; }
  /** he stands where a story job begins, hours too soon: "Wait until 7:00 PM?" (before, nothing at all happened there). Once for each time he comes */
  private tooEarly(m: MissionDef, p: { x: number; z: number; inCar?: boolean; lead: string }, r = 14) {
    const at = this.startAt(m), w = m.requires!.timeWindow!, d = at ? Math.hypot(at.x - p.x, at.z - p.z) : 1e9;
    if (this.early === m.id) { if (d > 40) this.early = null; return; }
    if (this.passedAt) { if (Math.hypot(this.passedAt.x - p.x, this.passedAt.z - p.z) < 40) return; this.passedAt = null; }
    if (d > r || p.inCar || this.early || this.host.covered?.() || this.host.wanted?.() || !this.host.askWait || !this.host.waitTo || (m.playAs && m.playAs !== p.lead)) return;
    this.early = m.id; void this.host.askWait(m.id, m.title, w[0], w[1]).then((ok) => { if (ok && !this.active && this.onlyTheHour(m)) this.host.waitTo!(w[0]); });
  }
  private startAt(m: MissionDef) { return this.startSpot(m); }

  /** Givers to show and talk to (gameplay.bindTalk). */
  nearestTalkable(x: number, z: number, r: number) {
    let best: { id: string; name: string; x: number; z: number } | null = null, bd = r, main = false; const y = this.host.player().y, street = this.host.streetY?.();
    for (const [id, g] of this.givers) {
      // only whom talk() would answer for: in a story job nobody offers another, and his useless "Talk" took the key from the door he stood by (M14, the vault)
      if (g.down || (this.active && (this.active.def.kind !== 'side' || this.missions.get(id)?.kind === 'side'))) continue;
      if (g.at) { const w = g.at(); if (!w) continue; g.x = w.x; g.z = w.z; if (y !== undefined && w.y !== undefined && Math.abs(w.y - y) > 2.5) continue; } // in a room: where he really stands, and on that floor (Mr. Feld on the ninth was talked to from the diner below)
      else if (y !== undefined && street !== undefined && y > street + 2.5) continue; // somebody on the sidewalk, and he is upstairs
      // of two within reach the story's has the word: Mrs. Pruitt stood between Teddy and Bernard's table, and nobody could begin M21 but by her red rice
      const m = this.missions.get(id), first = !!m && isMain(m), d = Math.hypot(g.x - x, g.z - z); if (d < r && (first !== main ? first : d < bd)) { main = first; bd = d; best = { id, name: m?.title ?? id, x: g.x, z: g.z }; }
    }
    return best;
  }
  /** the third job of the story is not done yet */
  beginner(): boolean { for (const m of this.missions.values()) if (isMain(m) && m.number === 3) return this.status(m.id) !== 'done'; return false; }
  /** a story job begins: the side job that is open steps back, says so, and can be taken up again */
  private sideLater() { if (this.active && !isMain(this.active.def)) { this.host.notify(`${this.active.def.title}: later`); this.abandon(); } }
  talk(missionId: string) {
    const m = this.missions.get(missionId); if (!m || this.status(m.id) !== 'available') return;
    // a small thing of the street that began on the way (a cart on fire by the Corwin): he has walked up to somebody of the story and wants to talk. The
    // prompt was there and the key did nothing (M14)
    if (isMain(m)) this.sideLater();
    if (!this.active) this.begin(m);
  }

  /** A main mission's talk start is available within `r` of a side piece's start spot (gameplay dr3: an auto side piece at the same
   *  spot as a main mission's giver would start before the player could talk; main missions win there). */
  /** a place out of doors, and he is right over it, floors up (or down in the cellar): not there yet. Nick was at the loading dock on the twentieth floor (M27) */
  private floorsOver(o: Objective, p: ReturnType<MissionHost['player']>): boolean {
    const y = p.interior && p.y !== undefined && !(o.to ?? o.at ?? o.marker ?? '').startsWith('interior.') ? this.host.streetY?.() : undefined; return y !== undefined && y < 1e8 && Math.abs(p.y! - y) > 3.5;
  }
  /** a main job of this lead whose man waits within `r` m of here */
  waitsHere(r = 25): boolean { const p = this.host.player(); return !(this.active && isMain(this.active.def)) && (this.mainTalkNear(p, r) || this.giverNear(p, 6)); }
  /** anybody with a job to offer stands within `r` m, side jobs too: E is theirs, not the chair's (Carmen's kitchen, the_pot: the key began her talk and "Kill some time" at once) */
  private giverNear(p: { x: number; z: number }, r: number): boolean { for (const g of this.givers.values()) { const q = g.at?.() ?? g; if (g.who && Math.hypot(q.x - p.x, q.z - p.z) < r) return true; } return false; }
  private mainTalkNear(spot: { x: number; z: number }, r: number) {
    for (const o of this.missions.values()) {
      if (o.kind === 'side' || o.start.type !== 'talk' || this.status(o.id) !== 'available') continue;
      if (o.playAs && o.playAs !== this.host.player().lead) continue; const at = this.startAt(o); if (!at) continue;
      if (Math.hypot(at.x - spot.x, at.z - spot.z) < r) return true; // the giver stands inside the side piece's start radius
    }
    return false;
  }
  /** Points traffic keeps clear of (sim setKeepClear: no delivery stop within 40 m). The active mission's start and
   *  current objective's places (route, to, at, marker); with none active, every available mission's start. */
  keepClearPoints(): { x: number; z: number }[] {
    const out: { x: number; z: number }[] = [];
    const put = (ref?: string) => { const w = ref ? this.where(ref) : null; if (w) out.push({ x: w.x, z: w.z }); };
    if (this.active) {
      const m = this.active.def, o = this.current();
      put(m.start.at ?? m.start.marker);
      if (o) { for (const r of o.route ?? []) put(r); put(o.to); put(o.herd?.to); put(o.at); put(o.marker); }
    } else for (const m of this.missions.values()) if (this.status(m.id) === 'available') put(m.start.at ?? m.start.marker);
    return out;
  }
  /** Each frame (cheap; the availability scan runs twice a second). */
  update(dt: number) {
    this.wantsMark = null; this.walkTogether(dt);
    if (this.darkTill && this.absMinute() >= this.darkTill.at) { this.host.power?.(this.darkTill.zone, 'on'); this.darkTill = null; } // he slept, or went on to the next job
    const p = this.host.player();
    // an open side job never keeps the story from beginning (oversight; M11 and M12: nobody stood at the door while a cart burned round the corner)
    if (this.active) { this.tick(dt, p); if (!this.active || isMain(this.active.def)) return;
      // a talk of the street he has walked away from goes on without him, and as long as it did nobody of the story came (two cart vendors waited for his word 700 m off, and Earl was not at his stand: M13)
      if (this.active.busy) { const w = this.active.talkAt; if (w && !this.current()?.voice && Math.hypot(w.x - p.x, w.z - p.z) > LEFT_M) this.sideLater(); return; } }
    const side = !!this.active;
    this.askedT = Math.max(0, this.askedT - dt);
    if (!side && this.calm > 0) { this.calm -= dt; return; }
    if ((this.checkT -= dt) > 0) return; this.checkT = 0.5;
    if (side && this.storyWaits()) { this.sideLater(); return void (this.checkT = 0); } // a loaded story job comes before whatever the street began meanwhile
    if (!side) { this.syncAct(); if (this.resumeSaved()) return; }
    for (const was of [...this.missions.values()]) {
      if (side && !isMain(was)) continue;
      const m = this.freshShift(was), st = this.status(m.id);
      if (!side && isMain(m) && m.start.type !== 'phone' && this.onlyTheHour(m)) this.tooEarly(m, p); else if (this.early === m.id) this.early = null;
      if (st === 'available' && !this.opened.has(m.id)) { this.opened.add(m.id); this.host.story?.('missionOpen', m.id); }
      const at = m.start.type === 'phone' ? (st === 'available' ? this.host.nearestPhone?.(p.x, p.z, 25) ?? null : null)  : this.startAt(m);
      const giver = this.givers.get(m.id);
      if (st !== 'available' || !at) { if (giver) { giver.remove(); this.givers.delete(m.id); } continue; }
      const d = Math.hypot(at.x - p.x, at.z - p.z);
      if (m.kind === 'side' && !m.activity && d < 150 && !this.discovered.has(m.id)) { this.discovered.add(m.id); this.host.questState?.(m.id, 'discovered'); this.host.story?.('sideFound', m.id); }
      if (m.playAs && m.playAs !== p.lead) continue;
      if (this.triggered.has(m.id)) continue;
      const held = this.carryOn.blocks(m.id, p.x, p.z, this.absMinute()); // asked every scan: it notices the walk away
      if (m.start.type === 'talk') {
        const who = m.start.who, room = [m.start.marker, m.start.at].find((r) => r?.startsWith('interior.')) ?? this.giverRoom(m) ?? undefined;
        // nobody is in two places: he offers one job at a time, and the story comes before any of them
        const other = who && !giver && d < 150 ? [...this.givers].find(([, g]) => g.who === who) : undefined;
        if (other && isMain(m) && this.missions.get(other[0])?.kind === 'side') { other[1].remove(); this.givers.delete(other[0]); }
        const taken = !!other && this.givers.has(other[0]);
        if (d < 150 && !giver && !taken && this.host.placeGiver && who) { 
          // two people with something to offer at one door stand side by side, not in each other
          let x = at.x, z = at.z; if (!room) while ([...this.givers.values()].some((g) => Math.hypot(g.x - x, g.z - z) < 2)) { x += 1.6; z += 1.6; }
          { const door = room ? this.where(room) : null; if (door) { x = door.x; z = door.z; } }
          const h = this.host.placeGiver(who, x, z, room, this.giverPlace(m, who, room)); this.givers.set(m.id, { remove: h, x, z, who, at: h.at });
        }
        else if (d > 220 && giver) { giver.remove(); this.givers.delete(m.id); }
      } else if (m.start.type === 'phone') {
        if (!giver && !held) {
          this.givers.set(m.id, { remove: () => {}, x: at.x, z: at.z, who: '' });
          const now = this.absMinute(); if (now - this.rangAt >= 30) { this.rangAt = now; this.host.notify('A payphone is ringing'); }
        }
        else if (giver && d > 2) { giver.x = at.x; giver.z = at.z; }
      } else if (m.start.type === 'auto' && d < 40) { if (!held && !(m.kind === 'side' && (this.askedT > 0 || this.mainTalkNear(at, 40)))) { this.sideLater(); this.begin(m); return; } }
      else if (m.start.type === 'enter_interior' && this.inAnyInterior([m.start.marker, m.start.at], p)) { if (!held && !(m.kind === 'side' && (this.askedT > 0 || this.mainTalkNear(at, 40)))) { this.sideLater(); this.begin(m); return; } } // (Rita's parlour game began at the Arden's door, over the man of the story who sat there: M27)
    }
  }

  /** request 26 (gameplay CarryOnGuard): after a fail, the player who chose Carry on is not pulled straight back into an
   *  auto / enter_interior start; it waits until they have been 30 m away or two game hours pass. Talk starts are unchanged. */
  readonly carryOn = new CarryOnGuard();
  private absMinute() { const c = this.host.clock(); return Math.floor(Date.parse(c.date + 'T00:00:00Z') / 86_400_000) * 1440 + c.minutes; }

  begin(m: MissionDef, fromObjective = 0) {
    this.carryOn.clear(m.id);
    if (fromObjective === 0 && !this.retrying && isMain(m)) this.host.settleLaw?.();
    if (fromObjective === 0 && !this.retrying) this.host.checkpoint?.();
    // gameplay dr4: a talk start's giver stays in the world through the opening dialogue objectives (M3: "Talk to Delroy"
    // played to an empty kerb); enter() lets them go at the first objective that isn't a dialogue
    const g = this.givers.get(m.id); if (g) { this.givers.delete(m.id); this.releaseHeldGiver(); this.heldGiver = g.remove; this.heldWho = g.who; }
    this.host.state().missions[m.id] = 'active';
    this.active = { def: m, idx: fromObjective, t: 0, busy: false, skipped: 0, total: 0 };
    { const eve = this.host.eveFor?.(m.id), day = m.requires?.dateRange?.[0]; if (eve && day && this.host.clock().date <= day) this.host.setDate?.(day); }
    this.host.missionBegin?.(m.id);
    // a story job brings its own weather (M23 and M25 are written in the rain); after New Game nothing ever changed it
    if (isMain(m) && m.requires?.weather?.length) { const w = m.requires.weather[0]; this.host.setWeather?.(w === 'rain' || w === 'overcast' ? w : 'clear'); }
    // a retry from before a change of lead: back to the one who plays that part
    const lead = fromObjective > 0 ? leadAt(m, fromObjective) : undefined;
    if (lead && this.host.switchLead && this.host.player().lead !== lead && m.objectives[fromObjective]?.type !== 'switch_to') void this.host.switchLead(lead, null, 'hard').catch(() => false);
    this.deadCarT = 0; this.outOfCar = false;
    this.placeRoles(m, fromObjective);
    for (const loc of m.locations ?? []) {
      const rec = this.placeRecs.get(loc); if (!rec) continue;
      this.host.discover(loc, rec.discovery?.notify ?? 'silent', m.id);
    }
    // from the middle: the lights as the steps before left them. A loaded save has them already and is not told again
    this.litTo = fromObjective > 0 || this.resuming ? fromObjective : -1;
    if (this.litTo >= 0) this.setPower(this.powerAt(m, fromObjective), !this.resuming);
    this.enter();
  }

  /** what this job did to the lights: they come back on when it ends, however it ends */
  private dark: Power | null = null;
  /** passed before the hour the lights are due back: when that is (absMinute). The seconds told to the host carry it through a save */
  private darkTill: { zone: Power['zone']; at: number } | null = null;
  private setPower(w: Power | undefined, tell = true) { if (!w) return; this.darkTill = null; if (tell) this.host.power?.(w.zone, w.state); this.dark = w.state === 'on' ? null : w; }
  private lightsBack(passed = false) {
    const w = this.dark; this.dark = null; if (!w) return;
    const [h, m] = (w.until ?? '').split(':').map(Number), left = passed && w.until ? (h * 60 + m - this.host.clock().minutes + 1440) % 1440 : 0;
    if (left > 0 && left <= 360) { this.darkTill = { zone: w.zone, at: this.absMinute() + left }; this.host.power?.(w.zone, w.state, Math.round(left / (worldClock.scale || 0.5))); } else this.host.power?.(w.zone, 'on');
  }
  /** how the lights stand when a job is taken up again at step `idx` */
  private powerAt(m: MissionDef, idx: number) { return m.objectives.slice(0, idx + 1).filter((o) => o.power && this.applies(o)).at(-1)?.power; }
  /** a step only some players see (a flag, an earlier choice) */
  private applies(o: Objective) {
    const st = this.host.state();
    return !(o.if && !st.flags[o.if]) && objectiveActive(o as never, { flags: Object.keys(st.flags).filter((f) => st.flags[f]), choices: st.choices ?? {} });
  }

  private resuming = false;
  /** what the step wants him to use, and that he has */
  get useWanted() { const a = this.active; return a && !a.busy ? this.current()?.use ?? null : null; }
  useDone() { if (this.active && this.useWanted) this.active.used = true; }
  /** up to this step the lights are set already */
  private litTo = -1;

  private current() { const a = this.active!; return a.def.objectives[a.idx]; }

  /** where the player stood when each step of the running job began, his floor included: a retry puts him back there */
  private stood = { id: '', at: new Map<number, { x: number; y: number; z: number; /** and the hour */ clock: { date: string; minutes: number }; /** on the way over the roofs: a ledge he reached */ ledge?: boolean }>() };
  /** back to where, and when, that step began: after the hospital's six hours M2's 'wait for 11 p.m.' began at four in the morning */
  private backTo(at: { x: number; y: number; z: number; clock: { date: string; minutes: number } } | undefined) { if (!at) return; this.host.setClock?.(at.clock); this.host.putBack?.({ x: at.x, y: at.y, z: at.z }); }

  /** Set up the current objective (HUD line, target). */
  private enter() {
    const a = this.active!, o = this.current();
    if (!o) { this.finish(true); return; }
    if (o.power && a.idx > this.litTo && this.applies(o)) this.setPower(o.power); // before the step is saved: its save has the street as it is
    { const p = this.host.player(); if (this.stood.id !== a.def.id) this.stood = { id: a.def.id, at: new Map() }; 
      // (a step first reached after a retry counts as well: it had no place to come back to)
      if (p.y !== undefined && (!this.retrying || !this.stood.at.has(a.idx))) { { const c = this.host.clock(); this.stood.at.set(a.idx, { x: p.x, y: p.y, z: p.z, clock: { date: c.date, minutes: c.minutes } }); } this.host.stepCheckpoint?.(`${a.def.id}#${a.idx}`); } }
    // conditional objectives: only when the flag is set
    const st = this.host.state();
    if (!this.applies(o)) { a.idx++; this.enter(); return; } // and gameplay's `when` (flags / dialogue choices)
    this.outOfCar = false; if (o.protect?.startsWith('vehicle_role.')) this.standCar(o.protect, this.where(o.place) ?? this.host.player());
    a.t = 0; a.asked = false; a.leg = 0; a.stray = undefined; a.sysTried = false; a.witTried = false; a.witLive = false; a.spawnT = undefined; a.spawnTries = 0; a.wheelT = undefined; a.anchor = undefined; a.said = undefined;
    a.photoLive = false; a.met = 0; a.thought = false; a.way = undefined; a.laid = false; a.wasCut = false; a.hush = undefined; a.saying = undefined; a.from = undefined; a.wasNear = false; a.chase = undefined; a.chaseT = undefined; a.hudT = 0;
    this.setCompanion(this.companionFor(a.def, a.idx));
    this.bringPeople(a);
    if (o.type !== 'dialogue') this.releaseHeldGiver();
    const tgt = this.where(o.route?.length ? o.route[0] : o.to ?? o.herd?.to ?? o.at ?? o.marker);
    this.host.objective({ text: o.text ?? '', target: tgt ? { x: tgt.x, z: tgt.z, label: tgt.name } : undefined, mission: a.def.id, hint: o.hint, teach: o.teach });
    // repeatable side pieces: the first dialogue rotates through the pool by visit (gameplay rotate)
    let script = o.script;
    const pool = a.def.repeatable?.rotate;
    if (o.type === 'dialogue' && pool?.length && a.def.objectives.find((x) => x.type === 'dialogue') === o) script = rotate(pool, st.visits?.[a.def.id] ?? 0)?.item ?? script;
    a.held = undefined; a.heldT = 0; a.closeT = 0; a.climbT = 0; a.hops = 0; a.roofs = undefined; a.used = false;
    if (o.type === 'dialogue' && script) { if (this.notYet(a, o, this.host.player(), 0)) a.held = script; else this.startScene(a, o, script); }
    if (o.type === 'switch_to') this.autoSwitch(a, o);
    if (o.type === 'sneak' || o.type === 'disguise') this.host.stealthBegin?.(o, tgt ? { id: o.to ?? o.at ?? 'zone', x: tgt.x, z: tgt.z, r: o.radius ?? 12 } : null, a.def.id);
    if (PLACEHOLDER.has(o.type) && !tgt && !(o.type === 'combat' ? this.host.combatBegin : this.host.photoBegin)) this.host.notify(`(${o.type} scene not playable yet: skipped)`);
    const nx = a.def.objectives[a.idx + 1];
    if (nx && isSystemic(nx)) this.host.systemPrepare?.(nx, this.systemPlaces(nx));
  }

  /**
   * Who walks with the player during objective `idx`: an escort/follow's character; before the mission's first
   * escort/follow, an auto start's `who` (the giver of a walk-up mission, e.g. Mayhew in M1's opening dialogue),
   * so the speaker is in the world from begin(). Null otherwise.
   */
  private companionFor(m: MissionDef, idx: number): string | null {
    const o = m.objectives[idx];
    if (o?.type === 'combat' && o.protect?.startsWith('char.')) return o.protect; // the one to protect has to be there
    if (o?.type === 'follow' && o.target && !o.witness && this.host.agentBegin) return null; // the man to follow walks ahead (pursue): he was at the player's shoulder as well
    const who = o && (o.type === 'escort' || o.type === 'follow') ? (o.who ?? o.target ?? o.character) : undefined;
    if (who) return who.startsWith('char.') || (who.startsWith('npc.') && !isSystemic(o)) ? who : null;
    // he walked here with the player and the next scene is with him: he stays at his side (he vanished, and stood on the corner anew)
    const was = m.objectives[idx - 1]; if (o?.type === 'dialogue' && was?.type === 'escort' && !this.roomHere(m, idx)) {
      const w = was.who ?? was.target ?? was.character, st = this.host.staging?.(m.id, o.id), here = this.where(o.at ?? o.marker ?? o.place ?? st?.place), end = this.where(was.route?.at(-1) ?? was.to);
      if (w?.startsWith('char.') && !(o.offstage ?? []).includes(w) && st?.mode !== 'voice' && (!st?.people || st.people.some((q) => q.who === w)) && (!here || !end || Math.hypot(here.x - end.x, here.z - end.z) < 60)) return w;
    }
    const giver = m.start.type === 'auto' && m.start.who?.startsWith('char.') ? m.start.who : null;
    if (!giver) return null;
    return m.objectives.slice(0, idx).some((x) => x.type === 'escort' || x.type === 'follow') ? null : giver;
  }

  /** keep the same character across objectives (no pop between o1's dialogue and o2's escort); swap otherwise */
  private setCompanion(who: string | null) {
    if (who === this.companionWho && (who === null || this.releaseCompanion)) return;
    this.releaseCompanion?.(); this.releaseCompanion = null; this.companionWho = null;
    if (who && this.host.companion) { this.releaseCompanion = this.host.companion(who); this.companionWho = who; }
  }

  /**
   * The player has left the walk (M1: Mayhew came along for two kilometres without a word). Off the way by more than STRAY.off he does not follow: he stops
   * where he is. Every STRAY.wait seconds that the player is STRAY.far away he says one line more; with the last he goes on alone to the end of the route,
   * and the step is done when the player comes there. Back beside him, or on the way again, they walk on and it is forgotten.
   */
  private astray(a: NonNullable<MissionRuntime['active']>, o: Objective, p: ReturnType<MissionHost['player']>, dt: number) {
    if (!o.stray || !o.route || !this.companionWho && !a.stray?.gone) return; const leg = a.leg ?? 0, to = this.where(o.route[leg]), from = leg > 0 ? this.where(o.route[leg - 1]) : null, S = a.stray; if (!to || !from || S?.gone) return;
    // round the place where the walk begins he is not off it: the coffee shop is 32 m behind the prow (B44)
    const w = offWay(p, from, to), start = this.where(o.route[0]), off = leg <= 2 && start && Math.hypot(p.x - start.x, p.z - start.z) < STRAY.start ? 0 : w.off, who = this.companionWho!;
    if (!S) { if (off > STRAY.off || p.interior) a.stray = { at: this.host.companionStay?.(who, true) ?? { x: w.x, z: w.z }, t: STRAY.wait - STRAY.first, n: 0, shop: !!p.interior }; return; }
    const away = Math.hypot(p.x - S.at.x, p.z - S.at.z);
    if (S.shop && p.interior) return; if (S.shop) { S.shop = false; S.left = true; } // he waits before the shop, and out on the street again they walk on
    const beside = Number((o as { waitRadius?: number }).waitRadius ?? 12); if (away > beside + 6) S.left = true;
    if (off < STRAY.off * 0.8 || (S.left && away < beside)) { a.stray = undefined; this.host.companionStay?.(who, false); return; }
    if (away < STRAY.far || this.saying || (S.t += dt) < STRAY.wait) return; S.t = 0; const n = S.n++, script = o.stray.dialogue;
    void this.host.loadDialogue(script).then((d) => {
      const l = d?.lines[n], end = !d || n >= d.lines.length - 1; if (this.active !== a || a.stray !== S) return; if (l?.text) void this.host.say(l, script).catch(() => {});
      if (end) { S.gone = true; a.leg = o.route!.length - 1; const at = this.where(o.route![a.leg]); if (at) this.host.companionLeaves?.(who, at); this.setCompanion(null); this.host.objective({ text: o.text ?? '', target: at ? { x: at.x, z: at.z, label: at.name } : undefined, mission: a.def.id, hint: o.hint, teach: o.teach }); }
    });
  }

  /** He went by a point of the way too wide to touch it (Broadway and Fifth cross at 24th Street, 40 m from curb to curb) and is on a later piece of it. */
  private beyond(route: string[], leg: number, p: { x: number; z: number }): boolean {
    for (let i = leg; i < route.length - 1; i++) { const A = this.where(route[i]), B = this.where(route[i + 1]); if (!A || !B) continue; const w = offWay(p, A, B); if (w.off < STRAY.past && w.along > 5) return true; }
    return false;
  }

  /** What a dialogue waits for before it begins: the police off his back, and the player in the room it is set in. */
  private notYet(a: NonNullable<MissionRuntime['active']>, o: Objective, p: ReturnType<MissionHost['player']>, dt: number): boolean {
    return this.waits(a, o, p, dt) || (o.type === 'dialogue' && !!this.host.interval?.(a.def.id, o.id));
  }
  /** A side job's talk that is set somewhere in the street, and he is streets away from it: he goes there first, with the marker on it.
   *  (Fire-Escape Gardens: "Show Moretti the shots" was over at Ninth Avenue, 700 m from her stand, with nobody there. For a room the door does it.) */
  private streetAway(a: NonNullable<MissionRuntime['active']>, o: Objective, p: ReturnType<MissionHost['player']>): boolean {
    if (a.def.kind !== 'side' || o.type !== 'dialogue' || (o as { voice?: string }).voice || !o.place || o.place === 'here' || o.place.startsWith('interior.')) return false;
    const at = this.where(o.place); if (!at || Math.hypot(at.x - p.x, at.z - p.z) <= (a.said === 'street' ? 14 : 45)) return false;
    if (a.said !== 'street') { a.said = 'street'; this.host.objective({ text: o.text ?? '', target: { x: at.x, z: at.z, label: at.name }, mission: a.def.id }); } return true;
  }
  private waits(a: NonNullable<MissionRuntime['active']>, o: Objective, p: ReturnType<MissionHost['player']>, dt: number): boolean {
    if (o.requireNoHeat && this.host.wanted?.()) { this.shakeThem(a); return true; }
    if (this.host.riding?.()) return true; // on the floor already and still in the elevator's dark: the whole film of M17 ran behind its dial
    if (this.streetAway(a, o, p)) return true;
    if (a.gaveUp === a.idx) return false;
    // he watches them go by: the line comes when they are there (M28 o5b), after 45 s all the same
    if (o.type === 'dialogue' && o.march?.near && (this.host.marchDistance?.() ?? 0) > o.march.near) {
      if ((a.heldT = (a.heldT ?? 0) + dt) > 45) { a.gaveUp = a.idx; return false; } if (a.said !== 'march') { a.said = 'march'; this.host.objective({ text: o.text ?? '', mission: a.def.id }); } return true;
    }
    if (this.toBooth(a, o, p, dt)) return true;
    const of = this.host.stage && this.host.stagedAt ? this.thinksOf(a.def, a.idx) : null; if (of && !this.host.stagedAt!(of) && (a.heldT = (a.heldT ?? 0) + dt) < 8) return true; // (not for ever)
    const room = this.roomHere(a.def, a.def.objectives.indexOf(o));
    if (!room && this.apart(a, p, dt)) return true;
    if (!room || !this.host.switchLead) return false; // (a host without leads and rooms: tests, tools)
    if (this.inInterior(room, p)) return this.floorsApart(a, room, p, dt) || this.roomsApart(a, o, p, dt) || this.across(a, o, p, dt);
    const at = this.where(room); if (!at) return false;
    // at its door for a good while and still not in. A build without the room plays the scene here after a minute. One that has it
    // lets him take his time (he is waiting for eleven o'clock out on the sidewalk): only ten minutes there mean the door is broken
    if (Math.hypot(at.x - p.x, at.z - p.z) < 30 && (a.heldT = (a.heldT ?? 0) + dt) > (this.roomOf(room) ? 600 : 60)) { a.gaveUp = a.idx; console.warn(`[mission] ${a.def.id} ${o.id}: could not get into ${room}; played outside`); return false; }
    if (a.said !== room) { a.said = room; const name = this.interiorsById.get(room)?.name; this.host.objective({ text: goInto(name), target: { x: at.x, z: at.z, label: name }, mission: a.def.id }); }
    return true;
  }
  /** the very room of a step: its own, or that of the entrance before it, where the talk names no place (M29: 'burn it' is said at the boiler, not at the head of its stairs) */
  private cellOf(m: MissionDef, i: number): string | undefined {
    const o = m.objectives[i]; if (!o || o.room) return o?.room; if (o.type !== 'dialogue' || o.marker || o.at || o.to || o.place) return undefined;
    for (let k = i - 1; k >= 0; k--) { const q = m.objectives[k]; if (q.if && !this.host.state().flags[q.if]) continue; if (q.type === 'enter_interior') return q.room; if (q.type !== 'dialogue') return undefined; }
    return undefined;
  }
  /** the very room (interiors' cell) that the next step in this building names, if one of the two after this one does */
  private roomNext(a: NonNullable<MissionRuntime['active']>, room: string): string | undefined {
    for (const q of a.def.objectives.slice(a.idx + 1, a.idx + 4)) { if ((q.marker ?? q.place ?? q.at) !== room) return undefined; if (q.room && (!q.if || this.host.state().flags[q.if])) return q.room; }
    return undefined;
  }
  /** That room is on another floor: up (or down) first, and the words and the marker say so; given ten minutes of trying, it goes on all the same. (M21:
   *  "Into Lisle's office, 11th floor" was over in the street lobby, where the ledger was copied and the guards came) */
  private otherFloor(a: NonNullable<MissionRuntime['active']>, room: string, cell: string | undefined, p: ReturnType<MissionHost['player']>, dt: number): boolean {
    const at = cell ? this.host.cellSpot?.(room, cell) as { x: number; y?: number; z: number } | null | undefined : null; if (!at || at.y === undefined || p.y === undefined || Math.abs(at.y - p.y) < 2.5 || (a.climbT = (a.climbT ?? 0) + dt) > 600) return false;
    const up = at.y > p.y, said = `${room}#${up ? 'up' : 'down'}`; if (a.said !== said) { a.said = said; const name = this.interiorsById.get(room)?.name; this.host.objective({ text: goInto(name).replace(/^Go into/, up ? 'Go up to' : 'Go down to').replace(/^Go (in|inside)$/, up ? 'Go up' : 'Go down'), target: { x: at.x, z: at.z, label: name }, mission: a.def.id }); }
    return true;
  }
  /** On the right floor but not in the very room the step names (Mr. Hollis's 1112, not the corridor): the marker is on whoever waits in it.
   *  A minute and a half of that and it plays: a cell this build calls something else must not stop the story. */
  private roomsApart(a: NonNullable<MissionRuntime['active']>, o: Objective, p: ReturnType<MissionHost['player']>, dt: number): boolean {
    const cell = p.where?.ids[2], home = this.roomHere(a.def, a.idx), want = this.cellOf(a.def, a.idx); if (!want || !cell || cell === want || p.where!.ids.includes(want)) return false;
    if (home && this.otherFloor(a, home, want, p, dt)) return true;
    if ( (a.heldT = (a.heldT ?? 0) + dt) > 90) return false;
    { const w = this.staged?.key === `${a.def.id}#${a.idx}` ? [...this.staged.who].find((x) => this.host.stagedAt?.(x)) : undefined; this.marks(o, w ? 'person' : 'thing', w ? this.host.stagedAt!(w) : this.host.cellSpot?.(this.roomHere(a.def, a.idx) ?? '', want), w && this.host.nameOf?.(w), false); } // (through the wall: which door it is)
    if (a.said !== want) { a.said = want; const w = this.staged?.key === `${a.def.id}#${a.idx}` ? [...this.staged.who].map((x) => ({ x, at: this.host.stagedAt?.(x) })).find((q) => q.at) : undefined; this.host.objective({ text: o.text ?? '', target: w?.at ? { x: w.at.x, z: w.at.z, label: this.host.nameOf?.(w.x) } : this.host.cellSpot?.(this.roomHere(a.def, a.idx) ?? '', want) ?? undefined, mission: a.def.id }); }
    return true;
  }
  /** In the room, but in its doorway or across it from everybody: the scene waits until he has come up to one of them, with the marker
   *  on him. Three quarters of a minute of that and it plays (a man behind a grille, a sofa in the way). A fight waits only for the door. */
  private across(a: NonNullable<MissionRuntime['active']>, o: Objective, p: ReturnType<MissionHost['player']>, dt: number): boolean {
    // the desk's telephone rings at the desk, and one waits there too: up to it first, with the marker on it
    if (o.type === 'wait' || (o.type === 'dialogue' && (!this.staged || o.beside))) {
      const desk = o.beside ? this.host.markSpot?.(this.roomHere(a.def, a.idx) ?? '', o.beside) ?? null : /\bdesk\b|^Take .+ call\b/i.test(o.text ?? '') ? this.host.deskSpot?.(this.roomHere(a.def, a.idx) ?? '') : null; if (!desk || (Math.hypot(desk.x - p.x, desk.z - p.z) < 1.8 && Math.abs(((desk as { y?: number }).y ?? p.y ?? 0) - (p.y ?? 0)) < 2.5)) return false;
      this.marks(o, 'thing', (o.beside ? desk : this.host.deskAt?.(this.roomHere(a.def, a.idx) ?? '')) ?? desk); // (the thing itself: "Answer the desk phone", and the first telephone in the lobby is a payphone)
      if ((a.heldT = (a.heldT ?? 0) + dt) > 60) { a.gaveUp = a.idx; return false; } if (a.said !== 'desk') { a.said = 'desk'; this.host.objective({ text: o.text ?? '', target: { ...desk, label: o.beside ? undefined : 'Desk' }, mission: a.def.id }); } return true;
    }
    const who = o.type === 'dialogue' && this.staged?.key === `${a.def.id}#${a.idx}` ? [...this.staged.near] : [], door = !!this.host.inDoorway?.();
    const near = who.map((w) => ({ w, at: this.host.stagedAt?.(w) })).filter((q): q is { w: string; at: { x: number; y: number; z: number } } => !!q.at && (p.y === undefined || Math.abs(q.at.y - p.y) < 2.5)).map((q) => ({ ...q, d: Math.hypot(q.at.x - p.x, q.at.z - p.z) })).sort((u, v) => u.d - v.d)[0];
    // brought, but not in the world yet: a moment (Wurtz said his first line to a room without him, right after the change to Nick, M27)
    if (who.length && this.host.stagedAt && !who.some((w) => this.host.stagedAt!(w)) && (a.heldT ?? 0) < 12) { a.heldT = (a.heldT ?? 0) + dt; return true; }
    // near enough, and with her in sight: Mrs. Pruitt talked from behind the lobby's pillar, three metres off (the camera's own question, engine/sceneFrame)
    if (!door && (!near || (near.d <= TALK_M.room && this.host.inPicture?.(near.at) !== false))) return false;
    // the short clock is for whoever stands by them and is not seen to; from farther off he is still on his way (Ma's dinner began on the fire stairs' landing, eleven metres and two walls from her table: M7)
    if (near && !door && near.d <= TALK_M.room ? (a.closeT = (a.closeT ?? 0) + dt) > 20 : near && near.d > 8 ? (a.climbT = (a.climbT ?? 0) + dt) > 600 : (a.heldT = (a.heldT ?? 0) + dt) > 45) { a.gaveUp = a.idx; return false; }
    if (near && o.type === 'dialogue') this.marks(o, 'person', near.at, this.host.nameOf?.(near.w)); const said = `across#${near?.w ?? ''}`; if (a.said !== said) { a.said = said; this.host.objective({ text: o.text ?? '', target: near ? { x: near.at.x, z: near.at.z, label: this.host.nameOf?.(near.w) } : undefined, mission: a.def.id }); }
    return true;
  }
  /** In the right building but not on their floor: Mr. Feld is on nine, and the hall below is "his loft" by name. Up (or down) first; given ten
   *  minutes of trying, it plays all the same. */
  private floorsApart(a: NonNullable<MissionRuntime['active']>, room: string, p: ReturnType<MissionHost['player']>, dt: number): boolean {
    const who = this.staged?.key === `${a.def.id}#${a.idx}` ? [...this.staged.near] : this.heldWho ? [this.heldWho] : []; if (p.y === undefined || !this.host.stagedAt) return false;
    const at = who.map((w) => this.host.stagedAt!(w)).filter((q): q is { x: number; y: number; z: number } => !!q), dy = at.length ? at.map((q) => q.y - p.y!).sort((u, v) => Math.abs(u) - Math.abs(v))[0] : 0;
    if (Math.abs(dy) < 2.5 || (a.climbT = (a.climbT ?? 0) + dt) > 600) return false; // (a clock of its own: four flights up, and the three quarters of a minute to walk to the table were gone. Teddy had his dinner on the fire stairs, M7)
    const said = `${room}#${dy > 0 ? 'up' : 'down'}`; if (a.said !== said) { a.said = said; const name = this.interiorsById.get(room)?.name; this.host.objective({ text: goInto(name).replace(/^Go into/, dy > 0 ? 'Go up to' : 'Go down to').replace(/^Go (in|inside)$/, dy > 0 ? 'Go up' : 'Go down'), target: { x: at[0].x, z: at[0].z, label: name }, mission: a.def.id }); }
    return true;
  }
  /**
   * Out on the street, nobody talks across an avenue: the scene waits until the player has come up to one of its people
   * (nearer on foot than at a car window), with the marker on him. Not for ever: a while close by, or nobody to be seen, and
   * it plays where he is. False: go ahead.
   */
  private apart(a: NonNullable<MissionRuntime['active']>, p: { x: number; z: number; inCar: boolean }, dt: number): boolean {
    const who = this.staged?.key === `${a.def.id}#${a.idx}` ? [...this.staged.near] : []; if (!who.length || !this.host.stagedAt) return false;
    const here = who.map((w) => ({ w, at: this.host.stagedAt!(w) })).filter((q): q is { w: string; at: { x: number; y: number; z: number } } => !!q.at).map((q) => ({ ...q, d: Math.hypot(q.at.x - p.x, q.at.z - p.z) })).sort((u, v) => u.d - v.d)[0];
    // a bargain face to face is not struck through a car window (M15: Nick bought all the ice at the wheel, and the ice man was not in the picture)
    const o = a.def.objectives[a.idx]; if (o.onFoot && p.inCar && here && here.d < 45) {
      if (a.said !== 'out') { a.said = 'out'; const t = o.text ?? ''; this.host.objective({ text: `Get out and ${t.charAt(0).toLowerCase()}${t.slice(1)}`, target: { x: here.at.x, z: here.at.z, label: this.host.nameOf?.(here.w) }, mission: a.def.id }); }
      return true;
    }
    if (a.said === 'out' && !p.inCar) { a.said = undefined; a.heldT = 0; }
    // nobody talks to a cab that rolls past him: when it has stopped (M3: Delroy's last words were said behind it)
    const rolls = p.inCar && (this.host.player().speed ?? 0) > 1.5;
    if (!rolls && here && here.d <= Math.max(p.inCar ? TALK_M.car : TALK_M.foot, (this.host.staging?.(a.def.id, a.def.objectives[a.idx].id)?.watch ?? 0) * 1.4)) return false;
    // indoors with them it goes ahead; but he may only have stepped into some lobby on his way to them (M26: Prentiss' last scene, ninety metres from Prentiss)
    const st = this.host.staging?.(a.def.id, a.def.objectives[a.idx].id), spot = here ? null : this.where(a.def.objectives[a.idx].place ?? st?.place), off = here?.d ?? (spot ? Math.hypot(spot.x - p.x, spot.z - p.z) : 0);
    // (a scene that is set on the street is not begun from the hall of the house either: Brannock on the dock, nine metres off through a wall, M27)
    if (this.host.player().interior && off < 30 && !this.where(a.def.objectives[a.idx].place ?? st?.place)) return false;
    if (off < 45) a.heldT = (a.heldT ?? 0) + dt;
    if ((a.heldT ?? 0) > (here ? 60 : 12)) return false;
    if (here && !p.inCar) this.marks(a.def.objectives[a.idx], 'person', here.at, this.host.nameOf?.(here.w));
    if (here && a.said !== here.w) { a.said = here.w; this.host.objective({ text: a.def.objectives[a.idx].text ?? '', target: { x: here.at.x, z: here.at.z, label: this.host.nameOf?.(here.w) }, mission: a.def.id }); }
    return true;
  }
  /**
   * Thoughts on the way (narrative, Objective.thoughts): each when so much of the way is behind him (`at`, 0 to 1; in a fight, of the other side's strength), once in a
   * playthrough, never over another line and a few seconds after one; nobody stops for it. What is still unsaid when the step ends stays unsaid.
   */
  private think(a: NonNullable<MissionRuntime['active']>, o: Objective, p: { x: number; z: number }, dt: number) {
    if (!o.thoughts?.length) return;
    if (!a.laid && (a.chase?.kind !== 'tail' || typeof this.host.agentState?.() === 'object' && this.host.agentState())) { a.laid = true; const H0 = this.host.state().heard?.thoughts ?? []; for (const t of o.thoughts) if (t.event && !H0.includes(t.script)) this.host.onTheWay?.(t.event, o.target ?? null, t.at); }
    if (this.speaking) { a.hush = 0; return; } if ((a.hush = (a.hush ?? HUSH_S) + dt) < HUSH_S) return;
    const share = this.behind(a, o, p), H = (this.host.state().heard ??= {}), said = (H.thoughts ??= []), next = o.thoughts.find((t) => share >= t.at && !said.includes(t.script)); if (!next) return;
    said.push(next.script); a.hush = 0; if (next.event) this.host.onTheWay?.(next.event, o.target ?? null); void this.runDialogue(next.script, a).catch(() => undefined);
  }
  /** he has seen what there is to see on this way (Objective.cutAt), and what was due to be said has been said */
  private enough(a: NonNullable<MissionRuntime['active']>, o: Objective, p: { x: number; z: number }) {
    if (!o.cutAt || !o.cutTo || this.speaking || a.saying !== undefined) return false; const share = this.behind(a, o, p); if (share < o.cutAt) return false;
    const said = this.host.state().heard?.thoughts ?? []; return !o.thoughts?.some((t) => t.at <= o.cutAt! && !said.includes(t.script)) && (a.hush === undefined || a.hush > 1.5);
  }
  /** the rest of the way is not shown: dark, and he is where it goes on (Objective.cutTo). Without one, just on */
  private cutOn(a: NonNullable<MissionRuntime['active']>, o: Objective) {
    const on = o.cutTo ? this.where(o.cutTo) : null; if (!on || !this.host.carryTo) { this.next(); return; } a.busy = true; const idx = a.idx;
    void this.host.carryTo(on.x, on.z).catch((e) => { console.error('[mission] cutTo', e); return false; }).then(() => { if (this.active !== a || a.idx !== idx) return; a.busy = false; this.next(); });
  }
  /** how much of this step's way is behind him: of who is followed, of his own to where it goes, of the strength of those he fights */
  private behind(a: NonNullable<MissionRuntime['active']>, o: Objective, p: { x: number; z: number }): number {
    if (o.type === 'combat') return (this.host.combatState?.() as { gone?: number } | null | undefined)?.gone ?? 0;
    const s = this.host.agentState?.() ?? null, tail = a.chase?.kind === 'tail' && !!a.chase.dest; if (tail && (!s || s === 'failed')) return 0;
    const at = tail ? (s as { x: number; z: number }) : p, goal = tail ? a.chase!.dest! : [o.to, o.marker, o.at, o.place].map((r) => (r && r !== 'here' ? this.where(r) : null)).find((w) => !!w); if (!goal) return 0;
    a.way ??= { x: at.x, z: at.z }; const all = Math.hypot(goal.x - a.way.x, goal.z - a.way.z), left = Math.hypot(goal.x - at.x, goal.z - at.z); return all < 40 || left < (o.radius ?? 10) + 5 /* there: nothing begins now */ ? 0 : 1 - left / all;
  }
  /** a call from a booth is made at the booth: Nick talked with Eleni on an open sidewalk, two blocks from it (M20) */
  private toBooth(a: NonNullable<MissionRuntime['active']>, o: Objective, p: ReturnType<MissionHost['player']>, dt: number): boolean {
    if (o.type !== 'dialogue' || !/\b(phone booth|payphone)\b/i.test(o.text ?? '') || !this.host.nearestPhone) return false; const at = this.where(o.place ?? o.at ?? o.marker); if (!at) return false;
    const q = this.host.nearestPhone(at.x, at.z, 60); if (!q || (!p.inCar && Math.hypot(q.x - p.x, q.z - p.z) < 2.2)) return false;
    if (!p.inCar) this.marks(o, 'thing', q, undefined, false);
    if (Math.hypot(q.x - p.x, q.z - p.z) < 12 && (a.heldT = (a.heldT ?? 0) + dt) > 60) { a.gaveUp = a.idx; return false; } // (one that cannot be walked up to)
    if (a.said !== 'booth') { a.said = 'booth'; this.host.objective({ text: o.text ?? '', target: { x: q.x, z: q.z, label: 'Phone booth' }, mission: a.def.id }); } return true;
  }
  /** content's `cut` on a switch_to: the change happens by itself. Without one, or refused, the player does it. */
  private autoSwitch(a: NonNullable<MissionRuntime['active']>, o: Objective) {
    const lead = o.character ?? o.target; if (!o.cut || !lead || !this.host.switchLead || this.host.player().lead === lead) return;
    const nx = a.def.objectives[a.idx + 1];
    // where the next scene is; a goto names where he is going, not where he starts
    const to = this.where(o.at ?? (nx && ['dialogue', 'photo', 'combat', 'enter_interior', 'wait'].includes(nx.type) ? nx.marker ?? nx.at ?? nx.to : undefined));
    const watch = to && nx?.type === 'dialogue' ? this.host.staging?.(a.def.id, nx.id)?.watch : undefined, from = watch ? this.host.watchSpot?.(to!.x, to!.z, watch) : null;
    a.busy = true; this.facing = null;
    void this.host.switchLead(lead, from ?? (to ? { x: to.x, z: to.z } : null), o.cut, o.at?.startsWith('interior.') ? o.at : undefined).catch((e) => { console.error('[mission] switch', e); return false; }).then(() => { if (this.active === a) a.busy = false; });
  }
  private startScene(a: NonNullable<MissionRuntime['active']>, o: Objective, script: string) {
    this.facing = (this.staged?.key === `${a.def.id}#${a.idx}` ? [...this.staged.who][0] : null) ?? this.heldWho ?? this.companionWho;
    a.busy = true; { const p = this.host.player(); a.talkAt = { x: p.x, z: p.z }; } const idx = a.idx; this.host.putAway?.();
    void this.playScene(script, a, o.id).then(() => { this.facing = null; this.voice = null; a.talkAt = undefined; if (this.active !== a || a.idx !== idx) return; a.busy = false; this.next(); });
  }

  private systemPlaces(o: Objective) {
    const pt = (r?: string) => { const w = r ? this.where(r) : null; return w ? { x: w.x, z: w.z } : null; };
    return { from: pt(o.herd?.from ?? o.at), to: pt(o.herd?.to ?? o.to) };
  }
  private endSystem(o: Objective | null | undefined) { if (this.sysLive) { this.sysLive = false; if (o) this.host.systemEnd?.(o); } }

  /** seconds a needed car has been reported dead */
  private deadCarT = 0;
  // ---- the people of the scenes (staging.ts; the engine's CastStage)
  /** the scene whose people are here or on their way, and who they are */
  private staged: { key: string; who: Set<string>; /** those he has to have walked up to: not who stands aside */ near: Set<string>; /** somebody of it is still out in the street (a witness on the run) and joins them when it begins */ lacks?: boolean; release: () => void } | null = null;
  /**
   * Bring the people of the next scene: this objective's, or the first dialogue or photo of the two after it, so they
   * are standing there when the player arrives. Not past a change of lead: that is another part of town.
   */
  private bringPeople(a: NonNullable<MissionRuntime['active']>) {
    if (!this.host.stage) return;
    const O = a.def.objectives; let i = a.idx;
    while (i < Math.min(O.length, a.idx + 3) && O[i].type !== 'dialogue' && O[i].type !== 'photo') { if (O[i].type === 'switch_to' && i > a.idx) return; i++; }
    if (this.thinksOf(a.def, i)) i++;
    const o = O[i]; if (!o || i >= a.idx + 3 || (o.type !== 'dialogue' && o.type !== 'photo')) return;
    const key = `${a.def.id}#${i}`, have = () => this.staged?.key === key && !(this.staged.lacks && a.idx >= i); if (have()) return;
    if (o.voice || (o.type === 'photo' && !/^(char|npc)\./.test(o.subject ?? ''))) return; // on the telephone; a building
    const st = o.type === 'dialogue' ? this.host.staging?.(a.def.id, o.id) ?? null : null;
    // content's place, else where the job was before it, else (no place at all) right here
    // Somebody chased or followed comes along only into the very next step (pursue: `stays`). With a walk or a ride in between he is gone, and has to be
    // brought like anyone else, but not while he is still being followed: M5's Lisle took a cab, never stood at the hotel, and the picture failed every time
    const after = O.slice(a.idx, Math.max(a.idx, i - 1)).filter((x) => x.type === 'chase' || x.type === 'follow').map((x) => x.target), due = o.type === 'photo' ? [o.subject, o.with] : (st?.people ?? []).map((q) => q.who);
    if (this.host.agentBegin && after.some((w) => w && due.includes(w))) return;
    const place = [o.at, o.marker, o.place, st?.place].find((r) => this.where(r)) ?? (o.place === 'here' ? undefined : this.placeBefore(a.def, i)); let at: { x: number; z: number } = this.where(place) ?? this.host.player();
    // a scene watched from afar, in which somebody stands 'behind' the one who was followed here: behind him, wherever he stopped, and so not before he has
    // (M9: Lonnie stood at the corner itself, at Delphine's elbow, and told his boys what he was up to)
    const shadow = st?.watch ? (st.people ?? []).find((q) => { const w = /\bbehind (\w+)/.exec(q.spot ?? '')?.[1]; return !!w && O[i - 1]?.type === 'follow' && !!O[i - 1].target?.endsWith(`.${w}`); }) : undefined;
    if (shadow && this.host.agentState) {
      if (a.idx < i) return;
      const s = this.heldAgent ? this.host.agentState() : null, me = this.host.player();
      if (s && s !== 'failed') { const dx = s.x - me.x, dz = s.z - me.z, d = Math.hypot(dx, dz) || 1; at = { x: s.x + dx / d * 3.5, z: s.z + dz / d * 3.5 }; }
    }
    // a witness who ran for the telephone goes back in by himself, and is in the scene like anybody else, but not while he is still out there; the
    // others are there from the start (M1: Mr. Lefkowitz spoke and was nowhere)
    const out = a.idx < i ? O.slice(a.idx, i).filter((x) => x.type === 'chase' && x.witness).map((x) => x.target) : [];
    const go = (speakers: string[]) => {
      if (this.active !== a || have()) return;
      const lead = leadAt(a.def, i) ?? this.host.player().lead, who = this.companionFor(a.def, i);
      // whoever is being chased or followed until then comes along himself
      const chased = O.slice(Math.max(a.idx, i - 1), i).filter((x) => (x.type === 'chase' && !x.witness) || x.type === 'follow').map((x) => x.target);
      // who gave him the job stands where he gave it: when the scene is somewhere else he comes there like the others (M31: Claudette was still at her table in the Arden, and Lonnie was told to count nobody)
      { const w = this.heldWho, q = w ? this.host.stagedAt?.(w) : null; if (w && q && Math.hypot(q.x - at.x, q.z - at.z) > 40) this.releaseHeldGiver(); }
      const present = new Set([lead, this.heldWho, who, this.heldAgent, ...out, ...(this.host.agentBegin ? chased : [])].filter((x): x is string => !!x));
      const list: StagePerson[] = o.type === 'photo' ? [{ who: o.subject!, faces: o.with ?? 'away', ...(o.carries ? { carries: o.carries } : {}), ...(o.spot ? { spot: o.spot } : {}) }, ...(o.with ? [{ who: o.with, faces: o.subject }] : [])].filter((p) => p.who && !present.has(p.who))
        : peopleFor(st, speakers, o.offstage ?? [], present, this.walkState(a)).map((p) => (o.seats?.[p.who] ? { ...p, slot: o.seats[p.who] } : p));
      this.letPeopleGo();
      const its = !!st?.car && lineIf(st.car.if, this.walkState(a).flags);
      if (its && st?.car?.role) this.standCar(st.car.role, at); else if (its && st?.car && !this.sceneCars.has(key)) {
        const car = st.car, put = () => { const id = this.host.sceneCar?.({ id: key, vclass: car.vclass ?? 'sedan', model: car.model, x: at.x, z: at.z, ...(car.paint ? { paint: parseInt(car.paint.slice(1), 16) } : {}), ...(car.lights ? { lights: car.lights } : {}) });
          if (id) { this.sceneCars.add(key); for (const [w, seat] of Object.entries(car.seats ?? {})) this.host.seatInCar?.(w, key, seat); } return !!id; };
        this.carDue = this.host.sceneCar && !put() ? { idx: i, t: 0, put } : null; // its street may not be there yet: asked again until it is (Calloway stood beside no car, M12)
      }
      const off = (p: StagePerson) => p.aside || /\bat the window\b/i.test(p.spot ?? ''); // not whom he goes up to
      // nobody is there twice: who waits hereabouts with a job of his own to offer belongs to the scene now (M10: two Mrs. Baeks at the shop door)
      for (const [id, g] of [...this.givers]) if (g.who && list.some((q) => q.who === g.who)) { g.remove(); this.givers.delete(id); }
      if (list.length) this.staged = { key, lacks: (st?.people ?? []).some((q) => out.includes(q.who)), who: new Set(list.map((p) => p.who)), near: new Set((list.some((p) => !off(p)) ? list.filter((p) => !off(p)) : list).map((p) => p.who)), release: this.host.stage!(list, { x: at.x, z: at.z }, place?.startsWith('interior.') ? place : null, this.cellOf(a.def, i)) };
    };
    if (o.type === 'photo' || st?.people || !o.script) go([]);
    else void this.host.loadDialogue(o.script).then((d) => go(d ? speakersOf(d.lines, this.walkState(a)) : []));
  }
  /** Alone with a thought, right before a picture of somebody at the same place: that is who it is about, so he is there already (M12: "There's my new
   *  collector", and he sat down only after it). The one to photograph, or null. */
  private thinksOf(def: MissionDef, i: number): string | null {
    const o = def.objectives[i], n = def.objectives[i + 1]; if (o?.type !== 'dialogue' || n?.type !== 'photo' || o.voice || !/^(char|npc)\./.test(n.subject ?? '')) return null;
    const st = this.host.staging?.(def.id, o.id), here = this.where(o.place ?? o.at ?? o.marker ?? st?.place), there = this.where(n.at ?? n.place ?? n.marker);
    return st?.people && !st.people.length && here && there && Math.hypot(here.x - there.x, here.z - there.z) < 5 ? n.subject! : null;
  }
  /** the one just caught or followed, standing there for the scene after it */
  private heldAgent: string | null = null;
  private facing: string | null = null;
  private saying = 0;
  /** a line of the story is being said, in a scene or on a walk: the street and the shops keep quiet */
  get speaking(): boolean { return this.saying > 0 || !!this.active?.busy; }
  /** The job leaves him a minute for himself (a shop, a counter): not in a talk, a fight, a chase, a tail, on the run, with somebody at his side, or against the
   *  clock (playtest: a man on a job could buy nothing, not even gauze) */
  maySpare(): boolean {
    const a = this.active, o = a?.def.objectives[a.idx] as (Objective & { softTimerSec?: number }) | undefined; if (!a || !o) return true;
    return !a.busy && !/^(combat|chase|race|follow|escort|evade|protect|herd|stealth|photo)$/.test(o.type) && !o.timeLimitSec && !o.softTimerSec;
  }
  /** ... and buy something: whoever walks along with him waits at the door (the whole first evening is a walk with Mayhew, and not a counter served him) */
  mayShop(): boolean { const a = this.active, o = a?.def.objectives[a.idx] as (Objective & { softTimerSec?: number }) | undefined; if (!a && this.giverNear(this.host.player(), 2.2)) return false; /* he stands before somebody who has a job for him: E is hers, a step aside it is the counter's (Takis at his own diner's door: the key brought the menu) */ return this.maySpare() || (!!a && !a.busy && o?.type === 'escort' && !o.timeLimitSec && !o.softTimerSec); }
  /** who has the word, or had it last, in the scene that is on (the lead too) */
  get speaker(): string | null { return this.active?.busy ? this.voice : null; }
  /** whom it is said to, in narrative's words; null: not known */
  get listener(): string | null { return this.active?.busy ? this.toWhom : null; }
  /** the line that is being said or was said last ('dlg.x/l4') */ line = '';
  private voice: string | null = null; private toWhom: string | null = null;
  /** Who a running scene is with: whoever is speaking, or while the lead speaks, whoever spoke last. The camera turns to him. */
  get scenePartner(): string | null { return this.active?.busy ? this.facing : null; }
  /** The room the running job needs the player in now: its door stays open to him whatever the hour. */
  /** the very room in that building the step, or the one he goes in for, is played in */
  get cellWanted(): string | null { const a = this.active, o = a ? this.current() : null, e = o?.type === 'enter_interior' ? [o.to, o.marker, o.at].find((r) => r?.startsWith('interior.')) : undefined; return (a ? this.cellOf(a.def, a.idx) : undefined) ?? (a && e ? this.roomNext(a, e) ?? null : null); }
  /** narrative's staging of the step he is at */
  get stagingNow(): SceneStaging | null { const a = this.active, o = a ? this.current() : null; return a && o?.type === 'dialogue' ? this.host.staging?.(a.def.id, o.id) ?? null : null; }
  get roomWanted(): string | null { const a = this.active, o = a ? this.current() : null; if (!a || !o) return null; const e = o.type === 'enter_interior' ? o.marker ?? o.to ?? o.at : null; return e?.startsWith('interior.') ? e : this.roomHere(a.def, a.idx); }
  /** how hard its chases and its fights are */
  private levelOf(m: MissionDef): 'easy' | 'normal' | 'hard' { const n = m.number; return n === undefined || m.kind === 'side' ? (m.acts?.includes(1) ? 'easy' : 'normal') : n <= 9 ? 'easy' : n >= 24 ? 'hard' : 'normal'; }
  /** how often the step he is at has been lost: the next try is a little easier (a level down), from the third two (oversight, 25 Dec) */
  private lost = { key: '', n: 0 };
  private fightLevel(m: MissionDef, idx: number): 'easy' | 'normal' | 'hard' { const L = ['easy', 'normal', 'hard'] as const, n = this.lost.key === `${m.id}#${idx}` ? this.lost.n : 0; return L[Math.max(0, L.indexOf(m.objectives[idx]?.level ?? this.levelOf(m)) - n)]; }
  /**
   * A chase, tail, escape or race with someone really in it. False: there can be nobody (a hat, a build without the
   * sim's agents), and the old rules hold.
   */
  private pursue(a: NonNullable<MissionRuntime['active']>, o: Objective, p: { x: number; z: number }, dt: number): boolean {
    if (!this.host.agentBegin || o.witness) return false;
    const minds = !!o.onSpotted || !!a.def.fail?.some((f) => f.type === 'spotted' && (!f.by || f.by === o.target));
    const level = this.levelOf(a.def); // the first act forgives, the last does not
    const plan = () => { const c = planChase(o, this.nudged(a, p)!, (r) => this.where(r), this.placeAfter(a.def, a.idx), minds, (to) => this.host.wayOnFoot?.(this.nudged(a, p)!, to) ?? null); if (c) c.spec.level = level; if (c?.kind === 'shake' && c.spec.body === 'foot') { c.spec.speed = ESCAPE_RUN[level];
      // out of a door she has to see first where she is: he begins a quarter farther behind (M11: in the cafeteria's door Lonnie had her within a second)
      // and out in the roadway he has to get from between the cars before he can run at all (M5: he photographs from the middle of Seventh Avenue, and was taken there
      // three times): half as far again, and no luck in it
      const far = this.host.roadway?.() ? 1.5 : a.heldT ? 1.25 : 1; if (far > 1) { const at = this.nudged(a, p)!; c.spec.x = at.x + (c.spec.x - at.x) * far; c.spec.z = at.z + (c.spec.z - at.z) * far; } } return c; };
    // it is out on the street and he is still in the building (nine floors up in Feld's loft, and Dwayne was lost in half a minute): it sets off
    // when he comes out, with the marker on the door. A build that never says he is out gives it five minutes
    // (up on the roofs already, after Retry or Continue: the roof is a room to the house, "Out to the street" sent her down again and into his arms, M8)
    const inn = a.chase === undefined ? this.host.player() : null; if (inn?.interior && !(this.overRoofs(a, o), a.roofs && a.hops) && (a.heldT = (a.heldT ?? 0) + dt) < 300) {
      if (a.said !== 'street') { a.said = 'street'; const w = this.roomOf(inn.where?.ids[0] ?? ''); this.host.objective({ text: (inn.y ?? 0) > (this.host.streetY?.() ?? 1e9) + 2.5 ? 'Down to the street' : 'Out to the street', target: w ? { x: w.x, z: w.z } : undefined, mission: a.def.id }); }
      a.t = 0; return true;
    }
    if (a.said === 'street') { a.said = undefined; this.host.objective({ text: o.text ?? '', mission: a.def.id, hint: o.hint, teach: o.teach }); }
    // a truck to drive back with: it stands there with its driver until he is in a car himself (M15: his own stood 38 m off, and the ice was 66 m away before he had
    // his hand on the door). It does not wait for ever: who goes after it on foot is let
    const mine = a.chase === undefined && o.type === 'follow' && o.target?.startsWith('vehicle_role.') && !this.host.player().inCar ? a.def.objectives.slice(0, a.idx).reverse().find((q) => q.type === 'enter_vehicle' && q.vehicle)?.vehicle : undefined, wheel = mine ? this.host.missionVehicle?.(mine) : null;
    if (wheel?.state === 'ok' && (a.wheelT = (a.wheelT ?? 0) + dt) < 180) {
      if (a.said !== 'wheel') { a.said = 'wheel'; this.standCar(o.target!, p); this.host.objective({ text: `Get back in the ${carWord(mine!)}`, target: { x: wheel.x, z: wheel.z }, mission: a.def.id }); }
      a.t = 0; return true;
    }
    if (a.said === 'wheel') { a.said = undefined; this.host.objective({ text: o.text ?? '', mission: a.def.id, hint: o.hint, teach: o.teach }); }
    if (a.chase === undefined) { a.chase = plan(); a.spawnTries = 0; if (a.chase) { const q = this.sceneCars.has(a.chase.spec.who) ? this.host.sceneCarAt?.(a.chase.spec.who) : null; if (q) { a.chase.spec.x = q.x; a.chase.spec.z = q.z; } /* it sets off from where it stood */ this.host.agentBegin(a.chase.spec); a.spawnT = a.t + AGENT_WAIT_S; } }
    const c = a.chase; if (!c) return false;
    // the other one got there first and has driven on: it goes on till he is there himself
    if (a.lostRace && c.kind === 'race') { if (c.dest && Math.hypot(c.dest.x - p.x, c.dest.z - p.z) < (o.radius ?? 20)) { a.chase = undefined; this.next(); } return true; }
    const s = this.host.agentState?.() ?? null;
    if (s === 'failed' || (!s && a.chaseT === undefined)) {
      if (s === 'failed' || a.t >= (a.spawnT ?? 0)) { // refused, or no word of him: another spot
        if ((a.spawnTries = (a.spawnTries ?? 0) + 1) >= SPAWN_NUDGE.length) { console.warn(`[mission] ${a.def.id} ${o.id}: ${c.spec.who} could not be placed`); this.fail('They never showed'); return true; }
        const again = plan(); if (again) { a.chase = again; this.host.agentBegin(again.spec); } a.spawnT = a.t + AGENT_WAIT_S;
      }
      return true;
    }
    if (s && this.sceneCars.delete(c.spec.who)) this.host.sceneCarGone?.(c.spec.who);
    if (!s) { this.fail('lost'); return true; } // he was here and is no more: run over, shot, gone
    a.chaseT = (a.chaseT ?? 0) + dt;
    const over = c.kind === 'shake' ? this.overRoofs(a, o) : null;
    if ((a.hudT = (a.hudT ?? 0) - dt) <= 0) { a.hudT = 1; const mark = over ?? (c.kind === 'race' || c.kind === 'shake' ? c.dest ?? refuge(c) : s); this.host.objective({ text: o.text ?? '', target: mark ? { x: mark.x, z: mark.z } : undefined, mission: a.def.id, hint: o.hint, teach: o.teach }); }
    // on a long walk behind somebody a thought on the way, once, when he has come so far; nobody stops for it (M12, M5)
    if (c.kind === 'tail' && !a.thought && o.dialogue?.length && !o.route?.length) {
      a.from ??= { x: s.x, z: s.z }; const all = c.dest ? Math.hypot(c.dest.x - a.from.x, c.dest.z - a.from.z) : 0, left = c.dest ? Math.hypot(c.dest.x - s.x, c.dest.z - s.z) : 0;
      if (all > 40 && 1 - left / all >= Number((o.midCheckpoint as { atProgress?: number } | undefined)?.atProgress ?? 0.5)) { a.thought = true; a.saying = 0; void this.runDialogue(o.dialogue[0], a).finally(() => { a.saying = undefined; }); }
    }
    // and one who runs: half way to safety, or well off the ground (M8: from the Arden's fire escape she sees them walked to the wagon)
    if (c.kind === 'shake' && !a.thought && o.dialogue?.length && a.chaseT > 4) {
      a.from ??= { x: p.x, z: p.z }; const q = refuge(c), from = a.from, all = q ? Math.hypot(q.x - from.x, q.z - from.z) : 0, y = this.host.player().y, up = y !== undefined && y > (this.host.streetY?.() ?? Infinity) + 5;
      if (up || (!a.roofs && q && all > 30 && Math.hypot(q.x - p.x, q.z - p.z) < all * 0.6)) { /* (where her way is over the roofs she says it up there, where she sees it, not on the run to the ladder: M8, every run until now) */ a.thought = true; void this.runDialogue(o.dialogue[0], a); }
    }
    let end = judgeChase(c, o, s, p, a.chaseT, minds);
    // up on the ironwork or the roof nobody has him from the sidewalk under it (how far off he is is counted flat)
    if (a.roofs) { const y = this.host.player().y, h = this.host.streetY?.(), g = h !== undefined && h < 1e6 ? h : a.roofs[0].b[1] - 4.6; /* (the street's height is known only in the house, and on the ladder she is before it: the first balcony hangs so high over the sidewalk) */ if (y !== undefined) { a.lowT = y > g + 1.8 ? 0 : (a.lowT ?? LOW_S) + dt; if (end === 'caught' && a.lowT < LOW_S) end = null; } } // (nor in the moment she comes down: he had been under her all the while, so whoever fell was "caught" a blink before the ground, unhurt)
    if (!end && c.kind === 'tail' && this.enough(a, o, p)) end = 'done';
    if (over && end === 'done' && a.chaseT < ROOFS_S) end = null; // the way is over the roofs, not in by the door round the corner; if it cannot be climbed, that will do in the end
    // across, and in at the stairhead: he is too heavy for the gap and shouts after her from the other roof (narrative's note). Down the stair and out she is by herself (M8)
    if (a.roofs && (a.hops ?? 0) >= a.roofs.length) end = 'done';
    if (end === 'rivalFirst') { if (!this.applied.has(`${a.def.id}|${o.id} race`)) { this.apply(`${o.id} race`, { ...o.race?.onLose, items: [] }); this.applied.set(`${a.def.id}|${o.id} race`, { flags: o.race?.onLose?.setFlags ?? [], rel: {}, items: [], money: 0, at: a.idx }); this.host.notify('They got there first'); } a.lostRace = true; this.host.agentEnd?.('ambient'); /* he does not stand in the lane before the finish: whoever came second could not reach it (M3) */ }
    else if (end === 'done') {
      if (o.cutTo && a.saying !== undefined && (a.saying += dt) < 30) return true; // the dark waits till he has said what he was saying
      const nx = a.def.objectives[a.idx + 1], stays = c.kind !== 'race' && c.kind !== 'shake' && c.spec.body === 'foot' && (nx?.type === 'dialogue' || nx?.type === 'photo');
      this.host.agentEnd?.(stays ? 'hold' : c.kind === 'catch' ? 'remove' : 'ambient'); this.heldAgent = stays ? c.spec.who : null; a.chase = undefined;
      this.cutOn(a, o);
    } else if (end) this.fail(end === 'spotted' ? 'Spotted' : end);
    return true;
  }
  /** the next point of the way over the roofs, while there is one: null when it is behind him, or not built */
  private overRoofs(a: NonNullable<MissionRuntime['active']>, o: Objective) {
    if (!o.traversal || !this.host.climb) return null; const p = this.host.player(); if (p.y === undefined) return null;
    const names = o.traversal.filter((t) => t.marker && OVER_ROOFS.test(t.move ?? '')), found = names.map((t) => this.host.climb!(t.marker!)); if (names.length && found.every((h) => h)) a.roofs = found as Hop[];
    if (!a.roofs) return null; const w = roofWay(a.roofs, a.hops ?? 0, { x: p.x, y: p.y, z: p.z });
    // who falls from up here begins again on the last ledge he reached, not down at the corner
    if (w.n > (a.hops ?? 0) && this.stood.id === a.def.id) { const [x, y, z] = a.roofs[w.n - 1].b, c = this.host.clock(); this.stood.at.set(a.idx, { x, y, z, clock: { date: c.date, minutes: c.minutes }, ledge: true }); }
    a.hops = w.n; return w.next;
  }
  /** M23's passage: a dead end under the street, where no one of the sim's can walk. The men after him are fighters of gameplay's, and the far end is the way out */
  private shakeIndoors(a: NonNullable<MissionRuntime['active']>, o: Objective, p: { x: number; z: number; y?: number }) {
    const I = o.indoors!, far = this.host.roomSlot!(I.room, I.far), gate = this.host.roomSlot!(I.room, I.gate); if (!far || !gate) return;
    const off = (q: { x: number; y: number; z: number }) => (p.y !== undefined && Math.abs(p.y - q.y) > 2.5 ? Infinity : Math.hypot(q.x - p.x, q.z - p.z));
    if ((a.hudT = (a.hudT ?? 0) - 1) <= 0) { a.hudT = 60; this.host.objective({ text: o.text ?? '', target: { x: far.x, z: far.z }, mission: a.def.id, hint: o.hint, teach: o.teach }); }
    // so far in toward the far end, not only so far from the gate: she had gone back up to the street, and they came for her there
    if (!this.combatLive && off(far) <= Math.hypot(far.x - gate.x, far.z - gate.z) - (I.startM ?? 10) && (a.spawnT === undefined || this.retryDue(a))) {
      a.spawnT ??= a.t + SPAWN_RETRY_S; const from = Array.isArray(o.from) ? o.from : o.from ? [o.from] : ['npc.plainclothes'];
      this.combatLive = !!this.host.combatBegin?.({ id: o.id, type: 'combat', mode: 'melee', targets: from.map((w) => (w.startsWith('char.') ? { character: w } : { archetype: w, count: 1 })), enemyWeapons: ['item.nightstick'], level: this.levelOf(a.def),
        // side by side in the passage, not one of them on the far side of the gate, where he stood and looked at it (run 14)
        spots: from.map((_, k) => { const L = Math.hypot(far.x - gate.x, far.z - gate.z) || 1; return [gate.x + (far.x - gate.x) / L * k * 1.1, gate.y, gate.z + (far.z - gate.z) / L * k * 1.1]; }) } as never, gate);
    }
    if (off(far) > 1.6) return;
    if (this.combatLive) { this.combatLive = false; this.host.combatEnd?.(); }
    if (!I.to || !this.host.takeTo) { this.next(); return; }
    a.busy = true; void this.host.takeTo(I.to.room, I.to.slot).catch((e) => { console.error('[mission] way through', e); return false; }).then((ok) => { if (this.active !== a) return; a.busy = false; if (ok) this.next(); else this.fail('The way out was blocked'); });
  }
  /** where the job goes after objective `i`, up to three steps on */
  private placeAfter(m: MissionDef, i: number) {
    for (let k = i + 1; k <= Math.min(i + 3, m.objectives.length - 1); k++) { const q = m.objectives[k]; if (q.type === 'switch_to') return null; const w = this.where(q.at) ?? this.where(q.marker) ?? this.where(q.to); if (w) return w; }
    return null;
  }
  /** the cars of the scenes of this job (staging.ts `car`), by the scene they came for */
  private readonly sceneCars = new Set<string>();
  /** a scene's car that could not be put down yet */ private carDue: { idx: number; t: number; put: () => boolean } | null = null;
  /** a truck the job is about stands there from the talk on: M15's looters came for an ice truck that nobody saw */
  private standCar(role: string, at: { x: number; z: number } | null | undefined) { if (at && !this.sceneCars.has(role) && this.host.sceneCar?.({ id: role, role, x: at.x, z: at.z })) this.sceneCars.add(role); }
  private letPeopleGo() { const s = this.staged; this.staged = null; s?.release(); }
  /** where the job is by objective `i`: the last place an objective before it went to, else its start */
  /**
   * The room a scene, a fight or a wait takes place in, whether content says it or only means it: its own marker; the place
   * narrative staged it at; else the room the job has just gone into, as long as nothing since has led out of it. 48 steps of
   * the main story name no room ("Stop the stick-up at the desk") and played on the sidewalk if that is where he stood.
   */
  private roomHere(m: MissionDef, i: number): string | null {
    const inside = (r?: string) => (r?.startsWith('interior.') ? r : null), o = m.objectives[i]; if (!o || !['dialogue', 'combat', 'wait'].includes(o.type)) return null;
    const own = o.marker ?? o.at ?? o.to ?? o.place; if (own) return inside(own); // ('here' is no room: it happens where he stands)
    const st = o.type === 'dialogue' ? this.host.staging?.(m.id, o.id)?.place : undefined; if (st) return inside(st);
    for (let k = i - 1; k >= 0; k--) {
      const q = m.objectives[k], w = q.marker ?? q.at ?? q.to ?? q.place;
      if (q.if && !this.host.state().flags[q.if]) continue; // (another ending's step)
      if (q.type === 'enter_interior') return inside(q.marker ?? q.to ?? q.at);
      if (!['dialogue', 'combat', 'wait', 'photo'].includes(q.type)) return null; // a walk, a drive, a chase: out of doors again
      if (w) return inside(w);
    }
    return m.start.type === 'enter_interior' ? inside(m.start.marker) ?? inside(m.start.at) : null;
  }
  /** a fight or a wait that belongs in a room, and he is not in it yet: the marker sends him in, its clock stands, its words come back once he is */
  private outside(a: NonNullable<MissionRuntime['active']>, o: Objective, p: ReturnType<MissionHost['player']>, dt: number): boolean {
    if (!this.roomHere(a.def, a.idx)) return false;
    if (this.notYet(a, o, p, dt)) { a.t = 0; return true; }
    if (a.said) { a.said = undefined; this.host.objective({ text: o.text ?? '', mission: a.def.id, hint: o.hint, teach: o.teach }); }
    return false;
  }
  /** the place the giver has in the scene his job begins with: his seat in a room; on the street only a light to stand in (Earl at his stand was a voice out
   *  of the dark), else he is where he always was */
  private giverPlace(m: MissionDef, who: string, room?: string): StagePerson | undefined {
    const o = m.objectives[0], q = o?.type === 'dialogue' ? this.host.staging?.(m.id, o.id)?.people?.find((x) => x.who === who) : undefined; return q && (room || LIT.test(q.spot ?? '')) ? q : undefined;
  }
  /** Whoever gives a job at a building's address but tells it in a room there waits in the room: Mr. Feld in his loft, not on the sidewalk below it. */
  /** Where a job begins: the door of the room its giver waits in. (Wurtz sits in the Arden's lobby, and the mark stood on the crossing 36 m from its door, with nobody there: M27) */
  startSpot(m: MissionDef) { return this.where((m.start.type === 'talk' ? this.giverRoom(m) : m.start.type === 'auto' ? this.firstRoom(m) : null) ?? m.start.at ?? m.start.marker); }
  /** A job that begins by itself, its first step in a room of the place it names: at that room's door (M15's star stood at the hotel's corner, 44 m from the way in). */
  private firstRoom(m: MissionDef): string | null {
    const ref = m.objectives[0]?.marker, a = this.where(m.start.at), b = ref?.startsWith('interior.') && this.roomOf(ref) ? this.where(ref) : null; return a && b && Math.hypot(a.x - b.x, a.z - b.z) < 90 ? ref! : null;
  }
  private giverRoom(m: MissionDef): string | null {
    const o = m.objectives[0], room = o?.type === 'dialogue' ? this.roomHere(m, 0) : null, st = room ? this.host.staging?.(m.id, o.id) : null, a = this.where(m.start.at), b = this.where(room ?? undefined);
    return room && this.host.room && a && b && Math.hypot(a.x - b.x, a.z - b.z) < 90 && (!st?.people || st.people.some((q) => q.who === m.start.who)) ? room : null;
  }
  private placeBefore(m: MissionDef, i: number): string | undefined {
    for (let k = i - 1; k >= 0; k--) { const q = m.objectives[k]; if (q.if && !this.host.state().flags[q.if]) continue; /* (another ending's step: M29 had four, and Lisle sat in the street) */ const w = q.type === 'enter_interior' ? q.marker ?? q.to ?? q.at : q.route?.at(-1) ?? q.to ?? q.at ?? q.marker; if (w && this.where(w)) return w; }
    return [m.start.marker?.startsWith('interior.') ? m.start.marker : undefined, m.start.at, m.start.marker].find((r) => this.where(r));
  }

  /**
   * Two men in one picture, and one of them was followed here: he stops where the tail ends, short of the other (M5: Lisle on one corner, Mayhew on
   * the other, 26 m apart, and no picture held both). So he goes up to him, as he came to do.
   */
  private meet(a: NonNullable<MissionRuntime['active']>, o: Objective): boolean {
    const me = this.heldAgent; if (!me || !o.with || (me !== o.with && me !== o.subject)) return true;
    const at = this.host.stagedAt?.(me === o.with ? o.subject! : o.with), s = this.host.agentState?.(); if (!this.host.agentWalk || !s || s === 'failed') return true; if (!at) return false;
    const dx = s.x - at.x, dz = s.z - at.z, d = Math.hypot(dx, dz); if (d < 4) return true;
    const leg = d < 14 ? 2 : 1; // the sidewalks' way first, and once more when he is close: then straight up to him
    if ((a.met ?? 0) < leg && this.host.agentWalk(at.x + (dx / d) * 1.4, at.z + (dz / d) * 1.4)) a.met = leg; return false;
  }
  /** A photo objective: done when the picture is taken. Its people can't be brought: called off, as a fight is. An optional
   *  one the player walks away from is let go, without what the picture would have brought. */
  private photograph(a: NonNullable<MissionRuntime['active']>, o: Objective, p: { x: number; z: number }) {
    if (!this.meet(a, o) && a.t < MEET_S) return; // the picture is of the two together: no shutter while he is still on his way across the avenue
    if (!a.photoLive) {
      if (a.spawnT === undefined || this.retryDue(a)) {
        a.spawnT ??= a.t + SPAWN_RETRY_S;
        const spot = a.def.fail?.find((f) => f.type === 'spotted' && (!f.by || f.by === o.subject));
        const place = /^(char|npc)\./.test(o.subject!) ? undefined : this.where(o.subject) ?? undefined;
        a.photoLive = !!this.host.photoBegin!({ ...(place ? { place: { x: place.x, z: place.z } } : {}), subject: o.subject, with: o.with, minScreenFraction: o.minScreenFraction, spottedM: spot ? spot.withinM ?? o.avoidSpottedM : undefined });
      }
      const at = this.where(o.at); // his body is still on its way, or the player is: the clock runs only once he is near
      if (!a.photoLive && at && Math.hypot(at.x - p.x, at.z - p.z) > 120) { a.t = 0; a.spawnT = undefined; }
      if (!a.photoLive && a.t >= PHOTO_GIVE_UP_S) { console.warn(`[mission] ${a.def.id} ${o.id}: ${o.subject} could not be placed`); this.fail('They never showed'); }
      return;
    }
    const s = this.host.photoState?.();
    if (s === 'taken') { this.next(); return; }
    if (s === 'spotted') { this.fail('Spotted'); return; }
    if (o.optional) {
      const at = this.where(o.at), d = at ? Math.hypot(at.x - p.x, at.z - p.z) : 0;
      if (d < 40) a.wasNear = true; else if (a.wasNear && d > 80) { this.host.notify('You let the picture go'); this.next(false); }
    }
  }
  /** the HUD is showing "Get back in the cab" */
  private outOfCar = false;
  /** A car this or a later objective needs is lost: the fail reason, else null. A car never placed, or gone, asks nothing. */
  private lostCar(a: NonNullable<MissionRuntime['active']>, dt: number): string | null {
    if (!this.host.missionVehicle) return null;
    let dead: string | null = null;
    for (const role of this.roleCars.keys()) {
      const car = this.host.missionVehicle(role); if (!car || car.state === 'ok') continue;
      if (!a.def.objectives.some((_, k) => k >= a.idx && legVehicle(a.def, k) === role)) continue;
      if (car.state === 'destroyed') return `The ${carWord(role)} is wrecked`;
      dead = role;
    }
    this.deadCarT = dead ? this.deadCarT + dt : 0;
    return dead && this.deadCarT >= DEAD_CAR_S ? `The ${carWord(dead)} won't run any more` : null;
  }
  /** Is the player in the car this leg is driven in? Out of it, the HUD sends them back to it. */
  private inLegCar(a: NonNullable<MissionRuntime['active']>, o: Objective, p: ReturnType<MissionHost['player']>): boolean {
    const role = o.type === 'enter_vehicle' ? null : legVehicle(a.def, a.idx), id = role ? this.roleCars.get(role) : undefined;
    const car = id && this.host.missionVehicle ? this.host.missionVehicle(role!) : null;
    const ok = !car || (p.inCar && p.vehicleId === id);
    if (ok === !this.outOfCar) return ok;
    this.outOfCar = !ok;
    const tgt = this.where(o.to ?? o.at ?? o.marker);
    this.host.objective(ok
      ? { text: o.text ?? '', target: tgt ? { x: tgt.x, z: tgt.z, label: tgt.name } : undefined, mission: a.def.id, hint: o.hint, teach: o.teach }
      : { text: `Get back in the ${carWord(role!)}`, target: { x: car!.x, z: car!.z }, mission: a.def.id });
    return ok;
  }

  /** Is it time to try a refused spawn again? Counts the tries (nudged() moves each one). */
  private retryDue(a: NonNullable<MissionRuntime['active']>): boolean {
    a.spawnT ??= a.t + SPAWN_RETRY_S;
    if (a.t < a.spawnT) return false;
    a.spawnT = a.t + SPAWN_RETRY_S; a.spawnTries = (a.spawnTries ?? 0) + 1; return true;
  }
  /** the place itself first, then spots round it; null (the host uses the player's position) stays null */
  private nudged(a: NonNullable<MissionRuntime['active']>, at: { x: number; z: number } | null | undefined) {
    if (!at) return null; const [dx, dz] = SPAWN_NUDGE[(a.spawnTries ?? 0) % SPAWN_NUDGE.length]; return { x: at.x + dx, z: at.z + dz };
  }
  /**
   * A `wait` of so many seconds: the clock runs while the player is near where it began, and stands still while he is
   * off somewhere. The HUD line carries what is left, renewed every 5 s so it is never blank.
   */
  private waited(a: NonNullable<MissionRuntime['active']>, o: Objective, p: { x: number; z: number }, dt: number): boolean {
    const at = a.anchor ??= this.where(o.at ?? o.marker) ?? { x: p.x, z: p.z }, need = o.seconds ?? 10;
    const near = Math.hypot(at.x - p.x, at.z - p.z) < WAIT_NEAR_M;
    if (!near) a.t = Math.max(0, a.t - dt); // the time away does not count
    const left = Math.max(0, need - a.t);
    const text = near ? `${o.text ?? 'Wait'} · ${Math.min(need, Math.ceil(left / 5) * 5)} s` : 'Go back and stay close';
    if (text !== a.said) { a.said = text; this.host.objective({ text, target: near ? undefined : { x: at.x, z: at.z }, mission: a.def.id }); }
    return near && left <= 0;
  }
  /** a declared `timer` fail has run out */
  private outOfTime(a: NonNullable<MissionRuntime['active']>): boolean {
    for (const f of a.def.fail ?? []) if (f.type === 'timer' && f.seconds) {
      if (f.objective ? f.objective === this.current()?.id && a.t >= f.seconds : a.total >= f.seconds) return true;
    }
    return false;
  }

  private next(effects = true) {
    const a = this.active; if (!a) return;
    const o = this.current(); if (o && (o.type === 'sneak' || o.type === 'disguise')) this.host.stealthEnd?.();
    if (o?.type === 'combat' && this.combatLive) { this.combatLive = false; this.host.combatEnd?.(); }
    this.endSystem(o);
    if (o?.type === 'goto' && o.pickup) this.host.pickup?.(o.pickup);
    if (o?.type === 'photo') this.host.photoEnd?.();
    if (this.heldAgent && (o?.type === 'dialogue' || o?.type === 'photo')) { const nx = a.def.objectives[a.idx + 1]; if (nx?.type !== 'dialogue' && nx?.type !== 'photo') { this.heldAgent = null; this.host.agentEnd?.('ambient'); } }
    if (o?.onComplete && effects) this.apply(`${o.id} done`, o.onComplete);
    a.idx++; this.enter();
  }

  /** a thing of the street that began by itself, because he came past, and he has only come past: it lets him go without a word (the monte game at 42nd told him to
   *  go back and stay close for blocks). Only while nothing has happened yet: it is still the first step, and that is standing and watching */
  private passedBy(a: NonNullable<MissionRuntime['active']>, o: Objective, p: ReturnType<MissionHost['player']>): boolean {
    return a.def.start.type === 'auto' && !a.def.activity && !a.busy && o.type === 'wait' && a.idx === 0 && !!a.anchor && Math.hypot(a.anchor.x - p.x, a.anchor.z - p.z) > LEFT_M;
  }
  /**
   * A small job that began by itself while he was on his way to a story job (46 of them start on passing by, and nothing lets a player drop one): it steps
   * back when he comes up to where the story waits, and is far from what the small job wants. It is offered again another time. Without this Mr. Mayhew was
   * not at the Corwin's door for M14, because a poster on 8th Avenue had Teddy thinking of 1971.
   */
  private storyCalls(a: NonNullable<MissionRuntime['active']>, o: Objective, p: ReturnType<MissionHost['player']>): boolean {
    if (a.def.start.type !== 'auto' || a.def.activity || a.busy || o.type === 'combat' || o.type === 'chase') return false;
    const want = this.where(o.to ?? o.at ?? o.marker ?? o.place); if (want && Math.hypot(want.x - p.x, want.z - p.z) < 150) return false;
    for (const m of this.missions.values()) {
      if (!isMain(m) || (m.playAs && m.playAs !== p.lead) || this.status(m.id) !== 'available') continue;
      const at = this.where(m.start.at ?? m.start.marker); if (at && Math.hypot(at.x - p.x, at.z - p.z) < 100) return true;
    }
    return false;
  }

  private tick(dt: number, p: ReturnType<MissionHost['player']>) {
    const a = this.active!, o = this.current(); if (!o) return;
    if (!a.busy && !p.inCar) { // what he does with a key or a camera of its own: the mark alone
      const room = this.roomHere(a.def, a.idx); if (o.use) this.marks(o, 'thing', this.host.markSpot?.(room ?? '', o.use.marker), undefined, false);
      else if (o.type === 'photo' && o.subject) this.marks(o, 'person', this.host.stagedAt?.(o.subject), this.host.nameOf?.(o.subject), false);
      else if (o.type === 'enter_vehicle' && o.vehicle) this.marks(o, 'thing', this.host.missionVehicle?.(o.vehicle), undefined, false);
    }
    if (a.def.kind === 'side' && (this.checkT -= dt) <= 0) { this.checkT = 0.5; if (this.passedBy(a, o, p)) { this.carryOn.decline(a.def.id, p.x, p.z, this.absMinute()); this.abandon(); return; } if (this.storyCalls(a, o, p)) { this.host.notify(`${a.def.title}: later`); this.abandon(); return; } }
    const lost = this.lostCar(a, dt); if (lost) { this.fail(lost); return; }
    a.total += dt; this.tendCar(a, p, dt);
    if (a.busy) return;
    if (a.held) {
      if (this.notYet(a, o, p, dt)) return;
      const script = a.held; a.held = undefined; this.host.objective({ text: o.text ?? '', mission: a.def.id }); this.startScene(a, o, script); return;
    }
    a.t += dt;
    if (this.outOfTime(a)) { this.fail('timeout'); return; }
    if (!(a.roofs && a.hops)) this.host.midCheckpoint?.(o, a.t); // on the roofs the ledge he reached is where he begins again (the save due up there was made at the bottom of the shaft, M8)
    if (this.carDue && (a.idx > this.carDue.idx || ((this.carDue.t += dt) >= 1 && ((this.carDue.t = 0), this.carDue.put())))) this.carDue = null;
    this.think(a, o, p, dt); if (o.type === 'goto' && this.enough(a, o, p)) { this.cutOn(a, o); return; }
    // on the way to a house (M10 o5): the dark sets him down before it, and in he goes by himself
    if ((o.type === 'enter_interior' || o.type === 'deliver') && !a.wasCut && !p.interior && !p.inCar && this.enough(a, o, p)) { a.wasCut = true; const on = this.where(o.cutTo!), idx = a.idx; if (on && this.host.carryTo) { a.busy = true; void this.host.carryTo(on.x, on.z).catch((e) => { console.error('[mission] cutTo', e); }).then(() => { if (this.active === a && a.idx === idx) a.busy = false; }); return; } }
    // routes (escort/follow content: "a chain of goto objectives at each route point, each starting its leg's dialogue")
    if (o.route?.length) {
      this.astray(a, o, p, dt); const leg = a.leg ?? 0;
      // at the end of the way they finish what they are saying, for as long as that is about it (M28: Odessa's last question came over Delphine, two streets and a fight later)
      if (leg >= o.route.length) { if (!a.walkTalk || (a.heldT = (a.heldT ?? 0) + dt) > 45) this.next(); return; }
      const pt = this.where(o.route[leg]);
      if (!pt || Math.hypot(pt.x - p.x, pt.z - p.z) < (o.radius ?? 18) || (o.stray && !p.interior && this.beyond(o.route, leg, p))) {
        const dlg = a.stray ? undefined : o.dialogue?.[leg - 1]; if (leg > 0 && dlg) { a.walkTalk = (a.walkTalk ?? 0) + 1; const after = a.walkChain ?? Promise.resolve(); a.walkChain = after.then(() => this.runDialogue(dlg, a, false, true)).catch(() => undefined).then(() => { a.walkTalk!--; }); } // talk while walking, one after the other
        a.leg = leg + 1;
        if (a.leg >= o.route.length) { a.heldT = 0; a.closeT = 0; if (!a.walkTalk) this.next(); return; }
        const nx = this.where(o.route[a.leg]);
        this.host.objective({ text: o.text ?? '', target: nx ? { x: nx.x, z: nx.z, label: nx.name } : undefined, mission: a.def.id, hint: o.hint, teach: o.teach });
      }
      return;
    }
    const tgt = this.where(o.to ?? o.at ?? o.marker), near = (r: number) => !!tgt && Math.hypot(tgt.x - p.x, tgt.z - p.z) < r && !this.floorsOver(o, p);
    let done = false;
    if (isSystemic(o)) {
      if (!this.sysLive && (!a.sysTried || (this.host.systemBegin && a.t < SPAWN_GIVE_UP_S && this.retryDue(a)))) { a.sysTried = true; this.sysLive = !!this.host.systemBegin?.(o, this.systemPlaces(o)); }
      if (this.sysLive) {
        const st = this.host.systemState?.();
        if (st?.failed) { this.fail(st.failed); return; }
        done = !!st?.done || (o.type === 'escort' && near(o.radius ?? 12));
      } else if (o.type === 'herd') { const to = this.systemPlaces(o).to; done = to ? Math.hypot(to.x - p.x, to.z - p.z) < (o.herd?.radius ?? o.radius ?? 20) : a.t > 3; } // fallback: escort-style, reach herd.to
      else if (o.type === 'wait') done = this.waited(a, o, p, dt);
      else done = tgt ? near(o.radius ?? 20) : a.t > 3;
      if (done) this.next();
      return;
    }
    if (o.type === 'evade' && o.indoors && this.host.roomSlot) { this.shakeIndoors(a, o, p); return; }
    if ((o.type === 'chase' || o.type === 'follow' || o.type === 'evade') && this.pursue(a, o, p, dt)) return;
    if (o.type === 'photo' && this.host.photoBegin && o.subject) { this.photograph(a, o, p); return; }
    if (!this.inLegCar(a, o, p)) return;
    switch (o.type) {
      case 'goto': done = near(o.radius ?? 15); break;
      // the room the step names, not also the building it is in: the front door of Grand Central was "the whispering arches" (M24 o1b), the Arden's lobby its boiler room
      case 'enter_interior': { if (o.use) { done = !!a.used; break; } const room = [o.to, o.marker, o.at].find((r) => r?.startsWith('interior.')); done = room ? this.inInterior(room, p) && !this.otherFloor(a, room, o.room ?? this.roomNext(a, room), p, dt) : this.inAnyInterior([o.to, o.marker, o.at], p); break; }
      case 'wait':
        if (!a.asked && this.outside(a, o, p, dt)) return; // waiting at the desk is done at the desk
        if (!o.until && o.seconds) { done = this.waited(a, o, p, dt); break; }
        // a stool at a counter (M12): what he orders there is the wait. Nobody asks him while he eats, and with the plate empty it is time; who only stands about is asked a little later than elsewhere
        const table = o.until && /\bstool\b/i.test(o.text ?? '') ? this.host.atTable?.() ?? null : null;
        if (table === 'eats') { a.t = Math.min(a.t, 2); break; }
        if (table === 'done' && !a.asked && this.host.waitTo) { a.asked = true; this.host.waitTo(o.until!); break; }
        // once per objective: ask (UI waitPrompt) or, headless, skip after 2 s
        if (o.until && a.t > (table ? STOOL_S : 2) && !a.asked && this.host.waitTo && !inWindow(this.host.clock().minutes, [o.until, o.until])) {
          a.asked = true;
          if (this.host.askWait) void this.host.askWait(a.def.id, a.def.title, o.until, o.until).then((ok) => { if (this.active !== a) return; if (ok) this.host.waitTo!(o.until!); else a.asked = false; });
          else this.host.waitTo(o.until);
        }
        // come too late for it, by up to six hours (M13: "at eleven", the job open until three; M26: two o'clock, open until five): nobody waits a day for the next one
        if (o.until && !a.asked && (this.host.clock().minutes - hm(o.until) + 1440) % 1440 < 360) { done = true; break; }
        done = !o.until || inWindow(this.host.clock().minutes, [o.until, o.until.replace(/:(\d\d)$/, (_m, mm) => `:${String(Math.min(59, +mm + 30)).padStart(2, '0')}`)]); break;
      case 'switch_to': { const who = o.character ?? o.target; done = !who || p.lead === who; break; }
      case 'enter_vehicle': { const bound = o.vehicle ? this.roleCars.get(o.vehicle) : undefined; done = p.inCar && (!bound || p.vehicleId === bound); break; } // a bound role: that car only (gameplay dr3: any car passed)
      case 'sneak': case 'disguise': done = tgt ? near(o.radius ?? 12) : a.t > 3; break;
      case 'chase': if (o.witness) { done = this.witnessChase(a, o); break; } done = tgt ? near(o.radius ?? 20) : a.t > 3; break;
      case 'deliver': case 'follow': case 'escort': case 'evade': done = tgt ? near(o.radius ?? 20) : a.t > 3; break;
      case 'combat':
        if (this.host.combatBegin) {
          if (!this.combatLive && a.spawnT === undefined && this.outside(a, o, p, dt)) return; // the fight at the desk is at the desk
          // a fist fight begins when he is out of his car: they beat him in the van's door before he had both feet on the ground (M10, lost twice so). Not for ever
          if (!this.combatLive && a.spawnT === undefined && o.mode === 'melee' && !o.protect && p.inCar && a.t < 30) return;
          if (!this.combatLive && (a.spawnT === undefined || this.retryDue(a))) {
            a.spawnT ??= a.t + SPAWN_RETRY_S;
            const room = this.roomHere(a.def, a.idx), spot = room && o.mode === 'takedown' && !a.spawnTries ? this.host.holdUpSpot?.(room) ?? null : null;
            // whoever has just been talking to him fights from where he stands (M8: a second Lonnie came up the street, and the first looked on)
            const named = (o.targets ?? []).map((q) => { const w = (q as { character?: string }).character, at = w ? this.host.stagedAt?.(w) : null; return at ? [at.x, at.y, at.z] as [number, number, number] : null; });
            const spots = !a.spawnTries && named.length && named.every((q) => q) ? named as [number, number, number][] : room && !a.spawnTries ? this.host.fightSpots?.(room, (o.targets ?? []).map((q) => (q as { archetype?: string }).archetype ?? '')) ?? [] : [];
            this.combatLive = this.host.combatBegin({ ...o, level: this.fightLevel(a.def, a.idx), ...(spots.length ? { spots } : {}) } as Objective, spot ?? this.nudged(a, room ? p : tgt));
          }
          const cs = this.combatLive ? this.host.combatState?.() : null;
          if (cs?.failed) { this.fail(cs.failed === 'protect_down' ? o.hurtText ?? `${o.protect ? this.host.nameOf?.(o.protect) ?? o.protect : 'They'} got hurt` : 'Failed'); return; }
          if (!this.combatLive && a.t >= SPAWN_GIVE_UP_S) { // no fight is not a fight won: call it off, with a retry (and a skip after SKIP_AFTER)
            console.warn(`[mission] ${a.def.id} ${o.id}: the squad could not be placed in ${a.spawnTries} more tries`); this.fail('They never showed'); return;
          }
          done = !!cs?.done;
          break;
        }
        done = tgt ? near(o.radius ?? 25) : a.t > 3; if (done) a.skipped++; break;
      default:
        if (o.type === 'rhythm') { done = this.host.rhythmState?.() === 'done'; break; }
        if (PLACEHOLDER.has(o.type)) { done = tgt ? near(o.radius ?? 25) : a.t > 3; if (done) a.skipped++; }
        else done = a.t > 3; // unknown type: never hard-block a mission
    }
    if (done && o.requireNoHeat && this.host.wanted?.()) { this.shakeThem(a); return; }
    if (done) this.next();
  }
  /** there, but with the police still looking: not done until they have given up */
  private shakeThem(a: NonNullable<MissionRuntime['active']>) {
    if (a.said === 'heat') return; a.said = 'heat';
    this.host.objective({ text: 'Lose the police first', mission: a.def.id });
  }

  /** An option list as the player sees it: closed ones greyed with their reason, never all of them closed. */
  private options(l: DialogueLine, now: WalkState, where: string) {
    const all = l.choices!, open = all.map((c) => lineIf(c.if, now.flags) && meets(c.requires, now));
    if (!open.includes(true)) { console.warn(`[mission] ${where}: every choice is closed; the last one is offered`); open[open.length - 1] = true; }
    return { open, view: all.map((c, k) => ({ id: String(k), text: c.text, confirm: c.confirm, ...(open[k] ? {} : { disabled: c.disabledText ?? 'Not now.' }) })) };
  }
  private take(script: string, l: DialogueLine, k: number) {
    const st = this.host.state(), c = l.choices![k];
    (st.choices ??= {})[script] = c.id ?? `${l.id}.${k}`;
    this.apply(`${script}/${l.id}`, c); return c;
  }
  /** picks a cutscene made in the running dialogue objective (script/line → option), so absorb() doesn't ask again */
  private scenePicks = new Map<string, number>();
  /**
   * For a cutscene's choice (`dlg.x#c1`): what to show, and pick(index) to answer. The same locks, reasons and effects as
   * a choice in the world. Null when there is no such choice.
   */
  async choiceSet(ref: string) {
    const [script, id] = ref.split('#'), d = await this.host.loadDialogue(script), l = d?.lines.find((x) => x.id === id);
    if (!l?.choices?.length) return null;
    const { open, view } = this.options(l, this.walkState(this.active), ref);
    return { choices: view, pick: (k: number) => { const n = open[k] ? k : open.indexOf(true); this.scenePicks.set(`${script}/${id}`, n); this.take(script, l, n); return n; } };
  }
  /** Going on from objective `idx` with the pockets as they were at the start of the job: hand back what the objectives
   *  before it had brought (they are not played again). */
  private regrant(id: string, idx: number, from = 0) {
    for (const [k, e] of this.applied) if (k.startsWith(`${id}|`) && e.at < idx && e.at >= from) { for (const it of e.items) this.host.giveItem?.(it); if (e.money) this.host.addMoney(e.money); }
  }
  /** what the running job's lines are judged by now (a cutscene speaks only the lines this walk would) */
  dialogueState(): WalkState { return this.walkState(this.active); }
  private walkState(run: MissionRuntime['active']): WalkState {
    const st = this.host.state(), id = run?.def.id;
    return { flags: st.flags, relationships: st.relationships, money: this.host.money?.(), grade: this.host.rhythmGrade?.(), repeat: !!id && (st.visits?.[id] ?? 0) > 0 };
  }
  /** what each line or choice of a job has changed (job, script, line), until the job is done: a second go at it never counts twice */
  private applied = new Map<string, { flags: string[]; rel: Record<string, number>; items: string[]; money: number; at: number }>();
  /** Flags, feelings and money a line or choice brings. Met again on a retry, what it did before is taken back first:
   *  a different answer replaces the old one (two endings can't both be set), the same one changes nothing. Money and
   *  things are the exception: gameplay's retry has already put the pockets back to the start of the job. */
  private apply(line: string, c: Effects & { money?: number }) {
    const st = this.host.state(), key = `${this.active?.def.id}|${line}`, was = this.applied.get(key);
    if (was) {
      for (const f of was.flags) delete st.flags[f];
      for (const [k, d] of Object.entries(was.rel)) st.relationships[k] = (st.relationships[k] ?? 0) - d;
    }
    const flags = (c.setFlags ?? []).filter((f) => !st.flags[f]), rel: Record<string, number> = {}, money = c.money ?? 0;
    for (const f of flags) st.flags[f] = true;
    for (const src of [c.relationships, c.setRelationships]) for (const [k, d] of Object.entries(src ?? {})) {
      const v = st.relationships[k] ?? 0, to = Math.max(-FEELING, Math.min(FEELING, v + d));
      st.relationships[k] = to; rel[k] = (rel[k] ?? 0) + to - v; // what really changed, so taking it back is exact
    }
    if (money) this.host.addMoney(money);
    const items = c.items ?? [];
    for (const it of items) if (this.host.giveItem && !this.host.giveItem(it)) console.warn(`[mission] ${key}: no such item ${it}`);
    if (was || flags.length || items.length || money || Object.keys(rel).length) this.applied.set(key, { flags, rel, items, money, at: this.active?.idx ?? 0 });
  }

  /** A dialogue objective: its cutscene if the host has one, then the same walk through the lines without a word spoken, so
   *  every flag and feeling they bring still counts; otherwise the lines spoken in the world. */
  /** the car of a scene that is played in one (M25), while it is out there */
  private car: string | null = null; private carT = 0;
  private carAway() { if (this.car) { this.host.sceneCarGone?.(this.car); this.car = null; } this.carT = 0; }
  /** the car stands there before the player comes round the corner, and is gone once he has walked away from it */
  private tendCar(a: NonNullable<MissionRuntime['active']>, p: { x: number; z: number }, dt: number) {
    if (!this.host.sceneCar || (this.carT -= dt) > 0) return; this.carT = 1; const O = a.def.objectives;
    const i = O.findIndex((o, k) => !!o.car && k >= a.idx && (k === a.idx || (o.car.since !== undefined && O.findIndex((q) => q.id === o.car!.since) <= a.idx && O.findIndex((q) => q.id === o.car!.since) >= 0))), c = i < 0 ? null : O[i].car!;
    if (c) { if (this.car === c.id) return; this.carAway(); this.carT = 1; if (this.host.sceneCar(c) !== null) { this.car = c.id; if (c.driver) this.host.seatInCar?.(c.driver, c.id, 'driver'); } return; } // null: its street is not loaded yet; asked again
    if (this.car) { const old = O.find((o) => o.car?.id === this.car)?.car; if (!old || Math.hypot(old.x - p.x, old.z - p.z) > 60) this.carAway(); }
  }
  private async playScene(script: string, run: NonNullable<MissionRuntime['active']>, objective: string) {
    this.scenePicks.clear();
    const shown = !!(await this.host.scene?.(run.def.id, objective, script)); if (this.active !== run) return;
    const car = shown ? undefined : run.def.objectives[run.idx]?.car, in1 = !!car?.driver /* a car that only stands at the kerb is not got into */ && this.car === car.id && !!this.host.ride?.(car.id); // a film has a car of its own
    try { await this.runDialogue(script, run, shown); } finally { if (in1) this.host.ride!(null); } this.scenePicks.clear();
  }
  /** `run`: the mission run that started this dialogue; once it ends (fail, retry, another mission) the rest is dropped */
  /** The talk of a walk waits while he is in a shop, in a fight or more than 15 m off; back within 12 m for two seconds it goes on, after a word about it if it had begun */
  private async together(run: MissionRuntime['active'], begun: boolean): Promise<void> {
    if (!this.host.walkApart?.(EARSHOT_M)) return; await new Promise<void>((r) => { this.talkWaits = { t: 0, go: r }; }); if (this.active === run && begun) await this.host.walkResume?.();
  }
  private talkWaits: { t: number; go: () => void } | null = null;
  private walkTogether(dt: number) { const w = this.talkWaits; if (!w) return; w.t = this.active && this.host.walkApart?.(BACK_M) ? 0 : w.t + dt; if (w.t >= 2 || !this.active) { this.talkWaits = null; w.go(); } }
  private async runDialogue(script: string, run: MissionRuntime['active'] = this.active, silent = false, walking = false) {
    let begun = false;
    const live = () => this.active === run;
    const d = await this.host.loadDialogue(script); if (!live()) return; if (!d) { this.host.notify(`(missing dialogue ${script})`); return; }
    const byId = new Map(d.lines.map((l, i) => [l.id, i]));
    let steps = d.lines.length * 4; // content loops (a goto back up) can't hang the runner
    for (let i = 0; i < d.lines.length && steps-- > 0; i++) {
      if (!live()) return;
      const l = d.lines[i];
      const now = this.walkState(run);
      if (!linePlays(l, now)) continue; // "flag.x", "!flag.x", "a && !b" (a skipped line's goto is not taken)
      if (l.choices?.length) {
        const prev = d.lines.slice(0, i).reverse().find((x) => x.text && !x.choices);
        const shown = this.scenePicks.get(`${script}/${l.id}`), { open, view } = this.options(l, now, `${script}/${l.id}`);
        const pick = shown !== undefined ? String(shown) : await this.host.choose(undefined, view, { speaker: prev?.speaker, line: prev?.text });
        if (!live()) return;
        const k = shown ?? (open[+pick] ? +pick : open.indexOf(true)), c = shown !== undefined ? l.choices[k] : this.take(script, l, k);
        if (c.goto && byId.has(c.goto)) i = byId.get(c.goto)! - 1;
        continue;
      }
      if (l.text && !silent) {
        const key = `${script}/${l.id}`;
        if (!(this.retrying && this.host.skip?.(key))) { // heard before the fail: skip on the retry (its goto still counts)
          if (walking) { await this.together(run, begun); if (!live()) return; begun = true; }
          this.host.heard?.(key); this.line = key;
          if (l.speaker && l.speaker !== this.host.player().lead) this.facing = l.speaker;
          this.voice = l.speaker ?? null; this.toWhom = this.host.saidTo?.(script, l.id) ?? null; this.saying++; try { await this.host.say(l, script); } finally { this.saying--; }
          if (!live()) return;
        }
      }
      this.apply(`${script}/${l.id}`, l);
      // gameplay request 28: a branch's last line jumps past its siblings ("goto": "l_end"); without this every branch played
      if (l.goto && byId.has(l.goto)) i = byId.get(l.goto)! - 1;
    }
  }

  /**
   * A story character was killed (gameplay essentialKilled). One who is in the running mission's scene fails it. A giver
   * killed at his mark before the job starts can't be talked to; he is back once the player has left and come again.
   */
  castDied(id: string, name: string) {
    for (const g of this.givers.values()) if (g.who === id) g.down = true;
    if (this.active && (id === this.companionWho || id === this.heldWho || this.staged?.who.has(id))) this.fail(`${name} died`);
  }
  /** gameplay events: 'wasted' | 'arrested' */
  fail(reason: string) {
    const a = this.active; if (!a) { if (/^(wasted|arrested)$/i.test(reason)) this.sayOver(null, reason); return; }
    const cur = this.current(); if (cur && (cur.type === 'sneak' || cur.type === 'disguise')) this.host.stealthEnd?.();
    if (this.combatLive) { this.combatLive = false; this.host.combatEnd?.(); }
    this.endSystem(cur);
    // the escort lets go of the lead: the giver goes back to his start mark (UI board 16: Mayhew walked on after the fail card)
    this.releaseCompanion?.(); this.releaseCompanion = null; this.companionWho = null; this.releaseHeldGiver(); this.carAway();
    const at = `${a.def.id}#${a.idx}`; this.failsAt = this.failsAt?.at === at ? { at, n: this.failsAt.n + 1 } : { at, n: 1 };
    this.skipTo = this.failsAt.n >= SKIP_AFTER ? a.idx + 1 : null;
    const cps = a.def.checkpoints ?? [], reached = a.def.objectives.slice(0, a.idx + 1).map((o) => o.id).filter((id) => cps.includes(id));
    this.host.state().missions[a.def.id] = 'available';
    if (cur) this.sayOver({ at: `${a.def.id}#${cur.id}`, type: cur.type }, reason);
    this.host.missionEnd({ result: 'failed', side: a.def.kind === 'side' || undefined, title: a.def.title, reason: failReason(this.host.fails ?? null, reason), lines: this.host.missionLines?.(), ...(this.skipTo !== null ? { canSkip: true } : {}) });
    this.host.objective(null);
    const cp = reached.at(-1);
    this.active = null;
    // retry from the last checkpoint reached (the player chooses to start it again by walking back to it; MVP: restart there)
    if (cp) { const idx = a.def.objectives.findIndex((o) => o.id === cp); this.resumeAt = { id: a.def.id, idx }; }
    { const key = `${a.def.id}#${a.idx}`; this.lost = { key, n: this.lost.key === key ? this.lost.n + 1 : 1 }; }
    this.lastFailed = a.def.id; if (isMain(a.def)) this.askedT = 25;
    this.retrying = false; // retry() and skip() set it again; carried on from here, the next job starts fresh (its own checkpoint)
    { const p = this.host.player(); this.carryOn.decline(a.def.id, p.x, p.z, this.absMinute()); } // retry() → begin() clears it
    this.ended(a.def.id, 'failed');
  }
  /** A word on how it went: the step's own, or one of the lead's (mission/failLines.ts). Over the card, never waited for. */
  private sayOver(step: { at: string; type: string } | null, reason: string) {
    const f = this.host.fails; if (!f) return;
    this.failedStep = step;
    const l = failLine(f, { at: step?.at ?? null, type: step?.type, reason, lead: this.host.player().lead, n: this.failsAt?.n ?? 1 }, (this.host.state().heard ??= {}));
    if (l) void this.host.say(l, 'dlg.fails').catch(() => {});
  }
  private failedStep: { at: string; type: string } | null = null;
  private lastFailed: string | null = null;
  /** fails in a row at one objective, and where skip() would go on from once there are SKIP_AFTER of them */
  private failsAt: { at: string; n: number } | null = null;
  /** seconds in which nothing else begins by itself: he is being asked whether he tries a story job again (M13: two men set on Delphine behind the card,
   *  their encounter was the job that ran, and Retry did nothing) */
  private askedT = 0;
  private skipTo: number | null = null;
  /** the job that just failed can be carried on past the objective it keeps failing at */
  get canSkip() { return this.skipTo !== null && !!this.lastFailed && !(this.active && isMain(this.active.def)); }
  /** Carry on with the job that just failed from the objective after that one. */
  /** A small street job begins by itself, also behind the Failed card. Who presses Retry wants the job he failed: the street's lets go. A story job in its place does not */
  private wayFree(): boolean { if (this.active && !isMain(this.active.def) && this.active.def.id !== this.lastFailed) this.abandon(); return !this.active; }
  skip(): boolean {
    const id = this.lastFailed, m = id ? this.missions.get(id) : undefined, to = this.skipTo; if (!m || to === null || !this.wayFree()) return false;
    this.failsAt = null; this.skipTo = null; this.retrying = true; this.resumeAt = null; this.lastFailed = null;
    const back = this.stood.id === m.id ? this.stood.at.get(to) ?? this.stood.at.get(to - 1) : undefined; this.backTo(back);
    this.regrant(m.id, to, this.host.retryStep?.(`${m.id}#${to - 1}`) ? to - 1 : 0); this.begin(m, to); return true;
  }
  private combatLive = false;
  private sysLive = false;
  private retrying = false;
  /**
   * Retry the mission that just failed (UI's Retry): at gameplay's mid-objective save when there is one (objective id +
   * elapsed seconds), else at the last scripted checkpoint reached, else from the start. Dialogue heard before the fail
   * is skipped (gameplay skipDialogue).
   */
  retry(mid?: { objective: string; elapsed: number } | null) {
    const id = this.lastFailed; if (!id || !this.missions.has(id) || !this.wayFree()) return false;
    const m = this.missions.get(id); if (!m) return false;
    let idx = this.resumeAt?.id === id ? this.resumeAt.idx : 0;
    if (mid) { const from = mid.objective, k = m.objectives.findIndex((o) => o.id === from); if (k >= 0) idx = k; if (this.stood.id === id && this.stood.at.get(idx)?.ledge) mid = null; } // a ledge up there is further than a save made down in the street before
    this.retrying = true;
    if (!mid && !this.host.retryStep?.(`${id}#${idx}`)) this.regrant(id, idx); // a mid-objective save, or the step's own, kept the pockets as they were
    // the hospital and the precinct are across town; the job goes on where that step began, on that floor. (A mid-step save put him back itself)
    const back = !mid && this.stood.id === id ? this.stood.at.get(idx) : undefined; this.backTo(back);
    this.begin(m, idx);
    const act = this.active as { t: number } | null; // set by begin()
    if (mid && act) act.t = mid.elapsed;
    // unless the job starts again on a scene: that one talks for itself
    const f = this.host.fails, was = this.failedStep, now = this.active ? this.current() : null;
    if (f && was && now && now.type !== 'dialogue') { const l = retryLine(f, { ...was, lead: this.host.player().lead, n: this.failsAt?.n ?? 1 }, (this.host.state().heard ??= {})); if (l) void this.host.say(l, 'dlg.fails').catch(() => {}); }
    this.resumeAt = null; this.lastFailed = null;
    return true;
  }
  resumeAt: { id: string; idx: number } | null = null;

  /** A job's rewards. Each lead is paid into his own wallet; the return is what the card shows (cents): this job's whole take. */
  private payOut(r: NonNullable<MissionDef['rewards']>): number {
    this.apply('rewards', { ...r, money: 0 }); // a choice's money is cents, a job's is dollars: paid below, once
    // without this the story stopped at Act 1: the 23 missions of Acts 2 and 3 could never start
    const st = this.host.state(); if (r.act !== undefined && r.act > st.act) { st.act = r.act; }
    const flags = st.flags, parts = Object.entries(r.moneyByLead ?? {}).map(([lead, money]) => ({ lead, money, why: 'mission' as string | undefined }));
    for (const b of r.moneyIf ?? []) if (flags[b.flag]) parts.push({ lead: b.lead, money: b.money, why: b.why });
    if (r.vendorPerks?.length || r.deferred?.length) this.host.sideRewards?.({ vendorPerks: r.vendorPerks, deferred: r.deferred });
    if (!r.moneyByLead && r.money) this.host.addMoney(r.money * 100);
    for (const p of parts) if (p.money) { if (this.host.payLead) this.host.payLead(p.lead, p.money * 100, p.why); else this.host.addMoney(p.money * 100); }
    return ((r.moneyByLead ? 0 : r.money ?? 0) + parts.reduce((n, p) => n + p.money, 0)) * 100;
  }

  /** The running mission for a save: the objective the player is on (null in free play). */
  capture(): SavedMission | null { const a = this.active; return a ? { id: a.def.id, objective: this.current()?.id ?? '', elapsed: a.t, leg: a.leg ?? 0 } : null; }
  private saved: SavedMission | null = null;
  /** A save was loaded: let go of whatever was running (the loaded state already says what that mission is) and pick up
   *  the save's own mission on the next scan. */
  loaded(d: SavedMission | null | undefined) {
    this.saved = d ?? null; this.checkT = 0; this.lastFailed = null; this.resumeAt = null; this.retrying = false; this.failsAt = null; this.skipTo = null;
    this.dark = this.darkTill = null; // the loaded save has its own lights: the job that is dropped here must not switch them on
    if (this.active) { const st = this.host.state().missions, id = this.active.def.id, was = st[id]; this.abandon(); if (was === undefined) delete st[id]; else st[id] = was; }
  }
  /** A mission the state calls active with nothing running it came from a save. It could never start again (only
   *  'available' does), so Continue in M1 ended the story. A main mission goes on at its saved objective, or from the top
   *  for a save without one, whatever the hour; a side piece is offered again. */
  private storyWaits(): boolean { const st = this.host.state().missions; for (const m of this.missions.values()) if (st[m.id] === 'active' && isMain(m) && this.active?.def.id !== m.id) return true; return false; }
  private resumeSaved(): boolean {
    const st = this.host.state().missions, s = this.saved; this.saved = null;
    for (const m of [...this.missions.values()]) {
      if (st[m.id] !== 'active') continue;
      if (m.kind === 'side') { st[m.id] = 'available'; continue; }
      const k = s?.id === m.id ? m.objectives.findIndex((o) => o.id === s.objective) : 0;
      this.resuming = s?.id === m.id && k >= 0; try { this.begin(m, Math.max(0, k)); } finally { this.resuming = false; }
      const act = this.active as MissionRuntime['active'], o = act && act.idx === k ? this.current() : null; // begin() may step over a conditional objective
      if (act && o && s?.id === m.id) {
        act.t = s.elapsed;
        const at = s.leg && o.route && s.leg < o.route.length ? this.where(o.route[s.leg]) : null;
        if (at) { act.leg = s.leg; this.host.objective({ text: o.text ?? '', target: { x: at.x, z: at.z, label: at.name }, mission: m.id, hint: o.hint }); }
      }
      return true;
    }
    return false;
  }

  private finish(passed: boolean) {
    this.releaseCompanion?.(); this.releaseCompanion = null; this.companionWho = null; this.releaseHeldGiver(); this.carAway();
    const a = this.active!, r = a.def.rewards ?? {}, st = this.host.state();
    st.missions[a.def.id] = a.def.repeatable ? `done@${this.host.clock().date}` : 'done';
    if (a.def.activity) (st.jobsAt ??= {})[a.def.id] = this.absMinute();
    if (r.setDate) this.host.setDate?.(r.setDate);
    for (const k of this.applied.keys()) if (k.startsWith(`${a.def.id}|`)) this.applied.delete(k);
    this.host.clearCheckpoint?.(); this.retrying = false; this.failsAt = null; this.skipTo = null;
    if (a.def.repeatable) (st.visits ??= {})[a.def.id] = (st.visits[a.def.id] ?? 0) + 1;
    if (a.def.kind === 'side' && !a.def.activity) this.host.questState?.(a.def.id, 'after');
    if (passed) this.host.story?.('missionDone', a.def.id); if (passed && isMain(a.def)) this.host.settleLaw?.();
    const late = !!a.def.activity?.lateAfterS && a.total > a.def.activity.lateAfterS;
    const bet = a.def.activity && a.lostRace ? r.money ?? 0 : 0; // a race for money, lost: the stake goes the other way
    const cash = this.payOut(bet ? { ...r, money: 0 } : late && r.money ? { ...r, money: Math.round(r.money * LATE_SHARE) } : r);
    const lines = [...(this.host.missionLines?.() ?? [])];
    if (late) lines.push({ label: 'Late', value: 'short pay' });
    if (bet) { const lead = this.host.player().lead; if (this.host.payLead) this.host.payLead(lead, -bet * 100, 'bet'); lines.push({ label: 'The bet', value: `lost $${bet}` }); }
    if (a.skipped) lines.push({ label: 'Not yet playable', value: `${a.skipped} scene${a.skipped > 1 ? 's' : ''} skipped` });
    this.host.missionEnd({ result: passed ? 'passed' : 'failed', side: a.def.kind === 'side' || undefined, title: a.def.title, cash: cash || undefined, lines });
    this.host.objective(null);
    this.active = null; if (isMain(a.def)) this.askedT = Math.max(this.askedT, 25); // (the street waits until his card is gone: two cart vendors asked him to choose over the end card of M5)
    this.ended(a.def.id, passed ? 'passed' : 'failed');
    this.freshShift(a.def);
  }
}
