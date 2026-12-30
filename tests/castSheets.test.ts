/** Everyone with a name who gives a job or speaks in a scene has a sheet the game loads: a face, clothes and a name for the subtitle. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const C = process.env.STORY_CONTENT ?? 'content', read = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8'));
test('no named speaker or giver without a sheet', () => {
  const src = fs.readFileSync('src/cinematics/content.ts', 'utf8'), sheets = new Map<string, { name?: string; visual?: unknown; appearance?: unknown }>();
  for (const f of ['cast_service.json', 'cast_side.json']) { assert.ok(src.includes(`'/content/${f}'`), `${f} is not loaded`); for (const c of read(`${C}/${f}`).characters ?? []) sheets.set(c.id, c); }
  assert.ok(src.includes("'/content/cast/*.json'")); for (const f of fs.readdirSync(`${C}/cast`)) if (f.endsWith('.json')) for (const c of read(`${C}/cast/${f}`)) sheets.set(c.id, c);
  const need = new Map<string, string>(); const add = (id: string | undefined, where: string) => { if (id?.startsWith('char.')) need.set(id, where); };
  for (const d of ['missions', 'side']) for (const f of fs.readdirSync(`${C}/${d}`)) add(read(`${C}/${d}/${f}`).start?.who, f);
  for (const f of fs.readdirSync(`${C}/dialogue`)) for (const l of read(`${C}/dialogue/${f}`).lines ?? []) add(l.speaker, f);
  assert.ok(need.size > 40); assert.deepEqual([...need].filter(([id]) => !sheets.get(id)?.name || !(sheets.get(id)!.visual ?? sheets.get(id)!.appearance)), []);
});
