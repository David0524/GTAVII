/**
 * Mission runtime in the game (docs/HANDOFF_WIRING.md step 6; src/mission/MissionRuntime.ts is the logic).
 * Supplies the MissionHost from engine pieces: player/clock/save state, narrative content (missions, places,
 * interiors, dialogue), UI events (subtitle, choices, objective, notify, discover, missionEnd), audio dialogue,
 * gameplay (missionBegin/missionLines, wasted/arrested → fail, bindTalk for givers), and the characters factory
 * for givers standing at their place.
 */
import { offHim } from '../mission/chase';
import * as THREE from 'three/webgpu';
import { Places, type PlaceRec, type StreetRec } from '../mission/places';
import { MissionRuntime, type MissionDef, type MissionHost, type NarrativeState, type DialogueLine } from '../mission/MissionRuntime';
import type { MissionAgents } from './MissionAgents';
import type { SceneStaging } from '../mission/staging';
import { speakerName } from '../cinematics/content';
import { readingTime } from '../cinematics/Timeline';
import { settleLine, type LineEnd } from './settleLine';
import type { Emitter, UiEvents } from '../shared/uiEvents';
import { heightAt } from '../shared/terrain';
import type { ActivityDef } from '../mission/activities';
import type { FailsFile } from '../mission/failLines';
import { stealthFromObjective, interiorWatcher, type WatcherSpec } from '../gameplay/stealth/stealth';

const missionFiles = import.meta.glob('/content/missions/*.json', { eager: true, import: 'default' }) as Record<string, MissionDef>;
// side pieces (content/side): mission-shaped with a `start` block (narrative 58feb7ca); `start.type: 'system'` pieces
// are begun by gameplay's activities, not here; side_content.json is an index
const sideFiles = import.meta.glob(['/content/side/*.json', '!/content/side/side_content.json'], { eager: true, import: 'default' }) as Record<string, MissionDef>;
const activitiesFile = import.meta.glob('/content/activities.json', { eager: true, import: 'default' }) as Record<string, { activities: ActivityDef[] }>;
const failsFile = import.meta.glob('/content/fails.json', { eager: true, import: 'default' }) as Record<string, FailsFile>;
const placesFile = import.meta.glob('/content/places.json', { eager: true, import: 'default' }) as Record<string, { places: PlaceRec[] }>;
const interiorsFile = import.meta.glob('/content/interiors.json', { eager: true, import: 'default' }) as Record<string, { interiors: { id: string; address: string; kind?: string }[] }>;
const dialogueFiles = import.meta.glob('/content/dialogue/*.json', { import: 'default' }) as Record<string, () => Promise<{ lines: DialogueLine[] }>>;

/** the fuse of an answer: the line that asks, every answer to be read, and four seconds to make up his mind. (Of the line alone it was six seconds: "Pay him: $480." was
 *  gone before both answers were read, M5) */
export const choiceTime = (line: string, answers: readonly { text: string; disabled?: string }[]): number => readingTime(line) + answers.reduce((n, a) => n + readingTime(`${a.text} ${a.disabled ?? ''}`), 0) + 4;

