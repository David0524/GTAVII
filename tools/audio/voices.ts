/**
 * npm run audio:voices — render every narrative line to speech, offline, with eSpeak NG.
 *
 * Why eSpeak NG (user decision 2026-11-26: "free methods; generate speech locally"):
 *  - it is a formant synthesiser: no recorded human voice inside, so no real person's voice is
 *    imitated (brief rule), and no dataset licence questions (neural TTS voices are trained on
 *    real speakers with mixed licences);
 *  - it runs only here, at build time; the game ships the rendered audio, not the GPL program.
 *
 * Input: the narrative content tree (default public/content, a local copy of the narrative branch's
 * content/; pass --content DIR). Output: public/audio/voice/<key>.{webm,m4a} + manifest.json, where
 * key = fnv64(speaker|emotion|text) — the runtime computes the same key, so a line whose text changes
 * simply falls back to the placeholder voice until re-rendered, and unchanged lines never churn.
 *
 * Casting: tools/audio/casting.json (committed, editable) overrides the automatic casting, which
 * reads the pronouns the narrative's own cast descriptions use (never names) and the age.
 */
import { type CallLine, slotName, speakersFor, splitCall, slotEmotion } from '../../src/audio/dialogue/routeCalls';
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import ffmpegPath from 'ffmpeg-static';
// @ts-expect-error plain JS, the faces' own
import { toVisemes } from '../faces/lips.mjs';
import { MARCH_VOICES, chantCaller, chantVoice } from '../../src/audio/world/march';
import EspeakModule from '@echogarden/espeak-ng-emscripten';
import { tmpdir } from 'node:os';
import { join, basename } from 'node:path';
import { voiceKey, castVoice, leadSpeaker, fearSpeaker, shotSpeaker, DOOR_MEN, roleSpeaker, type VoiceCast } from '../../src/audio/dialogue/voiceKey';
import { measure, truePeak } from './loudness';
import { packer } from './pack-voices';
import { dispatchVocab, templateFragments } from '../../src/audio/dialogue/dispatchText';

const args = process.argv.slice(2);
const opt = (k: string, d: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
/** --engine espeak (default) | kokoro (Kokoro-82M, a separate voice set in public/audio/voice_kokoro, behind the runtime flag). */
const ENGINE = opt('engine', 'espeak') as 'espeak' | 'kokoro';
const CONTENT = opt('content', 'public/content'), OUT = ENGINE === 'kokoro' ? 'public/audio/voice_kokoro' : 'public/audio/voice', JOBS = +opt('jobs', ENGINE === 'kokoro' ? '3' : '4');
/** Renders live here keyed by hash; Vercel's build cache restores node_modules/.cache between builds. */
/** --masters (Kokoro): every line at the model's full band (24 kHz), 24 bit, lossless, with its mouth timings. As soon as a mission (or 4 minutes of anything
 *  else) is complete it is packed at 24 kHz into public/audio/voice_kokoro, in place of the 16 kHz recording of the same lines, so a lost machine costs one
 *  mission at most and the masters needn't be kept (prove-voices.ts: they can be made again). Lines already packed are not recorded again.
 *  --keys a,b,c: only these lines, nothing packed (the proof). */
const MASTERS = args.includes('--masters');
const CACHE = opt('cache', MASTERS ? 'node_modules/.cache/t74-masters' : ENGINE === 'kokoro' ? 'node_modules/.cache/t74-voices-kokoro' : 'node_modules/.cache/t74-voices');
/** --soft (the deploy build): never fail the build; anything not rendered plays the placeholder voice. */
const SOFT = args.includes('--soft');
const KEYS = opt('keys', '').split(',').filter(Boolean);
const bail = (msg: string): never => { if (SOFT) { console.warn(`[audio:voices] ${msg}; continuing without (re-)rendered speech (placeholder voice)`); process.exit(0); } console.error(msg); process.exit(1); };
/** Per-line loudness: Kokoro lines at -18 LUFS with a -1 dBTP limiter (oversight); the runtime trims by the manifest's targetLufs. */
const TARGET_LUFS = ENGINE === 'kokoro' ? -18 : -20;

// eSpeak NG compiled to WASM (npm, GPL-3.0) and a static ffmpeg (npm, GPL-3.0): build-time tools only, so this
// runs on any Node build host (Vercel included) without apt. Neither is imported by game code or shipped.
let espeak: any;
if (SOFT && ENGINE !== 'kokoro' && existsSync('public/audio/voice_kokoro/manifest.json')) { console.log('[audio:voices] Kokoro files are there and ship; eSpeak not rendered (npm run audio:voices for it)'); process.exit(0); }
try { espeak = new ((await (EspeakModule as any)()) as any).eSpeakNGWorker(); } catch (e) { bail(`eSpeak WASM failed to load: ${e}`); }
const FFMPEG = ffmpegPath as unknown as string;
if (!FFMPEG || !existsSync(FFMPEG)) bail('ffmpeg-static has no binary for this platform');
const SR_TTS: number = espeak.get_samplerate();
/** Voice banks: sample rate, the longest bank (s) and the silence between lines (s). */
const BANK_SR = 16000, BANK_MAX = 470, BANK_GAP = 0.15; // 470 s for both sets (oversight: under 400 files with both shipping)
import { BANK_MARK_AT, BANK_LEAD, bankMarker } from '../../src/audio/dialogue/bankMarker';
const VOL_DB: Record<string, number> = { soft: -3, medium: 0, loud: 2 };
/** Dispatch fragment order inside a register (0 template words, then 1 one-word fills, then 2 the rest). */
const DISPATCH_RANK = new Map<string, number>();
if (!existsSync(CONTENT)) bail(`no narrative content at ${CONTENT}`);
mkdirSync(OUT, { recursive: true }); mkdirSync(CACHE, { recursive: true });

// ------------------------------------------------------------------ casting
// Every file in cast/, by listing it: a fixed list of names silently lost the 14 side-quest characters when their file
// moved from cast_side.json to cast/side.json (women's voices for men, no ages).
const castFiles = existsSync(join(CONTENT, 'cast')) ? readdirSync(join(CONTENT, 'cast')).filter((f) => f.endsWith('.json')).sort().map((f) => join(CONTENT, 'cast', f)) : [];
// Side-quest and service casts ({ characters: [...] }) too, so their age and pronouns cast them.
const castLists = (f: string): any[] => { const d = JSON.parse(readFileSync(f, 'utf8')); return Array.isArray(d) ? d : d.characters ?? []; };
for (const f of ['cast_side', 'cast_service'].map((x) => join(CONTENT, `${x}.json`))) if (existsSync(f)) castFiles.push(f);
const cast = new Map<string, { age?: number; pron: 'he' | 'she' | 'they' | null }>();
// Pronouns, in order: the cast entry's own `pronouns` field; casting.json `pronouns` (read by hand from the content, with
// the words that say so); a clear majority in the entry's descriptions. Never from a name.
const PRON: Record<string, { is: 'he' | 'she' | 'they'; because: string }> = existsSync('tools/audio/casting.json') ? JSON.parse(readFileSync('tools/audio/casting.json', 'utf8')).pronouns ?? {} : {};
for (const f of castFiles) for (const c of castLists(f)) {
  const text = Object.values(c).filter((v) => typeof v === 'string').join(' ').toLowerCase();
  const n = (re: RegExp) => (text.match(re) ?? []).length;
  const he = n(/\b(he|him|his|himself)\b/g), she = n(/\b(she|her|hers|herself)\b/g), they = n(/\b(themself|themselves)\b/g);
  // Only a clear majority counts (descriptions mention other people too); otherwise neutral casting.
  const pron = they > 0 ? 'they' : he > she * 2 && he >= 2 ? 'he' : she > he * 2 && she >= 2 ? 'she' : null;
  cast.set(c.id, { age: c.age, pron: (['he', 'she', 'they'].includes(c.pronouns) ? c.pronouns : null) ?? PRON[c.id]?.is ?? pron });
}
// NPC archetypes (content/npc_archetypes/*.json, speakers npc.<name>): age from the description ("(71)", "(adult, 50s)");
// pronouns from the archetype's explicit `pronouns` field (narrative a75e35a6: he / she / mixed = a crowd, neutral spread),
// else only when the description's own are unambiguous (one or more of one kind, none of the other).
const mixed = new Set<string>();
if (existsSync(join(CONTENT, 'npc_archetypes'))) for (const f of readdirSync(join(CONTENT, 'npc_archetypes')).filter((x) => x.endsWith('.json'))) {
  const a = JSON.parse(readFileSync(join(CONTENT, 'npc_archetypes', f), 'utf8')); if (!a.id || cast.has(a.id)) continue;
  const text = [a.wardrobe, a.note, a.description].filter((v) => typeof v === 'string').join(' ');
  const m = text.match(/\((\d{2})\)/) ?? text.match(/\b(\d)0s\b/); const age = m ? (m[1].length === 2 ? +m[1] : +m[1] * 10 + 5) : undefined;
  const t = text.toLowerCase(), he = (t.match(/\b(he|him|his|himself)\b/g) ?? []).length, she = (t.match(/\b(she|her|hers|herself)\b/g) ?? []).length;
  if (a.pronouns === 'mixed') mixed.add(a.id);
  const explicit = a.pronouns === 'he' || a.pronouns === 'she' ? a.pronouns : a.pronouns === 'mixed' ? null : undefined;
  cast.set(a.id, { age, pron: explicit !== undefined ? explicit : he > 0 && she === 0 ? 'he' : she > 0 && he === 0 ? 'she' : null });
}
const overrides: Record<string, Partial<VoiceCast>> = existsSync('tools/audio/casting.json') ? JSON.parse(readFileSync('tools/audio/casting.json', 'utf8')).speakers ?? {} : {};
// Aliases (casting.json): one person under two speaker ids (a shop keeper who is also a side-quest character) speaks
// with one voice.
const aliases: Record<string, string> = existsSync('tools/audio/casting.json') ? JSON.parse(readFileSync('tools/audio/casting.json', 'utf8')).aliases ?? {} : {};
/**
 * A 'mixed' archetype is a crowd (narrative's pronouns field): each line gets one of six voices, three men and three
 * women, picked by the line's text, so a pool's lines come from different people rather than one actor.
 */
const castOfLine = (speaker: string, text: string, sex?: 'man' | 'woman'): VoiceCast => {
  const s = aliases[speaker] ?? speaker; if (overrides[s]) return castOf(speaker);
  // Not a crowd: the speaker's own voice, unless a line's hint contradicts a cast without fixed pronouns (a bark pool's
  // neutral voice): then that pool's voice of the hinted sex.
  if (!mixed.has(s)) { const pron = cast.get(s)?.pron; if (!sex || pron === 'he' || pron === 'she') return castOf(speaker); return castVoice(`${s}~${sex}`, { age: cast.get(s)?.age, pron: sex === 'man' ? 'he' : 'she' }); }
  // A line's own `voice` hint (narrative 44340bc4: "my wife" / "my husband") picks from that half of the six.
  let x = 2166136261; for (let i = 0; i < text.length; i++) x = Math.imul(x ^ text.charCodeAt(i), 16777619) >>> 0; const k = sex ? (x % 3) * 2 + (sex === 'woman' ? 1 : 0) : x % 6;
  return castVoice(`${s}~${k}`, { age: cast.get(s)?.age, pron: k % 2 ? 'she' : 'he' });
};
/** The second person of an exchange: same pronouns and age as the archetype, a different variant and pitch from its first. */
const castOfB = (j: Job): VoiceCast => { const a = castOfLine(j.speaker, `${j.speaker}#a`, j.sex), s = aliases[j.speaker] ?? j.speaker; let b = castVoice(`${s}#b`, cast.get(s)); if (b.variant === a.variant) b = { ...b, variant: castVoice(`${s}#b2`, cast.get(s)).variant, pitch: b.pitch + 8 }; return b; };
/** Tagged exchange lines (voice/age/part): sex and age from the tags, a fixed voice per part, part b never part a's voice. */
const AGE_N: Record<string, number> = { young: 25, adult: 42, older: 68 };
const castTagged = (j: Job): VoiceCast => {
  const s = aliases[j.speaker] ?? j.speaker, info = cast.get(s), pron = j.sex ? (j.sex === 'man' ? 'he' : 'she') : info?.pron ?? null, age = j.ageTag ? AGE_N[j.ageTag] : info?.age;
  const v = (part: string) => castVoice(`${s}#${part}`, { age, pron });
  let c = v(j.role ?? 'a'); if (j.role === 'b' && (j.aSex ?? j.sex) === j.sex) { const a = v('a'); if (a.variant === c.variant) c = { ...v('b2'), pitch: c.pitch + 8 }; }
  return c;
};
const castOf = (speaker: string): VoiceCast => { const s = aliases[speaker] ?? speaker; return { ...castVoice(s, cast.get(s)), ...overrides[s] }; };

// ------------------------------------------------------------------ lines
interface Job { speaker: string; emotion: string; text: string; key: string; refs: string[]; sex?: 'man' | 'woman'; /** 'a'/'b': the two people of an overheard exchange between two of the same archetype (each with a fixed voice). */ role?: 'a' | 'b'; /** Line tags (narrative 649c5a2c): age band, and part a's sex in the same exchange (so part b is cast apart from it). */ ageTag?: 'young' | 'adult' | 'older'; aSex?: 'man' | 'woman' }
const jobs = new Map<string, Job>();
const LEAD_MARK: Record<string, string> = { Teddy: 'char.teddy_arce', Delphine: 'char.delphine_moore', Nick: 'char.nick_varelas' };
/** What is actually said: a stage direction in front ("(Payphone) No good.") is for the player's ear or the reader, never spoken. */
const spoken = (t: string) => t.replace(/^\s*\([^)]*\)\s*/, '');
/** Silence written into a line where the scene turns on it (narrative/voice_notes.json), seconds before and after. */
const BEATS: Record<string, [number, number]> = { 'dlg.m32_prow/l2c': [1, 0], 'dlg.m07_revolver/l5': [0, 1], 'dlg.m09_tail_shoes/l1': [0, 0.8], 'dlg.m07_yes/l1b': [0.85, 0] /* the bartender's two raps (dialogue.ts RAPS) */ };
const beatOf = (j: Job) => j.refs.map((r) => BEATS[r]).find(Boolean);
for (const r of ['waitress', 'beautician']) cast.set(`npc.occupant.${r}`, { pron: 'she' });
// Behind a counter there is one person, not another one with every line: a role that isn't a customer keeps one voice.
for (const [r, pron, age] of [['bartender', 'he', 52], ['barber', 'he', 57], ['shopkeeper', 'he', 49], ['soda_jerk', 'he', 24], ['clerk', 'she', 31], ['waiter', 'he', 44], ['cook', 'he', 39], ['guard', 'he', 61], ['ticket_clerk', 'she', 47], ['bellhop', 'he', 25], ['porter', 'he', 62], ['teller', 'she', 35], ['manager', 'he', 50],
  ['usher', 'she', 27], ['nurse', 'she', 33], ['triage_nurse', 'she', 48], ['orderly', 'he', 29], ['doctor', 'he', 45], ['cashier', 'she', 41], ['concession', 'she', 28], ['cigar_stand', 'he', 63], ['cobbler', 'he', 66], ['desk_clerk', 'he', 54], ['drugstore', 'he', 46], ['hardware', 'he', 59], ['liquor', 'he', 42], ['pawn', 'he', 56], ['tailor', 'he', 64], ['token_booth', 'he', 51], ['attendant', 'he', 36], ['starter', 'he', 58], ['mechanic', 'he', 34], ['dispatcher', 'he', 48]] as const) cast.set(`npc.occupant.${r}`, { pron, age });
