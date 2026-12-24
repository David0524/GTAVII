/**
 * Every person, place, room, thing, talk, car and flag a story or side job names exists. M10's race and M15's ice truck asked for a class of car nobody
 * had, and the step could never begin (mission play, 24 Dec; asked for by oversight for all missions). What is known to be missing stands in
 * tests/fixtures/missing_names.json, which can only shrink. Rewrite it after a fix: MISSING=write npx tsx --test tests/missionNames.test.ts
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { simClass } from '../src/engine/MissionAgents';
import { HERO_CHILDREN } from '../src/interiors/heroChildren';
import { VEHICLE_CLASSES } from '../src/shared/traffic';
import { MODEL_BY_ID } from '../src/vehicles/models';
import { Places, type PlaceRec } from '../src/mission/places';

const DEBT = 'tests/fixtures/missing_names.json', read = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8'));
const files = (d: string) => fs.readdirSync(d).filter((f) => f.endsWith('.json')).map((f) => ({ f, d: read(`${d}/${f}`) }));
/** every id a file defines: an `id`, a key of a table, whatever `ok` accepts */
const ids = (o: unknown, ok: RegExp, out = new Set<string>()): Set<string> => { if (Array.isArray(o)) o.forEach((x) => ids(x, ok, out)); else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) { if (ok.test(k)) out.add(k); if (k === 'id' && typeof v === 'string' && ok.test(v)) out.add(v); ids(v, ok, out); } return out; };
const from = (ok: RegExp, ...src: string[]) => { const out = new Set<string>(); for (const s of src) if (fs.statSync(s).isDirectory()) for (const { d } of files(s)) ids(d, ok, out); else ids(read(s), ok, out); return out; };

const roles = read('content/vehicle_roles.json').roles as Record<string, { class: string; model?: string }>;
const recs = read('content/places.json').places as PlaceRec[], jobs = [...files('content/missions').map((x) => ({ ...x, f: `missions/${x.f}` })), ...files('content/side').map((x) => ({ ...x, f: `side/${x.f}` }))];
const places = new Places(read('public/data/streets.json'), new Map(recs.map((p) => [p.id, p])), new Map(read('public/data/world.json').heroes.map((h: { id: string }) => [h.id, h])));
const KNOWN: Record<string, Set<string>> = {
  char: from(/^char\./, 'content/cast', 'content/cast_side.json', 'content/cast_service.json'), npc: from(/^npc\./, 'content/npc_archetypes', 'content/cast'), loc: new Set(recs.map((p) => p.id)),
  interior: new Set([...from(/^interior\./, 'content/interiors.json'), ...Object.keys(HERO_CHILDREN), /* a room inside one, by the name its builder gives it */ ...fs.readdirSync('src/interiors/gen/heroes').flatMap((f) => [...fs.readFileSync(`src/interiors/gen/heroes/${f}`, 'utf8').matchAll(/name: '(interior\.[a-z0-9_]+)'/g)].map((m) => m[1]))]), item: from(/^item\./, 'content/items'), dlg: from(/^dlg\./, 'content/dialogue'),
  barks: from(/^barks\./, 'content/barks'), flag: from(/^flag\./, 'content/flags.json'), vehicle_role: new Set(Object.keys(roles)), mission: new Set(jobs.map((j) => j.d.id)),
  activity: from(/^activity\./, 'content/activities.json'), trigger: from(/^trigger\./, 'content/triggers'),
};
/** notes for people, and lists of what a job is still waiting for */
const NOTES = new Set(['note', 'design', 'mobile', 'blockedOn', 'conventions', 'timerNote', 'loseNote', 'payNote', 'traversal', 'checkpointAfterMarker']);
/** fields that name a place in words ("W 42nd St & 8th Ave") */
const WHERE = new Set(['at', 'to', 'place', 'route', 'safeZones', 'from']);

function missing(): string[] {
  const out = new Set<string>();
  const walk = (file: string, o: unknown, key: string, type?: string): void => {
    if (Array.isArray(o)) return o.forEach((x) => walk(file, x, key, type));
    if (o && typeof o === 'object') { const t = (o as { type?: string }).type ?? type; for (const [k, v] of Object.entries(o)) if (!NOTES.has(k)) walk(file, v, k, t); return; }
    if (typeof o !== 'string') return;
    const m = /^([a-z_]+)\.[a-z0-9_.]+$/.exec(o);
    if (m && KNOWN[m[1]]) { if (!KNOWN[m[1]].has(o)) out.add(`${file}: ${o}`); return; }
    if (WHERE.has(key) && / & /.test(o) && !places.resolve(o)) out.add(`${file}: "${o}"`);
  };
  for (const { f, d } of jobs) walk(f, d, '');
  for (const s of read('content/scene_staging.json').scenes) { walk(`scene_staging ${s.mission} ${s.objective}`, { people: s.people?.map((p: { who: string }) => p.who), place: s.place }, ''); const c = s.car; if (c) { if (c.model && !MODEL_BY_ID.has(c.model)) out.add(`scene_staging ${s.mission} ${s.objective}: car ${c.model}`); if (c.vclass && !(VEHICLE_CLASSES as readonly string[]).includes(c.vclass)) out.add(`scene_staging ${s.mission} ${s.objective}: class ${c.vclass}`); } }
  for (const [id, r] of Object.entries(roles)) { if (r.model && !MODEL_BY_ID.has(r.model)) out.add(`vehicle_roles ${id}: model ${r.model}`); if (simClass(r.class) === 'sedan' && r.class !== 'sedan') out.add(`vehicle_roles ${id}: class ${r.class}`); }
  return [...out].sort();
}

test('every name in a story or side job exists', () => {
  for (const [k, s] of Object.entries(KNOWN)) assert.ok(s.size > 0, `no ${k} found at all: the list is read wrongly`);
  const now = missing(); if (process.env.MISSING === 'write') fs.writeFileSync(DEBT, JSON.stringify(now, null, 1) + '\n');
  const known = fs.existsSync(DEBT) ? (read(DEBT) as string[]) : [];
  assert.deepEqual(now.filter((x) => !known.includes(x)), [], 'named in a job, and nobody has it');
  assert.deepEqual(known.filter((x) => !now.includes(x)), [], `found now: take these off ${DEBT}`);
});