export interface MissionGlueDeps {
  streets: StreetRec[]; heroes: { id: string; name: string; x: number; z: number }[];
  ui: Emitter<UiEvents>;
  player: () => { x: number; y?: number; z: number; lead: string; inCar: boolean; interior: string | null; vehicleId?: string | null };
  /** ground height at a world point (combat-objective anchors) */
  groundY?: (x: number, z: number) => number;
  wayOnFoot?: MissionHost['wayOnFoot'];
  /** the nearest spot on a sidewalk (sim) */
  sidewalk?: (x: number, z: number) => { x: number; z: number } | null;
  clock: () => { minutes: number; date: string; weather?: string }; setClock?: MissionHost['setClock'];
  state: () => NarrativeState;
  setObjective: (o: { text: string; target?: { x: number; z: number; label?: string }; mission?: string; hint?: string; teach?: string[] } | null) => void;
  addMoney: (cents: number) => void;
  money?: () => number;
  interval?: MissionHost['interval']; walkApart?: MissionHost['walkApart']; walkResume?: MissionHost['walkResume']; onTheWay?: MissionHost['onTheWay']; atTable?: MissionHost['atTable']; payLead?: MissionHost['payLead']; fightSpots?: MissionHost['fightSpots']; giveItem?: MissionHost['giveItem']; setDate?: MissionHost['setDate']; eveFor?: MissionHost['eveFor']; backToEve?: MissionHost['backToEve']; setWeather?: MissionHost['setWeather']; agents?: MissionAgents; stage?: MissionHost['stage']; power?: MissionHost['power']; riding?: MissionHost['riding']; inDoorway?: MissionHost['inDoorway']; markSpot?: MissionHost['markSpot']; marchDistance?: MissionHost['marchDistance']; inPicture?: MissionHost['inPicture']; putBack?: MissionHost['putBack']; carryTo?: MissionHost['carryTo']; /** the game is saved shortly */ saveSoon?: () => void; roomSlot?: MissionHost['roomSlot']; climb?: MissionHost['climb']; takeTo?: MissionHost['takeTo']; cellSpot?: MissionHost['cellSpot']; deskSpot?: MissionHost['deskSpot']; deskAt?: MissionHost['deskAt']; streetY?: MissionHost['streetY']; holdUpSpot?: MissionHost['holdUpSpot']; /** where one of the staged people stands */ staged?: (who: string) => { x: number; y: number; z: number } | null; hasItem?: MissionHost['hasItem']; room?: MissionHost['room']; wanted?: MissionHost['wanted']; switchLead?: MissionHost['switchLead'];
  /** play the cutscene that stands in for a dialogue objective (UI) */
  scene?: MissionHost['scene'];
  waitTo: (hhmm: string) => void;
  audioPlay?: (script: string, lineId: string) => Promise<void> | undefined;
  /** rendered clip length (audio voiceDuration), caps the wait on a voice that never settles */
  voiceDuration?: (speakerId: string, text: string) => number | undefined;
  /** each line as it ends: by its voice, its reading time, the cap (a held voice) or a voice error */
  /** the speaker's small habit before a lie; false: no such move, or nobody to see it on */
  tell?: (who: string) => boolean; covered?: () => boolean;
  lineSettled?: (e: { script: string; line: string; how: LineEnd; readingSecs: number; clipSecs?: number }) => void;
  gameplay: () => {
    missionBegin(id: string): void; missionLines(): { label: string; value: string }[];
    questState?(id: string, s: 'discovered' | 'after'): void; beginStealth?(o: unknown): void; endStealth?(): void;
    storyEvent?(kind: 'missionOpen' | 'missionDone' | 'sideFound' | 'placeFound', id: string): unknown;
    missionWitness?(key: string, o: { ped: string; to?: string; catchDistanceM?: number }): boolean; missionWitnessOutcome?(key: string): 'pending' | 'stopped' | 'called' | null; missionWitnessInfo?(key: string): { timeoutS?: number } | null;
  } | null;
  /** audio's voice banks (4b3a5071): load a mission's dialogue scripts as it begins, so its first line isn't late */
  preloadDialogue?: (scriptIds: string[]) => void;
  /** interiors' stealth markup for the interior the player is in (world space), or null */
  interiorStealth?: () => Parameters<typeof interiorWatcher>[0];
  /** sim handOff: a cast character as the player's companion; returns a release */
  companion?: (castId: string) => (() => void) | null;
  companionStay?: MissionHost['companionStay'];
  companionLeaves?: MissionHost['companionLeaves'];
  /** request 29: a live sim ped near (x, z) to play a mission witness (the sim has no scripted spawn yet), by id */
  witnessPed?: (x: number, z: number, /** a witness with a name runs in his own body */ who?: string) => string | null;
  /** spawn a cast character standing at x,z facing the street; returns a remover */
  spawnCast?: (castId: string, x: number, y: number, z: number) => (() => void) | null;
  /** mission cars (vehicle_role.*): Driving.placeRole / releaseRole */
  placeMissionVehicle?: (role: string, x: number, z: number) => string | null;
  releaseMissionVehicle?: (role: string) => void;
  missionVehicle?: MissionHost['missionVehicle'];
  sceneCar?: MissionHost['sceneCar']; watchSpot?: MissionHost['watchSpot']; sceneCarGone?: MissionHost['sceneCarGone']; sceneCarAt?: MissionHost['sceneCarAt']; seatInCar?: MissionHost['seatInCar']; ride?: MissionHost['ride'];
}