for (const r of ['counterman', 'salesman', 'rack_man', 'doorman', 'priest', 'boxer', 'trainer']) cast.set(`npc.occupant.${r}`, { pron: 'he' });
// barks.indoor_fear: "I told my wife", "hon" from a waitress, the desk man of a small hotel, whoever owns the shop.
for (const [r, pron] of [['lobby_staff', 'he'], ['lobby_guest', 'she'], ['bar_staff', 'he'], ['bar_guest', 'he'], ['diner_staff', 'she'], ['diner_guest', 'he'], ['shop_staff', 'he'], ['shop_guest', 'she'], ['ward_staff', 'she'], ['ward_guest', 'he'], ['station_staff', 'he'], ['station_guest', 'she']] as const) cast.set(`npc.indoors.${r}`, { pron });
const TWO_VOICE = new Set(['road_rage', 'fender_bender']);
const add = (speaker: string, emotion: string | undefined, text: string, ref: string, sex?: 'man' | 'woman', role?: 'a' | 'b') => {
  if (!text?.trim()) return; const em = emotion ?? 'neutral'; const key = voiceKey(speaker, em, text);
  const j = jobs.get(key); if (j) j.refs.push(ref); else jobs.set(key, { speaker, emotion: em, text, key, refs: [ref], sex, role });
};
for (const f of readdirSync(join(CONTENT, 'dialogue')).filter((x) => x.endsWith('.json'))) {
  const d = JSON.parse(readFileSync(join(CONTENT, 'dialogue', f), 'utf8'));
  if (d.voiced === false) continue; // subtitle-only scripts (narrative: phone calls, call_*.json): no render, no files
  // Overheard exchanges (channel 'ambient', narrative 0eac1126) between two of the same archetype: consecutive lines by
  // the same npc.* speaker are two people taking turns (A, B, A...), so the B lines get that archetype's second voice.
  // The key stays speaker|emotion|text, so the runtime finds them unchanged; only the casting differs.
  const ls = (d.lines ?? []).filter((l: any) => l.text && l.speaker && l.voiced !== false);
  const pair = d.channel === 'ambient' && ls.some((l: any, i: number) => i > 0 && l.speaker.startsWith('npc.') && l.speaker === ls[i - 1].speaker);
  let prev = '', turn = 0;
  // Explicit tags win (voice man/woman, age young/adult/older, part a/b); the alternation rule is the fallback.
  const sexOf = (x: any) => (x.voice === 'man' || x.voice === 'woman' ? x.voice : undefined);
  const aSex = sexOf(ls.find((x: any) => x.part === 'a') ?? {});
  for (const l of ls) {
    if (l.pause > 0) BEATS[`${d.id}/${l.id}`] = [BEATS[`${d.id}/${l.id}`]?.[0] ?? 0, l.pause]; // engine waits for the clip, so the script's silence is in it
    turn = pair && l.speaker === prev ? 1 - turn : 0; prev = l.speaker;
    const role = l.part === 'a' || l.part === 'b' ? l.part : pair && ls.filter((x: any) => x.speaker === l.speaker).length > 1 ? (turn ? 'b' : 'a') : undefined;
    add(l.speaker, l.emotion, l.text, `${d.id}/${l.id}`, sexOf(l), role);
    const jj = jobs.get(voiceKey(l.speaker, l.emotion ?? 'neutral', l.text)); if (jj) { if (l.age === 'young' || l.age === 'adult' || l.age === 'older') jj.ageTag = l.age; if (aSex) jj.aSex = aSex; }
  }
}
for (const f of readdirSync(join(CONTENT, 'barks')).filter((x) => x.endsWith('.json'))) {
  const d = JSON.parse(readFileSync(join(CONTENT, 'barks', f), 'utf8')); const pool = f.replace(/\.json$/, '');
  // Templated lines ({street}, {description}...) are dispatch radio: they're stitched from fragments below, never rendered whole.
  // A pool may name its own speaker (narrative's PA: "speaker": "pa.grand_central"); otherwise it's the archetype `npc.<pool>`.
  const poolSpk = typeof d.speaker === 'string' && d.speaker ? d.speaker : `npc.${pool}`;
  // The shop pool is spoken by whoever sim put there: context "<role>.<event>", speaker npc.occupant.<role>. A line a lead
  // says in a shared pool is marked "(Teddy)": his voice, and the mark isn't spoken. (dialogue.ts barkFrom does the same.)
  // The street after a shot: the game asks the crowd whether it is a man or a woman, so every line exists as both (three voices each); the caller in the booth is one person.
  // Doormen on 42nd Street: three men, whoever stands at a door keeps his voice (doorSpeaker: by the place).
  if (pool === 'door_calls') { DOOR_MEN.forEach((s, i) => { cast.set(s, { age: [46, 62, 54][i], pron: 'he' }); for (const l of d.lines ?? []) add(s, l.emotion, l.text, `barks.${pool}:${l.context}`); }); continue; }
  if (pool === 'shot_street') { for (const [s, pron] of [['man', 'he'], ['woman', 'she']] as const) { mixed.add(`npc.street_${s}`); cast.set(`npc.phone_${s}`, { pron }); for (const l of d.lines ?? []) add(shotSpeaker(String(l.context), s === 'woman'), l.emotion, l.text, `barks.${pool}:${l.context}`, s); } continue; }
  for (const l of d.lines ?? []) if (!/[{}]/.test(l.text ?? '')) add(LEAD_MARK[/^\((\w+)\)/.exec(l.text ?? '')?.[1] ?? ''] ?? leadSpeaker(l.lead) ?? (pool === 'shops' || pool === 'daily_change' ? roleSpeaker(String(l.context)) : pool === 'indoor_fear' ? fearSpeaker(String(l.context), l.who) : poolSpk), l.emotion, l.text, `barks.${pool}:${l.context}`, l.voice === 'man' || l.voice === 'woman' ? l.voice : undefined);
  // Pools where two people trade lines (an argument between drivers) also get a second voice, `npc.<pool>.b`.
  if (TWO_VOICE.has(pool)) for (const l of d.lines ?? []) if (!/[{}]/.test(l.text ?? '')) add(`npc.${pool}.b`, l.emotion, l.text, `barks.${pool}:${l.context}`);
}
// Mission witnesses (objectives[].witness.lines: { key: [speaker, text] }), keyed `<mission id>/witness.<key>`.
if (existsSync(join(CONTENT, 'missions'))) for (const f of readdirSync(join(CONTENT, 'missions')).filter((x) => x.endsWith('.json'))) {
  const m = JSON.parse(readFileSync(join(CONTENT, 'missions', f), 'utf8'));
  for (const o of m.objectives ?? []) for (const [k, v] of Object.entries(o.witness?.lines ?? {})) { const [speaker, text] = v as [string, string]; if (speaker && text) add(speaker, undefined, text, `${m.id ?? f}/witness.${k}`); }
}
// Shop keepers' greetings (content/shops.json), speaker `<shop id>.keeper`. Keepers have no cast entry: neutral casting,
// unless the keeper text itself carries a title (Mrs./Miss/Mr.); first names are never used to guess.
if (existsSync(join(CONTENT, 'shops.json'))) for (const sh of JSON.parse(readFileSync(join(CONTENT, 'shops.json'), 'utf8')).shops ?? []) {
  // The city's ordinary shops (many places, one text): one keeper a kind, and a second one (`.keeper.b`) for the bars, delis and newsstands one meets most.
  if (sh.greetings?.length) for (const b of /city_(bar|deli|newsstand)$/.test(sh.id) ? ['', '.b'] : ['']) { const s = `${sh.id}.keeper${b}`; cast.set(s, { age: b ? 58 : 44, pron: /waitress|florist|attendant/.test(sh.keeper) || (b && /city_bar$/.test(sh.id)) ? 'she' : 'he' }); for (const l of sh.greetings) add(s, undefined, l, `shops.${sh.id}`); }
  if (!sh.greeting) continue; const spk = `${sh.id}.keeper`; const k = String(sh.keeper ?? '');
  const pron = /\b(Mrs|Miss|Ms)\.?\s/.test(k) ? 'she' : /\bMr\.?\s/.test(k) ? 'he' : null; if (pron && !cast.has(spk)) cast.set(spk, { pron });
  add(spk, undefined, sh.greeting, `${sh.id}/greeting`);
}
// Side-quest and random-event specs (content/side/*.json): [speaker, text] pairs under any `lines` (keyed), `overheard`
// or `barks` (lists), keyed `<file>/<path>`.
if (existsSync(join(CONTENT, 'side'))) for (const f of readdirSync(join(CONTENT, 'side')).filter((x) => x.endsWith('.json'))) {
  const walk = (o: any, path: string): void => {
    if (Array.isArray(o)) { o.forEach((v, i) => walk(v, `${path}[${i}]`)); return; } if (!o || typeof o !== 'object') return;
    for (const [k, v] of Object.entries(o)) {
      const pair = (x: any, ref: string) => { if (Array.isArray(x) && x.length >= 2 && typeof x[0] === 'string' && typeof x[1] === 'string' && /^(npc|char)\./.test(x[0])) add(x[0], undefined, x[1], ref); };
      if (k === 'lines' && v && typeof v === 'object' && !Array.isArray(v)) for (const [kk, x] of Object.entries(v)) pair(x, `side/${f}${path}.${kk}`);
      else if ((k === 'overheard' || k === 'barks') && Array.isArray(v)) v.forEach((x, i) => pair(x, `side/${f}${path}.${k}[${i}]`));
      // street events key their shouts by moment: barks: { start: [speaker, text], caught: ... }
      else if (k === 'barks' && v && typeof v === 'object') for (const [kk, x] of Object.entries(v)) pair(x, `side/${f}${path}.barks.${kk}`);
      else walk(v, `${path}.${k}`);
    }
  };
  walk(JSON.parse(readFileSync(join(CONTENT, 'side', f), 'utf8')), '');
}
// Fail and retry lines (content/fails.json: own, pools, street): anything with a speaker and a text.
{ const ff = join(CONTENT, 'fails.json'); if (existsSync(ff)) { const walk = (o: any, path: string): void => {
  if (!o || typeof o !== 'object') return; if (typeof o.speaker === 'string' && typeof o.text === 'string') { if (o.voiced !== false) add(o.speaker, o.emotion, o.text, `fails:${path}`); return; }
  for (const [k, v] of Object.entries(o)) walk(v, path ? `${path}.${k}` : k); };
  const d = JSON.parse(readFileSync(ff, 'utf8')); for (const k of ['own', 'pools', 'street']) walk(d[k], k); } }
