/**
 * The 'ui' save section (ENGINE_RESPONSES ui 2, engine E9 sections). Owned by the UI stream:
 * map discovery (a user requirement: it must persist), the pencil waypoint and annotations,
 * newspapers read, achievements unlocked, cutscenes seen (for "skip on replay").
 * RULES as for the whole save: never change a field's meaning in place; bump `version`, add a
 * migration and a fixture tests/save-fixtures/ui.vN.json.
 */
import { registerSection, SaveFormatError } from '../../save/schema';
import type { MapModel } from '../map/MapModel';
import { Explored } from '../map/Explored';
import type { DiscoveryState } from '../map/Discovery';
import type { Annotation } from '../map/MapModel';
import type { NewsEvent, PlayerNews } from '../news/PlayerNews';

export interface UiSaveV1 {
  discovery: DiscoveryState;
  waypoint: { x: number; z: number } | null;
  annotations: Annotation[];
  newsRead: string[];
  achievements: Record<string, string>;
  cutscenesSeen: string[];
}
/** v2 adds the explored grid (fog of war): a string from Explored.serialize(), or null on a freshly migrated v1 save (seeded on load). */
export interface UiSaveV2 extends UiSaveV1 { explored: string | null }
/** v3 adds the news the player made (src/ui/news/PlayerNews.ts): the week's notable acts, for the front page. */
export interface UiSaveV3 extends UiSaveV2 { news: NewsEvent[]; /** jobs done and the day each ended, for the morning paper (absent in older saves) */ jobs?: [string, string][] }
export const UI_SECTION_VERSION = 3;

export function emptyUi(): UiSaveV3 { return { explored: new Explored().serialize(), discovery: {}, waypoint: null, annotations: [], newsRead: [], achievements: {}, cutscenesSeen: [], news: [] }; }

export function validateUi(d: UiSaveV3) {
  const fail = (p: string) => { throw new SaveFormatError(`invalid save: sections.ui.${p}`); };
  if (!d || typeof d !== 'object') fail('(not an object)');
  if (!d.discovery || typeof d.discovery !== 'object') fail('discovery');
  for (const [id, e] of Object.entries(d.discovery)) if (typeof e?.at !== 'number' || typeof e.via !== 'string' || typeof e.seen !== 'boolean') fail(`discovery.${id}`);
  if (d.explored !== null) { if (typeof d.explored !== 'string') fail('explored'); try { Explored.deserialize(d.explored); } catch { fail('explored'); } }
  if (d.waypoint !== null && !(Number.isFinite(d.waypoint?.x) && Number.isFinite(d.waypoint?.z))) fail('waypoint');
  if (!Array.isArray(d.annotations) || d.annotations.some((a) => !Number.isFinite(a.x) || !Number.isFinite(a.z))) fail('annotations');
  if (!Array.isArray(d.newsRead) || !Array.isArray(d.cutscenesSeen) || typeof d.achievements !== 'object') fail('lists');
  if (!Array.isArray(d.news) || d.news.some((e) => typeof e?.kind !== 'string' || typeof e.date !== 'string' || !Number.isFinite(e.minutes))) fail('news');
}

/** v1 -> v2: seeding needs the place catalogue and the player's position, so it happens when the model loads (restoreExplored). */
export function migrateUiV1(d: UiSaveV1): UiSaveV2 { return { ...d, explored: null }; }
/** v2 -> v3: no news yet. */
export function migrateUiV2(d: UiSaveV2): UiSaveV3 { return { ...d, news: [] }; }

registerSection<UiSaveV3>({ name: 'ui', version: UI_SECTION_VERSION, migrations: { 1: migrateUiV1, 2: migrateUiV2 }, validate: validateUi, empty: emptyUi });

/** The provider the UI hands to SaveManager.provideSection(). */
export function uiSectionProvider(model: MapModel, extra: { newsRead: Set<string>; achievements: Record<string, string>; cutscenesSeen: Set<string>; news?: PlayerNews }, playerAt?: () => { x: number; z: number } | null) {
  return {
    name: 'ui',
    capture: (): UiSaveV3 => ({ ...model.serialize(), explored: model.explored.serialize(), newsRead: [...extra.newsRead], achievements: { ...extra.achievements }, cutscenesSeen: [...extra.cutscenesSeen], news: extra.news?.serialize() ?? [], jobs: [...(extra.news?.done ?? [])] }),
    restore: (raw: unknown) => {
      const d = (raw ?? emptyUi()) as UiSaveV3;
      const at = playerAt?.(); if (at) model.lastPos = at;
      model.deserialize(d);
      extra.newsRead.clear(); for (const n of d.newsRead) extra.newsRead.add(n);
      for (const k of Object.keys(extra.achievements)) delete extra.achievements[k]; Object.assign(extra.achievements, d.achievements);
      extra.cutscenesSeen.clear(); for (const c of d.cutscenesSeen) extra.cutscenesSeen.add(c);
      extra.news?.restore(d.news); extra.news?.done.clear(); for (const [m, day] of d.jobs ?? []) extra.news?.done.set(m, day);
    },
  };
}
