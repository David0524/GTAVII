/**
 * SHARED CONTRACT (proposed by the UI stream, engine-owned once merged; ENGINE_RESPONSES ui 1).
 * Game events the UI listens to, emitted by engine, gameplay, narrative and sim through UiHost.on().
 */
import type { LeadId, ObjectiveView, HeatView, DialogueChoice, CustodyRelease, PhoneSlip } from './uiHost';

export interface UiEvents {
  money: { lead: LeadId; delta: number; cash: number; reason?: string };
  subtitle: { speaker: string; text: string; channel: 'scene' | 'ambient'; seconds?: number };
  objective: ObjectiveView | null;
  /** A map place was introduced: tip, overheard line, newspaper ad, call, card or mission. */
  /** `notify` overrides the place's own flag (side quests, strangers, sellers are tagged by their content: discoveryNotify);
   *  `mission` marks it as part of that mission, so it may toast during it. Default: silent (user feedback, 2026-11-27). */
  discover: { placeId: string; via: 'tip' | 'overheard' | 'news' | 'call' | 'card' | 'mission' | 'enter'; from?: string; notify?: 'silent' | 'toast'; mission?: string };
  notify: { kind: 'help' | 'toast' | 'saved'; text: string };
  /** Engine (6965c77b): the WebGL context / WebGPU device is gone; the engine stopped drawing and autosaved if the player
   *  had control (`saved` is that save's label, or null). The UI shows the 'picture went out' card and reloads on a tap. */
  graphicsLost: { reason: string; saved: string | null };
  heat: { phase: HeatView['phase']; radio?: string };
  damage: { amount: number; region?: string; /** what cost him health when it was no fight, in words: 'Hit by a car' */ why?: string };
  inventory: { lead: LeadId };
  achievement: { id: string };
  lead: { id: LeadId };
  /** A mission marker was reached outside its time window: offer to wait (HH:MM strings). */
  waitPrompt: { mission: string; title: string; windowStart: string; windowEnd: string; resolve: (accept: boolean) => void };
  /** A parking summons, a tow or a boot happened to one of the lead's cars. */
  notice: { kind: 'ticket' | 'tow' | 'boot'; car: string; text: string; amount?: number };
  /** gameplay `hit`, forwarded by the engine with who's who resolved: byPlayer (the player shot/struck), onPlayer (the
   *  player was hit; `from` = the shooter's position, for the damage-direction arc). */
  hit: { target: string; region: string; damage: number; killed?: boolean; downed?: boolean; byPlayer: boolean; onPlayer: boolean; from?: { x: number; z: number } };
  /** gameplay `notice` kinds the HUD shows: a jam (touch Reload label), someone downed or spared, the player downed/revived. */
  combatNotice: { kind: 'jammed' | 'cleared' | 'downed' | 'spared' | 'revived'; onPlayer?: boolean };
  /** speaker/line: who just spoke and what they said (the hero of the choice screen); prompt: a stage direction ("Mayhew waits."). */
  choices: { prompt?: string; speaker?: string; line?: string; seconds?: number; choices: DialogueChoice[]; resolve: (id: string) => void };
  /** gameplay `notice {kind:'receipt'}`: every purchase. Cents; `day`/`minutes` = the game clock at the till. */
  /** A street vendor's cart (gameplay's notice vendorMenu, forwarded): what he has, at what price, today. */
  vendorMenu: { vendor: string; kind: string; regular?: boolean; refuses?: boolean; open?: boolean; goods: { id: string; name: string; cents: number; listCents?: number; perk?: boolean; affordable?: boolean }[] };
  /** Something the player did that the paper will write up (gameplay's copKilled, fire, a shop robbed, a pileup). */
  deed: { kind: 'officer' | 'shop_wrecked' | 'shop_robbed' | 'hero' | 'fire' | 'crash' };
  /** The player went down a subway entrance, or got into a cab: gameplay asks where to (UI Travel, host.travel). */
  travel: { mode: 'subway' | 'cab' };
  /** A slip in the lead's hand: picked up at the desk, under the door, or read back by the service or the office. */
  slips: { slips: PhoneSlip[]; how: 'desk' | 'underDoor' | 'callIn' };
  receipt: { shop: string; shopName: string; lines: { name: string; qty: number; cents: number }[]; total: number; day: number; minutes: number };
  /** gameplay `wasted`, after the engine moved the player to the hospital and advanced the clock (cents). */
  wasted: { lead: LeadId; hospital: { id: string; name: string }; bill: number; paid: number; debt: number; writtenOff: number; lostCash?: number; /** half the loose rounds go with the ambulance (rounds in the guns stay) */ ammoLost?: { id: string; qty: number }[]; hoursLost: number; checkpoint: boolean; debtTotal?: number };
  /** gameplay `arrested`: the UI opens the custody screen over host.custody. */
  arrested: { lead: LeadId; precinct: string; station: { id: string; name: string }; fine: number; cashTaken?: number; confiscated?: { id: string; qty: number }[]; priors?: number; kinds?: string[] };
  /** gameplay `released`, after the engine put the player at the precinct desk and advanced the clock (cents). */
  released: { lead: LeadId; precinct: string; how: CustodyRelease; by?: string; cents: number; finePaid: number; hoursLost: number; propertyBack: boolean; at: { id: string; name: string } };
  /** Teach a verb on screen now (gameplay's first-need guess, or an objective's `teach` field); `done` retires it
   *  when the player performs it. `text` overrides UI's default copy. */
  teach: { verb: string; text?: string; done?: boolean };
  /** A mission ended: the end card (src/ui/hud/MissionCard.ts). `cash` = the player's cut; `lines` = extra label/value rows. */
  /** the shutter on a photo objective: taken, or what was wrong with the picture (gone: nobody there to photograph) */
  photo: { ok: boolean; reason?: 'far' | 'frame' | 'blocked' | 'gone' };
  missionEnd: { result: 'passed' | 'failed'; title: string; reason?: string; cash?: number; lines?: { label: string; value: string }[]; /** failed three times at one objective: offer UiHost.skipObjective() beside Retry */ canSkip?: boolean };
}


/** Tiny typed emitter the hosts use. */
export class Emitter<E> {
  private m = new Map<keyof E, Set<(e: never) => void>>();
  on<K extends keyof E>(k: K, cb: (e: E[K]) => void) { const s = this.m.get(k) ?? new Set(); s.add(cb as (e: never) => void); this.m.set(k, s); return () => { s.delete(cb as (e: never) => void); }; }
  emit<K extends keyof E>(k: K, e: E[K]) { for (const cb of this.m.get(k) ?? []) (cb as (e: E[K]) => void)(e); }
}