// Blocked streets (content/boundaries.json barks: the film crew, a barricade cop, a block party...): pools like content/barks/.
{ const bf = join(CONTENT, 'boundaries.json'); if (existsSync(bf)) for (const [pool, ls] of Object.entries(JSON.parse(readFileSync(bf, 'utf8')).barks ?? {})) if (Array.isArray(ls)) for (const l of ls) if (l?.text) add(`npc.${pool.replace(/^barks\./, '')}`, l.emotion, l.text, `boundaries:${pool}`); }
// Landlords (content/luxury.json landlordLines): gameplay's 'landlord' bark carries the speaker's description, which is
// the key. A title in it (Mrs./Mr./landlady) casts the voice, as for shop keepers.
{ const lf = join(CONTENT, 'luxury.json'); if (existsSync(lf)) for (const [home, l] of Object.entries(JSON.parse(readFileSync(lf, 'utf8')).landlordLines ?? {}) as [string, { speaker?: string; lines?: Record<string, string> }][]) {
  if (!l.speaker) continue; const pron = /\b(Mrs|Miss|Ms)\.?\s|landlady/i.test(l.speaker) ? 'she' : /\bMr\.?\s/.test(l.speaker) ? 'he' : null; if (pron && !cast.has(l.speaker)) cast.set(l.speaker, { pron });
  for (const [k, t] of Object.entries(l.lines ?? {})) add(l.speaker, undefined, t, `landlord:${home}.${k}`);
} }
// Hollis's postcards (voice-over in his voice, warm: an old cook remembering).
{ const pf = join(CONTENT, 'collectibles', 'hollis_postcards.json'); if (existsSync(pf)) for (const c of JSON.parse(readFileSync(pf, 'utf8')).spots ?? []) if (c.line && c.speaker) add(c.speaker, 'warm', c.line, c.id); }
// Route call-outs (src/audio/dialogue/routeCalls.ts): per speaker, each template's text around its slot and every
// street/avenue name as the UI words it; the runtime joins them. The whole templated lines are never rendered.
{
  const rf = join(CONTENT, 'barks', 'route_calls.json'), sf = 'public/data/streets.json';
  if (existsSync(rf)) {
    const rc = JSON.parse(readFileSync(rf, 'utf8')); const lines: CallLine[] = rc.lines ?? []; const table: Record<string, string> = rc.voiceByPassenger ?? {};
    const names = existsSync(sf) ? [...new Set([...readFileSync(sf, 'utf8').matchAll(/"n":"([^"]+)"/g)].map((m) => m[1]).filter(Boolean))] : [];
    const slots = { street: [...new Set(names.filter((n) => !/Avenue|Broadway/.test(n)).map(slotName))], avenue: [...new Set(names.filter((n) => /Avenue|Broadway/.test(n)).map(slotName))] };
    for (const ctx of new Set(lines.map((l) => l.context))) for (const spk of speakersFor(ctx, table)) {
      for (const l of lines.filter((x) => x.context === ctx)) {
        const sp = splitCall(l.text);
        if (!sp) { if (!/[{}]/.test(l.text)) add(spk, l.emotion, l.text, `route.${ctx}`); continue; } // untemplated lines whole
        for (const part of sp.parts) if (part) add(spk, l.emotion, part, `route.${ctx}.part`);
      }
      const em = slotEmotion(ctx, lines); for (const n of [...slots.street, ...slots.avenue]) add(spk, em, n, `route.${ctx}.slot`);
    }
  }
}
// The one line of a small wonder (whoever answers the pay phone: a man or a woman, the game knows which).
if (existsSync(join(CONTENT, 'wonders.json'))) for (const w of JSON.parse(readFileSync(join(CONTENT, 'wonders.json'), 'utf8')).wonders ?? []) if (w.id === 'wonder.pay_phone') for (const l of w.lines ?? []) for (const [s, pron] of [['man', 'he'], ['woman', 'she']] as const) { cast.set(`npc.phone_${s}`, { pron }); add(`npc.phone_${s}`, 'flat', l, `wonders.${w.id}`); }
// The march's chants (world/march.ts): one caller each, and eight people who answer.
if (existsSync(join(CONTENT, 'chants.json'))) for (const c of JSON.parse(readFileSync(join(CONTENT, 'chants.json'), 'utf8')).chants ?? []) {
  const s = chantCaller(c.id); cast.set(s, { age: c.caller?.age === 'older' ? 66 : 42, pron: c.caller?.voice === 'male' ? 'he' : 'she' }); add(s, 'shouting', c.call, `chants.${c.id}`);
  for (let i = 0; i < MARCH_VOICES; i++) { const v = chantVoice(i); cast.set(v, { age: [40, 55, 34, 62, 48, 70, 38, 52][i], pron: i % 3 === 1 ? 'he' : 'she' }); add(v, 'shouting', c.answer, `chants.${c.id}`); }
}
// Whoever walks with the player, going the wrong way or hitting people; and what is said as a plate is set down (one person per counter).
if (existsSync(join(CONTENT, 'companions.json'))) for (const [k, c] of Object.entries(JSON.parse(readFileSync(join(CONTENT, 'companions.json'), 'utf8')).lines ?? {}) as [string, any][]) for (const kind of ['wrong', 'hit']) for (const l of c[kind] ?? []) add(c.speaker, l.emotion, l.text, `companions.${k}/${l.id}`);
if (existsSync(join(CONTENT, 'food.json'))) for (const d of JSON.parse(readFileSync(join(CONTENT, 'food.json'), 'utf8')).serves?.dishes ?? []) { const s = `npc.serves.${String(d.room).replace(/^interior\./, '')}`; cast.set(s, { age: +(/(\d)0s/.exec(d.speaker)?.[1] ?? 4) * 10 + 5, pron: /waiter/.test(d.speaker) ? 'he' : 'she' }); for (const l of d.lines) add(s, 'warm', l, `food.${d.dish}`); }
// Police dispatch fragments (src/audio/dialogue/dispatchText.ts): Central in two registers, the radio cars in one.
{
  const streets = existsSync('public/data/streets.json') ? [...new Set((JSON.parse(readFileSync('public/data/streets.json', 'utf8')) as { n: string }[]).map((x) => x.n))] : [];
  const pf = join(CONTENT, 'police', 'precincts.json'); const precincts = existsSync(pf) ? (JSON.parse(readFileSync(pf, 'utf8')).precincts ?? []).map((x: { name: string }) => x.name) : [];
  const templates: string[] = [];
  const slots: string[] = [];
  for (const f of ['police_radio', 'cop_killed']) {
    const bf = join(CONTENT, 'barks', `${f}.json`); if (!existsSync(bf)) continue;
    const d = JSON.parse(readFileSync(bf, 'utf8'));
    for (const l of d.lines ?? []) if (f === 'police_radio' || l.context === 'radio') templates.push(l.text);
    // Narrative's slot vocabularies (audio.slots): lists are rendered as-is; prose descriptions are covered by the map/number vocab.
    for (const v of Object.values(d.audio?.slots ?? {})) if (Array.isArray(v)) slots.push(...(v as string[]));
  }
  const vocab = dispatchVocab({ streets, precincts, templates, slots });
  // Bank packing (voice-reload-check: a call's fragments spanned ~2 of a speaker's 5 banks): what the call templates say
  // themselves first, then one-word fills (numbers, the phonetic alphabet), then the rest (streets, precincts).
  { const tf = templateFragments(templates); for (const f of [...tf, ...tf.flatMap((x) => x.split(' '))]) if (f && f !== ',') DISPATCH_RANK.set(f, 0); }
  // Four registers: Central calm/urgent, the cars calm/urgent (urgent also serves 'breathless' foot pursuits).
  for (const v of vocab) for (const [sp, em] of [['dispatch.central', 'flat'], ['dispatch.central', 'urgent'], ['dispatch.car', 'flat'], ['dispatch.car', 'urgent']]) add(sp, em, v, 'dispatch');
  // The sergeant (narrative's `voice: sergeant`, older and slower) only says his own lines: render just their fragments and words.
  const pr = join(CONTENT, 'barks', 'police_radio.json');
  if (existsSync(pr)) { const sg = (JSON.parse(readFileSync(pr, 'utf8')).lines ?? []).filter((l: { voice?: string }) => l.voice === 'sergeant').map((l: { text: string }) => l.text); const frags = templateFragments(sg); for (const f of new Set([...frags, ...frags.flatMap((x) => x.split(' '))])) if (f && f !== ',') add('dispatch.sergeant', 'flat', f, 'dispatch'); }
  console.log(`dispatch vocabulary: ${vocab.length} fragments x 4 voice registers`);
}
if (existsSync(join(CONTENT, 'radio.json'))) {
  for (const s of JSON.parse(readFileSync(join(CONTENT, 'radio.json'), 'utf8')).stations ?? []) (s.patter ?? []).forEach((p: { text: string }, i: number) => add(`dj.${s.id}`, 'radio', p.text, `${s.id}.p${i}`));
}

// ------------------------------------------------------------------ language runs
// Spanish and Greek greetings in the lines (¡Hola!, ¡Cuidado!, cariño, Kaliméra...) are read natively: the line is cut into
// runs and foreign runs use eSpeak's Spanish voice (same variant, pitch and rate). Greek written in Latin letters reads
// closest with the Spanish letter rules (ka-li-MÉ-ra). Names stay English unless listed (János is Hungarian: left alone).
const ES_WORDS = new Set(['hola', 'oye', 'mijo', 'mija', 'gracias', 'vamos', 'vámonos', 'mira', 'cuidado', 'despacio', 'ay', 'dios', 'mío', 'señor', 'señora', 'doña', 'don', 'bueno', 'buenos', 'buenas', 'días', 'noches', 'tardes', 'claro', 'cariño', 'oops', 'inés', 'kaliméra', 'kalimera', 'yiasou', 'yasou', 'opa', 'efharisto']);
export function langRuns(text: string): { lang: 'en' | 'es'; text: string }[] {
  const out: { lang: 'en' | 'es'; text: string }[] = [];
  // Inside ¡...! / ¿...? everything is Spanish; elsewhere word by word.
  for (const tok of text.split(/(\s+)/)) {
    const w = tok.toLowerCase().replace(/[^a-zñáéíóúü]/g, '');
    const inBang = out.length && out[out.length - 1].lang === 'es' && /^[¡¿]/.test(out[out.length - 1].text.trim()) && !/[!?]$/.test(out[out.length - 1].text.trim());
    const es = /^\s+$/.test(tok) ? (out.length ? out[out.length - 1].lang === 'es' : false) : (/[¡¿ñáéíóúü]/i.test(tok) && w !== 'jános') || ES_WORDS.has(w) || !!inBang;
    const lang = es ? 'es' : 'en';
    if (out.length && out[out.length - 1].lang === lang) out[out.length - 1].text += tok; else out.push({ lang, text: tok });
  }
  return out.map((r) => ({ lang: r.lang, text: r.text })).filter((r) => r.text.trim());
}

// English words eSpeak stresses wrong, respelled for the English voice only (checked against its IPA, tools/audio/voices.ts
// has no ear): Kastoria is stressed the Greek way, on the last syllable (narrative: kas-to-RYAH; eSpeak reads
// "Kastoryá" as k-ae-s-t-aw-r-ih-'AA).
const RESPELL: [RegExp, string][] = [[/\bPonce\b/g, 'Ponsay'], [/\bKastoria\b/g, 'Kastoryá']];
const respell = (t: string) => RESPELL.reduce((a, [re, to]) => a.replace(re, to), t);

/**
 * The film inside the film (dlg.side_screening, narrative e485ab91): the actors on the Velvet Moon's screen in
 * 'Pier Seventeen' (1949) sound like 1949 optical film sound in a 450-seat house: band-limited to ~300-3,400 Hz
 * (two biquads each side), a light hiss ~36 dB under the speech, and the house's early reflections plus a short tail.
 */
const FILM_1949 = new Set(['char.harold_cho', 'char.pier17_detective']);
function film1949(x: Float32Array, sr: number, seed: string): Float32Array {
  const bq = (type: 'hp' | 'lp', f: number) => { const w = 2 * Math.PI * f / sr, c = Math.cos(w), a = Math.sin(w) / (2 * 0.707); const b0 = type === 'lp' ? (1 - c) / 2 : (1 + c) / 2, b1 = type === 'lp' ? 1 - c : -(1 + c); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; const a0 = 1 + a; return (v: number) => { const o = (b0 * v + b1 * x1 + b0 * x2 - (-2 * c) * y1 - (1 - a) * y2) / a0; x2 = x1; x1 = v; y2 = y1; y1 = o; return o; }; };
  const tail = Math.round(sr * 0.9), n = x.length + tail, y = new Float32Array(n); const f = [bq('hp', 300), bq('hp', 300), bq('lp', 3400), bq('lp', 3400)];
  for (let i = 0; i < n; i++) { let v = i < x.length ? x[i] : 0; for (const q of f) v = q(v); y[i] = v; }
  let e = 0; for (const v of y) e += v * v; const rms = Math.sqrt(e / Math.max(1, x.length));
  let h = 0; for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619) >>> 0; const rnd = () => ((h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0) / 4294967296) * 2 - 1;
  const hissLp = bq('lp', 6000), hissHp = bq('hp', 2000); const out = new Float32Array(n);
  const taps: [number, number][] = [[0.031, 0.32], [0.047, 0.26], [0.069, 0.2], [0.093, 0.15], [0.121, 0.11]];
  // Late field: four damped feedback combs (Schroeder), RT60 0.9 s, ~12 dB under the direct sound, after 140 ms.
  const rt = 0.9, pre = Math.round(0.14 * sr), combs = [0.0297, 0.0371, 0.0411, 0.0437].map((d) => { const L = Math.round(d * sr); return { L, buf: new Float32Array(L), i: 0, g: 10 ** (-3 * d / rt), lp: 0 }; });
  for (let i = 0; i < n; i++) {
    let v = y[i]; for (const [d, g] of taps) { const k = i - Math.round(d * sr); if (k >= 0) v += g * y[k]; }
    const inp = i >= pre ? y[i - pre] : 0; let late = 0;
    for (const c of combs) { const o = c.buf[c.i]; c.lp = o * 0.6 + c.lp * 0.4; c.buf[c.i] = inp + c.lp * c.g; c.i = (c.i + 1) % c.L; late += o; }
    out[i] = v + late * 0.06 + hissHp(hissLp(rnd())) * rms * 0.016;
  }
  return out;
}

// ------------------------------------------------------------------ render
const EMO: Record<string, [number, number, string]> = { neutral: [0, 0, 'medium'], whisper: [-12, 0, 'soft'], // rate %, pitch %, volume
  flat: [0, -4, 'medium'], wry: [-3, 2, 'medium'], warm: [-5, 3, 'medium'], dry: [0, -3, 'medium'], inner: [-10, -4, 'soft'], low: [-10, -10, 'soft'],
  cold: [-5, -8, 'medium'], tired: [-15, -10, 'soft'], friendly: [5, 8, 'medium'], annoyed: [8, 5, 'loud'], weary: [-12, -8, 'soft'], quiet: [-8, -5, 'soft'],
  angry: [12, 12, 'loud'], brisk: [15, 2, 'medium'], proud: [0, 5, 'loud'], worried: [8, 10, 'medium'], gruff: [-5, -12, 'loud'], formal: [-5, 0, 'medium'],
  smug: [-5, 3, 'medium'], cocky: [8, 6, 'loud'], cool: [-5, -4, 'medium'], urgent: [20, 10, 'loud'], easy: [-5, 0, 'medium'], charming: [0, 6, 'medium'],
  alarmed: [15, 15, 'loud'], crisp: [10, 2, 'medium'], soft: [-10, -2, 'soft'], serious: [-5, -6, 'medium'], grave: [-12, -10, 'medium'], startled: [15, 15, 'loud'],
  alert: [10, 5, 'medium'], panicked: [25, 20, 'loud'], sad: [-15, -8, 'soft'], cheerful: [10, 12, 'medium'], impatient: [15, 6, 'loud'], radio: [5, 4, 'loud'],
};
/** Narrative's finer emotions, each rendered as the closest delivery above (they used to come out neutral). */
const EMO_LIKE: Record<string, string> = Object.fromEntries(Object.entries({
  sad: 'wistful ashamed bitter hollow broken breaking grieving weeping stricken rueful nostalgic lost deflating resigned moved hurt miserable gloomy despairing lonely',
  worried: 'shaken nervous uneasy strained jittery frightened doubtful uncertain wary suspicious awkward stuck sweating aghast awed pleading apologetic caught unsure puzzled tense',
  panicked: 'desperate frantic shrieking scared',
  urgent: 'breathless rapid fast warning excited winded hurried busy',
  soft: 'gentle kind softer softening tender careful relenting fond grateful humble patient serene muffled weak hopeful',
  quiet: 'conspiratorial confiding sly cagey evasive',
  warm: 'pleased relieved glowing charmed wise grinning teaching',
  cheerful: 'delighted bright laughing giddy happy joking triumphant booming expansive applauding interested elated',
  friendly: 'chatty breezy helpful polite teasing curious tipsy funny amused innocent sunburned',
  dry: 'deadpan steady calm noticing practical considering probing certain unconvincing grudging deflecting fair sheepish forced sarcastic cynical mocking shrewd slick focused',
  serious: 'firm honest earnest decided decisive deciding determined slow direct intense brave dawning',
  cold: 'cutting contempt hard disgusted imperious grim contemptuous haughty dismissive menacing stern',
  crisp: 'precise blunt sharp',
  formal: 'courtly stiff',
  charming: 'smooth',
  annoyed: 'sour indignant scolding fed_up exasperated complaining grumbling grumpy defensive stubborn aggrieved impressed incredulous irritated defiant pushy',
  angry: 'outraged furious loud shouting bullhorn offscreen provoking',
  startled: 'surprised stunned shocked',
  weary: 'exhausted drunk groggy pained groaning bored',
  gruff: 'rasping',
  proud: 'satisfied calling patter'
}).flatMap(([k, v]) => v.split(' ').map((w) => [w.replace('_', ' '), k])));
const emoOf = (e: string) => (EMO[e] ? e : EMO_LIKE[e] ?? 'neutral');
/**
 * A whisper in the speaker's own mouth: 18-pole linear prediction per 25 ms frame, the voiced excitation replaced by
 * noise of the same energy (the formants, timing and words stay, the pitch goes), tilted up as breath is.
 */
function whisperize(x: Float32Array, sr: number, seed: string): Float32Array {
  const P = Math.round(sr / 1000) + 2, N = Math.round(sr * 0.025), H = N >> 1, y = new Float32Array(x.length + N), win = Float32Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * (i + 0.5) / N));
  let h = 2166136261; for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; const rnd = () => ((h ^= h << 13, h ^= h >>> 17, h ^= h << 5, h >>> 0) / 4294967296) * 2 - 1;
  let p1 = 0; const pre = x.map((v) => { const o = v - 0.9 * p1; p1 = v; return o; });
  const f = new Float64Array(N), R = new Float64Array(P + 1), out = new Float64Array(N);
  for (let o = 0; o < x.length; o += H) {
    let e0 = 0; for (let i = 0; i < N; i++) { f[i] = (pre[o + i] ?? 0) * win[i]; e0 += f[i] * f[i]; } if (e0 < 1e-7) continue;
    for (let k = 0; k <= P; k++) { let a = 0; for (let i = k; i < N; i++) a += f[i] * f[i - k]; R[k] = a; } R[0] *= 1.0001;
    const a = new Float64Array(P + 1); a[0] = 1; let E = R[0]; for (let i = 1; i <= P; i++) { let k = R[i]; for (let j = 1; j < i; j++) k += a[j] * R[i - j]; k = -k / E; const b = a.slice(); for (let j = 1; j < i; j++) a[j] = b[j] + k * b[i - j]; a[i] = k; E *= 1 - k * k; }
    let e1 = 0; for (let i = 0; i < N; i++) { let v = rnd() * win[i]; for (let j = 1; j <= P; j++) if (i >= j) v -= a[j] * out[i - j]; out[i] = v; e1 += v * v; }
    const g = Math.sqrt(e0 / Math.max(e1, 1e-12)); for (let i = 0; i < N; i++) y[o + i] += out[i] * g * win[i];
  }
  let d = 0; for (let i = 0; i < y.length; i++) { d = y[i] + 0.35 * d; y[i] = d; } // a third of the de-emphasis: whispers are bright
  return y.subarray(0, x.length) as Float32Array;
}
const WHISPER = (e: string) => e === 'whisper';
function run(cmd: string, a: string[]): Promise<void> {
  return new Promise((res, rej) => { const p = spawn(cmd, a, { stdio: ['ignore', 'ignore', 'pipe'] }); let e = ''; p.stderr.on('data', (d) => (e += d)); p.on('close', (c) => (c === 0 ? res() : rej(new Error(`${cmd} ${c}: ${e.slice(0, 300)}`)))); });
}
/** 32-bit float, mono: what the masters pass between steps, so nothing is rounded twice. */
function writeWavF(path: string, x: Float32Array, sr: number) { const b = Buffer.alloc(44 + x.length * 4); b.write('RIFF', 0); b.writeUInt32LE(36 + x.length * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(3, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(32, 34); b.write('data', 36); b.writeUInt32LE(x.length * 4, 40); for (let i = 0; i < x.length; i++) b.writeFloatLE(x[i], 44 + i * 4); writeFileSync(path, b); }
function writeWav(path: string, x: Float32Array, sr: number) {
  const b = Buffer.alloc(44 + x.length * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + x.length * 2, 4); b.write('WAVE', 8); b.write('fmt ', 12); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(x.length * 2, 40);
  for (let i = 0; i < x.length; i++) b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(x[i] * 32767))), 44 + i * 2); writeFileSync(path, b);
}

