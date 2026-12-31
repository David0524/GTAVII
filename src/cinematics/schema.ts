/**
 * Cutscene data format (content/cutscenes/*.json), owned by the UI & Cinematics stream.
 * Two layers in one file:
 *  - SCRIPT (narrative writes it): id, mission, before, time, date, weather, logline, and per shot
 *    type, framing, blocking, beats, move, notes, lensMm, durationSec, dialogue refs.
 *  - LAYOUT (the ?cine=1 tool writes it): world-space camera keys (position, look-at, lens, focus,
 *    f-stop, roll), actor keys, timed dialogue, audio and commit cues, cards, film settings and
 *    the transition out of each shot.
 * A script-only file still plays: shots without camera keys get a placeholder framing at the scene
 * anchor and a "NOT LAID OUT" slate, so narrative can preview timing before layout.
 */
export type V3 = [number, number, number];
import type { ActorValue, HandOff } from './performance';
import { keysOf, isTrack, TRACKS, VISEMES } from './performance';

/** a member of the cast, or a named place in the world; `from`, `until`: the seconds of the shot in which it has to be there (a crane arrives on it) */
export type ShotSubject = { actor: string; joint?: string; from?: number; until?: number } | { at: [number, number, number]; name: string; from?: number; until?: number };
export interface CamKey {
  t: number;              // seconds from the start of the shot
  pos: V3; look: V3;
  lensMm?: number;        // 35 mm-film focal length; animating it is a period zoom
  focusM?: number;        // focus distance (rack focus by keying it)
  fStop?: number;
  roll?: number;          // degrees (dutch)
  ease?: 'linear' | 'in' | 'out' | 'inOut' | 'hold';
}
export interface ActorKey { t: number; x: number; z: number; heading: number; y?: number; anim?: string }
/** Per-shot film (the layout's, over the script's notes). Exposure in EV against the engine's metered exposure; bloom and
 *  vignette as multipliers of the time-of-day defaults; grade names a look the engine's grade knows (else time of day). */
export interface ShotFilm { grain?: number; weave?: number; halation?: number; letterbox?: number; fadeIn?: number; fadeOut?: number;
  exposureEV?: number; bloom?: number; vignette?: number; flare?: number; grade?: FilmGrade;
  /** the face light (faceLight.ts): on by itself in closes, over-the-shoulders and two-shots; this trims it */ face?: import('./faceLight').FaceFilm }
/** Set dressing a scene places while it plays (engine ff8a7cdf host.cutsceneProps): kind is a vehicle class ('sedan', 'truck',
 *  'delivery_truck', 'van', 'taxi', 'police') or a vehicles model id, placed on the ground as a static car; 'furniture:<id>' and
 *  'prop:<id>' wait on interiors. state e.g. 'flat' (tyres), 'sheeted' (dust sheets). y defaults to the ground. */
export interface CutsceneProp { kind: string; at: { x: number; y?: number; z: number }; heading?: number; state?: string;
  /** Only in these shots (a ghost light for the last shot); in every shot when unset. Set dressing built here only. */
  shots?: string[];
  /** Goes where a joint of one of the cast goes, `by` meters beside it (world axes; the heading stays): what hangs from his fingers. Set dressing built here only. */
  on?: { actor: string; joint: string; by: [number, number, number] } }
/** Grade looks for cutscenes (RENDER_TARGET_GTA6 film row): the time-of-day grade, or a light source's own colour. */
export type FilmGrade = 'auto' | 'dawn' | 'day' | 'dusk' | 'night' | 'tungsten' | 'fluorescent' | 'neon';