interface PhotoApi { beginPhoto?(o: unknown): boolean; photoState?(): 'pending' | 'taken' | 'spotted' | null; endPhoto?(): void }
/** who stands where in each dialogue (narrative): "mission#objective" */
const stagingFile = Object.values(import.meta.glob('/content/scene_staging.json', { eager: true, import: 'default' }))[0] as { scenes?: SceneStaging[] } | undefined;
const staging = new Map((stagingFile?.scenes ?? []).map((s) => [`${s.mission}#${s.objective}`, s]));

/** whom each line is said to (narrative/tools/talk_eyes.py) */
const eyesFile = Object.values(import.meta.glob('/content/talk_eyes.json', { eager: true, import: 'default' }))[0] as { scripts?: Record<string, { to?: Record<string, string> }> } | undefined;

interface HorseApi {
  bindHorse?(at: [number, number] | { id: number }): number | null;
  beginHerd?(s: { from: [number, number]; to: [number, number]; radius?: number; wary_m?: number; push_m?: number }): boolean;
  herdState?(): { done: boolean } | null;
  beginSoothe?(o: { seconds?: number; withinM?: number }): void;
  sootheState?(): { done: boolean } | null;
  leadHorse?(on: boolean): void;
}
let horseBound = false, sys: 'herd' | 'soothe' | 'lead' | null = null;