// --list: every line the content speaks, and which of them this set's last render doesn't have (nothing is rendered).
if (args.includes('--list')) {
  const have = existsSync(join(OUT, 'manifest.json')) ? JSON.parse(readFileSync(join(OUT, 'manifest.json'), 'utf8')).files : {}; const miss = [...jobs.values()].filter((j) => !have[j.key]);
  const g = new Map<string, number>(); for (const j of miss) { const k = j.refs[0].replace(/[/:.[].*$/, (m) => (/^(barks|route|dlg|side)/.test(j.refs[0]) ? m.replace(/[/:[].*$/, '') : '')); g.set(k, (g.get(k) ?? 0) + 1); }
  console.log(`${ENGINE}: ${jobs.size} lines in the content, ${miss.length} not rendered yet`); for (const [k, n] of [...g].sort()) console.log(`  ${String(n).padStart(4)}  ${k}`); process.exit(0);
}
const manifestPath = join(OUT, 'manifest.json'), cacheIndex = join(CACHE, 'index.json');
let old: { files: Record<string, any> } = { files: {} };
try { if (existsSync(cacheIndex)) old = JSON.parse(readFileSync(cacheIndex, 'utf8')); } catch { /* cold cache */ }
let failed = 0;
const files: Record<string, { dur: number; speaker: string; emotion: string; voice: string; bank?: string; off?: number }> = {};
let done = 0, skipped = 0; const t0 = Date.now();
async function render(j: Job) {
  try { if (ENGINE === 'kokoro') await renderKokoro(j); else await renderOne(j); } catch (e) { failed++; if (!SOFT) throw e; console.warn(`[audio:voices] ${j.key} (${j.speaker}) failed: ${String(e).slice(0, 200)}`); }
}
/**
 * Mouth timing for the faces (characters 2): when each sound begins, from eSpeak's own phoneme events, in the clip's own time; the 15 visemes and their
 * weights are the faces' own (tools/faces/lips.mjs). Scene and mission lines only: { "<voiceKey>": [[t, "viseme", weight], ...] }.
 */
const onFilm = (j: Job) => j.refs.some((r) => /^dlg\.(?!amb_)|\/witness\./.test(r));
const castFor = (j: Job) => (j.ageTag || (j.role && j.sex) ? castTagged(j) : j.role === 'b' ? castOfB(j) : j.role === 'a' ? castOfLine(j.speaker, `${j.speaker}#a`, j.sex) : castOfLine(j.speaker, j.text, j.sex));
type Said = { x: Float32Array; sounds: [string, number][] };
function speak(j: Job): Said {
  const c = castFor(j), said = spoken(j.text), runs = langRuns(said), mixed = runs.some((r) => r.lang === 'es'), [rate, pitch] = EMO[emoOf(j.emotion)], parts: Int16Array[] = [], sounds: [string, number][] = []; let n = 0;
  for (const r of mixed ? runs : [{ lang: 'en' as const, text: said }]) {
    espeak.set_voice(`${r.lang === 'es' ? 'es' : 'en-us'}+${c.variant}`); espeak.set_rate(Math.round(c.speed * (1 + rate / 100))); espeak.set_pitch(Math.max(0, Math.min(99, Math.round(c.pitch * (1 + pitch / 100))))); const from = n / SR_TTS;
    espeak.synthesize(r.lang === 'en' ? respell(r.text) : r.text, (d: Int16Array, ev?: { type: string; audio_position: number; id?: unknown }[]) => { if (d) { parts.push(d); n += d.length; } for (const e of ev ?? []) if (e.type === 'phoneme') sounds.push([String(e.id ?? ''), from + e.audio_position / 1000]); return 0; });
  }
  const x = new Float32Array(n); let o = 0; for (const p of parts) { for (let i = 0; i < p.length; i++) x[o + i] = p[i] / 32768; o += p.length; } return { x, sounds };
}
/** Where the clip begins and ends in what eSpeak said: silence off, 40 ms left. */
const trimOf = (x: Float32Array): [number, number] => { let a = 0, b = x.length - 1; while (a < b && Math.abs(x[a]) < 0.004) a++; while (b > a && Math.abs(x[b]) < 0.004) b--; const pad = Math.round(SR_TTS * 0.04); return [Math.max(0, a - pad), Math.min(x.length, b + pad)]; };
function lipsOf(j: Job): [number, string, number][] {
  const { x, sounds } = speak(j), [a, b] = trimOf(x), shift = (beatOf(j)?.[0] ?? 0) - a / SR_TTS, end = b / SR_TTS, sym: string[] = [], dur: number[] = [];
  if (!sounds.length) return []; const lead = sounds[0][1]; if (lead > 0) { sym.push(' '); dur.push(lead); }
  sounds.forEach(([id, t], i) => { const d = Math.max(0, Math.min(end, sounds[i + 1]?.[1] ?? end) - t), cs = [...id.replace(/[^\p{L}ˈˌː]/gu, '')], loud = cs.filter((c) => !/[ˈˌː]/.test(c)); if (!loud.length) { sym.push(' '); dur.push(d); return; } for (const c of cs) { sym.push(c); dur.push(/[ˈˌː]/.test(c) ? 0 : loud.length === 1 ? d : c === loud[0] ? d * 0.6 : (d * 0.4) / (loud.length - 1)); } });
  return mouth(sym, dur, shift, end + shift);
}
/** The faces' keys in the clip's own time, shut at its end. */
function mouth(sym: string[], dur: number[], shift: number, end: number): [number, string, number][] {
  const out = (toVisemes(sym, dur).keys as [number, string, number][]).map(([t, v, w]) => [+Math.max(0, t + shift).toFixed(3), v, w] as [number, string, number]).filter((k, i, l) => i === l.length - 1 || l[i + 1][0] > k[0]);
while (out.length && out[out.length - 1][0] > end - 0.06) out.pop(); // (what the model held on to after the last sound was trimmed off)
  if (!out.length || out[out.length - 1][1] !== 'sil') out.push([+Math.max(0, end - 0.04).toFixed(3), 'sil', 1]); return out;
}
const withBeat = (x: Float32Array, sr: number, [a, b]: [number, number]) => { const n = Math.round(a * sr), y = new Float32Array(n + x.length + Math.round(b * sr)); y.set(x, n); return y; };
async function renderOne(j: Job) {
  const flac = join(CACHE, `${j.key}.flac`); const c = castFor(j); const film = FILM_1949.has(aliases[j.speaker] ?? j.speaker);
  const said = spoken(j.text), beat = beatOf(j), runs = langRuns(said), mixed = runs.some((r) => r.lang === 'es');
  const voiceStr = `wasm en-us+${c.variant} p${c.pitch} s${c.speed}${mixed ? ' +es runs' : ''}${film ? ' +film1949' : ''}${RESPELL.some(([re]) => re.test(j.text)) ? ' +respell1' : ''}${EMO[j.emotion] && !WHISPER(j.emotion) && j.emotion !== 'neutral' || emoOf(j.emotion) === 'neutral' ? '' : ` ~${emoOf(j.emotion)}`}${said !== j.text ? ' +dir' : ''}${beat ? ` beat${beat}` : ''}`;
  if (old.files[j.key]?.voice === voiceStr && existsSync(flac)) { files[j.key] = { dur: old.files[j.key].dur, speaker: j.speaker, emotion: j.emotion, voice: voiceStr }; skipped++; return; }
  const [, , vol] = EMO[emoOf(j.emotion)];
  const tmp2 = join(tmpdir(), `t74v-${j.key}-n.wav`);
  // Emotion as rate/pitch offsets (synthesis is synchronous; ffmpeg encodes run in parallel below).
  const { x } = speak(j);
  const sr = SR_TTS;
  // Trim leading/trailing silence, gentle high-pass, and normalise every line to the same loudness.
  let y: Float32Array = x.slice(...trimOf(x));
  let hp = 0, prev = 0; const k = Math.exp(-2 * Math.PI * 90 / sr); for (let i = 0; i < y.length; i++) { const v = y[i]; hp = k * (hp + v - prev); prev = v; y[i] = hp; }
  if (WHISPER(j.emotion)) y = whisperize(y, sr, j.key);
  if (film) { const z = film1949(y, sr, j.key); y = z; }
  const m = measure(resampleTo48(y, sr), resampleTo48(y, sr), 48000); const g = isFinite(m.integrated) ? Math.pow(10, (TARGET_LUFS + (VOL_DB[vol] ?? 0) - m.integrated) / 20) : 1;
  let peak = 0; for (let i = 0; i < y.length; i++) { y[i] *= g; peak = Math.max(peak, Math.abs(y[i])); } if (peak > 0.9) for (let i = 0; i < y.length; i++) y[i] *= 0.9 / peak;
  if (beat) y = withBeat(y, sr, beat);
  writeWav(tmp2, y, sr);
  // The cache keeps each line lossless (FLAC, 16 kHz): banks are encoded once from it, never from an encoded line.
  await run(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', '-i', tmp2, '-ar', String(BANK_SR), '-c:a', 'flac', '-sample_fmt', 's16', '-map_metadata', '-1', flac]);
  rmSync(tmp2);
  files[j.key] = { dur: +(y.length / sr).toFixed(3), speaker: j.speaker, emotion: j.emotion, voice: voiceStr };
  if (++done % 50 === 0) console.log(`${done} rendered, ${skipped} unchanged (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
}
/** Linear-interpolation upsample, only for loudness measurement of speech. */
function resampleTo48(x: Float32Array, sr: number) { const n = Math.floor(x.length * 48000 / sr), y = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i * sr / 48000, k = Math.floor(t), f = t - k; y[i] = (x[k] ?? 0) * (1 - f) + (x[k + 1] ?? 0) * f; } return y; }

// ------------------------------------------------------------------ Kokoro (--engine kokoro)
type KVoice = { voice: string; speed: number; pitch: number; from: string };
const KCAST = JSON.parse(readFileSync('tools/audio/kokoro/cast.json', 'utf8'));
const KPACE: Record<string, number> = JSON.parse(readFileSync('tools/audio/kokoro/pace.json', 'utf8')).pace, KNAMES: Record<string, string> = JSON.parse(readFileSync('tools/audio/kokoro/lexicon_names.json', 'utf8')).words;
const namesIn = (t: string) => Object.entries(KNAMES).filter(([w]) => new RegExp(`(?<!\\p{L})${w}(?!\\p{L})`, 'iu').test(t));
const kh = (t: string) => { let x = 2166136261; for (let i = 0; i < t.length; i++) x = Math.imul(x ^ t.charCodeAt(i), 16777619) >>> 0; return x; };
// Frozen: the voice/pitch pairs kept out of the automatic pools. Taking it from cast.json would re-deal every other
// character and crowd line whenever a cast entry is added.
const kUsed = new Set(['am_michael|0', 'am_fenrir|-1', 'af_sarah|-1', 'am_puck|0', 'am_puck|-3']);
const K_MEN = [['am_michael', 1], ['am_fenrir', 1], ['am_puck', 1], ['am_michael', -2], ['am_fenrir', -2], ['am_puck', 2], ['am_michael', 2], ['am_fenrir', 2], ['am_puck', -2], ['am_michael', -1], ['am_puck', -1]].filter(([v, p]) => !kUsed.has(`${v}|${p}`)) as [string, number][];
const K_WOMEN = [['af_heart', 0], ['af_bella', 0], ['af_nicole', 0], ['af_kore', 0], ['af_aoede', 0], ['af_heart', -1], ['af_bella', 1], ['af_nicole', -1], ['af_kore', 1], ['af_aoede', -1]].filter(([v, p]) => !kUsed.has(`${v}|${p}`)) as [string, number][];
/** One fixed stock voice per named character (cast table, else pronouns and age); crowds and bark pools per line. */
function kokoroCast(j: Job): KVoice {
  const s = aliases[j.speaker] ?? j.speaker, c = KCAST.characters[s]; if (c) return { voice: c.voice, speed: c.speed, pitch: c.pitch, from: 'cast table' };
  const d = KCAST.dispatch[s]; if (d) return { voice: d.voice, speed: d.speed, pitch: d.pitch, from: 'dispatch' };
  if (j.ageTag || (j.role && j.sex)) { // tagged exchange lines: crowd table by sex and age, one fixed voice per part
    const sx = j.sex ?? (cast.get(s)?.pron === 'she' ? 'woman' : cast.get(s)?.pron === 'he' ? 'man' : (kh(`${s}#${j.role ?? 'a'}|s`) % 2 ? 'woman' : 'man')), list = sx === 'man' ? K_MEN : K_WOMEN;
    let idx = kh(`${s}#${j.role ?? 'a'}`) % list.length; if (j.role === 'b' && (j.aSex ?? sx) === sx && idx === kh(`${s}#a`) % list.length) idx = (idx + 1) % list.length;
    const [voice, pitch] = list[idx], age = j.ageTag ?? 'adult';
    return { voice, pitch: pitch + (age === 'older' ? -1 : age === 'young' ? 1 : 0), speed: age === 'older' ? 0.94 : age === 'young' ? 1.04 : 1, from: `tags (${sx}, ${age}, part ${j.role ?? '-'})` };
  }
  const info = cast.get(s), pron = info?.pron;
  if (!mixed.has(s) && (pron === 'he' || pron === 'she')) {
    const list = pron === 'he' ? K_MEN : K_WOMEN, [voice, pitch] = list[(kh(s) + (j.role === 'b' ? 1 + (kh(s + '#b') % (list.length - 1)) : 0)) % list.length], age = info?.age ?? 40;
    return { voice, pitch: pitch + (age >= 60 ? -1 : 0), speed: age >= 60 ? 0.94 : age <= 25 ? 1.04 : 1, from: `pronouns (${pron}), age ${info?.age ?? '?'}` };
  }
  // A named person whose pronouns the content does not give still has one voice, not a new one on every line.
  if (s.startsWith('char.')) { const list = kh(s + '|s') % 2 ? K_WOMEN : K_MEN, [voice, pitch] = list[kh(s) % list.length]; return { voice, pitch, speed: 1, from: 'fixed, pronouns not given in the content' }; }
  const seed = j.role ? `${s}#${j.role}` : j.text, sex = j.sex ?? (kh(seed + '|s') % 2 ? 'woman' : 'man'), list = sex === 'man' ? K_MEN : K_WOMEN;
  let idx = kh(j.role ? s : j.text) % list.length; if (j.role === 'b') { const aSex = j.sex ?? (kh(`${s}#a|s`) % 2 ? 'woman' : 'man'); if (aSex === sex) idx = (idx + 1 + (kh(s + '#b') % (list.length - 1))) % list.length; }
  const [voice, pitch] = list[idx];
  return { voice, pitch, speed: 1, from: `crowd, per line${j.sex ? ' (line hint)' : ''}` };
}
// --cast: who has which voice, named characters whose pronouns are unknown, and pairs who share a voice in one scene.
if (args.includes('--cast')) {
  const kok = ENGINE === 'kokoro', scenes = new Map<string, Set<string>>(), one = new Map<string, Set<string>>(), shown = new Map<string, string>();
  for (const j of jobs.values()) { if (!j.speaker.startsWith('char.')) continue; const s = aliases[j.speaker] ?? j.speaker;
    const k = kok ? kokoroCast(j) : null, e = kok ? null : castOfLine(j.speaker, j.text, j.sex);
    (one.get(s) ?? one.set(s, new Set()).get(s)!).add(k ? k.voice : e!.variant); shown.set(s, k ? `${k.voice} ${k.pitch} st x${k.speed}` : `${e!.variant} pitch ${e!.pitch} speed ${e!.speed}`);
    for (const r of j.refs) { const d = r.split('/')[0]; if (d.startsWith('dlg.')) (scenes.get(d) ?? scenes.set(d, new Set()).get(d)!).add(s); } }
  for (const [s, v] of [...shown].sort()) console.log(`${s.slice(5).padEnd(20)} ${String(cast.get(s)?.pron ?? 'UNKNOWN').padEnd(8)} age ${cast.get(s)?.age ?? '?'}  ${v}`);
  const pairs = new Map<string, string[]>();
  for (const [d, set] of scenes) { const l = [...set].sort(); l.forEach((a, i) => l.slice(i + 1).forEach((b) => { if ([...one.get(a)!].some((v) => one.get(b)!.has(v))) { const k = `${a.slice(5)} + ${b.slice(5)}`; (pairs.get(k) ?? pairs.set(k, []).get(k)!).push(d.slice(4)); } })); }
  const many = [...one].filter(([, v]) => v.size > 1).map(([s]) => s), unknown = [...shown.keys()].filter((s) => !cast.get(s)?.pron);
  console.log(`\n${shown.size} named characters, ${scenes.size} scenes. More than one voice: ${many.join(', ') || 'none'}. Pronouns unknown: ${unknown.join(', ') || 'none'}.`);
  console.log(`Pairs sharing a base voice in a scene: ${pairs.size}`); for (const [k, d] of [...pairs].sort((x, y) => y[1].length - x[1].length)) console.log(`  ${k}: ${d.length} (${d.join(', ')})`);
  process.exit(pairs.size || many.length ? 1 : 0);
}
/** --engine kokoro --lips: no sound is made, only the mouth timings of the scene lines that have none yet, from the same model exported with its lengths. */
const LIPS = ENGINE === 'kokoro' && args.includes('--lips'), LIPDIR = 'node_modules/.cache/t74-lips-kokoro';
const kSpeak = (j: Job) => { const c = kokoroCast(j), emo = KCAST.emotion[j.emotion] ?? { ...(KCAST.emotion[emoOf(j.emotion)] ?? {}), ...(KPACE[j.emotion] ? { speed: KPACE[j.emotion] } : {}) }; return { text: spoken(j.text), voice: c.voice as string, speed: +(c.speed * (emo.speed ?? 1)).toFixed(3) }; };
const kLipsOf = (j: Job) => join(LIPDIR, `${j.key}-${kh(JSON.stringify([kSpeak(j), namesIn(spoken(j.text)), readFileSync('tools/audio/kokoro/lexicon.json', 'utf8')])).toString(16)}.json`);
function kLips(j: Job): [number, string, number][] | null {
  const f = kLipsOf(j); if (!existsSync(f)) return null; const { sounds, seconds } = JSON.parse(readFileSync(f, 'utf8')) as { sounds: [string, number][]; seconds: number }, beat = beatOf(j)?.[0] ?? 0;
  return mouth(sounds.map(([c]) => c || ' '), sounds.map(([, t], i) => Math.max(0, (sounds[i + 1]?.[1] ?? seconds) - t)), beat, beat + seconds);
}
const KWORKER = 'tools/audio/kokoro/worker.mjs';
const kWorkers: { send: (job: object) => Promise<any> }[] = [];
if (ENGINE === 'kokoro') {
  if (!existsSync('tools/audio/kokoro/node_modules/kokoro-js')) bail('Kokoro tool not installed: cd tools/audio/kokoro && npm install');
  for (let w = 0; w < JOBS; w++) {
    const p = spawn(process.execPath, [KWORKER], { stdio: ['pipe', 'pipe', 'inherit'], env: { ...process.env, ...(LIPS || MASTERS ? { KOKORO_TIMED: '1' } : {}) } }); let buf = ''; const waiting = new Map<string, (v: any) => void>(); let ready!: () => void; const isReady = new Promise<void>((res) => (ready = res));
    p.on('exit', (code) => { if (code) bail(`a Kokoro worker stopped (${code}); on a new machine the model may still have been loading: start again, finished lines are kept`); });
    p.stdout.on('data', (d: Buffer) => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i); buf = buf.slice(i + 1); let m: any; try { m = JSON.parse(l); } catch { continue; } if (m.ready) ready(); else if (m.fatal) bail(m.fatal); else waiting.get(m.id)?.(m); } });
    kWorkers.push({ send: async (job: any) => { await isReady; return new Promise((res) => { waiting.set(job.id, res); p.stdin.write(JSON.stringify(job) + '\n'); }); } });
  }
}
let kNext = 0;
/** True-peak limiter: lookahead gain reduction so the line's true peak is <= ceil dBTP (checked by measure()). */
function tpLimit(x: Float32Array, sr: number, ceilDb = -1, tp = (v: Float32Array) => measure(resampleTo48(v, sr), resampleTo48(v, sr), 48000).truePeak): Float32Array {
  for (let it = 0; it < 6; it++) {
    if (tp(x) <= ceilDb) break;
    const c = 10 ** ((ceilDb - 0.5 - it * 0.5) / 20), la = Math.round(0.003 * sr), rel = Math.exp(-1 / (0.06 * sr)), need = new Float32Array(x.length);
    for (let i = 0; i < x.length; i++) need[i] = Math.min(1, c / Math.max(1e-9, Math.abs(x[i])));
    let env = 1; for (let i = 0; i < x.length; i++) { let g = 1; for (let k = i; k < Math.min(x.length, i + la); k++) if (need[k] < g) g = need[k]; env = g < env ? g : env + (g - env) * (1 - rel); x[i] *= env; }
  }
  return x;
}
/** True peak at the rate that ships: the 16 kHz/16-bit FLAC is re-read and limited there (-1.5 dBTP target; the check
 *  measures through ffmpeg's resampler, which finds inter-sample peaks the 24 kHz pass can't see). kokoro-check found
 *  -0.74 dBTP after the +2 dB loud-emotion level. Returns true if the file changed. */