export interface Shot {
  /** From the layout: a motivated crossing of the 180° line. */
  cross?: boolean;
  id: string;
  durationSec: number;
  // script
  type?: string; lensMm?: number; move?: string; framing?: string; blocking?: string; beats?: string[]; notes?: string;
  // layout
  camera?: { keys: CamKey[]; /** the authored aim stands: a close that starts on hands is not lifted to the eyes, and nothing pulls the lens in (checked on film) */ free?: boolean; /** one gliding curve through all the keys (a crane), instead of an ease from key to key */ glide?: boolean; handheld?: number; fromGameplay?: boolean; toGameplay?: boolean;
    /** the frame hangs on this joint, wherever the body puts it (a hand, a face): lens and look move together so that the authored look point falls on it */ on?: { actor: string; joint: string };
    /** what the shot is of, besides whoever speaks in it: each must be in frame, in front of the lens and in the clear for the whole shot (tools/ui/cineLint.ts and cineCheck.ts hold it to that) */ sees?: ShotSubject[];
    /** speakers heard from outside this frame on purpose: the shot is on whoever is listening */ heard?: string[] };
  /** Root keys, or a performance track (docs/CUTSCENE_PERFORMANCE.md). */
  actors?: Record<string, ActorValue>;
  dialogue?: (string | { ref: string; t?: number; seconds?: number; /** start this many seconds after the previous line STARTS, over it
    (a whisper a beat behind); as a shot's first line, the cut moves to land on it */ overlap?: number; /** a held breath before the line (s): in its clip when it has one, so only the subtitle waits */ beat?: number })[];
  audio?: (string | { t: number; cue: string })[];
  cues?: { t: number; cue: string; data?: unknown }[];
  /** title: the game's wordmark (text "Tenderloin '74") or a big title; mission: label + title + sub (DESIGN_A); lower: a place/time stamp; chapter: centred. */
  cards?: { t: number; text: string; style?: 'title' | 'mission' | 'lower' | 'chapter' | 'intertitle'; seconds?: number; label?: string; sub?: string }[];
  /** The film within the film (narrative's screening): the shot is the old picture itself, black and white at 1.37:1 inside
   *  the frame, gate weave, flicker, scratches; its string cards are intertitles. */
  screen?: boolean;
  /** The scene interior's projector for this shot (a cinema): false is the beam off and a dark screen; unset keeps it as is. */
  projector?: boolean;
  /** The cinema's house lights for the shot (interiors setHouseLights): true is up, between shows; unset keeps them. */
  houseLights?: boolean;
  lighting?: string | Record<string, unknown>;
  film?: ShotFilm | string[];
  transition?: 'cut' | 'dissolve' | 'blend';
  /** Hold this frame, untimed, until something resolves (a dialogue choice: choices = "dlg.x#c1"). */
  waitFor?: 'choice';
  choices?: string;
  /** Shooting script (narrative): where the cut lands, and per-actor performance notes with lip-sync intent. */
  cutOn?: 'action' | 'lineEnd' | 'look' | 'beat';
  performance?: { who: string; face?: string; eyes?: string; body?: string; lipSync?: 'full' | 'partial' | 'none' }[];
  /** Branch shot: plays only when the earlier choice hold `choice` resolved to `option` (0-based). */
  /** A branch shot: plays only for the picked option of an earlier choice hold, or (flag form) when a game flag has a
   *  value, e.g. the finale's ending: {flag: 'ending', value: 'public'}. */
  /** A branch shot: a choice's option, a story flag's value, or whether a side quest is done (narrative e485ab91: the
   *  screening plays in full when Mrs. Cho's quest is complete, solo when it isn't). */
  showIf?: { choice: string; option: number } | { flag: string; value: string | number | boolean } | { sideComplete: string; value: boolean };
}

export interface Cutscene {
  id: string;
  format?: 't74-cutscene'; version?: number;
  mission?: string; before?: string; time?: string; date?: string; weather?: string; logline?: string;
  skippable?: boolean;
  anchor?: { x: number; z: number };
  /** The interior the scene plays in (interiors' id, e.g. interior.corwin_lobby): built before the first frame and kept
   *  streaming around the camera while the scene runs, wherever the player stands. */
  interior?: string;
  /** How far round each actor ambient people are cleared (metres). Unset: 3.5 m round the cast in an interior scene, 12 m
   *  round the anchor on a street. Seated, lying, booth and queue occupants stay unless they're in the lens's corridor or
   *  on a mark. The camera-to-subject corridor is cleared either way. */
  setRadius?: number;
  /** Story-state decor flags raised while it plays (from the layout), beside its own cine.<scene>. */
  flags?: string[];
  /** Narrative's pre-broken subtitles per dialogue ref: lines of ≤42 chars broken at natural phrase boundaries; up to 2 lines
   *  is one card, 3-4 lines (a line over 84 chars) two cards, timed by character share. */
  subtitles?: Record<string, string[]>;
  shootingNote?: string;
  /** `after`: what the actor becomes when the scene ends (default despawn); see CUTSCENE_PERFORMANCE.md. */
  cast?: Record<string, { cast: string; colour?: string; height?: number; after?: HandOff }>;
  shots: Shot[];
}