/** every dialogue script a mission names anywhere in its definition (dlg.<id>, with or without #line) */
export function dialogueIds(m: unknown): string[] {
  const out = new Set<string>();
  const walk = (v: unknown) => {
    if (typeof v === 'string') { const k = /^(dlg\.[\w-]+)(#.*)?$/.exec(v); if (k) out.add(k[1]); }
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object') Object.values(v).forEach(walk);
  };
  walk(m);
  return [...out];
}

export function createMissions(d: MissionGlueDeps): MissionRuntime {
  const places = (Object.values(placesFile)[0]?.places ?? []);
  const placeRecs = new Map(places.map((p) => [p.id, p]));
  const P = new Places(d.streets, placeRecs, new Map(d.heroes.map((h) => [h.id, h])));
  const missions = new Map([...Object.values(missionFiles), ...Object.values(sideFiles).filter((m) => m?.id && Array.isArray(m.objectives) && m.start && (m.start.type as string) !== 'system')].map((m) => [m.id, m]));
  const pieces = Object.values(sideFiles).filter((m) => m?.id && Array.isArray(m.objectives) && m.start?.type === 'system');
  const interiors = Object.values(interiorsFile)[0]?.interiors ?? [];
  const host: MissionHost = {
    player: d.player, clock: d.clock, setClock: d.setClock, state: d.state,
    loadDialogue: async (id) => { const k = `/content/dialogue/${id.replace(/^dlg\./, '')}.json`; return dialogueFiles[k] ? await dialogueFiles[k]() : null; },
    say: async (line, script) => {
      if (line.tell && line.speaker && d.tell?.(line.speaker)) await new Promise((r) => setTimeout(r, 1100)); // (the hand is at the ring after 0.8 s: seen first, then the lie)
      const secs = readingTime(line.text ?? '');
      d.ui.emit('subtitle', { speaker: line.speaker ? speakerName(line.speaker) : '', text: line.text ?? '', channel: 'scene', seconds: secs });
      let voiced: Promise<unknown> | undefined;
      try { voiced = d.audioPlay?.(script, line.id); } catch { voiced = undefined; }
      const clip = line.speaker && line.text ? d.voiceDuration?.(line.speaker, line.text) : undefined;
      const how = await settleLine(voiced, secs, clip); // never blocks on audio (P0: M1's first line froze)
      if (line.pause && (clip === undefined || how === 'reading' || how === 'error')) await new Promise((r) => setTimeout(r, line.pause! * 1000)); // before whatever comes next: another line, the end of the job, its card
      d.lineSettled?.({ script, line: line.id, how, readingSecs: secs, clipSecs: clip });
    },
    choose: (prompt, choices, last) => new Promise((resolve) => d.ui.emit('choices', { prompt, choices, resolve, speaker: last?.speaker ? speakerName(last.speaker) : undefined, line: last?.line, seconds: last?.line ? choiceTime(last.line, choices) : undefined })),
    askWait: (missionId, title, from, to) => new Promise((resolve) => d.ui.emit('waitPrompt', { mission: missionId, title, windowStart: from, windowEnd: to, resolve })),
    objective: (o) => { d.setObjective(o); d.ui.emit('objective', o); },
    notify: (text) => d.ui.emit('notify', { kind: 'toast', text }),
    discover: (placeId, notify, mission) => { d.ui.emit('discover', { placeId, via: 'mission', notify, mission }); d.gameplay()?.storyEvent?.('placeFound', placeId); },
    story: (kind, id) => d.gameplay()?.storyEvent?.(kind, id),
    settleLaw: () => { const g = d.gameplay() as unknown as { policeSys?: { settle?(perp: string): number }; suspect?(): { id: string } | null } | null, s = g?.suspect?.(); if (s) g?.policeSys?.settle?.(s.id); },
    missionEnd: (e) => { horseBound = false; sys = null; d.ui.emit('missionEnd', { ...e, cash: e.cash === undefined ? undefined : e.cash / 100 }); }, // the runtime counts cents, the card dollars ("Your cut $38,000" for M3's $380)
    addMoney: d.addMoney, money: d.money, payLead: d.payLead, giveItem: d.giveItem, setDate: d.setDate, eveFor: d.eveFor, backToEve: d.backToEve, setWeather: d.setWeather, scene: d.scene, agentBegin: d.agents ? (sp) => d.agents!.begin(sp) : undefined, agentState: () => d.agents?.state() ?? null, agentEnd: (how) => d.agents?.end(how), agentWalk: (x, z) => d.agents?.walk(x, z) ?? false,
    saidTo: (script, line) => eyesFile?.scripts?.[script]?.to?.[line] ?? null,
    stage: d.stage, power: d.power, riding: d.riding, interval: d.interval, walkApart: d.walkApart, walkResume: d.walkResume, onTheWay: d.onTheWay, atTable: d.atTable, staging: (m, o) => staging.get(`${m}#${o}`) ?? null,
    photoBegin: (o) => !!(d.gameplay() as unknown as PhotoApi | null)?.beginPhoto?.(o), photoState: () => (d.gameplay() as unknown as PhotoApi | null)?.photoState?.() ?? null, photoEnd: () => (d.gameplay() as unknown as PhotoApi | null)?.endPhoto?.(),
    wanted: d.wanted, covered: d.covered, switchLead: d.switchLead,
    sideRewards: (r) => { (d.gameplay() as unknown as { sideRewards?(r: unknown, where: (p: string) => { x: number; z: number; r: number } | null): void } | null)?.sideRewards?.(r, (p) => { const w = P.resolve(p); return w ? { x: w.x, z: w.z, r: 60 } : null; }); }, waitTo: d.waitTo, wayOnFoot: d.wayOnFoot,
    roadway: () => { const p = d.player(); if (p.interior || p.inCar) return false; const q = d.sidewalk?.(p.x, p.z); return !!d.sidewalk && (!q || Math.hypot(q.x - p.x, q.z - p.z) > 3.5); }, // (from the middle line of a sidewalk; the widest are 7 m)
    missionBegin: (id) => { d.gameplay()?.missionBegin(id); const m = missions.get(id); if (m && d.preloadDialogue) d.preloadDialogue(dialogueIds(m)); },
    missionLines: () => d.gameplay()?.missionLines() ?? [],
    // request 29 (M1 o7b): the witness walks to the nearest call box (gameplay routes when no box id is given);
    // gameplay's outcome latches stopped/called. No ped or no gameplay: the runtime's 40 s timeout counts as called.
    witnessBegin: (key, o, pl) => {
      const g = d.gameplay(); if (!g?.missionWitness || !pl.from || !d.witnessPed) return false;
      const ped = d.witnessPed(pl.from.x, pl.from.z, o.target); if (!ped) return false;
      return g.missionWitness(key, { ped, catchDistanceM: (o as { catchDistanceM?: number }).catchDistanceM });
    },
    witnessOutcome: (key) => d.gameplay()?.missionWitnessOutcome?.(key) ?? null,
    witnessInfo: (key) => d.gameplay()?.missionWitnessInfo?.(key) ?? null,
    companionStay: d.companionStay,
    companionLeaves: d.companionLeaves,
    companion: d.companion ? (castId) => d.companion!(castId) ?? (() => {}) : undefined,
    placeMissionVehicle: d.placeMissionVehicle, releaseMissionVehicle: d.releaseMissionVehicle, missionVehicle: d.missionVehicle, sceneCar: d.sceneCar, watchSpot: d.watchSpot, sceneCarGone: d.sceneCarGone, sceneCarAt: d.sceneCarAt, seatInCar: d.seatInCar, ride: d.ride,
    // a named giver on the street is the engine's cast; one in a room, or somebody without a name, is staged like a scene's people
    placeGiver: d.spawnCast ? (castId, x, z, room, as) => {
      if (d.stage && d.staged && (room || as || castId.startsWith('npc.'))) return Object.assign(d.stage([as ?? { who: castId, faces: 'player' }], { x, z }, room ?? null), { at: () => d.staged!(castId) });
      return d.spawnCast!(castId, x, heightAt(x, z) + 0.15, z) ?? (() => {});
    } : undefined,
    stagedAt: d.staged, inDoorway: d.inDoorway, inPicture: d.inPicture, putBack: d.putBack, roomSlot: d.roomSlot, climb: d.climb, takeTo: d.takeTo, carryTo: d.carryTo, cellSpot: d.cellSpot, deskSpot: d.deskSpot, deskAt: d.deskAt, markSpot: d.markSpot, marchDistance: d.marchDistance, streetY: d.streetY, holdUpSpot: d.holdUpSpot, fightSpots: d.fightSpots, fails: Object.values(failsFile)[0] ?? null, nameOf: speakerName,
    hasItem: d.hasItem, room: d.room, nearestPhone: (x, z, r) => (d.gameplay() as unknown as { phones?: { nearest(x: number, z: number, r: number): { x: number; z: number } | null } } | null)?.phones?.nearest(x, z, r) ?? null,
    questState: (id, st) => d.gameplay()?.questState?.(id, st),
    // sneak / disguise: watchers by name from interiors' posts and patrols, else a named place standing post
    stealthBegin: (o, zone) => {
      const g = d.gameplay(); if (!g?.beginStealth) return;
      const marks = d.interiorStealth?.() ?? null;
      const watcher = (name: string): WatcherSpec | null => interiorWatcher(marks, name) ?? (() => { const w = P.resolve(name); return w ? { id: name, at: [w.x, w.z] as [number, number], yaw: 0 } : null; })();
      g.beginStealth(stealthFromObjective(o as never, watcher, zone));
    },
    stealthEnd: () => d.gameplay()?.endStealth?.(),
    // combat objectives (gameplay d005b28a): anchor = the objective's place, else the player; heading toward the player
    combatBegin: (o, at) => {
      const g = d.gameplay() as unknown as { beginCombatObjective?(o: unknown, a: [number, number, number], yaw?: number, exact?: boolean): string | null } | null;
      if (!g?.beginCombatObjective) return false;
      const p = d.player(); if (at && at.y === undefined && !p.interior && o.mode !== 'takedown') at = offHim(p, at, d.sidewalk);
      const ax = at?.x ?? p.x, az = at?.z ?? p.z;
      const yaw = at ? Math.atan2(-(p.x - ax), -(p.z - az)) : 0; // engine heading: forward = (-sin h, -cos h)
      return g.beginCombatObjective(o, [ax, at?.y ?? d.groundY?.(ax, az) ?? 0, az], yaw, at?.y !== undefined) !== null;
    },
    combatState: () => (d.gameplay() as unknown as { combatObjectiveState?(): { done: boolean; failed: string | null } | null } | null)?.combatObjectiveState?.() ?? null,
    combatEnd: () => { (d.gameplay() as unknown as { endCombatObjective?(): void } | null)?.endCombatObjective?.(); },
    // systemic objectives: gameplay's horse (c4b187bf). Prepare puts her on the street as the player arrives; herd,
    // soothe (a `wait` with `calm`) and lead (an `escort` of npc.show_horse) poll gameplay's state.
    systemPrepare: (o, places) => {
      const g = d.gameplay() as unknown as HorseApi | null;
      if (o.type === 'herd' && places.from && g?.bindHorse && !horseBound) horseBound = g.bindHorse([places.from.x, places.from.z]) !== null;
    },
    systemBegin: (o, places) => {
      const g = d.gameplay() as unknown as HorseApi | null; if (!g) return false;
      if (o.type === 'herd') {
        if (!places.from || !places.to || !g.beginHerd) return false;
        if (!horseBound && g.bindHorse) horseBound = g.bindHorse([places.from.x, places.from.z]) !== null;
        sys = 'herd'; return g.beginHerd({ from: [places.from.x, places.from.z], to: [places.to.x, places.to.z], radius: o.herd?.radius as number | undefined, wary_m: o.herd?.wary_m as number | undefined, push_m: o.herd?.push_m as number | undefined });
      }
      if (o.type === 'wait' && o.calm && g.beginSoothe && horseBound) { sys = 'soothe'; g.beginSoothe({ seconds: o.seconds, withinM: o.calm.withinM }); return true; }
      if (o.type === 'escort' && o.target === 'npc.show_horse' && g.leadHorse && horseBound) { sys = 'lead'; g.leadHorse(true); return true; }
      return false;
    },
    systemState: () => {
      const g = d.gameplay() as unknown as HorseApi | null;
      if (sys === 'herd') { const h = g?.herdState?.(); return h ? { done: h.done, failed: null } : null; }
      if (sys === 'soothe') { const h = g?.sootheState?.(); return h ? { done: h.done, failed: null } : null; }
      return sys === 'lead' ? { done: false, failed: null } : null; // the runtime completes an escort on reaching `to`
    },
    systemEnd: () => { const g = d.gameplay() as unknown as HorseApi | null; if (sys === 'lead') g?.leadHorse?.(false); sys = null; },
    pickup: (item) => { const g = d.gameplay() as unknown as { inv?: { give(lead: string, id: string, qty?: number): number } } | null; g?.inv?.give(d.player().lead, item, 1); },
    // retry (gameplay request 20): gameplay owns when a save is safe; the runtime just reports
    checkpoint: () => (d.gameplay() as unknown as { checkpoint?(): void } | null)?.checkpoint?.(),
    clearCheckpoint: () => (d.gameplay() as unknown as { clearCheckpoint?(): void } | null)?.clearCheckpoint?.(),
    putAway: () => (d.gameplay() as unknown as { putAway?(): void } | null)?.putAway?.(),
    stepCheckpoint: (k) => { (d.gameplay() as unknown as { stepCheckpoint?(k: string): void } | null)?.stepCheckpoint?.(k); d.saveSoon?.(); },
    retryStep: (k) => (d.gameplay() as unknown as { retryStep?(k: string): boolean } | null)?.retryStep?.(k) ?? false,
    midCheckpoint: (o, t) => {
      const g = d.gameplay() as unknown as { midCheckpoint?(o: unknown, t: number, pose: unknown): void; heat?(): { level?: number }; hud?(): { hp: number; maxHp: number } | null } | null;
      if (!g?.midCheckpoint) return;
      const p = d.player(), h = g.hud?.(); if (p.y !== undefined && !p.inCar && p.y > (d.groundY?.(p.x, p.z) ?? p.y) + 2) return; // (it puts him back at street level: not from a roof, into the house under it)
      g.midCheckpoint(o, t, { player: { x: p.x, z: p.z, vehicle: p.inCar ? 'car' : null }, target: null, heat: 0, hpFrac: h ? h.hp / h.maxHp : 1 });
    },
    heard: (k) => (d.gameplay() as unknown as { dialogueHeard?(k: string): void } | null)?.dialogueHeard?.(k),
    skip: (k) => !!(d.gameplay() as unknown as { skipDialogue?(k: string): boolean } | null)?.skipDialogue?.(k),
  };
  const rt = new MissionRuntime(host, P, missions, interiors, placeRecs);
  rt.addActivities(Object.values(activitiesFile)[0]?.activities ?? [], pieces);
  if (P.misses.length) console.warn('[missions] unresolved places', P.misses);
  void THREE;
  return rt;
}
