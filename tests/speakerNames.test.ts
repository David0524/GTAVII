/** Nobody in a subtitle is called NPC.SOMETHING: every speaker without a name gets a label a player can read. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const C = process.env.STORY_CONTENT ?? 'content', src = fs.readFileSync('src/cinematics/content.ts', 'utf8'); // the module itself needs Vite's import.meta.glob
const js = src.slice(src.indexOf('const ROLES'), src.indexOf('/** Subtitle speaker label')).replace(': Record<string, string>', '').replace('export function roleName(id: string)', 'function roleName(id)');
const roleName = new Function(`${js}; return roleName;`)() as (id: string) => string;

test('every unnamed speaker in the dialogue has a readable label', () => {
  const ids = new Set<string>(); for (const f of fs.readdirSync(`${C}/dialogue`)) for (const m of fs.readFileSync(`${C}/dialogue/${f}`, 'utf8').matchAll(/"speaker": "(npc\.[^"]+)"/g)) ids.add(m[1]);
  assert.ok(ids.size > 50); for (const id of ids) assert.match(roleName(id), /^[A-Z][a-z-]+( [a-z]+){0,3}$/, `${id} → ${roleName(id)}`);
  assert.equal(roleName('npc.fare_runner'), 'Fare'); assert.equal(roleName('npc.truck_driver'), 'Truck driver');
  console.log([...ids].map(roleName).sort().join(', '));
});
