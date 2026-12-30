/**
 * Loads cutscenes, dialogue and cast names from content/. A cutscene is narrative's script
 * (content/cutscenes/<id>.json) plus this stream's layout (content/cutscenes/layout/<id>.layout.json,
 * written by the ?cine= tool), merged by shot id. Vite bundles them lazily, so unused scenes cost nothing.
 */
import type { Cutscene, CutsceneLayout, DialogueLine, DialogueChoiceSet } from './schema';
import { applyLayout } from './schema';
import type { SceneLine } from './playedLines';

const SCENES = import.meta.glob<Cutscene>('/content/cutscenes/*.json', { import: 'default' });
const LAYOUTS = import.meta.glob<CutsceneLayout>('/content/cutscenes/layout/*.layout.json', { import: 'default' });
const DIALOGUE = import.meta.glob<{ id: string; lines: (DialogueLine & Partial<DialogueChoiceSet>)[] }>('/content/dialogue/*.json', { import: 'default' });
/** Viseme timing per dialogue line (characters generate it from the voice audio; docs/CUTSCENE_PERFORMANCE.md). */
const LIPSYNC = import.meta.glob<{ line: string; visemes: [number, string, number][] }>('/content/lipsync/*.json', { import: 'default', eager: true });
const LIPS = new Map<string, [number, string, number][]>();
for (const f of Object.values(LIPSYNC)) if (f?.line && Array.isArray(f.visemes)) LIPS.set(f.line, f.visemes);
export function lipsync(ref: string) { return LIPS.get(ref) ?? null; }
type CastRow = { id: string; name: string };
// the shop, desk and side people have sheets too, in files of another shape: {characters: [...]}
const MORE = import.meta.glob<{ characters?: CastRow[] }>(['/content/cast_service.json', '/content/cast_side.json'], { import: 'default', eager: true });
const CAST: Record<string, CastRow[]> = { ...Object.fromEntries(Object.entries(MORE).map(([f, d]) => [f, d.characters ?? []])), ...import.meta.glob<CastRow[]>('/content/cast/*.json', { import: 'default', eager: true }) };

/** Every cast sheet entry (content/cast/*.json), for the characters factory's registerCast (supporting cast builds). */
export function castEntries(): { id: string }[] { return Object.values(CAST).flat(); }

import type { SceneTrigger } from './triggers';
const TRIGGERS = import.meta.glob<{ triggers: SceneTrigger[] }>('/content/cutscene_triggers.json', { import: 'default', eager: true });
/** narrative's table: which cutscene stands in for which dialogue objective */
export const sceneTriggers: readonly SceneTrigger[] = Object.values(TRIGGERS)[0]?.triggers ?? [];

export function cutsceneIds(): string[] { return Object.keys(SCENES).map((p) => p.replace(/^.*\/(.*)\.json$/, '$1')); }
/** Staged: it has a layout. A script without one would play on placeholder cameras, so a mission speaks its lines instead. */
export function isBlocked(id: string) { return `/content/cutscenes/layout/${id}.layout.json` in LAYOUTS; }
export function hasCutscene(id: string) { return `/content/cutscenes/${id}.json` in SCENES; }

/** The cast ids a cutscene plays (script + layout), for a castReady wait on characters' preloadCine before the scene. */
export async function cutsceneCastIds(id: string): Promise<string[]> {
  const load = SCENES[`/content/cutscenes/${id}.json`]; if (!load) return [];
  const lay = LAYOUTS[`/content/cutscenes/layout/${id}.layout.json`];
  const { scene } = applyLayout(structuredClone(await load()), lay ? await lay() : null);
  return [...new Set(Object.values(scene.cast ?? {}).map((c) => c.cast))];
}

