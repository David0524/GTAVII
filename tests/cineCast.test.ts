/** Every cutscene layout's cast id names a narrative cast sheet (an unknown id spawns a random ped: Odessa came out young). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const ids = new Set<string>();
for (const f of fs.readdirSync(path.join(root, 'content/cast'))) if (f.endsWith('.json')) for (const e of JSON.parse(fs.readFileSync(path.join(root, 'content/cast', f), 'utf8'))) ids.add(e.id);

test('layout cast ids exist in content/cast', () => {
  const dir = path.join(root, 'content/cutscenes/layout');
  for (const f of fs.readdirSync(dir)) {
    const L = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    for (const [k, c] of Object.entries<{ cast: string }>(L.cast ?? {})) assert.ok(c.cast.startsWith('npc.') || ids.has(c.cast), `${f}: ${k} → ${c.cast} is not a cast sheet id`);
  }
});