async function peak16(flac: string): Promise<boolean> {
  const f = join(tmpdir(), `t74k-pk-${basename(flac)}.f32`); await run(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', '-i', flac, '-f', 'f32le', '-ac', '1', '-ar', String(BANK_SR), f]);
  const b = readFileSync(f); rmSync(f); const x = new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4).slice();
  const tp16 = (v: Float32Array) => 20 * Math.log10(truePeak(v) + 1e-12); // 4x sinc on the 16 kHz samples themselves
  if (tp16(x) <= -1.5) return false;
  const y = tpLimit(x, BANK_SR, -1.5, tp16), tmp = join(tmpdir(), `t74k-pk-${basename(flac)}.wav`); writeWav(tmp, y, BANK_SR);
  await run(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', '-i', tmp, '-c:a', 'flac', '-sample_fmt', 's16', '-map_metadata', '-1', flac]); rmSync(tmp); return true;
}
let peakFixed = 0;
const KLEX = readFileSync('tools/audio/kokoro/lexicon.json', 'utf8');
/** What a line is recorded with; the same words, voice and settings give the same recording. */
function kSay(j: Job) {
  const c = kokoroCast(j), emo = KCAST.emotion[j.emotion] ?? { ...(KCAST.emotion[emoOf(j.emotion)] ?? {}), ...(KPACE[j.emotion] ? { speed: KPACE[j.emotion] } : {}) }, said = spoken(j.text), beat = beatOf(j), names = namesIn(said), film = FILM_1949.has(aliases[j.speaker] ?? j.speaker);
  // Level per emotion as eSpeak has it (soft -3, loud +2: voice-level-check found tired +3 dB, panicked/gruff -2 dB vs
  // eSpeak), unless the Kokoro emotion table sets its own.
  const speed = +(c.speed * (emo.speed ?? 1)).toFixed(3), st = +(c.pitch + (emo.st ?? 0)).toFixed(2), db = emo.db ?? (VOL_DB[EMO[emoOf(j.emotion)][2]] ?? 0);
  const voiceStr = `kokoro ${c.voice} s${speed} p${st} g${db}${emo.dry ? ' dry' : ''}${film ? ' +film1949' : ''}${WHISPER(j.emotion) ? ' whisper1' : ''} lex${kh(KLEX).toString(16)} v1${names.length ? ` names${kh(JSON.stringify(names)).toString(16)}` : ''}${said !== j.text ? ' +dir' : ''}${beat ? ` beat${beat}` : ''}`;
  return { c, emo, said, beat, film, speed, st, db, voiceStr };
}
async function renderKokoro(j: Job) {
  const flac = join(CACHE, `${j.key}.flac`), { c, emo, said, beat, film, speed, st, db, voiceStr } = kSay(j);
  // Resumable: a sidecar next to each finished line records what it was rendered with (a killed run loses no work).
  const side = join(CACHE, `${j.key}.json`); const prev = old.files[j.key] ?? (existsSync(side) ? JSON.parse(readFileSync(side, 'utf8')) : null);
  if (prev?.voice === voiceStr && existsSync(flac)) {
    const sd = existsSync(side) ? JSON.parse(readFileSync(side, 'utf8')) : { ...prev }; if (!sd.tp16 && !MASTERS) { if (await peak16(flac)) peakFixed++; sd.tp16 = true; writeFileSync(side, JSON.stringify(sd)); }
    files[j.key] = { dur: prev.dur, speaker: j.speaker, emotion: j.emotion, voice: voiceStr, ...(emo.dry ? { dry: true } : {}) } as any; skipped++; return; }
  const raw = join(tmpdir(), `t74k-${j.key}.f32`); const w = kWorkers[kNext++ % kWorkers.length];
  const res = await w.send({ id: j.key, text: said, voice: c.voice, speed, out: raw }); if (!res.ok) throw new Error(`kokoro: ${res.error}`);
  const rb = readFileSync(raw); rmSync(raw); let y: Float32Array = new Float32Array(rb.buffer, rb.byteOffset, rb.byteLength / 4).slice(); let sr = res.sampleRate as number;
  if (st) { const a = join(tmpdir(), `t74k-${j.key}-a.wav`), b = join(tmpdir(), `t74k-${j.key}-b.f32`); (MASTERS ? writeWavF : writeWav)(a, y, sr); const k = 2 ** (st / 12);
    await run(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', '-i', a, '-af', `asetrate=${Math.round(sr * k)},aresample=${sr},atempo=${(1 / k).toFixed(5)}`, '-f', 'f32le', '-ac', '1', '-ar', String(sr), b]);
    const bb = readFileSync(b); y = new Float32Array(bb.buffer, bb.byteOffset, bb.byteLength / 4).slice(); rmSync(a); rmSync(b); }
  { let hp = 0, prev = 0; const k = Math.exp(-2 * Math.PI * 90 / sr); for (let i = 0; i < y.length; i++) { const v = y[i]; hp = k * (hp + v - prev); prev = v; y[i] = hp; } }
  if (WHISPER(j.emotion)) y = whisperize(y, sr, j.key);
  if (film) y = film1949(y, sr, j.key);
  const m = measure(resampleTo48(y, sr), resampleTo48(y, sr), 48000); const g = isFinite(m.integrated) ? 10 ** ((TARGET_LUFS + db - m.integrated) / 20) : 1; for (let i = 0; i < y.length; i++) y[i] *= g;
  y = tpLimit(y, sr, -1); if (beat) y = withBeat(y, sr, beat);
  if (MASTERS) {
    const tmp = join(tmpdir(), `t74m-${j.key}.wav`); writeWavF(tmp, y, sr); await run(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', '-i', tmp, '-c:a', 'flac', '-sample_fmt', 's32', '-bits_per_raw_sample', '24', '-map_metadata', '-1', flac]); rmSync(tmp);
    const up = resampleTo48(y, sr), q = measure(up, up, 48000), sounds = res.sounds as [string, number][], len = res.samples / res.sampleRate, b0 = beat?.[0] ?? 0; files[j.key] = { dur: +(y.length / sr).toFixed(3), speaker: j.speaker, emotion: j.emotion, voice: voiceStr } as any;
    writeFileSync(side, JSON.stringify({ ...files[j.key], lufs: +q.integrated.toFixed(1), peak: +q.truePeak.toFixed(1), mouth: mouth(sounds.map(([x]) => x || ' '), sounds.map(([, t], i) => Math.max(0, (sounds[i + 1]?.[1] ?? len) - t)), b0, b0 + len) }));
    if (++done % 50 === 0) console.log(`${done} rendered, ${skipped} unchanged (${((Date.now() - t0) / 1000).toFixed(0)} s)`); return;
  }
  const tmp = join(tmpdir(), `t74k-${j.key}.wav`); writeWav(tmp, y, sr);
  await run(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', '-i', tmp, '-ar', String(BANK_SR), '-c:a', 'flac', '-sample_fmt', 's16', '-map_metadata', '-1', flac]); rmSync(tmp);
  if (await peak16(flac)) peakFixed++;
  files[j.key] = { dur: +(y.length / sr).toFixed(3), speaker: j.speaker, emotion: j.emotion, voice: voiceStr, ...(emo.dry ? { dry: true } : {}) } as any; writeFileSync(side, JSON.stringify({ ...files[j.key], tp16: true }));
  kStats.n++; if (res.lexiconHits?.length) kStats.lex += 1;
  if (++done % 50 === 0) console.log(`${done} rendered, ${skipped} unchanged (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
}
const kStats = { n: 0, lex: 0 };
const KMODEL = `tools/audio/kokoro/node_modules/@huggingface/transformers/.cache/onnx-community/Kokoro-82M-v1.0-ONNX${MASTERS ? '-timestamped' : ''}/onnx/model.onnx`;
const KOKORO_ENGINE = ENGINE !== 'kokoro' ? '' : `Kokoro-82M v1.0 (hexgrad/Kokoro-82M, Apache-2.0 weights; model card: trained on permissive/non-copyrighted audio incl. synthetic audio from closed commercial TTS), ONNX onnx-community/Kokoro-82M-v1.0-ONNX${MASTERS ? '-timestamped' : ''} fp32 model.onnx sha256 ${existsSync(KMODEL) ? createHash('sha256').update(readFileSync(KMODEL)).digest('hex') : 'unknown'}, run by kokoro-js 1.2.1 (Apache-2.0); stock voice packs only (${[...new Set([...Object.values(KCAST.characters).map((c: any) => c.voice), ...K_MEN.map((v) => v[0]), ...K_WOMEN.map((v) => v[0]), ...Object.values(KCAST.dispatch).map((c: any) => c.voice)])].sort().join(', ')}), no cloning; lexicon tools/audio/kokoro/lexicon.json; rendered ${new Date().toISOString().slice(0, 10)}`;

if (LIPS) {
  mkdirSync(LIPDIR, { recursive: true }); const have = JSON.parse(readFileSync(join(OUT, 'manifest.json'), 'utf8')).files as Record<string, { dur: number }>, todo = [...jobs.values()].filter((j) => onFilm(j) && have[j.key] && !existsSync(kLipsOf(j))), n = todo.length; let k = 0, bad = 0, far = 0; const w0 = Date.now();
  await Promise.all(kWorkers.map(async (w) => { while (todo.length) { const j = todo.shift()!, r = await w.send({ id: j.key, ...kSpeak(j) }); if (!r.ok || !r.sounds) { bad++; console.warn(`${j.refs[0]}: ${r.error ?? 'no timings'}`); continue; } const seconds = r.samples / r.sampleRate, b = beatOf(j) ?? [0, 0]; if (Math.abs(seconds + b[0] + b[1] - have[j.key].dur) > 0.05) { far++; if (far < 6) console.warn(`${j.refs[0]}: ${seconds.toFixed(2)} s timed, ${have[j.key].dur} s recorded`); } writeFileSync(kLipsOf(j), JSON.stringify({ sounds: r.sounds, seconds })); if (++k % 100 === 0) console.log(`${k} of ${n} (${((Date.now() - w0) / 1000).toFixed(0)} s)`); } }));
  console.log(`${k} lines timed, ${bad} failed, ${far} whose length differs from the recording by more than 50 ms`); process.exit(bad || far ? 1 : 0);
}
// ------------------------------------------------------------------ banks
// One file per line was 14,000+ files in dist (Vercel's deploy limit is 15,000; and thousands of small requests on a
// phone). Lines are packed into banks: one Opus/WebM and one AAC file each, at most BANK_MAX seconds, plus an index
// (bank, offset, duration per line) in manifest.json. Families keep what plays together in the same bank: missions in
// order, the other scenes, bark pools in order, each dispatch register, the route callers, the rest. The runtime loads a
// bank on demand and slices lines out (src/audio/dialogue/voiceLibrary.ts). Each bank records the onset of its first
// line, so the runtime can measure each decoder's lead-in (AAC priming) and align offsets to it.
const dispatchRank = (j: Job) => DISPATCH_RANK.get(j.text) ?? (/\s/.test(j.text) ? 2 : 1);
const familyOf = (j: Job) => { const r = j.refs[0] ?? ''; if (j.speaker.startsWith('dispatch.')) return `dispatch.${j.speaker.split('.')[1]}`; if (r.startsWith('route')) return 'route'; if (r.startsWith('barks.')) return 'barks'; if (/^dlg\.m\d/.test(r)) return 'mission'; if (r.startsWith('dlg.')) return 'scenes'; return 'misc'; };
if (MASTERS) {
  const pack = await packer({ out: OUT, cache: CACHE, ffmpeg: FFMPEG, run, engine: KOKORO_ENGINE, targetLufs: TARGET_LUFS });
  const wanted = [...jobs.values()].filter((j) => !KEYS.length || KEYS.includes(j.key)), todo = KEYS.length ? wanted : wanted.filter((j) => !pack.has(j.key, kSay(j).voiceStr)), fam = (j: Job) => { const r = j.refs.find((x) => /^dlg\.m\d/.test(x)); return r ? /^dlg\.(m\d+)/.exec(r)![1] : familyOf(j); };
  const RANK = ['scenes', 'dispatch.central', 'dispatch.car', 'route', 'misc', 'barks'], rank = (f: string) => (/^m\d/.test(f) ? +f.slice(1) : 100 + RANK.indexOf(f)), order = (a: Job, b: Job) => (a.speaker.startsWith('dispatch.') ? a.emotion.localeCompare(b.emotion) || dispatchRank(a) - dispatchRank(b) : (a.refs[0] ?? '').localeCompare(b.refs[0] ?? '')) || a.key.localeCompare(b.key);
  const groups = new Map<string, Job[]>(); for (const j of todo) { const f = fam(j); (groups.get(f) ?? groups.set(f, []).get(f)!).push(j); } const plan = [...groups].sort((a, b) => rank(a[0]) - rank(b[0])).map(([id, js]) => ({ id, js: js.sort(order), next: 0 }));
  console.log(`${wanted.length} lines, ${wanted.length - todo.length} already packed at 24 kHz; to do: ${plan.map((g) => `${g.id} ${g.js.length}`).join(', ')}`);
  const queue = plan.flatMap((g) => g.js), over = new Set<string>(); let busy = Promise.resolve();
  const settle = async () => { for (const g of plan) for (;;) { // what is complete, in order, four minutes at a time
    let n = g.next, s = 0; while (n < g.js.length && over.has(g.js[n].key) && s < 240) s += files[g.js[n++].key]?.dur ?? 0; if (n === g.next || (s < 240 && n < g.js.length)) break;
    const part = g.js.slice(g.next, n).filter((j) => files[j.key]); g.next = n; if (part.length) await pack.add(g.id, part.map((j) => ({ key: j.key, film: onFilm(j) }))); if (n === g.js.length) console.log(`${g.id}: all ${n} lines packed (${((Date.now() - t0) / 60000).toFixed(0)} min)`); } };
  await Promise.all(Array.from({ length: JOBS }, async () => { while (queue.length) { const j = queue.shift()!; await render(j); over.add(j.key); if (!KEYS.length) await (busy = busy.then(settle)); } }));
  if (KEYS.length) { console.log(`${done} rendered, ${failed} failed`); process.exit(failed ? 1 : 0); }
  // The table: one row per line, in the script's order. Lines recorded on a machine that is gone keep their row.
  const dir = 'docs/audio', T = join(dir, 'voice_lines.csv'), cell = (v: unknown) => { const x = String(v ?? ''); return /[",\n]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x; }, rows = ['key,where,also,mission,speaker,emotion,seconds,lufs,true_peak_dbtp,voice,text'], was = new Map((existsSync(T) ? readFileSync(T, 'utf8').split('\n') : []).map((l) => [l.slice(0, 16), l])); let miss = 0;
  for (const j of jobs.values()) { const side = join(CACHE, `${j.key}.json`); if (!existsSync(side)) { if (was.has(j.key)) rows.push(was.get(j.key)!); else miss++; continue; } const f = JSON.parse(readFileSync(side, 'utf8')), m = /^dlg\.m(\d+)/.exec(j.refs.find((r) => /^dlg\.m\d/.test(r)) ?? '');
    rows.push([j.key, j.refs[0], j.refs.slice(1).join(' '), m ? `M${+m[1]}` : '', j.speaker, j.emotion, f.dur, f.lufs, f.peak, f.voice, j.text].map(cell).join(',')); }
  mkdirSync(dir, { recursive: true }); writeFileSync(T, rows.join('\n') + '\n'); const gone = failed ? 0 : pack.prune(new Set(jobs.keys())); console.log(`${rows.length - 1} lines (${done} new, ${failed} failed, ${miss} missing; ${gone} the script has dropped): ${T}`); process.exit(failed || miss ? 1 : 0);
}
const queue = [...jobs.values()].sort((a, b) => Number(/^dlg\.m\d/.test(b.refs[0] ?? "")) - Number(/^dlg\.m\d/.test(a.refs[0] ?? ""))); // missions first
await Promise.all(Array.from({ length: JOBS }, async () => { while (queue.length) await render(queue.shift()!); }));
const fnv = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619) >>> 0; return h.toString(16).padStart(8, '0'); };
function decodeF32(path: string): Promise<Float32Array> {
  return new Promise((res, rej) => { const p = spawn(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-i', path, '-f', 'f32le', '-ac', '1', '-ar', String(BANK_SR), '-'], { stdio: ['ignore', 'pipe', 'pipe'] }); const out: Buffer[] = []; let e = '';
    p.stdout.on('data', (d: Buffer) => out.push(d)); p.stderr.on('data', (d) => (e += d)); p.on('close', (c) => { if (c) return rej(new Error(e.slice(0, 200))); const b = Buffer.concat(out); res(new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4).slice()); }); });
}
const banksOld: Record<string, { onset: number; dur: number; offs: Record<string, [number, number]> }> = (() => { try { return JSON.parse(readFileSync(join(CACHE, 'banks.json'), 'utf8')); } catch { return {}; } })();
const banks: Record<string, { opus: string; aac: string; dur: number; onset: number; lines: number; bytesOpus: number; bytesAac: number }> = {};
const bankCache: typeof banksOld = {};
{
  // The published package (tools/audio/voice-pack.ts) stays as it is: its banks are kept, lines the script has dropped included, and what is new goes into
  // banks of its own, so a later package is small.
  const PACK = `tools/audio/voice-pack/${ENGINE}.json`, base: string[] = existsSync(PACK) && !args.includes('--repack') ? JSON.parse(readFileSync(PACK, 'utf8')).banks : [], held = new Set<string>(); let kept = 0;
  for (const name of base) { const meta = banksOld[name], webm = join(OUT, `${name}.webm`), m4a = join(OUT, `${name}.m4a`); if (!meta || !existsSync(webm) || !existsSync(m4a)) { console.warn(`[audio:voices] ${name} of the package is not here: its lines are packed again`); continue; }
    bankCache[name] = meta; kept++; banks[name] = { opus: `${OUT.replace(/^public\//, '')}/${name}.webm`, aac: `${OUT.replace(/^public\//, '')}/${name}.m4a`, dur: meta.dur, onset: meta.onset, lines: Object.keys(meta.offs).length, bytesOpus: statSync(webm).size, bytesAac: statSync(m4a).size };
    for (const [k, [off, d]] of Object.entries(meta.offs)) if (files[k] && !held.has(k)) { held.add(k); files[k].bank = name; files[k].off = off; files[k].dur = d; } }
  if (kept) console.log(`${kept} banks kept as published`);
  const fam = new Map<string, Job[]>(); for (const j of jobs.values()) if (files[j.key] && !held.has(j.key)) { const f = kept ? 'add' : familyOf(j); if (!fam.has(f)) fam.set(f, []); fam.get(f)!.push(j); }
  const plan: { id: string; jobs: Job[] }[] = [];
  for (const [f, js] of [...fam].sort((a, b) => a[0].localeCompare(b[0]))) {
    // Dispatch: one register (Central/car x calm/urgent) per run of banks, its most-used fragments first, so a call (one
    // register) mostly needs one bank. Everything else: by script/pool, so a scene's or a pool's lines share a bank.
    if (f.startsWith('dispatch.')) js.sort((a, b) => a.emotion.localeCompare(b.emotion) || dispatchRank(a) - dispatchRank(b) || a.key.localeCompare(b.key));
    else js.sort((a, b) => (a.refs[0] ?? '').localeCompare(b.refs[0] ?? '') || a.key.localeCompare(b.key));
    let cur: Job[] = [], acc = 0, n = 0;
    for (const j of js) { const d = files[j.key].dur + BANK_GAP; if (cur.length && acc + d > BANK_MAX) { plan.push({ id: `${f}.${n++}`, jobs: cur }); cur = []; acc = 0; } cur.push(j); acc += d; }
    if (cur.length) plan.push({ id: `${f}.${n++}`, jobs: cur });
  }
  // Each family's last bank is usually part full (one held 18 s): those share banks, fullest first. Two files a bank.
  { const len = (b: { jobs: Job[] }) => b.jobs.reduce((t, j) => t + files[j.key].dur + BANK_GAP, 0), tails = plan.filter((b) => len(b) < BANK_MAX * 0.9).sort((a, b) => len(b) - len(a) || a.id.localeCompare(b.id)), bins: { t: number; from: typeof plan }[] = [];
    for (const b of tails) { const t = len(b), bin = bins.find((x) => x.t + t <= BANK_MAX); if (bin) { bin.t += t; bin.from.push(b); } else bins.push({ t, from: [b] }); }
    let k = 0; for (const x of bins) if (x.from.length > 1) { for (const b of x.from) plan.splice(plan.indexOf(b), 1); plan.push({ id: `tails.${k++}`, jobs: x.from.flatMap((b) => b.jobs) }); } }
  let built = 0, firmer = 0;
  /** The loudest gap between two lines after AAC, dB under the quieter of them (as voice-bank-check part D). At 20 kb/s the odd one smears. */
  const smear = async (m4a: string, offs: Record<string, [number, number]>) => { const x = await decodeF32(m4a), L = (a: number, d: number) => { const i0 = Math.max(0, Math.round(a * BANK_SR)), i1 = Math.min(x.length, Math.round((a + d) * BANK_SR)); let e = 0; for (let i = i0; i < i1; i++) e += x[i] * x[i]; return 10 * Math.log10(e / Math.max(1, i1 - i0) + 1e-14); }, o = Object.values(offs).sort((p, q) => p[0] - q[0]); let w = -99; for (let i = 1; i < o.length; i++) { const g0 = o[i - 1][0] + o[i - 1][1], g1 = o[i][0]; if (g1 - g0 >= 0.1) w = Math.max(w, L((g0 + g1) / 2 - 0.025, 0.05) - Math.min(L(...o[i - 1]), L(...o[i]))); } return w; };
  for (const b of plan) {
    const name = `${b.id}-${fnv('m1|' + (ENGINE === 'kokoro' ? 'tp16|' : '') + (b.id.startsWith('dispatch.') ? 'rank1|' : '') /* Kokoro lines re-limited at 16 kHz (peak16) */ + b.jobs.map((j) => `${j.key}:${files[j.key].voice}`).join('|'))}`, webm = join(OUT, `${name}.webm`), m4a = join(OUT, `${name}.m4a`);
    let meta = banksOld[name];
    if (!meta || !existsSync(webm) || !existsSync(m4a)) {
      const parts = await Promise.all(b.jobs.map((j) => decodeF32(join(CACHE, `${j.key}.flac`)))); const gap = Math.round(BANK_GAP * BANK_SR);
      // A sync marker in the lead-in (never inside a slice): the runtime finds it by cross-correlation and measures the
      // decoder's lead-in to the sample (AAC priming, Opus pre-skip).
      const lead = Math.round(BANK_LEAD * BANK_SR), total = parts.reduce((s2, p2) => s2 + p2.length + gap, lead), x = new Float32Array(total); const offs: Record<string, [number, number]> = {}; let o = lead;
      x.set(bankMarker(BANK_SR), Math.round(BANK_MARK_AT * BANK_SR));
      b.jobs.forEach((j, i) => { x.set(parts[i], o); offs[j.key] = [+(o / BANK_SR).toFixed(4), +(parts[i].length / BANK_SR).toFixed(4)]; o += parts[i].length + gap; });
      const wav = join(tmpdir(), `t74bank-${name}.wav`); writeWav(wav, x, BANK_SR);
      await run(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', '-i', wav, '-c:a', 'libopus', '-b:a', '16k', '-application', 'voip', '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact', webm]);
      await run(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', '-i', wav, '-c:a', 'aac', '-b:a', '20k', '-movflags', '+faststart', '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact', m4a]);
      for (const rate of ['28k', '36k']) { if (await smear(m4a, offs) <= -33) break; firmer++; await run(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', '-i', wav, '-c:a', 'aac', '-b:a', rate, '-movflags', '+faststart', '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact', m4a]); }
      rmSync(wav); meta = { onset: BANK_MARK_AT, dur: +(total / BANK_SR).toFixed(3), offs }; built++;
    }
    bankCache[name] = meta;
    banks[name] = { opus: `${OUT.replace(/^public\//, '')}/${name}.webm`, aac: `${OUT.replace(/^public\//, '')}/${name}.m4a`, dur: meta.dur, onset: meta.onset, lines: b.jobs.length, bytesOpus: statSync(webm).size, bytesAac: statSync(m4a).size };
    for (const j of b.jobs) { const [off, d] = meta.offs[j.key]; files[j.key].bank = name; files[j.key].off = off; files[j.key].dur = d; }
  }
  writeFileSync(join(CACHE, 'banks.json'), JSON.stringify(bankCache));
  console.log(`${plan.length} banks (${built} built, ${plan.length - built} unchanged${firmer ? `; ${firmer} AAC re-encoded at a higher rate for clean gaps` : ''})`);
}
// Publish: only the banks and the manifest; drop per-line files and banks no line refers to any more.
{ const keep = new Set(Object.keys(banks).flatMap((n) => [`${n}.webm`, `${n}.m4a`]));
  for (const f of readdirSync(OUT)) if (f !== 'manifest.json' && f !== 'lips.json' && !keep.has(f)) rmSync(join(OUT, f));
  for (const f of readdirSync(CACHE)) { const key = f.replace(/\.(webm|m4a|flac|json)$/, ''); if (f !== 'index.json' && f !== 'banks.json' && f !== 'texts.json' && (!files[key] || !/\.(flac|json)$/.test(f))) rmSync(join(CACHE, f)); } }
writeFileSync(cacheIndex, JSON.stringify({ files }));
writeFileSync(join(CACHE, 'texts.json'), JSON.stringify(Object.fromEntries([...jobs.values()].filter((j) => files[j.key]).map((j) => [j.key, j.text])))); // tests (kokoro-check pauses)
const castTable: Record<string, VoiceCast & { from: string }> = {};
for (const j of jobs.values()) if (ENGINE === 'kokoro') { const k = kokoroCast(j); if (!k.from.startsWith('crowd') && !castTable[j.speaker]) (castTable as any)[j.speaker] = k; } else if (!castTable[j.speaker]) castTable[j.speaker] = { ...castOf(j.speaker), from: overrides[j.speaker] ? 'override' : mixed.has(aliases[j.speaker] ?? j.speaker) ? 'mixed crowd (pronouns field): six voices, one per line by text' : cast.get(j.speaker)?.pron ? `cast pronouns (${cast.get(j.speaker)!.pron}), age ${cast.get(j.speaker)!.age ?? '?'}` : 'neutral spread (no cast entry)' };
const totals = { dur: Object.values(files).reduce((s2, f) => s2 + f.dur, 0), opus: Object.values(banks).reduce((s2, b) => s2 + b.bytesOpus, 0), aac: Object.values(banks).reduce((s2, b) => s2 + b.bytesAac, 0), banks: Object.keys(banks).length };
writeFileSync(manifestPath, JSON.stringify({ engine: ENGINE === 'kokoro' ? KOKORO_ENGINE : 'eSpeak NG (Emscripten/WASM build @echogarden/espeak-ng-emscripten 0.3.5, formant synthesis), rendered at build time by tools/audio/voices.ts', targetLufs: TARGET_LUFS, totals, cast: castTable, banks, files }, null, 1) + '\n');
if (peakFixed) console.log(`${peakFixed} Kokoro lines limited again at 16 kHz (true peak > -1.5 dBTP there)`);
console.log(`${jobs.size} lines in ${totals.banks} banks (${done} rendered, ${skipped} from cache, ${failed} failed): ${(totals.dur / 60).toFixed(1)} min, opus ${(totals.opus / 1048576).toFixed(1)} MB, aac ${(totals.aac / 1048576).toFixed(1)} MB`);

// Per-file provenance table (docs/AUDIO_SOURCES_VOICES.md), regenerated with the renders: only by the audio stream's own
// run (npm run audio:voices), never by the deploy build (--soft), so builds on other branches leave the tree clean.
if (!SOFT) {
  const rows = [ENGINE === 'kokoro' ? '# Voice files (Kokoro set, public/audio/voice_kokoro): provenance, one row per line' : '# Voice files: provenance, one row per line', '', ...(ENGINE === 'kokoro' ? [`**Engine:** ${KOKORO_ENGINE}.`, '', 'Loudness: each line -18 LUFS (inner thoughts -21), true peak <= -1 dBTP; pauses >= 300 ms at sentence ends, 450 ms after an ellipsis, 140 ms at clause commas.', ''] : ['> A second set of every line, rendered with **Kokoro-82M** (Apache-2.0 weights; stock voices only, no cloning), ships in `public/audio/voice_kokoro/` behind `?voice=kokoro` until approved. Model hash, licence, training-data note, cast and settings: `docs/AUDIO_SOURCES_VOICES_KOKORO.md` and docs/licenses/ASSETS.md.', '']),
    `Every file in \`public/audio/voice/\` is rendered by \`tools/audio/voices.ts\` from the narrative team's text (\`content/\` on \`claude/sharp-maxwell-jnb6hr\`) with **eSpeak NG 1.51** (formant synthesis, no recorded voice; the program is GPL-3 but its audio output carries no licence obligation). Licence of the files: the project's own. Edits: silence trim, 90 Hz high-pass, loudness normalised to −20 LUFS, encoded with ffmpeg (Opus 16 kb/s VBR \`.webm\`; AAC-LC 20 kb/s at 16 kHz \`.m4a\`). Last render: ${new Date().toISOString().slice(0, 10)}. Generated; do not edit by hand.`, '',
    `Totals: ${Object.keys(files).length} lines in ${totals.banks} banks (\`public/audio/voice/<bank>.{webm,m4a}\`), ${(totals.dur / 60).toFixed(1)} min, Opus ${(totals.opus / 1048576).toFixed(1)} MB, AAC ${(totals.aac / 1048576).toFixed(1)} MB.`, '',
    '| Key | Bank | Speaker | Emotion | eSpeak voice | Seconds |', '|---|---|---|---|---|---|'];
  for (const [k, f] of Object.entries(files).sort((a, b) => (a[1].speaker + a[0]).localeCompare(b[1].speaker + b[0]))) rows.push(`| ${k} | ${f.bank ?? ''} | ${f.speaker} | ${f.emotion} | ${f.voice} | ${f.dur.toFixed(2)} |`);
  writeFileSync(ENGINE === 'kokoro' ? 'docs/AUDIO_SOURCES_VOICES_KOKORO.md' : 'docs/AUDIO_SOURCES_VOICES.md', rows.join('\n') + '\n');
}
{
  const t = Date.now(), lips: Record<string, unknown> = {}; let wait = 0; for (const j of jobs.values()) if (onFilm(j) && files[j.key]) { const l = ENGINE === 'kokoro' ? kLips(j) : lipsOf(j); if (l) lips[j.key] = l; else wait++; }
  writeFileSync(join(OUT, 'lips.json'), JSON.stringify(lips)); console.log(`lips.json: ${Object.keys(lips).length} scene and mission lines (${((Date.now() - t) / 1000).toFixed(0)} s)${wait ? `; ${wait} not timed yet: --engine kokoro --lips` : ''}`);
}
// Kokoro workers keep running until told to stop.
if (ENGINE === 'kokoro') process.exit(failed && !SOFT ? 1 : 0);