export async function loadCutscene(id: string): Promise<{ scene: Cutscene; script: Cutscene; dialogue: (ref: string) => DialogueLine | null; choices: (ref: string) => DialogueChoiceSet | null; speaker: (castId: string) => string; docs: Map<string, SceneLine[]> }> {
  const load = SCENES[`/content/cutscenes/${id}.json`];
  if (!load) throw new Error(`no cutscene ${id}`);
  const script = structuredClone(await load());
  const lay = LAYOUTS[`/content/cutscenes/layout/${id}.layout.json`];
  const { scene, orphans } = applyLayout(script, lay ? await lay() : null);
  if (orphans.length) console.warn(`cutscene ${id}: layout has shots the script no longer has: ${orphans.join(', ')}`);
  const scripts = new Set<string>();
  for (const s of scene.shots) { for (const d of s.dialogue ?? []) scripts.add((typeof d === 'string' ? d : d.ref).split('#')[0]); if (s.choices) scripts.add(s.choices.split('#')[0]); }
  const docs = new Map<string, SceneLine[]>(); const lines = new Map<string, DialogueLine>(); const choiceSets = new Map<string, DialogueChoiceSet>();
  for (const sid of scripts) {
    const f = DIALOGUE[`/content/dialogue/${sid.replace(/^dlg\./, '')}.json`];
    if (!f) continue;
    const doc = await f(); docs.set(doc.id, (doc.lines ?? []) as unknown as SceneLine[]);
    for (const l of doc.lines ?? []) { if (l.text) lines.set(`${doc.id}#${l.id}`, l); if (l.choices) choiceSets.set(`${doc.id}#${l.id}`, { id: l.id, choices: l.choices }); }
  }
  return { scene, script, dialogue: (ref) => lines.get(ref) ?? null, choices: (ref) => choiceSets.get(ref) ?? null, speaker: speakerName, docs };
}

const NAMES = new Map<string, string>();
for (const list of Object.values(CAST)) for (const c of Array.isArray(list) ? list : []) NAMES.set(c.id, c.name);
/** People without a name are called what they are to someone who doesn't know them; most ids say it, these don't. */
const ROLES: Record<string, string> = {
  customer_counter: 'Customer', customer_booth: 'Customer', customer_desk: 'Customer', customer_chair: 'Customer', customer_queue: 'Customer', guest_lounge: 'Guest', guest_lobby: 'Guest', lobby_wait: 'Man waiting', cigar_stand: 'Cigar man', concession: 'Concession', rack_man: 'Rack man', resident_stoop: 'Neighbor', resident_lobby: 'Resident', starter: 'Elevator starter', counterman: 'Counterman',
  sro_resident: 'Resident', evening_commuter: 'Commuter', gc_commuter: 'Commuter', deuce_crowd: 'Man in the crowd', radio_crowd: 'Voice in the crowd', brownout_crowd: 'Neighbor', office_lunch_crowd: 'Office worker', stickup_man: 'Stickup man',
  cab_fare_tourist: 'Tourist', cab_fare_night_worker: 'Fare', cab_fare_businessman: 'Fare', fare_runner: 'Fare', trade_dinner_guest: 'Guest', hotel_bar_regular: 'Bar regular', lunch_counter_regular: 'Regular', stoop_husband: 'Husband', stoop_wife: 'Wife',
  chelsea_stoop: 'Neighbor', chelsea_resident: 'Neighbor', penn_south_neighbor: 'Neighbor', window_neighbor: 'Neighbor', hk_tenant: 'Tenant', hk_market: 'Market man', film_ad: 'Assistant director', first_ad: 'Assistant director', atlas_thief: 'Thief', laundry_swapper: 'Customer',
  laundry_customer: 'Customer', served_man: 'Man', mug_victim: 'Victim', passerby_witness: 'Passer-by', kafeneio_widow: 'Widow', plumber_visitor: 'Plumber', garment_pushboy: 'Pushboy', club_waitress: 'Waitress', club_hatcheck: 'Hat-check girl', club_maid: 'Maid', club_newcomer: 'New girl', penn_porter: 'Porter',
  chess_shill: 'Chess player', strip_worker: 'Club worker', holiday_stroller: 'Passer-by', parish_priest: 'Priest', hotel_bellhop: 'Bellhop', beat_cop: 'Patrolman', off_duty_cop: 'Off-duty cop', ticker_editor: 'Editor', park_sleeper: 'Man on the bench', night_reader: 'Reader',
};
export function roleName(id: string) { const k = id.replace(/^npc\.(occupant\.)?/, '').replace(/^(staff|public)_/, ''), w = ROLES[k] ?? k.replace(/_/g, ' '); return w[0].toUpperCase() + w.slice(1); }
/** Subtitle speaker label: the name people call them ("Teddy", "Mayhew"). */
export function speakerName(castId: string) {
  if (castId.startsWith('npc.')) return roleName(castId);
  const n = NAMES.get(castId); if (!n) return castId.replace(/^char\./, '').split('_')[0].toUpperCase();
  const nick = n.match(/[“"](.+?)[”"]/); if (nick) return nick[1];
  const parts = n.replace(/^(Sgt|Lt|Det|Ptl|Mr|Mrs|Ms|Dr)\.?\s+/, '').split(' ');
  return /^(Sgt|Lt|Det|Ptl)\./.test(n) ? parts[parts.length - 1] : parts[0];
}