export interface DialogueLine { id: string; speaker: string; text: string; emotion?: string }
export interface DialogueChoiceSet { id: string; choices: { text: string; goto?: string; setFlags?: string[]; confirm?: string }[] }

export class CutsceneError extends Error {}

/** Structural validation with precise paths (the tool and tests both use it). */
export function validateCutscene(c: Cutscene): string[] {
  const errs: string[] = [];
  const isV3 = (v: unknown) => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);
  if (!c || typeof c.id !== 'string') errs.push('id');
  if (!Array.isArray(c?.shots) || !c.shots.length) { errs.push('shots: none'); return errs; }
  const ids = new Set<string>();
  c.shots.forEach((s, i) => {
    const p = `shots[${i}]${s?.id ? ` (${s.id})` : ''}`;
    if (!s.id) errs.push(`${p}.id`); else if (ids.has(s.id)) errs.push(`${p}.id duplicate`); else ids.add(s.id);
    if (!(s.durationSec > 0) && !(s.waitFor && !s.durationSec)) errs.push(`${p}.durationSec`);
    if (s.waitFor === 'choice' && !/^dlg\.[\w.]+#\w+$/.test(s.choices ?? '')) errs.push(`${p}.choices (expected dlg.<script>#<choice id>)`);
    const keys = s.camera?.keys;
    if (keys) {
      if (!keys.length) errs.push(`${p}.camera.keys empty`);
      keys.forEach((k, j) => {
        if (!isV3(k.pos) || !isV3(k.look)) errs.push(`${p}.camera.keys[${j}] pos/look`);
        if (!(k.t >= 0 && k.t <= s.durationSec + 1e-6)) errs.push(`${p}.camera.keys[${j}].t outside the shot`);
        if (j && k.t < keys[j - 1].t) errs.push(`${p}.camera.keys[${j}].t not ascending`);
        if (k.lensMm !== undefined && !(k.lensMm >= 10 && k.lensMm <= 600)) errs.push(`${p}.camera.keys[${j}].lensMm`);
      });
    }
    for (const [a, ks] of Object.entries(s.actors ?? {})) {
      if (c.cast && !(a in c.cast)) errs.push(`${p}.actors.${a} not in cast`);
      keysOf(ks).forEach((k, j) => { if (![k.t, k.x, k.z, k.heading].every(Number.isFinite)) errs.push(`${p}.actors.${a}[${j}]`); });
      if (isTrack(ks)) {
        const q = `${p}.actors.${a}`;
        for (const k of Object.keys(ks)) if (k !== 'keys' && k !== 'blinks' && k !== 'stare' && !(TRACKS as readonly string[]).includes(k)) errs.push(`${q}.${k}: unknown track`);
        const inShot = (k: { t: number }, lane: string, j: number) => { if (!(k.t >= 0 && k.t <= s.durationSec + 1e-6)) errs.push(`${q}.${lane}[${j}].t outside the shot`); };
        const target = (at: unknown, lane: string, j: number) => {
          if (at && typeof at === 'object' && !Array.isArray(at) && 'actor' in at) { const o = (at as { actor: string }).actor; if (c.cast && !(o in c.cast)) errs.push(`${q}.${lane}[${j}] targets ${o}, not in cast`); if (o === a) errs.push(`${q}.${lane}[${j}] targets itself`); }
          else if (Array.isArray(at) && !isV3(at)) errs.push(`${q}.${lane}[${j}].at`);
        };
        (ks.clips ?? []).forEach((k, j) => { inShot(k, 'clips', j); if (k.layer && !['full', 'upper', 'additive'].includes(k.layer)) errs.push(`${q}.clips[${j}].layer`); });
        (ks.look ?? []).forEach((k, j) => { inShot(k, 'look', j); target(k.at, 'look', j); });
        (ks.ik ?? []).forEach((k, j) => { inShot(k, 'ik', j); target(k.at, 'ik', j); if (!['hand_l', 'hand_r', 'foot_l', 'foot_r'].includes(k.chain)) errs.push(`${q}.ik[${j}].chain`); });
        (ks.expr ?? []).forEach((k, j) => { inShot(k, 'expr', j); if (!(k.w >= 0 && k.w <= 1)) errs.push(`${q}.expr[${j}].w (0–1)`); });
        (ks.props ?? []).forEach((k, j) => inShot(k, 'props', j));
        if (Array.isArray(ks.lips)) ks.lips.forEach((k, j) => { inShot(k, 'lips', j); if (!(VISEMES as readonly string[]).includes(k.v)) errs.push(`${q}.lips[${j}].v "${k.v}" (not a viseme)`); });
      }
    }
    for (const d of s.dialogue ?? []) { const ref = typeof d === 'string' ? d : d.ref; if (!/^dlg\.[\w.]+#\w+$/.test(ref)) errs.push(`${p}.dialogue "${ref}" (expected dlg.<script>#<line>)`); }
  });
  // branch shots must follow the choice hold they depend on
  const holds = new Set<string>();
  c.shots.forEach((s, i) => {
    if (s.showIf && 'choice' in s.showIf) {
      if (!holds.has(s.showIf.choice)) errs.push(`shots[${i}] (${s.id}): showIf.choice ${s.showIf.choice} is not an earlier choice hold`);
      if (!Number.isInteger(s.showIf.option) || s.showIf.option < 0) errs.push(`shots[${i}] (${s.id}): showIf.option must be a 0-based index`);
    } else if (s.showIf && 'sideComplete' in s.showIf) {
      if (typeof s.showIf.sideComplete !== 'string' || !s.showIf.sideComplete || typeof s.showIf.value !== 'boolean') errs.push(`shots[${i}] (${s.id}): showIf.sideComplete needs a mission id and a boolean value`);
    } else if (s.showIf && (typeof s.showIf.flag !== 'string' || !s.showIf.flag)) errs.push(`shots[${i}] (${s.id}): showIf needs {choice, option}, {flag, value} or {sideComplete, value}`);
    if (s.waitFor === 'choice' && s.choices) holds.add(s.choices);
  });
  return errs;
}

/** A choice hold may omit durationSec (it holds until the choice resolves): it plays CHOICE_SETTLE seconds (the frame
 *  settles, the looks land) and freezes there. At 0 s the hold had no time of its own, so the frozen frame was the next shot's. */
export const CHOICE_SETTLE = 1;
export function normaliseCutscene(c: Cutscene): Cutscene {
  for (const s of c.shots ?? []) {
    if (s.waitFor && !s.durationSec) (s as { durationSec: number }).durationSec = CHOICE_SETTLE;
    // narrative writes a film's title cards as plain strings: spread them across the shot as intertitles
    const cs = s.cards as unknown[] | undefined;
    if (cs?.length && cs.every((x) => typeof x === 'string')) {
      const n = cs.length, slot = (s.durationSec ?? 4) / n;
      s.cards = (cs as string[]).map((text, i) => ({ t: +(i * slot + 0.15).toFixed(2), text, style: 'intertitle' as const, seconds: +Math.max(1.2, slot - 0.35).toFixed(2) }));
    }
  }
  return c;
}

/** Vertical field of view (degrees) for a 35 mm-film focal length (24 mm gate height). */
export function lensToFov(mm: number) { return (2 * Math.atan(12 / mm) * 180) / Math.PI; }
export function fovToLens(fovDeg: number) { return 12 / Math.tan((fovDeg * Math.PI) / 360); }

/**
 * Two files per cutscene so two streams never edit the same file:
 *  - content/cutscenes/<id>.json         narrative's SCRIPT (shots, framing notes, beats, dialogue refs)
 *  - content/cutscenes/layout/<id>.layout.json   this stream's LAYOUT (camera, blocking, timing), written by the tool
 * Layout is keyed by shot id; a layout shot the script no longer has is reported, not played.
 */
export interface ShotLayout {
  /** A motivated crossing of the 180° line (a character move turns the line); the grammar lint lets it through. */
  cross?: boolean;
  /** A cinema's projector for the shot (Shot.projector). */
  projector?: boolean;
  houseLights?: boolean;
  durationSec?: number;
  camera?: Shot['camera']; actors?: Shot['actors']; cards?: Shot['cards']; cues?: Shot['cues'];
  audio?: { t: number; cue: string }[]; film?: ShotFilm; transition?: Shot['transition'];
  waitFor?: Shot['waitFor']; choices?: string;
  dialogueTiming?: Record<string, { t?: number; seconds?: number; overlap?: number; /** a held breath before the line (s): in its clip when it has one, so only the subtitle waits */ beat?: number }>;
  notes?: string;
}
export interface CutsceneLayout {
  id: string; format: 't74-cutscene-layout'; version: 1;
  anchor?: Cutscene['anchor']; cast?: Cutscene['cast']; interior?: string; film?: ShotFilm; props?: CutsceneProp[]; setRadius?: number;
  /** story-state decor flags raised while the scene plays, beyond its own cine.<scene> (m22: cine.m22_lobby) */
  flags?: string[];
  shots: Record<string, ShotLayout>;
  [k: string]: unknown;
}
const LAYOUT_KEYS = ['camera', 'actors', 'cards', 'cues', 'transition', 'waitFor', 'choices', 'cross', 'projector', 'houseLights'] as const;

/** Script + layout -> playable cutscene. Returns the merged scene and any orphaned layout shot ids. */
export function applyLayout(script: Cutscene, layout: CutsceneLayout | null | undefined): { scene: Cutscene; orphans: string[] } {
  const scene = structuredClone(script);
  if (!layout) return { scene, orphans: [] };
  if (layout.anchor) scene.anchor = layout.anchor;
  if (layout.interior) scene.interior = layout.interior;
  if (layout.setRadius !== undefined) scene.setRadius = layout.setRadius;
  if (layout.flags) scene.flags = [...layout.flags];
  if (layout.props) (scene as Cutscene & { props?: CutsceneProp[] }).props = layout.props;
  if (layout.film) (scene as Cutscene & { film?: ShotFilm }).film = layout.film;
  if (layout.cast) scene.cast = layout.cast;
  const ids = new Set(scene.shots.map((s) => s.id));
  for (const s of scene.shots) {
    const L = layout.shots[s.id]; if (!L) continue;
    if (L.durationSec !== undefined) s.durationSec = L.durationSec;
    for (const k of LAYOUT_KEYS) if (L[k] !== undefined) (s as unknown as Record<string, unknown>)[k] = structuredClone(L[k]);
    const scriptNotes: string[] = [];
    if (L.audio) { scriptNotes.push(...(s.audio ?? []).filter((a): a is string => typeof a === 'string').map((a) => `audio: ${a}`)); s.audio = structuredClone(L.audio); }
    if (L.film) { if (Array.isArray(s.film)) scriptNotes.push(`film: ${s.film.join('; ')}`); s.film = { ...L.film }; }
    if (L.dialogueTiming && s.dialogue) s.dialogue = s.dialogue.map((d) => { const ref = typeof d === 'string' ? d : d.ref, tm = L.dialogueTiming![ref]; return tm ? { ref, ...tm } : d; });
    if (scriptNotes.length || L.notes) s.notes = [s.notes, ...scriptNotes, L.notes && `layout: ${L.notes}`].filter(Boolean).join(' | ');
  }
  return { scene, orphans: Object.keys(layout.shots).filter((id) => !ids.has(id)) };
}

/** The inverse, for the tool's Export: only the layout layer of an edited scene (the script is narrative's). */
export function extractLayout(scene: Cutscene, script: Cutscene): CutsceneLayout {
  const byId = new Map(script.shots.map((s) => [s.id, s]));
  const out: CutsceneLayout = { id: scene.id, format: 't74-cutscene-layout', version: 1, anchor: scene.anchor, cast: scene.cast, ...(scene.interior ? { interior: scene.interior } : {}), shots: {} };
  for (const s of scene.shots) {
    const src = byId.get(s.id), L: ShotLayout = {};
    if (!src || src.durationSec !== s.durationSec) L.durationSec = s.durationSec;
    for (const k of LAYOUT_KEYS) if (s[k] !== undefined && JSON.stringify(s[k]) !== JSON.stringify(src?.[k])) (L as Record<string, unknown>)[k] = structuredClone(s[k]);
    const au = (s.audio ?? []).filter((a): a is { t: number; cue: string } => typeof a === 'object'); if (au.length) L.audio = au;
    if (s.film && !Array.isArray(s.film)) L.film = { ...s.film };
    const tm: NonNullable<ShotLayout['dialogueTiming']> = {};
    for (const d of s.dialogue ?? []) if (typeof d === 'object' && (d.t !== undefined || d.seconds !== undefined || d.overlap !== undefined || d.beat !== undefined)) tm[d.ref] = { ...(d.beat !== undefined && { beat: d.beat }), ...(d.overlap !== undefined && { overlap: d.overlap }), ...(d.t !== undefined && { t: d.t }), ...(d.seconds !== undefined && { seconds: d.seconds }) };
    if (Object.keys(tm).length) L.dialogueTiming = tm;
    const ln = s.notes?.match(/layout: (.*)$/); if (ln) L.notes = ln[1];
    out.shots[s.id] = L;
  }
  return out;
}
